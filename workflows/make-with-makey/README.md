# Make with Makey

Teasers for **Make with Makey**, the free online 4-week build sprint that leads into Maker Faire Kochi. One spec gives a post (1080×1350) and a story (1080×1920): a still PNG each and, when asked, the Poster Studio's own 8-second loop as a silent MP4.

Read the repo-root `AGENTS.md` first. Direction: **General**, as a Poster Studio callout (Air treatment, white on maker red).

| Teaser | Spec | Status |
|---|---|---|
| COMING SOON | `content/coming-soon.json` | Selected (user, 2026-11-29) |

## The format

A teaser is one idea at a glance. It has four things and nothing else:

| Part | What |
|---|---|
| **Headline** | MAKE WITH MAKEY in the Poster Studio's letters (Air), white on the maker-red ground |
| **Makey** | One cut-out, waving, bottom right in the free space under the headline. It never covers a letter |
| **Block** | COMING SOON in red Anton on a white plate, on the logo's left edge, just above it |
| **Logo** | The official lockup, placed by the Studio and left intact |

## Rules (from the user's reviews, 2026-11-29)

- **Not much text.** Only MAKE WITH MAKEY and COMING SOON. Two earlier versions were rejected: a text-heavy static poster (Anton and Plex Mono, body copy, a facts row) and a five-sentence motion-poster story.
- **White on red.** The cyan ground was rejected.
- **COMING SOON is red on white**, as a block, not the Studio's supporting line.
- **Content.** No dates, and the four challenges stay unnamed until the user releases them. Don't add a venue, a deadline or a prize.
- Makey is an illustration (the official Make: Makey, from the motion posters' stage). Never mirror the cut-out: the M badge would read backwards.

## Make a teaser

```bash
git submodule update --init                                             # Poster Studio
(cd ../motion-posters/vendor/poster-studio && npm install && npm run build)   # its dist/
(cd ../motion-posters && npm install && npm run build:stage)            # build/stage.js: Makey's 3D stage
(cd ../../design-system && npm install)
npm install

npm run build                 # stills only → output/make-with-makey/
npm run render                # stills and the 8-second loops (only when the user asks for video)
node src/build.mjs <slug>     # another spec in content/
```

`MFK_OUT=<folder>` writes somewhere else. Use it to check a change against the approved files before replacing them. `HEADED=1` shows the Studio while it is driven. `STUDIO_URL` points at a Studio that is already running; without it the build serves the Studio's `dist/` itself on a free local port and closes it afterwards.

Output:

| File | What |
|---|---|
| `make-with-makey-<slug>-{post,story}.png` | The teaser stills (2160 px wide) |
| `make-with-makey-<slug>-{post,story}.mp4` | The loops, with `--video` |
| `_studio/<slug>-{post,story}.png`, `.mp4` | The Studio's own exports, before the block |
| `_studio/<slug>.project.json` | The Studio project. Open it in the Studio to adjust by hand |
| `_cache/makey-*.png` | Makey's cut-out |

## How it works

1. **`src/makey.mjs`** draws Makey's pose (`makey.pose` in the spec) as a transparent PNG with the awareness carousels' still renderer and the motion posters' stage. Both are used unchanged.
2. **`src/studio.mjs`** drives the real Poster Studio in headless Chrome: it types the headline, loads the cut-out as an Object, sets the palette, places the cut-out's box for each format, and exports the Studio's PNG and video. The submodule is not changed.
3. **`src/compose.mjs`** finds the logo's plate in each export, sets the block in Anton from `brand/tokens.css` at the plate's height, and lays it over the still and the loop with `ffmpeg`.

## The spec

| Field | What |
|---|---|
| `headline` | The Studio headline; `\n` breaks the line |
| `detail` | The Studio's supporting line. Empty on the teaser: the block says it |
| `block` | The words on the white plate |
| `studio` | `direction` (the Studio treatment, checked against the Studio's own), `palette`, `detailSize` |
| `makey` | `pose` (a tableau still: actors, act, frame, time), `size` of the drawing, `cutoutSize` and `reaction` (the Studio's Object sliders) |
| `formats` | Per output: the Studio format (`poster` or `story`) and the cut-out's box (`cx`, `cy`, `w` as fractions of the poster) |
| `status` | Selected, exploratory or rejected, with who decided and when |

Change the spec and rebuild; never edit an output by hand. After a change, look at both stills: the block must sit clear of the logo and Makey clear of the letters.

## Coming soon, with tools (draft, 2026-12-04)

`content/coming-soon-tools.json` is the selected teaser with one change: Makey holds a spanner and a screwdriver (beam-kit geometry, `design-system/3d/STANDARD.md`), larger in the free space, so *make* reads. It is part of the pre-event campaign ([make-with-makey-pre-event](../make-with-makey-pre-event/README.md)); the selected `coming-soon` stays as it is.

```bash
MFK_OUT=output/make-with-makey-campaign/teaser node src/build.mjs coming-soon-tools --video
```
