// Trazado de la isla. Todo es original: lugares, edificios y nombres.
// Los edificios son cajas alineadas a los ejes (giros de 90°), así el dibujo y los choques salen de los mismos datos.
import { makeRng, hyp, clamp, noise2 } from './util.js';
import { Terreno } from './terreno.js';
import { Fisica } from './fisica.js';
import { Rutas } from './rutas.js';

export const LUGARES = [
  { id: 'puerto', nombre: 'Puerto Cholga', x: 100, z: 96, r: 32, h: 2.3 },
  { id: 'chapas', nombre: 'Las Chapas', x: 12, z: 6, r: 34 },
  { id: 'faro', nombre: 'El Faro', x: 96, z: -50, r: 17, cima: true },
  { id: 'observatorio', nombre: 'El Observatorio', x: -78, z: -72, r: 17, cima: true },
  { id: 'antenas', nombre: 'Las Antenas', x: -30, z: 96, r: 17, cima: true },
  { id: 'esquila', nombre: 'La Esquila', x: -122, z: 24, r: 26, h: 5 },
  { id: 'bosque', nombre: 'Bosque Bandera', x: 38, z: -112, r: 20 },
  { id: 'varado', nombre: 'El Varado', x: -16, z: -139, r: 20, h: 1.5 },
  { id: 'boyas', nombre: 'La Boyería', x: 56, z: 50, r: 15 },
];
export const SENDAS = [['chapas', 'boyas'], ['boyas', 'puerto'], ['chapas', 'faro'], ['chapas', 'observatorio'], ['chapas', 'esquila'], ['chapas', 'antenas'], ['chapas', 'bosque'], ['bosque', 'varado'], ['faro', 'bosque'], ['esquila', 'observatorio'], ['antenas', 'esquila']];

const CHAPA = [0xc8452f, 0x2f8f8a, 0xe2a93b, 0x4f7fa8, 0xd9d2c0, 0x7a9a58, 0xb5607a];
const TECHO = [0x8f2f27, 0x3f5f68, 0x6e3b32, 0x2f6b66, 0x5a5560];
const MADERA = 0x9a6b45, MADERA2 = 0x7b5236, HORM = 0xb9b4a8, HIERRO = 0x54606a, OXIDO = 0x9c4a2e, BLANCO = 0xf1ece0, ROJO = 0xcf3a2b;

export class Isla {
  constructor(seed) {
    const R = this.R = makeRng(seed); this.seed = seed;
    this.cajas = []; this.cils = []; this.formas = []; this.loot = []; this.arboles = []; this.rocas = []; this.matas = []; this.salidas = [];
    // En cada partida cambia cuál de las tres cimas es la más alta: ahí termina todo.
    const alturas = R.shuffle([39, 26, 22]);
    const cimas = LUGARES.filter(l => l.cima).map((l, i) => ({ id: l.id, x: l.x, z: l.z, H: alturas[i], base: 62 + alturas[i] * 0.42 }));
    const obras = this.obras(), pisos = obras.filter(o => o.piso !== false).map(o => { const g = o.g % 2; return { x: o.x, z: o.z, hw: (g ? o.d : o.w) / 2, hd: (g ? o.w : o.d) / 2, min: o.min, fall: o.fall }; });
    this.terreno = new Terreno(cimas, LUGARES.map(l => ({ x: l.x, z: l.z, r: l.r * 0.62, h: l.h })), pisos);
    this.cumbre = cimas.reduce((a, b) => (this.terreno.at(b.x, b.z) > this.terreno.at(a.x, a.z) ? b : a));
    this.lugares = LUGARES;
    for (const o of obras) { this.o = o; this.y = this.terreno.at(o.x, o.z); this[o.t](o); }
    this.naturaleza();
    this.fisica = new Fisica(this.terreno, this.cajas.filter(c => c.solido !== false), this.cils);
    this.rutas = new Rutas(this.terreno, this.fisica);
    this.loot = this.loot.filter(l => l.libre || this.rutas.cerca(Math.floor(l.x + 200), Math.floor(l.z + 200)) >= 0);
  }

