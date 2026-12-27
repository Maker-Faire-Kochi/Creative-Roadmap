// The six free layouts (user, 2026-12-15: "instead of following the same template for every poster, be inventive
// where Makey and the text go"). A random string per round decides which poster gets which archetype, a random string
// per poster its variations (side, tilt, size): the Lenny's Newsletter (Chimala) random-string technique, variety from
// the string, judgment from the rules in compose.js. DESIGN.md § Layout explains each one.
import { POSES } from "./makey/poses.mjs";

export const ARCHES = ["peek", "hang", "leap", "giant", "side", "closeup"];
// the body language each archetype needs; the poster keeps its own eyes and marks (its feeling)
export const ARCH_POSE = {
  // head and both claws up at the edge he is peeking over; looking up toward the words
  peek: { arms: [{ raise: 1.4, bendZ: 2.05 }, { raise: 1.4, bendZ: 2.05 }], headYaw: -0.18, headTilt: -0.16, gaze: [-0.45, 0.45], legs: [{}, {}], bow: 0.05, twist: 0, sway: 0, crouch: 0, jump: 0 },
  // hanging from the top edge by both claws, legs dangling
  hang: { arms: [{ raise: 2.98, bendZ: -0.08 }, { raise: 2.98, bendZ: -0.08 }], legs: [{ lift: 0.25, knee: 0.55 }, { lift: -0.12, knee: 0.3 }], sway: 0.05, headTilt: 0.12, gaze: [0, -0.4], bow: 0, twist: 0, crouch: 0, jump: 0 },
  // a diagonal leap (the cheer jump), drawn tilted
  leap: { ...POSES.cheer, face: undefined },
  // leaning in from the left edge, one claw gripping it
  side: { arms: [{ raise: 0.3 }, { raise: 1.45, forward: 0.95, bend: 0.5 }], headRoll: -0.22, headYaw: 0.4, gaze: [0.55, 0.15], sway: -0.12, legs: [{}, {}], bow: 0.06, twist: 0.15, crouch: 0, jump: 0 },
  giant: null,   // the poster's own pose, small, standing on the huge words
  closeup: null, // the poster's own pose; only his face shows
};
export function archPose(poseName, arch) {
  const base = POSES[poseName], a = ARCH_POSE[arch];
  if (!base) throw new Error(`unknown pose "${poseName}" (src/makey/poses.mjs)`);
  if (!a) return base;
  const o = { ...base, ...a }; if (!a.face) o.face = base.face;
  // hand-anchored marks only make sense with the pose's own arms
  o.fx3 = (base.fx3 || []).filter((f) => !["wave", "point", "hop", "speed"].includes(f));
  return o;
}
