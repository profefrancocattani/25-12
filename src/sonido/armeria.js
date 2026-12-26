// Los disparos, capa por capa. Todo sale de estas recetas: sin grabaciones.
import { azar, vacio, suma, ruido, filtro, decae, por, satura, boca, barrido, modos, ajusta, cierra } from './sintesis.js';
// T: duración del golpe de presión (ms). chas: chasquido agudo [corte, caída ms, nivel]. aire: soplido [corte inicial, final, cuánto tarda en cerrarse ms, caída ms, nivel, saturación].
// gol: golpe grave [desde, hasta, giro ms, caída ms, nivel]. tim: timbre propio [frecuencia, ancho, nivel]. mec: cerrojo [ms, frecuencia, nivel]. dur: segundos.
export const TIROS = {
  g18c: { T: 0.42, chas: [3900, 4, 1], aire: [8200, 1150, 9, 21, 1, 2.8], gol: [250, 118, 12, 26, 0.5], tim: [1250, 1.8, 0.75], hueco: 3, mec: [[15, 2700, 0.2], [55, 2100, 0.26]], tam: 0, dur: 0.24 },
  deagle: { T: 0.8, chas: [2400, 9, 0.95], aire: [5200, 330, 30, 76, 1.2, 6], gol: [186, 56, 28, 90, 1.05], tim: [470, 1.2, 0.7], hueco: 2.6, mec: [[34, 1450, 0.24], [96, 1000, 0.3]], tam: 1, dur: 0.5 },
  mp5: { T: 0.4, chas: [3000, 3, 0.5], aire: [4700, 820, 8, 19, 1, 2.2], gol: [196, 112, 11, 25, 0.5], tim: [940, 2.8, 0.85], mec: [[27, 1650, 0.34], [75, 1200, 0.38]], tam: 0, dur: 0.24 },
  thompson: { T: 0.72, chas: [1900, 5, 0.42], aire: [3300, 440, 15, 37, 1.1, 3.4], gol: [156, 70, 19, 50, 1], tim: [500, 2, 0.75], mec: [[30, 900, 0.42], [82, 640, 0.48]], tam: 0, dur: 0.34 },
  saiga: { T: 1.1, chas: [1700, 10, 0.75], aire: [4900, 240, 46, 104, 1.3, 6.4], gol: [134, 42, 36, 130, 1.2], tim: [330, 1.1, 0.74], hueco: 4, mec: [[52, 1100, 0.26], [122, 820, 0.32]], tam: 2, dur: 0.68 },
  aa12: { T: 1, chas: [1500, 6, 0.5], aire: [3400, 290, 27, 56, 1.2, 4.6], gol: [120, 52, 24, 70, 1.1], tim: [300, 1.7, 0.8], mec: [[66, 560, 0.5], [165, 440, 0.56]], tam: 1, dur: 0.46 },
  ak47: { T: 0.76, chas: [2300, 7, 0.95], aire: [5400, 440, 23, 54, 1.25, 5.8], gol: [166, 59, 23, 70, 1.05], tim: [640, 1.6, 0.95], hueco: 3.4, mec: [[30, 1300, 0.36], [90, 880, 0.4]], tam: 1, dur: 0.44 },
  m4a1: { T: 0.56, chas: [3700, 6, 1.05], aire: [8300, 820, 15, 37, 1.1, 4.4], gol: [216, 82, 16, 42, 0.7], tim: [1700, 2.2, 0.62], mec: [[28, 2150, 0.22], [80, 1550, 0.26]], tam: 1, dur: 0.36 },
  ar15: { T: 0.5, chas: [4600, 7, 1.2], aire: [10200, 1150, 12, 27, 1, 3.4], gol: [262, 104, 12, 30, 0.5], tim: [2700, 2.6, 0.85], hueco: 0.3, mec: [[24, 2900, 0.2], [62, 2050, 0.22]], tam: 1, dur: 0.32 },
  m14: { T: 0.9, chas: [3100, 10, 1.1], aire: [8600, 520, 25, 60, 1.05, 4], gol: [200, 62, 24, 76, 0.8], tim: [1500, 1.4, 0.6], hueco: 0.36, mec: [[36, 1750, 0.28], [96, 1250, 0.32]], tam: 1, dur: 0.52 },
  svd: { T: 0.95, chas: [2900, 15, 1.2], aire: [5900, 290, 42, 98, 1.2, 5.6], gol: [160, 47, 33, 116, 1.1], tim: [900, 1.2, 0.66], hueco: 0.4, mec: [[42, 1150, 0.28], [112, 800, 0.32]], tam: 2, dur: 0.72 },
  awm: { T: 1.2, chas: [2900, 17, 1.25], aire: [8000, 210, 58, 140, 1.25, 6.6], gol: [146, 40, 42, 160, 1.2], tim: [470, 1.1, 0.5], mec: [], tam: 2, dur: 0.95 },
  barrett: { T: 1.7, chas: [1500, 19, 1.05], aire: [4700, 135, 84, 205, 1.45, 8.4], gol: [110, 30, 58, 250, 1.5], tim: [270, 1, 0.66], mec: [[104, 600, 0.34], [222, 440, 0.42]], tam: 2, dur: 1.25 },
  m249: { T: 0.6, chas: [2900, 5, 0.85], aire: [6200, 600, 15, 36, 1.2, 5], gol: [178, 72, 16, 46, 0.95], tim: [860, 2.1, 0.95], hueco: 2.8, mec: [[25, 980, 0.46], [72, 720, 0.5]], tam: 1, dur: 0.36 },
};
const ms = v => v / 1000;
// Una pieza de metal que golpea: chasquido de contacto y un puñado de modos que se apagan rápido.
export function metal(R, f, dur = 0.09, roce = 1) { const x = vacio(dur * 1.7), k = 1 + (R() - 0.5) * 0.06, l = [1, 1.51, 2.32, 2.76, 3.9, 5.4].map((m, i) => [f * m * k * (1 + (R() - 0.5) * 0.02), dur / (2.2 + i * 1.1), 0.5 / (1 + i * 0.7)]); suma(x, modos(dur * 1.6, l, R)); const c = filtro(ruido(0.018, R), 'banda', Math.min(9500, f * 3.2), 0.9); return suma(x, decae(c, 0.0004, 0.0035), 2.4 * roce); }
export function tiro(id, i = 0) {
  const q = TIROS[id], R = azar(7001 + i * 977 + id.length * 131 + id.charCodeAt(0) * 17 + id.charCodeAt(1)), v = a => 1 + (R() - 0.5) * a, x = vacio(q.dur);
  const [hp, hc, hg] = q.chas, [a0, a1, at, ac, ag, ak] = q.aire, [g0, g1, gt, gc, gg] = q.gol, [tf, tq, tg] = q.tim;
  // 1. Frente de presión, estirado unas veces para que se oiga en parlantes chicos
  suma(x, boca(ms(q.T) * v(0.12), 1.05), 1.5);
  // 2. Chasquido
  suma(x, decae(filtro(ruido(ms(hc) * 7, R), 'alta', hp * v(0.1), 0.6), 0.0002, ms(hc) * v(0.2)), hg);
  // 3. Aire: ruido que se va cerrando y satura
  const fc = t => a1 + (a0 * v(0) - a1) * Math.exp(-t / ms(at)); let y = decae(filtro(filtro(ruido(q.dur, R), 'baja', fc, 0.8), 'alta', g1 * 1.6, 0.6), 0.0006, ms(ac) * v(0.12)); y = satura(por(y, () => 2.1), ak * 0.55); suma(x, y, ag * 0.72);
  // 4. Timbre: lo que distingue un modelo de otro
  suma(x, decae(filtro(ruido(q.dur, R), 'banda', tf * v(0.05), tq), 0.0008, ms(ac) * 0.8), tg * 1.9);
  // 5. Golpe grave, con armónicos para que el celular lo insinúe
  suma(x, satura(decae(barrido(q.dur, g0 * v(0.06), g1, ms(gt)), 0.0008, ms(gc) * 0.34 * v(0.1)), 2.2), gg * 0.7);
  suma(x, satura(por(decae(filtro(filtro(ruido(q.dur, R), 'baja', t => g1 * 2 + g0 * 1.6 * Math.exp(-t / ms(gt)), 0.9), 'alta', g1 * 0.7, 0.8), 0.0015, ms(gc) * 0.72 * v(0.12)), () => 5), 1.5), gg * 0.62);
  // Cuerpo entre 180 y 500 Hz con saturación despareja: es lo que un celular sí reproduce del golpe
  const c = decae(barrido(q.dur, 290 + g1 * 1.6, 120 + g1 * 0.9, ms(gt) * 1.4), 0.0006, ms(gc) * 0.4); for (let k = 0; k < c.length; k++) c[k] = Math.tanh(c[k] * 4 + 0.9) - 0.7163; suma(x, c, gg * 0.42);
  // 6. Rebote en el suelo: el mismo golpe, más opaco, siete milisegundos después
  const s = filtro(Float32Array.from(x), 'baja', 2400, 0.7); suma(x, s, 0.26, ms(7.2 * v(0.16)));
  // Acento propio: realza la zona del timbre y hunde la de al lado
  filtro(x, 'pico', tf, 0.9, 7); filtro(x, 'pico', tf * (q.hueco || 2.3), 1.1, -6);
  por(x, t => 1 + 0.7 * Math.exp(-t / 0.007)); satura(ajusta(x, 1), 1.7); // el arranque manda
  // 7. Mecánica: se oye detrás del golpe
  for (const [t, f, g] of q.mec) { const p = vacio(0.1); suma(p, metal(R, f * v(0.06), 0.05), 1); suma(p, decae(filtro(ruido(0.05, R), 'banda', f * 1.8, 0.9), 0.001, 0.009), 1.6); suma(x, ajusta(p, 1), g * 0.62, ms(t * v(0.08))); }
  return ajusta(cierra(x), 0.94);
}
// Lejos llega sin agudos, con el frente redondeado y algo desparramado.
export function lejos(tam, i = 0) { const R = azar(4100 + tam * 97 + i * 31), g = [150, 108, 74][tam], d = [0.07, 0.12, 0.22][tam], x = vacio(d * 6 + 0.1); for (let k = 0; k < 5; k++) { const t = k * 0.011 * (0.6 + R()), b = decae(filtro(ruido(d * 4, R), 'baja', u => 260 + (1500 - tam * 260) * Math.exp(-u / 0.03), 0.7), 0.003 + k * 0.003, d * (0.5 + k * 0.2)); suma(x, b, 0.9 / (1 + k), t); } suma(x, decae(barrido(d * 4, g * 1.8, g, 0.03), 0.004, d * 0.22), 0.5); suma(x, decae(filtro(ruido(d * 6, R), 'baja', g * 2.4, 0.8), 0.006, d * 0.8), 2.4); return ajusta(cierra(satura(x, 1.4), 30), 0.9); }
// Colas por lugar. Estéreo: dos canales con ruido distinto y ecos repartidos. ecos: [segundos, nivel, desparramo].
export const LUGARES = {
  campo: { seg: 2.2, cola: 0.16, f: [2600, 260, 0.5], d: 0.42, ecos: [[0.19, 0.42, 0.028], [0.36, 0.4, 0.045], [0.6, 0.34, 0.06], [0.93, 0.24, 0.08], [1.33, 0.15, 0.1]] },
  bosque: { seg: 1.7, cola: 0.24, f: [2100, 330, 0.42], d: 0.85, ecos: [[0.045, 0.4, 0.02], [0.095, 0.42, 0.03], [0.17, 0.38, 0.045], [0.3, 0.3, 0.06], [0.52, 0.2, 0.08]] },
  pueblo: { seg: 1.5, cola: 0.19, f: [4200, 420, 0.34], d: 0.6, ecos: [[0.034, 0.95, 0.006], [0.061, 0.8, 0.008], [0.088, 0.72, 0.01], [0.121, 0.55, 0.014], [0.18, 0.4, 0.02], [0.29, 0.28, 0.03], [0.46, 0.17, 0.045]] },
  adentro: { seg: 0.7, cola: 0.095, f: [6200, 900, 0.12], d: 1.2, ecos: [[0.007, 0.9, 0.002], [0.013, 0.8, 0.003], [0.021, 0.6, 0.004], [0.034, 0.45, 0.006]], sala: [92, 131, 176, 248] },
  cantera: { seg: 2.6, cola: 0.36, f: [3600, 340, 0.6], d: 0.4, ecos: [[0.13, 0.95, 0.008], [0.27, 0.72, 0.012], [0.42, 0.55, 0.018], [0.58, 0.4, 0.025], [0.86, 0.28, 0.035], [1.2, 0.18, 0.05]] },
};
export function cola(lug) {
  const L = LUGARES[lug], S = []; for (let c = 0; c < 2; c++) {
    const R = azar(900 + c * 53 + lug.length * 7), x = vacio(L.seg), fc = t => L.f[1] + (L.f[0] - L.f[1]) * Math.exp(-t / L.f[2]);
    suma(x, decae(ruido(L.seg, R), L.d > 1 ? 0.002 : 0.02, L.cola), L.d);
    L.ecos.forEach(([t, g, a], i) => { const lado = (i % 2 === c ? 1 : 0.45); const k = Math.min(1, t * 1.1), b = a * (1 + k * 0.9); suma(x, decae(ruido(Math.min(0.9, b * 7), R), a * (0.35 + k * 1.5), b), g * lado * 1.25 * (1 - k * 0.22), t * (1 + (R() - 0.5) * 0.05)); }); // los ecos lejanos vuelven difusos
    filtro(filtro(x, 'baja', fc, 0.6), 'baja', t => fc(t) * 1.6, 0.6); if (L.sala) suma(x, modos(0.5, L.sala.map(f => [f, 0.07, 0.16]), R)); filtro(x, 'alta', 70, 0.7); S.push(cierra(x, 60));
  } const m = Math.max(...S.map(s => s.reduce((a, v) => Math.max(a, Math.abs(v)), 0))); S.forEach(s => { for (let i = 0; i < s.length; i++) s[i] *= 0.9 / m; }); return S;
}