  // ---------- Lista de obras: tipo, posición, giro (0 a 3) y medidas ----------
  obras() {
    const o = [], add = (t, x, z, g, p) => o.push({ t, x, z, g, w: 8, d: 6, ...p });
    // Puerto Cholga
    add('galpon', 92, 82, 0, { w: 18, d: 11, col: 0x2f8f8a, techo: 0x3f5f68, nivel: 3 });
    add('galpon', 84, 108, 1, { w: 15, d: 10, col: 0xc8452f, techo: 0x6e3b32, nivel: 3 });
    add('muelle', 128, 98, 0, { piso: false }); add('grua', 113, 88, 0, { w: 4, d: 4 });
    add('contenedor', 106, 106, 0, { w: 6.4, d: 2.8, col: 0xe2a93b, abierto: true, nivel: 2 }); add('contenedor', 106, 110, 0, { w: 6.4, d: 2.8, col: 0x4f7fa8 });
    add('contenedor', 99, 116, 1, { w: 6.4, d: 2.8, col: 0xc8452f, abierto: true, nivel: 2 }); add('contenedor', 113, 101, 1, { w: 6.4, d: 2.8, col: 0x7a9a58 });
    add('casa', 76, 92, 1, { col: 0xe2a93b, techo: 0x5a5560 }); add('camioneta', 101, 94, 0, { piso: false, col: 0xd9d2c0 });
    // Las Chapas
    const P = [[0, -10, 0, 9, 7, 0], [13, -11, 0, 8, 6, 1], [27, -8, 0, 8, 7, 2], [-10, 4, 1, 9, 7, 3], [32, 8, 3, 9, 7, 4], [-6, 20, 2, 9, 7, 5], [8, 24, 2, 8, 6, 6], [24, 23, 2, 9, 7, 0]];
    P.forEach(([x, z, g, w, d, c], i) => add('casa', x, z, g, { w, d, col: CHAPA[c], techo: TECHO[i % 5], fondo: i % 2 === 0 }));
    add('capilla', 13, -26, 0, { w: 8, d: 12 }); add('tanque', 34, -22, 0, { w: 4, d: 4 }); add('plaza', 11, 6, 0, { w: 10, d: 8 }); add('camioneta', 22, 0, 1, { piso: false, col: 0xc8452f }); add('almacen', -14, -14, 1, { w: 11, d: 8, nivel: 2 });
    // El Faro
    add('faro', 100, -56, 0, { w: 8, d: 8 }); add('casa', 90, -46, 1, { w: 9, d: 7, col: BLANCO, techo: 0x8f2f27, fondo: true }); add('casa', 102, -42, 2, { w: 7, d: 6, col: 0xd9d2c0, techo: 0x3f5f68 });
    // El Observatorio
    add('observatorio', -82, -77, 0, { w: 13, d: 13, nivel: 2 }); add('casa', -69, -68, 3, { w: 8, d: 6, col: 0xd9d2c0, techo: 0x2f6b66 }); add('barraca', -84, -61, 0, { w: 9, d: 5 });
    // Las Antenas
    add('almacen', -33, 90, 0, { w: 10, d: 7, nivel: 2, col: 0x8b979a }); add('antena', -22, 98, 0, { w: 4, d: 4 }); add('antena', -41, 101, 0, { w: 4, d: 4, chica: true }); add('barraca', -30, 107, 0, { w: 9, d: 5 }); add('plato', -20, 88, 0, { w: 4, d: 4 });
    // La Esquila
    add('galpon', -122, 22, 1, { w: 20, d: 11, col: 0x9c4a2e, techo: 0x8b979a, nivel: 2, lana: true }); add('casa', -108, 38, 3, { col: 0x7a9a58, techo: 0x6e3b32, fondo: true }); add('casa', -132, 42, 2, { w: 7, d: 6, col: 0xd9d2c0, techo: 0x5a5560 }); add('corral', -106, 16, 0, { w: 14, d: 12, piso: false }); add('molino', -138, 26, 0, { w: 3, d: 3 }); add('fardos', -110, 4, 0, { piso: false });
    // Bosque Bandera
    add('casa', 40, -114, 0, { w: 8, d: 7, col: MADERA, techo: 0x3f5f68, fondo: true, nivel: 2 }); add('barraca', 28, -104, 1, { w: 8, d: 5 });
    // El Varado
    add('barco', -16, -140, 0, { w: 28, d: 9, nivel: 3, min: 1.2 }); add('casa', -34, -128, 1, { w: 7, d: 6, col: 0x4f7fa8, techo: 0x6e3b32 });
    // La Boyería
    add('boyas', 56, 50, 0, { piso: false }); add('barraca', 47, 42, 1, { w: 9, d: 5, nivel: 2 }); add('barraca', 66, 58, 1, { w: 8, d: 5, nivel: 2 });
    // Sueltos en el camino
    add('mangrullo', -58, 8, 0, { w: 5, d: 5, fall: 12 }); add('mangrullo', 62, -8, 2, { w: 5, d: 5, fall: 12 }); add('mangrullo', 34, 82, 1, { w: 5, d: 5, fall: 12 }); add('mangrullo', -20, -72, 3, { w: 5, d: 5, fall: 12 });
    add('casa', -62, 44, 0, { w: 8, d: 6, col: 0xe2a93b, techo: 0x5a5560 }); add('casa', 74, 8, 1, { w: 8, d: 6, col: 0x2f8f8a, techo: 0x6e3b32 }); add('casa', -34, -42, 2, { w: 8, d: 6, col: 0xb5607a, techo: 0x3f5f68 }); add('casa', 4, -72, 3, { w: 8, d: 6, col: 0x7a9a58, techo: 0x8f2f27 });
    add('barraca', 14, 62, 0, { w: 8, d: 5 }); add('barraca', -82, 82, 1, { w: 8, d: 5 }); add('barraca', 128, -8, 1, { w: 8, d: 5 }); add('casa', -122, -34, 1, { w: 8, d: 6, col: 0xc8452f, techo: 0x2f6b66 }); add('casa', 24, 126, 0, { w: 8, d: 6, col: 0x4f7fa8, techo: 0x5a5560 });
    add('pircas', -40, 20, 0, { piso: false }); add('pircas', 44, -46, 1, { piso: false }); add('pircas', 10, 46, 0, { piso: false }); add('pircas', -92, -8, 1, { piso: false }); add('pircas', 72, -84, 0, { piso: false }); add('pircas', -56, -108, 0, { piso: false }); add('pircas', -4, 118, 1, { piso: false });
    return o;
  }

