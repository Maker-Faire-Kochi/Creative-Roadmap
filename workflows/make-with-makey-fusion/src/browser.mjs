// Headless Chrome with a fake origin (http://mfk.local) that serves the composers, the Poster Studio's lettering
// modules, the repo's brand files and Three.js, so the pages can import them as ES modules. Extra roots can be added
// by other workflows (makey-animations serves its own /anim/ beside these).
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
import { SRC, REPO, STUDIO, THREE_DIR, CHROME } from "./paths.mjs";
const { chromium } = createRequire(path.join(SRC, "../package.json"))("playwright-core");
export const ROOTS = { "/studio/": STUDIO, "/src/": SRC, "/repo/": REPO, "/three/": THREE_DIR };
const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".ttf": "font/ttf", ".otf": "font/otf", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml" };
const PAGE = "<!doctype html><meta charset=utf-8><script type=importmap>{\"imports\":{\"three\":\"/three/build/three.module.js\"}}</script><body style='margin:0'></body>";
export async function route(page, extra = {}) {
  const roots = { ...ROOTS, ...extra };
  await page.route("http://mfk.local/**", (r) => {
    const u = decodeURIComponent(new URL(r.request().url()).pathname);
    if (u === "/") return r.fulfill({ body: PAGE, contentType: "text/html" });
    const root = Object.keys(roots).sort((a, b) => b.length - a.length).find((k) => u.startsWith(k)), file = root && path.join(roots[root], u.slice(root.length));
    if (!file || !fs.existsSync(file)) return r.fulfill({ status: 404 });
    r.fulfill({ path: file, contentType: TYPES[path.extname(file)] || "application/octet-stream" });
  });
}
export function preflight() {
  for (const [what, f, fix] of [["the Poster Studio submodule", path.join(STUDIO, "src/treatment.js"), "git submodule update --init"], ["Three.js", path.join(THREE_DIR, "build/three.module.js"), "npm --prefix design-system install"]])
    if (!fs.existsSync(f)) throw new Error(`${what} is missing (${path.relative(REPO, f)}): run ${fix}`);
}
// the last two flags make the page's drawing repeatable: without them about one render in six differed by 0.07% of its pixels (2026-12-27)
export const launch = () => { preflight(); return chromium.launch({ executablePath: CHROME, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--num-raster-threads=1", "--disable-gpu-rasterization"] }); };
