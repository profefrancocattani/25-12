// Prueba la batalla con plan sin pantalla: reparto en grupos, planes sugeridos, que cada grupo cumpla lo suyo y que el plan no cambie una vez empezada.
//   node tools/plan.mjs [cuántas islas] [desde cuál]
import { Partida } from '../src/juego/partida.js'; import { Isla } from '../src/juego/isla.js'; import { hyp } from '../src/juego/util.js'; import { RADIO, trazar } from '../src/juego/bandos.js';
import { TIPOS, TAM, MAXG, PUNTOS, planes, QUE, repartir, filas, tamPara, armar, sugerir, normalizar, recorrido, bajada } from '../src/juego/plan.js'; import { Piloto } from './piloto.mjs';
let mal = 0; const ok = (n, v, x = '') => { if (!v) { mal++; console.log('MAL ', n, x); } else if (process.env.VER) console.log('ok  ', n, x); }, N = +process.argv[2] || 3, S0 = +process.argv[3] || 0;

// 1. El reparto
for (const n of [4, 5, 7, 10, 15, 18, 20, 22, 24, 30, 36, 40, 42]) for (const t of TAM) {
  const tam = tamPara(n, t), R = repartir(n, tam), f = filas(n, tam, 1); ok(`reparto ${n} de a ${t}: suma`, R.reduce((a, b) => a + b, 0) === n, R.join()); ok(`reparto ${n} de a ${t}: hasta ${MAXG} grupos`, R.length <= MAXG && R.length >= 1, R.length); ok(`reparto ${n} de a ${t}: tamaños parejos`, Math.max(...R) - Math.min(...R) <= 1 && Math.min(...R) >= Math.min(n, tam), R.join());
  ok(`reparto ${n} de a ${t}: quien juega va primero y con su grupo`, f.de[0] === Math.min(1, R.length - 1) && f.de.length === n && R.every((c, g) => f.de.filter(x => x === g).length === c) && new Set(f.lugar).size === n);
}
ok('con más gente de la que entra de a tres, van de a cinco', tamPara(30, 3) === 5 && tamPara(24, 3) === 3 && tamPara(20, 7) === 5);
// 1b. Cuánta gente baja en cada batalla
for (const tipo of Object.keys(TIPOS)) for (const n of [10, 15, 20, 30, 40]) for (const tope of [40, 82]) for (const mio of [0, 1]) { if (tope === 40 && n > 20) continue; const A = armar(tipo, n, mio, tope), [a, b] = [A.n[mio], A.n[1 - mio]], k = `${TIPOS[tipo][0]} de ${n}, tope ${tope}:`; ok(`${k} entran todos`, a + b <= Math.max(tope, 2 * n) && a >= 6 && b >= a, `${a} y ${b}`); ok(`${k} sin misión van parejos; con misión el rival lleva más`, tipo ? b > a && b <= a * 1.9 : a === n && b === n, `${a} y ${b}`); ok(`${k} misión y frente`, tipo ? A.mision.tipo === tipo && A.mision.ataca === (tipo === 'defensa' ? 1 - mio : mio) && A.frente.tipo === tipo : !A.mision); if (tipo === 'defensa') ok(`${k} tres puestos y hay que conservar dos`, A.mision.pide === 2 && A.mision.ventaja === mio && A.frente.ventaja === mio); }
ok('defensa: con diez por lado el rival lleva menos ventaja', armar('defensa', 10, 0).n.join() === '10,13' && armar('defensa', 15, 0).n.join() === '15,26' && armar('avance', 10, 1).n.join() === '13,10', armar('defensa', 10, 0).n.join());
ok('una batalla que no es de las del plan sale como encuentro', !armar('mastil', 15, 0).mision && !armar('golpes', 15, 0).mision && !armar('xx', 15, 0).mision);

const libre = P => { for (const a of P.gente) if (a.bando !== P.batalla.mio) { a.mente.pensar = () => ({ x: 0, z: 0 }); a.vida = 1e9; a.y = P.terreno.at(a.x, a.z) + 900; } }; // el otro bando queda colgado en el cielo: acá importa solo si el plan se cumple
const corre = (P, s, f) => { const E = []; for (let i = 0; i < s * 50 && !P.ganador; i++) { P.paso(0.02, P.yo ? { x: 0, z: 0, yaw: P.yo.yaw } : null); if (P.yo) P.yo.vida = 100; for (const e of P.eventos) E.push({ ...e, cuando: P.t }); P.eventos.length = 0; f?.(); } return E; };
const centro = L => [L.reduce((s, a) => s + a.x, 0) / L.length, L.reduce((s, a) => s + a.z, 0) / L.length];