  // ---------- Herramientas de construcción (coordenadas locales a la obra) ----------
  mundo(lx, lz) { const { x, z, g } = this.o; return g === 0 ? [x + lx, z + lz] : g === 1 ? [x - lz, z + lx] : g === 2 ? [x - lx, z - lz] : [x + lz, z - lx]; }
  caja(x0, x1, y0, y1, z0, z1, c, op) {
    const [a, b] = this.mundo(x0, z0), [p, q] = this.mundo(x1, z1);
    const k = { x0: Math.min(a, p), x1: Math.max(a, p), y0: this.y + y0, y1: this.y + y1, z0: Math.min(b, q), z1: Math.max(b, q), c, ...op }; this.cajas.push(k); return k;
  }
  cil(lx, lz, r, y0, y1, c, op = {}) { const [x, z] = this.mundo(lx, lz); if (op.solido !== false) this.cils.push({ x, z, r, y0: this.y + y0, y1: this.y + y1 }); if (op.ver !== false) this.forma('cil', lx, y0, lz, { r, r2: op.r2 ?? r, h: y1 - y0, c, n: op.n || 10 }); }
  forma(t, lx, y, lz, p) { const [x, z] = this.mundo(lx, lz); this.formas.push({ t, x, y: this.y + y, z, giro: this.o.g, ...p }); }
  botin(lx, lz, nivel = 1, y = 0.14) { const [x, z] = this.mundo(lx, lz); this.loot.push({ x, y: this.y + y, z, nivel, lugar: this.o }); }
  // Muro recto con aberturas [{a, b, y0, y1}] en metros a lo largo del muro.
  muro(eje, desde, hasta, en, alto, c, ab = [], e = 0.24, y = 0) {
    const put = (a, b, y0, y1, col = c, g = e) => { if (b - a < 0.02 || y1 - y0 < 0.02) return; eje === 'x' ? this.caja(a, b, y0, y1, en - g / 2, en + g / 2, col, { muro: 1 }) : this.caja(en - g / 2, en + g / 2, y0, y1, a, b, col, { muro: 1 }); };
    let x = desde; for (const o of [...ab].sort((p, q) => p.a - q.a)) {
      put(x, o.a, y, alto); put(o.a, o.b, y, o.y0); put(o.a, o.b, o.y1, alto); x = o.b;
      const M = 0.09, col = o.marco ?? 0xf1ece0; // marcos: solo dibujo
      const m = (a, b, y0, y1) => (eje === 'x' ? this.caja(a, b, y0, y1, en - e / 2 - 0.05, en + e / 2 + 0.05, col, { solido: false }) : this.caja(en - e / 2 - 0.05, en + e / 2 + 0.05, y0, y1, a, b, col, { solido: false }));
      m(o.a - M, o.a, o.y0, o.y1 + M); m(o.b, o.b + M, o.y0, o.y1 + M); m(o.a, o.b, o.y1, o.y1 + M); if (o.y0 > 0.3) m(o.a - M, o.b + M, o.y0 - M, o.y0);
    } put(x, hasta, y, alto);
  }
  puerta(c, w = 2) { return { a: c - w / 2, b: c + w / 2, y0: 0.12, y1: 2.35 }; }
  ventana(c, w = 1.4) { return { a: c - w / 2, b: c + w / 2, y0: 1.02, y1: 2.05 }; }
  base(w, d, c = HORM) { this.caja(-w / 2, w / 2, -2.2, 0.12, -d / 2, d / 2, c); }
  techoDosAguas(w, d, y, alto, c, eje = 'x') {
    this.forma('aguas', 0, y, 0, { w: w + 0.9, d: d + 0.9, h: alto, c, eje }); const o = { ver: false };
    this.caja(-w / 2, w / 2, y - 0.16, y, -d / 2, d / 2, 0xcfc4ae); // cielorraso
    for (let i = 0; i < 3; i++) { const k = 1 - (i + 0.6) / 3.2; eje === 'x' ? this.caja(-w / 2, w / 2, y + alto * i / 3, y + alto * (i + 0.8) / 3, -d / 2 * k, d / 2 * k, c, o) : this.caja(-w / 2 * k, w / 2 * k, y + alto * i / 3, y + alto * (i + 0.8) / 3, -d / 2, d / 2, c, o); }
  }
  escalera(x0, x1, z, dir, n, y0, c = MADERA) { for (let i = 0; i < n; i++) { const a = z + dir * i * 0.42, b = a + dir * 0.42; this.caja(x0, x1, y0 + i * 0.3 + 0.14, y0 + (i + 1) * 0.3, Math.min(a, b), Math.max(a, b), c, { grada: 1 }); } }
  cajon(x, z, s = 0.95, y = 0.12, c = MADERA) { this.caja(x - s / 2, x + s / 2, y, y + s, z - s / 2, z + s / 2, c, { cajon: 1 }); }
  mesa(x, z, w = 1.6, d = 0.9) { this.caja(x - w / 2, x + w / 2, 0.86, 0.96, z - d / 2, z + d / 2, MADERA2); this.caja(x - 0.12, x + 0.12, 0.12, 0.86, z - 0.12, z + 0.12, MADERA2); }

