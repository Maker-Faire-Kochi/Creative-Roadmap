# Event announcements

Callout posters, stories, carousels and motion stories for Maker Faire Kochi's general news: registrations, a call for makers,
workshops, volunteer calls, updates. One spec per announcement (`content/<slug>.json`) sets the words, the link and
the idea; the build renders it and decodes every QR back.

**Direction:** General (red `#EA002A`, cyan, white; headline in Studio Sans, the link in Anton, small lines in IBM Plex
Mono). Makey is the official Make: Makey. This is not for the Make with Makey sprint (use its own workflows) or for
city stops (use [road-to-maker-faire](../road-to-maker-faire/README.md), which shares this workflow's stage, `design-system/stage/stage.js`).

| Spec | Words | Idea | Link | Status |
|---|---|---|---|---|
| `registrations-open` | REGISTRATIONS / ARE / OPEN | `boats` | `makerfaire.in/register` | The user liked the boats (2026-12-24); the rest awaits a reaction |
| `call-for-makers` | CALLING / ALL / MAKERS | `net` | `makerfaire.in/interestform` | Sample, words not approved |
| `workshop` | HANDS-ON / WORKSHOPS, the event's date and venue | `city` | `makerfaire.in` | Sample, words not approved |
| `call-for-workshops` | CALL / FOR / WORKSHOPS, the event's date and venue | `stall` (story only) | `makerfaire.in/cfp` | The media team's words (2026-12-30), draft; needs `content/event.mjs` (PR #13) |

## Requirements

Node 24+, Google Chrome, `ffmpeg`. No `package.json` here: `npm install` in `workflows/make-with-makey/` and in
`design-system/`, and the Poster Studio submodule (`git submodule update --init`). Films also need `sfxDir` in the
[machine config](../README.md#machine-config).

## Build

```bash
node workflows/event-announcements/src/build.mjs <slug> [--idea=boats|net|stripes|city|stall] [--formats=post,story]
node workflows/event-announcements/src/build.mjs <slug> --film[=stripes|city|pull|open|days|kids] [--at=<s>,<s>…] [--no-music]
```

Output goes to `MFK_OUT`, else `<outputRoot>/event-announcements/<slug>/`:

- without `--film`: `<slug>-<idea>-post.png` (2160×2700), `-story.png` (2160×3840) and a contact sheet (`stall`: the story only);
- with `--film`: `<slug>-<film>-motion-story.mp4` (1080×1920, 30 fps, sound effects and music), its reel cover and the
  music credit line for the caption. `--at` gives only those seconds as a contact sheet: look at that first, since a
  film takes minutes and is rendered only when the user asks;
- always `caption.md` and `qa.json`.

Exit 1 means a QR didn't read as the spec's `url`, or the page threw; 2 is a usage or spec error.

## The spec

| Key | |
|---|---|
| `headline` | 2–4 lines, **one word on each**, capitals. The Studio letters stack a second word under the first, so the build refuses it; a hyphen is fine (HANDS-ON) |
| `url`, `urlShown` | The QR's address, and the same without `https://`. **Lower case**: `makerfaire.in/REGISTER` doesn't reach the form. Open the page before using it |
| `action` | The line by the QR in `stripes` and `city`, e.g. SCAN TO REGISTER |
| `small` | One optional extra line (e.g. FREE ENTRY, from `content/event.json`'s admission). `smallIn` limits it to some ideas |
| `when`, `venue` | Optional, only from the user. Shown instead of `small`, never with it. For the event's own date and venue use `event` (below); COMING SOON is no longer used (owner, 2027-01-01) |
| `event` | `true` sets `when` and `venue` to the event's confirmed date and venue (`EVENT.dates.label`, `EVENT.venue.label` from the repo's `content/event.mjs`, added by PR #13), so no spec types them. Leave out `when` and `venue` with it; the build stops if that file is missing |
| `idea`, `formats`, `film` | The defaults for the flags above |
| `layout` | Only for a poster whose measures must not move (`registrations-open`, the approved originals). Leave it out: the lines are fitted for you |
| `caption` | The Instagram caption, line by line; hashtags from [content/hashtags.json](../../content/hashtags.json). It needs no approval |

## The ideas

| Idea | What happens | Best for | Film |
|---|---|---|---|
| `boats` | Kerala snake boats carry one word each while the Makeys row | Any 2–4 words. Four words leave no room on the post for `small`, `when` or `venue` | no |
| `net` | A crew at a Fort Kochi fishing net hauls the last word out of the water | The last word is the news: 3–8 letters | no |
| `stripes` | Makey pushes up through op-art lines | Short words | any words |
| `city` | The words stand as solid blocks and Makey lands on them | Words of up to about 9 letters | any words |
| `stall` | A block-print Kerala tea stall serves tools and crafts; hand-cut letters, the QR is the signboard (after the media team's workshops poster, 2026-12-30; draft) | Story only. Two rows of up to about 10 letters (three or four words are paired), an `action` question of up to about 30 letters, a link of up to 30 | no |

`pull`, `open`, `days` and `kids` are films only. They act out REGISTRATIONS ARE OPEN letter by letter (a projector
screen, a pump, juggling 5 and 6 February, a seesaw), so the build refuses them for any other words or link. `days`
shows the event dates because the user asked for them in that film.

The stall is drawn for the story: the build makes only the story, and refuses `--formats=post`. Its sign says REGISTER NOW; a
link longer than 18 letters leaves out the crow on the awning.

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

```bash
node workflows/event-announcements/src/carousel.mjs <set> [--formats=post,story]
```

A General carousel in the look the awareness carousels use: a Studio Sans cover on red, one Anton statement and one picture per inside slide in the red clipped-corner frame, then a call to action with the link, the QR (decoded back), the border lockup and Makey. The slide composer is imported from [make-with-makey-pre-event](../make-with-makey-pre-event/README.md), so run `npm install` there too; it also needs the 3D stage that `node assets/setup.mjs` builds.

| Set (`content/carousels/<set>.json`) | Slides | Status |
|---|---|---|
| `registrations-open` | Free entry, the pass by email, up to five children | Made 2026-12-24, awaiting the user's reaction |
| `whats-at-the-faire` | Exhibits, workshops, demonstrations, Kerala's first licensed Maker Faire | Made 2026-12-24, awaiting the user's reaction |
| `can-you-help` | The ways to support the event that the registration form asks about | Made 2026-12-24, awaiting the user's reaction |

Output goes to `MFK_OUT`, else `<outputRoot>/event-announcements/<set>-carousel/`: a PNG per slide, a strip per format, `caption.md` and `qa.json`.

In the spec, `cover.words` and `cta.words` are the lettering (`cover.tall` stretches the letters; avoid a three-letter row, whose letters go so heavy that an E closes up), and each of `slides` has `say` (line breaks as written; `*word*` is red), a `source` for its fact, and either `props` (design-system models) or `makeys` (posed Makeys). A slide without a source isn't finished.

## Checks

- `registrations-open` renders all eight approved stills (four ideas, post and story) as they were on 2026-12-24: the same pixels, except that `stripes` can differ by one colour level on a pixel or two between runs.
- After a change to a scene, re-render those eight to a scratch `MFK_OUT` and compare, then look at `call-for-makers` and `workshop` too.
