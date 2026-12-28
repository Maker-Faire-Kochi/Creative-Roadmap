# Make with Makey: posters, session covers and carousels

Renders the Make with Makey posters in the **fusion look**, as post and story stills from one spec. The design
guideline is [DESIGN.md](DESIGN.md); read it before changing anything visual. Makey's moves and the CTA end cards
in the same look are a separate workflow, [`makey-animations`](../makey-animations/README.md).

Each poster has:
- the official Make: Makey in Three.js, with halftone print shading and a light-blue brush outline;
- the painting's indigo ground with a comic layer;
- REGISTER NOW in the Poster Studio letters, with misregistered red and cyan plates;
- a white tag, a yellow caption box, sparkles, the QR, the official lockup at the bottom left and the TinkerSpace logo on a white plate at the top right.

**Carousels are in this workflow too:** `src/carousel.mjs` with `content/carousels/<slug>.json`, in the same look. Their runbook is [CAROUSELS.md](CAROUSELS.md).

This is the former `make-with-makey-fusion` (renamed 2026-12-28, user), with the former `make-with-makey-carousels` inside it. The old `make-with-makey`, the COMING SOON teasers in the Poster Studio callout, is retired; it is in git history. The pixel look is [make-with-makey-8bit](../make-with-makey-8bit/README.md).

**Direction:** General, Make with Makey fusion variant (DESIGN.md § Direction). The brand lead's sign-off on the indigo ground is still open: get it before anything is scheduled.

## Requirements

- Node 24+, Google Chrome (or the machine config's `chrome`), `ffmpeg`/`ffprobe`.
- `npm install` in this folder and in `design-system/` (Three.js).
- The Poster Studio submodule: `git submodule update --init` (the build reads `workflows/motion-posters/vendor/poster-studio/src`).

## Build

```bash
node workflows/make-with-makey/src/build.mjs register-now                       # every poster, post + story
node workflows/make-with-makey/src/build.mjs register-now --only=main --formats=post
MFK_OUT=output/scratch/fusion node workflows/make-with-makey/src/build.mjs register-now
```

- **Output:** `MFK_OUT`, else `<outputRoot>/make-with-makey/<slug>/`. A relative `MFK_OUT` resolves against the repo root.
- **Files:** `<poster id>-post.png` (2160×2700) and `<poster id>-story.png` (2160×3840), plus `qa.json`.
- **QR check:** every QR is decoded back from the saved PNG. The build exits 1 if one doesn't read the spec's `url`.
- **Determinism:** the same spec gives the same pixels on the same machine. The `register-now` story rendered
  byte-identical to the approved fusion round 3 (post SSIM 0.99999). Since the sparkle fix (2026-12-16: the filler measured
  Makey at his on-page size and could put sparkles on him), a sparkle that sat on Makey moves off him; nothing else changes.

`--reroll` draws new random strings into the spec, which gives a new set of layouts. Use it only when the user asks for new layouts, and show them before keeping the change (the spec is the source of truth).

## Session covers

```bash
node workflows/make-with-makey/src/session.mjs prompt-to-project prompt-to-project-16x9
```

- **What:** a workshop or session's cover from `content/sessions/<name>.json` (DESIGN.md § 8.1): the title in rows with a yellow tag word, the mentor's cut-out photo, the backdrop, Makey's torso with a speech balloon, the date and time.
- **Size:** `size` picks the format: `[1080, 1080]` (Luma, the default) or `[1920, 1080]` (16:9). Saved at 2×.
- **Output:** `MFK_OUT`, else `<outputRoot>/make-with-makey/sessions/<name>.png`.
- **The photo:** an input, named relative to the machine config's `inputDirs` or as `output/…`. The current cut-outs are in `output/make-with-makey/_photos/`. A new mentor's photo: cut it out with `swift workflows/live-action/src/tools/lift.swift <in> <out.png>`.
- **Keys** (all in px of the 1× frame):

| Key | |
|---|---|
| `title`, `titleRows`, `leadIndent` | Title rows, each `[tag word or "", word]` |
| `titleBox` | The title's box |
| `kicker`, `mentor`, `day`, `time` | The words |
| `mentorAt`, `whenAt` | Where the mentor block and the date and time go |
| `photo`, `photoScale`, `photoAt`, `face` | The photo, its scale and position, and the face in photo px |
| `photoErode`, `photoCut`, `outlineCut` | Edge clean-up and the cuts (photo px) |
| `outline` | `drop`, `sticker`, `ink`, `glow` or `yellow` |
| `backdrop` | `burst` (with `auraR`, `auraOff`) or `window` (with `window: { x, y, w, h, rot, zones }`) |
| `sparkles` | Their points |
| `makeyHead`, `makeyHR`, `makeyRot`, `pose` | Makey's head centre, head radius and tilt; `pose` is a name or an object, default both arms up |
| `callout`, `calloutSize`, `bubble`, `bubbleTail` | The balloon's words, size and position |
| `seedName` | The random seed of the paint ground and halftone |

## The spec: `content/<slug>.json`

| Key | |
|---|---|
| `slug` | Must match the file name |
| `status` | Selected, exploratory or rejected, with the date and who decided |
| `direction` | Always "Make with Makey fusion (DESIGN.md)" |
| `label`, `headline` | The label (top left) and the headline. `\n` breaks the line. Studio lettering closes up spaces inside a line, so give each word its own line |
| `url`, `urlShown` | The QR's URL and the URL as printed. Check that the page loads before release |
| `copyWhy` | Where the words come from |
| `strings` | `round` (shuffles the archetypes) and `posters.<id>` (each poster's variations). Drawn once, kept |
| `posters[]` | `id` (file name), `kicker` (the tag), `name` (the caption box, `\n` allowed) and `pose` (a name from `src/makey/poses.mjs`); optional `backdrop: "moon"` (a halftone moon in place of the burst and comet, for a night event) and `fx3` (replaces the pose's comic marks; `[]` for none) and `makeyX` (where he stands across the poster, 0 to 1, in place of the archetype's own) |

## Code

| File | |
|---|---|
| `src/build.mjs` | Reads the spec, assigns archetypes, renders Makey and the poster per format, saves, decodes the QR, writes `qa.json` |
| `src/session.mjs`, `src/composeSession.js` | Session covers: the driver and the composer (runs in the page) |
| `src/compose.js` | The fusion composer (runs in the page): layout per archetype, layers in DESIGN.md § 4 order, the shrink loop that keeps the logo, QR and words clear |
| `src/makey/makeyMake.js` | The official Makey model, its print shader, eyes (`LIDS`) and 3D emanata; `KIT` is shared with `makey-animations` |
| `src/makey/poses.mjs` | The pose library |
| `src/archetypes.mjs` | The six layouts' body language |
| `src/paint.js` | Seeded random numbers and the paint plate |
| `src/kit.js` | Canvas, image and star helpers |
| `src/browser.mjs`, `src/paths.mjs` | Headless Chrome on a fake origin serving these modules, the Studio, the brand files and Three.js; output paths from the machine config |

## Rules (from the user's reviews)

DESIGN.md § 10 has the full log. The rules that most often matter:
- Official Make: Makey only: no mouth, no antennae or visor, no clothing. Always red.
- Light blue only as Makey's brush outline, with the bristle texture.
- No Kirby-krackle dots; sparkles fill the free space.
- The logo and the QR are never covered. No dates unless asked. The words come from the spec only.
- Keep earlier rounds: render a new set to a new `MFK_OUT` rather than over approved files.
