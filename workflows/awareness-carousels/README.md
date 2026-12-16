# Awareness carousels

Renders the Maker Faire Kochi awareness carousels: **19 topics, post (1080×1350) and story (1080×1920)**, in **English** and in **Manglish** (Malayalam grammar with the English maker words kept in English), in **one design: the pre-event look** of the Make with Makey campaign ([make-with-makey-pre-event](../make-with-makey-pre-event/README.md)), General direction. The pipeline runs layout QA on every slide and builds a review gallery and contact sheets. Read the repo-root `AGENTS.md` and `guidelines/docs/creative-guidelines.md` first.

**Decision (2026-12-16):** designs A–E (Assembly, Panorama, Colour blocks, Board, Signage) and the Make Some Noise look are retired. They drew their art from the archived Open Workshop kit, and `archive/open-workshop/` was removed; the user picked the pre-event look for the awareness carousels. The exploratory Studio track (`studio.mjs`) went with them: the pre-event look carries its idea (Studio Sans callouts, one 3D still a slide). All of it is in git history.

## Design

| Slide | What it shows |
|---|---|
| Cover (slide 1) | The slide's own words as a **Studio Sans callout** (the Poster Studio letters), white on a full-bleed red ground, text only. When Studio Sans can't letter them, the same words in **Anton** (rule below) |
| Inside | The red clipped-corner frame, inset, holding **one statement in Anton** and **one 3D illustration** (the subject only, whole, clear of the frame). Words first and picture first alternate. A **stat** slide sets the numeral alone in red Anton with its label in IBM Plex Mono: the numeral is the image |
| Last (CTA) | Full-bleed red: the topic's own CTA lines (Studio Sans, or Anton by the same rule), **COMING SOON** red on a white plate (the fixed sign-off designs A–E carried; no date), the official **border lockup** and the CTA's picture. A wide picture sits above the words; Makey stands beside the lockup. The logo is on this slide only |

