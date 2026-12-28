# Assets: what the workflows need, and where it is

On a fresh clone, run this once (and again after pulling):

```bash
node assets/setup.mjs            # gets whatever is missing, then lists what is there
node assets/setup.mjs --check    # only lists
```

Clone with git. GitHub's **Download ZIP** leaves out the Poster Studio and the website's 3D code, which are separate repositories (git submodules).

## In this folder

| Folder | What | Used by | Licence |
|---|---|---|---|
| `Makey-8bit-Universe/` | The 8-bit kit, version 2 (2026-12-28): Makey in 21 motions and 8 directions, 24 poses, 16 expressions, 190 world pieces, 9 scenes, the wordmarks and challenge titles, the finished Week 2 posts, pixel fonts and IBM Plex Mono. Its own guide is `Read-me.txt` | make-with-makey-8bit | Made for this campaign; fonts OFL (`5-Fonts/Licences/`) |
| `BuilderInside/` | BuilderInside's own logos, colours and fonts (Plus Jakarta Sans, Anek Malayalam) | builder-inside only: never in other Maker Faire Kochi work | The logos are BuilderInside's; fonts OFL (texts beside them) |
| `music/` | 10 tracks | the films of event-announcements and road-to-maker-faire | CC BY 4.0, Kevin MacLeod ([CREDITS.md](CREDITS.md)) |
| `photos/` | 16 photos of event types and one of the Kochi metro | difference-reels, live-action | Creative Commons, one by one in [CREDITS.md](CREDITS.md) |
| `sfx/` | 19 sound effects. **Not in git**: `setup.mjs` downloads them (list and hashes: `sfx.json`), because their licence allows use inside a film but not sharing the files on their own | every film with sound | [Pixabay Content License](https://pixabay.com/service/license-summary/) |

## Elsewhere in the repo

| What | Where |
|---|---|
| Logos (long, border, square; PNG and PDF) | `brand/logo/official/` |
| The TinkerSpace logo (white and black), on every Make with Makey piece | `brand/logo/partners/` |
| Colours, and all the fonts linked for the web | `brand/tokens.css` |
| Anton, IBM Plex Mono, Noto Sans Malayalam | `guidelines/brand-guidelines/fonts/` |
| Dela Gothic One, Inter | `guidelines/references/campaign/fonts/` |
| Baloo Chettan 2 (Malayalam display) | `brand/fonts/` |
| Pixel fonts (Jersey 10, 8-bit IBM Plex Mono and others) and IBM Plex Mono SemiBold | `assets/Makey-8bit-Universe/5-Fonts/` |
| Studio Sans and the poster letters | `workflows/motion-posters/vendor/poster-studio/` (submodule) |
| 3D models (CC0, with source and hash) | `design-system/3d/models/`, listed in `design-system/3d/manifest.json` |
| The beam kit, tools and the Kerala map plate | `design-system/3d/src/` |
| Makey in 3D: the official Make: Makey, the only one | `workflows/make-with-makey/src/makey/makeyMake.js`, his poses in `poses.mjs` |
| The duck, dog, balancer and people | `workflows/motion-posters/vendor/website/` (submodule) |
| Selected visual references | `guidelines/references/` |

## Not included

- **Footage** of real people (interviews, the How things work clips): private. Put yours in `input/`.
- **The Whisper model** (3 GB): only the transcription tools need it (`whisperModel` in [the machine config](../workflows/README.md#machine-config)).
- **One photo** in `workflows/live-action/content/photos.json` (the Vande Bharat train) has no named author, so it isn't shared here: that build downloads it itself. Confirm or replace it before a release.
