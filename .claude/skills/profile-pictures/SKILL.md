---
name: profile-pictures
description: "Makes round-crop profile pictures (2160x2160) with the official Makey for Maker Faire Kochi's chat groups and social accounts, several options per account, with a sheet that shows each in its circle and at chat-list size. Use when the user asks for a profile picture, display picture, DP, group icon or avatar for the event or for Make with Makey, or to change one."
argument-hint: "[slug] [option numbers | all]"
---
# Profile pictures

Request (may be empty): $ARGUMENTS

Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path contains a space, so quote every path). Runbook: [workflows/profile-pictures/README.md](../../../workflows/profile-pictures/README.md). `AGENTS.md` wins if anything here disagrees.

Look: the spec's `look` (Make with Makey fusion, or General). Say which in the report.

## Stop and ask (gates)

1. **Scratch first.** Build to a scratch `MFK_OUT` (step 2), show the sheet and ask which option the user wants before building into the default folder.
2. **The pick is the user's.** Never record one as chosen, or set it on an account.
3. **The logo stays whole.** If a lockup is cropped by the circle, recoloured or covered, stop and fix the spec.

## Arguments

| Typed | Do |
|---|---|
| `make-with-makey-group`, `maker-faire-kochi` | That spec |
| option numbers, e.g. `07 08` | `--only=07,08`. None: leave the flag out; the spec's `default` options are built |
| `all` | `--all` |
| nothing, or an account with no spec | List the specs and ask, or write a new spec from what the user said |

## Steps

1. **New or changed option** (only when asked): edit `workflows/profile-pictures/content/<slug>.json` with README § The spec.
2. **Build to scratch:**
   ```bash
   MFK_OUT="output/profile-pictures-scratch" node "${CLAUDE_PROJECT_DIR}/workflows/profile-pictures/src/build.mjs" <slug> [--only=<numbers> | --all]
   ```
3. **Look** at `sheet.png`, then each picture (Read them): his face, the words and any logo are inside the circle (his body may run out of it); at 48 px he is still clear on light and on dark (say so in the report if the words are not: for the user's own layout that is their call); Makey is the official one (red dome, two white eyes; no mouth, antennae or clothing).
4. **Gate 1.** Give the absolute paths and ask which one.
5. **On a pick:** the same command without `MFK_OUT`, with `--only=<the pick>`.

## Report

- The spec, its `status`, its look, the options built and their paths.
- What you saw at 48 px, and that the pick waits for the user.
