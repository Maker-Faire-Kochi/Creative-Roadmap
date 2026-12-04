// Make with Makey, pre-event: the carousels of the campaign, in its one look (2026-12-04). The brand lead decided to
// keep one look so the brand isn't diluted: the Poster Studio callout and CTA, and inside, the media team's frame
// (a red clipped-corner frame around a paper window) holding one 3D illustration and one short statement a slide.
// The motion posters of the same pieces are motion-posters specials 22–25; the Coming soon callout is the
// make-with-makey teaser spec coming-soon-tools.json. Change copy here and re-render; never edit a render.
//
// Every slide names the facts it carries (ids from facts.json). Studio Sans (the Poster Studio's letters) sets only
// `callout` and `cta`; everything else is Anton and IBM Plex Mono. `*word*` marks the one red word of a statement.
// `flip: true`: the picture first, the words below (the cover's callout, the CTA at the bottom); the order follows
// the content, no two inside slides in a row alike (the user, 2026-12-05: "sometimes text on top, sometimes bottom").
// Status: draft for review; every line awaits the user's approval.

const MWM = "MAKE WITH\nMAKEY", CS = "COMING\nSOON", ML = "ഉടൻ\nവരുന്നു", ST = "STAY\nTUNED";

/** The one form: the feed carousel, 1080×1350. */
export const FORMS = {
  carousel: { name: "Feed carousel", w: 1080, h: 1350, scale: 1, pad: 72 },
};

