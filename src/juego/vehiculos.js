// Vehículos: la Catanga (auto abierto), la Chicharra (moto) y la Chalana (bote). Manejo, choques, daño y dónde aparecen.
import { makeRng, clamp, lerp, hyp, yawTo } from './util.js';
import { HALF } from './terreno.js';
import { celda } from './rutas.js';

// w, l: ancho y largo. c: círculos de choque a lo largo del eje [distancia hacia adelante, radio]. y0, y1: chapa que frena tiros. asiento: [adelante, alto].
export const VEHICULOS = {
  catanga: { nombre: 'Catanga', art: 'la', w: 1.9, l: 4.2, c: [[1.25, 0.92], [0, 0.95], [-1.25, 0.92]], y0: 0.3, y1: 1.02, alto: 1.5, asiento: [-0.25, 0.5], vida: 170, max: 18.5, atras: 6.5, acel: 10, freno: 17, giro: 0.6, eje: 2.5, lat: 10.5, sube: 0.85, choque: 7.5, vuelta: 1.35, tierra: true },
  chicharra: { nombre: 'Chicharra', art: 'la', w: 0.7, l: 2, c: [[0.55, 0.44], [-0.55, 0.44]], y0: 0.15, y1: 0.86, alto: 1.4, asiento: [-0.2, 0.52], vida: 75, max: 22, atras: 3.5, acel: 11.5, freno: 17, giro: 0.66, eje: 1.4, lat: 12.5, sube: 1.05, choque: 5, vuelta: 0.9, tierra: true },
  chalana: { nombre: 'Chalana', art: 'la', w: 2, l: 4.8, c: [[1.5, 0.86], [0, 1], [-1.5, 0.95]], y0: -0.3, y1: 0.62, alto: 1.4, asiento: [-1.2, 0.12], vida: 110, max: 13.5, atras: 4, acel: 8.5, freno: 5, giro: 0.6, eje: 3.4, lat: 7, sube: 0, choque: 5, vuelta: 1.35, tierra: false },
};
export const CALADO = 0.5; // agua que necesita la Chalana para flotar
const PESO = { catanga: 1, chicharra: 0.25, chalana: 0.7 }, AHOGA = 0.95, GOTEO = [1.35, 1.8, 2.4, 3.2, 4.4, 7, 25]; // casco que pierde por segundo la Chalana en cada tramo de la marea, con alguien a bordo

export class Vehiculo {
  constructor(i, tipo, x, z, yaw, color) { Object.assign(this, { i, tipo, d: VEHICULOS[tipo], x, y: 0, z, yaw, color, v: 0, vy: 0, giro: 0, cab: 0, rol: 0, de: null, vida: VEHICULOS[tipo].vida, aire: false, ahogado: false, roto: false, fuego: 0, hunde: 0, rueda: 0, acel: 0, tGolpe: -9, ultimo: null, ex: 0, ez: 0 }); }
  get sirve() { return !this.roto && !this.ahogado && !this.fuego && !this.hunde; }
  get fx() { return -Math.sin(this.yaw); } get fz() { return -Math.cos(this.yaw); }
}

export class Garage {
  constructor(P) { this.P = P; this.l = []; this.sembrar(); }

