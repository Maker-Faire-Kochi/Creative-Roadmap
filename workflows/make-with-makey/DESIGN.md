# Make with Makey: the fusion look (design guideline)

The look of the Make with Makey build sprint, set by the fusion REGISTER NOW posters (fusion round 3, selected
2026-12-16). It joins two earlier tracks:
- **The art track:** the team painting's indigo ground, paint plate, splatter and comet star.
- **The comic track:** a Spider-Verse-style print with halftone shading, an inked line, a burst and misregistered plates.

This file is the reference for every Make with Makey piece in this look: posters, stories, the Luma cover, CTA end
cards and Makey's animations. The pipelines that apply it are this workflow (stills) and
[`workflows/makey-animations/`](../makey-animations/README.md) (moves and end cards).

**Direction.** General, in a Make with Makey campaign variant. It keeps General's IBM Plex Mono Medium for labels and details.

Recorded deviations, made at the user's request:
- the indigo ground;
- the Poster Studio letters (Studio Sans, Air) for the headline on stills too, as the campaign's teasers already do;
- yellow caption boxes.

The indigo ground departs from the maker-red pre-event look. The brand lead's sign-off is still open, so get it before scheduling.

Read the repo-root `AGENTS.md` and `guidelines/docs/creative-guidelines.md` first; this file only adds to them.

## 1. Anatomy of a poster

| Part | What | Where (post 1080×1350; story 1080×1920) |
|---|---|---|
| Label | `MAKE WITH` / `MAKEY`, two lines, white Plex Mono Medium 56 px, tracking +0.06 em | Top left, 64 px in, 54 px down (story: 264 px down) |
| Logo | The official **border** lockup (`brand/logo/official/MF_Kochi_Logo_border.png`), 330 px wide | Top right, 64 px in, 58 px down (story: 268 px down). Never covered, recoloured or cropped |
| Makey | The official Make: Makey in 3D, printed in halftone, with a light-blue brush outline, a yellow halftone burst behind his head and the comet ring | Placed by the layout archetype (§ 5); shrinks until he clears the logo, the QR, the label and the text block |
| Headline | `REGISTER` / `NOW` in the Poster Studio letters (Air treatment, original font, stack layout, smooth), white, with a red plate offset 5 px right and 4 px down and a cyan plate 3 px left and 2 px up, skewed −7° | The biggest thing on the page; its box comes from the archetype |
| Tag | The kicker (`FREE · 4 WEEKS`, `WEEK 1 CHALLENGE` …), Plex Mono Medium 26 px, indigo on a white tab | Starts the text block |
| Caption box | The track name (`ONLINE` / `BUILD SPRINT`), Plex Mono Medium 46 px, ink on yellow `#fdc902`, 5 px ink border, a hard 7 px ink drop shadow | 14 px under the tag |
| URL | `makerfaire.in/makewithmakey/register`, Plex Mono Medium 22 px, sky `#9fd5f4` | 14 px under the caption box |
| QR | The register URL, error correction M, 4-module quiet zone, ink modules on a white plate (12 px padding), 176 px | Bottom corner opposite the text block |
| Sparkles | Up to 11 four-point stars, yellow or white with an ink line, a few dots | Free space only (§ 4) |

The text block (tag, caption, URL) is lifted as one piece if it would run past the bottom. On a story it stays above
y 1715, clear of the reply bar, and nothing important sits above y 210.

## 2. Colour

| Name | Hex | Use |
|---|---|---|
| Indigo ground | `#3a3b9f` | The page. The paint plate's strokes stay tonal |
| Deep indigo dots | `#2a2b86` | The halftone screen that darkens toward the edges (18 px screen at 15°), for depth |
| Maker red | `#ea002a` | Makey (always), the headline's red plate, splatter, the comet's rim |
| Cyan | `#00aeef` | The headline's cyan plate; the halftone in Makey's white parts |
| Sky | `#9fd5f4` | **Only** Makey's brush outline and the URL. Never a splash or a halo, never round the comic marks (the team found light blue behind Makey "off", 2026-12-15) |
| Yellow | `#fdc902` | Caption boxes, the burst (with `#f39200` dots), sparkles, the comet's core |
| Ink | `#141414` | Lines, the caption box's border and shadow, QR modules |
| White | `#ffffff` | Headline, label, tag tab, QR plate, sparkles, emanata |

