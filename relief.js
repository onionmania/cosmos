// 울퉁불퉁한 천체와 돌멩이의 모양
export const THIN = { uranus: { col: [.62, .74, .78], in: 1.55, out: 2.06, b: [[1.637, .002, .4], [1.652, .002, .35], [1.666, .002, .4], [1.75, .003, .55], [1.786, .003, .5], [1.834, .002, .35], [1.863, .003, .5], [1.89, .003, .55], [2.0, .009, .95]] }, neptune: { col: [.5, .55, .66], in: 1.6, out: 2.6, b: [[1.7, .02, .05], [2.15, .004, .3], [2.54, .005, .34], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]] } };
// 가까이서 보이는 잔무늬 [거친 정도, 구덩이, 촘촘함]
export const DETAIL = { mercury: [.5, .6, 17], venus: [.7, .15, 11], moon: [.5, .6, 20], mars: [.7, .3, 16], phobos: [.8, .5, 10], deimos: [.8, .45, 8], vesta: [.9, .5, 15], ceres: [.7, .75, 16], io: [.7, 0, 9], europa: [.6, .08, 13], ganymede: [.7, .55, 18], callisto: [.7, .8, 18], mimas: [.6, .7, 14], enceladus: [.6, .2, 14], rhea: [.7, .8, 15], iapetus: [.6, .7, 16], miranda: [1, .6, 12], titania: [.9, .75, 13], oberon: [.9, .8, 13], triton: [1.1, .2, 12], pluto: [.6, .25, 16], charon: [.9, .6, 13], haumea: [.8, .4, 7], makemake: [.8, .45, 10], eris: [.7, .5, 10], halley: [1.6, .7, 4.5], tethys: [.6, .75, 15], dione: [.6, .6, 15], hyperion: [1, .6, 9], ariel: [.8, .55, 14], umbriel: [.7, .75, 14], proteus: [.9, .8, 11], eros: [1, .5, 9], bennu: [2, .15, 9] };

const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k), l = (p, q, t) => p + (q - p) * t; return l(l(l(hash(i, j, k), hash(i + 1, j, k), a), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b), l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c); };
const rough = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1) * .28 + noise(x * 4.3, y * 4.3, z * 4.3) * .17 - .5;
const craters = (seed, n, big, small) => { const r = dice(seed); return Array.from({ length: n }, () => { const u = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - u * u), q = small + (big - small) * Math.pow(r(), 3.5); return [s * Math.cos(a), u, s * Math.sin(a), q]; }); };
const dent = (list, x, y, z) => { let h = 0; for (const [a, b, c, r] of list) { const d = Math.hypot(x - a, y - b, z - c) / r; if (d < 1) h += r * (d * d - 1) * .34 + r * .13 * d ** 4; else if (d < 2) h += r * .13 * Math.exp(-(d - 1) * 4); } return h; };

