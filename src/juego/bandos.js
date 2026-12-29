// Dos bandos de la isla se disputan los puestos del medio. Gana el que deja afuera a todo el otro, o a casi todo.
import { makeRng, hyp, yawTo, angDiff } from './util.js';
import { ARMAS, BALAS } from './datos.js';
import { Mision, alistar } from './mision.js';
import { Plan } from './plan.js';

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
export const CUPO = 5; // cuántos te siguen como mucho
const TOMA = 6, ORDEN = ['asalto', 'choque', 'asalto', 'apoyo', 'tirador', 'asalto', 'choque', 'tirador'];
export const umbral = (n, todos) => (todos ? 0 : Math.max(1, Math.floor(n * 0.1)));

// Elige las dos bases y los tres puestos de una isla. Depende solo de la semilla, así la portada muestra el mismo frente que se juega.
// En la guerra, cada batalla pide otro frente (n), con el agua ya más alta (nivel) y sin repetir el lugar del medio (veta).
// tipo, ataca y ventaja: la misión que se juega ahí, si hay una (ver mision.js).
export function trazar(isla, semilla, { n: num = 0, nivel = 0, veta = [], tipo = '', ataca = 0, ventaja = -1 } = {}) {
  const clave = `${semilla}.${num}.${nivel.toFixed(2)}.${veta.join()}.${tipo}${ataca}${ventaja}`, guardados = (isla.frentes ||= new Map()); if (guardados.has(clave)) return guardados.get(clave); const R = makeRng(semilla * 53 + 5 + num * 7717), T = isla.terreno, F = isla.fisica, rutas = isla.rutas, L = isla.lugares.filter(l => T.at(l.x, l.z) > nivel + 1.6);
  const claro = (x, z, r = 1.3, N = nivel) => { for (let k = 0; k < 9; k++) { const a = k * 0.785, q = k < 8 ? r : 0, u = x + Math.cos(a) * q, w = z + Math.sin(a) * q; if (T.at(u, w) < N + 0.9 || !rutas.libre(u, w) || F.apoyo(u, w, 999) > T.at(u, w) + 0.4) return false; } return T.pend(x, z) < 0.5; };
  const hueco = (x, z, r = 1.3, max = 26, N = nivel) => { for (let d = 0; d < max; d += 1.3) for (let k = 0, n = Math.max(1, Math.round(d * 3)); k < n; k++) { const a = k / n * 6.283 + d, u = x + Math.cos(a) * d, w = z + Math.sin(a) * d; if (claro(u, w, r, N)) return [u, w]; } return null; };
  const camino = (o, m) => { const r = rutas.buscar(o[0], o[1], m[0], m[1], nivel, T.at(o[0], o[1])); if (!r || !r.llega) return null; const v = [o, ...r]; let l = 0; for (let i = 1; i < v.length; i++) l += hyp(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]); return { v, l }; };
  const punto = ({ v, l }, k) => { let q = l * k; for (let i = 1; i < v.length; i++) { const d = hyp(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]); if (q <= d) { const t = q / (d || 1); return [v[i - 1][0] + (v[i][0] - v[i - 1][0]) * t, v[i - 1][1] + (v[i][1] - v[i - 1][1]) * t]; } q -= d; } return v[v.length - 1]; };
  let r = null; for (let V = veta; !r; V = V.slice(1)) { for (const [lejos, cerca, difer] of [[130, 58, 45], [84, 38, 80]]) { // si no aparece un frente ideal, uno más apretado
    if (r) break; const op = []; for (const a of L) for (const b of L) { if (a === b || L.indexOf(a) > L.indexOf(b)) continue; const d = hyp(a.x - b.x, a.z - b.z); if (d < lejos || d > 270) continue; for (const m of L) { if (m === a || m === b || V.includes(m.nombre)) continue; const p = hyp(a.x - m.x, a.z - m.z), q = hyp(b.x - m.x, b.z - m.z); if (p < cerca || q < cerca || p > 170 || q > 170) continue; op.push([Math.abs(p - q) * 1.3 + Math.abs(p + q - 215) * 0.35 + R() * 55, a, b, m]); } }
    op.sort((p, q) => p[0] - q[0]); for (const [, a, b, m] of op.slice(0, 40)) {
    const A = hueco(a.x, a.z, 2), B = hueco(b.x, b.z, 2), M = hueco(m.x, m.z, 1.6); if (!A || !B || !M) continue; const ca = camino(A, M), cb = camino(B, M); if (!ca || !cb || ca.l > 210 || cb.l > 210 || Math.abs(ca.l - cb.l) > difer) continue;
    const pa = hueco(...punto(ca, 0.56), 1.4, 12), pb = hueco(...punto(cb, 0.56), 1.4, 12); if (!pa || !pb || hyp(pa[0] - pb[0], pa[1] - pb[1]) < cerca * 0.58) continue; r = R() < 0.5 ? { A, B, M, pa, pb, a, b, m } : { A: B, B: A, M, pa: pb, pb: pa, a: b, b: a, m }; /* qué lado le toca a cada bando, a la suerte */ break;
    }
  } if (!V.length) break; } // con el agua alta quedan pocos lugares: antes que un frente de apuro, se repite el medio de una batalla anterior
  if (!r) { const m = isla.cumbre, q = (d, k) => hueco(m.x + Math.cos(k) * d, m.z + Math.sin(k) * d, 1.3, 60) || [m.x, m.z]; r = { A: q(95, 0), B: q(95, 3.14), M: q(8, 1), pa: q(45, 0), pb: q(45, 3.14), a: { nombre: 'el este' }, b: { nombre: 'el oeste' }, m: { nombre: 'La cumbre' } }; }
  const De = n => (n.startsWith('el ') ? `del ${n.slice(3)}` : `de ${n}`), P = ([x, z], nombre, de) => ({ x, z, y: T.at(x, z), nombre, de });
  let f = { semilla, hueco, bases: [{ x: r.A[0], z: r.A[1], nombre: r.a.nombre }, { x: r.B[0], z: r.B[1], nombre: r.b.nombre }], puestos: [P(r.pa, `Avanzada ${De(r.a.nombre)}`, 0), P(r.M, r.m.nombre, -1), P(r.pb, `Avanzada ${De(r.b.nombre)}`, 1)] }; f.medio = f.puestos[1].nombre; if (tipo) f = alistar(f, { tipo, ataca, ventaja }, { L, T, hueco, camino, semilla: semilla + num }); guardados.set(clave, f); return f;
}

