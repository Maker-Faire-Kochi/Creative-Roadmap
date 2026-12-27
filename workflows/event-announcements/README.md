# Event announcements

Callout posters, stories and motion stories for Maker Faire Kochi's general news: registrations, a call for makers,
workshops, volunteer calls, updates. One spec per announcement (`content/<slug>.json`) sets the words, the link and
the idea; the build renders it and decodes every QR back.

**Direction:** General (red `#EA002A`, cyan, white; headline in Studio Sans, the link in Anton, small lines in IBM Plex
Mono). Makey is the official Make: Makey. This is not for the Make with Makey sprint (use its own workflows) or for
city stops (use [road-to-maker-faire](../road-to-maker-faire/README.md), which imports this workflow's `src/stage.js`).

| Spec | Words | Idea | Link | Status |
|---|---|---|---|---|
| `registrations-open` | REGISTRATIONS / ARE / OPEN | `boats` | `makerfaire.in/register` | The user liked the boats (2026-12-24); the rest awaits a reaction |
| `call-for-makers` | CALLING / ALL / MAKERS | `net` | `makerfaire.in/interestform` | Sample, words not approved |
| `workshop` | HANDS-ON / WORKSHOPS, COMING SOON | `city` | `makerfaire.in` | Sample, words not approved |

## Requirements

Node 24+, Google Chrome, `ffmpeg`. No `package.json` here: `npm install` in `workflows/make-with-makey-fusion/` and in
`design-system/`, and the Poster Studio submodule (`git submodule update --init`). Films also need `sfxDir` in the
[machine config](../README.md#machine-config).

## Build

```bash
node workflows/event-announcements/src/build.mjs <slug> [--idea=boats|net|stripes|city] [--formats=post,story]
node workflows/event-announcements/src/build.mjs <slug> --film[=stripes|city|pull|open|days|kids] [--at=<s>,<s>…] [--no-music]
```

Output goes to `MFK_OUT`, else `<outputRoot>/event-announcements/<slug>/`:

- without `--film`: `<slug>-<idea>-post.png` (2160×2700), `-story.png` (2160×3840) and a contact sheet;
- with `--film`: `<slug>-<film>-motion-story.mp4` (1080×1920, 30 fps, sound effects and music), its reel cover and the
  music credit line for the caption. `--at` gives only those seconds as a contact sheet: look at that first, since a
  film takes minutes and is rendered only when the user asks;
- always `caption.md` (a draft) and `qa.json`.

Exit 1 means a QR didn't read as the spec's `url`, or the page threw; 2 is a usage or spec error.

## The spec

| Key | |
|---|---|
| `headline` | 2–4 lines, **one word on each**, capitals. The Studio letters stack a second word under the first, so the build refuses it; a hyphen is fine (HANDS-ON) |
| `url`, `urlShown` | The QR's address, and the same without `https://`. **Lower case**: `makerfaire.in/REGISTER` doesn't reach the form. Open the page before using it |
| `action` | The line by the QR in `stripes` and `city`, e.g. SCAN TO REGISTER |
| `small` | One optional extra line (FREE ENTRY, COMING SOON). `smallIn` limits it to some ideas |
| `when`, `venue` | Optional, only from the user. Shown instead of `small`, never with it. No event date unless asked: say COMING SOON |
| `idea`, `formats`, `film` | The defaults for the flags above |
| `layout` | Only for a poster whose measures must not move (`registrations-open`, the approved originals). Leave it out: the lines are fitted for you |
| `caption` | The draft, line by line; hashtags from [content/hashtags.json](../../content/hashtags.json). The user approves it |

## The ideas

| Idea | What happens | Best for | Film |
|---|---|---|---|
| `boats` | Kerala snake boats carry one word each while the Makeys row | Any 2–4 words. Four words leave no room on the post for `small`, `when` or `venue` | no |
| `net` | A crew at a Fort Kochi fishing net hauls the last word out of the water | The last word is the news: 3–8 letters | no |
| `stripes` | Makey pushes up through op-art lines | Short words | any words |
| `city` | The words stand as solid blocks and Makey lands on them | Words of up to about 9 letters | any words |

`pull`, `open`, `days` and `kids` are films only. They act out REGISTRATIONS ARE OPEN letter by letter (a projector
screen, a pump, juggling 5 and 6 February, a seesaw), so the build refuses them for any other words or link. `days`
shows the event dates because the user asked for them in that film.

Long words with a W or an M are set lighter, because at full weight in a narrow cell the W closes up and reads as a V.

## What the user has said

- **What works:** a Kerala scene, a shared action, the word inside the scene; red, cyan and white, with no big black areas (new `city` posters have cyan walls for that reason).
- **Rejected, don't propose again:** his face or eyes filling the poster, crowds of Makeys forming a word, halftone overprint, the drawer cabinet, the saw, a headline with a small Makey beside a QR strip, Makey holding or standing next to things on plain paper, and any "choose a day" wording.
- **In a set, vary the ending** and its words, not only the opening gag.
- A new idea goes through the Lenny's Newsletter steps (random strings, a broad list, roughs, a fresh image-only critic); check the rejected list first.

## Music

`content/music/<film>.json` names each track, its source, licence, sha256 and start. All are by Kevin MacLeod,
CC BY 4.0, so the credit line must be in the caption. The file is downloaded once into the cache and checked. The
timing of each film is cut to its track. The user asked for music in the films (2026-12-24); `--no-music` leaves it out.

## Carousels

Not built here. An announcement carousel uses the normal carousel look: words and pictures through
[awareness-carousels](../awareness-carousels/README.md) or the composer in
[make-with-makey-pre-event](../make-with-makey-pre-event/README.md). The registrations carousels made on 2026-12-24
were one-off scripts and were not brought over.

## Checks

- `registrations-open` renders all eight approved stills (four ideas, post and story) as they were on 2026-12-24: the same pixels, except that `stripes` can differ by one colour level on a pixel or two between runs.
- After a change to a scene, re-render those eight to a scratch `MFK_OUT` and compare, then look at `call-for-makers` and `workshop` too.
