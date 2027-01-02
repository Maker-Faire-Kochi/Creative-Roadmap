// Packages a render (src/build.mjs) for review: checks every PNG, writes the gallery (index.html), the docs, the
// cover sheet and the contact sheets. One design (the pre-event look), post and story.
// usage: node src/package.mjs [--look=pre-event] [--lang=ml] [--partial] [--docs-only]
//   --lang=ml    package the Manglish edition (<out>/ml/)
//   --partial    only the topics already rendered (a pilot); without it every topic must exist
//   --docs-only  the docs and gallery only, no image checks or sheets
// Writes into <out> (or <out>/ml): index.html, README.md, manifest.json, captions.md, copy-deck.md, sources.md,
// topic-review.md, _series-overview.jpg (every cover), _contact-<post|story>-NN.jpg (every slide, five topics a
// sheet), build/package-qa[-ml].json.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { TOPICS, SOURCES } from '../content/topics.mjs';
import { TOPICS_ML } from '../content/topics-ml.mjs';
import { OUT, WORK, BRAND, CONTENT, CHROME, relFrom } from './paths.mjs';
import { LOOKS, DESIGN } from './looks.mjs';

const ML = process.argv.includes('--lang=ml');
const BASE = ML ? path.join(OUT, 'ml') : OUT;
fs.mkdirSync(WORK, { recursive: true });
// The look comes from the render (build.mjs writes build/look.json), so the gallery always matches the artwork.
const lookFile = path.join(WORK, 'look.json');
if (!fs.existsSync(lookFile)) throw new Error('No build/look.json in ' + OUT + ': render with node src/build.mjs first');
const LOOK = LOOKS[JSON.parse(fs.readFileSync(lookFile, 'utf8')).look];
if (!LOOK) throw new Error(`${lookFile} names a retired look: re-render with node src/build.mjs`);
const BRANDREL = relFrom(BASE, BRAND);
const GUIDEREL = relFrom(BASE, path.join(BRAND, '..', 'guidelines'));
const FORMATS = { post: [1080, 1350], story: [1080, 1920] };
const PARTIAL = process.argv.includes('--partial');
const COPY = ML ? Object.fromEntries(Object.entries(TOPICS).map(([k, t]) => [k, { ...t, ...TOPICS_ML[k] }])) : TOPICS;
const entries = Object.entries(COPY).filter(([key]) => !PARTIAL || fs.existsSync(path.join(BASE, key, DESIGN)));
if (!entries.length) throw new Error('No rendered topics in ' + BASE);
const F = LOOK.font, C = LOOK.page;
const themeVars = `:root{--bg:${C.bg};--fg:${C.fg};--link:${C.link};--display:${F.display},var(--mf-font-malayalam-display),sans-serif;--label:${F.label},sans-serif;--body:${F.body},sans-serif}`;
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const plain = (s) => s.replaceAll('*', '').replaceAll('~', '');
const total = entries.reduce((n, [, t]) => n + t.slides.length, 0);
const sourceLinks = (t) => t.sources.map((id) => `[${SOURCES[id].title}](${SOURCES[id].url})`).join(' · ');
const T = entries.length;
// English captions + keyword tags are hand-reviewed and approved: content/captions.md is the source of truth, copied
// as-is. The Manglish captions and copy deck come from src/ml-docs.mjs.
if (!ML) {
  fs.copyFileSync(path.join(CONTENT, 'captions.md'), path.join(OUT, 'captions.md'));
  fs.writeFileSync(path.join(OUT, 'copy-deck.md'), '# Awareness / slide copy\n\nOriginal topics 01–09, followed by new topics 10–19. Slide numbers restart within each carousel. Every final slide carries the event date (content/event.json).\n\n' + entries.map(([key, t]) => `## ${key.slice(0, 2)} / ${t.question}\n\n${t.slides.map((sl, i) => `${i + 1}. ${sl.stat ? `${sl.stat} — ${sl.label}` : sl.lines.map(plain).join(' / ')}`).join('\n')}\n\n${t.sources.length ? 'Sources: ' + sourceLinks(t) : 'Basis: existing campaign, supplied brief and Creative Content Roadmap.'}\n`).join('\n'));
  fs.copyFileSync(path.join(CONTENT, 'sources.md'), path.join(OUT, 'sources.md'));
  fs.copyFileSync(path.join(CONTENT, 'topic-review.md'), path.join(OUT, 'topic-review.md'));
}
const sheets = (fmt) => Array.from({ length: Math.ceil(T / 5) }, (_, i) => `_contact-${fmt}-${String(i + 1).padStart(2, '0')}.jpg`);
fs.writeFileSync(path.join(BASE, 'README.md'), `# Awareness carousels / Maker Faire Kochi / ${LOOK.name}${ML ? ' / Manglish' : ''}

**${T} topics**, each in post (1080×1350) and story (1080×1920) format: ${total * 2} PNG slides and ${T * 2} carousel strips.

[Open the gallery](index.html) · [All covers](_series-overview.jpg) · Contact sheets: ${Object.keys(FORMATS).map((f) => sheets(f).map((s, i) => `[${f} ${i + 1}](${s})`).join(' ')).join(' · ')}${ML ? '' : ' · [Captions](captions.md) · [Slide copy](copy-deck.md) · [Sources](sources.md) · [Overlap review](topic-review.md)'}

| Number | Topic | Slides |
|---|---|---|
${entries.map(([key, t]) => `| ${key.slice(0, 2)} | ${t.label} | ${t.slides.length} |`).join('\n')}

## Design

The pre-event look (General direction), per the [creative guidelines](${GUIDEREL}/docs/creative-guidelines.md); fonts, colours and the logo from [brand/](${BRANDREL}/). The cover sets the topic's first slide in the Poster Studio letters on a full-bleed red ground (Anton when the words can't be lettered); each inside slide holds one statement in Anton and one 3D illustration (a stat: the numeral alone) in the red clipped-corner frame; the last slide is the topic's CTA lines, COMING SOON, the official border lockup and its picture, full-bleed red. The 3D stills are illustrations, never evidence. Designs A–E were retired on 2026-12-16.

## Files and rebuilding

Each topic holds \`${DESIGN}/post/\` and \`${DESIGN}/story/\` with numbered PNGs, and \`_strip-post.jpg\` / \`_strip-story.jpg\` beside them.

    cd workflows/awareness-carousels   # see its README for the full runbook
    MFK_OUT=<this folder> node src/build.mjs${ML ? ' --lang=ml' : ''}
    MFK_OUT=<this folder> node src/package.mjs${ML ? ' --lang=ml' : ''}

Captions come from workflows/awareness-carousels/content/captions.md (the English source of truth).
`);

