---
name: make-with-makey-carousels
description: "Builds the Make with Makey Instagram carousels (1080x1350, saved 2160x2700) from one content file: the cover and the CTA are the fusion posters (indigo ground, halftone Makey with the light-blue brush outline, Poster Studio headline with misregistered plates, yellow caption box, sparkles, the border lockup, and on the CTA a QR decoded back), and the inside slides are clean pages (white paper in the indigo clipped-corner frame, one illustration of the official Makey in the flat style with CC0 models, an Anton statement with one red word, a Plex Mono line, no logo). Renders the slides, contact sheets, a review page and layout QA. Use when the user asks to build, change or re-render a Make with Makey carousel."
argument-hint: "[slug] [carousel ids] [slides <n,n,…>]"
disable-model-invocation: true
---
# Make with Makey: carousels

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/make-with-makey-carousels/README.md](../../../workflows/make-with-makey-carousels/README.md). Design guideline: [DESIGN.md](../../../workflows/make-with-makey-fusion/DESIGN.md). `AGENTS.md` wins if anything here disagrees.

Direction: **General, Make with Makey fusion variant** (cover and CTA as the fusion poster; inside slides as clean pages in the indigo frame). Say so in the report. The brand lead's sign-off on the indigo ground is still open.

## Stop and ask (gates)

1. **Scratch first.** Every build goes to a scratch `MFK_OUT` (step 2). Show the user the slides and ask before building into the default folder, `output/make-with-makey-carousels/<slug>/`.
2. **Words.** Only the content file's words. Show the diff and get a yes for any change. No dates, deadlines, prizes, venues or eligibility unless the user gives them; the brief's "FINAL DEADLINE / 20 JAN, 23:59 IST" line needs the user's own yes.
3. **A QR fails.** If the build exits 1 (a QR didn't decode to the content file's URL, or a slide failed QA), stop and report `qa.json`. Never hand over a carousel with a failing code.
4. **A visual check fails.** Cropped text, Makey covering words or the logo, a mouth-like shape on Makey, a logo that is not intact, or a logo on an inside slide: stop and report the slide's path.
5. **New layouts.** Redrawing the random strings (new layouts) only when the user asks; show the new slides and ask whether to keep them.

## Arguments

| Typed | Becomes |
|---|---|
| a slug, e.g. `challenge-1` | `content/<slug>.json`; its `slug` must match. No slug: list `content/*.json`; use the only one, or ask if there are several |
| carousel ids, e.g. `challenge-1-start` | `--only=challenge-1-start` (several: `--only=<id>,<id>`). None: both carousels |
| `slides` and numbers, e.g. `slides 1,3,8` | `--slides=1,3,8` (1-based, within each built carousel). None: every slide |

`/make-with-makey-carousels challenge-1 challenge-1-start slides 1,3,8` builds `challenge-1 --only=challenge-1-start --slides=1,3,8`.

## Before you start

Read-only checks; set up only what is missing:
- `workflows/motion-posters/vendor/poster-studio/src/treatment.js` exists. Else `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- `workflows/motion-posters/build/stage.js` exists. Else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run build:stage`.
- `node_modules` exists in `design-system/` and `workflows/make-with-makey-fusion/`. Else `npm --prefix "<that folder>" install`.
- `ffmpeg` and `ffprobe` are on the PATH; Chrome is at the standard place or set in the machine config ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).
- Read the content file, its `status` included, and DESIGN.md § 1–7.

## Steps

1. **Edit the content file** (only when asked): keys in README § The content file. Gate 2.
2. **Build to scratch:**
   ```bash
   MFK_OUT="output/make-with-makey-carousels-scratch" node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-carousels/src/build.mjs" <slug> [--only=<ids>] [--slides=<n,n,…>]
   ```
   It writes `<carousel id>/<carousel id>-NN.png`, a contact sheet per carousel, `index.html` and `qa.json`. Exit 0 is ok; 1 is a failed QA or QR (gate 3); 2 is a usage error or a missing content file.
3. **Look at the result yourself** (Read the contact sheets, then each slide) against the checklist:
   - **Cover and CTA:**
     - the headline is whole, in the Studio letters with its red and cyan plates;
     - the official border lockup is intact and uncovered;
     - Makey is the official one (no mouth, antennae or clothing), clear of the words, with the light blue only as his outline;
     - no krackle dots, and sparkles sit off the words;
     - the CTA's QR has its white quiet zone, and `qa.json` shows it decoded to the URL.
   - **Inside slides:**
     - the illustration is whole on the paper, clear of the indigo frame and its cut corner, with no plate behind it;
     - nothing comic: no panel, halftone, balloons, emanata, sparkles or caption box; Makey in the flat style (no brush outline), no mouth;
     - the Anton statement is not cropped and has one red word;
     - the support line, tag, label and counter are legible;
     - there is no logo and no QR.
   - **Words:** each slide's words equal the content file's, and no date or prize appears that the user didn't give.

   Gate 4 on any failure.
4. **Gate 1.** Give the absolute paths and what you checked; ask whether to build into the default folder.
5. **On a yes:** the same command without `MFK_OUT`. Then `cmp` against the scratch slides and say if any differ.

## Report

- Slug, `status`, direction, the carousels and slides built, the QR result per CTA slide from `qa.json`.
- Absolute paths of the slides and contact sheets (scratch, and default if built).
- The visual check, saying which images you looked at, and any flagged line still waiting for a yes.

## Don't

- Don't hand-edit or paint over a PNG; change the content file or the composer and rebuild.
- Don't change the Poster Studio submodule or the fusion workflow's modules to fix a slide.
- Don't put the logo or a QR on an inside slide, recolour Makey, add clothing, or use light blue anywhere but his outline.
- Don't write a caption or post anything; the user approves every caption and posts by hand.
