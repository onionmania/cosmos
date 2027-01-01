const VERT = `
varying vec2 vUv; varying vec3 vN, vP, vL;
void main(){ vUv=uv; vL=normalize(position); vN=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`;
export const NOISE = `
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*n3(p)+.25*n3(p*2.1)+.125*n3(p*4.3)+.0625*n3(p*8.7);}`;

export const planet = { vertexShader: VERT, fragmentShader: `
uniform sampler2D map, clouds, night, ring, veil; uniform float veilK;
uniform vec3 light, air, center, ringN; uniform float airK, bump, radius, isEarth, hasRing, shift, gas, time, hush, fill; uniform vec4 detail; // hush: 어둡게(0~1), fill: 그늘까지 밝게
 // detail: 거친 정도, 구덩이, 촘촘함
varying vec2 vUv; varying vec3 vN, vP, vL;
${NOISE}
float pits(vec3 p){ // 크기가 제각각인 구덩이: 가운데는 움푹, 둘레는 볼록
  vec3 i=floor(p-.5); float o=0.;
  for(int k=0;k<8;k++){ vec3 c=i+vec3(k&1,(k>>1)&1,(k>>2)&1); float s=h(c+7.3); if(s<.3) continue; vec3 q=c+.5+(vec3(h(c+1.7),h(c+3.1),h(c+5.9))-.5)*.7; float r=.1+.36*s*s*s, x=length(p-q)/r;
    if(x<2.2) o+=r*(x<1.?(x*x-1.)*.62+.3*x*x*x*x:.3*exp(-(x-1.)*4.2)); }
  return o; }
float lum(vec2 u){return dot(texture2D(map,u).rgb,vec3(.33));}
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vP), G=N;
  vec3 c=texture2D(map,vUv).rgb;
  if(gas>0.){ // 가스 행성: 띠마다 다른 빠르기로 흐르고, 소용돌이가 천천히 꿈틀거려요
    float lat=vL.y, z=sin(lat*21.)*.6+sin(lat*47.+1.)*.4, cy=sqrt(max(1.-lat*lat,.02)); vec3 q=vL*vec3(9.,26.,9.); float n1=n3(q+vec3(0.,0.,time*.05))-.5, n2=n3(q*1.7+vec3(time*.04,5.,0.))-.5;
    vec2 fl=vec2(z*.012+n1*.013,n2*.007)*gas; float p0=fract(time*.035), p1=fract(time*.035+.5), w=abs(p0*2.-1.);
    vec2 gx=dFdx(vUv), gy=dFdy(vUv); c=mix(textureGrad(map,vUv+fl*(p0-.5),gx,gy).rgb,textureGrad(map,vUv+fl*(p1-.5),gx,gy).rgb,w);
    float px=length(fwidth(vL)), a=atan(vL.z,vL.x), e=smoothstep(.03,.006,px); if(e>0.){ vec3 s=vec3(vL.x/cy*5.,lat*70.+n1*5.,vL.z/cy*5.); float f=fbm(s+vec3(time*.03,0.,0.)), g2=fbm(vec3(vL.x*30.+n2*9.,lat*120.+n1*12.,vL.z*30.)); c*=1.+gas*e*((f-.47)*.34+(g2-.47)*.2*smoothstep(.012,.003,px)); }
  }
  if(bump>0.){ // 사진의 밝기로 울퉁불퉁한 느낌
    vec3 dx=dFdx(vP), dy=dFdy(vP); float b=lum(vUv);
    float bx=lum(vUv+dFdx(vUv))-b, by=lum(vUv+dFdy(vUv))-b;
    if(abs(dFdx(vUv.x))<.1 && abs(dFdy(vUv.x))<.1){
      vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1);
      N=normalize(abs(d)*N-sign(d)*(bx*r1+by*r2)*bump*(1.-veilK)*radius*.12);
    }
  }
  if(detail.z>0.&&veilK<.99){
    float px=length(fwidth(vL))*detail.z, a=smoothstep(.55,.12,px), b=smoothstep(.55,.12,px*2.7), e=smoothstep(.55,.12,px*7.);
    if(a>0.){ vec3 q=vL*detail.z+detail.w; float t=detail.y*(pits(q)*a+(b>0.?pits(q*2.7+11.)*.42*b:0.)+(e>0.?pits(q*7.+5.)*.18*e:0.))+detail.x*((n3(q*2.3)-.5)*.14*a+(b>0.?(n3(q*6.1)-.5)*.06*b:0.)+(e>0.?(n3(q*15.)-.5)*.026*e:0.));
      vec3 dx=dFdx(vP), dy=dFdy(vP), r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1), k=radius/detail.z*(1.-veilK);
      N=normalize(abs(d)*N-sign(d)*(dFdx(t)*r1+dFdy(t)*r2)*k); c*=1.+clamp(t*.55,-.16,.16); }
  }
  if(veilK>0.) c=mix(c,texture2D(veil,vUv+vec2(shift*2.,0.)).rgb,veilK);
  float g=dot(G,light), day=smoothstep(-.12,.3,g), diff=max(dot(N,light),0.);
  float sh=1.;
  if(hasRing>.5){ // 고리가 드리우는 그림자
    float t=dot(center-vP,ringN)/dot(light,ringN);
    if(t>0.){ float r=length(vP+t*light-center)/radius; float u=(r-1.2)/1.1; if(u>0.&&u<1.) sh=1.-.75*texture2D(ring,vec2(u,.5)).a; }
  }
  vec3 col=c*(diff*1.25*sh+.055);
  if(isEarth>.5){
    float sea=smoothstep(.0,.08,c.b-c.r);
    col=mix(col, c*vec3(.5,.75,.9)*(diff*1.2+.03), sea*.6);
    vec3 H=normalize(light+V); col+=sea*vec3(1.,.9,.75)*pow(max(dot(G,H),0.),60.)*.55*day;
    float cl=texture2D(clouds,vUv+vec2(shift,0.)).r; cl=smoothstep(.08,.85,cl);
    float cs=texture2D(clouds,vUv+vec2(shift+.003,.002)).r;
    col*=1.-.4*smoothstep(.2,.9,cs)*(1.-cl);
    col=mix(col, vec3(1.)*(max(g,0.)*1.15+.02), cl*.92);
    vec3 ni=texture2D(night,vUv).rgb; ni=max(ni-vec3(.012,.012,.03),0.);
    col+=ni*vec3(3.2,2.4,1.5)*(1.-smoothstep(-.15,.08,g))*(1.-cl*.7);
  }
  if(isEarth>.5){ // 오로라: 밤인 쪽 극지방 둘레의 초록 커튼
    vec3 mp=normalize(vec3(.05,.985,-.16)); float ad=acos(clamp(abs(dot(vL,mp)),0.,1.)), az=atan(vL.z,vL.x), wv=n3(vec3(cos(az)*4.,sin(az)*4.,time*.12))-.5; float cur=n3(vec3(cos(az)*26.,sin(az)*26.,time*.35)), rg=(ad-.36-wv*.1)/.05; float au=exp(-rg*rg)*(.3+1.1*cur)+.4*exp(-pow((rg-1.5)/.7,2.))*cur*cur; float gz=pow(1.-max(dot(G,V),0.),1.5);
    col+=mix(vec3(.08,.95,.42),vec3(.55,.2,.8),smoothstep(-.4,-1.4,rg)*.7)*au*(1.-smoothstep(-.28,-.02,g))*(.5+1.1*gz); }
  float rim=pow(1.-max(dot(G,V),0.),2.6);
  col=mix(col, air*day*1.1, clamp(rim*airK*.75,0.,.85));
  gl_FragColor=vec4(col*(1.-hush)+c*fill,1.);
  #include <colorspace_fragment>
}`};

