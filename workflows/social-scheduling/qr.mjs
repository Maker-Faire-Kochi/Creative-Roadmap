// Decode the QR codes in an image or a video frame, so the URL a post carries is checked before release.
// usage: node qr.mjs <file.png|jpg|mp4> [--at=SECONDS]   → JSON list of decoded URLs on stdout
// A video is read at --at (default: 1 s before its end, where the CTA end card sits). jsQR finds one code per
// image, so the frame is also read in halves and quarters to catch a second code (the live-action end card has two).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';

const [file, ...opts] = process.argv.slice(2);
if (!file) { console.error('usage: node qr.mjs <file> [--at=SECONDS]'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mfk-qr-'));
const png = path.join(tmp, 'frame.png');
const isVideo = /\.(mp4|mov|webm)$/i.test(file);
let at = opts.find((o) => o.startsWith('--at='))?.slice(5);
if (isVideo && at === undefined) {
  const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }));
  at = Math.max(0, dur - 1).toFixed(2);
}
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...(isVideo ? ['-ss', String(at)] : []), '-i', file, '-frames:v', '1', png]);
const img = PNG.sync.read(fs.readFileSync(png));
fs.rmSync(tmp, { recursive: true, force: true });

function read(x, y, w, h) {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let r = 0; r < h; r++) out.set(img.data.subarray(((y + r) * img.width + x) * 4, ((y + r) * img.width + x + w) * 4), r * w * 4);
  return jsQR(out, w, h)?.data ?? null;
}
const { width: W, height: H } = img;
const regions = [[0, 0, W, H], [0, 0, W >> 1, H], [W >> 1, 0, W - (W >> 1), H], [0, 0, W, H >> 1], [0, H >> 1, W, H - (H >> 1)]];
for (const qx of [0, 1]) for (const qy of [0, 1]) regions.push([qx * (W >> 1), qy * (H >> 1), W >> 1, H >> 1]);
const found = [...new Set(regions.map((r) => read(...r)).filter(Boolean))];
console.log(JSON.stringify(found));
