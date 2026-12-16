---
name: live-action
description: "Turns talking-to-camera footage into a 1080x1920 Maker Faire Kochi story with HyperFrames: a Poster Studio opener, the footage with its own sound and Anton subtitle cards in the speaker's words (Manglish or English), and a COMING SOON or QR call-to-action end card. Use when the user asks to find phrase breaks in a clip, write or change a story spec, build or preview a live-action story, or render it. Renders the MP4 only when the user asks."
argument-hint: "[slug] [breaks <clip>] [render]"
---
# Live-action stories

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; outside Claude Code, read it as the repo root). Runbook, the reference for every detail:
[workflows/live-action/README.md](../../../workflows/live-action/README.md). `AGENTS.md` wins if anything here disagrees. Direction: General (Studio Sans opener, Anton cards).

## Stop and ask (gates)

1. **Render only when the user's message asks for the MP4** (render, export, "the video file"). Otherwise stop after the build and the preview, and say the MP4 was not rendered. A successful build is not a reason to render.
2. **The words are the speaker's.** Wording comes from the person who knows the footage. A `breaks.mjs --whisper` transcript is a draft: show it and ask before it goes into a spec. Manglish needs a fluent speaker's review before release; the user approves `en` lines. Record either in the spec's `status` only when the user says who approved and when. Never write an approval yourself.
3. **Missing inputs.** If the build stops on `… missing` (a clip, `end.from`, the SFX library), report the path and ask. Don't swap in other footage, render a motion poster or change `end.from` on your own.
4. **Faces.** Subtitles never cover the speaker's face. If a snapshot shows a card over a face, stop and show it; a per-story override is a code change the user decides on.
5. **Studio edits.** If the user has edited the project in Studio, carry the edits into the spec before you rebuild. A build regenerates the project and loses them; ask if you can't tell what changed.
6. **CTA end card, before release:** every QR URL loads, and both codes decode from a rendered frame. Say this is outstanding until it is done.

## Arguments

| Typed | Do |
|---|---|
| `<slug>` (e.g. `why-kochi`) | Build and preview `workflows/live-action/content/<slug>.json` |
| nothing, or a slug with no spec | List `content/*.json` with each `title` and `status`, and ask which. Never pick one |
| `breaks <clip>` | Step 1 only: propose cards for that clip, then stop |
| `render` | Steps 3–6, then step 7 |
| a wording, timing or end-card change | Edit the spec, then steps 3–6; ask about approval (gate 2) |

## Before you start

- Submodules: `git -C "${CLAUDE_PROJECT_DIR}" submodule status`. A leading `-` means not initialised: `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- Dependencies: if `workflows/live-action/node_modules` is missing, `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/live-action" install`.
- Tools: Google Chrome (or the config's `chrome`), `ffmpeg`/`ffprobe`; for `--whisper`, `whisper-cli` and the large-v3 model (README § [1. Find the phrase breaks](../../../workflows/live-action/README.md#1-find-the-phrase-breaks)).
- The SFX library is not in the repo: the machine config's `sfxDir`. Clips and `end.from` are named relative to the config's `inputDirs` ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).
- Read the spec's `status` so you can report what is still awaiting review.

## Steps

1. **Phrase breaks** (new footage, or `breaks`). The clip path is read from the shell's working directory, so pass it absolute:
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/live-action/src/breaks.mjs" "<absolute clip path>" --whisper
   ```
   `--json` prints the cards as spec entries. Show the proposed cards and their words; fold a garbled card under ~0.5 s into the one before.
2. **Spec.** Edit `workflows/live-action/content/<slug>.json`: README § [2. Write the spec: `content/<slug>.json`](../../../workflows/live-action/README.md#2-write-the-spec-contentslugjson). Change the spec, never the generated HTML.
3. **Build** (writes `output/live-action/<slug>/` with `SUBTITLES.md`, and runs the HyperFrames check):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/live-action/src/build.mjs" <slug>
   ```
   `check: FAILED` exits 1: fix the spec and rebuild. Don't use `--no-check` to get past it. `MFK_OUT=<dir>` builds elsewhere (resolved from the repo root); use that folder in steps 4–7.
4. **Snapshots** across each clip (start, middle, end of every clip, and the end card):
   ```bash
   cd "${CLAUDE_PROJECT_DIR}/output/live-action/<slug>" && npx --yes hyperframes@0.8.229 snapshot --at <seconds>
   ```
   The PNG lands under `.hyperframes/artifacts/snapshots/`. Look at it: no card over a face, at most two rows, the end card intact.
5. **Preview.** Pick a free port and check it first (`lsof -nP -iTCP:<port> -sTCP:LISTEN`; never 8000, 8081, 4321, 5432 or a port another session serves). Run it in the background:
   ```bash
   cd "${CLAUDE_PROJECT_DIR}/output/live-action/<slug>" && npx --yes hyperframes@0.8.229 preview --port <port>
   ```
   Give the user `http://localhost:<port>/#project/<slug>`.
6. **Stop here** unless the user's message asked for the MP4.
7. **Render** (only when asked; it rebuilds first):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/live-action/src/build.mjs" <slug> --render
   ```
   Writes `output/live-action/<slug>/<slug>.mp4` and prints its size, frame count and duration. For a CTA end card, then do gate 6.

Detail for every step: README § [3. Build, review, render](../../../workflows/live-action/README.md#3-build-review-render) and § [Timeline](../../../workflows/live-action/README.md#timeline).

## Report

- Absolute paths: the project folder, `SUBTITLES.md`, and the MP4 if one was rendered.
- The check result and what the snapshots showed (faces, rows, end card).
- The preview URL and port, and that the server is still running; stop it (by its PID or port only) when the user is done.
- What was not done: "not rendered" unless asked; QR checks outstanding for a CTA card.
- Outstanding approvals from `status`: the fluent speaker's review of the Manglish, the user's approval of `en` lines.

## Don't

- Don't render because the build passed, and don't hand-edit anything in `output/`.
- Don't put an event date in our own copy (COMING SOON). The subtitles say what the speaker said.
- Don't recolour, crop or cover the end card's lockup. The label patch covers only the topic label.
- Don't use `/intrestform` (a 404). The interest form is `https://makerfaire.in/interestform`.
- Don't commit footage or anything from `output/`; the repo is public. README § [Rules](../../../workflows/live-action/README.md#rules).
