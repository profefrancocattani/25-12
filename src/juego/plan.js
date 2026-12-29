// El plan de una batalla: antes de bajar, cada grupo de tu bando recibe un puesto, un camino y una forma de actuar. Cuando la batalla empieza, ya no se toca.
import { hyp, clamp } from './util.js';
import { RADIO } from './bandos.js';
import { MISIONES } from './mision.js';

// Qué hace un grupo en su puesto, a qué ritmo va y cuándo sale. Cada opción: [nombre, qué significa].
export const QUE = { planta: ['Plantarse', 'Entran al círculo y no se mueven de ahí: lo toman si falta y lo cuidan.'], sigue: ['Tomar y seguir', 'Lo toman y después siguen por su cuenta hacia donde haga falta.'], cubre: ['Cubrir', 'Se quedan en el último punto del camino y tiran desde ahí, sin entrar al círculo.'] };
export const RITMO = { cuidado: ['Con cuidado', 'Frenan a pelear con quien se cruce.'], fondo: ['A fondo', 'No frenan: siguen el camino mientras tiran.'] };
export const SALE = [0, 15, 30, 45], TAM = [3, 5], PUNTOS = 4, CLASES = ['mixto', 'asalto', 'choque', 'tirador', 'apoyo'], PLANES = { '': ['Al medio', 'Pinza', 'Escalonado'], avance: ['Parejo', 'Pinza', 'Dos tiempos'], defensa: ['Frente y fondo', 'Dos del fondo', 'Frente y medio'] };
// Los planes sugeridos de cada batalla, por nombre.
export const planes = tipo => PLANES[tipo] || PLANES[''];
export const MAXG = 8; // más grupos que estos no entran en la pizarra
// Las batallas que se pueden planear: [nombre, de qué se trata, qué le toca a tu bando].
export const TIPOS = { '': ['Encuentro', 'Tres puestos entre las dos bases. Gana el bando que deja al otro casi sin gente.', 'Los puestos de tu color reponen balas, vida y chaleco.'], avance: ['Asalto', 'Tu bando ataca tres puestos rivales, de a uno, antes de que suba el agua.', 'Un grupo que apunta al 2 o al 3 espera cerca hasta que caiga el anterior.'], defensa: ['Defensa', 'Cuidás tres puestos y el otro bando baja en tres tandas. Ganás si conservás dos cuando sube el agua.', 'Tus grupos bajan sobre el puesto que cuidan.'] };
// De a cuántos van los grupos: si con ese tamaño salen demasiados, van de a cinco.
export const tamPara = (n, tam) => (TAM.includes(tam) && Math.floor(n / tam) <= MAXG ? tam : 5);
// Con qué se arma la batalla: cuántos por bando, la misión y el frente. n: el tamaño elegido. mio: tu bando.
// El rival no arma un plan: lo compensa con más gente. tope: cuántas personas entran en la batalla entre los dos bandos.
export const RIVAL = { avance: 1.3, defensa: 1.7 }, CHICA = { defensa: 1.3 }; // cuánta más gente lleva el otro bando; con diez por lado, dos grupos no alcanzan para cuidar dos puestos contra diecisiete
export function armar(tipo, n, mio, tope = 82) {
  if (!TIPOS[tipo] || !MISIONES[tipo]) return { n: [n, n], mision: null, frente: {}, limite: 170 }; const ataca = tipo === 'defensa' ? 1 - mio : mio, k = (n <= 12 && CHICA[tipo]) || RIVAL[tipo] || 1, N = []; let yo = n, el = Math.round(n * k); if (yo + el > tope) { yo = Math.round(tope / (1 + k)); el = tope - yo; } N[mio] = yo; N[1 - mio] = el;
  const mas = tipo === 'defensa' ? { ventaja: mio } : {}; return { n: N, mision: { tipo, ataca, ...mas, ...(tipo === 'defensa' ? { pide: 2 } : {}) }, frente: { n: 0, tipo, ataca, ...mas }, limite: MISIONES[tipo].limite }; // en la defensa se cuidan tres puestos y hay que conservar dos
}
const BAJA = 4, PASO = 7.7, ASALTO = 38, ATAJO = 5; // segundos hasta tocar el suelo y metros por segundo de un grupo que corre, para estimar cuándo llega