// Art: 3D stills on the motion posters' stage (src/art.mjs). Illustrations, never evidence. `parts`: where a
// labelled part sits on the trimmed still (the fan's fault). Makey's tools are beam-kit geometry (design-system).
const along = (i, n, gap) => { const k = (i - (n - 1) / 2) * gap; return [+(k * 0.81).toFixed(3), 0, +(k * 0.58).toFixed(3)]; };
const TOOL_ARMS = [-0.9, 0.15, -1.1, 0, 0, -0.9, 0.15, -1.1, 0, 0];
const ART = {
  // Makey with a spanner (left hand) and a screwdriver (right hand), forearms up: Make with Makey.
  "makey-tools": { actors: [{ name: "makey", kind: "makey", yaw: -0.3, arms: TOOL_ARMS, hold: [{ prop: "sp", hand: "left", offset: [0, -0.03, 0.01] }, { prop: "sd", hand: "right", offset: [0, -0.025, 0.01] }] }], props: [{ name: "sp", model: "tool-spanner" }, { name: "sd", model: "tool-screwdriver" }], act: [["look", "makey", 0, { at: [0, 0.3, 3], world: true }]], frame: { yaw: -0.3, pitch: 0.12 }, t: 0.8 },
  // The same Makey from a low three-quarter angle (a cover shot).
  "makey-tools-low": { actors: [{ name: "makey", kind: "makey", yaw: -0.75, arms: TOOL_ARMS, hold: [{ prop: "sp", hand: "left", offset: [0, -0.03, 0.01] }, { prop: "sd", hand: "right", offset: [0, -0.025, 0.01] }] }], props: [{ name: "sp", model: "tool-spanner" }, { name: "sd", model: "tool-screwdriver" }], act: [["look", "makey", 0, { at: [0.6, 0.5, 3], world: true }]], frame: { yaw: -0.75, pitch: -0.08 }, t: 0.8 },
  // Makey at work: the screwdriver down on a circuit board in front of him (the tools in use).
  "makey-fix": { actors: [{ name: "makey", kind: "makey", yaw: -0.3, arms: [-0.9, 0.15, -1.1, 0, 0, -0.55, 0.05, -0.25, 0, 0], hold: [{ prop: "sp", hand: "left", offset: [0, -0.03, 0.01] }, { prop: "sd", hand: "right", offset: [0, -0.06, 0.012] }] }], props: [{ name: "sp", model: "tool-spanner" }, { name: "sd", model: "tool-screwdriver" }, { name: "board", model: "circuit-board", at: [0.03, 0, 0.13], yaw: -0.3, scale: 0.6 }], act: [["look", "makey", 0, { at: [0.03, 0, 0.13], world: true }]], frame: { yaw: -0.3, pitch: 0.35 }, t: 0.8 },
  // Makey turning a bolt on a cog with the spanner (the tools in use).
  "makey-bolt": { actors: [{ name: "makey", kind: "makey", yaw: -0.3, arms: [-0.55, 0.05, -0.25, 0, 0, -0.9, 0.15, -1.1, 0, 0], hold: [{ prop: "sp", hand: "left", offset: [0, -0.07, 0.012] }, { prop: "sd", hand: "right", offset: [0, -0.025, 0.01] }] }], props: [{ name: "sp", model: "tool-spanner" }, { name: "sd", model: "tool-screwdriver" }, { name: "cog", model: "cog", at: [-0.05, 0, 0.13], yaw: -0.2, scale: 0.7 }], act: [["look", "makey", 0, { at: [-0.05, 0, 0.13], world: true }]], frame: { yaw: -0.3, pitch: 0.35 }, t: 0.8 },
  // A breadboard against a finished thing: the circuit board beside a whole desk fan.
  "board-vs-fan": { props: [{ name: "board", model: "circuit-board", at: [-0.16, 0, 0.05], yaw: -0.4 }, { name: "fan", model: "desk-fan", at: [0.12, 0, 0], yaw: -1.2 }] },
  "makey-wave": { actors: [{ name: "makey", kind: "makey", yaw: -0.3 }], act: [["wave", "makey", 0.1, { side: 1 }], ["look", "makey", 0, { at: [0, 0.3, 3], world: true }]], frame: { yaw: -0.3, pitch: 0.12 }, t: 0.75, fill: 1.4 },
  // The magazine: an open book, Makey at it, looking in.
  "makey-mag": { props: [{ name: "mag", model: "open-book", at: [0.06, 0, 0], yaw: -0.4 }], actors: [{ name: "makey", kind: "makey", at: [-0.22, 0, 0.08], yaw: 0.3 }], act: [["look", "makey", 0, { at: [0.06, 0.02, 0], world: true }]], t: 0.8 },
  "makey-trio": { actors: [0, 1, 2].map((k) => ({ name: `k${k}`, kind: "makey", at: along(k, 3, 0.3), yaw: -0.4 - 0.15 * k, seed: 40 + k })), act: [["hop", "k2", 0.1], ["wave", "k0", 0.1, { side: 1 }]], t: 0.55 },
  "makey-duo": { actors: [{ name: "a", kind: "makey", at: along(0, 2, 0.32), yaw: -0.5, seed: 31 }, { name: "b", kind: "makey", at: along(1, 2, 0.32), yaw: -0.7, seed: 32 }], act: [["hop", "a", 0.1], ["wave", "b", 0.1, { side: 1 }]], t: 0.55 },
  "makey-book": { actors: [{ name: "makey", kind: "makey", yaw: -0.3, hold: { prop: "book", hand: "both", offset: [0, 0.01, 0.05] } }], props: [{ name: "book", model: "open-book", scale: 0.75 }], act: [["look", "makey", 0, { at: [0, 0.3, 3], world: true }]], frame: { yaw: -0.3, pitch: 0.3 }, t: 0.8 },
  // The Kerala plate (Natural Earth, public domain), seen from above, north up, the plate mid grey so it reads on the paper window: Makey waving at Kochi (the faire), or
  // Makeys standing along the state (spaces across Kerala: illustrative positions, never named places).
  "kerala-kochi": { props: [{ name: "kerala", model: "map-kerala" }], do: [["recolor", "kerala.plate", 0, { key: "mid", dur: 0.01 }]], actors: [{ name: "makey", kind: "makey", at: [0.031, 0.03, 0.134], yaw: -0.2 }], act: [["wave", "makey", 0.1, { side: 1 }]], frame: { yaw: 0, pitch: 0.95 }, t: 0.75 },
  "kerala-spaces": { props: [{ name: "kerala", model: "map-kerala" }], do: [["recolor", "kerala.plate", 0, { key: "mid", dur: 0.01 }]], actors: [[-0.04, -0.34], [0.03, 0.0], [0.15, 0.34]].map(([x, z], k) => ({ name: `sp${k}`, kind: "makey", at: [x, 0.03, z], yaw: -0.2, seed: 50 + k })), frame: { yaw: 0, pitch: 0.95 }, t: 0.6 },
  "four-cogs": { frame: { yaw: -0.3, pitch: 1.0 }, props: [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], k) => ({ name: `cog${k}`, model: "cog", at: [x * 0.13, 0, z * 0.13], yaw: -0.4 + 0.2 * k })) },
};
export const art = (id) => { if (!ART[id]) throw new Error(`no art "${id}"`); const { parts, ...spec } = ART[id]; return spec; };
export const artParts = (id) => ART[id]?.parts || {};

const LOOK = {
  direction: "General",
  fonts: { head: ["Anton"], body: ["IBM Plex Mono"], label: ["IBM Plex Mono"], ml: ["Baloo Chettan 2"] },
  weights: { head: ["400"], body: ["400"], label: ["500"], ml: ["800"] },
  css: { head: "400 1em/1.06 Anton", body: "400 1em/1.32 'IBM Plex Mono'", label: "500 1em/1.2 'IBM Plex Mono'", headCase: "uppercase", labelTrack: "0.06em" },
  colours: { ground: "#FFFFFF", text: "#222222", studio: "#FFFFFF", cta: { fg: "#FFFFFF", plate: "#ED1C24" }, accent: "#ED1C24", frame: "#ED1C24", window: "#F6F6F3", rule: "#ED1C24" },
  logo: "long", frame: true, tall: 1.25, tagArt: true, status: "draft for review (agent, 2026-12-04)",
};

