// Relieve de la isla: una grilla de alturas que comparten la física, los rivales, el mar y la malla 3D.
import { clamp, smooth, hyp, fbm, lerp } from './util.js';
export const HALF = 300, CELL = 2.5, N = 241;

export class Terreno {
  // cimas: [{x, z, H}]  llanos: [{x, z, r, h?}]  pisos: [{x, z, hw, hd}] (rectángulos planos debajo de cada edificio)
  constructor(cimas, llanos, pisos) {
    this.cimas = cimas; this.h = new Float32Array(N * N);
    const llano = llanos.map(p => ({ ...p, y: p.h ?? this.crudo(p.x, p.z) }));
    const conLlanos = (x, z) => { let h = this.crudo(x, z); for (const p of llano) { const d = hyp(x - p.x, z - p.z); if (d < p.r * 1.7) h = lerp(p.y + (h - p.y) * 0.12, h, smooth(p.r, p.r * 1.7, d)); } return h; };
    const piso = pisos.map(p => ({ ...p, y: Math.max(conLlanos(p.x, p.z), p.min ?? 0.9) }));
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = i * CELL - HALF, z = j * CELL - HALF; let h = conLlanos(x, z), k = 0, y = 0;
      for (const p of piso) { const dx = Math.max(0, Math.abs(x - p.x) - p.hw - CELL * 1.1), dz = Math.max(0, Math.abs(z - p.z) - p.hd - CELL * 1.1), w = 1 - smooth(0, p.fall ?? 5, hyp(dx, dz)); if (w > k) { k = w; y = p.y; } }
      this.h[i * N + j] = lerp(h, y, k);
    }
    this.max = -99; for (const v of this.h) if (v > this.max) this.max = v;
  }
  crudo(x, z) {
    const r = hyp(x, z), a = Math.atan2(z, x);
    const costa = 230 + 17 * Math.sin(a * 3 + 0.7) + 10 * Math.sin(a * 5 + 2.1) + 34 * (fbm(x * 0.011 + 5, z * 0.011 + 3, 3) - 0.5), d = costa - r;
    let h = d < 0 ? Math.max(-11, d * 0.22) : 7 * (1 - Math.exp(-d / 42));
    h += smooth(12, 60, d) * (fbm(x * 0.021, z * 0.021) - 0.5) * 11 + smooth(30, 110, d) * (fbm(x * 0.008 + 61, z * 0.008 + 17, 2) - 0.5) * 12;
    for (const c of this.cimas) { const q = hyp(x - c.x, z - c.z) + (fbm(x * 0.03 + 40, z * 0.03 + 11, 3) - 0.5) * 22, k = 1 - smooth(14, c.base ?? 74, q); h += c.H * k * smooth(-8, 24, d); }
    return h;
  }
  at(x, z) {
    const fi = (x + HALF) / CELL, fj = (z + HALF) / CELL; if (fi < 0 || fj < 0 || fi >= N - 1 || fj >= N - 1) return -11;
    const i = fi | 0, j = fj | 0, u = fi - i, v = fj - j, o = i * N + j, H = this.h, b = H[o + 1], d = H[o + N];
    if (u + v <= 1) { const a = H[o]; return a + (d - a) * u + (b - a) * v; }
    const c = H[o + N + 1]; return c + (b - c) * (1 - u) + (d - c) * (1 - v);
  }
  pend(x, z) { const e = 0.8, a = (this.at(x + e, z) - this.at(x - e, z)) / (2 * e), b = (this.at(x, z + e) - this.at(x, z - e)) / (2 * e); return Math.sqrt(a * a + b * b); }
}