export function smoothSeam(T, g, W, H) { // 이음매의 법선을 맞춤
  g.computeVertexNormals(); const n = g.attributes.normal, v = new T.Vector3(), w = new T.Vector3();
  for (let r = 0; r <= H; r++) { const a = r * (W + 1), b = a + W; v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
}
const W = 200, H = 128;
export function lump(T, [x, y, z, amount], id) { // 감자 모양 천체
  const g = new T.SphereGeometry(1, W, H), p = g.attributes.position, v = new T.Vector3(), o = id.length * 7.7, pits = { phobos: craters(3, 46, .34, .05), deimos: craters(8, 16, .3, .06), halley: craters(5, 30, .4, .07), haumea: [], hyperion: craters(11, 120, .34, .09), eros: craters(17, 26, .34, .06), bennu: craters(23, 12, .2, .05), proteus: craters(29, 26, .5, .08) }[id] || craters(1, 40, .3, .05), fine = { phobos: .05, deimos: .035, halley: .2, haumea: .012, hyperion: .07, eros: .05, bennu: .1, proteus: .05 }[id] ?? .04;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let k = 1 + amount * (Math.sin(v.x * 2.3 + 1) * Math.cos(v.y * 2.7 + v.z) + .5 * Math.sin(v.z * 5.1 + v.x * 3) * Math.cos(v.y * 4.3) - .4 * Math.exp(-6 * ((v.x - .5) ** 2 + (v.y - .3) ** 2 + (v.z - .8) ** 2)));
    k += dent(pits, v.x, v.y, v.z) + fine * rough(v.x * 3.1 + o, v.y * 3.1, v.z * 3.1 - o); if (id === 'halley') k *= 1 - .2 * Math.exp(-(((v.x - .12) / .26) ** 2)); // 땅콩처럼 잘록한 허리
    if (id === 'hyperion') k += dent(pits, v.x, v.y, v.z) * .7; if (id === 'eros') { k *= 1 - .24 * Math.exp(-(((v.x + .05) / .34) ** 2)); } // 구멍 숭숭, 잘록한 허리
    if (id === 'bennu') { const q = Math.hypot(v.x, v.z), s = noise(v.x * 9 + 3, v.y * 9, v.z * 9); k *= .42 + .58 * 1.18 / (q + Math.abs(v.y) * .98); k += Math.max(0, s - .62) * .22; } // 팽이 모양과 바윗돌
    p.setXYZ(i, v.x * x * k, v.y * y * k, v.z * z * k);
  }
  smoothSeam(T, g, W, H); return g;
}
/* 베스타: NASA 돈(Dawn) 탐사선이 잰 진짜 높낮이 */
export async function vesta(T, mesh) {
  const im = new Image(); im.src = 'tex/vesta_h.png'; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, c.width, c.height).data, w = c.width, h = c.height, at = (i, j) => { const n = (Math.min(h - 1, Math.max(0, j)) * w + (i + w) % w) * 4; return .8 + .35 * (d[n] * 256 + d[n + 1]) / 65535; };
  const g = new T.SphereGeometry(1, 320, 200), p = g.attributes.position, uv = g.attributes.uv, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { const X = uv.getX(i) * w - .5, Y = (1 - uv.getY(i)) * h - .5, a = Math.floor(X), b = Math.floor(Y), s = X - a, t = Y - b, r = (at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t; v.fromBufferAttribute(p, i).multiplyScalar(1 + (r - 1) * 1.35); p.setXYZ(i, v.x * 1.03, v.y, v.z); }
  smoothSeam(T, g, 320, 200); mesh.geometry.dispose(); mesh.geometry = g;
}
/* 돌멩이: 깨지고 파인 바위 */
export function rock(T, seed, detail) {
  const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, r = dice(seed), k = [1 + r() * .45, .62 + r() * .3, .75 + r() * .3], o = r() * 60, cuts = Array.from({ length: 7 }, () => [...craters(r() * 1e6 | 0, 1, 1, 1)[0].slice(0, 3), .66 + r() * .26]), pits = craters(seed + 5, 9, .5, .14), v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let q = 1; for (const [a, b, c, d] of cuts) { const n = v.x * a + v.y * b + v.z * c; if (n > d) q = Math.min(q, d / n); } q = q * .8 + .2 + dent(pits, v.x, v.y, v.z) * .9 + rough(v.x * 2.4 + o, v.y * 2.4, v.z * 2.4) * .34; p.setXYZ(i, v.x * q * k[0], v.y * q * k[1], v.z * q * k[2]); }
  // 이웃한 면끼리 부드럽게 (면마다 점이 따로 있어서 같은 자리끼리 법선을 모아요)
  g.computeVertexNormals(); const n = g.attributes.normal, m = new Map(), key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; for (let i = 0; i < p.count; i++) { const q = key(i); v.fromBufferAttribute(n, i); m.has(q) ? m.get(q).add(v) : m.set(q, v.clone()); } for (let i = 0; i < p.count; i++) { const q = v.copy(m.get(key(i))).normalize(); n.setXYZ(i, q.x, q.y, q.z); } return g;
}
export function stone(T, [r, g, b]) { // 돌 무늬 그림과 울퉁불퉁한 정도
  const S = 256, make = f => { const c = document.createElement('canvas'); c.width = c.height = S; const q = c.getContext('2d'), im = q.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = x / S * 6.2832, n = rough(Math.cos(a) * 3 + 9, y / S * 9, Math.sin(a) * 3), m = rough(Math.cos(a) * 11, y / S * 30, Math.sin(a) * 11 + 4); im.data.set(f(n, m), (y * S + x) * 4); } q.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; return t; };
  const map = make((n, m) => { const k = 1 + n * .9 + m * .5; return [r * k, g * k, b * k, 255]; }); map.colorSpace = T.SRGBColorSpace; return { map, bumpMap: make((n, m) => { const k = 128 + n * 150 + m * 110; return [k, k, k, 255]; }) };
}
