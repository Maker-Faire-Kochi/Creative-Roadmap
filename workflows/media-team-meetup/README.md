# Media team meetup poster

A 16:9 poster (1920×1080) for the media team's meetups: MEDIA TEAM MEETUP in the Poster Studio letters, the official Makey with a clapperboard, the date, time and venue, and the official lockup. One spec per meetup gives a red and a white version.

**Direction:** General.

## Build

```bash
node workflows/media-team-meetup/src/build.mjs <slug> [--date=YYYY-MM-DD] [--time="8 PM – 9:30 PM"] [--venue="…"] [--grounds=red,white]
```

The flags try a change without editing the spec. Output goes to `MFK_OUT`, else `<outputRoot>/media-team-meetup/<slug>/`: `media-team-meetup-<date>-<ground>.png` and `qa.json`. Exit 1 means something doesn't fit or the page threw; 2 is a usage or spec error.

Requirements: Node 24+, Google Chrome, and `node assets/setup.mjs` after a fresh clone (the Poster Studio submodule and `workflows/make-with-makey-fusion`'s packages).

## The spec

`content/<slug>.json`; the slug is the meetup's date.

| Key | |
|---|---|
| `date` | `YYYY-MM-DD`. The weekday is worked out from it, so the two can't disagree |
| `time`, `venue` | As they should read. From the user, every time: the last meetup's venue is not a default |
| `headline` | Three words: two on the first line, one on the second |
| `foot` | The small line at the bottom |
| `grounds` | `red`, `white` or both |

`src/pose.json` holds Makey's pose with the clapperboard.

## Record

- `2026-12-22`: made for the user on that day (version 6, both grounds). Brought in as a workflow on 2026-12-27, with the campaign red `#EA002A`.
