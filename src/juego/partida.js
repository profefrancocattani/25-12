// Una partida completa: personajes, disparos, botín, marea y final. No sabe nada de gráficos.
import { makeRng, clamp, lerp, hyp, angDiff, yawTo } from './util.js';
import { HALF, CELL, N } from './terreno.js';
import { Isla } from './isla.js';
import { ARMAS, BALAS, ITEMS, NOMBRES, NOMBRES2, DIFICULTAD, TABLAS } from './datos.js';
import { Mente, AJ } from './rival.js';
import { Garage } from './vehiculos.js';
import { Batalla, claseDe, mirarA } from './bandos.js';
import { CLIMAS } from './clima.js';
import { MISIONES } from './mision.js';

const ESPERA = [62, 42, 32, 24, 18, 14, 8], CALMA = [170, 60, 45, 34, 24, 16, 10], SUBE = [26, 24, 22, 20, 16, 14, 30], FRIO = [2, 3, 4.5, 6.5, 9, 14, 22], SECO = [0.6, 0.34, 0.16, 0.06, 0.02, 0.006];
export const ALTO = 1.78, ALTO_AG = 1.22;

export class Marea {
  // desde: cuánto subió ya antes de empezar, de 0 a 1 (en la guerra, cada batalla arranca con el agua más alta que la anterior al empezar).
  constructor(t, cumbre, espera = ESPERA, desde = 0) {
    this.espera = espera;
    const hs = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const h = t.h[i * N + j]; if (h > 0.25) hs.push(h); } hs.sort((a, b) => a - b);
    this.niveles = [0, ...SECO.map(f => hs[Math.min(hs.length - 1, Math.floor(hs.length * (1 - f)))])]; this.cima = t.at(cumbre.x, cumbre.z);
    this.niveles[6] = Math.min(this.niveles[6], this.cima - 0.6); this.niveles.push(this.cima + 9); if (desde) { const [, a, b] = this.niveles; this.niveles[0] = a * desde; this.niveles[1] = lerp(a, b, desde * 0.6); }
    this.fase = 0; this.t = 0; this.nivel = this.niveles[0]; this.subiendo = false; this.falta = espera[0]; this.fin = false;
  }
  get proximo() { return this.niveles[Math.min(this.fase + 1, this.niveles.length - 1)]; }
  get frio() { return FRIO[Math.min(this.fase, FRIO.length - 1)]; }
  paso(dt, avisar) {
    if (this.fin) return; this.t += dt; const e = this.espera[this.fase], s = SUBE[this.fase];
    if (this.t < e) { this.nivel = this.niveles[this.fase]; this.falta = e - this.t; return; }
    if (!this.subiendo) { this.subiendo = true; avisar('sube'); }
    const k = clamp((this.t - e) / s, 0, 1); this.nivel = lerp(this.niveles[this.fase], this.niveles[this.fase + 1], k); this.falta = e + s - this.t;
    if (k >= 1) { this.t = 0; this.subiendo = false; if (this.fase < ESPERA.length - 1) { this.fase++; this.falta = this.espera[this.fase]; avisar('quieta'); } else this.fin = true; }
  }
}

export class Partida {
  constructor({ seed = 1, rivales = 19, dificultad = 'marejada', caida = null, mirar = false, isla = null, bandos = null, clima = 'manana', modo = null } = {}) {
    this.seed = seed; this.R = makeRng(seed * 7919 + 13); this.isla = isla || new Isla(seed); this.t = 0; this.eventos = []; this.modo = modo || DIFICULTAD[dificultad]; this.clima = CLIMAS[clima] || CLIMAS.manana;
    this.terreno = this.isla.terreno; this.fisica = this.isla.fisica; this.rutas = this.isla.rutas; this.marea = new Marea(this.terreno, this.isla.cumbre, bandos?.mision ? [bandos.mision.limite || MISIONES[bandos.mision.tipo].limite, ...CALMA.slice(1)] : bandos ? CALMA : ESPERA, bandos?.desde || 0); this.batalla = null;
    this.gente = []; this.botin = []; this.vuelo = []; this.cajones = []; this.ruidos = []; this.ids = 0; this.ganador = null; this.cupoRutas = 0; this.duelo = !!bandos; this.zonaSegura(); void this.rutas.ancho; this.garage = new Garage(this);
    this.repartir(); const R = this.R, nombres = R.shuffle([...NOMBRES]); if (bandos) { this.formar(bandos, [...nombres, ...makeRng(seed * 7 + 5).shuffle([...NOMBRES2])], mirar); this.total = this.gente.length; return; } const sitios = this.sitios(rivales + 1, caida);
    if (!mirar) { this.yo = this.nuevo('Vos', sitios[0], true); } for (let i = 0; i < rivales + (mirar ? 1 : 0); i++) { const b = this.nuevo(nombres[i % nombres.length], sitios[mirar ? i : i + 1], false); b.mente = new Mente(b, this); }
    this.total = this.gente.length;
  }
  ev(t, d) { if (this.eventos.length < 900) this.eventos.push({ t, ...d }); }
  get vivos() { let n = 0; for (const a of this.gente) if (!a.fuera) n++; return n; }

