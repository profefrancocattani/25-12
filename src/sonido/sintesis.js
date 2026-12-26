// Síntesis pura: cada sonido es un Float32Array a 44100 Hz. Se puede medir en Node y pasar tal cual a WebAudio.
export const SR = 44100;
export const azar = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const vacio = seg => new Float32Array(Math.max(1, Math.ceil(seg * SR)));
export function suma(d, x, g = 1, t = 0) { const o = Math.round(t * SR), n = Math.min(x.length, d.length - o); for (let i = Math.max(0, -o); i < n; i++) d[o + i] += x[i] * g; return d; }
export function ruido(seg, R) { const x = vacio(seg); for (let i = 0; i < x.length; i++) x[i] = R() * 2 - 1; return x; }
// Filtro de dos polos (fórmulas de R. Bristow-Johnson). f puede ser un número o una función del tiempo.
export function filtro(x, tipo, f, q = 0.707, db = 0) {
  const movil = typeof f === 'function'; let a1 = 0, a2 = 0, b0 = 1, b1 = 0, b2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const pon = F => { const w = (2 * Math.PI * Math.min(SR * 0.47, Math.max(12, F))) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q); let a0;
    if (tipo === 'baja') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (tipo === 'alta') { b1 = -(1 + c); b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (tipo === 'banda') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else { const A = Math.pow(10, db / 40); b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; };
  if (!movil) pon(f);
  for (let i = 0; i < x.length; i++) { if (movil && !(i & 15)) pon(f(i / SR)); const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; }
  return x;
}
// Ataque lineal y caída exponencial con constante d (en segundos).
export function decae(x, at, d) { const n = at * SR, e = Math.exp(-1 / (d * SR)); let v = 1; for (let i = 0; i < x.length; i++) { if (i < n) x[i] *= i / n; else { x[i] *= v; v *= e; } } return x; }
export function por(x, f) { for (let i = 0; i < x.length; i++) x[i] *= f(i / SR); return x; }
export function satura(x, k) { const n = Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / n; return x; }
// Onda de boca: golpe de presión que cae, pasa a negativo y vuelve (perfil de Friedlander). T: duración positiva.
export function boca(T, b = 1.1) { const x = vacio(T * 9), s = SR * T; for (let i = 0; i < x.length; i++) { const u = i / s; x[i] = Math.min(1, (i + 1) / 3) * (1 - u) * Math.exp(-b * u); } return x; }
export function barrido(seg, f0, f1, tau) { const x = vacio(seg); let p = 0; for (let i = 0; i < x.length; i++) { x[i] = Math.sin(p); p += (2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-i / SR / tau))) / SR; } return x; }
// Suma de modos amortiguados: el timbre de una chapa, una vaina, una tabla. l: [frecuencia, caída, nivel].
export function modos(seg, l, R) { const x = vacio(seg); for (const [f, d, g] of l) { if (f > SR * 0.45) continue; const w = (2 * Math.PI * f) / SR, r = Math.exp(-1 / (d * SR)), c = 2 * r * Math.cos(w), r2 = r * r, p = R ? R() * 6.283 : 0; let y1 = Math.sin(p - w) / r, y2 = Math.sin(p - 2 * w) / r2; for (let i = 0; i < x.length; i++) { const y = c * y1 - r2 * y2; y2 = y1; y1 = y; x[i] += y * g; } } return x; }
export const pico = x => { let m = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } return m; };
export function ajusta(x, p = 0.9) { const m = pico(x) || 1; for (let i = 0; i < x.length; i++) x[i] *= p / m; return x; }
// Saca el piso continuo y cierra el final sin clic.
export function cierra(x, ms = 12) { filtro(x, 'alta', 24); const n = Math.min(x.length, Math.round((ms * SR) / 1000)); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; }
// La mitad de las muestras, para lo que no necesita agudos y dura varios segundos.
export const mitad = x => { const y = new Float32Array(x.length >> 1); for (let i = 0; i < y.length; i++) y[i] = (x[2 * i] + x[2 * i + 1]) / 2; return y; };
