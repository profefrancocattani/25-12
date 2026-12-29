// Las misiones de la guerra de cinco batallas. Cada una cambia qué hay que hacer para ganar y cómo se reparte la gente.
// El reloj es siempre el mismo: la marea. Cuando el agua empieza a subir, la misión se define.
import { makeRng, hyp } from './util.js';
import { RADIO } from './bandos.js';

// limite: segundos hasta que sube el agua. meta: segundos que hay que juntar. toma: cuánto tarda en cambiar de manos un puesto.
// asalta y cuida: cuánta gente lleva cada lado sobre el tamaño de la batalla. cuida va por tamaño de batalla, [tamaño, parte]: con pocos cuesta más atacar y con muchos, menos. tandas: en cuántas partes baja quien asalta, cada tantos segundos.
export const MISIONES = {
  avance: { que: 'Ataque', limite: 210, toma: 8, asalta: 1, cuida: [[7, 1], [10, 1.1], [20, 1.2]] },
  defensa: { que: 'Defensa', limite: 150, toma: 10, asalta: 1.2, cuida: [[7, 1.05], [13, 0.9]], tandas: [0.4, 0.3, 0.3], cada: 40 },
  mastil: { que: 'Un solo lugar', limite: 230, toma: 6, asalta: 1, cuida: [[1, 1]], meta: 45, ventaja: 10 },
  golpes: { que: 'Ataques a la vez', limite: 210, toma: 8, asalta: 1.1, cuida: [[9, 0.7], [17, 0.9], [34, 1]], meta: 15 },
};

// Cuántos por lado, para un tamaño de batalla: [quien asalta, quien cuida].
export function gente(tipo, n) { const M = MISIONES[tipo], C = M.cuida; let k = C[0][1]; for (let i = 1; i < C.length; i++) { const [a, x] = C[i - 1], [b, y] = C[i]; if (n > a) k = x + (y - x) * Math.min(1, (n - a) / (b - a)); } return [n * M.asalta, n * k]; }

// Acomoda el frente de una isla a la misión: qué puestos hay, de quién son, en qué orden van y dónde baja cada bando.
export function alistar(f, { tipo, ataca = 0, ventaja = -1 }, { L, T, hueco, camino, semilla }) {
  const D = 1 - ataca, [a, m, b] = f.puestos, de = (p, q) => ({ ...p, de: q }), bases = f.bases, baja = (x, y) => { const r = []; r[ataca] = x; r[D] = y; return r; };
  if (tipo === 'mastil') return { ...f, puestos: [de(m, -1)], bajadas: [[bases[0]], [bases[1]]] };
  if (tipo === 'avance') { const p = (ataca ? [b, m, a] : [a, m, b]).map(q => de(q, D)); return { ...f, puestos: p, bajadas: baja([bases[ataca]], [p[0], p[1], p[2]]), guardia: baja(0, 3) }; }
  if (tipo === 'defensa') { const p = (ataca ? [b, m, a] : [a, m, b]).slice(ventaja === D ? 0 : 1).map(q => de(q, D)); return { ...f, puestos: p, bajadas: baja([bases[ataca]], [...p].reverse()) }; } // con ventaja se cuidan tres puestos; si no, dos
  // Ataques a la vez: tres puestos bien separados, y para cada uno un lugar de bajada propio.
  const R = makeRng(semilla * 91 + 17), C = L.map(l => ({ l, h: hueco(l.x, l.z, 1.6, 20) })).filter(c => c.h), op = [], P = c => ({ x: c.h[0], z: c.h[1], y: T.at(...c.h), nombre: c.l.nombre, de: D }), l = (p, q) => hyp(p.h[0] - q.h[0], p.h[1] - q.h[1]);
  for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) for (let k = j + 1; k < C.length; k++) { const q = [l(C[i], C[j]), l(C[j], C[k]), l(C[i], C[k])]; if (Math.min(...q) < 62 || Math.max(...q) > 210) continue; op.push([q.reduce((s, d) => s + Math.abs(d - 105), 0) + R() * 60, [C[i], C[j], C[k]]]); }
  op.sort((p, q) => p[0] - q[0]);
  for (const [, t] of op.slice(0, 14)) {
    const cx = (t[0].h[0] + t[1].h[0] + t[2].h[0]) / 3, cz = (t[0].h[1] + t[1].h[1] + t[2].h[1]) / 3, lu = []; if (!camino(t[0].h, t[1].h) || !camino(t[1].h, t[2].h)) continue;
    for (const c of t) {
      const g = Math.atan2(c.h[1] - cz, c.h[0] - cx); let w = null;
      for (const d of [62, 50, 74]) { for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const h = hueco(c.h[0] + Math.cos(g + o) * d, c.h[1] + Math.sin(g + o) * d, 1.4, 7); if (!h || hyp(h[0] - c.h[0], h[1] - c.h[1]) < 42 || t.some(q => hyp(h[0] - q.h[0], h[1] - q.h[1]) < 42) || lu.some(q => hyp(h[0] - q.x, h[1] - q.z) < 30)) continue; const r = camino(h, c.h); if (r && r.l < d * 1.7) { w = { x: h[0], z: h[1], nombre: c.l.nombre }; break; } } if (w) break; }
      if (!w) break; lu.push(w);
    }
    if (lu.length < 3) continue; const p = t.map(P); return { ...f, puestos: p, bajadas: baja(lu, p), guardia: baja(0, 3), bases: baja({ ...lu[0], nombre: `cerca de ${lu[0].nombre}` }, { ...p[1], oculta: true }), otras: lu.slice(1).map(q => ({ ...q, de: ataca })) };
  }
  const p = [a, m, b].map(q => de(q, D)); return { ...f, puestos: p, bajadas: baja([bases[ataca]], p), guardia: baja(0, 3) }; // sin tres lugares buenos, los puestos de siempre
}

