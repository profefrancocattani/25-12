// El cuerpo de los náufragos: esqueleto, ropa, manos y cara, armados por código en tres niveles de detalle.
// Todo el cuerpo es una sola malla con huesos, así cada personaje cuesta un solo dibujo.
import * as THREE from 'three';
import { clamp, lerp, smooth, makeRng } from '../juego/util.js';
import { caja, cil, bola, toro, poner, pintar, plano } from './malla.js';
import { pincel } from './isla3d.js';

// ---------- Esqueleto: [nombre, padre, x, y, z] con el cuerpo parado, pies en y = 0, mirando hacia -z ----------
export const LARGO = { muslo: 0.41, canilla: 0.4, tobillo: 0.09, brazo: 0.29, ante: 0.265 };
const HUESOS = [
  ['cadera', -1, 0, 0.92, 0], ['torso', 0, 0, 1.04, 0], ['pecho', 1, 0, 1.22, 0.01], ['cabeza', 2, 0, 1.49, 0.005], ['ojos', 3, 0, 1.632, -0.1],
  ['brazoI', 2, -0.195, 1.405, 0.01], ['anteI', 5, -0.195, 1.115, 0.01], ['manoI', 6, -0.195, 0.85, 0.01],
  ['brazoD', 2, 0.195, 1.405, 0.01], ['anteD', 8, 0.195, 1.115, 0.01], ['manoD', 9, 0.195, 0.85, 0.01],
  ['musloI', 0, -0.1, 0.9, 0], ['canillaI', 11, -0.1, 0.49, 0], ['pieI', 12, -0.1, 0.09, 0], ['musloD', 0, 0.1, 0.9, 0], ['canillaD', 14, 0.1, 0.49, 0], ['pieD', 15, 0.1, 0.09, 0],
  ['mochila', 2, 0, 1.38, 0.13], ['faldon', 0, 0, 0.98, 0.12], ['cola', 2, 0.05, 1.45, 0.09], ['cola2', 19, 0.05, 1.27, 0.12],
];
export const B = { cadera: 0, torso: 1, pecho: 2, cabeza: 3, ojos: 4, brazoI: 5, anteI: 6, manoI: 7, brazoD: 8, anteD: 9, manoD: 10, musloI: 11, canillaI: 12, pieI: 13, musloD: 14, canillaD: 15, pieD: 16, mochila: 17, faldon: 18, cola: 19, cola2: 20 };
const INV = HUESOS.map(h => new THREE.Matrix4().makeTranslation(-h[2], -h[3], -h[4]));
export function esqueleto() {
  const L = HUESOS.map(h => { const b = new THREE.Bone(), p = h[1] < 0 ? [0, 0, 0] : HUESOS[h[1]].slice(2); b.position.set(h[2] - p[0], h[3] - p[1], h[4] - p[2]); return b; });
  HUESOS.forEach((h, i) => { if (h[1] >= 0) L[h[1]].add(L[i]); }); return new THREE.Skeleton(L, INV);
}

// ---------- Taller: junta tubos y piezas con su color, su material y sus huesos ----------
// Material de cada pieza, guardado en el alfa del color: decide el brillo, la trama y cuánto se moja.
export const PIEL = 0, TELA = 0.34, GOMA = 0.67, METAL = 1;
const K = new THREE.Color(), V = new THREE.Vector3();
class Taller {
  constructor(n) { this.n = n; this.p = []; this.c = []; this.h = []; this.w = []; this.i = []; this.nor = []; this.liso = []; }
  vert(x, y, z, r, g, b, m, h) {
    this.p.push(x, y, z); this.c.push(clamp(r, 0, 1) * 65535, clamp(g, 0, 1) * 65535, clamp(b, 0, 1) * 65535, m * 65535); this.nor.push(0, 0, 0);
    let s = 0; for (let k = 1; k < h.length; k += 2) s += h[k]; const u = [0, 0, 0, 0], q = [0, 0, 0, 0]; let t = 255; for (let k = 0; k < 4 && k * 2 < h.length; k++) { u[k] = h[k * 2]; q[k] = Math.round(h[k * 2 + 1] / s * 255); t -= q[k]; } q[0] += t; this.h.push(...u); this.w.push(...q); return this.p.length / 3 - 1;
  }
  // Tubo de anillos: r = [y, rx, rz, cx, cz, brillo, color]. El peso de cada punto sale de una función de su posición.
  tubo(anillos, col, mat, peso, op = {}) {
    const n = op.seg || [6, 8, 12][this.n], A = [], q = op.cuad || 1, a0 = op.a0 ?? 0, a1 = op.a1 ?? Math.PI * 2, abre = a1 - a0 < 6.28, N = abre ? n + 1 : n;
    for (const [y, rx, rz, cx = 0, cz = 0, k = 1, c2] of anillos) {
      K.set(c2 ?? col); const { r, g, b } = K, F = []; for (let j = 0; j < N; j++) {
        const a = a0 + (a1 - a0) * j / n, ca = Math.cos(a), sa = Math.sin(a), e = q === 1 ? 1 : 1 / Math.pow(Math.pow(Math.abs(ca), 2 * q) + Math.pow(Math.abs(sa), 2 * q), 1 / (2 * q)), o = op.onda && this.n > 0 ? 1 + op.onda(a, y) : 1, s = op.eje === 'z';
        const u = ca * rx * e * o, v = sa * rz * e * o, x = cx + u, Y = s ? cz + v : y + (op.dy ? op.dy(a, A.length) : 0), z = s ? y : cz + v, pl = op.piso !== undefined ? Math.max(op.piso, Y) : Y; F.push(this.vert(x, pl, z, r * k, g * k, b * k, mat, peso(x, pl, z)));
      } A.push(F);
    }
    const da = op.inv ? 1 : 0, cara = (a, b, c) => (da ? this.i.push(a, c, b) : this.i.push(a, b, c)), sube = (anillos[anillos.length - 1][0] > anillos[0][0]) !== (op.eje === 'z');
    for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j < n; j++) { const a = A[i][j], b = A[i][(j + 1) % N], c = A[i + 1][j], d = A[i + 1][(j + 1) % N]; if (sube) { cara(a, c, b); cara(b, c, d); } else { cara(a, b, c); cara(b, d, c); } }
    const tapa = (F, i, arr) => { const [y, , , cx = 0, cz = 0, k = 1, c2] = anillos[i]; K.set(c2 ?? col); const z = op.eje === 'z', o = this.vert(cx, z ? cz : y, z ? y : cz, K.r * k, K.g * k, K.b * k, mat, peso(cx, z ? cz : y, z ? y : cz)); for (let j = 0; j < n; j++) { const a = F[j], b = F[(j + 1) % N]; if (arr === sube) cara(o, b, a); else cara(o, a, b); } };
    if (op.tapa0) tapa(A[0], 0, false); if (op.tapa1) tapa(A[A.length - 1], anillos.length - 1, true); return A;
  }
  // Pieza rígida hecha con las ayudas de siempre, pegada a un hueso (o a dos).
  pieza(g, mat, h, liso = false) { const p = g.attributes.position, c = g.attributes.color, H = Array.isArray(h) ? h : [h, 1], o = this.p.length / 3; for (let i = 0; i < p.count; i++) { this.vert(p.getX(i), p.getY(i), p.getZ(i), c.getX(i), c.getY(i), c.getZ(i), mat, H); this.i.push(o + i); } void liso; g.dispose(); }
  // Cinta apoyada sobre una superficie: costuras, correas, bandas y cierres.
  cinta(pts, ancho, e, col, mat, sup, peso, k = 1) {
    K.set(col).multiplyScalar(k); const Q = pts.map(q => sup(...q)), A = []; for (let i = 0; i < Q.length; i++) {
      const [p, nx, nz] = Q[i], a = Q[Math.max(0, i - 1)][0], b = Q[Math.min(Q.length - 1, i + 1)][0]; let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const sx = -dy * nz, sy = dx * nz - dz * nx, sz = dy * nx, m = Math.hypot(sx, sy, sz) || 1, F = [];
      for (const [s, h] of [[-1, 0], [-1, e], [1, e], [1, 0]]) { const u = s * ancho / 2 / m, x = p[0] + sx * u + nx * h, y = p[1] + sy * u, z = p[2] + sz * u + nz * h; F.push(this.vert(x, y, z, K.r, K.g, K.b, mat, peso(x, y, z))); } A.push(F);
    } for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j < 3; j++) { const a = A[i][j], b = A[i][j + 1], c = A[i + 1][j], d = A[i + 1][j + 1]; this.i.push(a, c, b, b, c, d); }
  }
  geometria() {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(this.c), 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.h), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(this.w), 4, true));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeVertexNormals(); g.todo = this.i.length; return g;
  }
}

