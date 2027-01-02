---
name: difference-reels
description: "Builds the \"what's the difference?\" reels, in which Makey compares two labelled pictures pair by pair in Malayalam or English with a text-to-speech or recorded voice, assembled with HyperFrames. Use when the user asks to build or preview a difference reel, compare voices in the bake-off, try a cut or a set of pairs, or render the reel. A trial format: wording and voices are not approved."
argument-hint: "[slug] [ml|en] [voice] [--pairs=a,b] [--cut=<name>] [bakeoff] [render]"
disable-model-invocation: true
---
# Difference reels (trial)

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; outside Claude Code, read it as the repo root). Runbook, the reference for every detail:
[workflows/difference-reels/README.md](../../../workflows/difference-reels/README.md). `AGENTS.md` wins if anything here disagrees. Direction: General (paper ground, Anton labels, red only for the question).

## Stop and ask (gates)

1. **Language and voice are the user's choice.** The build needs both `--lang` and `--voice`. If the request doesn't name them, ask: show `ml` or `en`, and the engines with where each sends the text (gate 2). You may mention the spec's `voices` and `voicesWhy` as what the user picked for the trial, but never choose for them.
2. **Say where the text goes before any voice runs.** `edge` sends each line to Microsoft's online voices (an unofficial endpoint) and `gtts` to Google Translate's (unofficial). `heygen` uses the user's HeyGen account and its credits: ask before every HeyGen use, and never sign in for the user. `kokoro`, `parler` and `file` run locally (kokoro and parler may download a model the first time). Lines already in the cache are not sent again.
3. **The bake-off voices about forty candidates** through Microsoft, Google, local Parler and Kokoro, and HeyGen when an id is given. Ask before running it, and always pass the slug (with none it builds `event-types`).
4. **It is a trial: the wording is not approved.** The spec's `status` says so. Wording changes need the user; the Malayalam needs a fluent speaker's review before release. Never write an approval into `status` yourself.
5. **Render only when the user's message asks for the MP4.** Otherwise stop after the build and the preview.
6. **Before release:** a reel with a text-to-speech voice must carry Instagram's AI label when the user posts it (README § [Rules](../../../workflows/difference-reels/README.md#rules)). The photos stand for event types, never for Maker Faire Kochi; their licences require credit, and how the credit is shown with a published reel is for the user to settle. Keep `CREDITS.md` with the video.

## Arguments

| Typed | Do |
|---|---|
| `<slug>` (e.g. `event-types`) | The spec `workflows/difference-reels/content/<slug>.json`. Nothing typed, or no such spec: list `content/*.json` (not `photos.json`) and ask |
| `ml` or `en` | `--lang=ml` or `--lang=en`. Missing: ask (gate 1) |
| a voice: `edge`, `edge:<voice>`, `gtts`, `parler[:<Speaker>\|<style>]`, `kokoro[:<voice>]` (English only), `heygen:<id>`, `file:<wav>` | `--voice=…`. Missing: ask (gate 1). Quote a voice with a `\|`. Pass a `file:` path absolute (it is read from the shell's working directory) |
| `--pairs=a,b` | Pass through. Default: the spec's `trial`. Pairs without pictures can't be built |
| `--cut=<name>` | Pass through: a version from `cuts` (e.g. `full`) |
| `--say-as-shown` | Pass through: voice the on-screen text instead of the `speak` spellings |
| `bakeoff` | Step 5 instead of the build (gate 3) |
| `render` | Steps 1–4, then step 6 |

## Before you start

- Dependencies, only where missing: `workflows/difference-reels/node_modules` (`npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/difference-reels" install`) and `workflows/live-action/node_modules` (`npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/live-action" install`; the end card comes from there).
- Makey's stage: if `workflows/motion-posters/build/stage.js` is missing, run `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`, then `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" install` and `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/motion-posters" run build:stage`.
- The chosen engine's tools: README § [Voices](../../../workflows/difference-reels/README.md#voices) (`uvx` for edge and gtts; the cache's Python environments for kokoro and parler; `npx hyperframes auth login` for HeyGen, done by the user).
- Google Chrome, `ffmpeg`, and the SFX library, which is not in the repo: the machine config's `sfxDir` ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).

