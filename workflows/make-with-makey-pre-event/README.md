# Make with Makey, pre-event

Content for the weeks **before the Make with Makey sprint opens**: four design tracks (four narrative angles inside one brand), each in the same four forms (a feed carousel, a story, an A4 print poster and a 16:9 banner), rendered as stills at final size, checked by layout QA, and laid out side by side on one review page.

Read the repo-root `AGENTS.md` first, then [TRACKS.md](TRACKS.md): the four tracks' guidelines and the reasons for the four forms. This workflow sits beside the teaser workflow [`../make-with-makey/`](../make-with-makey/README.md), which stays as it is: the teaser (MAKE WITH MAKEY + COMING SOON, white on red) is selected; everything here is **exploratory** until the user picks a track.

| Track | Direction | Status |
|---|---|---|
| `makey-says-hi` · Makey says hi | General | Exploratory (agent, 2026-12-04) |
| `show-your-work` · Show your work | General | Exploratory (agent, 2026-12-04) |
| `make-some-noise` · Make some noise | Loud Design / Make Some Noise | Exploratory (agent, 2026-12-04) |
| `problem-first` · Problem first | General | Exploratory (agent, 2026-12-04) |

## Decisions waiting for the user

Recorded 2026-12-04; nothing below is approved yet.
- **Which track**, if any, goes forward. All four are exploratory.
- **Held facts:** pre-event copy shows no dates and no challenge names (the doc's launch checklist still lists finalising the briefs and confirming prizes and partners, p. 9).
- **On-screen facts** in `content/facts.json`, in particular the build days in Kochi and Calicut (pp. 1, 7).
- **Voice lines** that are copy, not facts: "Hi, I’m Makey. Let’s build something real.", "Every week, I’ll bring you one real-world problem.", "You build it. You write it up. You share it.", "Come on your own, or bring a friend.", "Bring a friend.", "One drops every week."
- **ഉടൻ വരുന്നു** on every sign-off: needs a fluent speaker's review.
- **The four forms** (TRACKS.md § The forms).

## Rules this workflow enforces

- **Studio Sans only on callouts and CTAs** (the user's standing rule). MAKE WITH MAKEY and COMING SOON are lettered by the Poster Studio's own engine; every other word is in its direction's faces (General: Anton, IBM Plex Mono; Noise: Dela Gothic One, Inter; Malayalam: Baloo Chettan 2). QA fails a page that breaks this.
- **Facts come from the event doc.** Every piece in `content/tracks.mjs` names the facts it carries; each must be in `content/facts.json` with its page, or the build stops. No dates, no challenge names, no rewards, prizes or partners (`facts.json` `held`, and the teaser rule). The sign-off is COMING SOON / ഉടൻ വരുന്നു.
- **The official lockup intact**, long on white and paper, border on red and yellow, 28 px clear of everything.
- **Illustrations, not evidence.** Makey, CC0 models and beam-kit assemblies from `design-system/`, drawn on the motion posters' stage; every object but Makey carries an ILLUSTRATION tag. No photographs (the media team's reference posters use product photos of builds; here they would read as entries that don't exist).

## Make the examples

```bash
git submodule update --init                                             # Poster Studio (Studio Sans)
(cd ../motion-posters && npm install && npm run build:stage)            # build/stage.js: the 3D stage
npm install

node src/build.mjs all all                         # every track, every form → <outputRoot>/make-with-makey-pre-event/
node src/build.mjs problem-first story --frames    # one track, one form; plus the story's three key frames
node src/build.mjs makey-says-hi story --video     # the story's 8-second silent loop (only when video is asked for)
node src/critic.mjs r1                             # the critic boards for a round (needs all four forms rendered)
```

Everything that depends on the computer comes from the machine config ([`config/mfk.mjs`](../../config/mfk.mjs); [§ Machine config](../README.md#machine-config)), read in [`src/paths.mjs`](src/paths.mjs): the output root (default folder `make-with-makey-pre-event/` under it), the cache root and Chrome. `MFK_OUT` picks one run's folder and `MFK_CACHE` the 3D stills cache (default `<MFK_OUT>/_cache` when `MFK_OUT` is set, else `make-with-makey-pre-event/_cache` under the cache root); a relative value resolves against the repo root. The Poster Studio and the 3D stage are read from their places in the repo.

Output (`MFK_OUT`):

| File | What |
|---|---|
| `<track>/<track>-carousel-01..05.png` | The carousel, 1080×1350 |
| `<track>/<track>-story.png` | The story, 1080×1920 (`-key1..3.png` with `--frames`, `.mp4` with `--video`) |
| `<track>/<track>-poster.png` | The A4 poster, 2480×3508 (300 dpi) |
| `<track>/<track>-banner.png` | The banner, 1920×1080 |
| `qa.json` | Per piece: its QA problems (empty is a pass) and the facts it carries |
| `index.html` | The review page: the four tracks side by side, each track's rationale, QA, copy and facts with their pages |
| `critique/<round>/` | The critic boards and the prompt for that round |
| `_cache/` | The 3D stills |

The build exits 1 if any piece fails QA, after writing everything, so the failing piece can be looked at.

**Repeatability.** The carousel, story (stills, key frames) and banner are byte-identical from run to run (the test declaration builds a carousel). The A4 poster is not quite: rendered at twice the page size, its downscaled 3D art varies by at most one colour level in a few thousand of its 26 million channel values between runs (SSIM 1.000; measured 2026-12-04). Compare posters by pixels with that tolerance, not with `cmp`.

## How it works

1. **`content/tracks.mjs`** is the one source of truth: the forms, the 3D stills (`ART`), and per track its direction, faces, colour roles, layout switches (`bubble`, `steps`, `plates`, `frame`), status and every line of copy with the facts it carries. `content/facts.json` holds the facts and their pages.
2. **`src/art.mjs`** draws each 3D still once (cached): the awareness carousels' still renderer (`workflows/awareness-carousels/src/studio-stills.mjs`) on the motion posters' stage, both unchanged.
3. **`src/compose.mjs`** writes each piece as an HTML page: one skeleton per form, the track's switches, fonts from `brand/tokens.css`, logos from `brand/logo/official/`.
4. **`src/browser.mjs`** runs in the page: it letters the Studio Sans canvases with the Studio's own `layoutTreatment` / `appendTreatmentArtwork` / `drawPosterScene` (one cell per word, so a word space survives), fits every text to its box (one size per element), places the art without stretching or flipping it, points the speech bubble's tail at Makey, and runs the QA.
5. **QA** (in `browser.mjs`, rules in `compose.mjs`): nothing leaves the page; text and logo inside the safe area (the story keeps 250 px top and 340 px bottom clear of Instagram's overlays); no text overflows; minimum sizes; no two elements collide (12 px, 28 px around the logo); the logo keeps its proportions, unfiltered; no art is mirrored; Studio Sans only in callouts and CTAs; every other text in its role's face and weight; the direction's fonts loaded.
6. **`src/review.mjs`** rewrites `index.html` from what is in `MFK_OUT`.

## The method

Adapted from Anshu Chimala, "How to turn your AI into a world-class designer" (Lenny's Newsletter, 2026-09-01), a Discover → Define → Deliver process for AI-made design. **About 2,500 words are public**: the introduction, the three stages and Techniques 1–6. Technique 7 ("Remove AI tells") is behind the paywall; nothing here claims to follow it.

What this workflow takes, and how:

| Article | Here |
|---|---|
| **Discover: go broad, not deep** (Technique 2: list many ideas with short descriptions, react, sharpen the favourites, then write the build prompt) | The tracks came from a broad list of narrative angles (who speaks to whom). Four were kept because they differ in **voice**, not just palette, so each changes the copy, the role of Makey and the one image. `TRACKS.md` is the sharpened result; `content/tracks.mjs` is the build prompt in data. |
| **Taste references as a moodboard, not a target** (Technique 3 tips) | The media team's recent red-and-white poster series (shared with the request, not in the repo) is the moodboard: their rhythm (one big statement, a framed image, one supporting line, the logo bottom right) and their confidence. Not their type: they set every word in Studio Sans, which the user has ruled out. Not their photographs. |
| **A critic sub-agent in a fresh context** (Technique 3: only the screenshot, never the code or earlier critiques; name the aesthetic, imagine a top studio's execution, list the biggest gaps, score out of 10; the same prompt every time; the stopping bar kept out of the prompt; one or two rounds first to see whether it converges) | `content/critic.md` is the fixed prompt. `src/critic.mjs <round>` makes one board per track. Each board goes to its own fresh sub-agent with the moodboard and nothing else. The bar is 9/10; stop at the bar or after two rounds, whichever comes first, and record each round's scores. The brand constraints are written into the prompt (an adaptation): the repo's rules outrank taste, so the critic judges inside them. |
| **Choose the right model per role** | The critic runs on the strongest model available; the builder can be smaller. |
| **Deliver: cut what doesn't add value** (Technique 6) | Each round ends with a cut pass, recorded in `TRACKS.md` § Never: no slide counters, no decorative marks, one accent per headline, one dominant image event per piece. |
| **Seed strings** (Technique 1) | Not used for these four: the variety comes from the narrative brief, and every render must repeat exactly (`tests/workflows`). A future exploration may draw a seed once, record it in the track's notes, and keep the renders deterministic. |
| **Image and video generation** (Techniques 4, 5) | Not used. They cost money, and the repo forbids generated objects presented as real exhibits. The repo's own CC0 models, beam kit and Makey are the image layer; the Poster Studio's letter loop is the motion. |

### The loop

1. Render all four forms for all four tracks. Look at every render yourself at full size and fix what QA can't see.
2. `node src/critic.mjs r<n>`. For each track, a fresh sub-agent gets `critique/r<n>/prompt.md`, the board `critique/r<n>/<track>.png` and the moodboard (if you have it locally), and returns a critique ending in `SCORE: n/10`. Keep each critique next to its board.
3. Take the fixes that keep the tracks inside the brand and distinct from each other; write down the ones you decline and why. Re-render.
4. Stop when every track scores 9 or more, or after two rounds. Report the scores; never present them as audience evidence.

### Round log (2026-12-04)

| Track | Round 1 | Round 2 |
|---|---|---|
| Makey says hi | 5 | 5 |
| Show your work | 5 | 5 |
| Make some noise | 4 | 4 |
| Problem first | 5 | 5 |

The loop stopped at two rounds without reaching the bar. Both rounds asked for the same larger moves, which are the next step if the user wants to push a track further: crop Makey at the page edge for scale; give Makey new 3D poses that touch the parts (holding, slotting, pointing); vary the slide layouts within a track; and, against the brand as it stands, alternate grounds within a track. After round 2 only the agreed small fixes were taken: Malayalam as tall as COMING SOON, "Maker Faire Kochi" never broken across lines, the cover bubble's tail clear of Makey's raised hand. The scores are one critic's taste against the moodboard, not audience evidence.

Taken after round 1: a real word gap in MAKE WITH MAKEY (all four critics read "MAKEWITH"); ഉടൻ വരുന്നു beside every COMING SOON at the same height; one master greeting for Makey; the red fan blades as the problem (red marks a fault in the 3D standard); the Noise duo only where the copy says "friend"; larger, consistent logos; no slide counters; ruled poster lines instead of bullets; a heavier frame on the Problem-first points; Makey switching sides on one slide. Declined: red grounds for Show your work and white slides for Makey says hi (each would make one track look like another); cropping Makey at the page edge (kept whole, so the M badge and the feet read); dropping the Kochi and Calicut build days (they are in the doc, pp. 1, 7; listed for the user's approval instead); broken-object 3D (the library has no broken states; adding them is a 3D-standard change).