// Cuántas personas lleva cada grupo: n repartidas en grupos de tam; lo que sobra se suma de a uno.
export function repartir(n, tam) { const G = Math.max(1, Math.floor(n / tam)), base = Math.floor(n / G), r = n - base * G; return Array.from({ length: G }, (_, i) => base + (i < r ? 1 : 0)); }
// A qué grupo va cada persona, en el orden en que baja, y qué lugar ocupa. La primera es quien juega, y va con el grupo «mio».
export function filas(n, tam, mio = 0) { const T = repartir(n, tam), S = []; T.forEach((c, g) => { for (let i = 0; i < c; i++) S.push(g); }); const m = clamp(mio, 0, T.length - 1), y = S.indexOf(m), de = [m], lugar = [y]; S.forEach((g, i) => { if (i !== y) { de.push(g); lugar.push(i); } }); return { de, lugar, tam: T }; }
// Dónde baja un grupo: el lugar de bajada de su bando más cercano al puesto que le toca.
export function bajada(F, b, p) { const J = F.bajadas?.[b] || [F.bases[b]]; let m = J[0], d = 1e9; for (const j of J) { const l = hyp(j.x - p.x, j.z - p.z); if (l < d) { d = l; m = j; } } return m; }
// Desde dónde cubre un grupo sin camino marcado: a unos veinte metros del puesto, del lado por donde llega. Si baja sobre el puesto, del lado contrario a la base rival.
export function apoyo(F, b, p) {
  let s = bajada(F, b, p), k = 1; if (hyp(s.x - p.x, s.z - p.z) < 12) { s = F.bases[1 - b]; k = -1; } const l = hyp(s.x - p.x, s.z - p.z) || 1, d = Math.min(20, k < 0 ? 20 : Math.max(RADIO + 10, l * 0.6)), ux = (s.x - p.x) / l * k, uz = (s.z - p.z) / l * k; let peor = null;
  for (const g of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) { const c = Math.cos(g), n = Math.sin(g), w = F.hueco(p.x + (ux * c - uz * n) * d, p.z + (uz * c + ux * n) * d, 1.3, g ? 6 : 12); if (!w) continue; if (hyp(w[0] - p.x, w[1] - p.z) > RADIO + 7) return w; peor ||= w; } // si de ese lado hay agua, el mismo radio girando alrededor del puesto
  return peor || [p.x, p.z];
}
// Los puntos que recorre un grupo, en orden. El último es el puesto, o el lugar desde donde cubre.
export function puntos(F, b, g) { const p = F.puestos[g.puesto], W = g.ruta.map(q => [q[0], q[1]]); if (g.que !== 'cubre') W.push([p.x, p.z]); else if (!W.length) W.push(apoyo(F, b, p)); return W; }
// El camino completo de un grupo y cuándo llega. rutas y T: el buscador de caminos y el terreno de la isla. mal: el primer tramo que no se puede caminar, o -1.
export function recorrido(F, b, g, rutas, T, nivel = 0) {
  const s = bajada(F, b, F.puestos[g.puesto]), traza = [[s.x, s.z]], K = []; let l = 0, o = [s.x, s.z], mal = -1, corte = 0;
  puntos(F, b, g).forEach((w, i) => { const r = rutas.buscar(o[0], o[1], w[0], w[1], nivel, T.at(o[0], o[1])); if (!r || !r.llega) { if (mal < 0) mal = i; l += hyp(w[0] - o[0], w[1] - o[1]); } else { let q = o; for (const c of r) { l += hyp(c[0] - q[0], c[1] - q[1]); traza.push([c[0], c[1]]); q = c; } } traza.push([w[0], w[1]]); K.push(traza.length - 1); o = w; });
  const ver = (i, d) => { const w = traza[i]; let k = i + d; while (traza[k + d] && hyp(traza[k][0] - w[0], traza[k][1] - w[1]) < 4) k += d; return traza[k]; }; // un punto se da por pasado con medio grupo a nueve metros: en cada giro el grupo corta la esquina
  for (const i of K.slice(0, -1)) { const w = traza[i], a = ver(i, -1), c = ver(i, 1), la = hyp(w[0] - a[0], w[1] - a[1]), lc = hyp(c[0] - w[0], c[1] - w[1]); if (la > 0.01 && lc > 0.01) corte += ATAJO * (1 - ((w[0] - a[0]) * (c[0] - w[0]) + (w[1] - a[1]) * (c[1] - w[1])) / (la * lc)); }
  return { traza, largo: l, t: Math.max(g.sale, BAJA) + Math.max(0, l - RADIO - corte) / PASO, mal }; // quien espera su hora ya está en el suelo, y llegar es pisar el borde del círculo
}

