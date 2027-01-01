# Motion posters

Renders one **motion poster per awareness topic**: 19 topics × post (1080×1350) and story (1080×1920), in six looks. Each poster is a short **story** (12–18 s, 30 fps, silent MP4) with **one beat per carousel slide**, then a sign-off with the event's date (from `content/event.json` at the repo root; COMING SOON until the owner confirmed the dates, 2027-01-01). One-off specials, such as the Makey story below, are opt-in and leave the 19-topic run untouched.

A beat has two layers:
- **The sentence:** the slide's full sentence in the [Poster Studio](https://github.com/niyamax/maker-faire-kochi-poster-studio)'s letters, one carousel line per row, rows coming in at reading pace.
- **The tableau:** 3D objects that act the sentence out as it is read. They come from three places:
  - CC0 models and the beam kit from [`design-system/`](../../design-system/README.md)
  - the actors: the official Make: Makey (`src/stage/makey.ts`: make-with-makey's model on the website's walk, wave and fall) and the makerfaire.in duck, dog, balancer and people
  - where a scene is the subject, a makerfaire.in scene (the backwater, the electronics bench)

  On "Fixed a fan?" the fan's blades go back on and spin. On "The broken print." a printed cog cracks in two.

Every text change moves the camera. In the transition looks the whole ground changes colour too.

Read the repo-root `AGENTS.md` and `design-system/README.md` first: the wording, 3D, motion and colour rules live there ([copy.md](../../design-system/copy.md), [3d/STANDARD.md](../../design-system/3d/STANDARD.md), [motion.md](../../design-system/motion.md), [color-motion.md](../../design-system/color-motion.md)).

## Setup

```bash
git submodule update --init                     # vendor/poster-studio and vendor/website at their pinned commits
(cd ../../design-system && npm install && node 3d/fetch.mjs --check)
cd workflows/motion-posters
npm install                                     # playwright-core, three, esbuild; uses your Google Chrome; encoding needs ffmpeg
npm run build:stage                             # bundles the 3D stage into build/stage.js (git-ignored); re-run after changing src/stage/, design-system/3d/src, the fusion Makey or the website pin
```

## Commands

Run from `workflows/motion-posters/` (add `MFK_OUT=<dir>` to target another folder):

```bash
npm run wording                                   # output/motion-posters-wording.html: every beat's lettering, rewrites highlighted (approve this first)
node src/render.mjs --look=general                # all topics with a stage
node src/render.mjs --look=colour 05- 06- 12-     # filter by topic prefix
node src/render.mjs --look=noise --place=model-top 06-   # force a placement
npm run specimen:studio-sans                      # output/studio-sans-specimen.png
npm run wording:makey-different                   # the one-off special's wording table
npm run render:makey-different                    # the one-off special → output/motion-posters-general-makey-different/
npm run render:make-with-makey                    # specials 22–25 (Make with Makey pre-event) → output/make-with-makey-campaign/motion/
```

**Make with Makey specials (22–25, 2026-12-04).** Who is Makey, Stay tuned, What it is and the Hook reel of the pre-event campaign (`workflows/make-with-makey-pre-event/` gathers them). A special may set `font: "anton"` in `topics.mjs` (its insides lettered in Anton by the same Studio engine), `font: "original"` and `ground: "red"` on one beat (its callout, in Studio Sans, white on red), its own length range (`seconds`), and its own end card in the storyboard (`end: { say, ground, stage }`: the call to action stays in Studio Sans). Makey holds a spanner and a screwdriver there (`hold` as a list of two, an `arms` pose; the tools are beam-kit geometry). `MFK_KEYFRAMES=1` also writes one still per beat (`<format>-beat-NN.png`) for review boards; `MFK_FORMATS=post` renders one format only.

The looks are `general`, `noise`, `colour`, `noise-shift`, `weave` and `weave-plain` ([color-motion.md](../../design-system/color-motion.md)). Colour, Noise Shift and both Weaves are **exploratory**.

**Weave** has **one object a beat**.
- **Text-rich beats** (6 words or more) set it *inside* the sentence:
  1. The text is set first, filling the poster edge to edge.
  2. The object pops up in the middle, and the letters make room for it in one graceful move. The room comes from the object's **footprint**, measured beforehand in a 3D-only pass (`measure()`) as the space its whole act needs. Above and below, the move is the studio's cut-out response; sideways, it is our row parting.
  3. The letters then hold still while the object acts, and ease back when it leaves.
- **Shorter beats** and the end card are set as a band, the object in its own window, alternately on top and below.

There is no footer; the lockup appears on the end card only. Each beat has two heroes in `WEAVE_HEROES`:
- `cc0`: a library model or actor
- `beams`: a beam-kit assembly

