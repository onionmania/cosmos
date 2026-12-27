// 우주 놀이 "은하 여행". 은하 무늬는 사진이 아니라 특징을 살려 계산으로 그려요.
import { KINDS, GALAXIES, CLUSTERS, STOPS, NEAR } from './galaxy-data.js';
import { NOISE } from './shaders.js';

const RAD = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = r => Math.sqrt(-2 * Math.log(1 - r() * .99999)) * Math.cos(r() * 6.28318);
const josa = (w, a, b) => { const c = w.replace(/\s*\(.*\)$/, ''), d = c.charCodeAt(c.length - 1) - 0xac00, n = /[013678]$/.test(c); return w + (n || d >= 0 && d < 11172 && d % 28 ? a : b); };
// 큰 수를 우리말로: 152000 → 15만
export const big = n => { if (n >= 1e8) { const e = Math.floor(n / 1e8), m = Math.round((n - e * 1e8) / 1e7) * 1000; return e >= 10 || !m ? `${Math.round(n / 1e8).toLocaleString('ko')}억` : `${e}억 ${m.toLocaleString('ko')}만`; } if (n >= 1e4) return `${(n < 1e5 ? Math.round(n / 1e3) / 10 : Math.round(n / 1e4)).toLocaleString('ko')}만`; return Math.round(n).toLocaleString('ko'); };

/* ---------- 은하마다 다른 생김새 ----------
   d: 원반 무늬(없으면 원반이 없음), b: 가운데 볼록한 부분 [크기, 납작한 정도, 색, 밝기], up: 처음 보는 높이(도) */
const OLD = [1, .8, .52], BLUE = [.5, .68, 1];
const D = { arms: 2, tw: 2.6, wob: .1, flo: 2, sharp: 2, arm: 1, base: .5, fall: 3, bar: 0, barw: .06, barA: 0, ring: [0, .1, 0], ring2: [0, .1, 0], dust: .7, pink: .8, irr: 0, ax: 1, seed: 1, old: OLD, blue: BLUE, dring: [0, .1, 0] };
const LOOK = {
  smc: { d: { irr: 1, arm: 0, base: .3, ax: 1.7, wob: .5, fall: 2.6, dust: .15, pink: .7, seed: 3, blue: [.6, .75, 1] }, h: .1, up: 60 },
  lmc: { d: { irr: .9, arm: .25, arms: 1, tw: 1.5, base: .3, bar: .4, barA: .75, barw: .1, wob: .35, fall: 2.3, dust: .15, pink: 1.7, ax: 1.2, seed: 12 }, h: .06, up: 62 },
  m82: { d: { arm: .3, arms: 2, base: .85, irr: .4, wob: .3, fall: 2.4, dust: 1.6, pink: .7, seed: 7, old: [.95, .86, .78] }, b: [.3, .5, [1, .75, .6], .7], h: .06, up: 10, extra: 'plume' },
  m33: { d: { arms: 2, tw: 1.9, flo: 5, sharp: 1.5, wob: .22, arm: 1.05, base: .3, fall: 2.4, dust: .35, pink: 1.7, seed: 5 }, b: [.1, .8, OLD, .5], up: 52 },
  m51: { d: { arms: 2, tw: 2.7, flo: 1.6, sharp: 3, arm: 1.45, base: .35, fall: 2.3, dust: 1.1, pink: 1.6, seed: 9 }, b: [.17, .8, OLD, .9], up: 66, sub: [{ id: 'pal', at: [.62, .03, -.8], r: .26 }] },
  pal: { d: { arm: .1, base: .9, irr: .3, fall: 3.6, dust: .5, pink: 0, wob: .3, seed: 2, old: [1, .82, .6] }, b: [.42, .8, OLD, .9] },
  milky: { d: { arms: 4, tw: 3.5, flo: 2.6, sharp: 1.9, arm: 1.25, base: .42, fall: 2.3, bar: .24, barA: .9, barw: .075, dust: .9, pink: 1.3, seed: 4 }, b: [.2, .62, [1, .82, .55], .95], up: 48 },
  m104: { d: { arm: .12, tw: 5, base: .3, fall: 1.3, dust: .25, pink: 0, dring: [.83, .1, 5], seed: 6, old: [1, .87, .7] }, b: [.8, .62, [1, .86, .66], 1.7], h: .014, up: 8, dim: .3 },
  ngc1300: { d: { arms: 2, tw: 1.55, flo: 1.1, sharp: 4.5, arm: 1.5, base: .22, fall: 1.7, bar: .48, barA: 1, barw: .05, dust: .8, pink: 1.1, seed: 8 }, b: [.13, .75, OLD, .95], up: 62 },
  hoag: { d: { arm: .3, arms: 3, tw: 4, base: 0, bar: .3, fall: .5, ring: [.76, .12, 1.25], dust: .1, pink: .35, seed: 11 }, b: [.32, .95, [1, .86, .56], 1], up: 64 },
  m87: { b: [1, .94, [1, .84, .6], 1], up: 20, extra: 'jet' },
  cartwheel: { d: { arms: 9, tw: .35, flo: 3, sharp: 3, arm: .42, base: .1, bar: .24, fall: .9, ring: [.84, .07, 1.5], ring2: [.21, .05, .8], dust: .3, pink: 1.5, wob: .12, seed: 13 }, b: [.13, .8, OLD, .7], up: 58 },
  andromeda: { d: { arms: 2, tw: 4.6, flo: 2, sharp: 1.7, arm: .8, base: .75, fall: 2.3, ring: [.6, .08, .35], dust: 1.5, pink: .6, seed: 10, old: [1, .85, .66], blue: [.62, .74, 1] }, b: [.24, .7, [1, .86, .62], 1], up: 24, sub: [{ id: 'dwarf', at: [.18, .05, .34], r: .07 }, { id: 'dwarf', at: [-.36, .02, -.5], r: .13 }] },
  dwarf: { b: [1, .8, [1, .88, .7], .9] },
  m101: { d: { arms: 5, tw: 2, flo: 3.4, sharp: 2.2, arm: 1.3, base: .22, fall: 2.1, dust: .5, pink: 1.5, wob: .22, seed: 14 }, b: [.1, .8, OLD, .75], up: 70 },
  antennae: { up: 66, extra: 'tails', sub: [{ id: 'clashA', at: [-.08, .01, .5], r: .17, tilt: .35 }, { id: 'clashB', at: [.08, -.01, .56], r: .16, tilt: -.4 }] },
  clashA: { d: { irr: .8, arm: .7, arms: 1, tw: 1.8, base: .8, wob: .5, fall: 2, dust: 1.1, pink: 2.2, seed: 15 }, b: [.32, .8, OLD, .9], h: .08 },
  clashB: { d: { irr: .8, arm: .6, arms: 1, tw: -1.8, base: .8, wob: .5, fall: 2, dust: 1.2, pink: 2, seed: 16 }, b: [.34, .8, OLD, .9], h: .08 },
  condor: { d: { arms: 2, tw: .95, flo: .9, sharp: 5, arm: 1.7, base: .16, fall: 1.25, bar: .17, barA: .9, barw: .045, dust: .5, pink: .6, ax: 1.7, wob: .1, seed: 17 }, b: [.1, .8, OLD, .9], up: 60, sub: [{ id: 'dwarf', at: [.08, .02, -.24], r: .07 }] },
  malin: { d: { arms: 3, tw: 2.4, flo: 2.4, sharp: 2, arm: .24, base: .06, fall: .9, dust: .1, pink: .15, wob: .2, seed: 18, blue: [.55, .66, 1] }, b: [.13, .8, OLD, 1], up: 60, dim: .45 },
  eso: { b: [1, .6, [1, .8, .56], 1], up: 14 },
  ic1101: { b: [1, .72, [1, .78, .52], 1], up: 16 },
};

