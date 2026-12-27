---
name: media-team-meetup
description: "Makes the Maker Faire Kochi media team's meetup poster (1920x1080, General direction) from one spec per meetup: MEDIA TEAM MEETUP in Poster Studio letters, the official Makey with a clapperboard, date, time, venue and the official lockup, on red and on white. Use when the user asks for a poster for a media team meetup, or to change its date, time or venue."
argument-hint: "[YYYY-MM-DD] [time] [venue] [red | white]"
---
# Media team meetup poster

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/media-team-meetup/README.md](../../../workflows/media-team-meetup/README.md). `AGENTS.md` wins if anything here disagrees.

Direction: **General**. Say so in the report.

## Stop and ask (gates)

1. **Date, time and venue come from the user, each time.** If one is missing, ask. Never carry the last meetup's venue or time over.
2. **Scratch first.** Build to a scratch `MFK_OUT` (step 2), show both pictures and ask before building into the default folder.
3. **A check fails.** If the build exits 1, or a word is cropped or covered, stop and report it.

## Arguments

| Typed | Do |
|---|---|
| a date that has a spec, e.g. `2026-12-22` | Build that spec as it is: its time and venue were the user's (gate 1 is for new dates). If the date has passed, say so in the report |
| a new date, with a time and venue | Step 1, then build |
| `red` or `white` | `--grounds=red` or `--grounds=white`. None: leave the flag out; the spec's grounds are built |
| nothing | Ask for the date, time and venue |

## Steps

1. **New meetup:** copy the newest spec in `workflows/media-team-meetup/content/` to `<date>.json`, and set `slug`, `status`, `date`, `time` and `venue`. Leave the weekday out: the build works it out.
2. **Build to scratch:**
   ```bash
   MFK_OUT="output/media-team-meetup-scratch" node "${CLAUDE_PROJECT_DIR}/workflows/media-team-meetup/src/build.mjs" <date> [--grounds=<red|white>]
   ```
3. **Look at each picture** (Read it): the weekday, date, time and venue are the user's; every letter is whole; Makey is the official one (no mouth, antennae or clothing) and hides no letter; the lockup is whole.
4. **Gate 2.** Give the absolute paths and ask.
5. **On a yes:** the same command without `MFK_OUT`.

## Report

- The date with its weekday, the time and venue as printed, the direction, and the paths.
- Which pictures you looked at, and what still waits for the user's yes.