```bash
npm run render:weave                         # colour grounds, CC0 heroes   → output/motion-posters-weave/
npm run render:weave -- --hero=beams         # colour grounds, beam heroes  → output/motion-posters-weave-beams/
npm run render:weave-plain                   # paper, CC0 heroes            → output/motion-posters-weave-plain/
npm run render:weave-plain -- --hero=beams   # paper, beam heroes           → output/motion-posters-weave-plain-beams/
```

See [motion.md](../../design-system/motion.md) § Placement.

## How it works

| Layer | Source | Code |
|---|---|---|
| Ground, transitions, footer | The beat's ground from the look's sequence. In the transition looks the next colour comes in through an iris, wipe, shutter or rise. Each ground carries its own logo lockup and labels | `src/page.mjs` |
| 3D tableau | `sets/tableau.ts` builds each beat from `design-system/3d` (models restyled to the standard, the beam kit, motions, effects) and the website's actors. A beat can instead cut to a website scene (`set`). Camera moves come from `design-system/3d/src/camera.ts`, laid over any scene's camera | `src/stage/` → `build/stage.js` |
| Lettering | The studio's own `layoutTreatment` + `appendTreatmentArtwork` + `drawPosterScene`, used unmodified. Punctuation marks are drawn by `mark()` | `src/page.mjs` |
| Copy → rows | The slide's lines, or a storyboard rewrite (`say` + `why`), with marks carried across lines | `src/copy.mjs` |
| Timeline, QA, gallery | Beats timed to reading, times like `"r1+0.3"` resolved to seconds, frames piped to ffmpeg | `src/render.mjs` |

It renders headless Chrome on the GPU (ANGLE/Metal, about 10 s per video; `MFK_SWIFTSHADER=1` uses the CPU). Everything is a function of time or a fixed-step simulation, so renders are **deterministic**.

## Storyboards (`content/storyboards.mjs`)

Per topic: `place` (`text-top` or `model-top`), then per beat:

| Key | What |
|---|---|
| `means` | What the beat's objects mean, in a sentence. Shown in the gallery for review |
| `say`, `why` | Only for a rewrite of the slide's sentence (rows with its `*accent*` and `~strike~`), and why |
| `cam`, `tx` | The camera move that opens the beat; the colour transition (transition looks) |
| `weave` | Weave only (set from `WEAVE_HEROES`): `{ cc0, beams }`, each one `prop` or `actor` with its `do`, `fx`, `act` (seconds after the pop) and `means`; optional `layout: "in-text" \| "band"` |
| `stage.props` | `{ name, model, at, yaw, scale, keep }`, with a model from `design-system/3d/manifest.json` or a beam (`beam-gesture`, `beam-crank`, `beam-frame-s/m/l`, `beam-link`) |
| `stage.actors` | `{ name, kind: "makey" \| "duck" \| "dog" \| "balancer" \| "person", variant, seed, at, yaw, accent }` |
| `stage.do` | `[motion, "prop" or "prop.part", time, params]` |
| `stage.fx` | `[effect, time, params]`. Points may name props (`"@lamp+[0.1,0,0]"`) |
| `stage.act` | `[action, actor, time, options]`: Makey tumble, wave, hop, look (`{ at, world: true }` for a stage point); duck, dog and balancer tumble, hop and look; people wave, clap, point |
| `stage.frame` | `{ at, view, yaw, pitch }` when the fitted framing isn't right |
| `bubble` | Per topic: an actor's name. The sentence is said in a speech bubble whose tail points at that actor's head through every camera move; the end card's bubble is the sign-off Makey's. General look and `text-top` only |
| `set`, `opts`, `shot`, `act` | Cut to a makerfaire.in scene instead |

Times are seconds from the beat's start, or `"r1"` (when row 1 comes in), `"r1+0.3"`, or `"end-0.4"`. `END_STAGE` is the sign-off on every poster: the official Makey pops up and waves under the event date, `END_SAY` (5-6 / FEBRUARY / 2027 in the Poster Studio letters, which have a hyphen but no en dash; COMING SOON until 2027-01-01). The footer's second line is `MAKER FAIRE KOCHI · 5–6 FEB 2027` (`signoff({ short: true })` from `content/event.mjs`). It was the beam kit's open gesture until 2026-11-02.

### One-off specials

`SPECIALS` in `../../awareness-carousels/content/topics.mjs` and `SPECIAL_STORYBOARDS` in `content/storyboards.mjs` hold one-off posters that are **not** awareness topics. They are merged only with `MFK_SPECIALS=1`; without it the default 19-topic run, gallery and QA report are unchanged. The key keeps a numeric prefix so `topicNo` works, while `t.special` sends the footer to the plain `MAKEY` label rather than `20 / MAKEY`. A special can drop the footer's two-line label (`footerText: false`) and keep the lockup for its end card only (`logoEnd: true`; the Make with Makey specials 22–25, the user 2026-12-08).

