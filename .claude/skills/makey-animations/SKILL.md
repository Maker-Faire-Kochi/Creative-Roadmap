---
name: makey-animations
description: "Renders the official Make: Makey acting out a move on a transparent ground (WebM, HEVC and ProRes with alpha, GIF, APNG), and CTA end cards in the Make with Makey fusion look (1080x1920, 6 s, MP4 with sound) where Makey arrives with a move, lands on REGISTER NOW and the QR pops in. Use when the user asks for a Makey animation, a new move, or a CTA end card for a video."
argument-hint: "[move | cta slug] [flat] [frames only] [silent]"
disable-model-invocation: true
---
# Makey animations and CTA end cards

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/makey-animations/README.md](../../../workflows/makey-animations/README.md). The look: [make-with-makey-fusion/DESIGN.md](../../../workflows/make-with-makey-fusion/DESIGN.md) § 8–9. `AGENTS.md` wins if anything here disagrees.

Direction: **General, Make with Makey fusion variant**. Say so in the report.

## Stop and ask (gates)

1. **Scratch first.** Every render goes to a scratch `MFK_OUT` (step 2). Show the user the result and ask before rendering into the default folder, `output/makey-animations/`.
2. **Words.** A card says only its spec's words (the REGISTER NOW poster's own). No dates, deadlines, prizes, venues or eligibility unless the user gives them. Show the spec diff and get a yes before rendering with changed words.
3. **QR fails.** If `cta.mjs` exits 1 (the last frame's QR doesn't decode to the spec's URL), stop and report `qa.json`.
4. **New move or concept.** Writing a new move is creative work. Say which concept you are building; for an open brief, follow the README's random-string workflow and the fresh critic, and report the critic's score and what you changed.
5. **Visual check fails.** If Makey covers the logo, the QR or the words, has a mouth-like shape, or leaves the frame, stop and report the frames.

## Arguments

| Typed | Becomes |
|---|---|
| a move, e.g. `slide`, `parachute`, `spring` | `src/animate.mjs <move>` |
| a card slug, e.g. `cta-who-is-makey` | `src/cta.mjs <slug>` (`content/<slug>.json`) |
| nothing | List the moves (`src/moves/*.js` but `common.js`) and the cards (`content/*.json`) and ask |
| `flat` | `--style=flat` (moves only: no halftone) |
| `frames only` | `--frames-only` (frames and, for cards, the QR check; no encode) |
| `silent` | `--silent` (cards: no sound) |

## Before you start

Read-only checks; set up only what is missing:
- `node_modules` exists in `workflows/make-with-makey-fusion/` and `design-system/`. Else `npm --prefix "<that folder>" install`.
- `workflows/motion-posters/vendor/poster-studio/src/treatment.js` exists. Else `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- `ffmpeg` and `ffprobe` on the PATH; Chrome at the standard place or in the machine config. For card sound, `node "${CLAUDE_PROJECT_DIR}/config/mfk.mjs" get sfxDir` names a folder; if not, say the MP4 will be silent.

## Steps

1. **Edit a spec** only when asked (README § The card spec). Gate 2.
2. **Render to scratch:**
   ```bash
   MFK_OUT="output/makey-animations-scratch/<name>" node "${CLAUDE_PROJECT_DIR}/workflows/makey-animations/src/animate.mjs" <move> [--style=flat] [--frames-only]
   MFK_OUT="output/makey-animations-scratch/<slug>" node "${CLAUDE_PROJECT_DIR}/workflows/makey-animations/src/cta.mjs" <slug> [--frames-only] [--silent]
   ```
   Gate 3 on exit 1.
3. **Check frames yourself.** Tile frames into a strip in the scratchpad (`ffmpeg -i "<frames>/f%04d.png" -vf "select=not(mod(n\,12)),scale=270:-1,tile=8x2" -frames:v 1 <scratchpad>/strip.png`), and for moves lay them over a colour so the transparency shows. Read the strip and the last frame. Check:
   - Makey is official, red, with no mouth;
   - he stays inside the frame;
   - on cards, the logo and QR are clear and the text is above y 1715.

   Gate 5.
4. **Gate 1.** Give the absolute paths (MP4 or `index.html`, last frame, strip) and what you checked; ask whether to render into the default folder.
5. **On a yes:** the same command without `MFK_OUT`.

## Report

- What was rendered (move or card), the direction, its `status`, the QR result for cards.
- Absolute paths of the files, scratch and default if rendered.
- The visual check, saying which frames you looked at.

## Don't

- Don't hand-edit frames or MP4s; change the move or the spec and render again.
- Don't change the shared model in `make-with-makey-fusion` for a card: posters depend on it (use the move's options, e.g. `liveLegs`).
- Don't put light blue anywhere but Makey's outline, and don't draw anything over the logo or the QR.
