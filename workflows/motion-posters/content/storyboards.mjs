// Motion poster storyboards: one short story per awareness topic, plus the opt-in SPECIAL_STORYBOARDS one-offs.
// Beat i is slide i of the topic in ../../awareness-carousels/content/topics.mjs, the copy's source of truth.
//
// Lettering: the slide's full sentence, one carousel line per row (design-system/copy.md). A beat replaces it only
// with `say` (rows, with the slide's *accent* / ~struck~ marks) and a `why`; every rewrite is listed in the
// wording table (node src/wording.mjs) for approval.
//
// The 3D (design-system/motion.md): each beat's objects act its sentence out, and `means` says how, for review.
//   stage.props   [{ name, model (design-system/3d/manifest.json), at: [x, y, z] metres, yaw, scale, keep }]
//                 keep: carry the prop from the previous beat (otherwise it shrinks away as its beat ends).
//   stage.actors  [{ name, kind: "makey" | "duck" | "dog" | "balancer" | "person", variant (shirt kurta mundu skirt
//                   headscarf child), seed, at, yaw, accent: "dark" (neutralises a robot's head shell) }]
//   stage.do      [[motion, "prop" or "prop.part", time, params]]  motions: design-system/3d/src/motions.ts
//                 (drop pop rise slide shrink sink move spin turntable turn swing shake bob recolor glow)
//   stage.fx      [[effect, time, params]]  effects: design-system/3d/src/fx.ts (spark smoke seam cable pages link ripple);
//                 a point may name a prop: "@fan", "@fan+[0,0.1,0]"
//   stage.act     [[action, actor, time, options]]  Makey: tumble wave hop shove look; other robots: tumble shove hop look;
//                 people: wave clap point step-back
//   stage.frame   { at, view, yaw, pitch } to override the framing fitted round the beat's things
// bubble: "<actor>" (per topic): the sentence is said in a speech bubble whose tail points at that actor's head
//                 (General look, text-top); the end card's bubble is the sign-off Makey's.
// Times are seconds from the beat's start, or "r1" (when row 1 of the lettering comes in), "r1+0.3", "end-0.4".
// cam: the camera move that opens the beat (push-in pull-out orbit-l orbit-r crane-up crane-down truck-l truck-r).
// tx: the colour transition in the Colour looks (iris wipe shutter rise). place: "text-top" | "model-top".
// A beat may instead cut to a makerfaire.in scene: set (backwater electronics workshop people makey hero pin-map),
// opts, shot, act: { cue: time }.
// The website's machines scene (a live countdown) is not used.
// The sign-off's words: the event's confirmed date from content/event.json, one row per part (5-6 / FEBRUARY / 2027;
// the Poster Studio letters have a hyphen, no en dash). COMING SOON stood here until the owner confirmed the dates
// (2027-01-01).
import { EVENT, studio } from "../../../content/event.mjs";
import { SUBMIT_BY } from "../../make-with-makey-pre-event/content/pieces.mjs";
export const END_SAY = studio(EVENT.dates.label).split(" ");
// The sign-off on every end card: Makey, the makerfaire.in maker robot, pops up and waves the viewer in under
// the date. (Until 2026-11-02 this was the beam kit's open gesture; replaced at the user's request.)
// The name is unique so it never clashes with a Makey a topic's own beats put on stage.
export const END_STAGE = {
  actors: [{ name: "signoff-makey", kind: "makey", at: [0, 0, 0], yaw: -0.5 }],
  do: [["pop", "signoff-makey", 0.05, { dur: 0.45 }]],
  act: [["wave", "signoff-makey", 0.45]],
};

const DIGIT_YAW = 0.9; // turns a digit's face (its wood face) square to the default camera
// Along the screen's left-to-right for the default camera (yaw -0.62): where to stand things in a row.
const BENCH = 0.34; // 06: the three failures side by side
const along = (i, n, gap) => { const k = (i - (n - 1) / 2) * gap; return [+(k * 0.81).toFixed(3), 0, +(k * 0.58).toFixed(3)]; };

// 02: the Kerala map plate (design-system/3d/src/maps.ts, cut from Natural Earth's public-domain outline), 1 m north
// to south, laid out at KS scale; north is up on screen (yaw 0). onMap() turns a plate point ([x, z] in the
// generated outline's metres) into a stage point on the plate's top face. Only Kochi is a real position
// (KERALA_PLACES in 3d/src/maps/kerala-outline.ts); the other objects just stand along the state, north to south.
const KS = 1, PLATE_TOP = 0.03 * KS;
/** A prop's scale on the map: its size beside a 1 m plate, times KS. */
const sz = (k) => +(k * KS).toFixed(3);
const onMap = ([x, z]) => [+(x * KS).toFixed(3), +PLATE_TOP.toFixed(4), +(z * KS).toFixed(3)];
const KOCHI = [0.0308, 0.1341];
const KERALA_FRAME = { at: [-0.06, 0.05, 0.02], view: 0.98, yaw: 0, pitch: 0.95 };
const MAP = { name: "kerala", model: "map-kerala", at: [0, 0, 0], scale: KS };
// Makey stands in the sea off the coast, south-west of Kochi, beside the map and clear of it.
const NARRATOR = { name: "makey", kind: "makey", at: [-0.34, 0, 0.3], yaw: 0.45 };
const ON = {
  cogA: onMap([-0.03, -0.1]), cogB: onMap([-0.03 + 0.11, -0.1]),
  fan: onMap([-0.12, -0.34]), pan: onMap([-0.05, -0.2]), laptop: onMap([0.05, -0.06]), crank: onMap([0.17, 0.32]),
  tent: onMap([KOCHI[0] + 0.06, KOCHI[1]]),
};
const lookAt = (p, dy = 0.02) => ({ at: [p[0], p[1] + dy, p[2]], world: true });

