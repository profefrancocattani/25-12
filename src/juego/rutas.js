// Búsqueda de caminos (A*) sobre una grilla de 1 m. El agua profunda se puede cruzar, pero cuesta.
import { clamp } from './util.js';
import { HALF } from './terreno.js';
const N = HALF * 2, D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
export const celda = (x, z) => cel(x) * N + cel(z);
const cel = v => clamp(Math.floor(v + HALF), 0, N - 1);

export class Rutas {
  constructor(terreno, fisica) {
    this.f = fisica; this.h = new Float32Array(N * N); this.no = new Uint8Array(N * N); this.g = new Float32Array(N * N); this.p = new Int32Array(N * N); this.s = new Uint32Array(N * N); this.c = new Uint32Array(N * N); this.sello = 0;
    this.hf = new Float32Array(N * N * 2); this.hn = new Int32Array(N * N * 2);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = i - HALF + 0.5, z = j - HALF + 0.5, h = terreno.at(x, z), o = i * N + j; this.h[o] = h; if (h < -7 || x * x + z * z > (HALF - 6) ** 2 || terreno.pend(x, z) > 1.15) this.no[o] = 1; }
    for (const c of fisica.todos) {
      const R = 0.42;
      for (let i = cel(c.x0 - R - 0.5); i <= cel(c.x1 + R + 0.5); i++) for (let j = cel(c.z0 - R - 0.5); j <= cel(c.z1 + R + 0.5); j++) {
        const x = i - HALF + 0.5, z = j - HALF + 0.5, o = i * N + j, h = this.h[o];
        if (c.y0 > h + 1.65 || c.y1 < h + 0.5) continue;
        if (c.k === 1 ? Math.hypot(x - c.x, z - c.z) < c.r + R : x > c.x0 - R && x < c.x1 + R && z > c.z0 - R && z < c.z1 + R) this.no[o] = 1;
      }
    }
  }
  // Celdas por donde entra un vehículo de tierra: lejos de paredes y árboles, y sin barrancas.
  get ancho() {
    if (this._an) return this._an; const m = (this._an = new Uint8Array(N * N)), { no, h } = this; for (let i = 2; i < N - 2; i++) for (let j = 2; j < N - 2; j++) { const o = i * N + j; if (Math.hypot(h[o + N] - h[o - N], h[o + 1] - h[o - 1]) / 2 > 0.62) m[o] = 1; if (no[o]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) m[o + a * N + b] = 1; }
    return m;
  }
  libre(x, z) { return !this.no[cel(x) * N + cel(z)]; }
  cerca(i, j, no = this.no, max = 7) { if (!no[i * N + j]) return i * N + j; for (let r = 1; r < max; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < N && v < N && !no[u * N + v]) return u * N + v; } return -1; }
  // Celda de salida: la libre más cercana que se vea desde donde está, para no arrancar del otro lado de una pared.
  origen(x, z, y) { const i = cel(x), j = cel(z); if (!this.no[i * N + j]) return i * N + j; for (let r = 1; r < 5; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < N && v < N && !this.no[u * N + v] && this.f.ve(x, y + 1, z, u - HALF + 0.5, y + 1, v - HALF + 0.5)) return u * N + v; } return this.cerca(i, j); }
  tramo(ax, az, bx, bz, agua, no = this.no, bote = false) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.45); for (let i = 1; i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, o = cel(x) * N + cel(z); if (no[o] || (bote ? agua - this.h[o] < 0.9 : agua - this.h[o] > 1.1)) return false; } return true; }
  // modo: a pie (por defecto), 'tierra' (auto o moto) o 'agua' (bote).
  buscar(x0, z0, x1, z1, agua, y0, tope = 42000, modo = '') {
    const mapa = modo === 'tierra' ? this.ancho : this.no, bote = modo === 'agua', auto = modo === 'tierra', A = modo ? this.cerca(cel(x0), cel(z0), mapa, 5) : this.origen(x0, z0, y0), B = bote ? cel(x1) * N + cel(z1) : this.cerca(cel(x1), cel(z1), mapa, auto ? 14 : 7); if (A < 0 || B < 0) return null;
    const { h, g, p, s, c, hf, hn } = this, no = mapa, st = ++this.sello, bi = (B / N) | 0, bj = B % N; let n = 0, vistos = 0, best = A, bestH = 1e9;
    const H = o => { const a = Math.abs(((o / N) | 0) - bi), b = Math.abs(o % N - bj); return (a > b ? a + 0.414 * b : b + 0.414 * a) * 1.25; };
    const push = (o, f) => { let i = n++; while (i) { const q = (i - 1) >> 1; if (hf[q] <= f) break; hf[i] = hf[q]; hn[i] = hn[q]; i = q; } hf[i] = f; hn[i] = o; };
    const pop = () => { const r = hn[0], f = hf[--n], o = hn[n]; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= n) break; if (k + 1 < n && hf[k + 1] < hf[k]) k++; if (hf[k] >= f) break; hf[i] = hf[k]; hn[i] = hn[k]; i = k; } hf[i] = f; hn[i] = o; return r; };
    g[A] = 0; s[A] = st; p[A] = -1; push(A, H(A));
    while (n) {
      const o = pop(); if (c[o] === st) continue; c[o] = st; if (o === B) { best = B; break; }
      const hh = H(o); if (hh < bestH) { bestH = hh; best = o; } if (++vistos > tope) break;
      const i = (o / N) | 0, j = o % N;
      for (const [a, b, w] of D) {
        const u = i + a, v = j + b; if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1) continue; const q = u * N + v; if (no[q] || c[q] === st || (bote ? agua - h[q] < 0.6 : auto && agua - h[q] > 0.5)) continue;
        if (a && b && (no[i * N + v] || no[u * N + j])) continue;
        const sube = Math.max(0, h[q] - h[o]), G2 = g[o] + w * (bote ? (agua - h[q] < 1.4 ? 1.7 : 1) : agua - h[q] > 1.1 ? 3.6 : 1) + (bote ? 0 : sube * (auto ? 1.2 : 0.5));
        if (s[q] !== st || G2 < g[q]) { g[q] = G2; s[q] = st; p[q] = o; push(q, G2 + H(q)); }
      }
      if (n > hf.length - 12) break;
    }
    const cr = []; for (let o = best; o >= 0; o = p[o]) cr.push(o); cr.reverse();
    const xy = o => [((o / N) | 0) - HALF + 0.5, o % N - HALF + 0.5], out = []; let a = 0;
    while (a < cr.length - 1) { let b = Math.min(cr.length - 1, a + 24); const P = xy(cr[a]); while (b > a + 1) { const Q = xy(cr[b]); if (this.tramo(P[0], P[1], Q[0], Q[1], agua, no, bote)) break; b -= b - a > 8 ? 3 : 1; } if (b <= a) b = a + 1; out.push(xy(cr[b])); a = b; }
    if (!out.length) out.push(xy(best)); out.llega = best === B; return out;
  }
}
