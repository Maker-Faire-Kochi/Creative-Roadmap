---
name: make-with-makey-fusion
description: "Builds Make with Makey posters in the fusion look (DESIGN.md): the official Make: Makey in halftone print with a light-blue brush outline on the painting's indigo ground, REGISTER NOW with misregistered red and cyan plates, yellow caption boxes, sparkles, QR and the official lockup, as post and story stills from one spec, and session covers (Luma 1:1, 16:9) with the mentor's photo. Use when the user asks to build, change or re-layout a fusion poster, or asks what the Make with Makey design guideline says."
argument-hint: "[slug | session name] [poster ids] [post|story] [new layouts]"
disable-model-invocation: true
---
# Make with Makey: fusion posters

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/make-with-makey-fusion/README.md](../../../workflows/make-with-makey-fusion/README.md). Design guideline: [DESIGN.md](../../../workflows/make-with-makey-fusion/DESIGN.md). `AGENTS.md` wins if anything here disagrees.

Direction: **General, Make with Makey fusion variant**. Say so in the report.

## Stop and ask (gates)

1. **Scratch first.** Every build goes to a scratch `MFK_OUT` (step 2). Show the user the stills and ask before building into the default folder, `output/make-with-makey-fusion/<slug>/`.
2. **New layouts.** Add `--reroll` only when the user asks for new layouts. It rewrites the spec's random strings. Show the new stills and ask whether to keep them; if not, restore the spec with `git checkout -- "workflows/make-with-makey-fusion/content/<slug>.json"`.
3. **Words.** Only the spec's words (label, headline, kicker, track name, URL). No dates, deadlines, prizes, venues or eligibility unless the user gives them. Show the spec diff and get a yes before building with changed words.
4. **QR fails.** If the build exits 1 (a QR didn't decode to the spec's URL), stop and report `qa.json`. Never hand a poster with a failing code.
5. **Visual check fails.** If Makey covers the logo, the QR, the label or the text block, has a mouth-like shape, or the logo is not intact, stop and report the still's path.

## Arguments

| Typed | Becomes |
|---|---|
| a slug, e.g. `register-now` | `content/<slug>.json`; its `slug` must match. No slug: list `content/*.json`; use the only one, or ask if there are several |
| poster ids, e.g. `main w1-capture-the-conversation` | `--only=main,w1-capture-the-conversation` |
| `post` or `story` | `--formats=post` or `--formats=story` (default both) |
| `new layouts` | `--reroll` (gate 2) |
| a session name, e.g. `prompt-to-project` (a file in `content/sessions/`) | A session cover: `src/session.mjs <name>` (README § Session covers); a 1:1 and a 16:9 are separate names |

## Before you start

Read-only checks; set up only what is missing:
- `workflows/motion-posters/vendor/poster-studio/src/treatment.js` exists. Else `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- `node_modules` exists in `design-system/` and `workflows/make-with-makey-fusion/`. Else `npm --prefix "<that folder>" install`.
- `ffmpeg` and `ffprobe` are on the PATH; Chrome is at the standard place or set in the machine config ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).
- Read the spec, its `status` included, and DESIGN.md § 1–7.

## Steps

1. **Edit the spec** (only when asked): keys in README § The spec. Gate 3.
2. **Build to scratch:**
   ```bash
   MFK_OUT="output/make-with-makey-fusion-scratch/<slug>" node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-fusion/src/build.mjs" <slug> [--only=<ids>] [--formats=<post,story>] [--reroll]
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

**Session covers.** Same gates (scratch first; only the spec's words; the date and time come from the user). Build with `MFK_OUT="output/make-with-makey-fusion-scratch/sessions" node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-fusion/src/session.mjs" <name> [<name> …]`. Check that the logo, title, date and time are clear of the photo, the balloon and Makey, and that the backdrop's code bars never touch the mentor. A new mentor's photo is an input (README § Session covers); cut it out with the lift tool and say where it came from.

## Report

- Slug, `status`, direction, the archetype per poster, the QR result from `qa.json`.
- Absolute paths of the stills (scratch, and default if built).
- The visual check, saying which images you looked at.

## Don't

- Don't hand-edit or paint over a PNG; change the spec or the composer and rebuild.
- Don't change the Poster Studio submodule to fix a poster.
- Don't recolour Makey, add clothing, or use light blue anywhere but his outline.
