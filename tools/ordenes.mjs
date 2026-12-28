// Prueba las órdenes al grupo en batallas sin pantalla. node tools/ordenes.mjs [semillas]
import { Partida } from '../src/juego/partida.js'; import { hyp, yawTo } from '../src/juego/util.js'; import { CUPO, RADIO } from '../src/juego/bandos.js';
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'ok  ' : 'MAL ', n, x); }, N = +process.argv[2] || 3;
const corre = (P, s, f) => { const E = []; for (let i = 0; i < s * 50; i++) { P.paso(0.02, { x: 0, z: 0, yaw: P.yo.yaw }); P.yo.vida = 100; E.push(...P.eventos); P.eventos.length = 0; f?.(); } return E; };
for (let s = 1; s <= N; s++) {
  // El otro bando queda lejos y quieto: acá importa solo si el grupo obedece.
  const P = new Partida({ seed: s * 211, bandos: { n: 15, mio: s % 2 } }), B = P.batalla, y = P.yo; for (const a of P.gente) if (a.bando !== y.bando) { a.mente.pensar = () => ({ x: 0, z: 0 }); } corre(P, 6);
  const T = `isla ${s * 211}:`; ok(`${T} arrancan tres con vos`, B.grupo.length === 3); B.ordenar('seguir'); ok(`${T} seguime suma hasta ${CUPO}`, B.grupo.length === CUPO, B.grupo.length); ok(`${T} avisa la orden`, P.eventos.some(e => e.t === 'orden' && e.n === CUPO)); P.eventos.length = 0;
  const m = B.puestos[1], h = B.hueco(m.x + 26, m.z, 1.3, 20) || [m.x, m.z]; corre(P, 14); ok(`${T} el grupo está cerca`, B.grupo.every(a => hyp(a.x - y.x, a.z - y.z) < 14), B.grupo.map(a => hyp(a.x - y.x, a.z - y.z).toFixed(0)).join(' '));
  B.ordenar('defender'); const o = { ...B.orden }; ok(`${T} defender acá`, o.q === 'defender' && (o.i >= 0 || hyp(o.x - y.x, o.z - y.z) < 1)); y.x = h[0]; y.z = h[1]; y.y = P.terreno.at(...h); corre(P, 12); ok(`${T} se quedan en el lugar aunque te vayas`, B.grupo.every(a => hyp(a.x - o.x, a.z - o.z) < 16), B.grupo.map(a => hyp(a.x - o.x, a.z - o.z).toFixed(0)).join(' '));
  // Atacar señalando el puesto del otro bando
  const q = B.puestos.find(p => p.de === 1 - y.bando && !p.hundido); if (q) { for (const a of B.grupo) { a.x = h[0] + (a.id % 3); a.z = h[1] + (a.id % 2); a.y = P.terreno.at(a.x, a.z); } B.ordenar('atacar', yawTo(q.x - y.x, q.z - y.z)); ok(`${T} ataca el puesto señalado`, B.orden.i === q.i, `${B.orden.i} / ${q.i}`); let cerca = 0; const E = corre(P, 60, () => { if (B.grupo.some(a => hyp(a.x - q.x, a.z - q.z) < RADIO)) cerca = 1; }); ok(`${T} llegan al puesto`, cerca); ok(`${T} lo toman y se cuenta como orden cumplida`, E.some(e => e.t === 'cumple'), E.filter(e => e.t === 'puesto').map(e => e.q + e.p.i).join(' ')); ok(`${T} después siguen con otro objetivo`, B.orden.q === 'atacar' && B.orden.i !== q.i, B.orden.i); }
  // Defender un lugar que se inunda: vuelven con vos
  B.ordenar('defender'); P.marea.niveles.fill(P.terreno.at(B.orden.x, B.orden.z) + 1); P.marea.nivel = P.terreno.at(B.orden.x, B.orden.z) + 1; const E2 = corre(P, 1); ok(`${T} si se inunda, vuelven con vos`, B.orden.q === 'seguir' && E2.some(e => e.t === 'orden' && e.solo));
  for (const a of P.gente) if (a !== y && a.bando === y.bando) P.sacar(a, null, 'frio'); P.eventos.length = 0; ok(`${T} sin compañeros, avisa`, B.ordenar('seguir') === null && (P.ganador || P.eventos.some(e => e.t === 'orden' && !e.n)));
}
// En el muelle: defender vale desde el primer minuto, y si salís al agua el grupo espera en la costa.
for (const s of [77, 1055]) {
  const P = new Partida({ seed: s, bandos: { n: 15, mio: 0 } }), B = P.batalla, y = P.yo, T = P.terreno; for (const a of P.gente) if (a.bando !== y.bando) a.mente.pensar = () => ({ x: 0, z: 0 }); corre(P, 6);
  const l = P.isla.lugares.find(l => l.id === 'puerto'); let w = null; for (let r = 0; r < 90 && !w; r += 2) for (let k = 0; k < 24 && !w; k++) { const x = l.x + Math.cos(k / 24 * 6.28) * r, z = l.z + Math.sin(k / 24 * 6.28) * r; if (T.at(x, z) < P.marea.nivel - 1.4 && B.hueco(x, z, 1.3, 26)) w = [x, z]; } ok(`isla ${s}: hay agua honda junto al puerto`, !!w); if (!w) continue; const c = B.hueco(...w, 1.3, 26);
  B.grupo.forEach((a, i) => { a.x = c[0] + i * 0.7; a.z = c[1]; a.y = T.at(a.x, a.z); }); const clava = () => { y.x = w[0]; y.z = w[1]; y.y = Math.max(P.marea.nivel, T.at(...w)) + 0.3; y.vy = 0; }; clava(); B.ordenar('defender'); corre(P, 6, clava); ok(`isla ${s}: defender junto al agua no se cancela`, B.orden.q === 'defender'); B.ordenar('seguir'); let lejos = 0, nada = 0; corre(P, 40, () => { clava(); for (const a of B.grupo) { lejos = Math.max(lejos, hyp(a.x - w[0], a.z - w[1])); if (a.nada) nada++; } }); ok(`isla ${s}: esperan en la costa`, lejos < 75, `${lejos.toFixed(0)} m, ${nada} pasos nadando`);
}
console.log(mal ? `${mal} fallas` : 'todo bien'); process.exit(mal ? 1 : 0);
