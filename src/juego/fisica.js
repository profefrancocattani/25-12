// Choques, apoyo y rayos contra cajas alineadas, cilindros y relieve.
import { clamp } from './util.js';
import { HALF } from './terreno.js';
const G = 8, M = Math.ceil(HALF * 2 / G);
export const PASO = 0.52, RADIO = 0.4;

export class Fisica {
  constructor(terreno, cajas, cilindros) {
    this.t = terreno; this.celdas = Array.from({ length: M * M }, () => []); this.sello = 0; this.todos = [];
    for (const c of cajas) this.sumar({ k: 0, x0: c.x0, y0: c.y0, z0: c.z0, x1: c.x1, y1: c.y1, z1: c.z1, liso: c.liso, m: c.m, h: c.ver === false, s: 0 });
    for (const c of cilindros) this.sumar({ k: 1, x: c.x, z: c.z, r: c.r, x0: c.x - c.r, x1: c.x + c.r, z0: c.z - c.r, z1: c.z + c.r, y0: c.y0, y1: c.y1, liso: c.liso, m: c.m, h: c.ver === false, s: 0 });
  }
  sumar(c) {
    this.todos.push(c); const q = v => clamp(Math.floor((v + HALF) / G), 0, M - 1);
    for (let i = q(c.x0 - 0.6); i <= q(c.x1 + 0.6); i++) for (let j = q(c.z0 - 0.6); j <= q(c.z1 + 0.6); j++) this.celdas[i * M + j].push(c);
  }
  celda(x, z) { const i = Math.floor((x + HALF) / G), j = Math.floor((z + HALF) / G); return i < 0 || j < 0 || i >= M || j >= M ? VACIA : this.celdas[i * M + j]; }
  // De qué es lo que hay en un punto (madera, chapa o piedra). null si no hay nada sólido ahí. No cambia la partida: lo usa el sonido.
  materia(x, y, z, e = 0.12) { for (const c of this.celda(x, z)) if (y > c.y0 - e && y < c.y1 + e && (c.k === 0 ? x > c.x0 - e && x < c.x1 + e && z > c.z0 - e && z < c.z1 + e : (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + e) ** 2)) return c.m || 'madera'; return null; }
  // Altura del piso más alto al que se puede subir desde la altura y. Lo liso (torres, cúpulas) no sirve de piso.
  apoyo(x, z, y, r = 0.26) {
    let h = this.t.at(x, z);
    for (const c of this.celda(x, z)) if (!c.liso && c.y1 > h && c.y1 <= y + PASO) {
      if (c.k === 0 ? (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) : ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r)) h = c.y1;
    }
    return h;
  }
  empujar(a, alto) {
    let toco = false; const cabeza = a.y + alto - (alto > 1 && alto < 1.5 ? 0.1 : 0.45); // agachado, una baranda a la altura del pecho frena
    for (let v = 0; v < 2; v++) for (const c of this.celda(a.x, a.z)) {
      if (c.y0 >= cabeza || c.y1 <= a.y + PASO) continue; // lo que roza la cabeza es techo, no pared
      if (c.k === 1) { const dx = a.x - c.x, dz = a.z - c.z, R = c.r + RADIO, d2 = dx * dx + dz * dz; if (d2 < R * R) { const d = Math.sqrt(d2) || 1e-3; a.x = c.x + dx / d * R; a.z = c.z + dz / d * R; toco = true; } continue; }
      const px = clamp(a.x, c.x0, c.x1), pz = clamp(a.z, c.z0, c.z1), dx = a.x - px, dz = a.z - pz, d2 = dx * dx + dz * dz;
      if (d2 >= RADIO * RADIO) continue; toco = true;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); a.x = px + dx / d * RADIO; a.z = pz + dz / d * RADIO; }
      else { const l = a.x - c.x0, r = c.x1 - a.x, n = a.z - c.z0, f = c.z1 - a.z, m = Math.min(l, r, n, f); if (m === l) a.x = c.x0 - RADIO; else if (m === r) a.x = c.x1 + RADIO; else if (m === n) a.z = c.z0 - RADIO; else a.z = c.z1 + RADIO; }
    }
    return toco;
  }
  // Saca un círculo de radio r de todo lo que haya entre las alturas y0 e y1 (vehículos).
  sacar(a, r, y0, y1) {
    let toco = false; const i0 = Math.floor((a.x - r + HALF) / G), i1 = Math.floor((a.x + r + HALF) / G), j0 = Math.floor((a.z - r + HALF) / G), j1 = Math.floor((a.z + r + HALF) / G);
    for (let i = Math.max(0, i0); i <= Math.min(M - 1, i1); i++) for (let j = Math.max(0, j0); j <= Math.min(M - 1, j1); j++) for (const c of this.celdas[i * M + j]) {
      if (c.y0 >= y1 || c.y1 <= y0) continue; let px = c.x, pz = c.z, R = r + (c.r || 0); if (c.k === 0) { px = clamp(a.x, c.x0, c.x1); pz = clamp(a.z, c.z0, c.z1); R = r; } const dx = a.x - px, dz = a.z - pz, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue; toco = true;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); a.x = px + dx / d * R; a.z = pz + dz / d * R; } else { const l = a.x - c.x0, q = c.x1 - a.x, n = a.z - c.z0, f = c.z1 - a.z, m = Math.min(l, q, n, f); if (m === l) a.x = c.x0 - r; else if (m === q) a.x = c.x1 + r; else if (m === n) a.z = c.z0 - r; else a.z = c.z1 + r; }
    } return toco;
  }
  // Lo más bajo que hay por encima de la altura y sobre un círculo.
  techoDe(x, z, r, y) { let h = Infinity; const q = v => clamp(Math.floor((v + HALF) / G), 0, M - 1); for (let i = q(x - r); i <= q(x + r); i++) for (let j = q(z - r); j <= q(z + r); j++) for (const c of this.celdas[i * M + j]) { if (c.y0 < y || c.y0 >= h) continue; const dx = x - (c.k ? c.x : clamp(x, c.x0, c.x1)), dz = z - (c.k ? c.z : clamp(z, c.z0, c.z1)), R = r + (c.k ? c.r : 0); if (dx * dx + dz * dz < R * R) h = c.y0; } return h; }
  // ¿Entra parado en ese lugar sin tocar nada?
  cabe(a, y, alto) { return !this.empujar({ x: a.x, z: a.z, y }, alto); }
  // Quien baja en globo sobre algo liso se corre de a poco hacia afuera.
  esquivar(a, dt) {
    for (const c of this.celda(a.x, a.z)) {
      if (!c.liso || a.y > c.y1 + 6 || a.y < c.y1 - 1) continue; const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, R = (c.k ? c.r : Math.hypot(c.x1 - cx, c.z1 - cz)) + RADIO + 0.1; let dx = a.x - cx, dz = a.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue;
      if (d < 0.05) { dx = 1; dz = 0; d = 1; } const m = Math.min(R - Math.hypot(a.x - cx, a.z - cz), 9 * dt); a.x += dx / d * m; a.z += dz / d * m;
    }
  }
  techo(a, alto) { let y = Infinity; for (const c of this.celda(a.x, a.z)) if (c.k === 0 && c.y0 >= a.y + alto - 0.35 && c.y0 < y && a.x > c.x0 - 0.2 && a.x < c.x1 + 0.2 && a.z > c.z0 - 0.2 && a.z < c.z1 + 0.2) y = c.y0; return y; }
  // Mueve un personaje según su velocidad. Devuelve true si algo lo frenó.
  mover(a, dt, alto) {
    const n = Math.max(1, Math.ceil(Math.hypot(a.vx, a.vz) * dt / 0.28)), h = dt / n; let toco = false;
    for (let i = 0; i < n; i++) {
      const x0 = a.x, z0 = a.z; a.x = clamp(a.x + a.vx * h, -HALF + 3, HALF - 3); a.z = clamp(a.z + a.vz * h, -HALF + 3, HALF - 3);
      if (this.empujar(a, alto)) toco = true;
      if (!a.nada) { const h1 = this.t.at(a.x, a.z), h0 = this.t.at(x0, z0), dd = Math.hypot(a.x - x0, a.z - z0); if (dd > 1e-4 && h1 > a.y - 0.2 && (h1 - h0) / dd > 1.35) { a.x = x0; a.z = z0; toco = true; } }
    }
    if (a.nada) return toco;
    const ap = this.apoyo(a.x, a.z, a.y);
    if (a.vy <= 0 && a.y <= ap + (a.suelo ? 0.45 : 0.02)) { a.golpe = a.suelo ? 0 : -a.vy; a.y = ap; a.vy = 0; a.suelo = true; }
    else {
      a.suelo = false; a.vy -= 15 * dt; const y1 = a.y + a.vy * dt;
      if (a.vy > 0 && y1 + alto > this.techo(a, alto)) a.vy = 0; else a.y = y1;
      const g = this.t.at(a.x, a.z); if (a.y < g) { a.golpe = Math.max(0, -a.vy); a.y = g; a.vy = 0; a.suelo = true; return toco; } // saltar cuesta arriba no hunde
      const q = this.apoyo(a.x, a.z, Math.max(a.y, y1) + 0.02); if (a.y < q && a.vy <= 0) { a.golpe = -a.vy; a.y = q; a.vy = 0; a.suelo = true; }
    }
    return toco;
  }
  rayoSuelo(ox, oy, oz, dx, dy, dz, max) {
    let t = 0, ant = 0; const T = this.t;
    if (oy < T.at(ox, oz)) return Infinity;
    while (t < max) {
      const y = oy + dy * t, d = y - T.at(ox + dx * t, oz + dz * t);
      if (d < 0) { let a = ant, b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (oy + dy * m < T.at(ox + dx * m, oz + dz * m)) b = m; else a = m; } return b; }
      if (dy >= 0 && y > T.max) return Infinity;
      ant = t; t += clamp(d * 0.55, 0.35, 8);
    }
    return Infinity;
  }
  // Primer choque de un rayo. Deja la normal en this.nx, ny, nz y devuelve la distancia (max si no choca).
  rayo(ox, oy, oz, dx, dy, dz, max) {
    let best = max; this.que = null; this.hueco = false; /* hueco: lo que choca no se dibuja con esa forma, así que ahí no se pega una marca */ const st = ++this.sello, tt = this.rayoSuelo(ox, oy, oz, dx, dy, dz, max);
    if (tt < best) { best = tt; this.que = 'suelo'; const x = ox + dx * tt, z = oz + dz * tt, T = this.t, a = T.at(x + 0.5, z) - T.at(x - 0.5, z), b = T.at(x, z + 0.5) - T.at(x, z - 0.5), l = Math.hypot(a, 1, b); this.nx = -a / l; this.ny = 1 / l; this.nz = -b / l; }
    let i = Math.floor((ox + HALF) / G), j = Math.floor((oz + HALF) / G);
    const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ix = dx ? 1 / dx : Infinity, iy = dy ? 1 / dy : Infinity, iz = dz ? 1 / dz : Infinity;
    let tx = dx ? ((i + (dx > 0 ? 1 : 0)) * G - HALF - ox) * ix : Infinity, tz = dz ? ((j + (dz > 0 ? 1 : 0)) * G - HALF - oz) * iz : Infinity, t = 0;
    const ax = Math.abs(G * ix), az = Math.abs(G * iz);
    while (t <= best && i >= 0 && j >= 0 && i < M && j < M) {
      for (const c of this.celdas[i * M + j]) {
        if (c.s === st) continue; c.s = st;
        let a0 = 0, a1 = best, eje = -1;
        if (dy) { let p = (c.y0 - oy) * iy, q = (c.y1 - oy) * iy; if (p > q) { const w = p; p = q; q = w; } if (p > a0) { a0 = p; eje = 1; } if (q < a1) a1 = q; } else if (oy < c.y0 || oy > c.y1) continue;
        if (c.k === 0) {
          if (dx) { let p = (c.x0 - ox) * ix, q = (c.x1 - ox) * ix; if (p > q) { const w = p; p = q; q = w; } if (p > a0) { a0 = p; eje = 0; } if (q < a1) a1 = q; } else if (ox < c.x0 || ox > c.x1) continue;
          if (dz) { let p = (c.z0 - oz) * iz, q = (c.z1 - oz) * iz; if (p > q) { const w = p; p = q; q = w; } if (p > a0) { a0 = p; eje = 2; } if (q < a1) a1 = q; } else if (oz < c.z0 || oz > c.z1) continue;
        } else {
          const ex = ox - c.x, ez = oz - c.z, A = dx * dx + dz * dz, B = ex * dx + ez * dz, C = ex * ex + ez * ez - c.r * c.r;
          if (A < 1e-9) { if (C > 0) continue; } else { const D = B * B - A * C; if (D < 0) continue; const s = Math.sqrt(D), p = (-B - s) / A, q = (-B + s) / A; if (p > a0) { a0 = p; eje = 3; } if (q < a1) a1 = q; }
        }
        if (a0 > a1 || a0 >= best || eje < 0) continue;
        best = a0; this.que = 'solido'; this.hueco = c.h; this.nx = this.ny = this.nz = 0;
        if (eje === 0) this.nx = -Math.sign(dx); else if (eje === 1) this.ny = -Math.sign(dy); else if (eje === 2) this.nz = -Math.sign(dz); else { this.nx = (ox + dx * a0 - c.x) / c.r; this.nz = (oz + dz * a0 - c.z) / c.r; }
      }
      if (tx < tz) { t = tx; tx += ax; i += si; } else { t = tz; tz += az; j += sj; }
    }
    return best;
  }
  ve(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); return d < 0.01 || this.rayo(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - 0.05; }
}
const VACIA = [];
