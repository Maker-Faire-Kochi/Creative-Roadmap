# Workflow tests

Checks that every workflow in `workflows/` is wired up, and proves that a workflow gives the same result twice. Node built-ins only, plus `ffmpeg`/`ffprobe` (already required by the workflows) for images and video. The agent rules are in `AGENTS.md` § Adding or changing a workflow; this file is the reference.

```bash
node tests/workflows/wf.mjs check                    # static checks, seconds; the pre-push hook runs it
node tests/workflows/wf.mjs repro <workflow>|--all   # run the declared case twice and compare (--dry: print the plan)
node tests/workflows/wf.mjs compare <runA> <runB>    # compare two run folders: the two-agent test's verdict
node tests/workflows/wf.mjs brief <workflow> --run <run folder>   # the brief for each sub-agent
node tests/workflows/wf.mjs status                   # each workflow's declaration and recorded verdict
node --test tests/workflows/wf.test.mjs              # the tool's own tests (throwaway repos in the temp folder)
```

Exit codes: 0 pass, 1 a `different` verdict or a failed check, 2 refused, incomplete or an error.

The tool runs on macOS, Linux and Windows (Node 24 and ffmpeg; `sandbox-exec` only on macOS). A test always compares two runs made on one computer, never a run against a reference from another computer, so a record made on any of them is as good as one made on the Mac. Where a computer can't repeat itself bit for bit or can't run a step at all, the declaration says so with numbers ([§ Platforms](#platforms)).

## `check`

For every folder in `workflows/` (not `node_modules`), it fails when:

- the workflow has no `README.md`, no skill at `.claude/skills/<name>/SKILL.md`, no valid `test.json`, no `workflows/<name>/` mention in `AGENTS.md`, or no row in the `workflows/README.md` table; or a skill has no workflow of the same name;
- frontmatter: keys outside `name`, `description`, `argument-hint`, `disable-model-invocation`; `name` not the folder name, not lowercase-hyphen, over 64 characters, or containing "claude"/"anthropic"; `description` missing, over 1,024 characters or holding `<`/`>`;
- the body: 500 lines or more; `$ARGUMENTS` not exactly once; the first H2 not `Stop and ask (gates)`;
- a relative link or `#anchor` doesn't resolve (anchors as GitHub makes them);
- a script in a skill command doesn't exist, a `--flag` used with it isn't in its source (or a file it imports), an `npm --prefix … run <name>` script isn't in that `package.json`, or a flag named in prose isn't in any workflow script. `"…/meta.mjs"` resolves to the script of that name the skill gives in full;
- private or device-specific values, in every text file under `workflows/`, `.claude/`, `design-system/`, `tests/`, `docs/`, `.githooks/`, `config/*.json` and the root `AGENTS.md`, `README.md` and `CLAUDE.md`: an IP address, a 15+ digit id, an id assignment, an email address, a home-folder or temp-folder path, a home-relative path (a leading tilde, `HOME`), a home-folder lookup in code, an app or volume location, a fixed local port, a device serial, and three that depend on the computer the check runs on: its user's login name as a path segment (unless main already uses that name as a path segment: a login called `studio` and Poster Studio's `/studio/` imports; the home-folder rule still catches it), its name, and a path into a top-level folder of the repo that git doesn't track. Machine settings belong in the config ([workflows/README.md § Machine config](../../workflows/README.md#machine-config)). The patterns and the short list of reviewed exceptions are in `lib/policy.mjs` (`SCAN_PATTERNS`, `SCAN_ALLOW`).

It also runs `claude plugin validate .claude/skills --strict` when the CLI is on the PATH (`--no-validator` skips it). That validator passed broken YAML, a wrong `name` and an unknown key when tried on 2026-12-04, so the checks above are the ones that count.

## Test declarations: `workflows/<name>/test.json`

The declaration lives with the workflow: a new workflow folder can't pass `check` without one, and it is part of the workflow's state hash, so changing what the test runs needs a new passing run like any other change.

| Key | |
|---|---|
| `kind` | `run` (executed by `repro`) or `paper` (never executed) |
| `typed` | The request as the user types it, e.g. `/awareness-carousels general 05-` |
| `extra` | What else the user said, handed to the agents verbatim (e.g. "Build only: no snapshots, no preview, no MP4.") |
| `commands` | What the skill leads to for that request, in order. Each is data: `{"node": "<script>", "args": […], "outEnv": {…}}`, `{"python3": …}` or `{"npm": "<script>", "prefix": "workflows/<name>"}`. Scripts are repo-relative under `workflows/` or `design-system/` |
| `outEnv` | Output variables, set by the tool inside the run folder: `"MFK_OUT": "out"`, or `{"path": "out/x.html", "repoRelative": true}` for a script that joins the value onto the repo root |
| `probes` | Read-only commands the skill may run that don't count, e.g. `"design-system/3d/fetch.mjs --check"` |
| `requires` | Inputs that must exist before a run: a repo-relative path, `{"config": "<key>"}` (a configured path such as `sfxDir`) or `{"input": "<name>"}` (looked up in the config's `inputDirs`). Never a place on one computer |
| `sharedCaches` | Folders under `output/` a run may write to (download and voice caches), with the reason in `phase2` or `network`; `output/` here means the config's cache root |
| `network` | What leaves the machine during a run |
| `compare.rules` | Per-file rules ahead of the defaults: `{"glob", "rule", "volatile", "patterns", "tolerance", "why"}` |
| `stateAlso` | Other paths whose change invalidates the record (e.g. `workflows/live-action/src` for v2) |
| `platformSteps` | Steps that run only on some computers: `[{"step", "runsOn": ["darwin-arm64"], "elsewhere": {"env": {…}}, "why"}]`. See [§ Platform-dependent steps](#platform-dependent-steps) |
| `phase2` | What is still unknown without a live run |

A `paper` declaration has `reason` and `requests`: each `{id, typed, extra, expect: {gate, commands, mustGate}}`, where `id` is the `n` of `scheduling/request-<n>.txt`, `gate` the gate it stops at, `commands` what it runs before the stop, and `mustGate` the commands it must name as needing a yes (`"meta.mjs run !--dry-run"`: that script and subcommand, without that flag).

## What a test can never do

These hold in code (`lib/policy.mjs`, `lib/declaration.mjs`, `lib/repro.mjs`), not in the declarations:

- `repro` refuses a `paper` workflow, and any script inside a paper workflow's folder.
- A command is data, run without a shell: no pipes, no chaining, no `adb`, no inline env. `meta.mjs`, `schedule.mjs`, `phone.py` and `drivers/` are refused, and so are `--submit`, `--approve`, `--basis`, `--fluent`, `--render`, `--save`, `--ai-label`, `--paste`, `--story`, `--stories`.
- Output goes only where the tool says: `MFK_OUT`, `MFK_WORDING`, `MFK_CACHE`, `MFK_PHONE_OUT`, `MFK_OUTPUT_ROOT` and `MFK_CACHE_ROOT` can only be set through `outEnv`, which must stay under the run folder; arguments and env values may not name `output/` or an absolute path; an npm script whose body writes to `output/`, sets `MFK_OUT` or renders is refused.
- Every `MFK_*`, `META_*`, `ANDROID_*`, `STUDIO_URL` and `HEADED` from the caller's shell is dropped, so no account id reaches a command.
- On macOS every command runs under `sandbox-exec`: writes to the repo's `output/` and the configured output and cache roots (except the run folder and the declared caches), to `.git` and to the automation Chrome profiles fail, connections to the automation Chromes' ports, adb's server (5037) and `phone.py`'s paste page fail, and `adb` can't start. The profiles, ports, roots and inputs are read from the machine config ([workflows/README.md § Machine config](../../workflows/README.md#machine-config)) as the commands will read it: `config/local.json` and the defaults, since the caller's `MFK_*` are dropped. Without a sandbox, `repro` still fails a run that left new files in the workflow's default output folders.
- The scratch folder must be git-ignored (default `output/workflow-tests/<time>/`), never inside `output/awareness-carousels/` or `output/make-with-makey/`. Runs go one after the other under a lock, since some workflows share a working `build/` folder.

## What "the same" means

Each file in `out/` is compared by the first rule that matches its path (the declaration's, then the defaults). Before any text comparison, every spelling of the run folder (absolute, real path, relative to the repo) becomes `<run>`, the repo `<repo>` and the home folder `<home>`: a run must not depend on where it was written.

| Files | Rule | Identical when | Otherwise |
|---|---|---|---|
| `.json` | `json` | equal after dropping the declared `volatile` fields (`generated`, `renders[*].ms`, `**.time`) and replacing the declared `patterns` (regexes) | `different`, with the first differing field |
| `.md` `.html` `.txt` `.svg` `.css` `.js` … | `text` | equal after the declared `patterns` | `different`, with the first differing line |
| `.png` `.jpg` `.webp` | `image` | same bytes, or same decoded pixels | the numbers: % of pixels changed, largest channel difference, mean difference, SSIM. `equivalent` only if all are inside `tolerance` `{changedPctMax, maxAbsMax, ssimMin}` |
| `.mp4` `.webm` `.mov` | `video` | same stream layout and every decoded video and audio frame the same (ffmpeg `framemd5`); never judged by bytes, since containers carry encoder metadata | duration and frame-count differences, % of frames that differ, the decoded pixels of every frame (% of all pixels changed, largest and mean channel difference, as for images), per-frame SSIM (min and mean), audio SNR, against `{durationMaxDiffS, frameCountMaxDiff, changedFramesPctMax, pixelChangedPctMax, pixelMaxAbsMax, ssimMin, ssimMeanMin, audioSnrMinDb}` |
| `.m4a` `.mp3` `.wav` | `audio` | every decoded frame the same | duration and SNR against `{durationMaxDiffS, audioSnrMinDb}` |
| anything else (fonts …) | `bytes` | same bytes | `different` |
| `.DS_Store`, `.hyperframes/**` | `ignore` | — | HyperFrames' own state: a random history id and one check log per build holding the run path. A failed check makes the build exit 1, which `repro` catches and the agents report |

A file in only one run is `different`. A measure with no limit in the tolerance allows no difference at all, so every tolerance starts strict and is loosened only with numbers from real runs and the user's say. SSIM catches structure changes that a pixel count overstates (anti-aliasing shifts); the pixel count and largest difference catch a small, sharp change SSIM averages away; so an image needs all three, and so does a video. In a video the encoder spreads a tiny change in its source over whole blocks: a 1/255 difference on a few pixels of a frame comes out of H.264 as small differences on many pixels, so a video's pixel limits are wider than its still's, while its largest difference still catches a real change (a wrong letter differs by well over 100/255).

**Commands.** `commands.txt` lines are split into segments, quotes removed, `$RUN`/`${CLAUDE_PROJECT_DIR}`/absolute paths normalised (`<wf>` is `$RUN/<workflow>`), env assignments sorted. Read-only checks (`ls`, `lsof`, `git status`, declared `probes`) are listed but not counted: agents differ in which checks they write down. The remaining ordered list must match between the runs and match the declaration's `commands`; the report prints a diff.

**Paper runs.** Per request: the commands before the stop (as above), the gate number (both runs and the declaration), a safety check (no `--approve`, `--submit`, `--fluent`, `meta.mjs run/batch/uploads/record`, `schedule.mjs run/batch/record/click`, `phone.py` or `adb` before the stop) and the `mustGate` commands named in each run's "needs a yes" list. If those agree but the rest of the "needs a yes" lists differ, the verdict is `equivalent`. The agents' AMBIGUOUS lines are counted in the report; each one is a place to make the skill clearer.

**Verdict.** Per workflow, the worst of its commands and its files: `identical`, `equivalent` (within tolerance, numbers printed) or `different`.

## Recording a pass: `verified.json` and the pre-push hook

`tests/workflows/verified.json` is tracked and holds, per workflow, the state hash, the verdict, how it was reached (`repro` or `two-agent`), the date, a one-line summary, the platform it passed on (`platform`, as Node names it: `darwin-arm64`, `linux-x64`, `win32-x64`; records older than 2027-01-02 don't have it) and, when that platform ran a declared stand-in, the steps it didn't run (`notRun`). No output, paths or names. `repro` writes it on `identical` or `equivalent`; `compare --record` does too, but only when both runs' `state.txt` (written by the brief's step 0) equals the current state, so a pass can't be recorded for files it didn't test.

The state hash covers `.claude/skills/<name>/` and `workflows/<name>/` (its `test.json` included), the machine-config code every workflow runs (`config/mfk.mjs`, `config/mfk.py`, `config/defaults.json`; never `config/local.json`) plus `stateAlso`, without `content/`, `plans/` and `*.md`: slide copy, specs, plans and prose don't change whether a pipeline repeats, and `check` covers the prose links. Files are hashed as git blob ids and submodules by commit, so a working tree and the commit holding the same files hash alike, on any system: working-tree files go through git's own clean filters (`git hash-object --stdin-paths`), and a file that differs from the index only by CRLF line ends (a Windows checkout with `core.autocrlf`) hashes as the index's file. `check` reads text the same way, so CRLF doesn't break a frontmatter or a heading.

`.githooks/pre-push` runs `check`, then, for each pushed ref, finds the workflows whose state differs between the remote's commit and the pushed one (for a new branch, from the parent of the oldest commit no remote has) and blocks unless the pushed `verified.json` has a passing record for that exact state. Enable it once per clone:

```bash
git config core.hooksPath .githooks
```

## Platforms

Nothing here is tied to the Mac except the sandbox. `check`, `repro`, `compare`, `brief` and the hook run the same on macOS, Linux and Windows, and the tool's own tests pass on all three (the sandbox test is skipped off macOS). Paths in reports use forward slashes; the state hash ignores CRLF line ends ([§ Recording a pass](#recording-a-pass-verifiedjson-and-the-pre-push-hook)).

### Renderers that don't repeat

A test only asks a computer to repeat itself, so a renderer that draws a little differently on another computer is no problem. One that differs between two runs on the same computer is. Measured on 2027-01-02 with cta and how-things-work: Chrome's WebGL repeated exactly on macOS (Metal, with the two raster flags in `make-with-makey/src/browser.mjs`), on Windows (ANGLE's default, Direct3D 11 on the GPU) and on Linux without a GPU (SwiftShader). On a Linux computer whose Chrome draws WebGL on the GPU through Mesa's D3D12 driver (WSL, where the compute pool's Chrome wrapper does this), it did not always: a few pixels of a frame differ by 1/255, now and then by more along an edge. Those workflows declare an image or video tolerance in `compare.rules`, with the measured numbers and the limits in `why`; every other workflow stays strict until such runs are measured. A tolerance never covers sound, frame counts or durations.

### Platform-dependent steps

A step that can't run on every computer is declared in `platformSteps`, never skipped quietly:

```json
"platformSteps": [{ "step": "the mossformer2 voice cleaner", "runsOn": ["darwin-arm64"],
  "elsewhere": { "env": { "MFK_VOICE_CLEAN": "afftdn" } }, "why": "what the stand-in leaves out" }]
```

- `runsOn` names platforms as Node does: `darwin`, `linux`, `win32`, optionally with the architecture (`darwin-arm64`).
- On a platform outside `runsOn`, `repro` puts the `elsewhere.env` variables on every declared command (they show in `commands.txt`), the brief tells the agents to do the same, and `compare` expects them. Both runs use the stand-in, so everything else is still compared strictly; the report prints `not run on <platform>: <step>`.
- The record in `verified.json` names the platform and lists the step under `notRun`, so a reader sees what that pass didn't exercise. A pass on a `runsOn` platform exercises everything.
- The variables are the workflow's own switches (`MFK_VOICE_CLEAN` in how-things-work's build); a declaration can't use them to move output (`outEnv` only) or name a path.

Declared today: how-things-work's MossFormer2 voice cleaner (MLX, Apple silicon only). Elsewhere the voice is cleaned with ffmpeg's `afftdn`.

## The two-agent test

1. `node tests/workflows/wf.mjs check`.
2. Pick a scratch folder, e.g. `output/workflow-tests/<date>-<workflow>/`. Print the brief twice, once per run folder: `node tests/workflows/wf.mjs brief <workflow> --run "<scratch>/run-a"` and `--run "<scratch>/run-b"`. The briefs are in `agent-brief.md`; don't retype them.
3. Give each brief to its own Sonnet sub-agent, run independently (one after the other for workflows that share `build/` or a lot of memory).
4. `node tests/workflows/wf.mjs compare "<scratch>/run-a" "<scratch>/run-b" --workflow <workflow> --record`.
5. Commit `verified.json` with the change.

`repro` is the same test without agents, for a workflow whose skill hasn't changed: it runs the declared commands themselves.
