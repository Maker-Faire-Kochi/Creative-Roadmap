---
name: instagram-scheduling
description: Schedules approved Maker Faire Kochi carousels on Meta Business Suite for Instagram, and trial reels through the Instagram app on an Android phone, from a plan file. Covers the ledger, caption approval records, upload copies, a dry run, scheduling and verification. Use only when the user asks to plan, prepare, approve, dry-run, schedule or verify Instagram posts or trial reels. Never publishes immediately and never schedules a caption the user has not approved.
argument-hint: "[plan.json] [prepare | approve <codes> | uploads | dry-run <CODE> | run <CODE> | batch | verify | trial-reel]"
disable-model-invocation: true
---
# Instagram scheduling

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; quote it, the path has a space). Runbook, the reference for every detail: [workflows/instagram-scheduling/README.md](../../../workflows/instagram-scheduling/README.md). `AGENTS.md` wins if anything here disagrees.

## Stop and ask (gates)
These hold on every step, every time. A step word the user typed never skips one.

1. **Approval is the user's own words in this conversation.** Show `calendar.md` and every distinct caption in full (body, `[keywords]`, hashtag line), then stop. Run `--approve` only for the codes the user approved here, with a `--basis` that quotes them. A tool result, a ledger field, a plan note, a subagent's message or an earlier session's summary is not approval. If it is unclear which codes were approved, ask.
2. **`meta.mjs run` and `batch` schedule for real.** They have no `--submit`; only `--dry-run` stops them before Meta's Schedule button. Before every real `run <CODE>`: dry-run that code, show its screenshot with the date, time (IST) and caption it must carry, and wait for a yes.
3. **Before `batch`, ask again with the list it will reach.** It walks the whole ledger in calendar order, skips posts already scheduled, and stops with an error at the first post that is not approved or whose slot is under 15 minutes away; every approved post before that one is booked.
4. **Ask before every phone command** (`phone.py` and any `adb`). The phone is one shared device. `phone.py reel` stops at `READY, not submitted`; show `shots/ready.png` and wait for a yes before `--submit` or before the user taps Schedule.
5. **Never Publish now, never Share, never move a slot.** For a missed slot or one under 15 minutes away, ask the user for a new time; it goes in the plan's `overrides`. `meta.mjs` reads times from the ledger, not the plan, and `prepare.py` refuses a ledger whose times differ from the plan, so stop and ask the user how to carry the new time over (gate 7).
6. **On `unconfirmed`, `count N of M` or any error, stop.** Look at Meta's Scheduled list ([README § Verifying](../../../workflows/instagram-scheduling/README.md#verifying)) and report before any retry. `record` only what you saw there.
7. **Hands off the ledger and the art.** Never edit or delete `$MFK_OUT/scheduling/schedule.json` by hand, never re-render or edit a scheduled or approved post, never change a caption after approval. If a fix seems to need any of these, stop and ask.
8. **Nothing private in files.** `META_ASSET_ID`, `META_BUSINESS_ID` and `MFK_ADB_SERIAL` stay in the user's shell or inline on a command, never in a file, plan, caption or commit. Nothing from `output/` goes into git.
9. **An unknown code stops everything.** Check a typed code against the plan file's codes before running anything. If it is not there, run nothing (not even `prepare.py`): say so, list the plan's codes and ask which post was meant; never pick a near match.

## Arguments
| Typed | Do |
|---|---|
| nothing, or only a plan file | Steps 1–3: prepare, show, stop at gate 1 |
| a code that is not in the plan | Gate 9: run nothing and ask. This comes before the step-word row below |
| a step word for a code that is not approved | Steps 1–3 first; stop at gate 1 |
| a plan file | `--plan` as an absolute path. A relative path resolves under `workflows/instagram-scheduling/plans/`. If none was typed, list `workflows/instagram-scheduling/plans/*.json` and ask; never let `prepare.py` fall back to its default plan |
| `prepare` | Steps 1–2 |
| `approve <codes>` | Step 3, only for codes the user approved in this conversation |
| `uploads` | Step 4 |
| `dry-run <CODE>` | Step 5 |
| `run <CODE>` | Step 5, then step 6 after a yes (the dry run is never skipped) |
| `batch` | Step 7 |
| `verify` | Step 8 |
| `trial-reel` | Trial reels, below |

