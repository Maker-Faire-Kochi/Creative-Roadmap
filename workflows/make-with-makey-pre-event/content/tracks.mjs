// Make with Makey, pre-event: the one source of truth for the four design tracks and every word they set.
// The written guidelines (why each track exists, its rules, what it must never do) are in ../TRACKS.md; this file is
// what the build reads. Change copy or layout here and re-render; never edit a render.
//
// Every piece below says which facts it carries (`facts`, ids from facts.json). The build refuses an unknown id.
// No dates, no challenge names, no rewards or partners (facts.json `held`). The sign-off is COMING SOON.
// Studio Sans (the Poster Studio's letters) sets only `callout` and `cta`; everything else is set in the track's
// direction faces. `*word*` marks the one accent word of a line (its colour role is in the track's `colours`).
//
// Status: every track is exploratory (agent, 2026-12-04). Nothing here is selected until the user says so.

/** The forms of pre-event content. Sizes are final export sizes in pixels (`scale` multiplies the page). */
export const FORMS = {
  carousel: {
    name: "Feed carousel", w: 1080, h: 1350, scale: 1, pad: 72,
    why: "The explainer. The one form that has room to say what the sprint is, how it works and who it is for, one idea a slide, and it can be saved and shared. Five slides: cover, three points, sign-off.",
  },
  story: {
    name: "Story (motion callout)", w: 1080, h: 1920, scale: 1, pad: 72, safe: { top: 250, bottom: 340 },
    why: "The reminder. Stories reach followers daily and carry the Poster Studio's own breathing letters, so the campaign moves without a sentence-by-sentence reel. One callout, one line, the sign-off. Stills by default; key frames or an 8-second loop when asked.",
  },
  poster: {
    name: "Print poster (A4)", w: 1240, h: 1754, scale: 2,  pad: 84,
    why: "The notice board. The doc's outreach runs through colleges, partner spaces and build days (pp. 7, 9), and a campus notice board is where a newcomer meets it offline. A4 at 300 dpi, bilingual sign-off (COMING SOON and ഉടൻ വരുന്നു), no QR until the event page exists.",
  },
  banner: {
    name: "Wide banner (16:9)", w: 1920, h: 1080, scale: 1, pad: 84,
    why: "The front door. One 16:9 image serves as the event page header, the YouTube and LinkedIn cover, the X post image and the title slide of the host kit the doc sends to colleges (pp. 7, 9).",
  },
};

// Art: 3D stills drawn on the motion posters' stage (src/art.mjs). Specs as in
// workflows/awareness-carousels/content/studio-assets.mjs. Illustrations, never evidence.
const along = (i, n, gap) => { const k = (i - (n - 1) / 2) * gap; return [+(k * 0.81).toFixed(3), 0, +(k * 0.58).toFixed(3)]; };
const ART = {
  "makey-wave": { actors: [{ name: "makey", kind: "makey", yaw: -0.3 }], act: [["wave", "makey", 0.1, { side: 1 }], ["look", "makey", 0, { at: [0, 0.3, 3], world: true }]], frame: { yaw: -0.3, pitch: 0.12 }, t: 0.75, fill: 1.4 },
  "makey-look": { actors: [{ name: "makey", kind: "makey", yaw: 0.5 }], act: [["look", "makey", 0, { at: [2, 0.2, 0.5], world: true }]], t: 0.8 },
  "makey-duo": { actors: [{ name: "a", kind: "makey", at: along(0, 2, 0.32), yaw: -0.5, seed: 31 }, { name: "b", kind: "makey", at: along(1, 2, 0.32), yaw: -0.7, seed: 32 }], act: [["hop", "a", 0.1], ["wave", "b", 0.1, { side: 1 }]], t: 0.55 },
  "makey-up": { actors: [{ name: "makey", kind: "makey", yaw: -0.2 }], act: [["look", "makey", 0, { at: [0.5, 1.6, 1.5], world: true }]], t: 0.8, fill: 1.4 },
  "makey-hop": { actors: [{ name: "makey", kind: "makey", yaw: -0.35 }], act: [["hop", "makey", 0.1]], t: 0.55, fill: 1.4 },
  "makey-solo": { actors: [{ name: "a", kind: "makey", yaw: -0.5, seed: 31 }], act: [["wave", "a", 0.1, { side: 1 }]], t: 0.75 },
  "beam-crank": { props: [{ name: "crank", model: "beam-crank", yaw: -0.62 }] },
  "cog": { props: [{ name: "cog", model: "cog", yaw: -0.4 }] },
  "beam-frame": { props: [{ name: "frame", model: "beam-frame-m", yaw: -0.62 }] },
  "open-book": { props: [{ name: "book", model: "open-book", yaw: -0.4 }] },
  "radio": { props: [{ name: "radio", model: "radio", yaw: -0.5 }] },
  "tent": { props: [{ name: "tent", model: "tent", yaw: -0.5 }] },
  // Red marks a fault (design-system/README.md): the fan's blades are the problem.
  "fan-fault": { props: [{ name: "fan", model: "desk-fan", yaw: -0.4 }], do: [["recolor", "fan.blades", 0, { key: "red", dur: 0.01 }]], t: 1.2 },
  // The shade lit: it works.
  "lamp-on": { props: [{ name: "lamp", model: "table-lamp" }], do: [["glow", "lamp.shade", 0.1, { amount: 0.7 }]], t: 1.4 },
};
export const art = (id) => { if (!ART[id]) throw new Error(`no art "${id}"`); return ART[id]; };

