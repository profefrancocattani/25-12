// Búsqueda de caminos (A*) sobre una grilla de 1 m. El agua profunda se puede cruzar, pero cuesta.
import { clamp } from './util.js';
import { HALF } from './terreno.js';
const N = HALF * 2, D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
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
  libre(x, z) { return !this.no[cel(x) * N + cel(z)]; }
  cerca(i, j) { if (!this.no[i * N + j]) return i * N + j; for (let r = 1; r < 7; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < N && v < N && !this.no[u * N + v]) return u * N + v; } return -1; }
  // Celda de salida: la libre más cercana que se vea desde donde está, para no arrancar del otro lado de una pared.
  origen(x, z, y) { const i = cel(x), j = cel(z); if (!this.no[i * N + j]) return i * N + j; for (let r = 1; r < 5; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < N && v < N && !this.no[u * N + v] && this.f.ve(x, y + 1, z, u - HALF + 0.5, y + 1, v - HALF + 0.5)) return u * N + v; } return this.cerca(i, j); }
  tramo(ax, az, bx, bz, agua) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.45); for (let i = 1; i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, o = cel(x) * N + cel(z); if (this.no[o] || agua - this.h[o] > 1.1) return false; } return true; }
  buscar(x0, z0, x1, z1, agua, y0, tope = 42000) {
    const A = this.origen(x0, z0, y0), B = this.cerca(cel(x1), cel(z1)); if (A < 0 || B < 0) return null;
    const { h, no, g, p, s, c, hf, hn } = this, st = ++this.sello, bi = (B / N) | 0, bj = B % N; let n = 0, vistos = 0, best = A, bestH = 1e9;
    const H = o => { const a = Math.abs(((o / N) | 0) - bi), b = Math.abs(o % N - bj); return (a > b ? a + 0.414 * b : b + 0.414 * a) * 1.25; };
    const push = (o, f) => { let i = n++; while (i) { const q = (i - 1) >> 1; if (hf[q] <= f) break; hf[i] = hf[q]; hn[i] = hn[q]; i = q; } hf[i] = f; hn[i] = o; };
    const pop = () => { const r = hn[0], f = hf[--n], o = hn[n]; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= n) break; if (k + 1 < n && hf[k + 1] < hf[k]) k++; if (hf[k] >= f) break; hf[i] = hf[k]; hn[i] = hn[k]; i = k; } hf[i] = f; hn[i] = o; return r; };
    g[A] = 0; s[A] = st; p[A] = -1; push(A, H(A));
    while (n) {
      const o = pop(); if (c[o] === st) continue; c[o] = st; if (o === B) { best = B; break; }
      const hh = H(o); if (hh < bestH) { bestH = hh; best = o; } if (++vistos > tope) break;
      const i = (o / N) | 0, j = o % N;
      for (const [a, b, w] of D) {
        const u = i + a, v = j + b; if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1) continue; const q = u * N + v; if (no[q] || c[q] === st) continue;
        if (a && b && (no[i * N + v] || no[u * N + j])) continue;
        const sube = Math.max(0, h[q] - h[o]), G2 = g[o] + w * (agua - h[q] > 1.1 ? 3.6 : 1) + sube * 0.5;
        if (s[q] !== st || G2 < g[q]) { g[q] = G2; s[q] = st; p[q] = o; push(q, G2 + H(q)); }
      }
      if (n > hf.length - 12) break;
    }
    const cr = []; for (let o = best; o >= 0; o = p[o]) cr.push(o); cr.reverse();
    const xy = o => [((o / N) | 0) - HALF + 0.5, o % N - HALF + 0.5], out = []; let a = 0;
    while (a < cr.length - 1) { let b = Math.min(cr.length - 1, a + 24); const P = xy(cr[a]); while (b > a + 1) { const Q = xy(cr[b]); if (this.tramo(P[0], P[1], Q[0], Q[1], agua)) break; b -= b - a > 8 ? 3 : 1; } if (b <= a) b = a + 1; out.push(xy(cr[b])); a = b; }
    if (!out.length) out.push(xy(best)); out.llega = best === B; return out;
  }
}
