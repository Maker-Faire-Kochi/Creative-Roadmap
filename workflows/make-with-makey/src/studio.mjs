// Drives the real Poster Studio (workflows/motion-posters/vendor/poster-studio, its built dist/ served from this
// process on a free local port) to set the teaser: the headline, the Makey cut-out as an Object, the palette, and
// the cut-out's box per format. Exports the Studio's own PNG and, with video, its 8-second loop, plus the editable
// project JSON. Nothing in the submodule is changed; its palette red is swapped as it is served.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { STUDIO, rel } from "./paths.mjs";

const KEY = "maker-poster-studio-v1"; // the Studio's localStorage project
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml" };

/** Serves the Studio's dist/ on 127.0.0.1 at a port the OS picks (no fixed port to collide on). */
async function serve() {
  const dist = path.join(STUDIO, "dist");
  if (!fs.existsSync(path.join(dist, "index.html"))) throw new Error("Poster Studio not built: git submodule update --init && (cd workflows/motion-posters/vendor/poster-studio && npm install && npm run build)");
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const f = path.resolve(dist, p === "/" ? "index.html" : p.slice(1));
    if (!f.startsWith(dist + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
    // The campaign red (guidelines/UPSTREAM.md § Local deviations): the pinned Studio still has #ED1C24 in its palettes.
    // Only the palettes change; the logo artwork in the same bundle keeps its own red. Drop this once the submodule has it.
    if (f.endsWith(".js")) return res.end(fs.readFileSync(f, "utf8").replace(/\b((?:bg|fg):\s*["'`])#ED1C24/gi, "$1#EA002A"));
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok, no) => server.once("error", no).listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

/** Returns { format: { png, video? } } and writes <slug>.project.json into dir. */
export async function studioExports(browser, spec, { cutout, dir, video }) {
  const own = process.env.STUDIO_URL ? null : await serve();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  try {
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.error("page error:", e.message));
    const ready = () => page.waitForSelector("#loading", { state: "hidden", timeout: 30000 }).catch(() => {});
    await page.goto(process.env.STUDIO_URL || own.url);
    await page.evaluate(() => localStorage.clear());
    await page.reload(); await ready();
    const setRange = (sel, v) => page.$eval(sel, (el, v) => { el.value = v; for (const t of ["input", "change"]) el.dispatchEvent(new Event(t, { bubbles: true })); }, String(v));
    await page.fill("#headline", spec.headline);
    await page.fill("#detail", spec.detail || " "); // a space: an empty field would bring the Studio's default line back
    await page.setInputFiles("#image-file", cutout);
    await page.waitForSelector("#image-loaded:not([hidden])", { timeout: 30000 });
    await page.click('[data-image-layout="cutout"]');
    await setRange("#image-size", spec.makey.cutoutSize);
    await setRange("#image-reaction", spec.makey.reaction);
    // The palette select is in the Poster properties: select the Poster layer first.
    const posterLayer = page.locator("button, [role=button]").filter({ hasText: /^Poster$/ }).first();
    if (await posterLayer.count()) await posterLayer.click();
    await page.selectOption("#palette", spec.studio.palette);
    await page.waitForTimeout(800); // the Studio saves its project on a short timer

    const save = async (btn, file) => {
      const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }), (async () => { await page.click("#export-menu-toggle"); await page.click(btn); })()]);
      await dl.saveAs(file); console.log(rel(file));
    };
    const out = {};
    for (const [name, f] of Object.entries(spec.formats)) {
      // Makey stands in the free space under the headline so it never covers a letter. The box is in fractions of
      // the poster (centre x/y, width); the Studio keeps one per layout.
      await page.evaluate(({ k, format, box, size, direction }) => {
        const p = JSON.parse(localStorage.getItem(k));
        if (p.state.direction !== direction) throw new Error(`Studio direction is ${p.state.direction}, the spec says ${direction}`);
        p.state.format = format;
        p.state.media.freePlacement = true;
        p.state.media.boxes = { ...p.state.media.boxes, cutout: { cx: box.cx, cy: box.cy, w: box.w, h: box.w } };
        p.drafts[direction].footer.text.size = size;
        localStorage.setItem(k, JSON.stringify(p));
      }, { k: KEY, format: f.studio, box: f.cutout, size: spec.studio.detailSize, direction: spec.studio.direction });
      await page.reload(); await ready();
      await page.waitForTimeout(800);
      const base = path.join(dir, `${spec.slug}-${name}`);
      out[name] = { png: `${base}.png` };
      await save("#export-png", out[name].png);
      if (video) {
        await page.click("#export-menu-toggle"); await page.click("#export-video");
        await page.waitForSelector("#download-video:not([hidden])", { timeout: 120000 });
        const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#download-video")]);
        out[name].video = `${base}${path.extname(dl.suggestedFilename()) || ".mp4"}`;
        await dl.saveAs(out[name].video); console.log(rel(out[name].video));
        await page.keyboard.press("Escape"); await page.click("#cancel-video").catch(() => {});
      }
    }
    const project = await page.evaluate((k) => localStorage.getItem(k), KEY);
    if (project) fs.writeFileSync(path.join(dir, `${spec.slug}.project.json`), project);
    return out;
  } finally { await ctx.close(); own?.close(); }
}