export const halo = { vertexShader: VERT, fragmentShader: `
uniform vec3 light, air, center; uniform float airK, radius, outer, hush; varying vec3 vP, vN; varying vec2 vUv;
void main(){ // 시선이 행성 가장자리를 스치는 높이로 대기 빛을 계산
  vec3 D=normalize(vP-cameraPosition), q=center-cameraPosition; float t=dot(q,D);
  vec3 p=cameraPosition+D*t-center; float a=1.-clamp((length(p)/radius-1.)/(outer-1.),0.,1.);
  float day=smoothstep(-.35,.45,dot(normalize(p),light));
  gl_FragColor=vec4(air,a*a*a*day*airK*.75*(1.-hush));
  #include <colorspace_fragment>
}`};

export const ringS = { vertexShader: VERT, fragmentShader: `
uniform sampler2D map; uniform vec3 light, center; uniform float radius, hush; varying vec3 vP, vN; varying vec2 vUv;
void main(){
  float u=(length(vP-center)/radius-1.2)/1.1; vec4 c=texture2D(map,vec2(u,.5)); float fw=fwidth(u);
  float g1=sin(u*620.+sin(u*97.)*3.)*smoothstep(.006,.001,fw), g2=sin(u*1900.+sin(u*311.)*4.)*smoothstep(.002,.0004,fw); c.rgb*=1.+.13*g1+.1*g2; c.a*=1.-.1*max(g1,0.);
  vec3 q=vP-center; float t=dot(q,light); float d=length(q-t*light)/radius;
  float sh=t<0.?smoothstep(.96,1.03,d):1.;
  gl_FragColor=vec4(c.rgb*(vec3(1.75,1.55,1.25)*sh+.02)*(1.-hush),c.a*smoothstep(0.,.03,u)*smoothstep(1.,.97,u));
  #include <colorspace_fragment>
}`};

