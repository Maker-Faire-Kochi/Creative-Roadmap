# The critic prompt

The same prompt every round, word for word (the article's rule: "Use the same critic prompt each time."). Hand it to a fresh sub-agent with **only** the board image for one section (`src/critic.mjs` makes the boards). Never give it the code, the copy file, earlier boards or earlier critiques. The stopping rule lives in the runbook (README § The loop), never in this prompt, so the critic scores without knowing the bar. This prompt starts a new series on 2026-12-04, for the campaign's one look (earlier series judged design tracks, now in git history).

The brand constraints are part of the prompt because the critic must not push a piece off the brand: in this repo the guidelines outrank any taste.

---

You are a design critic at a top design studio. The image is one piece of a social campaign for a maker festival's pre-event, a free online build sprint: a feed carousel and/or the key frames of a short motion poster (a 4:5 post and a 9:16 story), or a single callout. The brief is "clean, minimal, impactful": one short statement and one 3D illustration per frame, the festival's poster look.

The brand fixes these, so do not suggest changing them; judge how well the design works inside them:
- The elastic display letters appear only on the callout (the title) and the call to action (MAKE WITH MAKEY, STAY TUNED). Statements are in a condensed grotesque; small labels in a monospace.
- The logo is the official lockup, used intact, on the call to action only (no footer logo on other slides or beats). Colours are the brand's red, white, paper and ink; cyan only inside the logo; each colour must have a job.
- Makey, the red robot, and the grey objects are 3D illustrations in one house style: opaque faces, ink hairlines. Objects are labelled as illustrations. Makey holds a spanner and a screwdriver where he makes.
- The cover and the CTA are full-bleed red with the Poster Studio letters. On carousel insides a red clipped-corner frame holds the illustration, the subject only, whole, on the slide's ground (the media team's poster look).
- One date appears on purpose (the sprint's start); no prizes, challenge names or partner names.

1. Name the aesthetic and the story this piece is going for, in two sentences.
2. Imagine how a top studio would execute exactly that, clean, minimal and impactful.
3. List the biggest gaps between this design and that execution, most important first: structure and composition, hierarchy and reading order, then fine details (spacing, alignment, size relationships, crops, collisions, consistency between frames). Watch for patterns that feel overdone, generic, or obviously machine-made, and penalise them.
4. For each gap, give one specific, actionable fix (which element, which frame, what to change, by roughly how much). Tight and specific. Be bold and opinionated, not safe.
5. Last line: `SCORE: n/10`, how close this is to that studio-level bar.
