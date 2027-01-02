# Live-action stories

Turns a piece of **live-action footage** (a maker or organiser talking to camera) into a Maker Faire Kochi story: 1080×1920, 30 fps, with sound. Each story has up to four parts:

1. **Opener:** a question or headline in the [Poster Studio](https://github.com/niyamax/maker-faire-kochi-poster-studio)'s letters (Studio Sans, air mode), white on brand red `#EA002A`, filling the frame. The rows squash up one after another, with a pop as each one lands. After 3 s it wipes up, uncovering the footage.
2. **Footage:** played as shot, full length, with its own sound and a whoosh on the wipe. One **subtitle card** per spoken phrase:
   - red **Anton** (the General headline face) on a white rounded plate, set as live text, **at most two rows**, 70 px, capitals 60 px tall (down to 56 px before a card splits; a card kept whole with `subtitleSplit: false` sets smaller instead). Anton is proportional, so rows wrap by its advance widths, measured from the font at build time. `subtitleFace: "plex"` sets IBM Plex Mono Medium instead (64 → 50 px); `"studio"` brings back the earlier Studio Sans cards (60 → 48 px);
   - a new card at every voice break, and also wherever a phrase won't fit in two rows (**the two-row rule**: the card splits between words, at the quietest moment near where the words divide, each piece on screen at least 0.6 s; "MAKER FAIRE" never splits);
   - tilted a little in 3D, alternating left and right; the whole plate tilts, never the letters;
   - its bottom edge on the bottom line of the 80% title-safe box.
3. **Moments** (optional): a photo cutout, a 3D object, the year or the logo on a stressed word, timed to the speech, with a flash, sweep or plate transition. They sit over the footage and under the subtitles. The footage keeps its framing: no punch-ins, jump cuts or push-ins (tried and rejected, 2026-11-04).
4. **End card:** the last 2.6 s of a General-look motion poster (Makey waving under the event date from `content/event.json`, 5-6 / FEBRUARY / 2027, long lockup, labels, MAKER FAIRE KOCHI · 5–6 FEB 2027 in the footer), with its topic label re-set for this story and a pop as Makey appears.

This is **not** the motion-posters workflow. That one builds stories from carousel copy and 3D; this one starts from footage. They share the Poster Studio letters, the end card and the motion language ([`design-system/motion.md`](../../design-system/motion.md)). Read the repo-root `AGENTS.md` first, then `design-system/3d/STANDARD.md` for anything 3D.

The project is assembled and rendered with [HyperFrames](https://hyperframes.heygen.com), pinned to `hyperframes@0.8.229` in `src/build.mjs`. The first live-action story is **What is Maker Faire?** (`content/what-is-maker-faire.json`, Kurian, C0002).

This is the former `live-action-v2`. Version 1, without moments, was retired on 2026-12-28 (user); its stories build here unchanged, and its code is in git history. There is no carousel mode: a talking clip of a maker that should also be a carousel goes through [builder-inside](../builder-inside/README.md#carousel).

## Setup

```bash
git submodule update --init          # the Poster Studio (workflows/motion-posters/vendor/poster-studio)
(cd ../../design-system && npm install && npm run build)   # build/ds3d.js: the 3D standard, models, beam kit
npm install                          # here: qrcode, jsqr, playwright-core; rendering uses your Google Chrome and ffmpeg
```

You also need:
- Google Chrome and `ffmpeg`;
- a General-look motion poster story for the General end card, rendered since the dates were confirmed (2027-01-01) so it ends on the date (any `story.mp4` of `workflows/motion-posters`, `--look=general`), named in `end.from`;
- the SFX library (the machine config's `sfxDir`, [§ Machine config](../README.md#machine-config)); clips and `end.from` are named relative to its `inputDirs`;
- for photo cutouts, **macOS 14+ with `swiftc`** (Xcode command-line tools). Cutouts use Vision's subject lift, which works on objects; `hyperframes remove-background` only mattes people.

## Steps

### 1. Find the phrase breaks

```bash
node src/breaks.mjs "<clip>" --whisper          # one proposed card per phrase, with what was said in it
```

- `breaks.mjs` measures the voice breaks from the audio. Workshop footage never falls silent, so the threshold sits between the clip's own noise floor and its speech level. Phrases over 2.6 s split at their deepest dip. `--json` prints the cards as spec entries.
- **`--whisper` gives the words as spoken, in Manglish.** It cuts each card out and transcribes it alone with whisper.cpp `large-v3` in **English mode with a Manglish example prompt**. That romanises Kurian's Malayalam/English mix as he says it: "Super Fab Lab aanenkil, / Inger space aanenkil, allam actually Kochiyiil aana." Clean it by hand (names, doubled consonants: "Tinker", "ellam", "Kochiyil") and confirm with the person who knows the footage.
  - Needs `whisper-cli` (Homebrew `whisper-cpp`) and the large-v3 model (downloaded by `npx hyperframes transcribe … --model large-v3`), at the machine config's `whisperModel` ([§ Machine config](../README.md#machine-config)).
  - What doesn't work: Malayalam mode (`-l ml`, any model) returns an **English translation**. Hindi mode returns phonetic Devanagari (usable, but worse). A whole-clip run loses the card alignment. Parakeet doesn't cover Malayalam.
- A very short card at the end of a phrase (under ~0.5 s) often comes back garbled: fold it into the card before.

### 2. Write the spec: `content/<slug>.json`

| Key | What |
|---|---|
| `title`, `status` | The story's name; its approval state (who approved the wording and when; outstanding reviews) |
| `opener.settings` | Optional: the Poster Studio's treatment settings for this headline (`pressure`, `contrast`, `style`, `variation`). Lower `pressure` thins heavy letters (a W that fills in) |
| `subtitleFace` | Optional: `anton` (default), `plex` (IBM Plex Mono Medium) or `studio` (Studio Sans, drawn by the Poster Studio) |
| `clips[].frame` | Optional: `{ width, height, x, y }` zooms and places that clip to frame the speaker: the video's box in px (object-fit cover) and its top-left offset, as Studio's resize/move writes them. It must cover the 1080×1920 frame. Carry a Studio framing edit back here, or the next build loses it. A single `footage` takes `footage.frame` |
| `subtitleLanguage` | Optional: `spoken` (default) sets each card's `say`; `en` sets each card's `en` line instead, an English subtitle (the build stops if a card has none). The spoken words stay in the spec and in SUBTITLES.md's Spoken column (`src/subtitle-language.mjs`) |
| `subtitleRows` | Optional: the two-row rule's row limit (default 2; 0 turns it off) |
| `opener.text` | The headline, one row per `\n`, uppercase. Studio Sans sets A–Z, 0–9 and `. , ’ ?` |
| `opener.seconds` | How long the opener holds before it has wiped away (default 3); `loop`: the letters' loop period (default 4) |
| `clips[]` | `{ src, subtitles[] }` per clip, played back to back with a hard cut (sound faded 0.06 s each side of the cut). `src` is relative to the machine config's `inputDirs`; footage stays out of git. A single clip can also be written as `footage.src` + top-level `subtitles` |
| `subtitles[]` | `{ start, end, say, en, means }`: times are **seconds into that clip**; `say` is what the speaker says (uppercase; `/` forces a line break); `en` is the English subtitle, shown with `subtitleLanguage: "en"` (uppercase, `/` as in `say`); `means` is the English meaning, for reviewers |
| `end` (poster) | `{ kind: "poster", from, label }`: the last 2.6 s of a General story (`from`), its topic label re-set to `label` |
| `end` (cta) | `{ kind: "cta", ground: "paper", seconds: 6, label, qr: [{ url, caption }, …] }`: the end beat rendered on its own ground by `src/end-card.mjs` (Makey pops up and waves; the footer's lockup and labels as on the posters, `label` above the sign-off line), with one or two QR codes in the lettering's place. The footer's sign-off line is the event's date, `signoff({ short: true })` from `content/event.mjs` (MAKER FAIRE KOCHI · 5–6 FEB 2027), where MAKER FAIRE KOCHI · COMING SOON stood until 2027-01-02. The General end card (`end.from`) is a rendered motion poster: render the new one (its end card now sets the event date) and point `end.from` at it before building a new story. Grounds: `paper red cyan yellow blue`, from `design-system/color-motion.md`; captions take the ground's letter colour, their titles its accent; on light grounds the white QR plates get an ink hairline edge. **Use paper** (the blue ground was tried and rejected) |
| `end` (none) | `{ kind: "none" }`: no end card. For a finished reel that already closes on a card of its own and only needs captions (leave `opener` out too) |

The subtitles say **what the speaker says**: Manglish where they speak Malayalam, English where they speak English. Malayalam grammar with English maker words kept in English; "Maker Faire" and "Maker Faire Kochi" always English. Get the wording from the person who knows the footage. A card wraps automatically; use `/` where a name would split (`MAKER / FAIRE`) or a word would be left alone on the last line.

**English subtitles** (`subtitleLanguage: "en"`, *Why Kochi?* since 2026-11-05): each card's `en` translates that card, so it keeps the card's timing and the moments stay on their words (the stressed word, such as CONNECTIVITY or THE BIGGEST MAKER FAIRE, stays on its card even where English would reorder the sentence). Read the cards in sequence: together they should make plain English sentences. The user approves the English wording, as with any copy; record it in `status`.

For the moments' timing you also want word times: `whisper-cli … --max-len 1` gives one row per word; English words ("connectivity", "2027", "Maker Faire") come through with usable times.

### Moments and transitions: the spec

| Key | What |
|---|---|
| `transitions.between` | Between clips: `"flash"` (default: brand red builds, white peaks on the cut, both clear; whoosh-cinematic swelling to the cut) or `"sweep"` (a red panel) |
| `transitions.end` | Into the end card: `"plate"` (the screen shrinks into a tilted plate, white edge and ink hairline, and flies out left, clear of the footer lockup; the end card starts 0.43 s before the footage ends), `"sweep"` or `"cut"` (default). `end.transition` in an older spec is still read |
| `opener` | Leave it out and the story starts on the footage, with no Studio callout (2026-12-17) |
| `end` (video) | `{ kind: "video", from }`: a finished end card played whole with its own sound, such as a makey-animations CTA card (`output/makey-animations/<slug>/<slug>.mp4`). Added 2026-12-17 (draft) |
| footage | Footage that isn't H.264 at ≤1920 px and ≤30 fps (a phone's 4K HEVC at 60 fps) is converted once into the cache, covering 1080×1920 at 30 fps |
| `moments[]` | `{ kind, clip, at, dur, says, why, … }`. `clip` (default 1), `at` and `dur` are seconds into that clip, like subtitles; `at` is when the layer starts (the entrance lands ~0.2–0.6 s later). `says`: the card it illustrates; `why`: the reason, for reviewers |

### Moments

Give a moment **only to a stressed word** that a picture makes clearer: a place, the year, the event's name, what people are asked to bring. Every moment is a different treatment, and the video stays readable. "Throwing in random stuff is not good" (the user, 2026-11-04): fab-lab cogs and a circuit board on a list of places were removed.

| Kind | Keys | What it does |
|---|---|---|
| `cutouts` | `items: [{ photo, x, y, width, from: "left"\|"right", tilt }]` | Photo stickers from `content/photos.json`. They are cut out with Vision and given a white edge (12 px) and an ink hairline (3 px). They arrive together from their own sides (expo.out), hold, and leave back the way they came, never across the face. A short whoosh in and out |
| `objects` | `items: [{ model, x, y, size, from }]` | design-system 3D on a transparent ground: a manifest model (`desk-fan`: blades spin, `robot-arm`: works its joints, others sway) or a beam-kit assembly (`beam-gesture`: the blue beam opens its joint, an open invitation). They swing in on arcs from the lower corners, staggered. **Never on a plate or card** (rejected) |
| `year` | `text, color, x, y, width` | The year in 3D: CC0 digits (0, 1, 2, 6) in a palette colour (`red` default: the neutral digits blended into the wall). A 7, which has no CC0 model, is built from straight beams: its blue diagonal swings down on its pin and lands with a click. Any other missing digit stops the build. The digits rise in on a V |
| `logo` | `lockup, x, y, width` | The official lockup (`brand/logo/official/MF_Kochi_Logo_<lockup>.png`, default `border` on footage), intact, never recoloured, cropped or covered. It pops in small and grows ("the biggest"), with no sound: the pop + sparkle and then the low bass swell were rejected |
| `poster` | `image, x, y, width, tilt, alt` | One of our finished posters (e.g. a Make with Makey session cover), intact, with the sticker's white edge and ink hairline. `image` is named like `end.from` (`output/…` or relative to `inputDirs`). It pops up tilted on the session's name, holds through the line, and drops away. A pop in, a short whoosh out. Added 2026-12-17 (draft) |

Placement:
- Keep moments out of the face and off the subtitle plates.
- Check snapshots across the moment, because speakers move: Kurian shifts ~200 px within a clip.
- The space above the head and beside it at shoulder height is usually free.

### Photos (`content/photos.json`)

- **Licences:** free licences only, public domain or CC0 first. Record `url` (the original file), `page`, `author`, `licence` and the `sha256` of the original.
- **Cutout settings (`cutout`):** `liftWidth` scales the photo before the lift; `trimRight` crops stray bits such as a signal post; `width` is the sticker's px; plus `edge` and `ink`.
- **Cache:** the build downloads each photo into `output/live-action/_cache/` (`MFK_CACHE`), refuses a hash mismatch, and keeps the processed sticker.
- **What photos are for:** they illustrate context (connectivity: a metro, a train). They are never evidence of the event or its participants.

### 3. Build, review, render

```bash
node src/build.mjs <slug>             # → output/live-action/<slug>/ : the HyperFrames project, SUBTITLES.md, CREDITS.md; runs check
cd ../../output/live-action/<slug> && npx --yes hyperframes@0.8.229 preview   # review in Studio
node src/build.mjs <slug> --render    # → output/live-action/<slug>/<slug>.mp4
```

- `MFK_OUT=<dir>` builds somewhere else.
- The build regenerates the whole project from the spec. **Change the spec and rebuild; don't hand-edit the generated HTML.** Edits made in Studio are lost on the next build, so carry them back into the spec or into `src/build.mjs`.

## Timeline

| Reel time | What | Sound |
|---|---|---|
| 0 → `seconds` | Opener; rows land at 0.16 s intervals | A pop per row (volumes 0.5 / 0.38 / 0.42 / 0.55) |
| `seconds` − 0.4 | Opener wipes up (0.4 s, power3.in); footage already playing beneath | Whoosh, peak on the wipe's middle |
| footage | Footage (0.25 s audio fade-in) + subtitle cards | The footage's own sound |
| between clips | `flash` (default): red builds, white peaks on the cut, both clear. `sweep`: a red panel sweeps up through the frame (0.5 s) and hides the hard cut at its midpoint; sound faded 0.06 s each side | A whoosh, peak on the cut (the library has one whoosh take, so it's the opener's at a lower level) |
| end (poster) | 2.6 s end card, hard cut | A pop as Makey appears |
| end (cta) | 6 s (default): Makey pops (0.05 s) and waves; the QR plates pop in at 0.9 s | A pop on Makey, another on the plates |

Subtitle timing: a card opens 0.05 s before its phrase and pops up (flip from 78° to its tilt, 0.42 s, back.out). It holds across a pause shorter than 0.5 s, so the plate never blinks between phrases; otherwise it stays 0.3 s after the last word. Each sound effect starts so its peak lands one frame after the picture (pop peaks 0.12 s in, whoosh 0.16 s in).

## Rules

- **Copy:** subtitles are the speaker's own words (copy rule in `design-system/copy.md`). The **Manglish needs a fluent speaker's review before release** (AGENTS.md). Record who approved the wording in `status`. The usual content rules hold: the event's date and venue come only from `content/event.json` (the end cards set them; never typed into a spec), no other fact is invented; what the speaker says is subtitled as said.
- **Layout:** subtitles never cover the speaker's face. Check snapshots across the clip; if a speaker stands lower in frame, the safe-line placement may need a per-story override.
- **Logo:** the end card's lockup is never recoloured, cropped or covered. The label patch covers only the topic label's box.
- **QR codes** (cta): error correction Q, the 4-module quiet zone kept, ink modules on a white plate, never recoloured. Before release, check every URL loads (a 404 behind a printed code is dead) and decode both codes from a rendered frame (`jsqr`; the build's QR plates sit at x 45–515 and 565–1035, y 940–1400). The interest form is `https://makerfaire.in/interestform` (`/intrestform` is a 404).
- **Output out of git:** `output/` is git-ignored; footage and rendered stories never go into the repo (it is public).
- **Credits:** Poster Studio code MIT (Studio Sans included), fonts OFL (`workflows/motion-posters/vendor/poster-studio/licenses/`). SFX: Pixabay licence (media-use `CREDITS.md`). IBM Plex Mono: OFL (`guidelines/`).
- **3D** meets `design-system/3d/STANDARD.md`: opaque faces, ink hairlines, CC0 or the beam kit. Use colour only with a purpose: the year in red; the beam kit's one accent blue.
- **The year in 3D** illustrates a word the subtitle already carries in full. Use it only where the speaker stresses the year (`design-system/copy.md` rejects fragment lettering as a substitute for the sentence).
- **Each build writes `CREDITS.md`** with every photo's source and licence. Keep it with the video.

## Directions

| Direction | Status |
|---|---|
| Studio Sans opener (white on red) → footage with tilted red-on-white Studio Sans subtitle cards → General COMING SOON end card | **Selected** (2026-11-02), first story *What is Maker Faire?* (Kurian). Subtitle face superseded 2026-11-03 (next row) |
| Subtitle cards in IBM Plex Mono Medium, the brand's caption face, instead of Studio Sans; opener, plates, tilt and timing unchanged | **Rejected** (2026-11-03): "the text doesnt look good" |
| Subtitle cards in Anton, the General headline face, capitals as tall as the Studio Sans cards | **Selected** (2026-11-03), all three stories |
| Footage zoomed to frame the speaker: the user framed C0007 in Studio (1.38×); the other clips are matched to it by face size and position (macOS Vision face detection, median of 7 frames): C0002 1.59×, C0003 1.36×, C0004 1.44× | **Selected** (2026-11-03) |
| Red sweep with whoosh on the cut to the CTA end card (`end.transition: "sweep"`) | **Selected** (2026-11-03), *Call for Volunteers* |
| Two clips back to back with a red sweep between them, ending on a paper CTA card: Makey and the footer as on the posters, two QR codes (interest form, Telegram) in place of COMING SOON, 6 s | **Selected** (2026-11-02), *Why Kochi?* (Kurian, C0003 + C0004) |
| One clip ending on the paper CTA card with the volunteer form and Telegram QR codes; opener CALL FOR / VOLUNTEERS | **Draft** (2026-11-02), *Call for Volunteers* (Kurian, C0007). Wording awaits approval. C0006 (take part / support the initiative) is held as a spare: it largely repeats C0004 in *Why Kochi?* |
| The CTA end card on blue `#2B19D9` | **Rejected** (2026-11-02): "blue is not working at all" |
| Cards broken only at voice breaks (up to 4 rows) | **Superseded** (2026-11-02) by the two-row rule: some cards were "very big chunks of text on one go". A raw 34-character limit was tried first and split too much |
| Opener at the studio defaults for every headline | **Adjusted** (2026-11-02): in WHY KOCHI? the W filled in and read as a U; a spec can pass the studio's own settings (`opener.settings`, here pressure 0, contrast 0, style original) |
| Subtitle letters squashed row by row to fake a 3D tilt | **Rejected** (2026-11-02): the flattened lower rows were hard to read. The plate tilts instead |
| Moments as a spec: photo cutouts, design-system 3D, the year, the logo; flash between clips; plate exit | **Selected** (2026-11-04). *Why Kochi?* reproduces the hand-built trial (`output/live-action/why-kochi-cuts`) |
| Jump cuts, punch-out to wide, slow push-in (reference: "Kurian on MAKER FEST") | **Rejected** (2026-11-04): "changing zoom here and there wasn't good". Framing stays locked |
| Kochi Metro + train cutouts, one after the other | **Superseded** (2026-11-04): both arrive together on "connectivity" and leave after ~3 s |
| Speaker matte, so the train passes behind the head | **Removed by the user** in Studio (2026-11-04). Exits now go back out their own side |
| CC0 robot arm on a white plate | **Rejected** (2026-11-04): "it has white bg". 3D goes on a transparent ground |
| Cogs + circuit board on "Super Fab Lab / Tinker Space" | **Rejected** (2026-11-04): "throwing in random stuff is not good" |
| 2027 digits in neutral (paper/wood) | **Rejected** (2026-11-04): blended with the background. Now brand red |
| Pop + sparkle on the logo | **Rejected** (2026-11-04). Now one low bass swell |
| Low bass swell under the logo | **Rejected** (2026-11-05): "remove the sfx on makerfairekochi logo showing". The logo is silent |
| *What is Maker Faire?* with moments: English cards; logo on "MAKER FAIRE.", red 3D 2027 on "NEXT YEAR 2027", robot arm + desk fan on "BUILD"; General COMING SOON poster end card, hard cut | **Selected** (2026-11-05): approved by the user in Studio and exported |
| *Call for Volunteers*: logo on "THE BIGGEST MAKER FAIRE", beam gesture on "VOLUNTEER CHEYYAAN", red sweep into the end card | **Draft** (2026-11-04), chosen by the user; awaits review in Studio |

## Credits

- Photos: per story, in its `CREDITS.md` (from `content/photos.json`).
- 3D: Kenney CC0 models via `design-system/3d/manifest.json`; the beam kit is ours.
- SFX: media-use library, Pixabay licence (its `CREDITS.md`).
- Poster Studio code MIT (Studio Sans included); fonts OFL.