- **Copy is never changed.** Every slide sets its lines from `content/topics.mjs` / `topics-ml.mjs`, one row per line, in order. Nothing is added except COMING SOON on the last slide (as before). The topic `label` and `question` are not set on the slides (A–E set the label only as a small header, the question nowhere); they stay in the gallery.
- **Studio Sans or Anton (the callout rule).** A cover's or CTA's lines are lettered in Studio Sans when every character is one it draws (A–Z, 0–9 and `. , : ’ ' ? ! - = & / + ( )`) and they are short enough to stay poster-sized: at most 4 rows, the longest at most 16 letters (a word gap counts 0.55). Otherwise (Malayalam, `…`, curly quotes, a longer row) the same words are set in Anton, white on the red. Studio Sans appears nowhere else; QA fails it outside a callout or CTA.
- **Marks.** `*accent*` is red on the white grounds and ink (`#222222`) on the red grounds, in Anton and in Studio Sans alike (designs A–E's red slide did the same). `~strike~` is a bar through the words: red on white, ink on red.
- **Manglish:** sentence case (Studio callouts are capitals: Latin-only lines), Baloo Chettan 2 ExtraBold for Malayalam letters (`brand/tokens.css`, Malayalam range only), more leading.
- **Story:** the same layout; the column keeps inside the story's safe area (250 px top, 300 px bottom) and the frame runs to the edges. Taller statement boxes.

The look's code is the pre-event workflow's, reused: its `src/compose.mjs` writes each slide's page, `src/kit.mjs` the type and QA rules, `src/browser.mjs` letters Studio Sans, fits the type and runs QA, `src/art.mjs` draws the 3D stills with this workflow's `src/studio-stills.mjs` on the motion posters' stage. The awareness-only parts in that code (an Anton cover and CTA, the stat slide, accent and strike marks in Studio Sans, the `story` form) leave the pre-event renders byte-identical.

## Illustrations

`content/studio-assets.mjs` gives each slide its still, in slide order: `null` for the cover (always text only) and for stat slides; one spec for every other inside slide (the build stops if one is missing); the last entry is the CTA's picture (`CTA_ART`, Makey with his spanner and screwdriver, unless the sentence needs its own subject). Every still is CC0 models from `design-system/3d/manifest.json`, the beam kit and Makey's tools, the Natural Earth Kerala plate, Makey and the makerfaire.in people, to `design-system/3d/STANDARD.md`; never a photograph. Topics 02, 05, 06 and 12 follow their motion poster storyboards (`workflows/motion-posters/content/storyboards.mjs`, beat i = slide i); the other topics have no staged storyboard yet, and their stills are the reference when one is staged. The stills are illustrations, never evidence.

## Setup

```bash
cd workflows/awareness-carousels
npm install                                                  # playwright-core only; rendering uses your installed Google Chrome
git -C ../.. submodule update --init                         # the Poster Studio (Studio Sans), under motion-posters/vendor
(cd ../motion-posters && npm install && npm run build:stage) # once: the 3D stage, motion-posters/build/stage.js
```

Output goes to `$MFK_OUT` (default `<outputRoot>/awareness-carousels-pre-event/`, git-ignored; the output root comes from the machine config, [§ Machine config](../README.md#machine-config), as does Chrome's location). The 3D stills are cached in `<MFK_OUT>/build/_cache` when `MFK_OUT` is set, else in the config's cache root; `MFK_CACHE` overrides both. `output/awareness-carousels/` and `output/awareness-carousels-general/` / `-noise/` hold earlier sets (Open Workshop, designs A–E) that may be scheduled: never render into them.

## Where things live

| Path | Role |
|---|---|
| `content/topics.mjs` | **English slide copy** for every topic: `slides[].lines`, `cta`, stat slides, sources. Markup: `*accent*`, `~strike~`. (`asm` is an unused field from designs A–E) |
| `content/topics-ml.mjs` | **Manglish slide copy and captions**, same keys as `topics.mjs` |
| `content/studio-assets.mjs` | **The illustration per slide** (props, actors, actions) |
| `content/captions.md` | **English captions and keyword tags**, hand-reviewed and approved. Source of truth for scheduling. `package.mjs` copies it unchanged; nothing regenerates it. |
| `content/sources.md`, `topic-review.md` | Fact sources and the deduplication decisions, copied into the output |
| `src/build.mjs` | Turns the copy into the look's slides, draws the stills, renders and QAs every slide, writes the strips |
| `src/package.mjs` | Verifies the PNGs, builds the gallery (`index.html`), the cover sheet and the contact sheets |
| `src/ml-docs.mjs` | Writes the English ↔ Manglish copy deck and the Manglish captions |
| `src/looks.mjs` | The one look and the `--look` flag |
| `src/studio-stills.mjs` | Draws one 3D still (browser side); also used by make-with-makey, the pre-event and difference-reels workflows |
| `src/paths.mjs` | Shared paths and environment |

## Commands

Run from `workflows/awareness-carousels/` (add `MFK_OUT=<dir>` to target another folder):

```bash
node src/build.mjs                  # all 19 topics, English, post and story
node src/build.mjs 05- 12-          # topic prefixes (or-ed)
node src/build.mjs --lang=ml        # Manglish; output under <out>/ml/
node src/ml-docs.mjs                # <out>/ml/copy-deck.md and captions-ml.md
node src/package.mjs                # gallery, cover sheet, contact sheets, PNG checks (needs all topics rendered)
node src/package.mjs --lang=ml      # the same for <out>/ml/
node src/package.mjs --partial      # package only the rendered topics (a pilot)
node src/package.mjs --docs-only    # just the docs and gallery
```

`--look` is optional: `--look=pre-event` is the one look and `--look=general` means the same (the pre-event look is the General direction); `--look=noise` stops with a message. Retired flags (A–E's logo and review switches, the Studio track's) stop the build with a message. A prefix that names the design (`pre-event`) matches every topic.

## Output layout (`$MFK_OUT`)

`<topic>/pre-event/post|story/NN.png` and `<topic>/pre-event/_strip-post.jpg` / `_strip-story.jpg`; `ml/` holds the same tree for Manglish. After packaging: `index.html`, `_series-overview.jpg` (every cover), `_contact-post-NN.jpg` / `_contact-story-NN.jpg` (every slide, five topics a sheet), `README.md`, `manifest.json`, `captions.md`, `copy-deck.md`. `build/` holds `qa-report.json`, `qa-report-ml.json`, `look.json` and the stills cache.

The scheduling scripts still read designs A–E's folder names (`instagram-scheduling/prepare.py`, `STYLES`); scheduling this set needs them to know `pre-event` first.

## QA

Every slide is checked in the browser (the pre-event QA): text overflowing its box, type under its minimum size, anything outside the safe area, collisions between text, art and logo, a cropped or mirrored illustration, art on the frame's border or cut corner, the logo's proportions and filters, a wrong face or weight for a role, Studio Sans outside a callout or CTA, and fonts (Baloo Chettan 2 too, for Manglish) not loaded. `build/qa-report.json` and `qa-report-ml.json` must show `issues: 0`; fix the copy or the still, not the checks. A filtered run overwrites the report with only its renders, so finish with one full render of the language you changed. Then look at the contact sheets: QA doesn't catch art that doesn't show its sentence.

Renders repeat byte for byte (Chrome with one raster thread; the stage is deterministic). Check a change against a scheduled set by rendering to a scratch `MFK_OUT` and `cmp`.

## Adding or changing a topic

1. Add the slides to `content/topics.mjs` (2–6 slides; the last has `cta: true`; no event date, say "coming soon"; clear descriptive words, `CODING` not `CODE`).
2. Add one still per inside slide to `content/studio-assets.mjs` (`null` for the cover and stats; the CTA's picture last). Follow the topic's motion poster storyboard if it has one.
3. Add its caption and `[Keyword, Keyword]` line to `content/captions.md` (see the instagram-scheduling runbook for the format).
4. Add the Manglish version to `content/topics-ml.mjs`.
5. Render English and Manglish, check QA and the contact sheets, run `node src/package.mjs`.
6. `instagram-scheduling/prepare.py` asserts the topic set (`range(1, 20)` today); update that when topics are added.

## Manglish rules (the `--lang=ml` edition)

- **English stays English** for maker and tech words people actually say: maker, make, build, project, coding, repair, fix, workshop, idea, version, circuit, print, stage, network, global, community, festival and so on. **Malayalam carries grammar and feeling**: ചെയ്യൂ, ആണ്, വേണ്ട, ഉണ്ട്, നമ്മുടെ, പിന്നെ.
- A Malayalam suffix on an English word takes a hyphen and starts with a full letter: `project-ന്റെ`, `Campus-കളിൽ`, `coding-ഉം`. Never attach a bare vowel sign.
- "Maker Faire Kochi" is always in English. The place-name Malayalam (കൊച്ചി) stays in Noto Sans Malayalam, per the guidelines.
- Sentence case, not capitals (English words in capitals look shouty inside Malayalam lines).
- Keep Malayalam lines short (about 18 characters or fewer per line): a long line sets the whole statement smaller.
- Same content rules as English: no event date (`ഉടൻ വരുന്നു` / `coming soon`). **Maker Stories is not released**, so topic 08 says it is coming (`ഉടൻ എത്തും`), never "meet them in Maker Stories".
- Type: Anton for Latin, **Baloo Chettan 2 ExtraBold** for Malayalam letters; Studio Sans only for a cover or CTA whose lines are all Latin. Baloo is a documented local deviation from upstream (see `guidelines/UPSTREAM.md`). The sign-off stays COMING SOON in English, as in designs A–E.
- **Have a fluent speaker review `ml/copy-deck.md` before anything is published.** Edit `topics-ml.mjs`, re-render that topic, run `ml-docs.mjs`.

## Don't

- Don't hand-edit PNGs, the gallery or anything in `output/`. Change the copy or the still and re-render.
- Don't re-render creatives that are in a scheduling ledger unless you mean to: the ledger records each PNG's SHA-256 and `prepare.py` will stop with "Artwork changed".
- Don't add a date, recolour the logo, or use the K as a logo (see `AGENTS.md`).
