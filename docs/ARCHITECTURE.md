# Architecture

## Shared JavaScript (theme/assets)

- **`myco-core.js`** creates `window.Myco`: one rAF loop, the smoothed pointer, `visible()` so effects
  only run on screen, scroll progress and on-view reveals (`data-reveal`). It also defines these custom
  elements:
  - `<myco-row>`: drag, arrow keys, snap and drift;
  - `<myco-accordion>`;
  - `<myco-float>`;
  - `<myco-parallax>`;
  - `<myco-header>`.
- **`myco-mycelium.js`** holds the mycelium growth maths shared by every thread drawing. Each point
  carries a birth time, so growth can be scrubbed both ways.
- **`myco-shadow.js`** defines two elements:
  - `<myco-shadow>` wraps a section's background `<img>`. A WebGL pass makes the branch shadows sway
    like light through leaves (`data-amp`, `data-freq`). Optional soft threads creep in from the edges
    (`data-creep="l r t b"`, colour, alpha, blur).
  - `<myco-thread>` grows a white thread down from the top of a section.
- **`myco-hero.js`** is the hero engine. The timeline constants at the top are in film seconds; the
  comments explain each scroll stage.

Every component removes its listeners and loops in `disconnectedCallback`, so the theme editor's
section reloads are safe. With `prefers-reduced-motion`:
- the hero becomes a static still with the colony and threads;
- WebGL and the creeping threads are skipped;
- reveals show at once;
- tile videos don't play.

