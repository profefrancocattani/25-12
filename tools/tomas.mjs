// Capturas de control. node tools/tomas.mjs carpeta [ancho alto] nombre=accion ...   (acciones definidas abajo)
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const pw = createRequire(import.meta.url)('playwright');
const [dir, W, H, ...cuales] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const ACC = {
  portada: { sin: 1 }, caida: { f: async p => p.evaluate(() => { __sim.empezar(false); }), t: 2500 },
  pueblo: { f: p => p.evaluate(() => { __sim.caida = { x: 11, z: 14 }; __sim.empezar(false); __sim.avanzar(9); const y = __sim.yo; y.vida = 100; Object.assign(__sim.mira, { yaw: 0.5, pitch: -0.08 }); __sim.P.tomar(y, { k: 'arma', id: 'remachadora', n: 25 }); y.balas.remaches = 60; y.mate = 2; y.chaleco = 70; }), t: 2500 },
  puerto: { f: p => p.evaluate(() => { __sim.caida = { x: 168, z: 144 }; __sim.empezar(false); __sim.avanzar(9); __sim.yo.vida = 100; Object.assign(__sim.mira, { yaw: 1.35, pitch: -0.06 }); }), t: 2500 },
  barco: { f: p => p.evaluate(() => { __sim.caida = { x: -18, z: -197 }; __sim.empezar(false); __sim.avanzar(9); __sim.yo.vida = 100; Object.assign(__sim.mira, { yaw: 0.4, pitch: -0.05 }); }), t: 2500 },
  casa: { f: p => p.evaluate(() => { __sim.caida = { x: 11, z: 14 }; __sim.empezar(false); __sim.avanzar(9); const y = __sim.yo; y.vida = 100; y.x = 15; y.z = -4; y.y = __sim.P.terreno.at(15, -4) + .12; Object.assign(__sim.mira, { yaw: 0.3, pitch: -0.12 }); }), t: 2000 },
  faro: { f: p => p.evaluate(() => { __sim.caida = { x: 130, z: -56 }; __sim.empezar(false); __sim.avanzar(9); __sim.yo.vida = 100; Object.assign(__sim.mira, { yaw: -0.55, pitch: 0.12 }); }), t: 2500 },
  pelea: { f: p => p.evaluate(() => { __sim.caida = { x: 11, z: 14 }; __sim.empezar(false); __sim.avanzar(9); const P = __sim.P, y = __sim.yo; y.vida = 80; y.x = 11; y.z = 16; P.tomar(y, { k: 'arma', id: 'clavadora', n: 32 }); y.balas.clavos = 90; P.gente.slice(1, 4).forEach((b, i) => { b.x = 7 + i * 4; b.z = 6 - i * 2; b.y = P.terreno.at(b.x, b.z) + .1; b.vida = 100; b.fuera = false; b.ranuras[0] = { id: ['remachadora', 'salero', 'arponera'][i], n: 5 }; b.cur = 0; b.yelmo = i === 1; b.chaleco = i ? 50 : 0; }); Object.assign(__sim.mira, { yaw: 0, pitch: -0.05 }); __sim.boton.dispara = true; }), t: 700 },
  cantera: { f: p => vista(p, -66, -14, 0.25, -0.05), t: 2500 }, salina: { f: p => vista(p, 204, 62, -0.25, -0.05), t: 2500 }, astillero: { f: p => vista(p, -150, 162, 0.75, 0), t: 2500 },
  molinos: { f: p => vista(p, 44, 192, -0.35, 0.18), t: 2500 }, secadero: { f: p => vista(p, -176, -20, 0.7, -0.04), t: 2500 }, campamento: { f: p => vista(p, 106, -134, 0, -0.06), t: 2500 },
  opciones: { f: p => p.evaluate(() => document.getElementById('aOpc').click()), t: 800 }, pausa: { f: p => p.evaluate(() => { __sim.empezar(false); __sim.avanzar(20); __sim.yo.mate = 2; __sim.yo.yelmo = 1; __sim.pausar(true); }), t: 800 },
  acomodar: { f: p => p.evaluate(() => { __sim.empezar(false); __sim.avanzar(20); document.getElementById('aAcom').click(); }), t: 1200 },
  agua: { f: p => p.evaluate(() => { __sim.empezar(true); while (__sim.P.marea.fase < 3 && !__sim.P.ganador) __sim.avanzar(1); __sim.sigue = __sim.P.gente.find(a => !a.fuera); }), t: 3500 },
  final: { f: p => p.evaluate(() => { __sim.empezar(true); while (!__sim.P.ganador) __sim.avanzar(1); __sim.sigue = __sim.P.ganador; __sim.P.eventos.push({ t: 'gana', a: __sim.P.ganador }); for (let i = 0; i < 90; i++) __sim.paso(0.05); }), t: 1500 },
  perdiste: { f: p => p.evaluate(() => { __sim.caida = { x: 11, z: 14 }; __sim.empezar(false); __sim.avanzar(9); const P = __sim.P, y = __sim.yo; y.bajas = 3; y.danoHecho = 240; P.danar(y, 500, P.gente[4], 'telegrafo'); for (let i = 0; i < 90; i++) __sim.paso(0.05); }), t: 1500 },
  mapa: { f: p => p.evaluate(() => { __sim.empezar(false); __sim.avanzar(30); document.getElementById('mini').click(); }), t: 1500 },
};
const vista = (p, x, z, yaw, pitch) => p.evaluate(([x, z, yaw, pitch]) => { __sim.caida = { x, z }; __sim.empezar(false); __sim.avanzar(11); const y = __sim.yo; y.vida = 100; y.x = x; y.z = z; y.y = __sim.P.terreno.at(x, z) + 0.1; Object.assign(__sim.mira, { yaw, pitch }); }, [x, z, yaw, pitch]);
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const err = [];
await Promise.all((cuales.length ? cuales : Object.keys(ACC)).map(async c => {
  const tac = c.endsWith('+tactil'), k = c.replace('+tactil', ''), p = await (await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: tac })).newPage(); p.on('pageerror', e => err.push(c + ': ' + e.message)); p.on('console', m => m.type() === 'error' && err.push(c + ': ' + m.text().slice(0, 600)));
  await p.goto('file://' + path.resolve('dist/index.html') + '?prueba&semilla=5&q=media' + (tac ? '&tactil' : ''), { waitUntil: 'commit' }); await p.waitForFunction(() => window.__sim?.listo, null, { timeout: 90000 }); if (ACC[k].f) await ACC[k].f(p); await p.waitForTimeout(ACC[k].t || 1500); await p.screenshot({ path: `${dir}/${c}.png`, timeout: 90000 }); const f = await p.evaluate(() => String(__sim.fallo?.stack || '')); if (f) err.push(c + ': ' + f); await p.context().close();
})); await b.close(); console.log(err.length ? [...new Set(err)].join('\n') : 'sin errores');
