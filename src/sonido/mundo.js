// El resto de la isla: manos sobre el arma, vainas, balas que pasan, impactos, pasos, explosiones, motores, mar y lluvia.
import { SR, azar, vacio, suma, ruido, filtro, decae, por, satura, barrido, modos, ajusta, cierra } from './sintesis.js';
import { metal } from './armeria.js';
const semilla = s => { let h = 7; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };
const banda = (R, seg, f, q, at, d) => decae(filtro(ruido(seg, R), 'banda', f, q), at, d);
// ---------- Manos ----------
// Cómo es cada arma al tacto. f: tono de la chapa; peso: cuánto golpea; acc: qué se mueve.
export const TACTO = {
  g18c: { f: 2100, peso: 0.5, acc: 'corredera' }, deagle: { f: 1350, peso: 0.85, acc: 'corredera' }, mp5: { f: 1650, peso: 0.6, acc: 'palanca' }, thompson: { f: 980, peso: 0.85, acc: 'palanca', madera: 1 },
  saiga: { f: 1050, peso: 0.95, acc: 'palanca' }, aa12: { f: 640, peso: 1.1, acc: 'palanca' }, ak47: { f: 1180, peso: 0.95, acc: 'palanca', madera: 1 }, m4a1: { f: 1750, peso: 0.7, acc: 'tirador' }, ar15: { f: 1950, peso: 0.65, acc: 'tirador' },
  m14: { f: 1300, peso: 0.9, acc: 'palanca' }, svd: { f: 1080, peso: 0.9, acc: 'palanca', madera: 1 }, awm: { f: 1480, peso: 0.9, acc: 'cerrojo' }, barrett: { f: 690, peso: 1.35, acc: 'palanca' }, m249: { f: 860, peso: 1.3, acc: 'cinta' }, rpg7: { f: 520, peso: 1.4, acc: 'tubo' }, remo: { f: 420, peso: 0.5, acc: 'madera', madera: 1 },
};
export function manos(id, seg) {
  const q = TACTO[id], R = azar(semilla(id) + Math.round(seg * 991)), x = vacio(seg), P = q.peso, F = q.f;
  const M = (t, k = 1, g = 0.4, d = 0.07) => suma(x, metal(R, F * k, d * (0.8 + P * 0.4)), g, t);
  const roce = (t, d, a, b, g = 0.3) => suma(x, por(filtro(filtro(ruido(d, R), 'banda', u => a + (b - a) * (u / d), 1.1), 'alta', 300, 0.7), u => Math.sin(Math.PI * Math.min(1, u / d)) ** 0.7 * (0.75 + 0.25 * Math.sin(u * 900 + R()))), g, t);
  const bulto = (t, g = 0.5, f = 150) => { suma(x, decae(barrido(0.16, f * 1.7 / (0.6 + P * 0.4), f / (0.6 + P * 0.4), 0.018), 0.001, 0.022 + 0.014 * P), g * P, t); suma(x, decae(filtro(ruido(0.12, R), 'baja', 900, 0.7), 0.0008, 0.014), g * 1.3 * P, t); };
  const tabla = (t, g = 0.3) => q.madera && suma(x, modos(0.12, [[310, 0.018, 0.6], [520, 0.012, 0.5], [910, 0.007, 0.35]], R), g, t);
  const tela = (t, d = 0.16, g = 0.12) => suma(x, por(filtro(filtro(ruido(d, R), 'banda', u => 700 + 2400 * Math.sin(Math.PI * u / d), 0.6), 'alta', 500, 0.7), u => Math.sin(Math.PI * Math.min(1, u / d)) * (0.6 + 0.4 * Math.sin(u * 160 + R() * 6))), g, t);
  return { x, R, M, roce, bulto, tabla, tela, q, sale: (p = 0.8) => ajusta(cierra(x), p) };
}
// Lo que hace el mecanismo: atrás, tope, adelante, traba. Devuelve su duración. k apura.
export function accion(m, t, k = 1) {
  const { M, roce, bulto, tabla, R, x, q } = m;
  return ({
    corredera: () => { roce(t, 0.07 * k, 1800, 4200, 0.3); M(t + 0.065 * k, 1.25, 0.3, 0.04); roce(t + 0.13 * k, 0.045 * k, 4200, 1900, 0.4); M(t + 0.17 * k, 0.9, 0.62, 0.07); bulto(t + 0.17 * k, 0.4, 210); return 0.25 * k; },
    palanca: () => { M(t, 1.6, 0.16, 0.03); roce(t + 0.01, 0.1 * k, 1100, 3000, 0.36); M(t + 0.1 * k, 1.12, 0.42, 0.05); bulto(t + 0.1 * k, 0.22, 170); roce(t + 0.17 * k, 0.05 * k, 3300, 1100, 0.44); M(t + 0.215 * k, 0.82, 0.75, 0.1); bulto(t + 0.215 * k, 0.6, 140); tabla(t + 0.217 * k, 0.35); return 0.33 * k; },
    tirador: () => { roce(t, 0.085 * k, 1700, 3800, 0.34); M(t + 0.08 * k, 1.3, 0.34, 0.04); M(t + 0.15 * k, 0.86, 0.72, 0.09); suma(x, modos(0.24, [[q.f * 1.42, 0.05, 0.1], [q.f * 1.45, 0.045, 0.08]], R), 0.8, t + 0.15 * k); bulto(t + 0.15 * k, 0.45, 165); return 0.27 * k; },
    cerrojo: () => { M(t, 1.35, 0.5, 0.04); roce(t + 0.045 * k, 0.12 * k, 1300, 3100, 0.34); M(t + 0.165 * k, 1.05, 0.5, 0.06); bulto(t + 0.165 * k, 0.26, 180); roce(t + 0.29 * k, 0.11 * k, 3000, 1200, 0.36); M(t + 0.4 * k, 0.92, 0.5, 0.06); M(t + 0.45 * k, 0.74, 0.7, 0.09); bulto(t + 0.45 * k, 0.5, 150); return 0.56 * k; },
    cinta: () => { bulto(t, 0.6, 120); M(t, 0.75, 0.4, 0.09); for (let i = 0; i < 8; i++) M(t + (0.09 + i * 0.03 * (0.8 + R() * 0.4)) * k, 2.6 + R() * 1.2, 0.13, 0.025); roce(t + 0.34 * k, 0.1 * k, 1500, 700, 0.4); M(t + 0.43 * k, 0.8, 0.8, 0.12); bulto(t + 0.43 * k, 0.75, 110); return 0.58 * k; },
    tubo: () => { bulto(t, 0.6, 90); suma(x, modos(0.5, [[186, 0.09, 0.5], [372, 0.06, 0.25], [548, 0.04, 0.16]], R), 0.55, t); roce(t + 0.05 * k, 0.25 * k, 420, 760, 0.36); M(t + 0.32 * k, 1, 0.5, 0.12); bulto(t + 0.32 * k, 0.6, 100); return 0.5 * k; },
    madera: () => { suma(x, modos(0.2, [[318, 0.03, 0.6], [702, 0.018, 0.4], [1240, 0.01, 0.25]], R), 0.8, t); bulto(t, 0.3, 190); return 0.16; },
  })[q.acc]();
}
export function sacar(id) { const m = manos(id, 0.75); m.tela(0, 0.15, 0.28); m.bulto(0.085, 0.4, 170); m.tabla(0.085, 0.3); accion(m, 0.11, 0.72); return m.sale(0.7); }
export function agarrar(id) { const m = manos(id, 0.95); m.tela(0, 0.13, 0.24); m.bulto(0.09, 0.7, 150); m.M(0.092, 0.7, 0.3, 0.05); m.tabla(0.092, 0.5); accion(m, 0.16, 1); return m.sale(0.8); }
export function recargar(id, T) {
  const m = manos(id, T + 0.12), { M, roce, bulto, tabla, tela, q, x, R } = m;
  tela(0.01, 0.2, 0.2);
  if (q.acc === 'cinta') { M(T * 0.07, 1.2, 0.4); roce(T * 0.09, 0.2, 700, 1500, 0.34); bulto(T * 0.17, 0.7, 110); M(T * 0.17, 0.7, 0.4, 0.1); bulto(T * 0.36, 0.7, 120); for (let i = 0; i < 26; i++) M(T * 0.42 + i * T * 0.0125 * (0.8 + R() * 0.4), 2.4 + R() * 1.6, 0.12, 0.022); bulto(T * 0.76, 1, 105); M(T * 0.76, 0.72, 0.7, 0.12); accion(m, T * 0.89, 0.9); }
  else if (q.acc === 'tubo') { tela(T * 0.12, 0.3, 0.25); roce(T * 0.3, T * 0.26, 260, 720, 0.6); suma(x, modos(0.6, [[172, 0.1, 0.6], [344, 0.07, 0.3], [505, 0.05, 0.2]], R), 0.7, T * 0.56); bulto(T * 0.56, 1, 85); M(T * 0.57, 0.95, 0.5, 0.12); roce(T * 0.66, 0.12, 900, 1500, 0.24); M(T * 0.95, 1.5, 0.5, 0.05); }
  else { const g = q.peso; M(T * 0.09, 1.5, 0.34, 0.03); roce(T * 0.1, 0.1, 2600, 1100, 0.7); M(T * 0.1 + 0.095, 0.8, 0.34, 0.05); bulto(T * 0.1 + 0.095, 0.5 * g, 210); tela(T * 0.24, 0.24, 0.4); if (id === 'm4a1' || id === 'ar15' || id === 'g18c') suma(x, modos(0.14, [[680, 0.014, 0.4], [1460, 0.01, 0.3]], R), 0.35, T * 0.42); M(T * 0.5, 1.9, 0.18, 0.02); roce(T * 0.505, 0.07, 1200, 2700, 0.32); M(T * 0.505 + 0.075, 0.95, 0.72, 0.07); bulto(T * 0.505 + 0.075, 0.75, 160); tabla(T * 0.505 + 0.077, 0.35); const d = id === 'awm' ? 0.56 : 0.33, k = Math.min(1.1, (T * 0.26) / d); accion(m, Math.max(T * 0.68, T - 0.12 - k * ({ corredera: 0.17, tirador: 0.15, cerrojo: 0.45 }[q.acc] ?? 0.215)), k); /* el último golpe cae justo cuando el arma queda lista */ }
  return m.sale(0.72);
}
export function cerrojo(id) { const m = manos(id, 0.75); accion(m, 0, 1.05); return m.sale(0.6); }
export function clic() { const R = azar(71), x = vacio(0.09); suma(x, metal(R, 2300, 0.03), 0.6); suma(x, metal(R, 1500, 0.04), 0.5, 0.012); return ajusta(cierra(x), 0.6); }
export function apuntar(sube) { const R = azar(sube ? 81 : 82), x = vacio(0.2); suma(x, por(filtro(ruido(0.15, R), 'banda', u => (sube ? 900 + u * 9000 : 2200 - u * 8000), 0.8), u => Math.sin(Math.PI * Math.min(1, u / 0.15))), 0.6); suma(x, metal(R, 1900, 0.025), 0.12, 0.1); return ajusta(cierra(x), 0.5); }
// ---------- Vainas ----------
// tipo 0 chica, 1 fusil, 2 grande, 3 cartucho de escopeta. duro: cae en piso firme o en pasto.
export function vaina(tipo, duro, i) {
  const R = azar(500 + tipo * 41 + i * 7 + duro * 3), x = vacio(duro ? 0.6 : 0.2), f = [5600, 4700, 3300, 880][tipo] * (0.95 + R() * 0.1); let t = 0, g = 1, paso = [0.15, 0.17, 0.21, 0.13][tipo];
  for (let k = 0; k < (duro ? 5 : 1); k++) { if (tipo === 3) { suma(x, modos(0.08, [[f, 0.012, 0.7], [f * 1.9, 0.007, 0.4]], R), g, t); suma(x, banda(R, 0.03, 2600, 0.8, 0.0003, 0.004), g * 1.4, t); } else { suma(x, modos(0.3, [[f, 0.045, 0.5], [f * 1.12, 0.036, 0.35], [f * 1.94, 0.02, 0.22], [f * 2.8, 0.016, 0.3]], R), g, t); suma(x, banda(R, 0.02, 7000, 0.7, 0.0002, 0.0016), g * 1.3, t); } t += paso * (0.85 + R() * 0.3); g *= 0.44; paso *= 0.5; }
  if (!duro) { filtro(x, 'baja', 2400, 0.7); suma(x, banda(R, 0.1, 1500, 0.6, 0.002, 0.02), 0.5); } return ajusta(cierra(x), 0.6);
}
// ---------- Balas que pasan ----------
// Latigazo: la onda en N de una bala más rápida que el sonido. Zumbido: la que ya viene lenta.
export function latigazo(i) { const R = azar(610 + i), x = vacio(0.22), n = Math.round(SR * (0.00022 + R() * 0.0001)); for (let k = 0; k < n; k++) x[4 + k] = 1 - (2 * k) / n; suma(x, decae(filtro(ruido(0.03, R), 'alta', 3600, 0.7), 0.0001, 0.0022), 1.1); suma(x, decae(filtro(ruido(0.2, R), 'banda', t => 3400 * Math.exp(-t / 0.05) + 900, 0.8), 0.001, 0.03), 0.65); suma(x, x.slice(0, 2000), 0.3, 0.007 + R() * 0.004); return ajusta(cierra(x), 0.85); }
export function zumbido(i) { const R = azar(640 + i), d = 0.24, x = vacio(d + 0.05), c = 0.09; const f = t => 1500 + 1100 * (1 - Math.tanh((t - c) * 34)) * 0.5; suma(x, por(filtro(ruido(d, R), 'banda', f, 3.2), t => Math.exp(-(((t - c) / 0.045) ** 2))), 1); return ajusta(cierra(x), 0.6); }
export function rebote(i) { const R = azar(670 + i), d = 0.5, x = vacio(d), f0 = 2600 + R() * 1500; let p = 0; const y = vacio(d); for (let k = 0; k < y.length; k++) { const t = k / SR; p += (2 * Math.PI * (f0 * Math.exp(-t * 2.1) * (1 + 0.012 * Math.sin(t * 260)))) / SR; y[k] = Math.sin(p) * 0.6 + Math.sin(p * 2.03) * 0.2; } suma(x, decae(y, 0.004, 0.11), 0.5); suma(x, decae(filtro(ruido(d, R), 'banda', t => f0 * Math.exp(-t * 2.1), 6), 0.003, 0.09), 1.2); return ajusta(cierra(x), 0.5); }
// ---------- Impactos ----------
export function impacto(que, i = 0) {
  const R = azar(700 + semilla(que) % 997 + i * 13), x = vacio({ chapa: 0.7, agua: 0.5, madera: 0.26, piedra: 0.3, gente: 0.2, tierra: 0.26 }[que]), v = a => 1 + (R() - 0.5) * a;
  ({
    tierra: () => { suma(x, decae(filtro(ruido(0.2, R), 'baja', t => 300 + 2600 * Math.exp(-t / 0.012), 0.7), 0.0006, 0.026), 1.2); suma(x, decae(barrido(0.12, 170 * v(0.2), 75, 0.02), 0.001, 0.024), 0.8); for (let k = 0; k < 9; k++) suma(x, banda(R, 0.02, 2200 + R() * 2600, 1, 0.0004, 0.003), 0.35 * R(), 0.03 + R() * 0.16); },
    madera: () => { suma(x, modos(0.24, [[270 * v(0.2), 0.03, 0.7], [610 * v(0.2), 0.02, 0.6], [1180 * v(0.2), 0.012, 0.5], [2250 * v(0.2), 0.006, 0.4]], R), 0.8); suma(x, banda(R, 0.06, 3000, 0.6, 0.0003, 0.007), 1.6); for (let k = 0; k < 6; k++) suma(x, banda(R, 0.012, 3400 + R() * 2500, 1.2, 0.0002, 0.0018), 0.7 * R(), 0.01 + R() * 0.07); },
    chapa: () => { const f = 340 * v(0.4); suma(x, modos(0.65, [1, 1.59, 2.14, 2.65, 3.16, 4.06, 5.4, 6.8].map((m, k) => [f * m * v(0.05), 0.12 / (1 + k * 0.42), 0.55 / (1 + k * 0.3)]), R), 0.7); suma(x, banda(R, 0.04, 4300, 0.6, 0.0002, 0.0045), 2.2); },
    piedra: () => { suma(x, banda(R, 0.05, 5200, 0.6, 0.0001, 0.004), 2.4); suma(x, modos(0.08, [[1900 * v(0.3), 0.007, 0.5], [3300 * v(0.3), 0.005, 0.4]], R), 0.6); suma(x, decae(filtro(ruido(0.12, R), 'baja', 900, 0.7), 0.0004, 0.014), 0.9); for (let k = 0; k < 12; k++) suma(x, banda(R, 0.01, 4200 + R() * 4000, 1.5, 0.0002, 0.0013), 0.6 * R(), 0.02 + R() * R() * 0.24); },
    agua: () => { suma(x, decae(filtro(ruido(0.3, R), 'banda', t => 900 + 2600 * (t / 0.3), 0.6), 0.003, 0.07), 1.1); suma(x, decae(barrido(0.2, 420 * v(0.3), 130, 0.03), 0.002, 0.03), 0.7); for (let k = 0; k < 7; k++) { const f = 600 + R() * 1500, b = vacio(0.05); let p = 0; for (let n = 0; n < b.length; n++) { p += (2 * Math.PI * f * (1 + (n / b.length) * 0.7)) / SR; b[n] = Math.sin(p); } suma(x, decae(b, 0.003, 0.012), 0.2 * R(), 0.08 + R() * 0.3); } },
    gente: () => { suma(x, decae(filtro(ruido(0.16, R), 'baja', t => 260 + 1700 * Math.exp(-t / 0.009), 0.9), 0.0008, 0.02), 1.4); suma(x, decae(barrido(0.1, 190 * v(0.2), 80, 0.016), 0.001, 0.02), 0.9); suma(x, banda(R, 0.04, 2100, 0.8, 0.0006, 0.006), 0.5); },
  })[que](); return ajusta(cierra(satura(x, 1.2)), 0.85);
}
// ---------- Pasos ----------
export function paso(suelo, i = 0) {
  const R = azar(800 + semilla(suelo) % 983 + i * 17), x = vacio(suelo === 'agua' ? 0.42 : 0.26), v = a => 1 + (R() - 0.5) * a, talon = (g, f = 95) => suma(x, decae(filtro(ruido(0.12, R), 'baja', f * 3 * v(0.2), 0.8), 0.002, 0.016), g), grano = (n, f, a, d, g, seg = 0.13) => { for (let k = 0; k < n; k++) { const t = R() * seg; suma(x, banda(R, 0.02, f * (0.7 + R() * 0.7), 1, 0.0008, d), g * (0.4 + R() * 0.6) * Math.exp(-(((t - seg * 0.45) / (seg * 0.35)) ** 2)), t + a); } };
  ({
    pasto: () => { talon(1.1); suma(x, por(filtro(filtro(ruido(0.17, R), 'banda', 2600 * v(0.2), 0.5), 'alta', 900, 0.7), t => Math.sin(Math.PI * Math.min(1, t / 0.17)) ** 1.4), 0.42); grano(9, 3600, 0.01, 0.003, 0.35); },
    arena: () => { talon(0.7, 80); suma(x, por(filtro(ruido(0.2, R), 'banda', t => 1900 - 3500 * t, 0.6), t => Math.sin(Math.PI * Math.min(1, t / 0.2)) ** 1.8), 0.75); grano(16, 2600, 0, 0.0022, 0.22, 0.18); },
    nieve: () => { talon(0.8, 85); for (const [t, g] of [[0, 1], [0.075, 0.55]]) suma(x, por(filtro(filtro(ruido(0.13, R), 'banda', u => (1250 + 900 * (u / 0.13)) * v(0.15), 1.7), 'alta', 500, 0.7), u => Math.sin(Math.PI * Math.min(1, u / 0.13)) ** 1.2 * (0.6 + 0.4 * Math.abs(Math.sin(u * 480 * v(0.2))))), 0.9 * g, t); grano(22, 1900, 0.01, 0.0026, 0.3, 0.17); }, /* cruje al apretarse */
    madera: () => { suma(x, modos(0.2, [[118 * v(0.12), 0.03, 0.9], [232 * v(0.12), 0.022, 0.6], [415 * v(0.15), 0.013, 0.4], [880 * v(0.2), 0.006, 0.25]], R), 0.8); suma(x, banda(R, 0.05, 1700, 0.7, 0.0008, 0.008), 0.7); if (i % 3 === 2) suma(x, por(barrido(0.12, 560, 640, 0.05), t => 0.5 * Math.sin(Math.PI * Math.min(1, t / 0.12)) * (0.6 + 0.4 * Math.sin(t * 700))), 0.12, 0.05); },
    piedra: () => { talon(0.9, 130); suma(x, banda(R, 0.05, 3000 * v(0.2), 0.7, 0.0006, 0.007), 1.2); grano(6, 4600, 0.02, 0.002, 0.4, 0.09); },
    chapa: () => { suma(x, modos(0.25, [[205 * v(0.1), 0.045, 0.6], [338 * v(0.1), 0.035, 0.5], [566 * v(0.1), 0.025, 0.4], [940 * v(0.1), 0.014, 0.3]], R), 0.8); suma(x, banda(R, 0.04, 2600, 0.7, 0.0005, 0.006), 0.8); },
    agua: () => { suma(x, por(filtro(ruido(0.34, R), 'banda', t => 700 + 3000 * t, 0.6), t => Math.min(1, t / 0.03) * Math.exp(-t / 0.09)), 1.1); talon(0.6); grano(10, 1500, 0.05, 0.007, 0.35, 0.28); },
  })[suelo](); return ajusta(cierra(x), 0.7);
}
// ---------- Estallidos ----------
export function explosion(i = 0) { const R = azar(900 + i), d = 2.6, x = vacio(d); suma(x, decae(filtro(ruido(0.2, R), 'alta', 1400, 0.6), 0.0003, 0.02), 1.1); let y = decae(filtro(ruido(d, R), 'baja', t => 110 + 6200 * Math.exp(-t / 0.07) + 700 * Math.exp(-t / 0.5), 0.8), 0.001, 0.3); y = satura(por(y, () => 3.2), 3.6); suma(x, y, 1); suma(x, satura(decae(barrido(1.4, 105, 30, 0.12), 0.002, 0.26), 2.4), 0.95); suma(x, por(filtro(ruido(d, R), 'baja', 150, 0.8), t => 4 * Math.exp(-t / 0.55) * (0.7 + 0.3 * Math.sin(t * 23))), 0.5); for (let k = 0; k < 34; k++) { const t = 0.18 + R() * R() * 1.7; suma(x, banda(R, 0.03, 900 + R() * 3600, 1.1, 0.0006, 0.004 + R() * 0.006), 0.3 * R() * Math.exp(-t * 0.8), t); } return ajusta(cierra(satura(ajusta(x, 1), 1.8), 80), 0.96); }
export function cohete() { const R = azar(931), d = 1.3, x = vacio(d); suma(x, decae(filtro(ruido(0.3, R), 'baja', t => 300 + 5200 * Math.exp(-t / 0.03), 0.8), 0.0008, 0.07), 2.6); suma(x, satura(decae(barrido(0.4, 150, 52, 0.05), 0.001, 0.09), 2), 1.3); suma(x, por(filtro(ruido(d, R), 'banda', t => 700 + 2100 * Math.min(1, t / 0.35), 0.6), t => Math.min(1, t / 0.12) * Math.exp(-Math.max(0, t - 0.16) / 0.2)), 0.7, 0.03); return ajusta(cierra(satura(x, 1.6), 60), 0.92); }
// ---------- Bucles: se cierran sobre sí mismos sin corte ----------
export function bucle(x, cruce = 0.25) { const n = Math.round(cruce * SR), m = x.length - n, y = new Float32Array(m); y.set(x.subarray(0, m)); for (let i = 0; i < n; i++) { const k = i / n; y[i] = x[i] * Math.sqrt(k) + x[m + i] * Math.sqrt(1 - k); } return y; }
// Motor por explosiones: cada cilindro es un golpe con las resonancias del escape. hz: explosiones por segundo en el bucle.
export const MOTORES = { catanga: { hz: 46, cil: 4, res: [[92, 0.02, 1], [188, 0.013, 0.8], [410, 0.007, 0.5], [930, 0.003, 0.3]], aire: 0.12, falla: 0.16 }, chicharra: { hz: 62, cil: 1, res: [[176, 0.011, 1], [420, 0.008, 0.9], [1150, 0.0045, 0.7], [2500, 0.002, 0.45]], aire: 0.2, falla: 0.08 }, chalana: { hz: 21, cil: 2, res: [[74, 0.026, 1], [148, 0.018, 0.7], [365, 0.009, 0.55], [780, 0.004, 0.3]], aire: 0.1, falla: 0.22 } };
export function motor(tipo) { const q = MOTORES[tipo], R = azar(1000 + q.hz), n = Math.round(q.hz * 1.6 / q.cil) * q.cil, per = Math.round(SR / q.hz), L = n * per, x = new Float32Array(L), cil = Array.from({ length: q.cil }, () => [1 + (R() - 0.5) * q.falla * 2, 1 + (R() - 0.5) * 0.06]); for (let k = 0; k < n; k++) { const [g, f] = cil[k % q.cil], s = modos(0.12, q.res.map(([a, d, v]) => [a * f * (1 + (R() - 0.5) * 0.02), d, v]), null), o = k * per + Math.round((R() - 0.5) * per * 0.05), u = decae(filtro(ruido(0.03, R), 'banda', 1500, 0.6), 0.0005, 0.005); const gg = g * (1 + (R() - 0.5) * q.falla); for (let i = 0; i < s.length; i++) x[(o + i + L) % L] += (s[i] + (u[i] || 0) * q.aire * 6) * gg; } return ajusta(satura(ajusta(x, 1), 2.2), 0.8); }
// Mar, trueno y sirena se calculan a media velocidad y se tocan a 22050 Hz: por eso las frecuencias van al doble y los tiempos a la mitad.
export function mar(c) {
  const R = azar(1100 + c), d = 11.5, x = vacio(d / 2), y = filtro(ruido(d / 2, R), 'baja', 1040, 0.6), z = filtro(ruido(d / 2, R), 'banda', 4600, 0.4), o = [0.6, 3.1, 5.9, 8.4].map(t => [t + c * 0.35 + R() * 0.4, 0.7 + R() * 0.5]);
  const olas = t => { let w = 0, e = 0; for (const [a, g] of o) { let u = t - a; if (u < -1) u += d - 0.5; w += g * (u < 0 ? 0 : u < 0.9 ? (u / 0.9) ** 2 : Math.exp(-(u - 0.9) / 0.8)); const s = u - 0.8; e += g * (s < 0 ? 0 : s < 0.35 ? s / 0.35 : Math.exp(-(s - 0.35) / 1.05)); } return [w, e]; };
  let a = olas(0), b = a; for (let i = 0; i < x.length; i++) { const k = (i & 127) / 128; if (!(i & 127)) { a = b; b = olas(((i + 128) / SR) * 2); } x[i] = y[i] * (0.35 + (a[0] + (b[0] - a[0]) * k) * 1.5) + z[i] * (0.03 + (a[1] + (b[1] - a[1]) * k) * 0.5); } return ajusta(bucle(x, 0.25), 0.8);
}
export function lluvia(c, techo) { const R = azar(1200 + c + techo * 50), d = 3.5, x = vacio(d); suma(x, filtro(filtro(ruido(d, R), 'alta', techo ? 500 : 2400, 0.6), 'baja', techo ? 3200 : 9000, 0.6), 0.25); for (let k = 0; k < (techo ? 520 : 300); k++) { const f = techo ? 700 + R() * 1500 : 2600 + R() * 4500; suma(x, modos(0.03, [[f, techo ? 0.004 : 0.0016, 1], [f * 1.7, 0.002, 0.5]], R), 0.05 + R() * R() * 0.5, R() * (d - 0.05)); } return ajusta(bucle(x, 0.3), 0.7); }
export function trueno(i = 0) { const R = azar(1300 + i), d = 2.75, x = vacio(d); let t = 0; for (let k = 0; k < 13; k++) { const g = (k < 3 ? 1 : 0.7) * Math.exp(-t * 0.4) * (0.5 + R() * 0.7), a = 0.06 + R() * 0.26; suma(x, decae(filtro(ruido(0.8, R), 'baja', u => 140 + (1800 * Math.exp(-t) + 320) * Math.exp(-u / 0.07), 0.7), 0.005 + t * 0.015, (a + 0.1) / 2), g * 2, t / 2); t += 0.05 + R() * 0.38; } return ajusta(cierra(satura(ajusta(x, 1), 1.6), 150), 0.9); }
// Sirena de niebla: dos cornetas graves, algo desafinadas entre sí, con aire en la boca.
export function sirena() {
  const N = 2048, tabla = p => { const x = new Float32Array(N + 1); for (let i = 0; i <= N; i++) { let s = 0; for (let h = 1; h < 14; h++) s += Math.sin((2 * Math.PI * i * h) / N) / h ** p; x[i] = s; } return x; }, SUAVE = tabla(1.9), DURA = tabla(1.25);
  const R = azar(1400), d = 2.6, x = vacio(d), y = vacio(0.85); for (const [f, g] of [[98, 1], [147.6, 0.7]]) { let p = 0; for (let i = 0; i < y.length; i++) { const t = (i / SR) * 2, k = Math.min(1, t / 0.16); p += ((f * (0.94 + 0.06 * k + (t > 1.45 ? -(t - 1.45) * 0.25 : 0))) / SR) * 2; p -= Math.floor(p); const n = (p * N) | 0; y[i] += (SUAVE[n] + (DURA[n] - SUAVE[n]) * k) * k * Math.min(1, (1.7 - t) / 0.22) * g; } }
  suma(y, por(filtro(ruido(0.85, R), 'banda', 1000, 0.7), t => Math.min(1, t / 0.05) * Math.min(1, (0.85 - t) / 0.1)), 0.22); for (const t of [0.01, 1]) suma(x, y, 0.4, t);
  const seco = Float32Array.from(x); for (const [t, g, f] of [[0.155, 0.3, 1800], [0.33, 0.2, 1300], [0.575, 0.12, 900]]) suma(x, filtro(Float32Array.from(seco), 'baja', f, 0.7), g, t); return ajusta(cierra(satura(ajusta(x, 1), 1.5), 100), 0.8);
}