Colour stays purposeful (AGENTS.md): red is Makey and emphasis, yellow is the one call-out box and the burst.

## 3. Makey

- **The official Make: Makey only:** Kim Dow's robot as drawn on make.co and makerfaire.com, rebuilt from our own
  geometry in `src/makey/makeyMake.js`. He has:
  - a red dome head with two white eyes;
  - **no mouth, no antennae, no visor**;
  - a white M disc with a seam;
  - shoulder pods, C-grippers and square legs.

  Not the makerfaire.in model (antennae, visor, amber eyes; retired from every workflow on 2026-12-27), and not a character drawn from the paintings.
- **No clothing:** no mundu or other costume (rejected 2026-12-15). Always red; never recoloured.
- **Print shading** (`style: "comic"`): flat colour where lit. Turning away from the light, a screen-space halftone
  (45° screen, 21 px dots, 30 px for close-ups), then hatching, then cross-hatching in the deepest shadow. No specular
  glints. The ink line is a little heavier on the shadow side and wobbles in width like a brush.
- **The brush outline:** light blue round his body only, of uneven width like a loaded brush, with a few flicks. A turbulence
  displacement gives it bristle texture. Keep the texture (the smooth outline was rejected).
- **Feelings live in the eyes and the body.** Eye shapes are in `LIDS`: happy, joy, laugh, calm, smug, focused, angry,
  worried, sad, surprised, shocked, curious, wink, sly, sleepy, starry, love and dizzy. Poses are in
  `src/makey/poses.mjs`: cheer, wave, listen, breathe, aha, point, think, proud, shocked, love, run, dizzy, sad and
  laugh, plus the fun ones `starjump`, `disco` and `dab` (2026-12-16; they set `liveLegs`, so their legs move). Each poster picks one
  pose (spec `posters[].pose`). Nothing may read as a mouth: a crescent under an eye or the dark neck band shown by a head tipped far back.
- **Comic marks (emanata)** are 3D solids built with him, in white, yellow, sky or red with the same ink line:
  - strokes, bursts, a sweat drop, a bulb, "!" and hearts;
  - sparkle, notes, sound waves, breeze, hop marks, speed lines, thinking dots, dizzy stars, a tear, wave arcs and point strokes.

  Use two or three per pose at most.

## 4. The fusion layers (bottom to top)