// ---------- Pesos: qué hueso mueve cada punto, con mezcla en las articulaciones ----------
const mezcla2 = (a, b, y, y0, y1) => { const t = smooth(y0, y1, y); return t <= 0 ? [a, 1] : t >= 1 ? [b, 1] : [a, 1 - t, b, t]; };
const pesoTronco = (x, y) => (y < 1.13 ? mezcla2(B.cadera, B.torso, y, 0.96, 1.1) : mezcla2(B.torso, B.pecho, y, 1.13, 1.27));
const pesoCuello = (x, y) => mezcla2(B.pecho, B.cabeza, y, 1.47, 1.53);
const pesoPierna = s => (x, y) => { const m = s < 0 ? B.musloI : B.musloD; return y > 0.8 ? mezcla2(m, B.cadera, y, 0.82, 0.98) : y > 0.4 ? mezcla2(m + 1, m, y, 0.43, 0.55) : mezcla2(m + 2, m + 1, y, 0.07, 0.14); };
const pesoBrazo = s => (x, y) => { const m = s < 0 ? B.brazoI : B.brazoD; return y > 1.25 ? (Math.abs(x) < 0.17 ? [m, 0.55, B.pecho, 0.45] : [m, 1]) : y > 0.95 ? mezcla2(m + 1, m, y, 1.06, 1.17) : mezcla2(m + 2, m + 1, y, 0.83, 0.88); };
const pesoFalda = largo => (x, y, z) => { const t = smooth(1.0, Math.max(largo, 0.8), y), l = clamp(x / 0.07, -1, 1), at = smooth(0.0, 0.15, z), k = t * lerp(0.86, 0.2, at); return [B.cadera, 1 - k - 0.56 * t * at, B.musloI, k * (0.5 - l / 2), B.musloD, k * (0.5 + l / 2), B.faldon, 0.56 * t * at]; };
const fijo = h => () => [h, 1];

// ---------- Cada personaje sale de su número: colores, prendas, sombrero, pelo y mochila ----------
const PILOTO = [0xf2b632, 0xcf3a2b, 0x2f8f8a, 0x4f7fa8, 0x7a9a58, 0xb5607a, 0xe07b3a, 0x6b5b95, 0xd9d2c0, 0x3d5a6c];
// En la batalla cada bando lleva sus colores; en todos contra todos, cada uno el suyo.
const UNI = [{ c: [0xf2b01e, 0xe79a16, 0xf6c23c], pan: [0x2b3a4a, 0x3a3028, 0x33424c], lana: [0x23364a, 0xf1ece0, 0xf2b01e], bota: [0x26302f, 0x3a2a24] }, { c: [0x2f78c8, 0x2a64ac, 0x4a8ed6], pan: [0x3b3f46, 0x2d3238, 0x4a4038], lana: [0xf1ece0, 0xc9d6e2, 0x24548e], bota: [0x26302f, 0x4a3226] }];
export const clave = a => (a.bando != null ? 'b' + a.bando + '.' : a.vos ? 'y' : '') + a.id;
export const colorDe = a => (a.bando != null ? UNI[a.bando].c[a.id % 3] : a.vos ? 0xff5a1f : PILOTO[a.id % PILOTO.length]);
const TEZ = [0xf0c8a0, 0xd9a066, 0xa8703f, 0x7a4a2b, 0xe8b48a, 0x5e3a24], PANT = [0x3a4650, 0x54483e, 0x2f4a4a, 0x5a4a5c, 0x6b5a3c, 0x2d3640], LANA = [0xd63a26, 0x2f6b66, 0xf1ece0, 0x3f5f88, 0xe08a1e, 0x5b4a78, 0x7a3b2e], PELO = [0x2a1d18, 0x4a2f20, 0x8a5a30, 0xb9843c, 0x1b1a1e, 0x9a9a98, 0x7a3218], BOTA = [0x26302f, 0xd9a52c, 0x2f4a3a, 0x3a2a24], GUANTE = [0x7b5236, 0x2c3338, 0xb98a3a, 0x40584a];
export function ficha(a) {
  const r = makeRng(a.id * 977 + 31), e = l => l[Math.floor(r() * l.length)]; for (let i = 0; i < 3; i++) r();
  const f = { c: colorDe(a), piel: e(TEZ), pan: e(PANT), lana: e(LANA), lana2: e(LANA), pelo: e(PELO), bota: e(BOTA), mano: e(GUANTE), guantes: r() < 0.6, saco: a.id % 3, gorro: (a.id * 5 + 2) % 7, bolso: (a.id * 2 + 1) % 3, barba: r() < 0.42 ? 1 + Math.floor(r() * 3) : 0, bufanda: r() < 0.55, lentes: r() < 0.16, ancho: 0.94 + r() * 0.13, cara: 0.95 + r() * 0.1, nariz: 0.8 + r() * 0.5, polaina: r() < 0.4, r: r() };
  if (a.bando != null) { const u = UNI[a.bando]; f.pan = u.pan[(a.id >> 1) % 3]; f.lana = u.lana[(a.id >> 2) % 3]; f.lana2 = u.c[0]; f.bota = u.bota[a.id % 2]; f.bufanda = true; } else if (a.vos) Object.assign(f, { gorro: 1, lana: 0x1f5f66, lana2: 0xf1ece0, saco: 0, bolso: 0, bufanda: true, bota: 0x26302f, guantes: true, mano: 0x7b5236, pan: 0x2d3f4a, ancho: 1 }); return f;
}
const osc = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

