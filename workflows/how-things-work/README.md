# How things work

A video series. Each episode takes one machine and a person who shows it on camera, and explains how the machine works. The output is a 1080×1920 reel with sound:
- **His own voice** runs throughout, with captions.
- A **live Three.js illustration** of the machine acts out each step as he names it.
- **Real footage** of him and the machine takes over after each illustration.

Episodes so far:

| Episode | Machine | Spec | Machine module |
|---|---|---|---|
| EP 1 | A coconut scraper + tilting wet grinder (catering kitchen) | `content/coconut-scraper-grinder.json` | `src/machines/coconut-scraper-grinder.js` |
| EP 2 | A Zünd digital flatbed cutter (fab lab) | `content/zund-cutter.json` | `src/machines/zund-cutter.js` |
| EP 3 | A Roland Modela PCB milling machine, MDX-20 class (Super Fab Lab Kochi) | `content/pcb-mill.json` | `src/machines/pcb-mill.js` |
| EP 4 | A Trotec Speedy 100 CO₂ laser cutter (Super Fab Lab Kochi) | `content/laser-cutter.json` | `src/machines/laser-cutter.js` |

An episode is built from one spec (`content/<slug>.json`) and one machine module (`src/machines/<id>.js`). It is assembled and rendered with [HyperFrames](https://hyperframes.heygen.com), pinned to `hyperframes@0.8.229`.

Read the repo-root `AGENTS.md` first, then `design-system/3d/STANDARD.md` and `design-system/motion.md`. The opener letters and subtitle cards come from the live-action workflow (`../live-action/`), whose modules this one imports unchanged.

## The episode format

| Part | What |
|---|---|
| **Opener** (3 s) | HOW THINGS WORK in the Poster Studio's letters (Studio Sans, pressure 0.55), white on red, with the episode number **stamped** onto WORK. The stamp is brand cyan with white letters, tilted 8° left. It slams down with a thud, a click and an ink ring, and the letters jolt. The opener wipes up into the footage |
| **Intro** | The presenter introduces the machine on camera |
| **Topics** | One topic per thing he explains. Each topic is **illustration first, then real footage** until the next topic (see the rules below). The illustration has part labels and an `ILLUSTRATION, NOT AN ENGINEERING DRAWING` tag |
| **Result** | The real result (the thing the machine made) and his closing line. A white-then-red panel **slides left** across the cut into the closing line |
| **CTA** (optional, a variant) | His call to action on camera, behind the same slide-left wipe |
| **End card** (5 s) | The event call-out on red, swiped in from the right. It has the all-white lockup, "5-6 FEBRUARY 2027" in Poster Studio letters, and "The Grounds @ Chakola Mill · makerfaire.in · Free entry" |
| **Cover** | A still of the opener with the letters and stamp inside the centred 4:5 crop (the profile grid shows that crop): `--variant=grid --cover=2.3` |

Captions are red Anton on white plates, tilted (live-action v1), at most two rows, and English (`subtitleLanguage: "en"`). Each card keeps the spoken words (`spoken`) and how sure the transcription is (`sure`) for the fluent reviewer.

## Rules (from the user's reviews)

These are how an episode is cut. Most were learned on EP 1 and EP 2; the date says when.

- **Each topic: illustration first, then real video.** Once the real video comes in, stay on it until the next topic, and only then switch back to the illustration. Don't go back and forth inside a topic (2026-11-30).
- **Show him touching and pointing.** For every topic there is usually real footage of the presenter pressing, pointing at or demonstrating the part. Use 4–6 s of it, lip-synced (an insert without `shots`), and show the real machine doing the step too (2026-11-30).
- **Don't let him repeat himself.** Run a word-level pass on the kept voice (the translation hides repeated words): cut false starts, abandoned sentences and back-to-back repeats of the same word (EP 3's "machine machine") (2026-12-13).
- **Keep only one explanation of a thing.** If he explains a part twice, keep the fuller take (EP 2 kept 4637's creasing wheel + knife and cut 4630's short "roller and knife") (2026-11-30).
- **Real footage must show the machine.** Choose B-roll where the machine is properly in frame. Read the clip's strips, not the voice timing (2026-11-29).
- **No stutter.** The build prevents all four causes found so far, and `--render` runs the check (`src/tools/frames.mjs`):
  - a cut half a frame off the source's grid;
  - a clip placed half a frame off the timeline's grid;
  - a 29.97 fps source resampled;
  - the incoming clip not drawn on its first frame.
