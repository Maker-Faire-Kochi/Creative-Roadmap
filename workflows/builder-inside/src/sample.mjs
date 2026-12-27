// The sample's two clips, made on the spot so the workflow can be tried and tested without anyone's footage: a slow move over
// two scenes of the 8-bit kit with a voice-like tone in bursts. They stand in for a maker's clips; no real person is shown.
import fs from "node:fs"; import path from "node:path"; import { REPO, ff } from "./paths.mjs";
export function sampleClips(dir) {
  fs.mkdirSync(dir, { recursive: true }); const make = (name, scene, sec, burst) => { const f = path.join(dir, name); ff(["-loop", "1", "-framerate", "30", "-t", String(sec), "-i", path.join(REPO, "assets/Makey-8bit-Universe/3-World/Sample-scenes", scene), "-f", "lavfi", "-t", String(sec), "-i", `aevalsrc='0.22*sin(2*PI*170*t+3*sin(2*PI*3*t))*(0.6+0.4*sin(2*PI*5*t))*gt(mod(t\\,2.4)\\,${burst})+0.004*(random(0)-0.5)':s=48000`, "-vf", `scale=-2:2100,crop=1080:1920:(iw-1080)*(0.35+0.3*t/${sec}):90,format=yuv420p`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "pcm_s16le", "-shortest", f]); return f; };
  return { talk: make("talk.mov", "Workshop.png", 9, 0.4), bench: make("bench.mov", "Fair-day.png", 5, 1.6) };
}