// Silueta del tronco: [y, ancho, fondo, corrimiento]. De acá salen el saco y todo lo que va apoyado encima.
const TRONCO = [[0.88, 0.196, 0.152, 0.004], [0.96, 0.188, 0.14, 0.004], [1.03, 0.174, 0.126, 0.002], [1.1, 0.179, 0.13, 0], [1.18, 0.196, 0.14, 0], [1.27, 0.212, 0.146, 0.004], [1.34, 0.21, 0.138, 0.008], [1.395, 0.178, 0.116, 0.012], [1.435, 0.118, 0.092, 0.012], [1.465, 0.088, 0.084, 0.01]];
const medida = y => { let i = 0; while (i < TRONCO.length - 2 && y > TRONCO[i + 1][0]) i++; const a = TRONCO[i], b = TRONCO[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };
const pliegue = (a, y) => 0.022 * Math.sin(a * 5 + y * 34) + 0.014 * Math.sin(a * 9 - y * 58);
const CUA = 1.12;

// n: 0 lejos, 1 a media distancia, 2 cerca.
export function vestir(f, n) {
  const T = new Taller(n), A = f.ancho, c = f.c, c2 = osc(c, 0.74), c3 = osc(c, 0.52), H = 0xf1ece0, largo = f.saco === 1 ? 0.84 : f.saco === 0 ? 0.64 : 0.72;
  const sup = (y, a, e = 0.004) => { const [rx, rz, cz] = medida(y), ca = Math.cos(a), sa = Math.sin(a), q = 1 / Math.pow(Math.pow(Math.abs(ca), 2 * CUA) + Math.pow(Math.abs(sa), 2 * CUA), 1 / (2 * CUA)), w = 1 + pliegue(a, y) * (n > 0 ? 1 : 0); let nx = ca / rx, nz = sa / rz; const l = Math.hypot(nx, nz); nx /= l; nz /= l; return [[ca * rx * A * q * w + nx * e, y, cz + sa * rz * q * w + nz * e], nx, nz]; };
  const F = -Math.PI / 2, rec = (y0, y1, a, m = 5) => Array.from({ length: m }, (_, i) => [lerp(y0, y1, i / (m - 1)), a]), vuelta = (y, a0, a1, m) => Array.from({ length: m }, (_, i) => [y, lerp(a0, a1, i / (m - 1))]);

  // Tronco y faldón del saco
  T.tubo(TRONCO.map(([y, rx, rz, cz], i) => [y, rx * A * (i < 2 ? 0.92 : 1), rz * (i < 2 ? 0.92 : 1), 0, cz, [0.72, 0.78, 0.8, 0.9, 1, 1.05, 1.04, 0.98, 0.86, 0.8][i]]).filter((_, i) => n || i % 2 === 0 || i === 9), c, TELA, pesoTronco, { cuad: CUA, onda: pliegue, seg: [7, 10, 16][n] });
  const vuelo = f.saco === 1 ? 0.022 : 0.05, An = [[0.99, 0.186 * A, 0.138, 0, 0.004, 0.86]]; for (let i = 1; i <= (n ? 4 : 2); i++) { const t = i / (n ? 4 : 2); An.push([lerp(0.99, largo, t), (0.19 + vuelo * t) * A, 0.142 + vuelo * t * 0.9, 0, 0.004, lerp(0.94, 0.8, t)]); } const ond = (a, y) => 0.05 * smooth(0.95, largo, y) * Math.sin(a * 7 + 1);
  T.tubo(An, c, TELA, pesoFalda(largo), { cuad: CUA, onda: ond, seg: [7, 10, 16][n] }); if (n) T.tubo(An.slice(1).map(q => [q[0], q[1] * 0.965, q[2] * 0.96, 0, 0.004, 0.4]), c2, TELA, pesoFalda(largo), { cuad: CUA, onda: ond, inv: true, seg: [7, 10, 16][n] });
  T.tubo([[0.98, 0.13, 0.105, 0, 0, 0.7], [0.9, 0.175, 0.125, 0, 0, 0.6], [0.83, 0.16, 0.112, 0, 0, 0.5], [0.8, 0.08, 0.07, 0, 0, 0.45]], f.pan, TELA, fijo(B.cadera), { tapa1: true, seg: [6, 8, 10][n] });
  // Cuello de lana y cuello del saco
  T.tubo([[1.43, 0.066, 0.064, 0, 0.006, 0.7], [1.472, 0.076, 0.079, 0, 0.002, 1], [1.505, 0.072, 0.076, 0, -0.002, 1.05], [1.515, 0.062, 0.066, 0, -0.002, 0.7]], f.lana, TELA, pesoCuello, { onda: (a, y) => (n > 1 ? 0.012 * Math.sin(a * 7) : 0), seg: [6, 8, 14][n] });
  if (n) T.tubo([[1.42, 0.125 * A, 0.105, 0, 0.012, 0.9], [1.475, 0.112, 0.108, 0, 0.012, 1.02], [1.5, 0.122, 0.12, 0, 0.018, 1.05], [1.468, 0.104, 0.1, 0, 0.012, 0.6]], c2, TELA, fijo(B.pecho), { a0: F + 0.42, a1: F + Math.PI * 2 - 0.42, seg: [6, 8, 12][n] });

  // Piernas: pantalón con rodillera, botas de caña alta con suela
  const lana = f.polaina ? f.lana2 : osc(f.bota, 1.5), pie = f.bota === 0xd9a52c ? 0x2a2624 : osc(f.bota, 0.55), arr = (a, y) => 0.028 * Math.sin(a * 4 + y * 60) + (y < 0.5 && y > 0.3 ? 0.03 * Math.sin(y * 120 + a) : 0);
  for (const s of [-1, 1]) {
    const x = s * 0.1, P = pesoPierna(s), m = s < 0 ? B.musloI : B.musloD; T.tubo([[0.94, 0.06, 0.08, x, 0.002, 0.55], [0.86, 0.076, 0.09, x, 0.002, 0.7], [0.74, 0.083, 0.094, x, 0, 0.85], [0.6, 0.076, 0.086, x, -0.002, 0.98], [0.53, 0.071, 0.08, x, -0.006, 1.02], [0.48, 0.07, 0.078, x, -0.006, 0.9], [0.42, 0.069, 0.076, x, 0.004, 0.95], [0.34, 0.07, 0.078, x, 0.008, 0.75]].filter((_, i) => n || i % 2 === 1), f.pan, TELA, P, { onda: arr, seg: [6, 8, 11][n] });
    T.tubo([[0.375, 0.08, 0.088, x, 0.006, 1.1, lana], [0.345, 0.081, 0.089, x, 0.006, 1, lana], [0.342, 0.077, 0.084, x, 0.006, 0.9], [0.26, 0.07, 0.076, x, 0.008, 1], [0.17, 0.058, 0.064, x, 0.008, 0.95], [0.1, 0.054, 0.066, x, 0.008, 0.9], [0.05, 0.05, 0.062, x, 0.01, 0.8]].filter((_, i) => n || ![1, 3, 5].includes(i)), f.bota, GOMA, P, { seg: [6, 8, 11][n] });
    const emp = [[0.088, 0.036, 0.042, x, 0.052, 0.85], [0.06, 0.049, 0.056, x, 0.062, 0.95], [-0.01, 0.053, 0.062, x, 0.066, 1], [-0.07, 0.056, 0.05, x, 0.054, 1.05], [-0.13, 0.059, 0.041, x, 0.046, 1.08], [-0.175, 0.054, 0.034, x, 0.042, 1.02], [-0.205, 0.034, 0.02, x, 0.036, 0.9]].filter((_, i) => n || i % 2 === 0);
    T.tubo(emp, f.bota, GOMA, fijo(m + 2), { eje: 'z', tapa0: true, tapa1: true, piso: 0.012, seg: [6, 8, 10][n] });
    if (n) { T.tubo(emp.map(q => [q[0] * 1.03, q[1] * 1.09, 0.013, x, 0.014, 1]), pie, GOMA, fijo(m + 2), { eje: 'z', tapa0: true, tapa1: true, seg: 8 }); T.pieza(caja(0.1, 0.03, 0.085, pie, x, 0.012, 0.045), GOMA, m + 2); }
    if (n > 1) { for (const z of [-0.15, -0.105, -0.06]) T.pieza(caja(0.116, 0.012, 0.018, pie, x, 0.004, z), GOMA, m + 2); T.tubo([[0.62, 0.046, 0.03, x, -0.066, 0.9], [0.575, 0.062, 0.036, x, -0.066, 1.1], [0.52, 0.064, 0.036, x, -0.066, 1.15], [0.465, 0.056, 0.032, x, -0.062, 0.95]], osc(f.pan, 1.35), TELA, P, { a0: F - 1.25, a1: F + 1.25, seg: 6 }); T.pieza(caja(0.02, 0.05, 0.03, pie, x, 0.2, 0.072), GOMA, m + 1);
      if (s > 0 || f.r < 0.5) { T.pieza(caja(0.026, 0.13, 0.12, osc(f.pan, 0.86), x + s * 0.09, 0.69, 0.005, 0, 0, s * 0.06), TELA, m); T.pieza(caja(0.032, 0.036, 0.128, osc(f.pan, 1.12), x + s * 0.092, 0.75, 0.005, 0, 0, s * 0.06), TELA, m); } }
  }
  // Brazos: manga con pliegues en el codo, puño y mano
  const man = (a, y) => 0.024 * Math.sin(a * 4 + y * 70) + (Math.abs(y - 1.12) < 0.09 ? 0.035 * Math.sin(y * 150) : 0), pal = f.guantes ? f.mano : f.piel, mm = f.guantes ? TELA : PIEL;
  for (const s of [-1, 1]) {
    const x = s * 0.195 * A, P = pesoBrazo(s), m = s < 0 ? B.manoI : B.manoD; T.tubo([[1.432, 0.022, 0.04, x - s * 0.06, 0.012, 0.95], [1.414, 0.052, 0.064, x - s * 0.03, 0.01, 1.03], [1.378, 0.066, 0.079, x - s * 0.01, 0.01, 1.07], [1.31, 0.068, 0.078, x, 0.01, 1], [1.2, 0.063, 0.07, x, 0.01, 0.94], [1.13, 0.059, 0.066, x, 0.012, 0.98], [1.08, 0.058, 0.064, x, 0.01, 0.9], [1, 0.056, 0.06, x, 0.006, 0.98], [0.91, 0.052, 0.055, x, 0.006, 0.95]].filter((_, i) => n || i % 2 === 0), c, TELA, P, { onda: man, tapa0: true, seg: [6, 8, 11][n] });
    T.tubo([[0.935, 0.056, 0.059, x, 0.006, 0.95], [0.93, 0.062, 0.065, x, 0.006, 1.05], [0.888, 0.06, 0.063, x, 0.006, 1], [0.884, 0.045, 0.048, x, 0.006, 0.45]], c2, TELA, P, { seg: [6, 8, 11][n] });
    if (n) T.tubo([[0.9, 0.034, 0.04, x, 0.008, 0.8], [0.855, 0.03, 0.038, x, 0.008, 0.95]], f.guantes ? pal : f.lana, mm, P, { seg: 8 });
    // La palma mira hacia el cuerpo; los dedos cierran sobre lo que agarra.
    const q = (g, k = mm) => T.pieza(g, k, m); T.tubo([[0.868, 0.02, 0.031, x, 0.008, 0.95], [0.83, 0.024, 0.042, x, 0.006, 1.05], [0.79, 0.024, 0.044, x - s * 0.002, 0.004, 1.05], [0.768, 0.019, 0.04, x - s * 0.006, 0.004, 0.95]], pal, mm, fijo(m), { tapa0: true, tapa1: true, cuad: 1.3, seg: [5, 6, 8][n] });
    if (n > 1) for (let i = 0; i < 4; i++) { const z = 0.036 - i * 0.0215, L = [0.03, 0.036, 0.038, 0.034][i]; q(caja(0.021, L, 0.0195, pal, x - s * 0.008, 0.764 - L / 2 + 0.005, z, 0, 0, -s * 0.35)); q(caja(0.02, L * 0.9, 0.019, osc(pal, 0.94), x - s * 0.027, 0.764 - L - 0.006, z, 0, 0, -s * 1.15)); q(caja(0.018, L * 0.62, 0.018, osc(pal, 0.88), x - s * 0.05, 0.764 - L - 0.006, z, 0, 0, -s * 2.05)); }
    else q(poner(caja(0.036, 0.055, 0.08, pal), x - s * 0.02, 0.742, 0.003, 0, 0, -s * 0.75)); if (n) { q(caja(0.021, 0.045, 0.022, pal, x - s * 0.018, 0.812, -0.044, 0.45, 0, -s * 0.5)); q(caja(0.019, 0.032, 0.02, osc(pal, 0.94), x - s * 0.036, 0.782, -0.054, 0.2, 0, -s * 0.9)); }
  }

  // Cabeza
  const S = f.cara, hy = y => 1.49 + (y - 1.49) * 1.05, C = pesoCuello, piel = f.piel, som = osc(piel, 0.8); T.tubo([[1.47, 0.058, 0.062, 0, 0.006, 0.7], [1.5, 0.055, 0.06, 0, 0.004, 0.72], [1.516, 0.05 * S, 0.066, 0, -0.016, 0.82], [1.53, 0.062 * S, 0.084, 0, -0.018, 0.95], [1.555, 0.078 * S, 0.093, 0, -0.012, 1], [1.585, 0.086 * S, 0.098, 0, -0.006, 1.03], [1.615, 0.09 * S, 0.099, 0, 0, 0.98], [1.645, 0.093 * S, 0.105, 0, 0.002, 1.04], [1.68, 0.089 * S, 0.103, 0, 0.006, 1.05], [1.712, 0.072 * S, 0.084, 0, 0.01, 1], [1.735, 0.036, 0.042, 0, 0.012, 0.95]].map(q => [hy(q[0]), ...q.slice(1)]).filter((_, i) => n || i % 2 === 0), piel, PIEL, C, { tapa1: true, seg: [7, 10, 14][n] });
  const cz = (g, m = PIEL) => T.pieza(g, m, B.cabeza), ez = -0.1, ey = hy(1.62), lab = new THREE.Color(piel).lerp(new THREE.Color(0xa04038), 0.45).getHex();
  if (n) {
    const nr = f.nariz; { const g = new THREE.ConeGeometry(0.021 * (0.7 + nr * 0.3), 0.058 * nr, 5); cz(poner(pintar(g, piel), 0, hy(1.598), ez - 0.012, 0.28, 0, 0, 1, 1, 1.15)); } cz(caja(0.036, 0.011, 0.012, osc(piel, 0.72), 0, hy(1.553), ez - 0.002)); cz(caja(0.03, 0.009, 0.013, lab, 0, hy(1.545), ez - 0.001));
    for (const s of [-1, 1]) {
      cz(poner(bola(0.021, n > 1 ? 1 : 0, som), s * 0.092 * S, hy(1.598), 0.008, 0, s * 0.35, 0, 0.5, 1.25, 0.9)); cz(caja(0.042, 0.011, 0.016, f.pelo, s * 0.037, ey + 0.026, ez + 0.002, 0.1, s * -0.28, s * 0.13), TELA);
      T.pieza(poner(bola(0.0165, 1, 0xf6f2ea), s * 0.036, ey + 0.001, ez + 0.012, 0, 0, 0, 1.12, 0.78, 0.62), GOMA, B.ojos); T.pieza(poner(bola(0.0085, n > 1 ? 1 : 0, 0x1e2a2c), s * 0.036, ey + 0.001, ez + 0.0035, 0, 0, 0, 1, 1, 0.5), GOMA, B.ojos); if (n > 1) cz(caja(0.042, 0.009, 0.02, som, s * 0.036, ey + 0.015, ez + 0.007, 0.35, s * -0.2, 0));
    }
    if (f.barba) { // la barba baja por el frente y sube por las patillas: deja libre la boca
      const L = [0, 0.004, 0.02, 0.05][f.barba], sube = a => smooth(0.55, 1.35, Math.abs(a - Math.PI * 1.5)); T.tubo([[1.51 - L, 0.03 * S, 0.034, 0, -0.05, 0.8], [1.522 - L * 0.5, 0.062 * S, 0.08, 0, -0.022, 0.95], [1.538, 0.077 * S, 0.097, 0, -0.016, 1.05], [1.55, 0.084 * S, 0.0995, 0, -0.011, 1]].map(q => [hy(q[0]), ...q.slice(1)]), f.pelo, TELA, C, { a0: Math.PI, a1: Math.PI * 2, tapa0: true, seg: [6, 8, 14][n], onda: (a, y) => (n > 1 ? 0.025 * Math.sin(a * 13 + y * 90) : 0) + 0.05 * sube(a) * smooth(1.53, 1.56, y), dy: (a, k) => (k === 3 ? 0.055 * sube(a) - 0.006 : k === 2 ? 0.012 * sube(a) : 0) });
      if (f.barba > 1) for (const s of [-1, 1]) cz(caja(0.03, 0.013, 0.014, f.pelo, s * 0.014, hy(1.567), ez - 0.005, 0, s * -0.12, s * -0.22), TELA); }
    if (f.lentes) for (const s of [-1, 1]) { cz(poner(toro(0.025, 0.004, 5, 10, 0x2a2624), s * 0.036, ey, ez - 0.012), METAL); cz(caja(0.004, 0.004, 0.1, 0x2a2624, s * 0.076, ey + 0.004, ez + 0.04), METAL); }
  }
  // Pelo: casquete detrás y a los costados, más un rodete o melena según el caso
  const con = f.gorro === 4 || f.gorro === 5; T.tubo([[1.52, 0.072, 0.06, 0, 0.03, 0.75], [1.57, 0.096 * S, 0.094, 0, 0.016, 0.9], [1.63, 0.101 * S, 0.104, 0, 0.012, 1], [1.675, 0.099 * S, 0.108, 0, 0.012, 1.05]].map(q => [hy(q[0]), ...q.slice(1)]), f.pelo, TELA, C, { a0: -0.32, a1: Math.PI + 0.32, seg: [5, 7, 10][n], onda: (a, y) => (n > 1 ? 0.035 * Math.sin(a * 12 + y * 40) : 0) });
  if (con) { T.tubo([[1.672, 0.101 * S, 0.115, 0, 0.004, 1], [1.7, 0.092 * S, 0.106, 0, 0.006, 1.08], [1.73, 0.066 * S, 0.076, 0, 0.01, 1.12], [1.746, 0.02, 0.024, 0, 0.012, 1.1]].map(q => [hy(q[0]), ...q.slice(1)]), f.pelo, TELA, C, { tapa1: true, seg: [6, 9, 14][n], onda: (a, y) => (n > 1 ? 0.04 * Math.sin(a * 11 + y * 60) : 0) }); if (f.gorro === 4) { T.pieza(poner(bola(0.052, 1, f.pelo), 0, hy(1.7), 0.11), TELA, B.cabeza); if (n) T.pieza(poner(toro(0.03, 0.009, 5, 9, f.lana2), 0, hy(1.695), 0.085, 0.5), TELA, B.cabeza); } }

  // Mochila: bolsa estanca, armazón con red de pesca o canasto; siempre con correas al frente
  const M = (g, m = TELA) => T.pieza(g, m, B.mochila), CU = 0x7b5236, OX = 0x4a3a30; if (f.bolso === 0) {
    T.tubo([[1.02, 0.09, 0.05, 0, 0.225, 0.7], [1.04, 0.15, 0.085, 0, 0.225, 0.9], [1.2, 0.16, 0.095, 0, 0.23, 1], [1.36, 0.15, 0.088, 0, 0.225, 1.05], [1.44, 0.11, 0.05, 0, 0.215, 1], [1.47, 0.115, 0.024, 0, 0.21, 0.85]].filter((_, i) => n || i % 2), 0x3f6f78, GOMA, fijo(B.mochila), { cuad: 1.35, tapa0: true, tapa1: true, onda: pliegue, seg: [6, 8, 12][n] }); M(poner(cil(0.052, 0.052, 0.36, [6, 8, 12][n], 0xd9b455), 0, 1.02, 0.25, 0, 0, Math.PI / 2)); if (n) { for (const x of [-0.09, 0.09]) { M(caja(0.022, 0.3, 0.01, CU, x, 1.2, 0.326)); M(caja(0.03, 0.022, 0.016, 0xb98a3a, x, 1.29, 0.332), METAL); M(poner(toro(0.054, 0.008, 4, 10, OX), x * 1.2, 1.02, 0.25, 0, Math.PI / 2)); } M(caja(0.12, 0.05, 0.008, H, 0, 1.17, 0.329)); }
  } else if (f.bolso === 1) {
    T.tubo([[1.0, 0.12, 0.05, 0, 0.215, 0.7], [1.02, 0.145, 0.078, 0, 0.215, 0.9], [1.25, 0.15, 0.085, 0, 0.22, 1], [1.4, 0.13, 0.07, 0, 0.215, 1.05], [1.42, 0.08, 0.04, 0, 0.21, 0.9]].filter((_, i) => n || i % 2 === 0), 0x6b5a3c, TELA, fijo(B.mochila), { cuad: 1.5, tapa0: true, tapa1: true, onda: pliegue, seg: [6, 8, 12][n] });
    M(caja(0.27, 0.07, 0.15, osc(0x6b5a3c, 0.8), 0, 1.415, 0.225, 0.12)); if (n) { for (const x of [-0.155, 0.155]) M(cil(0.011, 0.011, 0.56, 6, MADERA, x, 1.24, 0.16)); M(caja(0.17, 0.13, 0.04, osc(0x6b5a3c, 0.9), 0, 1.13, 0.31)); M(caja(0.18, 0.045, 0.048, osc(0x6b5a3c, 1.12), 0, 1.185, 0.312)); for (const r of [0.062, 0.05]) M(poner(toro(r, 0.011, 5, 12, 0xd9c49a), 0.17, 1.16, 0.235, 0, Math.PI / 2)); M(cil(0.034, 0.03, 0.055, 9, 0xb9c4c4, -0.175, 1.08, 0.25), METAL); }
  } else {
    T.tubo([[1.0, 0.115, 0.07, 0, 0.225, 0.75], [1.2, 0.14, 0.088, 0, 0.23, 1], [1.38, 0.155, 0.1, 0, 0.23, 1.05], [1.4, 0.162, 0.106, 0, 0.23, 1.15], [1.385, 0.14, 0.086, 0, 0.23, 0.35]].filter((_, i) => n || i !== 1), 0xb98a4a, TELA, fijo(B.mochila), { tapa0: true, tapa1: true, cuad: 1.2, seg: [6, 8, 14][n], onda: (a, y) => (n > 1 ? 0.03 * Math.sin(y * 260) * Math.sign(Math.sin(a * 12)) : 0) });
    M(poner(bola(0.06, n > 1 ? 1 : 0, 0xff6a2b), 0.07, 1.42, 0.22), GOMA); if (n) { M(poner(bola(0.05, 1, 0x3f8f8a), -0.05, 1.43, 0.25), GOMA); M(poner(bola(0.075, 1, 0x4a6b4a), -0.05, 1.4, 0.2, 0, 0, 0, 1.2, 0.6, 1)); M(cil(0.036, 0.036, 0.17, 8, 0xcf3a2b, 0.18, 1.13, 0.22), METAL); M(cil(0.026, 0.03, 0.035, 8, 0xb9c4c4, 0.18, 1.23, 0.22), METAL); }
  }
  const peso = pesoTronco, enc = (y, k = 1) => (f.saco === 2 ? 0.004 + 0.036 * k * smooth(1.2, 1.25, y) * smooth(1.46, 1.36, y) : 0.004); for (const s of [-1, 1]) T.cinta([[1.08, s > 0 ? -0.35 : Math.PI + 0.35], [1.16, s > 0 ? -0.72 : Math.PI + 0.72], [1.25, F + s * 0.62], [1.34, F + s * 0.6], [1.4, F + s * 0.72], [1.428, s > 0 ? -0.1 : Math.PI + 0.1], [1.42, s > 0 ? 0.7 : Math.PI - 0.7]].map(([y, a]) => [y, a, enc(y)]), 0.036, 0.013, CU, TELA, sup, peso);
  T.cinta(vuelta(1.005, F + 0.001, F + 6.284, [7, 11, 17][n]).map(([y, a]) => [y, a, 0.012]), 0.05, 0.012, 0x39302a, TELA, sup, (x, y) => [B.cadera, 0.7, B.torso, 0.3]);
  if (n) {
    const u = (y, a, e = 0.02) => sup(y, a, e)[0], g = (geo, m, y) => T.pieza(geo, m, peso(0, y)), [bx, by, bz] = u(1.005, F, 0.028); g(caja(0.062, 0.052, 0.012, 0xb98a3a, bx, by, bz), METAL, 1.005); g(caja(0.034, 0.026, 0.016, 0x39302a, bx, by, bz), TELA, 1.005);
    // Correa de pecho con hebilla
    T.cinta(vuelta(1.27, F - 0.62, F + 0.62, 6).map(([y, a]) => [y, a, enc(y)]), 0.02, 0.014, CU, TELA, sup, peso); { const [x, y, z] = u(1.27, F, 0.02 + enc(1.27)); g(caja(0.04, 0.03, 0.014, 0x2a2624, x, y, z), GOMA, 1.27); }
    // Cartucheras, cantimplora, linterna de mano y soga
    for (const [a, w] of [[F + 0.72, 0.07], [F + 1.1, 0.066], [F - 0.72, 0.07]]) { const [x, , z] = u(0.985, a, 0.034), ry = -(a - F); g(poner(caja(w, 0.09, 0.045, 0x5a4630), x, 0.985, z, 0, ry, 0), TELA, 0.97); g(poner(caja(w + 0.006, 0.036, 0.052, 0x6e573c), x, 1.018, z, 0, ry, 0), TELA, 0.97); g(poner(caja(0.012, 0.02, 0.058, 0xb98a3a), x, 1.0, z, 0, ry, 0), METAL, 0.97); }
    { const [x, , z] = u(0.97, Math.PI + 0.1, 0.045); g(cil(0.021, 0.021, 0.13, 8, 0x2a2d30, x, 0.97, z), METAL, 0.96); g(cil(0.03, 0.022, 0.035, 8, 0xb9c4c4, x, 0.89, z), METAL, 0.96); }
    if (f.r > 0.35) { const [x, , z] = u(0.95, 0.5, 0.03); for (const r of [0.07, 0.056]) g(poner(toro(r, 0.012, 5, 12, 0xd9c49a), x, 0.94, z, 0, -0.5 + Math.PI / 2, 0), TELA, 0.96); }
  }
  // Tres sacos distintos: piloto largo con alamares, campera con cierre y encerado con esclavina
  if (n) {
    const tapa = f.saco === 1 ? 0.02 : 0.05, fr = (y0, y1, a, w, e, col, k = 1, m = TELA) => T.cinta(rec(y0, y1, a, 7), w, e, col, m, sup, peso, k); fr(1.03, 1.44, F + 0.04, tapa, 0.007, f.saco === 1 ? 0x2a2d30 : c2, 1, f.saco === 1 ? METAL : TELA);
    if (f.saco === 0) { for (const y of [1.1, 1.18, 1.35, 1.41]) { const [x, , z] = sup(y, F + 0.03, 0.017)[0]; T.pieza(caja(0.075, 0.012, 0.01, H, x, y, z), TELA, peso(0, y)); T.pieza(poner(cil(0.009, 0.009, 0.04, 6, 0x9a6b45), x - 0.012, y, z - 0.008, 0, 0, Math.PI / 2), TELA, peso(0, y)); } T.cinta(vuelta(1.145, 0.25, Math.PI - 0.25, 7), 0.045, 0.005, H, GOMA, sup, peso, 1.1); }
    if (f.saco === 1) for (const s of [-1, 1]) { const a = F + s * 0.62, [x, , z] = sup(1.22, a, 0.012)[0]; T.pieza(poner(caja(0.085, 0.085, 0.022, c2), x, 1.19, z, 0, -(a - F), 0), TELA, peso(0, 1.22)); T.pieza(poner(caja(0.092, 0.03, 0.03, c3), x, 1.235, z, 0, -(a - F), 0), TELA, peso(0, 1.22)); }
    if (f.saco === 1) T.cinta(vuelta(1.33, F - 0.9, F + 0.9, 9), 0.03, 0.006, H, GOMA, sup, peso, 1.1);
    if (f.saco === 2) { T.tubo([[1.45, 0.1, 0.1, 0, 0.012, 0.9], [1.42, 0.165 * A, 0.118, 0, 0.012, 1.05], [1.37, 0.232 * A, 0.15, 0, 0.01, 1.08], [1.29, 0.262 * A, 0.168, 0, 0.008, 1], [1.235, 0.27 * A, 0.176, 0, 0.008, 0.9], [1.24, 0.25 * A, 0.164, 0, 0.008, 0.45]], c2, TELA, (x, y) => (Math.abs(x) > 0.16 && y < 1.42 ? [B.pecho, 0.45, x < 0 ? B.brazoI : B.brazoD, 0.55] : [B.pecho, 1]), { cuad: 1.05, onda: (a, y) => 0.04 * smooth(1.4, 1.25, y) * Math.sin(a * 8), seg: [8, 11, 18][n] }); for (const y of [1.08, 1.15, 1.22]) { const [x, , z] = sup(y, F + 0.04, 0.012)[0]; T.pieza(poner(cil(0.011, 0.011, 0.008, 8, 0x2a2624), x, y, z, Math.PI / 2), GOMA, peso(0, y)); } }
    for (const s of [-1, 1]) if (f.saco !== 1) { const a = F + s * 0.78, y = 0.86, w = pesoFalda(largo)(s * 0.14, y, -0.1), x = Math.cos(a) * 0.205 * A, z = Math.sin(a) * 0.158; T.pieza(poner(caja(0.1, 0.1, 0.014, c2), x, y, z, 0, -(a - F), 0), TELA, w); T.pieza(poner(caja(0.108, 0.036, 0.022, c3), x, y + 0.045, z, 0, -(a - F), 0), TELA, w); }
  }
  // Bufanda: vuelta al cuello y una punta suelta que vuela
  if (f.bufanda) { T.tubo([[1.425, 0.105, 0.105, 0, 0.004, 0.75], [1.45, 0.125, 0.125, 0, 0, 1], [1.485, 0.118, 0.12, 0, 0, 1.05], [1.505, 0.092, 0.095, 0, 0, 0.8]], f.lana2, TELA, fijo(B.pecho), { onda: (a, y) => 0.06 * Math.sin(a * 3 + y * 60), seg: [6, 9, 13][n] }); const pc = (x, y) => (y > 1.42 ? [B.cola, 0.5, B.pecho, 0.5] : mezcla2(B.cola2, B.cola, y, 1.2, 1.32)); T.tubo([[1.46, 0.03, 0.018, 0.05, 0.11, 0.9], [1.36, 0.04, 0.013, 0.05, 0.125, 1], [1.26, 0.043, 0.012, 0.05, 0.128, 1], [1.14, 0.046, 0.011, 0.05, 0.128, 1.02], [1.1, 0.047, 0.012, 0.05, 0.128, 1.1, osc(f.lana2, 0.6)], [1.06, 0.048, 0.01, 0.05, 0.128, 0.9]], f.lana2, TELA, pc, { tapa1: true, cuad: 1.6, seg: 6 }); }
  const g0 = T.i.length; // lo que sigue es el gorro: se oculta con el yelmo puesto

  const cap = (l, col, m, op) => T.tubo(l.map(q => [hy(q[0]), ...q.slice(1)]), col, m, fijo(B.cabeza), { seg: [7, 10, 15][n], ...op }), G = f.gorro;
  if (G === 0 || G === 6) { // capucha del saco puesta, con cordón
    cap([[1.5, 0.105, 0.09, 0, 0.026, 0.8], [1.55, 0.118 * S, 0.118, 0, 0.012, 0.95], [1.62, 0.122 * S, 0.126, 0, 0.006, 1.02], [1.68, 0.118 * S, 0.124, 0, 0.004, 1.05]], c, TELA, { a0: F + 0.72, a1: F + Math.PI * 2 - 0.72, onda: (a, y) => 0.02 * Math.sin(a * 6 + y * 50) }); cap([[1.678, 0.119 * S, 0.131, 0, -0.002, 1.05], [1.72, 0.1 * S, 0.112, 0, 0.004, 1.08], [1.755, 0.056, 0.066, 0, 0.012, 1.05], [1.765, 0.012, 0.014, 0, 0.014, 1]], c, TELA, { tapa1: true });
    if (n) { cap([[1.688, 0.122 * S, 0.134, 0, -0.004, 1], [1.672, 0.122 * S, 0.134, 0, -0.004, 0.9]], c2, TELA, { a0: F - 0.95, a1: F + 0.95 }); for (const s of [-1, 1]) { T.pieza(caja(0.007, 0.13, 0.007, H, s * 0.035, 1.42, -0.128), TELA, B.pecho); T.pieza(caja(0.013, 0.022, 0.013, 0x9a6b45, s * 0.035, 1.35, -0.134), TELA, B.pecho); } }
  } else if (G === 1) { // gorro de lana con pompón
    const p = (a, y) => (n > 1 ? 0.028 * Math.sin(a * 18) : 0); cap([[1.655, 0.108 * S, 0.119, 0, 0.002, 0.9], [1.66, 0.114 * S, 0.125, 0, 0.002, 1.05], [1.7, 0.113 * S, 0.124, 0, 0.004, 1.1], [1.706, 0.104 * S, 0.115, 0, 0.004, 0.75]], f.lana2, TELA, { onda: p }); cap([[1.69, 0.106 * S, 0.117, 0, 0.004, 0.9], [1.735, 0.092 * S, 0.103, 0, 0.012, 1], [1.775, 0.058, 0.066, 0, 0.022, 1.05], [1.792, 0.014, 0.016, 0, 0.026, 1]], f.lana, TELA, { tapa1: true, onda: p }); T.pieza(poner(bola(0.036, n > 1 ? 1 : 0, f.lana2), 0, hy(1.803), 0.028), TELA, B.cabeza);
  } else if (G === 2) { // sueste: ala corta adelante y larga atrás
    const al = (a, y) => (Math.sin(a) > 0 ? 0.3 * Math.sin(a) : 0); cap([[1.672, 0.112 * S, 0.122, 0, 0.004, 0.85], [1.71, 0.108 * S, 0.118, 0, 0.006, 1], [1.75, 0.082, 0.092, 0, 0.01, 1.08], [1.772, 0.03, 0.034, 0, 0.012, 1.05]], c, GOMA, { tapa1: true }); cap([[1.652, 0.19, 0.17, 0, 0.012, 1.05], [1.684, 0.115 * S, 0.124, 0, 0.004, 0.95]], c, GOMA, { onda: al }); cap([[1.648, 0.19, 0.17, 0, 0.012, 0.5], [1.676, 0.112 * S, 0.122, 0, 0.004, 0.45]], c2, GOMA, { onda: al, inv: true }); if (n) cap([[1.68, 0.116 * S, 0.126, 0, 0.004, 1], [1.696, 0.114 * S, 0.124, 0, 0.004, 0.95]], c3, TELA, {});
  } else if (G === 3) { // gorra marinera de paño, con visera
    cap([[1.665, 0.106 * S, 0.117, 0, 0.004, 0.9], [1.7, 0.108 * S, 0.119, 0, 0.006, 1], [1.715, 0.122 * S, 0.13, 0, 0.008, 1.1], [1.748, 0.112, 0.12, 0, 0.012, 1.15], [1.758, 0.05, 0.055, 0, 0.012, 1.1]], 0x2d3f5c, TELA, { tapa1: true }); cap([[1.652, 0.1, 0.168, 0, -0.012, 1], [1.672, 0.106 * S, 0.117, 0, 0.002, 1.2]], 0x1b1f24, GOMA, { a0: F - 1.05, a1: F + 1.05, seg: [4, 6, 9][n] }); if (n) { cap([[1.668, 0.109 * S, 0.12, 0, 0.004, 1], [1.682, 0.11 * S, 0.121, 0, 0.004, 1]], 0xb98a3a, METAL, { a0: F - 1.3, a1: F + 1.3, seg: 8 }); T.pieza(poner(cil(0.016, 0.016, 0.008, 8, 0xd9b455), 0, hy(1.704), -0.122, Math.PI / 2), METAL, B.cabeza); }
  } else if (G === 4) { // antiparras de soldar sobre la frente
    if (n) { cap([[1.688, 0.105 * S, 0.119, 0, 0.004, 1], [1.704, 0.101 * S, 0.115, 0, 0.004, 1]], 0x39302a, TELA, {}); for (const s of [-1, 1]) { T.pieza(poner(cil(0.03, 0.032, 0.03, 9, 0xb98a3a), s * 0.038, hy(1.694), -0.118, Math.PI / 2 - 0.2, 0, 0), METAL, B.cabeza); T.pieza(poner(cil(0.022, 0.022, 0.034, 9, 0x5fb8b0), s * 0.038, hy(1.694), -0.12, Math.PI / 2 - 0.2, 0, 0), METAL, B.cabeza); } }
  } else { // vincha de lana y orejeras
    cap([[1.655, 0.104 * S, 0.118, 0, 0.004, 0.95], [1.692, 0.104 * S, 0.118, 0, 0.004, 1.05]], f.lana, TELA, { onda: (a, y) => (n > 1 ? 0.02 * Math.sin(a * 16) : 0) }); for (const s of [-1, 1]) T.pieza(poner(cil(0.036, 0.04, 0.03, 9, f.lana2), s * 0.108 * S, hy(1.602), 0.006, 0, 0, Math.PI / 2), TELA, B.cabeza);
  }
  const g = T.geometria(); g.sinGorro = g0; return g;
}
const MADERA = 0x9a6b45;

// Chaleco de corcho: sigue la silueta del tronco, por encima del saco.
let _chal; export function chaleco() {
  if (_chal) return _chal; const P = [], N = 0xff7a35; for (const s of [-1, 1]) for (const [y, h] of [[1.115, 0.1], [1.222, 0.1], [1.325, 0.092]]) { const [rx, rz, cz] = medida(y); for (const [a, w] of [[-Math.PI / 2 + s * 0.36, 0.105], [-Math.PI / 2 + s * 0.98, 0.1], [Math.PI / 2 - s * 0.4, 0.11], [Math.PI / 2 - s * 1.02, 0.09]]) { const x = Math.cos(a) * (rx * 1.06 + 0.02), z = cz + Math.sin(a) * (rz + 0.026); P.push(poner(caja(w, h, 0.05, N), x, y - 1.22, z - 0.01, 0, Math.atan2(-Math.cos(a) / rx, -Math.sin(a) / rz), 0)); } }
  for (const y of [1.168, 1.274]) { const [rx, rz, cz] = medida(y), n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = Math.cos(a) * (rx * 1.06 + 0.044), z = cz + Math.sin(a) * (rz + 0.05); P.push(poner(caja(0.115, 0.026, 0.008, 0xf1ece0), x, y - 1.22, z - 0.01, 0, Math.atan2(-Math.cos(a) / rx, -Math.sin(a) / rz), 0)); } P.push(caja(0.045, 0.036, 0.02, 0x2a2624, 0, y - 1.22, cz - rz - 0.066)); }
  for (const s of [-1, 1]) P.push(poner(caja(0.07, 0.03, 0.26, N), s * 0.105, 0.2, 0, 0.05, 0, 0)); return (_chal = P);
}
// Yelmo de buzo de bronce: cúpula, tres ventanas con reja, tornillos y peto.
export const yelmo = () => {
  const O = 0xb98a3a, O2 = 0x8a6226, P = [pintar(new THREE.SphereGeometry(0.185, 16, 12), O), cil(0.17, 0.2, 0.06, 16, O2, 0, -0.16, 0), cil(0.2, 0.235, 0.05, 16, O, 0, -0.205, 0), poner(toro(0.05, 0.012, 6, 10, O2), 0, 0.2, 0.02, 0, Math.PI / 2)]; for (const [ry, rx, r] of [[0, 0, 0.082], [1.45, 0, 0.055], [-1.45, 0, 0.055]]) { const g = [poner(toro(r, 0.016, 6, 14, O2), 0, 0, -0.176), poner(cil(r, r, 0.02, 14, 0x2c5a5c), 0, 0, -0.172, Math.PI / 2), caja(r * 1.9, 0.01, 0.01, O, 0, 0, -0.19), caja(0.01, r * 1.9, 0.01, O, 0, 0, -0.19)]; for (let i = 0; i < 6; i++) g.push(bola(0.011, 0, O2, Math.cos(i * 1.047) * (r + 0.02), Math.sin(i * 1.047) * (r + 0.02), -0.172)); P.push(...g.map(q => poner(q, 0, 0, 0, rx, ry, 0))); } for (let i = 0; i < 8; i++) P.push(bola(0.014, 0, O2, Math.cos(i * 0.785) * 0.215, -0.178, Math.sin(i * 0.785) * 0.215)); return P;
};
// Versiones livianas de yelmo y chaleco: se ven iguales a la distancia y tienen una décima parte de los triángulos.
export const yelmoLejos = () => { const O = 0xb98a3a, O2 = 0x8a6226; return [pintar(new THREE.SphereGeometry(0.187, 9, 6), O), cil(0.17, 0.225, 0.11, 9, O2, 0, -0.185, 0), ...[[0, 0.09], [1.45, 0.062], [-1.45, 0.062]].map(([ry, r]) => poner(poner(cil(r, r, 0.03, 8, 0x2c5a5c), 0, 0, -0.176, Math.PI / 2), 0, 0, 0, 0, ry, 0))]; };
export const chalecoLejos = () => { const N = 0xff7a35, P = []; for (const [y, h] of [[1.168, 0.2], [1.325, 0.092]]) { const [rx, rz, cz] = medida(y); for (const s of [-1, 1]) P.push(caja(rx * 1.5, h, 0.05, N, 0, y - 1.22, cz - 0.01 + s * (rz + 0.022)), caja(0.05, h, rz * 1.5, N, s * (rx * 1.06 + 0.012), y - 1.22, cz - 0.01)); } { const [rx, rz, cz] = medida(1.274); P.push(caja(rx * 2.3, 0.026, rz * 2.75, 0xf1ece0, 0, 0.054, cz - 0.01)); } for (const s of [-1, 1]) P.push(caja(0.07, 0.03, 0.26, N, s * 0.105, 0.2, 0)); return P; };
export const pata = () => { const s = new THREE.Shape(); s.moveTo(-0.05, 0.02); s.lineTo(0.05, 0.02); s.lineTo(0.125, 0.4); s.quadraticCurveTo(0.06, 0.42, 0.045, 0.385); s.quadraticCurveTo(0, 0.44, -0.045, 0.385); s.quadraticCurveTo(-0.06, 0.42, -0.125, 0.4); s.lineTo(-0.05, 0.02); const a = pintar(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }), 0x57b070); poner(a, 0, -0.076, -0.06, -Math.PI / 2); return [a, ...[-0.05, 0, 0.05].map(x => caja(0.01, 0.014, 0.3, 0x2f7a48, x, -0.058, -0.26, 0, -x * 2.4, 0)), caja(0.135, 0.05, 0.13, 0x2f7a48, 0, -0.052, -0.09), caja(0.14, 0.03, 0.02, 0x26302f, 0, -0.02, 0.085)]; };

