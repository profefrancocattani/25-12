// Corre partidas enteras sin pantalla y verifica que siempre quede un solo ganador.
//   node tools/sim.mjs [cantidad] [rivales] [dificultad]
import { Partida } from '../src/juego/partida.js';
const n = +process.argv[2] || 10, riv = +process.argv[3] || 19, dif = process.argv[4] || 'marejada', dur = [], causas = {}, bajasT = Array(9).fill(0); let mal = 0, ms = 0, peor = 0, pasos = 0, trab = 0;
for (let s = 1; s <= n; s++) {
  const P = new Partida({ seed: s * 101, rivales: riv, dificultad: dif, mirar: true }), dt = 1 / 50, puestos = new Set();
  while (!P.ganador && P.t < 900) {
    const t0 = performance.now(); P.paso(dt); const d = performance.now() - t0; ms += d; pasos++; if (d > peor) peor = d;
    for (const e of P.eventos) if (e.t === 'sale') { causas[e.id] = (causas[e.id] || 0) + 1; bajasT[Math.min(8, Math.floor(P.t / 45))]++; if (puestos.has(e.puesto)) mal++; puestos.add(e.puesto); }
    P.eventos.length = 0; for (const a of P.gente) if (!Number.isFinite(a.x + a.y + a.z + a.vida)) throw new Error('posición rota: ' + a.nombre);
  }
  if (!P.ganador || P.vivos !== 1) { mal++; console.log('semilla', s * 101, 'sin ganador', P.vivos); } dur.push(P.t); for (const a of P.gente) if (!a.ranuras[0] && !a.ranuras[1] && a.puesto < P.total * 0.6) trab++;
}
dur.sort((a, b) => a - b); console.log(`${n} partidas de ${riv + 1} · mal: ${mal} · duración ${dur[0].toFixed(0)} / ${dur[n >> 1].toFixed(0)} / ${dur[n - 1].toFixed(0)} s · paso medio ${(ms / pasos).toFixed(2)} ms, peor ${peor.toFixed(1)} ms · desarmados entre los mejores: ${trab}`);
console.log('eliminaciones por causa', causas); console.log('eliminaciones cada 45 s', bajasT.map(b => (b / n).toFixed(1)).join('  ')); process.exit(mal ? 1 : 0);
