---
name: make-with-makey-pre-event
description: "Renders the Make with Makey pre-event campaign: four design tracks (Makey says hi, Show your work, Make some noise, Problem first), each as a feed carousel, a story, an A4 print poster and a 16:9 banner, with layout QA, a side-by-side review page and an optional critic round. Use when the user asks to build, compare, change or critique a pre-event track or form for the Make with Makey sprint."
argument-hint: "[track|all] [form|all] [frames] [video] [critic]"
disable-model-invocation: true
---
# Make with Makey, pre-event

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook, the reference for every detail: [workflows/make-with-makey-pre-event/README.md](../../../workflows/make-with-makey-pre-event/README.md). The tracks' guidelines: [TRACKS.md](../../../workflows/make-with-makey-pre-event/TRACKS.md). `AGENTS.md` wins if anything here disagrees.

Say each track's direction in the report: `makey-says-hi`, `show-your-work` and `problem-first` are **General**; `make-some-noise` is **Loud Design / Make Some Noise**. All four are **exploratory** until the user picks one.

## Stop and ask (gates)

1. **Facts.** Every on-screen fact must be in `content/facts.json` with its page in the event doc. Dates, challenge names, rewards, prizes, partners, the registration link and the documentation template are held back (`facts.json` `held`). If a request needs one of them on screen, stop and ask; when the user releases it, add it to `facts.json` with its page first, then to the copy.
2. **Copy changes.** Show the diff to `content/tracks.mjs` and get the user's yes before rendering a changed line. Studio Sans stays on the callout (MAKE WITH MAKEY) and the CTA (COMING SOON) only. Malayalam and Manglish wait for a fluent speaker's review before anything is released.
3. **Selecting a track.** Only the user selects or rejects a track. Record their decision, with the date, in `content/tracks.mjs` (`status`) and in the README and TRACKS.md tables. Once a track is selected, build it to a scratch `MFK_OUT` first and ask before replacing the default output folder (`make-with-makey-pre-event/` under the machine config's output root).
4. **Video only when asked.** Add `--video` only when the user's message asks for video, a loop or an MP4. `--frames` (three stills) is the default way to show the story's motion.
5. **QA fails.** If the build exits 1 or you see a problem QA can't (Makey mirrored or touching letters, the logo cropped or overlapped, a type role broken, weak hierarchy), stop. Report it with the file's path and propose a change to `content/tracks.mjs` or `src/compose.mjs`. Never hand over a failing render as finished.
6. **Nothing is published.** This workflow makes artwork only. Captions and scheduling go through `instagram-scheduling` and `social-scheduling`, with the user's approval.

## Arguments

| Typed | Becomes |
|---|---|
| a track id, or `all` | The first positional argument. Track ids: `makey-says-hi`, `show-your-work`, `make-some-noise`, `problem-first` |
| a form, or `all` | The second positional argument: `carousel`, `story`, `poster`, `banner` |
| nothing | `all all` (every track, every form) |
| one of the two only | The other is `all` |
| `frames` | `--frames` (the story's three key frames). Needs the story form in the request (`story` or `all`) |
| `video` | `--video` (the story's 8-second loop). Gate 4 |
| `critic` | After the build, a critic round (step 4). Needs all four forms rendered for every track |

## Before you start

Read-only checks; set up only what is missing (README § Make the examples):
- `workflows/motion-posters/vendor/poster-studio/src/treatment.js` exists. Else run `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- `workflows/motion-posters/build/stage.js` exists (the 3D stage). Else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" install` and `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run build:stage`.
- `node_modules` exists in `workflows/make-with-makey-pre-event/`. Else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-pre-event" install`.
- `ffmpeg` is on the PATH (for `--video`); Google Chrome is installed at the standard place, or the machine config's `chrome` names it ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).
- Read `TRACKS.md` for the tracks you are building and the `status` of each in `content/tracks.mjs`.

## Steps

1. **Edit** `content/tracks.mjs` or `content/facts.json` only when asked. Gates 1 and 2.
2. **Build:**
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-pre-event/src/build.mjs" <track|all> <form|all> [--frames] [--video]
   ```
   It writes to `make-with-makey-pre-event/` under the machine config's output root unless `MFK_OUT` is set (a relative `MFK_OUT` resolves against the repo root), prints `→ <file>` for each output and `QA <piece>: <problem>` for each failure, rewrites `qa.json` and the review page `index.html`, and exits 1 if any piece failed. It stops before rendering (exit 1 or 2 with a message) if a piece names a fact that isn't in `facts.json`, a track or form is unknown, the Studio or the 3D stage is missing, or a machine-config value is wrong.

   Run the command exactly as written: no pipe, no redirect, nothing chained before or after it. Its output is short. Your shell tool reports a non-zero exit code; if it reports none, the code was 0. Write the code down: 0 means every piece passed QA, 1 means a QA failure or a stopped build (gate 5), anything else is an error to report.

   With `MFK_OUT` set, the 3D stills cache goes into `<MFK_OUT>/_cache/` too (one `.png` and one `.png.json` per still), so a run folder holds the renders, `qa.json`, `index.html` and `_cache/`.
3. **Look at every render yourself** (Read each PNG at full size; `qa.json` has the build's own checks, and `index.html` is for the user, so you needn't open it). On every piece: nothing but MAKE WITH MAKEY and COMING SOON in Studio Sans; the headline the first thing you read; Makey whole, not mirrored, clear of letters; the logo intact and clear; no dates or held facts. Where they appear (in a carousel, the callout is on slide 1 and the sign-off on slide 5; the story, poster and banner carry both): MAKE WITH MAKEY in Studio Sans, and ഉടൻ വരുന്നു beside COMING SOON at the same height. Gate 5.
4. **Critic round** (only with `critic`, or when the user asks to iterate on the design): run
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey-pre-event/src/critic.mjs" r<n>
   ```
   then give each track's board (`critique/r<n>/<track>.png`) and `critique/r<n>/prompt.md` to its own fresh sub-agent, with nothing else (no code, no copy file, no earlier critique). Save each answer as `critique/r<n>/<track>.md`. Apply the fixes that keep the track on-brand and distinct, list the ones you decline with the reason, re-render, and stop at 9/10 for every track or after two rounds (README § The loop).
5. **Report.**

## Report

- What was built: tracks, forms, flags, and each track's direction and status.
- The absolute path of every render and of `index.html`, and which ones you looked at.
- QA: the build's result and anything you saw that QA didn't.
- The build's exit code.
- Copy: on a build-only request nothing changes, so say "no copy changed"; after an edit, list each on-screen line you changed, before and after. Either way, the facts each piece carries with their pages (the review page lists them). Lines already in `content/tracks.mjs` that wait for the user's approval (README § Decisions waiting for the user) need no new yes to be built; name them in the report.
- With a critic round: each track's score and the fixes taken and declined.

## Don't

- Don't set any word but MAKE WITH MAKEY and COMING SOON in Studio Sans.
- Don't hand-edit a render or the review page; change `content/` or `src/` and rebuild.
- Don't add dates, challenge names, rewards, prizes, partners, venues or links that aren't released.
- Don't use photographs, or present a 3D object as a real build.
- Don't recolour, crop, overlap or rebuild the logo, and don't mirror Makey.
- Don't change the Poster Studio submodule, the motion posters' stage or the teaser workflow `make-with-makey` to fix a piece here.
