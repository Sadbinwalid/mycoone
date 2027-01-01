# Developer handoff

## 1. Install into the store

This is the **homepage only**, not a complete theme (no product, collection, cart or 404 templates).
Add it to the store's current theme rather than uploading it as a new theme:

1. Copy `theme/sections/`, `theme/snippets/` and `theme/assets/` into the live theme.
2. Merge `theme/templates/index.json` into the theme's homepage template.
3. Move the fonts, CSS/JS includes and header/footer hookup from `theme/layout/theme.liquid` into the theme's layout.
4. Merge the settings in `theme/config/settings_schema.json`.
5. Open the theme editor and check each section.

All files are prefixed `myco-` so they won't clash with the existing theme.

## 2. Sections

| File | Figma block |
|---|---|
| `myco-header` | Nav |
| `myco-hero-story` | Hero + trust points |
| `myco-product-carousel` | How do you take your mushrooms? |
| `myco-vibe` | What's your vibe today? |
| `myco-alive` | Alive and kicking |
| `myco-process` | 01 / 02 / 03 accordion |
| `myco-image-text` (×2) | Our science · Better together |
| `myco-good-stuff` | The good stuff (best sellers) |
| `myco-testimonials` | Apparently, we're not the only ones obsessed |
| `myco-founders` | Two guys walk into a lab |
| `myco-timeline` | Our story so far |
| `myco-ugc` | Shrooms in the wild |
| `myco-cta-banner` | Your wellness journey |
| `myco-faq` | Mushroom curious? (with FAQ structured data) |
| `myco-footer` | Footer |

Every heading, text, button, image and card is a setting or block in the theme editor.
Images fall back to the Figma artwork in `assets/` until a picker is filled.

## 3. Breakpoints

Desktop ≥1280 · small desktop 1024–1279 · tablet 720–1023 · mobile <720.
Matches the Figma frames at 1440, 744 and 375. Tokens: [`../design/tokens.md`](../design/tokens.md).

## 4. Before launch

- [ ] Replace placeholder copy: FAQ answers, process steps 02 and 03.
- [ ] Give the fourth best-seller its own image (it reuses ShroomPatch).
- [ ] Add MP4 links for the UGC tiles if they should play.
- [ ] Link best-seller cards to real products; set footer menus and social links.
- [ ] Move hero videos (~6 MB) to *Content › Files* and paste the URLs into the hero's Media settings.
- [ ] Run [Theme Check](https://shopify.dev/docs/storefronts/themes/tools/theme-check) and fix any warnings.
- [ ] Test on real iPhone, Android and iPad; run a mobile speed test.

## 5. Notes

- Tested in a local preview (`npm run preview`), not yet on a live Shopify store.
- `tools/build.mjs` only exists for the preview; the Liquid in `theme/` is the source of truth.
