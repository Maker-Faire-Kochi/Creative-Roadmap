// Makey's pose library: the official Make: Makey acting with his whole body (legs, crouch, jump, bow,
// twist, sway, head), his eyes (face: makeyMake.js LIDS; gaze moves them on the dome) and 3D comic emanata (fx3).
// No mouth, no clothing, all red. Arms: [his right (viewer's left), his left], each { raise, forward, bend, bendZ }.
// Legs: [right, left], each { lift (+ forward), knee (+ bend), splay, foot }.
const DOWN = { raise: 0.12 }, HIP = { raise: 0.55, bendZ: -1.75, forward: 0.1 }, UP = { raise: 2.6, bendZ: 0.2 };
export const POSES = {
  cheer:   { face: "starry", fx3: ["burst", "sparkle"], arms: [UP, UP], jump: 0.5, legs: [{ lift: 0.55, knee: 1.2 }, { lift: 0.15, knee: 0.9 }], headTilt: -0.15, label: "Cheer (jump, star eyes)" },
  wave: { orbit: -1, face: "happy", fx3: ["wave", "heart", "linesR"], arms: [DOWN, { raise: 2.4, bendZ: 0.6 }], legs: [{}, { lift: -0.45, knee: 1.25 }], sway: 0.08, headRoll: -0.12, headYaw: 0.12, label: "Hello wave (heel kick)" },
  listen: { orbit: -1, face: "curious", gaze: [0.4, 0], fx3: ["sound", "notes", "lines"], arms: [{ raise: 0.35, forward: 0.4, bend: 0.9 }, { raise: 1.75, bendZ: 2.25 }], sway: -0.1, bow: 0.1, headRoll: 0.22, headYaw: 0.2, legs: [{ splay: 0.05 }, { lift: 0.1, knee: 0.25 }], label: "Listening (leans in)" },
  breathe: { face: "calm", fx3: ["breeze", "sparkle"], arms: [{ raise: 2.15, bendZ: -0.05 }, { raise: 2.15, bendZ: -0.05 }], bow: -0.16, headTilt: -0.32, legs: [{ splay: 0.08 }, { splay: 0.08 }], label: "Deep breath (chest up)" },
  aha:     { face: "starry", gaze: [0, 0.5], fx3: ["bulb", "linesR", "sparkle"], arms: [{ raise: 0.5, forward: 1.35, bend: 1.7 }, { raise: 2.95, bendZ: 0.05 }], crouch: 0.12, headTilt: -0.12, legs: [{}, { lift: 0.25, knee: 0.5 }], label: "Aha! (idea)" },
  point: { orbit: -1, face: "wink", gaze: [-0.4, 0], fx3: ["point", "bang", "linesR"], arms: [{ raise: 1.5, forward: 0.3 }, HIP], legs: [{ lift: 0.6, knee: 0.55 }, { lift: -0.35, knee: 0.1 }], bow: 0.1, twist: -0.25, headYaw: -0.35, label: "Lunge and point" },
  think:   { face: "sly", gaze: [0.5, 0.7], fx3: ["dots"], arms: [{ raise: 0.5, forward: 1.3, bend: 1.9 }, { raise: 0.45, forward: 0.9, bend: 0.8 }], sway: 0.05, headTilt: -0.15, headRoll: -0.12, label: "Thinking" },
  proud:   { face: "smug", fx3: ["sparkle"], arms: [HIP, HIP], bow: -0.08, headTilt: -0.2, legs: [{ splay: 0.12 }, { splay: 0.12 }], label: "Proud (hands on hips)" },
  shocked: { face: "shocked", fx3: ["burst", "drop"], arms: [{ raise: 1.4, bendZ: 1.0 }, { raise: 1.4, bendZ: 1.0 }], jump: 0.25, bow: -0.2, legs: [{ lift: 0.3, knee: 0.6 }, { lift: 0.3, knee: 0.6 }], label: "Shocked (jumps back)" },
  love:    { face: "love", fx3: ["hearts"], arms: [{ raise: -0.15, forward: 1.1, bend: 1.2 }, { raise: -0.15, forward: 1.1, bend: 1.2 }], sway: 0.1, headRoll: -0.18, legs: [{}, { lift: -0.4, knee: 1.1 }], label: "In love" },
  run:     { face: "focused", fx3: ["speed"], arms: [{ raise: 0.3, forward: 1.1, bend: 1.2 }, { raise: 0.3, forward: -0.8, bend: 1.0 }], legs: [{ lift: 0.9, knee: 1.2 }, { lift: -0.5, knee: 0.7 }], bow: 0.28, jump: 0.15, label: "Running" },
  dizzy:   { face: "dizzy", fx3: ["swirl", "drop"], arms: [{ raise: 0.7, bendZ: 0.6 }, { raise: 0.5, bendZ: -0.4 }], sway: 0.16, headRoll: 0.2, legs: [{ splay: 0.15, knee: 0.2 }, { splay: -0.05, knee: 0.3 }], label: "Dizzy" },
  sad:     { face: "sad", fx3: ["tear"], arms: [{ raise: 0.05, forward: 0.3 }, { raise: 0.05, forward: 0.3 }], bow: 0.22, headTilt: 0.3, crouch: 0.08, label: "Sad" },
  laugh:   { face: "laugh", fx3: ["burst", "linesR"], arms: [{ raise: 0.45, forward: 0.7, bend: 1.3 }, { raise: 0.45, forward: 0.7, bend: 1.3 }], bow: 0.18, crouch: 0.15, label: "Laughing (doubled up)" },
  // fun poses (2026-12-16): liveLegs lets their legs move (the original poses keep the posters' approved look)
  starjump: { liveLegs: true, face: "laugh", fx3: ["burst", "sparkle"], arms: [{ raise: 2.4, bendZ: 0.3 }, { raise: 2.4, bendZ: 0.3 }], legs: [{ splay: 1.0, knee: 0.1 }, { splay: 1.0, knee: 0.1 }], jump: 0.55, headTilt: -0.18, label: "Star jump (laughing)" },
  disco: { liveLegs: true, face: "joy", fx3: ["notes", "sparkle"], arms: [{ raise: 2.5, forward: 0.15 }, HIP], legs: [{ splay: 0.12 }, { lift: 0.35, knee: 0.9, splay: 0.35 }], sway: 0.14, headRoll: -0.16, headTilt: -0.12, gaze: [-0.4, 0.4], label: "Disco point" },
  dab: { liveLegs: true, turn: -0.1, face: "smug", fx3: ["linesR", "sparkle"], arms: [{ raise: 2.35, forward: 0.1 }, { raise: 2.2, forward: 0.6, bend: 0.2, bendZ: 1.7 }], legs: [{ splay: 0.18 }, { splay: 0.1 }], headTilt: 0.5, headYaw: 0.4, headRoll: -0.4, bow: 0.1, sway: -0.2, label: "Dab (head ducked into the raised elbow: his arms are short for a full dab)" },
};
// A spec names one per poster (content/<slug>.json → posters[].pose).
