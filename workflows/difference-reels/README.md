# Difference reels

A **trial** series of reels in the "what's the difference?" trend. The official Makey stands under two labelled pictures and goes through them pair by pair: "This is X.", "This is Y.", "What's the difference?", then each definition. One reel is one language, Malayalam or English, voiced line by line by a text-to-speech engine or a human recording. The output is 1080×1920, 30 fps, with sound, assembled and rendered with [HyperFrames](https://hyperframes.heygen.com), pinned to `hyperframes@0.8.229` in `src/build.mjs`.

Read the repo-root `AGENTS.md` first. Direction: **General** (paper ground, Anton labels, ink hairline plates, red only for the question).

| Reel | Spec | Status |
|---|---|---|
| *Types of events: what's the difference?* | `content/event-types.json` | **Trial (2026-11-04), not approved.** The wording is Claude's draft for the user's review; the Malayalam needs a fluent speaker's review before release (the spec's `status`) |

## The format

Each pair has up to five lines, one voice clip per line, so every cue hangs off the start of its line:

| Role | Line (English, first pair) | Picture | Makey |
|---|---|---|---|
| `introX` | "This is a seminar." | X's plate pops in on the **right**, with its label | Turns to the right |
| `introY` | "This is a workshop." | Y's plate pops in on the **left** | Turns to the left |
| `question` | "What's the difference?" | A red Anton **?** pops; it leaves before the first definition | Faces the viewer |
| `defineX` | X's definition | X swaps to its second photo halfway through the line, with a soft click | Right |
| `defineY` | Y's definition | Y swaps likewise | Left |

- **Layout:** the labels sit above the plates (Anton, ink), the caption band sits under them, Makey stands below it, and the footer holds the long lockup, the spec's `label` and MAKER FAIRE KOCHI · 5–6 FEB 2027 (IBM Plex Mono Medium; `signoff({ short: true })` from `content/event.mjs`, COMING SOON until the owner confirmed the dates, 2027-01-01). Layout v2 (user, 2026-11-04): pictures higher, footer lower, more air between pictures, caption, Makey and footer.
- **Captions:** one card per line, from just before the voice to just after it. English is Anton in capitals, Malayalam is Noto Sans Malayalam SemiBold, up to three rows each. Each line is set at the largest size that fits the band; a line that won't fit stops the build.
- **Makey:** four stills (right, left, front, wave) drawn from the motion posters' 3D stage by `src/makey.mjs`. A pose change is a hard switch with a small settle. A still is never mirrored: the M badge would read backwards.
- **Sound:** soft pops, clicks and a short whoosh under the voice (the media-use SFX library).
- **Endings:**
  - The last pair can stop early (`stopAfter`), say an `outro` line ("Comment your answers.", Makey waving) and hold its last frame for `hold` seconds. With `end.kind: "none"` the reel ends there. This is how `event-types` ends by default.
  - With an `end` card (`kind: "cta"`), the live-action end card follows: Makey waving on a brand ground with the lockup, the label and the date line, plus the `closer` line ("Maker Faire Kochi. 5–6 February 2027."), spoken and lettered under Makey (Latin in Anton, Malayalam in Baloo Chettan 2). `--cut=full` builds `event-types` this way.

## Setup

```bash
git submodule update --init                                     # workflows/motion-posters/vendor/website (Makey's moves) and vendor/poster-studio
(cd ../motion-posters && npm install && npm run build:stage)    # build/stage.js, Makey's 3D stage, if it is missing
(cd ../live-action && npm install)                              # the end card module (src/end-card.mjs) and its dependencies
npm install                                                     # here: playwright-core
```

You also need Google Chrome, `ffmpeg`, the SFX library (the machine config's `sfxDir`; Chrome's location is its `chrome`: [§ Machine config](../README.md#machine-config)), and the tools of the voice engine you use (see *Voices*).

## Build, preview, render

```bash
node src/build.mjs <slug> --lang=ml|en --voice=<engine>[:<voice>] [--pairs=a,b] [--cut=<name>] [--say-as-shown] [--no-check]
cd ../../output/difference-reels/<slug>/<lang>-<engine> && npx --yes hyperframes@0.8.229 preview --port <free port>   # review in Studio
node src/build.mjs <slug> --lang=… --voice=… --render     # only when asked → <slug>-<lang>-<engine>.mp4
```

The script's own usage line is incomplete: it leaves out `--cut`, `gtts` and `parler`. What the code accepts:

| Flag | What |
|---|---|
| `--lang=ml\|en` | **Required.** The language of the lines, the captions and the voice |
| `--voice=<engine>[:<voice>]` | **Required.** One of `edge gtts parler heygen kokoro file` (see *Voices*). Quote it when the voice has a `\|`: `--voice="edge:ml-IN-SobhanaNeural\|rate=+10%"` |
| `--pairs=a,b` | The pairs to build, in that order. Default: the spec's `trial`, otherwise every pair. A pair without pictures can't be built |
| `--cut=<name>` | A named version from `cuts`: its `end` replaces the spec's, and its `plain` pairs drop `stopAfter`, `outro` and `hold` |
| `--say-as-shown` | Voice the on-screen text, ignoring the `speak` spellings |
| `--render` | Render the MP4 after the check |
| `--no-check` | Skip the HyperFrames check |

- **Output:** `$MFK_OUT`, default `output/difference-reels/<slug>/<lang>-<engine>[-<cut>]/` (git-ignored): the HyperFrames project, `SUBTITLES.md` (every line with its timing, and the spoken text where it differs from the screen), `CREDITS.md`, and with `--render` `<slug>-<lang>-<engine>[-<cut>].mp4`. A failed check writes `check.json`. The folder is named by engine, not voice, so two voices of one engine share a folder: set `MFK_OUT` to keep both.
- **Cache:** `$MFK_CACHE`, default `output/difference-reels/_cache/`: voice clips, photos and plates, Makey's stills, and the Kokoro and Parler Python environments.
- A build regenerates the project. Change the spec and rebuild; edits made in Studio are lost on the next build.

Two more tools:

```bash
node src/bakeoff.mjs <slug> [--heygen-ml=<voice id>] [--heygen-en=<voice id>]   # → output/difference-reels/_bakeoff/<slug>/index.html
node src/makey.mjs                                                              # Makey's poses → output/difference-reels/_cache/makey/*.png
```

- **The bake-off** voices three lines (the first pair's question and first definition, and the last pair's last definition) through every candidate: the Microsoft Malayalam voices with seven tunings, four US multilingual voices reading Malayalam, Parler's three Malayalam speakers in three styles, Google Translate, six Microsoft English voices, two Kokoro voices, and HeyGen when an id is given. Malayalam is voiced in both spellings (on-screen and `speak`) so you can hear which the engine says better. Every clip is trimmed and loudness-matched; open the page and listen. With no slug it builds `event-types`, so always name the slug. It sends the lines to Microsoft and Google (see *Voices*).
- **`makey.mjs`** draws the four poses on their own, to check them.

## The spec (`content/<slug>.json`)

| Key | What |
|---|---|
| `title`, `status` | The reel's name; its approval state (who approved what and when, outstanding reviews) |
| `label` | The footer label, and the end card's label unless `end.label` sets one |
| `lead` | Seconds before the first line (default 0.35) |
| `trial` | The pair ids built when `--pairs` isn't given |
| `pairs[]` | `{ id, x, y, lines, speak, stopAfter?, outro?, hold? }`. `x`/`y`: `{ label, pictures: [one or two photo ids] }` |
| `pairs[].lines` | `{ en: { introX, introY, question, defineX, defineY }, ml: { … } }`: the on-screen words |
| `pairs[].speak` | `{ ml: { <role>: … } }`: what the voice says instead, where it differs (the English maker words in Malayalam script) |
| `stopAfter`, `outro`, `hold` | Last pair only: stop after a role; an `outro` line `{ en, ml, speak, pose }` (pose default `wave`); hold the last frame `hold` s (default 3) |
| `end` | `{ kind: "none" }`, or `{ kind: "cta", ground, seconds, label }`: the end card (ground default `red`; `seconds` default 3.6, lengthened when the closer needs more). Without `end` the reel gets a red end card |
| `closer` | The closing line over the end card: `{ en, ml, speak: { ml }, rows: { en: [], ml: [] } }`; `rows` are the lettered lines |
| `cuts` | `{ <name>: { end, plain: [pair ids] } }`, built with `--cut=<name>` |
| `voices` | `{ <engine>: { ml, en } }`: the voice used when `--voice` names only the engine |
| `recordingLines` | For `--voice=file:`: `[{ start, end }, …]` seconds, one per line, when the pauses in the recording don't split it cleanly |

Keys ending in `Why` (`trialWhy`, `voicesWhy`, `stopWhy`) and `why` inside `end` and `cuts` record a decision, who made it and when. The build ignores them; keep them up to date.

## Voices

`src/voice.mjs` makes one clip per line and gives every clip the same treatment (silence trimmed at both ends, −16 LUFS, 48 kHz mono WAV), so engines compare fairly. Clips are cached by engine, voice, language and text: a rebuild with unchanged lines doesn't call the engine again.

| Engine | `--voice=` | Where the text goes | Needs |
|---|---|---|---|
| `edge` | `edge` or `edge:<voice>`, prosody on the name (`\|rate=-8%\|pitch=+6Hz`) | **Online:** Microsoft's neural voices through edge-tts, an unofficial endpoint | `uvx` (or `python3 -m edge_tts`) |
| `gtts` | `gtts` or `gtts:<language code>` | **Online:** Google Translate's voice through gTTS, unofficial; one voice per language | `uvx` |
| `heygen` | `heygen:<voice id>` | **Online, on the HeyGen account:** `hyperframes media-use generate --type voice`, which uses the account's credits | `npx hyperframes auth login` (the user signs in) |
| `kokoro` | `kokoro` or `kokoro:<voice>` | Local. English only | `HYPERFRAMES_PYTHON` → a Python with kokoro-onnx; `_cache/kokoro-venv` is picked up by itself |
| `parler` | `parler` or `parler:<Speaker>\|<style>` (Malayalam speakers Anjali, Anju, Harish; styles `clear`, `lively`, `calm`) | Local: AI4Bharat Indic Parler-TTS (Apache 2.0). The model is downloaded from Hugging Face on first use | `_cache/parler-venv` with parler-tts, torch and soundfile (`MFK_PARLER_PYTHON` overrides; `MFK_PARLER_DEVICE` picks the device) |
| `file` | `file:<recording.wav>` | Local: a human recording, split at its pauses into one clip per line | The path is read from the shell's working directory: pass it absolute |

With only the engine named, the voice comes from the spec's `voices`, then from the built-in defaults: edge `ml-IN-MidhunNeural` / `en-US-AndrewNeural`, gtts `ml` / `en`, parler `Harish|clear` / `Thoma|clear`, kokoro `am_adam`. HeyGen has no default. For `event-types` the spec sets edge to `ml-IN-SobhanaNeural|rate=+10%` and `en-US-AndrewNeural`.

## Photos and credits (`content/photos.json`)

- **Licences:** free licences only, CC0 or public domain first, CC BY and CC BY-SA with credit. Each entry records `title`, `alt`, `url` (the original file), `page`, `author`, `licence`, `licenceUrl`, the `sha256` of the original and a `note`. The 16 photos in the file today come from Wikimedia Commons (2026-11-04) and are all CC BY or CC BY-SA (2.0, 3.0 and 4.0); none is CC0.
- **What photos are for:** they stand for the event type, never for Maker Faire Kochi or any Kerala event, and are never captioned as Kochi.
- **The plates:** the build downloads each original into the cache once, refuses a sha256 mismatch, and shows the whole photo cropped square (`plate.focus` moves the crop) on a paper mat inside an ink hairline (`plateFor` in `../live-action/src/photos.mjs`).
- **`CREDITS.md`:** every build writes one, with each photo shown (title, page, author, licence and its link, sha256), the voice engine and voice, Makey, the logo and the SFX. Keep it with the video. All of these licences require attribution, and the plates are cropped and framed versions of the photos. How the credit is shown with a published reel is not recorded here: settle it with the user before release.

## Rules

- **Trial status.** The wording is a draft and changes need the user. The Malayalam needs a fluent speaker's review before release. Write an approval into `status` only when someone has actually given it.
- **Copy:** Malayalam grammar with the English maker words kept in English on screen (`lines.ml`), spelled in Malayalam script for the voice (`speak.ml`). "Maker Faire Kochi" stays in English. The event date comes from `content/event.json` (the footer and the full cut's closer; its Malayalam form awaits a fluent speaker's review), never COMING SOON (`ഉടൻ വരുന്നു`): the owner confirmed the dates on 2027-01-01.
- **Voice:** an English voice is a neutral US voice unless the user asks for another (`voicesWhy`). Ask before using HeyGen; say when a line goes to Microsoft or Google.
- **Render only when asked.** Build, then review in Studio.
- **AI label:** a reel narrated by a text-to-speech voice must carry Instagram's AI label when it is posted (posting is done by hand).
- **Logo:** the official long lockup in the footer and the end card's lockup, intact.
- **Output out of git:** the project, the cache, the bake-off and the MP4 all stay in `output/`.

## Directions

| Direction | Status |
|---|---|
| *Types of events*, four pairs for the trial: seminar / workshop, exhibition / hackathon, conference / meetup, tech fair / Maker Faire. Science fair / hackathon and concert / music festival stay in the spec without pictures | **Trial** (pairs chosen by the user, 2026-11-04) |
| Ending on the tech fair / Maker Faire question, then "Comment your answers." with Makey waving, held 3 s, no end card | **Trial default** (user, 2026-11-04). The definitions of that pair stay in the spec, unvoiced |
| Every pair with both definitions, then the red end card with the closing line (`--cut=full`) | **Kept as a cut** (user, 2026-11-05); the earlier default, before the ending above |
| Voices: English `en-US-AndrewNeural` (neutral US, not Indian English); Malayalam `ml-IN-SobhanaNeural` 10% faster | **Picked by the user from the bake-off** (2026-11-04, `voicesWhy`) for the trial. The reel, wording and voice, is not approved |

## Credits

- Photos: per reel, in its `CREDITS.md` (from `content/photos.json`).
- Makey: the official Make: Makey (`workflows/make-with-makey/src/makey/makeyMake.js`), drawn with the motion posters' stage.
- Indic Parler-TTS: AI4Bharat, Apache 2.0.
- SFX: media-use library, Pixabay licence (its `CREDITS.md`).
- Fonts: OFL (Anton, IBM Plex Mono, Noto Sans Malayalam, Baloo Chettan 2; `guidelines/` and `brand/fonts/`).
