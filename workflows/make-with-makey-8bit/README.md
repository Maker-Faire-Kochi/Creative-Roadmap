# Make with Makey: the 8-bit dimension

Make with Makey has two looks, and Makey crosses between them (the user, 2026-12-27):

- **The comic print**: `make-with-makey/` (posters, session covers, carousels), `makey-animations/`.
- **The 8-bit dimension**: this workflow. The same Makey, redrawn on a pixel grid, in worlds built from the 8-bit kit.

The **dimension shift** is how he gets there: the villain, Evil Makey, breaks into the comic page and blasts it into pixels (the `dimension-shift` reel).

Status: the look, the green villain and the angled sprites were approved by the user on 2026-12-27. The same day the user gave their own Week 2 picture as the reference and asked for a better QR piece, IBM Plex Mono for the small text and the Week 2 poster as the reel's ending; the new layout awaits their review. On 2026-12-28 they sent version 2 of the kit, and the posters and the reel were redrawn from it. Before the villain is posted, the brand lead should clear him: a green hood with an iron mask is close to a known comic villain, and `AGENTS.md` rules out likenesses of trademarked characters.

```bash
node workflows/make-with-makey-8bit/src/build.mjs register-now                              # five posters, post + story, 2×
node workflows/make-with-makey-8bit/src/build.mjs register-now --only=main --formats=post   # one picture
node workflows/make-with-makey-8bit/src/build.mjs register-now --only=main --at=0.6,1.6,4   # film frames to review
node workflows/make-with-makey-8bit/src/build.mjs register-now --only=main --film           # plus the motion story (8 s, 8-bit sounds)
node workflows/make-with-makey-8bit/src/carousel.mjs week-2                                 # a carousel, 1080×1350, 2×
node workflows/make-with-makey-8bit/src/dimension/reel.mjs --at=2,5,7.2,9,10.8,15.9         # review frames of the reel
node workflows/make-with-makey-8bit/src/dimension/reel.mjs                                  # the reel (16 s)
```

Output: `MFK_OUT`, else `<outputRoot>/make-with-makey-8bit/<slug>/`. Exit 0 all well, 1 a QR didn't decode back to the spec's URL, 2 a usage error.

## The kit

The kit comes with the repo: `assets/Makey-8bit-Universe` (the user's kit; **version 2** since 2026-12-28). It holds 21 motions in 8 directions, 24 poses, 16 expressions, 190 world pieces, the wordmarks and challenge titles, the fonts (OFL; keep the licences with them) and the user's own finished Week 2 posts (`6-Week-2-posts`), which are the reference for this workflow's layout. Version 2 fixed `Point` (Makey turns towards his finger, both eyes level) and `Thumbs-up` (happy eyes, no wink), and added `Hooray`, `Deep-breath`, `Air-monitor`, `Microphone` and `Press`. In `Wave`, `Cheer` and `Sit` the kit still tilts the head, so one eye sits higher in some frames: look at the frame before using one as a still.

A new version replaces the folder whole (`rsync -a --delete`); then check the paths in `src/px.js`, `src/poster.js` and `src/worlds.js`, since version 2 moved the title art into subfolders. The kit's pictures are used as drawn, in its own colours (its red is `#F31D23`; the campaign's `#EA002A` stays in the comic half).

## Rules of the grid