const data = entries.map(([key, t]) => ({ key, ...t }));
const page = `<!doctype html><html lang="${ML ? 'ml' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Awareness / ${esc(LOOK.name)} / Maker Faire Kochi</title><link rel="stylesheet" href="${BRANDREL}/tokens.css"><style>
${themeVars}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font-family:var(--body)}header,main{max-width:1440px;margin:auto;padding:40px 64px}header{border-bottom:3px solid var(--fg)}.eyebrow,label,nav,.meta,.files{font:${F.labelWeight} 14px/1.5 var(--label);text-transform:uppercase}h1{font:${F.displayWeight} clamp(50px,7vw,96px)/1 var(--display);margin:24px 0}header p{font-size:23px;line-height:1.4;max-width:850px}a{color:var(--link);text-underline-offset:4px}nav{display:flex;flex-wrap:wrap;gap:20px}.controls{display:flex;flex-wrap:wrap;gap:24px;padding:28px 0;border-bottom:2px solid;align-items:end}label{display:flex;flex-direction:column;gap:8px}select,input{font:400 20px var(--body);background:var(--bg);color:var(--fg);border:2px solid;padding:10px;min-height:48px;border-radius:0}input{min-width:280px}#count{font:${F.labelWeight} 14px var(--label)}article{padding:36px 0;border-bottom:2px solid}.meta{color:var(--link)}h2{font:${F.displayWeight} 30px/1.1 var(--display);margin:12px 0 20px}.strip{display:block;width:100%;height:auto;border:1px solid var(--fg)}.caption{font-size:20px;line-height:1.4;max-width:900px}.files{display:flex;gap:20px;flex-wrap:wrap;margin:18px 0}details{margin:20px 0}summary{cursor:pointer;font:${F.labelWeight} 14px var(--label);text-transform:uppercase}li{font-size:20px;line-height:1.5}.source{font-size:16px;line-height:1.6}.empty{padding:40px 0;font-size:23px}@media(max-width:700px){header,main{padding:28px 20px}.controls{gap:14px}h2{font-size:26px}select,input{max-width:100%}label{width:100%}.strip-link{display:block;overflow-x:auto}.strip{width:1000px;max-width:none}.caption{font-size:18px}}
</style></head><body><header><div class="eyebrow">Maker Faire Kochi / Awareness / ${esc(LOOK.name)}${ML ? ' / Manglish' : ''} / ${PARTIAL ? 'Pilot: ' + T + ' of ' + Object.keys(TOPICS).length + ' topics' : 'Topics 01–' + String(T).padStart(2, '0')}</div><h1>WHAT IS<br>MAKER FAIRE?</h1><p>The original nine topics, followed by ten new chapters on the movement, its global network and Kerala’s place in it.</p><nav><a href="_series-overview.jpg">All ${T} covers</a>${sheets('post').map((s, i) => `<a href="${s}">Contact sheet ${i + 1}</a>`).join('')}${ML ? '' : '<a href="captions.md">Captions</a><a href="copy-deck.md">Slide copy</a><a href="sources.md">Sources</a>'}<a href="README.md">Readme</a></nav></header><main><div class="controls"><label for="format">Format<select id="format"><option value="post">Post / 1080 × 1350</option><option value="story">Story / 1080 × 1920</option></select></label><label for="search">Find a topic<input id="search" type="search" placeholder="Try Kerala, maker, global…"></label><p id="count" aria-live="polite"></p></div><div id="topics"></div></main><script>
const topics=${JSON.stringify(data).replaceAll('<', '\\u003c')};const sources=${JSON.stringify(SOURCES)};const design=${JSON.stringify(DESIGN)};
const $=id=>document.getElementById(id);const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function render(){const format=$('format').value,q=$('search').value.toLowerCase();const shown=topics.filter(t=>(t.key+' '+t.question+' '+t.chapter+' '+t.caption).toLowerCase().includes(q));$('count').textContent=shown.length+' / ${T} TOPICS';$('topics').innerHTML=shown.map(t=>{const base=t.key+'/'+design;return '<article id="'+t.key+'"><div class="meta">'+t.key.slice(0,2)+' / '+escape(t.chapter)+' / '+t.slides.length+' SLIDES</div><h2>'+escape(t.question)+'</h2><a class="strip-link" href="'+base+'/_strip-'+format+'.jpg"><img class="strip" loading="lazy" src="'+base+'/_strip-'+format+'.jpg" alt="'+escape(t.question)+' — complete carousel"></a><div class="files">'+t.slides.map((_,i)=>'<a href="'+base+'/'+format+'/'+String(i+1).padStart(2,'0')+'.png">Slide '+(i+1)+'</a>').join('')+'</div><p class="caption">'+escape(t.caption)+'</p><details><summary>Slide copy &amp; sources</summary><ol>'+t.slides.map(sl=>'<li>'+escape(sl.stat?sl.stat+' / '+sl.label:sl.lines.join(' ').replaceAll('*','').replaceAll('~',''))+'</li>').join('')+'</ol><p class="source">'+(t.sources.length?t.sources.map(id=>'<a href="'+sources[id].url+'">'+sources[id].title+'</a>').join(' · '):'Original campaign framing / supplied brief and Creative Content Roadmap')+'</p></details></article>'}).join('')||'<p class="empty">No matching topics.</p>'}
$('format').addEventListener('change',render);$('search').addEventListener('input',render);render();
</script></body></html>`;
fs.writeFileSync(path.join(BASE, 'index.html'), page);
fs.writeFileSync(path.join(BASE, 'manifest.json'), JSON.stringify({ topics: T, design: DESIGN, look: LOOK.name, language: ML ? 'ml' : 'en', formats: FORMATS, slides: total, pngCount: total * 2, topicsData: data }, null, 2));

