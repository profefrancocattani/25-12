// Trazado de la isla. Todo es original: lugares, edificios y nombres.
// Los edificios son cajas alineadas a los ejes (giros de 90°), así el dibujo y los choques salen de los mismos datos.
import { makeRng, hyp, clamp, noise2 } from './util.js';
import { Terreno, HALF } from './terreno.js';
import { Fisica } from './fisica.js';
import { Rutas } from './rutas.js';

export const LUGARES = [
  { id: 'puerto', nombre: 'Puerto Cholga', x: 150, z: 142, r: 32, h: 2.3 },
  { id: 'chapas', nombre: 'Las Chapas', x: 14, z: 8, r: 34 },
  { id: 'faro', nombre: 'El Faro', x: 142, z: -76, r: 17, cima: true },
  { id: 'observatorio', nombre: 'El Observatorio', x: -116, z: -112, r: 17, cima: true },
  { id: 'antenas', nombre: 'Las Antenas', x: -46, z: 142, r: 17, cima: true },
  { id: 'esquila', nombre: 'La Esquila', x: -176, z: 40, r: 26, h: 5 },
  { id: 'bosque', nombre: 'Bosque Bandera', x: 54, z: -146, r: 20 },
  { id: 'varado', nombre: 'El Varado', x: -26, z: -212, r: 20, h: 1.5 },
  { id: 'boyas', nombre: 'La Boyería', x: 84, z: 76, r: 15 },
  { id: 'cantera', nombre: 'La Cantera', x: -74, z: -34, r: 24 },
  { id: 'salina', nombre: 'La Salina', x: 212, z: 34, r: 27, h: 1.9 },
  { id: 'astillero', nombre: 'El Astillero', x: -164, z: 146, r: 26, h: 2.2 },
  { id: 'molinos', nombre: 'Los Molinos', x: 56, z: 168, r: 22 },
  { id: 'secadero', nombre: 'El Secadero', x: -188, z: -38, r: 22, h: 2.6 },
  { id: 'campamento', nombre: 'Campamento Viejo', x: 106, z: -152, r: 19, h: 4 },
];
// De qué está hecha una pieza según su pintura: así suenan los pasos y las balas.
const DE_PIEDRA = new Set([0xb9b4a8, 0xc9bfa9, 0xcfc4ae, 0x8d8791, 0x9b959c, 0xa8a1a4, 0x7f7a86, 0x9a9294, 0x8a5a48, 0xb8a890, 0x8b979a]), DE_CHAPA = new Set([0x54606a, 0x9c4a2e, 0xb9c2c0, 0x6b7a80, 0x6d7f86, 0xe2a93b, 0xcf3a2b, 0x8f2f27, 0x3f5f68, 0x6e3b32, 0x2f6b66, 0x5a5560]);
export const materia = c => c.m ? c.m : c.piedra !== undefined ? 'piedra' : c.fardo ? 'pasto' : c.cajon || c.grada || c.muro === 2 ? 'madera' : c.c === 0x9a6b45 ? 'madera' : c.chapa || c.muro === 1 || DE_CHAPA.has(c.c) ? 'chapa' : DE_PIEDRA.has(c.c) ? 'piedra' : 'madera';
export const SENDAS = [['chapas', 'boyas'], ['boyas', 'puerto'], ['chapas', 'faro'], ['chapas', 'cantera'], ['cantera', 'observatorio'], ['chapas', 'esquila'], ['chapas', 'antenas'], ['chapas', 'bosque'], ['bosque', 'varado'], ['faro', 'campamento'], ['campamento', 'bosque'], ['esquila', 'secadero'], ['secadero', 'observatorio'], ['esquila', 'astillero'], ['astillero', 'antenas'], ['antenas', 'molinos'], ['molinos', 'puerto'], ['puerto', 'salina'], ['salina', 'faro'], ['cantera', 'secadero'], ['observatorio', 'varado']];

const CHAPA = [0xc8452f, 0x2f8f8a, 0xe2a93b, 0x4f7fa8, 0xd9d2c0, 0x7a9a58, 0xb5607a];
const TECHO = [0x8f2f27, 0x3f5f68, 0x6e3b32, 0x2f6b66, 0x5a5560];
const MADERA = 0x9a6b45, MADERA2 = 0x7b5236, HORM = 0xb9b4a8, HIERRO = 0x54606a, OXIDO = 0x9c4a2e, BLANCO = 0xf1ece0, ROJO = 0xcf3a2b;

export class Isla {
  constructor(seed) {
    const R = this.R = makeRng(seed); this.seed = seed;
    this.cajas = []; this.cils = []; this.formas = []; this.loot = []; this.arboles = []; this.rocas = []; this.matas = []; this.altos = [];
    this.adorno = []; this.adornos = []; this.vidrios = []; this.luces = []; this.humos = []; this.carteles = []; this.guirnaldas = []; // solo dibujo: no chocan ni tapan tiros
    // En cada partida cambia cuál de las tres cimas es la más alta: ahí termina todo.
    const alturas = R.shuffle([46, 31, 27]);
    const cimas = LUGARES.filter(l => l.cima).map((l, i) => ({ id: l.id, x: l.x, z: l.z, H: alturas[i], base: 72 + alturas[i] * 0.55 }));
    const obras = this.obras(), pisos = obras.filter(o => o.piso !== false).map(o => { const g = o.g % 2; return { x: o.x, z: o.z, hw: (g ? o.d : o.w) / 2, hd: (g ? o.w : o.d) / 2, min: o.min, fall: o.fall }; });
    this.terreno = new Terreno(cimas, LUGARES.map(l => ({ x: l.x, z: l.z, r: l.r * 0.62, h: l.h })), pisos);
    this.cumbre = cimas.reduce((a, b) => (this.terreno.at(b.x, b.z) > this.terreno.at(a.x, a.z) ? b : a));
    this.lugares = LUGARES;
    this.hechas = obras; for (const o of obras) { this.o = o; this.y = o.y = this.terreno.at(o.x, o.z); const n = this.cajas.length, k = this.cils.length, M = { camioneta: 'chapa', contenedor: 'chapa', eolico: 'chapa', salina: 'arena' }[o.t]; this[o.t](o); if (M) { for (const c of this.cajas.slice(n)) if (!DE_PIEDRA.has(c.c)) c.m = M; for (const c of this.cils.slice(k)) if (c.m !== 'piedra') c.m = M; } }
    this.naturaleza(); this.senales();
    for (const c of this.cajas) c.m = materia(c); this.fisica = new Fisica(this.terreno, this.cajas.filter(c => c.solido !== false), this.cils);
    // Postigos, macetas y aleros no frenan a la gente, pero la cámara los esquiva.
    const M = 0.12; this.estorbos = new Fisica(this.terreno, this.adorno.map(c => ({ x0: c.x0 - M, x1: c.x1 + M, y0: c.y0 - M, y1: c.y1 + M, z0: c.z0 - M, z1: c.z1 + M })), []);
    this.rutas = new Rutas(this.terreno, this.fisica);
    this.loot = this.loot.filter(l => l.libre || this.rutas.cerca(Math.floor(l.x + HALF), Math.floor(l.z + HALF)) >= 0);
  }

