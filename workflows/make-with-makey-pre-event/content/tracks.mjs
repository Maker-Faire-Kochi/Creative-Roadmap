// Make with Makey, pre-event: the one source of truth for the four design tracks, their guidelines and every word
// they set. The build reads it; TRACKS.md and the guideline pages are generated from it (src/guide.mjs). Change copy,
// rules or layout here and re-render; never edit a render or a generated page.
//
// Every piece says which facts it carries (`facts`, ids from facts.json; [] for a piece with no on-screen fact, such
// as a placeholder lower third). The build refuses an unknown id. No dates, no challenge names, no rewards or partners
// (facts.json `held`). The sign-off is COMING SOON. Studio Sans (the Poster Studio's letters) sets only `callout` and
// `cta`; everything else is set in the track's direction faces. `*word*` marks the one accent word of a line.
//
// Status: every track is exploratory (agent, 2026-12-04). Nothing here is selected until the user says so. Four more
// tracks were rejected by the user on 2026-12-04 (REJECTED, at the end).

const CO = "MAKE WITH\nMAKEY", CS = "COMING\nSOON", ML = "ഉടൻ\nവരുന്നു";
const IG = { top: 250, bottom: 340 }; // Instagram's story and reel overlays

/** The forms of pre-event content, in the order of the guideline. Sizes are final export sizes in pixels (`scale`
 *  multiplies the page). `group` puts them under one heading of the guideline. */
export const FORMS = {
  carousel: { group: "Feed", name: "Feed carousel", w: 1080, h: 1350, scale: 1, pad: 72,
    why: "The explainer: what the sprint is, how it works, who it is for, one idea a slide, then the sign-off. The one form with room for that, and it is saved and shared." },
  story: { group: "Feed", name: "Story", w: 1080, h: 1920, scale: 1, pad: 72, safe: IG,
    why: "The daily reminder, with the Poster Studio's own breathing letters: the callout, one line, the sign-off." },
  live: { group: "Video", name: "Live-action video", w: 1080, h: 1920, scale: 1, pad: 72, safe: IG, frames: ["Opener", "Subtitle card over footage", "Lower third", "Moment over footage", "End card"],
    why: "A maker or organiser talking to camera (the live-action workflows). The track dresses the footage, never replaces it: its opener, its subtitle card, its name label, one moment and its end card. Footage here is a grey placeholder." },
  beat: { group: "Video", name: "Motion poster beat", w: 1080, h: 1920, scale: 1, pad: 72, safe: IG, frames: ["The sentence arrives", "The object arrives", "The accent lands"],
    why: "One sentence of a motion poster or reel, set in the direction's display face (not Studio Sans: the callout rule), in three key frames." },
  explainer: { group: "Video", name: "Explainer frame (How things work)", w: 1080, h: 1920, scale: 1, pad: 72, safe: IG,
    why: "The How things work dress: a 3D illustration with part labels on leader lines, the ILLUSTRATION tag and a caption card. Every track shows the same beam-kit crank, so the tracks compare like for like." },
  difference: { group: "Video", name: "Difference reel frame", w: 1080, h: 1920, scale: 1, pad: 72, safe: IG, optional: true,
    why: "The “what's the difference?” trend (the difference-reels workflow): two pictures and the question. Only where the track's voice fits a comparison." },
  cover: { group: "Covers", name: "Video cover (9:16, grid-safe 4:5)", w: 1080, h: 1920, scale: 1, pad: 72, safe: { top: 300, bottom: 300 }, crop: { y: 285, h: 1350 },
    why: "The reel's cover. Instagram's grid crops it to the centre 4:5, so every word and the logo sit inside that crop (the guide lines show it)." },
  thumb: { group: "Covers", name: "YouTube thumbnail (16:9)", w: 1280, h: 720, scale: 1, pad: 56, keepOut: [{ x: 1080, y: 640, w: 200, h: 80, why: "the video's running time" }], min: { body: 22, label: 16, head: 40 },
    why: "Read at the size of a thumbnail in a list: the callout, one picture, nothing in the corner where YouTube prints the running time." },
  poster: { group: "Print and web", name: "Print poster (A4)", w: 1240, h: 1754, scale: 2, pad: 84,
    why: "The notice board. The doc's outreach runs through colleges, partner spaces and build days (pp. 7, 9). A4 at 300 dpi, bilingual sign-off, no QR until the event page exists." },
  banner: { group: "Print and web", name: "Wide banner (16:9)", w: 1920, h: 1080, scale: 1, pad: 84,
    why: "The front door: the event page header, the YouTube and LinkedIn cover, the X image and the title slide of the host kit the doc sends to colleges (pp. 7, 9)." },
  sticker: { group: "Small pieces", name: "Sticker / badge", w: 1080, h: 1080, scale: 1, pad: 70, transparent: true, min: { body: 26, label: 18, head: 40 },
    why: "A die-cut sticker for stories (and print): the track's one device carrying the callout. Transparent PNG with a white die-cut edge." },
  highlight: { group: "Small pieces", name: "Highlight cover", w: 1080, h: 1080, scale: 1, pad: 60, circle: { cx: 540, cy: 540, r: 486 },
    why: "The Make with Makey highlight on the profile. The app shows a small circle, so it is one picture, no words; the circle guide shows the crop." },
  reminder: { group: "Small pieces", name: "Story reminder (no caption)", w: 1080, h: 1920, scale: 1, pad: 72, safe: IG,
    why: "A story repost between posts: it must work with no caption and no line of copy. The callout, Makey, the sign-off." },
};

