// Dos bandos de la isla se disputan los puestos del medio. Gana el que deja afuera a todo el otro, o a casi todo.
import { makeRng, hyp, yawTo } from './util.js';
import { ARMAS, BALAS } from './datos.js';

export const BANDOS = [
  { nombre: 'Faroleros', uno: 'Farolero', color: 0xf2b01e, css: '#f2b01e', lema: 'Quieren la isla con el faro prendido.' },
  { nombre: 'Estibadores', uno: 'Estibador', color: 0x2f78c8, css: '#5aa2ea', lema: 'Quieren sacar la carga antes de que suba el agua.' },
];
// Con qué baja cada uno. La primera arma va en la mano.
export const EQUIPOS = {
  asalto: { nombre: 'Asalto', armas: [['m4a1', 'ak47'], ['g18c', 'deagle']], boya: 2, mate: 2, chaleco: 50 },
  choque: { nombre: 'Choque', armas: [['saiga', 'aa12'], ['mp5', 'thompson']], boya: 2, mate: 2, chaleco: 90 },
  tirador: { nombre: 'Tirador', armas: [['svd', 'm14'], ['deagle', 'g18c']], boya: 1, mate: 2, chaleco: 30, visor: true },
  apoyo: { nombre: 'Apoyo', armas: [['m249', 'ar15'], ['g18c', 'deagle']], boya: 1, mate: 3, botiquin: 1, chaleco: 60 },
};
export const RADIO = 8; // hasta dónde vale estar parado en un puesto
const TOMA = 6, ORDEN = ['asalto', 'choque', 'asalto', 'apoyo', 'tirador', 'asalto', 'choque', 'tirador'];
export const umbral = (n, todos) => (todos ? 0 : Math.max(1, Math.floor(n * 0.1)));

// Elige las dos bases y los tres puestos de una isla. Depende solo de la semilla, así la portada muestra el mismo frente que se juega.
export function trazar(isla, semilla) {
  if (isla.frente?.semilla === semilla) return isla.frente; const R = makeRng(semilla * 53 + 5), T = isla.terreno, F = isla.fisica, rutas = isla.rutas, L = isla.lugares.filter(l => T.at(l.x, l.z) > 1.6), op = [];
  const claro = (x, z, r = 1.3) => { for (let k = 0; k < 9; k++) { const a = k * 0.785, q = k < 8 ? r : 0, u = x + Math.cos(a) * q, w = z + Math.sin(a) * q; if (T.at(u, w) < 0.9 || !rutas.libre(u, w) || F.apoyo(u, w, 999) > T.at(u, w) + 0.4) return false; } return T.pend(x, z) < 0.5; };
  const hueco = (x, z, r = 1.3, max = 26) => { for (let d = 0; d < max; d += 1.3) for (let k = 0, n = Math.max(1, Math.round(d * 3)); k < n; k++) { const a = k / n * 6.283 + d, u = x + Math.cos(a) * d, w = z + Math.sin(a) * d; if (claro(u, w, r)) return [u, w]; } return null; };
  for (const a of L) for (const b of L) { if (a === b || L.indexOf(a) > L.indexOf(b)) continue; const d = hyp(a.x - b.x, a.z - b.z); if (d < 130 || d > 270) continue; for (const m of L) { if (m === a || m === b) continue; const p = hyp(a.x - m.x, a.z - m.z), q = hyp(b.x - m.x, b.z - m.z); if (p < 58 || q < 58 || p > 170 || q > 170) continue; op.push([Math.abs(p - q) * 1.3 + Math.abs(p + q - 215) * 0.35 + R() * 55, a, b, m]); } }
  op.sort((p, q) => p[0] - q[0]);
  const camino = (o, m) => { const r = rutas.buscar(o[0], o[1], m[0], m[1], 0, T.at(o[0], o[1])); if (!r || !r.llega) return null; const v = [o, ...r]; let l = 0; for (let i = 1; i < v.length; i++) l += hyp(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]); return { v, l }; };
  const punto = ({ v, l }, k) => { let q = l * k; for (let i = 1; i < v.length; i++) { const d = hyp(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]); if (q <= d) { const t = q / (d || 1); return [v[i - 1][0] + (v[i][0] - v[i - 1][0]) * t, v[i - 1][1] + (v[i][1] - v[i - 1][1]) * t]; } q -= d; } return v[v.length - 1]; };
  let r = null; for (const [, a, b, m] of op.slice(0, 40)) {
    const A = hueco(a.x, a.z, 2), B = hueco(b.x, b.z, 2), M = hueco(m.x, m.z, 1.6); if (!A || !B || !M) continue; const ca = camino(A, M), cb = camino(B, M); if (!ca || !cb || ca.l > 210 || cb.l > 210 || Math.abs(ca.l - cb.l) > 45) continue;
    const pa = hueco(...punto(ca, 0.56), 1.4, 12), pb = hueco(...punto(cb, 0.56), 1.4, 12); if (!pa || !pb || hyp(pa[0] - pb[0], pa[1] - pb[1]) < 34) continue; r = R() < 0.5 ? { A, B, M, pa, pb, a, b, m } : { A: B, B: A, M, pa: pb, pb: pa, a: b, b: a, m }; /* qué lado le toca a cada bando, a la suerte */ break;
  }
  if (!r) { const m = isla.cumbre, q = (d, k) => hueco(m.x + Math.cos(k) * d, m.z + Math.sin(k) * d, 1.3, 60) || [m.x, m.z]; r = { A: q(95, 0), B: q(95, 3.14), M: q(8, 1), pa: q(45, 0), pb: q(45, 3.14), a: { nombre: 'el este' }, b: { nombre: 'el oeste' }, m: { nombre: 'La cumbre' } }; }
  const P = ([x, z], nombre, de) => ({ x, z, y: T.at(x, z), nombre, de });
  return (isla.frente = { semilla, hueco, bases: [{ x: r.A[0], z: r.A[1], nombre: r.a.nombre }, { x: r.B[0], z: r.B[1], nombre: r.b.nombre }], puestos: [P(r.pa, `Avanzada de ${r.a.nombre}`, 0), P(r.M, r.m.nombre, -1), P(r.pb, `Avanzada de ${r.b.nombre}`, 1)] });
}

