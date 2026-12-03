# Maker Faire Kochi 2027 — Creative Content Roadmap

A single-page interactive roadmap that maps the entire content strategy for **Maker Faire Kochi 2027** (5–6 February 2027). Built as a zero-dependency, responsive, printable HTML document with **Maker Stories** as the core editorial engine.

## What's Inside

| Section | Description |
|---|---|
| **Interactive Roadmap** | Five-stage campaign timeline (Awareness → Interaction → Pre-event → Event → Post-event) with hover/focus-driven stage cards |
| **Maker Stories** | The content engine — how one maker interview multiplies into Reels, carousels, articles, quote cards, and more |
| **Content Architecture** | Ten named editorial series (Kerala Already Makes, The Thing I Made, Build With Me, etc.) with formats, phases, and publishing roles |
| **Editorial Calendar** | Phase-by-phase content cadence from mid-September through February |
| **Operating Playbook** | Five-step maker onboarding pipeline — intake → interview → capture → package → amplify |
| **People & Ecosystem** | Kerala/Kochi makers, communities (TinkerHub, MakerGram, Maker Village), and India-wide voices |
| **Measurement** | Six-tier metric ladder: Reach → Recognition → Interaction → Participation → Community → Continuity |
| **Research Notes** | Official Maker Faire references, MAKE style guide, and Kerala ecosystem sources |

## Tech

- **Single file** — `index.html` contains all HTML, CSS, and JS
- **No frameworks or build tools** — opens directly in any browser
- **Responsive** — works on desktop, tablet, and mobile
- **Print-ready** — `@media print` styles included
- **Fonts** — [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) + [Inter](https://fonts.google.com/specimen/Inter) via Google Fonts

## Brand

Campaign artwork follows the Maker Faire Kochi creative guidelines in [`guidelines/`](guidelines/README.md) (copied from [niyamax/maker-faire-kochi](https://github.com/niyamax/maker-faire-kochi); see [`guidelines/UPSTREAM.md`](guidelines/UPSTREAM.md)). Active fonts, colours and the official logos are in [`brand/`](brand/). The earlier "Open Workshop" system is kept for reference in [`archive/open-workshop/`](archive/open-workshop/).

This roadmap page keeps its own styling (Barlow Condensed + Inter, the MAKE palette per the [MAKE Style Guide](https://makerfaire.com/wp-content/uploads/2021/08/MAKE_Style-Guide-web.pdf)).

## Workflows and machine config

The campaign pipelines (carousels, motion posters, live-action stories, scheduling …) are in [`workflows/`](workflows/README.md). They name no place on any one computer: where output, caches and footage live, the SFX library, the Whisper model, Chrome and the automation profiles and ports come from one config, `config/defaults.json` (generic, tracked) overridden by your git-ignored `config/local.json` (copy [`config/local.example.json`](config/local.example.json)) and by environment variables. Keys and precedence: [workflows/README.md § Machine config](workflows/README.md#machine-config).

## Quick Start

```bash
open index.html
# or
python3 -m http.server 8000
```

## License

Internal use — Maker Faire Kochi 2027 content team.
