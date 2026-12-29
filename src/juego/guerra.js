// La guerra: tres batallas seguidas en la misma isla, o cinco con un objetivo distinto en cada una. Cómo te va en una cambia la siguiente: cuántos son, cómo apuntan y quién arranca con el puesto del medio.
import { clamp, lerp } from './util.js';
import { BANDOS } from './bandos.js';
import { CLIMAS } from './clima.js';
import { MISIONES, gente } from './mision.js';

// parte: tamaño de los bandos sobre el máximo. desde: cuánto subió ya el agua. vale: puntos.
export const BATALLAS = [
  { nombre: 'El desembarco', lema: 'Los dos bandos llegan al mismo tiempo y pelean por el primer cruce.', parte: 0.5, desde: 0, vale: 1, todos: false, climas: ['manana', 'niebla', 'tarde'] },
  { nombre: 'La noche de los faroles', lema: 'Arranca con el agua más alta que el desembarco. Se pelea a oscuras por el camino a la cumbre.', parte: 0.75, desde: 0.5, vale: 1, todos: false, climas: ['noche'] },
  { nombre: 'La última marea', lema: 'Queda poca isla. Vale doble y termina cuando cae un bando entero.', parte: 1, desde: 1, vale: 2, todos: true, climas: ['tormenta', 'nieve'] },
];
// La versión larga. tipo: la misión (ver mision.js); la última se gana dejando afuera al bando entero.
export const CINCO = [
  { nombre: 'Pie en la costa', tipo: 'avance', que: 'Ataque', lema: 'Ataque. Tomen los tres puestos rivales, uno por vez, antes de que suba el agua.', corto: 'Tomen los tres puestos, uno por vez.', parte: 0.5, desde: 0, vale: 1, todos: false, climas: ['manana', 'tarde'] },
  { nombre: 'Tres tandas', tipo: 'defensa', que: 'Defensa', lema: 'Defensa. Los rivales bajan en tres tandas. Ganan ustedes si conservan al menos un puesto cuando suba el agua.', corto: 'Cuiden los puestos hasta que suba el agua.', parte: 0.65, desde: 0.25, vale: 1, todos: false, climas: ['nieve', 'niebla'] },
  { nombre: 'El mástil', tipo: 'mastil', que: 'Un solo lugar', lema: 'Un solo lugar. Gana el bando que junte 45 segundos con el puesto en sus manos.', corto: 'Junten 45 segundos con el puesto en sus manos.', parte: 0.75, desde: 0.5, vale: 1, todos: false, climas: ['tarde', 'manana'] },
  { nombre: 'Tres golpes', tipo: 'golpes', que: 'Ataques a la vez', lema: 'Ataques a la vez. Tu bando baja en tres lugares y tiene que juntar los tres puestos durante 15 segundos.', corto: 'Junten los tres puestos durante 15 segundos.', parte: 0.85, desde: 0.75, vale: 1, todos: false, climas: ['noche'] },
  { nombre: 'El último globo', tipo: '', que: 'Todo o nada', lema: 'Todo o nada. Queda poca isla, vale dos puntos y termina cuando cae un bando entero.', parte: 1, desde: 1, vale: 2, todos: true, climas: ['tormenta'] },
];
export const batallas = g => (g?.larga ? CINCO : BATALLAS);
export const largo = g => batallas(g).length;
const BASE = { calma: 0.2, marejada: 0.5, temporal: 0.8 }, tri = (f, a, b, c) => (f < 0.5 ? lerp(a, b, f * 2) : lerp(b, c, f * 2 - 1));

