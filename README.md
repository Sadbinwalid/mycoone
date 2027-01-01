# MycoOne — Homepage

Homepage redesign for [mycoone.shop](https://mycoone.shop): Figma design, Shopify code and motion assets in one place.

| | |
|---|---|
| **Live preview** | https://claude.ai/artifact/BkTrW4Ago8w5LC65mHc3Sf |
| **Figma file** | https://www.figma.com/design/e36x8LeJdbLrhmyhT6Hk4p (Page 21) |
| **Platform** | Shopify Online Store 2.0, plain Liquid / CSS / JavaScript, no frameworks |

## What's in here

```
theme/            Shopify code — copy into the store theme
  sections/       15 sections, one per homepage block, each editable in the theme editor
  snippets/       icon, image, button, chat button
  assets/         CSS per section, motion JS, WebP images, hero videos
  templates/      index.json — homepage section order and content
  layout/         theme.liquid — fonts, base CSS/JS, header + footer
  config/         theme settings
design/           Figma links, screens (desktop / tablet / mobile), design tokens
motion/           Hero videos (desktop + mobile) and how each animation works
docs/             Developer handoff: install steps, section list, launch checklist
tools/            Local preview build (renders the Liquid outside Shopify)
```

## Quick start

```bash
npm install
npm run preview      # → http://127.0.0.1:8715/dist/index.html
```

Use this server rather than another static server: the hero video scrubbing needs HTTP Range requests.

## Where to start

- **Developer:** [`docs/HANDOFF.md`](docs/HANDOFF.md), then [`theme/`](theme).
- **Designer:** [`design/README.md`](design/README.md).
- **Motion:** [`motion/README.md`](motion/README.md).