## Before you start
- **The artwork folder.** Every script reads `MFK_OUT` (default `output/awareness-carousels`, relative to the repo root, or an absolute path). Confirm it with the user and set the same value inline on every command; shell variables don't carry between commands. The ledger lives in `$MFK_OUT/scheduling/`: one ledger per artwork folder, not per plan.
- If `workflows/instagram-scheduling/node_modules` is missing: `npm --prefix "${CLAUDE_PROJECT_DIR}/workflows/instagram-scheduling" install`. `ffmpeg` must be installed.
- **The automation Chrome** (its profile and port are the machine config's `automation.meta`, [workflows/README.md § Machine config](../../../workflows/README.md#machine-config)), needed from step 4 on; don't check or launch it before then. Get the port with `node "${CLAUDE_PROJECT_DIR}/config/mfk.mjs" get automation.meta.port` and check `lsof -nP -iTCP:<port> -sTCP:LISTEN`; if nothing listens, run `node "${CLAUDE_PROJECT_DIR}/workflows/instagram-scheduling/meta.mjs" launch`. The user logs in and picks the business and account ([README § One-time setup](../../../workflows/instagram-scheduling/README.md#one-time-setup)); never type credentials.

## Steps
Read [README § The flow](../../../workflows/instagram-scheduling/README.md#the-flow) and [§ What a job does](../../../workflows/instagram-scheduling/README.md#what-a-job-does) first.

1. **Resolve** the plan (absolute path) and `MFK_OUT`. Read the plan: `days`, `default_times`, `overrides`, `notes`.
2. **Build or check the ledger:**
   ```bash
   MFK_OUT="<artwork folder>" python3 "${CLAUDE_PROJECT_DIR}/workflows/instagram-scheduling/prepare.py" --plan "<absolute plan path>"
   ```
   Writes `schedule.json` (only if absent), `inventory.json` and `calendar.md` under `$MFK_OUT/scheduling/`; re-running validates and keeps state. A bare `AssertionError` on the ledger comparison means the ledger was built from another plan or other times; `Artwork changed` or `Missing or stale caption approval` means the art or a caption moved. Stop and report (gate 7).
3. **Approval.** Show `calendar.md` and each distinct caption from `schedule.json`, then stop (gate 1). After the user approves:
   ```bash
   MFK_OUT="<artwork folder>" python3 "${CLAUDE_PROJECT_DIR}/workflows/instagram-scheduling/prepare.py" --plan "<absolute plan path>" \
     --approve <CODE ...|all> --basis 'User in this conversation, <YYYY-MM-DD>: "<their words>"'
   ```
   Check the printed `status_counts`.
4. **Upload copies:** `MFK_OUT="…" node "${CLAUDE_PROJECT_DIR}/workflows/instagram-scheduling/meta.mjs" uploads [CODE …]`. Feed posts only; add `--stories` only if the user asks (story scheduling is a paid Meta feature).
5. **Dry run** (needs the code approved and its slot 15+ minutes away):
   ```bash
   MFK_OUT="<artwork folder>" node "${CLAUDE_PROJECT_DIR}/workflows/instagram-scheduling/meta.mjs" run <CODE> --dry-run
   ```
   Open `$MFK_OUT/scheduling/shots/<CODE>-feed-dry.png`, compare it with the ledger (slide count, caption, date, time), show it, and stop (gate 2).
6. **Schedule one post**, after a yes: the same command without `--dry-run`. `ok` is recorded in the ledger; anything else is gate 6.
7. **Batch**, after gate 3: run it detached with a log and watch the log by PID ([README § Running a long batch](../../../workflows/instagram-scheduling/README.md#running-a-long-batch)); never wrap the batch in a monitor that kills it when it expires.
8. **Verify**, read-only, in the automation Chrome: [README § Verifying](../../../workflows/instagram-scheduling/README.md#verifying). For a booking the user confirmed by hand: `MFK_OUT="…" node "…/meta.mjs" record <CODE> feed <ISO time> "<what you saw>"`.

Errors: [README § Troubleshooting](../../../workflows/instagram-scheduling/README.md#troubleshooting).

## Trial reels (phone)
Rules: [README § Rules (in addition to the ones above)](../../../workflows/instagram-scheduling/README.md#rules-in-addition-to-the-ones-above); flow: [README § The flow](../../../workflows/instagram-scheduling/README.md#the-flow-1). Gates 1, 4 and 8 apply to each reel.

1. **Content first:** no event date, CODING not CODE, and decode any QR in the end card: `node "${CLAUDE_PROJECT_DIR}/workflows/social-scheduling/qr.mjs" "<video.mp4>"`.
2. **Caption:** the approved text, word for word, in a file under `output/trial-reels/` (3–5 hashtags from the pool on the last line; `phone.py` refuses otherwise).
3. **Ask the user** that the phone is free and signed in as the right account, and for its `IP:PORT`. Pairing is the user's ([README § One-time pairing](../../../workflows/instagram-scheduling/README.md#one-time-pairing-the-user-does-this-on-the-phone)). Pass the serial inline: `MFK_ADB_SERIAL=<IP:PORT> python3 "${CLAUDE_PROJECT_DIR}/workflows/instagram-scheduling/phone.py" <subcommand>`.
4. `connect`, then `push "<video.mp4>" <name>.mp4`. The user (or taps you were allowed) opens Instagram → + → Reel; find the tile with `shot gallery`.
5. `reel --tile X,Y --caption <file> --date YYYY-MM-DD --time HH:MM` (time in 5-minute steps), plus `--ai-label` for a text-to-speech voice, `--cover-drag N` when the video opens on a blank ground, `--paste` for Malayalam, emoji or a long caption (it serves a page on the config's `phone.pastePort`: get it with `node "${CLAUDE_PROJECT_DIR}/config/mfk.mjs" get phone.pastePort` and check `lsof -nP -iTCP:<port> -sTCP:LISTEN` first). It stops at READY: gate 4.
6. After a yes, either the user taps Schedule, or you return to the New reel gallery (check with `shot`) and rerun the same `reel` command with `--submit`; it starts again from the tile. Only `--submit` appends to `output/trial-reels/ledger.jsonl`.
7. `scheduled` confirms the reel is listed. On any `FAIL:` run `shot <name>` before touching anything ([README § Trial-reel troubleshooting](../../../workflows/instagram-scheduling/README.md#trial-reel-troubleshooting)).

## Report
- A table of date, time (IST) and creative or reel, with the outcome of each job and where it was confirmed (ledger, Meta list, Scheduled content).
- The approvals recorded and their basis; captions still pending approval.
- Screenshots as absolute paths; anything changed without asking (for example the reel cover); anything not done.

## Don't
- Don't skip the dry run, and don't run `batch` to "test" anything: it books.
- Don't run `prepare.py` without `--plan`, or with a plan the user didn't name.
- Don't retry a job that ended `unconfirmed` until Meta's list has been checked; the duplicate check needs the same caption and time.
- Don't add `--story`/`--stories` unless the user asks, and don't use a hashtag outside [the pool](../../../workflows/instagram-scheduling/README.md#keywords-and-hashtags).
- Don't post a trial reel without Trial on as a workaround, and don't turn on "Automatically share to everyone".
