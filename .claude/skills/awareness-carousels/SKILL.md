---
name: awareness-carousels
description: "Renders the Maker Faire Kochi awareness carousels (19 topics, post and story PNGs) in the pre-event look (Studio Sans cover callout, red-framed 3D illustration slides, CTA with the event date and the logo), in English or Manglish, then builds the review gallery and contact sheets and runs layout QA. Use when the user asks to render, re-render, package or QA carousel slides, to add or change a topic's slide copy or illustration, or to produce the Manglish edition or its copy deck."
argument-hint: "[ml] [topic prefixes, e.g. 05- 12-] [package]"
disable-model-invocation: true
---
# Awareness carousels

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook, the reference for every detail: [workflows/awareness-carousels/README.md](../../../workflows/awareness-carousels/README.md). `AGENTS.md` wins if anything here disagrees.

Below, `<out>` is the output folder: `${CLAUDE_PROJECT_DIR}/output/awareness-carousels-pre-event` unless `MFK_OUT` is set (a relative `MFK_OUT` resolves against the repo root). When you set it, put it inline on the build command (`MFK_OUT="<folder>" node …`), never as a separate `export`, so the command as run and as written down is one line.

## Stop and ask (gates)

1. **One look.** The carousels render only in the pre-event look (General direction). Designs A–E and the Make Some Noise look were retired on 2026-12-16 (README, top). If the user asks for `noise`, a design letter or the Studio track, say they are retired and ask whether the pre-event look is what they want. `general` means the pre-event look; no flag is needed.
2. **Never render into an older set:** `output/awareness-carousels/`, `output/awareness-carousels-general/` or `output/awareness-carousels-noise/`. They hold earlier sets that may be scheduled.
3. **Published artwork.** Before writing into `<out>`, check whether it holds a set that was already posted: `<out>/scheduling/schedule.json` exists (sets scheduled before the scheduling workflows were removed, 2026-12-17). If so, render to a scratch `MFK_OUT` under `output/`, `cmp` the PNGs against the posted ones, show the user what differs, and ask before writing the real folder. README § QA.
4. **Copy changes.** Show every edit to `content/topics.mjs` or `content/topics-ml.mjs` as before → after per slide, and get the user's yes before the full render. That includes copy fixes for QA. Don't touch `content/captions.md` unless asked: it is the approved caption source for scheduling.
5. **Manglish.** After any `--lang=ml` change, run `ml-docs.mjs` and tell the user that a fluent speaker must review `<out>/ml/copy-deck.md` before anything is published. Never record or imply that review yourself.
6. **Full run.** With no prefixes, a run renders all 19 topics in post and story. If the user didn't ask for all topics, confirm before starting one, except as the closing full render that QA needs (step 3 below).

## Arguments

| Typed | Becomes |
|---|---|
| `ml` | `--lang=ml` (Manglish; output under `<out>/ml/`, QA in `qa-report-ml.json`) |
| prefixes, e.g. `05-` `12-` | Passed through. A prefix matches a topic key; several prefixes are **or-ed** |
| `package` | After the render, run `package.mjs` (gallery, cover sheet, contact sheets; with `--lang=ml` for `ml`). Add `--partial` unless all 19 topics are rendered in `<out>` |
| `general`, `pre-event` | Nothing to add: the one look. Say the run uses the pre-event look, General direction |
| `noise`, a design letter (`A-` … `E-`), `studio`, `no-logo`, `review` | Retired: gate 1 |
| nothing | Ask what to render. Don't start a full run |

## Before you start

- `ls "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels/node_modules"`. If it is missing: `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels" install`.
- `workflows/motion-posters/vendor/poster-studio/src/treatment.js` must exist (else `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`), and `workflows/motion-posters/build/stage.js` too (else `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" install` and `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run build:stage`).
- Google Chrome must be installed at the standard place, or the machine config's `chrome` must name it ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).
- Read the topic's entries in `content/topics.mjs` (and `topics-ml.mjs` for `ml`) and `content/studio-assets.mjs` so you know what the slides say and show before judging them.

## Steps

1. **Edit copy or illustrations (only when asked).** Copy: README § Adding or changing a topic and, for Manglish, README § Manglish rules (the `--lang=ml` edition); apply gate 4. Illustrations: README § Illustrations (every inside slide needs one; follow the topic's motion poster storyboard if it has one).
2. **Render** the requested topics:
   ```bash
   [MFK_OUT="<folder>"] node "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels/src/build.mjs" [--lang=ml] [prefixes]
   ```
   Each topic and format prints `ok` or `ISSUES …`; exit code 1 means at least one issue.
3. **QA.** Read `<out>/build/qa-report.json` (or `qa-report-ml.json`). `issues` must be 0. Fix the copy or the still, never the checks. A filtered run overwrites the report with only its own renders, so after any fix, finish with one full render of the language you changed (no prefixes) and read the report again.
4. **Look at the slides** yourself (Read the images): the strips `<out>/<topic>/pre-event/_strip-post.jpg` and `_strip-story.jpg` (under `<out>/ml/` for Manglish), or the contact sheets after packaging. QA misses art that doesn't show its sentence and odd line breaks.
5. **Manglish docs** (after any `ml` render):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels/src/ml-docs.mjs"
   ```
6. **Package** (when asked, or after a full render):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/awareness-carousels/src/package.mjs" [--lang=ml] [--partial]
   ```
   It stops with an error on a bad PNG or a broken gallery link, and writes `<out>/build/package-qa.json` (`package-qa-ml.json`). `--docs-only` rebuilds only the docs and gallery.
7. **Scratch proof** (gate 3): prefix the render with `MFK_OUT="output/<scratch-folder>"`, then `cmp` each scratch PNG against the scheduled one and list the files that differ.

## Report

- The look (pre-event, General direction), the language, and the prefixes rendered.
- Absolute output paths: `<out>`, the gallery `<out>/index.html` and the contact sheets if packaged, and `<out>/ml/copy-deck.md` if written.
- The QA result, quoted from the report file: its `issues` count, and whether that report came from a full or a filtered run. If it came from a filtered run, say it doesn't cover the whole set.
- What you looked at, and anything QA can't catch that you saw.
- What was not done, and what is still open: copy approval, the fluent-speaker review of the Manglish.

## Don't

- Don't hand-edit PNGs, the gallery or anything in `output/`. Change the copy or the still and re-render.
- Don't add words to a slide or write an event date into one (the build sets the date from `content/event.json` on the last slide; never COMING SOON or `ഉടൻ വരുന്നു`), recolour or crop the logo, or use the K as a logo.
- Don't say Maker Stories is out; copy says it is coming.
- Don't weaken a QA check to make a render pass.
- Don't run the scheduling scripts from here; scheduling has its own workflow and gates.