/** Content types the campaign could make but that are left out of the pre-event set, with the reason. */
export const LEFT_OUT = [
  ["Countdowns and date cards", "They need dates, which are held back."],
  ["Challenge reveals and weekly drop posts", "They need the challenge names, held until the user releases them; they belong to the sprint phase."],
  ["Reward and prize posts", "Rewards and prizes are not confirmed (doc p. 9)."],
  ["Profile picture", "The account's profile picture stays the Maker Faire Kochi mark; a campaign changes the highlight cover, not the profile."],
  ["QR and registration cards", "Registration and the event page are not launched (doc p. 9); add them when they are, with the QR's full quiet zone."],
];

/** What every track shares, so the four read as one campaign. */
export const SHARED = [
  "The callout is MAKE WITH MAKEY and the CTA is COMING SOON, both in Studio Sans (the Poster Studio's letters, air mode), on two rows. Studio Sans sets nothing else: the user's standing rule. The build fails a page that breaks it.",
  "No date of any kind (not the sprint's, not the faire's), no challenge names, rewards, prizes or partners. Facts come from the event doc and every piece names the ones it carries (content/facts.json).",
  "The official lockup, intact: long on white and paper, border on red and on footage. Never recoloured, cropped, overlapped or rebuilt; 28 px clear of anything.",
  "Makey is the makerfaire.in robot drawn on the motion posters' stage: an illustration, never mirrored (the M badge would read backwards), never touching letters.",
  "3D follows design-system/3d/STANDARD.md: CC0 models from the manifest or the beam kit, opaque faces, ink hairlines, neutral first. Objects other than Makey carry an ILLUSTRATION tag. No photographs of builds or people; footage is the speaker's own, dressed, never replaced.",
  "Malayalam gets equal presence: on every sign-off, ഉടൻ / വരുന്നു (Baloo Chettan 2 ExtraBold) stands beside COMING / SOON row for row, at the same height. It waits for a fluent speaker's review.",
  "One dominant image event per piece, a clear reading order, and nothing that doesn't carry meaning.",
];

// Art: 3D stills drawn on the motion posters' stage (src/art.mjs). Specs as in
// workflows/awareness-carousels/content/studio-assets.mjs. Illustrations, never evidence. `parts`: where a labelled
// part sits on the trimmed still (fractions of its width and height), for the explainer's leader lines.
const along = (i, n, gap) => { const k = (i - (n - 1) / 2) * gap; return [+(k * 0.81).toFixed(3), 0, +(k * 0.58).toFixed(3)]; };
const ART = {
  "makey-wave": { actors: [{ name: "makey", kind: "makey", yaw: -0.3 }], act: [["wave", "makey", 0.1, { side: 1 }], ["look", "makey", 0, { at: [0, 0.3, 3], world: true }]], frame: { yaw: -0.3, pitch: 0.12 }, t: 0.75, fill: 1.4 },
  "makey-duo": { actors: [{ name: "a", kind: "makey", at: along(0, 2, 0.32), yaw: -0.5, seed: 31 }, { name: "b", kind: "makey", at: along(1, 2, 0.32), yaw: -0.7, seed: 32 }], act: [["hop", "a", 0.1], ["wave", "b", 0.1, { side: 1 }]], t: 0.55 },
  "makey-up": { actors: [{ name: "makey", kind: "makey", yaw: -0.2 }], act: [["look", "makey", 0, { at: [0.5, 1.6, 1.5], world: true }]], t: 0.8, fill: 1.4 },
  "makey-hop": { actors: [{ name: "makey", kind: "makey", yaw: -0.35 }], act: [["hop", "makey", 0.1]], t: 0.55, fill: 1.4 },
  "makey-solo": { actors: [{ name: "a", kind: "makey", yaw: -0.5, seed: 31 }], act: [["wave", "a", 0.1, { side: 1 }]], t: 0.75 },
  // Body to the viewer, head turned to the work on its right: replaces the side-on look (critics, 2026-12-04).
  "makey-3q": { actors: [{ name: "makey", kind: "makey", yaw: -0.3 }], act: [["look", "makey", 0, { at: [1.2, 0.1, 2], world: true }]], frame: { yaw: -0.3, pitch: 0.12 }, t: 0.8 },
  "makey-up-front": { actors: [{ name: "makey", kind: "makey", yaw: -0.3 }], act: [["look", "makey", 0, { at: [0.3, 2.2, 1.2], world: true }]], frame: { yaw: -0.3, pitch: 0.12 }, t: 0.8 },
  // Makey holds the open book (the documentation) in both hands.
  "makey-book": { actors: [{ name: "makey", kind: "makey", yaw: -0.3, hold: { prop: "book", hand: "both", offset: [0, 0.01, 0.05] } }], props: [{ name: "book", model: "open-book", scale: 0.75 }], act: [["look", "makey", 0, { at: [0, 0.3, 3], world: true }]], frame: { yaw: -0.3, pitch: 0.3 }, t: 0.8 },
  "beam-crank": { props: [{ name: "crank", model: "beam-crank", yaw: -0.62 }], parts: { crank: [0.2, 0.05], arm: [0.64, 0.7] } },
  "beam-frame": { props: [{ name: "frame", model: "beam-frame-m", yaw: -0.62 }] },
  "open-book": { props: [{ name: "book", model: "open-book", yaw: -0.4 }] },
  "radio": { props: [{ name: "radio", model: "radio", yaw: -0.5 }] },
  "tent": { props: [{ name: "tent", model: "tent", yaw: -0.5 }] },
  // Red marks a fault (design-system/README.md): the fan's blades are the problem. Seen from the side, so it reads
  // as a desk fan (motor, stand, base), not a pinwheel (critics, 2026-12-04).
  "fan-fault": { props: [{ name: "fan", model: "desk-fan", yaw: -1.35 }], do: [["recolor", "fan.blades", 0, { key: "red", dur: 0.01 }]], t: 1.2, parts: { fault: [0.3, 0.3] } },
  // The same fan running, blades neutral: fixed, in use. Replaces the pale lit lamp (critics, 2026-12-04).
  "fan-on": { props: [{ name: "fan", model: "desk-fan", yaw: -1.2 }], do: [["spin", "fan.blades", 0, { speed: 8 }]], t: 1.2 },
};
export const art = (id) => { if (!ART[id]) throw new Error(`no art "${id}"`); const { parts, ...spec } = ART[id]; return spec; };
export const artParts = (id) => ART[id]?.parts || {};

