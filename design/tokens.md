# Design tokens

All tokens live in `theme/assets/myco-base.css` (`:root`). They mirror the Figma variables and text styles.

## Colour

| Token | Hex | Use |
|---|---|---|
| `--myco-red` | #841D0A | Hero gradient start |
| `--myco-cream` | #F3C180 | Hero gradient end |
| `--myco-text` | #34150C | Headings on light backgrounds |
| `--myco-body` | #2D1E1A | Body text |
| `--myco-mahogany` | #522012 | Buttons, links (Brand Dark Mahogany) |
| `--myco-brown` | #624A36 | Muted text (Figma: text-brand-tertiary) |
| `--myco-mahogany-soft` | #FEF8F6 | Soft card background |
| `--myco-footer-text` | #F3F3F3 | Footer text |
| `--myco-white` | #FFFFFF | |

## Typography

Font: **Inter Tight** (Google Fonts) — weights 300, 400, 500, 600.

| Style | Desktop ≥1024 | Tablet 720–1023 | Mobile <720 |
|---|---|---|---|
| H1 `.myco-display` | 64 / 72 | 48 / 56 | 36 / 44 |
| H2 `.myco-title-xl` | 56 / 64 | 48 / 56 | 36 / 44 |
| H3 `.myco-title` | 48 / 56 | 36 / 44 | 28 / 36 |
| H4 `.myco-h4` | 36 / 44 | 36 / 44 | 28 / 36 |
| H5 `.myco-h5` | 28 / 36 | 24 / 32 | 20 / 28 |
| H6 `.myco-h6` | 24 / 32 | 20 / 28 | 20 / 28 |
| H7 `.myco-h7` | 20 / 28 | 20 / 28 | 20 / 28 |
| Body lg / md / sm / xs | 18/26 · 16/24 · 14/22 · 12/20 | same | lg → 16/24 |

Size / line height in px. Headings use −3px (H1–H3) or −1px (H4–H6) letter spacing.

## Layout

| | Desktop ≥1280 | Small desktop 1024–1279 | Tablet 720–1023 | Mobile <720 |
|---|---|---|---|---|
| Side padding | 112 | 64 | 40 | 20 |
| Section top/bottom | 120 | 104 | 80 | 64 |
| Card gap | 20 | 20 | 16 | 12 |
| Header height | 120 | 120 | 108 | 100 |

Max content width 1440. Figma frames: desktop 1440, tablet 744, mobile 375.

## Radius

8 · 12 · 16 (cards) · 24 (panels, CTA) · 32 · pill (buttons).

## Easing

| Token | Curve | Use |
|---|---|---|
| `--ease-out` | cubic-bezier(.16,.84,.24,1) | Reveals, entrances |
| `--ease-soft` | cubic-bezier(.2,.7,.2,1) | Hover, small moves |
| `--ease-io` | cubic-bezier(.65,0,.35,1) | Accordions, toggles |
