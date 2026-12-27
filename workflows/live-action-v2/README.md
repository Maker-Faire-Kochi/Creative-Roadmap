# Live-action stories v2

Everything [v1](../live-action/README.md) does, plus **moments**: a treatment on a stressed word, timed to the speech, and a choice of transitions. A story is still 1080×1920, 30 fps, with sound, built from one spec (`content/<slug>.json`) with [HyperFrames](https://hyperframes.heygen.com), pinned to `hyperframes@0.8.229`.

1. **Opener**, **subtitle cards**, **end card**: exactly as v1. v2 imports v1's modules (`../live-action/src/`: `studio-page`, `end-card`, `voice`, `browser/*`) unchanged. `src/build.mjs` is a fork of v1's `build.mjs`. Read v1's README for the opener, the subtitle rules (two-row rule, voice breaks, Anton cards), the end cards and the QR rules: they all hold here.
2. **The footage keeps its framing.** No punch-ins, jump cuts or push-ins (tried and rejected, 2026-11-04). Frame the speaker once (`clips[].frame`, from Studio) and leave it.
3. **Moments** sit over the footage, under the subtitles, inside a "screen" that also holds the footage and the subtitles, so the plate exit can shrink all of it.

Read the repo-root `AGENTS.md` first, then `design-system/3d/STANDARD.md` for anything 3D.

## Setup

```bash
git submodule update --init          # the Poster Studio (workflows/motion-posters/vendor/poster-studio)
(cd ../live-action && npm install)   # v1's modules and their dependencies
(cd ../../design-system && npm install && npm run build)   # build/ds3d.js: the 3D standard, models, beam kit
npm install                          # here: qrcode, jsqr, playwright-core
```

You also need:
- Google Chrome and `ffmpeg`;
- the SFX library (as v1: the machine config's `sfxDir`, [§ Machine config](../README.md#machine-config)); clips and `end.from` are named relative to its `inputDirs`;
- for photo cutouts, **macOS 14+ with `swiftc`** (Xcode command-line tools). Cutouts use Vision's subject lift, which works on objects; `hyperframes remove-background` only mattes people.

## Steps

1. **Find the phrase breaks and the words** as v1 (`node ../live-action/src/breaks.mjs "<clip>" --whisper`). For moment timing you also want word times: `whisper-cli … --max-len 1` gives one row per word. It romanises or translates the Malayalam, but English words ("connectivity", "2027", "Maker Faire") come through with usable times.
2. **Write the spec** `content/<slug>.json`: v1's keys plus `moments` and `transitions` (below). v1's `subtitleLanguage: "en"` (English subtitles from each card's `en`) works here too; a moment's `says` still names the spoken card.
3. **Build, then review in Studio. Render only when a person asks for the MP4.**

```bash
node src/build.mjs <slug>              # → output/live-action-v2/<slug>/ (HyperFrames project, SUBTITLES.md, CREDITS.md); runs check
cd ../../output/live-action-v2/<slug> && npx --yes hyperframes@0.8.229 preview   # review in Studio
node src/build.mjs <slug> --render     # only when asked → <slug>.mp4
```

A build regenerates the project. Edits made in Studio (a moved photo, a deleted layer) are lost on the next build, so carry them back into the spec. A clip's `frame`, a moment item's `x`/`y`/`width`/`size`: these are the px values Studio shows.

## Spec: what v2 adds

| Key | What |
|---|---|
| `transitions.between` | Between clips: `"flash"` (default: brand red builds, white peaks on the cut, both clear; whoosh-cinematic swelling to the cut) or `"sweep"` (v1's red panel) |
| `transitions.end` | Into the end card: `"plate"` (the screen shrinks into a tilted plate, white edge and ink hairline, and flies out left, clear of the footer lockup; the end card starts 0.43 s before the footage ends), `"sweep"` (v1) or `"cut"` (default). v1's `end.transition` is still read |
| `opener` | Optional in v2: leave it out and the story starts on the footage, with no Studio callout (2026-12-17) |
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
- **Cache:** the build downloads each photo into `output/live-action-v2/_cache/` (`MFK_CACHE`), refuses a hash mismatch, and keeps the processed sticker.
- **What photos are for:** they illustrate context (connectivity: a metro, a train). They are never evidence of the event or its participants.

## Rules

v1's rules hold:
- the speaker's own words, with Manglish reviewed by a fluent speaker;
- no event date in our own copy;
- QR codes checked before release;
- output out of git.

Also:
- **3D** meets `design-system/3d/STANDARD.md`: opaque faces, ink hairlines, CC0 or the beam kit. Use colour only with a purpose: the year in red; the beam kit's one accent blue.
- **The year in 3D** illustrates a word the subtitle already carries in full. Use it only where the speaker stresses the year (`design-system/copy.md` rejects fragment lettering as a substitute for the sentence).
- **Each build writes `CREDITS.md`** with every photo's source and licence. Keep it with the video.

## Directions

| Direction | Status |
|---|---|
| Moments as a spec: photo cutouts, design-system 3D, the year, the logo; flash between clips; plate exit | **Selected** (2026-11-04). *Why Kochi?* reproduces the hand-built trial (`output/live-action/why-kochi-cuts`) |
| Jump cuts, punch-out to wide, slow push-in (reference: "Kurian on MAKER FEST") | **Rejected** (2026-11-04): "changing zoom here and there wasn't good". Framing stays locked |
| Kochi Metro + train cutouts, one after the other | **Superseded** (2026-11-04): both arrive together on "connectivity" and leave after ~3 s |
| Speaker matte, so the train passes behind the head | **Removed by the user** in Studio (2026-11-04). Exits now go back out their own side |
| CC0 robot arm on a white plate | **Rejected** (2026-11-04): "it has white bg". 3D goes on a transparent ground |
| Cogs + circuit board on "Super Fab Lab / Tinker Space" | **Rejected** (2026-11-04): "throwing in random stuff is not good" |
| 2027 digits in neutral (paper/wood) | **Rejected** (2026-11-04): blended with the background. Now brand red |
| Pop + sparkle on the logo | **Rejected** (2026-11-04). Now one low bass swell |
| Low bass swell under the logo | **Rejected** (2026-11-05): "remove the sfx on makerfairekochi logo showing". The logo is silent |
| *What is Maker Faire?* v2: English cards; logo on "MAKER FAIRE.", red 3D 2027 on "NEXT YEAR 2027", robot arm + desk fan on "BUILD"; General COMING SOON poster end card, hard cut | **Selected** (2026-11-05): approved by the user in Studio and exported |
| *Call for Volunteers*: logo on "THE BIGGEST MAKER FAIRE", beam gesture on "VOLUNTEER CHEYYAAN", red sweep into the end card | **Draft** (2026-11-04), chosen by the user; awaits review in Studio |

## Credits

- Photos: per story, in its `CREDITS.md` (from `content/photos.json`).
- 3D: Kenney CC0 models via `design-system/3d/manifest.json`; the beam kit is ours.
- SFX: media-use library, Pixabay licence (its `CREDITS.md`).
- Poster Studio and fonts: as v1.