for (let s = S0 + 1; s <= S0 + N; s++) {
  const seed = s * 173 + 5, isla = new Isla(seed), mio = s % 2, T = `isla ${seed}:`, camina = (a, b) => { const r = isla.rutas.buscar(a[0], a[1], b[0], b[1], 0, isla.terreno.at(a[0], a[1])); return !!r && r.llega; };
  // 2. Los planes sugeridos valen para todas las batallas y tamaños
  for (const tipo of Object.keys(TIPOS)) for (const [n0, t] of [[10, 3], [15, 5], [20, 3], [40, 5]]) {
    const A = armar(tipo, n0, mio), n = A.n[mio], tam = tamPara(n, t), F = trazar(isla, seed, { ...A.frente, nivel: 0 });
    for (let v = 0; v < planes(tipo).length; v++) {
      const d = sugerir(F, { b: mio, n, tam, tipo, v, ok: camina }), q = normalizar(d, F, { b: mio, n, tipo }), k = `${T} ${TIPOS[tipo][0]} ${n0} de a ${t}, plan ${planes(tipo)[v]}:`;
      ok(`${k} un grupo por cada tanto`, d.grupos.length === repartir(n, tam).length, d.grupos.length); ok(`${k} queda igual al revisarlo`, JSON.stringify(q.grupos) === JSON.stringify(normalizar(q, F, { b: mio, n, tipo }).grupos));
      ok(`${k} puestos que existen`, d.grupos.every(g => F.puestos[g.puesto] && QUE[g.que])); const R = d.grupos.map(g => recorrido(F, mio, g, isla.rutas, isla.terreno)); ok(`${k} todos los caminos se pueden andar`, R.every(r => r.mal < 0), R.map(r => r.mal).join()); ok(`${k} llegan antes de que suba el agua`, R.every(r => r.t < A.limite * 0.6), R.map(r => r.t.toFixed(0)).join());
      if (!tipo) ok(`${k} hay quien cuida y quien ataca`, d.grupos.length < 3 || (d.grupos.some(g => F.puestos[g.puesto].de === mio) && d.grupos.some(g => F.puestos[g.puesto].de !== mio)));
    }
  }
  // 3. Un plan roto no rompe la batalla
  { const A = armar('', 15, mio), F = trazar(isla, seed, { ...A.frente, nivel: 0 }); for (const d of [null, {}, { tam: 9, mio: 44, grupos: 'x' }, { tam: 3, grupos: [{ puesto: 9, que: 'volar', ritmo: 3, sale: 7, equipo: 'x', ruta: [[1e9, 0], 'a', [NaN, 2], [0, 0], [5, 5], [9, 9], [12, 12], [20, 20]] }] }]) { const q = normalizar(d, F, { b: mio, n: 15, tipo: '' }); ok(`${T} un plan roto se completa`, q.grupos.length === repartir(15, q.tam).length && q.grupos.every(g => F.puestos[g.puesto] && QUE[g.que] && g.ruta.length <= PUNTOS && g.ruta.every(p => Number.isFinite(p[0]) && Number.isFinite(p[1]))) && q.mio >= 0 && q.mio < q.grupos.length, JSON.stringify(q).slice(0, 200)); } }

  // 4. Cada grupo cumple lo suyo: baja en su lugar, espera su hora, pasa por los puntos en orden y hace lo que le toca
  {
    const A = armar('', 15, mio), F = trazar(isla, seed, { ...A.frente, nivel: 0 }), base = F.bases[mio], medio = F.puestos[1], propio = F.puestos.findIndex(p => p.de === mio), lejos = F.puestos.findIndex(p => p.de === 1 - mio);
    const dx = medio.x - base.x, dz = medio.z - base.z, l = hyp(dx, dz), pt = (k, lado) => F.hueco(base.x + dx * k - dz / l * lado, base.z + dz * k + dx / l * lado, 1.3, 14), w1 = pt(0.3, 26), w2 = pt(0.65, -22);
    const plan = { tam: 5, mio: 1, grupos: [{ puesto: 1, que: 'sigue', ritmo: 'fondo', sale: 0, equipo: 'choque', ruta: [w1, w2].filter(Boolean) }, { puesto: propio, que: 'planta', ritmo: 'cuidado', sale: 15, equipo: 'mixto', ruta: [] }, { puesto: lejos, que: 'cubre', ritmo: 'cuidado', sale: 30, equipo: 'tirador', ruta: [] }] };
    const P = new Partida({ seed, isla, bandos: { n: A.n, mio, plan } }), B = P.batalla, pl = B.plan, y = P.yo; libre(P); const de = g => P.gente.filter(a => a.bando === mio && a.pg === g && !a.yo);
    ok(`${T} vos bajás con el grupo elegido`, y.pg === 1 && pl.mio === 1); ok(`${T} cinco por grupo`, [0, 1, 2].every(g => P.gente.filter(a => a.bando === mio && a.pg === g).length === 5)); ok(`${T} sin escolta: tu bando sigue el plan`, P.gente.every(a => !a.escolta) && B.grupo.length === 0);
    ok(`${T} el equipo del grupo`, de(0).every(a => a.clase === 'choque') && de(2).every(a => a.clase === 'tirador') && new Set(de(1).map(a => a.clase)).size > 1, de(1).map(a => a.clase).join());
    ok(`${T} cada grupo baja en su lugar`, pl.G.every(G => de(G.i).every(a => hyp(a.x - G.base.x, a.z - G.base.z) < 30)));
    const visto = pl.G.map(G => G.W.map(() => -1)), enCirculo = [0, 0, 0]; let antes = 0, mov15 = 0, mov30 = 0, suelto = 0, enNave = 0;
    const mira = () => { pl.G.forEach((G, g) => { const L = de(g).filter(a => !a.cayendo); if (!L.length) return; const c = centro(L); if (G.etapa !== 'libre' && L.some(a => a.mente.modo === 'nave' && !a.nada)) enNave++; if (g === 0 && G.etapa === 'camino' && P.t > 7) for (const a of L) suelto = Math.max(suelto, hyp(a.x - c[0], a.z - c[1])); G.W.forEach((w, i) => { if (visto[g][i] < 0 && hyp(c[0] - w[0], c[1] - w[1]) < 11) visto[g][i] = P.t; }); if (L.some(a => hyp(a.x - G.p.x, a.z - G.p.z) < RADIO - 0.5)) enCirculo[g]++; const d = hyp(c[0] - G.base.x, c[1] - G.base.z); if (g === 1 && P.t > 8 && P.t < 14) mov15 = Math.max(mov15, d); if (g === 2 && P.t > 8 && P.t < 29) mov30 = Math.max(mov30, d); }); };
    ok(`${T} mandar una orden no cambia nada`, B.ordenar('atacar', 0) === null && B.ordenar('seguir') === null && B.orden.q === 'seguir' && P.gente.every(a => !a.escolta)); plan.grupos[0].puesto = lejos; plan.grupos[0].ruta.length = 0; plan.mio = 0; // tocar el plan original después de empezar tampoco
    const E = corre(P, 75, mira), ev = (q, g) => E.find(e => e.t === 'plan' && e.q === q && e.g === g);
    ok(`${T} el plan quedó como estaba al empezar`, pl.G[0].p.i === 1 && pl.G[0].W.length === plan.grupos.length && pl.mio === 1, `${pl.G[0].p.i} ${pl.G[0].W.length}`);
    ok(`${T} a fondo, el grupo va junto: no se abre a juntar cosas`, suelto < 20, suelto.toFixed(0)); ok(`${T} con plan no se van a buscar un vehículo`, !enNave, enNave);
    ok(`${T} el grupo que sale a los 15 espera cerca de la base`, mov15 < 17, mov15.toFixed(0)); ok(`${T} el que sale a los 30 también`, mov30 < 17, mov30.toFixed(0)); ok(`${T} avisa cuando salen`, Math.abs((ev('sale', 1)?.cuando || 0) - 15) < 0.6 && Math.abs((ev('sale', 2)?.cuando || 0) - 30) < 0.6);
    ok(`${T} pasa por los puntos en orden`, visto[0].every(t => t > 0) && visto[0].every((t, i) => !i || t >= visto[0][i - 1]), visto[0].map(t => t.toFixed(0)).join(' ')); ok(`${T} los tres grupos llegan`, pl.G.every(G => G.llego > 0), pl.G.map(G => G.llego.toFixed(0)).join(' '));
    ok(`${T} tomar y seguir: toma el puesto y queda libre`, medio && B.puestos[1].de === mio && pl.G[0].etapa === 'libre' && !!ev('libre', 0), `${B.puestos[1].de} ${pl.G[0].etapa}`);
    ok(`${T} plantarse: el grupo queda adentro del círculo`, pl.G[1].etapa === 'puesto' && de(1).filter(a => hyp(a.x - pl.G[1].p.x, a.z - pl.G[1].p.z) < RADIO + 1).length >= 3, de(1).map(a => hyp(a.x - pl.G[1].p.x, a.z - pl.G[1].p.z).toFixed(0)).join(' '));
    { const w = pl.G[2].W[pl.G[2].W.length - 1]; ok(`${T} cubrir: se queda en su punto, sin entrar al círculo`, pl.G[2].etapa === 'puesto' && !enCirculo[2] && de(2).every(a => hyp(a.x - w[0], a.z - w[1]) < 10) && hyp(w[0] - pl.G[2].p.x, w[1] - pl.G[2].p.z) > RADIO + 4, de(2).map(a => hyp(a.x - w[0], a.z - w[1]).toFixed(0)).join(' ')); }
    ok(`${T} la guía te lleva a tu puesto`, (() => { const q = pl.guia(y); return q && q.i === pl.G[1].p.i; })()); ok(`${T} el renglón del tablero`, /Grupo 2/.test(pl.linea(y).g) && pl.linea(y).t.length <= 13, pl.linea(y).t);
    // Te sacan: seguís con alguien de tu mismo grupo y el plan sigue
    { for (const a of P.gente) if (a.bando === mio && !a.yo) a.vida = 100; P.sacar(y, null, 'frio'); const n = B.relevo(); ok(`${T} el relevo sale de tu grupo`, !!n && n.pg === 1 && P.yo === n && P.gente.every(a => !a.escolta), n?.pg); ok(`${T} el relevo conserva su parte del plan`, !!pl.linea(P.yo) && pl.guia(P.yo)?.i === pl.G[1].p.i); }
    // Sube el agua: el plan termina y cada uno sigue por su cuenta
    { P.marea.t = P.marea.espera[0] - 0.5; const E2 = corre(P, 2); ok(`${T} cuando sube el agua, el plan termina`, E2.some(e => e.t === 'plan' && e.q === 'fin') && pl.G.every(G => G.etapa === 'libre') && pl.objetivo({ a: de(1)[0] || de(0)[0] }) === undefined); }
  }
  // 5. Un asalto: el grupo que apunta al segundo puesto espera cerca hasta que caiga el primero
  {
    const A = armar('avance', 15, mio), plan = { tam: 5, mio: 0, grupos: [{ puesto: 0, que: 'sigue', ritmo: 'cuidado', sale: 0, equipo: 'mixto', ruta: [] }, { puesto: 0, que: 'sigue', ritmo: 'cuidado', sale: 0, equipo: 'mixto', ruta: [] }, { puesto: 1, que: 'planta', ritmo: 'cuidado', sale: 0, equipo: 'mixto', ruta: [] }] };
    const P = new Partida({ seed, isla, bandos: { n: A.n, mio, mision: A.mision, frente: A.frente, plan } }), B = P.batalla, pl = B.plan, G = pl.G[2], de = g => P.gente.filter(a => a.bando === mio && a.pg === g && !a.yo); libre(P); let adentro = 1e9, t1 = -1; const E = corre(P, 80, () => { const L = de(2).filter(a => !a.cayendo); if (B.mision.paso_ < 1 && L.length) { const c = centro(L); adentro = Math.min(adentro, hyp(c[0] - G.p.x, c[1] - G.p.z)); } if (B.mision.paso_ >= 1 && t1 < 0) t1 = P.t; }); // alguno puede cruzar el círculo a buscar un arma; el grupo, no
    ok(`${T} asalto: el primer puesto cae`, t1 > 0, B.mision.paso_); ok(`${T} asalto: el grupo del segundo puesto espera afuera hasta que cae el primero`, adentro > RADIO + 3, adentro.toFixed(1)); ok(`${T} asalto: los que tomaron el primero quedan libres`, pl.G[0].etapa === 'libre' && pl.G[1].etapa === 'libre'); ok(`${T} asalto: después va por el segundo`, P.ganador || B.mision.paso_ >= 2 || de(2).some(a => hyp(a.x - G.p.x, a.z - G.p.z) < RADIO + 2), B.mision.paso_);
  }
  // 5b. La defensa con plan: tres puestos, y cuando sube el agua hay que tener dos
  for (const q of [0, 1, 2, 3]) {
    const A = armar('defensa', 15, mio), F = trazar(isla, seed, { ...A.frente, nivel: 0 }), P = new Partida({ seed, isla, bandos: { n: A.n, mio, mision: A.mision, frente: A.frente, plan: sugerir(F, { b: mio, n: A.n[mio], tam: 5, tipo: 'defensa' }) } }), B = P.batalla; for (const a of P.gente) { if (a.mente) a.mente.pensar = () => ({ x: 0, z: 0 }); a.vida = 1e9; a.y = P.terreno.at(a.x, a.z) + 900; }
    ok(`${T} defensa: tres puestos, todos tuyos al empezar`, B.puestos.length === 3 && B.puestos.every(p => p.de === mio)); ok(`${T} defensa: cada grupo baja sobre su puesto`, B.plan.G.every(G => hyp(G.base.x - G.p.x, G.base.z - G.p.z) < 1)); B.puestos.forEach((p, i) => { p.de = i < q ? mio : 1 - mio; p.k = 1; }); P.marea.t = P.marea.espera[0] - 0.5; corre(P, 2);
    ok(`${T} defensa: con ${q} puestos al subir el agua ${q >= 2 ? 'ganás' : 'perdés'}`, !!P.ganador && B.gana === (q >= 2 ? mio : 1 - mio) && B.como === (q ? 'marea' : 'mision'), `${B.gana} ${B.como}`); if (q === 1) ok(`${T} defensa: el cierre dice cuántos hacían falta`, /hacían falta 2/.test(B.mision.cierre(['Faroleros', 'Estibadores'], s => s)), B.mision.cierre(['Faroleros', 'Estibadores'], s => s));
  }
  // 6. Batallas completas con el plan sugerido: terminan, y con las mismas cosas dan lo mismo
  for (const [i, tipo] of Object.keys(TIPOS).entries()) {
    const A = armar(tipo, 15, mio), F = trazar(isla, seed, { ...A.frente, nivel: 0 }), n = A.n[mio], v = (s + i) % 3, hacer = (isla = new Isla(seed)) => { const P = new Partida({ seed, isla, bandos: { n: A.n, mio, mision: A.mision, frente: A.frente, plan: sugerir(F, { b: mio, n, tam: [5, 3][(s + i) % 2], tipo, v, ok: camina }) } }), pil = new Piloto(P, 1); while (!P.ganador && P.t < 420) { P.paso(0.02, pil.paso(0.02)); P.eventos.length = 0; } return P; };
    const repite = i === s % 3, P = repite ? hacer() : hacer(isla), B = P.batalla, k = `${T} ${TIPOS[tipo][0]} completa:`; /* la isla guarda cosas de una batalla a otra: para comparar, cada vez una nueva */ ok(`${k} termina con un bando ganador`, !!P.ganador && B.gana >= 0, P.t.toFixed(0)); ok(`${k} dentro del tiempo`, P.t < (tipo ? A.limite + 2 : 400), P.t.toFixed(0)); ok(`${k} el plan se cumplió en parte`, B.plan.resumen().some(r => r.llego >= 0));
    if (repite) { const Q = hacer(); ok(`${k} repetida da lo mismo`, Q.t === P.t && Q.batalla.gana === B.gana && Q.batalla.vivos(0) === B.vivos(0) && Q.batalla.vivos(1) === B.vivos(1), `${P.t.toFixed(2)} / ${Q.t.toFixed(2)}`); }
    if (process.env.VER) console.log(`     ${k} gana ${B.gana === mio ? 'tu bando' : 'el otro'} por ${B.como} a los ${P.t.toFixed(0)} s, ${B.vivos(mio)} a ${B.vivos(1 - mio)}`);
  }
}
// 7. Sin plan, todo sigue como antes
{ const P = new Partida({ seed: 211, bandos: { n: 15, mio: 0 } }); ok('sin plan, la batalla no tiene plan y el grupo de siempre', !P.batalla.plan && P.batalla.grupo.length === 3 && P.gente.every(a => a.pg === undefined)); }
console.log(mal ? `${mal} fallas` : 'todo bien'); process.exit(mal ? 1 : 0);
