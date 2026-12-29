// El cuaderno: récords y desafíos. Mira los sucesos de la partida y lleva la cuenta; quien lo usa se ocupa de guardarlo.
import { hyp } from './util.js';
import { ARMAS } from './datos.js';
import { RADIO } from './bandos.js';
import { CLIMAS } from './clima.js';
import { VEHICULOS } from './vehiculos.js';

const uno = v => (v ? 1 : 0);
export const DESAFIOS = [
  { id: 'ultimo', nombre: 'Último en pie', texto: 'Ganá una partida de todos contra todos.', meta: 1, va: d => d.ganadas },
  { id: 'batalla', nombre: 'Bandera arriba', texto: 'Ganá una batalla de dos bandos.', meta: 1, va: d => d.batallas },
  { id: 'invicto', nombre: 'Sin relevo', texto: 'Ganá una batalla sin que te saquen.', meta: 1, va: d => d.invicto },
  { id: 'guerra', nombre: 'Guerra ganada', texto: 'Ganá una guerra.', meta: 1, va: d => d.guerrasG },
  { id: 'tres', nombre: 'Tres de tres', texto: 'Ganá las tres batallas de una guerra.', meta: 1, va: d => d.tres },
  { id: 'larga', nombre: 'Cinco frentes', texto: 'Ganá una guerra de cinco batallas.', meta: 1, va: d => d.largas },
  { id: 'plan', nombre: 'Como en la pizarra', texto: 'Ganá una batalla con plan.', meta: 1, va: d => d.planes },
  { id: 'racha', nombre: 'Viento a favor', texto: 'Ganá tres veces seguidas, en cualquier modo.', meta: 3, va: d => d.rachaM },
  { id: 'cinco', nombre: 'Mano firme', texto: 'Sacá a cinco en una misma partida.', meta: 5, va: d => d.mejor },
  { id: 'cabezas', nombre: 'Buen ojo', texto: 'Acertá diez tiros a la cabeza.', meta: 10, va: d => d.cabezas },
  { id: 'lejos', nombre: 'Tiro largo', texto: 'Sacá a alguien a más de 80 metros.', meta: 1, va: d => uno(d.lejos > 80) },
  { id: 'remo', nombre: 'A puro remo', texto: 'Sacá a alguien con el remo.', meta: 1, va: d => d.armas.remo || 0 },
  { id: 'granada', nombre: 'Dos por una', texto: 'Sacá a dos con la misma granada.', meta: 1, va: d => d.dobles },
  { id: 'ruedas', nombre: 'Al volante', texto: 'Sacá a alguien desde un vehículo.', meta: 1, va: d => d.ruedas },
  { id: 'armas', nombre: 'Caja de herramientas', texto: 'Sacá rivales con ocho armas distintas.', meta: 8, va: d => Object.keys(d.armas).length },
  { id: 'puestos', nombre: 'Bandera propia', texto: 'Tomá diez puestos estando adentro del círculo.', meta: 10, va: d => d.puestos },
  { id: 'orden', nombre: 'Buen mando', texto: 'Hacé que tu grupo tome un puesto con una orden.', meta: 1, va: d => d.ordenes },
  { id: 'climas', nombre: 'Todo tiempo', texto: 'Jugá con los seis climas.', meta: Object.keys(CLIMAS).length, va: d => Object.keys(d.climas).length },
];
const CUENTAS = ['bajas', 'mejor', 'racha', 'rachaM', 'cabezas', 'lejos', 'dobles', 'ruedas', 'puestos', 'ordenes', 'ganadas', 'batallas', 'invicto', 'guerras', 'guerrasG', 'tres', 'largas', 'planes'];

export class Cuaderno {
  constructor(g = null) {
    const d = (this.d = { armas: {}, climas: {}, hechos: {} }), n = v => (Number.isFinite(v) && v > 0 ? v : 0); for (const k of CUENTAS) d[k] = n(g?.[k]); // lo guardado se lee con cuidado: puede venir roto o de otra versión
    for (const k in g?.armas || {}) if ((ARMAS[k] || VEHICULOS[k] || k === 'boya') && n(g.armas[k])) d.armas[k] = n(g.armas[k]); for (const k in g?.climas || {}) if (CLIMAS[k]) d.climas[k] = 1; for (const q of DESAFIOS) if (g?.hechos?.[q.id]) d.hechos[q.id] = 1;
    this.nuevos = []; this.ahora = 0; this.revisa(); this.nuevos = [];
  }
  empieza(clima) { this.ahora = 0; this.nuevos = []; this.boya = null; this.tCab = -1; this.d.climas[clima] = 1; this.revisa(); }
  // Devuelve si algo cambió, para saber cuándo guardar.
  suceso(e, P, yo) {
    const d = this.d; if (!yo) return false; let si = false;
    if (e.t === 'dano' && e.cabeza && e.de === yo && e.a !== yo && this.tCab !== P.t) { this.tCab = P.t; d.cabezas++; si = true; } // un escopetazo a la cabeza cuenta una vez
    if (e.t === 'sale' && e.de === yo && e.a !== yo) {
      si = true; d.bajas++; this.ahora++; d.mejor = Math.max(d.mejor, this.ahora); if (ARMAS[e.id] || VEHICULOS[e.id] || e.id === 'boya') d.armas[e.id] = (d.armas[e.id] || 0) + 1; if (yo.en || VEHICULOS[e.id]) d.ruedas++;
      if (ARMAS[e.id] && !ARMAS[e.id].golpe) d.lejos = Math.max(d.lejos, Math.round(hyp(e.a.x - yo.x, e.a.z - yo.z))); if (e.id === 'boya') { if (this.boya === P.t) d.dobles++; this.boya = P.t; }
    }
    if (e.t === 'puesto' && e.q === 'toma' && e.b === yo.bando && !yo.fuera && !yo.en && hyp(e.p.x - yo.x, e.p.z - yo.z) < RADIO) { d.puestos++; si = true; }
    if (e.t === 'cumple') { d.ordenes++; si = true; } if (si) this.revisa(); return si;
  }
  termina(gane, batalla, relevos = 0) { const d = this.d; if (gane) { d[batalla ? 'batallas' : 'ganadas']++; d.racha++; d.rachaM = Math.max(d.rachaM, d.racha); if (batalla && !relevos) d.invicto++; } else d.racha = 0; this.revisa(); }
  plan() { this.d.planes++; this.revisa(); }
  guerra(gane, todas, larga) { const d = this.d; d.guerras++; if (gane) d.guerrasG++; if (gane && larga) d.largas++; if (todas && !larga) d.tres++; this.revisa(); }
  revisa() { for (const q of DESAFIOS) if (!this.d.hechos[q.id] && q.va(this.d) >= q.meta) { this.d.hechos[q.id] = 1; this.nuevos.push(q); } }
  get hechos() { return DESAFIOS.filter(q => this.d.hechos[q.id]).length; }
  // El arma con más bajas, o null si todavía no hay.
  get arma() { let m = null; for (const k in this.d.armas) if (!m || this.d.armas[k] > this.d.armas[m]) m = k; return m; }
}