const BAKE = `varying vec2 q; uniform float arms,tw,wob,flo,sharp,arm,base,fall,bar,barw,barA,dust,pink,irr,ax,seed; uniform vec3 old,blue,ring,ring2,dring; ${NOISE}
float g(float x){return exp(-x*x);}
void main(){ vec3 s=vec3(seed*7.3,seed*3.1,seed*1.7); vec2 p=q; p.y*=ax;
  p+=(vec2(fbm(vec3(p*2.4,1.)+s),fbm(vec3(p*2.4,7.)+s))-.47)*wob;
  float r=length(p), th=atan(p.y,p.x), f1=fbm(vec3(p*8.,2.)+s), f2=fbm(vec3(p*21.,3.)+s), f3=n3(vec3(p*34.,4.)+s), r0=max(bar,.05);
  float w=arms*(th-tw*log(max(r,r0)/r0)), j=(f1-.47)*flo, in1=smoothstep(r0*.7,r0*1.1,r);
  float a=pow(.5+.5*cos(w+j),sharp)*in1, edge=1.-smoothstep(.72,.98,length(q)+(f1-.47)*.3), lump=.3+1.7*smoothstep(.3,.66,f2);
  float cl=smoothstep(.36,.72,fbm(vec3(p*3.,5.)+s))*exp(-r*1.9)*irr;
  float R1=ring.z*g((r-ring.x)/ring.y), R2=ring2.z*g((r-ring2.x)/ring2.y), young=(a*arm*exp(-r*fall*.5)+cl*1.5)*lump+R1*lump;
  float B=barA*g(p.y/barw)*(1.-smoothstep(bar*.75,bar*1.08,abs(p.x)));
  vec3 c=old*(base*exp(-r*fall)*(.75+.5*f1)*1.25+B*.8+R2)+mix(old,blue,smoothstep(.0,.4,r)*.75+.25*irr+.1)*young*.85;
  c+=vec3(1.,.22,.42)*smoothstep(.66,.84,f3)*min(young,1.2)*pink*.75;
  float d=pow(.5+.5*cos(w+j+.95),sharp*1.5+.5)*in1*smoothstep(.36,.6,f1)*dust*arm+dust*.5*smoothstep(.45,.65,f2)*exp(-r*2.)*(1.-.6*arm); float dr=1.-exp(-dring.z*g((r-dring.x)/dring.y)*(.6+.8*f2));
  gl_FragColor=vec4(c*edge*(1.-dr*.93),max(clamp(1.-exp(-d*1.1),0.,1.)*edge,dr));
}`;
const FLAT = 'varying vec2 q; void main(){ q=position.xy; gl_Position=vec4(position.xy,0.,1.); }';
const DISC_V = 'varying vec2 vUv; varying vec3 vW,vC,vN; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vC=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vN=normalize((modelMatrix*vec4(0.,0.,1.,0.)).xyz); gl_Position=projectionMatrix*viewMatrix*w; }';
const DISC_F = 'uniform sampler2D map; uniform float o,part,R; varying vec2 vUv; varying vec3 vW,vC,vN; void main(){ vec4 t=texture2D(map,vUv); vec3 v=normalize(cameraPosition-vW); float c=abs(dot(v,vN)), near=smoothstep(-.05,.12,dot(vW-vC,normalize(cameraPosition-vC))/R); float gain=min(1./max(c,.4),2.)*part; gl_FragColor=vec4(t.rgb*gain*o,min(t.a*mix(.35,1.,max(near,smoothstep(.2,.6,c)))*o*min(1.,part*3.2),1.)); }';
// 가운데 볼록한 부분과 타원은하: 어느 쪽에서 봐도 맞는 납작한 공
const BULGE_V = 'uniform float size,flat1; varying vec2 q; void main(){ q=position.xy; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float s=length(modelViewMatrix[0].xyz); vec3 n=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz); float z=n.z; vec2 u=length(n.xy)>.001?normalize(n.xy):vec2(0.,1.); vec2 e=vec2(u.y,-u.x)*q.x+u*q.y*sqrt(z*z+flat1*flat1*(1.-z*z)); c.xy+=e*size*s; gl_Position=projectionMatrix*c; }';
const BULGE_F = `uniform vec3 col; uniform float amp,o,wide; varying vec2 q; ${NOISE} void main(){ float r=length(q); if(r>1.) discard; float k=mix(1.5*exp(-r*13.)+.75*exp(-r*5.)+.2*exp(-r*2.2),1.1*exp(-r*9.)+.85*exp(-r*3.4)+.3*exp(-r*1.3),wide)*pow(1.-r,1.2)*amp; k+=(h(vec3(q*417.,1.))-.5)*.008; vec3 c=mix(col,vec3(1.,.97,.9),exp(-r*9.)); gl_FragColor=vec4(max(c*k,0.)*o,0.); }`;
const STAR_V = 'attribute vec3 color; attribute float size; uniform float px,o,disc; varying vec3 vC; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); float c=abs(dot(normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz),normalize(p.xyz))); float s=size*length(modelViewMatrix[0].xyz)*px/max(-p.z,.001); float k=clamp(s/1.6,0.,1.); vC=color*o*k*k*mix(1.,mix(.1,1.,smoothstep(0.,.75,c)),disc); gl_PointSize=clamp(s,1.6,90.); gl_Position=projectionMatrix*p; }';
const DOT_F = 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; gl_FragColor=vec4(vC*exp(-r*r*3.)*(1.-r*r*.6),0.); }';
// 아주 먼 곳까지 이어지는 점 구름: k 로 줄이고, 너무 먼 점은 하늘에 붙여요
const CLOUD_V = 'attribute vec3 color; attribute float size; uniform float k,dpr,o; uniform vec3 off; varying vec3 vC; void main(){ vec3 p=position*k+off; float L=length(p); p*=min(1.,1800./max(L,.0001)); float near=smoothstep(.002,.03,length(position)*k); vC=color*o*near; gl_PointSize=size*dpr; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }';

