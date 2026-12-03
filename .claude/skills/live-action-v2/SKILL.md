---
name: live-action-v2
description: "Builds live-action stories with timed moments on stressed words: photo cutouts, design-system 3D objects, the year in 3D and the official logo, with flash, sweep or plate transitions, on top of the v1 opener, subtitle cards and end card. Use when the user asks to add, move or remove a moment, build or preview a v2 story, or render it. Renders the MP4 only when the user asks."
argument-hint: "[slug] [render]"
---
# Live-action stories v2 (moments)

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; outside Claude Code, read it as the repo root). Runbook, the reference for every detail:
[workflows/live-action-v2/README.md](../../../workflows/live-action-v2/README.md), on top of [v1's README](../../../workflows/live-action/README.md), whose opener, subtitle, end-card and QR rules all hold here. `AGENTS.md` wins if anything here disagrees. Read `design-system/3d/STANDARD.md` before placing 3D.

## Stop and ask (gates)

1. **Render only when the user's message asks for the MP4.** Otherwise stop after the build and the preview, and say the MP4 was not rendered.
2. **v1's word rules hold.** Subtitles are the speaker's own words, from the person who knows the footage. Manglish needs a fluent speaker; the user approves `en` lines. Record approvals in `status` only when the user tells you who and when; never write one yourself.
3. **A moment goes only on a stressed word that a picture makes clearer** (a place, the year, the event's name, what people are asked to bring), and every moment has a `why`. If a requested moment would be decoration ("throwing in random stuff is not good"), say so and ask before adding it.
4. **The framing stays locked.** No punch-ins, push-ins, jump cuts or zoom changes. Change `clips[].frame` only to carry back a framing the user set in Studio.
5. **3D never sits on a plate or card**: transparent ground only, from the manifest or the beam kit. The year in 3D only where the speaker stresses the year; a digit with no model (anything but 0, 1, 2, 6 and the beam-built 7) stops the build, so ask rather than improvise one.
6. **New photos:** free licences only (public domain or CC0 first), with `url`, `page`, `author`, `licence` and the original's `sha256` in `content/photos.json`. Show the user the source and licence before using one. Photos illustrate context; they are never evidence of the event or its people.
7. **Studio edits** (a moved photo, a deleted layer): carry them into the spec before you rebuild, or ask. A build regenerates the project.
8. **CTA end card, before release:** every QR URL loads and both codes decode from a rendered frame.

## Arguments

| Typed | Do |
|---|---|
| `<slug>` (e.g. `why-kochi`) | Build and preview `workflows/live-action-v2/content/<slug>.json` |
| nothing, or a slug with no spec | List `content/*.json` (not `photos.json`) with each `title` and `status`, and ask which. Never pick one |
| `render` | Steps 2–5, then step 6 |
| add, move or remove a moment | Edit `moments[]` (gates 3–6), then steps 2–5 |

## Before you start

- Submodules: `git -C "${CLAUDE_PROJECT_DIR}" submodule status`; a leading `-` means run `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- Dependencies, only where missing:
  - `workflows/live-action/node_modules`: `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/live-action" install`
  - `workflows/live-action-v2/node_modules`: `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/live-action-v2" install`
  - `design-system/build/ds3d.js`: `npm --prefix "${CLAUDE_PROJECT_DIR}/design-system" install`, then `npm --prefix "${CLAUDE_PROJECT_DIR}/design-system" run build`
- Tools: Google Chrome, `ffmpeg`; for photo cutouts, macOS 14+ with `swiftc` (README § [Setup](../../../workflows/live-action-v2/README.md#setup)).
- The SFX library is not in the repo: the machine config's `sfxDir`. Clips and `end.from` are named relative to the config's `inputDirs` ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).

## Steps

1. **Words and timing** for new footage: v1's `breaks.mjs` (pass the clip path absolute; it is read from the shell's working directory), plus word times for the moments as in README § [Steps](../../../workflows/live-action-v2/README.md#steps):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/live-action/src/breaks.mjs" "<absolute clip path>" --whisper
   ```
2. **Spec.** v1's keys plus `moments` and `transitions`: README § [Spec: what v2 adds](../../../workflows/live-action-v2/README.md#spec-what-v2-adds), § [Moments](../../../workflows/live-action-v2/README.md#moments) and § [Photos (`content/photos.json`)](../../../workflows/live-action-v2/README.md#photos-contentphotosjson). `at` and `dur` are seconds into the moment's clip; `x`/`y`/`width`/`size` are the px Studio shows.
3. **Build** (writes `output/live-action-v2/<slug>/` with `SUBTITLES.md` and `CREDITS.md`, and runs the HyperFrames check):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/live-action-v2/src/build.mjs" <slug>
   ```
   `check: FAILED` exits 1: fix the spec and rebuild; don't use `--no-check` to get past it. Photos download once into `output/live-action-v2/_cache/` (`MFK_CACHE`) and a hash mismatch stops the build: report it, don't edit the hash. `MFK_OUT=<dir>` builds elsewhere; use that folder below.
4. **Snapshots** across every moment (its entrance, hold and exit), since speakers move:
   ```bash
   cd "${CLAUDE_PROJECT_DIR}/output/live-action-v2/<slug>" && npx --yes hyperframes@0.8.229 snapshot --at <seconds>
   ```
   The PNG lands under `.hyperframes/artifacts/snapshots/`. Check that moments stay off the face and off the subtitle plates.
5. **Preview.** Check a free port first (`lsof -nP -iTCP:<port> -sTCP:LISTEN`; never 8000, 8081, 4321, 5432 or another session's port), and run it in the background:
   ```bash
   cd "${CLAUDE_PROJECT_DIR}/output/live-action-v2/<slug>" && npx --yes hyperframes@0.8.229 preview --port <port>
   ```
   Give the user `http://localhost:<port>/#project/<slug>`, then stop unless the MP4 was asked for.
6. **Render** (only when asked; it rebuilds first):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/live-action-v2/src/build.mjs" <slug> --render
   ```
   Writes `output/live-action-v2/<slug>/<slug>.mp4`. For a CTA end card, then do gate 8.

## Report

- Absolute paths: the project folder, `SUBTITLES.md`, `CREDITS.md`, and the MP4 if rendered.
- Each moment: its kind, the card it sits on (`says`) and its `why`; what the snapshots showed.
- The check result; the preview URL and port (stop the server by its PID or port when the user is done).
- Not done: "not rendered" unless asked; QR checks for a CTA card.
- Outstanding approvals from `status`, and any new photo with its licence.

## Don't

- Don't change the zoom or framing between or within clips.
- Don't put 3D on a plate, and don't add sound to the logo moment (the logo is silent; the pop, sparkle and bass swell were all rejected).
- Don't recolour, crop or cover the official lockup.
- Don't separate `CREDITS.md` from the video; it carries every photo's source and licence.
- Don't commit footage, the photo cache or anything from `output/`. README § [Rules](../../../workflows/live-action-v2/README.md#rules).