export const STORYBOARDS = {
  "02-kerala-already-makes": {
    place: "text-top",
    // Makey tells this one: each scene's sentence is set in a speech bubble whose tail points at its head.
    bubble: "makey",
    beats: [
      {
        means: "Makey, the maker robot, pops up to tell the story and waves hello; a bare paper map of Kerala drops in beside it: the place, before the word.",
        cam: "push-in",
        stage: {
          actors: [NARRATOR],
          props: [MAP],
          do: [["drop", "kerala", "r1-0.1", { amount: 0.18 }]],
          act: [["wave", "makey", "r0+0.2", { side: -1 }], ["look", "makey", "r2", lookAt([0.05, 0, -0.1])]],
          frame: KERALA_FRAME,
        },
      },
      {
        means: "Kerala is picked out (a cyan ring) and two cogs drop onto the map and turn together on “making.”: it was already at work.",
        cam: "orbit-l",
        stage: {
          actors: [{ ...NARRATOR, keep: true }],
          props: [
            { ...MAP, keep: true },
            { name: "cogA", model: "cog", at: ON.cogA, scale: sz(0.47) },
            { name: "cogB", model: "cog", at: ON.cogB, scale: sz(0.47) },
          ],
          do: [
            ["drop", "cogA", "r1", { amount: 0.15 }], ["drop", "cogB", "r1+0.12", { amount: 0.15 }],
            ["spin", "cogA", "r2", { axis: "y", rate: 0.3, dur: 0.6 }], ["spin", "cogB", "r2", { axis: "y", rate: -0.3, dur: 0.6 }],
          ],
          fx: [["ripple", "r0+0.1", { at: onMap([0.0, 0.0]), radius: sz(0.4), color: "#00AEEF", rings: 2, every: 0.6 }]],
          act: [["look", "makey", "r1", lookAt(ON.cogA)]],
          frame: KERALA_FRAME,
        },
      },
      {
        means: "One maker's object lands on the map with each line, north to south, and starts working as Makey turns to it: a fan whose blades spin (repair shops), a pan (kitchens), a laptop (campuses), a crank that lifts its arm (workshops).",
        cam: "truck-l",
        stage: {
          actors: [{ ...NARRATOR, keep: true }],
          props: [
            { ...MAP, keep: true },
            { name: "fan", model: "desk-fan", at: ON.fan, scale: sz(0.36), yaw: 0.3 },
            { name: "pan", model: "frying-pan", at: ON.pan, scale: sz(0.4), yaw: 0.8 },
            { name: "laptop", model: "laptop", at: ON.laptop, scale: sz(0.37), yaw: -0.2 },
            { name: "crank", model: "beam-crank", at: ON.crank, scale: sz(0.32), yaw: -0.3 },
          ],
          do: [
            ["drop", "fan", "r0-0.1", { amount: 0.15 }], ["spin", "fan.blades", "r0+0.5", { axis: "z", rate: 2.2 }],
            ["drop", "pan", "r1-0.1", { amount: 0.15 }],
            ["drop", "laptop", "r2-0.1", { amount: 0.15 }],
            ["drop", "crank", "r3-0.1", { amount: 0.15 }],
            ["spin", "crank.crank", "r3+0.4", { axis: "z", rate: -0.7, dur: 0.4 }], ["turn", "crank.arm", "r3+0.4", { axis: "z", amount: 0.55, dur: 1.4 }],
          ],
          act: [
            ["look", "makey", "r0", lookAt(ON.fan, 0.05)], ["look", "makey", "r1", lookAt(ON.pan)],
            ["look", "makey", "r2", lookAt(ON.laptop, 0.04)], ["look", "makey", "r3", lookAt(ON.crank, 0.05)],
          ],
          frame: KERALA_FRAME,
        },
      },
      {
        say: ["Now Kerala’s", "making gets", "a *stage.*"], why: "“Now it gets a stage” leans on the slide before it; on its own the beat needs its subject.",
        means: "The makers keep working all over the map; on “stage.” the Faire's tent rises at Kochi (the one real position on the map) with a red ring, and Makey hops.",
        cam: "pull-out",
        stage: {
          actors: [{ ...NARRATOR, keep: true }],
          props: [
            { ...MAP, keep: true },
            { name: "fan", model: "desk-fan", keep: true }, { name: "pan", model: "frying-pan", keep: true },
            { name: "laptop", model: "laptop", keep: true }, { name: "crank", model: "beam-crank", keep: true },
            { name: "tent", model: "tent", at: ON.tent, scale: sz(0.095), yaw: -0.3 },
          ],
          do: [["rise", "tent", "r2-0.1", { dur: 0.6 }]],
          fx: [["ripple", "r2+0.2", { at: onMap(KOCHI), radius: sz(0.2), color: "#EA002A", rings: 3, every: 0.5 }]],
          act: [["look", "makey", "r2", lookAt(ON.tent, 0.06)], ["hop", "makey", "r2+0.5"]],
          frame: KERALA_FRAME,
        },
      },
    ],
  },

  "05-repair-is-making": {
    place: "model-top",
    beats: [
      {
        means: "Each repair happens as its line is read: the fan's blades go back on and spin, a seam is stitched across the bag, the lamp's cable rejoins and the lamp lights.",
        cam: "push-in", tx: "iris",
        stage: {
          props: [
            { name: "fan", model: "desk-fan", at: along(0, 3, 0.4), yaw: -0.4 },
            { name: "bag", model: "bag", at: along(1, 3, 0.4), yaw: -0.62 },
            { name: "lamp", model: "table-lamp", at: along(2, 3, 0.4) },
          ],
          do: [
            ["drop", "fan", "r0-0.1", { amount: 0.2 }],
            ["pop", "fan.blades", "r0+0.35", { dur: 0.35 }],
            ["spin", "fan.blades", "r0+0.75", { axis: "z", rate: 2.2 }],
            ["drop", "bag", "r1-0.1", { amount: 0.2 }],
            ["drop", "lamp", "r2-0.1", { amount: 0.2 }],
            ["glow", "lamp.shade", "r2+0.8", { amount: 2.4 }],
          ],
          fx: [
            ["seam", "r1+0.25", { from: "@bag+[-0.11,0.135,0.06]", to: "@bag+[0.08,0.135,-0.08]", dur: 1.1 }],
            ["cable", "r2+0.2", { points: ["@lamp+[0.03,0.006,-0.02]", "@lamp+[0.12,0.006,-0.12]", "@lamp+[0.2,0.006,-0.22]", "@lamp+[0.32,0.006,-0.27]"], gap: 0.07 }],
            ["spark", "r2+0.75", { at: "@lamp+[0.15,0.01,-0.16]", color: "#00AEEF", size: 0.05 }],
          ],
        },
      },
      {
        means: "All three repairs keep working side by side, the camera circling them: the fan turning, the bag closed, the lamp lit. Repair is making.",
        cam: "orbit-r", tx: "wipe",
        stage: {
          props: [
            { name: "fan", model: "desk-fan", keep: true },
            { name: "bag", model: "bag", keep: true },
            { name: "lamp", model: "table-lamp", keep: true },
          ],
        },
      },
    ],
  },

  "06-version-one": {
    place: "text-top",
    beats: [
      {
        means: "Makey, the maker robot, falls over on “didn't work”: the version that didn't work.",
        cam: "push-in", tx: "iris",
        stage: {
          actors: [{ name: "makey", kind: "makey", at: [0, 0, 0], yaw: -0.5 }],
          act: [["tumble", "makey", "r2+0.15"]],
          frame: { view: 0.62, at: [0, 0.1, 0.06] },
        },
      },
      {
        means: "Each failure as its line is read: the wrong circuit sparks, the printed cog cracks in two, the first batch burns and smokes.",
        cam: "truck-l", tx: "wipe",
        stage: {
          frame: { view: 0.5 },
          props: [
            { name: "board", model: "circuit-board", at: along(0, 3, BENCH), yaw: 0.3 },
            { name: "cog", model: "cog", at: along(1, 3, BENCH) },
            { name: "pan", model: "frying-pan", at: along(2, 3, BENCH), yaw: 0.5 },
            { name: "c1", model: "cookie", at: [along(2, 3, BENCH)[0] - 0.03, 0.012, along(2, 3, BENCH)[2] + 0.03] },
            { name: "c2", model: "cookie", at: [along(2, 3, BENCH)[0] + 0.05, 0.012, along(2, 3, BENCH)[2] + 0.0] },
            { name: "c3", model: "cookie", at: [along(2, 3, BENCH)[0] - 0.0, 0.012, along(2, 3, BENCH)[2] - 0.06] },
          ],
          do: [
            ["pop", "board", "r0-0.15"],
            ["shake", "board", "r0+0.4", { amount: 0.01 }],
            ["drop", "cog", "r1-0.15", { amount: 0.2 }],
            ["move", "cog.left", "r1+0.45", { to: [-0.035, 0, 0.012], dur: 0.3 }],
            ["turn", "cog.left", "r1+0.45", { axis: "z", amount: -0.22, dur: 0.3 }],
            ["move", "cog.right", "r1+0.45", { to: [0.035, 0, -0.012], dur: 0.3 }],
            ["turn", "cog.right", "r1+0.45", { axis: "z", amount: 0.22, dur: 0.3 }],
            ["pop", "pan", "r2-0.15"],
            ["pop", "c1", "r2-0.05"], ["pop", "c2", "r2"], ["pop", "c3", "r2+0.05"],
            ["recolor", "c1", "r2+0.45", { key: "dark" }], ["recolor", "c2", "r2+0.5", { key: "dark" }], ["recolor", "c3", "r2+0.55", { key: "dark" }],
          ],
          fx: [
            ["spark", "r0+0.4", { at: "@board+[0.04,0.015,0.02]", size: 0.07 }],
            ["smoke", "r2+0.55", { at: "@pan+[0,0.02,0]", size: 0.022, spread: 0.08 }],
          ],
        },
      },
      {
        means: "The cracked cog is not thrown away: a 1 rises beside it. It is version 1.",
        cam: "crane-down", tx: "shutter",
        stage: {
          props: [
            { name: "cog", model: "cog", keep: true },
            { name: "one", model: "digit-1", at: [along(1, 3, BENCH)[0] + 0.2, 0, along(1, 3, BENCH)[2] - 0.1], yaw: DIGIT_YAW },
          ],
          do: [["rise", "one", "r2", { dur: 0.5 }]],
          frame: { at: [along(1, 3, BENCH)[0] + 0.08, 0.08, along(1, 3, BENCH)[2] - 0.04], view: 0.55 },
        },
      },
      {
        means: "What changed: beside version 1, a new pair of cogs turns together, and Makey, back on its feet, waves the viewer over.",
        cam: "pull-out", tx: "rise",
        stage: {
          props: [
            { name: "cog", model: "cog", keep: true },
            { name: "one", model: "digit-1", keep: true },
            { name: "cogA", model: "cog", at: [0.42, 0, 0.12] },
            { name: "cogB", model: "cog", at: [0.655, 0, 0.12] },
          ],
          actors: [{ name: "makey2", kind: "makey", at: [0.5, 0, 0.42], yaw: -0.5, seed: 32 }],
          do: [
            ["drop", "cogA", "r0", { amount: 0.15 }], ["drop", "cogB", "r0+0.1", { amount: 0.15 }],
            ["spin", "cogA", "r1", { axis: "y", rate: 0.3, dur: 0.6 }], ["spin", "cogB", "r1", { axis: "y", rate: -0.3, dur: 0.6 }],
          ],
          act: [["wave", "makey2", "r1+0.2"]],
        },
      },
    ],
  },

  "12-where-it-started": {
    place: "text-top",
    beats: [
      {
        means: "A magazine lands open and its pages turn: the makers were first found in a magazine.",
        cam: "crane-down", tx: "iris",
        stage: {
          props: [{ name: "book", model: "open-book", at: [0, 0, 0] }],
          do: [["drop", "book", 0, { amount: 0.15 }]],
          fx: [["pages", "r0+0.3", { spine: "@book+[0,0.04,0]", width: 0.135, depth: 0.22, count: 3, every: 0.45, dur: 0.7 }]],
          frame: { view: 0.42, at: [0, 0.05, 0] },
        },
      },
      {
        means: "The projects rise up off the open page, one by one: a robot arm, a lamp, a radio.",
        cam: "orbit-l", tx: "wipe",
        stage: {
          props: [
            { name: "book", model: "open-book", keep: true },
            { name: "arm", model: "robot-arm", at: [-0.075, 0.042, 0.02], scale: 0.38 },
            { name: "lamp", model: "table-lamp", at: [0.07, 0.042, -0.05], scale: 0.38 },
            { name: "radio", model: "radio", at: [0.085, 0.042, 0.06], scale: 0.32, yaw: -0.4 },
          ],
          do: [["rise", "arm", "r1"], ["rise", "lamp", "r1+0.3"], ["rise", "radio", "r2"]],
          frame: { view: 0.45, at: [0, 0.1, 0] },
        },
      },
      {
        means: "2006 drops in digit by digit, and the first Faire's tent goes up behind it.",
        cam: "push-in", tx: "shutter",
        stage: {
          props: [
            { name: "d2", model: "digit-2", at: along(0, 4, 0.16), yaw: DIGIT_YAW },
            { name: "d0a", model: "digit-0", at: along(1, 4, 0.16), yaw: DIGIT_YAW },
            { name: "d0b", model: "digit-0", at: along(2, 4, 0.16), yaw: DIGIT_YAW },
            { name: "d6", model: "digit-6", at: along(3, 4, 0.16), yaw: DIGIT_YAW },
            { name: "tent", model: "tent", at: [0.2, 0, -0.9], scale: 0.2, yaw: -0.62 },
          ],
          do: [
            ["drop", "d2", 0], ["drop", "d0a", 0.12], ["drop", "d0b", 0.24], ["drop", "d6", 0.36],
            ["rise", "tent", "r1", { dur: 0.7 }],
          ],
        },
      },
      {
        means: "The people step out from behind a giant open magazine and gather round it, clapping: they came together.",
        cam: "pull-out", tx: "rise",
        stage: {
          props: [{ name: "mag", model: "open-book", at: [0, 0, 0], scale: 4 }],
          actors: [
            { name: "p1", kind: "person", variant: "kurta", seed: 5, at: [-0.85, 0, 0.25], yaw: -0.3 },
            { name: "p2", kind: "person", variant: "headscarf", seed: 9, at: [0.1, 0, -0.6], yaw: -0.5, accent: true },
            { name: "p3", kind: "person", variant: "mundu", seed: 13, at: [0.9, 0, 0.15], yaw: -0.9 },
          ],
          do: [
            ["pop", "mag", 0],
            ["slide", "p1", "r1-0.2", { from: [0.7, 0, -0.9], dur: 0.9 }],
            ["slide", "p2", "r1", { from: [0, 0, -0.6], dur: 0.9 }],
            ["slide", "p3", "r1+0.2", { from: [-0.7, 0, -0.9], dur: 0.9 }],
          ],
          act: [["clap", "p1", "r2+0.2"], ["clap", "p2", "r2+0.3"], ["clap", "p3", "r2+0.25"]],
          // Framed a little higher and wider than the fit: the 3D is no longer clipped to its window, and the
          // pull-out's close start would otherwise carry the giant magazine down into the footer.
          frame: { at: [0, 0.08, -0.17], view: 2.4 },
        },
      },
    ],
  },

  // ── Wording rewrites for topics whose stages are still to be built (after the pilot is approved) ──
  "08-maker-stories": {
    beats: [{}, {}, { say: ["Maker Stories:", "*coming soon.*"], why: "Maker Stories isn't released yet (AGENTS.md); the slide's “Meet them in Maker Stories” would send people to nothing." }],
  },
  "13-the-global-scale": {
    beats: [
      {},
      { say: ["*232*", "Maker Faires", "in 2025"], why: "The stat label “Maker Faires / 2025” reads as a sentence: 232 Maker Faires in 2025." },
      { say: ["*27*", "countries", "in 2025"], why: "As above: 27 countries in 2025." },
      { say: ["*5*", "continents", "in 2025"], why: "As above: 5 continents in 2025." },
      {},
    ],
  },
};

