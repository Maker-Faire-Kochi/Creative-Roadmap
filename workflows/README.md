# Workflows

Repeatable pipelines for Maker Faire Kochi campaign content. Each one has its own runbook; read it before running anything.

| Workflow | What it does | Runbook |
|---|---|---|
| `awareness-carousels/` | Renders the awareness carousels (19 topics, post + story) in English and in Manglish in the pre-event look (Studio Sans cover, framed 3D illustration slides, CTA with COMING SOON and the logo), packages the gallery and contact sheets, runs layout QA. Designs A–E retired 2026-12-16 | [README](awareness-carousels/README.md) |
| `motion-posters/` | Renders a motion poster per awareness topic (post + story, 12–18-second stories, a beat per slide) in six looks. Each beat sets the slide's full sentence in the Poster Studio letters, and a 3D tableau acts it out: CC0 models and the beam kit from `design-system/`, plus the makerfaire.in actors (git submodules). The camera moves on every text change | [README](motion-posters/README.md) |
| `live-action/` | Turns live-action footage (a maker or organiser talking to camera) into a story: a Poster Studio opener (white on red), the footage with its own sound and tilted red-on-white Anton subtitle cards (Manglish or English, as spoken), then the motion posters' COMING SOON end card or a CTA end card with QR codes. Built and rendered with HyperFrames from one spec per story | [README](live-action/README.md) |
| `live-action-v2/` | v1 plus **moments** on stressed words, timed to the speech: photo cutouts (Vision subject lift, sticker edge), design-system 3D on a transparent ground, the year in 3D (CC0 digits plus a beam-built 7), the official logo growing. Transitions: a flash between clips; a plate exit or sweep into the end card. The footage framing stays locked | [README](live-action-v2/README.md) |
| `how-things-work/` | The *How things work* series: a presenter shows a machine; each topic is a live Three.js illustration (our own geometry on the 3D standard) then real footage of him and the machine; his voice with Anton captions throughout; HOW THINGS WORK opener with the EP stamp, white-red slide, optional CTA variants, event end card, grid cover. Tools for the clip survey, Malayalam transcription and the stutter check | [README](how-things-work/README.md) |
| `make-with-makey/` | Teasers for the Make with Makey build sprint: a Poster Studio callout (MAKE WITH MAKEY, white on red) driven in the real Studio, Makey as a cut-out, and a red-on-white COMING SOON block above the logo. Post and story stills, plus the Studio's 8-second loop when asked | [README](make-with-makey/README.md) |
| `make-with-makey-fusion/` | The Make with Makey fusion look and its design guideline ([DESIGN.md](make-with-makey-fusion/DESIGN.md)): the official Makey in halftone print with a light-blue brush outline on the painting's indigo ground, REGISTER NOW with misregistered plates, yellow caption box, sparkles, QR and lockup. Six layout archetypes dealt by kept random strings; post and story stills from one spec, every QR decoded back | [README](make-with-makey-fusion/README.md) |
| `makey-animations/` | Makey's moves on a transparent ground (`slide`, `parachute`, `spring`; WebM/HEVC/ProRes with alpha, GIF, APNG) and fusion-look CTA end cards (1080×1920, 6 s, MP4 with SFX): Makey arrives with a move, lands on REGISTER NOW or springs out of the QR, the text and QR pop in | [README](makey-animations/README.md) |
| `make-with-makey-pre-event/` | The sprint's pre-event campaign in one look: Poster Studio callout and CTA, the media team's red frame with one 3D illustration and one statement inside. Renders the Who is Makey, Stay tuned and What it is carousels, and gathers them with the motion posters (motion-posters specials 22–25) and the Coming soon callout (make-with-makey `coming-soon-tools`) on a review page and a self-contained share file | [README](make-with-makey-pre-event/README.md) |
| `difference-reels/` | A trial series of reels in the "what's the difference?" trend: per pair, "This is X.", "This is Y.", "What's the difference?" with Makey turning between the pictures, then each definition over its pictures, with one voice clip per line (Malayalam or English). Paper ground, Anton labels, red only for the question. Wording and voices are not approved | [README](difference-reels/README.md) |
| `instagram-scheduling/` | Schedules those carousels and their stories on Meta Business Suite (Instagram @makerfairekochi) from an approved plan; trial reels go through the Instagram app on an Android phone over wireless debugging (`phone.py`) | [README](instagram-scheduling/README.md) |
| `social-scheduling/` | Cross-posts the same content to the LinkedIn Page, YouTube (Shorts, Posts tab) and X: converts each asset for the platform (carousel → LinkedIn PDF / YouTube Posts / X thread; motion poster → Short + 4:5 video; live-action → video with SRT), checks per-platform captions and tags (pool shared with Instagram), records approvals, and drives each platform's own scheduler under supervision | [README](social-scheduling/README.md) |

