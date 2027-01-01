/* ==========================================================================
   MycoOne — mycelium growth primitives (shared by the hero threads, section
   threads and the creeping shadow layers).
   Every point carries a birth time, so growth is reversible and can be driven
   by scroll: draw only the points whose time ≤ T.
   window.MycoMycelium = { rng, network, curve, grown, paint }
   ========================================================================== */
(() => {
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// smooth a guide line through its points
function guide(pts,step=7){
  const o=[];
  for(let i=0;i<pts.length-1;i++){
    const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(pts.length-1,i+2)];
    const n=Math.max(2,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/step));
    for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;
      o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3)))}
  }
  o.push(pts[pts.length-1]);return o}

/* trunks are guided; branches sprout from them, curve, and sometimes fuse with a neighbour */
function network({seed,trunks,w,h,x0=0,density=1,maxGen=4,len=190,avoid=[],wander=.16}){
  const R=rng(seed),S=[],grid=new Map(),cell=9,key=(x,y)=>((x/cell)|0)*100003+((y/cell)|0);
  const mark=(x,y,id)=>{const k=key(x,y);if(!grid.has(k))grid.set(k,id)};
  const bad=(x,y)=>avoid.some(a=>x>a[0]&&y>a[1]&&x<a[2]&&y<a[3]);
  const q=[];
  for(const T of trunks){
    let g=guide(T.pts);const ph=R()*9;
    g=g.map((p,i)=>{const e=Math.min(1,i/8,(g.length-1-i)/8);return[p[0]+Math.sin(i*.21+ph)*3.2*e+Math.sin(i*.07+ph*2)*5*e,p[1]+Math.cos(i*.17+ph)*3.2*e]});
    const s={id:S.length,gen:0,w:T.w??0,trunk:true,pts:g.map((p,i)=>[p[0],p[1],T.t0+(T.t1-T.t0)*i/(g.length-1)])};
    S.push(s);s.pts.forEach(p=>mark(p[0],p[1],s.id));q.push(s)}
  while(q.length){
    const s=q.shift();if(s.gen>=maxGen)continue;
    const gap=[9,8,7,6][s.gen]/density;let side=R()<.5?1:-1,next=gap*(.4+R());
    for(let i=2;i<s.pts.length-1;i++){
      next--;if(next>0)continue;next=gap*(.5+R()*1.1);side=R()<.78?-side:side;
      const a=s.pts[i-1],b=s.pts[i+1];let th=Math.atan2(b[1]-a[1],b[0]-a[0])+side*(.45+R()*.65);
      const L=len*[1,.62,.36,.2][s.gen]*(.35+R()*1.05),n=Math.max(3,L/6|0);let[x,y,t]=s.pts[i];
      const c={id:S.length,gen:s.gen+1,w:Math.min(4,s.w+1),pts:[[x,y,t]]};const curl=(R()-.5)*.05-side*.012;
      for(let k=0;k<n;k++){
        th+=curl+(R()-.5)*wander*1.6;x+=Math.cos(th)*6;y+=Math.sin(th)*6;t+=.0075;
        if(x<x0-20||y<-20||x>x0+w+20||y>h+20||bad(x,y))break;
        const hit=grid.get(key(x,y));c.pts.push([x,y,t]);
        if(hit!==undefined&&hit!==c.id&&hit!==s.id&&k>3&&R()<.35)break}
      if(c.pts.length<3)continue;S.push(c);c.pts.forEach(p=>mark(p[0],p[1],c.id));q.push(c)}
  }
  return S}

function curve(c,p,i0,i1){
  c.moveTo(p[i0][0],p[i0][1]);
  for(let i=i0+1;i<i1;i++)c.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);
  c.lineTo(p[i1][0],p[i1][1])}
const grown=(s,T)=>{const p=s.pts;if(p[0][2]>T)return 0;let a=0,b=p.length-1;while(a<b){const m=(a+b+1)>>1;p[m][2]<=T?a=m:b=m-1}return a};

/* paint a network: soft glow pass + core pass, thicker for earlier generations.
   opts: { glow:'r,g,b', core:'r,g,b', alpha, width (scale), glowWidth, glowAlpha } */
const LW = [3.2, 2.2, 1.5, 1.05, .75];
function paint(c, S, T, o = {}) {
  const k = o.width || 1, bins = LW.map(() => new Path2D()), used = [];
  for (const s of S) { const g = grown(s, T); if (g < 1) continue; const w = Math.min(4, s.gen + (s.w || 0)); curve(bins[w], s.pts, 0, g); used[w] = 1; }
  c.lineCap = c.lineJoin = 'round';
  const a = o.alpha ?? 1;
  if (o.glow) for (let i = 4; i >= 0; i--) if (used[i]) { c.strokeStyle = `rgba(${o.glow},${(o.glowAlpha ?? .22) * a})`; c.lineWidth = LW[i] * k * (o.glowWidth || 3.4); c.stroke(bins[i]); }
  for (let i = 4; i >= 0; i--) if (used[i]) { c.strokeStyle = `rgba(${o.core || '255,255,255'},${a * (1 - i * .08)})`; c.lineWidth = LW[i] * k; c.stroke(bins[i]); }
}

window.MycoMycelium = { rng, network, curve, grown, paint };
})();