// ── Weave heroes ──────────────────────────────────────────────────────────────
// The Weave looks show ONE object a beat. The sentence is set first, filling the poster; then the hero pops up
// in the middle and pushes the letters out of its way, does its one action, and shrinks away before the letters
// go. Two heroes per beat: `cc0` (a model from the library) and `beams` (a beam-kit assembly), chosen with
// --hero=cc0|beams. Times are seconds after the pop; the hero is named "hero" ("hero.blades", "@hero+[0,0.1,0]").
// A beam frame's sides open by turning them before the beat (time -5, instantly) and close by turning them back.
const open = (part, amount) => ["turn", part, -5, { axis: "z", amount, dur: 0.01 }];
const close = (part, amount, t) => ["turn", part, t, { axis: "z", amount: -amount, dur: 0.4 }];
export const WEAVE_HEROES = {
  "05-repair-is-making": [
    {
      cc0: { prop: { model: "desk-fan", yaw: -0.4 }, means: "One repair stands for all three: the fan's blades snap back on, it shudders, then spins up.",
        do: [["pop", "hero.blades", 0.3, { dur: 0.3 }], ["shake", "hero", 0.6, { amount: 0.01 }], ["spin", "hero.blades", 0.85, { axis: "z", rate: 2.4 }]] },
      beams: { prop: { model: "beam-frame-m", yaw: -0.62 }, means: "A frame with three loose sides: they swing shut and pin, one after another. Repairing is reconnecting.",
        do: [open("hero.side1", 0.9), open("hero.side2", -0.8), open("hero.side3", 0.7), close("hero.side1", 0.9, 0.35), close("hero.side2", -0.8, 0.75), close("hero.side3", 0.7, 1.15)] },
    },
    {
      cc0: { prop: { model: "table-lamp" }, means: "The rewired lamp lights up: that's making.", do: [["glow", "hero.shade", 0.45, { amount: 2.2 }]] },
      beams: { prop: { model: "beam-crank", yaw: -0.62 }, means: "The crank turns (red, the drive) and lifts the arm: making is doing.",
        do: [["spin", "hero.crank", 0.3, { axis: "z", rate: -0.7, dur: 0.4 }], ["turn", "hero.arm", 0.3, { axis: "z", amount: 0.55, dur: 1.4 }]] },
    },
  ],
  "06-version-one": [
    {
      cc0: { actor: { kind: "makey", yaw: -0.5 }, means: "Makey, the maker robot, falls over: the version that didn't work.", act: [["tumble", "hero", 0.3]] },
      beams: { prop: { model: "beam-gesture", yaw: -0.3 }, means: "The open gesture collapses, joint by joint: it didn't work.",
        do: [["turn", "hero.joint3", 0.3, { axis: "z", amount: -1.1, dur: 0.35 }], ["turn", "hero.joint2", 0.5, { axis: "z", amount: -0.7, dur: 0.35 }], ["turn", "hero.joint1", 0.7, { axis: "z", amount: 0.5, dur: 0.35 }]] },
    },
    {
      cc0: { prop: { model: "cog" }, means: "The printed cog sparks and cracks in two: the broken print, and with it every first try that fails.",
        do: [["move", "hero.left", 0.4, { to: [-0.035, 0, 0.012], dur: 0.3 }], ["turn", "hero.left", 0.4, { axis: "z", amount: -0.22, dur: 0.3 }], ["move", "hero.right", 0.4, { to: [0.035, 0, -0.012], dur: 0.3 }], ["turn", "hero.right", 0.4, { axis: "z", amount: 0.22, dur: 0.3 }]],
        fx: [["spark", 0.35, { at: "@hero+[0,0.06,0]", size: 0.08 }], ["smoke", 0.5, { at: "@hero+[0,0.04,0]", size: 0.02, spread: 0.06 }]] },
      beams: { prop: { model: "beam-frame-m", yaw: -0.62 }, means: "A frame shudders and one side breaks loose and drops: something went wrong.",
        do: [["shake", "hero", 0.3, { amount: 0.012 }], ["turn", "hero.side2", 0.55, { axis: "z", amount: 1.2, dur: 0.45 }]] },
    },
    {
      cc0: { prop: { model: "digit-1", yaw: 0.9 }, means: "A 1 rises: not failure, version 1.", do: [["turntable", "hero", 0.4, { rate: 0.06 }]] },
      beams: { prop: { model: "beam-link", yaw: -0.62 }, means: "A single beam swings up into place: the first version, standing.",
        do: [["turn", "hero.swing", -5, { axis: "z", amount: -1.3, dur: 0.01 }], ["turn", "hero.swing", 0.35, { axis: "z", amount: 1.3 + Math.PI / 2, dur: 0.6 }]] },
    },
    {
      cc0: { prop: { model: "cog" }, means: "The cog, whole now, turning: what changed.", do: [["spin", "hero", 0.3, { axis: "y", rate: 0.35, dur: 0.6 }]] },
      beams: { prop: { model: "beam-crank", yaw: -0.62 }, means: "The crank turns and the arm lifts: the next version works. Come show it.",
        do: [["spin", "hero.crank", 0.3, { axis: "z", rate: -0.8, dur: 0.4 }], ["turn", "hero.arm", 0.3, { axis: "z", amount: 0.6, dur: 1.2 }]] },
    },
  ],
  "12-where-it-started": [
    {
      cc0: { prop: { model: "open-book" }, means: "The magazine lands open and its pages turn: the makers were in a magazine.",
        fx: [["pages", 0.35, { spine: "@hero+[0,0.04,0]", width: 0.135, depth: 0.22, count: 3, every: 0.35, dur: 0.6 }]] },
      beams: { prop: { model: "beam-gesture", yaw: -0.3 }, means: "The gesture opens like a magazine's spread.",
        do: [["turn", "hero.joint3", -5, { axis: "z", amount: -1.2, dur: 0.01 }], ["turn", "hero.joint3", 0.35, { axis: "z", amount: 1.6, dur: 0.7 }]] },
    },
    {
      cc0: { prop: { model: "robot-arm" }, means: "A maker's project, a robot arm, rises off the page and moves.", do: [["swing", "hero", 0.5, { axis: "z", amount: 0.12, hz: 1.2, dur: 1.5 }]] },
      beams: { prop: { model: "beam-crank", yaw: -0.62 }, means: "A project made of beams rises and its crank turns: projects brought to the page.",
        do: [["spin", "hero.crank", 0.35, { axis: "z", rate: -0.6, dur: 0.4 }]] },
    },
    {
      cc0: { prop: { model: "tent", yaw: -0.62 }, means: "A tent goes up: the first Faire, Bay Area, 2006.", do: [["turntable", "hero", 0.4, { rate: 0.05 }]] },
      beams: { prop: { model: "beam-frame-l", yaw: -0.62 }, means: "A large frame stands up: the first Faire, the first structure.", do: [["turntable", "hero", 0.4, { rate: 0.05 }]] },
    },
    {
      cc0: { actor: { kind: "person", variant: "kurta", seed: 5, yaw: -0.5 }, means: "One of the people behind the pages steps in and claps: they came together.", act: [["clap", "hero", 0.5]] },
      beams: { prop: { model: "beam-gesture", yaw: -0.3 }, means: "The gesture's blue beam reaches out and joins: they came together.",
        do: [["turn", "hero.joint3", 0.35, { axis: "z", amount: 0.8, dur: 0.8 }]] },
    },
  ],
};
for (const [key, list] of Object.entries(WEAVE_HEROES)) list.forEach((weave, i) => { STORYBOARDS[key].beats[i].weave = weave; });

