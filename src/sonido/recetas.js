// Qué receta hace cada sonido del banco. Lo usan el juego y el obrero.
import { ARMAS } from '../juego/datos.js';
import { mitad } from './sintesis.js';
import * as A from './armeria.js';
import * as W from './mundo.js';
export const HAZ = {
  tiro: (id, i) => A.tiro(id, +i), lejos: (k, i) => A.lejos(+k, +i), cola: l => A.cola(l).map(mitad), sacar: id => W.sacar(id), agarrar: id => W.agarrar(id), recargar: id => W.recargar(id, ARMAS[id].recarga), cerrojo: id => W.cerrojo(id), clic: () => W.clic(), apuntar: k => W.apuntar(+k),
  vaina: (k, d, i) => W.vaina(+k, +d, +i), latigazo: i => W.latigazo(+i), zumbido: i => W.zumbido(+i), rebote: i => W.rebote(+i), impacto: (q, i) => W.impacto(q, +i), paso: (q, i) => W.paso(q, +i), explosion: i => W.explosion(+i), cohete: () => W.cohete(), motor: k => W.motor(k),
  mar: () => [0, 1].map(c => W.mar(c)), lluvia: k => [0, 1].map(c => mitad(W.lluvia(c, +k))), trueno: i => W.trueno(+i), sirena: () => W.sirena(),
}, MEDIO = new Set(['cola', 'mar', 'lluvia', 'trueno', 'sirena']), VARIAS = { tiro: 3, lejos: 3, impacto: 3, paso: 4, vaina: 2, latigazo: 3, zumbido: 2, rebote: 3, explosion: 2, trueno: 2 };
