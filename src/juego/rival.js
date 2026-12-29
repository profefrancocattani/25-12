// Cerebro de cada rival: mira, escucha, junta cosas, escapa de la marea y pelea.
import { clamp, hyp, angDiff, yawTo, lerp } from './util.js';
import { ARMAS, BALAS } from './datos.js';
import { CALADO } from './vehiculos.js';

// Ajustes de ritmo, elegidos con tools/sim.mjs para que la pelea final caiga con el agua cerca de la cumbre.
export const AJ = { vista: 14, crece: 0.06, error: 0.105, dano: 0.33 };

export class Mente {
  constructor(a, P) {
    const R = P.R; this.a = a; this.P = P; this.R = R; this.garra = R.range(0.25, 1); this.pulso = R.range(0.85, 1.25); this.tPensar = R() * 0.2; this.lado = R() < 0.5 ? -1 : 1; this.tLado = 0; this.obj = null; this.tVer = 0; this.visto = null; this.tVisto = -99; this.oido = null; this.ruta = null; this.meta = null; this.metaQue = ''; this.tRuta = 0; this.tTrab = 0; this.rafaga = 0; this.pausa = 0; this.vetos = new Map(); this.tAgacha = 0; this.saltar = 0; this.yawM = a.yaw; this.ctl = { x: 0, z: 0 }; this.nave = null; this.tNave = 25 + R() * 30; this.pies = R.range(0.3, 1);
  }
  sentir(de) { if (de.fuera || this.P.amigos(this.a, de)) return; if (!this.obj || this.P.t - this.tVisto > 0.6) { this.obj = de; this.visto = [de.x, de.y, de.z]; this.tVisto = this.P.t; this.tVer = Math.min(this.tVer, 0.1); } this.tHeal = this.P.t + 1.5; }
  armado() { const a = this.a; return a.ranuras.some(r => r && r.n + a.balas[ARMAS[r.id].bala] > 0); }
  mejorArma(d) { const a = this.a; let b = 2, v = -9; a.ranuras.forEach((r, i) => { if (!r) return; const w = ARMAS[r.id], n = r.n + a.balas[w.bala]; if (!n) return; const q = w.nivel - Math.abs(Math.log((d + 4) / (w.pref + 4))) * 4 - (d > w.alcance * 0.8 ? 6 : 0) - (r.n ? 0 : 1.5) + (i === a.cur ? 0.8 : 0); if (q > v) { v = q; b = i; } }); return b; }