export class Batalla {
  // n: cuántos por bando, uno para los dos o un par. frente: qué trazado usar. medio: quién arranca con el puesto del medio. pega: cuánto daña cada bando en las peleas entre rivales.
  constructor(P, { n = 20, mio = 0, todos = false, equipo = 'asalto', frente = {}, medio = -1, pega = [1, 1], mision = null, vet = [], plan = null } = {}) {
    this.P = P; this.n = Array.isArray(n) ? n : [n, n]; this.mio = mio; this.equipo = equipo; this.umbral = this.n.map(k => umbral(k, todos)); this.pega = pega; this.gana = -1; this.tr = 0; const f = trazar(P.isla, P.seed, { ...frente, nivel: P.marea.nivel }); this.bases = f.bases; this.bajadas = f.bajadas || f.bases.map(b => [b]); this.guardia = f.guardia || []; this.van = vet.length; this.otras = f.otras || []; this.medio = f.medio; this.hueco = f.hueco; this.mision = mision ? new Mision(this, mision) : null; this.puestos = f.puestos.map((p, i) => { const de = !mision && i === 1 ? medio : p.de; return { ...p, de, i, k: de < 0 ? 0 : 1, va: de, hundido: false }; }); this.relevos = 0; this.aviso = [...this.n]; this.orden = { q: 'seguir', i: -1, x: 0, z: 0, t: -9 }; this.plan = plan ? new Plan(this, plan) : null; /* con plan, tu bando baja y se mueve como lo armaste */
  }
  vivos(b) { let n = 0; for (const a of this.P.gente) if (!a.fuera && a.bando === b) n++; return n; }
  // De a cuatro. Quienes cuidan una línea de puestos se reparten parejo entre todos. En los ataques a la vez con poca gente, tu grupo va completo y el resto se reparte entre los otros dos lugares.
  grupoDe(b, k) { if (this.plan && b === this.mio) return this.plan.de[k]; if (this.guardia[b]) return k % this.guardia[b]; return this.mision?.tipo === 'golpes' && this.n[b] < 12 && k > 3 ? 1 + (k % 2) : Math.floor(k / 4); }
  // Lugares de bajada: en espiral alrededor de la base, todos sobre piso libre.
  sitios(b) { if (this.plan && b === this.mio) return this.plan.sitios(); const J = this.bajadas[b], n = this.n[b]; if (J.length < 2) return this.ronda(b, J[0], n); const l = J.map(() => 0), de = Array.from({ length: n }, (_, k) => (b === this.mio && k <= this.van ? 0 : this.grupoDe(b, k) % J.length)); for (const j of de) l[j]++; const S = J.map((q, j) => this.ronda(b, q, l[j])); return de.map(j => S[j].shift()); } // con varias bajadas, cada grupo de cuatro va a la suya
  ronda(b, { x, z }, n) { const agua = this.P.marea.nivel, out = []; for (let i = 0; out.length < n && i < 400; i++) { const r = 2.6 + Math.sqrt(i) * 2.5, a = i * 2.4 + b, u = x + Math.cos(a) * r, w = z + Math.sin(a) * r, h = this.P.terreno.at(u, w); if (h > agua + 0.9 && this.P.rutas.libre(u, w) && this.P.fisica.apoyo(u, w, 999) < h + 0.4) out.push([u, w]); } while (out.length < n) out.push([x, z]); return out; }
  equipar(a, clase, R) {
    const E = EQUIPOS[clase] || EQUIPOS.asalto; a.clase = clase; E.armas.forEach((l, i) => { const id = a.yo || R() < 0.65 ? l[0] : l[1], d = ARMAS[id]; a.ranuras[i] = { id, n: d.carga }; a.balas[d.bala] = Math.min(BALAS[d.bala].max, a.balas[d.bala] + d.carga * (i ? 2 : 4)); }); a.cur = 0; a.mate = E.mate; a.botiquin = E.botiquin || 0; a.boya = E.boya; a.chaleco = E.chaleco; a.visor = !!E.visor; a.yelmo = R() < 0.25;
  }
  // ---------- Tu grupo y sus órdenes ----------
  get grupo() { const y = this.P.yo; return y ? this.P.gente.filter(a => a.escolta && !a.fuera && a !== y && a.bando === y.bando) : []; }
  // q: 'seguir', 'defender' o 'atacar'. yaw: hacia dónde mirás, para señalar un puesto. Si faltan manos, se suman los que están cerca.
  ordenar(q, yaw = null) {
    const P = this.P, y = P.yo; if (this.plan) return null; /* el plan no se cambia con la batalla empezada */ if (!y || y.fuera || y.cayendo || P.ganador) return null; const b = y.bando, D = p => hyp(p.x - y.x, p.z - y.z), cupo = q === 'seguir' ? CUPO : 3; let G = this.grupo;
    if (G.length < cupo) { P.gente.filter(a => !a.fuera && !a.escolta && !a.cayendo && !a.en && a !== y && a.bando === b && D(a) < 55).sort((p, r) => D(p) - D(r)).slice(0, cupo - G.length).forEach(a => { a.escolta = true; }); G = this.grupo; }
    if (!G.length) { P.ev('orden', { q, n: 0 }); return null; }
    const L = this.puestos.filter(p => !p.hundido && (q !== 'atacar' || !this.mision || this.mision.puede(p))), mira = yaw == null ? null : L.map(p => [Math.abs(angDiff(yawTo(p.x - y.x, p.z - y.z), yaw)), p]).filter(([g, p]) => g < 0.15 && D(p) < 240).sort((p, r) => p[0] - r[0])[0]?.[1]; let p = null;
    if (q === 'defender') p = L.find(p => D(p) < RADIO * 2) || mira || null; if (q === 'atacar') p = mira && mira.de !== b ? mira : L.filter(p => p.de !== b).sort((p, r) => D(p) - D(r))[0] || null;
    this.tOri = 0; const w = p ? [p.x, p.z] : (q === 'defender' && this.orilla(y, 0.3)) || [y.x, y.z]; this.orden = { q, i: p ? p.i : -1, x: w[0], z: w[1], t: P.t }; for (const a of G) if (a.mente) { a.mente.soltarRuta(); a.mente.cosa = null; a.mente.modo = 'ronda'; a.mente.tNave = Math.max(a.mente.tNave, P.t + 12); } P.ev('orden', { q, p, n: G.length }); return this.orden;
  }
  // Hasta dónde se puede alejar alguien de tu grupo: [x, z, radio], o null si va suelto.
  atado(a) { const y = this.P.yo, o = this.orden, S = this.mision; if (this.plan && a.bando === this.mio) { const r = this.plan.atado(a); if (r !== undefined) return r; } if (!a.escolta || !y || y.bando !== a.bando) return S ? S.atado(a) : null; if (S && o.q === 'atacar') return o.i >= 0 ? [o.x, o.z, 6.5, true] : [o.x, o.z, S.caza + 10]; if (o.q === 'defender') return S && o.i >= 0 && S.peligra(this.puestos[o.i], a.bando) ? [o.x, o.z, 6.5, true] : [o.x, o.z, 15]; if (o.q !== 'seguir' || y.fuera) return null; const w = this.orilla(y) || [y.x, y.z]; return [w[0], w[1], 24]; }
  // La orden de atacar pasa sola al puesto que falta; la de defender se levanta si el lugar se inunda.
  cuidarOrden() {
    const o = this.orden, P = this.P, b = P.yo?.bando; if (b == null) return; if (o.q === 'defender' && P.marea.nivel > P.terreno.at(o.x, o.z) + 0.3) { this.orden = { ...o, q: 'seguir', i: -1, t: P.t }; if (this.grupo.length) P.ev('orden', { q: 'seguir', n: this.grupo.length, solo: true }); }
    if (o.q === 'atacar') { const p = this.puestos[o.i]; if (!p || p.hundido || p.de === b) { const n = this.puestos.filter(q => !q.hundido && q.de !== b && (!this.mision || this.mision.puede(q))).sort((q, r) => hyp(q.x - o.x, q.z - o.z) - hyp(r.x - o.x, r.z - o.z))[0]; o.i = n ? n.i : -1; if (n) { o.x = n.x; o.z = n.z; } } }
  }
  // Uno de cada tres grupos cuida lo propio; el resto va por lo que falta. El tuyo hace lo que le ordenaste.
  // Con agua honda abajo (en bote, en el muelle o a nado), el lugar seco más cercano; en tierra, null.
  orilla(y, hondo = 1) {
    const P = this.P, T = P.terreno, N = P.marea.nivel; if (N - T.at(y.x, y.z) < hondo) return null; if (P.t < (this.tOri || 0)) return this.ori; this.tOri = P.t + 1.5;
    let w = this.hueco(y.x, y.z, 1.3, 60, N), l = 1e9; if (!w) for (const c of P.seco) { const e = hyp(c[0] - y.x, c[1] - y.z); if (e < l) { l = e; w = c; } } return (this.ori = w);
  }
  objetivo(m) {
    const a = m.a, P = this.P, b = a.bando, yo = P.yo, o = this.orden, mia = a.escolta && yo && yo.bando === b && yo !== a, g = a.id * 2.4, cerca = (x, z, r, l) => [x + Math.cos(g) * r, z + Math.sin(g) * r, l]; let suelto = false;
    if (this.plan && b === this.mio) { const r = this.plan.objetivo(m); if (r !== undefined) return r; }
    if (mia) { if (o.q === 'seguir' && !yo.fuera) { const w = this.orilla(yo); return w ? cerca(w[0], w[1], (a.id % 3) * 1.2, 5) : cerca(yo.x, yo.z, 3.5 + (a.id % 3) * 2, 7); } if (o.q === 'defender') return cerca(o.x, o.z, 2.2 + (a.id % 3) * 1.7, 2.4); if (o.q === 'atacar') { if (o.i >= 0) return cerca(o.x, o.z, 1.6 + (a.id % 3) * 1.6, 3); suelto = true; } }
    if (this.mision && suelto) { let c0 = null, d = this.mision.caza; for (const c of P.gente) { if (c.fuera || c.cayendo || c.bando === b) continue; const l = hyp(c.x - o.x, c.z - o.z); if (l < d) { d = l; c0 = c; } } return c0 ? [c0.x + Math.cos(a.id) * 5, c0.z + Math.sin(a.id) * 5, 6] : cerca(o.x, o.z, 2 + (a.id % 3) * 1.6, 3); } /* sin puestos por tomar: contra el rival más cercano a donde diste la orden */
    if (this.mision) return this.mision.destino(m); const L = b ? [2, 1, 0] : [0, 1, 2], secos = L.map(i => this.puestos[i]).filter(p => !p.hundido), falta = secos.filter(p => p.de !== b), e = a.grupo; let q = null; if (P.t < 200 && secos.length && !suelto) { const mios = secos.filter(p => p.de === b); q = e % 3 === 2 && mios.length ? mios[mios.length - 1] : falta[e % 2 ? falta.length - 1 : 0]; }
    if (q) return cerca(q.x, q.z, 2 + (a.id % 4) * 1.4, 3);
    let c0 = null, d = 1e9; for (const c of P.gente) { if (c.fuera || c.bando === b) continue; const l = hyp(c.x - a.x, c.z - a.z); if (l < d) { d = l; c0 = c; } } return c0 ? [c0.x + Math.cos(a.id) * 5, c0.z + Math.sin(a.id) * 5, 6] : null; // sin puestos que tomar, sale a buscar al otro bando
  }
  paso(dt) {
    const P = this.P; if (P.ganador) return; this.tr += dt; if (this.tr < 0.25 && !(this.mision && P.marea.subiendo)) return; dt = this.tr; this.tr = 0; this.cuidarOrden();
    for (const p of this.puestos) {
      if (p.hundido) continue; if (P.marea.nivel > p.y + 0.5) { p.hundido = true; P.ev('puesto', { p, q: 'hunde' }); continue; } const hay = [0, 0]; for (const a of P.gente) if (!a.fuera && !a.cayendo && !a.en && Math.abs(a.y - p.y) < 5 && hyp(a.x - p.x, a.z - p.z) < RADIO) hay[a.bando]++; p.hay = hay; if (this.mision && !this.mision.puede(p)) continue;
      const m = hay[0] - hay[1], b = m > 0 ? 0 : 1, doble = !!this.mision && hay[0] > 0 && hay[1] > 0 && Math.max(...hay) >= 2 * Math.min(...hay); /* en una misión, el doble de gente adentro alcanza para avanzar, más despacio */ if (!hay[0] === !hay[1] && !doble) { if (!hay[0] && p.de >= 0 && p.k < 1) p.k = Math.min(1, p.k + dt / TOMA / 2); else if (!hay[0] && p.de < 0) p.k = Math.max(0, p.k - dt / TOMA / 2); continue; }
      const v = dt / (this.mision?.toma || TOMA) * Math.min(2, 0.7 + Math.abs(m) * 0.3) * (doble ? 0.6 : 1); if (p.de === b) p.k = Math.min(1, p.k + v); else if (p.de >= 0) { p.k -= v; if (p.k <= 0) { p.k = 0; const de = p.de; p.de = -1; p.va = b; P.ev('puesto', { p, q: 'pierde', b: de }); } } else { if (p.va !== b) { p.va = b; p.k = 0; } p.k += v; if (p.k >= 1) { p.k = 1; p.de = b; P.ev('puesto', { p, q: 'toma', b }); const o = this.orden; if (P.yo && b === P.yo.bando && o.q !== 'seguir' && o.i === p.i && this.grupo.some(a => hyp(a.x - p.x, a.z - p.z) < RADIO)) P.ev('cumple', { p }); } }
      // El puesto propio reparte: balas, algo de vida y corcho.
    }
    for (const a of P.gente) { if (a.fuera || a.cayendo || a.en || P.t < (a.tAbasto || 0)) continue; const p = this.puestos.find(p => p.de === a.bando && !p.hundido && p.k >= 1 && hyp(a.x - p.x, a.z - p.z) < RADIO && Math.abs(a.y - p.y) < 5); if (!p) continue; let dio = false; for (const w of a.ranuras) if (w) { const d = ARMAS[w.id], t = d.carga * 3; if (a.balas[d.bala] < t) { a.balas[d.bala] = Math.min(t, BALAS[d.bala].max, a.balas[d.bala] + d.carga); dio = true; } } if (a.chaleco < 40) { a.chaleco = Math.min(40, a.chaleco + 14); dio = true; } if (a.vida < 80) { a.vida = Math.min(80, a.vida + 8); dio = true; } if (a.mate < 1) { a.mate++; dio = true; } if (dio) { a.tAbasto = P.t + 3; P.ev('abasto', { a, p }); } }
    this.plan?.paso(dt); this.mision?.paso(dt);
  }
  // Después de cada baja: ¿alcanza para terminar?
  revisar() {
    const P = this.P, v = [this.vivos(0), this.vivos(1)]; if (P.ganador) return; for (const b of [0, 1]) { const u = this.umbral[b], mitad = this.n[b] / 2, pocos = u + Math.max(2, Math.round(this.n[b] * 0.15)); for (const [k, q] of [[mitad > pocos ? mitad : -1, 'mitad'], [pocos, 'pocos']]) if (v[b] <= k && this.aviso[b] > k) { this.aviso[b] = k; if (v[b] > u) P.ev('frente', { b, q, n: v[b] - u }); } }
    const c = [0, 1].filter(b => v[b] <= this.umbral[b]); if (!c.length) return; const pierde = c.length === 2 ? (v[0] <= v[1] ? 0 : 1) : c[0]; this.termina(1 - pierde, 'bajas');
  }
  // como: 'bajas', 'mision' (se cumplió el objetivo) o 'marea' (se acabó el tiempo).
  termina(b, como) {
    const P = this.P; if (P.ganador) return; this.gana = b; this.como = como; this.sobra = P.marea.falta; const L = P.gente.filter(a => a.bando === this.gana).sort((p, q) => (p.fuera - q.fuera) || q.bajas - p.bajas); for (const a of P.gente) if (!a.fuera) { if (a.bando === this.gana) a.festeja = P.t; else a.rinde = P.t; a.usa = null; a.tRec = 0; } P.ganador = L[0]; P.ev('gana', { a: L[0], bando: this.gana });
  }
  // Te sacaron: seguís con el compañero en pie más cercano.
  relevo() {
    const P = this.P, y = P.yo; if (!y || !y.fuera || P.ganador) return null; let b = null, m = 1e9; const mios = !!this.plan && P.gente.some(a => !a.fuera && a.bando === y.bando && a.pg === y.pg); /* con plan, mientras quede alguien de tu grupo seguís con tu grupo */ for (const a of P.gente) { if (a.fuera || a.bando !== y.bando || (mios && a.pg !== y.pg)) continue; const d = hyp(a.x - y.x, a.z - y.z) + (a.escolta || (this.plan && a.pg === y.pg) ? -30 : 0) + (a.vida < 40 ? 40 : 0) + (a.en ? 60 : 0) + (a.nada ? 60 : 0); if (d < m) { m = d; b = a; } } if (!b) return null;
    y.yo = false; y.fueYo = true; b.antes = { bajas: b.bajas, danoHecho: b.danoHecho }; b.yo = true; b.mente = null; b.escolta = false; b.vida = Math.max(b.vida, 70); b.usa = null; b.gatillo = false; P.yo = b; this.relevos++; if (!this.grupo.length) this.orden = { ...this.orden, q: 'seguir', i: -1, t: P.t }; /* la orden era para quienes ya no están */ const mismo = a => this.mision?.tipo !== 'golpes' || a.grupo % this.puestos.length === b.grupo % this.puestos.length; /* en los ataques a la vez, tu grupo nuevo no deja solo otro puesto */ if (!this.plan) for (const a of P.gente.filter(a => !a.fuera && !a.yo && a.bando === b.bando && !a.escolta && mismo(a)).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z)).slice(0, Math.max(0, 3 - P.gente.filter(a => a.escolta && !a.fuera && a.bando === b.bando).length))) a.escolta = true; return b;
  }
  sumaMia(k) { return this.P.gente.reduce((s, a) => s + (a.fueYo || a.yo ? a[k] - (a.antes?.[k] || 0) : 0), 0); }
}
export const claseDe = i => ORDEN[i % ORDEN.length];
export const mirarA = (a, b) => yawTo(b.x - a.x, b.z - a.z);
