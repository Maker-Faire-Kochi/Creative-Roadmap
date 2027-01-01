# CTA cards

One place for every call to action: the vertical card (1080×1920) that closes a video or stands alone as a story. Pick a
**track** (whose call it is and in what look) and a **card**.

```bash
node workflows/cta/src/cta.mjs                                            # lists every track and its cards
node workflows/cta/src/cta.mjs maker-faire registrations-open             # the card with its own move
node workflows/cta/src/cta.mjs maker-faire registrations-open --move=unicycle
node workflows/cta/src/cta.mjs maker-faire registrations-open --at=0.7,1.8,2.1,2.7,6   # those seconds as a contact sheet
node workflows/cta/src/cta.mjs make-with-makey cta-make-with-makey
```

## The tracks

| Track | Look | Cards | Words and code live in |
|---|---|---|---|
| `maker-faire` | General: red, white and cyan, Studio Sans, Makey with his white edge; sound effects, 6.5–7 s | `registrations-open` | here |
| `make-with-makey` | Comic print ("fusion"), 6–7.5 s | `cta-make-with-makey` (jack-in-the-box), `cta-who-is-makey` (parachute), `cta-make-with-makey-rocket`, `challenge-1-motion` | [makey-animations](../makey-animations/README.md) |
| `make-with-makey-8bit` | 8-bit, 8-bit sound, 8 s | `register-now/main` and the challenges, `week-2/callout` | [make-with-makey-8bit](../make-with-makey-8bit/README.md) |
| `announcements` | General films with music, about 10–15 s | `registrations-open/` `pull` (projector screen), `open` (pump), `days` (juggling; shows the event dates), `kids` (seesaw); `stripes` and `city` for any announcement | [event-announcements](../event-announcements/README.md) |
| `live-action` | Makey waves over one or two QR codes, 6 s | `why-kochi`, `call-for-volunteers` | [live-action](../live-action/README.md) (`end` in the story's spec) |
| `builder-inside` | BuilderInside × Maker Faire Kochi, then the red call, 8 s; the link is lettered, no QR | `register`, `make-with-makey` | [builder-inside](../builder-inside/README.md) (`content/cta.json`) |

Only `maker-faire` is made here. The other tracks run their own workflow's generator, so there is one copy of the words
and the code: change a card where it lives, and it changes here too. A new card in one of those workflows shows up in the
list by itself. In `live-action` and `builder-inside` the card is normally built into the video; here it comes on its own
(BuilderInside's starts from black instead of the footage's last frame).

Not here, because they can't be taken out of their piece: the event end card and the on-camera calls of
[how-things-work](../how-things-work/README.md) (`--variant=cta-…`), the date sign-off beat of the
[motion posters](../motion-posters/README.md), and the last slide of every carousel ([workflows/README.md § Carousels](../README.md#carousels)).

## Requirements

Node 24+, Google Chrome, `ffmpeg`. No packages here: run `node assets/setup.mjs` once, which gets what the tracks need
(the packages of `make-with-makey`, `live-action` and `design-system`, the Poster Studio submodule, the motion posters' 3D
stage and the sound effects).

## Output

`MFK_OUT`, else `<outputRoot>/cta/<track>/<card>/`. For `maker-faire`: `<card>-<move>.mp4` (30 fps, H.264 + AAC, BT.709), its
last frame `-last.png` and `qa.json`; with `--at`, `<card>-<move>-moments.png` only. The QR is decoded back from the finished
video. Exit 1: a QR didn't read as its `url`, or a page threw. Exit 2: a usage or spec error.

## The Maker Faire Kochi track

One spec per card, `content/<slug>.json`:

| Key | |
|---|---|
| `headline` | 2–4 lines, **one word on each**, capitals. The last word is the news and is set largest |
| `url`, `urlShown` | The QR's address, and the same without `https://`, in lower case. For a new card, open the page first |
| `action` | The line that arrives with the QR, e.g. SCAN TO REGISTER |
| `move` | One of the moves below; `--move` overrides it |
| `status`, `for`, `direction`, `moveWhy`, `copyWhy` | What is approved, what it closes, and where the words come from |

No event date unless the user asks.

| Move | What happens | Seconds |
|---|---|---|
| `striker` | A fairground strength test. The last word is an unlit sign. A first tap hardly moves the puck; then he hits it properly, the word lights as the bell rings, and the QR comes up out of the link plate like a prize ticket | 6.5 |
| `unicycle` | He rides in with the QR balanced on his head, overshoots, nearly drops it and settles in the middle | 7 |
| `slingshot` | The last word hangs on elastic. He hauls it down, lets go, it shoots into place, and he lands on his bottom while the QR slides in beside him | 7 |

All three take any headline. They were chosen so that none repeats a move an earlier CTA has: slide, parachute, spring,
rocket, pump, projector screen, juggling, seesaw, jumping along roofs.

### Writing a move

`src/moves/<name>.js` exports `T` (seconds), `still`, `sfx` (`[file, seconds, volume]`) and `create(S, o)`, which returns
`{ frame(t) }`. Any frame must draw on its own: three pages share the frames. Shake the picture by whole pixels, or two runs differ by a pixel. `src/moves/common.js` has the layout (`BAR`, the
link plate he stands on), the words row by row, the QR's two arrivals (`ticketQR` up out of the plate, `slideQR` along it) and solid bars; the stage, lettering, Makey and his poses come
from the shared General stage, `design-system/stage/` (`stage.js`, `kit.js`, `solid.js`), which event-announcements uses too.

How the first three were found, and how to find the next (the steps of
[this Lenny's Newsletter article](https://www.lennysnewsletter.com/p/how-to-turn-your-ai-into-a-world), its free part):

1. **A random string from the shell**, not from the model. List about ten ideas broadly and let the string order them.
   Leave out moves already used and the rejected ideas in the [event-announcements README](../event-announcements/README.md#what-the-user-has-said).
2. **Rough the first few** with `--at` and look.
3. **A fresh critic** that sees only pictures (a strip, the action at 15 fps, the last frame) and gives the biggest gaps and a
   score. Same prompt every round; never tell it the pass mark.
4. **Cut.** Everything on the last frame must be needed to read, scan or smile.

What the critic taught here:
- The sentence must read from the first frame; the action completes it.
- One action causes everything, the QR included. It never crosses the headline.
- The payoff lands on one frame: the bell and the word together.
- Nothing moves by itself: whatever he let go of either stays put or is still in his hand.
- One thing at a time after the big moment: the word, the cheer, then the QR.
- The scan line comes with the QR, not before it.
- He may be big during the action, but once the last word is lit he stays below it, and at the end nothing touches the QR.

Left from the first draw, not built: a crane that lowers the QR, a skateboard, a zipline, heading each line into place, letter
dominoes, a knife switch, the QR as a yo-yo.

## Rules

- The official Makey only, no clothing or mouth; the lockup and the QR are never covered at the end.
- Sound is effects only and no sparkle chime (user, 2026-12-16), so the striker's bell is a thud and a pop, not a ding.
- Don't edit `design-system/stage/stage.js` or `kit.js` for a card without re-rendering their own films.
