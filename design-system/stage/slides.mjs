// The slides of a General carousel in the look the awareness carousels use (the pre-event campaign's slide composer, imported
// unchanged): a Studio Sans cover on red, one Anton statement and one picture per inside slide in the red clipped-corner frame,
// and a call to action with the link on a white plate, the QR (decoded back), the border lockup and Makey.
// Shared by event-announcements' carousel.mjs and how-things-work's; builder-inside takes decode and qrSVG. The Makeys are posed with stage.js, beside it.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { createRequire } from "node:module"; import { REPO } from "../../config/mfk.mjs";
import { route } from "../../workflows/make-with-makey/src/browser.mjs";
import { FORMS, LOOK } from "../../workflows/make-with-makey-pre-event/content/pieces.mjs";
import { compose, rules } from "../../workflows/make-with-makey-pre-event/src/compose.mjs";
import { renderArt } from "../../workflows/make-with-makey-pre-event/src/art.mjs";
import { BRAND, GUIDELINES, STUDIO } from "../../workflows/make-with-makey-pre-event/src/paths.mjs";
const SRC = import.meta.dirname, ANIM = path.join(REPO, "workflows/makey-animations/src"), req = createRequire(path.join(REPO, "workflows/make-with-makey/package.json")); // packages from make-with-makey
const QR = req("qrcode"), jsQR = req("jsqr"), PRE = path.join(REPO, "workflows/make-with-makey-pre-event/src");
export const FORMATS = { post: "carousel", story: "story" };
/** the text of the QR in a picture, or null */
export const decode = (f, w, h) => { const r = execFileSync("ffmpeg", ["-v", "error", "-i", f, "-vf", `scale=${w}:${h}`, "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 << 20 }); return jsQR(new Uint8ClampedArray(r.buffer, r.byteOffset, r.length), w, h)?.data || null; };
export const qrSVG = (url) => QR.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 4, color: { dark: "#1b1b1b", light: "#ffffff" } });
/** in the page: a canvas → [PNG data URL, width, height], trimmed to what is drawn on it */
export const TRIM = `(c) => { const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; const g = o.getContext("2d", { willReadFrequently: true }); g.drawImage(c, 0, 0);
  const d = g.getImageData(0, 0, o.width, o.height).data; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) if (d[(y * o.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const t = document.createElement("canvas"); t.width = x1 - x0 + 1; t.height = y1 - y0 + 1; t.getContext("2d").drawImage(o, -x0, -y0); return [t.toDataURL(), t.width, t.height]; }`;
const CSS = ".lines{white-space:nowrap;text-wrap:nowrap}#cta-line,[data-id=cta-line]{text-transform:none!important}"; // the link stays in lower case

export function slideKit({ b, slug, CACHE, problems }) {
  const keep = (id, [url, w, h]) => { const f = path.join(CACHE, `${slug}-${id}.png`); fs.writeFileSync(f, Buffer.from(url.split(",")[1], "base64")); return { file: f, w, h }; };
  return {
    keep,
    /** design-system models: { id: { props, do, frame, t } } → { id: { file, w, h } } */
    models: (props) => renderArt(b, props, { cache: CACHE }),
    /** the official Makey, one or several, on a transparent ground, trimmed to his pixels */
    async makeys(id, list) {
      const p = await b.newPage({ viewport: { width: 1600, height: 1400 }, deviceScaleFactor: 2 }); p.on("pageerror", (e) => problems.push(`${id}: ${e.message}`));
      await route(p, { "/anim/": ANIM, "/ann/": SRC }); await p.goto("http://mfk.local/");
      const got = await p.evaluate(async ([list, trim]) => { const S = await (await import("/ann/stage.js")).stage({ W: 1600, H: 1400, dpr: 2, ground: "#fff" }); for (const [pose, at] of list) S.makey(pose, at); S.render(); return (0, eval)(trim)(S.rd.domElement); }, [list, TRIM]);
      await p.close(); return keep(id, got);
    },
    /** Writes <slug>-<format>-NN.png and a strip per format. slides: [{ say, art, over }]; `over` and `cover.over` are HTML
     *  laid on the finished slide: a string, or a function of { form, story, flip, box } (box: where the picture is). Returns the checks by file name. */
    async draw({ OUT, name, fmts, stills, url, urlShown, cover, cta, slides: inside, pictureFirst, said }) {
      const files = {}, svg = await qrSVG(url), art = (id) => `/art/${path.basename(stills[id].file)}`;
      for (const fmt of fmts) {
        const id = FORMATS[fmt], form = FORMS[id], piece = { ...LOOK, n: 0, name }, rule = rules(piece, form), story = fmt === "story", made = []; let html = "";
        const slides = [{ kind: "cover", callout: cover.words, textOnly: true, over: cover.over }, ...inside.map((s, i) => ({ kind: "point", head: s.say, art: s.art, over: s.over, flip: i % 2 === (pictureFirst === false ? 1 : 0), headH: story ? 560 : 430, headCls: "lines" })), { kind: "cta", cta: cta.words, ctaMaxh: story ? 700 : 560, body: urlShown, plate: true, art: "cta" }];
        const pg = await b.newPage({ viewport: { width: form.w, height: form.h }, deviceScaleFactor: 2 }); pg.on("pageerror", (e) => problems.push(`${fmt}: ${e.message}`));
        await pg.route("http://mfk.local/**", (r) => {
          const u = decodeURIComponent(new URL(r.request().url()).pathname); if (u === "/slide.html") return r.fulfill({ body: html, contentType: "text/html; charset=utf-8" });
          const hit = [["/brand/", BRAND], ["/guidelines/", GUIDELINES], ["/studio/", STUDIO], ["/art/", CACHE], ["/src/", PRE]].find(([p]) => u.startsWith(p)), f = hit && path.join(hit[1], u.slice(hit[0].length));
          return f && fs.existsSync(f) ? r.fulfill({ path: f, contentType: /\.m?js$/.test(f) ? "text/javascript" : undefined }) : r.fulfill({ status: 404 });
        });
        for (const [i, s] of slides.entries()) {
          html = compose(piece, id, form, s, art).replace("</style>", `${CSS}</style>`);
          if (s.kind === "cover") html = html.replace('data-tall="1.42"', `data-tall="${cover.tall ?? 1.5}"`);
          if (s.kind === "cta") html = html.replace(/<[^>]*id="cta-line"[^>]*>/, (m) => { const n = m.replace(/data-fit="\d+"/, 'data-fit="88"'); if (n === m) throw new Error(`the pre-event kit changed its cta-line: ${m}`); return n; });
          await pg.goto("http://mfk.local/slide.html"); await pg.evaluate(async (f) => { window.B = await import("/src/browser.mjs"); await window.B.setup(0, f); }, rule.fontsLoaded);
          const issues = await pg.evaluate((r) => window.B.qa(r), rule), f = path.join(OUT, `${slug}-${fmt}-${String(i + 1).padStart(2, "0")}.png`), row = { issues };
          if (s.over) await pg.evaluate(async (h) => { document.getElementById("page").insertAdjacentHTML("beforeend", h); await document.fonts.ready; }, typeof s.over === "function" ? s.over({ form, story, flip: s.flip, box: await pg.evaluate(() => { const a = document.getElementById("art")?.getBoundingClientRect(); return a && { x: a.left, y: a.top, w: a.width, h: a.height }; }) }) : s.over);
          if (s.kind === "cta") await pg.evaluate((svg) => { const l = [...document.images].find((x) => /logo/i.test(x.src)).getBoundingClientRect(), q = document.createElement("div"); q.style.cssText = `position:absolute;left:${l.left}px;top:${l.top - 28 - 280}px;width:280px;height:280px`; q.innerHTML = svg; document.getElementById("page").appendChild(q); }, svg);
          await pg.screenshot({ path: f }); made.push(f);
          if (s.kind === "cta") { row.qr = decode(f, form.w, form.h); row.qrOk = row.qr === url; if (!row.qrOk) problems.push(`QR of ${path.basename(f)}: ${row.qr}`); }
          if (issues.length) problems.push(`${path.basename(f)}: ${issues.join(" | ")}`); files[path.basename(f)] = row; said(f, issues.length ? `  ${issues.join(" | ")}` : s.kind === "cta" ? `  QR ${row.qrOk ? "ok" : "FAILED"}` : "");
        }
        await pg.close(); const strip = path.join(OUT, `${slug}-${fmt}-strip.png`);
        execFileSync("ffmpeg", ["-v", "error", "-y", ...made.flatMap((f) => ["-i", f]), "-filter_complex", made.map((_, i) => `[${i}]scale=360:-1,pad=iw+10:ih:0:0:gray[v${i}]`).join(";") + ";" + made.map((_, i) => `[v${i}]`).join("") + `hstack=${made.length}`, "-frames:v", "1", strip]); said(strip);
      }
      return files;
    },
  };
}
