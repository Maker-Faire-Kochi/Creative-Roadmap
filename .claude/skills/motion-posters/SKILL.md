---
name: motion-posters
description: "Renders the Maker Faire Kochi motion posters: one silent 12 to 18 second MP4 story per awareness topic, as post and story, in the general, noise, colour, noise-shift, weave or weave-plain look, with the wording table and QA report. Use when the user asks to render or re-render a motion poster, check a storyboard's wording, try a look or placement, or render the Makey one-off special."
argument-hint: "[look] [topic prefixes] [--place=text-top|model-top] [--hero=beams] | wording"
disable-model-invocation: true
---
# Motion posters

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook, the reference for every detail: [workflows/motion-posters/README.md](../../../workflows/motion-posters/README.md). `AGENTS.md` wins if anything here disagrees.

Every run of `render.mjs` encodes MP4s; there is no build-only mode. The wording table is the dry run.

`<out>` below is the render's folder: `${CLAUDE_PROJECT_DIR}/output/motion-posters-<look>[-<place>][-beams]` (`-<place>` only when `--place=` is passed, `-beams` only for a Weave look with `--hero=beams`), unless `MFK_OUT` is set (a relative `MFK_OUT` resolves against the repo root). Set `MFK_OUT` and `MFK_WORDING` inline on the command that writes that output (`MFK_OUT="<folder>" node …`), never as a separate `export`, so each command is one line as run and as written down.

## Stop and ask (gates)

1. **No look, no render.** If the request names no look, ask. Never pick one.
2. **Wording first.** Before rendering, produce the wording table (step 1) and read the requested topics' rows. Stop and show them to the user (slide sentence → lettering, each rewrite with its `why`) when any of these holds:
   - the table reports problems for those topics (outlined rows, exit code 1);
   - a requested topic has a rewrite (`say`) the user hasn't approved in this conversation and that isn't committed (`git -C "${CLAUDE_PROJECT_DIR}" diff -- workflows/motion-posters/content/storyboards.mjs workflows/awareness-carousels/content/topics.mjs`);
   - you changed a storyboard's wording in this session.

   Motion lettering says the slide's own complete sentence with its exact punctuation. A rewrite needs a reason and the user's yes (`design-system/copy.md`). Never write a rewrite on your own.
3. **Published posters.** Before rendering into `<out>`, check whether that folder already holds posters that were posted (a `scheduling/` folder from before the scheduling workflows were removed, 2026-12-17). If so, stop and ask; offer a scratch `MFK_OUT` under `output/`. Never re-render a posted poster in place.
4. **Exploratory looks.** Before rendering `colour`, `noise-shift`, `weave` or `weave-plain`, say that the look is exploratory (only `general` and `noise` are selected). A full run with no prefixes renders every staged topic; if the user didn't ask for all of them, confirm first.
5. **QA issues.** If `qa-report.json` shows issues for a topic you asked for (rendered or skipped, step 4), report them and propose the storyboard change. Don't silently re-render with a different look or placement.

## Arguments

| Typed | Becomes |
|---|---|
| `general`, `noise`, `colour`, `noise-shift`, `weave`, `weave-plain` | `--look=<look>`. Required (gate 1) |
| topic prefixes, e.g. `05-` `06-` | Passed through; only topics are matched |
| `--place=text-top` / `--place=model-top` | Passed through. It forces the placement and adds `-<place>` to `<out>` |
| `--hero=beams` | Weave looks only (beam-kit heroes, `<out>` gets `-beams`). With any other look it does nothing: tell the user and leave it off |
| `wording` | Step 1 only; render nothing |
| `makey-different` | The one-off special: its own wording table and render (step 3b) |
| `specimen` | `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run specimen:studio-sans` (writes `output/studio-sans-specimen.png`) |
| `ml`, a date, or new copy | There is no Manglish edition (the letters are Latin only), and the only date is the event's, which the end card takes from `content/event.json`: say so and stop |
| nothing | Ask what to render |