// 20: the one-off "What makes Makey different" special. The three other robots hold a still pose (their head
// shells are neutralised with accent "dark"; the red on their drive parts stays, by the standard), Makey makes,
// falls and gets back up. Rendered only with MFK_SPECIALS=1.
const S_LINE = (i) => along(i, 4, 0.3);
const S_MAKEY = S_LINE(2);
const S_MAKEY_ACTOR = { name: "makey", kind: "makey", at: S_MAKEY, yaw: -0.5, seed: 31 };
const S_CRANK = [+(S_MAKEY[0] + 0.38).toFixed(3), 0, +(S_MAKEY[2] + 0.02).toFixed(3)];
// Makey with his tools (22–25): a spanner in his left hand, a screwdriver in his right, forearms raised so both
// stand up out of his fists. The tools are props that follow his wrists (tableau `hold`).
const TOOL_ARMS = [-0.9, 0.15, -1.1, 0, 0, -0.9, 0.15, -1.1, 0, 0];
const toolMakey = (name, at, yaw) => ({
  actors: [{ name, kind: "makey", at, yaw, arms: TOOL_ARMS, hold: [{ prop: `${name}-sp`, hand: "left", offset: [0, -0.03, 0.01] }, { prop: `${name}-sd`, hand: "right", offset: [0, -0.025, 0.01] }] }],
  props: [{ name: `${name}-sp`, model: "tool-spanner", at }, { name: `${name}-sd`, model: "tool-screwdriver", at }],
});
// Four cogs, two by two: four weeks, four challenges (none named).
const COGS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], k) => ({ name: `cog${k}`, model: "cog", at: [x * 0.13, 0, z * 0.13], yaw: -0.4 + 0.2 * k }));
// Makey at work (22–25): one arm lowered so the tool meets the part: the screwdriver on a circuit board ("fix"), or
// the spanner on a cog's bolt ("bolt"). The tools are seen in use, not only held up.
const workMakey = (name, job) => {
  const fix = job === "fix";
  const low = [-0.85, fix ? -0.05 : 0.05, -0.1, 0, 0], up = [-0.9, 0.15, -1.1, 0, 0];
  const part = fix ? { name: `${name}-board`, model: "circuit-board", at: [-0.1, 0, 0.1], yaw: -0.3, scale: 0.6 } : { name: `${name}-cog`, model: "cog", at: [0.07, 0, 0.108], yaw: -0.2, scale: 0.5 };
  return {
    actors: [{ name, kind: "makey", at: [0, 0, 0], yaw: -0.3, arms: fix ? [...up, ...low] : [...low, ...up], hold: [{ prop: `${name}-sp`, hand: "left", down: !fix, offset: fix ? [0, -0.03, 0.01] : [0, 0.022, 0] }, { prop: `${name}-sd`, hand: "right", down: fix, offset: fix ? [0, 0.03, 0] : [0, -0.025, 0.01] }] }],
    props: [{ name: `${name}-sp`, model: "tool-spanner" }, { name: `${name}-sd`, model: "tool-screwdriver" }, part],
    act: [["look", name, 0, lookAt(part.at, 0)]],
    frame: { at: [0, 0.08, 0.06], view: 0.44, pitch: 0.4 },
  };
};
const MK_FRAME = { at: [0, 0.15, 0], view: 0.4 };
// Makeys along the state on the Kerala plate: "spaces across Kerala", illustrative positions, never named places.
const SPACES = [[-0.04, -0.34], [0.03, 0.0], [0.15, 0.34]].map(([x, z], k) => ({ name: `sp${k}`, kind: "makey", at: onMap([x, z]), yaw: -0.2, seed: 50 + k }));