if (process.argv.includes('--docs-only')) process.exit(0);

// Verify every export directly from its PNG IHDR, without another imaging dependency.
let pngCount = 0;
for (const [key, t] of entries) for (const [format, [w, h]] of Object.entries(FORMATS)) {
  const dir = path.join(BASE, key, DESIGN, format);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
  if (files.length !== t.slides.length) throw new Error('Slide count mismatch: ' + dir);
  for (const file of files) { const b = fs.readFileSync(path.join(dir, file)); if (b.readUInt32BE(16) !== w || b.readUInt32BE(20) !== h) throw new Error('Incorrect size: ' + path.join(dir, file)); pngCount++; }
}
const browser = await chromium.launch({ executablePath: CHROME, args: ['--force-color-profile=srgb', '--disable-gpu'] });
const p = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
const sheetHead = '<link rel="stylesheet" href="' + relFrom(WORK, BRAND) + '/tokens.css"><style>' + themeVars + '*{box-sizing:border-box;margin:0}body{background:var(--bg);color:var(--fg);padding:28px}h1{font:' + F.displayWeight + ' 30px/1.1 var(--display);padding:8px 8px 24px}h2{font:' + F.labelWeight + ' 18px/1.2 var(--label);padding:18px 0 10px;text-transform:uppercase;border-top:2px solid}.row{display:flex;gap:10px}.row img{display:block;border:1px solid #ccc}</style>';
const shot = async (html, file) => {
  const f = path.join(WORK, 'sheet.html'); fs.writeFileSync(f, html);
  await p.goto('file://' + f); await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((im) => im.decode())); });
  await p.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 86 });
};
const slideSrc = (key, format, i) => relFrom(WORK, path.join(BASE, key, DESIGN, format, String(i + 1).padStart(2, '0') + '.png'));
// Contact sheets: every slide of five topics a sheet, at a size a reviewer can read.
for (const [format, [w, h]] of Object.entries(FORMATS)) {
  const width = 250, height = Math.round((width * h) / w);
  for (const [n, name] of sheets(format).entries()) {
    const part = entries.slice(n * 5, n * 5 + 5);
    await shot('<!doctype html><html><head><meta charset="utf-8">' + sheetHead + '</head><body style="width:' + (6 * (width + 12) + 56) + 'px"><h1>AWARENESS / ' + format.toUpperCase() + (ML ? ' / MANGLISH' : '') + ' / ' + part.map(([k]) => k.slice(0, 2)).join(' ') + '</h1>' + part.map(([key, t]) => '<h2>' + esc(key.slice(0, 2) + ' / ' + t.label) + '</h2><div class="row">' + t.slides.map((_, i) => '<img src="' + slideSrc(key, format, i) + '" width="' + width + '" height="' + height + '">').join('') + '</div>').join('') + '</body></html>', path.join(BASE, name));
    console.log('Contact sheet ' + name);
  }
}
await shot('<!doctype html><html><head><meta charset="utf-8">' + sheetHead + '<style>.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:16px;width:1544px}.grid img{width:100%;height:auto}.grid p{font:' + F.labelWeight + ' 16px/1.2 var(--label);padding:12px 4px 20px;text-transform:uppercase}</style></head><body><h1>AWARENESS / TOPICS 01–' + String(T).padStart(2, '0') + (ML ? ' / MANGLISH' : '') + ' / MAKER FAIRE KOCHI</h1><div class="grid">' + entries.map(([key, t]) => '<div><img src="' + slideSrc(key, 'post', 0) + '"><p>' + esc(key.slice(0, 2) + ' / ' + t.label) + '</p></div>').join('') + '</div></body></html>', path.join(BASE, '_series-overview.jpg'));

