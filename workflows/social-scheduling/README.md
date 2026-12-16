# Social scheduling: LinkedIn, YouTube and X

Cross-posts finished Maker Faire Kochi content to the **LinkedIn company Page**, **YouTube** (Shorts and the Posts tab) and **X**. Each platform ranks posts its own way, so each gets its own format, caption and tags. The art is the same; the wrapper around it changes. Instagram stays in [`instagram-scheduling/`](../instagram-scheduling/README.md).

**Research:** deep research, 2026-11-04. The report is `output/research/reports/LinkedIn YouTube X posting rules.md` and the notes are in `output/research/research_notes/LinkedIn YouTube X posting rules/`; both are git-ignored. Every rule below cites it. Re-run the research every few months, because all three platforms changed their ranking in 2025–26.

**Status (2026-11-04):**
- The converter, the checks and the ledger are tested on the pilot plan.
- The browser drivers have **not been calibrated** against the live sites yet. Run them supervised; see *Scheduling*.
- The pilot captions are drafts.

## Hard rules
1. **Same gates as Instagram.**
   - The user approves every caption, word for word, before it is scheduled.
   - A fluent speaker reviews any Manglish or Malayalam, recorded with `--fluent`.
   - Never publish immediately.
   - Never edit or re-render something that is already scheduled: delete it on the platform first.
2. **Our own renders only.** Upload from `output/`, never a download from Instagram: X cuts reposts that carry another platform's watermark by about 90% (Nikita Bier, Apr 2026).
3. **Content rules carry over:**
   - no event date ("coming soon")
   - CODING, not CODE
   - no invented venues, claims or roles
   - volunteer calls are Kerala-wide, with `makerfaire.in/volunteer` re-checked
   - Maker Stories is "coming"
   - official lockups intact
   - every QR is decoded (`transform.py` does it, and `"qr"` in the plan item asserts the URL)
4. **Account tags are allowed on LinkedIn and X** (user, 2026-11-04), but only real partners named in the post. `prepare.py` lists every `@mention` so the approver sees them. YouTube doesn't use them.
5. **No account identifiers in the repo.** The LinkedIn Page id goes in `MFK_LINKEDIN_PAGE`, in your shell. Screenshots and ledgers go to `output/social/` (git-ignored).

## What changes per platform

| Source (made for Instagram) | LinkedIn Page | YouTube | X |
|---|---|---|---|
| **Carousel** (4:5 slides) | **PDF document**, one page per slide (`document.pdf`), plus a document title. Multi-image posts can't be scheduled on Pages; document posts led 2025 Page benchmarks. A PDF can't be edited after posting. | **Posts-tab image post** (up to 10 images). Test the 4:5 size first, and re-render 1:1 only if YouTube crops it (user, 2026-11-04). **Never a slideshow Short** (inauthentic-content policy). | **Thread, one slide per post**: post 1 is slide 1 plus the copy, and each reply is the next slide with its own sentence. Never a 4-image grid, which crops slide text. |
| Carousel story stills (9:16) | dropped (no Stories) | dropped | dropped (cropped) |
| **Motion poster** | `post.mp4` (4:5) as native video | **Short** from `story.mp4` (9:16). Audio is an A/B test (user, 2026-11-04): `youtube_audio` is `"silent"` or a licensed Audio Library bed. | `post.mp4` (4:5) |
| **Live-action story** | the 9:16 as-is, plus `captions.en.srt` | **Short** with `captions.<lang>.srt` and `captions.en.srt`. Set the video language to Malayalam for Manglish speech. | the 9:16 as-is, **no SRT** (the cards are burned in). Free accounts reportedly cap video at 140 s (to test). |
| **CTA image** (QR) | single image; the URL as plain text in the caption | Posts-tab image with the URL in the text; the volunteer URL also goes in the channel links (by hand, once) | image; the **URL goes in a self-reply**, not post 1 |

`platforms.json` holds these routes with their sources, plus the media limits and caption limits the scripts enforce.

## Captions file

Each plan names its captions file (`content/<plan>.md`). This is the one source of truth for that plan's cross-post copy. There is one section per item and platform:

