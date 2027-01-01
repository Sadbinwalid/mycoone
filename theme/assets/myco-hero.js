/* ==========================================================================
   <myco-hero-story>  — the glow & growth story from the motion film.
   Timeline (source film seconds):
     0–7.95   intro (spore → hyphae → reishi grows, moves right) · once per session
     7.95–9   reishi settles, nav + hero copy blur in            · grow clip, native play
     9–12.5   idle: slow turn, ping-pong loop                     · ambient clip, loops
     14–18.6  scroll: mycelium overgrows the reishi, copy blurs out · grow clip, scrubbed
     18.5–20.6 scroll: collapses to a glowing point, bursts into the colony,
              section-2 copy blurs in, the page background scrolls on · burst clip, scrubbed
     then     the colony hands over to the hi-res artwork, the stage unpins and
              white threads grow from the colony to the four trust points (scroll-linked).
   All clips live in a 1920×1080 "plate" (film pixels) that JS scales to the viewport.
   The CSS gradient behind them is the film's own background (fitted per channel) and
   is shifted by the film's scroll offset, so the feathered clip edges disappear.
   ========================================================================== */
(() => {
  const M = window.Myco, G = window.MycoMycelium;
  if (!M || customElements.get('myco-hero-story')) return;
  const { clamp, smooth, lerp } = M;

  /* film background offset (film px) measured frame by frame from the footage */
  const OFF = [[14.3, 0], [15, 38], [15.5, 92], [16, 158], [16.5, 238], [17, 328], [17.5, 426], [18, 526], [18.5, 626], [19, 726], [19.5, 818], [20, 900], [20.5, 972]];
  const offAt = t => {
    if (t <= OFF[0][0]) return 0;
    for (let i = 1; i < OFF.length; i++) if (t <= OFF[i][0]) { const a = OFF[i - 1], b = OFF[i]; return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); }
    return 972 + (t - 20.5) * 148;
  };
  const T = { grow0: 7.95, burst0: 18.45, swapA: 18.5, swapB: 18.68, end: 20.62, amb0: 9, ambLen: 3.5, lead: 14 };
  const OFF_END = offAt(T.end);
  /* where the colony sits in the last burst frame (film px, screen frame) */
  const COLONY = { x: 980, y: 512, w: 470 };
  /* the footage's light (fitted per second): [t, centre x, centre y, radius, alpha of white at the centre] */
  const HALO = [[7.95, 1250, 632, 420, .36], [9.5, 1266, 632, 420, .36], [10.5, 1305, 626, 420, .36], [11.5, 1345, 626, 420, .36], [12.5, 1384, 627, 420, .36],
    [14, 1384, 627, 420, .36], [14.5, 1395, 610, 420, .38], [15.5, 1408, 573, 440, .45], [16.5, 1379, 547, 430, .55], [17.5, 1381, 576, 420, .45],
    [18, 1383, 588, 390, .43], [18.3, 1305, 569, 380, .42], [18.6, 1152, 523, 360, .38], [18.9, 1013, 486, 330, .41], [19.2, 979, 491, 320, .4],
    [19.5, 979, 487, 320, .42], [20, 979, 481, 320, .41], [20.62, 981, 497, 320, .4]];
  const haloAt = t => {
    if (t <= HALO[0][0]) return HALO[0];
    for (let i = 1; i < HALO.length; i++) if (t <= HALO[i][0]) { const a = HALO[i - 1], b = HALO[i], f = (t - a[0]) / (b[0] - a[0]); return a.map((v, k) => lerp(v, b[k], f)); }
    return HALO[HALO.length - 1];
  };
  /* scroll map: fractions of the pinned distance */
  const U = { lead: 0.05, grow: 0.58, burst: 0.86, swap: 0.91, settle: 1 };
  /* mobile: which film point stays centred in the visual box */
  const anchor = t => {
    if (t < 6.5) return [960, 560];
    if (t < 7.9) { const e = smooth((t - 6.5) / 1.4); return [lerp(960, 1368, e), lerp(560, 588, e)]; }
    if (t < 17.4) return [1368, 588];
    if (t < 18.6) { const e = smooth((t - 17.4) / 1.2); return [lerp(1368, COLONY.x, e), lerp(588, COLONY.y, e)]; }
    return [COLONY.x, COLONY.y];
  };
  const SEEN = 'myco-intro-seen';
  const html = document.documentElement;
  const offsetIn = (el, root) => { let x = 0, y = 0; for (let n = el; n && n !== root; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };

  class MycoHeroStory extends HTMLElement {
    connectedCallback() {
      const q = s => this.querySelector(s);
      this.el = {
        track: q('.hs__track'), stage: q('.hs__stage'), plate: q('.hs__plate'), page: q('.hs__page'),
        copy: q('.hs__copy'), visual: q('.hs__visual'), still: q('.hs__still'), s2: q('.hs__s2'), box: q('.hs__s2-box'),
        slot: q('.hs__slot'), colony: q('.hs__colony'), canvas: q('.hs__threads'), skip: q('.hs__skip'),
        nodes: [...this.querySelectorAll('.hs__node')], section: this.closest('.hs') || this, halo: q('.hs__halo')
      };
      this.v = { intro: q('.hs__v--intro'), amb: q('.hs__v--amb'), grow: q('.hs__v--grow'), burst: q('.hs__v--burst') };
      this.ac = new AbortController();
      this.ro = new ResizeObserver(() => this.layout());
      this.ro.observe(this.el.stage);
      document.fonts?.ready.then(() => this.layout());

      const canVideo = !!document.createElement('video').canPlayType('video/mp4');
      if (M.reduced.matches || !canVideo) { this.goStatic(); return; }

      this.small = innerWidth < 720 || navigator.connection?.saveData === true;
      this.op = { intro: 0, amb: 0, grow: 0, burst: 0 };   // displayed opacity
      this.want = { intro: 0, amb: 0, grow: 0, burst: 0 }; // target opacity
      this.t = 0; this.tTarget = 0; this.mode = 'boot'; this.leadFrom = 12.5; this.lastT = -1; this.threadT = -1;
      for (const k in this.v) {
        const v = this.v[k];
        v.muted = true; v.defaultMuted = true; v.playsInline = true;
        v.addEventListener('seeked', () => { if (v._want != null) { const w = v._want; v._want = null; this.seek(v, w); } }, { signal: this.ac.signal });
        v.addEventListener('error', () => { if (k !== 'intro') this.goStatic(); else this.endIntro(true); }, { signal: this.ac.signal });
      }
      const src = k => (this.small && this.dataset[k + 'M']) || this.dataset[k];
      this.v.amb.src = src('amb'); this.v.grow.src = src('grow'); this.v.burst.src = src('burst');

      this.layout();
      let seen = false; try { seen = !!sessionStorage.getItem(SEEN); } catch (e) {}
      if (seen || scrollY > 40) this.toIdle(true);
      else this.playIntro(src('intro'));

      this.stop = M.visible(this, (t, now) => this.frame(now), '300px 0px');
      // pause the idle loop while off screen
      this.io = new IntersectionObserver(([e]) => {
        if (this.mode !== 'idle') return;
        e.isIntersecting ? this.v.amb.play().catch(() => {}) : this.v.amb.pause();
      });
      this.io.observe(this.el.stage);
    }

    disconnectedCallback() {
      this.ac?.abort(); this.ro?.disconnect(); this.io?.disconnect(); this.stop?.();
      if (this.v) for (const k in this.v) this.v[k].pause();
    }

    /* ---------------- intro ---------------- */
    playIntro(url) {
      const v = this.v.intro, sig = { signal: this.ac.signal };
      this.mode = 'intro'; this.classList.add('is-intro');
      v.src = url;
      this.want.intro = 1; this.op.intro = 1;
      v.play().catch(() => this.endIntro(true));
      v.addEventListener('ended', () => this.endIntro(false), sig);
      // scrolling, keys or the skip button end the intro early
      const skip = () => this.mode === 'intro' && this.endIntro(true);
      addEventListener('wheel', skip, { passive: true, ...sig });
      addEventListener('touchmove', skip, { passive: true, ...sig });
      addEventListener('keydown', e => { if ([' ', 'ArrowDown', 'PageDown', 'End', 'Tab'].includes(e.key)) skip(); }, sig);
      this.el.skip.addEventListener('click', skip, sig);
      // safety: never strand the page behind an intro that stalls
      this.introTimer = setTimeout(skip, 12000);
    }
    endIntro(skipped) {
      if (this.mode !== 'intro') return;
      clearTimeout(this.introTimer);
      try { sessionStorage.setItem(SEEN, '1'); } catch (e) {}
      this.classList.remove('is-intro');
      if (skipped) { this.v.intro.pause(); this.toIdle(false); return; }
      // 7.95 → 9.0: the grow clip plays natively from its first frame (same frame the intro ended on)
      this.mode = 'settle'; this.showUI();
      const g = this.v.grow;
      const go = () => { this.want.grow = 1; this.op.grow = 1; this.want.intro = 0; g.play().catch(() => this.toIdle(false)); };
      g.readyState >= 2 ? go() : g.addEventListener('loadeddata', go, { once: true, signal: this.ac.signal });
    }
    showUI() {
      this.classList.add('is-ui');
      html.classList.remove('myco-intro');
    }

    /* ---------------- idle (ambient loop) ---------------- */
    toIdle(immediate) {
      this.showUI();
      const a = this.v.amb;
      this.mode = 'toIdle';
      const show = () => {
        if (this.mode !== 'toIdle') return;
        this.mode = 'idle'; this.want.amb = 1; this.want.intro = 0; this.want.grow = 0; this.want.burst = 0;
        if (immediate) this.op.amb = 1;
        this.t = T.amb0 + this.ambPose();
      };
      a.currentTime = this.ambResume || 0;
      a.play().then(() => (a.readyState >= 2 ? show() : a.addEventListener('playing', show, { once: true }))).catch(() => { show(); });
      if (immediate) { this.warm(this.v.grow); this.warm(this.v.burst); }
    }
    /* film time shown by the idle loop: 9 → 12.5 → 9 */
    ambPose() { const tau = this.v.amb.currentTime % (2 * T.ambLen); return tau < T.ambLen ? tau : 2 * T.ambLen - tau; }
    warm(v) { if (v._warm) return; v._warm = true; const p = v.play(); p && p.then(() => v.pause()).catch(() => {}); }

    /* ---------------- scrub helpers ---------------- */
    seek(v, time) {
      if (v.seeking) { v._want = time; return; }
      if (Math.abs(v.currentTime - time) > 0.012) v.currentTime = time;
    }

    /* ---------------- layout ---------------- */
    layout() {
      const W = this.el.stage.clientWidth, H = this.el.stage.clientHeight;
      if (!W || !H) return;
      this.W = W; this.H = H;
      this.desk = W >= 1024;
      if (this.desk) {
        this.s = Math.min(W / 1920, 1.15);
        this.tx = (W - 1920 * this.s) / 2;
        this.ty = Math.max(0, (H - 1080 * this.s) / 2);
      }
      const k = this.desk ? this.s * 1920 / 1440 : 1, kk = Math.min(W, 1440) / 1440;
      this.style.setProperty('--k', this.static ? kk : k);
      this.style.setProperty('--kk', kk);
      this.style.setProperty('--ty', (this.desk && !this.static ? this.ty : 0) + 'px');
      if (this.desk) this.style.setProperty('--s2h', 1164 * this.s + 'px');
      else this.el.s2.style.removeProperty('height');

      if (!this.desk) {
        // the visual box between the copy and the buttons
        const vb = offsetIn(this.el.visual, this.el.stage);
        this.vb = vb;
        this.s = clamp(Math.min(vb.w * 0.95 / 836, vb.h * 1.18 / 984), 0.18, 0.9);
        if (this.static) { const st = this.style; st.setProperty('--vx', vb.x + 'px'); st.setProperty('--vy', vb.y + 'px'); st.setProperty('--vw', vb.w + 'px'); st.setProperty('--vh', vb.h + 'px'); }
        // size the colony to its slot
        const sl = this.el.slot, cw = Math.min(sl.clientWidth * 0.86, (sl.clientHeight || 300) * 0.96 * 485 / 444, 520);
        this.el.colony.style.width = cw + 'px'; this.el.colony.style.height = cw * 444 / 485 + 'px';
      } else { this.el.colony.style.width = ''; this.el.colony.style.height = ''; }

      if (this.static) { this.buildThreads(); this.drawThreads(1e9); this.el.nodes.forEach(n => n.classList.add('is-on')); return; }

      // pinned distance and the space the unpinned section-2 needs below the stage
      this.D = H * (this.desk ? 3.3 : 2.7);
      this.el.track.style.height = H + this.D + 'px';
      const s2top = this.s2y(OFF_END), s2h = this.el.s2.offsetHeight;
      this.style.paddingBottom = Math.max(0, s2top + s2h - H) + 'px';
      this.slotRect = offsetIn(this.el.colony, this.el.s2);
      // text over the cream end of the gradient switches to dark (mobile/tablet)
      if (!this.desk) {
        const trustY = offsetIn(this.el.nodes[0] || this.el.s2, this.el.s2).y + s2top;
        const vy = (trustY - this.mobileTy(T.end)) / this.s + OFF_END;
        this.el.section.classList.toggle('is-trust-dark', vy > 1500);
      }
      this.buildThreads();
      this.lastT = -1; this.threadT = -1;
    }
    mobileTy(t) { const a = anchor(t), vb = this.vb; return vb.y + vb.h / 2 - a[1] * this.s; }
    /* section-2 top in stage px for a given film offset */
    s2y(off) {
      if (this.desk) return this.ty + (1080 - off) * this.s;
      return (OFF_END - off) * this.s;
    }

    /* ---------------- frame ---------------- */
    frame(now) {
      if (this.static || !this.W) return;
      const dt = Math.min(0.1, (now - (this.prev || now)) / 1000); this.prev = now;
      const r = this.el.track.getBoundingClientRect();
      const u = clamp(-r.top / this.D);
      const v = this.v;

      // ---- state machine ----
      if (this.mode === 'intro') this.t = v.intro.currentTime;
      else if (this.mode === 'settle') {
        this.t = T.grow0 + v.grow.currentTime;
        if (v.grow.currentTime >= T.amb0 - T.grow0 - 0.02 || v.grow.ended) { v.grow.pause(); this.ambResume = 0; this.toIdle(false); }
      } else if (this.mode === 'idle') {
        this.t = T.amb0 + this.ambPose();
        if (u > 0.0005) this.toScrub();
      } else if (this.mode === 'toScrub' || this.mode === 'scrub') {
        if (this.mode === 'scrub' && u <= 0.0005 && Math.abs(this.t - this.leadFrom) < 0.03) this.backToIdle();
      }
      if ((this.mode === 'intro' || this.mode === 'boot') && u > 0.02) this.endIntro(true);

      // ---- scrub ----
      if (this.mode === 'scrub') {
        let tt;
        if (u < U.lead) tt = lerp(this.leadFrom, T.lead, smooth(u / U.lead));
        else if (u < U.grow) tt = lerp(T.lead, T.swapB, (u - U.lead) / (U.grow - U.lead));
        else if (u < U.burst) tt = lerp(T.swapB, T.end, (u - U.grow) / (U.burst - U.grow));
        else tt = T.end;
        this.t += (tt - this.t) * (1 - Math.exp(-dt * 9));
        if (Math.abs(tt - this.t) < 0.002) this.t = tt;
        const x = smooth(clamp((this.t - T.swapA) / (T.swapB - T.swapA)));
        if (x < 1) this.seek(v.grow, this.t - T.grow0);
        if (x > 0) { if (v.burst.readyState >= 2) this.seek(v.burst, Math.max(0, this.t - T.burst0)); }
        const handover = smooth(clamp((u - U.burst) / (U.swap - U.burst)));
        this.want.grow = 1 - x; this.want.burst = x * (1 - handover);
        this.op.grow = this.want.grow; this.op.burst = this.want.burst;
        this.colonyIn = handover;
        this.settle = smooth(clamp((u - U.swap) / (U.settle - U.swap)));
      } else { this.colonyIn = 0; this.settle = 0; }

      // ---- opacities (eased) ----
      const e = 1 - Math.exp(-dt * 7);
      for (const k in this.op) { this.op[k] += (this.want[k] - this.op[k]) * e; v[k].style.opacity = this.op[k].toFixed(3); }

      // ---- plate (film space → screen) ----
      const off = offAt(this.t);
      let tx = this.tx, ty = this.ty;
      if (!this.desk) { const a = anchor(this.t), vb = this.vb; tx = vb.x + vb.w / 2 - a[0] * this.s; ty = vb.y + vb.h / 2 - a[1] * this.s; this.tx = tx; this.ty = ty; }
      const s = this.s;
      this.el.plate.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${s.toFixed(5)})`;
      this.el.page.style.transform = `translate3d(0,${(-off).toFixed(2)}px,0)`;

      // ---- copy, section-2 text, glow ----
      const out = smooth(clamp((this.t - 14.4) / 1.8));
      const s2in = smooth(clamp((this.t - 19.5) / 1.0));
      this.style.setProperty('--out', out.toFixed(3));
      this.style.setProperty('--s2in', s2in.toFixed(3));
      this.el.copy.toggleAttribute('inert', out > 0.5);
      const s2y = this.s2y(off);
      this.style.setProperty('--s2y', s2y.toFixed(2) + 'px');
      // ---- the film's light, continued past the clip edges ----
      if (this.mode !== 'intro' && this.mode !== 'boot') {
        const h = haloAt(this.t);
        this.halo = { x: h[1], y: h[2], r: h[3], a: h[4] };
      } else this.halo = { x: 960, y: 540, r: 400, a: 0 };

      // ---- colony: from the film's colony to its slot, then a slow float ----
      this.colony(now / 1000, s, tx, ty, s2y);
      const hl = this.halo;
      this.el.halo.style.opacity = hl.a.toFixed(3);
      this.el.halo.style.transform = `translate3d(${hl.x.toFixed(1)}px,${hl.y.toFixed(1)}px,0) scale(${(hl.r / 400).toFixed(4)})`;

      // ---- threads to the trust points (after the burst, through the unpin) ----
      const pT = clamp((-r.top - this.D * 0.93) / (this.H * 0.8));
      this.drawThreads(pT);
    }

    toScrub() {
      const g = this.v.grow, from = T.amb0 + this.ambPose();
      this.mode = 'toScrub'; this.leadFrom = from;
      const go = () => {
        if (this.mode !== 'toScrub') return;
        this.mode = 'scrub'; this.t = from;
        this.want.grow = 1; this.op.grow = 1; this.want.amb = 0; this.op.amb = 0;
        this.v.amb.pause(); this.v.amb.style.opacity = 0;
      };
      g.addEventListener('seeked', go, { once: true });
      const target = from - T.grow0;
      if (g.readyState < 1) g.addEventListener('loadedmetadata', () => { g.currentTime = target; }, { once: true });
      else if (Math.abs(g.currentTime - target) < 0.01 && !g.seeking) go();
      else g.currentTime = target;
      this.warm(this.v.burst);
    }
    backToIdle() {
      this.ambResume = clamp(this.t - T.amb0, 0, T.ambLen - 0.05);
      this.toIdle(false);
      const a = this.v.amb;
      const swap = () => { this.want.grow = 0; this.op.amb = 1; this.op.grow = 0; };
      a.addEventListener('seeked', swap, { once: true });
    }

    colony(t, s, tx, ty, s2y) {
      const c = this.el.colony, a = this.colonyIn, st = this.settle;
      if (a <= 0) { if (c.style.opacity !== '0') c.style.opacity = 0; return; }
      const sr = this.slotRect; // colony box inside .hs__s2 (untransformed)
      // film colony rectangle in stage px
      // the transform scales about the colony's centre, so align centres
      const w = COLONY.w * s;
      const dx = tx + COLONY.x * s - (sr.x + sr.w / 2), dy = ty + COLONY.y * s - (sr.y + s2y + sr.h / 2), sc = w / sr.w;
      const f = st, bob = M.reduced.matches ? 0 : 1;
      const fl = smooth(f) * bob;
      const ox = Math.sin(t * 0.5) * 6 * fl + M.pointer.sx * 14 * fl, oy = Math.sin(t * 0.8 + 1) * 8 * fl + M.pointer.sy * 10 * fl;
      const rot = Math.sin(t * 0.35) * 1.6 * fl, br = 1 + Math.sin(t * 0.6) * 0.014 * fl;
      const X = dx * (1 - f) + ox, Y = dy * (1 - f) + oy, S = (sc * (1 - f) + f) * br;
      // the light follows the colony (plate px)
      const ccx = sr.x + X + sr.w / 2, ccy = sr.y + s2y + Y + sr.h / 2;
      this.halo = { x: lerp(this.halo.x, (ccx - tx) / s, a), y: lerp(this.halo.y, (ccy - ty) / s, a), r: lerp(this.halo.r, sr.w * S * 0.62 / s, a), a: lerp(this.halo.a, 0.4 - 0.12 * f, a) };
      c.style.opacity = a.toFixed(3);
      c.style.transform = `translate3d(${X.toFixed(2)}px,${Y.toFixed(2)}px,0) translate(${sr.w / 2}px,${sr.h / 2}px) rotate(${rot.toFixed(3)}deg) scale(${S.toFixed(4)}) translate(${-sr.w / 2}px,${-sr.h / 2}px)`;
    }

    /* ---------------- threads ---------------- */
    buildThreads() {
      if (!G || !this.el.canvas) return;
      const box = this.el.box, cv = this.el.canvas, W = box.offsetWidth, H = box.offsetHeight;
      if (!W || !H) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); this.dpr = dpr;
      const sl = offsetIn(this.el.colony, box), cx = sl.x + sl.w / 2, cy = sl.y + sl.h / 2, R = Math.min(sl.w, sl.h) * 0.4;
      const R0 = G.rng(7), net = [], ends = [];
      this.el.nodes.forEach((n, i) => {
        const d = n.querySelector('.hs__dot'), o = offsetIn(d, box), ex = o.x + o.w / 2, ey = o.y - 2;
        const ang = Math.atan2(ey - cy, ex - cx), sx = cx + Math.cos(ang) * R, sy = cy + Math.sin(ang) * R;
        const L = Math.hypot(ex - sx, ey - sy), nx = -(ey - sy) / L, ny = (ex - sx) / L, bend = (i % 2 ? 1 : -1) * L * 0.08;
        const pts = [[sx, sy], [lerp(sx, ex, 0.33) + nx * bend, lerp(sy, ey, 0.33) + ny * bend], [lerp(sx, ex, 0.7) - nx * bend * 0.6, lerp(sy, ey, 0.7) - ny * bend * 0.6], [ex, ey]];
        const t0 = [0.06, 0, 0.02, 0.08][i % 4], t1 = t0 + 0.66 + R0() * 0.06;
        const part = G.network({ seed: 41 + i * 13, trunks: [{ pts, t0, t1, w: 0 }], w: W, h: H, len: Math.min(220, L * 0.3), density: 0.55, maxGen: 2, wander: 0.2 });
        net.push(...part); ends.push(t1);
      });
      let max = 0; for (const sgm of net) max = Math.max(max, sgm.pts[sgm.pts.length - 1][2]);
      this.net = net; this.netMax = max; this.netEnds = ends;
      this.threadT = -1;
    }
    drawThreads(p) {
      if (!this.net) return;
      const T0 = Math.min(p, 1) * this.netMax * 1.02;
      if (Math.abs(T0 - this.threadT) < 0.0015) return;
      this.threadT = T0;
      const c = this.el.canvas.getContext('2d'), d = this.dpr;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.el.canvas.width, this.el.canvas.height);
      if (T0 <= 0) { this.el.nodes.forEach(n => n.classList.remove('is-on')); return; }
      c.setTransform(d, 0, 0, d, 0, 0);
      const dark = this.el.section.classList.contains('is-trust-dark');
      G.paint(c, this.net, T0, dark
        ? { core: '255,250,242', glow: '120,62,30', glowAlpha: 0.14, width: 0.9, glowWidth: 2.4 }
        : { core: '255,250,242', glow: '255,226,196', glowAlpha: 0.2, width: 0.9 });
      // bright growing tips
      c.globalCompositeOperation = 'lighter';
      for (const sg of this.net) {
        if (sg.gen) continue;
        const g = G.grown(sg, T0); if (g < 1 || g >= sg.pts.length - 1) continue;
        const q = sg.pts[g], gr = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], 9);
        gr.addColorStop(0, 'rgba(255,248,232,.9)'); gr.addColorStop(1, 'rgba(255,220,180,0)');
        c.fillStyle = gr; c.fillRect(q[0] - 9, q[1] - 9, 18, 18);
      }
      c.globalCompositeOperation = 'source-over';
      this.el.nodes.forEach((n, i) => n.classList.toggle('is-on', T0 >= this.netEnds[i] - 0.02));
    }

    /* ---------------- reduced motion ---------------- */
    goStatic() {
      this.static = true;
      this.classList.add('is-static', 'is-ui');
      html.classList.remove('myco-intro');
      for (const k in this.v || {}) { this.v[k].pause(); this.v[k].removeAttribute('src'); }
      this.stop?.();
      this.el.track.style.height = ''; this.style.paddingBottom = '';
      this.style.setProperty('--s2in', 1); this.style.setProperty('--out', 0);
      this.el.colony.style.opacity = 1; this.el.colony.style.transform = 'none';
      requestAnimationFrame(() => this.layout());
    }
  }
  customElements.define('myco-hero-story', MycoHeroStory);
})();
