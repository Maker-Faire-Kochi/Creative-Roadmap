# BuilderInside reels and carousels

Turns a maker's clips into a BuilderInside × Maker Faire Kochi reel (1080×1920, 30 fps, with sound). You bring the videos and the maker's socials; the workflow transcribes, keeps the parts you choose, stitches them, cleans the voice, adds the name and socials card and live captions, and ends on a call to action.

**Look:** BuilderInside's own brand over the footage (lime, black, Plus Jakarta Sans, the viewfinder brackets; the kit is in `assets/BuilderInside/`), then Maker Faire Kochi's General red ending with Poster Studio letters. BuilderInside's colours and fonts are for BuilderInside pieces only.

**Private by design.** This repository is public. A real person's clips, spec, transcript and reel never go into git. `content/` holds only the made-up `sample` and the endings (`cta.json`). A real spec is `builder-inside/<slug>.json` inside one of the [machine config](../README.md#machine-config)'s `inputDirs`, beside the footage.

## Requirements

Node 24+, Google Chrome, `ffmpeg`, and after a fresh clone `node assets/setup.mjs` (the Poster Studio submodule, `workflows/live-action` and `workflows/make-with-makey` packages, the sound effects). Transcribing needs `whisper-cli` and `whisperModel`. The default voice cleaner needs `uv` and a Mac with Apple silicon.

## Make a reel

1. **Transcribe.** One or more clips, by path or by name relative to `inputDirs`:
   ```bash
   node workflows/builder-inside/src/transcribe.mjs <slug> <clip> [<clip> …] [--lang=en|manglish] [--prompt="names and words to expect"]
   ```
   Read `_ingest/transcript.md` and look at each clip's strip of frames. Whisper mishears names, and it can invent a line where nobody speaks.
2. **Choose the cut.** Write the spec (below) with the pieces to keep, in story order: who they are, what they made, how or why, a good last line. Aim for 20–60 seconds. Cut repeats, false starts and questions. Start a piece about 0.1 s before its first word and end it after the last one: a piece ends where a sentence ends, never while someone is still speaking, and starts on speech, not while someone gets ready. Step 4 checks every join against the sound. When the reel is about a place or a group (iLab, a makerspace), include the clip where someone properly introduces it. From a scene with no talk (a crowd, a workshop) into someone explaining, bridge with a line or a cutaway that names who comes next; don't jump into the middle of a thought.
3. **Draft the captions.** This fills in `captions` for every piece that has none:
   ```bash
   node workflows/builder-inside/src/captions.mjs <slug> [--redo]
   ```
   Then correct them in the spec by listening, and put `*stars*` round one word or phrase in a caption to make it lime. `--redo` drafts all of them again and loses the corrections.