// Un plan ya armado para empezar: v elige entre los tres de cada batalla. tipo: la misión, si hay una. ok(a, b): ¿se puede caminar de a hasta b?
export function sugerir(F, { b, n, tam, tipo = '', v = 0, ok = null }) {
  const T = repartir(n, tam), G = T.length, L = F.puestos, B0 = F.bases[b], lejos = i => hyp(L[i].x - B0.x, L[i].z - B0.z), todos = L.map((p, i) => i), mios = todos.filter(i => L[i].de === b), falta = todos.filter(i => L[i].de !== b); if (tipo !== 'avance') falta.sort((p, q) => lejos(p) - lejos(q));
  const g = (puesto, que, mas = {}) => ({ puesto, que, ritmo: 'cuidado', sale: 0, equipo: 'mixto', ruta: [], ...mas });
  // Un punto a un costado del camino recto, para llegar por el flanco.
  const flanco = (i, lado) => { const p = L[i], s = bajada(F, b, p), dx = p.x - s.x, dz = p.z - s.z, l = hyp(dx, dz); if (l < 50) return []; const d = clamp(l * 0.38, 22, 48) * lado, w = F.hueco(s.x + dx * 0.55 - dz / l * d, s.z + dz * 0.55 + dx / l * d, 1.3, 14); return w && (!ok || (ok([s.x, s.z], w) && ok(w, [p.x, p.z]))) ? [w] : []; };
  const grupos = T.map((_, e) => {
    if (tipo === 'defensa') { const N = L.length, atras = G > 2 ? e % 3 === 2 : G > 1 && e === G - 1, i = v === 1 ? N - 2 + (e % 2) : atras ? (v === 2 ? 1 : N - 1) : 0; return g(Math.max(0, Math.min(N - 1, i)), 'planta'); } // hay que conservar dos. Repartidos parejo los pasan por arriba, así que van fuertes al del frente con un grupo de cada tres en el del fondo o en el del medio; o todos en los dos del fondo
    if (tipo === 'avance') {
      if (v === 2) return G > 2 ? g(e % 3 === 2 ? Math.min(1, L.length - 1) : 0, 'sigue') : g(0, 'sigue', { sale: e ? 15 : 0 }); // dos tiempos: un grupo de cada tres espera cerca del segundo puesto y entra apenas cae el primero; con dos grupos, el segundo sale quince segundos después
      const que = G > 2 && e === G - 1 && v !== 1 ? 'cubre' : 'sigue'; return v === 1 ? g(0, que, { ruta: flanco(0, e % 2 ? 1 : -1), ritmo: 'fondo' }) : g(0, que);
    }
    // Encuentro: se gana por bajas y la pelea se arma en el puesto del medio. Un grupo por puesto deja a cada uno en minoría, así que dos de cada tres van al medio y el tercero asegura el puesto propio y sigue.
    const k = e % 3, medio = falta[0] ?? 0, que = k === 0 && G > 1 ? 'planta' : 'sigue';
    if (v === 2) return G > 2 ? g(medio, que, k === 0 ? { ritmo: 'fondo' } : k === 2 ? { sale: 15 } : {}) : g(medio, que, e ? { sale: 15 } : { ritmo: 'fondo' }); // escalonado: todos al medio; dos de cada tres entran ya y el tercero llega de reserva quince segundos después
    if (k === 2 && mios.length) return g(mios[0], 'sigue');
    if (v === 1 && k === 1) return g(medio, que, { ruta: flanco(medio, (e - 1) / 3 % 2 ? 1 : -1), ritmo: 'fondo' }); // pinza: uno entra de frente y el otro por el costado
    return g(medio, que);
  });
  return { tam, mio: 0, nombre: planes(tipo)[v] || planes(tipo)[0], grupos };
}