export const sun = { vertexShader: VERT, fragmentShader: `
uniform sampler2D map; uniform float time, hush; varying vec2 vUv; varying vec3 vN,vP,vL; ${NOISE}
void main(){
  float a=fbm(vL*7.+vec3(0.,time*.05,time*.04)), b=fbm(vL*22.+a*3.-vec3(time*.07));
  vec3 c=texture2D(map,vUv+vec2(a-.45,b-.45)*.012).rgb;
  float m=max(dot(normalize(vN),normalize(cameraPosition-vP)),0.);
  c=c*(.75+.9*b)+vec3(1.,.42,.08)*smoothstep(.45,.75,b)*.5;
  c+=vec3(1.,.55,.18)*pow(1.-m,2.2)*.75; c*=1.25*(1.-hush);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`};

export const corona = { vertexShader:`varying vec2 q; varying vec3 vE,vK; uniform float size;
void main(){ q=position.xy; vec4 p=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); vK=p.xyz; p.xy+=position.xy*size; vE=p.xyz; gl_Position=projectionMatrix*p; }`, fragmentShader:`
varying vec2 q; varying vec3 vE,vK; uniform float time,k,o,size; ${NOISE}
void main(){
  vec3 D=normalize(vE); vec3 w=D*dot(vK,D)-vK; float r=length(w)*k/size; if(r<.985||length(q)>1.) discard; // r=1 이 태양 표면. 시선이 해를 스치는 높이로 재요
  vec2 d=normalize(w.xy+1e-6); float ray=fbm(vec3(d*3.5,time*.06))*.6+fbm(vec3(d*11.,r*.6-time*.12))*.5;
  float e=max(r-1.,0.), f=exp(-e*5.)*.85+exp(-e*1.5)*.42*(.45+ray*1.3); f*=1.-smoothstep(.55,1.,length(q));
  float s=smoothstep(.5,.68,fbm(vec3(d*2.6,time*.018))), arch=smoothstep(.42,.62,fbm(vec3(d*17.+e*2.5,e*9.-time*.1))); // 홍염
  float p=s*arch*smoothstep(.34,.0,e)*exp(-e*5.)*smoothstep(.6,2.2,k);
  vec3 C=mix(vec3(1.,.32,.06),vec3(1.,.72,.36),exp(-e*3.))*f+vec3(1.,.3,.07)*p*1.3; float A=max(C.r,.0001); gl_FragColor=vec4(C/A,A*o);
  #include <colorspace_fragment>
}`};

