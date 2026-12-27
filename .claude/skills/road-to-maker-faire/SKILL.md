---
name: road-to-maker-faire
description: "Builds the posters and motion stories for a stop of the Road to Maker Faire Kochi series from one spec per stop: the general road idea (an autorickshaw lays the road and the words, carrying beams, a toolbox or a 3D printer) and the 3D printing ideas made for Trivandrum (layers, lighthouse, walkout). Renders post and story stills, review frames, captions, a review page and QA; the film only when the user asks. Use when the user asks for a Road to Maker Faire poster, story or film, a new city stop, or a change to an existing stop."
argument-hint: "[slug] [ideas] [post|story] [film]"
---
# Road to Maker Faire Kochi

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/road-to-maker-faire/README.md](../../../workflows/road-to-maker-faire/README.md). `AGENTS.md` wins if anything here disagrees. Direction: **General**.

## Stop and ask (gates)

1. **Facts of a new stop.** The place, date and time, venue, partner and what people do there come from the user. Missing ones: `"when": "COMING SOON"`, `"where": ""`, and ask. Never invent them.
2. **Words.** The artwork carries only the series and place, headline, date and time, venue, logo and one short label. Show the user any headline or label you wrote and any change to theirs; a longer text goes in the caption.
3. **Film.** Add `--film` only when the user asks for the film or motion poster. Until then show frames with `--at`.
4. **QA fails.** Exit 1: report the problem in `qa.json` and break the headline differently. Changing its words needs the user's yes.
5. **Posting is the user's.** The caption needs no approval; hand it over with the pictures. Never post a stop whose spec says `"event": false`.

## Arguments

| Typed | Becomes |
|---|---|
| a slug, e.g. `trivandrum` | `content/<slug>.json`. No slug: list `content/*.json` and ask which stop, or whether it is a new one |
| idea names, e.g. `road layers` | `--idea=road,layers`. None: every idea in the spec |
| `post` or `story` | `--formats=post` or `--formats=story`. Neither: both |
| `film` | `--film` (gate 3) |

`/road-to-maker-faire trivandrum road lighthouse` builds `trivandrum --idea=road,lighthouse`.

## Before you start

Read-only checks; set up only what is missing:
- `workflows/motion-posters/vendor/poster-studio/src/treatment.js` exists. Else `git -C "${CLAUDE_PROJECT_DIR}" submodule update --init`.
- `node_modules` exists in `design-system/` and `workflows/make-with-makey/`. Else `npm --prefix "<that folder>" install`.
- `ffmpeg` is on the PATH; Chrome is at the standard place or set in the machine config ([workflows/README.md § Machine config](../../../workflows/README.md#machine-config)).

## Steps

1. **A new stop:** copy `content/sample-next-stop.json` to `content/<slug>.json`, set `"event": true` and change every line (README § The spec). Start with the `road` idea and `"load": "beams"` or `"toolbox"`; use `printer`, `layers` or `walkout` only for a 3D printing stop, and `lighthouse` only for one in Trivandrum. Gates 1 and 2.
2. **Build the stills:**
   ```bash
   node "${CLAUDE_PROJECT_DIR}/workflows/road-to-maker-faire/src/build.mjs" <slug> [--idea=<names>] [--formats=<post|story>]
   ```
   For a trial, set `MFK_OUT` to a scratch folder under `output/`.
3. **Look at every still yourself** (Read each PNG):
   - every word is whole, readable and equal to the spec;
   - nothing covers a word: the load, the print head and Makey stay clear;
   - the logo is the official lockup, intact and uncovered;
   - the place plate ends on the right margin and clears the series line;
   - Makey, where he appears, has no mouth.
4. **For motion,** render frames first and look at the sheet: the same command with `--idea=<name> --at=1,3,5,8,12`. With the user's yes (gate 3), add `--film` instead of `--at`, then check a few frames and the sound.
5. **Report.**

## Report

- The stop, its `status`, whether it is a real event, the direction, the ideas and formats built.
- Absolute paths of the stills, the film if built, `index.html` and `captions.md`.
- What you looked at, the QA result, and what still waits for the user: missing facts, new wording, the caption.
- With a film: the music credit line that must stay in the caption.

## Don't

- Don't write words into the code or edit a PNG; change the spec and rebuild.
- Don't add a paragraph, a second label or the event's dates to the artwork unless the user asks.
- Don't change `stage.js` or Makey's model here: other workflows share them.