// Deja un plan listo para usar: lo que falte o venga mal se completa con el plan parejo.
export function normalizar(d, F, { b, n, tipo = '', tam: pide }) {
  const tam = tamPara(n, pide ?? d?.tam), S = sugerir(F, { b, n, tam, tipo }), N = F.puestos.length, num = v => Number.isFinite(v);
  const grupos = S.grupos.map((s, i) => { const g = d?.grupos?.[i]; if (!g) return s; const ruta = (Array.isArray(g.ruta) ? g.ruta : []).filter(q => Array.isArray(q) && num(q[0]) && num(q[1])).slice(0, PUNTOS).map(q => F.hueco(q[0], q[1], 1.3, 8)).filter(Boolean); return { puesto: Number.isInteger(g.puesto) && g.puesto >= 0 && g.puesto < N ? g.puesto : s.puesto, que: typeof g.que === 'string' && Object.hasOwn(QUE, g.que) ? g.que : s.que, ritmo: typeof g.ritmo === 'string' && Object.hasOwn(RITMO, g.ritmo) ? g.ritmo : 'cuidado', sale: SALE.includes(g.sale) ? g.sale : 0, equipo: CLASES.includes(g.equipo) ? g.equipo : 'mixto', ruta }; });
  return { tam, mio: Number.isInteger(d?.mio) && d.mio >= 0 && d.mio < grupos.length ? d.mio : 0, nombre: typeof d?.nombre === 'string' ? (planes(tipo).includes(d.nombre) ? d.nombre : 'Tuyo') : S.nombre, grupos };
}

