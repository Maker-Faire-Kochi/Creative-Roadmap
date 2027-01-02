---
name: event-announcements
description: "Builds Maker Faire Kochi's general announcements from one spec each: registrations, a call for makers, workshops, volunteer calls and other event updates, as a post (1080x1350) and a story (1080x1920) in the General direction, with the QR decoded back. Four ideas take any headline of two to four words (snake boats, a Fort Kochi fishing net, op-art stripes, solid letter blocks), and a block-print Kerala tea stall makes a story; carousels (cover, one fact per slide, call to action) in the awareness look; motion stories with sound only when the user asks. Use when the user asks to announce something about the event, or to write, change or render an announcement or its carousel."
argument-hint: "[slug] [boats | net | stripes | city | stall] [post | story] [film] [carousel <set>]"
---
# Event announcements

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/event-announcements/README.md](../../../workflows/event-announcements/README.md). `AGENTS.md` wins if anything here disagrees.

Direction: **General**. Say so in the report. Not for the Make with Makey sprint or for city stops: those have their own workflows.

## Stop and ask (gates)

1. **Scratch first.** Build to a scratch `MFK_OUT` (step 2), show the user the pictures and ask before building into the default folder, `output/event-announcements/<slug>/`.
2. **Facts.** Never invent a date, venue, mentor, deadline, price or requirement. What the user hasn't given is left out (never COMING SOON: the dates are confirmed, owner 2027-01-01). The event's own date and venue come only from `content/event.mjs`: set `"event": true` in the spec, never type them. For a new announcement, ask for the link if there is none; open the page and check it is the right one.
3. **Words.** Show new or changed wording on the artwork and get a yes. The Instagram caption needs no approval; posting is the user's.
4. **A QR fails or a check fails.** If the build exits 1, or a word is cropped, covered or misread, stop and report the file.
5. **Films.** Render one only when the user asks. Show its moments (`--at`) first.

## Arguments

| Typed | Becomes |
|---|---|
| a slug, e.g. `call-for-makers` | `content/<slug>.json`. None: list the specs and ask, or write a new one from what the user said (gates 2 and 3) |
| `boats`, `net`, `stripes`, `city`, `stall` | `--idea=<name>`. None: leave the flag out; the spec's own idea is used |
| `post` or `story` | `--formats=post` or `--formats=story`. None: leave the flag out; both are built. With `stall`, never add `--formats`: the build makes the story only |
| `film` | `--film` (gate 5), after `--film --at=<seconds>` |
| `carousel <set>`, e.g. `carousel registrations-open` | Step 7 with `content/carousels/<set>.json`. The word after `carousel` is always a carousel set, never a poster slug |

`/event-announcements call-for-makers net` builds `call-for-makers --idea=net`; `/event-announcements workshop stall` builds `workshop --idea=stall` (the story only).

## Before you start

Read-only checks; set up only what is missing:
- `workflows/motion-posters/vendor/poster-studio/src/treatment.js` exists. Else `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- `node_modules` exists in `design-system/` and `workflows/make-with-makey/`; for a carousel also in `workflows/make-with-makey-pre-event/`, and `workflows/motion-posters/build/stage.js` exists (else `node "${CLAUDE_PROJECT_DIR}/assets/setup.mjs"`). Else `npm --prefix "<that folder>" install`.
- Read the spec, its `status` included, and README § The spec, § The ideas and § What the user has said.

## Steps

1. **Write or edit the spec** (only when asked). One word per line. Pick the idea with README § The ideas; in a set, use a different one for each.
2. **Build to scratch:**
   ```bash
   MFK_OUT="output/event-announcements-scratch" node "${CLAUDE_PROJECT_DIR}/workflows/event-announcements/src/build.mjs" <slug> [--idea=<idea>] [--formats=<post|story>]
   ```
3. **Look at every picture yourself** (Read the contact sheet, then each file):
   - every word is whole and reads right at a glance: a W is not a V, and no Makey hides a letter;
   - nothing overlaps the words, the QR's white edge, the link or the lockup;
   - Makey is the official one, with no mouth or clothing;
   - the words, link and small lines are the spec's, and no date or venue appears that the user didn't give;
   - `qa.json` shows each QR read as the spec's `url`.
4. **Gate 1.** Give the absolute paths and what you checked, and ask. If a poster and a carousel were asked for together, build both to scratch first and stop once.
5. **On a yes:** the same command without `MFK_OUT`.
6. **Film**, only when asked: add `--film --at=1,3,5,7,9,11` and look, then `--film` alone. Give the music credit line for the caption.
7. **Carousel**, when asked. Every slide's fact needs its `source` in the spec (gate 2). Build to scratch, look at both strips and then each slide as in step 3, and stop at gate 1; on a yes, the same command without `MFK_OUT`:
   ```bash
   MFK_OUT="output/event-announcements-scratch-carousel" node "${CLAUDE_PROJECT_DIR}/workflows/event-announcements/src/carousel.mjs" <set> [--formats=<post|story>]
   ```

## Report

- The slug, its `status`, the direction, the idea, and each QR's result.
- Absolute paths of the pictures.
- Which pictures you looked at, and what still waits for the user's yes.

## Don't

- Don't propose an idea on the README's rejected list.
- Don't change `layout` in `registrations-open`: those are the approved posters' measures.
- Don't edit the shared stage (`design-system/stage/`) without re-rendering the workflows that import it (cta, road-to-maker-faire, how-things-work, builder-inside).
- Don't write the link in capitals, post anything, or paint over a PNG.