- **One grid.** A world cell is 10 px on the 1080 px page: 108 cells wide, 135 (post) or 192 (story) tall. Letters may use quarter cells (2.5 px), as the kit sets its title finer than its scenes. On a poster Makey is enlarged (1.25 in a post, 1.5 in a story) and far things are smaller (the houseboat 0.5, clouds 0.75), always in steps that land on quarter cells. Everything snaps; smoothing is off.
- **Things step, they don't glide.** Clouds and water move a cell at a time, Makey at 12.5 frames a second, words build downwards row by row. No eases, blurs or fades.
- **Nothing rises into the words** but sky: a world gets `low`, the row where the words end.
- **Never pixelated:** the official lockup (border version, intact), the QR (whole pixels per module, full quiet zone), the TinkerSpace logo and the small text.
- **Fonts:** Jersey 10 for headlines (navy outline and a one-step shadow), the real IBM Plex Mono SemiBold for the kicker, labels, tagline and URL (the user asked for real Plex on 2026-12-27; SemiBold is the kit's choice in version 2; the pixel Plex is not used). No Malayalam letters in Jersey 10: Malayalam copy needs the comic look.
- **Makey:** the kit's frames only. No mouth, clothes or new poses; another expression comes from the kit's sixteen (`face()` in `px.js`). In the dark worlds his black motion marks turn yellow and the microphone's navy handle a mid lavender, without the bit below his fist (`marks()`).

## The poster's layout (`src/poster.js`)

From the user's Week 2 picture (2026-12-27), top to bottom: two white plates (MAKE WITH MAKEY in navy and red, TinkerSpace); the kicker; the headline, last line yellow; the action on a yellow label with a black edge and hard shadow; Makey large; the QR on a **plain white card** standing on the horizon beside him; the URL centred in white on a full-width navy footer bar (the user preferred it to the URL set straight on the ground, 2026-12-27). The lockup stands at the bottom left, just above the footer bar (a cover without a footer: at the bottom margin), and the black TinkerSpace logo on a white plate of the lockup's size at the top right (user, 2026-12-28; a stacked × version was tried and dropped the same day). Makey's feet stay above the lockup. In the films it arrives with the footer, after he has walked past its place. The `Title` poster sets its tagline in two lines beside the TinkerSpace plate. `Point` puts his fingertip on the card. The kit's window with its two blank buttons was dropped as the QR's frame that day. The kit's `Title` poster (`title: true`) carries the tagline as its kicker and has no MAKE WITH MAKEY plate.

## Worlds (`src/worlds.js`)

| World | For | Built from |
|---|---|---|
| `fair` | the main poster, week 4 | blue sky, skyline, grass |
| `space` | week 1 | planet, comet, moon ground, crystals |
| `backwater` | week 2, the reel's ending | pale daylight sky, white clouds, soft hills, water, a small houseboat (the kit's riverside pieces) |
| `workshop` | week 3 | brick wall, desk, 3D printer |
| `riverside` | the Week 2 callout | the same place as the carousel, in clear air (`look` in the spec: `wx`, `clouds`; `src/air.js`) |
| `haze` | the Week 2 carousel's cover | the riverside in thick air, clear in a round patch (`look`). Not on the post and story: the user took it out there, 2026-12-28 |

`doom` (the portal, ruins, dead grid) is the reel's, not a poster's.

A new world is one entry: the pieces it needs, the small text's colour on its sky (`ink`) and a `draw`. The kit also has a haunted night and a galaxy.

## Sound (`src/chip.mjs`)

**Everything in the 8-bit dimension sounds 8-bit** (user, 2026-12-28): no ordinary clicks, pops or whooshes. `chip.mjs` makes the sounds the way an old console did (two pulse waves, a stepped triangle, a noise register, 16 volume levels, changes 60 times a second), so nothing is downloaded and there is no licence to track.

- The sounds: `step`, `land`, `hop`, `blip`, `build`, `pip`, `coin`, `drop`, `scan`, `select`, `ready`, `zap`, `glitch`, `fizzle`, `sweep`.
- A motion story's cues come from `storyCues()`: Makey's running steps and landing, then one sound for each thing that appears (kicker, headline row by row, label, QR card, QR, URL) and a short closing phrase. What he does has its own sound on the kit's own frames (`MOVES`): a zap at each solder spark, a pip when the thumb goes up. A new beat in `poster.js` needs its cue here.
- In the reel, a cue is `file` (an ordinary sound, only in the comic world) or `chip` (from the moment the picture turns to pixels). The change of sound is part of the shift.

## Carousels (`content/carousels/<set>.json`)

First set: `week-2` (2026-12-28; the user gave the changes marked below). The cover is a poster without a QR and the last slide is a finished poster from another spec (`card`), so both keep the poster layout. The insides are different but belong to the same world (`src/carousel.js`):

- **One landscape runs under the whole set** (`src/air.js`), 108 cells a slide, so boats and bushes cross from one slide to the next.
- **A white board** with a stepped navy edge carries the words: a yellow tag, one statement in Jersey 10 with one red word (`*word*`), and support lines in IBM Plex Mono. The statement is one size on every slide; a text that doesn't fit stops the build, so shorten the words, not the letters.
- **Words and Makey swap places** from slide to slide (user, 2026-12-28): board on top with Makey on the ground, or (`up: true`) board on the ground with Makey standing on its top edge.
- **Makey is at the world's own size**, doing what the slide says, with at most one or two kit props (`art`), and turns to a new `dir` from one slide to the next (three-quarter, side or back; never straight on). Keep a pose's point visible: a monitor's screen or a pointing hand doesn't read from behind. No logo or QR inside; a small label and the count on top.
- **`haze`** sets how thick the air is along the landscape. In `week-2` it clears as you swipe. It is a picture of the theme, never a reading: show no numbers.
- Every slide names its `source` and what was changed. Dates stay out until the user asks.