export function galaxy(x) {
  const T = x.THREE, V3 = T.Vector3, { renderer } = x, junk = [], made = new Map(), pxU = { value: 1 }, dprU = { value: 1 };
  const add = { transparent: true, depthWrite: false, depthTest: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor };
  const skyWas = x.sky.visible; x.sky.visible = false;

  /* ---------- 은하 하나 만들기 ---------- */
  const bakeMat = new T.ShaderMaterial({ vertexShader: FLAT, fragmentShader: BAKE, depthTest: false, uniforms: Object.fromEntries(Object.keys(D).map(k => [k, { value: Array.isArray(D[k]) ? new V3() : 0 }])) }), bakeQuad = new T.Mesh(new T.PlaneGeometry(2, 2), bakeMat), bakeCam = new T.Camera(), bakeScene = new T.Scene(); bakeQuad.frustumCulled = false; bakeScene.add(bakeQuad); junk.push(bakeMat, bakeQuad.geometry);
  const looks = new Map();
  function bake(id, N, tile) { // 무늬를 그림 한 장으로
    const key = id + N; if (!tile && looks.has(key)) return looks.get(key);
    const s = { ...D, ...LOOK[id].d }; for (const k in D) Array.isArray(s[k]) ? bakeMat.uniforms[k].value.set(...s[k]) : bakeMat.uniforms[k].value = s[k];
    const rt = tile ? tile.rt : new T.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 }), old = renderer.getRenderTarget(), ac = renderer.autoClear;
    if (tile) { rt.viewport.set(tile.i % 2 * N, Math.floor(tile.i / 2) * N, N, N); renderer.autoClear = false; } renderer.setRenderTarget(rt); renderer.render(bakeScene, bakeCam); renderer.setRenderTarget(old); renderer.autoClear = ac;
    if (!tile) { looks.set(key, rt); junk.push(rt); } return rt;
  }
  const points = (pos, col, size, mat) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); g.setAttribute('size', new T.BufferAttribute(new Float32Array(size), 1)); const p = new T.Points(g, mat); p.frustumCulled = false; p.renderOrder = 4; return p; };
  function build(id, fine) { // 반지름 1짜리 은하. fine: 가까이서 볼 것
    const key = id + (fine ? '*' : ''); if (made.has(key)) return made.get(key);
    const L = LOOK[id], g = new T.Group(), o = { value: 1 }, R = { value: 1 }, rnd = random((L.d?.seed || id.length) * 77 + 5), mats = [], subs = []; const M = m => { mats.push(m); return m; };
    if (L.b) { const [size, flat1, col, amp] = L.b, m = new T.Mesh(new T.PlaneGeometry(2, 2), M(new T.ShaderMaterial({ ...add, vertexShader: BULGE_V, fragmentShader: BULGE_F, uniforms: { size: { value: L.d ? size * 1.7 : size * 1.12 }, flat1: { value: flat1 }, col: { value: new V3(...col) }, amp: { value: amp }, wide: { value: L.d ? 0 : 1 }, o } }))); m.frustumCulled = false; m.renderOrder = 2; g.add(m); }
    const pos = [], col = [], size = [], thick = L.h || .02;
    if (L.d) {
      const N = fine ? 1024 : 512, rt = bake(id, N), n = fine ? 5 : 1; for (let i = 0; i < n; i++) { const y = n > 1 ? (i / (n - 1) - .5) * 2 : 0, m = new T.Mesh(new T.PlaneGeometry(2, 2), M(new T.ShaderMaterial({ ...add, side: T.DoubleSide, vertexShader: DISC_V, fragmentShader: DISC_F, uniforms: { map: { value: rt.texture }, part: { value: 1 / n }, R, o } }))); m.rotation.x = -Math.PI / 2; m.position.y = y * thick; m.renderOrder = 3; g.add(m); }
      const S = 256, small = bake(id, S), buf = new Uint8Array(S * S * 4); renderer.readRenderTargetPixels(small, 0, 0, S, S, buf); let made2 = 0; const want = fine ? 17000 : 3200;
      for (let tries = 0; made2 < want && tries < want * 60; tries++) { const i = Math.floor(rnd() * S), j = Math.floor(rnd() * S), q = (j * S + i) * 4, l = (buf[q] + buf[q + 1] + buf[q + 2]) / 765; if (l < .025 || rnd() > l * 1.5 + .03) continue; made2++;
        const m = 1 / Math.max(buf[q], buf[q + 1], buf[q + 2], 1), hot = rnd(), b = (hot > .985 ? .9 : .16 + rnd() * .3) * (L.dim || 1); pos.push((i + rnd()) / S * 2 - 1, gauss(rnd) * thick * .8, -((j + rnd()) / S * 2 - 1)); col.push(...[0, 1, 2].map(c => mix(buf[q + c] * m, 1, .3) * b)); size.push(hot > .985 ? .021 : .008 + rnd() * .006); }
    } else if (L.b) { // 타원은하는 별과 공 모양 별 무리가 둥글게
      const n = fine ? 9000 : 1600, f = L.b[1]; for (let i = 0; i < n; i++) { const r = Math.min(.98, Math.pow(rnd(), 1.7)), u = rnd() * 2 - 1, a = rnd() * 6.2832, s = Math.sqrt(1 - u * u), big1 = rnd() > .985, b = (big1 ? .75 : .32) * (1 - r * .6); pos.push(r * s * Math.cos(a), r * u * f, r * s * Math.sin(a)); col.push(b, b * .86, b * .64); size.push(big1 ? .014 : .009); } }
    const dots = (disc) => { if (pos.length) g.add(points(pos, col, size, M(new T.ShaderMaterial({ ...add, vertexShader: STAR_V, fragmentShader: DOT_F, uniforms: { px: pxU, o, disc: { value: disc } } })))); pos.length = col.length = size.length = 0; }; dots(L.d ? 1 : 0);
    const put = (p, c, s) => { pos.push(...p); col.push(...c); size.push(s); };
    if (L.extra === 'plume') for (let i = 0; i < (fine ? 4200 : 1000); i++) { const t = Math.pow(rnd(), 1.25), y = (.05 + t * .72) * (i % 2 ? 1 : -1), w = .07 + t * .3, a = rnd() * 6.2832, k = Math.sqrt(rnd()), e = (1 - t) * .16 + .02; put([Math.cos(a) * k * w * 1.1 + gauss(rnd) * .02, y, Math.sin(a) * k * w], [e * .95, e * .2, e * .24], .035 + rnd() * .05); }
    if (L.extra === 'jet') for (let i = 0; i < (fine ? 900 : 260); i++) { const t = rnd(), w = .003 + t * .013, k = .5 * (1 - t * .75); put([.03 + t * .36, .02 + t * .1 + gauss(rnd) * w, t * .16 + gauss(rnd) * w], [k * .35, k * .6, k], .014); }
    if (L.extra === 'tails') for (let i = 0; i < (fine ? 12000 : 3000); i++) { const t = Math.pow(rnd(), 1.15), side = i % 2 ? 1 : -1, a = .5 + t * 2.15, r = .05 + t * .93, w = .012 + t * .035, e = (.2 - t * .13) * (.5 + rnd()); put([side * (.05 + Math.sin(t * 2.5) * .62) + gauss(rnd) * w, gauss(rnd) * w + side * t * .1, .52 - Math.pow(t, 1.25) * 1.3 + Math.sin(t * 3.14) * .12 + gauss(rnd) * w], [e * .72, e * .85, e * 1.15], .012 + rnd() * .02); }
    dots(0);
    for (const s of L.sub || []) { const k = build2(s.id, fine && s.r > .1); k.g.position.set(...s.at); k.g.scale.setScalar(s.r); if (s.tilt) k.g.rotation.x = s.tilt; k.g.rotation.y = 1; g.add(k.g); subs.push([k, s.r]); }
    const out = { id, g, up: L.up, set(r, a = 1) { g.scale.setScalar(r); R.value = r; o.value = a; for (const [k, q] of subs) { k.R.value = r * q; k.o.value = a; } }, o, R }; g.visible = false; if (!build.sub) { x.root.add(g); made.set(key, out); } return out;
  }
  const build2 = (id, fine) => { const was = build.sub; build.sub = true; const keep = made.get(id + (fine ? '*' : '')); if (keep) made.delete(id + (fine ? '*' : '')); const k = build(id, fine); if (keep) made.set(id + (fine ? '*' : ''), keep); build.sub = was; k.g.visible = true; return k; };

  /* ---------- 점 구름 ---------- */
  function cloud(pos, col, size) { const u = { k: { value: 1 }, off: { value: new V3() }, dpr: dprU, o: { value: 1 } }, p = points(pos, col, size, new T.ShaderMaterial({ ...add, vertexShader: CLOUD_V, fragmentShader: DOT_F, uniforms: u })); p.renderOrder = 1; x.root.add(p); return { p, u, set(k, off, o) { p.visible = o > .004; u.k.value = k; u.off.value.copy(off); u.o.value = o; } }; }
  const ball = (r, R = 1) => { const u = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - u * u); return [R * s * Math.cos(a), R * u, R * s * Math.sin(a)]; };
  const far = (() => { const r = random(5), p = [], c = [], s = []; for (let i = 0; i < 900; i++) { p.push(...ball(r, 1000)); const b = .2 + Math.pow(r(), 4) * .7, w = r(); c.push(b, b * mix(.75, .9, w), b * mix(.55, 1.1, w)); s.push(1.4 + Math.pow(r(), 5) * 2.4); } return cloud(p, c, s); })(); // 뒤에 깔리는 먼 은하들

  /* ---------- 은하 떼 (은하단) ---------- */
  let atlas; const TILES = ['m51', 'milky', 'andromeda', 'm101'];
  const SWARM_V = 'attribute vec3 at,ux,uy,tint; attribute vec2 kind; uniform float o; varying vec2 q; varying vec3 vC; varying float vK; void main(){ q=position.xy; vK=kind.x; vC=tint*o*.72; vec3 c=(modelMatrix*vec4(at,1.)).xyz; float s=length(modelMatrix[0].xyz)*kind.y; vec4 p; if(kind.x<3.5) p=viewMatrix*vec4(c+(mat3(modelMatrix)*(ux*q.x+uy*q.y))*kind.y,1.); else { p=viewMatrix*vec4(c,1.); p.xy+=(ux.xy*q.x+uy.xy*q.y)*s; } gl_Position=projectionMatrix*p; }';
  const SWARM_F = 'uniform sampler2D map; varying vec2 q; varying vec3 vC; varying float vK; void main(){ if(vK<3.5){ float i=floor(vK+.5); vec2 t=vec2(mod(i,2.),floor(i/2.))*.5+(q*.5+.5)*.5; float r=length(q); vec3 c=texture2D(map,t).rgb*1.5+vec3(1.,.85,.6)*exp(-r*9.)*.9; gl_FragColor=vec4(c*vC,0.); } else { float r=length(q); if(r>1.) discard; gl_FragColor=vec4(vC*(1.1*exp(-r*9.)+.5*exp(-r*3.6))*(1.-r),0.); } }';
  function swarm(list) { // list: [자리, 종류(0~3 나선, 4 타원), 크기, 색]
    if (!atlas) { atlas = new T.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); junk.push(atlas); TILES.forEach((id, i) => bake(id, 512, { rt: atlas, i })); }
    const r = random(list.length), g = new T.InstancedBufferGeometry(), A = { at: [], ux: [], uy: [], tint: [], kind: [] }; g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = list.length;
    for (const [at, kind, size, tint] of list) { let u, v; if (kind < 4) { const n = new V3(...ball(r)); u = new V3(n.y, n.z, -n.x).cross(n).normalize(); v = n.clone().cross(u); } else { const a = r() * 6.3, f = .6 + r() * .4; u = new V3(Math.cos(a), Math.sin(a), 0); v = new V3(-Math.sin(a) * f, Math.cos(a) * f, 0); } A.at.push(...at); A.ux.push(u.x, u.y, u.z); A.uy.push(v.x, v.y, v.z); A.tint.push(...tint); A.kind.push(kind, size); }
    for (const k in A) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(A[k]), k === 'kind' ? 2 : 3));
    const o = { value: 1 }, m = new T.Mesh(g, new T.ShaderMaterial({ ...add, side: T.DoubleSide, vertexShader: SWARM_V, fragmentShader: SWARM_F, uniforms: { map: { value: atlas.texture }, o } })); m.frustumCulled = false; m.renderOrder = 3; return { m, o };
  }
  const glow = (col, amp, size) => { const o = { value: 1 }, m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ ...add, vertexShader: BULGE_V, fragmentShader: `uniform vec3 col; uniform float amp,o; varying vec2 q; ${NOISE} void main(){ float r=length(q); if(r>1.) discard; float k=(exp(-r*3.2)*.8+.12*exp(-r))*(1.-r)*amp*(.7+.6*fbm(vec3(q*3.,2.))); k+=(h(vec3(q*417.,1.))-.5)*.008; gl_FragColor=vec4(max(col*k,0.)*o,0.); }`, uniforms: { size: { value: size }, flat1: { value: .85 }, col: { value: new V3(...col) }, amp: { value: amp }, o } })); m.frustumCulled = false; m.renderOrder = 1; return { m, o }; };

  // 초은하단: 우리(0,0,0)를 기준으로 광년 단위. 은하들이 GA 쪽으로 흘러가요
  const GA = new V3(-2.05e8, -.25e8, .55e8), MID = GA.clone().multiplyScalar(.86), VIRGO = new V3(-2.2e7, 4.6e7, 1.7e7), SPOTS = [['처녀자리 은하단', VIRGO], ['켄타우루스자리 은하단', new V3(-1.35e8, .5e8, .75e8)], ['바다뱀자리 은하단', new V3(-.8e8, .55e8, 1.55e8)]];
  let lani; function laniakea() {
    if (lani) return lani; const r = random(42), P = [], C = [], pts = [], pc = [], ps = [], tmp = new V3();
    const hubs = [...SPOTS.map(q => q[1]), ...[[-.9, .62, -.7], [-.35, -.5, -.6], [-1.2, -.75, .3], [-2.6, .55, -.9], [-3.2, -.45, .1], [-3, .4, 1.3], [-1.9, -.6, 1.7], [-2.1, .9, .4], [-1.7, -.3, -1.2]].map(q => new V3(...q).multiplyScalar(1e8))];
    const bend = new Map(hubs.map(h1 => [h1, [new V3(...ball(r, 3.4e7)), new V3(...ball(r, 2.2e7))]]));
    for (let i = 0; i < 620; i++) { const e = new V3(...ball(r)).multiplyScalar(.5 + .5 * Math.sqrt(r())), a = new V3(e.x * 2.6e8, e.y * 1.7e8, e.z * 2.2e8).add(MID); if (i < 16) a.set(...ball(r, 3e7 * r())); let hub = hubs[0], bd = 1e30; if (i > 15) for (const h1 of hubs) { const d = a.distanceTo(h1) * 1.35 + h1.distanceTo(GA); if (d < bd) { bd = d; hub = h1; } }
      const b = hub.clone().add(new V3(...ball(r, 1.1e7 * r()))), side = new V3(...ball(r, 1.5e7)), end = GA.clone().add(new V3(...ball(r, 1.2e7 * r()))); let was;
      for (let j = 0; j <= 48; j++) { const t = j / 48, w = 3.2, A = (1 - t) * (1 - t), B = 2 * t * (1 - t) * w, E = t * t, S = A + B + E, q = tmp.copy(a).multiplyScalar(A / S).addScaledVector(b, B / S).addScaledVector(end, E / S).addScaledVector(side, Math.sin(t * 3.1416) * Math.sin(t * 9 + i) * .5).addScaledVector(bend.get(hub)[0], Math.sin(t * 3.1416)).addScaledVector(bend.get(hub)[1], Math.sin(t * 6.2832)).clone(), k = .15 * (1 - .74 * t), h1 = [mix(.3, 1, t) * k, mix(.5, .55, t) * k, mix(1.1, .2, t) * k]; if (was) { P.push(was.x, was.y, was.z, q.x, q.y, q.z); C.push(...h1, ...h1); } was = q;
        if (r() < .2) { pts.push(q.x + gauss(r) * 3.5e6, q.y + gauss(r) * 3.5e6, q.z + gauss(r) * 3.5e6); const b1 = .3 + r() * .6; pc.push(b1, b1 * .9, b1 * .8); ps.push(1.3 + r() * 1.6); } } }
    for (const [, c] of [...SPOTS, ['', GA]]) for (let i = 0; i < 260; i++) { const k = c === GA ? 1.8e7 : 7e6, d = ball(r, k * Math.pow(r(), 1.1)); pts.push(c.x + d[0], c.y + d[1], c.z + d[2]); const b1 = .3 + r() * .6; pc.push(b1, b1 * .85, b1 * .62); ps.push(1.5 + r() * 1.5); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const u = { k: { value: 1 }, off: { value: new V3() }, o: { value: 1 } };
    const line = new T.LineSegments(g, new T.ShaderMaterial({ ...add, vertexShader: 'attribute vec3 color; uniform float k,o; uniform vec3 off; varying vec3 c; void main(){ c=color*o; gl_Position=projectionMatrix*viewMatrix*vec4(position*k+off,1.); }', fragmentShader: 'varying vec3 c; void main(){ gl_FragColor=vec4(c,0.); }', uniforms: u })); line.frustumCulled = false; line.renderOrder = 1; x.root.add(line);
    // 다른 초은하단 쪽의 은하들
    for (let i = 0; i < 2600; i++) { const d = ball(r, 2.4e8 + 4.6e8 * r()); const q = tmp.set(...d).add(MID); const f = Math.sin(q.x / 6.1e7) + Math.sin(q.y / 5.3e7 + 1) + Math.sin(q.z / 6.7e7 + 2); if (Math.abs(f) > .45) continue; pts.push(q.x, q.y, q.z); const b1 = .16 + r() * .25; pc.push(b1 * .8, b1 * .85, b1); ps.push(1.2 + r()); }
    const dots = cloud(pts, pc, ps); return lani = { set(k, off, o, lines = o) { dots.set(k, off, o); line.visible = lines > .004; u.k.value = k; u.off.value.copy(off); u.o.value = lines; } };
  }
  const CL = new Map(); function cluster(i) {
    const id = CLUSTERS[i][0]; if (CL.has(id)) return CL.get(id); const r = random(i * 31 + 9), g = new T.Group(), list = [], marks = []; const W = () => { const t = r(); return [mix(1, .75, t), mix(.86, .86, t), mix(.62, 1, t)]; };
    if (id === 'local') { const big1 = [[[-.24, -.05, .1], 1, .15, '우리은하'], [[.28, .1, -.12], 2, .2, '안드로메다은하'], [[.4, -.13, .02], 0, .085, '삼각형자리은하'], [[-.3, -.17, .16], 4, .05, '대마젤란은하']]; for (const [p, k, s, n] of big1) { list.push([p, k, s, [1, 1, 1]]); marks.push([n, new V3(...p), s, n === '우리은하' ? -30 : n === '대마젤란은하' ? 18 : 0]); } for (let n = 0; n < 56; n++) { const c = n < 20 ? big1[0][0] : n < 42 ? big1[1][0] : [0, 0, 0], d = ball(r, (n < 42 ? .26 : .85) * Math.pow(r(), .7)); list.push([[c[0] + d[0], c[1] + d[1], c[2] + d[2]], 4, .018 + r() * .02, [.75, .72, .62]]); } }
    else if (id === 'virgo') { const hubs = [[[0, 0, 0], .3, 230], [[.12, -.42, .1], .24, 120], [[-.24, .16, .12], .16, 60], [[.3, .3, -.2], .3, 90], [[-.4, -.25, -.1], .25, 60]]; for (const [c, w, n] of hubs) for (let j = 0; j < n; j++) { const p = c.map(v => v + gauss(r) * w * .72); if (Math.hypot(...p) > 1.05) continue; const sp = r() < .55; list.push([p, sp ? Math.floor(r() * 4) : 4, (sp ? .036 : .026) + Math.pow(r(), 4) * .045, W()]); }
      for (const [n, p, s] of [['M87', [0, 0, 0], .15], ['M49', [.12, -.42, .1], .16], ['M86', [-.24, .16, .12], .12]]) { list.push([p, 4, s, [1, .86, .62]]); marks.push([n, new V3(...p), s * .5]); } }
    else if (id === 'coma') { for (let j = 0; j < 1150; j++) { const R = Math.pow(r(), 1.5) * 1.03, d = ball(r, R), sp = r() < .1 + R * .35; list.push([[d[0], d[1] * .85, d[2]], sp ? Math.floor(r() * 4) : 4, .018 + Math.pow(r(), 4) * .035, sp ? W() : [1, .85, .62]]); } for (const [n, p, s, dy] of [['NGC 4889', [-.11, .02, .03], .17, -24], ['NGC 4874', [.13, -.03, 0], .15, 24]]) { list.push([p, 4, s, [1, .84, .6]]); marks.push([n, new V3(...p), 0, dy]); } }
    if (list.length) { g.add(swarm(list).m); if (id !== 'local') g.add(glow(id === 'coma' ? [.45, .4, 1] : [.4, .5, 1], id === 'coma' ? .55 : .38, .9).m); }
    x.root.add(g); const c = { g, marks: marks.map(([n, p, s, dy]) => x.mark(n, p, { r: dy ? 0 : s, dy: dy || 0 })), lani: id === 'lani' }; if (c.lani) c.marks = [x.mark('우리는 여기!', new V3(), { dy: 22 }), x.mark('처녀자리 은하단', new V3(), { dy: -20 }), x.mark('모두를 끌어당기는 곳', new V3(), { dy: 24 })]; CL.set(id, c); return c;
  }

  /* ---------- 점점 멀리 ---------- */
  let tour; function makeTour() {
    if (tour) return tour; const r = random(11), HOME = new V3(), SUN = 26000, c = [], items = [];
    // 태양계
    const solar = new T.Group(); solar.rotation.set(.5, 0, .35); x.root.add(solar); const AU = 1.5813e-5, orb = [[.387, 0xb9b4ae], [.723, 0xf0cf8a], [1, 0x62a8ff], [1.524, 0xff7a4a], [5.2, 0xe0b48a], [9.54, 0xf0dc9c], [19.2, 0x9fe6ee], [30.1, 0x5f8dff]].map(([a, h1], i) => { const pts = Array.from({ length: 129 }, (_, j) => new V3(Math.cos(j / 64 * Math.PI) * a * AU, 0, Math.sin(j / 64 * Math.PI) * a * AU)), l = x.line(pts, h1, .7), q = (i * 2.4 + .6); l.frustumCulled = false; l.material.depthTest = false; solar.add(l); return { l, at: new V3(Math.cos(q) * a * AU, 0, Math.sin(q) * a * AU), c: new T.Color(h1).convertLinearToSRGB() }; });
    const pl = cloud(orb.flatMap(o => o.at.clone().applyEuler(solar.rotation).toArray()), orb.flatMap(o => [o.c.r * 1.6, o.c.g * 1.6, o.c.b * 1.6]), orb.map((o, i) => i > 3 ? 9 : 6));
    const sunDot = glow([1, .82, .45], 2.2, 1); x.root.add(sunDot.m);
    // 이웃 별과 점점 멀어지는 별
    const dir = (h1, d) => new V3(Math.cos(d * RAD) * Math.cos(h1 * 15 * RAD), Math.sin(d * RAD), -Math.cos(d * RAD) * Math.sin(h1 * 15 * RAD)), near = NEAR.map(([n, d, h1, e, col]) => ({ n, d, p: dir(h1, e).multiplyScalar(d), c: new T.Color(col).convertLinearToSRGB() })), nearC = cloud(near.flatMap(n => n.p.toArray()), near.flatMap(n => [n.c.r, n.c.g, n.c.b]), near.map(() => 11));
    { const p = [], q = [], s = []; for (let i = 0; i < 5200; i++) { const R = 13 * Math.pow(10, r() * 3.2), d = ball(r, R); if (R > 300) d[1] *= 300 / R; p.push(...d); const t = r(), b = .2 + Math.pow(r(), 3) * .6; q.push(b * mix(1, .7, t), b * .86, b * mix(.65, 1, t)); s.push(1.4 + Math.pow(r(), 5) * 3); } tour = { stars: cloud(p, q, s) }; }
    // 우주 거미줄
    const web = (seed, nodes, n, R, cube) => { const r = random(seed), N = [], p = [], q = [], s = []; for (let i = 0; i < nodes; i++) { const d = cube ? [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1] : ball(r, Math.cbrt(r())); N.push(d); } const E = []; N.forEach((a, i) => { const near1 = []; N.forEach((b, j) => { if (i === j) return; const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (near1.length < 3 || d < near1[2][0]) { near1.push([d, j]); near1.sort((u, v) => u[0] - v[0]); near1.length = Math.min(3, near1.length); } }); for (const [d, j] of near1) E.push([a, N[j], Math.sqrt(d)]); }); const sum = E.reduce((a, e) => a + e[2], 0);
      for (const [a, b, l] of E) for (let i = 0, m = n * l / sum; i < m; i++) { let t = r(); if (r() < .22) t = Math.pow(t, 3) * (r() < .5 ? 1 : -1), t = t < 0 ? 1 + t : t; const w = l * .024 * (.4 + 2 * t * (1 - t)); p.push(...[0, 1, 2].map(k => (mix(a[k], b[k], t) + gauss(r) * w) * R)); const e = Math.abs(t - .5) * 2, b1 = .2 + e * e * .26; q.push(b1 * mix(.62, 1.15, e), b1 * mix(.55, .85, e), b1 * mix(1.25, .75, e)); s.push(1.4 + r() * 1.2 + e); } return cloud(p, q, s); };
    const web1 = web(21, 380, 30000, 4.6e9, false), web2 = web(22, 1500, 44000, 4.6e10, false);
    const rim = { value: 0 }, shell = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.ShaderMaterial({ ...add, side: T.FrontSide, vertexShader: 'varying vec3 n,w; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'uniform float o; varying vec3 n,w; void main(){ float f=1.-abs(dot(normalize(n),normalize(cameraPosition-w))); gl_FragColor=vec4((vec3(.35,.45,1.)*pow(f,5.)*.7+vec3(1.,.55,.35)*pow(f,22.)*.6)*o,0.); }', uniforms: { o: rim } })); shell.renderOrder = 1; x.root.add(shell);
    const LG = [['andromeda', '안드로메다은하', new V3(1.9e6, .9e6, -1.35e6), 76000, [.9, .3, .2]], ['m33', '삼각형자리은하', new V3(2.35e6, .1e6, -1.2e6), 30000, [.4, 0, -.6]], ['lmc', '대마젤란은하', new V3(-2.4e4, -1.1e5, 1.1e5), 16000, [.5, 0, 0]], ['smc', '소마젤란은하', new V3(4e4, -1.45e5, 1.3e5), 9500, [.2, 0, .4]]];
    const lgDots = (() => { const p = [], q = [], s = [], c = LG[0][2]; for (let i = 0; i < 60; i++) { const o = i < 24 ? HOME : i < 48 ? c : new V3(1e6, 0, -6e5), d = ball(r, (i < 48 ? 9e5 : 3e6) * Math.pow(r(), .8) + 1.5e5); p.push(o.x + d[0], o.y + d[1], o.z + d[2]); q.push(.55, .5, .42); s.push(2.6 + r() * 2); } return cloud(p, q, s); })();
    const virgoGlow = glow([.45, .55, 1], .8, 1); x.root.add(virgoGlow.m); laniakea();
    // 화면 가운데에 둘 곳: [log 너비, 자리]
    const MW = new V3(SUN, 0, 0), KEY = [[2.6, HOME], [4.6, MW], [5.1, MW], [6.2, new V3(9.5e5, 2.2e5, -5.5e5)], [6.6, new V3(9.5e5, 2.2e5, -5.5e5)], [7.55, VIRGO.clone().multiplyScalar(.5)], [7.8, VIRGO.clone().multiplyScalar(.5)], [8.4, MID], [8.7, MID], [9.4, HOME]];
    const mk = (t, p, a, b, opt) => { const m = x.mark(t, new V3(), opt); items.push({ m, p, a, b }); return m; };
    mk('우리는 여기!', HOME, .2, 11, { dy: 22 }); near.slice(0, 5).forEach(n => mk(n.n, n.p, .75, 1.45, { dy: n.d < 5 ? 34 : 17 })); mk('해왕성 길', orb[7].at.clone().applyEuler(solar.rotation), -9, -2.4, { dy: 17 }); mk('태양', HOME, -9, -1.2, { dy: 20 });
    LG.slice(0, 2).forEach(([, n, p]) => mk(n, p, 6, 6.75, { dy: 30 })); mk('우리은하', MW, 5.4, 6.75, { dy: -24 }); mk('처녀자리 은하단', VIRGO, 7.3, 8.15, { dy: 26 }); mk('처녀자리 은하단', VIRGO, 8.15, 8.75, { dy: -22 }); mk('모두를 끌어당기는 곳', GA, 8.2, 8.75, { dy: 26 });
    const C = new V3(), off = new V3();
    return tour = { ...tour, home: new V3(), stop() { for (const o of [pl, nearC, tour.stars, web1, web2, lgDots]) o.p.visible = false; solar.visible = sunDot.m.visible = shell.visible = virgoGlow.m.visible = false; lani.set(1, HOME, 0); for (const i of items) i.m.on = false; for (const [id] of [['milky'], ...LG]) if (made.has(id)) made.get(id).g.visible = false; },
      draw(l) { const S = 10 ** l, k = 1 / S; let i = KEY.findIndex(q => q[0] > l); if (i < 0) C.copy(HOME); else if (!i) C.copy(HOME); else { const [a, p] = KEY[i - 1], [b, q] = KEY[i]; C.copy(p).lerp(q, smooth(a, b, l)); }
        tour.home.copy(HOME).sub(C).multiplyScalar(k); const win = (a, b, c1, d) => smooth(a, b, l) * (1 - smooth(c1, d, l)), at = p => off.copy(p).sub(C).multiplyScalar(k), o0 = at(HOME).clone();
        solar.visible = l < -1; solar.position.copy(o0); solar.scale.setScalar(k); const os = 1 - smooth(-2.4, -1.4, l); orb.forEach(o => o.l.material.opacity = .7 * os); pl.set(k, o0, os); sunDot.m.visible = l < 3.4; sunDot.m.position.copy(o0); sunDot.m.scale.setScalar(.16); sunDot.o.value = 1 - smooth(2.4, 3.4, l);
        nearC.set(k, o0, win(-1.5, .3, 1.7, 2.6)); tour.stars.set(k, o0, .9 * (1 - smooth(3.4, 4.5, l)));
        const grow = mix(1, 5, smooth(5.2, 6.2, l)), gal = (id, p, R, tilt, o) => { const g = build(id); g.g.visible = o > .01; if (o > .01) { g.g.position.copy(at(p)); if (tilt) g.g.rotation.set(...tilt); g.set(R * k * grow, o); } }; gal('milky', MW, 50000, null, win(3.2, 4.3, 7, 7.5)); for (const [id, , p, R, t] of LG) gal(id, p, R, t, win(4.8, 5.4, 7, 7.5) * (R < 2e4 ? 1 - smooth(5.6, 6, l) : 1));
        lgDots.set(k, o0, win(5.3, 6, 7.1, 7.7)); lani.set(k, o0, win(6.5, 7.4, 9.1, 9.6), win(7.7, 8.3, 9, 9.5)); virgoGlow.o.value = win(6.8, 7.4, 8.2, 8.7); virgoGlow.m.visible = virgoGlow.o.value > .01; virgoGlow.m.position.copy(at(VIRGO)); virgoGlow.m.scale.setScalar(1.3e7 * k);
        web1.set(k, o0, win(8.7, 9.4, 9.56, 9.85)); web2.set(k, o0, win(9.6, 9.95, 99, 100)); rim.value = smooth(10.1, 10.6, l); shell.visible = rim.value > .01; shell.position.copy(o0); shell.scale.setScalar(4.65e10 * k);
        for (const q of items) { q.m.on = l > q.a && l < q.b; q.m.at.copy(at(q.p)); } } };
  }

  /* ---------- 네 가지 보기 ---------- */
  const top = x.el('div'); let mode = 0, cur = 5, group = 0, t = 0, run = null, sizes = null; const queue = [];
  const facts = rows => { const dl = x.el('dl'); dl.append(...rows.map(([k, v]) => { const d = x.el('div'); d.append(x.el('dt', '', k), x.el('dd', '', v)); return d; })); return dl; }, info = x.el('div');
  const here = x.mark('태양계는 여기!', new V3(), { dy: -16 }), refM = x.mark('우리은하', new V3(), { dy: 0 }), pin = cloud([0, 0, 0], [1, .9, .3], [9]); here.on = refM.on = false; const ringO = x.line(Array.from({ length: 121 }, (_, i) => new V3(Math.cos(i / 60 * Math.PI), Math.sin(i / 60 * Math.PI), 0)), 0x7fd0ff, .85); ringO.frustumCulled = false; ringO.material.depthTest = false; ringO.renderOrder = 6; ringO.visible = false; x.root.add(ringO); const names = GALAXIES.map(g => x.mark(g[1].replace(/ \(.*/, ''), new V3(), { r: 1 }));
  const hide = () => { for (const m of made.values()) m.g.visible = false; for (const c of CL.values()) { c.g.visible = false; c.marks.forEach(m => m.on = false); } names.forEach(m => m.on = false); here.on = refM.on = ringO.visible = false; pin.p.visible = false; if (lani) lani.set(1, new V3(), 0); tour?.stop?.(); };
  const up = d => [.0, Math.sin(d * RAD), Math.cos(d * RAD)];

  // 1. 모양
  const ORDER = ['milky', 'andromeda', 'm51', 'm101', 'm33', 'ngc1300', 'condor', 'm104', 'm87', 'ic1101', 'hoag', 'cartwheel', 'antennae', 'm82', 'lmc', 'smc', 'malin', 'eso'].map(id => GALAXIES.findIndex(g => g[0] === id));
  function shape(i) { cur = i; hide(); const [id, name, kind, D1, far1, text] = GALAXIES[i], g = build(id, true); g.g.visible = true; g.g.position.set(0, 0, 0); g.g.rotation.set(0, 0, 0); g.set(1); here.on = pin.p.visible = id === 'milky'; x.say(name, text); info.replaceChildren(facts([['모양', kind], ['크기', `${big(D1)} 광년`], ['빛으로 가면', far1]]), x.el('small', '', `${kind}: ${KINDS[kind][1]}이에요.`.replace('중이에요', '중이에요'))); x.layout(); const flat = !LOOK[id].d && LOOK[id].b ? 1 : 0; x.frameOn(1.04, flat ? 1.04 : Math.max(.5, Math.sin(g.up * RAD) * 1.0 + .12), up(g.up)); }
  // 2. 크기
  const X = []; { let q = 0; GALAXIES.forEach((g, i) => { const r = g[3] / 2; if (i) q += GALAXIES[i - 1][3] / 2 + r + r * .16; X[i] = q; }); }
  const tilt = i => { const u = LOOK[GALAXIES[i][0]].up; return LOOK[GALAXIES[i][0]].d || LOOK[GALAXIES[i][0]].extra === 'tails' ? Math.min(u, 62) * RAD : u * RAD; };
  let L = 0, C = 0; const goal = () => { const r = GALAXIES[cur][3] / 2, p = GALAXIES[cur - 1], a = p ? X[cur - 1] - p[3] / 2 : X[0] - r, b = X[cur] + r; return [Math.log((b - a) / 2 * 1.02), (a + b) / 2]; };
  const times = r => r >= 10 ? Math.round(r) : r >= 1.95 ? +r.toFixed(1) : r;
  function tellSize() { const [id, name, , D1, far1] = GALAXIES[cur], k = D1 / 1e5; x.say(name, id === 'milky' ? '우리은하예요. 빛이 끝에서 끝까지 가는 데 10만 년이나 걸려요. 이것보다 큰 은하도 많아요!' : k < .95 ? `${josa(name, '은', '는')} 우리은하보다 작아요.` + (id === 'lmc' || id === 'smc' ? ' 우리은하 둘레에 있는 꼬마 은하예요.' : id === 'm33' ? ' 그래도 우리 동네에서 세 번째로 커요.' : '') : k < 1.35 ? `${josa(name, '은', '는')} 우리은하와 크기가 비슷해요.` : k < 2 ? `${josa(name, '은', '는')} 우리은하보다 더 커요!` : `우리은하를 ${times(k)}개나 나란히 세워야 ${name}만 해져요!` + (id === 'ic1101' ? ' 가장 큰 은하일지도 모르지만, 재는 방법마다 크기가 많이 달라요.' : id === 'antennae' ? ' 길게 뻗은 더듬이까지 잰 크기예요.' : ''));
    info.replaceChildren(facts([['우리은하의 몇 배?', id === 'milky' ? '기준' : k < 1 ? `${Math.round(k * 10) / 10}배쯤` : `${k < 10 ? +k.toFixed(1) : Math.round(k)}배쯤`], ['크기', `${big(D1)} 광년`], ['빛으로 가면', far1]])); nextB.textContent = cur < GALAXIES.length - 1 ? '더 큰 은하 보기' : '처음부터 다시'; x.layout(); }
  const move = secs => { const [l, c] = goal(); run = { l0: L, c0: C, l, c, t: 0, s: x.calm ? .01 : secs ?? clamp(.8 + Math.abs(l - L) * .5, .8, 3.4) }; };
  let nextB, chips, bar, rest = 0, stopNow = -1, jump = null;
  // 3. 은하단
  function showCluster(i) { group = i; hide(); const [, name, , D1, n, far1, text] = CLUSTERS[i], c = cluster(i); c.g.visible = true; c.marks.forEach(m => m.on = true); x.say(name, text); info.replaceChildren(facts([['은하가 몇 개?', n], ['크기', `${big(D1)} 광년${i === 2 ? ' 넘게' : ''}`], ['우리은하의 몇 배?', `${Math.round(D1 / 1e5).toLocaleString('ko')}배쯤`]])); x.layout(); if (c.lani) { laniakea(); const k = 1 / 2.75e8, o = MID.clone().multiplyScalar(-k); lani.set(k, o, 1, 1); [new V3(), VIRGO, GA].forEach((p, j) => c.marks[j].at.copy(p).multiplyScalar(k).add(o)); x.frameOn(1, .8, up(28)); } else x.frameOn(i ? .92 : .8, i ? .9 : .55, up(16)); }
  // 4. 멀리
  const wide = l => { const w = 2 * 10 ** l; if (w < .3) return `${big(w * 9.461e12)} km`; const p = 10 ** Math.max(0, Math.floor(Math.log10(w)) - 1); return `${big(Math.round(w / p) * p)} 광년`; };
  const stopAt = l => { let b = 0; STOPS.forEach((s, i) => { if (l > Math.log10(s[1]) - (i ? .35 : 9)) b = i; }); return b; };
  let level = Math.log10(STOPS[0][1]), widthE;
  function setLevel(v) { const old = level; level = v; if (widthE) widthE.textContent = wide(v); const i = stopAt(v); if (i !== stopNow) { stopNow = i; x.say(STOPS[i][0], STOPS[i][2]); chips?.set(i); x.layout(); } if (!jump && v > old) STOPS.forEach((s, j) => { const p = Math.log10(s[1]); if (j && old < p && v >= p && v - old < .3) rest = 5; }); if (v >= Math.log10(STOPS.at(-1)[1]) - .002) bar?.stop(); }

  function show(m) {
    mode = m; hide(); run = jump = null; rest = 0; top.replaceChildren(); x.cap.low.replaceChildren(info); info.replaceChildren(); bar = chips = null; stopNow = -1;
    if (m === 0) { x.roll(ORDER.map(i => [GALAXIES[i][1].replace(/ \(.*/, ''), KINDS[GALAXIES[i][2]][0]]), i => shape(ORDER[i]), ORDER.indexOf(cur), top); x.note('사진이 아니라 은하의 특징을 살려 그린 그림이에요.'); shape(cur); }
    if (m === 1) { chips = x.roll(GALAXIES.map(g => [g[1].replace(/ \(.*/, ''), KINDS[g[2]][0]]), i => { cur = i; tellSize(); move(); }, cur, top); nextB = x.go('더 큰 은하 보기', () => { x.hush(); cur = (cur + 1) % GALAXIES.length; chips.set(cur); tellSize(); move(); }); x.note('크기는 진짜 비율이에요. 은하는 끝이 흐릿해서 어림값이에요.'); tellSize(); x.frameOn(1.04, .66, [0, .02, 1]); [L, C] = goal(); L -= .4; move(); }
    if (m === 2) { x.roll(CLUSTERS.map((c, i) => [c[2], ['#8fb8ff', '#c9a6ff', '#ffd08a', '#ff9ec4'][i]]), i => showCluster(i), group, top); x.note('은하는 잘 보이게 키워서 그렸어요. 자리는 어림이에요.'); showCluster(group); }
    if (m === 3) { makeTour(); chips = x.roll(STOPS.map(s => [s[0]]), i => { bar.stop(); jump = { a: level, b: Math.log10(STOPS[i][1]), t: 0 }; jump.s = x.calm ? .01 : clamp(Math.abs(jump.b - jump.a) * .7, 1, 5); }, 0, top); const d = facts([['지금 화면의 너비', ''], ['빛으로 가로지르면', '']]); widthE = null; const dd = d.querySelectorAll('dd'); widthE = { set textContent(s) { dd[0].textContent = s; dd[1].textContent = s.includes('km') ? '11시간쯤' : s.replace(' 광년', ' 년'); } }; info.replaceChildren(d); const a = Math.log10(STOPS[0][1]), b = Math.log10(STOPS.at(-1)[1]); level = a; rest = 3.5; bar = x.slide({ min: a, max: b, value: a, label: '얼마나 멀리서 볼까', secs: 34, on: setLevel }); x.frameOn(1.04, .9, up(38)); }
    x.layout();
  }
  x.seg(['모양', '크기', '은하단', '점점 멀리'], show); x.cap.top.append(top); x.frameOn(1, .8, up(48));

  // 줄 세우기에서 은하를 콕 누르면 그 은하로
  let press; const down = e => { press = [e.clientX, e.clientY]; if (mode === 3 && bar) rest = Math.max(rest, 1); }, upE = e => { if (!press || mode !== 1 || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 10) return; const [w, h] = x.sizeNow(), v = new V3(); let best = -1, bd = 1; GALAXIES.forEach((g, i) => { const m = made.get(g[0]); if (!m?.g.visible) return; const p = v.copy(m.g.position), q = p.clone().add(new V3(m.R.value, 0, 0)); p.project(x.cam); q.project(x.cam); const r = Math.abs(q.x - p.x) * w / 2, d = Math.hypot((p.x + 1) * w / 2 - e.clientX, (1 - p.y) * h / 2 - e.clientY) / Math.max(r, 18); if (d < bd) { bd = d; best = i; } }); if (best >= 0 && best !== cur) { x.hush(); cur = best; chips.set(cur); tellSize(); move(); } };
  x.canvas.addEventListener('pointerdown', down); x.canvas.addEventListener('pointerup', upE);
  return {
    ready() { show(0); },
    end() { x.sky.visible = skyWas; x.canvas.removeEventListener('pointerdown', down); x.canvas.removeEventListener('pointerup', upE); junk.forEach(j => j.dispose()); },
    tick(d) {
      t += d; const H = x.sizeNow()[1], dpr = renderer.getPixelRatio(); pxU.value = H * dpr / 2 / Math.tan(x.cam.fov * RAD / 2); dprU.value = dpr; far.set(1, new V3(), mode === 3 ? smooth(4.6, 5.4, level) * (1 - smooth(6.5, 7.5, level)) : .8);
      if (mode === 0) { const g = build(GALAXIES[cur][0], true); if (!x.calm) g.g.rotation.y -= d * .035; if (here.on) { const a = 2.55 + g.g.rotation.y; here.at.set(Math.cos(a) * .52, .01, -Math.sin(a) * .52); pin.set(1, here.at, .8 + .5 * Math.sin(t * 4)); } }
      if (mode === 1) {
        if (run) { run.t += d; const k = smooth(0, run.s, run.t); L = mix(run.l0, run.l, k); const a = Math.exp(run.l0), b = Math.exp(run.l); C = Math.abs(run.l - run.l0) < .02 ? mix(run.c0, run.c, k) : mix(run.c0, run.c, (Math.exp(L) - a) / (b - a)); if (run.t >= run.s) run = null; }
        const k = 1 / Math.exp(L); let busy = false; GALAXIES.forEach(([id, , , D1], i) => { const r = D1 / 2 * k, w = (X[i] - C) * k, on = r > .004 && r < 60 && Math.abs(w) - r < 3.2; names[i].on = false; const key = id; if (on && !made.has(key)) { if (busy) return; busy = true; } const g = on ? build(key) : made.get(key); if (!g) return; g.g.visible = on; if (!on) return; g.g.position.set(w, 0, 0); g.g.rotation.set(tilt(i), 0, i % 2 ? .12 : -.1); g.set(r, i === cur ? 1 : .75); const m = names[i]; m.at.set(w, 0, 0); m.dy = 0; m.r = r * Math.max(.34, Math.sin(tilt(i)) * .8); m.on = Math.abs(w) < 1.5 && (i === cur || r > .13); m.e.style.fontSize = i === cur ? '18px' : ''; });
        // 우리은하를 늘 옆에 두고 견주기
        const k0 = GALAXIES[cur][3] / 1e5, r = 5e4 * k, X0 = (X[cur] - C) * k, wasMini = k0 > 2.5; ringO.visible = !wasMini && k0 > .35 && cur !== 5; refM.on = ringO.visible || wasMini; refM.r = 0;
        if (ringO.visible) { ringO.position.set(X0, 0, 0); ringO.scale.setScalar(r); refM.at.set(X0, r, 0); refM.dy = -13; refM.e.textContent = '우리은하 크기'; refM.dx = 0; const [w] = x.sizeNow(), px = pxU.value / renderer.getPixelRatio() / x.cam.position.length(), over = X0 * px + 50 - Math.min(w / 2, 1.1 * px); refM.dx = over > 0 ? -over : 0; }
        if (wasMini) { const g = build('milky'), y = .66; g.g.visible = true; g.g.position.set(-.7, y, 0); g.g.rotation.set(62 * RAD, 0, 0); g.set(Math.max(r, .014), 1); refM.at.set(-.7, y, 0); refM.dy = 0; refM.dx = 0; refM.r = Math.max(r, .014); refM.e.textContent = r < .03 ? '우리은하는 이 점!' : '우리은하'; names[5].on = false; }
      }
      if (mode === 2) { const c = cluster(group); if (!c.lani && !x.calm) { c.g.rotation.y += d * .03; const a = d * .03; for (const m of c.marks) m.at.applyAxisAngle(new V3(0, 1, 0), a); } }
      if (mode === 3) { if (jump) { jump.t += d; const v = mix(jump.a, jump.b, smooth(0, jump.s, jump.t)); bar.set(v); if (jump.t >= jump.s) { jump = null; rest = 0; } } else if (rest > 0) rest -= d; else bar.tick(d); tour.draw(level); pin.set(1, tour.home, smooth(3.6, 4.4, level) * (.8 + .4 * Math.sin(t * 4))); }
    } };
}