// ---------- Material: trama de tela, barro, ropa mojada, brillo del encerado y contraluz ----------
const comun = { uPin: { value: null }, uT: { value: 0 } };
export const relojTela = t => { comun.uT.value = t; };
export function materialCuerpo(fino) {
  comun.uPin.value ||= pincel(); const u = { uMoj: { value: new THREE.Vector2(-1, 0) }, uBar: { value: 0 }, uGol: { value: 0 } }, m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.shadowSide = THREE.FrontSide; m.defines = { FINO: fino }; m.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, comun); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vR = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; uniform sampler2D uPin; uniform vec2 uMoj; uniform float uBar, uGol; float gLus;').replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb; float mt = vColor.a, tela = smoothstep(.12,.3,mt)*(1.-smoothstep(.45,.6,mt)), gom = smoothstep(.45,.62,mt); gLus = gom*.35+smoothstep(.85,.98,mt)*.9;
      #if FINO > 0
      vec2 q = vec2(vR.x*1.3+vR.z*.9, vR.y); vec3 p1 = texture2D(uPin, q.yx*1.9).rgb, p2 = texture2D(uPin, q*.62+.31).rgb; diffuseColor.rgb *= 1.+(p1.r-.5)*(.07+.10*tela)+(p2.g-.5)*.24*(1.-step(mt,.1)*.7);
      #else
      vec3 p2 = vec3(.5);
      #endif
      #if FINO > 1
      { float ce = smoothstep(9.,2.5,length(vViewPosition)); vec2 h = vR.xy*vec2(430.,430.)+vR.z*300.; diffuseColor.rgb *= 1.+(sin(h.x)*.5+sin(h.y)*.5)*.05*tela*ce; }
      #endif
      float ba = smoothstep(.50,.02,vR.y+(p2.g-.5)*.34)*uBar*step(.2,mt); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.145,.088,.05)*(.75+p2.b*.5), ba*.8); gLus *= 1.-ba*.7;
      float mo = smoothstep(uMoj.x+.07, uMoj.x-.07, vR.y+(p2.r-.5)*.1)*uMoj.y; diffuseColor.rgb *= 1.-mo*mix(.12,.46,tela); gLus = max(gLus, mo*.6);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.9,.72), uGol*.55); diffuseColor.a = 1.;`)
      .replace('#include <opaque_fragment>', `{ vec3 vD = normalize(vViewPosition); float fr = 1.-clamp(dot(normal, vD),0.,1.); float dl = dot(reflectedLight.directDiffuse, vec3(.33))/max(dot(diffuseColor.rgb, vec3(.33)),.02);
      #if NUM_HEMI_LIGHTS > 0
      outgoingLight += hemisphereLights[0].skyColor*(fr*fr*fr)*(.10+gLus*.16);
      #endif
      #if NUM_DIR_LIGHTS > 0
      outgoingLight += directionalLights[0].color*pow(max(dot(normal, normalize(directionalLights[0].direction+vD)),0.), 34.)*gLus*.42*clamp(dl*1.4,0.,1.);
      #endif
      }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'cuerpo'; return m;
}
void V; void plano;
