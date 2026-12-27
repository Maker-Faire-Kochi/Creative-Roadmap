// The ending: the last frame dims, BuilderInside × Maker Faire Kochi, then the red panel sweeps up with the call to action in the
// Poster Studio's letters (ending.js draws it). Used by build.mjs.
import path from "node:path"; import { spawn } from "node:child_process";
import { openStudioPage } from "../../live-action/src/studio-page.mjs"; import { launch, route, png } from "./browser.mjs";
import { SRC, KIT, FPS, W, H } from "./paths.mjs";
export const SWEEP = 2.7, CALL = SWEEP + 0.2, length = (cta) => (cta.headline ? 8 : 3.6);
export const ENC = ["-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];
/** last: the footage's last frame, a PNG named last.png. Writes a silent video, and returns { problems } */
export async function endCard({ cta, last, file, scale, crf }) {
  const red = !!cta.headline, problems = []; let studio, page;
  if (red) { ({ browser: studio, page } = await openStudioPage()); page.on("pageerror", (e) => problems.push(`end card: ${e.message}`)); await page.evaluate(async () => { window.O = await import("/x/opener.mjs"); }); await page.evaluate((p) => window.O.init(p), { width: W, height: H, fps: FPS, loop: 4, text: cta.headline, fg: "#FFFFFF", bg: "#EA002A", settings: {}, rect: { x: 44, y: 440, w: 992, h: 640 }, rowGap: 0.16, inDur: 0.5, energy: 1, curve: "smooth" }); }
  const b = await launch(), v = await b.newPage(); v.on("pageerror", (e) => problems.push(`end card: ${e.message}`)); await route(v, { "/kit/": KIT, "/bi/": SRC, "/tmp/": path.dirname(last) }); await v.goto("http://mfk.local/");
  problems.push(...await v.evaluate(async (a) => { window.V = await import("/bi/ending.js"); return window.V.init(a); }, { cta, scale, sweep: SWEEP, call: CALL }));
  const shot = async (t) => png(v, { t, call: red && t >= SWEEP ? await page.evaluate((i) => window.O.frame(i), Math.max(0, Math.round((t - CALL) * FPS))) : null });
  const p = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,setsar=1", "-c:v", "libx264", "-preset", "veryfast", "-crf", String(crf), ...ENC, file], { stdio: ["pipe", "inherit", "inherit"] }), done = new Promise((r, j) => p.on("close", (c) => (c ? j(new Error(`ffmpeg ${c}`)) : r())));
  for (let i = 0; i < Math.round(length(cta) * FPS); i++) if (!p.stdin.write(await shot(i / FPS))) await new Promise((r) => p.stdin.once("drain", r));
  p.stdin.end(); await done; await Promise.all([b.close(), studio?.close()]); return { problems };
}