/** The carousels: cover (the callout), one statement a slide, the CTA. */
export const PIECES = {
  "who-is-makey": {
    n: 1, name: "Who is Makey", ...LOOK,
    copy: {
      carousel: [
        { kind: "cover", callout: "WHO IS\nMAKEY?", art: "makey-tools", flip: true, shot: { fill: 1.55, ay: 0 }, facts: [] },
        { kind: "point", head: "Makey is Maker Faire’s robot *mascot.*", art: "makey-wave", shot: { fill: 1.05 }, facts: ["makey-mascot"] },
        { kind: "point", head: "It began in 2009 in *Make:* magazine.", art: "makey-mag", flip: true, shot: { fill: 1.2, ax: 0.35 }, facts: ["makey-2009"] },
        { kind: "point", head: "Kids built their own. Makers *everywhere* still do.", art: "makey-trio", shot: { fill: 1.12 }, facts: ["makey-kids", "makey-everywhere"] },
        { kind: "point", head: "In Kochi, Makey *makes.*", art: "makey-bolt", flip: true, shot: { fill: 1.35, ay: 0.2 }, facts: ["makey-kochi"] },
        { kind: "cta", cta: CS, ml: ML, body: "Make with Makey.", art: "makey-tools", facts: ["name"] },
      ],
    },
  },
  "stay-tuned": {
    n: 2, name: "Make with Makey: stay tuned", ...LOOK,
    copy: {
      carousel: [
        { kind: "cover", callout: MWM, art: "makey-tools-low", shot: { fill: 0.98 }, facts: ["name"] },
        { kind: "point", head: "A pre-event of *Maker Faire Kochi.*", art: "kerala-kochi", shot: { fill: 1.3, ay: 0.55, floor: 0 }, facts: ["pre-event"] },
        { kind: "point", head: "With maker spaces across *Kerala.*", art: "kerala-spaces", flip: true, shot: { fill: 1.3, ay: 0.4, floor: 0 }, facts: ["partner-spaces"] },
        { kind: "point", head: "A build sprint. Starts *15 December.*", art: "makey-fix", shot: { fill: 1.35, ay: 0.2 }, facts: ["sprint", "start-date"] },
        { flip: true, kind: "cta", cta: ST, body: "Make with Makey.", art: "makey-tools", facts: ["name"] },
      ],
    },
  },
  "explainer": {
    n: 3, name: "Make with Makey: what it is", ...LOOK,
    copy: {
      carousel: [
        { kind: "cover", callout: MWM, art: "makey-tools", shot: { fill: 1.9, ay: 0.08 }, flip: true, facts: ["name"] },
        { kind: "point", head: "Online. Hardware and *software.*", art: "makey-fix", flip: true, shot: { fill: 1.6, ay: 0.45 }, facts: ["online", "hw-sw"] },
        { kind: "point", head: "Four *weeks.* Four challenges.", art: "four-cogs", shot: { fill: 1.15, ay: 0.5, floor: 0 }, facts: ["four-weeks", "four-challenges"] },
        { kind: "point", head: "Not a breadboard demo. Something people can *use.*", art: "board-vs-fan", flip: true, shot: { fill: 1.05 }, facts: ["usable"] },
        { kind: "point", head: "Documented, so anyone can *build it again.*", art: "makey-book", shot: { fill: 1.5, ay: 0 }, facts: ["reproducible"] },
        { kind: "point", head: "Free. Solo or in a *duo.*", art: "makey-duo", flip: true, shot: { fill: 1.15 }, facts: ["free", "solo-duo"] },
        { kind: "point", head: "The best builds are *showcased* at Maker Faire Kochi.", art: "kerala-kochi", shot: { fill: 1.3, ay: 0.55, floor: 0 }, facts: ["showcase"] },
        { kind: "cta", cta: ST, body: "Starts 15 December.", art: "makey-tools", facts: ["start-date"] },
      ],
    },
  },
};

/** The track exploration that came before (eight tracks, then four) ended on 2026-12-04, when the brand lead chose
 *  to keep one look. It is in git history up to commit 18b08aa. */
export const HISTORY = "The track exploration (eight design tracks, then four) ended on 2026-12-04 with the brand lead's decision to keep one look; it is in git history up to commit 18b08aa.";
