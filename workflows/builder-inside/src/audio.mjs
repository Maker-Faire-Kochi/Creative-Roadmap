// The sound of a reel (and of a How things work episode, which imports this), from the pieces of the cut: the voice cleaned, everyone brought to one level, then mastered.
//   voice    90% cleaned + 10% as recorded, so the pauses don't go dead
//   natural  half and half: a laugh, a demo, a machine running
//   music    as recorded, never through the cleaner (it wrecks music), 2 dB under the voice
// Levels: voice -14 LUFS (`lufs`), music 2 dB under it, peaks limited to about -1.9 dBFS. (Values from the reels of December 2026.)
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { execFileSync, spawnSync } from "node:child_process";
import { SRC, cache, ff } from "./paths.mjs";
import { fail } from "../../../config/mfk.mjs";
export const RATE = 48000, WET = { voice: 0.9, natural: 0.5, music: 0 };
const MODEL = { url: "https://huggingface.co/starkdmi/MossFormer2_SE_48K_MLX/resolve/ccd0ded00e26f38e9f5b0ba21608aa6a0bcd6434/model_fp32.safetensors", sha256: "8e47b75ca25dc402db5420c45c868544da8d2ac43b21a919197da113d4d81313" }; // Apache-2.0
/** seconds of a file as mono float samples, exactly n of them */
export function read(file, from, n) {
  const b = execFileSync("ffmpeg", ["-v", "error", ...(from ? ["-ss", String(from)] : []), "-i", file, "-vn", "-ac", "1", "-ar", String(RATE), "-af", `aresample=${RATE},apad,atrim=end_sample=${n}`, "-f", "f32le", "-"], { maxBuffer: 1 << 30 }), o = new Float32Array(n);
  o.set(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + Math.min(b.length, n * 4)))); return o;
}
export function write(file, x) {
  const b = Buffer.alloc(44 + x.length * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2); fs.writeFileSync(file, b);
}
async function mossformer(inp, outp) {
  const dir = cache("mossformer2-48k"), f = path.join(dir, "model.safetensors"); fs.mkdirSync(dir, { recursive: true });
  // the cleaned voice is kept by the hash of what went in: cleaning takes about half as long as the voice lasts, once
  const key = crypto.createHash("sha256").update(MODEL.sha256).update(fs.readFileSync(path.join(SRC, "denoise.py"))).update(fs.readFileSync(inp)).digest("hex"), kept = cache("voices", `${key}.wav`); if (fs.existsSync(kept)) return void fs.copyFileSync(kept, outp);
  if (process.platform !== "darwin" || process.arch !== "arm64") fail('clean "mossformer2" needs a Mac with Apple silicon: set "clean": "afftdn" in the spec');
  if (spawnSync("uv", ["--version"]).error) fail('clean "mossformer2" runs through uv: install it (docs.astral.sh/uv), or set "clean": "afftdn" in the spec');
  if (!fs.existsSync(f)) {
    console.log("  getting the voice cleaner's model (221 MB, once)"); const r = await fetch(MODEL.url); if (!r.ok) fail(`the voice cleaner's model: HTTP ${r.status}`);
    const b = Buffer.from(await r.arrayBuffer()), sha = crypto.createHash("sha256").update(b).digest("hex"); if (sha !== MODEL.sha256) fail(`the voice cleaner's model: sha256 is ${sha}, expected ${MODEL.sha256}`); fs.writeFileSync(f, b);
  }
  fs.writeFileSync(path.join(dir, "config.json"), "{}"); execFileSync("uv", ["run", "-q", "--python", "3.12", "--with", "mlx-audio==0.6.13", "python", path.join(SRC, "denoise.py"), inp, outp, dir], { stdio: ["ignore", "ignore", "inherit"] });
  fs.mkdirSync(path.dirname(kept), { recursive: true }); const part = `${kept}.${process.pid}`; fs.copyFileSync(outp, part); fs.renameSync(part, kept);
}
/** one level for everyone: the voiced 50 ms blocks within ±0.6 s are moved towards -20 dB, slowly, by -8 to +12 dB */
function level(x) {
  const h = RATE / 20, m = Math.floor(x.length / h), p = new Float64Array(m), g = new Float64Array(m); for (let i = 0; i < m; i++) { let s = 0; for (let k = i * h; k < (i + 1) * h; k++) s += x[k] * x[k]; p[i] = s / h; }
  const db = (v) => 10 * Math.log10(v + 1e-12);
  for (let i = 0; i < m; i++) { g[i] = i ? g[i - 1] : 0; for (const k of [12, 40]) { let s = 0, n = 0; for (let j = Math.max(0, i - k); j <= Math.min(m - 1, i + k); j++) if (db(p[j]) > -42) { s += p[j]; n++; } if (n >= 6) { g[i] = Math.max(-8, Math.min(12, 0.85 * (-20 - db(s / n)))); break; } } }
  const win = Array.from({ length: 17 }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 16)), sum = win.reduce((a, b) => a + b, 0), sm = g.map((_, i) => win.reduce((a, w, j) => a + w * g[Math.max(0, Math.min(m - 1, i + j - 8))], 0) / sum), y = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) { const t = Math.max(0, Math.min(m - 1, i / h - 0.5)), a = Math.floor(t), b = Math.min(m - 1, a + 1); y[i] = x[i] * 10 ** ((m ? sm[a] + (sm[b] - sm[a]) * (t - a) : 0) / 20); } return y;
}
const loudness = (f, af) => { const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", f, "-af", `${af}ebur128`, "-f", "null", "-"], { encoding: "utf8" }).stderr, m = [...r.matchAll(/I:\s+(-?[\d.]+|-inf|nan) LUFS/g)].at(-1); return m && Number.isFinite(+m[1]) && +m[1] > -69 ? +m[1] : null; };
/** pieces: [{ x: samples, sound }], extra: [{ x, at (samples), gain }] (a cutaway's own sound) → the mastered track; returns a one-line report */
export async function master(pieces, extra, file, tmp, { clean = "mossformer2", even = true, lufs = -14 } = {}) {
  const n = pieces.reduce((a, p) => a + p.x.length, 0), raw = new Float32Array(n), wet = new Float32Array(n), isMusic = new Uint8Array(n); let at = 0;
  for (const p of pieces) { const fade = Math.min(384, p.x.length >> 1); for (let i = 0; i < p.x.length; i++) { raw[at + i] = p.x[i] * Math.min(1, (i + 1) / fade, (p.x.length - i) / fade); wet[at + i] = WET[p.sound]; isMusic[at + i] = p.sound === "music"; } at += p.x.length; }
  const inp = path.join(tmp, "voice-in.wav"), outp = path.join(tmp, "voice-clean.wav"); let speech = raw;
  if (clean !== "none") {
    write(inp, raw.map((v, i) => (isMusic[i] ? 0 : v * 0.5))); // -6 dB of headroom, and no music
    if (clean === "mossformer2") await mossformer(inp, outp); else ff(["-i", inp, "-af", "highpass=f=75,afftdn=nr=12:nf=-40", "-c:a", "pcm_s16le", outp]);
    const c = read(outp, 0, n); speech = raw.map((v, i) => (1 - wet[i]) * v + wet[i] * c[i] * 2);
  }
  let v = speech.map((s, i) => (isMusic[i] ? 0 : s)); if (even) v = level(v); for (const e of extra) for (let i = 0; i < e.x.length && e.at + i < n; i++) v[e.at + i] += e.x[i] * e.gain;
  const V = path.join(tmp, "voice.wav"), M = path.join(tmp, "music.wav"), C = "highpass=f=75,acompressor=threshold=-24dB:ratio=1.8:attack=12:release=180:knee=6,", P = "pan=stereo|c0=c0|c1=c0"; write(V, v); write(M, raw.map((s, i) => (isMusic[i] ? s : 0)));
  const lv = loudness(V, `${C}${P},`), lm = loudness(M, `${P},`), gv = lv === null ? 0 : Math.min(30, lufs - lv), gm = lm === null ? 0 : Math.min(30, lufs - 2 - lm);
  ff(["-i", V, "-i", M, "-filter_complex", `[0]${C}volume=${gv.toFixed(2)}dB[a];[1]volume=${gm.toFixed(2)}dB[b];[a][b]amix=inputs=2:normalize=0,aresample=192000,alimiter=limit=0.8:level=0:latency=1,aresample=${RATE},${P},atrim=end_sample=${n}`, "-c:a", "pcm_s24le", file]);
  return `voice ${lv === null ? "none" : `${lv.toFixed(1)} → ${lufs} LUFS`}${lm === null ? "" : `, music ${lm.toFixed(1)} → ${lufs - 2} LUFS`}, cleaner: ${clean}`;
}