export class Batalla {
  constructor(P, { n = 20, mio = 0, todos = false, equipo = 'asalto' } = {}) {
    this.P = P; this.n = n; this.mio = mio; this.equipo = equipo; this.umbral = umbral(n, todos); this.gana = -1; this.tr = 0; const f = trazar(P.isla, P.seed); this.bases = f.bases; this.hueco = f.hueco; this.puestos = f.puestos.map((p, i) => ({ ...p, i, k: p.de < 0 ? 0 : 1, va: p.de, hundido: false })); this.cae = [0, 0]; this.relevos = 0; this.aviso = [n, n];
  }
  vivos(b) { let n = 0; for (const a of this.P.gente) if (!a.fuera && a.bando === b) n++; return n; }
  // Lugares de bajada: en espiral alrededor de la base, todos sobre piso libre.
  sitios(b) { const { x, z } = this.bases[b], out = []; for (let i = 0; out.length < this.n && i < 400; i++) { const r = 2.6 + Math.sqrt(i) * 2.5, a = i * 2.4 + b, u = x + Math.cos(a) * r, w = z + Math.sin(a) * r, h = this.P.terreno.at(u, w); if (h > 0.9 && this.P.rutas.libre(u, w) && this.P.fisica.apoyo(u, w, 999) < h + 0.4) out.push([u, w]); } while (out.length < this.n) out.push([x, z]); return out; }
  equipar(a, clase, R) {
    const E = EQUIPOS[clase] || EQUIPOS.asalto; a.clase = clase; E.armas.forEach((l, i) => { const id = a.yo || R() < 0.65 ? l[0] : l[1], d = ARMAS[id]; a.ranuras[i] = { id, n: d.carga }; a.balas[d.bala] = Math.min(BALAS[d.bala].max, a.balas[d.bala] + d.carga * (i ? 2 : 4)); }); a.cur = 0; a.mate = E.mate; a.botiquin = E.botiquin || 0; a.boya = E.boya; a.chaleco = E.chaleco; a.visor = !!E.visor; a.yelmo = R() < 0.25;
  }
  // Uno de cada tres grupos cuida lo propio; el resto va por lo que falta. El tuyo te sigue a vos.
  objetivo(m) {
    const a = m.a, P = this.P, b = a.bando, yo = P.yo; if (a.escolta && yo && !yo.fuera && yo.bando === b && yo !== a) { const g = a.id * 2.4, r = 3.5 + (a.id % 3) * 2; return [yo.x + Math.cos(g) * r, yo.z + Math.sin(g) * r, 7]; }
    const L = b ? [2, 1, 0] : [0, 1, 2], secos = L.map(i => this.puestos[i]).filter(p => !p.hundido), falta = secos.filter(p => p.de !== b), e = a.grupo; let q = null; if (P.t < 200 && secos.length) { const mios = secos.filter(p => p.de === b); q = e % 3 === 2 && mios.length ? mios[mios.length - 1] : falta[e % 2 ? falta.length - 1 : 0]; }
    if (q) { const g = a.id * 2.4, r = 2 + (a.id % 4) * 1.4; return [q.x + Math.cos(g) * r, q.z + Math.sin(g) * r, 3]; }
    let o = null, d = 1e9; for (const c of P.gente) { if (c.fuera || c.bando === b) continue; const l = hyp(c.x - a.x, c.z - a.z); if (l < d) { d = l; o = c; } } return o ? [o.x + Math.cos(a.id) * 5, o.z + Math.sin(a.id) * 5, 6] : null; // sin puestos que tomar, sale a buscar al otro bando
  }
  paso(dt) {
    const P = this.P; if (P.ganador) return; this.tr += dt; if (this.tr < 0.25) return; dt = this.tr; this.tr = 0;
    for (const p of this.puestos) {
      if (p.hundido) continue; if (P.marea.nivel > p.y + 0.5) { p.hundido = true; P.ev('puesto', { p, q: 'hunde' }); continue; } const hay = [0, 0]; for (const a of P.gente) if (!a.fuera && !a.cayendo && !a.en && Math.abs(a.y - p.y) < 5 && hyp(a.x - p.x, a.z - p.z) < RADIO) hay[a.bando]++; p.hay = hay;
      const m = hay[0] - hay[1], b = m > 0 ? 0 : 1; if (!hay[0] === !hay[1]) { if (!hay[0] && p.de >= 0 && p.k < 1) p.k = Math.min(1, p.k + dt / TOMA / 2); else if (!hay[0] && p.de < 0) p.k = Math.max(0, p.k - dt / TOMA / 2); continue; }
      const v = dt / TOMA * Math.min(2, 0.7 + Math.abs(m) * 0.3); if (p.de === b) p.k = Math.min(1, p.k + v); else if (p.de >= 0) { p.k -= v; if (p.k <= 0) { p.k = 0; const de = p.de; p.de = -1; p.va = b; P.ev('puesto', { p, q: 'pierde', b: de }); } } else { if (p.va !== b) { p.va = b; p.k = 0; } p.k += v; if (p.k >= 1) { p.k = 1; p.de = b; P.ev('puesto', { p, q: 'toma', b }); } }
      // El puesto propio reparte: balas, algo de vida y corcho.
    }
    for (const a of P.gente) { if (a.fuera || a.cayendo || a.en || P.t < (a.tAbasto || 0)) continue; const p = this.puestos.find(p => p.de === a.bando && !p.hundido && p.k >= 1 && hyp(a.x - p.x, a.z - p.z) < RADIO && Math.abs(a.y - p.y) < 5); if (!p) continue; let dio = false; for (const w of a.ranuras) if (w) { const d = ARMAS[w.id], t = d.carga * 3; if (a.balas[d.bala] < t) { a.balas[d.bala] = Math.min(t, BALAS[d.bala].max, a.balas[d.bala] + d.carga); dio = true; } } if (a.chaleco < 40) { a.chaleco = Math.min(40, a.chaleco + 14); dio = true; } if (a.vida < 80) { a.vida = Math.min(80, a.vida + 8); dio = true; } if (a.mate < 1) { a.mate++; dio = true; } if (dio) { a.tAbasto = P.t + 3; P.ev('abasto', { a, p }); } }
  }
  // Después de cada baja: ¿alcanza para terminar?
  revisar() {
    const P = this.P, v = [this.vivos(0), this.vivos(1)]; if (P.ganador) return; for (const b of [0, 1]) { const mitad = this.n / 2, pocos = this.umbral + Math.max(2, Math.round(this.n * 0.15)); for (const [k, q] of [[mitad, 'mitad'], [pocos, 'pocos']]) if (v[b] <= k && this.aviso[b] > k) { this.aviso[b] = k; if (v[b] > this.umbral) P.ev('frente', { b, q, n: v[b] - this.umbral }); } }
    const c = [0, 1].filter(b => v[b] <= this.umbral); if (!c.length) return; const pierde = c.length === 2 ? (v[0] <= v[1] ? 0 : 1) : c[0]; this.gana = 1 - pierde; const L = P.gente.filter(a => a.bando === this.gana).sort((p, q) => (p.fuera - q.fuera) || q.bajas - p.bajas); for (const a of P.gente) if (!a.fuera) { if (a.bando === this.gana) a.festeja = P.t; else a.rinde = P.t; a.usa = null; a.tRec = 0; } P.ganador = L[0]; P.ev('gana', { a: L[0], bando: this.gana });
  }
  // Te sacaron: seguís con el compañero en pie más cercano.
  relevo() {
    const P = this.P, y = P.yo; if (!y || !y.fuera || P.ganador) return null; let b = null, m = 1e9; for (const a of P.gente) { if (a.fuera || a.bando !== y.bando) continue; const d = hyp(a.x - y.x, a.z - y.z) + (a.escolta ? -30 : 0) + (a.vida < 40 ? 40 : 0) + (a.en ? 60 : 0) + (a.nada ? 60 : 0); if (d < m) { m = d; b = a; } } if (!b) return null;
    y.yo = false; y.fueYo = true; b.antes = { bajas: b.bajas, danoHecho: b.danoHecho }; b.yo = true; b.mente = null; b.escolta = false; b.vida = Math.max(b.vida, 70); b.usa = null; b.gatillo = false; P.yo = b; this.relevos++; for (const a of P.gente.filter(a => !a.fuera && !a.yo && a.bando === b.bando && !a.escolta).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z)).slice(0, Math.max(0, 3 - P.gente.filter(a => a.escolta && !a.fuera && a.bando === b.bando).length))) a.escolta = true; return b;
  }
  sumaMia(k) { return this.P.gente.reduce((s, a) => s + (a.fueYo || a.yo ? a[k] - (a.antes?.[k] || 0) : 0), 0); }
}
export const claseDe = i => ORDEN[i % ORDEN.length];
export const mirarA = (a, b) => yawTo(b.x - a.x, b.z - a.z);