**20 · What makes Makey different** (General, `model-top`, 2026-11-17) is five beats plus the sign-off, 16.2 s. The duck, dog and balancer hold a still pose with `accent: "dark"` (their head shells are neutral; the red on their drive parts stays, by [`STANDARD.md`](../../design-system/3d/STANDARD.md)); Makey waves, works a red crank, tumbles, gets up and waves again. It is not an awareness topic and has no speech bubble. `npm run wording:makey-different` writes its wording table; `npm run render:makey-different` writes `output/motion-posters-general-makey-different/`. It depicts no other event's mascot or any trademarked character: the other robots are makerfaire.in's own actors standing in for generic mascots.

**21 · Make with Makey** (2026-11-29) was tried here as a five-beat sentence story and **rejected** by the user: too much text for a COMING SOON teaser. It was redone in the Poster Studio itself (headline MAKE WITH MAKEY, supporting text “Coming soon”, Makey as an Object cut-out, the studio's 8-second loop); the code was removed here, and the rejected render is kept in `output/motion-posters-general-make-with-makey/`. That teaser's workflow was retired on 2026-12-28; it is in git history.

**Status:** the pilot topics 05, 06 and 12 are staged, and 02 (Makey tells it in a speech bubble beside the Kerala map plate; General look; 2026-11-16, awaiting review). The one-off 20 is staged (General; rendered for review). The other topics have their wording (and any rewrites) but no stage yet, and the renderer skips them with "no stage" until they are built.

## QA (`qa-report.json`)

- **Copy:** every row can be set, at most 6 rows, and every rewrite has a reason.
- **Timing:** 12–18 s.
- **Letters:** they never leave their band.
- **Stage:** the 3D isn't blank at the end of any beat.
- **Files:** ffprobe checks size, frame count and duration.

## Output (`$MFK_OUT`, default `output/motion-posters-<look>[-<place>]/`, git-ignored)

- `<topic>/post.mp4`, `story.mp4`, plus `post.png` and `story.png` (the cover: the first beat once settled).
- `index.html`: the gallery, with each beat's sentence, ground, camera move and meaning.
- `qa-report.json`.

The one-off special writes to its own `MFK_OUT` folder, `output/motion-posters-general-makey-different/`, so the default 19-topic gallery is never mixed with it.

## Directions

| Direction | Status |
|---|---|
| v3 (this workflow): full sentences in Studio Sans or Dela, objects that act each sentence out (CC0 + beam kit + website actors), camera moves, two placements, Colour and Noise Shift transition looks | **Selected** (2026-10-26), pilot pending review. Colour and Noise Shift **exploratory**. Colour lost its charcoal ground at the user's request |
| Weave, take 3: in-text only for text-rich beats (otherwise an alternating band); the letters make room once for the object's measured footprint and hold still while it acts | **Exploratory** (2026-10-26) |
| Weave, take 2: one object, text first, pushed from the object's live silhouette every frame | **Superseded** (2026-10-26): the letters glitched around the object whenever it moved |
| Weave, take 1: several objects in a moving hole, arriving with the text | **Rejected** (2026-10-26): "the idea is there but the execution not much"; too many objects, and nothing visibly happened to the text |
| v2: key-word lettering over makerfaire.in scenes, the sentence in small type underneath | **Rejected** (2026-10-26): the words read as fragments, and the scenes were reused rather than chosen for each topic, so they felt random |
| v1: 8-second loops of the studio animating only the topic label | **Rejected**: the letters moved, but the poster never said what the topic was about |

## Rules and credits

- The same content rules as the carousels: the event date only from `content/event.json`, no invented places or claims, clear words. There is no Manglish edition, because the letters are Latin only.
- **All 3D is illustration**: never documentation of real makers, exhibits or Kerala participants.
- Don't hand-edit the MP4s; change the storyboard, the slide copy or the library, and re-render.
- **Poster Studio:** code MIT (Studio Sans included), fonts OFL (notices in `vendor/poster-studio/licenses/`).
- **3D models:** CC0, credited in `design-system/3d/CREDITS.md`. The beam kit is the design system's own.
- **Makey** is the official Make: Makey, our own geometry (`../make-with-makey/src/makey/makeyMake.js`). The website's drawing of him (antennae, visor, amber eyes) was retired by the user on 2026-12-27 and is never drawn; the `hero` set, which showed it, was removed. Films rendered before that date still show it.
- **The makerfaire.in actors and scenes** are by Shaan Shoukath and twilighty-abhi ([Maker-Faire-Kochi/Website](https://github.com/Maker-Faire-Kochi/Website)). That repository has **no licence file**. It is used here, within the same organisation, as a pinned submodule and is not copied into this repo, and a licence has been requested.
- Never use the website's `machines` scene: it shows the live countdown to the event date.
- The Maker Faire Kochi logo and marks are covered by no licence here.