export const TOPE = 40; // máximo por bando
export function nuevaGuerra({ semilla, bando = 0, dificultad = 'marejada', max = 20, larga = false }) {
  return { v: 1, larga: !!larga, semilla, bando, max, nivel: 0, fuerza: BASE[dificultad] ?? 0.5, antes: null, dif: 0, medio: -1, vet: [], climas: batallas({ larga }).map((b, i) => b.climas[(semilla + i) % b.climas.length]), medios: [], res: [] };
}
// Lo guardado puede venir de otra versión o estar roto: si algo no cierra, se empieza de nuevo.
export function valida(g) { return !!g && g.v === 1 && Number.isInteger(g.semilla) && !!BANDOS[g.bando] && Number.isInteger(g.nivel) && g.nivel >= 0 && g.nivel <= largo(g) && Array.isArray(g.res) && g.res.length === g.nivel && g.res.every(r => r && Array.isArray(r.vivos) && r.vivos.length === 2 && r.vivos.every(Number.isFinite) && (r.gana === 0 || r.gana === 1)) && Number.isFinite(g.fuerza) && Number.isFinite(g.dif) && g.max >= 8 && g.max <= TOPE && Array.isArray(g.vet) && Array.isArray(g.climas) && g.climas.length === largo(g) && g.climas.every(c => CLIMAS[c]) && Array.isArray(g.medios) && g.medios.length === g.nivel ? g : null; }
// Con qué se juega la batalla que sigue. dif: cuántos más trae el rival (en negativo, cuántos más son ustedes).
export function plan(g) {
  const L = batallas(g), i = Math.min(g.nivel, L.length - 1), B = L[i], n = Math.max(B.tipo ? 7 : 5, Math.round(g.max * B.parte)), m = g.bando, N = [0, 0], a = Math.min(Math.abs(g.dif), Math.max(1, Math.round(n * 0.15))), mas = Math.ceil(a / 2), menos = a - mas; N[g.dif > 0 ? 1 - m : m] = n + mas; N[g.dif > 0 ? m : 1 - m] = n - menos; const S = MISIONES[B.tipo], ataca = B.tipo === 'defensa' ? 1 - m : m; if (S) { const q = gente(B.tipo, n); for (const b of [0, 1]) N[b] = Math.max(4, Math.min(g.max + 2, Math.round(N[b] / n * q[b === ataca ? 0 : 1]))); }
  const pega = [1, 1]; pega[1 - m] = 0.9 + 0.2 * g.fuerza; /* en dificultad media, la primera arranca pareja */
  return { i, ...B, n: N, clima: g.climas[i], medio: g.medio, vet: g.vet, pega, mision: S ? { tipo: B.tipo, ataca, ventaja: g.medio } : null, frente: S ? { n: i, veta: g.medios, tipo: B.tipo, ataca, ventaja: g.medio } : { n: i, veta: g.medios }, modo: { nombre: 'La guerra', punteria: tri(g.fuerza, 0.07, 0.038, 0.021), reaccion: tri(g.fuerza, 0.95, 0.5, 0.27), dano: tri(g.fuerza, 0.42, 0.72, 1) } };
}
// Resultado de una batalla: r = { gana, vivos: [n, n], n: [n, n], bajas, relevos, t, vet: [nombres], medio: nombre del puesto del medio }.
export function anotar(g, r) {
  const m = g.bando, gane = r.gana === m, margen = r.vivos[m] / r.n[m] - r.vivos[1 - m] / r.n[1 - m], tuyo = clamp((r.bajas - 2) / 6, -0.3, 0.5) - Math.min(0.4, r.relevos * 0.12);
  const s = (gane ? 0.5 : -0.5) + margen * 0.6 + tuyo * 0.5, q = Math.max(5, Math.round(g.max * batallas(g)[Math.min(largo(g) - 1, g.nivel + 1)].parte)), tope = Math.max(1, Math.round(q * 0.15));
  return { ...g, res: [...g.res, { gana: r.gana, vivos: [...r.vivos], bajas: r.bajas, relevos: r.relevos, t: Math.round(r.t) }], medios: [...g.medios, r.medio], nivel: g.nivel + 1, antes: g.fuerza, fuerza: clamp(g.fuerza + s * (s > 0 ? 0.15 : 0.2), 0.05, 1), dif: clamp(gane ? Math.round(s * q * 0.07) : Math.min(-1, Math.round(s * q * 0.07)), -tope, tope), medio: r.gana, vet: gane || r.vivos[m] ? (r.vet || []).slice(0, 5) : [] };
}
export function puntos(g) { const p = [0, 0]; g.res.forEach((r, i) => { p[r.gana] += batallas(g)[i].vale; }); return p; }
export const enPie = g => g.res.reduce((s, r) => [s[0] + r.vivos[0], s[1] + r.vivos[1]], [0, 0]);
// Más puntos gana. Si empatan, el bando que conservó más gente entre todas; si también empatan, quien ganó la última.
export function ganador(g) { if (g.nivel < largo(g)) return -1; const p = puntos(g), e = enPie(g); return p[0] !== p[1] ? (p[0] > p[1] ? 0 : 1) : e[0] !== e[1] ? (e[0] > e[1] ? 0 : 1) : g.res[g.res.length - 1].gana; }
// Qué cambia en la batalla que sigue, para contarlo antes de bajar.
export function cambios(g) {
  if (!g.nivel || g.nivel >= largo(g)) return []; const p = plan(g), o = BANDOS[1 - g.bando].nombre, d = Math.abs(p.n[0] - p.n[1]), L = [], f = g.fuerza - (g.antes ?? g.fuerza), V = g.vet, q = puntos(g), v = q[g.bando] - q[1 - g.bando], resta = batallas(g).slice(g.nivel).reduce((s, b) => s + b.vale, 0);
  if (Math.abs(v) > resta) L.push(v > 0 ? 'La guerra ya está ganada: esta es para cerrar cinco de cinco.' : 'La guerra ya está perdida: queda llevarse la última.');
  L.push(d ? (p.n[1 - g.bando] > p.n[g.bando] ? `Los ${o} traen ${d} más que ustedes.` : p.mision && g.dif >= 0 ? `Son ${d} más que los ${o}.` : `Les llegan refuerzos: son ${d} más que los ${o}.`) : `Son parejos: ${p.n[0]} por lado.`);
  L.push(f > 0.03 ? `Los ${o} apuntan mejor y reaccionan antes.` : f < -0.03 ? `Los ${o} vienen golpeados: apuntan peor y tardan más.` : `Los ${o} pelean igual que antes.`);
  const mia = g.medio === g.bando; if (p.tipo === 'defensa') L.push(mia ? 'Como ganaron la anterior, cuidan tres puestos en lugar de dos.' : 'Como perdieron la anterior, les quedan dos puestos para cuidar.'); else if (p.tipo === 'golpes') L.push('Cada grupo baja cerca de un puesto. Con las órdenes mandás al tuyo adonde falte.');
  else if (p.tipo === 'mastil') L.push(`${mia ? 'Tu bando arranca' : `Los ${o} arrancan`} con ${MISIONES.mastil.ventaja} segundos a favor.`); else L.push(mia ? 'El puesto del medio arranca en manos de tu bando.' : `El puesto del medio arranca en manos de los ${o}.`);
  if (V.length) L.push(V.length === 1 ? `${V[0]} vuelve con vos y trae yelmo.` : `${V.slice(0, -1).join(', ')} y ${V[V.length - 1]} vuelven con vos y traen yelmo.`); return L;
}