```
## C05 · linkedin
title: Repair is making (2 slides)        ← documents only: the document title
Keyword-first line: what this is about, in plain words, no hashtag, no emoji.
One sentence that adds what the art doesn't say.

{Manglish line, copied from the approved source, only on Manglish items}

One genuine question.
Maker Faire Kochi is coming soon. makerfaire.in
#MakerFaireKochi #RightToRepair #CircularEconomy

## M05 · youtube
title: Fixed a fan? That's making. | Maker Faire Kochi   ← Shorts: keyword first, ≤60 characters, no hashtags
First sentence restates the title with 1–2 search phrases (≤150 characters show in search).
Context, the coming-soon line, a URL, credits (CC0 models; music track and artist).
#MakerFaireKochi #MakerFaire #Repair #Kochi
tags: Maker Faire Kochi, Maker Fair Kochi, …            ← Shorts: the Tags field (variants, misspellings)

## C05 · x
Post 1: the art's own sentence, then one line of context.
#MakerFaireKochi #MakerFaire
---
2/2 the next slide's own sentence                        ← one part per slide; a CTA's link goes in a reply part
```

- Lines starting with `>` are editorial notes and are not posted.
- A YouTube Posts-tab post (carousel or image) has no `title:` or `tags:` line.
- **Drop the bracketed keyword line on all three platforms.** The search words go into the first sentence: LinkedIn's LLM ranker reads it, and YouTube treats keyword lists as spam.
- No "link in bio", no "swipe", no engagement bait ("comment YES"). `prepare.py` rejects them.

## Tags and keywords

Hashtags are labels on all three platforms, not reach, and none of them shows tag sizes any more. Every tag still comes from **one pool**, [`../instagram-scheduling/hashtags.json`](../instagram-scheduling/hashtags.json) (spelling, avoid list, verticals). [`tags.json`](tags.json) only sets how many tags each platform takes and which ones each vertical picks.

| | LinkedIn Page | YouTube | X |
|---|---|---|---|
| Count | 1–3 | 3–5 (the first three show above the title) | 1–2 |
| Where | the last line, never the first | the last line of the description; none in the title | the end of post 1 only |
| Order | `#MakerFaireKochi`, then 1–2 from the vertical | `#MakerFaireKochi #MakerFaire`, then 1 vertical tag, then the place tag | `#MakerFaireKochi` plus one of `#MakerFaire` / `#Kochi` / `#Kerala` |
| Keywords | the first line *is* the keyword line | title + first sentence; variants in the Tags field | in the sentence |

Each vertical's picks and YouTube search phrases are in `tags.json`. The phrases come from YouTube autocomplete (India, 2026-11-04), e.g. "arduino projects malayalam", "3d printing malayalam" and "science project malayalam". "maker faire kochi" has no search demand yet.

**Never:**
- `#MakersOfInstagram`, which belongs to Instagram
- `#Shorts`
- anything on the pool's avoid list

**Candidates** such as `#ScienceProject` and `#Malayalam` become usable once they are added to `hashtags.json` with a measured count, source and date.

Run `python3 tags.py --selfcheck` after editing either file.

## Language

- English always leads, and Manglish runs alongside it, never alone. LinkedIn's "See translation" and X's Grok translation probably don't handle Manglish (to test).
- On LinkedIn, the Manglish line goes after the English opening.
- On X, a Manglish line may lead for Manglish art.
- On YouTube, set the video language to Malayalam for Manglish speech and add an English caption track. A translated title can be added in Studio (*Languages > Add language*).
- Manglish is copied from the approved source (`topics-ml.mjs`, the live-action spec). The fluent-review gate applies to every job that contains it.

## The flow

```bash
cd workflows/social-scheduling && npm install          # once: playwright-core, jsqr, pngjs
python3 tags.py --selfcheck
python3 transform.py --plan plans/2026-11-pilot.json   # → output/social/2026-11-pilot/<CODE>/<platform>/ + manifest.json
python3 prepare.py  --plan plans/2026-11-pilot.json    # checks every caption and file; writes ledger.json + calendar.md
# show the user the captions (and the ledger's see-more previews, mentions, QR URLs); after they approve:
python3 prepare.py --plan plans/2026-11-pilot.json --approve C05:all V01:linkedin --basis "User: approved <jobs> on <date>" \
                   --fluent "<reviewer>, <date>"       # --fluent only when a fluent speaker reviewed the Manglish
node schedule.mjs launch                               # once per session; log in to all three in that Chrome
node schedule.mjs run --plan plans/2026-11-pilot.json C05:x            # stops at READY with a screenshot
node schedule.mjs run --plan plans/2026-11-pilot.json C05:x --submit   # after you've looked at it
node schedule.mjs batch --plan plans/2026-11-pilot.json --platform linkedin --submit
```

- **A plan** (`plans/*.json`) lists items. Each has:
  - `code`
  - `kind`: `carousel`, `motion`, `live` or `image`
  - `vertical`: a key in `hashtags.json`
  - `lang`
  - `source`: a folder or file under the repo
  - `slots`, per platform, in IST
  - optional: `document_title`, `youtube_audio`, `qr`
