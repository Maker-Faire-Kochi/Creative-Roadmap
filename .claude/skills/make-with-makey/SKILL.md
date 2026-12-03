---
name: make-with-makey
description: "Builds the Make with Makey sprint teasers by driving the Poster Studio: MAKE WITH MAKEY in white on red, a Makey cut-out and a COMING SOON block, as post and story stills, plus the 8-second loop when video is asked for. Use when the user asks to build, change or re-export a Make with Makey teaser."
argument-hint: "[slug] [video]"
disable-model-invocation: true
---
# Make with Makey

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook, the reference for every detail: [workflows/make-with-makey/README.md](../../../workflows/make-with-makey/README.md). `AGENTS.md` wins if anything here disagrees.

Direction: **General**, as a Poster Studio callout (Air treatment, white on maker red). Say so in the report.

The approved files live in `${CLAUDE_PROJECT_DIR}/output/make-with-makey/`. A build without `MFK_OUT` overwrites them, and so do `npm run build` and `npm run render`. This skill therefore never uses the npm scripts, and every build goes to a scratch folder first.

## Stop and ask (gates)

1. **Scratch first, then ask.** Every build writes to a scratch `MFK_OUT` (step 2). Show the user both stills and ask before writing to `output/make-with-makey/`. That holds for a spec change and for a plain re-export alike.
2. **Video only when asked.** Add `--video` only when the user's message asks for video, the loop or an MP4.
3. **Words.** Only MAKE WITH MAKEY and COMING SOON. No dates, no challenge names (they stay unnamed until the user releases them), no venue, deadline or prize, and no body copy. If a request needs other words, stop and ask: text-heavy versions were rejected (README § Rules (from the user's reviews, 2026-11-29)).
4. **Spec changes.** Before building, show the diff to `content/<slug>.json` and get the user's yes. White on red stays (the cyan ground was rejected), and the block stays red on white. Record a new direction's `status` as exploratory until the user selects it.
5. **Visual check fails.** If the block touches the logo, Makey covers a letter, or Makey is mirrored, stop. Report it with the still's path and propose a `formats.<format>.cutout` or `makey` change. Never replace the approved files with a failing still.

## Arguments

| Typed | Becomes |
|---|---|
| a slug, e.g. `coming-soon` | The positional slug: `content/<slug>.json`, whose `slug` field must match the file name |
| no slug | List `workflows/make-with-makey/content/*.json`. If there is exactly one spec, use it and name it in the report; if there are several, ask. Always pass the slug explicitly |
| `video` | `--video` (stills plus the Studio's 8-second loops). Gate 2 |
| `headed` | `HEADED=1` (shows the Studio while it is driven; for debugging) |

`STUDIO_URL` points the build at a Studio that is already running. Set it only when the user gives one. Without it, the build serves the Studio's `dist/` itself on a port the OS picks and closes it afterwards.

## Before you start

Read-only checks; set up only what is missing (README § Make a teaser lists the commands):
- `workflows/motion-posters/vendor/poster-studio/dist/index.html` exists. Else run `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`, then `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters/vendor/poster-studio" install` and `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters/vendor/poster-studio" run build`.
- `workflows/motion-posters/build/stage.js` exists (Makey's 3D stage). Else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" install` and `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run build:stage`.
- `node_modules` exists in `design-system/` and `workflows/make-with-makey/`. Else `npm --prefix "<that folder>" install`.
- `ffmpeg` is on the PATH; Google Chrome is installed at the standard place, or the machine config's `chrome` names it ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).
- Read `content/<slug>.json`, its `status` included, and README § The format.

## Steps

1. **Edit the spec** (only when asked): `content/<slug>.json`, keys in README § The spec. Gates 3 and 4.
2. **Build to scratch:**
   ```bash
   MFK_OUT="output/make-with-makey-scratch" node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey/src/build.mjs" <slug> [--video]
   ```
   A relative `MFK_OUT` resolves against the repo root. The build prints `→ <file>` for each output. It stops with an error if the spec is missing, its `slug` doesn't match, the Studio isn't built, the 3D stage is missing, the Studio's direction differs from `studio.direction`, or no logo plate is found.
3. **Check both stills yourself** (Read the images): `output/make-with-makey-scratch/make-with-makey-<slug>-post.png` and `-story.png`.
   - The COMING SOON block sits on the logo's left edge, just above it, and clear of it.
   - Makey is clear of every letter, bottom right in the free space, and waving.
   - Makey isn't mirrored: the M badge reads the right way.
   - The logo is the official lockup, intact.
   - There are no other words.

   With `--video`, also grab a frame of each loop into the scratchpad (`ffmpeg -ss 4 -i "<mp4>" -frames:v 1 <scratchpad>/<name>.png`) and check it the same way.
4. **Gate 1.** Give the user both stills' absolute paths and what you checked, and ask whether to replace the approved files.
5. **On a yes**, build the same slug again without `MFK_OUT` (it writes `output/make-with-makey/`):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/make-with-makey/src/build.mjs" <slug> [--video]
   ```
   Then `cmp` the new stills against the scratch ones. If they differ, say so and show them.

## Report

- The slug, its `status` from the spec, the direction, and whether video was made.
- Absolute paths of the stills (and loops), scratch and, if replaced, approved; plus `_studio/<slug>.project.json` for hand adjustment in the Studio.
- The visual check, item by item, saying which images or frames you actually looked at.
- Whether the approved files were replaced, and on whose word.

## Don't

- Don't run `npm run build`, `npm run render`, or `build.mjs` without `MFK_OUT` before the user approves the scratch stills.
- Don't hand-edit the PNGs or MP4s, or paint over an export. Change the spec and rebuild.
- Don't change the Poster Studio submodule or the motion-posters stage to fix a teaser.
- Don't put COMING SOON in the Studio's supporting line (`detail` stays empty); the block says it.
- Don't recolour, crop or overlap the logo.