## Before you start

Read-only checks first; set up only what is missing (README § Setup):
- Submodules: `workflows/motion-posters/vendor/poster-studio/src/scene.js` and `vendor/website/app/three/core/kit.ts` exist. Else `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- `workflows/motion-posters/node_modules` exists. Else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" install`.
- `workflows/motion-posters/build/stage.js` exists and is newer than any change to `src/stage/`, `design-system/3d/src` or the website pin. Else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run build:stage`.
- 3D library: `node "${CLAUDE_PROJECT_DIR}/design-system/3d/fetch.mjs" --check` must pass (check only).
- `ffmpeg` and `ffprobe` are on the PATH; Google Chrome is installed at the standard place, or the machine config's `chrome` names it ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).

## Steps

1. **Wording table** (always, before a render):
   ```bash
   [MFK_WORDING="<file>"] npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run wording
   ```
   It writes `output/motion-posters-wording.html` and prints the count of rewrites and problems. Read the requested topics' sections (marked `staged` or `wording only`), then apply gate 2.
2. **Render:**
   ```bash
   [MFK_OUT="<folder>"] node "${CLAUDE_PROJECT_DIR}/workflows/motion-posters/src/render.mjs" --look=<look> [--place=<place>] [--hero=beams] [topic prefixes]
   ```
   Each format prints its length, render time and `ok` or `ISSUES …`. Exit code 1 means at least one issue.
3. **One-off special** (only when asked; README § One-off specials):
   ```bash
   npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run wording:makey-different
   npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run render:makey-different
   ```
   The first writes `output/motion-posters-wording-makey-different.html`; the second writes `output/motion-posters-general-makey-different/`. Gate 2 applies between them.
4. **QA:** read `<out>/qa-report.json` (README § QA (`qa-report.json`)). A filtered run merges its topics into the existing report, so the top-level `issues` count can include topics you didn't render. Look at the entries for your topics, and sort them into:
   - **skipped**: an entry with no `format` field. The topic failed its timeline check and nothing was rendered, e.g. `no storyboard yet`, `beat N: no stage`, `no weave.<hero> hero yet`, a rewrite without a `why`, too many rows, characters the letters can't set, a length outside 12–18 s, or a speech-bubble problem. Report these, never as passes;
   - **rendered with issues**: an entry with a `format` whose `issues` is not empty, e.g. letters leaving their band, a blank 3D stage, a bubble tail with no head, or the wrong size, frame count or duration.
5. **Look** at each rendered topic's covers, `<out>/<topic>/post.png` and `story.png` (Read the images). The cover is only the first beat. To see a later beat, grab a frame into the scratchpad with `ffmpeg -ss <seconds> -i "<out>/<topic>/story.mp4" -frames:v 1 <scratchpad>/<name>.png`.

## Report

- The look (and whether it is selected or exploratory), the placement, the hero for Weave, and the topics asked for.
- Absolute paths: `<out>`, its `index.html` gallery, and each rendered topic's `post.mp4` and `story.mp4`.
- QA for your topics, quoted from the report: rendered and clean, rendered with issues (list them), or skipped (and why).
- Which wording you showed and whether the user approved it; which frames you actually looked at.
- What is still open: wording approvals. Say plainly that nothing was posted.

## Don't

- Don't hand-edit MP4s or the gallery. Change the storyboard (`content/storyboards.mjs`), the slide copy or the library, and re-render.
- Never use the website's `machines` scene: it shows the live countdown to the event date.
- Don't present the 3D as documentation of real makers or exhibits; it is illustration. No trademarked characters, and no model outside the CC0 manifest or the beam kit.
- Don't write an event date into a beat; the end card's sign-off is the event date from `content/event.json` (`END_SAY`; COMING SOON until the owner confirmed the dates, 2027-01-01).
- Don't edit `vendor/` (pinned submodules) to make a render work.
