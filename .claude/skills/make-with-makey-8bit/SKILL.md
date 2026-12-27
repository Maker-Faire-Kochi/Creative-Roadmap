---
name: make-with-makey-8bit
description: "Builds Make with Makey artwork in its 8-bit dimension from one spec per set: pixel-art posts, stories and 8-second motion stories with 8-bit sound, and Instagram carousels, with the kit's Makey in the kit's worlds, and the dimension-shift reel, where the villain Evil Makey blasts the comic Makey into pixels. Checks every QR by decoding it. Films only when the user asks. Use when the user asks for an 8-bit, pixel or retro-game Make with Makey poster, story, carousel, film, a new world, or the dimension shift."
argument-hint: "[slug] [poster ids] [film] | carousel [set]"
disable-model-invocation: true
---
# Make with Makey: the 8-bit dimension

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/make-with-makey-8bit/README.md](../../../workflows/make-with-makey-8bit/README.md). `AGENTS.md` wins if anything here disagrees.

Direction: **Make with Makey, 8-bit dimension**. Say so in the report. For the comic print look use `/make-with-makey-fusion` or `/make-with-makey-carousels` instead.

## Stop and ask (gates)

1. **Scratch first.** Build into a scratch `MFK_OUT` (step 2), show the pictures, and ask before building into the default folder, `output/make-with-makey-8bit/<slug>/`.
2. **Words.** Only the spec's words. Show any change and get a yes. No dates, prizes or deadlines unless the user gives them.
3. **Films.** Render `--film` or the full reel only when the user asks for a film. Review frames (`--at`) are fine.
4. **A QR fails.** Exit 1: stop and report `qa.json`. Never hand over a picture with a failing code.
5. **The villain** is part of the dimension-shift reel only (the user, 2026-12-27). Asked for him in a poster or a set of his own, say so and ask. Keep `villainPalette` on `green`, which also turns his world green (the user's choice, 2026-12-27); `magenta` only if the user asks. Never name, quote or copy an existing character.

## Arguments

| Typed | Becomes |
|---|---|
| a slug, e.g. `register-now` | `content/<slug>.json`. No slug: list `content/*.json` and ask |
| poster ids, e.g. `main w3-build-a-desk-buddy` | `--only=main,w3-build-a-desk-buddy`. None: every poster in the spec |
| `post` or `story` | `--formats=post` or `--formats=story`. Neither: both |
| `film` | `--film` (gate 3) |
| `dimension-shift` | the reel: step 2, second command |
| `carousel <set>`, e.g. `carousel week-2` | the carousel: step 2, third command (sets: `content/carousels/*.json`). Without the word `carousel`, the same name is a poster spec (`week-2` is both). Asked for with posters in one request: run both commands, posters first |

`/make-with-makey-8bit register-now main w1-capture-the-conversation` builds `register-now --only=main,w1-capture-the-conversation`.

## Before you start

Read-only checks; set up only what is missing:
- `node_modules` exists in `workflows/make-with-makey-fusion/` and `design-system/`. Else `npm --prefix "<that folder>" install`.
- The kit is in the repo: `assets/Makey-8bit-Universe`. A motion story makes its own 8-bit sounds. Only the reel's comic half needs the sound files: `node "${CLAUDE_PROJECT_DIR}/assets/setup.mjs"` downloads them.
- Read the spec, its `status` included.

## Steps

1. **Edit the spec** (only when asked): keys in the runbook ("The spec", and "Carousels" for a carousel). Gate 2.
2. **Build to scratch:**
   ```bash
   MFK_OUT="output/make-with-makey-8bit-scratch" node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-8bit/src/build.mjs" <slug> [--only=<ids>] [--formats=<post|story>]
   ```
   For the reel, review frames first:
   ```bash
   MFK_OUT="output/make-with-makey-8bit-scratch" node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-8bit/src/dimension/reel.mjs" --at=2,5,7.2,9,10.8,11.3,12.6,15.9
   ```
   For a carousel (in a folder of its own, since both commands write a `qa.json`):
   ```bash
   MFK_OUT="output/make-with-makey-8bit-scratch/carousel" node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-8bit/src/carousel.mjs" <set>
   ```
3. **Look at the result yourself** (the contact sheet, then each picture):
   - every word is whole, equals the spec, and no scenery runs behind it but sky;
   - Makey is turned a little (three-quarter, never straight on; the inside slides of a carousel may also use side and back views: "The angle" in the runbook) towards the QR or the other character, eyes level and not mid-blink in stills (happy arcs are right, flat lines are a blink; the kit tilts the head in some `Wave`, `Cheer` and `Sit` frames), the M readable;
   - Makey stands on the ground with both feet showing, no mouth, nothing across his face, and no piece behind him reads as an antenna, tongue or hat;
   - all pixels are hard and on the grid; the lockup, the QR card and the small text (IBM Plex Mono, smooth) are crisp and uncovered; the URL is centred on the navy footer bar;
   - Makey's head and hands touch no word; with `Point`, his fingertip meets the QR card (a gap of a quarter cell, 2.5 px at 1080 wide, is fine);
   - in a carousel, words and Makey swap places from slide to slide (`up`), he faces another way on each slide, one word is red, no logo or QR inside, and each slide names its `source` ("Carousels" in the runbook);
   - in stories, no word is in the top 250 px or the bottom 340 px (the composer puts the footer bar at 1520 to 1600 of 1920, just inside; look only for words that moved).
4. **Gate 1.** Give the absolute paths and what you checked; ask whether to build into the default folder.
5. **On a yes:** the same command without `MFK_OUT`.

## Sound

Everything in the 8-bit world sounds 8-bit (the user, 2026-12-28): the sounds come from `src/chip.mjs` ("Sound" in the runbook). Never put an ordinary click, pop or whoosh on a pixel picture; in the reel those stay in the comic half.

## Report

Slug, `status`, the pictures built, each QR's result from `qa.json`, absolute paths, what you looked at, and which wording still awaits a yes.

## Don't

- Don't edit a PNG or the kit; change the spec, a world or the composer and rebuild.
- Don't draw a new Makey, a mouth or clothes, or use smooth motion, blur or gradients.
- Don't use Evil Makey outside the reel, or name or model him on an existing character.
- Don't write a caption as final or post anything; the user approves every caption.
