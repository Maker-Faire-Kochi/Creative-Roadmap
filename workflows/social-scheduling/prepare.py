"""Build and check the cross-post ledger for a plan; record caption approvals. Never publishes.

usage: python3 prepare.py --plan plans/<name>.json
       python3 prepare.py --plan plans/<name>.json --approve C05:linkedin M05:all --basis "User: approved ... on <date>"
       python3 prepare.py --plan plans/<name>.json --approve all --basis "..."
       python3 prepare.py --plan plans/<name>.json --approve C05:all --basis "..." --fluent "<reviewer>, <date>"

Reads the plan, its captions file and the files transform.py made (output/social/<plan>/<CODE>/<platform>/manifest.json);
writes output/social/<plan>/ledger.json and calendar.md. A job is <CODE>:<platform>. Every check must pass before a
job can be approved; an approval pins the caption's sha256 and the upload files' sha256, so changing either needs a
new approval. --approve only after the user has approved those captions (and a fluent speaker the Manglish).
"""
import argparse
import hashlib
import json
import re
from collections import Counter
from datetime import datetime
from pathlib import Path

import tags as T
from transform import RULES, REPO, plan_paths

HERE = Path(__file__).resolve().parent
CAP = RULES['captions']
URL = re.compile(r'(https?://\S+|\b[a-z0-9.-]+\.(in|com|org|me)(/\S*)?)', re.I)
MONTHS = r'(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*'
DATE = re.compile(rf'\b\d{{1,2}}(st|nd|rd|th)?\s+{MONTHS}\b|\b{MONTHS}\s+\d{{1,2}}(st|nd|rd|th)?\b|\b\d{{1,2}}[/.]\d{{1,2}}[/.]\d{{2,4}}\b', re.I)


def parse_captions(path):
    """{(code, platform): {'text', 'notes'}} from '## CODE · platform' sections; '>' lines are notes."""
    text = Path(path).read_text(encoding='utf-8')
    out = {}
    for m in re.finditer(r'^## (\S+) · (linkedin|youtube|x)\s*\n(.*?)(?=^## |\Z)', text, re.M | re.S):
        lines = m[3].strip('\n').splitlines()
        out[(m[1], m[2])] = {'text': '\n'.join(l for l in lines if not l.startswith('>')).strip(),
                             'notes': [l[1:].strip() for l in lines if l.startswith('>')]}
    return out


def structure(platform, as_, text):
    """Split a caption into the fields the composer needs."""
    lines = text.splitlines()
    c = {}
    if lines and lines[0].startswith('title:'):
        c['title'] = lines.pop(0)[6:].strip()
    if lines and lines[-1].startswith('tags:'):
        c['tags_field'] = [t.strip() for t in lines.pop()[5:].split(',') if t.strip()]
    body = '\n'.join(lines).strip()
    if platform == 'x':
        c['parts'] = [p.strip() for p in re.split(r'^---\s*$', body, flags=re.M)]
    else:
        c['body'] = body
    return c


def x_len(s):
    """X's weighted length, near enough: a URL counts 23; characters outside Latin-1 count 2."""
    s2 = URL.sub('x' * CAP['x']['urlChars'], s)
    return sum(2 if ord(ch) > 0x10FF else 1 for ch in s2)