Each workflow also has a Claude Code skill of the same name at `.claude/skills/<name>/SKILL.md` (type `/<name>`). It carries the order of steps and the human gates and calls the scripts; the runbook stays the reference.

Every workflow needs a test declaration too, `<name>/test.json`. `node tests/workflows/wf.mjs check` checks every workflow, its skill and both indexes; `repro` and `compare` prove a workflow gives the same result twice ([tests/workflows/README.md](../tests/workflows/README.md); the rules are in `AGENTS.md` § Adding or changing a workflow).

The flow is: **copy → render → QA → caption approval → schedule → verify**, then **cross-post** (convert, per-platform captions, approval, schedule).

## Conventions

- **Source in git, output out of git.** `workflows/` holds code, copy and plans. Everything generated (PNGs, gallery, ledgers, screenshots, upload copies) goes to `output/` (git-ignored; the config's `outputRoot`, [§ Machine config](#machine-config)). Most workflows read `MFK_OUT` (each runbook gives its default; the scheduling defaults to `output/awareness-carousels`, the carousels render to `output/awareness-carousels-pre-event`); set it to another folder to work on an older or scratch run. This repository is public: never commit generated artwork, schedules, screenshots, Meta account identifiers or anything from `output/`.
- **Guidelines first.** All artwork follows `guidelines/` and uses the fonts, colours and logos in `brand/` (see the root `AGENTS.md`). The renderers read them directly; don't copy tokens, fonts or logos into a workflow.
- **One source of truth per thing.** Slide copy: `awareness-carousels/content/topics.mjs` (English) and `topics-ml.mjs` (Manglish). Captions and keyword tags: `awareness-carousels/content/captions.md`. Schedules: `instagram-scheduling/plans/*.json` and `social-scheduling/plans/*.json`; cross-post captions: `social-scheduling/content/<plan>.md`. Generated copies of these (in `output/`) are never edited by hand.
- **Human gates.** A person approves the copy before artwork is final, and approves every caption before it is scheduled. Agents record approvals; they never invent them.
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
| `cacheRoot` | `MFK_CACHE_ROOT` | `output` | Download, voice and photo caches (`<cacheRoot>/live-action-v2/_cache` …); `MFK_CACHE` still picks one workflow's cache |
| `inputDirs` | `MFK_INPUT_DIRS` (folders joined by `:`) | `["input"]` (git-ignored) | Where footage and other outside inputs live. Specs and plans name an input relative to these folders (`"src": "interviews/C0002.MP4"`), searched in order; a missing input stops the build with a message naming this key |
| `sfxDir` | `MFK_SFX_DIR` | none | The SFX library (the HyperFrames media-use skill's `audio/assets/sfx`, Pixabay licence) used by live-action, live-action-v2, how-things-work and difference-reels |
| `whisperModel` | `MFK_WHISPER_MODEL` | none | whisper.cpp's `ggml-large-v3.bin`, for `breaks.mjs --whisper` and `transcribe.mjs` |
| `chrome` | `CHROME_PATH` | the standard install place | Google Chrome's binary |
| `automation.meta.profile`, `.port` | `MFK_META_PROFILE`, `MFK_META_PORT` | `output/chrome-profiles/meta`, 9333 | The Chrome profile and debugging port `meta.mjs` uses for Meta Business Suite |
| `automation.social.profile`, `.port` | `MFK_SOCIAL_PROFILE`, `MFK_SOCIAL_PORT` | `output/chrome-profiles/social`, 9334 | The same for `schedule.mjs` (LinkedIn, YouTube, X) |
| `phone.pastePort` | `MFK_PASTE_PORT` | 8765 | The page `phone.py --paste` serves to the phone |
| `previewPort` | `PORT` | 4173 | The design-system 3D specimen server |

Account identifiers (`META_ASSET_ID`, `META_BUSINESS_ID`, `MFK_LINKEDIN_PAGE`) and the phone's address (`MFK_ADB_SERIAL`) are not config: they stay in your shell, as the scheduling runbooks say. `node tests/workflows/wf.mjs check` fails on a home-folder path, a user or computer name, a fixed port, an app location or a path into an untracked folder in any committed workflow file, skill, test or doc.

On a fresh clone: put your footage in `input/` (or point `inputDirs` at it), and set `sfxDir` (and `whisperModel` for transcription) in `config/local.json`.
