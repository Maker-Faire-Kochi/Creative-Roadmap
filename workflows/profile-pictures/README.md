# Profile pictures

Round-crop pictures for chat groups and social accounts, one spec per account (`content/<slug>.json`) with several options in it. Each is 1080×1080 (saved 2160×2160). The contact sheet shows every option in its circle, then at 96 and 48 px on a light and a dark chat list, because that is the size people see.

| Spec | For | Look | Status |
|---|---|---|---|
| `make-with-makey-group` | The Make with Makey participants' group | Make with Makey fusion | `07-left-indigo` and `08-left-red` are the user's own layout; the ground is still theirs to pick. 01–06 are exploratory |
| `maker-faire-kochi` | The event's own accounts | General | **Draft.** Redrawn on 2026-12-27 because the November picture had the retired Makey (antennae, amber eyes) and only part of the logo |

## Build

```bash
node workflows/profile-pictures/src/build.mjs <slug> [--only=07,08 | --all]
```

Without a flag it builds the spec's `default` options. Output goes to `MFK_OUT`, else `<outputRoot>/profile-pictures/<slug>/`: `<option>.png` and `sheet.png`. Exit 1 means the page threw; 2 is a usage or spec error.

Requirements: Node 24+, Google Chrome, and `node assets/setup.mjs` after a fresh clone.

## The spec

`default` lists the options to build. Each entry of `options`:

| Key | |
|---|---|
| `actors[]` | One Makey each: `head: [x, y]` and `HR` (the head's centre and radius in px), `rot`, `ow` (outline width), and `over` (his face, turn, arms, tools) |
| `ground`, `outline`, `flat`, `fill` | The ground's colour, the outline's colour or `false`, no burst, and a full ground |
| `centre`, `burst`, `points` | The burst behind him; `string` seeds its shape |
| `words` with `rect`, or `lines` with a box per line | Poster Studio letters; `plates` misregisters them |
| `logo` | `[file, x, y, width]`: an official lockup |

Keep everything that matters inside the circle, and big: at 48 px only a face or one short word survives. `src/makey-close.mjs` adds finer detail to the official Makey for close-ups; it stops with a message if the model has changed underneath it.