- **A job** is `CODE:platform`.
- **An approval pins** the caption's sha256 and the upload files' sha256. Changing either drops the approval: run `--approve` again.
- **Shorts audio A/B:** download an Audio Library track to `output/social/music/`, then set that item's `youtube_audio` to `{file, title, artist, licence}`. Credit it in the description. Compare engaged views after 2–4 weeks.

## Scheduling (browser drivers, supervised)

The user chose to drive each platform's own scheduler from a dedicated Chrome profile (the machine config's `automation.social` profile and port, [§ Machine config](../README.md#machine-config)), the way `meta.mjs` drives Meta Business Suite, always under supervision (2026-11-04).

**The terms of all three platforms bar automated use of their websites.** The research names LinkedIn's §8.2 (bots that "create … posts"), X's "published interfaces" clause and YouTube's "any automated means" clause. The risk falls on the logged-in admin. To keep it small:
- a person watches every run
- volumes stay small
- the driver stops on anything unexpected

The sanctioned alternatives, if the drivers prove fragile or an account is flagged:
- **Buffer Essentials** for LinkedIn and X (about $5 a channel a month)
- the **YouTube Data API** (free; as of 2 Nov 2026, uploads from unaudited apps are no longer locked to private, still to test)
- the report's scheduling table has the details

**What each driver does:**
- **Opens:** the platform's composer, checking that it is posting as Maker Faire Kochi.
- **Fills:** attaches the files, types the approved text and reads it back character for character, then sets the date and time and checks them.
- **Stops:** at **READY** with a screenshot (`output/social/<plan>/shots/`).
- **With `--submit`:** clicks Schedule, finds the post in the platform's scheduled list, and records it in the ledger.

**Safeguards:**
- **Duplicates:** before filling, the driver checks the scheduled list for a duplicate.
- **Minimum lead time:** LinkedIn 75 min (its scheduler starts at 1 hour), YouTube and X 20 min.

**Calibrating** (the first supervised run on each platform): when a step fails, the error names the step and saves a screenshot.
1. Run `node schedule.mjs inspect <platform> [filter]` to list the live controls.
2. Use `click` to try one.
3. Fix the selector in `drivers/<platform>.mjs`, with the date in a comment.

**By hand, which the drivers list after each job:**
- **LinkedIn:** the SRT, if the video editor offers no caption upload.
- **YouTube:** caption tracks and video language; the Related video link; the playlist; the cover frame.
- **YouTube Posts tab:** scheduled posts are confirmed by looking, then recorded with `node schedule.mjs record --plan … <job> "<what you saw>"`.

**X threads:** the x.com web scheduler may offer Schedule only for a single post. If it disappears once a reply is added, the driver stops. Then schedule post 1 and reply by hand at its time, or use X Pro.

## Test before relying on it

These come from the report's section 5. The pilot plan has one item of each kind to run them:

| # | Test | Decides |
|---|---|---|
| 7 | Schedule a PDF document on the Page | whether the carousel goes to LinkedIn as a PDF (otherwise as single images) |
| 4 | A 4:5 Posts-tab post, plus a URL in its text | whether carousels need a 1:1 render for YouTube; the CTA route |
| 11, 13 | Schedule a 2-post thread on x.com from the org account | whether carousels and CTA link replies can be scheduled on X |
| 12 | One 4:5 slide on X: screenshot it on iOS, Android and web | whether slide text shows uncropped |
| 9 | Upload the SRT to a Page video; post both 4:5 and 9:16 | caption handling and which ratio LinkedIn shows best |
| 5 | Caption tracks on a Short, with the language set to Malayalam | live-action accessibility and search |
| 8, 16 | Over 4–6 weeks, URL in the post vs in the comment or reply, in each platform's analytics | where links go |
| 14 | A 9:16 video longer than 140 s on the X account | whether long live-action stories need trimming for X |

Record each result in `platforms.json` with its date, and change the route if a test fails.

## Posting times (IST, starting points)

| Platform | Days and times | How often | Notes |
|---|---|---|---|
| LinkedIn | Tue–Thu, 9:30 | 2–3 a week | Someone answers comments for the first hour, and organisers repost with their own comment. A Page reaches few people on its own. |
| YouTube | Shorts 18:30–20:00; Posts tab around 12:30 on days without a Short | 3–5 Shorts a week | |
| X | 10:30 or 19:30 | one topic a day | |

These come from vendor data; no India-specific study exists. Re-set them from each account's analytics after 4–8 weeks.
