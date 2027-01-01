# Workflows

Repeatable pipelines for Maker Faire Kochi campaign content. Each one has its own runbook; read it before running anything.

| Workflow | What it does | Runbook |
|---|---|---|
| `awareness-carousels/` | Renders the awareness carousels (19 topics, post + story) in English and in Manglish in the pre-event look (Studio Sans cover, framed 3D illustration slides, CTA with the event date from `content/event.json` and the logo), packages the gallery and contact sheets, runs layout QA. Designs A–E retired 2026-12-16 | [README](awareness-carousels/README.md) |
| `motion-posters/` | Renders a motion poster per awareness topic (post + story, 12–18-second stories, a beat per slide) in six looks. Each beat sets the slide's full sentence in the Poster Studio letters, and a 3D tableau acts it out: CC0 models and the beam kit from `design-system/`, plus the official Makey and the makerfaire.in actors (git submodules). The camera moves on every text change | [README](motion-posters/README.md) |
| `live-action/` | Turns live-action footage (a maker or organiser talking to camera) into a story: a Poster Studio opener (white on red), the footage with its own sound and tilted red-on-white Anton subtitle cards (Manglish or English), timed **moments** on stressed words (photo cutouts, design-system 3D, the year in 3D, the official logo), then the General end card (a motion poster's sign-off, now the event date) or a CTA end card with QR codes. Built and rendered with HyperFrames from one spec per story | [README](live-action/README.md) |
| `how-things-work/` | The *How things work* series: a presenter shows a machine; each topic is a live Three.js illustration (our own geometry on the 3D standard) then real footage of him and the machine; his voice with Anton captions throughout; HOW THINGS WORK opener with the EP stamp, white-red slide, optional CTA variants, event end card, grid cover. The voice is cleaned of noise. Tools for the clip survey, Malayalam transcription and the stutter check. **Carousels** of an episode's 3D machine | [README](how-things-work/README.md) |
| `make-with-makey/` | Make with Makey's main look, the comic print ("fusion"), and its design guideline ([DESIGN.md](make-with-makey/DESIGN.md)): the official Makey in halftone print with a light-blue brush outline on the painting's indigo ground, REGISTER NOW with misregistered plates, yellow caption box, sparkles, QR and lockup. Six layout archetypes dealt by kept random strings; post and story stills from one spec, every QR decoded back. Also session covers, and **carousels** ([CAROUSELS.md](make-with-makey/CAROUSELS.md)) | [README](make-with-makey/README.md) |
| `make-with-makey-8bit/` | Make with Makey's 8-bit dimension: pixel-art posts, stories and 8-second motion stories from one spec, with 8-bit sound, and carousels over one landscape, with the kit's Makey in the kit's worlds, every QR decoded back; plus the dimension-shift reel, where Evil Makey blasts the comic Makey into pixels. The kit is in the repo (`assets/Makey-8bit-Universe`) | [README](make-with-makey-8bit/README.md) |
| `event-announcements/` | General event news (registrations, call for makers, workshops, volunteer calls) from one spec each: post and story stills in four ideas that take any 2–4 word headline (snake boats, fishing net, op-art stripes, letter blocks), and a story-only block-print tea stall, QR decoded back; carousels in the awareness look; motion stories with music when asked | [README](event-announcements/README.md) |
| `road-to-maker-faire/` | Posters and motion stories for the stops of the Road to Maker Faire Kochi series, one spec per stop: the general `road` idea (an autorickshaw lays the road and the words, carrying beams, a toolbox or a 3D printer) and three 3D printing ideas made for Trivandrum (`layers`, `lighthouse`, `walkout`). Post and story stills, review frames, captions, a review page and QA; the film with music when asked | [README](road-to-maker-faire/README.md) |
| `makey-animations/` | Makey's moves on a transparent ground (`slide`, `parachute`, `spring`; WebM/HEVC/ProRes with alpha, GIF, APNG) and fusion-look CTA end cards (1080×1920, 6 s, MP4 with SFX): Makey arrives with a move, lands on REGISTER NOW or springs out of the QR, the text and QR pop in | [README](makey-animations/README.md) |
| `cta/` | Every call-to-action card (1080×1920, MP4 with sound) from one command: the Maker Faire Kochi track, where Makey acts out the news with a high striker, a unicycle or a slingshot and the QR lands; and the existing cards of Make with Makey (comic and 8-bit), the announcements, live action and BuilderInside, each run by its own workflow's generator | [README](cta/README.md) |
| `make-with-makey-pre-event/` | The sprint's pre-event campaign in one look: Poster Studio callout and CTA, the media team's red frame with one 3D illustration and one statement inside. Renders the Who is Makey, Stay tuned and What it is carousels, and gathers them with the motion posters (motion-posters specials 22–25) and the finished Coming soon callout on a review page and a self-contained share file | [README](make-with-makey-pre-event/README.md) |
| `builder-inside/` | BuilderInside × Maker Faire Kochi reels from a maker's clips and socials: transcribe, keep the chosen parts, stitch, remove the noise from the voice, add the frame, the name and socials card and live captions, end on the call to action. Half-size draft first; real people's specs and footage stay out of git. **Carousels** from the same clips | [README](builder-inside/README.md) |
| `media-team-meetup/` | The media team's meetup poster (1920×1080, red and white): the official Makey with a clapperboard, date, time, venue | [README](media-team-meetup/README.md) |
| `profile-pictures/` | Round-crop profile pictures with the official Makey for chat groups and accounts, several options per spec, with a sheet at chat-list size | [README](profile-pictures/README.md) |
| `difference-reels/` | A trial series of reels in the "what's the difference?" trend: per pair, "This is X.", "This is Y.", "What's the difference?" with Makey turning between the pictures, then each definition over its pictures, with one voice clip per line (Malayalam or English). Paper ground, Anton labels, red only for the question. Wording and voices are not approved | [README](difference-reels/README.md) |

## Carousels

**Carousels are part of the workflow they belong to, never a workflow of their own** (user, 2026-12-28). Say "carousel" to the workflow's skill, or run its `src/carousel.mjs`:

| Carousel about | Ask | Command | The words are in |
|---|---|---|---|
| Maker Faire Kochi in general (19 topics) | `/awareness-carousels 05` | `awareness-carousels/src/build.mjs` | `awareness-carousels/content/topics.mjs` |
| Event news | `/event-announcements carousel registrations-open` | `event-announcements/src/carousel.mjs` | `event-announcements/content/carousels/` |
| Make with Makey, comic print | `/make-with-makey carousel challenge-1` | `make-with-makey/src/carousel.mjs` | `make-with-makey/content/carousels/` |
| Make with Makey, 8-bit | `/make-with-makey-8bit carousel week-2` | `make-with-makey-8bit/src/carousel.mjs` | `make-with-makey-8bit/content/carousels/` |
| A machine, from its episode | `/how-things-work carousel laser-cutter` | `how-things-work/src/carousel.mjs` | the episode's spec, key `carousel` |
| A maker, from their reel | `/builder-inside carousel <slug>` | `builder-inside/src/carousel.mjs` | the reel's private spec, key `carousel` |
| The sprint, before it started (red) | `/make-with-makey-pre-event` | `make-with-makey-pre-event/src/build.mjs` | `make-with-makey-pre-event/content/pieces.mjs` |

## New every time

For posters, motion posters and call-to-action cards (`event-announcements`, `make-with-makey`, `make-with-makey-8bit`, `motion-posters`, `road-to-maker-faire`, `cta`, `makey-animations`), people expect something new each time they ask, and most of all when they ask for something new or type `/creativity` (user, 2026-12-29). Handing back a sample, an existing idea "with a few tweaks", or a direction they already turned down is the failure this section exists to stop. The rule is in the root `AGENTS.md`; this is the method, from Lenny's Newsletter, "How to turn your AI into a world-class designer" (Anshu Chimala, 1 Sep 2026). It changes the idea, never the guidelines: the direction's fonts and colours, the official Makey, the official lockups, no invented facts and no generated images all still hold.

1. **The "already made" list.** Before any idea, list what may not come back: every idea, move, archetype, world, layout, scene and sample the workflow has (its runbook's idea list, `content/` specs, `src/` ideas or moves, and those of the workflows it reuses), its rejected ideas, and everything the user has already seen, picked or turned down.
2. **Randomness from outside the model.** Draw three long random strings with a script (the system's random source; never make them up). The model can't act randomly, so the strings decide.
3. **An outside inspiration per string.** Read each string's characters as numbers (each modulo the number of choices) and let it pick a world, then one specific thing in it: Kerala's boats, nets, temples, festivals and markets; toys and fairground rides; old machines and workshop tools; print, signage and packaging; maps, diagrams and blueprints; science and the sky; nature and weather; sport and games; stage, film and puppetry; music and instruments; kitchens and food; transport and roads; architecture and building sites; post, tickets and stamps; craft; code and electronics. Specific means a Chinese fishing net's counterweights or a level crossing's barrier, never "Kerala" or "festival". The string also picks how that thing carries the words, what Makey does, the composition and the ground.
4. **Broad before deep.** Write at least twelve one-line directions inside the workflow's look; the look, lettering, palette, Makey, lockups and the stage, model and animation code are the ingredients, never an existing idea itself. Drop any that is on the "already made" list or close to it (the same mechanism or main object in another style counts as the same), repeats another, or breaks a brand rule. Show three, two lines each (what you'd see, why it fits), and let the user pick, mix or ask for more.
5. **Build the picked one** as a draft with the workflow's own scripts and gates. If they can't make it yet, add it as a new idea, move or archetype beside the existing ones, and keep its string in the spec where the workflow has a field for random strings.
6. **A fresh critic, until 9/10.** Render a still or a frame sheet and give a critic sub-agent only that image's path: no brief, code, copy, earlier pictures or critiques, the same prompt every round (`make-with-makey-pre-event/content/critic.md` is the house critic). It lists the biggest gaps and scores out of 10; take the fixes that stay on brand. Repeat until 9 or more. A round with no gain calls for a bolder change where the first gap points, not a stop; after three such rounds in a row, show the best with its honest score and what holds it back. The bar is never written into the critic's prompt.
7. **Subtract.** Remove every element that adds nothing: extra labels, shapes, decoration, glows and gradients the look doesn't have.

## Skills and tests

Each workflow also has a Claude Code skill of the same name at `.claude/skills/<name>/SKILL.md` (type `/<name>`). It carries the order of steps and the human gates and calls the scripts; the runbook stays the reference.

Every workflow needs a test declaration too, `<name>/test.json`. `node tests/workflows/wf.mjs check` checks every workflow, its skill and both indexes; `repro` and `compare` prove a workflow gives the same result twice ([tests/workflows/README.md](../tests/workflows/README.md); the rules are in `AGENTS.md` § Adding or changing a workflow).

The flow is: **copy → render → QA → caption**; posting is done by hand (the scheduling workflows were removed on 2026-12-17).

## Conventions

- **Source in git, output out of git.** `workflows/` holds code, copy and plans. Everything generated (PNGs, gallery, ledgers, screenshots, upload copies) goes to `output/` (git-ignored; the config's `outputRoot`, [§ Machine config](#machine-config)). Most workflows read `MFK_OUT` (each runbook gives its default; the scheduling defaults to `output/awareness-carousels`, the carousels render to `output/awareness-carousels-pre-event`); set it to another folder to work on an older or scratch run. This repository is public: never commit generated artwork, schedules, screenshots, Meta account identifiers or anything from `output/`.
- **Guidelines first.** All artwork follows `guidelines/` and uses the fonts, colours and logos in `brand/` (see the root `AGENTS.md`). The renderers read them directly; don't copy tokens, fonts or logos into a workflow.
- **One source of truth per thing.** Slide copy: `awareness-carousels/content/topics.mjs` (English) and `topics-ml.mjs` (Manglish). Captions and keyword tags: `awareness-carousels/content/captions.md`; the hashtag pool: `../content/hashtags.json`. Generated copies of these (in `output/`) are never edited by hand.
- **Human gates.** A person approves the copy on the artwork before it is final; an Instagram caption needs no approval (user, 2026-12-28). Agents record approvals; they never invent them.
- **Prove changes by re-rendering to a scratch folder** (`MFK_OUT=/tmp/x node src/build.mjs 05-`) and comparing with `cmp`; the renderer is deterministic, so unchanged inputs give byte-identical PNGs.

## Requirements

The motion posters also use `design-system/` (the 3D standard, the model library, the motion language): run `npm install` there too.

Node 24+, Google Chrome (found at the standard place for your OS, or set `chrome` in the machine config), `ffmpeg`, Python 3. Run `npm install` once inside each workflow folder.

## Machine config

Nothing in a workflow, skill, spec, plan or test names a place on one computer. Everything that depends on the computer is read from one config, by the Node scripts (`config/mfk.mjs`) and the Python scripts (`config/mfk.py`) alike:

1. an environment variable, if set (the existing `MFK_*` variables and `CHROME_PATH` keep working);
2. `config/local.json`: this computer's values. It is git-ignored; copy `config/local.example.json` and keep only the keys that differ;
3. `config/defaults.json`: the tracked, generic defaults.

Relative paths are relative to the repo root; a leading `~` (home folder) works in `local.json` and in environment values, never in tracked files. `node config/mfk.mjs` prints every value and where it came from; `node config/mfk.mjs get <key>` prints one.

| Key | Variable | Default | What |
|---|---|---|---|
| `outputRoot` | `MFK_OUTPUT_ROOT` | `output` | Where each workflow's default output folder goes (`<outputRoot>/live-action/<slug>` …). `MFK_OUT` still picks one run's folder, as each runbook says. A plan's `output/…` source means this folder |
| `cacheRoot` | `MFK_CACHE_ROOT` | `output` | Download, voice and photo caches (`<cacheRoot>/live-action/_cache` …); `MFK_CACHE` still picks one workflow's cache |
| `inputDirs` | `MFK_INPUT_DIRS` (folders joined by `:`) | `["input"]` (git-ignored) | Where footage and other outside inputs live. Specs and plans name an input relative to these folders (`"src": "interviews/C0002.MP4"`), searched in order; a missing input stops the build with a message naming this key |
| `sfxDir` | `MFK_SFX_DIR` | `assets/sfx` (git-ignored; `node assets/setup.mjs` fills it) | The SFX library (Pixabay licence, listed in `assets/sfx.json`) used by live-action, how-things-work and difference-reels |
| `whisperModel` | `MFK_WHISPER_MODEL` | none | whisper.cpp's `ggml-large-v3.bin`, for `breaks.mjs --whisper` and `transcribe.mjs` |
| `chrome` | `CHROME_PATH` | the standard install place | Google Chrome's binary |
| `automation.meta.profile`, `.port` | `MFK_META_PROFILE`, `MFK_META_PORT` | `output/chrome-profiles/meta`, 9333 | Unused since the scheduling workflows were removed (2026-12-17); kept so older configs still load |
| `automation.social.profile`, `.port` | `MFK_SOCIAL_PROFILE`, `MFK_SOCIAL_PORT` | `output/chrome-profiles/social`, 9334 | Unused (as above) |
| `phone.pastePort` | `MFK_PASTE_PORT` | 8765 | Unused (as above) |
| `previewPort` | `PORT` | 4173 | The design-system 3D specimen server |

Account identifiers are never config and never committed. `node tests/workflows/wf.mjs check` fails on a home-folder path, a user or computer name, a fixed port, an app location or a path into an untracked folder in any committed workflow file, skill, test or doc.

On a fresh clone: run `node assets/setup.mjs` once. It gets the submodules, packages and sound effects and builds the 3D stage; run it again after pulling, so an old stage is rebuilt. Then put your footage in `input/` (or point `inputDirs` at it). Only transcription needs more: `whisperModel` in `config/local.json`. What each asset is: [`assets/README.md`](../assets/README.md).

## Colour in video

The campaign red is `#EA002A` (Make:'s style guide, PMS 185; the user, 2026-12-24) in every still and every video; the official logo files keep their own `#ED1C24`. ffmpeg turns PNG frames into video with the BT.601 matrix and no label unless told otherwise, and players then show the red as a bright orange-red (`#ED1C24` showed as `#FE3924`). So every encoder here passes `-vf scale=out_color_matrix=bt709:out_range=tv` with the `bt709` colour labels (2026-12-24). Keep both in any new encoder, and check a frame as a player shows it, not as ffmpeg decodes it.
