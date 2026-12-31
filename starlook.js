// 항성마다 다른 모습. 겉면이 찍힌 별은 거의 없어서, 온도·나이·빠르기·먼지처럼 알려진 성격을 살려 그려요.
import { NOISE } from './shaders.js';

// 색 셋 [어두운 무늬, 바탕, 밝은 무늬], 이름표 점 색, 나머지는 기본값(BASE)과 다른 것만
const BASE = { cell: 6, lump: 0, spot: 0, hot: 0, band: 0, pole: 0, vor: 0, crack: 0, limb: .5, soft: 0, dust: 0, seed: 1, flat: 1, wide: 1, beat: 0, rays: 0 };
export const LOOK = {
  proxima: { c: [[.16, .008, .004], [.72, .1, .02], [1, .42, .18]], dot: '#e8482a', cell: 4.5, spot: .75, hot: .35, seed: 3 }, // 얼룩이 많고 자주 번쩍이는 작은 별
  alphacen: { c: [[.95, .58, .12], [1, .83, .4], [1, .97, .82]], dot: '#ffdf7a', cell: 11, seed: 9, mate: [.86, [[.7, .28, .04], [1, .58, .18], [1, .85, .5]]] },
  sirius: { c: [[.62, .76, 1], [.84, .92, 1], [1, 1, 1]], dot: '#dfeaff', cell: 13, limb: .72, seed: 15, rays: 1, mate: [.03, [[.8, .9, 1], [.9, .95, 1], [1, 1, 1]]] },
  altair: { c: [[.5, .62, .86], [.8, .87, 1], [1, 1, 1]], dot: '#c9dbff', cell: 9, pole: 1, flat: .8, seed: 21 }, // 빨리 돌아서 납작하고 배 둘레가 어두워요
  procyon: { c: [[.92, .82, .55], [1, .95, .78], [1, 1, .97]], dot: '#fff3cf', cell: 10, seed: 27 },
  vega: { c: [[.42, .55, 1], [.7, .82, 1], [1, 1, 1]], dot: '#b4ccff', cell: 7, limb: .3, seed: 33, env: [2, [.55, .62, .85], 2.9, .5] }, // 둘레에 먼지 원반
  spica: { c: [[.1, .26, 1], [.3, .54, 1], [.78, .9, 1]], dot: '#5f97ff', cell: 8, wide: 1.12, seed: 39, mate: [3.7, [[.2, .4, 1], [.45, .68, 1], [.88, .95, 1]]] }, // 짝별이 당겨서 달걀 모양
  pollux: { c: [[.72, .3, .05], [1, .6, .17], [1, .86, .48]], dot: '#ffb255', cell: 5.5, seed: 45 },
  capella: { c: [[.85, .56, .12], [1, .8, .34], [1, .96, .7]], dot: '#ffd766', cell: 6.5, band: .4, seed: 51, mate: [8.8, [[.9, .72, .3], [1, .9, .6], [1, .98, .86]]] },
  arcturus: { c: [[.55, .16, .02], [.98, .44, .07], [1, .74, .3]], dot: '#ff9440', cell: 4.2, band: .7, seed: 57 },
  aldebaran: { c: [[.42, .07, .015], [.94, .3, .06], [1, .62, .26]], dot: '#ff7436', cell: 3.6, spot: .45, vor: .35, seed: 63 },
  polaris: { c: [[.9, .7, .36], [1, .9, .6], [1, 1, .88]], dot: '#ffeeb0', cell: 5, beat: .035, seed: 69 },
  canopus: { c: [[.82, .84, .9], [.97, .97, .95], [1, 1, 1]], dot: '#f7f5ea', cell: 4.4, band: .3, limb: .62, seed: 75 },
  rigel: { c: [[.12, .32, .95], [.42, .68, 1], [.92, .97, 1]], dot: '#83b6ff', cell: 3.4, band: .5, vor: .25, seed: 81, env: [1, [.25, .45, 1], 2.4, .4] },
  deneb: { c: [[.55, .58, .92], [.82, .84, 1], [1, 1, 1]], dot: '#dcd9ff', cell: 2.8, hot: .3, seed: 87, env: [1, [.5, .45, .95], 2.6, .34] },
  mira: { c: [[.2, .02, .01], [.7, .15, .04], [1, .5, .2]], dot: '#d8512c', cell: 2.4, spot: .5, lump: .16, beat: .11, soft: .5, seed: 93, env: [3, [.5, .3, .28], 3.4, .8] }, // 숨 쉬듯 커졌다 작아지고 긴 꼬리가 있어요
  antares: { c: [[.42, .035, .012], [1, .22, .05], [1, .6, .28]], dot: '#ff5630', cell: 2.2, vor: .5, lump: .07, seed: 99, env: [1, [1, .3, .07], 2.7, .5], mate: [5.2, [[.3, .5, 1], [.55, .75, 1], [.9, .96, 1]]] },
  betelgeuse: { c: [[.34, .025, .004], [.98, .27, .03], [1, .72, .3]], dot: '#ff7a2c', cell: 1.35, vor: 1, hot: .8, lump: .13, dust: .85, seed: 105, env: [4, [.95, .34, .1], 2.5, .75] }, // 커다란 가스 방울 몇 개, 먼지에 가려 어두워진 자리
  uyscuti: { c: [[.26, .06, .025], [.72, .25, .1], [.98, .58, .3]], dot: '#c56a3e', cell: 2, band: .9, soft: 1, seed: 111, env: [1, [.62, .32, .16], 2.3, .7] },
  mucep: { c: [[.24, .002, .03], [.78, .03, .09], [1, .3, .26]], dot: '#e0243f', cell: 2.7, crack: .35, vor: .3, lump: .05, seed: 117, env: [5, [.85, .12, .16], 2.9, .6] }, // 석류석 빛깔
  vycma: { c: [[.3, .07, .008], [.9, .36, .06], [1, .82, .42]], dot: '#f0943a', cell: 1.8, spot: .55, hot: .5, lump: .24, seed: 123, env: [6, [.9, .5, .16], 3.4, .95] }, // 가스를 울퉁불퉁 뿜어요
  st218: { c: [[.07, .003, .001], [.42, .035, .008], [1, .4, .1]], dot: '#a3220f', cell: 2.3, crack: 1, lump: .1, soft: .35, seed: 129, env: [1, [.55, .08, .03], 2.5, .45] }, // 가장 차갑고 어두운 붉은빛
};