export class Mision {
  constructor(B, { tipo, ataca = 0, limite, meta, ventaja = -1, pide = 1 }) {
    const M = MISIONES[tipo]; this.B = B; this.P = B.P; this.tipo = tipo; this.ataca = ataca; this.limite = limite || M.limite; this.meta = meta || M.meta || 0; this.toma = M.toma; this.cuenta = [0, 0]; this.junta = 0; this.paso_ = 0; this.dijo = {}; this.tanda = 0; this.pide = pide; /* en una defensa, cuántos puestos hay que conservar cuando sube el agua */
    if (M.ventaja && ventaja >= 0) this.cuenta[ventaja] = M.ventaja; // quien ganó la anterior arranca con unos segundos a favor
  }
  // Hasta dónde sale tu grupo con la orden de atacar cuando ya no quedan puestos por tomar.
  get caza() { return this.tipo === 'golpes' ? 25 : 70; }
  get actual() { return this.B.puestos[this.paso_] || null; }
  // Cuánto más arriba arranca cada globo: así las tandas bajan de a una y se las ve venir.
  alto(b, k) { if (this.tipo !== 'defensa' || b !== this.ataca) return 0; let i = 0; const C = this.cortes; while (i < C.length - 1 && k >= C[i]) i++; return i * MISIONES.defensa.cada * 6.6; }
  // Hasta qué número de persona llega cada tanda.
  get cortes() { let s = 0; const n = this.B.n[this.ataca]; return MISIONES.defensa.tandas.map((q, i, T) => (s += q, i === T.length - 1 ? n : Math.round(n * s))); }
  // ¿Se puede disputar ese puesto ahora? En el ataque van de a uno, y lo tomado queda tomado.
  puede(p) { return this.tipo !== 'avance' || p.i === this.paso_; }
  // Hacia dónde conviene mirar.
  rumbo(a) { if (this.tipo !== 'golpes') return null; const B = this.B, L = a.bando === this.ataca ? B.puestos : B.bajadas[this.ataca]; return L.reduce((m, p) => { const d = hyp(p.x - a.x, p.z - a.z); return d < m[0] ? [d, p] : m; }, [1e9, null])[1]; }

