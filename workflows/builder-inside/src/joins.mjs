// The joins between the pieces, checked against the sound (user, 2026-12-29, on an iLab reel: "clips are still abruptly
// cut ... the urmi explainer was still speaking"; "a slight delay where the presenter gets ready, remove the gap").
// A spoken piece must end in a pause after its last word, and start on speech: not on dead air, not mid-sentence. The
// pauses are live-action's voice breaks (measured against each clip's own noise floor), so this needs no transcript.
// A join the user accepts as it is carries their words in the piece's `join` and is not checked.
import { voiceBreaks } from "../../live-action/src/voice.mjs";

export const DEAD_AIR = 0.6; // seconds of nobody speaking at a piece's start that the viewer notices
export const TAIL = 0.15; // where a piece should end after the last word
const near = 0.03;

/** Problems at the joins of `pieces` ({ clip, from, to, sound?, join? }, seconds in the clip); `fileOf(clip)` is its file. */
export function joinProblems(pieces, fileOf) {
  const breaks = new Map(), out = [];
  pieces.forEach((p, i) => {
    if ((p.sound || "voice") !== "voice" || p.join) return;
    if (!breaks.has(p.clip)) { try { breaks.set(p.clip, voiceBreaks(fileOf(p.clip), { max: 30 }).pauses); } catch { breaks.set(p.clip, null); } }
    const pauses = breaks.get(p.clip);
    if (!pauses) return;
    const at = `piece ${i + 1} (${p.clip} ${p.from}–${p.to})`, s = (t) => t.toFixed(2);
    const pauseAt = (t) => pauses.find(([a, b]) => t >= a - near && t <= b + near);
    // the end: in a pause, after the sentence
    if (!pauseAt(p.to)) {
      const next = pauses.find(([a]) => a > p.to), prev = [...pauses].reverse().find(([a]) => a < p.to && a > p.from);
      out.push(`${at} ends while someone is still speaking: end it after the sentence, at ${next ? s(next[0] + TAIL) : "the clip's end"}` +
        `${prev ? `, or before it, at ${s(prev[0] + TAIL)}` : ""} (or put the user's words accepting this join in its "join")`);
    }
    // the start: on speech
    const quiet = pauseAt(p.from);
    if (quiet && quiet[1] - p.from > DEAD_AIR && quiet[1] < p.to) out.push(`${at} starts with ${(quiet[1] - p.from).toFixed(1)} s before anyone speaks (dead air, someone getting ready): start it at ${s(Math.max(p.from, quiet[1] - 0.1))}`);
    if (!quiet) {
      const before = [...pauses].reverse().find(([, b]) => b <= p.from);
      if (before && p.from - before[1] > 0.25) out.push(`${at} starts in the middle of a sentence: start it at ${s(Math.max(0, before[1] - 0.1))}, where that sentence begins`);
    }
  });
  return out;
}