const VOR = `vec2 vor(vec3 x){ vec3 i=floor(x),f=fract(x); vec2 r=vec2(9.); for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){ vec3 g=vec3(a,b,c),q=i+g; vec3 o=vec3(h(q+2.3),h(q+17.1),h(q+31.7)); o=.5+.42*sin(time*.12+6.283*o); float d=length(g+o-f); if(d<r.x) r=vec2(d,r.x); else if(d<r.y) r.y=d; } return r; }`;
const SKIN = {
  vertexShader: `uniform float lump,time,seed; uniform vec3 form; varying vec3 vN,vP,vO; ${NOISE}
void main(){ vO=normalize(position); vec3 p=position*(1.+lump*(fbm(vO*1.7+seed+vec3(time*.03))-.5))*form; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*(normal/form)); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 c0,c1,c2; uniform float time,cell,dim,seed,spot,hot,band,pole,vor_,crack,limb,soft,dust; varying vec3 vN,vP,vO; ${NOISE} ${VOR}
void main(){
  vec3 q=vO; q.y*=1.+band*2.6; float tw=band*sin(vO.y*9.+seed)*.5; q.xz=mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*q.xz; vec3 p=q*cell+seed;
  float a=fbm(p+vec3(0.,time*.05,time*.04)), b=fbm(p*3.1+a*2.5-vec3(time*.06)), g=fbm(p*8.+b*2.), k=a*.56+b*.32+g*.12;
  if(vor_>0.){ vec2 v=vor(p*.9+b*.5); float e=smoothstep(0.,.42,v.y-v.x); k=mix(k,.27+.36*e*(1.15-v.x)+(b-.45)*.5+(g-.45)*.2,vor_); } // 끓어오르는 가스 방울과 그 사이의 어두운 골
  vec3 c=mix(mix(c0,c1,smoothstep(.3,.47,k)),c2,smoothstep(.48,.7,k));
  if(crack>0.){ float r=1.-abs(2.*n3(p*1.5+a*2.2)-1.), r2=1.-abs(2.*n3(p*4.1+b*2.)-1.); float s=pow(r,7.)*.9+pow(r2,9.)*.45; c=mix(c,mix(c0,c1,.35+a*.5)+c2*s*1.25,crack); } // 식은 껍질 사이로 비치는 불빛
  if(spot>0.){ float s=smoothstep(.56,.68,fbm(vO*cell*.62+seed*1.7+vec3(time*.012))); c=mix(c,c0*(.55+.5*g),s*spot); }
  if(hot>0.){ float s=smoothstep(.55,.74,fbm(vO*cell*.55-seed+vec3(0.,time*.02,0.))); c+=mix(c1,c2,.7)*s*hot*.75; }
  if(pole>0.) c*=mix(1.,.42+.72*pow(abs(vO.y),.8),pole);
  vec3 N=normalize(vN),V=normalize(cameraPosition-vP); float m=max(dot(N,V),0.);
  if(dust>0.){ float s=smoothstep(.1,.95,dot(vO,normalize(vec3(-.35,-.75,.55)))+(a-.45)*1.1); c*=mix(vec3(1.),vec3(.24,.17,.15),s*dust); }
  c*=mix(limb,1.08,pow(m,.55)); c+=c1*pow(1.-m,3.)*.6*(1.-soft); float al=mix(1.,smoothstep(0.,.3,m),soft);
  gl_FragColor=vec4(c*dim,al);
  #include <colorspace_fragment>
}` };
// 별 둘레: 1 가스 구름, 2 먼지 원반, 3 꼬리, 4 한쪽으로 뿜는 가스, 5 둥근 껍질, 6 울퉁불퉁한 덩어리와 활 모양
const AIR = { vertexShader: `varying vec2 q; uniform float size; void main(){ q=position.xy; vec4 p=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*size; gl_Position=projectionMatrix*p; }`, fragmentShader: `
varying vec2 q; uniform vec3 col; uniform float time,kind,k,o,seed; ${NOISE}
void main(){
  float l=length(q),r=l*k,a=0.; vec2 d=q/max(l,1e-4); if(l>1.) discard; float n=fbm(vec3(q*k*1.5,seed+time*.02)),f=fbm(vec3(q*k*4.+n*2.,seed*2.-time*.03)),e=max(r-1.,0.); vec3 c=col;
  if(kind<1.5) a=smoothstep(.34,.72,n*.6+f*.45)*exp(-e*1.5)*1.3;
  else if(kind<2.5){ vec2 u=vec2(q.x*.94+q.y*.34,(-q.x*.34+q.y*.94)*3.1)*k; float z=length(u); a=(smoothstep(1.7,2.1,z)*smoothstep(2.9,2.3,z)*(.55+.7*f)+.5*smoothstep(1.2,1.3,z)*smoothstep(1.55,1.4,z)); if(q.y*.94-q.x*.34>0.) a*=step(1.,r); }
  else if(kind<3.5){ float x=-q.x*.9+q.y*.45,y=q.x*.45+q.y*.9; float w=.13+max(x,0.)*.34; a=exp(-y*y/(w*w)*1.6)*smoothstep(-.1,.25,x)*smoothstep(1.,.35,x)*(.25+1.3*f)+exp(-e*3.)*.35; }
  else if(kind<4.5){ float g=max(dot(d,normalize(vec2(.55,.83))),0.),g2=max(dot(d,normalize(vec2(-.9,-.1))),0.); a=(pow(g,14.)*1.3*exp(-e*1.2)+pow(g2,22.)*.8*exp(-e*1.8))*(.3+1.4*f)+smoothstep(.36,.7,n)*exp(-e*2.2)*.8; }
  else if(kind<5.5) { float w=(n-.45)*1.5; a=exp(-pow((r-2.05-w)*3.4,2.))*.75*smoothstep(.3,.62,f+n*.3)+exp(-e*2.4)*.4*(.4+f); }
  else { float s=0.; for(int i=0;i<4;i++){ float t=float(i)*1.83+.7; vec2 m=vec2(cos(t),sin(t))*(.5+.22*float(i)); s+=exp(-pow((length(q*k-m)-(1.05+.32*float(i)))*7.,2.))*smoothstep(-.1,.9,dot(normalize(q*k-m),vec2(cos(t+.5),sin(t+.5)))); } a=(s*.42*smoothstep(.3,.6,f)+smoothstep(.44,.72,f)*exp(-e*.8)*1.1)*(.4+1.1*n); }
  a*=smoothstep(1.,.62,l)*(kind>1.5&&kind<2.5?1.:smoothstep(.96,1.06,r)+.25); gl_FragColor=vec4(c*(.75+.8*f),a*o);
  #include <colorspace_fragment>
}` };

