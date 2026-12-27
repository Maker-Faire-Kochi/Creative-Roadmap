// The carousels' illustrations: one 3D still per slide, in slide order (src/build.mjs draws them with
// src/studio-stills.mjs on the motion posters' 3D stage, workflows/motion-posters/build/stage.js). Each still is one
// image event that shows the slide's sentence: CC0 props from design-system/3d/manifest.json, the beam kit (and
// Makey's spanner and screwdriver), the Natural Earth Kerala plate and the actors (the official Makey, the makerfaire.in people),
// all to design-system/3d/STANDARD.md. They are illustrations, never evidence (design-system/README.md).
//
//   props   [{ name, model, at: [x, y, z] metres, yaw, scale }]   (models: design-system/3d/manifest.json or a beam id)
//   actors  [{ name, kind: "makey" | "person", variant, seed, at, yaw, arms, hold }]
//   do      [[motion, "prop" or "prop.part", time, params]]   (design-system/3d/src/motions.ts; e.g. glow, recolor)
//   act     [[action, actor, time, options]]                 (Makey: wave hop look; people: wave clap point)
//   frame   { at, view, yaw, pitch }                         (the tableau's framing; default three-quarter view)
//   t       seconds of simulation before the still is taken (lets an action reach its pose; default 1.2)
//
// Slots, in the pre-event look (README § Design):
//   slide 1  the cover: always null (the callout is text only; the user, 2026-12-05)
//   inside   one still each; null only on a stat slide (the numeral is the image)
//   last     the CTA's picture: CTA_ART (Makey with his spanner and screwdriver, the pre-event CTA) unless the
//            sentence needs its own subject
// Topics 02, 05, 06 and 12 follow their motion poster storyboards (workflows/motion-posters/content/storyboards.mjs),
// beat i = slide i, so carousel and poster agree. The other topics have no staged storyboard yet; their stills use
// the same vocabulary and are the reference when their storyboards are staged.
// Pilot (2026-11-02): 01, 02, 05, 13. The other 15 topics: 2026-12-16, with the pre-event look.
import { art } from "../../make-with-makey-pre-event/content/pieces.mjs";

// Along the default camera's left-to-right (yaw -0.62): where to stand things in a row.
const along = (i, n, gap) => { const k = (i - (n - 1) / 2) * gap; return [+(k * 0.81).toFixed(3), 0, +(k * 0.58).toFixed(3)]; };
const row = (models, gap, extra = {}) => ({ props: models.map(([name, model, o = {}], i) => ({ name, model, at: along(i, models.length, gap), ...o })), ...extra });
const LAMP_ON = (name, t = 0.1) => ["glow", `${name}.shade`, t, { amount: 1.1 }];
// Makey with his tools (the pre-event look's Makey): spanner in the left hand, screwdriver in the right.
const TOOL_ARMS = [-0.9, 0.15, -1.1, 0, 0, -0.9, 0.15, -1.1, 0, 0];
const toolMakey = (name, at = [0, 0, 0], yaw = -0.3) => ({
  actor: { name, kind: "makey", at, yaw, arms: TOOL_ARMS, hold: [{ prop: `${name}-sp`, hand: "left", offset: [0, -0.03, 0.01] }, { prop: `${name}-sd`, hand: "right", offset: [0, -0.025, 0.01] }] },
  props: [{ name: `${name}-sp`, model: "tool-spanner", at }, { name: `${name}-sd`, model: "tool-screwdriver", at }],
});
const look = (name, at) => ["look", name, 0, { at, world: true }];
// The Kerala plate (Natural Earth, public domain), seen from above, north up. Kochi is its one real place.
const KOCHI = [0.0308, 0.03, 0.1341];
const PLATE = { name: "kerala", model: "map-kerala" };
const PLATE_MID = ["recolor", "kerala.plate", 0, { key: "mid", dur: 0.01 }]; // on the white ground the plate reads mid grey
const FROM_ABOVE = { yaw: 0, pitch: 0.95 };
const TENT_YAW = 0.3; // the tent's canvas side to the camera (end-on it reads as a bare A-frame)
const DIGIT_YAW = 0, DIGIT_VIEW = { yaw: -1.2, pitch: 0.35 }; // the digit's wood face, its "1" outline, to the camera
const DESK_TOP = 0.75, BENCH_TOP = 0.9; // where things stand on the desk and the workbench (their manifest heights)

