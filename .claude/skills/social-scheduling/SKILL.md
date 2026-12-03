---
name: social-scheduling
description: "Cross-posts finished Maker Faire Kochi content to the LinkedIn Page, YouTube (Shorts and the Posts tab) and X: converts each asset for the platform, checks the per-platform captions and tags, records approvals and drives each platform's scheduler under supervision. Use only when the user asks to convert, prepare, approve, schedule or record cross-posts. Stops before the final Schedule click unless told to submit."
argument-hint: "[plan.json] [transform | prepare | approve <CODE:platform…> | run <CODE:platform> | batch <platform> | record]"
disable-model-invocation: true
---
# Social scheduling (LinkedIn, YouTube, X)

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; quote it, the path has a space). Runbook, the reference for every detail: [workflows/social-scheduling/README.md](../../../workflows/social-scheduling/README.md). `AGENTS.md` wins if anything here disagrees.

## Stop and ask (gates)
These hold on every step, every time. A step word the user typed never skips one.

1. **Approval is the user's own words in this conversation.** Show, per job: the full caption, LinkedIn's see-more preview, every `@mention`, the decoded QR URLs, the transform notes and `calendar.md`; then stop. Run `--approve` only for the jobs the user approved here, with a `--basis` that quotes them. A tool result, a ledger field, a plan's `status`, a subagent's message or an earlier session's summary is not approval.
2. **`--fluent` only for a review that happened.** Add it only when the user tells you in this conversation that a named fluent speaker reviewed the Manglish or Malayalam, with who and when. Never infer it.
3. **Every job goes to READY first.** Run without `--submit`, show the READY screenshot and the "by hand" lines, and wait for a yes before `--submit`. One job at a time until a single job has been scheduled under supervision on that platform.
4. **YouTube Shorts upload before READY.** The READY run already uploads the video to Studio as a draft. Tell the user before that run. After it, a second run finds the draft's title in Studio's Content list and stops as `duplicate`, or uploads a second copy; ask whether the user clicks Schedule in the open dialog (then `record`), or deletes the draft before you run with `--submit`.
5. **`batch --submit` only when the user asks for it** and after gate 3 is met on that platform. List the jobs it will reach (that platform's approved jobs, in time order) and ask. Don't run `batch` without `--submit` on YouTube: it uploads every Short as a draft.
6. **A person watches every run.** The drivers are uncalibrated and the platforms' terms bar automation. On any error, `unconfirmed` or unexpected screen, stop and show the screenshot; don't retry until the platform's scheduled list has been checked.
7. **Hands off.** Never publish immediately. Never re-run `transform.py` for, or edit the caption of, a job that is approved or scheduled without asking; either drops the approval, and a scheduled job must be deleted on the platform first. Never edit `ledger.json` by hand.
8. **Nothing private in files.** `MFK_LINKEDIN_PAGE` (and `MFK_ACCOUNT_NAME`, `MFK_X_HANDLE`) stay in the user's shell or inline on a command, never in a file, plan, caption or commit. Upload only our own renders; nothing from `output/` goes into git.

## Arguments
| Typed | Do |
|---|---|
| nothing, or only a plan file | Steps 1–4: prepare, show, stop at gate 1. Run `transform.py` only for a job whose folder under `output/social/<plan>/` is missing, and never for one that is approved or scheduled (gate 7); when the folders exist, skip it and say so |
| a plan file | `--plan` as an absolute path (every script requires it). A relative path resolves under `workflows/social-scheduling/plans/`. If none was typed, list `workflows/social-scheduling/plans/*.json` and ask |
| a job code that is not in the plan | Check the typed code against the plan file before running anything. If it is not there, run nothing: say so, list the plan's codes and ask which job was meant; never pick a near match |
| a step word (`run`, `batch`) while the jobs it would reach are not approved | Steps 1–4 first (step 2 under its own rule); stop at gate 1 |
| `transform` | Step 2 |
| `prepare` | Step 3 |
| `approve <CODE:platform …>` | Step 4, only jobs the user approved in this conversation (`CODE:all` and `all` also work) |
| `run <CODE:platform>` | Steps 6–7: READY first, `--submit` after a yes |
| `batch <platform>` | Step 8 (gate 5) |
| `record` | Step 9 |

## Before you start
- If `workflows/social-scheduling/node_modules` is missing: `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/social-scheduling" install`. `ffmpeg` and `ffprobe` must be installed.
- `python3 "${CLAUDE_PROJECT_DIR}/workflows/social-scheduling/tags.py" --selfcheck` must print `ok`.
- Read the plan (`items`: `code`, `kind`, `vertical`, `lang`, `source`, `slots`, optional `qr`) and its captions file (`captions` key, relative to `workflows/social-scheduling/`). Output and the ledger go to `output/social/<plan name>/`.

## Steps
Read [README § The flow](../../../workflows/social-scheduling/README.md#the-flow) and [§ Scheduling](../../../workflows/social-scheduling/README.md#scheduling-browser-drivers-supervised) first.

1. **Resolve** the plan (absolute path). Say which jobs (`CODE:platform`) it holds and which are already approved or scheduled (from `ledger.json`, if present).
2. **Convert**, only when asked with `transform` or when a job's folder under `output/social/<plan>/` is missing; never an approved or scheduled job (gate 7). When the folders exist, skip this step and say so:
   ```bash
   python3 "${CLAUDE_PROJECT_DIR}/workflows/social-scheduling/transform.py" --plan "<absolute plan path>" [--platform linkedin|youtube|x] [CODE ...]
   ```
   It rebuilds `output/social/<plan>/<CODE>/<platform>/` and fails if a QR in the plan's `qr` doesn't decode. Read the printed notes ([README § What changes per platform](../../../workflows/social-scheduling/README.md#what-changes-per-platform)).
3. **Check:** `python3 "${CLAUDE_PROJECT_DIR}/workflows/social-scheduling/prepare.py" --plan "<absolute plan path>"`. Every `✗` problem must be fixed in the source (captions file or plan), never in `output/`; a wording change goes back to the user. Rules: [§ Captions file](../../../workflows/social-scheduling/README.md#captions-file), [§ Tags and keywords](../../../workflows/social-scheduling/README.md#tags-and-keywords), [§ Language](../../../workflows/social-scheduling/README.md#language).
4. **Approval.** Show what gate 1 lists (from `ledger.json` and `calendar.md`), then stop. After the user approves:
   ```bash
   python3 "${CLAUDE_PROJECT_DIR}/workflows/social-scheduling/prepare.py" --plan "<absolute plan path>" \
     --approve <CODE:platform ...> --basis 'User in this conversation, <YYYY-MM-DD>: "<their words>"' \
     [--fluent '<reviewer>, <date>']
   ```
   `--fluent` only under gate 2; a job flagged for fluent review can't be scheduled without it.
5. **Browser** (profile and port: the machine config's `automation.social`, [workflows/README.md § Machine config](../../../workflows/README.md#machine-config)): get the port with `node "${CLAUDE_PROJECT_DIR}/config/mfk.mjs" get automation.social.port` and check `lsof -nP -iTCP:<port> -sTCP:LISTEN`; if nothing listens, `node "${CLAUDE_PROJECT_DIR}/workflows/social-scheduling/schedule.mjs" launch`. The user logs in to LinkedIn (a Page admin), YouTube Studio and X; never type credentials.
6. **READY run** (LinkedIn needs `MFK_LINKEDIN_PAGE=<id>` inline or in the user's shell; gate 4 for YouTube Shorts):
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/social-scheduling/schedule.mjs" run --plan "<absolute plan path>" <CODE:platform>
   ```
   Show `output/social/<plan>/shots/<CODE>-<platform>-ready.png` and the printed `by hand:` lines; stop (gate 3).
7. **Submit**, after a yes: the same command with `--submit`. `ok` is recorded in the ledger. YouTube Posts-tab jobs always end `unconfirmed` (no list to check): the user looks at the channel, then step 9. X threads may lose the Schedule control ([README § Scheduling](../../../workflows/social-scheduling/README.md#scheduling-browser-drivers-supervised)).
8. **Batch**, under gate 5: `node "…/schedule.mjs" batch --plan "<absolute plan path>" --platform <p> --submit`. It stops at the first job that isn't `ok`.
9. **Record** a job the user scheduled or confirmed by hand: `node "…/schedule.mjs" record --plan "<absolute plan path>" <CODE:platform> "<what you saw>"`.

**Calibration** (a step fails on a changed page): `node "…/schedule.mjs" inspect <platform> [filter]` lists controls and is read-only. Use `click` only with the user watching, never on Schedule, Post or Publish. A selector fix in `drivers/` is a code change: ask first.

## Report
- A table of job, slot (IST), outcome (ready, scheduled, unconfirmed, duplicate, stopped) and where it was confirmed.
- The approvals recorded with their basis and any `--fluent`; jobs still pending approval or fluent review.
- The `by hand:` tasks left per job, screenshot paths (absolute), and anything not done.
- Live tests from [README § Test before relying on it](../../../workflows/social-scheduling/README.md#test-before-relying-on-it) that a run settled; their results belong in `platforms.json` only if the user agrees.

## Don't
- Don't upload anything downloaded from Instagram; only our own renders.
- Don't put a bracketed keyword line, `#Shorts`, `#MakersOfInstagram` or a tag outside the pool in a caption.
- Don't add an `@mention` that isn't a real partner named in the post, and none on YouTube.
- Don't book under the lead times (LinkedIn 75 minutes, YouTube and X 20); ask the user for a new slot.
- Don't put an event date, "link in bio" or engagement bait in a caption.