// 위성에서 뿜어 나오는 물줄기와 화산 연기: 원뿔 모양 커튼
export const spout = { vertexShader:`varying float v,see; varying vec3 n,w,o; void main(){ v=uv.y; vec3 c=modelMatrix[3].xyz; see=1.-smoothstep(.3,.72,dot(normalize(modelMatrix[1].xyz),normalize(cameraPosition-c))); o=position; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }`, fragmentShader:`
varying float v,see; varying vec3 n,w,o; uniform vec3 col,light; uniform float time,k,round; ${NOISE}
void main(){ float e=pow(abs(dot(normalize(n),normalize(cameraPosition-w))),1.4), a=atan(o.z,o.x), h2=v; float s=.35+.95*n3(vec3(cos(a)*5.,sin(a)*5.,h2*5.-time*1.1)); float f=round>.5?smoothstep(0.,.12,h2)*(.35+.9*smoothstep(.45,.95,h2))*smoothstep(1.,.94,h2):pow(1.-h2,1.5)*smoothstep(0.,.03,h2);
  gl_FragColor=vec4(col,e*s*f*k*see);
  #include <colorspace_fragment>
}`};

// 혜성 꼬리: 태양 반대쪽으로 뻗는, 늘 카메라를 보는 띠
export const tail = { vertexShader:`uniform vec3 head,dir; uniform float len,wid; varying vec2 q;
void main(){ q=vec2(position.x,position.y*2.); vec3 p=head+dir*position.x*len; vec3 s=normalize(cross(dir,cameraPosition-p)); p+=s*position.y*wid*(.12+position.x); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader:`
varying vec2 q; uniform float time,o; uniform vec3 col; ${NOISE}
void main(){ float a=pow(1.-q.x,1.7)*exp(-q.y*q.y*3.5)*smoothstep(1.,.7,abs(q.y));
  a*=.5+fbm(vec3(q.y*7.,q.x*3.-time*.35,1.))*1.1; gl_FragColor=vec4(col,a*o);
  #include <colorspace_fragment>
}`};
export const coma = { vertexShader:`uniform float size; varying vec2 q; void main(){ q=position.xy; vec4 p=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); p.xy+=q*size; gl_Position=projectionMatrix*p; }`, fragmentShader:`
varying vec2 q; uniform float o; void main(){ float r=length(q); if(r>1.) discard; gl_FragColor=vec4(.62,1.,.9,(exp(-r*7.)+.25*exp(-r*2.5))*(1.-r)*o);
  #include <colorspace_fragment>
}`};

// 여러 색 항성: c0 어두운 무늬, c1 바탕, c2 밝은 무늬. 거대한 별일수록 무늬(가스 덩어리)가 크고 모양이 살짝 울퉁불퉁해요
export const giant = { vertexShader:`uniform float lump,time; varying vec3 vN,vP,vO; ${NOISE}
void main(){ vO=normalize(position); vec3 p=position*(1.+lump*(fbm(vO*1.7+vec3(time*.03))-.5)); vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader:`
uniform vec3 c0,c1,c2; uniform float time,cell,dim; varying vec3 vN,vP,vO; ${NOISE}
void main(){ float a=fbm(vO*cell+vec3(0.,time*.05,time*.04)), b=fbm(vO*cell*3.1+a*2.5-vec3(time*.06)), k=a*.62+b*.38;
  vec3 c=mix(mix(c0,c1,smoothstep(.3,.47,k)),c2,smoothstep(.48,.68,k)); float m=max(dot(normalize(vN),normalize(cameraPosition-vP)),0.);
  c*=mix(.5,1.08,pow(m,.55)); c+=c1*pow(1.-m,3.)*.6; gl_FragColor=vec4(c*dim,1.);
  #include <colorspace_fragment>
}`};

// 천왕성과 해왕성의 가느다란 고리들: b 의 [거리, 굵기, 밝기]
export const thin = { vertexShader: VERT, fragmentShader: `
uniform vec3 light, center, b[9]; uniform float radius, hush; uniform vec3 col; varying vec3 vP;
void main(){ vec3 q=vP-center; float r=length(q)/radius, w=fwidth(r)*.7, a=0.; for(int i=0;i<9;i++) if(b[i].z>0.){ float h=max(b[i].y,w); a=max(a,b[i].z*min(1.,b[i].y/w)*smoothstep(h,h*.35,abs(r-b[i].x))); }
  float t=dot(q,light), d=length(q-t*light)/radius; gl_FragColor=vec4(col*(t<0.?smoothstep(.96,1.03,d)*.95+.05:1.),a*(1.-hush));
  #include <colorspace_fragment>
}`};
