// Mide armado de la isla, dibujos por cuadro y triángulos en varios puntos. node tools/medir.mjs [calidad]
import { createRequire } from 'node:module'; const pw = createRequire(import.meta.url)('playwright'), q = process.argv[2] || 'alta';
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => console.log('ERROR', e.message));
const t0 = Date.now(); await p.goto(new URL('../dist/index.html', import.meta.url).href + `?prueba&semilla=5&q=${q}`, { waitUntil: 'commit' }); await p.waitForFunction(() => window.__sim?.listo, null, { timeout: 120000 }); console.log('hasta el segundo cuadro', Date.now() - t0, 'ms');
const mide = async n => { await p.waitForTimeout(700); console.log(n.padEnd(12), await p.evaluate(() => { const r = __sim.rend.info; return `dibujos ${r.render.calls} · triángulos ${(r.render.triangles / 1000) | 0} mil · geometrías ${r.memory.geometries}`; })); };
await mide('portada'); const L = await p.evaluate(() => { __sim.empezar(false); return __sim.P.isla.lugares.map(l => [l.id, l.x, l.z]); }); await mide('caída');
for (const [id, x, z] of L.filter((_, i) => i < 4 || i > 12)) { await p.evaluate(([x, z]) => { __sim.caida = { x: x + 6, z: z + 14 }; __sim.empezar(false); __sim.avanzar(9); __sim.yo.vida = 1e6; __sim.mira.yaw = Math.atan2(x, z); }, [x, z]); await mide(id); }
await b.close();
