---
name: builder-inside
description: "Makes BuilderInside x Maker Faire Kochi reels, and Instagram carousels of the same maker, from a maker's clips and socials: transcribes the clips, keeps the chosen parts, stitches them, removes the noise from the voice, adds the BuilderInside frame, the name and socials card and live word-by-word captions, and ends on the call to action (1080x1920, with sound). Use when the user gives videos of a maker for a BuilderInside reel, or asks to change, draft or render one, or for a BuilderInside carousel. Builds a half-size draft; renders full size only when the user asks."
argument-hint: "[slug | sample] [<clips> and the maker's socials] [render] | carousel <slug>"
---
# BuilderInside reels and carousels

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/builder-inside/README.md](../../../workflows/builder-inside/README.md). `AGENTS.md` wins if anything here disagrees.

The order is always: clips and socials, transcribe, choose the parts, stitch, socials card, live captions, call to action, draft, full size.

## Stop and ask (gates)

1. **The cut.** After transcribing, show the pieces you would keep, in order, with their words and the total length, and get a yes before building.
2. **Names and socials.** Find them yourself first: read every clip's transcript for where a person introduces themselves or is introduced (an anchor often does), and fetch every profile the user gave for its name and picture. Show each name with where it came from (clip and second, or the profile), and ask the user only for what neither gives. Never a guess presented as fact.
3. **Captions are machine-heard.** Show them all with the draft. The user, and a fluent speaker for Malayalam, checks them before release.
4. **Full size only when asked.** Add `--render` only when the user's message asks for the final file.
5. **Posting is the user's.** The Instagram caption needs no approval; it says only what the reel says.
6. **Private.** Clips, specs, transcripts and reels of real people never go into git or to an online service.

## Arguments

| Typed | Do |
|---|---|
| `sample` | Step 5 for `content/sample.json`: made-up clips, for trying the workflow. Gates 1 and 2, and the checks against a transcript and the user's words, don't apply |
| a slug with a spec | Steps 4–5 for that spec |
| clips and socials | A new reel: steps 1–5. The slug is the maker's first name in lower case, unless the user gives one |
| `render` | Step 6 |
| `carousel <slug>`, e.g. `carousel sample` | Step 7 only: slides from that maker's clips. No reel is built |
| nothing | List `sample` and the specs in `builder-inside/` under each of the config's `inputDirs`, and ask |

## What the user has corrected (don't repeat it)

From the iLab reel's five drafts (2026-12-29). Each is checked where it can be (step 4); the rest is on you.

- **All the footage first.** When the user shares a folder, take every file of every subfolder before choosing anything, then list what came from each subfolder. A subfolder is often one maker. Never say something is missing until you have checked every subfolder.
- **Profile pictures from the profiles.** A card shows the picture from the maker's social profile: fetch each profile link the user gave. Never cut a face from the footage for a card, and never ask the user for screenshots of what you can fetch. Checked: a card with a handle and no profile picture, or one cut from a clip, fails step 4.
- **A card for everyone the user named.** Every profile the user gives gets a card: put them in the spec's `socials`. Checked in step 4.
- **Names from the clips.** Gate 2: find names in the transcripts and on the profiles yourself. Don't ask the user for what is in the material.
- **Introduce the place.** When the reel is about a place or a group (iLab, Urmi), use the clip where someone properly introduces it.
- **Clean joins.** A piece ends after its sentence ends, never while the speaker is still talking, and starts on speech, never while someone gets ready. Checked in step 4 against the sound; fix each one at the time it gives.
- **No hard jumps between scenes.** From a scene with no talk (a crowd, a workshop) into someone explaining, bridge with a line or a cutaway that names who comes next.
- **Check before asking.** Run step 4 and look at the sheet yourself before you ask the user to listen to the joins.

## Before you start

Read-only checks; set up only what is missing:
- `workflows/motion-posters/vendor/poster-studio/src/treatment.js` exists, and `node_modules` exists in `workflows/live-action/` and `workflows/make-with-makey/`. Else `node "${CLAUDE_PROJECT_DIR}/assets/setup.mjs"`, which also gets the sound effects.
- For new clips: `whisper-cli`, and `whisperModel` in the machine config. For the default voice cleaner: `uv` and a Mac with Apple silicon; elsewhere set `"clean": "afftdn"` in the spec.

## Steps

1. **Transcribe** every clip, then read `_ingest/transcript.md` and look at each strip in `_ingest/strips/`:
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/builder-inside/src/transcribe.mjs" <slug> "<clip>" … [--lang=manglish] [--prompt="<names and words>"]
   ```
   Use `--lang=manglish` for Malayalam speech.
2. **Choose the cut** (README § Make a reel, step 2), then gates 1 and 2. Write the spec to `builder-inside/<slug>.json` in the first of the config's `inputDirs` (`node config/mfk.mjs get inputDirs`), copying the shape of `content/sample.json`. Never save it in the repo's `content/`.
3. **Draft the captions,** then correct them in the spec against the sound and star one word or phrase where it helps:
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/builder-inside/src/captions.mjs" <slug>
   ```
4. **Check the plan:** the build command below with `--check`. Fix what it notes: a join that ends in speech or starts on dead air (move `from` or `to` to the time it gives), a card without its profile picture or with one cut from a clip, a profile in `socials` without a card. Skip this for `sample`.
5. **Build the draft:**
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/builder-inside/src/build.mjs" <slug>
   ```
   Read `<slug>-sheet.jpg` and `qa.json`, and check:
   - no caption, card or logo covers a face, and no caption repeats words already in the footage;
   - every caption reads right and is at most two lines; the card's words are the user's;
   - no piece starts or ends inside a word or a sentence (step 4 checked the joins against the sound; still ask the user to listen to the cleaned voice);
   - the ending shows both logos whole and the right link.

   Show the draft, the captions and the Instagram caption (gate 3), and stop.
6. **Full size,** only when asked (gate 4): the same command with `--render`.
7. **Carousel,** only when asked: write the `carousel` key in the maker's spec (README § [Carousel](../../../workflows/builder-inside/README.md#carousel)) with the maker's own words from the transcript, show the words and get a yes (skip both for `sample`, whose key exists), then:
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/builder-inside/src/carousel.mjs" <slug>
   ```
   Look at every slide: eyes open, no words on a face, no logo or caption already burnt into the picture, the name as the user spelled it, the QR `ok`. Exit 1: fix the named slide.

## Report

- Absolute paths of the draft or the reel, the sheet and `caption.md`.
- The length, the pieces, the ending used, the `sound:` line and every note in `qa.json`.
- What still waits for the user: names, captions, full size.

## Don't

- Don't write what a maker didn't say, on screen or in the caption.
- Don't run `captions.mjs --redo` on corrected captions: it drops the corrections.
- Don't use BuilderInside's lime or fonts in other Maker Faire Kochi work.
- Don't change the words in `content/cta.json` without the user's yes.