// El plan durante la batalla. Cada grupo pasa por cuatro etapas: espera su hora, recorre el camino, llega a su puesto y, si le toca, queda libre.
export class Plan {
  constructor(B, d) {
    const b = (this.b = B.mio), n = B.n[b], N = normalizar(d, B, { b, n, tipo: B.mision?.tipo || '' }), f = filas(n, N.tam, N.mio); this.B = B; this.P = B.P; this.tam = N.tam; this.mio = N.mio; this.nombre = N.nombre; this.de = f.de; this.lugar = f.lugar; this.fin = false;
    this.G = N.grupos.map((g, i) => { const p = B.puestos[g.puesto]; return { ...g, i, n: f.tam[i], p, base: bajada(B, b, p), W: puntos(B, b, g), cerca: apoyo(B, b, p), w: 0, etapa: g.sale > 0 ? 'espera' : 'camino', t0: 0, d0: null, llego: -1, firme: 0 }; });
  }
  // Dónde baja cada persona: los grupos bajan juntos, cada uno en su lugar de bajada.
  sitios() { const B = this.B, out = []; for (const s of new Set(this.G.map(g => g.base))) { const L = []; this.lugar.forEach((l, k) => { if (this.G[this.de[k]].base === s) L.push([l, k]); }); L.sort((p, q) => p[0] - q[0]); const R = B.ronda(this.b, s, L.length); L.forEach(([, k], i) => { out[k] = R[i]; }); } return out; }
  // Con qué equipo baja la persona k, si su grupo eligió uno.
  clase(k) { const e = this.G[this.de[k]]?.equipo; return e && e !== 'mixto' ? e : null; }
  de_(G, todos = false) { return this.P.gente.filter(a => a.pg === G.i && a.bando === this.b && !a.fuera && (todos || !a.cayendo)); }
  // Hasta dónde se aparta alguien para juntar cosas: [metros, lugar del grupo]. En camino el grupo no se desarma: a fondo no se desvía y con cuidado levanta solo lo que tiene al lado. Esperando o en el puesto junta lo que hay en su lugar. Ya libre, lo de cualquier batalla.
  junta(a) { const G = a.bando === this.b ? this.G[a.pg] : null; if (!G || this.fin || G.etapa === 'libre') return null; return [G.etapa !== 'camino' ? 14 : G.ritmo === 'fondo' ? 0 : 6, G.etapa === 'camino' ? null : this.atado(a)]; }
  paso(dt) {
    const { P, B, b } = this, M = P.marea, S = B.mision, suelta = (G, por) => { G.etapa = 'libre'; P.ev('plan', { q: 'libre', g: G.i, por }); }; // por: 'hecho' cumplió su parte, 'paso' su puesto ya no se disputa, 'abre' no queda quien abra el suyo, 'agua' sube la marea
    if (!this.fin && !B.mision && (M.subiendo || M.fase > 0)) { this.fin = true; for (const G of this.G) G.etapa = 'libre'; P.ev('plan', { q: 'fin' }); } // sin misión, la primera subida del agua cierra el plan: cada grupo busca altura y pelea por su cuenta
    for (const G of this.G) {
      if (G.etapa === 'libre') continue; const p = G.p; if (p.hundido || (S?.tipo === 'avance' && p.i < S.paso_)) { G.sobra = !p.hundido && G.llego < 0; suelta(G, 'paso'); continue; } // un puesto inundado, o uno que ya no se disputa, no se cuida ni se espera: tampoco quien todavía no salió
      if (G.etapa === 'espera') { if (P.t >= G.sale) { G.etapa = 'camino'; P.ev('plan', { q: 'sale', g: G.i }); } continue; }
      if ((this.cerrado(G) || (S?.tipo === 'avance' && G.que === 'cubre')) && this.abren() < 2) { suelta(G, 'abre'); continue; } // en un asalto, si casi no queda quien tome el puesto de adelante, quienes esperaban el suyo van a abrir el paso
      const V = this.de_(G), bots = V.filter(a => !a.yo), L = bots.length ? bots : V; if (!L.length) continue;
      if (!S && L.filter(a => a.mente?.modo === 'marea').length * 2 >= L.length) { suelta(G, 'agua'); continue; } // sin misión, un puesto bajo se deja antes de que suba el agua: cuando medio grupo ya busca altura, el plan lo suelta
      const fin = G.etapa === 'puesto' || G.w >= G.W.length - 1, w = fin && this.cerrado(G) ? G.cerca : G.W[Math.min(G.w, G.W.length - 1)], r = fin ? (G.que === 'cubre' || this.cerrado(G) ? 7 : RADIO + 1) : 9; let c = 0, dm = 0; for (const a of L) { const d = hyp(a.x - w[0], a.z - w[1]); if (d < r) c++; dm += d / L.length; } const estan = c >= Math.ceil(L.length / 2);
      if (G.etapa === 'camino') { if (!G.t0) G.t0 = P.t; G.d0 ??= dm; const tarde = P.t - G.t0 > 18 + G.d0 / 3.2; if (!estan && !tarde) continue; if (!fin) { G.w++; G.t0 = P.t; G.d0 = null; continue; } G.etapa = 'puesto'; if (estan && !this.cerrado(G)) { G.llego = P.t; P.ev('plan', { q: 'llega', g: G.i }); } continue; } // si un punto se demora demasiado, el grupo pasa al siguiente
      if (G.llego < 0 && estan && !this.cerrado(G)) { G.llego = P.t; P.ev('plan', { q: 'llega', g: G.i }); } // esperar cerca de un puesto cerrado todavía no es llegar
      if (G.que === 'sigue') { G.firme = p.de === b && p.k >= 1 && !(p.hay && p.hay[1 - b] > 0) ? G.firme + dt : 0; if (G.firme > 1.5) suelta(G, 'hecho'); }
    }
  }
  // En un asalto los puestos caen en orden: mientras el suyo no se pueda disputar, el grupo espera cerca en lugar de meterse.
  cerrado(G) { const S = this.B.mision; return S?.tipo === 'avance' && G.que !== 'cubre' && G.p.i > S.paso_; }
  // Cuánta gente en pie puede tomar el puesto que se disputa ahora: la de los grupos que van a ese puesto, y la de los que ya andan libres.
  abren() { const S = this.B.mision; let n = 0; for (const H of this.G) if (H.etapa === 'libre' || (H.que !== 'cubre' && H.p.i <= S.paso_)) n += this.de_(H, true).length; return n; }
  // A dónde va cada uno. undefined: el plan ya no manda sobre esa persona y decide como en cualquier batalla.
  objetivo(m) {
    const a = m.a, G = this.G[a.pg]; if (!G || G.etapa === 'libre') return undefined; const g = a.id * 2.4, c = (x, z, r, l) => [x + Math.cos(g) * r, z + Math.sin(g) * r, l];
    if (G.etapa === 'espera') return c(G.base.x, G.base.z, 3 + (a.id % 3) * 1.8, 5);
    const fin = G.etapa === 'puesto' || G.w >= G.W.length - 1; if (fin && this.cerrado(G)) return c(G.cerca[0], G.cerca[1], 1.2 + (a.id % 3) * 1.4, 3); if (fin && G.que !== 'cubre') return c(G.p.x, G.p.z, 1.8 + (a.id % 4) * 1.4, 3);
    const w = G.W[Math.min(G.w, G.W.length - 1)]; return c(w[0], w[1], 1.2 + (a.id % 3) * 1.4, fin ? 3 : 4);
  }
  // Hasta dónde se puede alejar: [x, z, radio, firme].
  atado(a) {
    const G = this.G[a.pg]; if (!G || G.etapa === 'libre') return undefined; if (G.etapa === 'espera') return [G.base.x, G.base.z, 16];
    if (G.etapa === 'puesto' && this.cerrado(G)) return [G.cerca[0], G.cerca[1], 8, true];
    if (G.etapa === 'puesto') { if (G.que === 'cubre') { const w = G.W[G.W.length - 1]; return [w[0], w[1], 8, true]; } const p = G.p, mal = p.k < 1 || p.de !== a.bando || (!!p.hay && p.hay[1 - a.bando] > 0); return [p.x, p.z, mal ? 6.5 : 11, true]; }
    const fin = G.w >= G.W.length - 1, w = fin && this.cerrado(G) ? G.cerca : G.W[Math.min(G.w, G.W.length - 1)], d = hyp(a.x - w[0], a.z - w[1]); if (G.ritmo === 'fondo') return [w[0], w[1], 5, true];
    if (fin && d < ASALTO) return [w[0], w[1], G.que === 'cubre' || this.cerrado(G) ? 7 : 6.5, true]; return [w[0], w[1], Math.max(26, d + 12)]; // con cuidado frenan a pelear por el camino; en los últimos metros entran igual: parados afuera no disputan el puesto
  }
  // ¿Va a fondo? Quien va a fondo sigue el camino mientras tira.
  apuro(a) { const G = this.G[a.pg]; return !!G && G.etapa === 'camino' && G.ritmo === 'fondo'; }

