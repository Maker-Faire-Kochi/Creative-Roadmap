# Make with Makey, pre-event

The pre-event campaign for the Make with Makey build sprint, in **one look** (the brand lead's decision, 2026-12-04: "stick with the current track … otherwise the branding gets diluted"): the Poster Studio letters for the callout and the call to action, each on a full-bleed red ground (no inset frame, as the teaser; the user, 2026-12-09), and inside, the media team's frame (a red clipped-corner frame) holding **one 3D illustration and one short statement** a slide. The illustration is the subject only: no plate, floor or tag behind it, shown whole and clear of the frame (the user, 2026-12-05). Makey holds a spanner and a screwdriver where he makes.

This workflow renders the **carousels** and gathers the whole campaign onto one review page and one shareable file. The other pieces come from the workflows that already make them (the least new code):

| Piece | Carousel | Motion poster | Callout |
|---|---|---|---|
| 1 · Who is Makey | `who-is-makey` (this workflow) | special `22-who-is-makey` ([motion posters](../motion-posters/README.md)) | |
| 2 · Make with Makey, coming soon | | | The finished callout in `teaser/`. The Poster Studio teaser workflow that made it was retired on 2026-12-28: keep the files, they can't be rendered again from this tree |
| 3a · Stay tuned | `stay-tuned` | special `23-make-with-makey-stay-tuned` | |
| 3b · What it is | `explainer` | special `24-make-with-makey-explainer` | |
| 3c · Hook reel | | special `25-make-with-makey-hook` | |

Status: **draft for review** (agent, 2026-12-04). Every line of copy waits for the user's approval. No Malayalam in this campaign (the user, 2026-12-08). Read the repo-root `AGENTS.md` first.

The design-track exploration that came before (eight tracks, then four) ended with the brand lead's decision; it is in git history up to commit 18b08aa.

## Decisions waiting for the user

- **Every statement**, word for word, on the review page (and in `content/pieces.mjs`, `workflows/awareness-carousels/content/topics.mjs` specials 22–25).
- **On-screen wording for the user's chat words:** "sprint-spree" is shown as "build sprint"; "partnering with several spaces throughout Kerala" as "With maker spaces across Kerala" (carousel) and "with spaces across Kerala" (hook); "pre-event" as "A pre-event of Maker Faire Kochi" (carousel) and "Ahead of Maker Faire Kochi" (motion: the Studio's Anton drops the hyphen).
- **The date:** "Starts 15 December" is the user's (2026-12-04). The event doc's own dates were not re-checked against it (the doc is not in the repo).
- **Makey claims** and their sources (`content/facts.json`, from the research report in the output folder).

## Rules this workflow enforces

- **Studio Sans only on callouts and CTAs** (WHO IS MAKEY?, MAKE WITH MAKEY, STAY TUNED). Dates come from `content/event.json` at the repo root, never typed in: the Who is Makey CTA sets the sprint's final deadline (UNTIL 20 JANUARY.) on its white plate, where COMING SOON stood until the owner confirmed the dates (2027-01-01). Statements are Anton, small lines IBM Plex Mono. QA fails a slide that breaks this.
- **Facts come with their source.** Every slide names the facts it carries; each must be in `content/facts.json` with its doc page or its source (the user's release, or Make:'s own pages for Makey), or the build stops. One date only (the 15 December start); no challenge names, prizes or named partners.
- **The official lockup intact, on the call to action only** (the last slide; the motion posters' end card): never a footer on every slide (the user, 2026-12-08). Border on red, 28 px clear of everything. It stands at the bottom left, with the TinkerSpace logo on a white plate at the top right (`partner` in `src/kit.mjs`; user, 2026-12-28), switched on by `partner` in `content/pieces.mjs`, because the awareness and event-announcement carousels share this composer and must not carry it.
- **Illustrations, not evidence.** Makey, CC0 models, the beam kit (the spanner and screwdriver are beam-kit geometry) and the Natural Earth Kerala plate. No photographs.

## Make the campaign

```bash
git submodule update --init                                             # Poster Studio, website (Makey)
(cd ../motion-posters && npm install && npm run build:stage)            # build/stage.js: the 3D stage
npm install

node src/build.mjs all                                          # the carousels → <outputRoot>/make-with-makey-campaign/carousels/
(cd ../motion-posters && npm run render:make-with-makey)        # the motion posters → …/make-with-makey-campaign/motion/
node src/share.mjs                                              # …/make-with-makey-campaign/share/single.html
node src/critic.mjs c3                                          # critic boards for a round, one per section
```

Run them one after another (one headless Chrome at a time). Everything that depends on the computer comes from the machine config ([`config/mfk.mjs`](../../config/mfk.mjs); [§ Machine config](../README.md#machine-config)), read in [`src/paths.mjs`](src/paths.mjs). `MFK_OUT` picks the carousels' folder; the campaign folder is its parent, where the review page, the share file and the critic rounds go.

Output (the campaign folder, default `<outputRoot>/make-with-makey-campaign/`):

| File | What |
|---|---|
| `carousels/<piece>/<piece>-carousel-NN.png` | The carousels, 1080×1350; `carousels/qa.json` their QA |
| `motion/<special>/{post,story}.mp4` | The motion posters (silent), with `{post,story}-beat-NN.png` key frames |
| `teaser/make-with-makey-coming-soon-tools-{post,story}.{png,mp4}` | The Coming soon callout and its loop |
| `index.html` (+ `_fonts/`) | The review page: every piece, its statements and their sources |
| `share/single.html` | The same page in one file: no scripts, images, 360 px video previews and fonts as data URIs |
| `critique/<round>/` | The critic boards, the prompt and the critiques |

The build exits 1 if any slide fails QA, after writing everything. Renders repeat byte for byte (Chrome runs with one raster thread).

## How it works

1. **`content/pieces.mjs`** holds the look, the 3D stills (`ART`) and each carousel's slides with the facts they carry; `content/facts.json` the facts and their sources.
2. **`src/art.mjs`** draws each 3D still once (cached) with the awareness carousels' still renderer on the motion posters' stage.
3. **`src/compose.mjs`** writes a slide: the frame, the callout (cover), a statement and its illustration (inside), the CTA (last). **`src/kit.mjs`** holds the CSS, QA rules and helpers (callout, sign-off, the illustration set whole on the slide's ground and, on a still with a marked fault, a red ring and tag). QA fails a slide whose illustration is cropped or touches the frame's border or cut corner.
4. **`src/browser.mjs`** letters the Studio Sans canvases with the Studio's own engine, fits the text, places the art and leaders, and runs QA (page and safe area, overflow, sizes, collisions, logo proportions, no mirrored art, Studio Sans only in callouts and CTAs, every other text in its face).
5. **`src/guide.mjs`** writes the campaign page; **`src/review.mjs`** the local copy, **`src/share.mjs`** the single file.

## The method

Adapted from Lenny's Newsletter, "How to turn your AI into a world-class designer" (2026-09-01): solve one piece first (Who is Makey), extend it, then a critic loop: each section's board (`src/critic.mjs`) goes to a fresh sub-agent with the fixed prompt (`content/critic.md`) and nothing else; take the fixes that stay on brand, re-render, and stop when two rounds bring no gain. The scores are one critic's taste, not audience evidence. Round log: README of the campaign folder's `critique/`, and the report of each run.