  // ---------- A dónde va cada uno ----------
  puestoDe(a) {
    const L = this.B.puestos, e = a.grupo || 0, b = a.bando, asalta = b === this.ataca, mal = p => p.de !== b || p.k < 1;
    if (this.tipo === 'mastil') return L[0]; if (this.tipo === 'avance') { return L[asalta ? Math.min(this.paso_, L.length - 1) : Math.max(Math.min(this.paso_, L.length - 1), e % L.length)]; } // cada puesto tiene su guardia; si cae, quienes quedan retroceden al siguiente
    if (this.tipo === 'defensa' && asalta) { const F = L.filter(p => p.de !== b), T = L.filter(p => p.de === b); return e % 4 === 3 && T.length ? T[T.length - 1] : F[e % 3 === 2 ? F.length - 1 : 0] || L[0]; }
    const p = L[(this.tipo === 'defensa' ? L.length - 1 - (e % L.length) : e % L.length)]; if (mal(p) || a.id % (this.tipo === 'golpes' && !asalta ? 4 : 2)) return p; return L.filter(mal).sort((q, r) => hyp(q.x - a.x, q.z - a.z) - hyp(r.x - a.x, r.z - a.z))[0] || p; // la mitad de cada grupo da una mano donde falta; en los ataques a la vez, quienes cuidan se mueven menos
  }
  // Quien asalta se mete en el círculo o cubre desde cerca; quien defiende no se aleja.
  // Una de cada tres personas cubre desde afuera, salvo que el puesto falte y no haya otra de su bando adentro: ahí entra y se queda hasta asegurarlo.
  adentro(a, p = this.puestoDe(a)) {
    if (a.id % 3) return true; const b = a.bando; if (p.de === b && p.k >= 1) { a.entra = -1; return false; } if (a.entra === p.i) return true;
    if ((p.hay ? p.hay[b] : 0) - (hyp(a.x - p.x, a.z - p.z) < RADIO ? 1 : 0) > 0 || hyp(a.x - p.x, a.z - p.z) > 24) return false; a.entra = p.i; return true;
  }
  // Mientras lo disputan, quien cuida un puesto pelea adentro del círculo: parado al borde no frena la toma.
  peligra(p, b) { return p.k < 1 || p.de !== b || !!p.hay && p.hay[1 - b] > 0; }
  destino(m) { const a = m.a, p = this.puestoDe(a), g = a.id * 2.4, r = this.adentro(a, p) ? 1.8 + (a.id % 4) * 1.4 : 11; if (r < 9) return [p.x + Math.cos(g) * r, p.z + Math.sin(g) * r, 3]; const w = this.B.hueco(p.x + Math.cos(g) * r, p.z + Math.sin(g) * r, 0.6, 5); return w ? [w[0], w[1], 3] : [p.x, p.z, 5]; }
  atado(a) { const p = this.puestoDe(a); return [p.x, p.z, this.adentro(a, p) ? (a.bando === this.ataca || this.tipo === 'mastil' || this.peligra(p, a.bando) ? 6.5 : 12) : 20, true]; }

  // ---------- Reglas ----------
  paso(dt) {
    const { B, P, ataca: A } = this, D = 1 - A, L = B.puestos, M = P.marea, corta = M.subiendo || M.fase > 0;
    if (this.tipo === 'avance') { const p = this.actual; if (p && p.de === A) { this.paso_++; const s = this.actual; P.ev('mision', { q: 'avanza', p, s, b: A }); if (!s) return B.termina(A, 'mision'); } if (corta) return B.termina(D, 'marea'); }
    else if (this.tipo === 'defensa') {
      if (L.every(p => p.de === A)) return B.termina(A, 'mision'); if (corta) return B.termina(L.filter(p => p.de === D).length >= this.pide ? D : A, 'marea'); // un puesto a medio perder ya no cuenta
      const C = this.cortes; if (this.tanda < C.length - 1 && P.t > (this.tanda + 1) * MISIONES.defensa.cada - 3) { this.tanda++; const n = C[this.tanda] - C[this.tanda - 1]; if (n > 0) P.ev('mision', { q: 'tanda', n, b: A, ultima: this.tanda === C.length - 1 }); }
    } else if (this.tipo === 'mastil') {
      const p = L[0], b = p.de; if (b >= 0) { this.cuenta[b] = Math.min(this.meta, this.cuenta[b] + dt); if (this.cuenta[b] >= this.meta) return B.termina(b, 'mision'); if (this.meta - this.cuenta[b] <= 15 && !this.dijo['f' + b]) { this.dijo['f' + b] = 1; P.ev('mision', { q: 'falta', b, n: 15 }); } }
      if (corta) { const [x, y] = this.cuenta, v = [B.vivos(0), B.vivos(1)]; return B.termina(Math.abs(x - y) > 0.01 ? (x > y ? 0 : 1) : v[0] >= v[1] ? 0 : 1, 'marea'); }
    } else {
      const todos = L.every(p => p.de === A); if (todos) { if (!this.junta) P.ev('mision', { q: 'juntos', b: A, n: this.meta }); this.junta = Math.min(this.meta, this.junta + dt); if (this.junta >= this.meta) return B.termina(A, 'mision'); } else { if (this.junta) P.ev('mision', { q: 'corta', b: A, p: L.find(p => p.de !== A) }); this.junta = 0; }
      if (corta) return B.termina(D, 'marea');
    }
    if (M.falta < 30 && !this.dijo.reloj) { this.dijo.reloj = 1; P.ev('mision', { q: 'reloj', n: 30, b: this.tipo === 'mastil' ? -1 : A }); }
  }