export function makeLooks(T, S) {
  const V = c => new T.Vector3(...c), geo = new T.SphereGeometry(1, 128, 96);
  const GLOW = S.corona.fragmentShader.replace('uniform float time,k,o,size;', 'uniform float time,k,o,size; uniform vec3 g1,g2; uniform vec2 form; uniform float cut;').replace('r<.985', 'r<cut').replace('float r=length(w)*k/size;', 'w.xy/=form; float r=length(w)*k/size;').replace('f*=1.-smoothstep(', 'f*=smoothstep(min(cut,.98)-.01,1.,r); f*=1.-smoothstep(').replace('vec3(1.,.3,.07)*p', 'g1*p').replace('A=max(C.r,.0001)', 'A=max(max(C.r,max(C.g,C.b)),.0001)').replace('mix(vec3(1.,.32,.06),vec3(1.,.72,.36),', 'mix(g1,g2,');
  const skin = (c, o) => new T.ShaderMaterial({ ...SKIN, transparent: o.soft > 0, depthWrite: !o.soft, uniforms: { time: { value: 0 }, dim: { value: 1 }, c0: { value: V(c[0]) }, c1: { value: V(c[1]) }, c2: { value: V(c[2]) }, form: { value: new T.Vector3(o.wide, o.flat, 1) }, vor_: { value: o.vor }, ...Object.fromEntries(['cell', 'lump', 'spot', 'hot', 'band', 'pole', 'crack', 'limb', 'soft', 'dust', 'seed'].map(k => [k, { value: o[k] }])) } });
  const halo = (c, u, f = [1, 1], cut = .985) => new T.ShaderMaterial({ ...S.corona, fragmentShader: GLOW, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...u, g1: { value: V(c[1]) }, g2: { value: V(c[2]) }, form: { value: new T.Vector2(...f) }, cut: { value: cut } } });
  /** star() 로 만든 별에 옷을 입혀요. 돌려주는 것: 둘레 구름(air), 짝별(mate) */
  return (o, id) => {
    const L = LOOK[id]; if (!L) return {}; const P = { ...BASE, ...L }, out = { beat: P.beat, seed: P.seed };
    o.mesh.geometry.dispose(); o.mesh.geometry = geo; o.mesh.material.dispose(); o.mesh.material = skin(L.c, P); const u = o.glow.material.uniforms; o.glow.material.dispose(); o.glow.material = halo(L.c, u, [P.wide, P.flat], P.soft ? .8 : .985);
    if (L.env) { const [kind, col, k, a] = L.env, m = out.air = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ ...AIR, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { col: { value: V(col) }, kind: { value: kind }, k: { value: k }, o: { value: a }, seed: { value: P.seed }, time: { value: 0 }, size: { value: 1 } } })); m.frustumCulled = false; m.renderOrder = 1; o.g.add(m); out.k = k; out.a = a; }
    if (L.mate) { const m = out.mate = new T.Mesh(geo, skin(L.mate[1], { ...BASE, seed: P.seed + 5, cell: 7 })), h = out.mateGlow = new T.Mesh(new T.PlaneGeometry(2, 2), halo(L.mate[1], { o: { value: .45 }, time: { value: 0 }, k: { value: 3.2 }, size: { value: 1 } })); h.frustumCulled = false; o.g.add(m, h); out.mateR = L.mate[0]; }
    return out;
  };
}
export const lookSkin = SKIN, lookAir = AIR;
