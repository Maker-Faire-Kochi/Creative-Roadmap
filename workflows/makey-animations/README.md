# Makey animations and CTA end cards

Two kinds of output, both in the Make with Makey fusion look
([make-with-makey/DESIGN.md](../make-with-makey/DESIGN.md) § 8–9):

1. **Moves.** The official Make: Makey acting out a move on a **transparent ground**, as files to drop into any
   edit: WebM (VP9 alpha), HEVC .mov with alpha, ProRes 4444, GIF and APNG. Run `src/animate.mjs`.
2. **CTA end cards.** 1080×1920, 6 s at 30 fps, MP4 with sound. Makey arrives with a move on the fusion card:
   - REGISTER NOW with its misregistered plates;
   - the burst that pops when he lands;
   - the tag, caption box and URL;
   - the QR, the Maker Faire Kochi lockup under the text block at the bottom left, and the TinkerSpace logo on a white plate at the top right;
   - sparkles.

   They close a live-action video. Run `src/cta.mjs`.

**Direction:** General, Make with Makey fusion variant. The model, its print shading, the fusion helpers and the
browser are shared with [`make-with-makey`](../make-with-makey/README.md). This workflow has no
packages of its own and uses that workflow's `node_modules`.

## Requirements

- Node 24+, Google Chrome (or the machine config's `chrome`), `ffmpeg`/`ffprobe`. The HEVC-with-alpha encode needs macOS (VideoToolbox); elsewhere it is skipped.
- `npm install` in `workflows/make-with-makey/` and in `design-system/`; the Poster Studio submodule (`git submodule update --init`).
- Sound on cards: the machine config's `sfxDir` ([workflows/README.md § Machine config](../README.md#machine-config)). Without it, or with `--silent`, the MP4 has no audio track.

## Moves

```bash
node workflows/makey-animations/src/animate.mjs slide                 # comic print (halftone)
node workflows/makey-animations/src/animate.mjs slide --style=flat    # no comic texture: two-tone shading and the ink line
node workflows/makey-animations/src/animate.mjs parachute --frames-only
```

- **Output:** `MFK_OUT`, else `<outputRoot>/makey-animations/<move>/<style>/`.
- **Files:**
  - `frames/` (1080×1080 PNGs, 24 fps);
  - `makey-<move>.webm`, `-hevc.mov`, `.mov`, `.gif` (540 px, loops) and `.apng`;
  - `index.html`, a preview over a checkerboard, indigo, red and black.
- **Options:** `--size` and `--fps` change the frame size and rate.

| Move | What happens | Status |
|---|---|---|
| `slide` | Swirls in from below the frame with swirl rings, "!" at the top of the arc, folds into a sitting fall with a sweat drop, lands on his bottom (squash, hop, impact strokes, dust), slides laughing with speed lines, stops, star eyes, ta-da with sparkles. 4.2 s | **Selected** (2026-12-16; the flat version was the one handed over) |
| `parachute` | Drifts down under a red and white canopy, swaying, legs kicking. Looks down, flares, lands in a deep squat (impact, dust), star eyes, lets go. A gust carries the canopy off; he points down to his left with a wink. 6 s | Draft (2026-12-16), the Who is Makey CTA |
| `spring` | A jack-in-the-box. Squashed behind a CTA's QR plate while it rattles, he bursts up on a coiled spring (stretch, "!", star eyes). The spring overshoots, bobs and wobbles; he points down at the QR and waves, then looks up at the viewer. 6 s | Draft (2026-12-16), the What is Make with Makey CTA (picked by a random string, below) |
| `rocket` | Blasts up from below the frame on two jets from his feet (comic flames in yellow and red, a white smoke trail), arms up; loops the loop (a full flip, joy eyes), brakes with arms out as the jets flare, hovers looking down, the jets sputter out ("!"), drops onto the letters (squat, impact strokes), star eyes, points at the QR and waves, looks up at the viewer. 6 s | Draft (2026-12-17), the Make with Makey sessions CTA (picked by a random string, below) |

The floss dance was tried first and replaced by `slide` (2026-12-15).

### Writing a move

A move is a browser module `src/moves/<name>.js`:
- `meta`: `{ name, seconds, view: { VH, CY }, rest?, events }`. `view` frames the standalone camera, and `rest` is his feet's height above the origin at rest.
- `create({ THREE, m, K, style, fps, dot })`: returns `{ T, events, frame(t) }`. `frame(t)` returns a `THREE.Group` with Makey and his marks. The floor is y = 0, the origin is where a card anchors him, and his height is about 4.1 units.

Use the kit in `src/moves/common.js`:
- `hermite` for key poses;
- `faceTrack` for eye tweens (shapes swap behind a blink);
- `followThrough` for springs driven by his acceleration;
- `marks` for white world marks with the ink line, a contact shadow and impact strokes.

Pass `liveLegs: true` to the model so leg `lift` and `splay` take effect; the posters' approved look keeps the old behaviour. Tag everything that isn't his body with `userData.em`, so the card's brush outline hugs only him.

Events name the beats a card listens to:
- `land`: the burst, the splatter, sparkles and the text block follow it;
- `qrIn`: the QR enters early;
- `rattle`: `[t0, t1]`, the QR shakes before he bursts out.

## CTA end cards

```bash
MFK_OUT=output/scratch/cta node workflows/makey-animations/src/cta.mjs cta-who-is-makey
node workflows/makey-animations/src/cta.mjs cta-make-with-makey --frames-only
```

- **Output:** `MFK_OUT`, else `<outputRoot>/makey-animations/<slug>/`.
- **Files:** `frames/`, `<slug>.mp4` (H.264 + AAC 192k), `<slug>-last.png` and `qa.json`.
- **QR check:** the QR is decoded from the last frame, and the build exits 1 if it doesn't read the spec's `url`.

### The card spec: `content/<slug>.json`

| Key | |
|---|---|
| `slug`, `status`, `for`, `direction` | As in the other workflows; `for` names the video the card closes |
| `move`, `style` | A move in `src/moves/`; `comic` (print) or `flat` |
| `seconds`, `fps` | 6 and 30 |
| `seed` | A random string for the paint plate, splatter and sparkles (kept, so the card re-renders the same) |
| `label`, `headline`, `kicker`, `name`, `url`, `urlShown` | The words: the REGISTER NOW poster's own (no dates) |
| `makey` | `at`: `letters` (feet on top of the letters under `x`) or `qr` (the move's origin `depth` px below the QR's top edge, `dx` px off its centre); `scale` (px per unit); `dot` (halftone dot size, 9 on cards) |
| `layout` | `headline` box, `text` block origin, `qr` `[x, y, size]`. Text stays above y 1715 (the build stops otherwise) |
| `timing` | `textAfterLand`, `qrAfterLand` (seconds after his landing) |
| `sfx` | `{ file, at, offset, vol }`; `at` is seconds or an event name (`land`, `text`, `qr`, `release`, `qrIn` …). Files come from `sfxDir` |

| Card | Closes | Move | Status |
|---|---|---|---|
| `cta-who-is-makey` | *Who is Makey?* | `parachute` | Draft (2026-12-16) |
| `cta-make-with-makey` | *What is Make with Makey?* | `spring` | Draft (2026-12-16) |
| `cta-make-with-makey-rocket` | *Make with Makey: pre-learning sessions* | `rocket` | Draft (2026-12-17) |

**New concepts (the Lenny's Newsletter workflow):**
1. Draw a random string in the shell. Don't show it.
2. Let it pick one concept from a short list of feasible ones, and set its variations.
3. Build the concept.
4. Hand frame strips to a fresh critic that sees only the images (an Opus sub-agent, no code, no history), and fix what it finds.

`cta-make-with-makey`'s concept was picked this way from four:
- printed onto the headline;
- parts snapping together;
- springing out of the QR;
- the slide.

`cta-make-with-makey-rocket`'s concept was picked the same way (2026-12-17) from four not used before: a zipline down onto the letters, the rocket, a peekaboo from behind the letters, and a skateboard ollie.

## Code

| File | |
|---|---|
| `src/animate.mjs` | Renders a move to transparent frames and encodes them |
| `src/cta.mjs` | Renders a card's frames in the page, decodes the QR, mixes the SFX on the beats, encodes the MP4 |
| `src/card.js` | The card in the page: fusion layers built once, a per-frame state, and the move drawn through an orthographic camera anchored on the letters or the QR, with the light-blue brush outline redrawn per frame from a body mask |
| `src/moves/*.js` | The moves and their kit (`common.js`) |
| `src/encode.mjs`, `src/paths.mjs` | ffmpeg encodes; paths, the shared packages and `sfxDir` from the machine config |

## Rules

- DESIGN.md applies throughout:
  - official Makey only, always red, no mouth;
  - light blue only as his outline;
  - no krackle dots;
  - logo and QR never covered (the words, QR and logo are drawn above him);
  - no dates unless asked.
- Render to a scratch `MFK_OUT` first, show the user, then render the keeper. Keep earlier versions; never hand-edit frames or MP4s.
