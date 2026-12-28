// La guerra: tres batallas seguidas en la misma isla. Cómo te va en una cambia la siguiente: cuántos son, cómo apuntan y quién arranca con el puesto del medio.
import { clamp, lerp } from './util.js';
import { BANDOS } from './bandos.js';
import { CLIMAS } from './clima.js';

// parte: tamaño de los bandos sobre el máximo. desde: cuánto subió ya el agua. vale: puntos.
export const BATALLAS = [
  { nombre: 'El desembarco', lema: 'Los dos bandos llegan al mismo tiempo y pelean por el primer cruce.', parte: 0.5, desde: 0, vale: 1, todos: false, climas: ['manana', 'niebla', 'tarde'] },
  { nombre: 'La noche de los faroles', lema: 'Arranca con el agua más alta que el desembarco. Se pelea a oscuras por el camino a la cumbre.', parte: 0.75, desde: 0.5, vale: 1, todos: false, climas: ['noche'] },
  { nombre: 'La última marea', lema: 'Queda poca isla. Vale doble y termina cuando cae un bando entero.', parte: 1, desde: 1, vale: 2, todos: true, climas: ['tormenta', 'nieve'] },
];
const BASE = { calma: 0.2, marejada: 0.5, temporal: 0.8 }, tri = (f, a, b, c) => (f < 0.5 ? lerp(a, b, f * 2) : lerp(b, c, f * 2 - 1));

export const TOPE = 40; // máximo por bando
export function nuevaGuerra({ semilla, bando = 0, dificultad = 'marejada', max = 20 }) {
  return { v: 1, semilla, bando, max, nivel: 0, fuerza: BASE[dificultad] ?? 0.5, antes: null, dif: 0, medio: -1, vet: [], climas: BATALLAS.map((b, i) => b.climas[(semilla + i) % b.climas.length]), medios: [], res: [] };
}
// Lo guardado puede venir de otra versión o estar roto: si algo no cierra, se empieza de nuevo.
export function valida(g) { return !!g && g.v === 1 && Number.isInteger(g.semilla) && !!BANDOS[g.bando] && g.nivel >= 0 && g.nivel <= 3 && Array.isArray(g.res) && g.res.length === g.nivel && g.res.every(r => r && Array.isArray(r.vivos) && r.vivos.length === 2 && r.vivos.every(Number.isFinite) && (r.gana === 0 || r.gana === 1)) && Number.isFinite(g.fuerza) && Number.isFinite(g.dif) && g.max >= 8 && g.max <= TOPE && Array.isArray(g.vet) && Array.isArray(g.climas) && g.climas.length === 3 && g.climas.every(c => CLIMAS[c]) && Array.isArray(g.medios) && g.medios.length === g.nivel ? g : null; }
// Con qué se juega la batalla que sigue. dif: cuántos más trae el rival (en negativo, cuántos más son ustedes).
export function plan(g) {
  const i = Math.min(g.nivel, 2), B = BATALLAS[i], n = Math.max(5, Math.round(g.max * B.parte)), m = g.bando, N = [0, 0], a = Math.min(Math.abs(g.dif), Math.max(1, Math.round(n * 0.15))), mas = Math.ceil(a / 2), menos = a - mas; N[g.dif > 0 ? 1 - m : m] = n + mas; N[g.dif > 0 ? m : 1 - m] = n - menos;
  const pega = [1, 1]; pega[1 - m] = 0.9 + 0.2 * g.fuerza; /* en dificultad media, la primera arranca pareja */
  return { i, ...B, n: N, clima: g.climas[i], medio: g.medio, vet: g.vet, pega, frente: { n: i, veta: g.medios }, modo: { nombre: 'La guerra', punteria: tri(g.fuerza, 0.07, 0.038, 0.021), reaccion: tri(g.fuerza, 0.95, 0.5, 0.27), dano: tri(g.fuerza, 0.42, 0.72, 1) } };
}
// Resultado de una batalla: r = { gana, vivos: [n, n], n: [n, n], bajas, relevos, t, vet: [nombres], medio: nombre del puesto del medio }.
export function anotar(g, r) {
  const m = g.bando, gane = r.gana === m, margen = r.vivos[m] / r.n[m] - r.vivos[1 - m] / r.n[1 - m], tuyo = clamp((r.bajas - 2) / 6, -0.3, 0.5) - Math.min(0.4, r.relevos * 0.12);
  const s = (gane ? 0.5 : -0.5) + margen * 0.6 + tuyo * 0.5, q = Math.max(5, Math.round(g.max * BATALLAS[Math.min(2, g.nivel + 1)].parte)), tope = Math.max(1, Math.round(q * 0.15));
  return { ...g, res: [...g.res, { gana: r.gana, vivos: [...r.vivos], bajas: r.bajas, relevos: r.relevos, t: Math.round(r.t) }], medios: [...g.medios, r.medio], nivel: g.nivel + 1, antes: g.fuerza, fuerza: clamp(g.fuerza + s * (s > 0 ? 0.15 : 0.2), 0.05, 1), dif: clamp(gane ? Math.round(s * q * 0.07) : Math.min(-1, Math.round(s * q * 0.07)), -tope, tope), medio: r.gana, vet: gane || r.vivos[m] ? (r.vet || []).slice(0, 5) : [] };
}
export function puntos(g) { const p = [0, 0]; g.res.forEach((r, i) => { p[r.gana] += BATALLAS[i].vale; }); return p; }
export const enPie = g => g.res.reduce((s, r) => [s[0] + r.vivos[0], s[1] + r.vivos[1]], [0, 0]);
// Más puntos gana. Si empatan 2 a 2, el bando que conservó más gente entre las tres; si también empatan, quien ganó la última.
export function ganador(g) { if (g.nivel < 3) return -1; const p = puntos(g), e = enPie(g); return p[0] !== p[1] ? (p[0] > p[1] ? 0 : 1) : e[0] !== e[1] ? (e[0] > e[1] ? 0 : 1) : g.res[2].gana; }
// Qué cambia en la batalla que sigue, para contarlo antes de bajar.
export function cambios(g) {
  if (!g.nivel || g.nivel > 2) return []; const p = plan(g), o = BANDOS[1 - g.bando].nombre, d = Math.abs(p.n[0] - p.n[1]), L = [], f = g.fuerza - (g.antes ?? g.fuerza), V = g.vet;
  L.push(d ? (g.dif > 0 ? `Los ${o} traen ${d} más que ustedes.` : `Les llegan refuerzos: son ${d} más que los ${o}.`) : `Son parejos: ${p.n[0]} por lado.`);
  L.push(f > 0.03 ? `Los ${o} apuntan mejor y reaccionan antes.` : f < -0.03 ? `Los ${o} vienen golpeados: apuntan peor y tardan más.` : `Los ${o} pelean igual que antes.`);
  L.push(g.medio === g.bando ? 'El puesto del medio arranca en manos de tu bando.' : `El puesto del medio arranca en manos de los ${o}.`);
  if (V.length) L.push(V.length === 1 ? `${V[0]} vuelve con vos y trae yelmo.` : `${V.slice(0, -1).join(', ')} y ${V[V.length - 1]} vuelven con vos y traen yelmo.`); return L;
}
