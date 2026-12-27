---
name: make-with-makey
description: "Builds Make with Makey posters in the fusion look (DESIGN.md): the official Make: Makey in halftone print with a light-blue brush outline on the painting's indigo ground, REGISTER NOW with misregistered red and cyan plates, yellow caption boxes, sparkles, QR and the official lockup, as post and story stills from one spec, and session covers (Luma 1:1, 16:9) with the mentor's photo, and Instagram carousels (cover and CTA in the fusion look, clean white pages inside). Use when the user asks to build, change or re-layout a Make with Makey poster, session cover or carousel, or asks what the Make with Makey design guideline says."
argument-hint: "[slug | session name] [poster ids] [post|story] [new layouts] | carousel [set] [carousel ids] [slides <n,n>]"
disable-model-invocation: true
---
# Make with Makey: posters, session covers and carousels

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/make-with-makey/README.md](../../../workflows/make-with-makey/README.md). Carousels: [CAROUSELS.md](../../../workflows/make-with-makey/CAROUSELS.md). Design guideline: [DESIGN.md](../../../workflows/make-with-makey/DESIGN.md). `AGENTS.md` wins if anything here disagrees.

Direction: **General, Make with Makey fusion variant**. Say so in the report. For the pixel look use `/make-with-makey-8bit`. The brand lead's sign-off on the indigo ground is still open.

## Stop and ask (gates)

1. **Scratch first.** Every build goes to a scratch `MFK_OUT` (step 2). Show the user the stills and ask before building into the default folder, `output/make-with-makey/<slug>/`.
2. **New layouts.** Add `--reroll` only when the user asks for new layouts. It rewrites the spec's random strings. Show the new stills and ask whether to keep them; if not, restore the spec with `git checkout -- "workflows/make-with-makey/content/<slug>.json"`.
3. **Words.** Only the spec's words (label, headline, kicker, track name, URL). No dates, deadlines, prizes, venues or eligibility unless the user gives them; the `challenge-1` brief's "FINAL DEADLINE / 20 JAN, 23:59 IST" line needs the user's own yes. Show the spec diff and get a yes before building with changed words.
4. **QR fails.** If the build exits 1 (a QR didn't decode to the spec's URL), stop and report `qa.json`. Never hand a poster with a failing code.
5. **Visual check fails.** If Makey covers the logo, the QR, the label or the text block, has a mouth-like shape, the logo is not intact, or a carousel's inside slide shows a logo or cropped text, stop and report the still's path.

## Arguments

| Typed | Becomes |
|---|---|
| a slug, e.g. `register-now` | `content/<slug>.json`; its `slug` must match. No slug: list `content/*.json`; use the only one, or ask if there are several |
| poster ids, e.g. `main w1-capture-the-conversation` | `--only=main,w1-capture-the-conversation` |
| `post` or `story` | `--formats=post` or `--formats=story` (default both) |
| `new layouts` | `--reroll` (gate 2) |
| a session name, e.g. `prompt-to-project` (a file in `content/sessions/`) | A session cover: `src/session.mjs <name>` (README § Session covers); a 1:1 and a 16:9 are separate names |
| `carousel <set>`, e.g. `carousel challenge-1` | § Carousels, with `content/carousels/<set>.json`. No set: list them and ask. The word after `carousel` is always a set, never a poster slug |
| `carousel challenge-1 challenge-1-start slides 1,3,8` | `carousel.mjs challenge-1 --only=challenge-1-start --slides=1,3,8` |

## Before you start

Read-only checks; set up only what is missing:
- `workflows/motion-posters/vendor/poster-studio/src/treatment.js` exists. Else `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- `node_modules` exists in `design-system/` and `workflows/make-with-makey/`. Else `npm --prefix "<that folder>" install`.
- `ffmpeg` and `ffprobe` are on the PATH; Chrome is at the standard place or set in the machine config ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).
- Read the spec, its `status` included, and DESIGN.md § 1–7.

## Steps

1. **Edit the spec** (only when asked): keys in README § The spec. Gate 3.
2. **Build to scratch:**
   ```bash
   MFK_OUT="output/make-with-makey-scratch/<slug>" node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey/src/build.mjs" <slug> [--only=<ids>] [--formats=<post,story>] [--reroll]
   ```
   It prints `→ <file>  <archetype>  QR ok` per still and writes `qa.json`. Gate 4 on exit 1.
3. **Check every still yourself** (Read the images) against DESIGN.md:
   - the logo is intact and uncovered, and the QR has its white quiet zone;
   - Makey is the official one (no mouth, antennae or clothing), clear of the words;
   - the light blue appears only as his outline;
   - there are no krackle dots, and the sparkles sit off the words.

   Gate 5.
4. **Gate 1.** Give the absolute paths and what you checked; ask whether to build into the default folder.
5. **On a yes:** the same command without `MFK_OUT`. Then `cmp` against the scratch stills and say if any differ.

**Session covers.** Same gates (scratch first; only the spec's words; the date and time come from the user). Build with `MFK_OUT="output/make-with-makey-scratch/sessions" node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey/src/session.mjs" <name> [<name> …]`. Check that the logo, title, date and time are clear of the photo, the balloon and Makey, and that the backdrop's code bars never touch the mentor. A new mentor's photo is an input (README § Session covers); cut it out with the lift tool and say where it came from.

## Carousels

Same gates. Also needs `node_modules` in `workflows/make-with-makey-pre-event/` and `workflows/motion-posters/build/stage.js` (else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run build:stage`).

1. **Words** (only when asked to change them): the set's file; keys in CAROUSELS.md § The content file.
2. **Build to scratch.** It writes `<carousel id>/<carousel id>-NN.png`, a contact sheet per carousel, `index.html` and `qa.json`. Exit 1 is a failed QA or QR (gate 4):
   ```bash
   MFK_OUT="output/make-with-makey-scratch/carousels" node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey/src/carousel.mjs" <set> [--only=<ids>] [--slides=<n,n>]
   ```
3. **Look at the contact sheets, then each slide:**
   - cover and CTA: as step 3 above; the CTA's QR decodes, and the cover has none;
   - inside slides: the illustration whole on the paper, clear of the frame and its cut corner; nothing comic (no halftone, balloons, sparkles or caption box); one red word in the statement; the support line, tag, label and counter legible; no logo and no QR;
   - each slide's words equal the content file's.
4. **Gate 1,** then the same command without `MFK_OUT` (it goes to `output/make-with-makey/carousels/<set>/`), and `cmp` against the scratch slides.

## Report

- Slug, `status`, direction, the archetype per poster, the QR result from `qa.json`.
- Absolute paths of the stills (scratch, and default if built).
- The visual check, saying which images you looked at.

## Don't

- Don't hand-edit or paint over a PNG; change the spec or the composer and rebuild.
- Don't change the Poster Studio submodule to fix a poster.
- Don't recolour Makey, add clothing, or use light blue anywhere but his outline.
- Don't post anything; posting is the user's.
