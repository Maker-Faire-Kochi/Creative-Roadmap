# Road to Maker Faire Kochi

Posters and motion stories for the stops of the **Road to Maker Faire Kochi** series: one spec per stop, the same look for every one. Direction: **General** (red `#EA002A`, cyan, white; the headline in Studio Sans; the series, date and venue in Anton; the label in IBM Plex Mono).

Status: ported on 2026-12-27 from the Trivandrum stop (Toy Tour's 3D printing session, made 2026-12-25). The user hasn't picked one of its four ideas yet, and hasn't reviewed the general version of `road`.

```bash
node workflows/road-to-maker-faire/src/build.mjs <slug>                       # every idea in the spec, post + story stills
node workflows/road-to-maker-faire/src/build.mjs <slug> --idea=road --at=1,3,5,8   # frames of the motion story, for review
node workflows/road-to-maker-faire/src/build.mjs <slug> --idea=road --film    # the motion story too (only when the user asks)
```

| Option | |
|---|---|
| `--idea=road,layers` | Only these ideas of the spec |
| `--formats=post,story` | Only these stills. Post 1080×1350, story 1080×1920, both saved at 2× |
| `--at=1,3.5,8` | Frames of the motion story at those seconds, with a sheet, instead of the stills |
| `--film` | The motion story as well: 1080×1920, 30 fps, sound effects and the idea's track. About two minutes |
| `--no-music` | With `--film`: sound effects only (for a track picked in Instagram) |

Output goes to `MFK_OUT`, else `<outputRoot>/road-to-maker-faire/<slug>/`: `<idea>/<idea>-post.png`, `-story.png`, `-motion-story.mp4`, `sheet.png`, `captions.md`, `index.html` (the review page) and `qa.json`. Exit 0 all well, 1 something failed QA (everything is still written), 2 a usage or spec error.

## The ideas

| Idea | What happens | Use it for |
|---|---|---|
| `road` | An autorickshaw drives across the poster and lays the road, and the words, behind it | **Any stop.** `load` says what it carries |
| `layers` | The headline is planned in cyan outline and filled in red by a print head | 3D printing only. The last line must end with a full stop: the nozzle rests on it |
| `walkout` | Makey walks off the print bed before his head is finished | 3D printing only |
| `lighthouse` | Vizhinjam Lighthouse is printed band by band; its lamp throws the headline | Trivandrum and 3D printing only |

`road`'s `load`: `beams` (straight slotted beams tied on the roof) or `toolbox`: the road unrolls from a roll at the back, so nothing suggests 3D printing. `printer` (a filament spool and a print head) is for a 3D printing stop.

A new place deserves its own landmark idea, as Vizhinjam got. Add it as `src/ideas/<name>.js`, list it in `IDEAS` in `src/build.mjs`, and use official or documented references for a real building or machine.

## The spec: `content/<slug>.json`

Every word on the artwork comes from here; nothing is written in the code.

| Key | |
|---|---|
| `slug`, `status`, `sources` | The file's name; what is approved and what isn't; where each fact came from |
| `event` | `true` for a real stop, `false` for a sample. A sample is marked on the review page and in the captions |
| `series`, `place` | The top line. The place shrinks to stay clear of the series line; QA fails when it gets too small (THIRUVANANTHAPURAM fits everywhere but `lighthouse`) |
| `headline` | The whole headline, in capitals. Each idea's `rows` must say exactly this |
| `when`, `where` | Date and time; venue. Unknown: `"when": "COMING SOON"`, `"where": ""` |
| `label` | One short line beside the logo, e.g. the partner. About 38 characters at most |
| `formats` | `["post", "story"]` |
| `ideas.<name>.rows` | The line breaks, in two parts: `[["BRING SOMETHING", "TO MAKE."], ["WALK OUT WITH IT", "PRINTED."]]`. `road` takes 4 lines, `lighthouse` 3 to 5, `layers` 4 to 6, `walkout` 5 to 7 short ones |
| `ideas.<name>.load` | `road` only: `beams`, `toolbox` or `printer` |
| `ideas.<name>.tune` | Optional hand-set sizes for `layers` and `walkout`: `[height, inset]` a line, per format. Without it the lines size themselves |
| `ideas.<name>.music`, `.opening` | A track from `music/tracks.json` timed to that idea; the caption's first line |
| `caption` | `body`, `keywords` (bracketed search words) and `hashtags` (from `content/hashtags.json` at the repo root, `#MakerFaireKochi` first) |

`content/trivandrum.json` is the real first stop; it renders byte for byte what the user was shown. `content/sample-next-stop.json` is **not an event**: it shows the general version. Copy it for a real stop and change every line.

`qa.json` gives each line's letter width as a share of its height. Under 0.36 a W reads as a V and an E closes up, so the build fails: break the headline differently rather than squeezing it.

## Lessons (the user's, 2026-12-25)

- **"Too much text."** The artwork carries the series and place, the headline, the date and time, the venue, the logo and one short label. Everything else goes in the caption, even when the copy supplied has more.
- **The print head must look real.** `K.head` in `src/lib.js` is built in millimetres from E3D's V6 drawings: 11 thin round fins, a square fan on the fins (not on the nozzle), a bare neck, an off-centre block in its sock, a short brass hex with a blunt cone, always upright on a carriage in front of the gantry. The nozzle is enlarged so it can be seen. Sources and what isn't confirmed: [research/print-head.md](research/print-head.md). Reuse it for any 3D printer art.
- Four ideas came from the Lenny's Newsletter method: random seeds, a broad list, four roughs, then an image-only critic in a fresh context. Use it again when a stop needs a new idea.
- Places and machines are illustrations. Never invent a venue, date, partner or what people will get.

## Music and sound

`music/tracks.json` holds each track's source, licence, hash and the second it starts, cut so a hit lands on the idea's main beat. All are by Kevin MacLeod, CC BY 4.0: **the credit line in `captions.md` must stay in the caption of the film.** The file is downloaded once from its source into the cache and checked against the hash. The effects come from the machine config's `sfxDir`. The mix sits at -14 LUFS and dips under each effect.

## How it is built

- `src/build.mjs` checks the spec, renders, mixes and writes the review files; `src/lib.js` has the lettering, the print head, the details block and the type fitting; `src/ideas/*.js` are the ideas; `src/mix.mjs` lays the music.
- It has no packages of its own. The stage is `design-system/stage/stage.js`, shared with event-announcements; the browser helper and the official Makey come from `workflows/make-with-makey/` (run `npm install` there and in `design-system/`); the letters come from the Poster Studio submodule (`git submodule update --init`).
- The stills repeat byte for byte. A change to a shared module can change them: re-render `trivandrum` to a scratch `MFK_OUT` and compare.