  // ---------- Obras ----------
  casa(o) {
    const { w, d } = o, R = this.R, h = 2.95, dx = R.pick([-1, 0, 1]) * (w / 2 - 2.2); this.base(w, d);
    this.muro('x', -w / 2, w / 2, d / 2, h, o.col, [this.puerta(dx), ...(Math.abs(dx) > 1 ? [this.ventana(-dx * 0.8)] : [])]);
    this.muro('x', -w / 2, w / 2, -d / 2, h, o.col, o.fondo ? [this.puerta(-dx || 1.6), this.ventana(dx || -2)] : [this.ventana(-w / 4), this.ventana(w / 4)]);
    this.muro('z', -d / 2, d / 2, -w / 2, h, o.col, [this.ventana(0)]); this.muro('z', -d / 2, d / 2, w / 2, h, o.col, [this.ventana(0)]);
    this.caja(dx - 1.1, dx + 1.1, -0.5, 0.06, d / 2, d / 2 + 0.9, HORM);
    this.techoDosAguas(w, d, h + 0.14, 1.7, o.techo, R() < 0.75 ? 'x' : 'z');
    if (R() < 0.7) { const cx = (R() < 0.5 ? -1 : 1) * (w / 2 - 1.2); this.caja(cx - 0.28, cx + 0.28, h, h + 2.5, -d / 4 - 0.28, -d / 4 + 0.28, 0x8a5a48); }
    if (w > 8.5) this.muro('z', -d / 2, 0.2, 0.9 * Math.sign(-dx || 1), h, 0xd8cdb4, [], 0.18);
    this.mesa(-w / 2 + 1.5, -d / 2 + 1.1); if (R() < 0.6) this.cajon(w / 2 - 0.8, -d / 2 + 0.8);
    this.botin(-w / 2 + 1.5, -d / 2 + 2.2, o.nivel); this.botin(w / 2 - 1.4, d / 2 - 1.3, o.nivel); if (R() < 0.7) this.botin(w / 2 - 1.8, -d / 2 + 1.7, o.nivel);
  }
  almacen(o) {
    const { w, d } = o, h = 3.4, c = o.col || 0x4f7fa8; this.base(w, d);
    this.muro('x', -w / 2, w / 2, d / 2, h, c, [this.puerta(-w / 4, 2.4), this.ventana(w / 4, 2.2)]); this.muro('x', -w / 2, w / 2, -d / 2, h, c, [this.puerta(w / 4)]);
    this.muro('z', -d / 2, d / 2, -w / 2, h, c, [this.ventana(0)]); this.muro('z', -d / 2, d / 2, w / 2, h, c, [this.ventana(-1)]);
    // Techo plano con baranda y escalera afuera: el techo es un buen puesto de vigía.
    this.caja(-w / 2, w / 2, h, h + 0.2, -d / 2, d / 2, 0x8b979a); const n = 12, zx = w / 2 + 0.75;
    this.escalera(w / 2 + 0.12, w / 2 + 1.4, d / 2 - 0.2, -1, n, 0); void zx;
    for (const [a, b, p, q] of [[-w / 2, w / 2, d / 2 - 0.2, d / 2], [-w / 2, w / 2, -d / 2, -d / 2 + 0.2], [-w / 2, -w / 2 + 0.2, -d / 2, d / 2], [w / 2 - 0.2, w / 2, d / 2 - n * 0.42 + 1.2, d / 2]]) this.caja(a, b, h + 0.2, h + 0.95, p, q, c);
    this.caja(-w / 2 + 0.5, -w / 2 + 1.1, 0.12, 1.9, -d / 2 + 0.6, d / 2 - 2, MADERA2); this.caja(-0.6, 1.6, 0.12, 1.1, -0.4, 0.3, MADERA); this.cajon(w / 2 - 0.9, d / 2 - 0.9);
    this.botin(-w / 2 + 2, 0, o.nivel); this.botin(w / 2 - 2, -d / 2 + 1.4, o.nivel); this.botin(1, d / 2 - 1.3, o.nivel); this.botin(0, 0, 2, h + 0.24); this.loot[this.loot.length - 1].alto = true;
  }
  galpon(o) {
    const { w, d } = o, h = 4.8, R = this.R; this.base(w, d);
    const porton = { a: -1.9, b: 1.9, y0: 0.12, y1: 3.4 };
    this.muro('z', -d / 2, d / 2, -w / 2, h, o.col, [porton]); this.muro('z', -d / 2, d / 2, w / 2, h, o.col, [porton]);
    this.muro('x', -w / 2, w / 2, d / 2, h, o.col, [this.puerta(w / 5), { a: -w / 3 - 1, b: -w / 3 + 1.4, y0: 1.1, y1: 2.2 }]); this.muro('x', -w / 2, w / 2, -d / 2, h, o.col, [{ a: -2, b: 0.4, y0: 1.1, y1: 2.2 }]);
    this.techoDosAguas(w, d, h + 0.16, 1.9, o.techo, 'x');
    // Entrepiso con escalera
    this.caja(-w / 2 + 0.2, -w / 2 + 6, 2.72, 2.88, -d / 2 + 0.2, -d / 2 + 3, MADERA); this.escalera(-w / 2 + 6, -w / 2 + 7.2, -d / 2 + 3.95, -1, 9, 0.12); this.caja(-w / 2 + 5.9, -w / 2 + 6.1, 0.12, 2.72, -d / 2 + 0.2, -d / 2 + 0.4, MADERA2);
    this.botin(-w / 2 + 2.4, -d / 2 + 1.6, 3, 2.92); this.loot[this.loot.length - 1].alto = true;
    const pila = o.lana ? 0xe8e0cf : MADERA; for (const [x, z] of [[2.6, -d / 2 + 1.2], [3.8, -d / 2 + 1.2], [w / 2 - 1.4, d / 2 - 1.3], [-0.6, d / 2 - 1.2]]) this.cajon(x, z, 1.15, 0.12, pila);
    this.cajon(3.2, -d / 2 + 1.2, 1, 1.27, pila); if (R() < 0.6) this.cajon(-w / 2 + 3, d / 2 - 1.4, 1.2, 0.12, pila);
    this.botin(0, 0, o.nivel); this.botin(w / 2 - 3, -1.6, o.nivel); this.botin(-w / 2 + 3.4, 2, o.nivel); this.botin(5, d / 2 - 1.6, o.nivel);
  }
  barraca(o) { // refugio abierto de un lado
    const { w, d } = o, h = 2.7; this.base(w, d, MADERA2); this.muro('x', -w / 2, w / 2, -d / 2, h, MADERA, [this.ventana(0, 1.8)]); this.muro('z', -d / 2, d / 2, -w / 2, h, MADERA); this.muro('z', -d / 2, d / 2, w / 2, h, MADERA, [this.ventana(0)]);
    this.muro('x', -w / 2, -w / 2 + 2.2, d / 2, h, MADERA); this.caja(-w / 2 - 0.3, w / 2 + 0.3, h, h + 0.18, -d / 2 - 0.3, d / 2 + 0.5, 0x6d7f86);
    this.cajon(-w / 2 + 0.9, -d / 2 + 0.9); this.cajon(w / 2 - 0.8, -d / 2 + 0.8, 0.8); this.botin(0.5, -0.4, o.nivel); if (this.R() < 0.7) this.botin(-w / 2 + 2, 0.6, o.nivel);
  }
  contenedor(o) {
    const { w, d } = o, h = 2.7, c = o.col; if (!o.abierto) { this.caja(-w / 2, w / 2, 0, h, -d / 2, d / 2, c, { chapa: 1 }); return; }
    this.caja(-w / 2, w / 2, -1, 0.14, -d / 2, d / 2, HIERRO); this.caja(-w / 2, w / 2, h - 0.12, h, -d / 2, d / 2, c); this.caja(-w / 2, w / 2, 0.14, h, -d / 2, -d / 2 + 0.12, c, { chapa: 1 }); this.caja(-w / 2, w / 2, 0.14, h, d / 2 - 0.12, d / 2, c, { chapa: 1 });
    this.caja(-w / 2, -w / 2 + 0.12, 0.14, h, -d / 2, d / 2, c); this.botin(-w / 2 + 1.4, 0, o.nivel, 0.16); this.botin(0.6, 0, o.nivel, 0.16);
  }
  muelle() {
    const y = 1.55; this.y = 0; const L = 42; for (let i = 0; i < L; i += 3) this.caja(-10 + i, -10 + i + 2.92, y, y + 0.22, -2, 2, i % 2 ? MADERA : 0xa5764e); this.caja(-10, L - 10, y - 0.25, y, -1.7, -1.4, MADERA2); this.caja(-10, L - 10, y - 0.25, y, 1.4, 1.7, MADERA2);
    for (let i = -6; i < L - 10; i += 6) for (const z of [-1.9, 1.9]) this.cil(i, z, 0.18, -9, y + 0.9, MADERA2, { n: 6 });
    this.caja(L - 16, L - 10, y, y + 0.22, -5, 5, MADERA); this.cajon(L - 11.5, 3.8, 1.1, y + 0.22); this.cajon(L - 13, -4, 0.9, y + 0.22); this.botin(L - 13, 1.5, 3, y + 0.25); this.botin(L - 15, -2, 3, y + 0.25); this.loot.slice(-2).forEach(l => (l.libre = true));
  }
  grua() {
    for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) this.caja(x - 0.18, x + 0.18, 0, 8, z - 0.18, z + 0.18, 0xe2a93b);
    this.caja(-1.8, 1.8, 8, 8.4, -1.8, 1.8, 0xe2a93b); this.caja(-1.4, 1.2, 8.4, 10.6, -1.3, 1.3, 0xd9d2c0); this.caja(1.2, 13, 9.6, 10.2, -0.35, 0.35, 0xe2a93b); this.caja(-4, -1.4, 9.2, 10.4, -0.9, 0.9, HIERRO); this.caja(11.9, 12, 4.2, 9.6, -0.05, 0.05, HIERRO, { solido: false }); this.caja(11.4, 12.5, 3.2, 4.2, -0.5, 0.5, OXIDO);
  }
  camioneta(o) {
    const c = o.col; this.caja(-2.2, 2.2, 0.4, 0.95, -0.9, 0.9, c); this.caja(0.1, 1.4, 0.95, 1.7, -0.85, 0.85, c); this.caja(0.2, 1.42, 1.05, 1.6, -0.87, 0.87, 0x35505a, { solido: false }); this.caja(-2.2, -0.05, 0.95, 1.2, -0.9, -0.8, c); this.caja(-2.2, -0.05, 0.95, 1.2, 0.8, 0.9, c); this.caja(-2.2, -2.1, 0.95, 1.2, -0.9, 0.9, c); this.caja(1.42, 2.2, 0.95, 1.08, -0.85, 0.85, c);
    for (const x of [-1.4, 1.4]) for (const z of [-0.85, 0.85]) this.forma('rueda', x, 0.4, z, { r: 0.4, c: 0x2c2a2c }); this.botin(-1, 0, 2, 1.0); this.loot[this.loot.length - 1].libre = true; this.botin(-3.2, 0, 1);
  }
  capilla(o) {
    const { w, d } = o, h = 4, c = BLANCO; this.base(w, d); this.muro('x', -w / 2, w / 2, d / 2, h, c, [this.puerta(0, 2.2)]); this.muro('x', -w / 2, w / 2, -d / 2, h, c, [this.ventana(-2.2), this.ventana(2.2)]);
    for (const s of [-1, 1]) this.muro('z', -d / 2, d / 2, s * w / 2, h, c, [this.ventana(-3), s < 0 ? this.puerta(0.6) : this.ventana(0), this.ventana(3.4)]);
    this.techoDosAguas(w, d, h + 0.16, 2.5, 0x2f6b66, 'z'); this.caja(-1.3, 1.3, h, h + 4.4, d / 2 - 2.4, d / 2 + 0.2, c); this.forma('piramide', 0, h + 4.4, d / 2 - 1.1, { r: 2.1, h: 2.4, c: 0x2f6b66 });
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) this.caja(s > 0 ? 0.95 : -3, s > 0 ? 3 : -0.95, 0.12, 0.6, 1.8 - i * 1.9, 2.2 - i * 1.9, MADERA2); this.caja(-1.1, 1.1, 0.12, 1.1, -d / 2 + 1.2, -d / 2 + 1.9, MADERA);
    this.botin(0, -d / 2 + 2.8, 2); this.botin(-2.9, 4.4, 1); this.botin(2.9, -2.6, 1);
  }
  tanque() { for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) this.caja(x - 0.14, x + 0.14, 0, 6, z - 0.14, z + 0.14, HIERRO); this.caja(-1.9, 1.9, 6, 6.2, -1.9, 1.9, HIERRO); this.cil(0, 0, 1.9, 6.2, 9, 0xb9c2c0); this.forma('cono', 0, 9, 0, { r: 2.1, h: 0.9, c: ROJO }); this.botin(0, 0, 1); }
  plaza() { this.caja(-5, 5, -1, 0.1, -4, 4, 0xc9bfa9); this.cil(0, 0, 1.5, 0, 0.75, HORM, { n: 8 }); this.cil(0, 0, 0.3, 0.75, 4.6, 0x6b7a80, { n: 6 }); this.forma('ancla', 0, 1.2, 0, { c: HIERRO }); for (const [x, z] of [[-3.4, 0], [3.4, 0]]) this.caja(x - 0.3, x + 0.3, 0.1, 0.6, z - 1.1, z + 1.1, MADERA); this.botin(-2.2, 2.6, 1); this.botin(2.6, -2.4, 1); }
  faro() {
    this.cil(0, 0, 4, -2, 0.5, HORM, { n: 16 }); const f = 4; for (let i = 0; i < f; i++) this.forma('cil', 0, 0.5 + i * 4, 0, { r: 2.9 - i * 0.24, r2: 2.9 - (i + 1) * 0.24, h: 4, c: i % 2 ? ROJO : BLANCO, n: 16 }); this.cil(0, 0, 2.8, 0.5, 16.5, 0, { ver: false });
    this.cil(0, 0, 2.7, 16.5, 16.8, HIERRO, { n: 16 }); this.forma('farol', 0, 16.8, 0, { r: 1.3, h: 2.2, c: 0xffe7a8 }); this.forma('cono', 0, 19, 0, { r: 1.8, h: 1.5, c: ROJO }); this.botin(0, 5, 2); this.botin(-5, 0, 1);
  }
  observatorio(o) {
    const w = 13, h = 3.8, c = 0xe6dfd0; this.base(w, w); for (const s of [-1, 1]) { this.muro('x', -w / 2, w / 2, s * w / 2, h, c, [this.puerta(s * 2.5, 2.2), this.ventana(-s * 3.4, 1.8)]); this.muro('z', -w / 2, w / 2, s * w / 2, h, c, [this.ventana(-3.2, 1.8), this.ventana(3.2, 1.8)]); }
    this.caja(-w / 2, w / 2, h, h + 0.2, -w / 2, w / 2, 0xcfc4ae); this.cil(0, 0, 5.4, h + 0.2, h + 1.2, 0xc9bfa9, { n: 18 }); this.cils.push({ x: o.x, z: o.z, r: 4, y0: this.y + h + 1.2, y1: this.y + h + 4.6 }); this.forma('cupula', 0, h + 1.2, 0, { r: 5.2, c: 0x9fb4b3 }); this.forma('telescopio', 0, h + 2.4, 0, { c: HIERRO });
    this.cil(0, 0, 0.9, 0.12, h, 0x6b7a80, { n: 8 }); this.cajon(-w / 2 + 1, -w / 2 + 1); this.cajon(w / 2 - 1, w / 2 - 1); this.mesa(-3.5, 3); this.botin(-3.5, 1.4, 2); this.botin(3.4, -3.2, 2); this.botin(3, 3, 2); this.botin(-4, -3, 1);
  }
  antena(o) { const H = o.chica ? 13 : 22; this.cil(0, 0, 0.75, -1, H, 0, { ver: false }); this.caja(-1.1, 1.1, -1, 0.35, -1.1, 1.1, HORM); this.forma('mastil', 0, 0.35, 0, { h: H, c: ROJO, c2: BLANCO }); this.botin(2.2, 1.2, 1); }
  plato() { this.cil(0, 0, 0.7, 0, 2.2, HORM, { n: 8 }); this.forma('plato', 0, 2.2, 0, { r: 2.6, c: 0xe6dfd0 }); }
  corral(o) { const { w, d } = o, y = this.terreno; const v = (x0, x1, z0, z1) => { const [a, b] = this.mundo((x0 + x1) / 2, (z0 + z1) / 2); this.y = y.at(a, b); for (const q of [0.35, 0.8]) this.caja(x0, x1, q, q + 0.16, z0, z1, MADERA); this.caja((x0 + x1) / 2 - 0.09, (x0 + x1) / 2 + 0.09, -0.6, 1.1, (z0 + z1) / 2 - 0.09, (z0 + z1) / 2 + 0.09, MADERA2); }; for (let i = -w / 2; i < w / 2; i += 2) { v(i, i + 2, d / 2 - 0.05, d / 2 + 0.05); if (Math.abs(i) > 1.5) v(i, i + 2, -d / 2 - 0.05, -d / 2 + 0.05); } for (let i = -d / 2; i < d / 2; i += 2) { v(-w / 2 - 0.05, -w / 2 + 0.05, i, i + 2); if (Math.abs(i) > 1.5) v(w / 2 - 0.05, w / 2 + 0.05, i, i + 2); } this.corralera = { x: o.x, z: o.z }; }
  molino() { this.cil(0, 0, 0.6, -1, 9, 0, { ver: false }); this.forma('mastil', 0, 0, 0, { h: 9, c: HIERRO, c2: HIERRO }); this.forma('aspas', 0, 9, 0.5, { r: 2, c: 0xb9c2c0 }); }
  fardos() { const T = this.terreno, { x, z } = this.o; for (const [a, b, n] of [[0, 0, 2], [2.4, 0.4, 1], [-3, 3, 1], [5, -4, 2], [-6, -5, 1], [8, 5, 1]]) { this.y = T.at(x + a, z + b) - 0.1; for (let i = 0; i < n; i++) this.caja(a - 0.9, a + 0.9, i * 1.05, i * 1.05 + 1.02, b - 0.6, b + 0.6, 0xd9b455, { fardo: 1 }); } }
  barco(o) {
    const c = OXIDO, c2 = 0x7f3a26, y1 = 3.4, cu = 2.9; // casco: borda y cubierta caminable, con un boquete para entrar a la bodega
    this.caja(-14, 10, -1.5, 0.12, -4, 4, HIERRO); const boq = { a: -4, b: -1, y0: 0.12, y1: 2.5, marco: 0x4b2a20 };
    this.muro('x', -14, 10, 4, y1, c, [boq], 0.3); this.muro('x', -14, 10, -4, y1, c, [{ ...boq, a: 3, b: 5.6 }], 0.3); this.muro('z', -4, 4, -14, y1, c2, [], 0.3); this.muro('z', -4, 4, 10, y1, c2, [], 0.3);
    for (const [x, z] of [[11.4, 3], [12.8, 1.9]]) this.caja(10.1, x + 0.7, -1.5, y1 + 0.3, -z, z, c); this.forma('proa', 13.5, -0.4, 0, { c: c2, h: y1 + 1.2 });
    this.caja(-14, 5.6, cu, cu + 0.18, -4, 4, MADERA); this.caja(7.6, 10, cu, cu + 0.18, -4, 4, MADERA); this.caja(5.6, 7.6, cu, cu + 0.18, -4, -0.7, MADERA); this.escalera(5.7, 7.5, 2.9, -1, 9, 0.12);
    this.y += cu + 0.18; this.muro('x', -13, -7, 2.8, 2.7, BLANCO, [this.ventana(-10, 2.4)]); this.muro('x', -13, -7, -2.8, 2.7, BLANCO, [this.ventana(-10, 2.4)]); this.muro('z', -2.8, 2.8, -13, 2.7, BLANCO, []); this.muro('z', -2.8, 2.8, -7, 2.7, BLANCO, [this.puerta(0)]); this.caja(-13.3, -6.6, 2.7, 2.9, -3.1, 3.1, ROJO); this.cil(-11.5, 0, 0.7, 2.9, 5.4, 0xe2a93b, { n: 10 }); this.cil(1, 0, 0.16, 0, 7, MADERA2, { n: 6 }); this.caja(-1.4, 3.4, 5, 5.15, -0.08, 0.08, MADERA2, { solido: false }); this.cajon(-2, -2.6, 1.1, 0); this.cajon(8.6, -2, 1, 0);
    this.botin(-10, 0, 3, 0.05); this.botin(3, 2, 2, 0.05); this.loot.slice(-2).forEach(l => { l.alto = true; l.libre = true; }); this.y -= cu + 0.18;
    this.cajon(-12, -2.6); this.cajon(-11, -2.8, 0.8); this.cajon(1.5, -2.8, 1.1); this.botin(-9, 0, 3); this.botin(-2.4, -1.5, 3); this.botin(2.4, 1.6, 3); this.botin(-12.4, 2, 2);
  }
  boyas() { const T = this.terreno, { x, z } = this.o, C = [ROJO, 0xe2a93b, 0x3f8f58]; let i = 0; for (const [a, b, s] of [[-3, -8, 1], [4, -9, 1.15], [-9, 1, 1.1], [0, 1, 1.35], [6, -1, 1], [-4, 8, 1.2], [4, 9, 1], [11, 0, 0.95], [-12, 9, 1]]) { this.y = T.at(x + a, z + b) - 0.15; this.cil(a, b, 1.25 * s, 0, 2.5 * s, 0, { ver: false }); this.forma('boya', a, 0, b, { r: 1.25 * s, c: C[i++ % 3] }); } this.y = T.at(x, z); this.botin(3, 4, 2); this.botin(-5, -4, 2); }
  mangrullo() {
    const h = 6; for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) this.caja(x - 0.15, x + 0.15, -1.5, h + 3, z - 0.15, z + 0.15, MADERA2);
    this.caja(-2.2, 2.2, h, h + 0.2, -2.2, 2.2, MADERA); for (const [a, b, p, q] of [[-2.2, 2.2, -2.2, -2.05], [-2.2, -2.05, -2.2, 2.2], [2.05, 2.2, -2.2, 2.2], [-2.2, 0.4, 2.05, 2.2]]) this.caja(a, b, h + 0.2, h + 1.1, p, q, MADERA); this.forma('piramide', 0, h + 3, 0, { r: 3.6, h: 1.4, c: 0x6d7f86 }); this.caja(-2.3, 2.3, h + 2.9, h + 3, -2.3, 2.3, MADERA2);
    // Escalera en dos tramos por afuera
    this.escalera(2.4, 3.7, 6.3, -1, 10, 0); this.caja(0.5, 3.7, 2.85, 3, 0.9, 2.1, MADERA, { ver: false, solido: false }); this.caja(2.4, 5.2, 2.85, 3, 0.8, 2.1, MADERA); this.escalera(3.85, 5.2, 2.1, 1, 10, 3); this.caja(0.5, 3.85, h, h + 0.2, 5.1, 6.4, MADERA); this.caja(0.5, 1.9, h, h + 0.2, 2.2, 5.1, MADERA);
    this.botin(0, 0, 3, h + 0.24); this.loot[this.loot.length - 1].alto = true; this.botin(0, 0, 1, 0.05);
  }
  pircas() { // tapias bajas de piedra: sirven de parapeto
    const T = this.terreno, R = this.R; for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 9 + R.range(-2, 2), b = R.range(-6, 6), n = R.int(3, 5); for (let i = 0; i < n; i++) { const lx = a + i * 1.15, [wx, wz] = this.mundo(lx, b); this.y = T.at(wx, wz) - 0.25; this.caja(lx - 0.6, lx + 0.6, 0, 1.2 + R() * 0.18, b - 0.35, b + 0.35, [0x8d8791, 0x9b959c, 0x7f7a86][i % 3], { piedra: 1 }); } } for (const [a, b] of [[0, 2], [-8, -3]]) { this.y = T.at(...this.mundo(a, b)); this.botin(a, b, 1); }
  }

  // ---------- Vegetación y piedras ----------
  naturaleza() {
    const R = this.R, T = this.terreno, sendas = SENDAS.map(([a, b]) => [LUGARES.find(l => l.id === a), LUGARES.find(l => l.id === b)]);
    const aSenda = (x, z) => { let m = 99; for (const [a, b] of sendas) { const dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, hyp(x - a.x - dx * t, z - a.z - dz * t)); } return m; };
    const ocupado = (x, z, r) => { for (const c of this.cajas) if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true; for (const c of this.cils) if (hyp(x - c.x, z - c.z) < c.r + r) return true; return false; };
    const arbol = (x, z) => { const h = T.at(x, z); if (h < 2.2 || T.pend(x, z) > 0.95 || ocupado(x, z, 1.9)) return; const s = R.range(0.8, 1.35); this.arboles.push({ x, z, y: h, s, v: R.int(0, 2), g: R.range(-0.35, 0.35) }); this.cils.push({ x, z, r: 0.26 * s, y0: h - 1, y1: h + 4.2 * s }); };
    for (let i = 0; i < 130; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 36; arbol(38 + Math.cos(a) * r, -108 + Math.sin(a) * r); }
    for (let i = 0; i < 420; i++) { const x = R.range(-165, 165), z = R.range(-165, 165); if (noise2(x * 0.03 + 3, z * 0.03 + 8) > 0.54 && aSenda(x, z) > 5) arbol(x, z); }
    for (let i = 0; i < 230; i++) { const x = R.range(-172, 172), z = R.range(-172, 172), h = T.at(x, z); if (h < 0.3 || aSenda(x, z) < 3 || ocupado(x, z, 1.6)) continue; const r = R.range(0.6, 1.9) * (T.pend(x, z) > 0.6 ? 1.35 : 1), al = r * R.range(0.9, 1.5); this.rocas.push({ x, z, y: h, r, al, g: R() * 6.283, v: R.int(0, 2) }); this.cils.push({ x, z, r: r * 0.88, y0: h - 1.5, y1: h + al * 0.82 }); }
    for (let i = 0; i < 620; i++) { const x = R.range(-165, 165), z = R.range(-165, 165), h = T.at(x, z); if (h < 1.6 || T.pend(x, z) > 0.9 || aSenda(x, z) < 2.5 || ocupado(x, z, 0.8)) continue; this.matas.push({ x, z, y: h, s: R.range(0.8, 1.5), g: R() * 6.283, flor: R() < 0.35 }); }
    // Lugares al aire libre con alguna cosa tirada
    for (let i = 0, n = 0; i < 400 && n < 46; i++) { const x = R.range(-160, 160), z = R.range(-160, 160), h = T.at(x, z); if (h < 0.8 || T.pend(x, z) > 0.7 || ocupado(x, z, 0.8)) continue; this.loot.push({ x, y: h + 0.02, z, nivel: 0 }); n++; }
    this.aSenda = aSenda; this.ocupado = ocupado;
  }
}
