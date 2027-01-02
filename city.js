// 소행성 떨어뜨리기의 도시와 바닷가: 건물은 몇 조각으로 나뉘어 있어서 바람이나 파도가 닿으면 기울고 부서져요.
// 길이는 모두 미터로 정하고 S(1m 가 화면에서 몇인지)를 곱해서 그려요.
import { NOISE } from './shaders.js';

const PX = 134, PZ = 104, N = 128, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const h1 = (a, b, c = 0) => { let n = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263) ^ Math.imul(c + 31, 2147483647); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const wrap = i => ((i % N) + N) % N;
// 동네 종류: 0 낮은 집, 1 아파트, 2 빌딩, 3 공원
const kindOf = (i, j, coast) => { const a = wrap(i), b = wrap(j), u = a > N / 2 ? a - N : a, v = b > N / 2 ? b - N : b, k = h1(a, b, 1), mid = Math.exp(-(u * u + v * v) / 30) + .75 * Math.exp(-((u - 9) ** 2 + (v + 7) ** 2) / 14) + .6 * Math.exp(-((u + 11) ** 2 + (v - 8) ** 2) / 18); if (coast && (j === 9 || j === 10 || j === 12)) return k < .1 ? 3 : k < .62 ? 2 : 1; return k < .055 ? 3 : k < .1 + mid * .95 ? 2 : k < .56 ? 1 : 0; };

/* ---------- 도로·잔디·자동차가 그려진 바닥 (땅 셰이더에 끼워 넣어요) ---------- */
export const CITYGROUND = `uniform float S,turn,car; uniform sampler2D plan;
  float ch(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  vec3 cityG(vec2 w){ float cs=cos(turn),sn=sin(turn); vec2 m=mat2(cs,sn,-sn,cs)*w/S,P=vec2(${PX}.,${PZ}.),id=floor(m/P+.5),f=m-id*P; float px=max(fwidth(m.x),fwidth(m.y)); px=min(px,60.);
    vec2 ln=id+step(0.,f),hw=mix(vec2(7.),vec2(15.),step(abs(mod(ln,4.)),vec2(.5))),e=P*.5-abs(f); float kind=floor(texture2D(plan,(mod(id,${N}.)+.5)/${N}.).r*255.+.5);
    vec2 q=e-hw; float road=1.-smoothstep(-px*.5,px*.5+.01,min(q.x,q.y)),walk=1.-smoothstep(3.5-px*.5,3.5+px*.5,min(q.x,q.y)); float n=ch(floor(m*.5)),k=ch(id);
    vec3 lot=kind>2.5?mix(vec3(.07,.15,.035),vec3(.12,.21,.06),n):kind>1.5?vec3(.22,.215,.21)*(.9+.2*step(.5,fract(m.x*.08))*step(.5,fract(m.y*.08))):kind>.5?mix(vec3(.1,.17,.06),vec3(.2,.2,.2),step(.45,fract((f.y+52.)/26.))):mix(vec3(.15,.145,.135),vec3(.2,.185,.16),k);
    if(kind>2.5){ float t=abs(length(f*vec2(.8,1.))-26.); lot=mix(vec3(.38,.33,.24),lot,smoothstep(1.5,3.+px,t)); lot=mix(vec3(.05,.17,.2),lot,smoothstep(9.,11.+px,length((f-vec2(8.,-3.))*vec2(.6,1.)))); }
    vec3 c=mix(lot,vec3(.27,.265,.255),walk); c=mix(c,vec3(.2,.2,.19),smoothstep(6.,24.,px)*.7); vec3 as=vec3(.075,.077,.083)*(.9+.2*n); float fade=smoothstep(3.,.6,px);
    bool vx=q.x<q.y; float across=vx?e.x:e.y,along=vx?m.y:m.x,half_=vx?hw.x:hw.y,side=vx?sign(f.x):sign(f.y),other=vx?q.y:q.x; // 차선, 횡단보도
    if(road>.01&&fade>.01){ float y=(1.-smoothstep(.25,.45+px*.5,abs(across-.1))); as=mix(as,vec3(.75,.52,.08),y*fade*step(0.,other)); for(float i=1.;i<4.;i++){ if(i*3.6<half_-1.) as=mix(as,vec3(.72),(1.-smoothstep(.1,.25+px*.5,abs(across-i*3.6)))*step(.5,fract(along/9.))*fade*step(3.,other)*.8); }
      as=mix(as,vec3(.8),step(.5,fract(across/1.6))*step(1.5,other)*step(other,6.)*fade*.85*smoothstep(1.4,.5,px)); }
    for(float i=0.;i<4.;i++){ float o=1.9+i*3.6; if(o>half_-1.2) break; float dr=abs(across-o),s=along+side*(vx?-1.:1.)*car*(9.+i*2.),cell=floor(s/17.),g=ch(vec2(cell+i*31.,(vx?ln.x:ln.y)*7.+side*3.+(vx?.5:0.))),l=abs(fract(s/17.)*17.-8.5); if(g>.52){ float a=(1.-smoothstep(.95,1.05+px*.5,dr))*(1.-smoothstep(g>.94?5.5:2.25,(g>.94?5.5:2.25)+.1+px*.5,l)); vec3 cc=g>.94?vec3(.05,.3,.12):g>.85?vec3(.6,.05,.03):g>.75?vec3(.02,.025,.03):g>.66?vec3(.05,.12,.35):vec3(.78); cc*=mix(1.,.35,step(.3,l)*step(l,1.2)*fade); as=mix(as,cc,a*(1.-walk*0.)*smoothstep(7.,2.,px)); } }
    return mix(c,as,road); }`;