To make a new set, copy `week-2.json`. At the top: `label` (small, top left), `source` and `haze` (`[[0, 0]]` for clear air all along). `slides` holds a `kind: "cover"` with its `poster`, the insides, and a `kind: "cta"` with its `card` (`spec` and `poster`). An inside slide has:

| Key | |
|---|---|
| `tag`, `text`, `support` | the yellow tag; the statement, with one `*red word*`; the smaller lines (optional) |
| `up` | `true`: the board stands on the ground and Makey on top of it. Set it on every second inside slide |
| `art.makey` | `motion`, `still` (the frame), `dir` (another one than on the slide before) and `x` (his middle, 0–108) |
| `art.props` | one or two of `{ "piece": "<folder>/<name>", "x", "k" }` from the kit's `3-World`; `front: true` puts it before him |
| `art.clouds` | extra clouds `["White-cloud-large", x, row]`, for the open sky on an `up` slide |
| `source`, `change` | where the words come from, and what was changed |

Then look at every slide: Makey clear of the props and the board's words, his action readable from that side, no slide the same way round as the one before.

## The angle

**Makey is always turned a little, never straight on** (the user, 2026-12-27). At three quarters the face slides across the dome, the chest turns, the far eye narrows and props come forward, so his character shows; straight on (or in pure profile) he looks flat.

- Use the kit's `Front-right` and `Front-left` motions. `Front-right` is the default (`dir` in a poster's spec changes it). The inside slides of a carousel may also use the side and back views, for variety (user, 2026-12-28).
- Turn him towards what matters: the QR, the other character, the thing he points at. Never out of the page.
- Two characters face each other: the left one `Front-right`, the right one `Front-left`. Take the kit's own frames for each side; don't mirror one, or the light comes from the wrong side.
- On posters, `Right` and `Left` (profile) are only for running or walking across the page. `Front` and `Back` need a reason in the spec's `status`.
- The kit draws its 16 expressions straight on only: `faceTurned()` in `px.js` puts one on a turned frame. The villain's costume turns with him (`turn` in `evil()`).
- The 3D Makey of the comic world follows the same rule: 20 to 30 degrees.

## Evil Makey (the reel only)

He is part of the dimension shift and nothing else: no poster, set or campaign of his own (the user, 2026-12-27; his teaser poster was removed that day).

Makey in a home-made costume: a hood, an iron faceplate with slit eyes, steel limbs and gauntlets, a cloak; the M patch still shows (his hands were red until the user asked for them to match the outfit, 2026-12-27). In the comic world he is 3D (`dimension/costume.js`); in pixels he is Makey's own frames re-dressed cell by cell (`evil()` in `px.js`), so he has every front and three-quarter motion.

`villainPalette` is `green` (the user's choice, 2026-12-27): his hood, cloak and tunic, and with them the whole doom world: sky, portal, ruins, grid and lightning. The greens are one colour-for-colour map (`DOOM_GREEN` in `dimension/costume.js`); orange, red and yellow stay as accents. `magenta` keeps the kit's own colours. The colour is all he takes: he keeps Makey's shape and M patch. Never name, quote or dress him as an existing character, and use no copyrighted theme music: the reel's score is our own (`dimension/score.mjs`; `--no-music` leaves only the SFX).

## The spec (`content/<slug>.json`)

`words` (shared: `url`, `urlShown`, `action`; `qr: false` for none) and `posters`, each: `id`, `world`, `title: true` (the kit's large MAKE WITH MAKEY) or `headline` lines (the last in yellow), `kicker`, `motion` (a kit motion's name), `still` (the frame used in the picture), and optionally `loop` (`[from, to]`: the frames he stays in once he gets there, so a point holds), `action` (a poster's own label, e.g. OPEN NOW), `tagBeside: true` (the label beside the headline's last line) with `line` (one plain line under the headline), `x` (`{ "post": …, "story": … }`, cells), `dir` (see The angle). The challenge names come from the fusion workflow's `register-now.json`; no dates unless the user gives them. `dimension-shift.json` (`kind: "reel"`) holds the reel's captions, sound cues and `card`: which poster it ends on (`register-now`, `w2-breathe-easy`), whose words, URL and QR it takes.

`src/px.js` is the grid and the kit's loader, `src/poster.js` draws stills and film with one function, `src/dimension/reel.js` holds the storyboard; its end card is the story of the `card` poster: the dead world falls away to that poster's world, and Makey walks to his place on it **at the size he already has** (`card.makey`: `k` and `x`; he grew to the poster's size until the user asked for it to stop, 2026-12-28). Shared from other workflows: the browser helper, the 3D Makey and the paint (`make-with-makey`), the pose keys (`makey-animations`).
