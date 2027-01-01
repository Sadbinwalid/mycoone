/* ==========================================================================
   MycoOne — core runtime (vanilla, no dependencies)
   - Myco.loop       one requestAnimationFrame loop; callbacks run only while subscribed
   - Myco.pointer    smoothed cursor position (-.5….5), shared by every effect
   - Myco.visible()  IntersectionObserver helper so effects only animate on screen
   - reveal          [data-reveal] elements fade/blur in once (see myco-base.css)
   - custom elements <myco-row> <myco-accordion> <myco-float> <myco-parallax> <myco-header>
   Every element removes its listeners in disconnectedCallback, so the Shopify theme
   editor can re-render sections safely.
   ========================================================================== */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const smooth = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- one animation loop ---------- */
  const subs = new Set();
  let raf = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, fine: matchMedia('(hover: hover) and (pointer: fine)').matches };
  function tick(now) {
    raf = 0;
    pointer.sx += (pointer.x - pointer.sx) * 0.06;
    pointer.sy += (pointer.y - pointer.sy) * 0.06;
    const t = now / 1000;
    for (const fn of subs) fn(t, now);
    if (subs.size) raf = requestAnimationFrame(tick);
  }
  const loop = {
    add(fn) { subs.add(fn); if (!raf) raf = requestAnimationFrame(tick); },
    remove(fn) { subs.delete(fn); }
  };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  /* run fn in the loop only while el is near the viewport; returns a disposer */
  function visible(el, fn, margin = '120px 0px') {
    let on = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; loop.add(fn); }
      else if (!e.isIntersecting && on) { on = false; loop.remove(fn); }
    }, { rootMargin: margin });
    io.observe(el);
    return () => { io.disconnect(); loop.remove(fn); };
  }

  /* 0 when el's top meets the viewport bottom, 1 when its bottom leaves the top */
  function progress(el) {
    const r = el.getBoundingClientRect();
    return clamp((innerHeight - r.top) / (innerHeight + r.height));
  }

  /* ---------- reveal on view ---------- */
  const revealIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  function scanReveal(root = document) {
    root.querySelectorAll('[data-reveal]:not(.is-in)').forEach(el => reduced.matches ? el.classList.add('is-in') : revealIO.observe(el));
  }

  /* ==========================================================================
     <myco-row>  horizontal card row: native scroll + mouse drag + arrow keys,
     optional scroll-linked drift (data-drift="px") and cursor light/tilt on cards.
     Markup: <myco-row data-drift="70"><div class="myco-row__scroller" tabindex="0">
               <div class="myco-row__track"> cards… </div></div></myco-row>
     ========================================================================== */
  class MycoRow extends HTMLElement {
    connectedCallback() {
      this.scroller = this.querySelector('.myco-row__scroller');
      this.track = this.querySelector('.myco-row__track');
      if (!this.scroller) return;
      const ac = (this.ac = new AbortController()), o = { signal: ac.signal };
      // snapping waits until the cards have slid in, otherwise Chrome snaps to their
      // mid-animation (translated) positions and the row starts part-scrolled
      this.io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        this.io.disconnect();
        setTimeout(() => { this.scroller.scrollLeft = 0; this.classList.add('is-ready'); }, reduced.matches ? 0 : 1800);
      });
      this.io.observe(this);
      let down = null;
      this.scroller.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        down = { x: e.clientX, s: this.scroller.scrollLeft, moved: false };
      }, o);
      addEventListener('pointermove', e => {
        if (!down) return;
        const dx = e.clientX - down.x;
        if (!down.moved && Math.abs(dx) > 5) { down.moved = true; this.classList.add('is-drag'); }
        if (down.moved) this.scroller.scrollLeft = down.s - dx;
      }, o);
      addEventListener('pointerup', () => {
        if (!down) return;
        const moved = down.moved; down = null;
        requestAnimationFrame(() => this.classList.remove('is-drag'));
        if (moved) this.scroller.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
      }, o);
      this.scroller.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const card = this.track?.firstElementChild, step = card ? card.offsetWidth + parseFloat(getComputedStyle(this.track).columnGap || 20) : 400;
        this.scroller.scrollBy({ left: e.key === 'ArrowRight' ? step : -step, behavior: reduced.matches ? 'auto' : 'smooth' });
      }, o);

      // cursor light + optional tilt
      this.querySelectorAll('.myco-lit').forEach(c => {
        const tilt = c.hasAttribute('data-tilt');
        c.addEventListener('pointermove', e => {
          const b = c.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height;
          c.style.setProperty('--mx', u * 100 + '%'); c.style.setProperty('--my', v * 100 + '%');
          if (tilt && !reduced.matches) { c.style.setProperty('--ry', (u - 0.5) * 8 + 'deg'); c.style.setProperty('--rx', (0.5 - v) * 6 + 'deg'); }
        }, o);
        if (tilt) c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); }, o);
      });

      // scroll-linked drift: the whole row glides a little against the page scroll (desktop only)
      const amp = +this.dataset.drift || 0;
      if (amp && this.track && !reduced.matches && pointer.fine) {
        let d = 0;
        this.stop = visible(this, () => {
          const target = (0.5 - progress(this)) * amp * 2;
          d += (target - d) * 0.08;
          this.track.style.transform = `translate3d(${d.toFixed(2)}px,0,0)`;
        });
      }
    }
    disconnectedCallback() { this.ac?.abort(); this.stop?.(); this.io?.disconnect(); }
  }

  /* ==========================================================================
     <myco-accordion>  wraps <details class="myco-acc">; animates open/close height.
     data-single → only one item open at a time.
     ========================================================================== */
  class MycoAccordion extends HTMLElement {
    connectedCallback() {
      this.ac = new AbortController();
      this.querySelectorAll('details').forEach(d => {
        const sum = d.querySelector('summary'), body = d.querySelector('.myco-acc__body');
        if (!sum || !body) return;
        sum.addEventListener('click', e => {
          e.preventDefault();
          if (d.open) this.close(d); else {
            if (this.hasAttribute('data-single')) this.querySelectorAll('details[open]').forEach(o => o !== d && this.close(o));
            this.open(d);
          }
        }, { signal: this.ac.signal });
      });
    }
    open(d) {
      const body = d.querySelector('.myco-acc__body');
      d.open = true; d.classList.add('is-open');
      if (reduced.matches) return;
      const h = body.scrollHeight;
      body.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
    close(d) {
      const body = d.querySelector('.myco-acc__body');
      d.classList.remove('is-open');
      if (reduced.matches) { d.open = false; return; }
      const a = body.animate([{ height: body.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.65,0,.35,1)' });
      a.onfinish = () => { d.open = false; };
    }
    disconnectedCallback() { this.ac?.abort(); }
  }

  /* ==========================================================================
     <myco-float>  slow organic bob/turn/breath with a cursor nudge.
     data-amp (px, default 8) · data-rot (deg, default 2) · data-mouse (px, default 14)
     ========================================================================== */
  class MycoFloat extends HTMLElement {
    connectedCallback() {
      if (reduced.matches) return;
      const amp = +(this.dataset.amp || 8), rot = +(this.dataset.rot || 2), mouse = +(this.dataset.mouse || 14), ph = Math.random() * 6.28;
      this.stop = visible(this, t => {
        const x = Math.sin(t * 0.5 + ph) * amp * 0.7 + pointer.sx * mouse;
        const y = Math.sin(t * 0.8 + ph + 1) * amp + pointer.sy * mouse * 0.7;
        const r = Math.sin(t * 0.35 + ph) * rot, s = 1 + Math.sin(t * 0.6 + ph) * 0.015;
        this.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;
      });
    }
    disconnectedCallback() { this.stop?.(); }
  }

  /* <myco-parallax data-speed="40">  drifts against the scroll by ±speed/2 px */
  class MycoParallax extends HTMLElement {
    connectedCallback() {
      if (reduced.matches) return;
      const sp = +(this.dataset.speed || 40), host = this.closest('section') || this;
      let y = 0;
      this.stop = visible(host, () => {
        const target = (progress(host) - 0.5) * -sp;
        y += (target - y) * 0.1;
        this.style.transform = `translate3d(0,${y.toFixed(2)}px,0)`;
      });
    }
    disconnectedCallback() { this.stop?.(); }
  }

  /* ==========================================================================
     <myco-header>  transparent over the hero, glass once scrolled; hides on scroll
     down, returns on scroll up; mobile drawer.
     ========================================================================== */
  class MycoHeader extends HTMLElement {
    connectedCallback() {
      this.ac = new AbortController();
      const o = { signal: this.ac.signal, passive: true };
      let last = scrollY, ticking = false;
      const update = () => {
        ticking = false;
        const y = scrollY, dy = y - last;
        this.classList.toggle('is-scrolled', y > 8);
        if (Math.abs(dy) > 6) { this.classList.toggle('is-hidden', dy > 0 && y > 160 && !this.classList.contains('is-open')); last = y; }
      };
      addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, o);
      update();
      const btn = this.querySelector('[data-menu-toggle]'), drawer = this.querySelector('[data-menu]');
      if (btn && drawer) {
        const set = open => {
          this.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open);
          document.documentElement.classList.toggle('myco-lock', open);
          if (open) drawer.querySelector('a, button')?.focus();
        };
        btn.addEventListener('click', () => set(!this.classList.contains('is-open')), { signal: this.ac.signal });
        addEventListener('keydown', e => { if (e.key === 'Escape' && this.classList.contains('is-open')) { set(false); btn.focus(); } }, { signal: this.ac.signal });
        drawer.addEventListener('click', e => { if (e.target.closest('a')) set(false); }, { signal: this.ac.signal });
      }
    }
    disconnectedCallback() { this.ac?.abort(); }
  }

  const define = (n, c) => customElements.get(n) || customElements.define(n, c);
  define('myco-row', MycoRow);
  define('myco-accordion', MycoAccordion);
  define('myco-float', MycoFloat);
  define('myco-parallax', MycoParallax);
  define('myco-header', MycoHeader);

  window.Myco = { reduced, loop, pointer, visible, progress, clamp, smooth, lerp, scanReveal };

  // no hero on this template (or it failed): never leave the header hidden
  addEventListener('DOMContentLoaded', () => {
    scanReveal();
    if (!document.querySelector('myco-hero-story')) document.documentElement.classList.remove('myco-intro');
  });
  // theme editor: re-scan a section after it is re-rendered
  document.addEventListener('shopify:section:load', e => scanReveal(e.target));
})();