/* ---------- 건물 그림자: 해 쪽에서 본 깊이 그림을 한 장 만들어 땅·건물·물이 함께 써요 ---------- */
export const SHADOW = `uniform sampler2D sdep; uniform mat4 smat; float shade(vec3 P,float b){ vec3 q=(smat*vec4(P,1.)).xyz*.5+.5; vec2 a=abs(q.xy-.5); if(max(a.x,a.y)>.495||q.z>1.) return 1.; float s=0.; vec2 t=vec2(1./2048.); s+=step(q.z-b,texture2D(sdep,q.xy+t*vec2(-.6,-.3)).r); s+=step(q.z-b,texture2D(sdep,q.xy+t*vec2(.6,-.6)).r); s+=step(q.z-b,texture2D(sdep,q.xy+t*vec2(-.3,.7)).r); s+=step(q.z-b,texture2D(sdep,q.xy+t*vec2(.7,.5)).r); return mix(s*.25,1.,smoothstep(.42,.495,max(a.x,a.y))); }`;

/* ---------- 바닷가의 땅 높이와 물 높이 (그림과 배가 같은 식을 써요) ---------- */
const SH = 6;
const COAST = `uniform float q,A,V,Lm,Tr; ${NOISE}
  float inl(vec2 p){ return p.y-(${SH}.+.22*sin(p.x*.55+.6)+.1*sin(p.x*1.7)); }
  float land(vec2 p){ float d=inl(p); return d<0.?-.035-.95*(1.-exp(d*.3))+.0:mix(-.035,.075,smoothstep(0.,.95,d))+.004*max(d-1.,0.); }
  float eta(vec2 p){ float r=length(p),d=inl(p),w=r-V*q,on=smoothstep(.15,1.3,q),sea=smoothstep(-5.,-.3,d); float near=mix(.5,1.,sea)/(1.+.03*max(r-9.,0.)),in_=d>0.?clamp(1.-d/Lm,0.,1.):1.; float fw=mix(.5,.15,sea),c=w>0.?exp(-w*w/(fw*fw)):exp(-w*w/2.6);
    float e=A*on*near*in_*(c+.42*exp(-pow((w+4.4)/.75,2.))); float back=1.-smoothstep(Tr,Tr+5.,q); e=max(e,A*.62*in_*in_*smoothstep(0.,-.7,w)*back*smoothstep(-3.,-.2,d)*on); e-=min(.09,A*.25)*smoothstep(5.,1.2,w)*smoothstep(.1,.8,w)*smoothstep(-2.6,0.,d)*on; return e; }
  float water(vec2 p){ float d=inl(p); return mix(0.,land(p)-.03,smoothstep(0.,.7,d))+eta(p); }`;
const inl = (x, z) => z - (SH + .22 * Math.sin(x * .55 + .6) + .1 * Math.sin(x * 1.7));
const land = (x, z) => { const d = inl(x, z); return d < 0 ? -.035 - .95 * (1 - Math.exp(d * .3)) : -.035 + .11 * sm(0, .95, d) + .004 * Math.max(d - 1, 0); };

/* 파도 높이(m). 뷔네만 등(2010)의 식: 물웅덩이 지름 D, 바다 깊이 200m, 바닷가에서 5km 앞 */
export function waveHigh(L, iron) { const v = L >= 200 ? 20000 : L < 10 ? 3000 : L < 40 ? 7000 : 11000, D = 1.365 * Math.cbrt((iron ? 7800 : 3000) / 1000) * L ** .78 * v ** .44 * 9.8 ** -.22; return Math.min(.14 * D, 200) * Math.min(1, D / 10000); }