/** The default CTA picture: Makey with his spanner and screwdriver (the pre-event CTA). */
export const CTA_ART = art("makey-tools");
/** Makey waving the viewer in (the motion posters' end card; kept for workflows that reuse it). */
export const SIGNOFF = { actors: [{ name: "makey", kind: "makey", yaw: -0.5 }], act: [["wave", "makey", 0.2]], t: 1.1 };

const M1 = toolMakey("m1"), M3 = toolMakey("m3", [0.22, 0, 0.1], -0.9);

export const STUDIO_ASSETS = {
  "01-maker-faire-101": [
    null,
    // "It isn't a conference.": a workbench, not a lectern.
    { props: [{ name: "bench", model: "workbench", yaw: -0.5 }] },
    // "It's a show-and-tell for people who make things.": three things people made, side by side.
    row([["arm", "robot-arm"], ["board", "circuit-board", { yaw: -0.62 }], ["radio", "radio", { yaw: -0.5 }]], 0.36),
    CTA_ART,
  ],
  "02-kerala-already-makes": [
    null,
    // "…Kerala was already making.": an old valve radio, the kind Kerala's repair shops kept going.
    { props: [{ name: "radio", model: "radio", yaw: -0.5 }] },
    // "In repair shops. In kitchens. On campuses. In workshops.": one thing from each, in reading order.
    row([["fan", "desk-fan", { yaw: -0.4 }], ["pan", "frying-pan", { yaw: -0.9 }], ["laptop", "laptop", { yaw: -0.5 }], ["cog", "cog"]], 0.34),
    // "Now it gets a stage.": storyboard beat 4, the Faire's tent goes up and Makey hops; here the tent, Makey waving
    // in front of it (the tent at a third of its size, so Makey reads beside it).
    { props: [{ name: "tent", model: "tent", yaw: TENT_YAW, scale: 0.35 }], actors: [{ name: "makey", kind: "makey", at: [0.12, 0, 0.42], yaw: -0.4 }], act: [["wave", "makey", 0.1, { side: 1 }]], t: 0.8 },
  ],
  "03-not-just-tech": [
    null,
    // "Woodwork. Cooking. Repairing. Music. Fashion. Art.": a workbench, a pan, a fan, a radio and a bag.
    row([["bench", "workbench", { yaw: -0.5, scale: 0.45 }], ["pan", "frying-pan", { yaw: -0.9 }], ["fan", "desk-fan", { yaw: -0.4 }], ["radio", "radio", { yaw: -0.5 }], ["bag", "bag", { yaw: -0.62 }]], 0.36),
    // "And yes, coding too.": Makey with his tools beside an open laptop.
    { actors: [M1.actor], props: [...M1.props, { name: "laptop", model: "laptop", at: [0.24, 0, 0.12], yaw: -0.5 }], act: [look("m1", [0.24, 0.1, 0.12])], frame: { yaw: -0.4, pitch: 0.3 }, t: 0.8 },
  ],
  "04-who-counts-as-a-maker": [
    null,
    // "No degree. No lab. No permission.": Makey just gets on with it, screwdriver on a circuit board.
    art("makey-fix"),
    CTA_ART,
  ],
  "05-repair-is-making": [
    null,
    // "That's making.": storyboard beat 2, the three repairs working side by side: the fan, the bag, the lamp lit.
    { props: [
      { name: "fan", model: "desk-fan", at: along(0, 3, 0.4), yaw: -0.4 },
      { name: "bag", model: "bag", at: along(1, 3, 0.4), yaw: -0.62 },
      { name: "lamp", model: "table-lamp", at: along(2, 3, 0.4) },
    ], do: [LAMP_ON("lamp")], t: 1.4 },
  ],
  "06-version-one": [
    null,
    // "The wrong circuit. The broken print. The burnt first batch.": storyboard beat 2, the board sparks, the printed
    // cog cracks in two, the first batch burns.
    { props: [
      { name: "board", model: "circuit-board", at: [-0.275, 0, -0.197], yaw: 0.3 },
      { name: "cog", model: "cog" },
      { name: "pan", model: "frying-pan", at: [0.275, 0, 0.197], yaw: 0.5 },
      { name: "c1", model: "cookie", at: [0.245, 0.012, 0.227] }, { name: "c2", model: "cookie", at: [0.325, 0.012, 0.197] }, { name: "c3", model: "cookie", at: [0.275, 0.012, 0.137] },
    ], do: [
      ["move", "cog.left", 0.1, { to: [-0.035, 0, 0.012], dur: 0.3 }], ["turn", "cog.left", 0.1, { axis: "z", amount: -0.22, dur: 0.3 }],
      ["move", "cog.right", 0.1, { to: [0.035, 0, -0.012], dur: 0.3 }], ["turn", "cog.right", 0.1, { axis: "z", amount: 0.22, dur: 0.3 }],
      ["recolor", "c1", 0.1, { key: "dark" }], ["recolor", "c2", 0.1, { key: "dark" }], ["recolor", "c3", 0.1, { key: "dark" }],
    ], fx: [["spark", 0.9, { at: "@board+[0,0.03,0]", size: 0.06 }]], t: 1.0 },
    // "That's not failure. It's version 1.": storyboard beat 3, the cracked cog and a 1 risen beside it.
    { props: [{ name: "cog", model: "cog" }, { name: "one", model: "digit-1", at: [0.2, 0, -0.1], yaw: DIGIT_YAW }], do: [
      ["move", "cog.left", 0.05, { to: [-0.035, 0, 0.012], dur: 0.2 }], ["turn", "cog.left", 0.05, { axis: "z", amount: -0.22, dur: 0.2 }],
      ["move", "cog.right", 0.05, { to: [0.035, 0, -0.012], dur: 0.2 }], ["turn", "cog.right", 0.05, { axis: "z", amount: 0.22, dur: 0.2 }],
    ], frame: DIGIT_VIEW },
    CTA_ART,
  ],
  "07-kuttimakers": [
    null,
    // "School projects. Early experiments. Big curiosity.": a child at a desk with a school project: a circuit board
    // and the lamp it lights.
    { actors: [{ name: "kid", kind: "person", variant: "child", seed: 7, at: [-0.15, 0, 0.62], yaw: 2.9 }], props: [
      { name: "desk", model: "desk", yaw: -0.5 }, { name: "board", model: "circuit-board", at: [-0.12, DESK_TOP, 0.12], yaw: -0.5 }, { name: "lamp", model: "table-lamp", at: [0.18, DESK_TOP, -0.05] },
    ], do: [LAMP_ON("lamp")], act: [["point", "kid", 0.2, { target: { x: 0.18, y: DESK_TOP + 0.3, z: -0.05 } }]], t: 1.4 },
    CTA_ART,
  ],
  "08-maker-stories": [
    null,
    // "Why they make. What failed. What's next.": a maker beside the project, a robot arm.
    { actors: [{ name: "maker", kind: "person", variant: "shirt", seed: 4, at: [-0.75, 0, 0.25], yaw: 1.2 }], props: [{ name: "bench", model: "workbench", yaw: -0.5 }, { name: "arm", model: "robot-arm", at: [0.05, BENCH_TOP, 0], yaw: -0.4 }], act: [["point", "maker", 0.2, { target: { x: 0.05, y: BENCH_TOP + 0.3, z: 0 } }]], t: 1.4 },
    CTA_ART,
  ],
  "09-curiosity-is-enough": [null, CTA_ART],
  "10-sharing-over-winning": [
    null,
    // "The point is to share what you discovered.": one Makey shows the other a lamp it got to light.
    { actors: [{ name: "a", kind: "makey", at: along(0, 2, 0.5), yaw: -0.2, seed: 31 }, { name: "b", kind: "makey", at: along(1, 2, 0.5), yaw: -1.3, seed: 32 }],
      props: [{ name: "lamp", model: "table-lamp", at: [0, 0, 0.02] }], do: [LAMP_ON("lamp")], act: [["wave", "a", 0.1, { side: -1 }], look("b", [0, 0.3, 0.02])], t: 1.3 },
    // "What worked. What changed. What you learned.": the lit lamp, the cog, the open book.
    row([["lamp", "table-lamp"], ["cog", "cog", { scale: 2 }], ["book", "open-book", { yaw: -0.4, scale: 1.4 }]], 0.4, { do: [LAMP_ON("lamp")], t: 1.3 }),
    CTA_ART,
  ],
  "11-the-maker-movement": [
    null,
    // "In bedrooms. In workshops. In shared spaces.": a desk, a workbench, a tent.
    row([["desk", "desk", { yaw: -0.5 }], ["bench", "workbench", { yaw: -0.5 }], ["tent", "tent", { yaw: TENT_YAW }]], 1.45),
    // "Try an idea. Share the know-how. Help someone build.": a lit lamp, an open book, two Makeys working on a cog.
    { props: [
      { name: "lamp", model: "table-lamp", at: along(0, 3, 0.42) }, { name: "book", model: "open-book", at: along(1, 3, 0.42), yaw: -0.4, scale: 1.3 },
      { name: "cog", model: "cog", at: along(2, 3, 0.42) },
    ], actors: [
      { name: "a", kind: "makey", at: [along(2, 3, 0.42)[0] - 0.2, 0, along(2, 3, 0.42)[2] + 0.2], yaw: 0.4, seed: 33 },
      { name: "b", kind: "makey", at: [along(2, 3, 0.42)[0] + 0.24, 0, along(2, 3, 0.42)[2] + 0.12], yaw: -1.0, seed: 34 },
    ], do: [LAMP_ON("lamp")], act: [look("a", along(2, 3, 0.42)), look("b", along(2, 3, 0.42))], t: 1.4 },
    CTA_ART,
  ],
  "12-where-it-started": [
    null,
    // "Make: brought their projects to the page.": storyboard beat 2, the projects risen off the open magazine.
    { props: [
      { name: "book", model: "open-book" },
      { name: "arm", model: "robot-arm", at: [-0.075, 0.042, 0.02], scale: 0.38 },
      { name: "lamp", model: "table-lamp", at: [0.07, 0.042, -0.05], scale: 0.38 },
      { name: "radio", model: "radio", at: [0.085, 0.042, 0.06], yaw: -0.4, scale: 0.32 },
    ], frame: { view: 0.45, at: [0, 0.1, 0] }, t: 1.2 },
    null, // 2006: the numeral is the image
    // "The people behind the pages came together.": storyboard beat 4, people gathered round a giant open magazine.
    { props: [{ name: "mag", model: "open-book", scale: 4 }], actors: [
      { name: "p1", kind: "person", variant: "kurta", seed: 5, at: [-0.85, 0, 0.25], yaw: 0.9 },
      { name: "p2", kind: "person", variant: "headscarf", seed: 6, at: [0.1, 0, -0.6], yaw: 0 },
      { name: "p3", kind: "person", variant: "mundu", seed: 8, at: [0.9, 0, 0.15], yaw: -1.3 },
    ], act: [["clap", "p1", 0.2], ["clap", "p2", 0.3], ["clap", "p3", 0.25]], t: 0.9 },
  ],
  "13-the-global-scale": [
    null, null, null, null, // the stats: the numerals are the image
    // "A world of people with something to share.": three Makeys, one waving, one hopping.
    art("makey-trio"),
  ],
  "14-global-has-place-names": [
    null,
    // "Bay Area. Rome. Hannover.": three Faires, a tent each (no maps: only Kerala's outline is drawn).
    row([["t1", "tent", { yaw: TENT_YAW }], ["t2", "tent", { yaw: TENT_YAW }], ["t3", "tent", { yaw: TENT_YAW }]], 1.9),
    // "Shenzhen. Taipei.": two more.
    row([["t1", "tent", { yaw: TENT_YAW }], ["t2", "tent", { yaw: TENT_YAW }]], 1.9),
    // "And on the Maker Faire map: Kochi.": Makey waving at Kochi on the Kerala plate.
    art("kerala-kochi"),
  ],
  "15-one-network-many-scales": [
    null,
    // "Global Faires: large festivals with a wider draw.": a big tent and a crowd coming to it.
    { props: [{ name: "tent", model: "tent", yaw: TENT_YAW }], actors: [[-1.0, 1.1, "kurta"], [-0.4, 1.35, "headscarf"], [0.2, 1.4, "mundu"], [0.8, 1.2, "shirt"], [1.25, 0.8, "skirt"]].map(([x, z, variant], k) => ({ name: `p${k}`, kind: "person", variant, seed: 20 + k, at: [x, 0, z], yaw: Math.PI + 0.25 * (k - 2) })) },
    // "Community Faires: local organisers. Local makers.": a small tent and two Makeys beside it.
    { props: [{ name: "tent", model: "tent", yaw: TENT_YAW, scale: 0.3 }], actors: [{ name: "a", kind: "makey", at: [-0.36, 0, 0.32], yaw: -0.3, seed: 41 }, { name: "b", kind: "makey", at: [0.22, 0, 0.42], yaw: -0.8, seed: 42 }], act: [["wave", "a", 0.1, { side: 1 }]], t: 1.0 },
    // "One network. Many sizes. Room for each.": the beam kit's frames, small, medium and large, side by side.
    row([["s", "beam-frame-s", { yaw: -0.62 }], ["m", "beam-frame-m", { yaw: -0.62 }], ["l", "beam-frame-l", { yaw: -0.62 }]], 0.55),
  ],
  "16-what-travels": [
    null,
    // "The question: How did you make that?": a visitor points at a robot arm.
    { actors: [{ name: "v", kind: "person", variant: "kurta", seed: 9, at: [-0.75, 0, 0.25], yaw: 1.2 }], props: [{ name: "bench", model: "workbench", yaw: -0.5 }, { name: "arm", model: "robot-arm", at: [0.05, BENCH_TOP, 0], yaw: -0.4 }], act: [["point", "v", 0.2, { target: { x: 0.05, y: BENCH_TOP + 0.3, z: 0 } }]], t: 1.4 },
    // "The invitation: Let me show you.": Makey, beside the arm it made, waves the viewer over.
    { actors: [{ name: "makey", kind: "makey", at: [-0.25, 0, 0.12], yaw: -0.3 }], props: [{ name: "arm", model: "robot-arm", at: [0.15, 0, -0.05], yaw: -0.4 }], act: [["wave", "makey", 0.1, { side: 1 }]], t: 0.75 },
    CTA_ART,
  ],
  "17-what-kerala-makes-of-it": [
    null,
    // "Their materials. Their questions. Their ways of making.": cloth, a circuit board, a printed cog.
    row([["bag", "bag", { yaw: -0.62 }], ["board", "circuit-board", { yaw: -0.62 }], ["cog", "cog", { scale: 2 }]], 0.36),
    // "So what happens when Kerala makes it?": Makey with his tools at Kochi on the Kerala plate.
    { props: [PLATE, { name: "m-sp", model: "tool-spanner", at: KOCHI }, { name: "m-sd", model: "tool-screwdriver", at: KOCHI }], do: [PLATE_MID],
      actors: [{ ...toolMakey("m", KOCHI, -0.2).actor }], frame: FROM_ABOVE, t: 0.8 },
    CTA_ART,
  ],
  "18-kochi-in-the-network": [
    null,
    // "Our makers. A place in a global network.": Makeys along the Kerala plate (illustrative positions).
    art("kerala-spaces"),
    // "A chance to share what we make beyond our circles.": Makey with its tools by its robot arm, two Makeys come to look.
    { actors: [M3.actor, { name: "a", kind: "makey", at: [-0.32, 0, 0.12], yaw: -0.15, seed: 43 }, { name: "b", kind: "makey", at: [-0.4, 0, 0.45], yaw: -0.1, seed: 44 }],
      props: [...M3.props, { name: "arm", model: "robot-arm", at: [0.05, 0, -0.15], yaw: -0.4 }], act: [look("a", [0.05, 0.3, -0.15]), look("b", [0.05, 0.3, -0.15])], t: 0.8 },
    CTA_ART,
  ],
  "19-what-connections-can-do": [
    null,
    // "Then someone asks a question you hadn't considered.": a visitor points at the board Makey is working on.
    { actors: [{ name: "v", kind: "person", variant: "headscarf", seed: 10, at: [-0.95, 0, 0.05], yaw: 1.3 }, { ...art("makey-fix").actors[0], at: [0.02, BENCH_TOP, -0.08] }],
      props: [{ name: "bench", model: "workbench", yaw: -0.5 }, art("makey-fix").props[0], art("makey-fix").props[1], { ...art("makey-fix").props[2], at: [-0.08, BENCH_TOP, 0.02] }],
      act: [["point", "v", 0.2, { target: { x: -0.08, y: BENCH_TOP, z: 0.02 } }], look("makey", [-0.95, 1.5, 0.05])], t: 1.4 },
    // "Swap an idea. Compare approaches. Meet another maker.": two Makeys meet, each with a project: a lamp and a cog.
    { actors: [{ name: "a", kind: "makey", at: along(0, 2, 0.34), yaw: 0.2, seed: 35 }, { name: "b", kind: "makey", at: along(1, 2, 0.34), yaw: -1.4, seed: 36 }],
      props: [{ name: "lamp", model: "table-lamp", at: [along(0, 2, 0.34)[0] - 0.15, 0, along(0, 2, 0.34)[2] - 0.1] }, { name: "cog", model: "cog", at: [along(1, 2, 0.34)[0] + 0.12, 0, along(1, 2, 0.34)[2] + 0.1], scale: 1.6 }],
      do: [LAMP_ON("lamp")], act: [["wave", "a", 0.1, { side: -1 }]], t: 1.3 },
    CTA_ART,
  ],
};
