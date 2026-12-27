---
name: how-things-work
description: "Builds episodes of the How things work series: a presenter shows one machine, each topic is a live Three.js illustration followed by real footage, with his voice, English Anton captions, the HOW THINGS WORK opener with the EP stamp, CTA variants, the event end card and a grid cover; and Instagram carousels of an episode's 3D machine. Use when the user asks to survey or transcribe clips for an episode, write a machine module or episode spec, build, preview, make a cover, a CTA variant or a carousel, or render and save a version. Renders only when the user asks."
argument-hint: "[slug] [ingest|transcribe <clips>] [--variant=a,b] [--cover=2.3] [render --save=<label>] | carousel <slug>"
---
# How things work

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; outside Claude Code, read it as the repo root). Runbook, the reference for every detail:
[workflows/how-things-work/README.md](../../../workflows/how-things-work/README.md). `AGENTS.md` wins if anything here disagrees. Also read `design-system/3d/STANDARD.md` and `design-system/motion.md` before touching a machine module.

## Stop and ask (gates)

1. **Render only when the user's message asks for it, and always with `--save=<label>`.** If no label was given, list `output/how-things-work/<name>/versions/` and ask (e.g. the next `vN`). A render takes about 8 minutes for a 100 s episode; use snapshots and the preview between rounds.
2. **Never lose a version the user has seen.** A render overwrites `<name>.mp4`. If that file has been shown to the user and isn't in `versions/` yet, ask for a label and save it before rendering again (`--save=<label>` without `--render` copies the existing MP4; the build still runs first).
3. **Captions are machine-transcribed.** `transcribe.mjs` output is a draft: whisper mishears names and objects. Mark each card's `sure`. A fluent speaker and the user approve the captions before release; record that in `status` only when the user says so.
4. **Draw only what he says and the research supports.** Before writing or changing a machine module, write down what is sourced and what is inferred. Labels name parts, never speeds or ratings unless a source gives them. The machine is labelled as an illustration.
5. **Each topic: illustration first, then real footage**, never back and forth within a topic. Real footage must show the machine; show him touching or pointing (4–6 s, lip-synced). Keep one explanation of each thing.
6. **The date and venue appear only on the end card** (the user's own call-out). Don't add them anywhere else, and don't change the end card's words without the user.
7. **The footage belongs to the people who filmed it.** Ask before anything is released.

## Arguments

| Typed | Do |
|---|---|
| `<slug>` (e.g. `zund-cutter`) | Build and preview `workflows/how-things-work/content/<slug>.json` |
| nothing, or a slug with no spec | List `content/*.json` with each `title`, `machine` and `status`, and ask which. Never pick one |
| `ingest <clips>` | Step 1 for those clips |
| `transcribe <clips>` | Step 2 for those clips (about 10 minutes per 5 minutes of speech) |
| `--variant=a,b` | Pass through: the spec's `variants` laid over it in order; output goes to `<slug>-a-b/` |
| `--cover=2.3` | Pass through: a still at that time as `cover.png` (with `--variant=grid` for the profile grid) |
| `carousel <slug>`, e.g. `carousel laser-cutter` | Step 9 only: slides from that episode's machine. No episode is built and no footage is needed |
| `render --save=<label>` | Step 7. `render` without a label: ask for one (gate 1) |

## Before you start

There is no `package.json` here. The episode runs on `live-action`'s modules and `design-system/build/ds3d.js`:
- Submodules: `git -C "${CLAUDE_PROJECT_DIR}" submodule status`; a leading `-` means run `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- If `workflows/live-action/node_modules` is missing: `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/live-action" install`.
- If `design-system/build/ds3d.js` is missing: `npm --prefix "${CLAUDE_PROJECT_DIR}/design-system" install`, then `npm --prefix "${CLAUDE_PROJECT_DIR}/design-system" run build`.
- The voice cleaner needs `uv` and a Mac with Apple silicon; elsewhere put `"clean": "afftdn"` in the spec's `voice` (README § [The voice](../../../workflows/how-things-work/README.md#the-voice)).
- For ingest and transcribe: `ffmpeg`, `whisper-cli` and `ggml-large-v3.bin` at the machine config's `whisperModel`.
- The SFX library is not in the repo: the machine config's `sfxDir`. The spec's `sources` name clips relative to the config's `inputDirs` ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).

## Steps

The full order (survey, transcribe, research, story, module, spec, build, render, cover and CTA, Studio edits) is README § [Make an episode](../../../workflows/how-things-work/README.md#make-an-episode). Clip paths are read from the shell's working directory, so pass them absolute.

1. **Survey** (writes `output/how-things-work/<slug>/_ingest/`: `clips.json`, strips, sheets). Look at every sheet: talking, B-roll, pointing, false starts:
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/how-things-work/src/tools/ingest.mjs" <slug> "<clip>" …
   ```
2. **Transcribe** the talking clips (writes `_ingest/transcript/transcript.md`):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/how-things-work/src/tools/transcribe.mjs" <slug> "<clip>" … [--prompt "<Manglish with the episode's words>"]
   ```
   Show the transcript as a draft (gate 3); EP 2's "tile machine" was *thayyal machine*.
3. **Research, story, module, spec.** Identify the machine from its labels in the footage; research it (`/deep-research`, report in `output/research/reports/`). Then write `src/machines/<id>.js` and `content/<slug>.json`: README § [The 3D rules](../../../workflows/how-things-work/README.md#the-3d-rules) and § [Spec keys](../../../workflows/how-things-work/README.md#spec-keys). Start from `content/zund-cutter.json`.
4. **Build** (runs the HyperFrames check; `check: FAILED` exits 1, so fix and rebuild rather than pass `--no-check`):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/how-things-work/src/build.mjs" <slug> [--variant=a,b] [--cover=2.3]
   ```
   It also removes the noise from the voice and levels it. The `voice:` line gives the levels; ask the user to listen when a cleaned voice replaces one they have heard.
   Output: `output/how-things-work/<name>/`, where `<name>` is `<slug>` or `<slug>-<variants>`; `--cover` writes `cover.png` there.
5. **Snapshots** of each topic's illustration, its real footage, the wipes and the end card:
   ```bash
   cd "${CLAUDE_PROJECT_DIR}/output/how-things-work/<name>" && npx --yes hyperframes@0.8.229 snapshot --at <seconds>
   ```
6. **Preview.** Check a free port (`lsof -nP -iTCP:<port> -sTCP:LISTEN`; never 8000, 8081, 4321, 5432 or another session's port), run it in the background, and give the user `http://localhost:<port>/#project/<name>`. Then stop unless a render was asked for.
   ```bash
   cd "${CLAUDE_PROJECT_DIR}/output/how-things-work/<name>" && npx --yes hyperframes@0.8.229 preview --port <port>
   ```
7. **Render and save** (only when asked; gates 1–2). It renders, runs the stutter check (`src/tools/frames.mjs`) and copies the MP4, the spec as built, the module and any cover into `versions/<label>/`:
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/how-things-work/src/build.mjs" <slug> [--variant=a,b] --render --save=<label>
   ```
   A `frames: FAULT` line is a stutter to fix before release (README § [Rules (from the user's reviews)](../../../workflows/how-things-work/README.md#rules-from-the-users-reviews)). To recheck a file on its own: `node "${CLAUDE_PROJECT_DIR}/workflows/how-things-work/src/tools/frames.mjs" "<video.mp4>"`.
8. **Studio edits.** If the user edited the timeline in Studio, carry the edits into the spec before the next build (README step 10).
9. **Carousel** (only when asked). An episode without a `carousel` key needs one first: README § [Carousel](../../../workflows/how-things-work/README.md#carousel); take each line from his checked captions, name it in `source`, show the words and get a yes. Build to scratch, look at every slide, then ask before building into the default folder:
   ```bash
   MFK_OUT="output/how-things-work-scratch/<slug>-carousel" node "${CLAUDE_PROJECT_DIR}/workflows/how-things-work/src/carousel.mjs" <slug> [--formats=post,story]
   ```
   Check that the machine is whole (or a deliberate close-up), the ILLUSTRATION tag shows, and the picture shows what the words say. Exit 1: fix the named slide.

## Report

- Absolute paths: the project folder, `SUBTITLES.md`, `cover.png`, and the saved version folder if rendered.
- The check result, the stutter check, and what the snapshots showed.
- The preview URL and port (stop the server by its PID or port when the user is done).
- Sourced versus inferred for anything drawn; captions still unchecked (`sure`), and the outstanding fluent-speaker and user approvals.
- What was not done ("not rendered" unless asked).

## Don't

- Don't render without `--save=<label>`, and don't overwrite an MP4 the user has seen without saving it first.
- Don't use third-party 3D models: the machines are our own geometry on the 3D standard, opaque, with ink hairlines.
- Don't use `lift` as a cue name; the camera framing uses it.
- Don't let labels overlap (the check fails) or name speeds or ratings no source gives.
- Don't commit clips, transcripts or anything from `output/`.