  mirar() {
    const { a, P } = this, ojo = P.ojos(a), lej0 = Math.min(a.visor ? 120 : 92, (P.batalla ? 72 : AJ.vista) + P.t * AJ.crece + (P.t - a.ultimoDano < 5 ? 40 : 0)), lej = lej0 * P.clima.vista, lejT = lej0 * P.clima.tiro; let mejor = null, mv = 1e9; const c = [];
    for (const b of P.gente) { if (b === a || b.fuera || b.cayendo || P.amigos(a, b)) continue; const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz); if (d > lejT) continue; const tiro = P.t - b.visto < 1.2; let al = lej; if (b.agachado && !b.en) al *= 0.55; else if (!b.corre && Math.hypot(b.vx, b.vz) < 1) al *= 0.75; if (tiro) al = lejT; if (d > al) continue; if (Math.abs(angDiff(yawTo(dx, dz), a.yaw)) > (d < 7 ? 3 : 1.15) && b !== this.obj) continue; c.push([d * (b === this.obj ? 0.7 : 1) * (b === a.agresor ? 0.7 : 1), b]); }
    c.sort((p, q) => p[0] - q[0]); for (const [d, b] of c.slice(0, 3)) if (P.fisica.ve(a.x, ojo, a.z, b.x, b.y + (b.en ? 0.95 : b.agachado ? 0.8 : 1.35), b.z)) { if (d < mv) { mv = d; mejor = b; } break; }
    if (mejor) { if (mejor !== this.obj) { this.tVer = 0; this.obj = mejor; } this.visto = [mejor.x, mejor.y, mejor.z]; this.tVisto = P.t; this.veo = true; } else this.veo = false;
    for (const r of P.ruidos) if (r.de !== a && P.t - r.t < 0.3 && !(r.de && P.amigos(a, r.de))) { const d = hyp(r.x - a.x, r.z - a.z); if (d < 45 + P.marea.fase * 18) this.oido = { x: r.x, z: r.z, t: P.t, d }; }
  }
  quiere(b) {
    const a = this.a, R = a.ranuras; switch (b.k) {
      case 'arma': { const n = ARMAS[b.id].nivel; if (!R[0] && !R[1]) return 40 + n; if (R.some(r => r && r.id === b.id)) return 0; if (!R[0] || !R[1]) return 12 + n; const m = Math.min(ARMAS[R[0].id].nivel, ARMAS[R[1].id].nivel); return n > m + 1 ? 6 + n : 0; }
      case 'bala': { const u = R.some(r => r && ARMAS[r.id].bala === b.id); const n = a.balas[b.id]; if (n >= BALAS[b.id].max) return 0; return u ? (n < 20 ? 14 : n < 60 ? 5 : 0) : 0; }
      case 'chaleco': return a.chaleco < b.n * 100 - 20 ? 16 : 0; case 'yelmo': return a.yelmo ? 0 : 9; case 'patas': return a.patas ? 0 : 6; case 'visor': return a.visor ? 0 : 4; case 'mate': return a.mate < 3 ? (a.vida < 60 ? 14 : 6) : 0; case 'botiquin': return a.botiquin < 2 ? 11 : 0; case 'boya': return a.boya < 2 ? 5 : 0;
    } return 0;
  }
  buscarCosa() {
    const { a, P } = this, arm = this.armado(), lim = arm && P.batalla?.plan ? P.batalla.plan.junta(a) : null, max = !arm ? 170 : P.batalla ? (lim ? lim[0] : 14) : 58, L = P.marea.nivel, prox = P.marea.proximo, apuro = P.marea.falta < 14; let r = null, mv = 0;
    for (const b of P.botin) { if (b.alto || b.ido) continue; const d = hyp(b.x - a.x, b.z - a.z); if (d > max || (this.vetos.get(b.i) || 0) > P.t) continue; if (lim?.[1] && hyp(b.x - lim[1][0], b.z - lim[1][1]) > lim[1][2]) continue; /* con plan, lo que queda fuera del lugar del grupo no se va a buscar */ const h = P.terreno.at(b.x, b.z); if (L - h > 0.9 || (apuro && h < prox)) continue; const q = this.quiere(b); if (!q) continue; const o = b.va; if (o && o !== a && P.batalla && !o.fuera && o.mente?.cosa === b && P.amigos(a, o) && hyp(b.x - o.x, b.z - o.z) < d) continue; /* ya va alguien del bando que está más cerca */ const v = q / (d + 7); if (v > mv) { mv = v; r = b; } }
    for (const c of P.cajones) if (!c.abierto && arm && P.t - c.t > 7) { const d = hyp(c.x - a.x, c.z - a.z); if (d < 75 && this.garra > 0.4 && (this.vetos.get(c.i) || 0) < P.t) { const v = 26 / (d + 7); if (v > mv) { mv = v; r = c; } } } if (r && P.batalla) r.va = a; return r;
  }
  ir(x, z, que, cerca = 1) {
    const P = this.P, a = this.a; if (this.meta && this.metaQue === que && hyp(this.meta[0] - x, this.meta[1] - z) < 2.5 && this.ruta) return true;
    if (P.cupoRutas <= 0) return false; P.cupoRutas--; this.meta = [x, z]; this.metaQue = que; this.cerca = cerca; this.ruta = P.garage.tapando(() => P.rutas.buscar(a.x, a.z, x, z, P.marea.nivel, a.y)); this.ir_ = 0; this.tRuta = P.t; this.tTrab = 0; if (!this.ruta) { this.meta = null; return false; } return true;
  }
  // Al refugio: si es un techo con escalera, primero al pie y después peldaño a peldaño.
  alRefugio() { const r = this.refugio, t = r[2]; if (!t) return this.ir(r[0], r[1], 'marea', 1.5); if (this.metaQue === 'techo' && this.ruta) return true; if (this.ir(t.pie[0], t.pie[1], 'techo', 0.8) && this.ruta.llega) this.ruta.push(...t.sube); return true; }
  soltarRuta() { this.ruta = null; this.meta = null; }
  andar(c, dt) {
    const { a, P } = this; if (!this.ruta) return true; let w = this.ruta[this.ir_]; while (w) { const L = hyp(w[0] - a.x, w[1] - a.z), q = this.ruta[this.ir_ + 1]; if (L >= (q ? 0.75 : this.cerca) || (q && L > 0.3 && !P.rutas.tramo(a.x, a.z, q[0], q[1], -99))) break; w = this.ruta[++this.ir_]; } // corta la esquina solo si el paso está libre
    if (!w) { if (this.cosa && this.metaQue === 'c' + this.cosa.i) this.vetos.set(this.cosa.i, P.t + 40); this.soltarRuta(); return true; } // llegó: si no lo pudo tomar, busca otra cosa
    const dx = w[0] - a.x, dz = w[1] - a.z, d = hyp(dx, dz) || 1; c.x = dx / d; c.z = dz / d; this.yawM = yawTo(dx, dz);
    this.tTrab += dt; if (this.tTrab > 0.9) { const m = this.rU === this.ruta && this.iU === this.ir_ ? this.dU - d : 9; this.rU = this.ruta; this.iU = this.ir_; this.dU = d; this.tTrab = 0; if (m < 0.5) { // cuenta cuánto se acercó al próximo punto, no cuánto se movió
      this.trabas = (this.trabas || 0) + 1; c.salta = true; if (this.trabas > 1) { this.desvio = P.t + 0.5; this.lado *= -1; } if (this.trabas > 3) { if (this.cosa) this.vetos.set(this.cosa.i, P.t + 25); this.trabas = 0; this.soltarRuta(); return true; } } else this.trabas = 0; }
    if (this.desvio > P.t) { const s = this.lado; [c.x, c.z] = [c.x * 0.3 - c.z * s, c.z * 0.3 + c.x * s]; } return false;
  }
  destino() { // un punto seco, preferentemente cercano y no siempre el mismo
    const { a, P, R } = this; let b = null, m = 1e9; if (P.marea.fase >= 5) for (const t of P.isla.altos) if (hyp(t.x - P.isla.cumbre.x, t.z - P.isla.cumbre.z) < 24 && R() < 0.6) return [t.x, t.z, t]; // con el agua cerca de la cumbre, un techo vale
    for (let i = 0; i < 9; i++) { const s = R.pick(P.seco), d = hyp(s[0] - a.x, s[1] - a.z) * R.range(0.6, 1.5); if (d < m) { m = d; b = s; } } return b;
  }

  pensar(dt) {
    const { a, P, R } = this, c = this.ctl; c.x = c.z = 0; c.salta = c.corre = c.agacha = c.dispara = c.apunta = c.recarga = c.boya = false; c.sube = c.freno = false; c.acel = c.giro = 0; c.usa = null; c.ranura = null; c.mira = null; c.error = 0; c.yaw = undefined; c.pitch = 0;
    if (a.cayendo) return c;
    this.tPensar -= dt; const M = P.marea, h = P.terreno.at(a.x, a.z), T = this.obj && !this.obj.fuera ? this.obj : (this.obj = null);
    if (this.tPensar <= 0) { this.tPensar = R.range(0.13, 0.22); this.mirar(); if (!a.en) this.plan(h); this.separa(); }
    if (a.en) return this.conducir(c, dt);
    const O = this.obj, d = O ? hyp(O.x - a.x, O.z - a.z) : 1e9; if (O && this.veo) this.tVer += dt; else this.tVer = Math.max(0, this.tVer - dt * 0.6); void T;
    const enAgua = a.nada, corriendo = this.modo === 'marea' || this.modo === 'huye';
    if (O && this.veo && !enAgua && d < 130 && (this.armado() || d < 9)) this.pelear(c, O, d, dt, corriendo);
    else {
      const llego = this.andar(c, dt); if (this.modo === 'nave' && this.nave && P.garage.afuera(this.nave, a.x, a.z) < 2) c.sube = true; c.corre = this.modo !== 'curar' && (corriendo || this.modo === 'nave' || this.modo === 'cosa' || this.modo === 'caza' || this.modo === 'ronda'); const w = P.arma(a), W = ARMAS[w.id];
      if (!W.golpe && w.n < W.carga * 0.5 && a.balas[W.bala] > 0 && !a.tRec) c.recarga = true; else if (a.cur === 2 || (!w.n && !a.balas[W.bala])) { const i = this.mejorArma(20); if (i !== a.cur) c.ranura = i; }
      if (this.modo === 'curar') { c.x *= 0; c.z *= 0; c.agacha = true; c.usa = a.vida < 45 && a.botiquin ? 'botiquin' : a.mate ? 'mate' : a.botiquin ? 'botiquin' : null; }
      if (O && !this.veo && P.t - this.tVisto < 3 && this.modo !== 'marea') this.yawM = yawTo(this.visto[0] - a.x, this.visto[2] - a.z); else if (llego && this.modo === 'espera') { this.yawM += Math.sin(P.t * 0.7 + a.id) * dt * 1.4; if (a.escolta && a.id % 2 && P.batalla?.orden.q === 'defender') c.agacha = true; }
      if (enAgua && !this.ruta && P.cupoRutas > 0) { const s = this.destino(); this.ir(s[0], s[1], 'marea'); }
    }
    if (c.yaw === undefined) a.yawD = this.yawM; const g = angDiff(a.yawD ?? this.yawM, a.yaw), vel = (O && this.veo ? 7.5 : 5) * dt; c.yaw = a.yaw + clamp(g, -vel, vel); if (this.sx || this.sz) { c.x += this.sx; c.z += this.sz; } this.apartarse(c); return c;
  }
  // Entre compañeros se abren un poco para no quedar uno dentro del otro
  separa() {
    const { a, P } = this; this.sx = this.sz = 0; if (!P.batalla || a.en || a.nada || a.usa || this.modo === 'curar') return; // para curarse hay que estar quieto
    for (const b of P.gente) {
      if (b === a || b.fuera || b.en || b.cayendo || b.bando !== a.bando || Math.abs(b.y - a.y) > 1) continue; let dx = a.x - b.x, dz = a.z - b.z, d = hyp(dx, dz); if (d > 0.7) continue;
      if (d < 0.02) { dx = Math.cos(a.id * 2.4); dz = Math.sin(a.id * 2.4); d = 1; } const f = (0.7 - Math.min(d, 0.7)) / 0.7 * 0.6 + 0.1; this.sx += dx / d * f; this.sz += dz / d * f;
    }
    const m = hyp(this.sx, this.sz); if (m > 0.7) { this.sx *= 0.7 / m; this.sz *= 0.7 / m; }
  }
  // Si viene un vehículo de frente, corre hacia un costado.
  apartarse(c) {
    const { a, P } = this; for (const v of P.garage.l) {
      if (!v.de || Math.abs(v.v) < 7) continue; const s = Math.sign(v.v), dx = a.x - v.x, dz = a.z - v.z, f = (dx * v.fx + dz * v.fz) * s, l = dx * -v.fz + dz * v.fx; if (f < 0 || f > 24 || Math.abs(l) > 2.6) continue;
      if (this.susto?.v !== v || P.t > this.susto.fin) this.susto = { v, t: P.t + (Math.abs(angDiff(yawTo(-dx, -dz), a.yaw)) < 1.15 ? 0.35 : 0.75) * (1.3 - this.pies * 0.6) }; this.susto.fin = P.t + 1; if (P.t < this.susto.t) return; // tarda en reaccionar, y más si viene de atrás
      const q = Math.sign(l) || 1; c.x = -v.fz * q; c.z = v.fx * q; c.corre = true; c.agacha = false; c.usa = null; return;
    }
  }
  plan(h) {
    const { a, P, R } = this, M = P.marea, arm = this.armado(); if (P.ganador) return;
    // 1. La marea manda
    const sirve = r => M.fase >= 6 || (r[2] ? r[2].y : P.terreno.at(r[0], r[1])) >= M.proximo + 0.4, arriba = M.fase >= 5 && a.y > h + 2.5;
    if (this.modo === 'marea' && this.ruta && this.faseR === M.fase && sirve(this.refugio)) return; // ya va en camino: no cambia de idea a cada paso
    const mis = P.batalla?.mision, seco = arriba || (mis ? h > M.nivel : M.fase >= 5 ? h > M.cima - 2.5 && h > M.nivel : h > M.proximo + 0.6 && P.enSeco(a.x, a.z)); /* en una misión la batalla termina cuando sube el agua: no hace falta irse antes */ // al final, estar en la cumbre alcanza
    const cruza = a.nada && this.metaQue === 'frente' && this.ruta?.llega && !M.subiendo && M.falta > 10; // a mitad de un cruce corto, lo termina
    if ((!seco || a.nada) && !cruza) {
      if (!this.refugio || this.faseR !== M.fase || !sirve(this.refugio)) { this.refugio = this.destino(); this.faseR = M.fase; }
      const D = hyp(this.refugio[0] - a.x, this.refugio[1] - a.z) + (this.refugio[2] && a.y < this.refugio[2].y - 1 ? 12 : 0), margen = D / 5.5 + 10 - this.garra * 5; if (a.nada || ((D > 2.5 || (M.fase < 6 && h < M.proximo + 0.2)) && (M.subiendo || M.falta < margen || M.fase >= 5))) { this.cosa = null; if (this.aLaNave(this.refugio[0], this.refugio[1], D)) return; this.modo = 'marea'; this.alRefugio(); return; }
    }
    // 2. Curarse o escapar
    const heridas = a.vida < 62 && (a.mate || a.botiquin); const pel = this.veo || P.t - a.ultimoDano < 1.6; if (a.usa && !this.veo) { this.modo = 'curar'; return; }
    if (heridas && !pel) { this.modo = 'curar'; this.soltarRuta(); return; }
    if (this.obj && this.veo && !arm && hyp(this.obj.x - a.x, this.obj.z - a.z) < 45) { const b = this.buscarCosa(); if (b && b.k === 'arma') { this.modo = 'huye'; this.cosa = b; this.ir(b.x, b.z, 'c' + b.i, 0.5); return; } if (this.obj.cur === 2 || this.garra > 0.75) { this.modo = 'caza'; this.ir(this.obj.x, this.obj.z, 'caza', 1); return; } if (this.modo !== 'huye' || !this.ruta) { const s = this.destino(); this.modo = 'huye'; this.ir(s[0], s[1], 'huye', 2); } return; }
    if (heridas && this.veo && a.vida < 48 && this.garra < 0.8 && hyp(this.obj.x - a.x, this.obj.z - a.z) > 9) { if (this.modo !== 'huye' || !this.ruta) { let b = null, m = -1; for (let i = 0; i < 8; i++) { const q = R.pick(P.seco), d = hyp(q[0] - a.x, q[1] - a.z), away = hyp(q[0] - this.obj.x, q[1] - this.obj.z) - d; if (d < 70 && away > m) { m = away; b = q; } } if (b) { this.modo = 'huye'; this.ir(b[0], b[1], 'huye' + (P.t | 0), 2); return; } } else return; }
    // 3. Perseguir a quien se perdió de vista
    const at = P.batalla?.atado(a), fuera = (x, z) => !!at && hyp(x - at[0], z - at[1]) > at[2]; // quien tiene una orden no se va lejos detrás de un rival
    if (this.obj && !this.veo && arm && P.t - this.tVisto < 2 + this.garra * 6 && this.garra > 0.4 && !fuera(this.visto[0], this.visto[2])) { if (hyp(this.visto[0] - a.x, this.visto[2] - a.z) < 1.6) { this.obj = null; this.soltarRuta(); } else { this.modo = 'caza'; this.ir(this.visto[0], this.visto[2], 'caza', 1.2); return; } }
    if (this.veo && arm) { this.modo = 'pelea'; if (at?.[3] && hyp(at[0] - a.x, at[1] - a.z) > at[2] + 2 && !(this.ruta && this.meta && hyp(this.meta[0] - at[0], this.meta[1] - at[1]) < 13)) { const q = P.batalla.objetivo(this); if (q) this.ir(q[0], q[1], 'frente', 1.5); } return; } if (arriba) { this.modo = 'espera'; this.tEspera = P.t + 2; this.soltarRuta(); return; }
    // 4. Juntar cosas
    if (this.cosa && !this.cosa.ido && !this.cosa.abierto && this.ruta && this.modo === 'cosa') return; this.cosa = this.buscarCosa();
    if (this.cosa) { this.modo = 'cosa'; if (this.ir(this.cosa.x, this.cosa.z, 'c' + this.cosa.i, 0.45) && !this.ruta.llega) { this.vetos.set(this.cosa.i, P.t + 40); this.soltarRuta(); } return; }
    // 5. Ir hacia los tiros o hacia un lugar seco
    if (arm && this.oido && P.t - this.oido.t < 5 && P.t > 40 && this.garra > 0.55 && P.t > (this.tOido || 0) && !fuera(this.oido.x, this.oido.z)) { this.modo = 'caza'; if (this.ir(this.oido.x, this.oido.z, 'oido', 6)) this.tOido = P.t + 6; return; }
    if (P.batalla && this.alFrente()) return;
    if (this.ruta && (this.modo === 'ronda' || this.modo === 'caza')) return; if (this.modo === 'espera' && P.t < this.tEspera) return;
    if (this.modo === 'ronda' && R() < 0.45 - this.garra * 0.35) { this.modo = 'espera'; this.tEspera = P.t + R.range(1.5, 5); return; } const s = this.destino(); if (P.t > this.tNave && this.pies < 0.85 && this.aLaNave(s[0], s[1], hyp(s[0] - a.x, s[1] - a.z))) return; this.modo = 'ronda'; this.ir(s[0], s[1], 'ronda', 2);
  }
  // En la batalla: va al puesto que le toca, o detrás de quien acompaña, y ahí se planta un rato mirando hacia el otro bando.
  alFrente() {
    const { a, P, R } = this, q = P.batalla.objetivo(this); if (!q) return false; const d = hyp(q[0] - a.x, q[1] - a.z);
    if (d < q[2]) { if (this.modo !== 'espera') { this.modo = 'espera'; this.soltarRuta(); const e = P.batalla.mision?.rumbo(a) || P.batalla.bases[1 - a.bando]; this.yawM = yawTo(e.x - a.x, e.z - a.z) + R.range(-0.7, 0.7); } this.tEspera = P.t + 0.5; return true; }
    if (this.ruta && this.meta && (this.modo === 'ronda' || this.modo === 'caza') && hyp(this.meta[0] - q[0], this.meta[1] - q[1]) < (a.escolta ? 5 : 9)) return true;
    if (P.t > this.tNave && this.pies < 0.6 && !a.escolta && d > 70 && this.aLaNave(q[0], q[1], d)) return true;
    this.modo = 'ronda'; if (this.ir(q[0], q[1], 'frente', 1.5) || P.cupoRutas <= 0) return true; const s = P.batalla.hueco(q[0], q[1], 0.6, 9); return !!s && this.ir(s[0], s[1], 'frente', 2);
  }
  // ---------- Vehículos ----------
  // Busca un vehículo cerca que convenga para llegar a (x, z). Si lo encuentra, va a buscarlo. Los botes, solo si ya está nadando.
  aLaNave(x, z, D) {
    const { a, P } = this, M = P.marea; if (!a.nada && P.batalla?.plan?.junta(a)) return false; /* con plan el grupo va junto y a pie; un bote, solo para salir del agua */ if (this.modo === 'nave' && this.nave && !this.nave.de && this.nave.sirve && this.ruta) return true; if (P.t < (this.tVetoN || 0) || (this.veo && !a.nada) || (!a.nada && D < 55)) return false;
    let r = null, m = a.nada ? 30 : Math.min(46, D * 0.45);
    for (const v of P.garage.l) { if (v.de || !v.sirve || (this.vetos.get('v' + v.i) || 0) > P.t) continue; const d = hyp(v.x - a.x, v.z - a.z), hondo = M.nivel - P.terreno.at(v.x, v.z); if (d >= m || (v.d.tierra ? a.nada || hondo > 0.3 || v.vida < 45 : !a.nada || hondo < CALADO + 0.1 || v.vida < 25)) continue; m = d; r = v; }
    if (!r || P.cupoRutas <= 0) return false; const p = r.d.w / 2 + 0.9, s = (a.x - r.x) * -r.fz + (a.z - r.z) * r.fx > 0 ? 1 : -1; this.nave = r; this.fin = [x, z]; this.soltarRuta(); this.modo = 'nave';
    if (!this.ir(r.x - r.fz * s * p, r.z + r.fx * s * p, 'nave', 0.9) || (!this.ruta.llega && !a.nada)) { this.vetos.set('v' + r.i, P.t + 40); this.soltarRuta(); this.nave = null; return false; } return true;
  }
  // Al volante: sigue la ruta, tira si tiene a alguien a la vista y se baja al llegar o cuando algo sale mal.
  conducir(c, dt) {
    const { a, P } = this, v = a.en, M = P.marea, tierra = v.d.tierra, O = this.obj, d = O ? hyp(O.x - a.x, O.z - a.z) : 1e9;
    const baja = () => { if (Math.abs(v.v) > 5 && !v.fuego) { c.acel = -Math.sign(v.v); c.freno = true; } else { c.sube = true; this.tVetoN = P.t + 14; this.nave = null; this.soltarRuta(); this.modo = 'ronda'; } return c; };
    if (this.vN !== a.tNave) { this.vN = a.tNave; this.rutaN = null; this.tTrN = 0; this.nTr = 0; this.marcha = 0; this.xN = 1e3; if (!this.fin) this.fin = this.destino(); }
    if (O && this.veo) this.tVer += dt; else this.tVer = Math.max(0, this.tVer - dt * 0.6); c.yaw = a.yaw + clamp(angDiff(O && this.veo ? yawTo(O.x - a.x, O.z - a.z) : v.yaw, a.yaw), -6 * dt, 6 * dt);
    const hondo = M.nivel - (tierra ? v.y : P.terreno.at(v.x, v.z)); if (v.fuego || (tierra ? hondo > 0.7 || v.vida < 35 : v.vida < 6)) return baja();
    if (!P.batalla?.mision && M.fase < 6 && P.terreno.at(this.fin[0], this.fin[1]) < M.proximo + 0.4) { const s = this.destino(); this.fin = [s[0], s[1]]; this.rutaN = null; }
    if (hyp(this.fin[0] - v.x, this.fin[1] - v.z) < 9) return baja();
    if (!this.rutaN) { if (P.cupoRutas <= 0) return c; P.cupoRutas--; this.rutaN = P.garage.tapando(() => P.rutas.buscar(v.x, v.z, this.fin[0], this.fin[1], M.nivel, v.y, tierra ? 14000 : 12000, tierra ? 'tierra' : 'agua'), v); this.iN = 0; if (!this.rutaN || (this.rutaN.length < 2 && !this.rutaN.llega)) { this.vetos.set('v' + v.i, P.t + 60); return baja(); } }
    let w = this.rutaN[this.iN]; while (w && hyp(w[0] - v.x, w[1] - v.z) < (tierra ? 3.2 : 4.5)) w = this.rutaN[++this.iN]; if (!w) return baja();
    if (O && this.veo && tierra && d < 34 && this.garra > 0.6 && this.armado() && (M.falta > 12 && !M.subiendo) && P.t - a.tNave > 3) return baja(); // los más agresivos se bajan a pelear
    const g = angDiff(yawTo(w[0] - v.x, w[1] - v.z), v.yaw), q = this.rutaN[this.iN + 1], dw = hyp(w[0] - v.x, w[1] - v.z), curva = q ? Math.abs(angDiff(yawTo(q[0] - w[0], q[1] - w[1]), yawTo(w[0] - v.x, w[1] - v.z))) : 1.2, tope = Math.max(4.5, Math.min(v.d.max * (0.55 + this.garra * 0.35), v.d.max * (1 - Math.abs(g) * 0.75), 5 + dw * (curva > 0.5 ? 0.55 : 1.2)));
    if (this.marcha > 0) { this.marcha -= dt; c.acel = -1; c.giro = this.ladoN; if (this.marcha <= 0) this.rutaN = null; } else { c.giro = clamp(g * 2.4, -1, 1); c.acel = v.v < tope ? 1 : v.v > tope + 2 ? -0.8 : 0; }
    this.tTrN += dt; if (this.tTrN > 1.4) { const m = hyp(v.x - this.xN, v.z - this.zN); this.xN = v.x; this.zN = v.z; this.tTrN = 0; if (m < 1.2 && this.marcha <= 0) { if (++this.nTr > 3) { this.vetos.set('v' + v.i, P.t + 90); return baja(); } this.marcha = 1.5; this.ladoN = Math.abs(g) > 0.35 ? -Math.sign(g) : this.nTr % 2 ? 1 : -1; } else if (m > 5) this.nTr = 0; }
    const e = P.arma(a), W = ARMAS[e.id]; if (O && this.veo && d < 70 && this.armado()) { const x = c.acel, y = c.giro; this.pelear(c, O, d, dt, true); c.acel = x; c.giro = y; c.boya = false; c.error = (c.error || 0) * 1.6 + 0.01; c.x = c.z = 0; if (W.golpe) c.dispara = false; } else if (!W.golpe && e.n < W.carga * 0.5 && a.balas[W.bala] > 0 && !a.tRec) c.recarga = true;
    return c;
  }
  pelear(c, O, d, dt, corriendo) {
    const { a, P, R } = this, yo = O.yo, D = P.modo, reac = (yo ? D.reaccion : 0.42) * this.pulso, i = this.mejorArma(d); if (i !== a.cur && !a.tRec && a.tCad <= 0.05) c.ranura = i;
    const w = P.arma(a), W = ARMAS[w.id], dx = O.x - a.x, dz = O.z - a.z, n = d || 1, ux = dx / n, uz = dz / n; a.yawD = yawTo(dx, dz); this.yawM = a.yawD;
    const lider = W.vel ? d / W.vel : 0, my = O.y + (W.onda ? 0.35 : O.en ? 0.95 : O.agachado ? 0.75 : 1.18) + (W.onda ? 2 : 2.5) * lider * lider; c.mira = [O.x + O.vx * lider * 0.9, my, O.z + O.vz * lider * 0.9]; c.pitch = Math.atan2(my - P.ojos(a), n);
    // Movimiento
    if (corriendo) { if (!a.en) this.andar(c, dt); c.corre = d > 30; }
    else {
      this.tLado -= dt; if (this.tLado <= 0 || a.freno) { this.lado *= -1; this.tLado = R.range(0.5, 1.5); if (a.freno && R() < 0.3) c.salta = true; } let av = 0; const pref = W.golpe ? 0.8 : W.pref; if (d > pref * 1.35) av = 1; else if (d < pref * 0.5 && !W.golpe) av = -0.8; if (a.vida < 30 && this.garra < 0.7) av = -1; const s = this.lado * (W.golpe ? 0.25 : 0.85);
      let x = ux * av - uz * s, z = uz * av + ux * s; const l = Math.hypot(x, z) || 1; x /= l; z /= l; const fx = a.x + x * 2, fz = a.z + z * 2, hh = P.terreno.at(fx, fz); if (P.marea.nivel - hh > 0.7 || !P.rutas.libre(fx, fz)) { this.lado *= -1; x = ux * Math.max(0, av) + uz * s; z = uz * Math.max(0, av) - ux * s; } c.x = x; c.z = z; const at = P.batalla?.atado(a); if (at) { const l = hyp(at[0] - a.x, at[1] - a.z); if (l > at[2]) { if (at[3] && this.ruta && this.meta && hyp(this.meta[0] - at[0], this.meta[1] - at[1]) < 13) { this.andar(c, dt); this.yawM = a.yawD; } else { c.x = (at[0] - a.x) / l; c.z = (at[1] - a.z) / l; } } } if (P.t > this.tAgacha + 4 && d > 25 && R() < dt * 0.35) this.tAgacha = P.t; c.agacha = P.t - this.tAgacha < 1.4 && d > 18; if (W.golpe) c.corre = d > 3;
    }
    if (a.boya > 0 && d > 9 && d < 27 && R() < dt * 0.16) { c.boya = true; return; }
    if (a.tRec > 0) return; if (!W.golpe && w.n <= 0) { c.recarga = true; return; }
    // Puntería: el error baja con el tiempo mirando al mismo blanco y sube si se mueve
    const vis = this.tVer - reac; if (vis < 0) return; const mv = Math.hypot(O.vx, O.vz) / 7.7, base = yo ? D.punteria : AJ.error; c.error = base * this.pulso * (0.55 + 1.15 * Math.exp(-vis * 0.9)) * (0.65 + mv * 0.9) * (O.agachado ? 1.15 : 1) * lerp(1.5, 0.8, clamp(d / 40, 0, 1)); c.apunta = d > 14;
    if (Math.abs(angDiff(a.yawD, a.yaw)) > 0.2 || (d > W.alcance * 0.85 && !W.golpe)) return; if (W.golpe) { c.dispara = d < W.alcance; return; } if (W.onda && d < 5) return;
    if (this.pausa > 0) { this.pausa -= dt; return; } if (W.auto) { c.dispara = true; this.rafaga += dt; if (this.rafaga > R.range(0.35, 0.95)) { this.rafaga = 0; this.pausa = R.range(0.18, 0.5) * (d > 35 ? 1.6 : 1); } } else { c.dispara = !a.gatillo && a.tCad <= 0; if (c.dispara) this.pausa = R.range(0.04, 0.28) + (W.cad > 1 ? 0.35 : 0); }
  }
}