const GENERAL = {
  direction: "General",
  fonts: { head: ["Anton"], body: ["IBM Plex Mono"], label: ["IBM Plex Mono"], ml: ["Baloo Chettan 2"] },
  weights: { head: ["400"], body: ["400"], label: ["500"], ml: ["800"] },
  css: { head: "400 1em/1.06 Anton", body: "400 1em/1.32 'IBM Plex Mono'", label: "500 1em/1.2 'IBM Plex Mono'", headCase: "uppercase", labelTrack: "0.06em" },
};
// The explainer shows the same illustration in every track, so the tracks compare like for like.
const EXPLAINER = { art: "beam-crank", labels: [["Crank", "crank"], ["Arm", "arm"]], caption: "Turn the crank and the arm lifts.", facts: [] };
const LOWER = { kind: "lower", name: "Speaker name", role: "What they make", facts: [] };

export const TRACKS = {
  "makey-says-hi": {
    n: 1, name: "Makey says hi", status: "exploratory (agent, 2026-12-04)", ...GENERAL, device: "bubble",
    narrative: { speaker: "Makey, in the first person", audience: "newcomers who have never built anything", feel: "welcome: this is for me", act: "follow along and come back when it opens" },
    tell: "the speech bubble: Makey talks, in the first person",
    rationale: "Makey speaks. The robot everyone already knows from the teaser turns to the newcomer and talks in a speech bubble, so the sprint reads as an invitation, not a competition. It keeps the teaser's white-on-red callout exactly, so it is the natural next post after COMING SOON; the difference is the voice: first person, short, warm.",
    colours: { ground: "#ED1C24", text: "#FFFFFF", studio: "#FFFFFF", cta: { fg: "#ED1C24", plate: "#FFFFFF" }, accent: "#FFFFFF", bubble: "#FFFFFF", bubbleInk: "#222222", rule: "#FFFFFF" },
    logo: "border", makeyEdge: true, bubble: true, tall: 1.3,
    guide: {
      type: [["Callout", "Studio Sans, air", "white"], ["CTA", "Studio Sans, air", "red on a white plate"], ["What Makey says (the bubble)", "Anton, uppercase", "ink on white"], ["Supporting line", "IBM Plex Mono Regular", "white"], ["Labels", "IBM Plex Mono Medium, uppercase", "white"]],
      colour: ["Red #ED1C24 is the ground: the brand's own field.", "White is everything that speaks: the callout, the bubble, the CTA plate, Makey's sticker edge.", "Ink #222222 only inside the bubble, for reading. No cyan outside the logo."],
      layout: "One Makey and one bubble per piece, the bubble's tail at Makey's head. Callout across the top on the cover; on the points the bubble is the headline and Makey stands under it, switching sides once (never mirrored). Sign-off: COMING SOON on its white plate, Makey waving.",
      makey: "The narrator: big (half the width or more), white sticker edge, a new pose where it means something (waving hello, looking up at what he says, jumping at “you build it”).",
      motion: "The Studio's letter loop on the callout and CTA. The bubble pops open from the tail's root and stays; a new line squeezes in with a 5% bounce. Makey waves on the first beat.",
      voice: "First person, short, warm, plain: “I”, “you”, “let's”. “Hi, I'm Makey.” · “Every week, I'll bring you one real-world problem.” · “You build it. You write it up. You share it.”",
      never: ["Makey promising anything the doc doesn't (no prizes, no “win”).", "More than one bubble on a page.", "A red Makey on red without the white edge.", "Studio Sans in the bubble."],
    },
    rules: {
      carousel: "The bubble is the headline; Makey under it is the image.",
      story: "Bubble and Makey fill the middle; Makey at least half the width.",
      live: "Subtitles are speech bubbles with the tail at the speaker; Makey only arrives as a sticker moment.",
      beat: "The sentence is Makey's line, set in his bubble and filled phrase by phrase while he listens; the logo lands last.",
      explainer: "Red ground, white label plates, ink leaders; the caption sits in Makey's bubble.",
      difference: "Makey asks the question in his bubble, between the two pictures.",
      cover: "Callout, bubble, Makey big: all inside the 4:5 crop.",
      thumb: "Callout left, Makey right with his bubble; the bubble is the second read.",
      poster: "Makey and his bubble are the image; three ruled points; bilingual sign-off.",
      banner: "Callout and line left, Makey and bubble right.",
      sticker: "A white speech bubble die-cut, the callout in red inside it.",
      highlight: "Makey waving, on red, with his white edge: no words.",
      reminder: "Callout, Makey waving, the sign-off; no bubble needed.",
    },
    skip: {},
    copy: {
      carousel: [
        { kind: "cover", callout: CO, bubble: "Hi, I’m Makey.", body: "A free online build sprint.", art: "makey-wave", facts: ["name", "free", "online", "sprint"] },
        { kind: "point", bubble: "Every week, I’ll bring you one real-world problem.", body: "Four weeks. Free. Online.", art: "makey-up", facts: ["weekly-problem", "four-weeks", "free", "online"] },
        { kind: "point", bubble: "You build it. You write it up. You share it.", body: "Build a solution, document it in the open and submit it.", art: "makey-hop", makeyRight: true, facts: ["build-doc-submit"] },
        { kind: "point", bubble: "Come on your own, or bring a friend.", body: "Solo or in a duo, from anywhere. Build days in Kochi and Calicut.", art: "makey-wave", facts: ["solo-duo", "anyone", "build-days"] },
        { kind: "cta", cta: CS, ml: ML, body: "The best builds are showcased at Maker Faire Kochi.", art: "makey-wave", facts: ["showcase"] },
      ],
      story: { callout: CO, bubble: "Hi, I’m Makey. Let’s build something real.", cta: CS, ml: ML, art: "makey-wave", facts: ["name"] },
      live: [
        { kind: "opener", callout: CO, bubble: "Hi, I’m Makey.", art: "makey-wave", facts: ["name"] },
        { kind: "subtitle", sub: "Every week, one real-world problem.", facts: ["weekly-problem"] },
        LOWER,
        { kind: "moment", bubble: "Hi, I’m Makey.", art: "makey-wave", facts: ["name"] },
        { kind: "end", cta: CS, ml: ML, art: "makey-wave", facts: [] },
      ],
      beat: [1, 2, 3].map((stage) => ({ stage, head: "Every week, I’ll bring you one real-world problem.", art: "makey-up", facts: ["weekly-problem"] })),
      explainer: EXPLAINER,
      difference: { head: "What’s the difference?", left: { label: "Solo", art: "makey-solo" }, right: { label: "Duo", art: "makey-duo" }, art: "makey-3q", facts: ["solo-duo"] },
      cover: { callout: CO, bubble: "Hi, I’m Makey.", art: "makey-wave", facts: ["name"] },
      thumb: { callout: CO, bubble: "Hi, I’m Makey.", art: "makey-wave", facts: ["name"] },
      poster: { label: "A free online build sprint", callout: CO, bubble: "Hi, I’m Makey. Let’s build something real.", points: ["One real-world problem every week, for four weeks.", "Build it, document it in the open, submit it.", "Solo or in a duo, from anywhere. Build days in Kochi and Calicut."], cta: CS, ml: ML, art: "makey-wave", facts: ["free", "online", "sprint", "weekly-problem", "four-weeks", "build-doc-submit", "solo-duo", "anyone", "build-days"] },
      banner: { callout: CO, bubble: "Hi, I’m Makey. Let’s build something real.", body: "A free online build sprint.", cta: CS, ml: ML, art: "makey-wave", facts: ["free", "online", "sprint"] },
      sticker: { callout: CO, facts: ["name"] },
      highlight: { art: "makey-wave", facts: [] },
      reminder: { callout: CO, cta: CS, ml: ML, art: "makey-wave", facts: ["name"] },
    },
  },

  "show-your-work": {
    n: 2, name: "Show your work", status: "exploratory (agent, 2026-12-04)", ...GENERAL, device: "steps",
    narrative: { speaker: "the maker community, as one builder to another", audience: "students and tinkerers who already make things", feel: "pride in a build anyone can follow", act: "plan a build and document it in the open" },
    tell: "the lab notebook: paper, a hairline grid, numbered steps, labelled diagrams",
    rationale: "The open notebook. The sprint's real difference is that every entry is a documented build anyone can learn from, so this track speaks builder to builder and looks like a lab notebook: paper, a hairline grid, numbered steps, a beam-kit mechanism drawn as a labelled illustration. Makey stands in the margin, facing us and looking at the work, and on the sign-off holds the open book. Red marks only the step being asked for.",
    colours: { ground: "#F6F6F3", text: "#222222", studio: "#222222", cta: { fg: "#ED1C24", plate: null }, accent: "#ED1C24", grid: "rgba(34,34,34,0.09)", rule: "#222222" },
    logo: "long", grid: true, steps: true, tall: 1.2, tagArt: true,
    guide: {
      type: [["Callout", "Studio Sans, air", "ink"], ["CTA", "Studio Sans, air", "red, no plate"], ["Headline", "Anton, uppercase", "ink, one word in red"], ["Step numbers 01–03", "IBM Plex Mono Medium", "red"], ["Supporting line, steps", "IBM Plex Mono Regular", "ink"], ["Labels, ILLUSTRATION tags", "IBM Plex Mono Medium, uppercase", "ink"]],
      colour: ["Paper #F6F6F3 and ink #222222 are the structure, with a 9% ink hairline grid.", "Red marks only the action being asked for: the step number and the one word that is the step.", "Red inside a beam-kit diagram is the drive (the 3D standard). No cyan outside the logo."],
      layout: "A numbered sequence: each point is a step with its number on a hairline rule, the headline, one line, then a labelled diagram. Makey stands in the margin beside the diagram, never on it.",
      makey: "The observer: in the margin, body to the viewer, head turned to the work. On the sign-off he holds the open book: the documentation is the point.",
      motion: "The Studio's letter loop on the callout and CTA. Steps write in one after another (0.45 s each); the crank turns once, red drive first. Nothing tilts or bounces: the notebook is calm.",
      voice: "Plain, precise, a little proud. Imperatives and numbers: “Build it. Document it. Submit it.” · “Document it in the open.”",
      never: ["Decoration on the grid (stickers, tape, doodles).", "More than one red word in a headline.", "The challenge names, even as examples of builds.", "A diagram presented as a real entry."],
    },
    rules: {
      carousel: "One step per slide: number, rule, headline, line, labelled diagram.",
      story: "The three steps as a numbered list; diagram and Makey in the margin below.",
      live: "Subtitles on a flat paper card, untilted; a red step number marks the step being said.",
      beat: "Step number and diagram are there first; the sentence writes in; the red word lands last.",
      explainer: "The notebook's own page: grid, numbered labels, ink leaders.",
      cover: "Label row, callout, the three steps; the diagram stays inside the 4:5 crop.",
      thumb: "Callout and the three verbs; the diagram on the right.",
      poster: "Three numbered points; the diagram large; bilingual sign-off.",
      banner: "Callout and numbered steps left, Makey and the diagram right.",
      sticker: "A paper notebook tab with the grid, the callout in ink.",
      highlight: "Makey holding the open book, on paper: no words.",
      reminder: "Callout, Makey with the book, the red sign-off.",
    },
    skip: { difference: "A comparison would need two definitions the event doc doesn't give (a documented build against an undocumented one). The notebook's numbered steps already carry the idea." },
    copy: {
      carousel: [
        { kind: "cover", label: "Free · Online · Four weeks", callout: CO, body: "One real-world problem every week.", art: "beam-crank", side: "makey-3q", facts: ["name", "free", "online", "four-weeks", "weekly-problem"] },
        { kind: "point", step: "01", head: "*Build* a solution people can use.", body: "Finished products people can actually use, on problems that matter here.", art: "beam-frame", facts: ["finished", "problems-here", "build-doc-submit"] },
        { kind: "point", step: "02", head: "*Document* it in the open.", body: "Every accepted entry is a documented, reproducible build anyone can learn from.", art: "open-book", facts: ["open-knowledge", "build-doc-submit"] },
        { kind: "point", step: "03", head: "*Submit* it.", body: "The best builds are showcased at Maker Faire Kochi.", art: "beam-crank", facts: ["build-doc-submit", "showcase"] },
        { kind: "cta", cta: CS, ml: ML, body: "Free. Online. Solo or in a duo, from anywhere.", art: "makey-book", facts: ["free", "online", "solo-duo", "anyone"] },
      ],
      story: { label: "Free · Online · Four weeks", callout: CO, steps: ["Build it.", "Document it in the open.", "Submit it."], cta: CS, ml: ML, art: "beam-crank", side: "makey-3q", facts: ["free", "online", "four-weeks", "build-doc-submit"] },
      live: [
        { kind: "opener", label: "Free · Online · Four weeks", callout: CO, art: "beam-crank", facts: ["name", "free", "online", "four-weeks"] },
        { kind: "subtitle", step: "02", sub: "Document it in the open.", facts: ["build-doc-submit"] },
        LOWER,
        { kind: "moment", step: "02", art: "beam-crank", facts: [] },
        { kind: "end", cta: CS, ml: ML, art: "makey-book", facts: [] },
      ],
      beat: [1, 2, 3].map((stage) => ({ stage, step: "02", head: "*Document* it in the open.", art: "open-book", facts: ["build-doc-submit"] })),
      explainer: EXPLAINER,
      cover: { label: "Free · Online · Four weeks", callout: CO, steps: ["Build it.", "Document it in the open.", "Submit it."], art: "beam-crank", side: "makey-3q", facts: ["free", "online", "four-weeks", "build-doc-submit"] },
      thumb: { callout: CO, head: "Build it. *Document* it. Submit it.", art: "beam-crank", side: "makey-3q", facts: ["build-doc-submit"] },
      poster: { label: "Free · Online · Four weeks", callout: CO, points: ["One real-world problem every week, for four weeks.", "Build it and document it in the open.", "Submit it. The best builds are showcased at Maker Faire Kochi."], cta: CS, ml: ML, art: "beam-crank", side: "makey-3q", facts: ["free", "online", "sprint", "weekly-problem", "four-weeks", "build-doc-submit", "showcase"] },
      banner: { label: "Free · Online · Four weeks", callout: CO, steps: ["Build it.", "Document it in the open.", "Submit it."], cta: CS, ml: ML, art: "beam-crank", side: "makey-3q", facts: ["free", "online", "four-weeks", "build-doc-submit"] },
      sticker: { callout: CO, facts: ["name"] },
      highlight: { art: "makey-book", facts: [] },
      reminder: { callout: CO, cta: CS, ml: ML, art: "makey-book", facts: ["name"] },
    },
  },

  "problem-first": {
    n: 3, name: "Problem first", status: "exploratory (agent, 2026-12-04)", ...GENERAL, device: "frame",
    narrative: { speaker: "the place: the everyday things around us that could work better", audience: "college students, clubs and makers who want their work to be useful", feel: "purpose: my build could matter here", act: "think about a problem worth solving and get a team ready" },
    tell: "the red clipped-corner frame around a paper window, red only on the fault",
    rationale: "The problem comes first. The sprint asks for finished things people can actually use, on problems that matter here, so this track leads with the problem and keeps Makey for the sign-off. It is the closest to the media team's posters: a red clipped-corner frame around a window, but the window holds one everyday object drawn on the 3D standard and labelled as an illustration, with red only on the part that is the problem (the fan's blades). Later the same fan runs, blades neutral: fixed.",
    colours: { ground: "#FFFFFF", text: "#222222", studio: "#FFFFFF", cta: { fg: "#FFFFFF", plate: "#ED1C24" }, accent: "#ED1C24", frame: "#ED1C24", window: "#F6F6F3", rule: "#ED1C24" },
    logo: "long", frame: true, tall: 1.25, tagArt: true,
    guide: {
      type: [["Callout", "Studio Sans, air", "white on the red frame"], ["CTA", "Studio Sans, air", "white on red"], ["Headline", "Anton, uppercase", "ink, one word or phrase in red"], ["Supporting line", "IBM Plex Mono Regular", "ink on white, white on red"], ["Labels, ILLUSTRATION tags", "IBM Plex Mono Medium, uppercase", "ink"]],
      colour: ["White is the ground; red #ED1C24 is the frame: filled where the Studio letters speak, a heavy outline around the points.", "Paper #F6F6F3 is the window that holds the object.", "Inside the window red marks the fault (the 3D standard): the fan's blades. Fixed, they turn neutral."],
      layout: "Every piece is a frame and a window. The frame is filled red on the cover and sign-off, an outline on the points; one object per window.",
      makey: "Only on the sign-off: small, waving, white sticker edge on red. The objects carry the story.",
      motion: "The Studio's letter loop on the callout and CTA. The frame draws in along its edge; the object turns slowly in its window (turntable).",
      voice: "Grounded, local, practical: “here”, “people”, “use”. “Every week, one real-world problem.” · “Build something people can actually use.”",
      never: ["A challenge named, or an object that gives one away.", "A photograph in the window.", "The frame in any colour but red.", "Studio Sans outside the frame's callout and CTA."],
    },
    rules: {
      carousel: "Problem (red blades) on the cover, the fix (the fan running) two slides later.",
      story: "Frame and window on top, headline and sign-off on white below.",
      live: "Subtitle cards are white with the red clipped corner; the window slides in as the moment.",
      beat: "The window holds the fault from the start; the sentence writes in; the red word lands last.",
      explainer: "The illustration sits in the paper window inside the red outline frame.",
      cover: "The filled frame with the callout and the window, inside the 4:5 crop.",
      thumb: "Frame with the callout left, the window with the fan right.",
      poster: "The frame across the top two thirds, ruled points below.",
      banner: "Frame with the callout and sign-off left, the window right.",
      sticker: "A red clipped-corner plate, the callout in white.",
      highlight: "The fan with red blades in its paper window, on red: no words.",
      reminder: "The filled frame, the callout, the sign-off and Makey waving.",
    },
    skip: { difference: "Problem first holds one object per window, the problem; two pictures side by side would split its one dominant image. Its own before-and-after (the red-bladed fan, then the fan running) already does the comparing." },
    copy: {
      carousel: [
        { kind: "cover", callout: CO, body: "A free online build sprint on problems that matter here.", art: "fan-fault", facts: ["name", "free", "online", "sprint", "problems-here"] },
        { kind: "point", head: "Every week, one *real-world* problem.", body: "Four weeks, four problems that matter here.", art: "radio", facts: ["weekly-problem", "four-weeks", "problems-here"] },
        { kind: "point", head: "Build something people can *actually use*.", body: "Finished, and properly documented.", art: "fan-on", facts: ["finished"] },
        { kind: "point", head: "The best builds are *showcased* at Maker Faire Kochi.", body: "Anyone can take part: solo or in a duo, online from anywhere.", art: "tent", facts: ["showcase", "anyone", "solo-duo", "online"] },
        { kind: "cta", cta: CS, ml: ML, body: "Make with Makey. A free online build sprint.", art: "makey-wave", facts: ["name", "free", "online", "sprint"] },
      ],
      story: { callout: CO, head: "Every week, one *real-world* problem.", cta: CS, ml: ML, art: "fan-fault", facts: ["weekly-problem"] },
      live: [
        { kind: "opener", callout: CO, art: "fan-fault", facts: ["name"] },
        { kind: "subtitle", sub: "Every week, one real-world problem.", facts: ["weekly-problem"] },
        LOWER,
        { kind: "moment", art: "fan-fault", facts: [] },
        { kind: "end", cta: CS, ml: ML, art: "makey-wave", facts: [] },
      ],
      beat: [1, 2, 3].map((stage) => ({ stage, head: "Every week, one *real-world* problem.", art: "fan-fault", facts: ["weekly-problem"] })),
      explainer: EXPLAINER,
      cover: { callout: CO, art: "fan-fault", facts: ["name"] },
      thumb: { callout: CO, head: "Every week, one *real-world* problem.", art: "fan-fault", facts: ["weekly-problem"] },
      poster: { label: "A free online build sprint", callout: CO, points: ["Every week, one real-world problem that matters here.", "Build something people can actually use, and document it.", "Anyone can take part, solo or in a duo: online from anywhere, with build days in Kochi and Calicut."], cta: CS, ml: ML, art: "fan-fault", facts: ["free", "online", "sprint", "weekly-problem", "problems-here", "finished", "anyone", "solo-duo", "build-days"] },
      banner: { callout: CO, head: "Every week, one *real-world* problem.", body: "A free online build sprint.", cta: CS, ml: ML, art: "fan-fault", facts: ["weekly-problem", "free", "online", "sprint"] },
      sticker: { callout: CO, facts: ["name"] },
      highlight: { art: "fan-fault", facts: [] },
      reminder: { callout: CO, cta: CS, ml: ML, art: "makey-wave", facts: ["name"] },
    },
  },

  "your-questions": {
    n: 4, name: "Your questions", status: "exploratory (agent, 2026-12-04)", ...GENERAL, device: "question",
    narrative: { speaker: "the newcomer, asking; the answer comes back plain", audience: "people who want in but have doubts: is it for me, does it cost, what do I do", feel: "doubt turning into “I can do this”", act: "ask, and come back to sign up when it opens" },
    tell: "every piece is split: the question on paper above, the answer in white on red below",
    rationale: "The questions. Newcomers stall on the same few doubts, so this track lets them speak first: each piece is split in two, the question in ink on paper above (its question mark the only red there), the answer big in white on red below, taken straight from the doc. The question “When does it start?” is answered by the sign-off, COMING SOON, which turns the missing date into the hook. Makey stands on the answer side, looking up at the question.",
    colours: { ground: "#ED1C24", text: "#FFFFFF", studio: "#222222", cta: { fg: "#FFFFFF", plate: null }, accent: "#ED1C24", paper: "#F6F6F3", ink: "#222222", rule: "#FFFFFF" },
    logo: "border", question: true, makeyEdge: true, tall: 1.25,
    guide: {
      type: [["Callout", "Studio Sans, air", "ink on paper"], ["CTA (the answer to “When?”)", "Studio Sans, air", "white on red"], ["The question", "Anton, uppercase", "ink on paper; the ? in red"], ["The answer", "Anton, uppercase", "white on red, the largest type on the piece"], ["Supporting line", "IBM Plex Mono Regular", "white on red"], ["Labels", "IBM Plex Mono Medium, uppercase", "ink on paper"]],
      colour: ["Paper #F6F6F3 holds the question, red #ED1C24 the answer: the ground itself shows who is speaking.", "Red on the paper half only as the question mark.", "White on red for the answer and the sign-off; the border lockup on red."],
      layout: "A horizontal split, question above (about 40%), answer below. The question is one line or two; the answer is a few words, as big as they fit. Makey stands on the red half, white edge, looking up at the question.",
      makey: "The listener: on the answer side, looking up at the question; he waves on the sign-off. He never asks or answers in a bubble (that is Makey says hi).",
      motion: "The Studio's letter loop on the callout and CTA. The question types in on paper; a beat later the red half slides up from the bottom and the answer lands on it in one move.",
      voice: "The question in the newcomer's words, short and honest (“Who can take part?” · “Does it cost anything?”); the answer from the doc, as short as it can be and still be true (“Anyone.” · “No. It's free.”).",
      never: ["A question the doc can't answer yet (dates, prizes, challenges), except “When?”, whose answer is COMING SOON.", "An answer longer than the question needs.", "Both halves the same colour.", "A speech bubble."],
    },
    rules: {
      carousel: "One question a slide; the last one is “When does it start?”, answered by COMING SOON.",
      story: "Callout and question on paper, answer and Makey on red, the sign-off last.",
      live: "Subtitles are white on red cards, tilted; an audience question pops up on paper as the moment.",
      beat: "Question first on paper, then the red half slides up with the answer.",
      explainer: "The question on paper above; the illustration and its answer-caption on red.",
      difference: "“What's the difference?” is the question; solo and duo are the answer half.",
      cover: "Split at the middle of the 4:5 crop: callout and question above, answer below.",
      thumb: "Paper left with the question, red right with the answer and Makey.",
      poster: "Callout, then three questions and answers stacked, the sign-off answering “When?”.",
      banner: "Question on the paper half, answer and Makey on the red half.",
      sticker: "A red circle with a white question mark, the callout on a paper band.",
      highlight: "The question mark on the split: no words.",
      reminder: "“When does it start?” above, COMING SOON below.",
    },
    skip: {},
    copy: {
      carousel: [
        { kind: "cover", callout: CO, q: "What is it*?*", a: "A free online build sprint.", art: "makey-up-front", facts: ["name", "free", "online", "sprint"] },
        { kind: "point", q: "Who can take part*?*", a: "Anyone.", body: "Solo or in a duo, from anywhere.", art: "makey-up-front", facts: ["anyone", "solo-duo"] },
        { kind: "point", q: "What do I do*?*", a: "Build it. Document it. Submit it.", body: "One real-world problem every week, for four weeks.", art: "makey-hop", facts: ["build-doc-submit", "weekly-problem", "four-weeks"] },
        { kind: "point", q: "Does it cost anything*?*", a: "No. It’s free.", body: "Online, with build days in Kochi and Calicut.", art: "makey-up-front", facts: ["free", "online", "build-days"] },
        { kind: "cta", q: "When does it start*?*", cta: CS, ml: ML, body: "Make with Makey. A free online build sprint.", art: "makey-wave", facts: ["name", "free", "online", "sprint"] },
      ],
      story: { callout: CO, q: "Who can take part*?*", a: "Anyone.", body: "Solo or in a duo, from anywhere.", cta: CS, ml: ML, art: "makey-up-front", facts: ["anyone", "solo-duo"] },
      live: [
        { kind: "opener", callout: CO, q: "What is it*?*", art: "makey-up-front", facts: ["name"] },
        { kind: "subtitle", sub: "Anyone can take part.", facts: ["anyone"] },
        LOWER,
        { kind: "moment", q: "Who can take part*?*", facts: [] },
        { kind: "end", q: "When does it start*?*", cta: CS, ml: ML, art: "makey-wave", facts: [] },
      ],
      beat: [1, 2, 3].map((stage) => ({ stage, q: "Who can take part*?*", a: "Anyone.", art: "makey-up-front", facts: ["anyone"] })),
      explainer: { ...EXPLAINER, q: "How does a crank work*?*" },
      difference: { head: "What’s the difference*?*", left: { label: "Solo", art: "makey-solo" }, right: { label: "Duo", art: "makey-duo" }, facts: ["solo-duo"] },
      cover: { callout: CO, q: "Who can take part*?*", a: "Anyone.", art: "makey-up-front", facts: ["anyone"] },
      thumb: { callout: CO, q: "Who can take part*?*", a: "Anyone.", art: "makey-up-front", facts: ["anyone"] },
      poster: { label: "A free online build sprint", callout: CO, qa: [["Who can take part*?*", "Anyone, from anywhere. Solo or in a duo."], ["What do I do*?*", "Build a solution, document it in the open and submit it. One real-world problem every week, for four weeks."], ["Does it cost anything*?*", "No. It’s free and online, with build days in Kochi and Calicut."]], q: "When does it start*?*", cta: CS, ml: ML, art: "makey-wave", facts: ["free", "online", "sprint", "anyone", "solo-duo", "build-doc-submit", "weekly-problem", "four-weeks", "build-days"] },
      banner: { callout: CO, q: "Does it cost anything*?*", a: "No. It’s free.", body: "A free online build sprint.", cta: CS, ml: ML, art: "makey-up-front", facts: ["free", "online", "sprint"] },
      sticker: { callout: CO, facts: ["name"] },
      highlight: { facts: [] },
      reminder: { q: "When does it start*?*", callout: CO, cta: CS, ml: ML, art: "makey-wave", facts: ["name"] },
    },
  },

};

/** Tracks the user rejected. Kept as a record only (AGENTS.md: record selected, exploratory or rejected); their
 *  guidelines, copy and code are in git history at commit 60b7c2e. */
export const REJECTED = [
  ["make-some-noise", "Make some noise", "rejected by the user, 2026-12-04"],
  ["the-drop", "The drop", "rejected by the user, 2026-12-04"],
  ["the-notice", "The notice", "rejected by the user, 2026-12-04"],
  ["desk-to-faire", "Desk to faire", "rejected by the user, 2026-12-04"],
];
