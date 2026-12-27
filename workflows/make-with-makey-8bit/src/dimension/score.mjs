// node src/dimension/score.mjs <out.wav> [seconds]
// An original score for the dimension-shift reel, synthesised here (no samples, no outside music):
//  0–6.8 s   the comic dimension turning dark: a low D drone, timpani hits, a pulse that speeds up under the power
//            display, a minor-key brass-like stab when the villain steps out (3.0 s);
//  6.8–8.0   the blast: a sub drop, then a ring-out;
//  8.0–11.1  the pixel dimension: a square-wave chiptune in D minor (a sneaky bass line and a lead), a "fail" blip
//            at 9.15 s when his power fizzles;
//  11.1–16   the end card: the tune turns to D major, a fanfare on the landing (11.55 s), then a held chord.
import fs from "node:fs";
const out = process.argv[2], T = Number(process.argv[3] || 16), SR = 44100, N = Math.round(T * SR), L = new Float32Array(N), Rr = new Float32Array(N);
const hz = (m) => 440 * 2 ** ((m - 69) / 12), TAU = Math.PI * 2;
const add = (i, v, pan = 0) => { if (i < 0 || i >= N) return; L[i] += v * (1 - Math.max(0, pan)); Rr[i] += v * (1 + Math.min(0, pan)); };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const tone = (t0, dur, f, amp, { wave = "sine", atk = 0.01, rel = 0.1, pan = 0, slide = 0, vib = 0, duty = 0.5 } = {}) => {
  const i0 = Math.round(t0 * SR), n = Math.round((dur + rel) * SR); let ph = 0;
  for (let k = 0; k < n; k++) { const t = k / SR, fr = f * (1 + slide * Math.min(1, t / dur)) * (1 + vib * Math.sin(TAU * 5.5 * t)); ph += fr / SR;
    const env = Math.min(1, t / atk) * (t < dur ? 1 : Math.max(0, 1 - (t - dur) / rel)), p = ph % 1;
    const s = wave === "sine" ? Math.sin(TAU * p) : wave === "square" ? (p < duty ? 1 : -1) : wave === "tri" ? 1 - 4 * Math.abs(p - 0.5) : wave === "saw" ? 2 * p - 1 : rnd();
    add(i0 + k, s * amp * env, pan); } };
const timp = (t0, f = 55, amp = 0.55) => { const i0 = Math.round(t0 * SR); for (let k = 0; k < SR * 1.4; k++) { const t = k / SR, e = Math.exp(-t * 4.2); add(i0 + k, (Math.sin(TAU * f * t * (1 + 0.25 * Math.exp(-t * 18))) * 0.9 + rnd() * 0.15 * Math.exp(-t * 30)) * amp * e); } };
const brass = (t0, dur, notes, amp) => { for (const m of notes) for (const d of [-0.004, 0.004]) tone(t0, dur, hz(m) * (1 + d), amp / notes.length, { wave: "saw", atk: 0.06, rel: 0.5, pan: d * 60 }); };

// ---- the comic dimension: drone and pulse ----
for (const [m, a] of [[38, 0.16], [45, 0.08], [50, 0.05]]) tone(0, 6.8, hz(m), a, { atk: 1.5, rel: 0.2, vib: 0.002 });
timp(0.0, 55, 0.35); timp(1.6, 55, 0.3); timp(3.0, 49, 0.6); timp(3.45, 55, 0.4);
brass(3.0, 0.9, [50, 53, 57], 0.22); brass(3.9, 0.5, [49, 52, 56], 0.18);           // D minor → a diminished lean as he arrives
for (let t = 4.4, k = 0; t < 6.8; k++) { const gap = Math.max(0.12, 0.42 - k * 0.03); timp(t, 52 + (k % 2) * 3, 0.22 + 0.02 * k); t += gap; } // the pulse speeds up
for (let t = 5.0; t < 6.8; t += 0.125) tone(t, 0.06, hz(62 + ((t * 8) % 4 > 2 ? 1 : 0)), 0.05, { wave: "saw", rel: 0.04 }); // tremolo strings
// ---- the blast ----
{ const i0 = Math.round(6.82 * SR); for (let k = 0; k < SR * 1.3; k++) { const t = k / SR; add(i0 + k, Math.sin(TAU * (90 * Math.exp(-t * 3) + 30) * t) * 0.6 * Math.exp(-t * 2.2)); } }
// ---- the pixel dimension: chiptune ----
const bpm = 150, b8 = 60 / bpm / 2;
const bassM = [38, 38, 50, 38, 41, 41, 53, 41, 36, 36, 48, 36, 37, 37, 49, 45], leadM = [62, 0, 65, 64, 62, 0, 60, 0, 57, 0, 60, 62, 61, 0, 57, 0];
for (let i = 0, t = 8.0; t < 11.1; i++, t += b8) { tone(t, b8 * 0.8, hz(bassM[i % 16]), 0.09, { wave: "tri", rel: 0.02 }); if (t > 8.4 && leadM[i % 16] && !(t > 9.1 && t < 9.6)) tone(t, b8 * 0.7, hz(leadM[i % 16] + 12), 0.045, { wave: "square", duty: 0.25, rel: 0.03, pan: 0.2 });
  if (i % 4 === 2) { const i0 = Math.round(t * SR); for (let k = 0; k < SR * 0.05; k++) add(i0 + k, rnd() * 0.08 * Math.exp(-k / SR * 60)); } }
tone(9.15, 0.12, hz(70), 0.07, { wave: "square", slide: -0.6, rel: 0.05 }); tone(9.3, 0.2, hz(58), 0.07, { wave: "square", slide: -0.5, rel: 0.05 }); // the fizzle
tone(10.35, 0.35, hz(84), 0.05, { wave: "square", duty: 0.125, slide: -0.85, rel: 0.05 });                                           // he glitches away
// ---- the end card: D major ----
for (const [i, m] of [74, 78, 81, 86].entries()) tone(11.1 + i * 0.09, 0.08, hz(m), 0.05, { wave: "square", duty: 0.25, rel: 0.02 }); // the jump
for (const [dt, ms, d] of [[0, [62, 66, 69, 74], 0.18], [0.2, [62, 66, 69, 74], 0.1], [0.33, [64, 67, 71, 76], 0.12], [0.5, [66, 69, 74, 78], 1.8]]) for (const m of ms) tone(11.55 + dt, d, hz(m), 0.035, { wave: "square", duty: 0.5, rel: 0.25 });
for (let i = 0, t = 11.55; t < T - 0.6; i++, t += b8) tone(t, b8 * 0.8, hz([38, 50, 45, 50][i % 4]), 0.08, { wave: "tri", rel: 0.02 });
for (let t = 13.0; t < T - 0.6; t += b8 * 2) tone(t, b8 * 0.5, hz([74, 78, 81, 78][Math.round((t - 13) / (b8 * 2)) % 4]), 0.025, { wave: "square", duty: 0.125, rel: 0.02, pan: -0.2 });
timp(11.55, 55, 0.4);
// fade out, normalise, write 16-bit stereo WAV
let peak = 0; for (let i = 0; i < N; i++) { const f = Math.min(1, (N - i) / (SR * 0.6)); L[i] *= f; Rr[i] *= f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rr[i])); }
const g = 0.8 / peak, buf = Buffer.alloc(44 + N * 4); buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Rr[i] * g)) * 32767), 46 + i * 4); }
fs.writeFileSync(out, buf); console.log(`→ ${out}`);