  // ---------- Lista de obras: tipo, posición, giro (0 a 3) y medidas ----------
  // Las coordenadas de cada lugar van medidas desde su centro.
  obras() {
    const o = [], add = (t, x, z, g, p) => o.push({ t, x, z, g, w: 8, d: 6, ...p }), en = id => { const l = LUGARES.find(q => q.id === id); return (t, x, z, g, p) => add(t, l.x + x, l.z + z, g, p); }; let a = en('puerto');
    a('galpon', -8, -14, 0, { w: 18, d: 11, col: 0x2f8f8a, techo: 0x3f5f68, nivel: 3 }); a('galpon', -16, 12, 1, { w: 15, d: 10, col: 0xc8452f, techo: 0x6e3b32, nivel: 3 });
    a('muelle', 28, 2, 0, { piso: false }); a('grua', 13, -8, 0, { w: 4, d: 4 });
    a('contenedor', 6, 10, 0, { w: 6.4, d: 2.8, col: 0xe2a93b, abierto: true, nivel: 2 }); a('contenedor', 6, 14, 0, { w: 6.4, d: 2.8, col: 0x4f7fa8 });
    a('contenedor', -1, 20, 1, { w: 6.4, d: 2.8, col: 0xc8452f, abierto: true, nivel: 2 }); a('contenedor', 13, 5, 1, { w: 6.4, d: 2.8, col: 0x7a9a58 });
    a('casa', -24, -4, 1, { col: 0xe2a93b, techo: 0x5a5560 }); a('camioneta', 1, -2, 0, { piso: false, col: 0xd9d2c0 });
    a = en('chapas'); const P = [[-12, -16, 0, 9, 7, 0], [1, -17, 0, 8, 6, 1], [15, -14, 0, 8, 7, 2], [-22, -2, 1, 9, 7, 3], [20, 2, 3, 9, 7, 4], [-18, 14, 2, 9, 7, 5], [-4, 18, 2, 8, 6, 6], [12, 17, 2, 9, 7, 0], [30, 18, 1, 8, 6, 3], [-32, 20, 0, 8, 6, 4]];
    P.forEach(([x, z, g, w, d, c], i) => a('casa', x, z, g, { w, d, col: CHAPA[c], techo: TECHO[i % 5], fondo: i % 2 === 0 }));
    a('capilla', 1, -32, 0, { w: 8, d: 12 }); a('tanque', 22, -28, 0, { w: 4, d: 4 }); a('plaza', -1, 0, 0, { w: 10, d: 8 }); a('camioneta', 10, -6, 1, { piso: false, col: 0xc8452f }); a('almacen', -26, -20, 1, { w: 11, d: 8, nivel: 2 });
    a = en('faro'); a('faro', 4, -6, 0, { w: 8, d: 8 }); a('casa', -6, 4, 1, { w: 9, d: 7, col: BLANCO, techo: 0x8f2f27, fondo: true }); a('casa', 6, 8, 2, { w: 7, d: 6, col: 0xd9d2c0, techo: 0x3f5f68 });
    a = en('observatorio'); a('observatorio', -4, -5, 0, { w: 13, d: 13, nivel: 2 }); a('casa', 9, 4, 3, { w: 8, d: 6, col: 0xd9d2c0, techo: 0x2f6b66 }); a('barraca', -6, 11, 0, { w: 9, d: 5 });
    a = en('antenas'); a('almacen', -3, -6, 0, { w: 10, d: 7, nivel: 2, col: 0x8b979a }); a('antena', 8, 2, 0, { w: 4, d: 4 }); a('antena', -11, 5, 0, { w: 4, d: 4, chica: true }); a('barraca', 0, 11, 0, { w: 9, d: 5 }); a('plato', 10, -8, 0, { w: 4, d: 4 });
    a = en('esquila'); a('galpon', 0, -2, 1, { w: 20, d: 11, col: 0x9c4a2e, techo: 0x8b979a, nivel: 2, lana: true }); a('casa', 14, 14, 3, { col: 0x7a9a58, techo: 0x6e3b32, fondo: true }); a('casa', -10, 18, 2, { w: 7, d: 6, col: 0xd9d2c0, techo: 0x5a5560 }); a('corral', 16, -8, 0, { w: 14, d: 12, piso: false }); a('molino', -16, 2, 0, { w: 3, d: 3 }); a('fardos', 12, -20, 0, { piso: false });
    a = en('bosque'); a('casa', 2, -2, 0, { w: 8, d: 7, col: MADERA, techo: 0x3f5f68, fondo: true, nivel: 2 }); a('barraca', -10, 8, 1, { w: 8, d: 5 });
    a = en('varado'); a('barco', 0, -1, 0, { w: 28, d: 9, nivel: 3, min: 1.2 }); a('casa', -18, 11, 1, { w: 7, d: 6, col: 0x4f7fa8, techo: 0x6e3b32 });
    a = en('boyas'); a('boyas', 0, 0, 0, { piso: false }); a('barraca', -9, -8, 1, { w: 9, d: 5, nivel: 2 }); a('barraca', 10, 8, 1, { w: 8, d: 5, nivel: 2 });
    a = en('cantera'); a('cantera', 0, 0, 0, { w: 20, d: 16, nivel: 2 }); a('grua', 16, -4, 1, { w: 4, d: 4 }); a('almacen', -18, 6, 1, { w: 10, d: 7, col: 0x8b979a, nivel: 2 }); a('camioneta', 14, 12, 0, { piso: false, col: 0xe2a93b }); a('barraca', 0, 17, 0, { w: 8, d: 5 });
    a = en('salina'); a('salina', 0, 0, 0, { piso: false }); a('barraca', -16, -12, 1, { w: 9, d: 5, nivel: 2 }); a('galpon', -18, 10, 1, { w: 14, d: 10, col: BLANCO, techo: 0x3f5f68, nivel: 2 });
    a = en('astillero'); a('casco', 0, 0, 0, { w: 26, d: 12, nivel: 3, min: 1.6 }); a('galpon', 4, -18, 0, { w: 17, d: 11, col: 0x4f7fa8, techo: 0x6e3b32, nivel: 3 }); a('grua', 18, 8, 2, { w: 4, d: 4 }); a('contenedor', -16, -14, 1, { w: 6.4, d: 2.8, col: 0xe2a93b, abierto: true, nivel: 2 }); a('casa', 20, -8, 3, { w: 8, d: 6, col: 0x7a9a58, techo: 0x5a5560 });
    a = en('molinos'); a('eolico', -14, -6, 0, { w: 4, d: 4 }); a('eolico', 4, 8, 0, { w: 4, d: 4 }); a('eolico', 18, -10, 0, { w: 4, d: 4 }); a('almacen', 0, -8, 0, { w: 10, d: 7, nivel: 2, col: 0xd9d2c0 }); a('barraca', -10, 12, 1, { w: 8, d: 5 });
    a = en('secadero'); a('secadero', 0, 0, 0, { piso: false }); a('casa', 13, -8, 1, { w: 8, d: 6, col: 0xe2a93b, techo: 0x2f6b66, fondo: true }); a('casa', 12, 10, 3, { w: 8, d: 6, col: 0x4f7fa8, techo: 0x8f2f27 }); a('barraca', -10, 13, 0, { w: 8, d: 5, nivel: 2 });
    a = en('campamento'); a('carpa', -8, -5, 0, { w: 4, d: 5, col: 0xe2a93b }); a('carpa', 7, -7, 1, { w: 4, d: 5, col: 0x2f8f8a }); a('carpa', -8, 7, 1, { w: 4, d: 5, col: 0xb5607a }); a('carpa', 9, 6, 0, { w: 4, d: 5, col: 0xc8452f }); a('fogon', 0, 0, 0, { w: 8, d: 8 }); a('barraca', 0, -15, 0, { w: 9, d: 5, nivel: 2 });
    // Sueltos en el camino
    for (const [x, z, g] of [[-104, 12, 0], [80, 2, 2], [52, 124, 1], [-24, -146, 3], [212, -10, 1], [-126, 82, 2]]) add('mangrullo', x, z, g, { w: 5, d: 5, fall: 12 });
    const C = [[-84, 50, 0, 2, 4], [120, 22, 1, 1, 2], [-24, -76, 2, 6, 1], [10, -108, 3, 5, 0], [-146, 2, 1, 0, 3], [38, 200, 0, 3, 4], [178, 92, 1, 4, 1], [-18, 72, 3, 0, 2], [48, -80, 2, 1, 0], [-142, -128, 0, 2, 3], [100, 128, 2, 6, 4], [168, -84, 1, 5, 2], [-70, -200, 1, 4, 0]]; for (const [x, z, g, c, t] of C) add('casa', x, z, g, { w: 8, d: 6, col: CHAPA[c], techo: TECHO[t] });
    for (const [x, z, g] of [[22, 96, 0], [-146, 108, 1], [186, 0, 1], [56, -40, 0], [-202, 92, 0], [8, -178, 1], [104, 176, 0], [-56, 174, 0], [-196, 4, 1], [-68, -84, 1]]) add('barraca', x, z, g, { w: 8, d: 5 });
    for (const [x, z, g] of [[-54, 34, 0], [92, -30, 1], [20, 62, 0], [-134, -48, 1], [76, -118, 0], [-84, -152, 0], [6, 172, 1], [156, 50, 0], [-6, 108, 1], [126, 96, 1], [-160, 82, 0], [30, -190, 1]]) add('pircas', x, z, g, { piso: false });
    return o;
  }