- **No freeze before the CTA.** End the picture before the source goes black (`sources.<id>.videoEnd`). Transitions into the end card are seamless: a swipe or a blend, never a held frame (2026-11-29).
- **Content.** Captions say what he says. Labels name parts, never speeds or ratings unless a source gives them. The date and venue appear only on the end card (the user's own call-out). The machine is an illustration, and it is labelled as one.
- **Versions.** Every render the user has seen is saved with `--save=<label>` before the next change (2026-11-30).

## Make an episode

```bash
git submodule update --init                               # Poster Studio (opener letters)
(cd ../live-action && npm install)                        # live-action modules: studio page, wrap, voice
(cd ../../design-system && npm install && npm run build)  # build/ds3d.js: three + the 3D standard
# whisper.cpp (brew install whisper-cpp) and ggml-large-v3.bin at the machine config's whisperModel (../README.md § Machine config)
```

1. **Survey the clips.**
   `node src/tools/ingest.mjs <slug> <clip…>` writes `output/how-things-work/<slug>/_ingest/`: duration, frame rate, orientation and shot time per clip, plus contact strips and sheets. Look at them all to see:
   - which clips are talking;
   - which are B-roll of the machine;
   - which show him pointing or touching;
   - which are other machines, false starts or repeat takes.
2. **Transcribe.**
   `node src/tools/transcribe.mjs <slug> <talking clips…> [--prompt "<Manglish with the episode's words>"]` writes `_ingest/transcript/transcript.md`. It gives each phrase's pauses, a timed English translation and a rough Manglish line. It takes about 10 minutes for 5 minutes of speech.
   - Whisper mishears names and objects. EP 2's "tile machine" was *thayyal machine*, a tailoring (sewing) machine. Use common sense, and mark `sure`.
   - A fluent speaker checks every caption before release.
3. **Identify the machine and research it.**
   - Read the machine's labels in the footage: the brand, the module names.
   - Run `/deep-research` on how it works. The report goes to `output/research/reports/`.
   - Write down what is sourced and what is inferred. Draw only what he says and the research supports.
4. **Write the story.** Pick the voice stretches (`voice.keep`, any clips, in any order) and give each one a topic. Cut off-topic stretches and repeat explanations. Plan each topic as its illustration, then its real footage.
5. **Write the machine module** (`src/machines/<id>.js`).
   - Interface: `create(ds, { canvas, width, height, cues, shots })` returns `{ render(v) }`. `render` is a pure function of voice time `v`, and it returns the screen positions of the label anchors.
   - Model the real machine closely. Study close frames of the part that does the work (EP 2's head was rebuilt from IMG_4636/4637 after the user's review: "the head is not properly designed").
   - Cue names are free, but don't use `lift`: the camera framing already uses it.
6. **Write the spec.** See *Spec keys* below. Copy EP 2's `content/zund-cutter.json` as a starting point.
7. **Build and look.**
   - `node src/build.mjs <slug>` builds the project and runs the HyperFrames check.
   - Check frames with `npx hyperframes snapshot --at …`.
   - Review the whole cut in Studio: `npx --yes hyperframes@0.8.229 preview --port=<free port>` in the output folder. Check the port with `lsof` first (CLAUDE.md).
8. **Render when asked.**
   - `node src/build.mjs <slug> --render --save=<label>` renders, runs the stutter check and keeps the version in `output/how-things-work/<slug>/versions/<label>/`.
   - A render of a 100 s episode takes about 8 minutes on this Mac (one worker). Prefer snapshots and the Studio preview between rounds.
9. **The cover and the CTA variations.**
   - `--variant=grid --cover=2.3` makes `<slug>-grid/cover.png`.
   - `--variant=cta-<name> --render` makes each CTA version (EP 2: `cta-fablab`, `cta-tag`).
10. **Carry Studio edits back.** If the user edits the timeline in Studio, read `npx hyperframes history` and diff a fresh build against the edited `index.html`. Then put the edits into the spec (e.g. `end.swipeLead`, `end.sfxShift`), because the next build regenerates the project.

## The 3D rules

- **Our own procedural geometry**, like the beam kit, and no third-party models. It's drawn to the 3D standard:
  - one Lambert material per palette key, opaque, with 1 px ink hairlines;
  - the standard light pair, no shadows;
  - an orthographic view, at real scale in metres.
- **Colour has a purpose.**
  - Red: the drive input (a motor) or an action (the laser dot).
  - Cyan: a state or connection (the vacuum, the camera finding its mark).
  - One accent blue per scene (EP 2's fabric roll).
- **Cutaways keep faces opaque.** Panels lift off and shrink away, and a clipping plane opens a drum.
- **Everything is a function of time.**
  - Particles are seeded (mulberry32).
  - Spin angles come from a precomputed integral, and rolling wheels turn by distance over radius.
  - The camera follows the active tool with `follow: true` shots.
  - HyperFrames fires `hf-seek` with the reel time, and the machine composition subtracts its section's start.

## Spec keys

| Key | What |
|---|---|
| `title`, `status` | The episode; its approval state and what is unverified |
| `machine` | The module id in `src/machines/` |
| `source` / `sources` | One clip (`source.src`, id `main`) or several: `{ id: path \| { src, videoEnd } }`. `videoEnd` is where a clip's picture turns black. A path is the clip's name relative to the machine config's `inputDirs` ([§ Machine config](../README.md#machine-config)), e.g. `IMG_4693.MOV` |
| `voice.keep` | `[[from, to], …]` (one source) or `[{ src, from, to }, …]`, clip seconds, back to back with 30 ms joins |
| `voice.clean` | The noise removal: `mossformer2` (default), `afftdn` or `none`. See *The voice* below |
| `opener` | `text`, `seconds`, `loop`, `settings` (`pressure` sets the weight), `box` (`"4:5"`/`"3:4"`: letters inside that crop), `tag` |
| `opener.tag` | `{ style: "stamp", text: "EP 2", size, anchor: [fx, fy], rotate, at, fill, color, edge? }` |
| `sections[]` | `{ kind: "footage" \| "machine", from, to, why }`, voice seconds. The machine section is one long stretch; real footage comes in over it as inserts. `to: 999` = to the end |
| `inserts[]` | `{ from, to, shots?, video?, why }`, voice seconds: real footage over any section, blending in and out (a fade with 108% → 100%, out to 105%). Without `shots` it's the voice's own picture (lip sync), which can span a voice cut. `shots: [{ src, at, dur? }]` is picture-only B-roll in sequence |
| `subtitles[]` | `{ src, start, end, spoken, en, sure }`, clip seconds; `/` forces a row break |
| `cues` | Voice seconds for the module's events (EP 2: `sheet`, `register`, `vacuum`, `release`, `conveyor`, `crease`, `cut`, …) |
| `shots[]` | `{ at, look, h, yaw, el, follow?, ease?, push?, drift?, means }`: the camera eases (quintic) from the previous shot and drifts while it holds |
| `labels[]` | `{ part, text, from, to, side, dy }`: `part` is a module anchor. Labels must not overlap (the check fails) |
| `wipes[]` | `{ at, kind: "slide-left" }`: the white-then-red slide across a cut (voice seconds) |
| `tag` | The illustration tag |
| `end` | `{ kind: "event", …, lockupWhite, transition: "swipe-left" \| "blend", swipeLead, sfxShift }`, or `{ kind: "poster", from, label }` |
| `variants` | `{ name: { opener, end, …, append: { "voice.keep": [], subtitles: [], wipes: [] } } }`. `--variant=a,b` lays them over the spec in order and builds to `<slug>-a-b/`. `append` adds to lists (a CTA at the end) |

## The voice

Every build takes the room and machine noise out of the voice, brings all the clips to one level and masters it to -16 LUFS (user, 2026-12-27). It is the BuilderInside reels' sound step ([`builder-inside/src/audio.mjs`](../builder-inside/README.md#the-sound)), imported, so both workflows sound alike.

- `mossformer2` (default) is a speech-enhancement model that runs on this computer. It needs a Mac with Apple silicon and `uv`; the model (221 MB) downloads once. On the laser cutter's clips the pauses came out 12 dB quieter, with the timing unchanged.
- `afftdn` is ffmpeg's own filter: milder (about 3–6 dB), and it runs on any computer.
- `MFK_VOICE_CLEAN=afftdn` (or `none`) overrides the spec for one build without editing it. The workflow test sets it on a computer that can't run `mossformer2`, so the rest of the build is still tested there ([tests/workflows/README.md § Platform-dependent steps](../../tests/workflows/README.md#platform-dependent-steps)).
- 10% of the recording stays in, so the pauses don't go dead. If a word sounds thin or swallowed, compare with `"clean": "none"`.
- Versions built before 2026-12-27 have the uncleaned voice. A rebuild cleans it, so listen before replacing a version the user has seen.

## Carousel

`src/carousel.mjs` turns an episode into Instagram slides from its own 3D machine. It needs no footage, only the spec's `carousel` key and the machine module.

```bash
MFK_OUT=output/scratch/laser node workflows/how-things-work/src/carousel.mjs laser-cutter [--formats=post,story]
```

- **Slides:** the cover (HOW THINGS WORK and the cyan EP stamp; the first slide names the machine), one point a slide with the machine as it stands at that moment of the episode, and a call to action with a QR that is decoded back. Each machine picture carries the ILLUSTRATION tag.
- **Files:** `<slug>-post-NN.png` (2160×2700), `<slug>-story-NN.png` (2160×3840), a strip per format and `qa.json`, in `MFK_OUT`, else `<outputRoot>/how-things-work/<slug>-carousel/`. Exit 1 means a check failed: words that don't fit, a machine cut off at the picture's edge, or a QR that doesn't read.

| Key in `carousel` | |
|---|---|
| `status` | Who approved the words, and what is still open |
| `url` | The link behind the QR |
| `slides[]` | `{ say, at, source, view?, closeup? }`. `say` is the presenter's point, shortened from his captions, one *starred* word in red; `at` is the voice second whose machine state is shown; `source` is the caption it comes from; `view: { h, look, yaw, el }` moves the camera; `closeup: true` lets the machine run past the edge |
| `cta` | `{ words, makey }` |
| `cover`, `pictureFirst` | Optional: other cover words; the picture above the words |

The words are his, so gate 3 holds: they come from checked captions. First set: `laser-cutter` (2026-12-28), a draft.

## Research

| Episode | Report |
|---|---|
| EP 1 | `output/research/reports/Coconut scraper wet grinder combo.md`. Sourced: a scraper head on the motor shaft; a rotating drum with granite rollers. Inferred: the combo's drive (one motor, V-belt, worm gearbox) |
| EP 2 | `output/research/reports/Zund digital cutter explained.md`. KSUM's Kochi fab lab installed a Zünd G3 L 2500 (1.8 × 2.5 m, conveyor) in 2020. The modules, the ICC camera and the vacuum zones are sourced. The X/Y drive isn't published |
| EP 3 | `output/research/reports/PCB milling machine explained.md`. Sourced: table moves in Y, carriage in X, spindle in Z (Roland manuals); MDX-20 size and table; isolation routing, traces → holes → outline, V-bit then end mill, tape on a sacrificial board. Inferred: the model (MDX-20; the plate isn't legible) and the axis drive (not drawn) |
| EP 4 | `output/research/reports/Trotec Speedy 100 laser cutter explained.md`. Sourced: sealed CO₂ source, 610 × 305 mm area, the table moves in Z for focus (manual focus tool), mirrors #2/#3 and the lens, lid interlock, exhaust required, no PVC. Not claimed: wattage, extractor model |

## Directions

| Direction | Status |
|---|---|
| The series format above: HOW THINGS WORK opener with the cyan EP stamp, topics as illustration then real, white-red slide into the closing line, optional CTA, event end card swiped in, grid cover | **Selected** by the user across EP 1 and EP 2 (2026-11-27 → 30) |
| EP 2, *the Zünd digital flatbed cutter*, v4: the rolling bed added, the first tool explanation cut, each topic 3D then real; CTA variations `cta-fablab` (IMG_4678) and `cta-tag` (IMG_4679) | **Draft** (2026-11-30). Captions machine-transcribed, awaiting a fluent speaker and the user's approval. v1–v4 in `output/how-things-work/zund-cutter/versions/` |
| EP 3, *the PCB milling machine*, v1 (IMG_4680–4685): intro, design → board, the axes, mill then cut out, the bits; closing "shown at Maker Faire Kochi"; CTA variant `cta-tag` (IMG_4682 7.18–15.51) | **Draft** (2026-12-01), built and rendered overnight by subagents while the user slept. Captions machine-transcribed (the Manglish pass failed, `spoken` is rough), awaiting a fluent speaker and the user's approval. `versions/v1` |
| EP 3 v2 (2026-12-13): the repeated "machine"s cut after the user's review ("so many instances where he says machine machine"): a word-level phonetic whisper pass (`-l pa`) found his stumble "Roland-nte milling,", an abandoned "so ee machine-le different…" and a false start "ee machine-il actually base…"; all three cut, the intro jump cut covered by machine B-roll | **Draft**, built, not rendered (v1 kept in `versions/v1`) |
| EP 4, *the Trotec Speedy 100 laser cutter*, v1 (IMG_4686–4695): cut/engrave + beam path, exhaust, workpiece, control panel + X/Y, focus by hand; CTA variant `cta-workshop` (IMG_4695 15.9–26.95, Maker Faire laser workshops; the false start with the date cut) | **Draft** (2026-12-01), same status as EP 3. `versions/v1` |
| EP 4 v2 (2026-12-13): fewer cuts after the user's review ("too much cuts in between"): one B-roll shot in the intro, one shot of him on the materials, the exhaust's 3D running straight into the lid and sheet (its restart trimmed), the control panel and X/Y as real footage straight after the head | **Draft**, built, not rendered (v1 kept in `versions/v1`) |
| EP 2 v1–v3: 3D-heavy with real footage at the end (v1); real inserts here and there (v2); the head modelled after the real one (v3) | **Superseded** (2026-11-30) by the rules above |
| EP 1, *coconut scraper + wet grinder*: the stamp, real B-roll of the machine at 25–30 s, the swipe into the CTA, the Studio-edited ending (exported by the user) | **Exported** by the user (2026-11-29) |
| EP 1 earlier: a COMING SOON end card; the white stamp; a plate under the letters | **Superseded** |
| A white plate behind the stamp; the 3D release and the real release shown back to back | **Rejected** ("we don't need that white block"; "do not switch back and forth") |

## Credits

- Poster Studio code: MIT (Studio Sans included).
- Fonts: OFL (Anton, IBM Plex Mono; `guidelines/`).
- SFX: media-use library, Pixabay licence.
- three.js: MIT, via `design-system/build/ds3d.js`.
- The machines: our own geometry, illustrations only.
- The footage belongs to the people who filmed it; ask before release.