1. Indigo ground and the paint plate (`paintSVG`, mode `plate`, seeded by the poster's string).
2. Splatter massed round Makey in red, yellow and white, never on the words; up to three painted stars.
3. The comic layer:
   - deep-indigo halftone growing toward the edges;
   - 40 faint white speed lines (12 % opacity) radiating from his head;
   - a yellow halftone burst behind his head with a 6 px ink edge.
4. The headline's plates, then the headline (under Makey, unless the archetype lays it over him).
5. Makey's brush outline, then Makey.
6. The comet: a red and yellow arc round his head, on the side away from the words, with a big and a small star.
7. **Sparkles:** the space filler, picked by the user as option C of five on 2026-12-15. They sit:
   - on a 26 px grid, at least 150 px apart;
   - never on the words, on Makey (46 px margin) or in his burst.
8. Label, tag, caption box, URL, QR and logo, always on top.

**Never** use Kirby-krackle black dot clusters on any comic-style piece (rejected 2026-12-15). No meme stickers or
overlays (they pull attention from the content).

## 5. Layout: six archetypes, picked by random strings

No single template (user, 2026-12-15). Each poster gets one archetype. The spec's **round string** shuffles the six
over the posters, and each **poster string** sets the variations: side (mirrored or not), tilt and size. This is the
Lenny's Newsletter (Chimala) random-string technique: the string brings variety, the rules below bring judgment. The
strings are kept in the spec, so a set re-renders the same; `--reroll` draws a new set.

| Archetype | Makey | Words |
|---|---|---|
| `peek` | His giant head rising over a bottom corner, claws on the edge, looking up at the words | Headline top, text block under it |
| `hang` | Dangling from the top edge by his claws, feet just above the words | Full-width headline at mid height |
| `leap` | A diagonal jump across the poster (the cheer), tilted | Headline low, text block under it |
| `giant` | Small, standing on the huge words (the selected `main` poster) | The headline is the hero |
| `side` | Leaning in from one edge at mid height | Headline and text on the other side |
| `closeup` | His face fills the top; the words sit over his body | Headline laid over him |

Every archetype keeps the logo, the QR, the label and the text block clear. Makey shrinks (6 % a step) until his
drawn pixels clear them.

## 6. Words

- Only the campaign's own words: the label MAKE WITH MAKEY, the headline (REGISTER NOW), the kicker, the track name
  and the URL. The track names, "free" and "four-week online build sprint" come from makerfaire.in/makewithmakey.
- **No dates** unless the user asks for a dated piece (the Luma covers are dated). Never invent deadlines, prizes,
  venues or eligibility.
- Use clear, full words: CODING, not CODE.
- Captions follow AGENTS.md: a keywords line, then 3–5 hashtags from the pool. A caption needs no approval; the user posts.

## 7. QR and logo

- **QR:** the register URL with its 4-module quiet zone on a white plate, never recoloured or covered. Every build
  decodes each saved PNG and stops if a code doesn't read back the spec's URL (`qa.json`).
- **Logo:** the border lockup on indigo, intact: original proportions and colours, never overlapped (AGENTS.md). It stands at the bottom left, under the caption block (under the QR in `peek` and `side`), and the black TinkerSpace logo on a white plate of its size at the top right (`partnerPlate` in `src/kit.js`; user, 2026-12-28).

## 8. Applications

| Piece | Size | Notes | Pipeline |
|---|---|---|---|
| Post | 1080×1350, saved 2160×2700 | As § 1 | `node src/build.mjs <slug>` (this workflow) |
| Story | 1080×1920, saved 2160×3840 | Text inside y 210–1715 | Same |
| Session cover (Luma, banners) | 2160×2160 for Luma (square, ≥800 px, Luma rounds the corners); 3840×2160 for 16:9 | § 8.1. Dates allowed (asked) | `node src/session.mjs <name>` (this workflow) |
| Carousel | 1080×1350, saved 2160×2700 | Cover and CTA in this look (§ 1–7; the CTA has the QR, the cover none); inside slides as clean pages (white paper in the indigo clipped-corner frame, the flat-style Makey with CC0 models, Anton statement), no logo inside | `node src/carousel.mjs <slug>` (this workflow, [CAROUSELS.md](CAROUSELS.md)) |
| CTA end card | 1080×1920, 6 s, 30 fps, MP4 | The fusion ground with headline, text block, QR and logo. Makey enters with a move (§ 9) and lands on the words | [`makey-animations`](../makey-animations/README.md): `node src/cta.mjs <slug>` |
| Makey animation | 1080×1080, 24 fps, transparent | WebM (VP9 alpha), HEVC .mov with alpha, ProRes 4444, GIF, APNG | [`makey-animations`](../makey-animations/README.md): `node src/animate.mjs <move>` |

### 8.1 Session covers

A workshop or session in the sprint gets one cover per format, from `content/sessions/<name>.json`.
- **Title:** a short, punchy title in Studio lettering, one word per row. A short joining word becomes a small yellow tag in front of its row: HARDWARE / IN MAKING, PROMPT / TO PROJECT. "Vibe illa per" (the team, 2026-12-16) means a plain descriptive title isn't enough: it needs a hook.
- **Words:** an ONLINE WORKSHOP or ONLINE SESSION tag, MENTOR plus the name in the yellow caption box, and the date and time in Plex (the date in yellow).
- **Kept off the cover:** the meet link.
- **The mentor:** the cut-out photo, upper body only, running off the bottom edge. The edge treatment is the white drop: a white edge plus a navy shadow offset 16, 14 (selected 2026-12-15; the red outline made it worse).
  - Upper body only: `photoCut` trims below the waist.
  - `outlineCut` stops the edge below the sleeves, where the arms leave gaps.
  - A colour fringe from a green-screen source may be neutralised; nothing else is retouched.
- **The backdrop** (`backdrop`):
  - the yellow halftone burst behind the head;
  - or, for a topic it fits, a big comic code-editor window (`window`): an ink title bar with red, white and cyan dots, the burst's yellow halftone page, abstract code bars only in the strips clear of the mentor (`zones`), a red cursor, a hard ink drop shadow, tilted 3°, bleeding off the edge.
- **Makey:** his torso cut by the bottom edge, a slight tilt, both arms up with star eyes, light-blue brush outline. He sits on the mentor's free side facing the mentor, with a comic balloon (Comic Sans MS Bold) on his facing side: THE GOAT!!, aka @truevibecoder!!!.
- **Layout:** the text column on the left. In 16:9 the backdrop window grows toward the headline to fill the middle.

## 9. Motion

- **Pose to pose, with flow:** key poses joined by Hermite curves, so velocity carries through each pose.
- **Follow-through:** damped springs driven by his own acceleration. His head nods on a landing, his arms whip and his body rocks when he stops.
- **Squash and stretch:** at most 25 % on impact, about 5 % stretch in a fast fall, scaled about the contact point.
- **Eyes:** expressions tween lid curve to lid curve. Star, heart and X shapes swap behind a blink. The eyes pop wide on a new feeling.
- **Marks:** comic marks come in on beats (the "!" at the top of an arc, the sweat drop in a fall, sparkles for a
  ta-da). The world marks are white solids with the ink line: swirl rings, impact strokes, dust puffs, speed lines.
  A soft indigo contact shadow under him keeps the floor readable on any background.
- **The halftone sits in screen space,** as in print: the dots stay put while he moves. For a calmer look, use
  `--style=flat` (solid two-tone shading with the ink line, no dots).
- **Sound on cards:** pops on arrivals, a whoosh on fast entries, a low impact on a landing, all from the configured SFX library.
- **Moves so far:**
  - `slide`: swirl in from below, top of the arc, fall into a sit, land on his bottom, slide, ta-da. Selected 2026-12-16.
  - `parachute`: drifts down under a red and white canopy, lands, and the canopy collapses.
  - The floss dance was tried and replaced (2026-12-15).

## 10. Decisions log

| Decision | Status |
|---|---|
| Official Make: Makey, no mouth, antennae or visor, no mundu | Rule (2026-12-15) |
| Art track (indigo painting ground) | Kept as a source of this look |
| Comic track (Spider-Verse print) | Kept as a source; the team liked it |
| Fusion track (art + comic) | **Selected** as the Make with Makey look (2026-12-16) |
| Light blue only as Makey's outline, with brush texture | Rule (2026-12-15) |
| Kirby krackle dots | Rejected (2026-12-15) |
| Sparkles as the space filler (option C of five) | **Selected** (2026-12-15) |
| Free layouts from random strings | **Selected** (2026-12-15) |
| Floss animation | Replaced by `slide` (2026-12-15) |
| Session cover: mentor edge = white drop with navy shadow (red outline rejected), upper body only | **Selected** (2026-12-15) |
| Session cover: a hook title (PROMPT TO PROJECT), not a plain description (VIBE CODING YOUR PROJECT) | **Selected** (2026-12-16, the team: "Vibe illa per") |
| Session cover backdrop: the comic code window (random-string pick of five), in place of the burst | **Selected** (2026-12-16) |
| Fun poses `starjump`, `disco`, `dab`; MAKE WITH MAKEY as the headline with REGISTER NOW small (`make-with-makey-headline`, the dab) | Exploratory (2026-12-16) |
| Moon backdrop (`backdrop: "moon"`) in place of the burst and comet, for night events; first used on the Calicut BuildSprint | Exploratory (2026-12-24) |
| Sparkles now measured against Makey's true size (they could land on him) | Fix (2026-12-16) |