const GENERAL = {
  direction: "General",
  fonts: { head: ["Anton"], body: ["IBM Plex Mono"], label: ["IBM Plex Mono"], ml: ["Baloo Chettan 2"] },
  weights: { head: ["400"], body: ["400"], label: ["500"], ml: ["800"] },
  css: { head: "400 1em/1.06 Anton", body: "400 1em/1.32 'IBM Plex Mono'", label: "500 1em/1.2 'IBM Plex Mono'", headCase: "uppercase", labelTrack: "0.06em" },
};
const NOISE = {
  direction: "Loud Design / Make Some Noise",
  fonts: { head: ["Dela Gothic One"], body: ["Inter"], label: ["Inter"], ml: ["Baloo Chettan 2"] },
  weights: { head: ["400"], body: ["500"], label: ["700"], ml: ["800"] },
  css: { head: "400 1em/1.38 'Dela Gothic One'", body: "500 1em/1.3 Inter", label: "700 1em/1.2 Inter", headCase: "uppercase", labelTrack: "0.04em" },
};

export const TRACKS = {
  "makey-says-hi": {
    n: 1, name: "Makey says hi", status: "exploratory (agent, 2026-12-04)", ...GENERAL,
    narrative: { speaker: "Makey, in the first person", audience: "newcomers who have never built anything", feel: "welcome: this is for me", act: "follow along and come back when it opens" },
    rationale: "Makey speaks. The robot everyone already knows from the teaser turns to the newcomer and talks in a speech bubble, so the sprint reads as an invitation, not a competition. It keeps the teaser's white-on-red callout exactly, so it is the natural next post after COMING SOON; the difference is the voice: first person, short, warm.",
    // Ground and its pairs (design-system/color-motion.md: red ground → white letters, ink accent, border lockup).
    colours: { ground: "#ED1C24", text: "#FFFFFF", studio: "#FFFFFF", cta: { fg: "#ED1C24", plate: "#FFFFFF" }, accent: "#FFFFFF", bubble: "#FFFFFF", bubbleInk: "#222222", rule: "#FFFFFF" },
    logo: "border", makeyEdge: true, bubble: true, tall: 1.3,
    copy: {
      carousel: [
        { kind: "cover", callout: "MAKE WITH\nMAKEY", bubble: "Hi, I’m Makey.", body: "A free online build sprint.", art: "makey-wave", facts: ["name", "free", "online", "sprint"] },
        { kind: "point", bubble: "Every week, I’ll bring you one real-world problem.", body: "Four weeks. Free. Online.", art: "makey-up", facts: ["weekly-problem", "four-weeks", "free", "online"] },
        { kind: "point", bubble: "You build it. You write it up. You share it.", body: "Build a solution, document it in the open and submit it.", art: "makey-hop", makeyRight: true, facts: ["build-doc-submit"] },
        { kind: "point", bubble: "Come on your own, or bring a friend.", body: "Solo or in a duo, from anywhere. Build days in Kochi and Calicut.", art: "makey-wave", facts: ["solo-duo", "anyone", "build-days"] },
        { kind: "cta", cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", body: "The best builds are showcased at Maker Faire Kochi.", art: "makey-wave", facts: ["showcase"] },
      ],
      story: { callout: "MAKE WITH\nMAKEY", bubble: "Hi, I’m Makey. Let’s build something real.", cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "makey-wave", facts: ["name"] },
      poster: { label: "A free online build sprint", callout: "MAKE WITH\nMAKEY", bubble: "Hi, I’m Makey. Let’s build something real.", points: ["One real-world problem every week, for four weeks.", "Build it, document it in the open, submit it.", "Solo or in a duo, from anywhere. Build days in Kochi and Calicut."], cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "makey-wave", facts: ["free", "online", "sprint", "weekly-problem", "four-weeks", "build-doc-submit", "solo-duo", "anyone", "build-days"] },
      banner: { callout: "MAKE WITH\nMAKEY", bubble: "Hi, I’m Makey. Let’s build something real.", body: "A free online build sprint.", cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "makey-wave", facts: ["free", "online", "sprint"] },
    },
  },

  "show-your-work": {
    n: 2, name: "Show your work", status: "exploratory (agent, 2026-12-04)", ...GENERAL,
    narrative: { speaker: "the maker community, as one builder to another", audience: "students and tinkerers who already make things", feel: "pride in a build anyone can follow", act: "plan a build and document it in the open" },
    rationale: "The open notebook. The sprint's real difference is that every entry is a documented build anyone can learn from, so this track speaks builder to builder and looks like a lab notebook: paper, a hairline grid, numbered steps, a beam-kit mechanism drawn as a labelled illustration. Makey stands small in the margin, looking at the work. Red marks only the step being asked for.",
    colours: { ground: "#F6F6F3", text: "#222222", studio: "#222222", cta: { fg: "#ED1C24", plate: null }, accent: "#ED1C24", grid: "rgba(34,34,34,0.09)", rule: "#222222" },
    logo: "long", grid: true, steps: true, tall: 1.2, tagArt: true,
    copy: {
      carousel: [
        { kind: "cover", label: "Free · Online · Four weeks", callout: "MAKE WITH\nMAKEY", body: "Build it. Document it. Submit it.", art: "beam-crank", side: "makey-look", facts: ["name", "free", "online", "four-weeks", "build-doc-submit"] },
        { kind: "point", step: "01", head: "One *real-world* problem, every week.", body: "Four weeks, four problems that matter here.", art: "cog", facts: ["weekly-problem", "four-weeks", "problems-here"] },
        { kind: "point", step: "02", head: "Build a solution people can *use*.", body: "Finished products people can actually use.", art: "beam-frame", facts: ["finished"] },
        { kind: "point", step: "03", head: "*Document* it in the open.", body: "Every accepted entry is a documented, reproducible build anyone can learn from.", art: "open-book", facts: ["open-knowledge", "build-doc-submit"] },
        { kind: "cta", cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", body: "Free. Online. Solo or in a duo, from anywhere.", art: "makey-look", facts: ["free", "online", "solo-duo", "anyone"] },
      ],
      story: { label: "Free · Online · Four weeks", callout: "MAKE WITH\nMAKEY", steps: ["Build it.", "Document it in the open.", "Submit it."], cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "beam-crank", side: "makey-look", facts: ["free", "online", "four-weeks", "build-doc-submit"] },
      poster: { label: "Free · Online · Four weeks", callout: "MAKE WITH\nMAKEY", points: ["One real-world problem every week, for four weeks.", "Build it and document it in the open.", "Submit it. The best builds are showcased at Maker Faire Kochi."], cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "beam-crank", side: "makey-look", facts: ["free", "online", "sprint", "weekly-problem", "four-weeks", "build-doc-submit", "showcase"] },
      banner: { label: "Free · Online · Four weeks", callout: "MAKE WITH\nMAKEY", steps: ["Build it.", "Document it in the open.", "Submit it."], cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "beam-crank", side: "makey-look", facts: ["free", "online", "four-weeks", "build-doc-submit"] },
    },
  },

  "make-some-noise": {
    n: 3, name: "Make some noise", status: "exploratory (agent, 2026-12-04)", ...NOISE,
    narrative: { speaker: "the faire, as a crowd", audience: "all of Kerala: friends, classmates, clubs", feel: "excitement you want to share", act: "tell a friend and team up as a duo" },
    rationale: "The crowd. Make with Makey is meant to build an audience a month before the faire (the doc's first goal), so this track is the loud one: the Make Some Noise direction, yellow and electric blue, Dela Gothic headlines with one word knocked out on a blue plate, and Makey jumping on his own until a friend arrives where the copy says \u201cBring a friend\u201d. It is the only track that changes direction, so it reads as the campaign's hype voice while keeping the same callout, Makey and logo.",
    colours: { ground: "#FFE86C", text: "#2B19D9", studio: "#2B19D9", cta: { fg: "#FFE86C", plate: "#2B19D9" }, accent: "#2B19D9", plateText: "#FFE86C", rule: "#2B19D9" },
    logo: "border", plates: true, tall: 1.35,
    copy: {
      carousel: [
        { kind: "cover", callout: "MAKE WITH\nMAKEY", body: "A free online build sprint.", art: "makey-hop", facts: ["name", "free", "online", "sprint"] },
        { kind: "point", head: "Four weeks.\nFour *real* problems.", body: "One drops every week.", art: "makey-solo", facts: ["four-weeks", "weekly-problem"] },
        { kind: "point", head: "Build it. Document it. *Submit* it.", body: "The best builds are showcased at Maker Faire Kochi.", art: "makey-up", facts: ["build-doc-submit", "showcase"] },
        { kind: "point", head: "Bring a *friend*.", body: "Solo or in a duo, from anywhere. Build days in Kochi and Calicut.", art: "makey-duo", facts: ["solo-duo", "anyone", "build-days"] },
        { kind: "cta", cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", body: "Make with Makey. Free and online.", art: "makey-hop", facts: ["name", "free", "online"] },
      ],
      story: { callout: "MAKE WITH\nMAKEY", head: "Four weeks.\nFour *real* problems.", body: "Bring a friend.", cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "makey-duo", facts: ["four-weeks", "weekly-problem", "solo-duo"] },
      poster: { label: "A free online build sprint", callout: "MAKE WITH\nMAKEY", head: "Bring a *friend*.", points: ["Four weeks. One real-world problem every week.", "Build it, document it, submit it.", "Solo or in a duo, from anywhere. Build days in Kochi and Calicut."], cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "makey-duo", facts: ["free", "online", "sprint", "four-weeks", "weekly-problem", "build-doc-submit", "solo-duo", "anyone", "build-days"] },
      banner: { callout: "MAKE WITH\nMAKEY", head: "Four weeks.\nFour *real* problems.", body: "A free online build sprint. Bring a friend.", cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "makey-duo", facts: ["four-weeks", "weekly-problem", "free", "online", "sprint", "solo-duo"] },
    },
  },

  "problem-first": {
    n: 4, name: "Problem first", status: "exploratory (agent, 2026-12-04)", ...GENERAL,
    narrative: { speaker: "the place: the everyday things around us that could work better", audience: "college students, clubs and makers who want their work to be useful", feel: "purpose: my build could matter here", act: "think about a problem worth solving and get a team ready" },
    rationale: "The problem comes first. The sprint asks for finished things people can actually use, on problems that matter here, so this track leads with the problem and keeps Makey for the sign-off. It is the closest to the media team's posters: a red clipped-corner frame around a window, but the window holds one everyday object drawn on the 3D standard and labelled as an illustration (never a photo of a build), with red only on the part that is the problem (the fan's blades), and only the callout and the sign-off are in the Studio's letters.",
    colours: { ground: "#FFFFFF", text: "#222222", studio: "#FFFFFF", cta: { fg: "#FFFFFF", plate: "#ED1C24" }, accent: "#ED1C24", frame: "#ED1C24", window: "#F6F6F3", rule: "#ED1C24" },
    logo: "long", frame: true, tall: 1.25, tagArt: true,
    copy: {
      carousel: [
        { kind: "cover", callout: "MAKE WITH\nMAKEY", body: "A free online build sprint on problems that matter here.", art: "fan-fault", facts: ["name", "free", "online", "sprint", "problems-here"] },
        { kind: "point", head: "Every week, one *real-world* problem.", body: "Four weeks, four problems that matter here.", art: "radio", facts: ["weekly-problem", "four-weeks", "problems-here"] },
        { kind: "point", head: "Build something people can *actually use*.", body: "Finished, and properly documented.", art: "lamp-on", facts: ["finished"] },
        { kind: "point", head: "The best builds are showcased at *Maker Faire Kochi*.", body: "Anyone can take part: solo or in a duo, online from anywhere.", art: "tent", facts: ["showcase", "anyone", "solo-duo", "online"] },
        { kind: "cta", cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", body: "Make with Makey. A free online build sprint.", art: "makey-wave", facts: ["name", "free", "online", "sprint"] },
      ],
      story: { callout: "MAKE WITH\nMAKEY", head: "Every week, one *real-world* problem.", cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "fan-fault", facts: ["weekly-problem"] },
      poster: { label: "A free online build sprint", callout: "MAKE WITH\nMAKEY", points: ["Every week, one real-world problem that matters here.", "Build something people can actually use, and document it.", "Anyone can take part, solo or in a duo: online from anywhere, with build days in Kochi and Calicut."], cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "fan-fault", facts: ["free", "online", "sprint", "weekly-problem", "problems-here", "finished", "anyone", "solo-duo", "build-days"] },
      banner: { callout: "MAKE WITH\nMAKEY", head: "Every week, one *real-world* problem.", body: "A free online build sprint.", cta: "COMING\nSOON", ml: "ഉടൻ\nവരുന്നു", art: "fan-fault", facts: ["weekly-problem", "free", "online", "sprint"] },
    },
  },
};
