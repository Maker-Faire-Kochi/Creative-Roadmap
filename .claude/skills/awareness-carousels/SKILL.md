---
name: awareness-carousels
description: "Renders the Maker Faire Kochi awareness carousels (19 topics, five designs, post and story PNGs) in English or Manglish in the General or Make Some Noise look, then builds the review gallery and runs layout QA. Use when the user asks to render, re-render, package or QA carousel slides, to add or change a topic's slide copy, or to produce the Manglish edition or its copy deck."
argument-hint: "[general|noise] [ml] [topic/design prefixes, e.g. 05- E-] [package]"
disable-model-invocation: true
---
# Awareness carousels

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook, the reference for every detail: [workflows/awareness-carousels/README.md](../../../workflows/awareness-carousels/README.md). `AGENTS.md` wins if anything here disagrees.

Below, `<out>` is the output folder: `${CLAUDE_PROJECT_DIR}/output/awareness-carousels-<look>` unless `MFK_OUT` is set (a relative `MFK_OUT` resolves against the repo root).

## Stop and ask (gates)

1. **No look, no run.** If the request names neither `general` nor `noise`, ask which one. Never pick one: the look also picks the output folder. Every command in this skill carries `--look=`, including `ml-docs.mjs` and `package.mjs`; without it they write into `output/awareness-carousels/`.
2. **Never render into `output/awareness-carousels/`.** That is the earlier Open Workshop set, already scheduled.
3. **Scheduled artwork.** Before writing into `<out>` (or the Studio track's folder), check whether it is scheduled: `<out>/scheduling/schedule.json` exists, or the folder appears in a `source` of `workflows/instagram-scheduling/plans/*.json` or `workflows/social-scheduling/plans/*.json` (`grep -rn`). If it is, render to a scratch `MFK_OUT` under `output/`, `cmp` the PNGs against the scheduled ones, show the user what differs, and ask before writing the real folder. README § Don't.
4. **Copy changes.** Show every edit to `content/topics.mjs` or `content/topics-ml.mjs` as before → after per slide, and get the user's yes before the full render. That includes copy fixes for QA. Don't touch `content/captions.md` unless asked: it is the approved caption source for scheduling.
5. **Manglish.** After any `--lang=ml` change, run `ml-docs.mjs` and tell the user that a fluent speaker must review `<out>/ml/copy-deck.md` before anything is published. Never record or imply that review yourself.
6. **Full run.** With no prefixes, a run renders 19 topics × 5 designs × 2 formats. If the user didn't ask for all topics, confirm before starting one, except as the closing full render that QA needs (step 3 below).

## Arguments

| Typed | Becomes |
|---|---|
| `general` or `noise` | `--look=general` or `--look=noise`. Required: if missing, ask (gate 1). Say which direction the run uses: General, or Loud Design / Make Some Noise |
| `ml` | `--lang=ml` (Manglish; output under `<out>/ml/`, QA in `qa-report-ml.json`) |
| prefixes, e.g. `05-` `E-` | Passed through. A prefix matches a topic key or a design (`A-assembly` … `E-signage`), and several prefixes are **or-ed**: `05- E-` renders all five designs of topic 05 *and* design E of every topic |
| `package` | After the render, run `package.mjs` (gallery, overview sheets, cover sheet). Add `--partial` unless all 19 topics are rendered in `<out>` |
| `studio red` / `studio white` | The exploratory Studio track (`studio.mjs`), Manglish only. Add `--plain` only when the user asks for type without illustrations |
| `no-logo`, `review` | `--no-logo`, `--review` (review renders go to `<out>/_logo-review/` and write no QA report) |
| nothing | Ask what to render. Don't start a full run |

## Before you start

- `ls "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels/node_modules"`. If it is missing: `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels" install`.
- Google Chrome must be installed at the standard place, or the machine config's `chrome` must name it ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).
- Studio track only: `workflows/motion-posters/vendor/poster-studio/src/scene.js` must exist (else `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`), and `workflows/motion-posters/build/stage.js` too unless `--plain` (else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" install` and `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run build:stage`).
- Read the topic's entries in `content/topics.mjs` (and `topics-ml.mjs` for `ml`) so you know what the slides say before judging them.

## Steps

1. **Edit copy (only when asked).** Follow README § Adding or changing a topic and, for Manglish, README § Manglish rules (the `--lang=ml` edition). Apply gate 4.
2. **Render** the requested topics:
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels/src/build.mjs" --look=<look> [--lang=ml] [prefixes]
   ```
   Each carousel prints `ok` or `ISSUES …`; exit code 1 means at least one issue.
3. **QA.** Read `<out>/build/qa-report.json` (or `qa-report-ml.json`). `issues` must be 0. Fix the copy, never the checks (README § QA lists the typical fixes; design E fails first). A filtered run overwrites the report with only its own renders, so after any fix, finish with one full render of the language you changed (no prefixes) and read the report again.
4. **Look at the strips** yourself (Read the images): `<out>/<topic>/<design>/_strip-post.jpg` and `_strip-story.jpg` (under `<out>/ml/` for Manglish). QA misses bad line breaks and odd accents. In the Noise look, line breaks may differ from the copy file by design.
5. **Manglish docs** (after any `ml` render):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels/src/ml-docs.mjs" --look=<look>
   ```
6. **Package** (when asked, or after a full render):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels/src/package.mjs" --look=<look> [--partial]
   ```
   It stops with an error on a bad PNG, broken link or overflow, and writes `<out>/build/package-qa.json`. `--docs-only` rebuilds only the docs.
7. **Studio track** (exploratory; README § Studio track (exploratory)):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels/src/studio.mjs" --lang=ml --track=<red|white> [prefixes] [--plain]
   ```
   Output: `output/awareness-carousels-studio/ml/<track>/`; QA in its `build/qa-report-ml-<track>.json`. Only topics 01, 02, 05 and 13 have illustrations.
8. **Scratch proof** (gate 3): prefix the render with `MFK_OUT="output/<scratch-folder>"`, then `cmp` each scratch PNG against the scheduled one and list the files that differ.

## Report

- The look and direction, the language, and the prefixes rendered.
- Absolute output paths: `<out>`, the gallery `<out>/index.html` if packaged, and `<out>/ml/copy-deck.md` if written.
- The QA result, quoted from the report file: its `issues` count, and whether that report came from a full or a filtered run. If it came from a filtered run, say it doesn't cover the whole set.
- What you looked at (which strips), and anything QA can't catch that you saw.
- What was not done, and what is still open: copy approval, the fluent-speaker review of the Manglish, caption approval before scheduling.

## Don't

- Don't hand-edit PNGs, the gallery or anything in `output/`. Change the copy and re-render.
- Don't add an event date ("COMING SOON" / `ഉടൻ വരുന്നു`), recolour or crop the logo, or use the K as a logo.
- Don't say Maker Stories is out; copy says it is coming.
- Don't weaken a QA check to make a render pass.
- Don't run the scheduling scripts from here; scheduling has its own workflow and gates.