  // ---------- Dónde aparecen ----------
  sembrar() {
    const { P } = this, { terreno: T, fisica: F, isla, marea: M } = P, R = makeRng(P.seed * 31 + 7), puestos = []; let i = 0;
    const lejos = (x, z, m) => puestos.every(p => hyp(p[0] - x, p[1] - z) > m), limpio = (x, z, r) => { for (let k = 0; k < 12; k++) { const a = k * 0.5236; for (const q of [r * 0.5, r]) { const u = x + Math.cos(a) * q, w = z + Math.sin(a) * q; if (!P.rutas.libre(u, w) || F.apoyo(u, w, 999) > T.at(u, w) + 0.35) return false; } } return true; };
    const pone = (tipo, x, z, yaw) => { const v = new Vehiculo(i++, tipo, x, z, yaw, R.int(0, 4)); v.y = Math.max(T.at(x, z), v.d.tierra ? -99 : M.nivel); if (v.d.c.some(([a, r]) => F.sacar({ x: x + v.fx * a, z: z + v.fz * a }, r, v.y + (v.d.tierra ? 0.36 : -0.3), v.y + v.d.alto))) return false; puestos.push([x, z]); this.inclinar(v, 1); this.l.push(v); return true; };
    // Autos y motos, cerca de los lugares y de las sendas, donde haya espacio para salir andando.
    const tierra = (tipo, l, r0, r1) => { for (let k = 0; k < 60; k++) { const a = R() * 6.283, r = R.range(r0, r1), x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r, h = T.at(x, z); if (h < M.nivel + 1.3 || T.pend(x, z) > 0.4 || !lejos(x, z, 14) || !limpio(x, z, tipo === 'catanga' ? 3.4 : 2.2)) continue; if (pone(tipo, x, z, R() * 6.283)) return true; } return false; };
    const L = R.shuffle([...isla.lugares]); L.forEach((l, k) => { tierra(k % 5 < 2 ? 'catanga' : 'chicharra', l, 5, l.r + 6); }); for (const l of L.slice(0, 7)) tierra('chicharra', l, 8, l.r + 14); for (const l of L.slice(7, 11)) tierra('catanga', l, 8, l.r + 14);
    // Botes en la orilla, repartidos alrededor de la isla.
    const n = 10, a0 = R() * 6.283; for (let k = 0; k < n; k++) for (let t = 0; t < 14; t++) { const a = a0 + (k + R.range(-0.3, 0.3)) / n * 6.283; let r = 290; while (r > 120 && T.at(Math.cos(a) * r, Math.sin(a) * r) < M.nivel - 0.75) r -= 0.5; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (r < 130 || !lejos(x, z, 18) || !limpio(x, z, 3)) continue; if (pone('chalana', x, z, yawTo(Math.cos(a), Math.sin(a)))) break; }
    // Botes en seco, a distintas alturas: flotan cuando les llega el agua.
    for (const [f0, f1, c] of [[0, 1, 3], [1, 2, 3], [2, 3, 2], [3, 4, 1]]) for (let k = 0, q = 0; k < 500 && q < c; k++) { const x = R.range(50 - HALF, HALF - 50), z = R.range(50 - HALF, HALF - 50), h = T.at(x, z); if (h < M.niveles[f0] + 0.6 || h > M.niveles[f1] - 0.8 || T.pend(x, z) > 0.35 || !lejos(x, z, 30) || !limpio(x, z, 3)) continue; if (pone('chalana', x, z, R() * 6.283)) q++; }
  }

  // ---------- Subir y bajar ----------
  cerca(a, m = 2.5) { let r = null; for (const v of this.l) { if (v.de || !v.sirve || Math.abs(v.y - a.y) > 2.2) continue; const d = this.afuera(v, a.x, a.z); if (d < m && this.P.fisica.ve(a.x, Math.max(a.y, this.P.marea.nivel - 0.8) + 1.1, a.z, v.x, v.y + 1.3, v.z)) { m = d; r = v; } } return r; }
  // Distancia desde un punto hasta la carrocería (0 si está adentro).
  afuera(v, x, z) { const dx = x - v.x, dz = z - v.z, s = Math.abs(dx * v.fx + dz * v.fz), l = Math.abs(dx * -v.fz + dz * v.fx); return hyp(Math.max(0, s - v.d.l / 2), Math.max(0, l - v.d.w / 2)); }
  subir(a, v) { if (v.de || !v.sirve || a.en || a.fuera || a.cayendo) return false; v.de = a; a.en = v; a.usa = null; a.tNave = this.P.t; a.nada = false; a.cambia = 0; this.sentar(a, v); this.P.ev('sube', { a, v }); return true; }
  bajar(a, tirado = false) {
    const v = a.en, F = this.P.fisica; if (!v) return; a.en = null; v.de = null; v.acel = 0; a.tNave = this.P.t; a.agachado = false; const sx = -v.fz, sz = v.fx, W = v.d.w / 2 + 0.55, L = v.d.l / 2 + 0.55, y = Math.max(v.y, this.P.marea.nivel - 1.15);
    for (const [s, f] of [[-W, 0], [W, 0], [-W, -1.2], [W, -1.2], [0, -L], [0, L], [0, 0]]) { const x = v.x + sx * s + v.fx * f, z = v.z + sz * s + v.fz * f, p = F.apoyo(x, z, y + 0.3); if (s || f) { if (!F.cabe({ x, z }, Math.max(p, y), 1.78) || Math.max(p, this.P.marea.nivel - 1.15) < y - 3) continue; if (!F.ve(v.x, y + 1.2, v.z, x, y + 1.2, z)) continue; } a.x = x; a.z = z; a.y = Math.max(p, y); break; }
    const k = Math.abs(v.v); a.vx = v.fx * v.v * 0.6; a.vz = v.fz * v.v * 0.6; a.vy = tirado ? 3 : 0; a.suelo = !tirado && a.y <= F.apoyo(a.x, a.z, a.y) + 0.1; this.P.ev('baja', { a, v }); if (k > 9 && !a.fuera && v.d.tierra && !v.ahogado) this.P.danar(a, (k - 9) * 4, null, 'choque');
  }
  sentar(a, v) { const [f, h] = v.d.asiento; a.x = v.x + v.fx * f; a.z = v.z + v.fz * f; a.y = v.y + h; a.vx = v.fx * v.v; a.vz = v.fz * v.v; a.vy = 0; a.suelo = true; a.nada = false; a.agachado = true; a.corre = false; a.apunta = false; }