  // ¿Son del mismo bando? En una partida de todos contra todos, siempre no.
  amigos(a, b) { return !!this.batalla && a !== b && a.bando === b.bando; }

  // ---------- Preparación ----------
  // Dos bandos enfrentados: cada uno baja junto a su base, con equipo, y sale por los puestos.
  formar(o, nombres, mirar) {
    const R = this.R, B = (this.batalla = new Batalla(this, o)), vet = mirar ? [] : o.vet || []; let i = 0; nombres = nombres.filter(n => !vet.includes(n)); for (const b of [B.mio, 1 - B.mio]) B.sitios(b).forEach((s, k) => { const yo = !mirar && !k && b === B.mio, v = b === B.mio && k > 0 ? vet[k - 1] : null, a = this.nuevo(yo ? 'Vos' : v || nombres[i++ % nombres.length], s, yo); a.bando = b; a.y = this.terreno.at(...s) + 17 + (k % 5) * 2.2 + (B.mision?.alto(b, k) || 0); a.yaw = mirarA(a, B.mision?.rumbo(a) || B.bases[1 - b]); a.grupo = B.grupoDe(b, k); a.escolta = !B.plan && !mirar && b === B.mio && k > 0 && (k < 4 || !!v); if (B.plan && b === B.mio) a.pg = B.plan.de[k]; if (yo) this.yo = a; else { a.mente = new Mente(a, this); a.mente.tNave = R() * 25; } B.equipar(a, yo ? B.equipo : (B.plan && b === B.mio && B.plan.clase(k)) || claseDe(k), R); if (v) { a.yelmo = true; a.vet = true; } });
  }
  sitios(n, caida) {
    const R = this.R, out = []; if (caida) out.push([caida.x, caida.z]);
    const obras = R.shuffle(this.isla.loot.filter(l => l.lugar)); let sep = 46;
    while (out.length < n && sep > 2) { for (const l of obras) { if (out.length >= n) break; const a = R() * 6.28, x = l.x + Math.cos(a) * 9, z = l.z + Math.sin(a) * 9; if (this.terreno.at(x, z) < 0.6 || !this.rutas.libre(x, z) || this.garage.l.some(v => hyp(v.x - x, v.z - z) < 3) || this.fisica.apoyo(x, z, 999) > this.terreno.at(x, z) + 0.6) continue; if (out.every(p => hyp(p[0] - x, p[1] - z) > sep)) out.push([x, z]); } sep *= 0.8; }
    while (out.length < n) out.push([R.range(-40, 40), R.range(-40, 40)]); return out;
  }
  nuevo(nombre, [x, z], yo) {
    const a = { id: this.gente.length, nombre, yo, vos: yo, x, z, y: this.terreno.at(x, z) + 46 + (yo ? 0 : this.R.range(-6, 10)), vx: 0, vy: 0, vz: 0, yaw: yawTo(-x, -z), pitch: 0, vida: 100, chaleco: 0, yelmo: false, patas: false, visor: false, ranuras: [null, null], cur: 2,
      balas: Object.fromEntries(Object.keys(BALAS).map(k => [k, 0])), mate: 0, botiquin: 0, boya: 0, agachado: false, nada: false, suelo: false, corre: false, apunta: false, tCad: 0, tRec: 0, tRaf: 0, nRaf: 0, usa: null, abre: 0, gatillo: false, tBoya: 0, calor: 0, brio: 0, cayendo: true, fuera: false, golpe: 0, bajas: 0, danoHecho: 0, paso: 0, visto: -9, ultimoDano: -99, agresor: null, puesto: 0, mano: this.R() };
    this.gente.push(a); return a;
  }
  repartir() {
    const R = this.R, L = this.isla.loot; let i = 0;
    for (const l of R.shuffle(L)) {
      const T = TABLAS[l.nivel], pone = (k, id, n, dx = 0, dz = 0) => this.soltar(k, id, n, l.x + dx, l.y, l.z + dz, l);
      const q = i++ % 5; // reparto parejo: dos de cada cinco lugares tienen arma con munición
      if (q < 2 || l.nivel === 3) { const a = R.weighted(T.a), b = ARMAS[a].bala; pone('arma', a, ARMAS[a].carga); pone('bala', b, BALAS[b].pila, 0.7, 0.3); if (l.nivel === 3) { const h = R.weighted(T.h); pone(h, null, 1, -0.6, 0.5); } }
      else if (q === 2) { const b = R.weighted(T.m); pone('bala', b, BALAS[b].pila); pone(R.weighted(T.h), null, 1, 0.7, -0.3); }
      else pone(R.weighted(T.h), null, 1);
    }
  }
  soltar(k, id, n, x, y, z, l) { const b = { i: ++this.ids, k, id, n, x, y, z, alto: !!(l && l.alto), nuevo: this.t }; this.botin.push(b); return b; }
  // Celdas que van a quedar secas después de la próxima subida y que conectan a pie con la cumbre.
  zonaSegura() {
    const { terreno: T, rutas, isla } = this, L = this.marea.proximo + 0.8, paso = 4, K = HALF / paso, v = new Uint8Array((2 * K) ** 2), sec = new Uint8Array(v.length), c = isla.cumbre, id = (i, j) => (i + K) * 2 * K + j + K, S = [], q = [];
    const i0 = Math.round(c.x / paso), j0 = Math.round(c.z / paso); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { q.push([i0 + a, j0 + b]); v[id(i0 + a, j0 + b)] = 1; }
    while (q.length) { const [i, j] = q.pop(), x = i * paso, z = j * paso; if (T.at(x, z) > L) { sec[id(i, j)] = 1; if (rutas.libre(x, z)) S.push([x, z]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, w = j + b; if (u < -K || w < -K || u >= K || w >= K || v[id(u, w)]) continue; v[id(u, w)] = 1; q.push([u, w]); } } }
    if (this.duelo && this.marea.fase < 1) for (let i = -K; i < K; i++) for (let j = -K; j < K; j++) if (!sec[id(i, j)] && T.at(i * paso, j * paso) > L) { sec[id(i, j)] = 1; if (rutas.libre(i * paso, j * paso)) S.push([i * paso, j * paso]); } // en una batalla, una loma aparte sirve hasta la primera subida: después hay que irse mientras se puede caminar
    if (S.length < 3) for (let a = 0; a < 16; a++) { const r = 2 + (a % 4) * 2.6, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (rutas.libre(x, z)) S.push([x, z]); } if (!S.length) S.push([c.x, c.z]); this.seco = S;
    // ¿Este punto va a quedar unido a la cumbre? Un cerro aparte no sirve: al final hay que cruzar nadando.
    this.enSeco = (x, z) => { const i = Math.round(x / paso), j = Math.round(z / paso); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const u = i + a, w = j + b; if (u >= -K && w >= -K && u < K && w < K && sec[id(u, w)]) return true; } return false; };
  }

  // ---------- Paso de simulación ----------
  paso(dt, ctlYo) {
    if (!(dt > 0)) return; // con la imagen congelada no pasa el tiempo
    this.t += dt; this.cupoRutas = 2;
    this.marea.paso(dt, q => { this.zonaSegura(); this.ev('marea', { q, fase: this.marea.fase }); if (q === 'sube' && !this.batalla?.mision) this.cajon(); });
    for (const a of this.gente) { if (a.fuera) continue; const c = a.yo ? ctlYo || QUIETO : this.ganador ? this.reposo(a) : a.mente.pensar(dt); if (a.en) this.manejar(a, c, dt); else this.mover(a, c, dt); }
    this.garage.paso(dt); this.batalla?.paso(dt);
    this.volar(dt); this.recoger(dt);
    for (const c of this.cajones) if (!c.abierto) { const s = Math.max(this.terreno.at(c.x, c.z), this.marea.nivel - 0.25); c.y = lerp(c.y, s, Math.min(1, dt * 2)); for (const a of this.gente) if (!a.fuera && !a.cayendo && hyp(a.x - c.x, a.z - c.z) < 1.9 && Math.abs(a.y - c.y) < 2.4) { this.abrir(c, a); break; } }
    while (this.ruidos.length && this.t - this.ruidos[0].t > 6) this.ruidos.shift();
  }
  // Terminó la batalla: los que ganan saltan, los que pierden se quedan quietos.
  reposo(a) { return a.festeja && !a.en && this.R() < 0.012 ? { x: 0, z: 0, salta: true } : QUIETO; }
  cajon() {
    const R = this.R, L = this.marea.nivel, P = this.marea.proximo; let p = null;
    for (let i = 0; i < 400; i++) { const s = R.pick(this.seco), a = R() * 6.28, r = R.range(0, 60), x = s[0] + Math.cos(a) * r, z = s[1] + Math.sin(a) * r, h = this.terreno.at(x, z); if (h > L + 0.3 && h < P + 2 && this.rutas.libre(x, z)) { p = [x, z]; if (h < P - 0.4) break; } }
    if (!p) return; const c = { i: ++this.ids, x: p[0], z: p[1], y: this.terreno.at(p[0], p[1]) + 60, abierto: false, t: this.t }; this.cajones.push(c); this.ev('cajon', { c });
  }
  abrir(c, a) {
    c.abierto = true; this.ev('abre', { c, a }); const R = this.R, y = c.y, put = (k, id, n, i) => { const g = i * 1.05 + c.i; this.soltar(k, id, n, c.x + Math.cos(g) * 1.25, y + 0.1, c.z + Math.sin(g) * 1.25); };
    const w = R.weighted([['rpg7', 3], ['barrett', 3], ['m249', 3], ['awm', 2], ['aa12', 1]]); put('arma', w, ARMAS[w].carga, 0); put('bala', ARMAS[w].bala, BALAS[ARMAS[w].bala].pila, 1); put('chaleco', null, 1, 2); put('botiquin', null, 1, 3); put(R.pick(['yelmo', 'patas', 'visor']), null, 1, 4); put('boya', null, 2, 5);
  }
  arma(a) { return a.cur < 2 && a.ranuras[a.cur] ? a.ranuras[a.cur] : REMO; }
  // Al volante: el cuerpo va sentado, las manos quedan libres para tirar.
  manejar(a, c, dt) {
    const v = a.en, G = this.garage; if (c.sube && this.t - a.tNave > 0.35) { a.gatillo = !!c.dispara; G.bajar(a); return; }
    a.tCad = Math.max(0, a.tCad - dt); a.brio = Math.max(0, a.brio - dt); a.calor = Math.max(0, a.calor - dt * 3.2); a.tBoya = Math.max(0, a.tBoya - dt); a.yaw = c.yaw ?? a.yaw; a.pitch = clamp(c.pitch ?? a.pitch, -1.35, 1.35);
    G.mover(v, c, dt); if (a.en !== v || a.fuera) return; G.sentar(a, v);
    if (Math.abs(v.v) > 6 && this.t - (v.tRuido ?? -9) > 1.1) { v.tRuido = this.t; this.ruidos.push({ x: v.x, z: v.z, de: a, t: this.t, motor: true }); }
    this.manos(a, c, dt, Math.abs(v.v) < 1.5);
  }
  mover(a, c, dt) {
    const F = this.fisica, agua = this.marea.nivel;
    if (a.cayendo) {
      a.yaw = c.yaw ?? a.yaw; a.pitch = c.pitch ?? 0; const v = 7.5; a.vx = lerp(a.vx, c.x * v, Math.min(1, dt * 3)); a.vz = lerp(a.vz, c.z * v, Math.min(1, dt * 3)); a.x = clamp(a.x + a.vx * dt, 10 - HALF, HALF - 10); a.z = clamp(a.z + a.vz * dt, 10 - HALF, HALF - 10); a.y -= (c.baja ? 11 : 6.6) * dt; F.esquivar(a, dt); F.empujar(a, ALTO);
      const p = Math.max(F.apoyo(a.x, a.z, a.y + 0.4), agua - 1.1); if (a.y <= p + 0.05) { a.y = p; a.cayendo = false; a.vy = 0; this.ev('aterriza', { a }); } return;
    }
    if (c.sube && this.t - (a.tNave ?? -9) > 0.35) { const v = this.garage.cerca(a, a.mente ? 3 : 2.2); if (v && this.garage.subir(a, v)) return; }
    a.tCad = Math.max(0, a.tCad - dt); a.brio = Math.max(0, a.brio - dt); a.calor = Math.max(0, a.calor - dt * (a.agachado ? 4.5 : 3.2)); a.tBoya = Math.max(0, a.tBoya - dt);
    const piso = F.apoyo(a.x, a.z, a.y), hondo = agua - piso; const nadaba = a.nada; // deja de nadar solo si hace pie y entra parado: contra una pared no alterna
    a.nada = nadaba ? a.y < agua - 0.9 && (hondo > 1.1 || !F.cabe(a, piso, ALTO)) : hondo > 1.28 && a.y < agua - 1.0; if (a.nada && !nadaba) { if (this.t - (a.tNada ?? -9) > 0.5) this.ev('chapuzon', { a }); a.usa = null; a.tRec = 0; } if (a.nada) a.tNada = this.t;
    a.yaw = c.yaw ?? a.yaw; a.pitch = clamp(c.pitch ?? a.pitch, -1.35, 1.35); a.agachado = !!c.agacha && !a.nada && a.suelo; 
    a.apunta = !!c.apunta && !a.nada && !a.usa; const m = Math.hypot(c.x, c.z); a.corre = !!c.corre && m > 0.3 && !a.agachado && !a.apunta && !c.dispara && !a.usa && !a.nada;
    let v = a.nada ? (a.patas ? 6 : 3.3) : a.usa ? 2.6 : a.agachado ? 2.5 : a.apunta ? 3.4 : a.corre ? 7.7 : 5.1; if (!a.nada && hondo > 0.5) v *= 0.72; if (a.brio > 0) v *= 1.14; if (m > 1) v /= m;
    const k = Math.min(1, dt * (a.suelo ? 12 : a.nada ? 5 : 2.5)); a.vx = lerp(a.vx, c.x * v, k); a.vz = lerp(a.vz, c.z * v, k);
    if (c.salta && a.suelo && !a.nada) { a.vy = 5.9; a.suelo = false; this.ev('salta', { a }); }
    const caia = !a.suelo; a.freno = F.mover(a, dt, a.nada ? 0.6 : a.agachado ? ALTO_AG : ALTO); this.garage.estorbar(a); // nadando el cuerpo va acostado y pasa por las puertas
    if (a.nada) { a.y = lerp(a.y, Math.min(Math.max(agua - 1.18, F.apoyo(a.x, a.z, a.y)), F.techo(a, ALTO) - ALTO - 0.1), Math.min(1, dt * 6)); a.vy = 0; a.suelo = false; this.danar(a, this.marea.frio * (a.patas ? 0.5 : 1) * dt, null, 'frio'); if (a.fuera) return; }
    else if (caia && a.suelo) { if (a.golpe > 5) this.ev('cae', { a, v: a.golpe }); if (a.golpe > 12.5) { this.danar(a, (a.golpe - 12.5) * 9, null, 'caida'); if (a.fuera) return; } }
    const dist = Math.hypot(a.vx, a.vz) * dt; a.paso += dist; if (a.suelo && !a.agachado && a.paso > (a.corre ? 2.3 : 1.75)) { a.paso = 0; this.ev('pisa', { a, agua: hondo > 0.1 }); }
    if (a.nada) { if (a.paso > 1.6) { a.paso = 0; this.ev('pisa', { a, agua: true }); } a.gatillo = !!c.dispara; return; }
    this.manos(a, c, dt, true);
  }
  // Curarse, cambiar de arma, recargar, disparar y tirar boyas.
  manos(a, c, dt, quieto) {
    let w = this.arma(a), d = ARMAS[w.id]; if (!quieto && a.usa) a.usa = null;
    if (quieto && c.usa && !a.usa && a[c.usa] > 0 && a.vida < 100 && !c.dispara) { a.usa = { k: c.usa, t: 0, d: ITEMS[c.usa].tarda }; a.tRec = 0; this.ev('usa', { a, k: c.usa }); }
    if (a.usa) { if (c.dispara && !a.gatillo) a.usa = null; else if ((a.usa.t += dt) >= a.usa.d) { const it = ITEMS[a.usa.k]; a[a.usa.k]--; a.vida = Math.min(100, a.vida + it.cura); if (a.usa.k === 'mate') a.brio = 8; this.ev('cura', { a, k: a.usa.k }); a.usa = null; } }
    // Cambiar de arma y recargar
    if (c.ranura != null && c.ranura !== a.cur && (c.ranura === 2 || a.ranuras[c.ranura])) { a.cur = c.ranura; a.tRec = 0; a.nRaf = 0; a.tCad = Math.max(a.tCad, 0.28); w = this.arma(a); d = ARMAS[w.id]; this.ev('cambia', { a }); }
    if (a.tRec > 0) { a.tRec -= dt; if (a.tRec <= 0 && w.id !== 'remo') { const q = Math.min(d.carga - w.n, a.balas[d.bala]); w.n += q; a.balas[d.bala] -= q; a.tRec = 0; } }
    else if ((c.recarga || (c.dispara && w.n <= 0)) && !d.golpe && w.n < d.carga && a.balas[d.bala] > 0 && !a.usa) { a.tRec = d.recarga; a.nRaf = 0; this.ev('recarga', { a }); }
    // Disparar
    if (a.nRaf > 0 && (a.tRaf -= dt) <= 0 && w.n > 0 && !a.tRec) { this.tirar(a, w, d, c); a.nRaf--; a.tRaf = d.cadR; }
    if (c.dispara && a.tCad <= 0 && !a.usa && a.tRec <= 0 && (d.auto || d.golpe || !a.gatillo) && !(a.en && d.golpe)) {
      if (d.golpe) { a.tCad = d.cad; this.remazo(a, d); }
      else if (w.n > 0) { a.tCad = d.cad; this.tirar(a, w, d, c); if (d.rafaga) { a.nRaf = d.rafaga - 1; a.tRaf = d.cadR; } } else if (!a.gatillo && !(a.balas[d.bala] > 0)) this.ev('seco', { a });
    } a.gatillo = !!c.dispara && (a.gatillo || a.tRec <= 0); /* apretar mientras recarga vale: tira apenas queda lista */
    if (c.boya && a.boya > 0 && a.tBoya <= 0) { a.boya--; a.tBoya = 0.9; const p = c.mira || [a.x, a.y, a.z], dx = p[0] - a.x, dz = p[2] - a.z, D = clamp(hyp(dx, dz), 3, 30), n = hyp(dx, dz) || 1, T = 0.45 + D * 0.03; this.vuelo.push({ i: ++this.ids, k: 'boya', de: a, x: a.x, y: a.y + 1.6, z: a.z, vx: dx / n * D / T, vz: dz / n * D / T, vy: clamp((p[1] - a.y - 1.6) / T, -6, 9) + 6 * T, t: 2 }); this.ev('lanza', { a }); }
  }
  ojos(a) { return a.y + (a.agachado ? 1.02 : a.nada ? 1.5 : 1.56); }
  remazo(a, d) {
    this.ev('remo', { a }); let m = null, mb = 9; for (const b of this.gente) { if (b === a || b.fuera || b.cayendo || this.amigos(a, b)) continue; const dx = b.x - a.x, dz = b.z - a.z, D = hyp(dx, dz); if (D < d.alcance && Math.abs(b.y - a.y) < 1.8 && Math.abs(angDiff(yawTo(dx, dz), a.yaw)) < 0.95 && D < mb) { m = b; mb = D; } }
    if (m && this.fisica.ve(a.x, this.ojos(a), a.z, m.x, m.y + 1.1, m.z)) { this.danar(m, d.dano, a, 'remo'); m.vx += (m.x - a.x) / mb * 5; m.vz += (m.z - a.z) / mb * 5; }
  }
  tirar(a, w, d, c) {
    w.n--; const R = this.R, oy = this.ojos(a), p = c.mira; let dx, dy, dz;
    if (p) { dx = p[0] - a.x; dy = p[1] - oy; dz = p[2] - a.z; } else { const q = Math.cos(a.pitch); dx = -Math.sin(a.yaw) * q; dy = Math.sin(a.pitch); dz = -Math.cos(a.yaw) * q; }
    const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    const mov = Math.hypot(a.vx, a.vz) / 7.7, sp = d.disp * (a.apunta ? 0.45 : 1) * (a.agachado ? 0.75 : 1) * (a.en ? 1.9 + Math.min(1.6, mov * 0.7) + a.calor * 0.5 : 1 + mov * 0.9 + (a.suelo ? 0 : 1.2) + a.calor * 0.5) + (c.error || 0); a.calor = Math.min(2.4, a.calor + (d.auto ? 0.22 : 0.5));
    this.ruidos.push({ x: a.x, z: a.z, de: a, t: this.t }); a.visto = this.t; const tiros = d.tiros || 1, trazos = [];
    if (d.vel) { const s0 = Math.min(0.5, Math.max(0, this.fisica.rayo(a.x, oy, a.z, dx, dy, dz, 0.6) - 0.1)), s = () => (R() - 0.5) * 2 * sp; const ux = dx + s(), uy = dy + s(), uz = dz + s(), l = Math.hypot(ux, uy, uz); this.vuelo.push({ i: ++this.ids, k: w.id, de: a, x: a.x + dx * s0, y: oy + dy * s0, z: a.z + dz * s0, vx: ux / l * d.vel, vy: uy / l * d.vel, vz: uz / l * d.vel, t: 4 }); }
    else for (let i = 0; i < tiros; i++) {
      const g = Math.sqrt(R()) * sp, q = R() * 6.283, h = hyp(dx, dz) || 1e-3, rx = -dz / h, rz = dx / h, ux = dx + rx * Math.cos(q) * g - dx * dy / h * Math.sin(q) * g, uy = dy + h * Math.sin(q) * g, uz = dz + rz * Math.cos(q) * g - dz * dy / h * Math.sin(q) * g, l = Math.hypot(ux, uy, uz);
      trazos.push(this.bala(a, w.id, d, a.x, oy, a.z, ux / l, uy / l, uz / l));
    }
    this.ev('tiro', { a, w: w.id, trazos });
  }
  bala(a, id, d, x, y, z, dx, dy, dz) {
    const F = this.fisica, D = F.rayo(x, y, z, dx, dy, dz, d.alcance), que = F.que, hueco = F.hueco, n = [F.nx, F.ny, F.nz], h = this.tocar(a, x, y, z, dx, dy, dz, D), chapa = this.garage.tocar(x, y, z, dx, dy, dz, h ? h.t : D, a.en), T = chapa ? chapa.t : h ? h.t : D; const agua = this.marea.nivel;
    let fin = chapa ? 'chapa' : h ? 'gente' : que; if (chapa) { this.garage.danar(chapa.v, d.dano * (a.mente ? AJ.dano : 1) * (d.chapa || 0.7), a); this.ev('chapa', { a, v: chapa.v }); return { x: x + dx * T, y: y + dy * T, z: z + dz * T, que: fin, n: [-dx, 0.4, -dz] }; } if (dy < 0 && y > agua) { const ta = (agua - y) / dy; if (ta < T - 0.6 && !h) return { x: x + dx * ta, y: agua, z: z + dz * ta, que: 'agua' }; }
    if (h) { const cae = lerp(1, 0.55, clamp((T - d.alcance * 0.35) / (d.alcance * 0.65), 0, 1)); this.danar(h.a, d.dano * cae * (h.cabeza ? 1.8 : 1), a, id, h.cabeza, [x + dx * T, y + dy * T, z + dz * T]); }
    return { x: x + dx * T, y: y + dy * T, z: z + dz * T, que: fin, n, hueco };
  }
  // Primer personaje que cruza un rayo.
  tocar(de, x, y, z, dx, dy, dz, max) {
    let r = null; for (const b of this.gente) {
      if (b === de || b.fuera || b.cayendo || this.amigos(de, b)) continue; const ex = b.x - x, ez = b.z - z, pr = ex * dx + ez * dz; if (pr < -1 || pr > max + 1) continue;
      const hy = b.y + (b.agachado ? 1.08 : 1.6), t0 = ex * dx + (hy - y) * dy + ez * dz, d2 = (x + dx * t0 - b.x) ** 2 + (y + dy * t0 - hy) ** 2 + (z + dz * t0 - b.z) ** 2;
      if (d2 < 0.066 && t0 > 0 && t0 < max) { max = t0; r = { a: b, t: t0, cabeza: true }; continue; }
      const A = dx * dx + dz * dz; if (A < 1e-6) continue; const B = -(ex * dx + ez * dz), C = ex * ex + ez * ez - 0.18, Q = B * B - A * C; if (Q < 0) continue; const t = Math.max(0, (-B - Math.sqrt(Q)) / A), h = y + dy * t; if (t < max && h > b.y && h < hy + 0.05) { max = t; r = { a: b, t, cabeza: false }; }
    } return r;
  }
  danar(a, n, de, id, cabeza, p) {
    if (a.fuera || this.ganador || n <= 0 || (de && this.amigos(a, de))) return; if (de && de.mente) n *= a.yo ? this.modo.dano : this.batalla ? 0.22 * this.batalla.pega[de.bando] : AJ.dano;
    if (cabeza && a.yelmo) { n *= 0.45; a.yelmo = false; this.ev('yelmo', { a, de }); }
    if (id !== 'frio' && id !== 'caida' && a.chaleco > 0) { const q = Math.min(a.chaleco, n * 0.6); a.chaleco -= q; n -= q; if (a.chaleco <= 0) this.ev('chalecoRoto', { a }); }
    a.vida -= n; a.ultimoDano = this.t; if (de && de !== a) { a.agresor = de; a.tAgresor = this.t; de.danoHecho += Math.min(n, a.vida + n); if (a.mente) a.mente.sentir(de); } if (id !== 'frio') this.ev('dano', { a, de, n, cabeza, p, id }); else a.enFrio = this.t;
    if (a.vida <= 0) this.sacar(a, de || (this.t - (a.tAgresor ?? -99) < 5 && a.agresor && !a.agresor.fuera && (id === 'caida' || id === 'choque') ? a.agresor : null), id);
  }
  sacar(a, de, id) {
    a.puesto = this.vivos; a.fuera = true; if (a.en) { const v = a.en; v.de = null; v.acel = 0; a.en = null; a.agachado = false; } a.ultimaCausa = id; a.sacadoPor = de && de !== a ? de : null; a.vida = 0; a.tFuera = this.t; if (de && de !== a) de.bajas++; this.ev('sale', { a, de: de === a ? null : de, id, puesto: a.puesto });
    let i = 0; const put = (k, j, n) => { const g = i++ * 1.3 + a.id, r = 0.7 + (i % 3) * 0.35, x = a.x + Math.cos(g) * r, z = a.z + Math.sin(g) * r; this.soltar(k, j, n, x, this.fisica.apoyo(x, z, a.y + 0.3), z); };
    for (const w of a.ranuras) if (w) put('arma', w.id, w.n); for (const b in a.balas) if (a.balas[b] > 0) put('bala', b, Math.ceil(a.balas[b] * 0.7)); for (const k of ['mate', 'botiquin', 'boya']) if (a[k] > 0) put(k, null, a[k]); if (a.chaleco > 15) put('chaleco', null, a.chaleco / 100); if (a.yelmo) put('yelmo', null, 1); if (a.patas) put('patas', null, 1); if (a.visor) put('visor', null, 1);
    if (this.batalla) this.batalla.revisar(); else if (this.vivos === 1 && !this.ganador) { this.ganador = this.gente.find(b => !b.fuera); this.ganador.puesto = 1; this.ev('gana', { a: this.ganador }); }
  }
  volar(dt) {
    for (const v of this.vuelo) {
      v.t -= dt; const d = ARMAS[v.k];
      if (v.k === 'boya') {
        v.vy -= 12 * dt; const l = Math.hypot(v.vx, v.vy, v.vz), D = l * dt; if (l > 0.3) { const t = this.fisica.rayo(v.x, v.y, v.z, v.vx / l, v.vy / l, v.vz / l, D + 0.18); if (t < D + 0.18) { const F = this.fisica, q = v.vx * F.nx + v.vy * F.ny + v.vz * F.nz; v.vx = (v.vx - 2 * q * F.nx) * 0.45; v.vy = (v.vy - 2 * q * F.ny) * 0.45; v.vz = (v.vz - 2 * q * F.nz) * 0.45; if (l > 2) this.ev('rebota', { x: v.x, y: v.y, z: v.z }); } else { v.x += v.vx * dt; v.y += v.vy * dt; v.z += v.vz * dt; } }
        const s = Math.max(this.terreno.at(v.x, v.z), this.marea.nivel) + 0.16; if (v.y < s) { if (v.vy < -2) this.ev('rebota', { x: v.x, y: v.y, z: v.z, agua: this.marea.nivel > this.terreno.at(v.x, v.z) }); v.y = s; v.vy = Math.abs(v.vy) * 0.3; v.vx *= 0.8; v.vz *= 0.8; } if (v.t <= 0) { v.fin = true; this.explotar(v.x, v.y + 0.3, v.z, 6.5, 85, v.de, 'boya'); } continue;
      }
      const l = Math.hypot(v.vx, v.vy, v.vz), D = l * dt, dx = v.vx / l, dy = v.vy / l, dz = v.vz / l, t = this.fisica.rayo(v.x, v.y, v.z, dx, dy, dz, D), que = this.fisica.que, h = this.tocar(v.de, v.x, v.y, v.z, dx, dy, dz, Math.min(D, t)), chapa = this.garage.tocar(v.x, v.y, v.z, dx, dy, dz, h ? h.t : Math.min(D, t), v.de.en);
      const T = chapa ? chapa.t : h ? h.t : t; v.x += dx * T; v.y += dy * T; v.z += dz * T; v.vy -= (d.onda ? 4 : 5) * dt; const agua = v.y < this.marea.nivel && v.y > this.marea.nivel - 3;
      if (chapa || h || t < D || agua || v.t <= 0) { v.fin = true; if (d.onda) this.explotar(v.x - dx * 0.2, v.y - dy * 0.2, v.z - dz * 0.2, d.onda, d.dano, v.de, v.k); else { if (chapa) { this.garage.danar(chapa.v, d.dano * (d.chapa || 0.7) * (v.de.mente ? AJ.dano : 1), v.de); this.ev('chapa', { a: v.de, v: chapa.v }); } else if (h) this.danar(h.a, d.dano * (h.cabeza ? 1.8 : 1), v.de, v.k, h.cabeza, [v.x, v.y, v.z]); this.ev('clava', { x: v.x, y: v.y, z: v.z, dx, dy, dz, que: chapa ? 'chapa' : h ? 'gente' : agua ? 'agua' : que }); } }
    } this.vuelo = this.vuelo.filter(v => !v.fin);
  }
  explotar(x, y, z, r, n, de, id, salvo = null) {
    for (const v of this.garage.l) { if (v === salvo || v.roto) continue; const l = Math.hypot(this.garage.afuera(v, x, z), v.y + 0.5 - y); if (l < r) { this.garage.danar(v, n * 1.15 * (1 - l / r * 0.75), de); v.v *= 0.6; } }
    this.ev('explota', { x, y, z, r, id }); this.ruidos.push({ x, z, de, t: this.t });
    for (const b of de ? [...this.gente.filter(a => a !== de), de] : this.gente) { /* quien la tiró va al final: si alcanza a los dos últimos, gana */ if (b.fuera || b.cayendo) continue; const dx = b.x - x, dy = b.y + 0.9 - y, dz = b.z - z, d = Math.hypot(dx, dy, dz); if (d > r) continue; if (d > 1.2 && !this.fisica.ve(x, y + 0.3, z, b.x, b.y + 1, b.z)) continue; const k = 1 - d / r; b.vx += dx / (d || 1) * 13 * k; b.vz += dz / (d || 1) * 13 * k; if (!b.nada && !b.en) { b.vy = 5.5 * k; b.suelo = false; } this.danar(b, n * (0.25 + 0.75 * k) * (b === de ? 0.5 : 1), de, id); }
  }
  recoger(dt) {
    this.tr = (this.tr || 0) + dt; if (this.tr < 0.1) return; this.tr = 0; let saca = false;
    for (const a of this.gente) { if (a.fuera || a.cayendo) continue; for (const b of this.botin) { if (b.ido) continue; const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 1.9 || Math.abs(this.altura(b) - a.y) > 1.7 || (b.de === a && this.t - b.nuevo < 2.5)) continue; if (this.tomar(a, b, false)) saca = true; } }
    if (saca) this.botin = this.botin.filter(b => !b.ido);
  }
  altura(b) { return Math.max(b.y, this.marea.nivel - 0.05); }
  // Intenta recoger. Las armas solo entran solas si hay una ranura libre (o si un rival mejora lo que tiene).
  tomar(a, b, pedido) {
    const ok = (q, mas) => { b.ido = true; this.ev('toma', { a, b, q, ...mas }); return true; };
    if (b.k === 'arma') {
      const i = a.ranuras.findIndex(r => r && r.id === b.id); if (i >= 0 && !pedido) { const bl = ARMAS[b.id].bala; if (b.n > 0 && a.balas[bl] < BALAS[bl].max) { const q = Math.min(b.n, BALAS[bl].max - a.balas[bl]); a.balas[bl] += q; b.n = 0; if (!a.mente) this.ev('toma', { a, b: { ...b, k: 'bala', id: bl, n: q }, q: 'bala' }); } return a.mente ? ok('arma') : false; }
      let s = a.ranuras.indexOf(null); if (s < 0) { if (pedido) s = a.cur < 2 ? a.cur : 0; else if (a.mente) { const [p, q] = a.ranuras, v = r => ARMAS[r.id].nivel + (a.balas[ARMAS[r.id].bala] + r.n > 0 ? 0 : -5); s = v(p) <= v(q) ? 0 : 1; if (v(a.ranuras[s]) >= v(b)) return false; } else return false; }
      const v = a.ranuras[s]; if (v) { const n = this.soltar('arma', v.id, v.n, a.x, this.fisica.apoyo(a.x, a.z, a.y), a.z); n.de = a; } a.ranuras[s] = { id: b.id, n: b.n }; if (a.cur === 2 || s === a.cur) { a.cur = s; a.tRec = 0; a.nRaf = 0; } return ok('arma', { vieja: v?.id, mano: a.cur === s, s });
    }
    if (b.k === 'bala') { const m = BALAS[b.id].max, q = Math.min(b.n, m - a.balas[b.id]); if (q <= 0) return false; a.balas[b.id] += q; b.n -= q; this.ev('toma', { a, b: { ...b, n: q }, q: 'bala' }); return (b.ido = b.n <= 0); }
    if (b.k === 'chaleco') { const v = b.n * 100; if (a.chaleco >= v - 5) return false; a.chaleco = v; return ok('chaleco'); }
    if (b.k === 'yelmo' || b.k === 'patas' || b.k === 'visor') { if (a[b.k]) return false; a[b.k] = true; return ok(b.k); }
    const m = ITEMS[b.k].max, q = Math.min(b.n, m - a[b.k]); if (q <= 0) return false; a[b.k] += q; b.n -= q; this.ev('toma', { a, b: { ...b, n: q }, q: b.k }); return (b.ido = b.n <= 0);
  }
  armaCerca(a) { let r = null, m = 2.4; for (const b of this.botin) if (b.k === 'arma') { const d = hyp(b.x - a.x, b.z - a.z); if (d < m && Math.abs(this.altura(b) - a.y) < 1.9 && !a.ranuras.some(s => s && s.id === b.id)) { m = d; r = b; } } return r; }
}
const REMO = { id: 'remo', n: 0 };
const QUIETO = { x: 0, z: 0 };
export { REMO, HALF, CELL };