4. **Check the plan,** which takes a few seconds: `node workflows/builder-inside/src/build.mjs <slug> --check`. Besides the spec it checks, for real footage (not the sample): every spoken piece ends in a pause after its last word and starts on speech (`src/joins.mjs`, live-action's voice breaks; each problem says the time to use instead); every card with a handle shows that profile's picture, never a frame of the footage; every profile in `socials` has a card.
5. **Build the draft** (half size, about a minute for a 15-second reel), look at the sheet, watch it and listen to it:
   ```bash
   node workflows/builder-inside/src/build.mjs <slug>
   ```
6. **Full size,** only when the user asks: the same with `--render`.

Output goes to `MFK_OUT`, else `<outputRoot>/builder-inside/<slug>/`: `<slug>-draft.mp4` (or `<slug>.mp4`), `<slug>-sheet.jpg` (a frame per caption, card and ending), `captions.srt`, `caption.md` and `qa.json`. Exit 1 means everything was written but a check failed; 2 is a usage or spec error.

## The spec

Copy `content/sample.json`. Times in `cut` and `captions` are seconds **in the clip**; times in `makers`, `facts` and `cutaways` are seconds **in the finished reel**.

| Key | |
|---|---|
| `clips` | `{ "talk": "interview/C0002.MP4" }`: a short id for each file |
| `cut[]` | `{ clip, from, to, sound?, focus?, captions? }`, in order. `focus` is 0–1: which part of a wide clip to keep, left to right (0.5) |
| `cut[].sound` | `voice` (default: 90% cleaned), `natural` (a laugh, a machine, a demo: half) or `music` (never cleaned) |
| `cut[].captions[]` | `{ from, to, say, at? }`. `at` is the start of each word, so the words appear as they are spoken. Two lines at most. `[]` means nobody speaks |
| `makers[]` | The socials card: `{ name, craft, line, at, for, photo?, focus? }`. `line` is the handle or place. `photo` is the profile picture from the maker's social profile (an image file); without one the BuilderInside B is shown. A moment of a clip, `{ clip, at, box: [x, y, size] }`, only when the user asks for it, with their words in `photoFromFootage`. `focus: [x, y]` (0–1) says which part of it to keep. One entry per person |
| `socials[]` | The profile links or @handles the user gave. Each one needs a card in `makers` |
| `cut[].join` | The user's words accepting a join that ends in speech or starts on dead air (step 4 then leaves it) |
| `cutaways[]` | `{ clip, from, at, for, volume? }`: another picture over the voice |
| `facts[]` | `{ title, text, at, for }`: a small card about a part, only when it helps and only with a source |
| `cta` | `register` (default), `make-with-makey` or `none`, from `content/cta.json` |
| `clean`, `even` | The voice cleaner: `mossformer2` (default), `afftdn`, `none`. `even: false` keeps each person's own level |
| `frame` | `false` leaves out the brackets and the logo, for a clip that already has them |
| `caption[]` | The Instagram caption, one paragraph per item. It needs no approval; the user posts it |

## The sound

`src/audio.mjs`, also used by [how-things-work](../how-things-work/README.md#the-voice). It takes the noise out, brings everyone to one level, and masters the voice to -14 LUFS with peaks under about -1.9 dBFS.

- **`mossformer2`**: MossFormer2 speech enhancement at 48 kHz (Apache-2.0; pinned commit and sha256), run on this computer through `mlx-audio`. The voice is never uploaded. Measured on real clips from two shoots: the pauses are 12–14 dB quieter against the same speech.
- **`afftdn`**: ffmpeg's filter, 3–6 dB, on any computer.
- 10% of the recording stays in so the pauses don't go dead. Music never goes through the cleaner: it wrecks music.
- The cleaned voice is kept in `<cacheRoot>/builder-inside/_cache/voices` by its hash: cleaning takes about half as long as the voice lasts, once, and gives the same result every time. Those files are people's voices: delete the folder when a job is done.

## The ending

The last frame dims, BuilderInside × Maker Faire Kochi appears with STORIES OF BUILDERS, and at 2.7 s the red card sweeps up with the call to action (8 s in all; `none` stops before the sweep, 3.6 s). A change of words goes in `content/cta.json`, with the user's yes.

## Carousel

`src/carousel.mjs` makes an Instagram carousel (1080×1350, saved 2160×2700) from the same clips and the same private spec, in the reel's look.

```bash
node workflows/builder-inside/src/carousel.mjs <slug>      # try it with: sample
```

- **Slides:** the cover (a moment of a clip, the hook, the name card from `makers`), one point a slide in the maker's own words, and the reel's call to action with its link and a QR that is decoded back.
- **Files:** `<slug>-NN.png`, `<slug>-sheet.png`, `qa.json` and, when the key has a `caption`, `caption.md`, in `MFK_OUT`, else `<outputRoot>/builder-inside/<slug>-carousel/`. Exit 1: words that don't fit or a QR that doesn't read. Exit 2: a spec error.

| Key in `carousel` | |
|---|---|
| `cover` | `{ clip, at, say, focus? }`, or `photo` (a file under `inputDirs`) in place of `clip` and `at` |
| `slides[]` | The same keys, 1 to 18 of them. `at` is the second **in the clip**; `focus: [x, y]` (0–1) is the part to keep when the picture is cropped |
| `cta` | As in the reel; the reel's own when left out |
| `maker` | Which entry of `makers` is on the cover (0) |
| `caption[]` | The Instagram caption, one paragraph per item |

One phrase per slide in `*stars*` turns lime. Take the moment from the raw clip, never from a finished reel, which already carries a logo and captions. Pick a frame where the eyes are open and the words don't cover the face.

## The caption

Hook line with one emoji; who they are, what they made and where, using only what the reel says; a question; `BuilderInside × Maker Faire Kochi`, then the link; the bracketed keywords; 3–5 hashtags from [content/hashtags.json](../../content/hashtags.json), `#MakerFaireKochi` first. A maker's handle goes in only when the user gives it.

## Record

- The look and the ending are the ones used for the December 2026 maker reels; the brackets, card and captions follow BuilderInside's own overlay template.
- Made into a workflow on 2026-12-27. Checked on the sample and on one real talking clip.
