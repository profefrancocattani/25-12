// Juega guerras enteras sin pantalla, con un jugador automático de distinta puntería, y revisa las reglas entre batalla y batalla.
//   node tools/guerra.mjs [guerras por nivel] [máximo por bando] [nivel] [desde qué semilla] [cinco]
import { Partida } from '../src/juego/partida.js'; import { nuevaGuerra, plan, anotar, puntos, ganador, valida, cambios, largo } from '../src/juego/guerra.js'; import { Piloto } from './piloto.mjs';
const N = +process.argv[2] || 2, max = +process.argv[3] || 20, solo = process.argv[4], S0 = +process.argv[5] || 0, larga = process.argv[6] === 'cinco', por = {}; let mal = 0; const di = t => { mal++; console.log('MAL ', t); };
for (const [quien, maña, dif] of [['flojo', 2.6, 'calma'], ['medio', 1.2, 'marejada'], ['bueno', 0.45, 'marejada'], ['duro', 0.45, 'temporal']]) {
  if (solo && solo !== quien) continue; const tras = { G: [0, 0], P: [0, 0] }; let ant = null;
  let gano = 0, bat = 0, tot = 0; for (let s = S0 + 1; s <= S0 + N; s++) {
    let g = nuevaGuerra({ semilla: s * 317 + quien.length * 11, bando: s % 2, dificultad: dif, max, larga }), isla = null; const linea = [];
    while (g.nivel < largo(g)) {
      const p = plan(g), P = new Partida({ seed: g.semilla, isla, clima: p.clima, modo: p.modo, bandos: { n: p.n, mio: g.bando, todos: p.todos, equipo: 'asalto', desde: p.desde, medio: p.medio, vet: p.vet, pega: p.pega, frente: p.frente, mision: p.mision } }); isla = P.isla; const B = P.batalla, pil = new Piloto(P, maña);
      if (p.n[0] < 4 || p.n[1] < 4 || p.n[0] + p.n[1] > max * 2 + 4) di(`${s}: tamaños ${p.n}`); if (new Set(P.gente.map(a => a.nombre)).size !== P.gente.length) di(`${s}: nombres repetidos`); if (P.gente.length !== p.n[0] + p.n[1]) di(`${s}: gente ${P.gente.length}`); if (P.gente.some(a => P.terreno.at(a.x, a.z) < P.marea.nivel)) di(`${s}: alguien arranca en el agua`); if (B.puestos.some(q => P.terreno.at(q.x, q.z) < P.marea.nivel + 0.3)) di(`${s}: un puesto arranca hundido`);
      let baj = 0; while (!P.ganador && P.t < 900) { P.paso(0.02, pil.paso(0.02) || undefined); for (const e of P.eventos) if (e.t === 'sale' && e.de && e.de === pil.yo) baj++; P.eventos.length = 0; }
      if (!P.ganador) { di(`${s}.${p.i}: sin final`); break; } const v = [B.vivos(0), B.vivos(1)], r = { gana: B.gana, vivos: v, n: p.n, bajas: baj, relevos: B.relevos, t: P.t, vet: B.grupo.map(a => a.nombre), medio: B.medio }; { const q = (por[p.nombre] ||= [0, 0, 0, {}]); q[1]++; q[2] += P.t; if (B.gana === g.bando) q[0]++; q[3][B.como] = (q[3][B.como] || 0) + 1; } const f0 = g.fuerza; g = anotar(g, r); if (!valida(JSON.parse(JSON.stringify(g)))) di('no se puede guardar'); bat++; if (B.gana === g.bando) tot++; if (g.nivel > 1) { tras[ant][1]++; if (B.gana === g.bando) tras[ant][0]++; } ant = B.gana === g.bando ? 'G' : 'P';
      linea.push(`${p.n[g.bando]}v${p.n[1 - g.bando]} ${B.gana === g.bando ? 'G' : 'P'} ${v[g.bando]}-${v[1 - g.bando]} b${baj} r${B.relevos} ${P.t.toFixed(0)}s f${f0.toFixed(2)}→${g.fuerza.toFixed(2)} dif${g.dif}`); if (g.nivel < largo(g) && !cambios(g).length) di('sin texto de cambios');
    }
    const w = ganador(g); if (w < 0) di('sin ganador de la guerra'); if (w === g.bando) gano++; console.log(`${quien} ${s}: ${linea.join(' | ')} → ${puntos(g).join('-')} ${w === g.bando ? 'GANA' : 'pierde'}`);
  }
  console.log(`== ${quien}: ${gano} de ${N} guerras, ${tot} de ${bat} batallas; después de ganar gana ${tras.G.join('/')}, después de perder ${tras.P.join('/')}`);
}
for (const k in por) console.log(`${k}: gana ${por[k][0]} de ${por[k][1]}, ${(por[k][2] / por[k][1]).toFixed(0)} s, ${JSON.stringify(por[k][3])}`); console.log(mal ? `${mal} fallas` : 'todo bien'); process.exit(mal ? 1 : 0);