// Check the gallery's interactions and local links once the artwork exists.
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto('file://' + path.join(BASE, 'index.html'));
if (await p.locator('article').count() !== entries.length) throw new Error('Gallery topic count');
await p.selectOption('#format', 'story');
await p.fill('#search', 'global');
if (!PARTIAL) {
  if (!(await p.locator('article').count())) throw new Error('Gallery search returned no topics');
  if (!(await p.locator('.strip').first().getAttribute('src')).endsWith(`${DESIGN}/_strip-story.jpg`)) throw new Error('Gallery format mismatch');
}
await p.fill('#search', 'no-such-topic-zz');
if (await p.locator('article').count() !== 0) throw new Error('Empty state failed');
await p.fill('#search', ''); await p.selectOption('#format', 'post');
const links = await p.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')).filter((x) => x && !x.startsWith('http')));
for (const link of links) if (!fs.existsSync(path.resolve(BASE, link))) throw new Error('Broken gallery link: ' + link);
await p.setViewportSize({ width: 390, height: 844 });
if (await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) throw new Error('Mobile page overflow');
if (errors.length) throw new Error(errors.join('\n'));
await browser.close();
fs.rmSync(path.join(WORK, 'sheet.html'), { force: true });
fs.writeFileSync(path.join(WORK, ML ? 'package-qa-ml.json' : 'package-qa.json'), JSON.stringify({ pngCount, dimensions: 'All 1080×1350 / 1080×1920', contactSheets: sheets('post').length * 2, galleryChecks: T + ' topics; format selection; search; empty state; local links; mobile width; no JS errors', issues: errors }, null, 2));
console.log('Package complete: ' + pngCount + ' PNG slides; ' + sheets('post').length * 2 + ' contact sheets; gallery verified.');