  // ---------- Movimiento ----------
  // c.acel y c.giro van de -1 a 1 (giro positivo: izquierda). c.freno: freno de mano.
  mover(v, c, dt) {
    const { P } = this, { terreno: T, fisica: F } = P, d = v.d, agua = P.marea.nivel, bote = !d.tierra, suelo = T.at(v.x, v.z), hondo = agua - (bote ? suelo : v.y); const acel = c && v.sirve ? clamp(c.acel || 0, -1, 1) : 0, giro = c && v.sirve ? clamp(c.giro || 0, -1, 1) : 0, mano = !!c?.freno; v.acel = acel;
    if (v.ex || v.ez) { const x = v.x, z = v.z, g = v.yaw; v.x += v.ex * dt; v.z += v.ez * dt; this.chocar(v); const l = hyp(v.x - x, v.z - z), h = T.at(v.x, v.z), s = l > 1e-4 && h > v.y - 0.3 ? (h - suelo) / l : 0; if (this.clavado(v, x, z) || s > (d.sube || 0.6)) { v.x = x; v.z = z; v.yaw = g; v.ex = v.ez = 0; v.tope = P.t; } else { const q = Math.max(0, 1 - ((bote && hondo > CALADO ? 3 : 9) + Math.max(0, s) * 7) * dt / (hyp(v.ex, v.ez) || 1)); v.ex *= q; v.ez *= q; } } // empujado
    if (!v.de && !bote && Math.abs(v.v) < 0.05 && !v.aire && !v.ex && !v.ez) { v.v = 0; return; }
    v.giro = lerp(v.giro, giro, Math.min(1, dt * 7)); let max = d.max;
    if (bote) {
      const y0 = v.y, flota = clamp((hondo - 0.15) / (CALADO - 0.15), 0, 1); v.vara = v.de && flota < 0.3;
      if (acel > 0) v.v += d.acel * acel * (1 - v.v / max) * flota * dt; else if (acel < 0) v.v += (v.v > 0 ? d.freno : d.acel * (1 + v.v / d.atras)) * acel * flota * dt;
      if (acel && flota < 0.5) { const s = Math.sign(acel), h1 = agua - T.at(v.x + v.fx * s * 2.5, v.z + v.fz * s * 2.5); if (h1 > hondo) v.v = lerp(v.v, 1.4 * s, Math.min(1, dt * 3)); } // varada: se la empuja hacia lo hondo
      v.v -= v.v * Math.min(1, dt * ((acel ? 0.1 : 0.45) + (mano ? 1.5 : 0) + (1 - flota) * 6)); v.aire = false; v.y = lerp(v.y, Math.max(v.roto ? -99 : agua, suelo + 0.05) - (v.hunde ? v.hunde * 1.4 : 0), Math.min(1, dt * 7)); if (v.y > y0) { const t = this.techo(v, y0); if (v.y > t) { v.y = Math.max(y0, t); if (!v.roto && agua - v.y > 0.8) this.hundir(v); } }
    } else if (!v.aire) {
      const nx = this.cuesta(v); v.v -= nx * 7 * dt; if (hondo > 0.35) max *= 0.55; if (v.v > d.max) v.v -= (v.v - d.max) * 1.5 * dt;
      if (acel > 0) v.v += (v.v < 0 ? d.freno : d.acel * Math.max(0, 1 - v.v / max)) * acel * dt; else if (acel < 0) v.v += (v.v > 0 ? d.freno : d.acel * 0.7 * Math.max(0, 1 + v.v / d.atras)) * acel * dt;
      const roce = (acel ? 0.25 : 1.9) + (mano || !v.de ? 9 : 0) + (hondo > 0.35 ? 3 : 0); v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), roce * dt);
    }
    // Giro como el de una bicicleta, con un tope de agarre que baja al frenar con la mano (derrapa).
    if (!v.aire && Math.abs(v.v) > 0.05) { let w = Math.abs(v.v) / d.eje * Math.tan(v.giro * d.giro * (1 - 0.35 * Math.abs(v.v) / d.max)), t = d.lat * (mano ? 1.7 : 1) / Math.max(3, Math.abs(v.v)); w = clamp(w, -t, t) * Math.sign(v.v); if (bote) w = clamp(v.giro * (0.35 + Math.abs(v.v) * 0.1), -1.05, 1.05) * Math.sign(v.v || 1); v.yaw += w * dt; v.w = w; } else v.w = 0;
    // Avance con choques
    const D = v.v * dt, n = Math.max(1, Math.ceil(Math.abs(D) / 0.25)), x0 = v.x, z0 = v.z; let golpe = 0;
    for (let i = 0; i < n; i++) {
      const px = v.x, pz = v.z, h0 = T.at(px, pz), s = Math.sign(D) || 1; v.x = clamp(v.x + v.fx * D / n, 8 - HALF, HALF - 8); v.z = clamp(v.z + v.fz * D / n, 8 - HALF, HALF - 8);
      const h1 = T.at(v.x + v.fx * s * d.l * 0.4, v.z + v.fz * s * d.l * 0.4), hb = T.at(v.x, v.z);
      if (bote ? hb > agua - 0.05 && hb > h0 && !v.hunde : hb - h0 > 1e-4 && (h1 - hb) / (d.l * 0.4) > d.sube && hb > v.y - 0.3) { v.x = px; v.z = pz; if (bote) v.v *= 0.5; else golpe = Math.max(golpe, Math.abs(v.v) * 0.7); break; }
      const q = this.chocar(v); if (q > 0) { golpe = Math.max(golpe, q); if (q > Math.abs(v.v) * 0.6) break; }
    }
    if (golpe > 0) { const k = Math.min(Math.abs(v.v), golpe); v.v -= Math.sign(v.v) * k * 1.12; if (k > 4.5 && P.t - v.tGolpe > 0.35) { v.tGolpe = P.t; P.ev('choca', { v, k }); this.danar(v, (k - 4) * d.choque, v.ultimo); if (v.de && k > 11) P.danar(v.de, (k - 11) * 3.2, null, 'choque'); } }
    v.rueda += v.v * dt / 0.36;
    if (!bote) this.apoyar(v, dt, hyp(v.x - x0, v.z - z0) / dt);
    this.inclinar(v, Math.min(1, dt * (v.aire ? 1.5 : 10))); if (v.de && Math.abs(v.v) > 3) this.arrollar(v);
  }
  // Hasta dónde puede subir un bote sin meterse en lo que tiene encima.
  techo(v, y0) { let y = Infinity; for (const [a, r] of v.d.c) y = Math.min(y, this.P.fisica.techoDe(v.x + v.fx * a, v.z + v.fz * a, r, y0 + v.d.alto - 0.03)); return y - v.d.alto - 0.01; }
  piso(v, f = 0, s = 0) { const x = v.x + v.fx * f - v.fz * s, z = v.z + v.fz * f + v.fx * s; return this.P.fisica.apoyo(x, z, v.y - 0.15); }
  cuesta(v) { const f = v.d.l * 0.38; return (this.piso(v, f) - this.piso(v, -f)) / (2 * f); }
  apoyar(v, dt, vel) {
    const f = v.d.l * 0.38, h = Math.max((this.piso(v, f) + this.piso(v, -f)) / 2, this.piso(v)), y0 = v.y; v.vy -= 15 * dt; const y1 = v.y + v.vy * dt;
    if (y1 <= h + (v.aire ? 0 : 0.06 + vel * dt * 0.12)) { const cae = Math.min(0, this.cuesta(v) * v.v) - v.vy; v.y = v.aire || h > y0 ? h : Math.max(h, y0 - (4 + vel) * dt); v.vy = clamp((v.y - y0) / dt, -30, 6.5) * 0.92; if (v.aire && cae > 5) { this.P.ev('choca', { v, k: cae * 0.6, salto: true }); if (cae > 11) { this.danar(v, (cae - 11) * 9, null); if (v.de) this.P.danar(v.de, Math.max(0, cae - 14) * 6, null, 'choque'); } } v.aire = false; }
    else { v.y = y1; v.aire = true; }
  }
  inclinar(v, k) {
    if (!v.d.tierra) { const T = this.P.terreno, seco = T.at(v.x, v.z) > this.P.marea.nivel - 0.3; v.cab = lerp(v.cab, seco ? Math.atan((T.at(v.x + v.fx * 1.6, v.z + v.fz * 1.6) - T.at(v.x - v.fx * 1.6, v.z - v.fz * 1.6)) / 3.2) : clamp(v.v / v.d.max, 0, 1) * 0.1, k); v.rol = lerp(v.rol, seco ? 0.1 : (v.w || 0) * 0.16, k); return; }
    if (v.aire) return; const f = v.d.l * 0.38, s = Math.max(0.5, v.d.w * 0.42); v.cab = lerp(v.cab, Math.atan((this.piso(v, f) - this.piso(v, -f)) / (2 * f)), k); const r = clamp(Math.atan((this.piso(v, 0, s) - this.piso(v, 0, -s)) / (2 * s)), -0.6, 0.6); // positivo: lado izquierdo más bajo
    v.rol = lerp(v.rol, v.tipo === 'chicharra' ? (v.de ? clamp((v.w || 0) * v.v * 0.05, -0.62, 0.62) : r + 0.2) : r - (v.w || 0) * v.v * 0.007, k);
  }
  // Empujado desde (x, z): ¿quedó metido en una pared o del otro lado?
  clavado(v, x, z) { const F = this.P.fisica, y0 = v.y + (v.d.tierra ? 0.36 : -0.3), y1 = v.y + v.d.alto; return v.d.c.some(([a, r]) => [0.5, 1].some(k => F.sacar({ x: x + (v.x - x) * k + v.fx * a, z: z + (v.z - z) * k + v.fz * a }, r * 0.6, y0, y1))); }
  // Saca al vehículo de paredes, árboles, rocas y otros vehículos. Devuelve la velocidad que frenó el golpe.
  chocar(v) {
    const F = this.P.fisica, d = v.d, y0 = v.y + (d.tierra ? 0.36 : -0.3), y1 = v.y + d.alto; let mx = 0, mz = 0, par = 0, f = 0; const s = Math.sign(v.v) || 1;
    const suma = (dx, dz, adel) => { mx += dx; mz += dz; const l = hyp(dx, dz) || 1; f = Math.max(f, -(dx / l * v.fx + dz / l * v.fz) * s); par += adel * (dx * -v.fz + dz * v.fx); };
    for (const [a, r] of d.c) { const q = { x: v.x + v.fx * a, z: v.z + v.fz * a }, x = q.x, z = q.z; if (F.sacar(q, r, y0, y1)) suma(q.x - x, q.z - z, a); }
    for (const o of this.l) { if (o === v || Math.abs(o.y - v.y) > 1.4 || hyp(o.x - v.x, o.z - v.z) > 5.5 || o.hunde > 0.4) continue; for (const [a, r] of d.c) for (const [b, p] of o.d.c) { const dx = v.x + v.fx * a - o.x - o.fx * b, dz = v.z + v.fz * a - o.z - o.fz * b, l = hyp(dx, dz) || 0.01, m = r + p - l; if (m > 0) { const ux = dx / l, uz = dz / l, w = o.de ? 0.5 : this.P.t - (o.tope ?? -9) < 0.1 ? 1 : PESO[o.tipo] / (PESO[o.tipo] + PESO[v.tipo]), g = -(ux * v.fx + uz * v.fz) * v.v, k = o.de ? Math.min(g, g + (ux * o.fx + uz * o.fz) * o.v) : g + ux * o.ex + uz * o.ez, f0 = f; suma(ux * m * w, uz * m * w, a); f = Math.max(f0, Math.max(0, k) * (o.de ? 1 : w) / Math.max(0.1, Math.abs(v.v))); if (k > 0 && !o.de) { o.ex -= ux * k * (1 - w) * 1.1; o.ez -= uz * k * (1 - w) * 1.1; } if (k > 4.5 && this.P.t - o.tGolpe > 0.35) { o.tGolpe = this.P.t; this.danar(o, (k - 4) * o.d.choque, v.de); } } } }
    if (!mx && !mz) return 0; const m = Math.min(1, 0.6 / (hyp(mx, mz) || 1)); v.x += mx * m; v.z += mz * m; v.yaw -= clamp(par * 0.05, -0.05, 0.05); return Math.max(0, f) * Math.abs(v.v);
  }
  // Gente en el camino
  arrollar(v) {
    const { P } = this, s = Math.sign(v.v); for (const b of P.gente) {
      if (b === v.de || b.fuera || b.cayendo || b.en || Math.abs(b.y - v.y) > 1.6 || (v.de && this.P.amigos(b, v.de))) continue; if (this.afuera(v, b.x, b.z) > 0.42 || P.t - (b.tArrolla ?? -9) < 0.7) continue; const dx = b.x - v.x, dz = b.z - v.z, l = hyp(dx, dz) || 1, k = Math.max(0, (dx * v.fx + dz * v.fz) / l * s) * Math.abs(v.v); if (k < 4.5) continue;
      b.tArrolla = P.t; const lado = Math.sign(dx * -v.fz + dz * v.fx) || 1; b.vx = v.fx * v.v * 0.9 - v.fz * lado * 4; b.vz = v.fz * v.v * 0.9 + v.fx * lado * 4; b.vy = 4.5; b.suelo = false; v.v *= 0.86; P.ev('arrolla', { a: b, v }); P.danar(b, (k - 3) * (v.tipo === 'catanga' ? 6.5 : 4.6), v.de, v.tipo);
    }
  }
  // A pie no se atraviesan los vehículos.
  estorbar(a) {
    for (const v of this.l) { if (v === a.en || v.hunde > 0.4 || Math.abs(v.y - a.y) > 1.4 || hyp(v.x - a.x, v.z - a.z) > 3.6) continue; const dx = a.x - v.x, dz = a.z - v.z, f = dx * v.fx + dz * v.fz, s = dx * -v.fz + dz * v.fx, L = v.d.l / 2 + 0.32 - Math.abs(f), W = v.d.w / 2 + 0.32 - Math.abs(s); if (L <= 0 || W <= 0) continue; const x = a.x, z = a.z, mx = Math.min(0.25, Math.min(L, W)); if (W < L) { const q = Math.sign(s) || 1; a.x -= v.fz * q * mx; a.z += v.fx * q * mx; } else { const q = Math.sign(f) || 1; a.x += v.fx * q * mx; a.z += v.fz * q * mx; } if (!this.P.fisica.cabe(a, a.y, a.agachado ? 1.22 : 1.78)) { a.x = x; a.z = z; } }
  }

  // Los vehículos sin conductor tapan sus celdas mientras dura una búsqueda de camino, a pie o al volante de n.
  tapando(f, n = null) {
    const R = this.P.rutas, mapa = n && n.d.tierra ? R.ancho : R.no, m = n ? n.d.w / 2 + 0.4 : 0.45, t = [];
    for (const v of this.l) { if (v.de || v === n || v.hunde > 0.4) continue; const r = v.d.l / 2 + m + 0.6; for (let x = Math.floor(v.x - r) + 0.5; x < v.x + r; x++) for (let z = Math.floor(v.z - r) + 0.5; z < v.z + r; z++) { const o = celda(x, z); if (!mapa[o] && this.afuera(v, x, z) < m) { mapa[o] = 1; t.push(o); } } }
    const q = f(); for (const o of t) mapa[o] = 0; return q;
  }

  // ---------- Daño ----------
  // Rayo contra la carrocería (o contra todo el alto, para la cámara). Devuelve { v, t } del más cercano.
  tocar(x, y, z, dx, dy, dz, max, salvo, entero) {
    let r = null; for (const v of this.l) {
      if (v === salvo || v.hunde > 0.5) continue; const ex = v.x - x, ez = v.z - z, pr = ex * dx + ez * dz; if (pr < -3 || pr > max + 3) continue; const ox = -ex, oz = -ez, fx = v.fx, fz = v.fz; let a = 0, b = max;
      for (const [o, q, h0, h1] of [[ox * fx + oz * fz, dx * fx + dz * fz, -v.d.l / 2, v.d.l / 2], [-ox * fz + oz * fx, -dx * fz + dz * fx, -v.d.w / 2, v.d.w / 2], [y - v.y, dy, v.d.y0, entero ? v.d.alto : v.d.y1]]) { if (Math.abs(q) < 1e-6) { if (o < h0 || o > h1) { a = 1; b = 0; break; } continue; } let p = (h0 - o) / q, w = (h1 - o) / q; if (p > w) [p, w] = [w, p]; if (p > a) a = p; if (w < b) b = w; }
      if (a <= b && a > 0 && a < max) { max = a; r = { v, t: a }; }
    } return r;
  }
  danar(v, n, de) {
    if (v.roto || v.hunde || n <= 0 || (de && v.de && this.P.amigos(de, v.de))) return; if (de) { v.ultimo = de; v.tUltimo = this.P.t; if (v.de && de !== v.de && v.de.mente) v.de.mente.sentir(de); } v.vida -= n; if (v.vida > 0 || v.fuego) return; v.vida = 0;
    if (v.d.tierra) { v.fuego = 0.001; this.P.ev('arde', { v }); } else if (this.P.marea.nivel - this.P.terreno.at(v.x, v.z) < 0.4) { v.roto = true; this.P.ev('choca', { v, k: 10 }); if (v.de) this.bajar(v.de); } else this.hundir(v);
  }
  hundir(v) { if (v.hunde) return; v.hunde = 0.001; v.vida = 0; this.P.ev('hunde', { v, a: v.de }); if (v.de) this.bajar(v.de); }

  // ---------- Paso general: lo que ocurre haya o no alguien manejando ----------
  paso(dt) {
    const { P } = this, agua = P.marea.nivel, T = P.terreno;
    for (const v of this.l) {
      if (!v.de) this.mover(v, null, dt); const hondo = agua - (v.d.tierra ? v.y : T.at(v.x, v.z));
      if (v.fuego) { v.fuego += dt; if (hondo > 0.9) { v.fuego = 0; v.roto = v.ahogado = true; if (v.de) this.bajar(v.de); } else if (v.fuego > 2.6) { v.fuego = 0; v.roto = true; if (v.de) this.bajar(v.de, true); P.explotar(v.x, v.y + 0.7, v.z, 6, 70, P.t - (v.tUltimo ?? -99) < 12 ? v.ultimo : null, 'estalla', v); } }
      if (v.hunde) v.hunde = Math.min(3, v.hunde + dt * 0.5);
      if (v.d.tierra) { if (!v.ahogado && agua - v.y > AHOGA) { v.ahogado = true; if (!v.roto) P.ev('ahoga', { v }); } if (v.de && agua - v.y > AHOGA + 0.1) this.bajar(v.de); }
      else if (v.de && !v.hunde && hondo > CALADO) { const a = v.de; a.tBote = (a.tBote || 0) + dt; v.vida -= GOTEO[Math.min(P.marea.fase, 6)] * (1 + Math.max(0, a.tBote - 60) / 30) * dt; if (v.vida <= 0) this.hundir(v); }
    }
  }
}