export const SPECIAL_STORYBOARDS = {
  "20-what-makes-makey-different": {
    place: "model-top",
    beats: [
      {
        means: "The dog, the duck and the balancer hold a still mascot pose; Makey waves hello. The usual job.",
        cam: "truck-l",
        stage: {
          actors: [
            { name: "dog", kind: "dog", at: S_LINE(0), yaw: -0.62, accent: "dark", seed: 12 },
            { name: "duck", kind: "duck", at: S_LINE(1), yaw: -0.62, accent: "dark", seed: 11 },
            S_MAKEY_ACTOR,
            { name: "balancer", kind: "balancer", at: S_LINE(3), yaw: -0.62, accent: "dark", seed: 13 },
          ],
          act: [["wave", "makey", "r1", { side: 1 }]],
          frame: { at: [0, 0.14, 0] },
        },
      },
      {
        means: "Makey stands at a crank-driven machine: the red crank turns and the arm lifts. Makey makes.",
        cam: "push-in",
        stage: {
          actors: [{ ...S_MAKEY_ACTOR, keep: true }],
          props: [{ name: "crank", model: "beam-crank", at: S_CRANK, scale: 0.7, yaw: -0.35 }],
          do: [
            ["spin", "crank.crank", "r1", { axis: "z", rate: -0.7, dur: 0.4 }],
            ["turn", "crank.arm", "r1", { axis: "z", amount: 0.55, dur: 1.4 }],
          ],
          act: [
            ["look", "makey", "r0+0.1", lookAt(S_CRANK, 0.2)],
            ["hop", "makey", "r1+1.1"],
          ],
          frame: { at: [+(S_MAKEY[0] + 0.08).toFixed(3), 0.16, +(S_MAKEY[2] - 0.01).toFixed(3)], view: 0.8 },
        },
      },
      {
        means: "On “falls.” Makey tumbles over and lands flat.",
        cam: "crane-down",
        stage: {
          actors: [{ ...S_MAKEY_ACTOR, keep: true }],
          act: [["tumble", "makey", "r1"]],
          frame: { at: [S_MAKEY[0], 0.16, S_MAKEY[2]], view: 0.9 },
        },
      },
      {
        means: "Makey pushes itself up and gets back on its feet: it gets back up.",
        cam: "orbit-r",
        stage: {
          actors: [{ ...S_MAKEY_ACTOR, keep: true }],
          frame: { at: [S_MAKEY[0], 0.16, S_MAKEY[2]], view: 0.9 },
        },
      },
      {
        means: "Makey, back up and waving, with a red ring: it tries, falls and gets back up. That is the difference.",
        cam: "pull-out",
        stage: {
          actors: [{ ...S_MAKEY_ACTOR, keep: true }],
          act: [["wave", "makey", "r1", { side: 0 }]],
          fx: [["ripple", "r1+0.15", { at: [S_MAKEY[0], 0.005, S_MAKEY[2]], radius: 0.16, color: "#EA002A", rings: 2, every: 0.55 }]],
          frame: { at: [S_MAKEY[0], 0.14, S_MAKEY[2]], view: 0.75 },
        },
      },
    ],
  },
  // 22–25: the Make with Makey pre-event pieces (2026-12-04). Insides in Anton (topics.mjs `font`), the callout beat
  // and the end card in Studio Sans on red. Makey holds a spanner and a screwdriver (design-system beam kit,
  // tool-spanner and tool-screwdriver: our own geometry) wherever he makes.
  "22-who-is-makey": {
    place: "model-top",
    beats: [
      { means: "The callout: WHO IS MAKEY? in Studio Sans on red; Makey, tools in hand, hops.", font: "original", ground: "red", cam: "push-in",
        stage: { ...toolMakey("m0", [0, 0, 0], -0.3), act: [["hop", "m0", "r1"]], frame: MK_FRAME } },
      { means: "Makey waves: the mascot says hello.", cam: "orbit-l",
        stage: { actors: [{ name: "m1", kind: "makey", at: [0, 0, 0], yaw: -0.3 }], act: [["wave", "m1", "r0+0.2", { side: 1 }]], frame: MK_FRAME } },
      { means: "The magazine: an open book; Makey stands at it and looks in. Make: magazine, 2009.", cam: "crane-down",
        stage: { props: [{ name: "mag", model: "open-book", at: [0.06, 0, 0], yaw: -0.4 }], actors: [{ name: "m2", kind: "makey", at: [-0.22, 0, 0.08], yaw: 0.3 }],
          act: [["look", "m2", "r0", lookAt([0.06, 0, 0], 0.02)]], frame: { at: [-0.06, 0.09, 0.03], view: 0.55 } } },
      { means: "Three Makeys pop up one after another: kids built their own, makers everywhere still do.", cam: "truck-r",
        stage: { actors: [0, 1, 2].map((k) => ({ name: `k${k}`, kind: "makey", at: along(k, 3, 0.3), yaw: -0.4 - 0.15 * k, seed: 40 + k })),
          do: [0, 1, 2].map((k) => ["pop", `k${k}`, `r${Math.min(k, 1)}+${(0.35 * k).toFixed(2)}`, { dur: 0.4 }]),
          act: [["hop", "k2", "r1+0.9"]], frame: { at: [0, 0.14, 0], view: 0.7 } } },
      { means: "Makey turns a bolt on a cog with his spanner: in Kochi, Makey makes.", cam: "push-in",
        stage: workMakey("m4", "bolt") },
    ],
    end: { say: ["MAKE WITH", "MAKEY", `*${SUBMIT_BY.toUpperCase()}*`], why: "The user (2026-12-08): MAKE WITH MAKEY on top and the carousel's call to action under it; since the dates were confirmed (owner, 2027-01-01) that line is the sprint's final deadline (pre-event pieces.mjs SUBMIT_BY, from content/event.json), where COMING SOON stood.", ground: "red", stage: { ...toolMakey("signoff-makey", [0, 0, 0], -0.4), do: [["pop", "signoff-makey", 0.05, { dur: 0.45 }]], act: [["hop", "signoff-makey", 0.6]] } },
  },
  "23-make-with-makey-stay-tuned": {
    place: "model-top",
    beats: [
      { means: "The callout, text only: MAKE WITH MAKEY in Studio Sans filling the red field (the user: callouts are text only); the Studio's letter loop carries the beat, the 3D enters on the next.", font: "original", ground: "red", full: true, cam: "push-in",
        stage: { actors: [], props: [], frame: { at: [0, 0.1, 0], view: 0.5 } } },
      { means: "The Kerala plate; Makey pops up at Kochi and waves: a pre-event of Maker Faire Kochi.", cam: "crane-down",
        stage: { props: [MAP], actors: [{ name: "kmk", kind: "makey", at: onMap(KOCHI), yaw: -0.2 }], do: [["recolor", "kerala.plate", 0, { key: "mid", dur: 0.01 }], ["pop", "kmk", "r1", { dur: 0.4 }]], act: [["wave", "kmk", "r1+0.4", { side: 1 }]], frame: KERALA_FRAME } },
      { means: "Makeys pop up along the state on the same plate: maker spaces across Kerala (illustrative, not places).", cam: "orbit-r",
        stage: { props: [{ ...MAP, keep: true }], actors: SPACES, do: SPACES.map((a, k) => ["pop", a.name, `r1+${(0.25 * k).toFixed(2)}`, { dur: 0.4 }]), frame: KERALA_FRAME } },
      { means: "Makey at a circuit board with his screwdriver: a build sprint, starting 15 December.", cam: "push-in",
        stage: workMakey("m3", "fix") },
    ],
    end: { say: ["STAY TUNED"], ground: "red", stage: { ...toolMakey("signoff-makey", [0, 0, 0], -0.4), do: [["pop", "signoff-makey", 0.05, { dur: 0.45 }]], act: [["hop", "signoff-makey", 0.6]] } },
  },
  "24-make-with-makey-explainer": {
    place: "model-top",
    beats: [
      { means: "The callout, text only: MAKE WITH MAKEY in Studio Sans filling the red field (the user: callouts are text only); the Studio's letter loop carries the beat, the 3D enters on the next.", font: "original", ground: "red", full: true, cam: "push-in",
        stage: { actors: [], props: [], frame: { at: [0, 0.1, 0], view: 0.5 } } },
      { means: "Makey at a circuit board with his screwdriver: online, hardware and software.", cam: "orbit-l",
        stage: workMakey("m1", "fix") },
      { means: "Four cogs pop up one after another: four weeks, four challenges (none named).", cam: "truck-l",
        stage: { props: COGS,
          do: [0, 1, 2, 3].map((k) => ["pop", `cog${k}`, `r1+${(0.22 * k).toFixed(2)}`, { dur: 0.35 }]), frame: { at: [0, 0.03, 0], view: 0.7, pitch: 1.0 } } },
      { means: "A bare circuit board, then a finished desk fan beside it that spins up: not a demo, something people can use.", cam: "push-in",
        stage: { props: [{ name: "board", model: "circuit-board", at: [-0.16, 0, 0.05], yaw: -0.4 }, { name: "fan", model: "desk-fan", at: [0.12, 0, 0], yaw: -1.2 }], do: [["pop", "fan", "r1", { dur: 0.4 }], ["spin", "fan.blades", "r1+0.6", { speed: 8 }]], frame: { at: [-0.02, 0.1, 0.02], view: 0.5 } } },
      { means: "Makey holds the open book: documented, so anyone can build it again.", cam: "orbit-r",
        stage: { actors: [{ name: "mb", kind: "makey", at: [0, 0, 0], yaw: -0.3, hold: { prop: "bk", hand: "both", offset: [0, 0.01, 0.05] } }], props: [{ name: "bk", model: "open-book", scale: 0.75 }],
          act: [["look", "mb", 0, { at: [0, 0.3, 3], world: true }]], frame: MK_FRAME } },
      { means: "Two Makeys: free, solo or in a duo.", cam: "pull-out",
        stage: { actors: [{ name: "d0", kind: "makey", at: along(0, 2, 0.32), yaw: -0.5, seed: 31 }, { name: "d1", kind: "makey", at: along(1, 2, 0.32), yaw: -0.7, seed: 32 }],
          act: [["hop", "d0", "r1"], ["wave", "d1", "r1+0.3", { side: 1 }]], frame: { at: [0, 0.14, 0], view: 0.7 } } },
    ],
    end: { say: ["STAY TUNED"], ground: "red", stage: { ...toolMakey("signoff-makey", [0, 0, 0], -0.4), do: [["pop", "signoff-makey", 0.05, { dur: 0.45 }]], act: [["hop", "signoff-makey", 0.6]] } },
  },
  "25-make-with-makey-hook": {
    place: "model-top",
    beats: [
      { means: "The hook: Makey drops into the frame out of nowhere and looks at the viewer.", cam: "push-in",
        stage: { actors: [{ name: "hk", kind: "makey", at: [0, 0, 0], yaw: -0.3 }], do: [["drop", "hk", 0.3, { dur: 0.45 }]], act: [["look", "hk", 0.8, { at: [0, 0.3, 3], world: true }]], frame: { at: [0, 0.11, 0], view: 0.3 } } },
      { means: "Makey waves: this is Makey, Maker Faire's mascot.", cam: "orbit-l",
        stage: { actors: [{ name: "hk", kind: "makey", at: [0, 0, 0], yaw: -0.3, keep: true }], act: [["wave", "hk", "r0+0.2", { side: 1 }]], frame: MK_FRAME } },
      { means: "The callout, text only: MAKE WITH MAKEY in Studio Sans filling the red field (the user: callouts are text only); the Studio's letter loop carries the beat, the 3D enters on the next.", font: "original", ground: "red", full: true, cam: "push-in",
        stage: { actors: [], props: [], frame: { at: [0, 0.1, 0], view: 0.5 } } },
      { means: "Four cogs pop up: online, four weeks, four challenges (none named).", cam: "truck-l",
        stage: { props: COGS,
          do: [0, 1, 2, 3].map((k) => ["pop", `cog${k}`, `r1+${(0.22 * k).toFixed(2)}`, { dur: 0.35 }]), frame: { at: [0, 0.03, 0], view: 0.7, pitch: 1.0 } } },
      { means: "The Kerala plate with Makeys along the state: from 15 December, with spaces across Kerala.", cam: "crane-down",
        stage: { props: [MAP], actors: SPACES, do: [["recolor", "kerala.plate", 0, { key: "mid", dur: 0.01 }], ...SPACES.map((a, k) => ["pop", a.name, `r0+${(0.25 * k).toFixed(2)}`, { dur: 0.4 }])], frame: KERALA_FRAME } },
      { means: "Two Makeys: free, solo or in a duo.", cam: "pull-out",
        stage: { actors: [{ name: "d0", kind: "makey", at: along(0, 2, 0.32), yaw: -0.5, seed: 31 }, { name: "d1", kind: "makey", at: along(1, 2, 0.32), yaw: -0.7, seed: 32 }],
          act: [["hop", "d0", "r1"], ["wave", "d1", "r1+0.3", { side: 1 }]], frame: { at: [0, 0.14, 0], view: 0.7 } } },
    ],
    end: { say: ["STAY TUNED"], ground: "red", stage: { ...toolMakey("signoff-makey", [0, 0, 0], -0.4), do: [["pop", "signoff-makey", 0.05, { dur: 0.45 }]], act: [["hop", "signoff-makey", 0.6]] } },
  },
};

// 22–25: where the lettering sits, beat by beat (2026-12-05, the user: "sometimes text on top, sometimes bottom").
// These posters place the object on top (model-top); a flipped beat sets its text on top and its object below, so
// the lettering changes place when the text changes. No two beats in a row share an arrangement; the end card too.
const FLIPS = {
  "22-who-is-makey": [[0, 2, 4], false],
  "23-make-with-makey-stay-tuned": [[1, 3], false],
  "24-make-with-makey-explainer": [[0, 2, 4], true],
  "25-make-with-makey-hook": [[1, 4], true],
};
for (const [key, [beats, end]] of Object.entries(FLIPS)) {
  for (const i of beats) SPECIAL_STORYBOARDS[key].beats[i].flip = true;
  SPECIAL_STORYBOARDS[key].end.flip = end;
}
