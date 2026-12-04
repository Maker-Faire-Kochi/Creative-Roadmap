# Make with Makey, pre-event

Design guidelines for the content that runs **before the Make with Makey sprint opens**: eight design tracks (eight narrative angles inside one brand), each with a written guideline and a snippet of **every content type** the campaign makes: feed carousel and story; live-action video frames (opener, subtitle card over footage, lower third, moment, end card); motion-poster beat key frames; an explainer frame (How things work); a difference-reel frame where the track fits one; a video cover (grid-safe 4:5) and a YouTube thumbnail; an A4 poster and a 16:9 banner; a sticker, a highlight cover and a story reminder. All rendered as stills at final size, checked by layout QA, and laid out as one guideline page per track (the review page and a shareable package).

Read the repo-root `AGENTS.md` first, then [TRACKS.md](TRACKS.md): the eight tracks' guidelines, generated from `content/tracks.mjs`. This workflow sits beside the teaser workflow [`../make-with-makey/`](../make-with-makey/README.md), which stays as it is: the teaser (MAKE WITH MAKEY + COMING SOON, white on red) is selected; everything here is **exploratory** until the user picks a track.

| Track | Direction | Status |
|---|---|---|
| `makey-says-hi` · Makey says hi | General | Exploratory (agent, 2026-12-04) |
| `show-your-work` · Show your work | General | Exploratory (agent, 2026-12-04) |
| `make-some-noise` · Make some noise | Loud Design / Make Some Noise | Exploratory (agent, 2026-12-04) |
| `problem-first` · Problem first | General | Exploratory (agent, 2026-12-04) |
| `the-drop` · The drop | Loud Design / Make Some Noise | Exploratory (agent, 2026-12-04) |
| `the-notice` · The notice | General | Exploratory (agent, 2026-12-04) |
| `your-questions` · Your questions | General | Exploratory (agent, 2026-12-04) |
| `desk-to-faire` · Desk to faire | General | Exploratory (agent, 2026-12-04) |

## Decisions waiting for the user

