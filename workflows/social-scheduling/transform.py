"""Turn finished Instagram assets into each platform's upload files (README, "What changes per platform").

usage: python3 transform.py --plan plans/<name>.json [CODE ...] [--platform linkedin|youtube|x]

Reads the plan's items (kind, source folder or file, language, YouTube audio) and platforms.json's routes; writes
output/social/<plan>/<CODE>/<platform>/ with the upload files and a manifest.json (sha256, size, duration, decoded
QR URLs). Never edits a source; re-running gives the same files. Needs ffmpeg/ffprobe, and node with this folder's
npm install for the QR check. Standard library only.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.path.insert(0, str(REPO / 'config'))
import mfk  # noqa: E402 - the machine config (workflows/README.md § Machine config)
RULES = json.loads((HERE / 'platforms.json').read_text())
PLATFORMS = list(RULES['routes'])
music_gain = 0.35  # a bed under silent kinetic type, not a soundtrack: about -9 dB


def run(*cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True).stdout


def probe(path):
    """{width, height, duration, vcodec, pixfmt, audio} of a video, or {width, height} of an image."""
    d = json.loads(run('ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,pix_fmt:format=duration',
                       '-of', 'json', str(path)))
    v = next(s for s in d['streams'] if s['codec_type'] == 'video')
    out = {'width': v['width'], 'height': v['height']}
    if 'duration' in d.get('format', {}) and path.suffix.lower() in ('.mp4', '.mov'):
        out.update(duration=round(float(d['format']['duration']), 2), vcodec=v['codec_name'], pixfmt=v.get('pix_fmt'),
                   audio=any(s['codec_type'] == 'audio' for s in d['streams']))
    return out


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def jpg(src, dst):
    run('ffmpeg', '-loglevel', 'error', '-y', '-i', str(src), '-q:v', str(RULES['media']['image']['quality']), str(dst))
    if dst.stat().st_size > RULES['media']['image']['maxBytes']:
        raise SystemExit(f'{dst}: over {RULES["media"]["image"]["maxBytes"]} bytes')


def video(src, dst, music=None, seconds=None):
    """H.264 yuv420p with faststart. Remux when the source already fits; re-encode otherwise or when mixing music."""
    p = probe(src)
    if music:
        fade = max(0.0, p['duration'] - 1.5)
        run('ffmpeg', '-loglevel', 'error', '-y', '-i', str(src), '-i', str(music), '-map', '0:v', '-map', '1:a',
            '-c:v', 'copy' if p['vcodec'] == 'h264' and p['pixfmt'] == 'yuv420p' else 'libx264', '-pix_fmt', 'yuv420p',
            '-af', f'volume={music_gain},afade=t=in:d=0.5,afade=t=out:st={fade:.2f}:d=1.5', '-c:a', 'aac', '-b:a', '160k',
            '-shortest', '-movflags', '+faststart', str(dst))
    elif p['vcodec'] == 'h264' and p['pixfmt'] == 'yuv420p':
        run('ffmpeg', '-loglevel', 'error', '-y', '-i', str(src), '-c', 'copy', '-movflags', '+faststart', str(dst))
    else:
        run('ffmpeg', '-loglevel', 'error', '-y', '-i', str(src), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
            '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(dst))
    got = probe(dst)
    if seconds and got['duration'] > seconds:
        raise SystemExit(f'{dst.name}: {got["duration"]} s is over the {seconds} s limit')
    return got



def pdf(pages, dst, title):
    """A PDF with one JPEG per page at its pixel size (1 px = 1 pt). Hand-written so the workflow needs no PDF library."""
    objs, kids = [], []
    def add(body):
        objs.append(body); return len(objs)
    catalog = add(None); tree = add(None)
    for jp in pages:
        dims = probe(jp); w, h = dims['width'], dims['height']
        data = jp.read_bytes()
        img = add(b'<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /DeviceRGB /BitsPerComponent 8 '
                  b'/Filter /DCTDecode /Length %d >>\nstream\n' % (w, h, len(data)) + data + b'\nendstream')
        draw = b'q %d 0 0 %d 0 0 cm /Im0 Do Q' % (w, h)
        content = add(b'<< /Length %d >>\nstream\n' % len(draw) + draw + b'\nendstream')
        kids.append(add(b'<< /Type /Page /Parent %d 0 R /MediaBox [0 0 %d %d] /Contents %d 0 R '
                        b'/Resources << /XObject << /Im0 %d 0 R >> >> >>' % (tree, w, h, content, img)))
    objs[catalog - 1] = b'<< /Type /Catalog /Pages %d 0 R >>' % tree
    objs[tree - 1] = b'<< /Type /Pages /Kids [%s] /Count %d >>' % (b' '.join(b'%d 0 R' % k for k in kids), len(kids))
    esc = title.encode('utf-16-be')
    info = add(b'<< /Title <FEFF' + esc.hex().upper().encode() + b'> /Creator (Maker Faire Kochi social-scheduling) >>')
    out, offsets = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'), []
    for i, body in enumerate(objs, 1):
        offsets.append(len(out)); out += b'%d 0 obj\n' % i + body + b'\nendobj\n'
    xref = len(out)
    out += b'xref\n0 %d\n0000000000 65535 f \n' % (len(objs) + 1) + b''.join(b'%010d 00000 n \n' % o for o in offsets)
    out += b'trailer\n<< /Size %d /Root %d 0 R /Info %d 0 R >>\nstartxref\n%d\n%%%%EOF\n' % (len(objs) + 1, catalog, info, xref)
    dst.write_bytes(bytes(out))
    lim = RULES['media']['linkedin']
    if dst.stat().st_size > lim['documentMaxBytes'] or len(pages) > lim['documentMaxPages']:
        raise SystemExit(f'{dst}: over LinkedIn document limits')


def srt(cards, column, dst):
    """SubRip from the live-action SUBTITLES.md table: reel times, and the on-screen words or their meaning."""
    def ts(s):
        ms = round(s * 1000); return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'
    dst.write_text('\n'.join(f'{i}\n{ts(c["start"])} --> {ts(c["end"])}\n{c[column]}\n' for i, c in enumerate(cards, 1)), encoding='utf-8')


def subtitles(folder):
    table = (folder / 'SUBTITLES.md').read_text(encoding='utf-8')
    # subtitleLanguage "en" (live-action): the table's columns are "On screen (English) | Spoken", so the spoken
    # words (`say`) are the last column and the English (`means`) the on-screen one.
    english_on_screen = '| On screen (English) | Spoken |' in table
    cards = []
    for line in table.splitlines():
        m = re.match(r'^\|\s*\d+\s*\|\s*\d+\s*\|\s*([\d.]+)[–-]([\d.]+)\s*\|[^|]*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*$', line)
        if m:
            say = re.sub(r'\s*/\s*', ' ', m[3]); means = re.sub(r'\s*\(part \d+\)$', '', m[4])
            if english_on_screen: say, means = re.sub(r'\s*\(part \d+\)$', '', m[4]), re.sub(r'\s*/\s*', ' ', m[3])
            cards.append({'start': float(m[1]), 'end': float(m[2]), 'say': say, 'means': means})
    if not cards: raise SystemExit(f'{folder}/SUBTITLES.md: no subtitle rows')
    return cards


def qr(path):
    try:
        return json.loads(run('node', str(HERE / 'qr.mjs'), str(path)))
    except (subprocess.CalledProcessError, FileNotFoundError) as e:
        raise SystemExit(f'QR check failed on {path} (run npm install in {HERE}): {e}')


def slides(src):
    folder = src / 'post' if (src / 'post').is_dir() else src
    files = sorted(folder.glob('[0-9][0-9].png')) or sorted(folder.glob('[0-9][0-9].jpg'))
    if not 2 <= len(files) <= 10: raise SystemExit(f'{folder}: expected 2-10 slides, found {len(files)}')
    for f in files:
        d = probe(f)
        if (d['width'], d['height']) != (1080, 1350): raise SystemExit(f'{f}: {d["width"]}x{d["height"]}, expected the 4:5 post size 1080x1350')
    return files


def build(item, platform, out):
    # A source is an input named relative to the config's inputDirs, or output/… (the config's output root).
    kind, src, route = item['kind'], mfk.resolve_input(item['source'], f"{item['code']} source"), RULES['routes'][platform][item['kind']]
    if out.exists(): shutil.rmtree(out)
    out.mkdir(parents=True)
    files, notes = [], []
    if kind == 'carousel':
        jpgs = []
        for i, s in enumerate(slides(src), 1):
            d = out / f'{i:02}.jpg'; jpg(s, d); jpgs.append(d)
        if platform == 'linkedin':
            title = item.get('document_title') or item.get('title') or item['code']
            pdf(jpgs, out / 'document.pdf', title)
            for j in jpgs: j.unlink()
            files = [out / 'document.pdf']
        else:
            if platform == 'youtube' and len(jpgs) > RULES['media']['youtube']['postMaxImages']: raise SystemExit('too many images for a Posts-tab post')
            files = jpgs
    elif kind == 'motion':
        if platform == 'youtube':
            audio = item.get('youtube_audio', 'silent')
            music = None
            if isinstance(audio, dict):
                for k in ('file', 'title', 'artist', 'licence'):
                    if not audio.get(k): raise SystemExit(f'{item["code"]}: youtube_audio needs file, title, artist and licence (recorded for the credit)')
                music = mfk.resolve_input(audio['file'], f"{item['code']} youtube_audio.file")
                notes.append(f'Music: "{audio["title"]}" by {audio["artist"]} ({audio["licence"]}); credit it in the description')
            files = [out / 'short.mp4']
            video(src / 'story.mp4', files[0], music, RULES['media']['youtube']['shortMaxSeconds'])
        else:
            files = [out / 'video.mp4']
            lim = RULES['media']['linkedin']['videoMaxSeconds'] if platform == 'linkedin' else None
            video(src / 'post.mp4', files[0], seconds=lim)
    elif kind == 'live':
        mp4 = src / f'{src.name}.mp4'
        name = 'short.mp4' if platform == 'youtube' else 'video.mp4'
        lim = {'youtube': RULES['media']['youtube']['shortMaxSeconds'], 'linkedin': RULES['media']['linkedin']['videoMaxSeconds']}.get(platform)
        got = video(mp4, out / name, seconds=lim)
        files = [out / name]
        if platform == 'x' and got['duration'] > RULES['media']['x']['videoMaxSecondsFree']:
            notes.append(f'{got["duration"]} s is over the free-account {RULES["media"]["x"]["videoMaxSecondsFree"]} s limit (test): trim or check the account')
        if platform in ('linkedin', 'youtube'):
            cards = subtitles(src)
            spoken = item.get('lang', 'en')
            if spoken != 'en' and platform == 'youtube':
                srt(cards, 'say', out / f'captions.{spoken}.srt'); files.append(out / f'captions.{spoken}.srt')
            srt(cards, 'means' if spoken != 'en' else 'say', out / 'captions.en.srt'); files.append(out / 'captions.en.srt')
            if spoken != 'en': notes.append('English captions are the Means column: a fluent speaker reviews them with the Manglish copy')
    elif kind == 'image':
        files = [out / 'image.jpg']; jpg(src, files[0])
    else:
        raise SystemExit(f'{item["code"]}: unknown kind {kind}')

    found = []
    for f in files:
        if f.suffix in ('.jpg', '.mp4'): found += qr(f)
    found = sorted(set(found))
    for url in item.get('qr', []):
        if url not in found: raise SystemExit(f'{item["code"]}/{platform}: expected QR {url}, decoded {found or "none"}')
    manifest = {
        'code': item['code'], 'platform': platform, 'kind': kind, 'as': route['as'], 'source': item['source'],
        'files': [{'path': os.path.relpath(f, REPO), 'sha256': sha(f), 'bytes': f.stat().st_size,
                   **(probe(f) if f.suffix in ('.jpg', '.mp4') else {})} for f in files],
        'qr': found, 'notes': notes,
    }
    (out / 'manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
    return manifest


def plan_paths(plan_file):
    plan = json.loads(Path(plan_file).read_text())
    slug = Path(plan_file).stem
    return plan, mfk.out_dir('social', slug)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--plan', required=True)
    ap.add_argument('--platform', choices=PLATFORMS)
    ap.add_argument('codes', nargs='*')
    a = ap.parse_args()
    plan, root = plan_paths(a.plan)
    for item in plan['items']:
        if a.codes and item['code'] not in a.codes: continue
        for platform in item['slots']:
            if a.platform and platform != a.platform: continue
            m = build(item, platform, root / item['code'] / platform)
            extra = (f'  QR {", ".join(m["qr"])}' if m['qr'] else '') + ''.join(f'\n    note: {n}' for n in m['notes'])
            print(f'{item["code"]} {platform}: {m["as"]} → {", ".join(Path(f["path"]).name for f in m["files"])}{extra}')