## Steps

1. **Confirm** the slug, language, voice (and where its text goes), pairs and cut with the user, unless the request already says all of them.
2. **Build** (voices every uncached line, downloads and checks the photos, runs the HyperFrames check):
   ```bash
   [MFK_OUT="<dir>"] node "${CLAUDE_PROJECT_DIR}/workflows/difference-reels/src/build.mjs" <slug> --lang=<ml|en> --voice=<engine[:voice]> [--pairs=a,b] [--cut=<name>] [--say-as-shown]
   ```
   Output: `output/difference-reels/<slug>/<lang>-<engine>[-<cut>]/` with `SUBTITLES.md` and `CREDITS.md`. The folder is named by engine, not voice: set `MFK_OUT=<dir>` to keep two voices of one engine side by side, inline on the build command (`MFK_OUT="<dir>" node …`), never as a separate `export`. `check: FAILED` writes `check.json` and exits 1: fix the spec and rebuild rather than pass `--no-check`. A caption that won't fit stops the build: don't shorten the line yourself; ask (gate 4).
3. **Snapshots** of each pair (both pictures, the question, each swap) and the ending:
   ```bash
   cd "<output folder>" && npx --yes hyperframes@0.8.229 snapshot --at <seconds>
   ```
   Check Makey faces the right picture, the ? clears him, and captions fit the band.
4. **Preview.** Check a free port (`lsof -nP -iTCP:<port> -sTCP:LISTEN`; never 8000, 8081, 4321, 5432 or another session's port), run it in the background, and give the user `http://localhost:<port>/#project/<folder name>`. Stop here unless the MP4 was asked for.
   ```bash
   cd "<output folder>" && npx --yes hyperframes@0.8.229 preview --port <port>
   ```
5. **Bake-off** (only on request, after gate 3):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/difference-reels/src/bakeoff.mjs" <slug> [--heygen-ml=<id>] [--heygen-en=<id>]
   ```
   Give the user `output/difference-reels/_bakeoff/<slug>/index.html` to listen and pick. Rows that failed show their error (e.g. Parler without its environment).
6. **Render** (only when asked): the step 2 command with `--render` added. Writes `<slug>-<lang>-<engine>[-<cut>].mp4` in the output folder.

To check Makey's four poses on their own, `node "${CLAUDE_PROJECT_DIR}/workflows/difference-reels/src/makey.mjs"`, only when the user asks. Spec keys: README § [The spec (`content/<slug>.json`)](../../../workflows/difference-reels/README.md#the-spec-contentslugjson).

## Report

- Absolute paths: the output folder, `SUBTITLES.md`, `CREDITS.md`, the bake-off page or the MP4 when made.
- The language, engine and voice used, and which lines (if any) were sent to an outside service or charged to HeyGen.
- The check result, what the snapshots showed, and the preview URL and port (stop the server by its PID or port when the user is done).
- What was not done ("not rendered" unless asked), and that the reel is still a trial: wording awaiting the user, Malayalam awaiting a fluent speaker.

## Don't

- Don't pick a language or a voice, or switch engines after a failure, without asking.
- Don't hand-edit generated files; change the spec (`lines`, `speak`, `pairs`, `cuts`) and rebuild.
- Don't mirror Makey (the M badge would read backwards), and don't caption a photo as Kochi or as Maker Faire Kochi.
- Don't write an event date into a line yourself: the footer and the full cut's closer carry the date from `content/event.json` (owner, 2027-01-01), never COMING SOON or `ഉടൻ വരുന്നു`.
- Don't commit the cache, the bake-off, voice clips or anything from `output/`.
