# Make with Makey: the 8-bit dimension

Make with Makey has two looks, and Makey crosses between them (the user, 2026-12-27):

- **The comic print**: `make-with-makey-fusion/` (posters), `make-with-makey-carousels/`, `makey-animations/`.
- **The 8-bit dimension**: this workflow. The same Makey, redrawn on a pixel grid, in worlds built from the 8-bit kit.

The **dimension shift** is how he gets there: the villain, Evil Makey, breaks into the comic page and blasts it into pixels (the `dimension-shift` reel).

Status: the look, the green villain and the angled sprites were approved by the user on 2026-12-27. The same day the user gave their own Week 2 picture as the reference and asked for a better QR piece, IBM Plex Mono for the small text and the Week 2 poster as the reel's ending; the new layout awaits their review. On 2026-12-28 they sent version 2 of the kit, and the posters and the reel were redrawn from it. Before the villain is posted, the brand lead should clear him: a green hood with an iron mask is close to a known comic villain, and `AGENTS.md` rules out likenesses of trademarked characters.

```bash
node workflows/make-with-makey-8bit/src/build.mjs register-now                              # five posters, post + story, 2×
node workflows/make-with-makey-8bit/src/build.mjs register-now --only=main --formats=post   # one picture
node workflows/make-with-makey-8bit/src/build.mjs register-now --only=main --at=0.6,1.6,4   # film frames to review
node workflows/make-with-makey-8bit/src/build.mjs register-now --only=main --film           # plus the motion story (8 s, SFX)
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
- **Never pixelated:** the official lockup (border version, intact), the QR (whole pixels per module, full quiet zone) and the small text.
- **Fonts:** Jersey 10 for headlines (navy outline and a one-step shadow), the real IBM Plex Mono SemiBold for the kicker, labels, tagline and URL (the user asked for real Plex on 2026-12-27; SemiBold is the kit's choice in version 2; the pixel Plex is not used). No Malayalam letters in Jersey 10: Malayalam copy needs the comic look.
- **Makey:** the kit's frames only. No mouth, clothes or new poses; another expression comes from the kit's sixteen (`face()` in `px.js`). In the dark worlds his black motion marks turn yellow and the microphone's navy handle a mid lavender, without the bit below his fist (`marks()`).

## The poster's layout (`src/poster.js`)

From the user's Week 2 picture (2026-12-27), top to bottom: two white plates (MAKE WITH MAKEY in navy and red, the lockup); the kicker; the headline, last line yellow; the action on a yellow label with a black edge and hard shadow; Makey large; the QR on a **plain white card** standing on the horizon beside him; the URL centred in white on a full-width navy footer bar (the user preferred it to the URL set straight on the ground, 2026-12-27). `Point` puts his fingertip on the card. The kit's window with its two blank buttons was dropped as the QR's frame that day. The kit's `Title` poster (`title: true`) carries the tagline as its kicker and has no MAKE WITH MAKEY plate.

## Worlds (`src/worlds.js`)

| World | For | Built from |
|---|---|---|
| `fair` | the main poster, week 4 | blue sky, skyline, grass |
| `space` | week 1 | planet, comet, moon ground, crystals |
| `backwater` | week 2, the reel's ending | pale daylight sky, white clouds, soft hills, water, a small houseboat (the kit's riverside pieces) |
| `workshop` | week 3 | brick wall, desk, 3D printer |

`doom` (the portal, ruins, dead grid) is the reel's, not a poster's.

A new world is one entry: the pieces it needs, the small text's colour on its sky (`ink`) and a `draw`. The kit also has a haunted night and a galaxy.

## The angle

**Makey is always turned a little, never straight on** (the user, 2026-12-27). At three quarters the face slides across the dome, the chest turns, the far eye narrows and props come forward, so his character shows; straight on (or in pure profile) he looks flat.

- Use the kit's `Front-right` and `Front-left` motions. `Front-right` is the default (`dir` in a poster's spec changes it).
- Turn him towards what matters: the QR, the other character, the thing he points at. Never out of the page.
- Two characters face each other: the left one `Front-right`, the right one `Front-left`. Take the kit's own frames for each side; don't mirror one, or the light comes from the wrong side.
- `Right` and `Left` (profile) are only for running or walking across the page. `Front` and `Back` need a reason in the spec's `status`.
- The kit draws its 16 expressions straight on only: `faceTurned()` in `px.js` puts one on a turned frame. The villain's costume turns with him (`turn` in `evil()`).
- The 3D Makey of the comic world follows the same rule: 20 to 30 degrees.

## Evil Makey (the reel only)

He is part of the dimension shift and nothing else: no poster, set or campaign of his own (the user, 2026-12-27; his teaser poster was removed that day).

Makey in a home-made costume: a hood, an iron faceplate with slit eyes, steel limbs and gauntlets, a cloak; the M patch still shows (his hands were red until the user asked for them to match the outfit, 2026-12-27). In the comic world he is 3D (`dimension/costume.js`); in pixels he is Makey's own frames re-dressed cell by cell (`evil()` in `px.js`), so he has every front and three-quarter motion.

`villainPalette` is `green` (the user's choice, 2026-12-27): his hood, cloak and tunic, and with them the whole doom world: sky, portal, ruins, grid and lightning. The greens are one colour-for-colour map (`DOOM_GREEN` in `dimension/costume.js`); orange, red and yellow stay as accents. `magenta` keeps the kit's own colours. The colour is all he takes: he keeps Makey's shape and M patch. Never name, quote or dress him as an existing character, and use no copyrighted theme music: the reel's score is our own (`dimension/score.mjs`; `--no-music` leaves only the SFX).

## The spec (`content/<slug>.json`)

`words` (shared: `url`, `urlShown`, `action`; `qr: false` for none) and `posters`, each: `id`, `world`, `title: true` (the kit's large MAKE WITH MAKEY) or `headline` lines (the last in yellow), `kicker`, `motion` (a kit motion's name), `still` (the frame used in the picture), and optionally `loop` (`[from, to]`: the frames he stays in once he gets there, so a point holds), `action` (a poster's own label, e.g. OPEN NOW), `x` (`{ "post": …, "story": … }`, cells), `dir` (see The angle). The challenge names come from the fusion workflow's `register-now.json`; no dates unless the user gives them. `dimension-shift.json` (`kind: "reel"`) holds the reel's captions, sound cues and `card`: which poster it ends on (`register-now`, `w2-breathe-easy`), whose words, URL and QR it takes.

`src/px.js` is the grid and the kit's loader, `src/poster.js` draws stills and film with one function, `src/dimension/reel.js` holds the storyboard; its end card is the story of the `card` poster: the dead world falls away to that poster's world, and Makey powers up into his place on it. Shared from other workflows: the browser helper, the 3D Makey and the paint (`make-with-makey-fusion`), the pose keys (`makey-animations`).
