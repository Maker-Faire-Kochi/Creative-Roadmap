---
name: cta
description: "Makes a call-to-action card (1080x1920 MP4 with sound) for any track, from one command: Maker Faire Kochi in the General look, where Makey acts out the news (a fairground high striker, a unicycle, a slingshot) and the QR arrives, and the existing calls of Make with Makey (comic print and 8-bit), the event announcements, live action and BuilderInside. Use when the user asks for a CTA, a CTA end card, a closing card for a video, or a new CTA move for Maker Faire Kochi."
argument-hint: "[track] [card] [striker | unicycle | slingshot] [frames]"
---
# CTA cards

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/cta/README.md](../../../workflows/cta/README.md). `AGENTS.md` wins if anything here disagrees.

Direction: `maker-faire`, `announcements` and `live-action` are **General**; `make-with-makey` is the comic print and `make-with-makey-8bit` the 8-bit look; `builder-inside` carries BuilderInside's brand. Say which in the report.

## Stop and ask (gates)

1. **Scratch first.** Build to a scratch `MFK_OUT` (step 2), show the user the result and ask before building into the default folder, `output/cta/<track>/<card>/`.
2. **Words and facts.** Show new or changed wording and get a yes. Never invent a date, venue, deadline, price or requirement. No event date unless the user asks; the card `registrations-open/days` shows the dates, so say so before making it.
3. **A check fails.** Exit 1, or a word, the logo or the QR is covered or cropped on the last frame: stop and report the file.
4. **A new move** is creative work: follow README § Writing a move, and report the critic's score and what you changed.

## Arguments

| Typed | Becomes |
|---|---|
| nothing, or no card | Run the command without arguments, show the list and ask |
| `maker-faire`, `make-with-makey`, `make-with-makey-8bit`, `announcements`, `live-action`, `builder-inside` | The track. None given: `maker-faire` for the event itself, `make-with-makey` for the sprint |
| a card, e.g. `registrations-open` | The card, spelled as in the list |
| `striker`, `unicycle`, `slingshot` | `--move=<name>` (`maker-faire` only). None: leave the flag out; the spec's own move is used |
| `frames` | `--at` alone, no video: `--at=0.7,1.8,2.1,2.7,6` (`maker-faire`, `make-with-makey-8bit`, `announcements`) |

`/cta maker-faire registrations-open unicycle` builds `maker-faire registrations-open --move=unicycle`.

## Before you start

Read-only checks; set up only what is missing, with `node "${CLAUDE_PROJECT_DIR}/assets/setup.mjs"`:
- `node_modules` in `workflows/make-with-makey/` and `design-system/`; `workflows/motion-posters/vendor/poster-studio/src/treatment.js`; for `live-action` and `builder-inside` also `node_modules` in `workflows/live-action/` and `workflows/motion-posters/build/stage.js`.
- `node "${CLAUDE_PROJECT_DIR}/config/mfk.mjs" get sfxDir` names a folder.

## Steps

1. **A new Maker Faire Kochi card**, only when asked: write `workflows/cta/content/<slug>.json` (README § The Maker Faire Kochi track). Open its link first. Gate 2. A new card for another track is written in that track's own workflow.
2. **Build to scratch.** Asking for a card is asking for its video; with `frames`, use `--at` instead:
   ```bash
   MFK_OUT="${CLAUDE_PROJECT_DIR}/output/cta-scratch/<track>/<card>" node "${CLAUDE_PROJECT_DIR}/workflows/cta/src/cta.mjs" <track> <card> [--move=<move>] [--at=<seconds>]
   ```
3. **Look yourself.** Read the contact sheet, or for a video its last frame (`…-last.png`, already written) and a strip of three frames a second, made in the scratchpad: `ffmpeg -i <video> -vf "fps=3,scale=240:-1,tile=8x4" -frames:v 1 strip.png` (a longer film needs more rows). Every word is whole, nothing touches the QR or the logo at the end, Makey is the official one, and `qa.json` shows the QR read as the spec's address. Gate 3.
4. **Gate 1.** Give the absolute paths and what you checked, and ask.
5. **On a yes:** the same command without `MFK_OUT`.

## Report

- The track, card, move, direction, length, `status` and the QR's result.
- Absolute paths, and which frames you looked at.
- For `announcements`, the music credit line for the caption.

## Don't

- Don't copy another track's words or code here: change them in their own workflow.
- Don't hand-edit a video or a frame, and don't post anything.