  // ---------- Para contarlo en pantalla ----------
  // Qué está haciendo el grupo de alguien, en pocas palabras.
  linea(a) {
    const G = this.G[a?.pg]; if (!G) return null; const n = this.de_(G, true).filter(c => c !== a).length, N = G.p.i + 1;
    const t = G.etapa === 'espera' ? `Sale en ${Math.max(1, Math.ceil(G.sale - this.P.t))} s` : G.etapa === 'libre' ? 'Va libre' : G.etapa === 'camino' ? (G.que === 'cubre' ? `A cubrir el ${N}` : `Al puesto ${N}`) : this.cerrado(G) ? `Espera el ${N}` : G.que === 'cubre' ? `Cubre el ${N}` : G.p.de !== this.b || G.p.k < 1 ? `Toma el ${N}` : `Cuida el ${N}`; return { g: `Grupo ${G.i + 1}${n ? ` (${n})` : ''}`, t, G };
  }
  // El próximo punto del grupo de alguien y lo que le falta recorrer. i: el número de puesto, si va a uno.
  guia(a) { const G = this.G[a?.pg]; if (!G || G.etapa === 'libre' || G.etapa === 'espera') return null; const fin = G.etapa === 'puesto' || G.w >= G.W.length - 1, w = fin && this.cerrado(G) ? G.cerca : G.W[Math.min(G.w, G.W.length - 1)], resto = G.etapa === 'puesto' ? [] : G.W.slice(G.w); return fin && G.que !== 'cubre' && !this.cerrado(G) ? { x: G.p.x, z: G.p.z, i: G.p.i, resto, G } : { x: w[0], z: w[1], i: -1, resto, G }; }
  // Cómo le fue a cada grupo, para el final.
  resumen() { return this.G.map(G => ({ i: G.i, que: G.que, puesto: G.p.i, llego: G.llego, n: G.n, vivos: this.de_(G, true).length, etapa: G.etapa, sobra: !!G.sobra })); } // sobra: su puesto cayó antes de que llegara
}