Recorded 2026-12-04; nothing below is approved yet.
- **Which track**, if any, goes forward. All eight are exploratory.
- **Held facts:** pre-event copy shows no dates and no challenge names (the doc's launch checklist still lists finalising the briefs and confirming prizes and partners, p. 9).
- **On-screen facts** in `content/facts.json`, in particular the build days in Kochi and Calicut (pp. 1, 7).
- **Voice lines** that are copy, not facts (each track's guideline page lists every line it sets). From the first four: "Hi, I’m Makey. Let’s build something real.", "Every week, I’ll bring you one real-world problem.", "You build it. You write it up. You share it.", "Come on your own, or bring a friend.", "Bring a friend.", "One drops every week." New on 2026-12-04: "Start where you are.", "Pass this on.", the form labels WHAT / WHO / HOW / WHERE / WHEN and their answers, the questions ("What is it?", "Who can take part?", "What do I do?", "Does it cost anything?", "When does it start?", "How does a crank work?") and answers ("Anyone.", "No. It’s free."), "Each one matters here.", "What’s the difference?" with SOLO / DUO and ONLINE / BUILD DAY, the route labels YOUR DESK and MAKER FAIRE KOCHI, the explainer's CRANK / ARM and "Turn the crank and the arm lifts.", the fault tag THE PROBLEM, and the placeholders SPEAKER NAME / What they make / Name / Makes.
- **ഉടൻ വരുന്നു** on every sign-off: needs a fluent speaker's review.
- **The content types** (TRACKS.md § The content types) and the ones left out.

## Rules this workflow enforces

- **Studio Sans only on callouts and CTAs** (the user's standing rule). MAKE WITH MAKEY and COMING SOON are lettered by the Poster Studio's own engine; every other word is in its direction's faces (General: Anton, IBM Plex Mono; Noise: Dela Gothic One, Inter; Malayalam: Baloo Chettan 2). QA fails a page that breaks this.
- **Facts come from the event doc.** Every piece in `content/tracks.mjs` names the facts it carries (`facts: []` for a piece with none, such as a placeholder lower third); each must be in `content/facts.json` with its page, or the build stops. No dates, no challenge names, no rewards, prizes or partners (`facts.json` `held`, and the teaser rule). The sign-off is COMING SOON / ഉടൻ വരുന്നു.
- **The official lockup intact**, long on white and paper, border on red and yellow, 28 px clear of everything.
- **Illustrations, not evidence.** Makey, CC0 models and beam-kit assemblies from `design-system/`, drawn on the motion posters' stage; every object but Makey carries an ILLUSTRATION tag. No photographs. Live-action footage is shown as a **grey placeholder** (a plain silhouette and a FOOTAGE tag): never a real person.
- **Every content type in every track**, or a recorded reason to leave it out (`skip` in `tracks.mjs`; only the difference frame is optional).

## Make the examples

```bash
git submodule update --init                                             # Poster Studio (Studio Sans)
(cd ../motion-posters && npm install && npm run build:stage)            # build/stage.js: the 3D stage
npm install

node src/build.mjs all all                         # every track, every form → <outputRoot>/make-with-makey-pre-event/
node src/build.mjs the-drop,the-notice live,beat   # comma lists pick several tracks or forms
node src/build.mjs problem-first story --frames    # one track, one form; plus the story's three key frames
node src/build.mjs makey-says-hi story --video     # the story's 8-second silent loop (only when video is asked for)
node src/critic.mjs r5                             # the critic boards for a round (needs every form rendered)
node src/share.mjs                                 # the shareable package: share/index.html + assets/, share/single.html
node src/tracks-md.mjs                             # regenerate TRACKS.md after changing content/tracks.mjs (--check to verify)
```

Everything that depends on the computer comes from the machine config ([`config/mfk.mjs`](../../config/mfk.mjs); [§ Machine config](../README.md#machine-config)), read in [`src/paths.mjs`](src/paths.mjs): the output root (default folder `make-with-makey-pre-event/` under it), the cache root and Chrome. `MFK_OUT` picks one run's folder and `MFK_CACHE` the 3D stills cache (default `<MFK_OUT>/_cache` when `MFK_OUT` is set, else `make-with-makey-pre-event/_cache` under the cache root); a relative value resolves against the repo root. The Poster Studio and the 3D stage are read from their places in the repo. One headless Chrome at a time: the build, the critic boards and the share package each launch their own, so run them one after another.

Output (`MFK_OUT`):

| File | What |
|---|---|
| `<track>/<track>-carousel-01..05.png` | The carousel, 1080×1350 |
| `<track>/<track>-story.png` | The story, 1080×1920 (`-key1..3.png` with `--frames`, `.mp4` with `--video`) |
| `<track>/<track>-live-01..05.png` | Live-action frames, 1080×1920: opener, subtitle card, lower third, moment, end card |
| `<track>/<track>-beat-01..03.png` | A motion-poster sentence beat, three key frames, 1080×1920 |
| `<track>/<track>-explainer.png`, `-difference.png` | The How things work frame; the difference-reel frame (only where the track has one) |
| `<track>/<track>-cover.png`, `-cover-4x5.png` | The video cover, 1080×1920, and its 4:5 grid crop |
| `<track>/<track>-thumb.png` | The YouTube thumbnail, 1280×720 |
| `<track>/<track>-poster.png`, `-banner.png` | The A4 poster, 2480×3508 (300 dpi); the banner, 1920×1080 |
| `<track>/<track>-sticker.png`, `-highlight.png`, `-reminder.png` | The sticker (transparent, 1080²), the highlight cover (1080², circle-safe), the story reminder |
| `qa.json` | Per piece: its QA problems (empty is a pass) and the facts it carries |
| `index.html` (+ `_fonts/`) | The review page: the guideline page over the full-size renders, with the QA result |
| `share/index.html` + `share/assets/` | The shareable package: same page, WebP images (long edge ≤ 1600 px), fonts beside it, relative links only |
| `share/single.html` | The same page in one self-contained file: images (long edge ≤ 720 px) and fonts embedded, no external requests |
| `critique/<round>/` | The critic boards, the prompt for that round and each critique; `critique/scores.json` the scores per round |
| `_cache/` | The 3D stills |

The build exits 1 if any piece fails QA, after writing everything, so the failing piece can be looked at.

**Repeatability.** Every render is byte-identical from run to run. The A4 poster used not to be (its 3D art, downscaled from twice the page size, varied by one colour level in a few thousand channel values): Chrome rasterised the large page on several threads. The build now runs Chrome with one raster thread and without GPU rasterisation (`--num-raster-threads=1 --disable-gpu-rasterization`); three runs of two posters were identical (2026-12-04).

## How it works

1. **`content/tracks.mjs`** is the one source of truth: the forms (sizes, safe areas, why each earns its place), the 3D stills (`ART`, with the parts a label can point at), and per track its direction, faces, colour roles, device, guideline text, one rule per content type, the forms it leaves out with the reason, its status and every line of copy with the facts it carries. `content/facts.json` holds the facts and their pages.
2. **`src/art.mjs`** draws each 3D still once (cached): the awareness carousels' still renderer (`workflows/awareness-carousels/src/studio-stills.mjs`) on the motion posters' stage, both unchanged.
3. **`src/kit.mjs`** is the shared kit (page CSS, QA rules, element helpers: callout, CTA and sign-off, bubble, window, tiles, form fields, seal, route, footage placeholder). **`src/compose.mjs`** writes the carousel, story, poster and banner of the first four devices; **`src/more.mjs`** the four newer devices and every track's other forms.
4. **`src/browser.mjs`** runs in the page: it letters the Studio Sans canvases with the Studio's own `layoutTreatment` / `appendTreatmentArtwork` / `drawPosterScene` (one cell per word, so a word space survives), fits every text to its box, places the art without stretching or flipping it, draws routes and leader lines, points speech-bubble tails, and runs the QA.
5. **QA** (in `browser.mjs`, rules in `kit.mjs`): nothing leaves the page; text and logo inside the safe area (stories and video frames keep 250 px top and 340 px bottom clear of Instagram's overlays; the video cover keeps them inside its 4:5 crop; the thumbnail keeps out of the running-time corner; the highlight keeps inside its circle); no text overflows; minimum sizes; no two elements collide (12 px, 28 px around the logo; stills composed as one scene may overlap each other); the logo keeps its proportions, unfiltered; no art is mirrored; Studio Sans only in callouts and CTAs; every other text in its role's face and weight; the direction's fonts loaded.
6. **`src/guide.mjs`** writes the guideline page from `tracks.mjs`, `facts.json` and what is rendered; **`src/review.mjs`** uses it for the local `index.html`, **`src/share.mjs`** for the share package (and checks it carries no local path). **`src/tracks-md.mjs`** writes `TRACKS.md` from the same data.

## The method

Adapted from Anshu Chimala, "How to turn your AI into a world-class designer" (Lenny's Newsletter, 2026-09-01), a Discover → Define → Deliver process for AI-made design. **About 2,500 words are public**: the introduction, the three stages and Techniques 1–6. Technique 7 ("Remove AI tells") is behind the paywall; nothing here claims to follow it.

What this workflow takes, and how:

| Article | Here |
|---|---|
| **Discover: go broad, not deep** (Technique 2: list many ideas with short descriptions, react, sharpen the favourites, then write the build prompt) | The tracks came from a broad list of narrative angles (who speaks to whom). Eight were kept (four on 2026-12-04, four more the same day after the user asked for more) because they differ in **voice**, not just palette, so each changes the copy, the role of Makey and the one image. `TRACKS.md` is the sharpened result; `content/tracks.mjs` is the build prompt in data. |
| **Taste references as a moodboard, not a target** (Technique 3 tips) | The media team's recent red-and-white poster series (shared with the request, not in the repo) is the moodboard: their rhythm (one big statement, a framed image, one supporting line, the logo bottom right) and their confidence. Not their type: they set every word in Studio Sans, which the user has ruled out. Not their photographs. |
| **A critic sub-agent in a fresh context** (Technique 3: only the screenshot, never the code or earlier critiques; name the aesthetic, imagine a top studio's execution, list the biggest gaps, score out of 10; the same prompt every time; the stopping bar kept out of the prompt; one or two rounds first to see whether it converges) | `content/critic.md` is the fixed prompt. `src/critic.mjs <round>` makes one board per track. Each board goes to its own fresh sub-agent with the moodboard (if available) and nothing else. The bar is 9/10; stop at the bar or after two rounds of a series, whichever comes first, and record each round's scores. The brand constraints are written into the prompt (an adaptation): the repo's rules outrank taste, so the critic judges inside them. |
| **Choose the right model per role** | The critic runs on the strongest model available; the builder can be smaller. |
| **Deliver: cut what doesn't add value** (Technique 6) | Each round ends with a cut pass, recorded in `TRACKS.md` § Never: no slide counters, no decorative marks, one accent per headline, one dominant image event per piece. |
| **Seed strings** (Technique 1) | Not used for these eight: the variety comes from the narrative brief, and every render must repeat exactly (`tests/workflows`). A future exploration may draw a seed once, record it in the track's notes, and keep the renders deterministic. |
| **Image and video generation** (Techniques 4, 5) | Not used. They cost money, and the repo forbids generated objects presented as real exhibits. The repo's own CC0 models, beam kit and Makey are the image layer; the Poster Studio's letter loop is the motion. |

### The loop

1. Render every form for every track. Look at every render yourself at full size and fix what QA can't see.
2. `node src/critic.mjs r<n>`. For each track, a fresh sub-agent gets `critique/r<n>/prompt.md`, the board `critique/r<n>/<track>.png` and the moodboard (if you have it locally), and returns a critique ending in `SCORE: n/10`. Keep each critique next to its board and add the score to `critique/scores.json`.
3. Take the fixes that keep the tracks inside the brand and distinct from each other; write down the ones you decline and why. Re-render.
4. Stop when every track scores 9 or more, or after two rounds of a series. Report the scores; never present them as audience evidence.

### Round log

Two series: rounds 1–2 judged the first four tracks in four forms; rounds 3–4 judged all eight in every content type, with the prompt updated once to describe the bigger board (`content/critic.md`). No moodboard was available for rounds 3–4.

| Track | R1 | R2 | R3 | R4 |
|---|---|---|---|---|
| Makey says hi | 5 | 5 | 5 | 6 |
| Show your work | 5 | 5 | 5 | 6 |
| Make some noise | 4 | 4 | 5 | 5 |
| Problem first | 5 | 5 | 5 | 5 |
| The drop | – | – | 5 | 5 |
| The notice | – | – | 5 | 5 |
| Your questions | – | – | 5 | 6 |
| Desk to faire | – | – | 5 | 5 |

The loop stopped at two rounds of each series without reaching the bar. Taken after round 3: Makey's head and chest fill the highlight circle; the difference frame draws solo and duo at one figure height; the explainer's crank is larger with its tag on the object; THE PROBLEM tag with a red ring on the fan's red blades (Problem first); one canonical step sequence in Show your work (01 Build, 02 Document, 03 Submit); the object is on screen from a beat's first key frame; larger sign-offs on carousel ends and reminders; a larger seal on the notice; the Noise lower third on a yellow plate (the tilted blue card is for spoken words only); "showcased", not "Maker Faire Kochi", as Problem first's red word (the lockup already says it). Declined, with the reason: alternating grounds inside a track (red/paper, yellow/blue: each would borrow another track's ground, and yellow throughout is the selected Noise look); Makey holding, carrying or catching parts in new poses, and falling or stacking 3D tiles (new stage poses and assets: a 3D-standard change, the next step if a track is chosen); a panorama carousel for Desk to faire and a new faire object (the tent is the library's own; a stall would be a new asset); contact shadows (the 3D standard has none); removing Makey's eye glow (it is the model's own light). The scores are one critic's taste against the brief, not audience evidence.

Rounds 1–2 (first four tracks): taken after round 1: a real word gap in MAKE WITH MAKEY; ഉടൻ വരുന്നു beside every COMING SOON at the same height; one master greeting; the red fan blades as the problem; the Noise duo only where the copy says "friend"; larger, consistent logos; no slide counters; ruled poster lines; a heavier frame on the Problem-first points; Makey switching sides on one slide. After round 2: Malayalam as tall as COMING SOON, "Maker Faire Kochi" never broken across lines, the cover bubble's tail clear of Makey's raised hand. After the user's second request (2026-12-04): Show your work's Makey turned to face us (head toward the work) and holding the open book on the sign-off; Problem first's fan seen from the side so it reads as a desk fan, and the pale lit lamp replaced by the same fan running (fixed); Makey says hi's story Makey beside the bubble, at full column height.
