/* ==========================================================================
   <myco-shadow>  living background: the branch/mushroom shadows in a section's
   background sway like light through leaves (WebGL), and soft mycelium threads
   creep in from the edges, branch, fuse, fade and grow again (canvas).
   Markup:
     <myco-shadow data-amp="26" data-freq="3" data-creep="l r t b" data-creep-color="28,42,10"
                  data-creep-alpha=".5" data-creep-blur="3">
       <img class="myco-bg" src="…">          ← stays as the fallback / first paint
     </myco-shadow>
   data-amp: sway in px at 1440 · data-freq: warp scale · data-creep: edges to grow from
   (l r t b tl tr), omit for no threads. Reduced motion: the still image only.
   ========================================================================== */
(() => {
  const M = window.Myco, G = window.MycoMycelium;
  if (!M || customElements.get('myco-shadow')) return;
  const { clamp, smooth } = M;

  const VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;varying vec2 uv;uniform sampler2D tex;uniform float t,amp,fq,asp;uniform vec2 m,cs,co;
float n(vec2 q){return sin(q.x)*sin(q.y);}
void main(){
  float gust=.6+.4*sin(t*.29)*sin(t*.13+1.3);
  vec2 c=(uv-.5)/1.06+.5+vec2(sin(t*.071),cos(t*.053))*.011;
  vec2 q=vec2(c.x*asp,c.y)*fq;
  vec2 d=vec2(n(q+vec2(t*.5,t*.3))+.55*n(q*2.3+vec2(-t*.75,t*.45))+.25*n(q*4.7+vec2(t*1.1,-t*.6)),
              n(q*1.1+vec2(2.1-t*.4,t*.55))+.55*n(q*2.1+vec2(t*.68,-t*.37))+.25*n(q*4.3+vec2(-t*.9,t*.8)));
  vec2 w=c+d*amp*gust+m;
  w=(w-.5)*cs+.5+co;
  vec4 s=texture2D(tex,w);
  vec4 s2=texture2D(tex,w+d*amp*.4*cs);
  s=mix(s,s2,.35);
  float l=n(q*.55+vec2(t*.11,-t*.08))*n(q*.8+vec2(-t*.07,t*.1));
  gl_FragColor=vec4(s.rgb*(1.+.06*l),1.);
}`;
  const CW = [7, 4.2, 2.6, 1.5, 1];

  class MycoShadow extends HTMLElement {
    connectedCallback() {
      if (M.reduced.matches) return;
      this.img = this.querySelector('img');
      if (!this.img) return;
      this.amp = +(this.dataset.amp || 24); this.fq = +(this.dataset.freq || 3);
      this.ro = new ResizeObserver(() => this.size());
      const start = () => {
        this.makeSway();
        if (this.dataset.creep && G) this.makeCreep();
        this.ro.observe(this);
        this.stop = M.visible(this, t => this.draw(t));
      };
      // wait until the section is close before touching WebGL
      this.io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { this.io.disconnect(); this.img.complete ? start() : this.img.addEventListener('load', start, { once: true }); } }, { rootMargin: '400px 0px' });
      this.io.observe(this);
    }
    disconnectedCallback() {
      this.io?.disconnect(); this.ro?.disconnect(); this.stop?.();
      this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
      this.cv?.remove(); this.cc?.remove();
    }

    makeSway() {
      const cv = (this.cv = document.createElement('canvas'));
      cv.className = 'myco-shadow__gl'; cv.setAttribute('aria-hidden', 'true');
      const gl = (this.gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false, alpha: false, powerPreference: 'low-power' }));
      if (!gl) { this.gl = null; return; }
      const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { this.gl = null; return; }
      gl.useProgram(pr);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      this.U = {}; for (const n of ['t', 'amp', 'fq', 'asp', 'm', 'cs', 'co']) this.U[n] = gl.getUniformLocation(pr, n);
      const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.img); } catch (e) { this.gl = null; return; }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.img.after(cv);
      this.size();
    }
    size() {
      const W = this.offsetWidth, H = this.offsetHeight; if (!W || !H) return;
      this.W = W; this.H = H;
      if (this.gl) {
        const d = Math.min(1.25, devicePixelRatio || 1);
        this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d);
        this.gl.viewport(0, 0, this.cv.width, this.cv.height);
        // cover-fit like the <img> (object-position from CSS, default centre)
        const ia = this.img.naturalWidth / this.img.naturalHeight, ca = W / H;
        this.cs = ca > ia ? [1, ia / ca] : [ca / ia, 1];
        const pos = getComputedStyle(this.img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
        this.co = [(1 - this.cs[0]) * ((pos[0] ?? 0.5) - 0.5), (1 - this.cs[1]) * ((pos[1] ?? 0.5) - 0.5)];
      }
      if (this.cc) { this.k = 0.5; this.cc.width = Math.round(W * this.k); this.cc.height = Math.round(H * this.k); this.cycle = -1; }
    }

    /* ---------- creeping threads ---------- */
    makeCreep() {
      const cc = (this.cc = document.createElement('canvas'));
      cc.className = 'myco-shadow__creep'; cc.setAttribute('aria-hidden', 'true');
      cc.style.filter = `blur(${this.dataset.creepBlur || 3}px)`;
      (this.cv || this.img).after(cc);
      this.c2 = cc.getContext('2d');
      this.seed = (Math.random() * 1e6) | 0; this.cycle = -1;
      this.size();
    }
    grow() {
      const R = G.rng(this.seed++), W = this.W, H = this.H, edges = this.dataset.creep.split(' '), trunks = [];
      const reach = +(this.dataset.creepReach || 1), n = 4 + Math.round(R() * 3);
      for (let i = 0; i < n; i++) {
        const e = edges[i % edges.length];
        let x, y, a;
        if (e === 'l') { x = -10; y = R() * H; a = 0; } else if (e === 'r') { x = W + 10; y = R() * H; a = Math.PI; }
        else if (e === 't') { x = R() * W; y = -10; a = Math.PI / 2; } else if (e === 'b') { x = R() * W; y = H + 10; a = -Math.PI / 2; }
        else if (e === 'tl') { x = R() * W * 0.3 - 10; y = -10; a = Math.PI * (0.2 + R() * 0.2); } else { x = W - R() * W * 0.3 + 10; y = -10; a = Math.PI * (0.6 + R() * 0.2); }
        const L = Math.min(W, H) * (0.45 + R() * 0.4) * reach, pts = [[x, y]];
        for (let j = 0; j < 4; j++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * L / 4; y += Math.sin(a) * L / 4; pts.push([x, y]); }
        const t0 = R() * 0.25; trunks.push({ pts, t0, t1: t0 + 0.55 + R() * 0.2, w: 0 });
      }
      this.net = G.network({ seed: this.seed, trunks, w: W, h: H, len: Math.min(W, H) * 0.42 * reach, density: 0.75, maxGen: 3, wander: 0.2 });
      this.max = 0; for (const s of this.net) this.max = Math.max(this.max, s.pts[s.pts.length - 1][2]);
    }
    drawCreep(t) {
      const GROW = 15, HOLD = 6, FADE = 4.5, P = GROW + HOLD + FADE, tt = t + (this.seed % 7);
      const cyc = Math.floor(tt / P), ph = tt - cyc * P;
      if (cyc !== this.cycle) { this.cycle = cyc; this.grow(); }
      const g = smooth(clamp(ph / GROW)), fade = 1 - smooth(clamp((ph - GROW - HOLD) / FADE)), T = g * this.max;
      const c = this.c2, k = this.k, col = this.dataset.creepColor || '28,42,10', al = +(this.dataset.creepAlpha || 0.4);
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cc.width, this.cc.height);
      c.setTransform(k, 0, 0, k, Math.sin(t * 0.23) * 4 * k, Math.cos(t * 0.19) * 3 * k);
      const bins = CW.map(() => new Path2D());
      for (const s of this.net) { const n = G.grown(s, T); if (n < 1) continue; G.curve(bins[Math.min(4, s.gen)], s.pts, 0, n); }
      c.lineCap = c.lineJoin = 'round';
      bins.forEach((b, i) => { c.strokeStyle = `rgba(${col},${al * fade * (1 - i * 0.1)})`; c.lineWidth = CW[i]; c.stroke(b); });
    }

    draw(t) {
      if (this.gl && this.U) {
        const gl = this.gl, U = this.U, p = M.pointer;
        gl.uniform1f(U.t, t); gl.uniform1f(U.amp, this.amp / 1440); gl.uniform1f(U.fq, this.fq); gl.uniform1f(U.asp, this.W / this.H);
        gl.uniform2f(U.m, p.sx * -0.006, p.sy * -0.006); gl.uniform2f(U.cs, this.cs[0], this.cs[1]); gl.uniform2f(U.co, this.co[0], this.co[1]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (!this.cv.classList.contains('is-on')) this.cv.classList.add('is-on');
      }
      if (this.cc && this.W) this.drawCreep(t);
    }
  }
  customElements.define('myco-shadow', MycoShadow);
  /* ==========================================================================
     <myco-thread>  a white mycelium thread that carries on from the section above:
     grows down from the top centre as the section scrolls in (reversible).
     data-x: start x as a fraction of the width (default .5)
     ========================================================================== */
  class MycoThread extends HTMLElement {
    connectedCallback() {
      if (!G) return;
      const cv = (this.cv = document.createElement('canvas')); this.append(cv);
      this.c = cv.getContext('2d');
      this.ro = new ResizeObserver(() => this.size()); this.ro.observe(this);
      this.host = this.closest('section') || this.parentElement;
      this.stop = M.visible(this.host, () => this.draw());
    }
    disconnectedCallback() { this.ro?.disconnect(); this.stop?.(); this.cv?.remove(); }
    size() {
      const W = this.offsetWidth, H = this.offsetHeight, d = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
      this.W = W; this.H = H; this.d = d; this.cv.width = W * d; this.cv.height = H * d;
      const x = W * +(this.dataset.x || 0.5), R = G.rng(7);
      const pts = [[x, -6]]; let px = x, a = Math.PI / 2;
      for (let i = 0; i < 6; i++) { a += (R() - 0.5) * 0.5; px += Math.cos(a) * H / 6; pts.push([px, (i + 1) * H / 6.2]); }
      const pts2 = pts.map(([u, v], i) => [u + Math.sin(i * 1.7) * 26 * Math.min(1, i / 2), v]);
      this.net = G.network({ seed: 11, trunks: [{ pts, t0: 0, t1: 0.8, w: 0 }, { pts: pts2, t0: 0.08, t1: 0.9, w: 1 }], w: W, h: H, len: 120, density: 0.5, maxGen: 2, wander: 0.2 });
      this.last = -1;
    }
    draw() {
      if (!this.net) return;
      const r = this.host.getBoundingClientRect(), p = M.reduced.matches ? 1 : M.clamp((innerHeight - r.top) / (innerHeight * 0.9));
      const T = M.smooth(p) * 1.05;
      if (Math.abs(T - this.last) < 0.001) return; this.last = T;
      const c = this.c; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.W, this.H);
      G.paint(c, this.net, T, { core: '255,250,242', glow: '255,236,214', glowAlpha: 0.18, width: 0.9, glowWidth: 3 });
    }
  }
  customElements.define('myco-thread', MycoThread);
})();
