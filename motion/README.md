# Motion

## Hero videos

MP4 (H.264), no audio. The same files are in `theme/assets/`. Mobile (`-m`) versions load below 720px.

| File | Desktop | Mobile | Length | What it does |
|---|---|---|---|---|
| `hero-intro` | 1280×720, 30 fps | 854×480 | 8.0 s | Opening film, plays once per visit |
| `hero-ambient` | 836×984, 24 fps | 418×492 | 7.0 s | Reishi idle loop |
| `hero-grow` | 836×984, 24 fps | 418×492 | 10.8 s | Mycelium overgrowth, scrubbed by scroll |
| `hero-burst` | 680×750, 24 fps | 340×376 | 2.2 s | Burst into the colony |

For faster loading on Shopify, upload these to *Content › Files* and paste the URLs into the hero section's **Media** settings.

## Code-driven motion

Everything else is drawn live in the browser, so there are no extra files. The code is in `theme/assets/`:

| File | Motion |
|---|---|
| `myco-hero.js` | Hero sequence: intro → idle → scroll-scrubbed growth → burst → colony, with threads growing to the 4 trust points. Timeline constants at the top of the file. |
| `myco-mycelium.js` | Mycelium thread growth on canvas, reversible with scroll |
| `myco-shadow.js` | Swaying branch shadows on section backgrounds (WebGL) and threads creeping in from the edges |
| `myco-core.js` | Shared loop, scroll reveals, parallax, floating images, drag carousels, accordion, header hide/show |

## Per-section motion

| Section | Motion |
|---|---|
| Header | Turns glass once scrolled, hides on scroll down |
| Hero | Video sequence above + growing threads |
| Product lines | Thread continues from the hero, swaying background, draggable row |
| What's your vibe | Swaying shadows, portrait parallax, cards tilt toward the cursor |
| Alive and kicking | Living background, floating puff, annotation lines draw in |
| How it works | Accordion with animated height |
| Image + text | Image parallax, copy reveal |
| Best sellers, Founders, CTA | Living backgrounds, floating images |
| Testimonials, Timeline, UGC | Draggable rows |
| Footer | Drifting light, swaying logo band |

With **reduce motion** turned on in the device settings, the hero shows a still and the other effects are switched off.