  // ---------- Herramientas de construcción (coordenadas locales a la obra) ----------
  mundo(lx, lz) { const { x, z, g } = this.o; return g === 0 ? [x + lx, z + lz] : g === 1 ? [x - lz, z + lx] : g === 2 ? [x - lx, z - lz] : [x + lz, z - lx]; }
  caja(x0, x1, y0, y1, z0, z1, c, op) {
    const [a, b] = this.mundo(x0, z0), [p, q] = this.mundo(x1, z1);
    const k = { x0: Math.min(a, p), x1: Math.max(a, p), y0: this.y + y0, y1: this.y + y1, z0: Math.min(b, q), z1: Math.max(b, q), c, ...op }; this.cajas.push(k); return k;
  }
  // Detalles que solo se dibujan. Van aparte para que no cambien ni los choques ni el azar de la isla.
  ador(x0, x1, y0, y1, z0, z1, c) { const [a, b] = this.mundo(x0, z0), [p, q] = this.mundo(x1, z1); this.adorno.push({ x0: Math.min(a, p), x1: Math.max(a, p), y0: this.y + y0, y1: this.y + y1, z0: Math.min(b, q), z1: Math.max(b, q), c }); }
  luz(lx, y, lz, r = 1) { const [x, z] = this.mundo(lx, lz); this.luces.push({ x, y: this.y + y, z, r }); }
  suerte(k = 0) { const q = Math.sin(this.o.x * 12.9898 + this.o.z * 78.233 + k * 37.719) * 43758.5453; return q - Math.floor(q); } // azar fijo por edificio
  cil(lx, lz, r, y0, y1, c, op = {}) { const [x, z] = this.mundo(lx, lz); if (op.solido !== false) this.cils.push({ x, z, r, y0: this.y + y0, y1: this.y + y1, liso: op.liso, ver: op.ver, m: materia({ c: c || HIERRO }) }); if (op.ver !== false) this.forma('cil', lx, y0, lz, { r, r2: op.r2 ?? r, h: y1 - y0, c, n: op.n || 10 }); }
  forma(t, lx, y, lz, p) { const [x, z] = this.mundo(lx, lz); this.formas.push({ t, x, y: this.y + y, z, giro: this.o.g, ...p }); }
  botin(lx, lz, nivel = 1, y = 0.14) { const [x, z] = this.mundo(lx, lz); this.loot.push({ x, y: this.y + y, z, nivel, lugar: this.o }); }
  // Muro recto con aberturas [{a, b, y0, y1}] en metros a lo largo del muro.
  muro(eje, desde, hasta, en, alto, c, ab = [], e = 0.24, y = 0) {
    const put = (a, b, y0, y1, col = c, g = e) => { if (b - a < 0.02 || y1 - y0 < 0.02) return; eje === 'x' ? this.caja(a, b, y0, y1, en - g / 2, en + g / 2, col, { muro: this.tabla ? 2 : 1 }) : this.caja(en - g / 2, en + g / 2, y0, y1, a, b, col, { muro: this.tabla ? 2 : 1 }); };
    let x = desde; for (const o of [...ab].sort((p, q) => p.a - q.a)) {
      put(x, o.a, y, alto); put(o.a, o.b, y, o.y0); put(o.a, o.b, o.y1, alto); x = o.b;
      const M = 0.09, col = o.marco ?? 0xf1ece0; // marcos: solo dibujo
      const m = (a, b, y0, y1) => (eje === 'x' ? this.caja(a, b, y0, y1, en - e / 2 - 0.05, en + e / 2 + 0.05, col, { solido: false }) : this.caja(en - e / 2 - 0.05, en + e / 2 + 0.05, y0, y1, a, b, col, { solido: false }));
      m(o.a - M, o.a, o.y0, o.y1 + M); m(o.b, o.b + M, o.y0, o.y1 + M); m(o.a, o.b, o.y1, o.y1 + M); if (o.y0 > 0.3) { m(o.a - M, o.b + M, o.y0 - M, o.y0); this.abertura(eje, o, en, e); }
    } put(x, hasta, y, alto);
  }
  // Ventana: vidrio que se enciende al oscurecer y, en las casas, postigos y a veces una maceta con flores.
  abertura(eje, o, en, e) {
    const s = Math.sign(en) || 1, x = (o.a + o.b) / 2, X = eje === 'x', [wx, wz] = X ? this.mundo(x, en) : this.mundo(en, x); this.vidrios.push({ x: wx, y: this.y + (o.y0 + o.y1) / 2, z: wz, w: o.b - o.a, h: o.y1 - o.y0, eje: (this.o.g % 2 === 0) === X ? 'x' : 'z' }); if (!this.post) return;
    const p = (a, b, y0, y1, f0, f1, c) => { const u = en + s * (e / 2 + f0), v = en + s * (e / 2 + f1); X ? this.ador(a, b, y0, y1, Math.min(u, v), Math.max(u, v), c) : this.ador(Math.min(u, v), Math.max(u, v), y0, y1, a, b, c); }, L = 0.46;
    for (const [a, b] of [[o.a - 0.1 - L, o.a - 0.1], [o.b + 0.1, o.b + 0.1 + L]]) { p(a, b, o.y0 - 0.06, o.y1 + 0.06, 0, 0.06, this.post); for (const y of [o.y0 + 0.12, (o.y0 + o.y1) / 2, o.y1 - 0.12]) p(a + 0.06, b - 0.06, y - 0.05, y + 0.05, 0.06, 0.09, this.post2); }
    if (this.suerte(en * 3 + x) < 0.6) { p(o.a - 0.05, o.b + 0.05, o.y0 - 0.32, o.y0 - 0.1, 0.02, 0.32, MADERA2); const n = 5; for (let i = 0; i < n; i++) { const q = o.a + 0.12 + i * (o.b - o.a - 0.24) / (n - 1), k = this.suerte(i * 7 + en + x), [fx, fz] = X ? this.mundo(q, en + s * (e / 2 + 0.17)) : this.mundo(en + s * (e / 2 + 0.17), q); this.adornos.push({ t: 'flor', x: fx, y: this.y + o.y0 - 0.13 + k * 0.05, z: fz, giro: 0, c: [0xe8436a, 0xffd23e, 0xfff6e6, 0x8a5bc8, 0xff7a35][Math.floor(k * 5)] }); } }
  }
  esquinas(w, d, h, c) { for (const a of [-1, 1]) for (const b of [-1, 1]) this.ador(a * w / 2 + (a > 0 ? -0.1 : -0.17), a * w / 2 + (a > 0 ? 0.17 : 0.1), 0.12, h, b * d / 2 + (b > 0 ? -0.1 : -0.17), b * d / 2 + (b > 0 ? 0.17 : 0.1), c); }
  faroles(lx, lz, s = 1) { this.ador(lx - 0.05, lx + 0.05, 2.5, 2.56, Math.min(lz, lz + s * 0.3), Math.max(lz, lz + s * 0.3), HIERRO); this.ador(lx - 0.13, lx + 0.13, 2.42, 2.5, lz + s * 0.2 - 0.13, lz + s * 0.2 + 0.13, HIERRO); this.luz(lx, 2.32, lz + s * 0.2, 0.8); }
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
    const { w, d } = o, R = this.R, h = 2.95, dx = R.pick([-1, 0, 1]) * (w / 2 - 2.2); this.base(w, d); const claro = [BLANCO, 0xd9d2c0].includes(o.col), C2 = claro ? [0x2f6b66, 0x8f2f27, 0x3f5f68] : [BLANCO, 0xfff0d0, 0xe2a93b], i2 = Math.floor(this.suerte(1) * 3); this.post = C2[i2] === o.col ? BLANCO : C2[i2]; this.post2 = this.post === BLANCO || this.post === 0xfff0d0 ? 0xd6cbb2 : claro ? 0x1f4a48 : 0xb98a2c; this.tabla = this.suerte(2) < 0.45;
    this.muro('x', -w / 2, w / 2, d / 2, h, o.col, [this.puerta(dx), ...(Math.abs(dx) > 1 ? [this.ventana(-dx * 0.8)] : [])]);
    this.muro('x', -w / 2, w / 2, -d / 2, h, o.col, o.fondo ? [this.puerta(-dx || 1.6), this.ventana(dx || -2)] : [this.ventana(-w / 4), this.ventana(w / 4)]);
    this.muro('z', -d / 2, d / 2, -w / 2, h, o.col, [this.ventana(0)]); this.muro('z', -d / 2, d / 2, w / 2, h, o.col, [this.ventana(0)]);
    this.post = null; this.tabla = false; this.esquinas(w, d, h, claro ? 0xd9d2c0 : BLANCO); this.faroles(dx + (dx > 0 ? -1.4 : 1.4), d / 2 + 0.12); this.luz(-w / 4, 2.62, 0, 1.1); if (w > 7) this.luz(w / 4, 2.62, 0, 1.1);
    this.caja(dx - 1.1, dx + 1.1, -0.5, 0.06, d / 2, d / 2 + 0.9, HORM);
    this.techoDosAguas(w, d, h + 0.14, 1.7, o.techo, R() < 0.75 ? 'x' : 'z');
    o.dx = dx; if (R() < 0.7) { const cx = (R() < 0.5 ? -1 : 1) * (w / 2 - 1.2); { const s = Math.sign(cx), x = s * (w / 2 - 0.4), z = -d / 4 + 0.12; o.cocina = [x, z, s]; this.caja(x - 0.28, x + 0.28, 0.12, 0.85, z - 0.28, z + 0.28, HIERRO); } this.caja(cx - 0.28, cx + 0.28, h, h + 2.5, -d / 4 - 0.28, -d / 4 + 0.28, 0x8a5a48); this.ador(cx - 0.38, cx + 0.38, h + 2.32, h + 2.52, -d / 4 - 0.38, -d / 4 + 0.38, 0x6e4638); if (this.suerte(5) < 0.62) { const [hx, hz] = this.mundo(cx, -d / 4); this.humos.push({ x: hx, y: this.y + h + 2.7, z: hz }); } }
    if (w > 8.5) this.muro('z', -d / 2, 0.2, 0.9 * Math.sign(-dx || 1), h, 0xd8cdb4, [], 0.18);
    if (this.suerte(8) < 0.65) { o.cama = [-w / 2 + 0.12, -w / 2 + 1.02, d / 2 - 2.02, d / 2 - 0.12]; const [a, b, p, q] = o.cama; this.caja(a, b, 0.12, 0.5, p, q, MADERA2); }
    this.mesa(-w / 2 + 1.5, -d / 2 + 1.1); if (R() < 0.6) this.cajon(w / 2 - 0.8, -d / 2 + 0.8);
    this.botin(-w / 2 + 1.5, -d / 2 + 2.2, o.nivel); this.botin(w / 2 - 1.4, d / 2 - 1.3, o.nivel); if (R() < 0.7) this.botin(w / 2 - 1.8, -d / 2 + 1.7, o.nivel);
  }
  almacen(o) {
    const { w, d } = o, h = 3.4, c = o.col || 0x4f7fa8; this.base(w, d);
    this.muro('x', -w / 2, w / 2, d / 2, h, c, [this.puerta(-w / 4, 2.4), this.ventana(w / 4, 2.2)]); this.muro('x', -w / 2, w / 2, -d / 2, h, c, [this.puerta(w / 4)]);
    this.muro('z', -d / 2, d / 2, -w / 2, h, c, [this.ventana(0)]); this.muro('z', -d / 2, d / 2, w / 2, h, c, [this.ventana(-1)]);
    this.esquinas(w, d, h, BLANCO); this.luz(-w / 4, 3, 0, 1.2); this.luz(w / 4, 3, 0, 1.2); this.faroles(-w / 4 + 1.7, d / 2 + 0.12);
    // Techo plano con baranda y escalera afuera: el techo es un buen puesto de vigía.
    this.caja(-w / 2, w / 2, h, h + 0.2, -d / 2, d / 2, 0x8b979a); const n = 12, zx = w / 2 + 0.75;
    this.escalera(w / 2 + 0.12, w / 2 + 1.4, d / 2 - 0.2, -1, n, 0); const zt = d / 2 - 0.2 - n * 0.42 + 0.2;
    this.altos.push({ x: o.x, z: o.z, y: this.y + h + 0.2, pie: this.mundo(zx, d / 2 + 0.9), sube: [[zx, d / 2 + 0.2], [zx, zt], [w / 2 - 1, zt], [0, 0]].map(q => this.mundo(...q)) });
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
    this.esquinas(w, d, h, o.col === BLANCO ? 0x3f5f68 : BLANCO); for (const x of [-w / 4, w / 4]) this.luz(x, 4.3, 0, 1.6); this.faroles(w / 5 + 1.5, d / 2 + 0.12); for (const s of [-1, 1]) for (const [y0, y1, z0, z1] of [[3.4, 3.62, -2.12, 2.12], [0.12, 3.4, -2.12, -1.9], [0.12, 3.4, 1.9, 2.12]]) this.ador(s * w / 2 + (s > 0 ? 0.1 : -0.2), s * w / 2 + (s > 0 ? 0.2 : -0.1), y0, y1, z0, z1, BLANCO);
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
    this.luz(0, 2.4, 0.4, 1); this.cajon(-w / 2 + 0.9, -d / 2 + 0.9); this.cajon(w / 2 - 0.8, -d / 2 + 0.8, 0.8); this.botin(0.5, -0.4, o.nivel); if (this.R() < 0.7) this.botin(-w / 2 + 2, 0.6, o.nivel);
  }
  contenedor(o) {
    const { w, d } = o, h = 2.7, c = o.col; if (!o.abierto) { this.caja(-w / 2, w / 2, 0, h, -d / 2, d / 2, c, { chapa: 1 }); return; }
    this.caja(-w / 2, w / 2, -1, 0.14, -d / 2, d / 2, HIERRO); this.caja(-w / 2, w / 2, h - 0.12, h, -d / 2, d / 2, c); this.caja(-w / 2, w / 2, 0.14, h, -d / 2, -d / 2 + 0.12, c, { chapa: 1 }); this.caja(-w / 2, w / 2, 0.14, h, d / 2 - 0.12, d / 2, c, { chapa: 1 });
    this.caja(-w / 2, -w / 2 + 0.12, 0.14, h, -d / 2, d / 2, c); this.botin(-w / 2 + 1.4, 0, o.nivel, 0.16); this.botin(0.6, 0, o.nivel, 0.16);
  }
  muelle() {
    const y = 1.55; this.y = 0; const L = 42; for (let i = 0; i < L; i += 3) this.caja(-10 + i, -10 + i + 2.92, y, y + 0.22, -2, 2, i % 2 ? MADERA : 0xa5764e); this.caja(-10, L - 10, y - 0.25, y, -1.7, -1.4, MADERA2); this.caja(-10, L - 10, y - 0.25, y, 1.4, 1.7, MADERA2);
    for (let i = -6; i < L - 10; i += 6) for (const z of [-1.9, 1.9]) this.cil(i, z, 0.18, -9, y + 0.9, MADERA2, { n: 6 });
    this.caja(L - 16, L - 10, y, y + 0.22, -5, 5, MADERA); for (let i = -6; i < L - 10; i += 12) for (const z of [-1.9, 1.9]) this.luz(i, y + 1.05, z, 0.8); this.cajon(L - 11.5, 3.8, 1.1, y + 0.22); this.cajon(L - 13, -4, 0.9, y + 0.22); this.botin(L - 13, 1.5, 3, y + 0.25); this.botin(L - 15, -2, 3, y + 0.25); this.loot.slice(-2).forEach(l => (l.libre = true));
  }
  grua() {
    for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) this.caja(x - 0.18, x + 0.18, 0, 8, z - 0.18, z + 0.18, 0xe2a93b);
    const L = { liso: 1 }; this.caja(-1.8, 1.8, 8, 8.4, -1.8, 1.8, 0xe2a93b, L); this.caja(-1.4, 1.2, 8.4, 10.6, -1.3, 1.3, 0xd9d2c0, L); for (let i = 0; i < 6; i++) this.caja(1.2 + i * 1.97, 3.17 + i * 1.97, 9.6, 10.2, -0.35, 0.35, 0xe2a93b, L); this.caja(-4, -1.4, 9.2, 10.4, -0.9, 0.9, HIERRO, L); this.caja(11.9, 12, 4.2, 9.6, -0.05, 0.05, HIERRO, { solido: false }); this.caja(11.4, 12.5, 3.2, 4.2, -0.5, 0.5, OXIDO);
  }
  camioneta(o) {
    const c = o.col; this.caja(-2.2, 2.2, 0.4, 0.95, -0.9, 0.9, c); this.caja(0.1, 1.4, 0.95, 1.7, -0.85, 0.85, c); this.caja(0.2, 1.42, 1.05, 1.6, -0.87, 0.87, 0x35505a, { solido: false }); this.caja(-2.2, -0.05, 0.95, 1.2, -0.9, -0.8, c); this.caja(-2.2, -0.05, 0.95, 1.2, 0.8, 0.9, c); this.caja(-2.2, -2.1, 0.95, 1.2, -0.9, 0.9, c); this.caja(1.42, 2.2, 0.95, 1.08, -0.85, 0.85, c);
    for (const x of [-1.4, 1.4]) for (const z of [-0.85, 0.85]) this.forma('rueda', x, 0.4, z, { r: 0.4, c: 0x2c2a2c }); this.botin(-1, 0, 2, 1.0); this.loot[this.loot.length - 1].libre = true; this.botin(-3.2, 0, 1);
  }
  capilla(o) {
    const { w, d } = o, h = 4, c = BLANCO; this.base(w, d); this.muro('x', -w / 2, w / 2, d / 2, h, c, [this.puerta(0, 2.2)]); this.muro('x', -w / 2, w / 2, -d / 2, h, c, [this.ventana(-2.2), this.ventana(2.2)]);
    for (const s of [-1, 1]) this.muro('z', -d / 2, d / 2, s * w / 2, h, c, [this.ventana(-3), s < 0 ? this.puerta(0.6) : this.ventana(0), this.ventana(3.4)]);
    this.esquinas(w, d, h, 0x2f6b66); this.luz(0, 3.4, -2, 1.5); this.luz(0, 3.4, 2, 1.5); this.faroles(1.5, d / 2 + 0.12); this.techoDosAguas(w, d, h + 0.16, 2.5, 0x2f6b66, 'z'); this.caja(-1.3, 1.3, h, h + 4.4, d / 2 - 2.4, d / 2 + 0.2, c, { liso: 1 }); this.forma('piramide', 0, h + 4.4, d / 2 - 1.1, { r: 2.1, h: 2.4, c: 0x2f6b66 });
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) this.caja(s > 0 ? 0.95 : -3, s > 0 ? 3 : -0.95, 0.12, 0.6, 1.8 - i * 1.9, 2.2 - i * 1.9, MADERA2); this.caja(-1.1, 1.1, 0.12, 1.1, -d / 2 + 1.2, -d / 2 + 1.9, MADERA);
    this.botin(0, -d / 2 + 2.8, 2); this.botin(-2.9, 4.4, 1); this.botin(2.9, -2.6, 1);
  }
  tanque() { for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) this.caja(x - 0.14, x + 0.14, 0, 6, z - 0.14, z + 0.14, HIERRO); this.caja(-1.9, 1.9, 6, 6.2, -1.9, 1.9, HIERRO, { liso: 1 }); this.cil(0, 0, 1.9, 6.2, 9, 0xb9c2c0, { liso: 1 }); this.forma('cono', 0, 9, 0, { r: 2.1, h: 0.9, c: ROJO }); this.botin(0, 0, 1); }
  plaza() { this.caja(-5, 5, -1, 0.1, -4, 4, 0xc9bfa9); this.cil(0, 0, 1.5, 0, 0.75, HORM, { n: 8 }); this.cil(0, 0, 0.3, 0.75, 4.6, 0x6b7a80, { n: 6 }); this.forma('ancla', 0, 1.2, 0, { c: HIERRO }); for (const [x, z] of [[-3.4, 0], [3.4, 0]]) this.caja(x - 0.3, x + 0.3, 0.1, 0.6, z - 1.1, z + 1.1, MADERA); this.botin(-2.2, 2.6, 1); this.botin(2.6, -2.4, 1); }
  faro() {
    this.cil(0, 0, 4, -2, 0.5, HORM, { n: 16 }); const f = 4; for (let i = 0; i < f; i++) this.forma('cil', 0, 0.5 + i * 4, 0, { r: 2.9 - i * 0.24, r2: 2.9 - (i + 1) * 0.24, h: 4, c: i % 2 ? ROJO : BLANCO, n: 16 }); this.cil(0, 0, 2.8, 0.5, 16.5, 0, { ver: false, liso: 1 });
    this.cil(0, 0, 2.7, 16.5, 16.8, HIERRO, { n: 16, liso: 1 }); this.forma('farol', 0, 16.8, 0, { r: 1.3, h: 2.2, c: 0xffe7a8 }); this.forma('cono', 0, 19, 0, { r: 1.8, h: 1.5, c: ROJO }); this.botin(0, 5, 2); this.botin(-5, 0, 1);
  }
  observatorio(o) {
    const w = 13, h = 3.8, c = 0xe6dfd0; this.base(w, w); for (const s of [-1, 1]) { this.muro('x', -w / 2, w / 2, s * w / 2, h, c, [this.puerta(s * 2.5, 2.2), this.ventana(-s * 3.4, 1.8)]); this.muro('z', -w / 2, w / 2, s * w / 2, h, c, [this.ventana(-3.2, 1.8), this.ventana(3.2, 1.8)]); }
    this.caja(-w / 2, w / 2, h, h + 0.2, -w / 2, w / 2, 0xcfc4ae); this.cil(0, 0, 5.4, h + 0.2, h + 1.2, 0xc9bfa9, { n: 18 }); this.cils.push({ ver: false, x: o.x, z: o.z, r: 4, y0: this.y + h + 1.2, y1: this.y + h + 4.6, liso: 1, m: 'chapa' }); this.forma('cupula', 0, h + 1.2, 0, { r: 5.2, c: 0x9fb4b3 }); this.forma('telescopio', 0, h + 2.4, 0, { c: HIERRO });
    this.cil(0, 0, 0.9, 0.12, h, 0x6b7a80, { n: 8 }); this.cajon(-w / 2 + 1, -w / 2 + 1); this.cajon(w / 2 - 1, w / 2 - 1); this.mesa(-3.5, 3); this.botin(-3.5, 1.4, 2); this.botin(3.4, -3.2, 2); this.botin(3, 3, 2); this.botin(-4, -3, 1);
  }
  antena(o) { const H = o.chica ? 13 : 22; this.cil(0, 0, 0.75, -1, H, 0, { ver: false, liso: 1 }); this.caja(-1.1, 1.1, -1, 0.35, -1.1, 1.1, HORM); this.forma('mastil', 0, 0.35, 0, { h: H, c: ROJO, c2: BLANCO }); this.botin(2.2, 1.2, 1); }
  plato() { this.cil(0, 0, 0.7, 0, 2.2, HORM, { n: 8 }); this.forma('plato', 0, 2.2, 0, { r: 2.6, c: 0xe6dfd0 }); }
  corral(o) { const { w, d } = o, y = this.terreno; const v = (x0, x1, z0, z1) => { const [a, b] = this.mundo((x0 + x1) / 2, (z0 + z1) / 2); this.y = y.at(a, b); for (const q of [0.35, 0.8]) this.caja(x0, x1, q, q + 0.16, z0, z1, MADERA); this.caja((x0 + x1) / 2 - 0.09, (x0 + x1) / 2 + 0.09, -0.6, 1.1, (z0 + z1) / 2 - 0.09, (z0 + z1) / 2 + 0.09, MADERA2); }; for (let i = -w / 2; i < w / 2; i += 2) { v(i, i + 2, d / 2 - 0.05, d / 2 + 0.05); if (Math.abs(i) > 1.5) v(i, i + 2, -d / 2 - 0.05, -d / 2 + 0.05); } for (let i = -d / 2; i < d / 2; i += 2) { v(-w / 2 - 0.05, -w / 2 + 0.05, i, i + 2); if (Math.abs(i) > 1.5) v(w / 2 - 0.05, w / 2 + 0.05, i, i + 2); } this.corralera = { x: o.x, z: o.z }; }
  molino() { this.cil(0, 0, 0.6, -1, 9, 0, { ver: false, liso: 1 }); this.forma('mastil', 0, 0, 0, { h: 9, c: HIERRO, c2: HIERRO }); this.forma('aspas', 0, 9, 0.5, { r: 2, c: 0xb9c2c0 }); }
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
    this.caja(-2.2, 2.2, h, h + 0.2, -2.2, 2.2, MADERA); for (const [a, b, p, q] of [[-2.2, 2.2, -2.2, -2.05], [-2.2, -2.05, -2.2, 2.2], [2.05, 2.2, -2.2, 2.2], [-2.2, 0.4, 2.05, 2.2]]) this.caja(a, b, h + 0.2, h + 1.1, p, q, MADERA); this.forma('piramide', 0, h + 3, 0, { r: 3.6, h: 1.4, c: 0x6d7f86 }); this.caja(-2.3, 2.3, h + 2.9, h + 3, -2.3, 2.3, MADERA2, { liso: 1 });
    // Escalera en dos tramos por afuera
    this.escalera(2.4, 3.7, 6.3, -1, 10, 0); this.caja(0.5, 3.7, 2.85, 3, 0.9, 2.1, MADERA, { ver: false, solido: false }); this.caja(2.4, 5.2, 2.85, 3, 0.8, 2.1, MADERA); this.escalera(3.85, 5.2, 2.1, 1, 10, 3); this.caja(0.5, 3.85, h, h + 0.2, 5.1, 6.4, MADERA); this.caja(0.5, 1.9, h, h + 0.2, 2.2, 5.1, MADERA);
    this.botin(0, 0, 3, h + 0.24); this.loot[this.loot.length - 1].alto = true; this.botin(0, 0, 1, 0.05);
  }
  cantera() { // escalones de piedra cortada: se trepan y dan reparo
    const P = [0x8d8791, 0x9b959c, 0xa8a1a4, 0x7f7a86]; this.caja(-10, 10, -2, 0.1, -8, 8, 0x9a9294);
    for (const [x0, x1, y1, z0, z1] of [[-10, 10, 1.1, -8, -4.6], [-10, 5, 2.2, -8, -5.8], [-10, -1, 3.3, -8, -6.8], [-10, -7, 1.1, -4.6, 2], [-10, -8.4, 2.2, -4.6, -1]]) this.caja(x0, x1, 0, y1, z0, z1, P[Math.round(y1) % 4]);
    this.caja(5, 6.6, 0, 0.55, -4.6, -3.6, P[2]); this.caja(-3.2, -1.8, 0, 0.55, -4.6, -3.6, P[2]); this.caja(5, 6.4, 1.1, 1.65, -7.2, -5.8, P[2]); this.caja(-1, 0.4, 2.2, 2.75, -7.4, -6, P[2]);
    for (const [x, z, n] of [[3, 2, 2], [7.4, 4.6, 1], [-3.4, 4.8, 2], [0, -1.2, 1], [8.4, -1.2, 1]]) for (let i = 0; i < n; i++) this.caja(x - 0.95, x + 0.95, 0.1 + i * 0.95, 1.02 + i * 0.95, z - 0.7, z + 0.7, P[(i + Math.round(x + 9)) % 4], { piedra: i });
    this.botin(4.6, 0, 2, 0.14); this.botin(-5, 1, 2, 0.14); this.botin(6, 7, 1, 0.14); this.botin(-6, -7.4, 3, 3.34); this.loot[this.loot.length - 1].alto = true;
  }
  salina() { // piletones bajos y parvas de sal
    const T = this.terreno, SAL = [0xf4efe6, 0xeadfe0, 0xf0e2d6]; let i = 0;
    for (const [x, z] of [[-6, -13], [5, -13], [-6, -4], [5, -4]]) { this.y = T.at(...this.mundo(x, z)); const w = 4.9, d = 3.9, b = 0xb8a890; this.caja(x - w, x + w, -0.8, 0.16, z - d, z + d, SAL[i++ % 3]); this.caja(x - w, x + w, 0, 0.38, z - d - 0.2, z - d + 0.1, b); this.caja(x - w, x + w, 0, 0.38, z + d - 0.1, z + d + 0.2, b); this.caja(x - w - 0.2, x - w + 0.1, 0, 0.38, z - d, z + d, b); this.caja(x + w - 0.1, x + w + 0.2, 0, 0.38, z - d, z + d, b); }
    for (const [x, z, r] of [[-3, 7, 2.6], [3.4, 9, 2.1], [8, 5.4, 2.4], [-7.6, 12, 2], [1, 15, 2.4], [8.6, 13, 1.7]]) { this.y = T.at(...this.mundo(x, z)) - 0.15; this.forma('cono', x, 0, z, { r, h: r * 1.05, c: SAL[0] }); for (let k = 0; k < 3; k++) this.cil(x, z, r * (0.86 - k * 0.27), 0, r * (0.32 + k * 0.27), 0, { ver: false }); }
    for (const [x, z, n] of [[0, 4, 2], [-3, 11, 2], [5, 12, 1], [0.4, -8.4, 1]]) { this.y = T.at(...this.mundo(x, z)); this.botin(x, z, n, 0.2); }
  }
  casco() { // un barco a medio hacer sobre la grada: costillas a la vista y un andamio para subir
    const M = [MADERA, 0xa5764e]; this.caja(-13, 13, -2, 0.12, -6, 6, HORM); this.caja(-11, 11, 0.12, 0.5, -0.35, 0.35, MADERA2);
    for (let i = 0; i <= 10; i++) { const x = -10 + i * 2, k = 1 - Math.max(0, (x - 3) / 9) ** 2 * 0.72, b = 3.4 * k, h = 3.2 + Math.abs(x) * 0.05; for (const s of [-1, 1]) { this.caja(x - 0.12, x + 0.12, 0.5, h, s * b - 0.14, s * b + 0.14, M[i % 2]); if (i < 10 && i !== 4 && i !== 5) { const y1 = i < 3 || i > 7 ? 2.5 : 1.15; this.caja(x + 0.12, x + 1.88, 0.45, y1, s * b - 0.1, s * b + 0.1, OXIDO, { muro: 1 }); } } this.caja(x - 0.1, x + 0.1, 0.34, 0.5, -b, b, M[i % 2]); }
    this.caja(-9, 9, 2.72, 2.9, 4.2, 5.8, MADERA); for (let x = -8.8; x <= 9; x += 4.4) this.caja(x - 0.1, x + 0.1, 0.12, 3.9, 5.6, 5.8, MADERA2); this.caja(-9, 9, 3.75, 3.87, 5.64, 5.76, MADERA2);
    for (let i = 0; i < 9; i++) this.caja(9 + (8 - i) * 0.42, 9.42 + (8 - i) * 0.42, 0.12 + i * 0.3 + 0.14, 0.12 + (i + 1) * 0.3, 4.4, 5.6, MADERA, { grada: 1 });
    this.cajon(-7, -5, 1.1); this.cajon(6, -5.1, 0.95); this.botin(-6, 0.9, 3, 0.55); this.botin(1, -1.2, 3, 0.55); this.botin(6, 0.9, 2, 0.55); this.botin(-4, 5, 3, 2.94); this.loot[this.loot.length - 1].alto = true; this.botin(0, -5, 2);
  }
  eolico() { this.cil(0, 0, 1.5, -1, 0.4, HORM, { n: 12 }); this.cil(0, 0, 0.85, 0.4, 21, BLANCO, { n: 12, r2: 0.5, liso: 1 }); this.caja(-0.6, 0.6, 20.6, 22, -1.5, 1.6, 0xd9d2c0, { liso: 1 }); this.forma('aspas', 0, 21.3, 1.95, { r: 9, c: BLANCO, largas: true }); this.botin(2.4, 1.6, 1); }
  secadero() { // varales con pescado colgado
    const T = this.terreno, F = [0xb9a58a, 0x9fb0b0, 0xc9b190]; for (const [x, z] of [[-9, -8], [-9, -2], [-9, 4], [-1, -10], [-1, -4], [-1, 2]]) {
      this.y = T.at(...this.mundo(x, z)); for (const s of [-2.6, 2.6]) this.caja(x + s - 0.09, x + s + 0.09, -1, 2.2, z - 0.09, z + 0.09, MADERA2); this.caja(x - 2.9, x + 2.9, 2.1, 2.24, z - 0.07, z + 0.07, MADERA);
      for (let i = 0; i < 9; i++) this.caja(x - 2.2 + i * 0.55 - 0.09, x - 2.2 + i * 0.55 + 0.09, 1.25 + (i % 3) * 0.08, 2.1, z - 0.035, z + 0.035, F[i % 3], { solido: false }); this.caja(x - 0.7, x + 0.7, 0, 0.7, z + 1.5, z + 2.3, MADERA, { cajon: 1 }); }
    for (const [a, b, n] of [[-5, -5, 1], [-5, 1, 2], [4, -7, 1]]) { this.y = T.at(...this.mundo(a, b)); this.botin(a, b, n); }
  }
  carpa(o) { // dos paños de lona, abierta en las puntas
    const { w, d } = o, h = 2.5; this.base(w, d, 0x8a7a58); for (let i = 0; i < 5; i++) { const y0 = 0.12 + i * h / 5, y1 = y0 + h / 5, x = w / 2 * (1 - i / 5); if (i < 3) for (const s of [-1, 1]) this.caja(Math.min(s * x, s * (x - 0.15)), Math.max(s * x, s * (x - 0.15)), y0, y1, -d / 2, d / 2, 0, { ver: false }); } // choca solo lo bajo: se entra parado
    this.forma('lona', 0, 0.12, 0, { w, d, h, c: o.col }); this.caja(-0.05, 0.05, 0.12, h + 0.15, d / 2 - 0.12, d / 2 - 0.02, MADERA2, { solido: false }); this.caja(-0.05, 0.05, 0.12, h + 0.15, -d / 2 + 0.02, -d / 2 + 0.12, MADERA2, { solido: false }); this.botin(0, 0, 1); if (this.R() < 0.5) this.botin(0, -1.3, 1);
  }
  fogon() { this.humos.push({ x: this.o.x, y: this.y + 0.35, z: this.o.z, fuego: 1 }); this.luz(0, 0.7, 0, 2.2); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; this.caja(Math.cos(a) * 1.1 - 0.22, Math.cos(a) * 1.1 + 0.22, -0.2, 0.28, Math.sin(a) * 1.1 - 0.22, Math.sin(a) * 1.1 + 0.22, 0x7f7a86, { piedra: 1 }); } this.forma('cono', 0, 0, 0, { r: 0.55, h: 0.8, c: 0x4b3a30 }); for (const [x0, x1, z0, z1] of [[-3.4, -2.8, -1.4, 1.4], [2.8, 3.4, -1.4, 1.4], [-1.4, 1.4, 2.8, 3.4]]) this.caja(x0, x1, -0.3, 0.5, z0, z1, MADERA2); this.botin(0, -2.4, 2); this.botin(2, 4.4, 1); }
  pircas() { // tapias bajas de piedra: sirven de parapeto
    const T = this.terreno, R = this.R; for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 9 + R.range(-2, 2), b = R.range(-6, 6), n = R.int(3, 5); for (let i = 0; i < n; i++) { const lx = a + i * 1.15, [wx, wz] = this.mundo(lx, b); this.y = T.at(wx, wz) - 0.25; this.caja(lx - 0.6, lx + 0.6, 0, 1.2 + R() * 0.18, b - 0.35, b + 0.35, [0x8d8791, 0x9b959c, 0x7f7a86][i % 3], { piedra: 1 }); } } for (const [a, b] of [[0, 2], [-8, -3]]) { this.y = T.at(...this.mundo(a, b)); this.botin(a, b, 1); }
  }

  // ---------- Carteles y guirnaldas (después de la vegetación, para no moverla) ----------
  aSenda(x, z) { let m = 99; for (const q of SENDAS) { const [a, b] = [q[0], q[1]].map(id => LUGARES.find(l => l.id === id)), dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, hyp(x - a.x - dx * t, z - a.z - dz * t)); } return m; }
  senales() {
    const T = this.terreno; for (const l of LUGARES) {
      const S = SENDAS.filter(q => q.includes(l.id)), n = S.length * 24; // si el primer camino no da lugar, prueba con los otros
      for (let i = 0; i < n * 2; i++) { const k = i % 24, s = S[Math.floor(i / 24) % S.length], o = LUGARES.find(q => q.id === (s[0] === l.id ? s[1] : s[0])), D = hyp(o.x - l.x, o.z - l.z), dx = (o.x - l.x) / D, dz = (o.z - l.z) / D, X = Math.abs(dz) > Math.abs(dx); /* el cartel cruza el camino */ const r = l.r * (i < n ? 0.95 : 0.6) + Math.floor(k / 2) * 1.6, e = (k % 2 ? 1 : -1) * (i < n ? 3.4 : 5.2), x = l.x + dx * r - dz * e, z = l.z + dz * r + dx * e, y = T.at(x, z); if (y < 1.1 || T.pend(x, z) > 0.5 || this.ocupado(x, z, 2.8)) continue;
        let base = y; for (let j = 0; j < 12; j++) base = Math.max(base, T.at(x + Math.cos(j * 0.5236) * 2.4, z + Math.sin(j * 0.5236) * 2.4)); /* en una ladera manda el suelo más alto */ this.o = { x, z, g: X ? 0 : 1 }; this.y = base; for (const q of [-1.35, 1.35]) this.caja(q - 0.09, q + 0.09, Math.min(0, (X ? T.at(x + q, z) : T.at(x, z + q)) - base, (X ? T.at(x - q, z) : T.at(x, z - q)) - base) - 0.6, 3.2, -0.09, 0.09, MADERA2); this.caja(-1.75, 1.75, 2.05, 2.9, -0.05, 0.05, MADERA); /* más alto que cualquier vehículo: si no, el tablero los traba */ this.carteles.push({ x, y: base + 2.475, z, giro: X ? 0 : Math.PI / 2, nombre: l.nombre }); break; }
    }
    for (const [id, cx, cz, w, d, h, eje] of [['chapas', -1, 0, 6.4, 5.4, 4.5, 4.7], ['campamento', 0, 0, 5.2, 5.2, 3.6, 0]]) {
      const l = LUGARES.find(q => q.id === id), x = l.x + cx, z = l.z + cz, P = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [[0, 0], [1.6, 0], [0, 1.6], [1.6, 1.6], [2.6, 0], [0, 2.6]].map(([i, j]) => [x + a * (w + i), z + b * (d + j)]).find(([i, j]) => !this.ocupado(i, j, 0.25) && this.aSenda(i, j) > 2.2); if (!q) continue; /* los postes dejan libre el camino */ this.o = { x: q[0], z: q[1], g: 0 }; this.y = T.at(q[0], q[1]); this.cil(0, 0, 0.08, -0.6, h + 0.15, MADERA2, { n: 6 }); P.push([this.o.x, this.y + h, this.o.z]); }
      for (let i = 0; i < P.length; i++) { this.guirnaldas.push([P[i], P[(i + 1) % P.length]]); if (eje) this.guirnaldas.push([P[i], [x, T.at(x, z) + eje, z]]); }
    }
  }

  // ---------- Vegetación y piedras ----------
  naturaleza() {
    const R = this.R, T = this.terreno, BO = LUGARES.find(l => l.id === 'bosque'), azar = m => R.range(m - HALF, HALF - m), sendas = SENDAS.map(([a, b]) => [LUGARES.find(l => l.id === a), LUGARES.find(l => l.id === b)]);
    const aSenda = (x, z) => { let m = 99; for (const [a, b] of sendas) { const dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, hyp(x - a.x - dx * t, z - a.z - dz * t)); } return m; };
    const ocupado = (x, z, r) => { for (const c of this.cajas) if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true; for (const c of this.cils) if (hyp(x - c.x, z - c.z) < c.r + r) return true; return false; };
    const arbol = (x, z) => { const h = T.at(x, z); if (h < 2.2 || T.pend(x, z) > 0.95 || ocupado(x, z, 1.9)) return; const s = R.range(0.8, 1.35); this.arboles.push({ x, z, y: h, s, v: R.int(0, 2), g: R.range(-0.35, 0.35) }); this.cils.push({ x, z, r: 0.26 * s, y0: h - 1, y1: h + 4.2 * s }); };
    for (let i = 0; i < 190; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 44; arbol(BO.x + Math.cos(a) * r, BO.z + 4 + Math.sin(a) * r); }
    for (let i = 0; i < 960; i++) { const x = azar(50), z = azar(50); if (noise2(x * 0.03 + 3, z * 0.03 + 8) > 0.54 && aSenda(x, z) > 5) arbol(x, z); }
    for (let i = 0; i < 520; i++) { const x = azar(42), z = azar(42), h = T.at(x, z); if (h < 0.3 || aSenda(x, z) < 3 || ocupado(x, z, 1.6)) continue; const r = R.range(0.6, 1.9) * (T.pend(x, z) > 0.6 ? 1.35 : 1), al = r * R.range(0.9, 1.5), g = R() * 6.283, v = R.int(0, 2); if (ocupado(x, z, r + 1.3)) continue; this.rocas.push({ x, z, y: h, r, al, g, v }); this.cils.push({ ver: false, x, z, r: r * 0.88, y0: h - 1.5, y1: h + al * 0.82, m: 'piedra' }); }
    for (let i = 0; i < 1350; i++) { const x = azar(50), z = azar(50), h = T.at(x, z); if (h < 1.6 || T.pend(x, z) > 0.9 || aSenda(x, z) < 2.5 || ocupado(x, z, 0.8)) continue; this.matas.push({ x, z, y: h, s: R.range(0.8, 1.5), g: R() * 6.283, flor: R() < 0.35 }); }
    // Lugares al aire libre con alguna cosa tirada
    for (let i = 0, n = 0; i < 900 && n < 88; i++) { const x = azar(56), z = azar(56), h = T.at(x, z); if (h < 0.8 || T.pend(x, z) > 0.7 || ocupado(x, z, 0.8)) continue; this.loot.push({ x, y: h + 0.02, z, nivel: 0 }); n++; }
    this.aSenda = aSenda; this.ocupado = ocupado;
  }
}
