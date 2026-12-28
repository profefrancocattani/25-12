// Corre batallas de dos bandos sin pantalla y verifica las reglas.
//   node tools/bandos.mjs [cantidad] [por bando] [todos]
import { Partida } from '../src/juego/partida.js';
import { hyp } from '../src/juego/util.js';
const n = +process.argv[2] || 6, N = +process.argv[3] || 20, todos = process.argv[4] === 'todos', dur = [], gana = [0, 0], falla = []; let ms = 0, pasos = 0, peor = 0, tomas = 0, relevos = 0, causas = {}, prim = [];
for (let s = 1; s <= n; s++) {
  const con = s % 2 === 0, P = new Partida({ seed: s * 131, dificultad: 'marejada', mirar: !con, bandos: { n: N, mio: s % 3 ? 0 : 1, todos } }), B = P.batalla, di = (m) => falla.push(`semilla ${s * 131}: ${m}`); let t0 = 0, dist = hyp(B.bases[0].x - B.bases[1].x, B.bases[0].z - B.bases[1].z), espera = 0;
  if (P.gente.length !== N * 2 || B.vivos(0) !== N || B.vivos(1) !== N) di('los bandos no arrancan parejos'); if (P.gente.some(a => !a.ranuras[0])) di('alguien baja sin arma'); if (new Set(P.gente.map(a => a.nombre)).size !== N * 2) di('nombres repetidos'); if (P.gente.some((a, i) => P.gente.some((c, j) => j > i && hyp(a.x - c.x, a.z - c.z) < 2))) di('bajan encimados');
  while (!P.ganador && P.t < 900) {
    const q = performance.now(); P.paso(0.02); const d = performance.now() - q; ms += d; pasos++; if (d > peor) peor = d;
    for (const e of P.eventos) { if (e.t === 'sale') { t0 ||= P.t; causas[e.id] = (causas[e.id] || 0) + 1; if (e.de && e.de !== e.a && e.de.bando === e.a.bando) di('baja entre compañeros'); } if (e.t === 'dano' && e.de && e.de !== e.a && e.de.bando === e.a.bando) di('daño entre compañeros'); if (e.t === 'puesto' && e.q === 'toma') tomas++; } P.eventos.length = 0;
    if (con && P.yo.fuera && !P.ganador) { espera += 0.02; if (espera > 2) { espera = 0; const y = P.yo, b = B.relevo(); if (!b || b.fuera || b.bando !== y.bando || y.yo || !b.yo) di('relevo mal hecho'); else relevos++; } }
    for (const a of P.gente) if (!Number.isFinite(a.x + a.y + a.z + a.vida)) throw new Error('posición rota: ' + a.nombre);
  }
  const v = [B.vivos(0), B.vivos(1)]; if (!P.ganador) di(`sin ganador (${v})`); else { if (v[1 - B.gana] > B.umbral[1 - B.gana] || v[B.gana] <= B.umbral[B.gana]) di(`terminó mal: ${v}, umbral ${B.umbral}`); if (P.ganador.bando !== B.gana) di('el destacado no es del bando que ganó'); gana[B.gana]++; } dur.push(P.t); prim.push(t0); console.log(`  ${s * 131} · ${B.bases.map(b => b.nombre).join(' / ')} · frente ${B.puestos[1].nombre} · ${dist.toFixed(0)} m · quedan ${v.join(' a ')} · primera baja ${t0.toFixed(0)} s · ${P.t.toFixed(0)} s`);
}
dur.sort((a, b) => a - b); console.log(`${n} batallas de ${N} contra ${N} · fallas: ${falla.length} · duración ${dur[0].toFixed(0)} / ${dur[n >> 1].toFixed(0)} / ${dur[n - 1].toFixed(0)} s · ganaron ${gana.join(' a ')} · puestos tomados por batalla ${(tomas / n).toFixed(1)} · relevos ${relevos} · paso ${(ms / pasos).toFixed(2)} ms, peor ${peor.toFixed(1)} ms`, causas); falla.slice(0, 12).forEach(f => console.log('  ✗', f)); process.exit(falla.length ? 1 : 0);
