// The 8-bit sound effects, synthesised here the way an 8-bit console made them (no samples, nothing downloaded): two pulse
// waves, a stepped triangle and a noise register, with volume in 16 levels and pitch and volume changing 60 times a second.
//   chipTrack(cues, seconds, file)    cues: [{ chip: <a name in SOUNDS>, at: seconds, vol }] → a 48 kHz stereo WAV
//   storyCues(poster, beats, rate)    the motion story's cues, on the beats and motion frames of poster.js
import fs from "node:fs";
const SR = 48000, OS = 4, hz = (m) => 440 * 2 ** ((m - 69) / 12); // OS: oversampling, so the hard edges don't alias
// a note: [start, length, midi from, midi to (default: the same), wave p12|p25|p50|tri|noise, volume, decay (volume left at the end, 0–1)]
const run = (notes, step, len, wave, vol, end = 0.2) => notes.map((m, i) => [i * step, len, m, m, wave, vol, end]);
export const SOUNDS = {
  step: [[0, 0.035, 58, 46, "tri", 0.7, 0.2], [0, 0.025, 96, 96, "noise", 0.16, 0]],
  land: [[0, 0.11, 55, 31, "tri", 0.9, 0.2], [0, 0.07, 84, 72, "noise", 0.35, 0]],
  hop: [[0, 0.16, 62, 86, "p25", 0.35, 0.3]],
  blip: [[0, 0.05, 81, 81, "p50", 0.32, 0.5]],
  build: run([62, 64, 66, 69, 71, 74, 76, 78, 81, 83], 0.06, 0.045, "p25", 0.28), // the headline, row by row: 0.6 s
  pip: run([86, 93], 0.05, 0.06, "p25", 0.28),
  coin: [[0, 0.07, 83, 83, "p50", 0.34, 0.8], [0.07, 0.34, 88, 88, "p50", 0.34, 0]],
  drop: [[0, 0.16, 90, 60, "p25", 0.3, 0.5], [0.16, 0.08, 50, 34, "tri", 0.8, 0.2]],
  scan: run([88, 95, 88, 95, 88, 95, 100], 0.05, 0.03, "p12", 0.24, 0.6),            // the QR draws in: 0.35 s
  select: run([74, 81], 0.06, 0.06, "p50", 0.3),
  ready: [...run([74, 78, 81, 86], 0.09, 0.09, "p25", 0.3, 0.6), [0.36, 0.5, 90, 90, "p25", 0.3, 0], [0.36, 0.5, 62, 62, "tri", 0.7, 0.1]],
  zap: [[0, 0.03, 100, 94, "noise", 0.2, 0.4], [0.03, 0.03, 98, 86, "p12", 0.14, 0]],
  glitch: [[0, 0.05, 90, 52, "p12", 0.32, 0.8], [0.05, 0.04, 70, 97, "p50", 0.26, 0.8], [0.1, 0.06, 88, 60, "noise", 0.3, 0.5], [0.17, 0.05, 61, 85, "p12", 0.3, 0.5], [0.23, 0.1, 95, 40, "p25", 0.28, 0]],
  fizzle: [[0, 0.12, 74, 62, "p50", 0.3, 0.7], [0.14, 0.24, 60, 41, "p50", 0.3, 0], [0.14, 0.2, 80, 64, "noise", 0.18, 0]],
  sweep: [[0, 0.5, 50, 92, "noise", 0.32, 0.4], [0, 0.5, 45, 81, "p12", 0.16, 0.6]],
};
const DUTY = { p12: 0.125, p25: 0.25, p50: 0.5 };
function voice([start, len, from, to, wave, vol, end], buf, at, gain) {
  const n = Math.round(len * SR), i0 = Math.round((at + start) * SR); let ph = 0, reg = 1, bit = 1;
  for (let k = 0; k < n && i0 + k < buf.length; k++) { const q = Math.min(1, Math.floor((k / SR) * 60) / Math.max(1, len * 60 - 1)), level = Math.round((1 + (end - 1) * q) * vol * 15 / 0.9) / 15, f = hz(from + (to - from) * q); let s = 0; // q moves in 1/60 s steps
    for (let o = 0; o < OS; o++) { ph += (wave === "noise" ? f * 8 : f) / SR / OS; if (ph >= 1) { ph %= 1; if (wave === "noise") { const x = (reg ^ (reg >> 1)) & 1; reg = (reg >> 1) | (x << 14); bit = reg & 1 ? 1 : -1; } }
      s += wave === "noise" ? bit : wave === "tri" ? Math.round((1 - 4 * Math.abs(ph - 0.5)) * 7.5) / 7.5 : ph < DUTY[wave] ? 1 : -1; }
    buf[i0 + k] += (s / OS) * level * gain * Math.min(1, (n - k) / 48); } } // the last millisecond closes, so nothing clicks
export function chipTrack(cues, seconds, file) {
  const N = Math.round(seconds * SR), mix = new Float32Array(N);
  for (const c of cues) { if (!SOUNDS[c.chip]) throw new Error(`no 8-bit sound "${c.chip}" (${Object.keys(SOUNDS).join(", ")})`); for (const v of SOUNDS[c.chip]) voice(v, mix, c.at, c.vol ?? 0.6); }
  const b = Buffer.alloc(44 + N * 4); b.write("RIFF", 0); b.writeUInt32LE(36 + N * 4, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(N * 4, 40);
  let dc = 0, prev = 0; for (let i = 0; i < N; i++) { dc = mix[i] - prev + 0.998 * dc; prev = mix[i]; const v = Math.round(Math.max(-1, Math.min(1, dc)) * 32767); b.writeInt16LE(v, 44 + i * 4); b.writeInt16LE(v, 46 + i * 4); } // the console's own high-pass takes the offset of narrow pulses away
  fs.writeFileSync(file, b); }
// what Makey does, by the kit's frame numbers: [first frame, sound, volume, repeat every n frames while he goes on]
const MOVES = { "Thumbs-up": [9, "pip", 0.5], Point: [11, "pip", 0.5], Press: [12, "blip", 0.5], Hooray: [6, "hop", 0.6], Cheer: [6, "hop", 0.6], Jump: [6, "hop", 0.6], Solder: [0, "zap", 0.35, 4], Fix: [0, "zap", 0.3, 8], Code: [0, "zap", 0.25, 3] };
export function storyCues(o, B, rate, T) {
  const cues = [0.12, 0.36, 0.6, 0.84, 1.08].map((at) => ({ chip: "step", at, vol: 0.5 })); const add = (chip, at, vol) => cues.push({ chip, at, vol });
  add("land", B.run[1], 0.55); if (o.kicker || o.title) add("blip", B.kicker, 0.5); add("build", B.head, 0.6); if (o.action) add("coin", B.tag, 0.6); if (o.qr !== false) { add("drop", B.card, 0.5); add("scan", B.qr + 0.05, 0.5); } if (o.urlShown) add("select", B.url, 0.55); add("ready", B.url + 0.5, 0.6);
  const [f, chip, vol, every] = MOVES[o.motion] || []; if (chip) for (let at = B.run[1] + f / rate; at < (every ? T - 0.5 : B.run[1] + (f + 1) / rate); at += (every || 1) / rate) add(chip, at, at < B.url + 1.4 ? vol : vol * 0.6);
  return cues.sort((a, b) => a.at - b.at); }
