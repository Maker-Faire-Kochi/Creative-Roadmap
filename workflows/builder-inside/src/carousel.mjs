// node workflows/builder-inside/src/carousel.mjs <slug>
// A maker's reel as an Instagram carousel (1080×1350, saved 2160×2700), from the `carousel` key of the reel's own spec: a cover
// (a moment of a clip or a photo, the hook, the name card), one slide per point (a moment and the maker's words), and the reel's
// call to action with its link and a QR that is read back. Same clips, same private spec, same look as the reel.
// Writes, under MFK_OUT (else <outputRoot>/builder-inside/<slug>-carousel): <slug>-NN.png, <slug>-sheet.png, caption.md and
// qa.json. Exit 0 all well; 1 (after writing everything) a check failed; 2 a bad spec.
import fs from "node:fs"; import path from "node:path";
import { REPO, SRC, KIT, CONTENT, W, H, rel, ff, probe, input, readSpec } from "./paths.mjs"; import { outDir } from "../../../config/mfk.mjs";
import { sampleClips } from "./sample.mjs"; import { launch, route } from "./browser.mjs"; import { openStudioPage } from "../../live-action/src/studio-page.mjs"; import { decode, qrSVG } from "../../event-announcements/src/slides.mjs";
const pos = process.argv.slice(2); if (pos.length !== 1 || pos[0].startsWith("--")) { console.error("usage: node workflows/builder-inside/src/carousel.mjs <slug>"); process.exit(2); }
const [slug] = pos, { spec, bad } = readSpec(slug), set = spec.carousel, CTAS = JSON.parse(fs.readFileSync(path.join(CONTENT, "cta.json"), "utf8")), problems = [];
if (spec.slug !== slug) bad(`slug is "${spec.slug}", expected "${slug}"`); if (!set) bad("this reel has no `carousel` key yet (README § Carousel)");
const maker = spec.makers?.[set.maker ?? 0]; if (!maker?.name || !maker.craft) bad("the cover needs a maker with name and craft in `makers`");
const ctaName = set.cta ?? (spec.cta && spec.cta !== "none" ? spec.cta : "register"), cta = CTAS[ctaName]; if (!cta?.headline) bad(`carousel.cta "${ctaName}" is not one of ${Object.keys(CTAS).filter((k) => CTAS[k].headline).join(", ")}`);
const all = [{ kind: "cover", ...set.cover }, ...(set.slides || []).map((s) => ({ kind: "point", ...s }))]; if (all.length < 2 || all.length > 19) bad("carousel needs a cover and 1 to 18 slides");
all.forEach((s, i) => { const at = i ? `carousel slide ${i}` : "carousel cover"; if (!s.say?.trim()) bad(`${at} needs say`); if ((s.say.match(/\*/g) || []).length % 2) bad(`${at}: a star is missing in "${s.say}"`); if (!s.photo && (!spec.clips?.[s.clip] || typeof s.at !== "number")) bad(`${at} needs a photo, or a clip name and at (seconds)`); });
const OUT = path.resolve(REPO, process.env.MFK_OUT || outDir("builder-inside", `${slug}-carousel`)), TMP = path.join(OUT, "_work"); fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const made = Object.values(spec.clips || {}).some((s) => s.startsWith("sample:")) ? sampleClips(path.join(TMP, "sample")) : {}, clip = (n) => (spec.clips[n].startsWith("sample:") ? made[spec.clips[n].slice(7)] : input(spec.clips[n], `clip "${n}"`));

// the pictures: the clip's frame at that moment, at its own size (HDR brought to BT.709, as in the reel)
all.forEach((s, i) => { s.pic = `/work/pic-${i}.png`; const f = path.join(TMP, `pic-${i}.png`); if (s.photo) return ff(["-i", input(s.photo, `photo of slide ${i + 1}`), "-frames:v", "1", f]);
  const src = clip(s.clip), info = probe(src), v = info.streams.find((x) => x.codec_type === "video"), hdr = /arib-std-b67|smpte2084/.test(v.color_transfer || ""); if (s.at > +info.format.duration - 0.04) { fs.rmSync(TMP, { recursive: true, force: true }); bad(`clip "${s.clip}" is ${(+info.format.duration).toFixed(2)} s long, and slide ${i + 1} asks for ${s.at} s`); }
  ff(["-ss", String(s.at), "-i", src, "-vf", `${hdr ? "colorspace=iall=bt2020:itrc=bt2020-10:all=bt709:format=yuv420p10," : ""}setsar=1`, "-frames:v", "1", f]); });
// the call to action's lettering: the reel's own (endcard.mjs), at rest, placed for the feed
const url = `https://${cta.link}`, st = await openStudioPage(); st.page.on("pageerror", (e) => problems.push(`lettering: ${e.message}`));
const letters = await st.page.evaluate(async (p) => { const O = await import("/x/opener.mjs"); await O.init(p); return O.frame(90); }, { width: W, height: H, fps: 30, loop: 4, text: cta.headline, fg: "#FFFFFF", bg: "#EA002A", settings: {}, rect: { x: 44, y: 220, w: 992, h: 560 }, rowGap: 0.16, inDur: 0.5, energy: 1, curve: "smooth" }); await st.browser.close();
all.push({ kind: "cta", cta, letters, qr: `data:image/svg+xml,${encodeURIComponent((await qrSVG(url)).replace("<svg ", '<svg width="1040" height="1040" '))}` });

const b = await launch(), page = await b.newPage(); page.on("pageerror", (e) => problems.push(e.message)); await route(page, { "/kit/": KIT, "/bi/": SRC, "/work/": TMP }); await page.goto("http://mfk.local/"); await page.evaluate(async () => { window.V = await import("/bi/carousel.js"); await window.V.init(); });
const files = [], qa = { slug, url, slides: [] };
for (const [i, s] of all.entries()) { const f = path.join(OUT, `${slug}-${String(i + 1).padStart(2, "0")}.png`), r = await page.evaluate((a) => window.V.draw(a, 2), { ...s, name: maker.name, craft: maker.craft, line: maker.line }), row = { file: path.basename(f), kind: s.kind, problems: r.problems }; fs.writeFileSync(f, Buffer.from(r.url.split(",")[1], "base64"));
  if (s.kind === "cta") { row.qr = decode(f, 1080, 1350); if (row.qr !== url) r.problems.push(`QR reads ${row.qr}`); } problems.push(...r.problems.map((x) => `slide ${i + 1}: ${x}`)); qa.slides.push(row); files.push(f); console.log(`→ ${rel(f)}  ${s.kind}${s.kind === "cta" ? `  QR ${row.qr === url ? "ok" : "FAILED"}` : ""}`); }
await b.close(); const cols = Math.min(5, files.length), sheet = path.join(OUT, `${slug}-sheet.png`); ff([...files.flatMap((f) => ["-i", f]), "-filter_complex", files.map((_, i) => `[${i}]scale=432:540:flags=lanczos[s${i}]`).join(";") + ";" + files.map((_, i) => `[s${i}]`).join("") + `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * 444}_${Math.floor(i / cols) * 552}`).join("|")}:fill=0x222222`, "-frames:v", "1", "-fflags", "+bitexact", sheet]); console.log(`→ ${rel(sheet)}`);
if (set.caption) fs.writeFileSync(path.join(OUT, "caption.md"), `# Caption\n\n${set.caption.join("\n\n")}\n`);
fs.writeFileSync(path.join(OUT, "qa.json"), JSON.stringify({ ...qa, problems }, null, 2) + "\n"); fs.rmSync(TMP, { recursive: true, force: true }); if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