def check(job, item, c):
    """Problems with one job's caption and files (empty list = ready for approval)."""
    p, as_, kind = job['platform'], job['as'], item['kind']
    errs = []
    texts = c.get('parts') or [c.get('body', '')]
    full = '\n'.join([c.get('title', '')] + texts)
    for rule in CAP['banned']:
        if re.search(rule['pattern'], full, re.I | re.M): errs.append(f'{rule["label"]}: {rule["why"]}')
    if DATE.search(full): errs.append(f'looks like a date ("{DATE.search(full)[0]}"): no event date unless asked; say "coming soon"')
    if re.search(r'\bCODE\b', full): errs.append('write CODING, not CODE')
    if re.search(r'Maker Stories', full) and not re.search(r'coming|soon|ഉടൻ', full, re.I):
        errs.append('Maker Stories is not out yet: say it is coming')
    try:
        tag_text = texts[0] if p == 'x' else c.get('body', '')
        job['hashtags'] = T.check(p, tag_text)
    except ValueError as e:
        errs.append(str(e))
    job['mentions'] = sorted(set(re.findall(r'(?<![\w.])@\w+', full)))
    if p == 'linkedin':
        if len(c['body']) > CAP['linkedin']['maxChars']: errs.append(f'{len(c["body"])} characters; LinkedIn allows {CAP["linkedin"]["maxChars"]}')
        if c['body'].lstrip().startswith('#'): errs.append('LinkedIn: never start with a hashtag')
        if as_ == 'document' and not c.get('title'): errs.append('LinkedIn document: add a "title:" line (the document title)')
        job['see_more_preview'] = c['body'][:CAP['linkedin']['seeMoreChars']]
    if p == 'youtube':
        if as_ == 'short':
            t = c.get('title', '')
            if not t: errs.append('YouTube Short: add a "title:" line')
            elif len(t) > CAP['youtube']['titleMax']: errs.append(f'title is {len(t)} characters; max {CAP["youtube"]["titleMax"]}')
            elif len(t) > CAP['youtube']['titleTarget']: job.setdefault('warnings', []).append(f'title is {len(t)} characters; aim for {CAP["youtube"]["titleTarget"]}')
            if '#' in t: errs.append('no hashtags in the YouTube title')
            if len(c['body']) > CAP['youtube']['descriptionMax']: errs.append('description too long')
            tf = ', '.join(c.get('tags_field', []))
            if len(tf) > CAP['youtube']['tagsFieldMax']: errs.append(f'Tags field is {len(tf)} characters; max {CAP["youtube"]["tagsFieldMax"]}')
            if not c.get('tags_field'): job.setdefault('warnings', []).append('no "tags:" line (Tags field: variants and misspellings)')
        elif c.get('title') or c.get('tags_field'):
            errs.append('a Posts-tab post has no title or Tags field')
    if p == 'x':
        parts = c['parts']
        for i, part in enumerate(parts, 1):
            if x_len(part) > CAP['x']['maxChars']: errs.append(f'X part {i} is {x_len(part)} weighted characters; max {CAP["x"]["maxChars"]}')
        if not CAP['x']['linkInPost1'] and URL.search(parts[0]): errs.append('X: no URL in post 1; put it in a reply part')
        if as_ == 'thread':
            n = len(job['files'])
            if len(parts) != n: errs.append(f'X thread: {n} slides need {n} parts (post 1 + {n - 1} replies), found {len(parts)}')
        for part in parts[1:]:
            if '#' in part and re.search(r'(?<![\w/])#[A-Za-z]', part): errs.append('X: hashtags only in post 1')
    if item.get('lang', 'en') != 'en' or re.search(r'[ഀ-ൿ]', full):
        job['needs_fluent_review'] = True
    return errs


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--plan', required=True)
    ap.add_argument('--approve', nargs='+', metavar='CODE:PLATFORM', help='jobs to mark caption-approved: CODE:platform, CODE:all, or all')
    ap.add_argument('--basis', help='who approved and when (required with --approve)')
    ap.add_argument('--fluent', help="who reviewed the Manglish/Malayalam, and when (for jobs that need it)")
    a = ap.parse_args()
    plan, root = plan_paths(a.plan)
    captions = parse_captions(HERE / plan['captions'])
    ledger_file = root / 'ledger.json'
    saved = {j['id']: j for j in json.loads(ledger_file.read_text())['jobs']} if ledger_file.exists() else {}

    jobs, problems = [], {}
    for item in plan['items']:
        for platform, when in item['slots'].items():
            jid = f'{item["code"]}:{platform}'
            mf = root / item['code'] / platform / 'manifest.json'
            if not mf.exists():
                problems[jid] = [f'no upload files: run transform.py --plan {a.plan} {item["code"]}']; continue
            m = json.loads(mf.read_text())
            for f in m['files']:
                if hashlib.sha256((REPO / f['path']).read_bytes()).hexdigest() != f['sha256']: problems.setdefault(jid, []).append(f'{f["path"]} changed after transform')
            cap = captions.get((item['code'], platform))
            if not cap:
                problems[jid] = [f'no caption section "## {item["code"]} · {platform}" in {plan["captions"]}']; continue
            job = {'id': jid, 'code': item['code'], 'platform': platform, 'kind': item['kind'], 'as': m['as'],
                   'scheduled_at': f'{when}:00+05:30', 'files': m['files'], 'qr': m['qr'], 'transform_notes': m['notes'],
                   'caption_text': cap['text'], 'caption': structure(platform, m['as'], cap['text']),
                   'caption_sha256': digest(cap['text']), 'editorial_notes': cap['notes'],
                   'status': 'pending_caption_approval', 'approval': None, 'confirmation': None}
            errs = check(job, item, job['caption'])
            if errs: problems[jid] = errs
            old = saved.get(jid)
            if old and old.get('approval'):
                same = old['approval']['caption_sha256'] == job['caption_sha256'] and old['approval']['files_sha256'] == [f['sha256'] for f in job['files']]
                if same:
                    job.update(status=old['status'], approval=old['approval'], confirmation=old.get('confirmation'))
                elif old['status'] in ('scheduled', 'published'):
                    raise SystemExit(f'{jid} is already {old["status"]}: its caption or files changed. Never edit scheduled work; '
                                     'delete it on the platform first, then reset its ledger entry by hand')
                else:
                    job['warnings'] = job.get('warnings', []) + ['caption or files changed since approval: approve again']
            jobs.append(job)
    slots = Counter((j['platform'], j['scheduled_at']) for j in jobs)
    for (p, t), n in slots.items():
        if n > 1: problems.setdefault(f'{p}@{t}', []).append(f'{n} jobs share the {p} slot {t}')

    if a.approve:
        assert a.basis, '--basis is required with --approve (record who approved, and when)'
        want = set()
        for w in a.approve:
            if w == 'all': want |= {j['id'] for j in jobs}
            elif w.endswith(':all'): want |= {j['id'] for j in jobs if j['code'] == w[:-4]}
            else: want.add(w)
        unknown = want - {j['id'] for j in jobs}
        assert not unknown, f'Not in the plan: {sorted(unknown)}'
        blocked = sorted(w for w in want if w in problems)
        assert not blocked, f'Fix the checks first: {blocked}'
        for j in jobs:
            if j['id'] in want and j['status'] == 'pending_caption_approval':
                j['status'] = 'approved'
                j['approval'] = {'recorded_at': datetime.now().astimezone().isoformat(), 'basis': a.basis,
                                 'caption_sha256': j['caption_sha256'], 'files_sha256': [f['sha256'] for f in j['files']],
                                 'fluent_review_needed': bool(j.get('needs_fluent_review'))}
            if j['id'] in want and j['approval'] and j['approval'].get('fluent_review_needed') and a.fluent:
                j['approval']['fluent_basis'] = a.fluent

    root.mkdir(parents=True, exist_ok=True)
    ledger_file.write_text(json.dumps({'plan': plan['name'], 'timezone': plan['timezone'], 'jobs': jobs}, indent=2, ensure_ascii=False) + '\n')
    days = sorted({j['scheduled_at'][:10] for j in jobs})
    rows = ['# ' + plan['name'], '', 'All times IST.', '', '| Date | LinkedIn | YouTube | X |', '|---|---|---|---|']
    for d in days:
        cell = lambda p: ', '.join(f'{j["scheduled_at"][11:16]} {j["code"]} ({j["as"]})' for j in jobs if j['platform'] == p and j['scheduled_at'].startswith(d)) or '—'
        rows.append(f'| {d} | {cell("linkedin")} | {cell("youtube")} | {cell("x")} |')
    (root / 'calendar.md').write_text('\n'.join(rows) + '\n')

    for jid, errs in problems.items():
        print(f'✗ {jid}'); [print(f'    {e}') for e in errs]
    for j in jobs:
        for w in j.get('warnings', []): print(f'! {j["id"]}: {w}')
    print(json.dumps({'jobs': len(jobs), 'problems': len(problems), 'status': dict(Counter(j['status'] for j in jobs)),
                      'fluent_review': sorted(j['id'] for j in jobs if j.get('needs_fluent_review')),
                      'mentions': {j['id']: j['mentions'] for j in jobs if j['mentions']}}, ensure_ascii=False))


if __name__ == '__main__':
    main()
