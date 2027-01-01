---
name: make-with-makey-pre-event
description: "Builds the Make with Makey pre-event campaign in its one look (Poster Studio callout and CTA, the media team's red frame with one 3D illustration and one statement inside): the Who is Makey, Stay tuned and What it is carousels, and gathers them with the motion posters (motion-posters specials 22–25) and the finished Coming soon callout on one review page and one shareable file. Use when the user asks to build, change, share or critique a pre-event piece for the Make with Makey sprint."
argument-hint: "[piece|all] [share] [critic]"
disable-model-invocation: true
---
# Make with Makey, pre-event

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook, the reference for every detail: [workflows/make-with-makey-pre-event/README.md](../../../workflows/make-with-makey-pre-event/README.md). `AGENTS.md` wins if anything here disagrees.

One look, General direction, status **draft for review**. The design-track exploration is over (the brand lead's decision, 2026-12-04); if asked for a track, say so and stop.

## Stop and ask (gates)

1. **Facts.** Every on-screen fact must be in `content/facts.json` with its doc page or its source. Dates: the 15 December start (the user) and the ones in `content/event.json` at the repo root (the Maker Faire Kochi dates and the sprint's final deadline, public on makerfaire.in since the owner confirmed them on 2027-01-01; the Who is Makey CTA reads UNTIL 20 JANUARY. from it). Challenge names, prizes, named partners and other dates are held back. If a request needs one, stop and ask; when the user releases it, add it to `facts.json` with its source first.
2. **Copy changes.** Show the diff to `content/pieces.mjs` (or the specials in `workflows/awareness-carousels/content/topics.mjs`) and get the user's yes before rendering a changed line. Studio Sans stays on callouts and CTAs only. Malayalam waits for a fluent speaker.
3. **Video only when asked.** Rendering the motion posters is a video render; do it only when the user's message asks for video, a motion poster or an MP4.
4. **QA fails.** If the build exits 1 or you see a problem QA can't (Makey mirrored or touching letters, the logo cropped or overlapped, a statement unreadable), stop and report it with the file's path and a proposed change.
5. **Nothing is published.** This workflow makes artwork and a share file only; uploading and captions are the user's call (there is no scheduling workflow).

## Arguments

| Typed | Becomes |
|---|---|
| a piece id, or `all` | The build's argument: `who-is-makey`, `stay-tuned`, `explainer` (a comma list picks several) |
| nothing | `all` |
| `share` | After the build, the share file (step 4) |
| `critic` | After the build, a critic round (step 5) |

## Before you start

Read-only checks; set up only what is missing (README § Make the campaign):
- `workflows/motion-posters/vendor/poster-studio/src/treatment.js` exists. Else `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- `workflows/motion-posters/build/stage.js` exists. Else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" install` and `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run build:stage`.
- `node_modules` exists in `workflows/make-with-makey-pre-event/`. Else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-pre-event" install`.

## Steps

1. **Edit** `content/pieces.mjs` or `content/facts.json` only when asked. Gates 1 and 2.
2. **Build the carousels:**
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-pre-event/src/build.mjs" <piece|all>
   ```
   It writes to `make-with-makey-campaign/carousels/` under the machine config's output root unless `MFK_OUT` is set (a relative `MFK_OUT` resolves against the repo root), prints `→ <file>` for each slide and `QA <slide>: <problem>` for each failure, rewrites `qa.json` and the campaign's review page (one folder up), and exits 1 if any slide failed. Run the command exactly as written: no pipe, no redirect, nothing chained. Write the exit code down: 0 passed, 1 a QA failure or a stopped build (gate 4).
3. **Look at every slide yourself** (Read each PNG at full size). Studio Sans only on the cover callout and the last slide's CTA; the statement the first thing you read; Makey whole, not mirrored, clear of letters, holding his tools where he makes; the logo intact; no date but those above (the CTA's date line matches `content/event.json`).
4. **Share file** (only with `share`):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-pre-event/src/share.mjs"
   ```
   It packs whatever is rendered in the campaign folder into `share/single.html` and prints its size.
5. **Critic round** (only with `critic`): `node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-pre-event/src/critic.mjs" c<n>`, then give each board (`critique/c<n>/<section>.png`) and `critique/c<n>/prompt.md` to its own fresh sub-agent with nothing else. Save each answer next to its board. Stop when two rounds bring no gain.
6. **Report.**

## Report

- What was built, and the absolute path of every render, the review page and (with `share`) the share file with its size.
- QA: the build's exit code and anything you saw that QA didn't.
- Copy: "no copy changed" on a build-only request; after an edit, each changed line before and after, and the facts each slide carries with their sources.
- With a critic round: each section's score and the fixes taken and declined.

## Don't

- Don't set any word but the callouts and CTAs in Studio Sans.
- Don't hand-edit a render or the review page; change `content/` or `src/` and rebuild.
- Don't add dates, challenge names, prizes, named partners or links that aren't released.
- Don't use photographs, or present a 3D object as a real build.
- Don't recolour, crop, overlap or rebuild the logo, and don't mirror Makey.
