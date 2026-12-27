// 탐사선·로켓·비행기 모형.
// 보이저, 국제우주정거장, 퍼서비어런스, 제임스 웹, 파커, 새턴 5호: NASA 3D Resources 의 공개 모형을 가볍게 줄인 것 (models/*.glb)
// 다누리와 여객기: 여기서 직접 만든 것. 모형 파일을 못 읽으면 models.js 의 간단한 모형이 대신 나와요.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder_reference.js';
import { makeModels } from './models.js';

const FILE = { voyager: 'voyager', iss: 'iss', rover: 'rover', webb: 'webb', parker: 'parker', rocket: 'saturn' };
const files = new Map(), done = new Map(); let env, art;

export function makeCraft(T, renderer) {
  const V3 = T.Vector3, old = makeModels(T);
  /* ---------- 비칠 거리: 어두운 우주 속 밝은 조명 몇 개 ---------- */
  if (!env) {
    const s = new T.Scene(), sky = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);float u=n.y*.5+.5;vec3 c=mix(vec3(.05,.06,.1),vec3(.2,.25,.4),u);c+=vec3(1.,.95,.85)*9.*smoothstep(.86,.97,dot(n,normalize(vec3(.5,.55,.75))));c+=vec3(.5,.65,1.)*2.2*smoothstep(.75,.95,dot(n,normalize(vec3(-.9,.1,.3))));c+=vec3(1.)*1.6*smoothstep(.08,.0,abs(n.y-.35))*smoothstep(.2,.9,-n.z);gl_FragColor=vec4(c,1.);}' })); s.add(sky);
    const p = new T.PMREMGenerator(renderer); env = p.fromScene(s, .02).texture; p.dispose();
  }
  const shine = (m, k = 1) => { m.envMap = env; m.envMapIntensity = k; return m; };
  const mat = (color, metalness = 0, roughness = .5, more = {}) => shine(new T.MeshStandardMaterial({ color, metalness, roughness, ...more }), more.envMapIntensity ?? 1);

  /* ---------- 붓으로 그리는 무늬 ---------- */
  const canvas = (w, h, draw, srgb = true, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
  const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296))(7);
  art ||= {
    // 구겨진 금박: 접힌 자국을 겹겹이 쌓아 울퉁불퉁한 결로
    foil: canvas(256, 256, (g, n) => { const H = new Float32Array(n * n), P = Array.from({ length: 90 }, () => [rnd() * n, rnd() * n, rnd()]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 1e9, b = 1e9, h = 0; for (const [px, py, v] of P) { let dx = Math.abs(x - px), dy = Math.abs(y - py); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); const d = dx * dx + dy * dy * (.6 + v); if (d < a) { b = a; a = d; h = v * dx + (1 - v) * dy; } else if (d < b) b = d; } H[y * n + x] = Math.min(5, Math.sqrt(b) - Math.sqrt(a)) * .3 + h * .9; } const im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const at = (i, j) => H[(j + n) % n * n + (i + n) % n], dx = at(x - 1, y) - at(x + 1, y), dy = at(x, y - 1) - at(x, y + 1), l = Math.hypot(dx, dy, 2.2), i = (y * n + x) * 4; im.data.set([(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (2.2 / l * .5 + .5) * 255, 255], i); } g.putImageData(im, 0, 0); }, false, [1, 1]),
    // 태양 전지: 모서리가 깎인 칸과 은빛 선
    cells: canvas(512, 512, (g, n) => { g.fillStyle = '#c9ccd6'; g.fillRect(0, 0, n, n); const N = 8, s = n / N; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = i * s + 2, y = j * s + 2, w = s - 4, c = 9, q = g.createLinearGradient(x, y, x + w, y + w), k = rnd() * 14; q.addColorStop(0, `rgb(${22 + k},${34 + k},${92 + k})`); q.addColorStop(1, `rgb(${10 + k},${16 + k},${54 + k})`); g.fillStyle = q; g.beginPath(); g.moveTo(x + c, y); g.lineTo(x + w - c, y); g.lineTo(x + w, y + c); g.lineTo(x + w, y + w - c); g.lineTo(x + w - c, y + w); g.lineTo(x + c, y + w); g.lineTo(x, y + w - c); g.lineTo(x, y + c); g.fill(); g.fillStyle = '#aeb6d055'; for (let l = 1; l < 9; l++) g.fillRect(x + l * w / 9, y, .8, w); g.fillStyle = '#c8cedd'; g.fillRect(x, y + w * .3, w, 1.6); g.fillRect(x, y + w * .7, w, 1.6); } }),
    // 여객기 몸통: 창문, 문, 줄무늬 (가로 = 둘레, 세로 = 길이)
    liner: canvas(1024, 2048, (g, w, h) => { g.fillStyle = '#f4f6fa'; g.fillRect(0, 0, w, h); const X = a => a / 360 * w; // 각도 0 = 오른쪽 옆, 90 = 위
      const paint = (a, b, c) => { g.fillStyle = c; g.fillRect(X(a), 0, X(b - a), h); }; paint(212, 328, '#c3cad8');
      g.fillStyle = '#2459c9'; g.fillRect(X(193), 0, X(9), h); g.fillRect(X(338), 0, X(9), h); g.fillStyle = '#ff7a45'; g.fillRect(X(203), 0, X(2.6), h); g.fillRect(X(334.4), 0, X(2.6), h);
      g.fillStyle = '#00000016'; for (let y = 60; y < h; y += 118) g.fillRect(0, y, w, 2); for (const a of [60, 120, 25, 155]) g.fillRect(X(a), 0, 2, h);
      const win = (a, y, m = 1) => { g.fillStyle = '#aab4c6'; g.beginPath(); g.roundRect(X(a) - 13 * m, y - 9 * m, 26 * m, 18 * m, 8); g.fill(); g.fillStyle = '#15213f'; g.beginPath(); g.roundRect(X(a) - 10 * m, y - 6.5 * m, 20 * m, 13 * m, 6); g.fill(); };
      for (const a of [8, 172]) for (let y = 330; y < h - 520; y += 27) if (![0, 1, 23, 24].includes(Math.round((y - 330) / 27) % 46)) win(a, y);
      g.strokeStyle = '#7d879c'; g.lineWidth = 3; for (const a of [2, 178]) for (const y of [300, 950, h - 480]) { g.beginPath(); g.roundRect(X(a) - 44, y - 20, 88, 40, 8); g.stroke(); } }),
  };
  const gold = (rx, ry, c = 0xffb545) => { const n = art.foil.clone(); n.repeat.set(rx, ry); n.needsUpdate = true; return mat(c, 1, .3, { normalMap: n, normalScale: new T.Vector2(.8, .8), envMapIntensity: 1.7 }); };

  /* ---------- 부품 ---------- */
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
  const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z), cyl = (a, b, h, m, x, y, z, seg = 40, open = false) => mesh(new T.CylinderGeometry(a, b, h, seg, 1, open), m, x, y, z);
  const turn = (o, x, y, z) => { o.rotation.set(x, y, z); return o; }, G = (...c) => { const g = new T.Group(); g.add(...c); return g; };
  const rod = (a, b, r, m) => { const p = new V3(...a), q = new V3(...b), o = new T.Mesh(new T.CylinderGeometry(r, r, p.distanceTo(q), 14), m); o.position.copy(p).add(q).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), q.sub(p).normalize()); return o; };
  const lathe = (pts, m, seg = 64) => new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg), m);

  /* ---------- 다누리 ---------- */
  function danuri() {
    const g = new T.Group(), foil = gold(1.6, 1.6), foil2 = gold(.8, .8, 0xffa52e), black = mat(0x14161d, .3, .55), white = mat(0xeef0f4, 0, .45, { side: T.DoubleSide }), steel = mat(0xc4c9d4, 1, .28), dark = mat(0x3b3f4b, .9, .4), glass = mat(0x0a1430, .4, .05, { envMapIntensity: 2 });
    const bevel = (w, h, d, r) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.lineTo(a + r, -b); s.lineTo(a + r, b); s.lineTo(a, b + r); s.lineTo(-a, b + r); s.lineTo(-a - r, b); s.lineTo(-a - r, -b); s.closePath(); const q = new T.ExtrudeGeometry(s, { depth: d - .06, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3 }); q.translate(0, 0, -d / 2 + .03); return q; };
    g.add(mesh(bevel(1, 1.12, .96, .07), foil)); // 금박 몸통
    for (const s of [-1, 1]) g.add(box(.7, .8, .015, mat(0xc3c8d3, .15, .4), 0, .03, s * .492), ...[-.3, -.1, .1].map(y => box(.7, .008, .02, dark, 0, y + .03, s * .497))); // 열을 내보내는 흰 판
    // 날개: 두 칸짜리 태양 전지판
    const cell = art.cells, panel = (w, h) => { const t = cell.clone(); t.repeat.set(1, 1); t.needsUpdate = true; const p = new T.Group(), face = mat(0xffffff, .35, .22, { map: t, envMapIntensity: 1.5 }); p.add(box(w, .03, h, dark), turn(mesh(new T.PlaneGeometry(w * .965, h * .95), face, 0, .0165, 0), -Math.PI / 2, 0, 0), turn(mesh(new T.PlaneGeometry(w * .97, h * .96), gold(1, 1, 0xd9a35a), 0, -.0165, 0), Math.PI / 2, 0, 0)); return p; };
    for (const s of [-1, 1]) { const w = new T.Group(); for (const i of [0, 1]) { const p = panel(.82, .98); p.position.x = s * (.62 + i * .86); w.add(p); for (const z of [-.3, .3]) w.add(turn(cyl(.022, .022, .07, steel, s * (.19 + i * .86), 0, z, 16), Math.PI / 2, 0, 0)); } w.add(rod([0, 0, 0], [s * .2, 0, -.3], .018, steel), rod([0, 0, 0], [s * .2, 0, .3], .018, steel), turn(cyl(.05, .05, .14, dark, s * -.03, 0, 0), 0, 0, Math.PI / 2)); w.position.set(s * .54, .12, 0); w.rotation.x = .95; g.add(w); }
    // 큰 접시 안테나
    const dish = new T.Group(), P = []; for (let i = 0; i <= 24; i++) { const r = i / 24 * .42; P.push([r, r * r * .62]); } dish.add(lathe(P, white, 72), turn(mesh(new T.TorusGeometry(.42, .012, 12, 72), steel, 0, .109, 0), Math.PI / 2, 0, 0), cyl(.035, .055, .07, steel, 0, .36, 0), cyl(.09, .12, .06, dark, 0, -.03, 0)); for (let i = 0; i < 3; i++) { const a = i * 2.0944; dish.add(rod([Math.cos(a) * .36, .08, Math.sin(a) * .36], [0, .35, 0], .008, steel)); } for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; dish.add(rod([Math.cos(a) * .1, -.012, Math.sin(a) * .1], [Math.cos(a) * .4, .088, Math.sin(a) * .4], .006, steel)); }
    dish.position.set(-.1, .86, .5); dish.rotation.set(1.05, 0, .12); g.add(dish, rod([-.12, .54, .28], [-.1, .84, .46], .035, steel), mesh(new T.SphereGeometry(.055, 24, 16), dark, -.12, .57, .28));
    // 카메라와 관측 기기 (달을 보는 아래쪽)
    const eye = (r, l, x, z, m) => g.add(cyl(r, r, l, m, x, -.56 - l / 2, z), cyl(r * 1.1, r * 1.1, .025, steel, x, -.56 - l, z), turn(mesh(new T.CircleGeometry(r * .86, 40), glass, x, -.561 - l - .013, z), Math.PI / 2, 0, 0)); eye(.13, .34, -.27, .16, black); eye(.095, .26, .06, .22, foil2); eye(.06, .16, .3, .24, black); g.add(box(.24, .16, .2, foil2, .26, -.65, -.16), box(.18, .12, .24, mat(0xe7e9ef, .1, .4), -.24, -.63, -.2));
    // 자기장을 재는 긴 막대, 작은 안테나, 분사기
    g.add(rod([.42, .5, -.3], [.42, 1.55, -.62], .016, white), cyl(.04, .04, .14, foil2, .42, 1.6, -.635), cyl(.028, .028, .09, dark, .42, 1.15, -.5), rod([.3, .56, .3], [.3, .78, .3], .01, steel), cyl(.05, .02, .08, white, .3, .8, .3)); const cone = [[.045, 0], [.05, .03], [.075, .09], [.1, .17]]; const n0 = lathe(cone.map(([a, b]) => [a * 1.5, b * 1.4]), mat(0x6b6f7c, 1, .35, { side: T.DoubleSide })); n0.position.set(.05, .56, -.18); g.add(n0); for (const [x, z] of [[-.42, -.4], [.42, -.42], [-.42, .4]]) { const n = lathe(cone.map(([a, b]) => [a * .55, b * .6]), mat(0x6b6f7c, 1, .35, { side: T.DoubleSide })); n.position.set(x, .56, z); g.add(n, box(.09, .05, .09, dark, x, .56, z)); }
    const flag = canvas(256, 170, (q, w, h) => { q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); q.save(); q.translate(w / 2, h / 2); q.rotate(Math.atan2(2, 3)); const r = h / 4; q.fillStyle = '#cd2e3a'; q.beginPath(); q.arc(0, 0, r, Math.PI, 0); q.fill(); q.fillStyle = '#0047a0'; q.beginPath(); q.arc(0, 0, r, 0, Math.PI); q.fill(); q.fillStyle = '#cd2e3a'; q.beginPath(); q.arc(-r / 2, 0, r / 2, 0, Math.PI * 2); q.fill(); q.fillStyle = '#0047a0'; q.beginPath(); q.arc(r / 2, 0, r / 2, 0, Math.PI * 2); q.fill(); q.restore(); q.fillStyle = '#111'; const U = h / 24; [[-1, -1, '111'], [1, -1, '010'], [-1, 1, '101'], [1, 1, '000']].forEach(([sx, sy, b]) => { q.save(); q.translate(w / 2, h / 2); const a = Math.atan2(sy * 2, sx * 3); q.rotate(a); [...b].forEach((v, i) => { const x = h / 4 + 3 * U + i * 3 * U; if (v === '1') q.fillRect(x, -6 * U, 2 * U, 12 * U); else { q.fillRect(x, -6 * U, 2 * U, 5.5 * U); q.fillRect(x, .5 * U, 2 * U, 5.5 * U); } }); q.restore(); }); });
    g.add(mesh(new T.PlaneGeometry(.3, .2), mat(0xffffff, 0, .5, { map: flag }), -.13, .27, .5005)); return g;
  }

  /* ---------- 여객기: 코가 -z ---------- */
  function plane() {
    const g = new T.Group(), white = mat(0xdde1e8, 0, .28), grey = mat(0xbcc4d2, .25, .38), blue = mat(0x2459c9, 0, .3), steel = mat(0xd8dde6, 1, .2), dark = mat(0x1b2130, .6, .45), L = 3.6, R = .2;
    // 몸통: 뾰족한 코와 위로 들린 꼬리를 가진 관
    const NU = 72, NV = 110, pos = [], uv = [], idx = []; const prof = t => { const n = Math.min(1, t / .13), a = Math.max(0, (t - .66) / .34); return [R * Math.pow(1 - (1 - n) ** 2.1, .56) * (1 - Math.pow(a, 1.7) * .93), -.055 * (1 - n) ** 2 + Math.pow(a, 1.6) * .13]; };
    for (let j = 0; j <= NV; j++) { const t = Math.pow(j / NV, j / NV < .5 ? 1.25 : 1) , [r, y] = prof(t); for (let i = 0; i <= NU; i++) { const a = i / NU * Math.PI * 2; pos.push(Math.cos(a) * r, Math.sin(a) * r * 1.04 + y, (t - .46) * L); uv.push(i / NU, 1 - t); } }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const hull = new T.BufferGeometry(); hull.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); hull.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); hull.setIndex(idx); hull.computeVertexNormals(); { const N = hull.attributes.normal; for (let j = 0; j <= NV; j++) { const a = j * (NU + 1), b = a + NU; const v = new V3().fromBufferAttribute(N, a).add(new V3().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
    g.add(new T.Mesh(hull, mat(0xe2e5ea, 0, .26, { map: art.liner })));
    // 조종석 창
    { const p = [], ix = [], n = 10; for (const row of [0, 1]) for (let i = 0; i <= n; i++) { const a = (22 + 136 * i / n) * Math.PI / 180, t = row ? .062 + .012 * Math.abs(i / n - .5) : .04 + .02 * Math.abs(i / n - .5) * 2, [r, y] = prof(t), k = 1.012; p.push(Math.cos(a) * r * k, Math.sin(a) * r * 1.04 * k + y, (t - .46) * L); } for (let i = 0; i < n; i++) ix.push(i, i + 1, i + n + 1, i + n + 1, i + 1, i + n + 2); const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(p, 3)); w.setIndex(ix); w.computeVertexNormals(); g.add(new T.Mesh(w, mat(0x0c1630, .3, .06, { side: T.DoubleSide, envMapIntensity: 2 }))); }
    // 날개: 진짜 날개처럼 앞이 둥글고 뒤가 얇은 단면. stations: [x, y, 앞 z, 폭, 두께]
    const foil = (st, m) => { const S = 28, p = [], ix = [], sec = Array.from({ length: S + 1 }, (_, i) => { const a = i / S * Math.PI * 2, c = (1 - Math.cos(a)) / 2, th = 5 * (.2969 * Math.sqrt(c) - .126 * c - .3516 * c * c + .2843 * c ** 3 - .1036 * c ** 4); return [c, Math.sin(a) >= 0 ? th : -th * .55]; }); for (const [x, y, z, w, k, up] of st) for (const [c, h] of sec) up ? p.push(x + h * w * k, y, z + c * w) : p.push(x, y + h * w * k, z + c * w); for (let j = 0; j < st.length - 1; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + S + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); return new T.Mesh(q, m); };
    const wm = mat(0xa9b2c2, .35, .34, { side: T.DoubleSide }), tail = mat(0x2459c9, 0, .28, { side: T.DoubleSide }), tw = mat(0xd6dbe4, 0, .3, { side: T.DoubleSide });
    for (const s of [-1, 1]) {
      g.add(foil([[s * .08, -.1, -.42, .86, .14], [s * .2, -.095, -.36, .78, .13], [s * .62, -.045, -.1, .5, .115], [s * 1.2, .03, .24, .31, .1], [s * 1.62, .085, .49, .19, .09]], wm), foil([[s * 1.62, .085, .49, .19, .09], [s * 1.69, .12, .54, .16, .085], [s * 1.725, .2, .6, .12, .08], [s * 1.745, .33, .68, .06, .07]], tail), foil([[s * .03, .09, 1.42, .4, .1], [s * .32, .13, 1.6, .26, .09], [s * .62, .165, 1.79, .14, .08]], tw));
      // 엔진
      const e = new T.Group(), sh = lathe([[.092, -.02], [.1, .0], [.112, .02], [.121, .07], [.122, .17], [.112, .29], [.094, .37], [.088, .37], [.092, .29], [.098, .12], [.093, .03], [.092, -.02]], white, 56), lip = turn(mesh(new T.TorusGeometry(.1, .011, 14, 56), steel, 0, -.012, 0), Math.PI / 2, 0, 0); e.add(sh, lip, cyl(.095, .095, .01, dark, 0, .07, 0), lathe([[0, -.0], [.02, .02], [.034, .06], [.036, .075]], steel), lathe([[.074, .3], [.07, .4], [.052, .47], [.046, .47], [.05, .38]], mat(0x8d8f98, 1, .3, { side: T.DoubleSide })), lathe([[.03, .4], [.03, .47], [0, .56]], mat(0x7a6a5c, 1, .35))); for (let i = 0; i < 22; i++) { const b = box(.006, .012, .066, mat(0x9aa2b2, 1, .3), 0, .055, .058); b.rotation.z = .6; const h = G(b); h.rotation.y = i / 22 * Math.PI * 2; e.add(h); }
      e.rotation.x = Math.PI / 2; e.position.set(s * .56, -.185, -.36); g.add(e); g.add(foil([[s * .56, -.1, -.3, .42, .06, 1], [s * .56, -.055, -.16, .44, .06, 1]], wm)); for (const x of [.4, .85, 1.15]) { const f = mesh(new T.CapsuleGeometry(.016, .17, 6, 12), wm, s * x, -.085 + (x - .4) * .13, .36 + (x - .4) * .25); f.rotation.x = Math.PI / 2; g.add(f); }
    }
    g.add(foil([[0, .12, 1.18, .62, .1, 1], [0, .24, 1.32, .46, .1, 1], [0, .46, 1.52, .32, .095, 1], [0, .74, 1.76, .19, .09, 1]], tail), mesh(new T.SphereGeometry(.012, 12, 8), new T.MeshBasicMaterial({ color: 0xff3b30 }), -1.735, .2, .6), mesh(new T.SphereGeometry(.012, 12, 8), new T.MeshBasicMaterial({ color: 0x35e07a }), 1.735, .2, .6)); const belly = mesh(new T.SphereGeometry(1, 40, 24), grey, 0, -.13, -.02); belly.scale.set(.17, .1, .55); g.add(belly);
    return g;
  }

  /* ---------- NASA 모형 다듬기: 재질을 진짜 금속·금박처럼 ---------- */
  const TUNE = {
    webb(m) { const n = m.name; if (/gold|TopReflector/.test(n)) Object.assign(m, { metalness: 1, roughness: .12, envMapIntensity: 2.4, metalness: .85, emissiveIntensity: .5 }).emissive.set(0xc88420), m.color.set(0xffdc7a); else if (/mirror/i.test(n)) Object.assign(m, { metalness: 1, roughness: .15 }).color.set(0xffc246); else if (/FoilLayer|PURPLEY/.test(n)) Object.assign(m, { metalness: .75, roughness: .32, envMapIntensity: 1.3 }).color.set(/PURPLEY/.test(n) ? 0xb98cb0 : 0xaaa6bb); else if (/silver|bracket/i.test(n)) Object.assign(m, { metalness: .9, roughness: .35 }); else if (/SolarPanel/.test(n)) Object.assign(m, { metalness: .4, roughness: .2 }); },
    parker(m) { if (/foil/.test(m.name)) Object.assign(m, { metalness: 1, roughness: .28, envMapIntensity: 1.6 }); else if (/base metal/.test(m.name)) Object.assign(m, { metalness: .9, roughness: .35 }); },
    voyager(m) { m.roughness = .42; m.metalness = .15; },
    iss(m) { m.flatShading = true; if (/^ELC_Base$|IROSA/.test(m.name)) Object.assign(m, { metalness: .45, roughness: .3, envMapIntensity: 1.6 }); },
    rover(m) { m.color.multiplyScalar(.8); m.envMapIntensity = .75; },
    rocket(m) { m.roughness = .34; if (/blinn[46]SG|initial/.test(m.name)) { Object.assign(m, { metalness: .9, roughness: .38 }); m.color.multiplyScalar(.62); } else m.color.multiplyScalar(.86); },
  };
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); loader.register(p => { p.textureLoader = new T.TextureLoader(p.options.manager); return { name: 'plain-img' }; }); // <img> 로 읽어야 어디서나 열려요
  const read = id => { if (!files.has(id)) files.set(id, loader.loadAsync(`models/${FILE[id]}.glb`).then(q => { const g = q.scene; g.traverse(o => { if (!o.isMesh) return; const m = o.material; if (!m.userData.done) { m.userData.done = true; shine(m, 1); TUNE[id](m); if (m.map) m.map.anisotropy = 8; } }); g.updateMatrixWorld(true); const b = new T.Box3().setFromObject(g), c = b.getCenter(new V3()), s = b.getSize(new V3()); g.position.sub(c); return done.set(id, { g, s }).get(id); }).catch(e => { files.delete(id); throw e; })); return files.get(id); };

  // 모형마다 자세와 크기: [가장 긴 쪽 길이, 회전 x y z]
  const POSE = { voyager: [9.2, 0, 0, 0], iss: [5.3, 0, Math.PI / 2, 0], rover: [2.9, 0, 0, 0], webb: [4.6, 0, 0, 0], parker: [4.4, 0, 0, 0], rocket: [2.75, -Math.PI / 2, 0, 0] };
  function dress(id, { g, s }) { const [L, x, y, z] = POSE[id], k = L / Math.max(s.x, s.y, s.z), a = g.clone(), h = new T.Group(), out = new T.Group(); h.add(a); h.scale.setScalar(k); h.rotation.set(x, y, z); out.add(h); out.userData.nasa = true; out.userData.size = s.clone().multiplyScalar(k); return out; }
  /* ---------- 화성 땅: 모래 물결과 돌멩이 ---------- */
  function mars() {
    const g = new T.Group(), n2 = (x, y) => { const f = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b); return (f(i, j) * (1 - u) + f(i + 1, j) * u) * (1 - w) + (f(i, j + 1) * (1 - u) + f(i + 1, j + 1) * u) * w; }, fbm = (x, y) => .55 * n2(x, y) + .28 * n2(x * 2.1, y * 2.1) + .17 * n2(x * 4.4, y * 4.4);
    const R = 15, geo = new T.CircleGeometry(R, 120, 0); const q = new T.PlaneGeometry(R * 2, R * 2, 130, 130); geo.dispose(); q.rotateX(-Math.PI / 2); const P = q.attributes.position, high = (x, z) => { const r = Math.hypot(x, z), k = Math.min(1, Math.max(0, (r - 1.7) / 2.5)); return (fbm(x * .7 + 9, z * .7) - .5) * .5 * k + (Math.sin(z * 5 + fbm(x, z) * 9) * .012) * Math.min(1, .25 + k) - r * r / 80; }; for (let i = 0; i < P.count; i++) P.setY(i, high(P.getX(i), P.getZ(i)) - .008); q.computeVertexNormals();
    const sand = canvas(1024, 1024, (c, w) => { const im = c.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const X = x / w * 30, Y = y / w * 30, a = fbm(X * .6, Y * .6), b = fbm(X * 5, Y * 5), k = .62 + a * .42 + (b - .5) * .4 + (rnd() - .5) * .13, r = Math.hypot(x / w - .5, y / w - .5) * 2, i = (y * w + x) * 4; im.data.set([192 * k, 104 * k, 66 * k, 255 * Math.min(1, Math.max(0, (.97 - r) / .4))], i); } c.putImageData(im, 0, 0); });
    const floor = new T.Mesh(q, mat(0xffffff, 0, .95, { map: sand, transparent: true, envMapIntensity: .35 })); floor.receiveShadow = true; g.add(floor);
    const kinds = [0, 1, 2].map(() => { const s = new T.IcosahedronGeometry(1, 2), p = s.attributes.position, o = rnd() * 50; for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i), k = .62 + .75 * fbm(v.x * 1.4 + o, v.y * 1.4 + v.z * 1.9 + o); p.setXYZ(i, v.x * k * 1.15, v.y * k * .68, v.z * k); } s.computeVertexNormals(); return s; });
    const rm = mat(0x9a5a3e, 0, .92, { flatShading: true, envMapIntensity: .4 }), M4 = new T.Matrix4(), Q = new T.Quaternion(); kinds.forEach(k => { const n = 75, o = new T.InstancedMesh(k, rm, n); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = 1.75 + Math.pow(rnd(), .8) * 8.5, s = .022 + Math.pow(rnd(), 5) * .24 * Math.min(1, r / 3), x = Math.cos(a) * r, z = Math.sin(a) * r; Q.setFromEuler(new T.Euler(rnd() * .5, rnd() * 6.28, rnd() * .5)); M4.compose(new V3(x, high(x, z) + s * .15, z), Q, new V3(s, s, s)); o.setMatrixAt(i, M4); } o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); }); return g;
  }
  /* ---------- 로켓 불꽃 ---------- */
  function plume(r, l) {
    const g = new T.Group(), one = (r0, r1, len, a, b, k) => { const c = new T.CylinderGeometry(1, 1, 1, 40, 24, true); const m = new T.Mesh(c, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: g.userData.t ||= { value: 0 }, a: { value: new T.Color(a) }, b: { value: new T.Color(b) }, k: { value: k }, s: { value: new V3(r0, r1, len) } }, vertexShader: 'uniform vec3 s;uniform float t;varying float v;varying vec3 n,w;void main(){v=.5-position.y;float r=mix(s.x,s.y,sin(min(v*1.7,1.57)))*(1.-smoothstep(.55,1.,v)*.55);r*=1.+.05*sin(v*26.-t*38.);vec4 p=modelMatrix*vec4(position.x*r,position.z*r,v*s.z,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*vec3(position.x,position.z,.12));gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'uniform vec3 a,b;uniform float k,t;varying float v;varying vec3 n,w;void main(){float e=.75*smoothstep(0.,.55,abs(dot(normalize(n),normalize(cameraPosition-w))));float f=e*pow(1.-v,1.15)*smoothstep(0.,.03,v)*k*(.88+.12*sin(t*61.+v*14.));gl_FragColor=vec4(mix(a,b,smoothstep(0.,.55,v))*f,f);}' })); m.frustumCulled = false; return m; };
    g.add(one(r * .95, r * 1.9, l, 0xffa040, 0xff4a10, 1.1), one(r * .8, r * 1.1, l * .72, 0xffe0a0, 0xff8a2c, 1.4)); for (const [x, y] of [[0, 0], [.6, .6], [-.6, .6], [.6, -.6], [-.6, -.6]]) { const c = one(r * .3, r * .34, l * .5, 0xffffff, 0xffd080, 1.8); c.position.set(x * r, y * r, 0); g.add(c); }
    const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { r: { value: r * 9 } }, vertexShader: 'uniform float r;varying vec2 q;void main(){q=position.xy*2.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*r;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 q;void main(){float d=length(q);if(d>1.)discard;gl_FragColor=vec4(mix(vec3(1.,.42,.1),vec3(1.,.9,.7),exp(-d*7.)),(exp(-d*4.5)*.8)*(1.-d));}' })); glow.position.z = r * 1.6; glow.frustumCulled = false; g.add(glow); return g;
  }

  return {
    preload: id => FILE[id] && read(id).catch(() => {}),
    /** 모형을 만들어 put 에 넘겨요. 파일을 읽는 동안은 wait(true) */
    get(id, put, wait) { if (!FILE[id]) return put(id === 'danuri' ? danuri() : plane()); if (done.has(id)) return put(dress(id, done.get(id))); wait?.(true); read(id).then(q => { wait?.(false); put(dress(id, q)); }, () => { wait?.(false); put(old[id]()); }); },
    env, mars, plume,
  };
}