const VERT = wave => `attribute vec4 iA,iB,iC; attribute vec3 iCol; uniform float S,q,V,R1,R2,rim,wob,turn; ${wave ? COAST.replace('uniform float q,A,V,Lm,Tr;', 'uniform float A,Lm,Tr;') : 'uniform float time;'}
  varying vec3 P,nW,nL,col; varying vec2 uv_; varying vec4 inf; varying float hit,wet;
  mat3 rotAx(vec3 a,float t){ float c=cos(t),s=sin(t),o=1.-c; return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c); }
  float hs(float x){ return fract(sin(x*91.17)*4375.85); }
  void place(out vec3 W,out mat3 M){ vec2 c=iA.xy; float r=length(c),seed=iC.y,cs=hs(seed*7.+iB.w*.13),yaw=iA.z; vec3 o=vec3(c.x,0.,c.y)/max(r,.001); mat3 Y=mat3(cos(yaw),0.,-sin(yaw),0.,1.,0.,sin(yaw),0.,cos(yaw)); vec3 l=vec3(position.x*iB.x,(position.y+.5)*iB.y+iB.w,position.z*iB.z); float base=0.,t=q-r/V,fall=0.,gone=1.; wet=0.;
    ${wave ? `float d=inl(c),pk=A*clamp(1.-d/Lm,0.,1.),dm=pk/S,thr=mix(5.,24.,seed)+iC.x*.1; base=land(c); fall=step(thr,dm); wet=pk*step(0.,t); t-=.12*seed;` : `float edge=R2*(.78+.44*seed); fall=step(r,edge)*step(seed*.93,.9); gone=r<R1?1.-smoothstep(0.,.12,t):1.; base=rim*pow(max(r,R1*.8)/max(R1,.01),-3.4)*step(.001,rim);`}
    hit=t; M=Y; t=max(t,0.)*fall; vec3 k=Y*l;
    if(t>0.){ float topple=step(.5,hs(seed*3.3)); ${wave ? 'topple=step(.3,hs(seed*3.3));' : ''} float jt=(cs-.5); vec3 dir=normalize(o+vec3(jt*.5,0.,(hs(cs+.3)-.5)*.5)),ax=normalize(cross(vec3(0.,1.,0.),dir)); vec3 mid=vec3(0.,iB.w+iB.y*.5,0.),loc=k-mid;
      if(topple>.5){ float th=min(1.5,.28*t+.85*t*t),lag=smoothstep(.55,1.5,th); mat3 T=rotAx(ax,th); mat3 J=rotAx(normalize(vec3(jt,.6,cs)),lag*jt*1.3); vec3 m2=T*mid; m2.y=max(m2.y,min(iB.x,iB.z)*.36*smoothstep(.4,1.5,th)); m2+=dir*mid.y*.12*lag*cs; M=J*T*Y; k=m2+J*T*loc; }
      else { float fl=max(0.,t-.05-.25*(1.-iB.w/max(iC.x,1.))),y=max(iB.y*.18+iB.w*.1,mid.y-26.*fl*fl*(1.+iC.x*.012)),dn=1.-clamp((y-iB.w*.1)/max(mid.y,1.),0.,1.); mat3 J=rotAx(normalize(vec3(jt,.25,cs-.4)),dn*(jt*1.1)); vec3 sq=vec3(1.+.25*dn,1.-.5*dn,1.+.25*dn); M=J*Y; k=vec3(0.,y,0.)+dir*dn*(6.+iB.w*.35)*cs+J*(loc*sq); }
      ${wave ? `float go=pk*(1.+2.2*cs)*(1.-exp(-t*.7)); c+=dir.xz*go; float lv=water(c)-land(c); base=land(c); if(cs>.45) base+=max(0.,lv*.8-iB.y*S*.3)*smoothstep(.3,1.2,t);` : 'c+=dir.xz*S*9.*(1.-exp(-t*2.))*cs*min(3.,1.+R1);'} }
    W=vec3(c.x,base,c.y)+k*S*gone; if(gone<.02) W=vec3(0.,-50.,0.); }`;

