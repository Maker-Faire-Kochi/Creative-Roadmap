# Make with Makey: carousels

Renders the Make with Makey carousels for the Instagram feed (1080×1350, saved 2160×2700) from one spec per set. They
are split the way the normal carousels are (awareness, pre-event): the **cover and the CTA** are the full fusion
posters of [make-with-makey-fusion/DESIGN.md](../make-with-makey-fusion/DESIGN.md); the **inside slides** are clean,
calm pages in the pre-event insides' structure, tied to the covers by the indigo frame and the official Makey.

The first content is the Week 1 challenge, "Capture the conversation" (`content/challenge-1.json`), in two carousels:

| Carousel | What it says | Slides | Last slide |
|---|---|---|---|
| `challenge-1-brief` | What to build | 9 | SUBMIT A BUILD → `makerfaire.in/makewithmakey/submit` |
| `challenge-1-start` | Where to start | 8 | REGISTER NOW → `makerfaire.in/makewithmakey/register` |

The words come from [makerfaire.in/makewithmakey/challenges/1](https://makerfaire.in/makewithmakey/challenges/1) and
[makerfaire.in/makewithmakey](https://makerfaire.in/makewithmakey). **Status: draft, awaiting the user's review.** One
line is flagged for a yes of its own: "FINAL DEADLINE / 20 JAN, 23:59 IST" on the brief's CTA.

This is **not** `make-with-makey-pre-event` (the red Poster Studio look, COMING SOON) and not the fusion workflow's
single posters; it reuses their pieces (below).

**Direction:** General, Make with Makey fusion variant (DESIGN.md § Direction). The brand lead's sign-off on the indigo ground is still open: get it before anything is scheduled.

## Requirements

- Node 24+, Google Chrome (or the machine config's `chrome`), `ffmpeg`/`ffprobe`.
- This workflow has no `package.json` of its own: it imports the modules of
  [`make-with-makey-fusion`](../make-with-makey-fusion/README.md) and uses that workflow's `node_modules`.
  `npm install` in `workflows/make-with-makey-fusion/` and in `design-system/` (Three.js).
- The Poster Studio submodule: `git submodule update --init`.
- CC0 still illustrations on the inside slides use the pre-event workflow's art renderer
  (`workflows/make-with-makey-pre-event/src/art.mjs`) on the motion posters' stage: run `npm run build:stage` in
  `workflows/motion-posters/` once (it writes `build/stage.js`).

## Build

```bash
node workflows/make-with-makey-carousels/src/build.mjs <slug> [--only=<carousel id>[,…]] [--slides=<n>[,…]]
```

```bash
node workflows/make-with-makey-carousels/src/build.mjs challenge-1                                        # both carousels
node workflows/make-with-makey-carousels/src/build.mjs challenge-1 --only=challenge-1-start               # one carousel
node workflows/make-with-makey-carousels/src/build.mjs challenge-1 --only=challenge-1-start --slides=1,3,8
MFK_OUT=output/scratch/mwm-carousels node workflows/make-with-makey-carousels/src/build.mjs challenge-1
```

- `<slug>` names `content/<slug>.json`; its `slug` must match.
- `--only` builds only those carousels. `--slides` takes 1-based slide numbers within each built carousel.
- **Output:** `MFK_OUT`, else `<outputRoot>/make-with-makey-carousels/<slug>/`. A relative `MFK_OUT` resolves against the repo root.
- **Files:**
  - `<carousel id>/<carousel id>-NN.png` (2160×2700);
  - `<carousel id>-sheet.png`, a contact sheet;
  - `index.html`, a review page with each slide's copy and its sources;
  - `qa.json`, the layout QA per slide and the QR decode on CTA slides.
- **Exit codes:** 0 ok; 1 a slide failed QA or a QR didn't decode (everything is written first); 2 a usage error or a missing spec.
- **Determinism:** the same content gives byte-identical PNGs on the same machine.

## The look

### Cover and CTA: the fusion poster

Both are the fusion poster of DESIGN.md § 1–7, at the carousel's size:
- the indigo ground, the paint plate and the comic layer (halftone, speed lines, the burst);
- the official Make: Makey, printed in halftone with the light-blue brush outline, in the slide's pose;
- the headline in the Poster Studio letters (Studio Sans, Air) with misregistered red and cyan plates;
- the white tag, the yellow caption box, sparkles in the free space;
- the label MAKE WITH MAKEY and the official **border** lockup, intact and never covered.

The **cover** has no QR. The **CTA** adds the URL and a QR (error correction M, full quiet zone, white plate) that is
decoded back from the saved PNG.

### Inside slides: clean pages

The pre-event insides' structure in the Make with Makey colours (the carousel guideline: the callout and CTA are the
poster, the pages are their own; the user, 2026-12-21). Nothing comic inside ("lose the comic theme for inside slides",
the user, 2026-12-21): no panel, halftone or Ben-Day screen, balloons, emanata, drawn marks, sparkles, caption box,
print shading or brush outline. The comic pages of carousels-v2 are rejected.

- **Ground:** white paper `#ffffff`.
- **Frame:** the media team's clipped-corner frame, as on the pre-event insides: inset 36 px, the corner cut 120 px at
  the top right, a 12 px line in the Make with Makey indigo `#3a3b9f` (content key `insideFrame`). Indigo ties the
  pages to the indigo covers; red was rendered beside it and read as the pre-event campaign.
- **Illustration:** one dominant image a slide, set whole on the paper with no plate behind it, as a row of items on one
  baseline, centred in its zone:
  - the official Makey in the fusion model's **flat** style (two-tone shading, fine ink hairline, opaque faces; no
    halftone, no brush outline, no emanata), alone or several of him (turned toward each other for "several
    speakers"); always red, no mouth, no clothing;
  - CC0 models from `design-system/3d/manifest.json` drawn on the 3D stage (radio, laptop, circuit board, open book,
    table lamp …), at their share of the row's height;
  - an ink ILLUSTRATION tag under the first labelled still (hardware is an illustration, never evidence).

  QA fails a slide whose illustration or tag comes within 16 px of the frame's line or its cut corner, or touches the
  words, the label or the counter.
- **The words**, in the column inside the frame:
  - **section tag:** plain IBM Plex Mono Medium 28 px in indigo, tracking +0.12 em, no box or shadow;
  - **statement:** Anton in ink, in capitals, with the one `*word*` in maker red `#ea002a`. Its natural line count is
    taken at 88 px (never more than 4 lines, 3 with a support line); it is then set at the largest size up to 120 px
    that keeps that count, so a short statement isn't stretched to ragged extra lines. QA fails below 70 px;
  - **support line:** Plex Mono Regular 32 px, ink.
- **Label and counter:** MAKE WITH MAKEY (Plex Mono Medium 22 px, indigo, tracking +0.1 em) at top left inside the
  frame; the counter `NN / NN` at bottom right, clear of the cut corner.
- **No logo and no QR** inside.
- **Variety, from the kept random strings** (DESIGN.md § 5):
  - the picture sits above or below the words, alternating page to page; the round string decides the first page;
  - each slide's string decides whether the row runs in reverse (each Makey turned the other way to match), unless
    the art is `fixed` (the point pose raises his right arm to screen left, so what he points at stays on the left),
    and each Makey's lean (±3°; the row leaves room for it).
  - A partial build (`--slides`) renders a slide exactly as the full build does, because the alternation counts over
    the whole carousel.

### How the cover and CTA are drawn

- **Cover:** the fusion poster without a QR (`compose.js` `cover`, layouts `words-top` and `words-low`).
- **CTA with a joining-word headline** (`headRows`, e.g. SUBMIT / A / BUILD): the same composer with layout `cta`. It adds the URL and the QR.
- **Any other CTA:** make-with-makey-fusion's poster composer (`src/compose.js`), unchanged. The archetype comes from the round string's shuffle of the six. A three-row headline skips hang, closeup and giant.
- **Fix:** an indigo text halo round the URL (2 px) and the label (3 px), added from the build so the fusion file stays untouched. The closeup archetype's burst runs under MAKE WITH on REGISTER NOW, and the halo keeps it legible.

## The content file: `content/<slug>.json`

| Key | |
|---|---|
| `slug` | must equal the file name |
| `status`, `direction` | draft/selected/rejected with date and who; the look |
| `label`, `labelInside` | `MAKE WITH\nMAKEY` (fusion slides), `MAKE WITH MAKEY` (inside pages) |
| `sources` | where the words come from (makerfaire.in pages) |
| `copyRules`, `stringsWhy` | how `\n`, `*word*` and the random strings work |
| `carousels[]` | `{ id, name, round, slides[] }`; `id` names the folder and files, `round` is the carousel's random string |
| `slides[].string` | the slide's random string (required on every slide) |
| `slides[].kind` | `cover`, `inside` or `cta` |
| cover / cta | `headline` (rows split by `\n`) or `headRows` (`[[lead, word], …]`), `kicker`, `name` (the caption box), `pose`, `layout` (`words-top`, `words-low`, `cta`); a CTA adds `url` (encoded) and `urlShown`; optional `backdrop: "moon"` (a halftone moon in place of the burst and comet, for a night event) |
| `insideFrame` | the inside pages' frame colour (`#3a3b9f`) |
| inside | `tag`, `text` (the statement, `*word*` emphasised), optional `support`, and `art`: `items[]`, the row left to right, each `{ makey: <pose name or { base, …overrides }>, turn, h, dx, lift }` or `{ still: <stills id>, h, dx, lift, label }` (`h` the item's height as a share of the row's, default 1; `dx` pulls it toward the previous item; `lift` raises it off the baseline; `turn` Makey's yaw, positive faces screen right; `label` puts the ILLUSTRATION tag under it); optional `fixed` (the row is never reversed) |
| `slides[].source`, `change`, `needsConfirmation` | the fact's source, any change to its words, and a line that needs the user's yes |
| `*Why` keys, `art.why` | reasons for choices (the picture, neck, face, fixed); the build ignores them |
| `stills` | the CC0 stills drawn by the pre-event art renderer (`props`, `frame`); `why` is ignored |

## Code

| File | |
|---|---|
| `src/build.mjs` | Reads the content file, renders each slide, saves the PNGs, the contact sheets and the review page, decodes the QRs, writes `qa.json` |
| `src/compose.js` | The page composer (runs in the browser): the fusion cover and CTA, and the clean inside pages |
| `src/paths.mjs` | Output paths from the machine config and the module paths shared with the fusion workflow |

### What the build imports

No `package.json` of its own; imported, not copied:
- make-with-makey-fusion:
  - `node_modules`: playwright-core, qrcode, jsqr;
  - `src/browser.mjs`: `route` (the `mfk.local` page server for `/src/`, `/studio/`, `/repo/` and `/three/`) and `preflight`;
  - `src/archetypes.mjs`;
  - `src/makey/poses.mjs`;
  - `src/paint.js` (`rng`).
- In the page:
  - from make-with-makey-fusion: `/src/makey/makeyMake.js` (Makey), `/src/compose.js` (the poster CTA), `/src/kit.js`, `/src/paint.js`;
  - the Poster Studio's `/studio/src/treatment.js` and `scene.js`;
  - this workflow's `compose.js` at `/car/`.
- make-with-makey-pre-event: `src/art.mjs` (`renderArt`) for the CC0 stills, on the motion posters' stage (`workflows/motion-posters/build/stage.js`).
- `config/mfk.mjs`: `outDir`, `cacheDir`, `chromePath`.
- **Chrome flags:**
  - the pre-event determinism flags: `--force-color-profile=srgb`, `--font-render-hinting=none`, `--num-raster-threads=1`, `--disable-gpu-rasterization`;
  - plus ANGLE Metal with the GPU on for Makey's WebGL.

  Two builds of the same slides were byte-identical: PNGs, the stills cache, the contact sheet, index.html and qa.json.
- **Cache:** `MFK_CACHE`, else `<MFK_OUT>/_cache` when `MFK_OUT` is set, else `<cacheRoot>/make-with-makey-carousels/_cache`.

## Rules

- **The words come only from the content file.** Facts carry their sources. No dates, deadlines, prizes, venues or eligibility unless the user gives them; "FINAL DEADLINE / 20 JAN, 23:59 IST" needs the user's yes before release.
- **The logo only on the cover and the CTA**, the official border lockup, intact and uncovered. Never on an inside slide.
- **Every QR is decoded back** from the saved PNG; the build exits 1 if one doesn't read the content file's URL.
- **Official Make: Makey only:** no mouth, no antennae or visor, no clothing, always red. Light blue only as his brush outline.
- **No Kirby-krackle dots.** Sparkles fill free space on the cover and CTA.
- **Scratch first:** build to a scratch `MFK_OUT`, look at the slides, then build into the default folder.
- **Keep earlier rounds:** a new set goes to a new `MFK_OUT`, not over approved files. New random strings (new layouts) only when the user asks, and the old ones stay in git.
- Captions follow AGENTS.md (keywords, then 3–5 hashtags from the pool); the user approves every caption.