  // ---------- Para contarlo en pantalla ----------
  // Cómo terminó, en una oración. N: nombres de los dos bandos.
  cierre(N, reloj) {
    const { B, ataca: A, tipo } = this, D = 1 - A, g = B.gana, L = B.puestos, G = `Los ${N[g]}`, O = `los ${N[1 - g]}`; if (B.como === 'bajas') return tipo === 'mastil' || g === A ? `${G} dejaron casi sin gente a ${O}.` : `El ataque de ${O} se quedó casi sin gente.`;
    if (tipo === 'mastil') { const c = this.cuenta.map(Math.floor); return B.como === 'mision' ? `${G} juntaron ${this.meta} segundos en ${L[0].nombre}. ${O[0].toUpperCase() + O.slice(1)} llegaron a ${c[1 - g]}.` : `Subió el agua con ${c[g]} segundos para ${G.toLowerCase().slice(0, 4) + N[g]} y ${c[1 - g]} para ${O}.`; }
    if (g === A && tipo === 'defensa' && B.como === 'marea') { const q = L.filter(p => p.de === D).length; return q ? `Subió el agua y a ${O} les ${q === 1 ? 'quedaba un puesto' : `quedaban ${q} puestos`}: hacían falta ${this.pide}.` : `Subió el agua y a ${O} no les quedaba un solo puesto.`; }
    if (g === A) return tipo === 'golpes' ? `${G} juntaron los tres puestos.` : `${G} tomaron ${L.length === 2 ? 'los dos' : 'los tres'} puestos${B.sobra > 1 ? ` y sobró ${reloj(B.sobra)}` : ''}.`;
    const q = L.filter(p => p.de === D).length, falta = L.length - this.paso_; return tipo === 'avance' ? `Subió el agua y ${falta === 1 ? 'quedó un puesto' : `quedaron ${falta} puestos`} sin tomar.` : tipo === 'defensa' ? `${G} aguantaron hasta que subió el agua${q ? `, con ${q === 1 ? 'un puesto' : `${q} puestos`} en la mano` : ''}.` : `Subió el agua antes de que ${O} juntaran los tres puestos.`;
  }
  // t: qué hay que hacer, en dos o tres palabras. barras: avance de 0 a 1, con el bando que le da color.
  linea(b) {
    const asalta = b === this.ataca, s = n => Math.floor(n + 1e-6);
    if (this.tipo === 'avance') { const n = this.paso_ + 1; return { t: `${asalta ? 'Tomen' : 'Cuiden'} el ${Math.min(n, this.B.puestos.length)}` }; } if (this.tipo === 'defensa') return { t: asalta ? (this.pide > 1 ? `Tomen ${this.B.puestos.length - this.pide + 1}` : 'Tomen todos') : this.pide > 1 ? `Cuiden ${this.pide}` : 'Cuiden' };
    if (this.tipo === 'mastil') return { t: `Junten ${this.meta} s`, barras: [0, 1].map(q => ({ b: q, k: this.cuenta[q] / this.meta, n: s(this.cuenta[q]) })) }; return { t: asalta ? 'Junten 3' : 'Cuiden', barras: this.junta > 0 ? [{ b: this.ataca, k: this.junta / this.meta, n: s(this.junta) }] : null };
  }
}