/* ---------- 도시 짓기 ---------- */
export function makeCity(T, { renderer, sun, fog, coast = false }) {
  const empty = new T.DataTexture(new Uint8Array(N * N * 4), N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) empty.image.data.set([kindOf(i, j, coast), 0, 0, 255], (j * N + i) * 4); empty.needsUpdate = true;
  const RTs = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const eye = new T.OrthographicCamera(-7, 7, 7, -7, 1, 60), smat = { value: new T.Matrix4() };
  const U = { S: { value: .006 }, turn: { value: coast ? 0 : .31 }, car: { value: 0 }, plan: { value: empty }, sdep: { value: RTs.depthTexture }, smat, sun: { value: sun }, fog, dim: { value: 1 }, q: { value: -1 }, V: { value: 4.6 }, R1: { value: 0 }, R2: { value: 0 }, rim: { value: 0 }, glass: { value: 0 }, A: { value: 0 }, Lm: { value: 1 }, Tr: { value: 8 }, time: { value: 0 } };
  const box = new T.BoxGeometry(1, 1, 1), mat = new T.ShaderMaterial({ uniforms: U, vertexShader: `${VERT(coast)} void main(){ vec3 W; mat3 M; place(W,M); P=W; nL=normal; nW=M*normal; col=iCol; inf=vec4(iA.w,iB.w+(position.y+.5)*iB.y,iC.x,iC.y); hit=mix(-1.,hit,1.); bool sx=abs(normal.x)>.5; uv_=vec2(sx?(position.z+.5)*iB.z:(position.x+.5)*iB.x,sx?iB.z:iB.x); if(abs(normal.y)>.5) uv_=vec2(iC.z,normal.y); gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,
    fragmentShader: `varying vec3 P,nW,nL,col; varying vec2 uv_; varying vec4 inf; varying float hit,wet; uniform vec3 sun,fog; uniform float dim,glass,S; ${SHADOW}
    float ch(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){ vec3 n=normalize(nW),e=cameraPosition-P; float d=length(e); vec3 v=e/d; float kind=inf.x,y=inf.y,H=inf.z,seed=inf.w; vec3 c=col; float gl=0.;
      if(abs(nL.y)>.5){ c=uv_.x>.5?(kind<.5&&seed>.45?vec3(.07,.25,.15):kind>1.5?vec3(.16,.165,.175)*(.7+.9*fract(seed*23.)):vec3(.2,.195,.185)*(.8+.5*fract(seed*31.))):vec3(.27,.25,.22); }
      else { float u=uv_.x,w=uv_.y,fl=y/3.3,cw=kind>1.5?3.:kind>.5?4.4:3.6,cu=u/cw,px=max(fwidth(fl),fwidth(cu)),det=smoothstep(.5,.16,px); vec2 id=floor(vec2(cu,fl)),f=vec2(fract(cu),fract(fl)); float m,avg;
        if(kind>1.5){ if(seed>.42){ m=step(.06,f.x)*step(.09,f.y); avg=.86; } else { m=step(.3,f.y)*step(.1,f.x); avg=.62; } }
        else if(kind>.5){ if(w<20.){ m=0.; avg=0.; float st=step(abs(u/w-.5),.16); c=mix(c,mix(vec3(.1,.22,.42),vec3(.5,.2,.1),step(.5,fract(seed*7.))),st*.8*step(H*.25,y)); } else { m=step(.1,f.x)*step(f.x,.9)*step(.28,f.y)*step(f.y,.86); avg=.46; c*=mix(1.,.82,step(.5,fract(cu*.25))); } }
        else { m=step(.25,f.x)*step(f.x,.75)*step(.3,f.y)*step(f.y,.78); avg=.24; }
        if(y<4.&&kind>.5){ m=step(.05,f.x); avg=.9; } float broke=glass*step(0.,hit)*step(ch(id+seed*17.),.55); gl=mix(avg,m,det)*(1.-.0*broke);
        vec3 r=reflect(-v,n); vec3 sky=mix(vec3(.62,.74,.86),vec3(.16,.36,.68),clamp(r.y*1.3,0.,1.)); if(r.y<0.) sky=vec3(.2,.21,.2); vec3 g=mix(kind>1.5?mix(vec3(.03,.075,.11),vec3(.05,.1,.1),step(.7,seed)):vec3(.03,.045,.06),sky,.16+.55*pow(1.-max(dot(n,v),0.),3.)+(kind>1.5?.16:0.)); g*=.75+.5*mix(.5,ch(id+seed*9.),det); g=mix(g,vec3(.012),broke*det); float sp=pow(max(dot(r,sun),0.),60.); g+=vec3(1.,.9,.7)*sp*.9; g+=vec3(.9,.97,1.)*glass*exp(-max(hit,0.)*1.9)*step(0.,hit)*step(.72,ch(id+floor(hit*14.)))*1.6;
        c=mix(c,g/1.6,gl); c*=mix(.62,1.,smoothstep(0.,16.,y)); }
      float L=max(dot(n,sun),0.),sh=L>0.?shade(P+n*.006,.0009):0.; float dusty=smoothstep(.1,1.4,hit)*(wet>0.?0.:1.)*(1.-glass); c=mix(c,vec3(.3,.265,.22),dusty*.45); if(wet>0.) c=mix(c,c*vec3(.42,.36,.28),step(0.,hit)*smoothstep(wet*1.02+.02,wet*.9,y*S));
      c*=vec3(1.9,1.78,1.58)*L*sh+vec3(.34,.41,.52)*(.6+.4*n.y); c*=dim; c=mix(c,fog*dim,smoothstep(12.,58.,d)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
  const dark = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: `${VERT(coast)} void main(){ vec3 W; mat3 M; place(W,M); P=W; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
  const mesh = new T.Mesh(new T.BufferGeometry(), mat), twin = new T.Mesh(mesh.geometry, dark), dusk = new T.Scene(); mesh.frustumCulled = twin.frustumCulled = false; dusk.add(twin);
  const made = new Map(); let trees = [];
  /* s: 1m 의 크기, tall: 건물 키 제한(화면 길이) */
  function build(s, tall = 1.25) {
    U.S.value = s; const key = s.toFixed(5) + tall; if (!made.has(key)) {
      const A = [], B = [], C = [], K = [], tr = [], far = s < .0022, mid = s < .004, reach = coast ? 10 : 15, cs = Math.cos(U.turn.value), sn = Math.sin(U.turn.value), nx = Math.ceil(reach * 1.3 / (PX * s)), nz = Math.ceil((coast ? 17 : reach * 1.3) / (PZ * s));
      const add = (kind, mx, mz, w, h, d, yaw, id, pal) => { h = Math.min(h, tall / s); const x = (mx * cs + mz * sn) * s, z = (-mx * sn + mz * cs) * s, r = Math.hypot(x, z); if (coast ? Math.abs(x) > 10 || inl(x, z) < 1.12 || z > 17 : r > reach * (.9 + .1 * h1(id, 3))) return; const seed = h1(id, 11, 5), n = far || r > 7 ? 1 : Math.min(mid ? 3 : 5, Math.max(1, Math.round(h / 20))), tap = kind === 2 && h > 105; for (let i = 0; i < n; i++) { const k = tap ? 1 - .36 * Math.floor(i / n * 3) / 2 : 1; A.push(x, z, yaw - U.turn.value * 0 + U.turn.value, kind); B.push(w * k, h / n, d * k, h * i / n); C.push(h, seed, +(i === n - 1 || tap), 0); K.push(...pal); } if (r < 8 && h > 14) { A.push(x, z, yaw + U.turn.value, 0); B.push(w * .34, 4.5, Math.min(d * .5, 12), h); C.push(h + 4, seed, 1, 0); K.push(.42, .41, .39); } };
      const WH = [[.62, .6, .56], [.66, .62, .54], [.55, .56, .57], [.6, .55, .5]], LO = [[.42, .2, .13], [.5, .43, .34], [.58, .55, .5], [.33, .2, .15], [.45, .4, .36]], OF = [[.42, .43, .45], [.34, .36, .4], [.5, .47, .42], [.28, .31, .35]];
      for (let j = coast ? 0 : -nz; j <= nz; j++) for (let i = -nx; i <= nx; i++) {
        const X = (i * PX * cs + j * PZ * sn) * s, Z = (-i * PX * sn + j * PZ * cs) * s; if (!coast && Math.hypot(X, Z) > reach + .3) continue;
        const k = kindOf(i, j, coast), wide = n => Math.abs(n % 4) < .5 ? 19 : 11, x0 = -PX / 2 + wide(i), x1 = PX / 2 - wide(i + 1), z0 = -PZ / 2 + wide(j), z1 = PZ / 2 - wide(j + 1), w = x1 - x0, d = z1 - z0, bx = i * PX, bz = j * PZ, id0 = (i + 4000) * 9001 + (j + 4000) * 17, H = n => h1(id0, n, 2);
        if (k === 2) { const a = far ? 1 : 2, b = far ? 2 : 2, top = coast ? .5 : Math.exp(-(i * i + j * j) / 26); for (let p = 0; p < a; p++) for (let t = 0; t < b; t++) { const n = p * 2 + t, hh = 45 + 75 * H(n) + (H(n + 9) > .5 ? 130 * top + 50 * H(n + 5) : 0); add(2, bx + x0 + w * (p + .5) / a, bz + z0 + d * (t + .5) / b, w / a * (.66 + .2 * H(n + 20)), hh, d / b * (.66 + .2 * H(n + 30)), 0, id0 + n, OF[n + i & 3]); } }
        else if (k === 1) { const rows = far ? 2 : 3, hh = 42 + Math.floor(H(1) * 4) * 11, pal = WH[i + j & 3]; for (let p = 0; p < rows; p++) add(1, bx + (x0 + x1) / 2 + (H(p + 3) - .5) * 8, bz + z0 + d * (p + .5) / rows, w * (.66 + .2 * H(p + 40)), hh + (p & 1) * 6, 13, 0, id0 + p, pal); if (!far) for (let t = 0; t < 5; t++) tr.push([bx + x0 + w * H(t + 60), bz + z0 + d * ((t % 2 + 1) / 3)]); }
        else if (k === 0) { const a = far ? 2 : mid ? 3 : 4, b = far ? 1 : mid ? 2 : 3; const out = Math.hypot(X, Z) > 8; for (let p = 0; p < a; p++) for (let t = 0; t < b; t++) { const n = p * 4 + t; if (out && n & 1) continue; if (H(n + 70) < .06) continue; add(0, bx + x0 + w * (p + .5) / a, bz + z0 + d * (t + .5) / b, w / a * (.68 + .2 * H(n)), 8 + Math.floor(H(n + 50) * 5) * 3.3, d / b * (.68 + .2 * H(n + 20)), 0, id0 + n, LO[(H(n + 90) * 5) | 0]); } }
        else for (let t = 0; t < (far ? 3 : 26); t++) tr.push([bx + x0 + w * H(t + 100), bz + z0 + d * H(t + 140)]);
      }
      const g = new T.InstancedBufferGeometry(); g.index = box.index; g.setAttribute('position', box.attributes.position); g.setAttribute('normal', box.attributes.normal); [['iA', A, 4], ['iB', B, 4], ['iC', C, 4], ['iCol', K, 3]].forEach(([k, a, n]) => g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(a), n))); g.instanceCount = A.length / 4;
      made.set(key, { g, tr: tr.map(([a, b]) => [(a * cs + b * sn) * s, (-a * sn + b * cs) * s]).filter(([a, b]) => coast ? Math.abs(a) < 9 && inl(a, b) > 1.1 && b < 15 : Math.hypot(a, b) < reach) });
    } const m = made.get(key); mesh.geometry = twin.geometry = m.g; trees = m.tr; aimSun(); dirty = true; return trees; }
  let dirty = true; const mid = new T.Vector3(0, 0, coast ? 9.5 : 0);
  function aimSun() { eye.position.copy(sun).multiplyScalar(30).add(mid); eye.lookAt(mid); const r = coast ? 7.5 : 6.5; Object.assign(eye, { left: -r, right: r, top: r, bottom: -r }); eye.updateProjectionMatrix(); eye.updateMatrixWorld(); smat.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); }
  // 건물이 움직일 때만 그림자를 다시 그려요
  function shadows(moving) { if (!moving && !dirty) return; dirty = false; const old = renderer.getRenderTarget(); renderer.setRenderTarget(RTs); renderer.clear(); renderer.render(dusk, eye); renderer.setRenderTarget(old); }
  return { mesh, U, build, shadows, redo() { dirty = true; }, get trees() { return trees; }, count: () => mesh.geometry.instanceCount, end() { made.forEach(m => m.g.dispose()); dark.dispose(); RTs.depthTexture.dispose(); RTs.dispose(); empty.dispose(); } };
}

/* ---------- 바닷가: 모래밭, 바다, 파도, 배, 파라솔 ---------- */
export function makeShore(T, Y, { renderer, sun, fog, time }) {
  const S = .0065, g = new T.Group(), city = makeCity(T, { renderer, sun, fog, coast: true }), CU = city.U; CU.V.value = 2.3; CU.time = time; g.add(city.mesh);
  const swell = Y.ocean(time, 0), sea = swell.userData.u.tex; swell.geometry.dispose(); swell.material.dispose();
  const grid = (xs, zs) => { const p = [], ix = [], w = xs.length; zs.forEach((z, j) => xs.forEach((x, i) => { p.push(x, 0, z); if (i < w - 1 && j < zs.length - 1) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } })); const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setIndex(ix); return o; };
  const line = (a, b, n, lo, hi) => { const o = []; for (let i = 14; i > 0; i--) o.push(a - (a - lo) * (i / 14) ** 2.4); for (let i = 0; i <= n; i++) o.push(a + (b - a) * i / n); for (let i = 1; i <= 14; i++) o.push(b + (hi - b) * (i / 14) ** 2.4); return o; };
  const GU = { ...CU, sea }, LIGHT = 'vec3(1.9,1.78,1.58)*L*sh+vec3(.3,.37,.48)*(.55+.45*N.y)';
  const earth = new T.Mesh(grid(line(-9, 9, 90, -150, 150), line(3, 16, 120, -150, 150)), new T.ShaderMaterial({ uniforms: GU, vertexShader: `varying vec3 P; ${COAST} void main(){ P=vec3(position.x,land(position.xz),position.z); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`, fragmentShader: `varying vec3 P; uniform vec3 sun,fog; uniform float dim; ${COAST} ${CITYGROUND} ${SHADOW}
    void main(){ vec2 p=P.xz; float d=inl(p),dd=length(cameraPosition-P),n=n3(vec3(p*7.,1.)),f=n3(vec3(p*60.,2.)); vec2 gr=vec2(land(p+vec2(.03,0.))-P.y,land(p+vec2(0.,.03))-P.y)/.03; gr+=(vec2(n3(vec3(p*26.+vec2(.3,0.),3.)),n3(vec3(p*26.+vec2(0.,.3),3.)))-n3(vec3(p*26.,3.)))*.3*smoothstep(1.,.7,d)*smoothstep(20.,6.,dd); vec3 N=normalize(vec3(-gr.x,1.,-gr.y)); float L=max(dot(N,sun),0.);
      vec3 sand=mix(vec3(.58,.47,.31),vec3(.7,.59,.42),n)*(.86+.28*f); float pas=step(0.,V*q-length(p))*step(0.,q),in_=A*clamp(1.-d/Lm,0.,1.); float wet=max(smoothstep(.3,.02,d+.1*n),pas*smoothstep(.0,.03,in_)*(.75)); vec3 c=cityG(p); float pv=smoothstep(.88,.9,d); vec3 prom=mix(vec3(.4,.37,.33),vec3(.5,.46,.4),step(.5,fract(p.x*9.))); float rd=smoothstep(.97,.975,d)*(1.-smoothstep(1.1,1.105,d)); prom=mix(prom,vec3(.075,.077,.083),rd); prom=mix(prom,vec3(.75),step(abs(d-1.037),.0035)*step(.5,fract(p.x*7.))); c=mix(prom,c,smoothstep(1.115,1.12,d)); c=mix(sand,c,pv); c=mix(c,c*vec3(.5,.43,.35)+vec3(.035,.026,.014),wet*(pv>.5?pas:1.)); c=mix(c,vec3(.2,.155,.1)*(.7+.6*n),pas*smoothstep(.02,.16,in_)*smoothstep(.35,.62,fbm(vec3(p*1.9,4.)))*.8);
      float sh=shade(P+vec3(0.,.004,0.),.0009); c*=${LIGHT}; c*=dim; c=mix(c,fog*dim,smoothstep(16.,120.,dd)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); earth.frustumCulled = false; g.add(earth);
  const WU = { ...CU, sea, time, burn: { value: 0 } }, wave = new T.Mesh(grid(line(-9, 9, 190, -150, 150), line(-5, 16, 330, -150, 22)), new T.ShaderMaterial({ transparent: true, uniforms: WU, vertexShader: `varying vec3 P; ${COAST} void main(){ P=vec3(position.x,water(position.xz),position.z); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`, fragmentShader: `varying vec3 P; uniform vec3 sun,fog; uniform float dim,time,burn; uniform sampler2D sea; ${COAST} ${SHADOW}
    void main(){ vec2 p=P.xz; float d=inl(p),h=water(p),dep=h-land(p); if(d>0.&&dep<.003) discard; vec3 e=cameraPosition-P; float dd=length(e),s=.025; vec3 v=e/dd; vec2 gr=vec2(water(p+vec2(s,0.))-h,water(p+vec2(0.,s))-h)/s;
      vec3 w0=texture2D(sea,p*.11+vec2(time*.006,-time*.01)).rgb,w1=texture2D(sea,mat2(.8,-.6,.6,.8)*p*.37+vec2(-time*.014,time*.012)).rgb,w2=texture2D(sea,mat2(.3,.95,-.95,.3)*p*1.2+vec2(time*.03,time*.02)).rgb; float k=smoothstep(60.,3.,dd),a=w0.r*.5+w1.r*.32+w2.r*.18; vec2 sl=((w0.gb-.5)*.3+(w1.gb-.5)*.3+(w2.gb-.5)*.3)*(.3+.7*k);
      vec3 N=normalize(vec3(-gr.x+sl.x,1.,-gr.y+sl.y)); float F=.03+.97*pow(1.-max(dot(N,v),0.),5.); vec3 r=reflect(-v,N); r.y=abs(r.y); vec3 sky=mix(vec3(.72,.84,.94),vec3(.16,.4,.76),pow(r.y,.5)); float up=eta(p),hi=A>.001?clamp(up/max(A,.12),0.,1.):0.;
      vec3 c=mix(vec3(.16,.5,.48),vec3(.01,.14,.22),smoothstep(.0,.55,dep)); c=mix(c,vec3(.03,.32,.36),hi*.75*smoothstep(.1,.5,length(gr))); float mud=smoothstep(.15,1.6,d)*.85; c=mix(c,vec3(.17,.135,.085),mud); c*=.55+.65*max(dot(N,sun),0.)*shade(P+vec3(0.,.01,0.),.001); c=mix(c,sky,F*(1.-.5*mud)*.9); c+=vec3(1.,.93,.78)*pow(max(dot(N,normalize(sun+v)),0.),240.)*1.3;
      float w=length(p)-V*q,nz=w2.r*.5+w1.r*.5,tex=n3(vec3(p*vec2(5.,9.),time*1.4))*.55+n3(vec3(p*19.,time*2.))*.45; float act_=step(0.,q)*smoothstep(.01,.09,A*clamp(1.-d/Lm,0.,1.)); float lip=exp(-pow((w+.12)/.2,2.))*smoothstep(-3.6,-.6,d),trail=exp(w*.9)*step(w,0.)*smoothstep(-2.4,.1,d)*.7; float foam=act_*clamp(smoothstep(.62,.2,tex-lip*.75)*lip*1.5+smoothstep(.5,.72,tex+trail*.18)*trail,0.,1.); foam=max(foam,act_*smoothstep(.55,1.3,gr.y*-1.)*smoothstep(.3,.6,tex)*.8*smoothstep(-5.,-1.,d));
      float lap=sin(d*9.+time*1.1+sin(p.x*2.)*.6); foam=max(foam,(q<0.||w>.6?1.:.3)*smoothstep(.55,1.,lap)*smoothstep(-.75,-.02,d)*smoothstep(.3,.6,tex)*.9*step(d,.35)); foam=max(foam,smoothstep(.03,.008,dep)*step(-.3,d)*.8); float rr=length(p); foam=max(foam,(1.-smoothstep(.2,2.1,rr))*burn*smoothstep(.35,.62,tex)); foam=max(foam,smoothstep(.66,.8,a)*k*.5);
      c=mix(c,mix(vec3(.9,.95,.97),vec3(.62,.56,.47),mud*.7),clamp(foam,0.,1.)*.95); c*=dim; c=mix(c,fog*dim,smoothstep(16.,120.,dd)); gl_FragColor=vec4(c,mix(smoothstep(-.005,.05,dep)*.35+.6*smoothstep(0.,.16,dep)+.05,1.,clamp(foam+hi,0.,1.)));
      #include <colorspace_fragment>
    }` })); wave.frustumCulled = false; wave.renderOrder = 1; g.add(wave);
  // 물보라: 파도 머리를 따라가며 튀어요
  const FU = { t: { value: -1 }, A: CU.A, V: CU.V, Lm: CU.Lm, o: { value: .8 } }, spray = Y.smoke(420, FU, `float an=(s.x-.5)*2.3,rr=V*t-.05-.5*s.z*s.z,d=rr*cos(an)-6.1,hh=A*(d>0.?clamp(1.-d/Lm,0.,1.):1.),k=fract(t*(.9+.5*s.w)+s.y); p=vec3(sin(an)*rr,max(0.,hh*(.55+.5*s.w)+hh*1.1*(k-k*k*1.1)),cos(an)*rr); a=step(0.,t)*smoothstep(-2.2,-.3,d)*smoothstep(.02,.1,hh)*(1.-k)*smoothstep(0.,.12,k)*.8; z=(.16+.5*hh)*(.5+k); g=0.;`, 620); g.add(spray);
  // 배와 파라솔
  const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .6, envMap: Y.daylight, envMapIntensity: .4, ...o }), boats = [], hull = new T.CylinderGeometry(.5, .32, .3, 12, 1).scale(1, 1, .42), cab = new T.BoxGeometry(.34, .24, .26), pole = new T.CylinderGeometry(.012, .012, 1, 5), sail = new T.BufferGeometry(); sail.setAttribute('position', new T.Float32BufferAttribute([.03, .2, 0, .03, 1, 0, .42, .24, 0, -.03, .25, 0, -.03, .9, 0, -.32, .25, 0], 3)); sail.computeVertexNormals();
  const M = [0xf4f6f8, 0x2f6fd0, 0xd8442f, 0xf2b632].map(c => std(c)), cloth = std(0xffffff, { side: T.DoubleSide });
  [[-2.1, 3.6, 1], [1.7, 4.3, 1], [-.9, 4.9, 0], [3.1, 3.2, 0], [-3.5, 4.5, 1], [.7, 2.9, 1], [2.6, 5.0, 0], [-2.9, 2.2, 0]].forEach(([x, z, s], i) => { const b = new T.Group(), h = new T.Mesh(hull, M[i % 4]); h.position.y = .06; b.add(h); if (s) { const p = new T.Mesh(pole, M[0]); p.position.y = .6; b.add(p, new T.Mesh(sail, cloth)); } else { const c = new T.Mesh(cab, M[0]); c.position.set(-.08, .3, 0); b.add(c); } b.scale.setScalar(s ? .2 : .24); b.userData = { x, z, a: i * 1.3, k: .75 + .3 * h1(i, 5) }; boats.push(b); g.add(b); });
  const top = new T.ConeGeometry(.05, .028, 8).toNonIndexed(); top.computeVertexNormals(); const shades = new T.InstancedMesh(top, std(0xffffff, { roughness: .9 }), 110), SP = [], m4 = new T.Matrix4(), c0 = new T.Color(); for (let i = 0; i < 110; i++) { const x = (i - 55) * .1 + h1(i, 1) * .05, row = i % 3; let z = SH + .42 + row * .12 + h1(i, 2) * .05; z += SH ? .22 * Math.sin(x * .55 + .6) + .1 * Math.sin(x * 1.7) : 0; SP.push([x, z]); shades.setColorAt(i, c0.set([0xe8452f, 0xffc933, 0x2f86d8, 0xffffff][(h1(i, 7) * 4) | 0])); } shades.frustumCulled = false; g.add(shades);
  const eta = (x, z, q) => { if (q < 0) return 0; const A = CU.A.value, V = CU.V.value, Lm = CU.Lm.value, r = Math.hypot(x, z), d = inl(x, z), w = r - V * q, on = sm(.15, 1.3, q), se = sm(-5, -.3, d), i_ = d > 0 ? clamp(1 - d / Lm) : 1, fw = .5 - .35 * se; return Math.max(A * on * (.5 + .5 * se) * i_ * ((w > 0 ? Math.exp(-w * w / fw / fw) : Math.exp(-w * w / 2.6)) + .42 * Math.exp(-(((w + 4.4) / .75) ** 2))), A * .62 * i_ * i_ * clamp(-w / .7) * (1 - sm(CU.Tr.value, CU.Tr.value + 5, q)) * sm(-3, -.2, d) * on); };
  let clock = 0;
  function reset() { boats.forEach(b => { b.position.set(b.userData.x, 0, b.userData.z); b.rotation.set(0, b.userData.a, 0); }); CU.q.value = FU.t.value = -1; WU.burn.value = 0; lay(-1); city.redo(); }
  function lay(q) { SP.forEach(([x, z], i) => { const gone = q > 0 && Math.hypot(x, z) < CU.V.value * q + .1 && CU.A.value > .02; m4.makeScale(gone ? 0 : 1, gone ? 0 : 1, gone ? 0 : 1).setPosition(x, land(x, z) + .034, z); shades.setMatrixAt(i, m4); }); shades.instanceMatrix.needsUpdate = true; }
  function tick(d, q) { clock += d; CU.q.value = FU.t.value = q; FU.px.value = renderer.getPixelRatio() * renderer.domElement.clientHeight / 880; if (q > 0 && q < 8) lay(q);
    boats.forEach((b, i) => { const p = b.position, A = CU.A.value; if (q > 0 && q < CU.Tr.value + 2) { const r = Math.hypot(p.x, p.z), w = r - CU.V.value * q; if (w < .1 && w > -1.5 && inl(p.x, p.z) < CU.Lm.value * .55) { const k = CU.V.value * b.userData.k * clamp(A * 2.6, .1, 1) * d; p.x += p.x / r * k; p.z += p.z / r * k; b.rotation.y += d * (1 + i % 3) * .7; } } const din = inl(p.x, p.z), gnd = land(p.x, p.z), lv = din > 0 ? gnd - .03 + eta(p.x, p.z, q) : eta(p.x, p.z, q), afloat = lv > gnd + .01; p.y = Math.max(lv, gnd); const tilt = q > 0 ? clamp(A * 2) * (Math.hypot(p.x, p.z) < CU.V.value * q + .3 ? 1 : 0) : 0; b.rotation.z = Math.sin(clock * 1.5 + i) * .07 + (afloat ? Math.sin(clock * 3 + i * 2) * .35 : 1.05 * (i % 2 ? 1 : -1)) * tilt; }); city.shadows(q > 0 && q < 13); }
  city.build(S, 1.05); reset();
  return { g, city, U: CU, WU, S, land, inl, reset, tick, set(high) { const A = high * S; CU.A.value = A; CU.Lm.value = .9 + A * 9.5; CU.Tr.value = 8; }, end() { city.end(); } };
}
