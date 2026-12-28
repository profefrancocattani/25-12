// Todo el sonido se genera por código. Las recetas están en src/sonido/; acá se eligen, se ubican en el espacio y se mezclan.
import { clamp, lerp, smooth } from '../juego/util.js';
import { ARMAS } from '../juego/datos.js';
import { SR } from '../sonido/sintesis.js';
import { HAZ, MEDIO, VARIAS } from '../sonido/recetas.js';
import * as A from '../sonido/armeria.js';
import * as W from '../sonido/mundo.js';
// Volumen de cada arma en la mano: unos 6 dB entre la más chica y la más grande.
const VOL = { g18c: 0.6, mp5: 0.66, thompson: 0.78, deagle: 0.84, saiga: 0.98, aa12: 0.92, ak47: 0.8, m4a1: 0.74, ar15: 0.74, m14: 0.82, svd: 0.92, awm: 1.02, barrett: 1.12, m249: 0.76, rpg7: 0.8 };
const VAINA = { pistola: 0, m556: 1, m762: 1, magnum: 2, cartuchos: 3 }, LENTA = new Set(['g18c', 'deagle', 'mp5', 'thompson']), al = a => 1 + (Math.random() - 0.5) * a;
export class Sonido {
  constructor() { this.on = true; this.vol = 1; this.ctx = null; this.oido = { x: 0, y: 0, z: 0, yaw: 0 }; this.rec = {}; this.crudo = new Map(); this.bufs = new Map(); this.voces = []; this.colas = {}; this.ult = {}; this.tope = 28; this.lugarAqui = 'campo'; this.tapa = null; this.fila = []; this.precalienta(); }
  // ---------- Banco: los sonidos se cocinan de a uno, en otro hilo; si el navegador no deja, en ratos libres ----------
  precalienta() {
    const v = (k, ...a) => { for (let i = 0; i < (VARIAS[k] || 1); i++) this.fila.push([k, ...a, ...(VARIAS[k] ? [i] : [])].join(':')); }, S = ['pasto', 'arena', 'madera', 'piedra', 'chapa', 'agua', 'nieve'];
    this.fila.push('mar', 'cola:campo', 'cola:pueblo'); for (const s of S) v('paso', s); for (const id in A.TIROS) v('tiro', id); for (const l of ['bosque', 'adentro', 'cantera']) this.fila.push('cola:' + l); for (const k of [0, 1, 2]) v('lejos', k); for (const id in W.TACTO) if (id !== 'remo') this.fila.push('agarrar:' + id);
    for (const s of ['tierra', 'madera', 'chapa', 'piedra', 'agua', 'gente']) v('impacto', s); v('latigazo'); v('zumbido'); v('rebote'); v('explosion'); this.fila.push('cohete', 'clic', 'apuntar:0', 'apuntar:1', 'cerrojo:awm', 'sirena', 'motor:catanga', 'motor:chicharra', 'motor:chalana'); for (const id in W.TACTO) this.fila.push('sacar:' + id); for (const k of [0, 1, 2, 3]) for (const d of [0, 1]) v('vaina', k, d); v('trueno'); this.fila.push('lluvia:0', 'lluvia:1');
    const paso = () => { const t = performance.now(); while (this.fila.length && performance.now() - t < 6) this.cruda(this.fila.shift()); if (this.fila.length) setTimeout(paso, this.ctx ? 40 : 12); else this.andando = false; }; this.andando = true; this.tanda = paso; const txt = globalThis.document?.getElementById('obrero')?.textContent; if (!txt || !globalThis.Worker) { setTimeout(paso, 300); return; }
    try { let va = null; const w = new Worker(URL.createObjectURL(new Blob([txt], { type: 'text/javascript' }))), manda = () => { do va = this.fila.shift(); while (va && (this.bufs.has(va) || this.crudo.has(va))); if (va) w.postMessage(va); else this.andando = false; };
      w.onmessage = ({ data: [k, x] }) => { if (!this.bufs.has(k) && !this.crudo.has(k)) this.crudo.set(k, x); manda(); }; w.onerror = () => { w.terminate(); this.tanda = paso; if (va) this.fila.unshift(va); this.andando = true; paso(); }; this.tanda = manda; manda(); } catch { setTimeout(paso, 300); }
  }
  pide(k) { if (this.bufs.has(k) || this.crudo.has(k)) return; const i = this.fila.indexOf(k); if (i >= 0) this.fila.splice(i, 1); this.fila.unshift(k); if (!this.andando) { this.andando = true; setTimeout(this.tanda, 20); } }
  cruda(k) { if (!this.crudo.has(k) && !this.bufs.has(k)) { const [q, ...a] = k.split(':'); this.crudo.set(k, HAZ[q](...a)); } return this.crudo.get(k); }
  buf(k) { let b = this.bufs.get(k); if (b) return b; const x = this.cruda(k), C = Array.isArray(x) ? x : [x]; b = this.ctx.createBuffer(C.length, C[0].length, MEDIO.has(k.split(':')[0]) ? SR / 2 : SR); C.forEach((c, i) => b.getChannelData(i).set(c)); this.bufs.set(k, b); this.crudo.delete(k); return b; }
  // Una variante distinta de la anterior, para que no canse.
  vari(k) { const n = VARIAS[k.split(':')[0]], u = this.ult[k] ?? -1; let i = Math.floor(Math.random() * (n - (u >= 0 ? 1 : 0))); if (u >= 0 && i >= u) i++; this.ult[k] = i; return k + ':' + i; }
  // ---------- Mezcla ----------
  arrancar() {
    if (this.ctx) { if (!this.quieto && this.ctx.state !== 'running') this.ctx.resume?.(); return; } const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; const c = (this.ctx = new AC({ latencyHint: 'interactive' })), G = (v, a) => { const g = c.createGain(); g.gain.value = v; if (a) g.connect(a); return g; };
    // salida: compresor suave, se descuenta lo que sube solo (0.849) y un tope redondeado para que no recorte feo
    const fin = c.createWaveShaper(), cu = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); cu[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); } fin.curve = cu; fin.connect(c.destination); const pre = G(0.5, fin), post = G(0.849, pre), k = c.createDynamicsCompressor(); k.threshold.value = -2.5; k.knee.value = 0; k.ratio.value = 20; k.attack.value = 0.001; k.release.value = 0.1; k.connect(post);
    this.sal = G(this.nivel(), k); this.oreja = c.createBiquadFilter(); this.oreja.type = 'lowpass'; this.oreja.frequency.value = 20000; this.oreja.Q.value = 0.4; this.oreja.connect(this.sal); this.b = { arma: G(1, this.oreja), mundo: G(1, this.oreja), manos: G(0.85, this.oreja), ambiente: G(1, this.oreja), ui: G(1, this.sal) };
    const n = c.sampleRate * 2, b = (this.ruido = c.createBuffer(1, n, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const m = Math.floor(c.sampleRate * 0.32), sb = c.createBuffer(2, m, c.sampleRate); for (let k = 0; k < 2; k++) { const e = sb.getChannelData(k); for (let i = 0; i < m; i++) e[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / m, 3.6); } const sala = c.createConvolver(); sala.buffer = sb; this.sala = G(0.14); this.sala.connect(sala).connect(this.oreja); this.b.manos.connect(this.sala); this.b.mundo.connect(G(0.6, this.sala));
    // ambiente: mar en bucle, dos vientos con ráfagas y lluvia
    const capa = (f, q, lfo, prof) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; const v = G(0, this.b.ambiente), o = c.createOscillator(), og = G(prof); o.frequency.value = lfo; o.connect(og).connect(fl.frequency); o.start(); s.connect(fl).connect(v); s.start(0, Math.random()); return { v, fl }; }; this.v1 = capa(330, 0.6, 0.11, 90); this.v2 = capa(740, 2.2, 0.07, 330);
    const bucle = k => { const v = G(0, this.b.ambiente), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 9000; f.connect(v); return { v, f, k, s: null }; }; this.mar = bucle('mar'); this.ll = [bucle('lluvia:0'), bucle('lluvia:1')];
    c.onstatechange = () => { this.corte = c.state !== 'running'; }; // una llamada o una alarma lo cortan: hasta que vuelva no se agenda nada
  }
  nivel() { return this.on ? 0.95 * this.vol : 0; }
  prender(v, vol = this.vol) { this.on = v; this.vol = vol; if (this.ctx) this.sal.gain.setTargetAtTime(this.nivel(), this.ctx.currentTime, 0.05); }
  // En pausa se congela el reloj del audio: lo que estaba sonando sigue donde quedó.
  pausa(si) { this.quieto = si; if (!this.ctx) return; if (si) this.ctx.suspend?.(); else this.ctx.resume?.(); }
  get listo() { return this.ctx && this.on && !this.quieto && !this.corte; }
  calla(v, k = 0.012) { if (!v || !this.ctx) return; const t = this.ctx.currentTime; v.v.gain.cancelScheduledValues(t); v.v.gain.setTargetAtTime(0, t, k); try { v.s?.stop(t + k * 7); } catch { /* ya terminó */ } v.fin = Math.min(v.fin, t + k * 7); }
  silencio() { for (const k in this.rec) this.cortar(k); for (const v of this.voces) this.calla(v, 0.03); this.voces.length = 0; this.colas = {}; this.sac = null; this.prox = 0; this.lluvia(0); this.motores([]); if (this.ctx) { for (const q of [this.mar, this.v1, this.v2]) q.v.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); this.oreja.frequency.cancelScheduledValues(this.ctx.currentTime); this.oreja.frequency.setTargetAtTime(20000, this.ctx.currentTime, 0.1); } }
  // Toca un sonido del banco. prio: quién cede el lugar cuando hay demasiado sonando.
  voz(k, { g = 1, pan = 0, lp = 0, rate = 1, t = 0, bus = 'mundo', prio = 1, sigue = 0 } = {}) {
    const c = this.ctx, T = c.currentTime; if (g < 0.004) return null; const V = (this.voces = this.voces.filter(v => v.fin > T)); if (V.length >= this.tope) { let p = 0; for (let i = 1; i < V.length; i++) if (V[i].prio < V[p].prio) p = i; if (V[p].prio > prio) return null; this.calla(V[p], 0.004); V.splice(p, 1); }
    const b = this.buf(k), s = c.createBufferSource(), v = c.createGain(); s.buffer = b; s.playbackRate.value = rate; v.gain.value = g; let o = s; if (lp && lp < 17000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.5; o = o.connect(f); } o.connect(v); let p = null; if ((pan || sigue) && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(this.b[bus]); } else v.connect(this.b[bus]);
    s.start(T + t); const r = { s, v, p, prio, fin: T + t + b.duration / rate }; V.push(r); return r;
  }
  // Dónde está algo respecto del oído: volumen, lado, agudos que se pierden en el aire y retraso.
  lugar(p, alc = 130, ref = 5) {
    const o = this.oido, dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz, (p.y ?? o.y) - o.y); if (!(d <= alc)) return null; const l = d < 1 ? 0 : (dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw)) / d, fr = d < 1 ? 1 : (-dx * Math.sin(o.yaw) - dz * Math.cos(o.yaw)) / d;
    return { g: Math.pow(ref / Math.max(ref, d), 0.9) * (1 - Math.pow(d / alc, 4)), pan: clamp(l * 0.85, -1, 1), d, lp: (18500 * Math.exp(-d / 80) + 700) * (fr < 0 ? 1 + fr * 0.42 : 1), t: d / 343 };
  }
  // Una pared en el medio baja el volumen y se come los agudos.
  tapado(l, p) { if (l && l.d > 3 && this.tapa?.(p)) { l.g *= 0.55; l.lp = Math.min(l.lp, 1500); l.tap = 1; } return l; }
  // Al tirar, el mar y el viento se agachan un momento. Una explosión cerca además te tapa los oídos.
  agacha(k, seg) { const g = this.b.ambiente.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, 0.02); g.setTargetAtTime(1, t + seg, 0.3); }
  aturde(k) { const f = this.oreja.frequency, t = this.ctx.currentTime; f.cancelScheduledValues(t); f.setTargetAtTime(lerp(9000, 650, k), t + 0.05, 0.03); f.setTargetAtTime(20000, t + 0.35 + k * 0.5, 0.5 + k * 0.6); }
  // ---------- Disparos ----------
  cola(de, tam, g, l) { const a = this.colas[de]; if (a) this.calla(a, 0.05); return (this.colas[de] = this.voz('cola:' + this.lugarAqui, { g: g * [0.7, 1, 1.35][tam], pan: (l?.pan || 0) * 0.6, lp: l ? Math.min(l.lp, 5000) : 0, rate: [1.14, 1, 0.86][tam] * al(0.04), t: (l?.t || 0) + 0.004, bus: 'arma', prio: de ? 2 : 6 })); }
  // e: { n: balas que quedan, carga, de: número de quien tira, frente: 1 si apunta hacia vos y −1 si te da la espalda, duro: piso firme }
  tiro(w, p, mio, e = {}) {
    if (!this.listo) return; const d = ARMAS[w], tam = A.TIROS[w]?.tam ?? 2, rpg = w === 'rpg7';
    if (mio) {
      this.voz(rpg ? 'cohete' : this.vari('tiro:' + w), { g: VOL[w] * al(0.1), rate: al(0.045), bus: 'arma', prio: 9 }); this.cola(0, tam, this.lugarAqui === 'adentro' ? 0.62 : 0.36); this.agacha(tam ? 0.4 : 0.55, 0.22);
      // Los últimos tiros suenan más metálicos, y el último deja el cerrojo trabado
      if (d.carga > 3 && e.n > 0 && e.n <= Math.ceil(d.carga * 0.22)) { const s = this.nodo(0.5, 0, 'manos'), f = lerp(2300, 1450, e.n / (d.carga * 0.22)); this.metal(s, { f, dur: 0.07, g: [0.32, 0.46, 0.5][tam], t0: [0.045, 0.06, 0.15][tam] }); } if (e.n === 0 && !rpg && w !== 'awm') { const s = this.nodo(0.6, 0, 'manos'), k = [1, 1.3, 2][tam], t = [0.05, 0.07, 0.16][tam]; this.metal(s, { f: 1250, dur: 0.07, g: 0.28 * k, t0: t }); this.metal(s, { f: 820, dur: 0.06, g: 0.2 * k, t0: t + 0.012 }); }
      if (w === 'awm' && e.n > 0) this.sac = this.voz('cerrojo:awm', { g: 0.5, t: 0.34, bus: 'manos', prio: 8 });
    } else {
      const l = this.tapado(this.lugar(p, 420, 9), p); if (!l) return; l.g = Math.pow(9 / Math.max(9, l.d), 0.7) * (1 - Math.pow(l.d / 420, 4)) * (l.tap ? 0.55 : 1); /* cuanto más lejos, siempre más bajo */ const cer = smooth(170, 40, l.d), lej = smooth(50, 170, l.d), dir = 0.78 + 0.22 * (e.frente ?? 1);
      if (cer > 0.02) this.voz(rpg ? 'cohete' : this.vari('tiro:' + w), { g: VOL[w] * l.g * cer * dir * 0.95, pan: l.pan, lp: l.lp * (0.7 + 0.3 * dir), rate: al(0.05), t: l.t, bus: 'arma', prio: 5 - l.d / 60 }); if (lej > 0.02) this.voz(this.vari('lejos:' + tam), { g: VOL[w] * lej * dir * 0.35 * (1 - l.d / 420) * (l.tap ? 0.7 : 1), pan: l.pan, lp: Math.max(700, l.lp), rate: al(0.08), t: l.t, bus: 'arma', prio: 3 - l.d / 200 }); if (l.d < 40) this.pide('recargar:' + w); if (l.d < 400) this.cola(e.de || 1, tam, (0.3 * l.g * dir + 0.07) * (1 - (l.d / 420) ** 2), l);
      if (w === 'awm' && l.d < 14) this.voz('cerrojo:awm', { g: l.g * 0.35, pan: l.pan, lp: l.lp, t: 0.34 }); if (l.d > 9) return;
    }
    const v = VAINA[d.bala]; if (v !== undefined) { const t = this.ctx.currentTime; this.tV = (this.tV || []).filter(q => q > t); if (mio || this.tV.length < 4) { const l = mio ? null : this.lugar(p, 12, 3), t0 = (w === 'awm' ? 0.85 : 0.5) + Math.random() * 0.22; if (this.voz(this.vari(`vaina:${v}:${e.duro ? 1 : 0}`), { g: (e.duro ? 0.16 : 0.09) * (l ? l.g * 0.7 : 1), pan: l ? l.pan : 0.3, rate: al(0.12), t: t0, prio: mio ? 2.2 : 0 })) this.tV.push(t + t0 + 0.2); } }
  }
  // Una bala ajena que pasa cerca de tu cabeza. Llega antes que el estampido: avisa que te tiran y de dónde.
  silba(w, a, b) {
    if (!this.listo) return; const o = this.oido, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L2 = dx * dx + dy * dy + dz * dz || 1, u = clamp(((o.x - a.x) * dx + (o.y - a.y) * dy + (o.z - a.z) * dz) / L2, 0, 1), q = { x: a.x + dx * u, y: a.y + dy * u, z: a.z + dz * u }, m = Math.hypot(q.x - o.x, q.y - o.y, q.z - o.z), s = u * Math.sqrt(L2); if (m > 6 || s < 7) return; const t = this.ctx.currentTime; if (t - (this.tS || 0) < 0.07) return; this.tS = t;
    const l = this.lugar(q, 20, 6), k = 1 - m / 7; if (w === 'rpg7') { const T = s / ARMAS.rpg7.vel; this.soplo(this.nodo(k, l.pan), { f: 420, f2: 1300, q: 0.9, dur: 0.9, g: 0.75, t0: Math.max(0, T - 0.4) }); this.voz(this.vari('zumbido'), { g: k * 0.8, pan: l.pan, rate: 0.35, t: Math.max(0, T - 0.26), prio: 7 }); return; } /* el cohete se oye venir */ const lento = LENTA.has(w) || ARMAS[w].clase === 'escopeta'; this.voz(this.vari(lento ? 'zumbido' : 'latigazo'), { g: k * (lento ? 0.4 : 0.62), pan: l.pan, rate: al(0.16), t: s / (lento ? 380 : 780), prio: 7 }); if (!lento && k > 0.4) this.voz(this.vari('zumbido'), { g: k * 0.2, pan: -l.pan, rate: 1.25 * al(0.2), t: s / 780 + 0.02, prio: 2 });
  }
  impacto(que, p) { if (!this.listo) return; const l = this.lugar(p, 60, 5); if (!l) return; const t = this.ctx.currentTime; if (t - (this.tI || 0) < 0.012) return; this.tI = t; this.voz(this.vari('impacto:' + que), { g: l.g * 0.46, pan: l.pan, lp: l.lp, rate: al(0.18), t: l.t, prio: 3.6 - l.d / 15 }); if ((que === 'piedra' || que === 'chapa') && l.d < 35 && Math.random() < 0.2) this.voz(this.vari('rebote'), { g: l.g * 0.22, pan: clamp(l.pan + (Math.random() - 0.5), -1, 1), rate: al(0.3), t: l.t + 0.01, prio: 1 }); }
  // Pasos: los propios apenas; los ajenos, con más presencia, porque avisan.
  pisa(p, suelo, modo, mio) { if (!this.listo) return; const [g0, alc] = [[0.05, 9], [0.13, 24], [0.2, 36]][modo], l = mio ? null : this.tapado(this.lugar(p, alc, 4), p); if (!mio && !l) return; this.voz(this.vari('paso:' + suelo), { g: mio ? g0 * (suelo === 'agua' ? 1.5 : 1) : l.g * g0 * 3.4, pan: l?.pan || 0, lp: l?.lp || 0, rate: al(0.14) * (modo === 2 ? 1.05 : 0.96), prio: mio ? 1 : 4 - l.d / 20 }); }
  // ---------- Piezas sueltas, para los ítems, los avisos y la interfaz ----------
  nodo(g, pan = 0, bus = 'mundo') { const c = this.ctx, v = c.createGain(); v.gain.value = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(this.b[bus]); } else v.connect(this.b[bus]); return v; }
  golpe(sal, { f = 1200, f2 = f, q = 0.7, tipo = 'lowpass', dur = 0.15, g = 0.6, t0 = 0 }) { const c = this.ctx, t = c.currentTime + t0, s = c.createBufferSource(); s.buffer = this.ruido; const fl = c.createBiquadFilter(); fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t + dur); const v = c.createGain(); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(fl).connect(v).connect(sal); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  tono(sal, { f = 440, f2 = f, tipo = 'sine', dur = 0.15, g = 0.3, t0 = 0, at = 0.004 }) { const c = this.ctx, t = c.currentTime + t0, o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); const v = c.createGain(); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(g, t + at); v.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(v).connect(sal); o.start(t); o.stop(t + dur + 0.02); }
  soplo(sal, { f = 700, f2 = 2200, q = 0.8, dur = 0.16, g = 0.12, t0 = 0 }) { const c = this.ctx, t = c.currentTime + t0, s = c.createBufferSource(); s.buffer = this.ruido; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f2, t + dur); const v = c.createGain(); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(g, t + dur * 0.45); v.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(fl).connect(v).connect(sal); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  metal(sal, { f = 900, dur = 0.12, g = 0.2, t0 = 0, roce = 1 }) { const k = 1 + (Math.random() - 0.5) * 0.05; [1, 2.76, 5.4].forEach((m, i) => this.tono(sal, { f: f * m * k, dur: dur / (1 + i * 0.6), g: g / (1 + i), t0, at: 0.001 })); this.golpe(sal, { f: Math.min(9000, f * 4.2), f2: f * 1.7, tipo: 'bandpass', q: 1.4, dur: 0.03, g: g * 2.6 * roce, t0 }); }
  bulto(sal, { f = 140, g = 0.4, t0 = 0, dur = 0.12 }) { this.tono(sal, { f, f2: f * 0.45, dur, g, t0, at: 0.002 }); this.golpe(sal, { f: f * 6, f2: f * 1.5, dur: dur * 0.6, g: g * 0.8, t0 }); }
  // ---------- Agarrar, cambiar y recargar ----------
  // Premio: de una nota corta a una campana de barco, según lo buena que sea el arma.
  premio(s, nivel, t0) { const L = nivel >= 7 ? [587, 740, 880, 1175] : nivel >= 6 ? [587, 740, 880] : nivel >= 4 ? [587, 740] : [587]; L.forEach((f, i) => { this.tono(s, { f, tipo: 'triangle', dur: 0.26 + nivel * 0.03, g: 0.085, t0: t0 + i * 0.055, at: 0.006 }); this.tono(s, { f: f * 2, dur: 0.18, g: 0.03, t0: t0 + i * 0.055 }); }); if (nivel >= 7) { const t = t0 + L.length * 0.055; [1, 2.01, 2.76, 5.4].forEach((m, i) => this.tono(s, { f: 1175 * m * 0.5, dur: 1.3 / (1 + i * 0.7), g: 0.07 / (1 + i * 0.6), t0: t, at: 0.002 })); } }
  // q: { k, id, vieja, mano }. Sin p es lo propio; con p, un rival cercano: se oye solo el gesto.
  toma(q, p = null) {
    if (!this.listo) return; const ahora = this.ctx.currentTime; if (!p && q.k !== 'arma' && (this.prox || 0) - ahora > 0.35) return; const l = p ? this.lugar(p, 14, 3) : { g: 1, pan: 0 }; if (!l) return; const s = this.nodo(l.g * (p ? 0.7 : 1), l.pan, p ? 'mundo' : 'manos'), t0 = p ? 0 : clamp((this.prox || 0) - ahora, 0, 0.35), M = (f, t, g = 0.14, dur = 0.08) => this.metal(s, { f, g, dur, t0: t0 + t }); let dura = 0.08;
    if (q.k === 'arma') {
      const w = W.TACTO[q.vieja], h = w && q.vieja !== 'remo'; if (!p) { this.calla(this.sac); if (h) { this.soplo(s, { f: 1500, f2: 500, dur: 0.13, g: 0.14, t0 }); this.voz(this.vari('impacto:' + (w.madera ? 'madera' : 'tierra')), { g: 0.2 + w.peso * 0.12, t: t0 + 0.34, rate: 1.15 - w.peso * 0.3 }); M(w.f * 0.6, 0.35, 0.12 * w.peso, 0.1); M(w.f * 0.85, 0.44, 0.06, 0.07); } }
      const v = this.voz((q.mano || p ? 'agarrar:' : 'sacar:') + q.id, { g: p ? l.g * 0.5 : q.mano ? 0.76 : 0.55, pan: l.pan, t: t0 + (h && !p ? 0.05 : 0), bus: p ? 'mundo' : 'manos', prio: p ? 2 : 8 }); if (!p) { this.sac = v; this.premio(s, ARMAS[q.id].nivel, t0 + 0.42); this.pide('recargar:' + q.id); if (A.TIROS[q.id]) for (let i = 0; i < 3; i++) this.pide(`tiro:${q.id}:${i}`); } dura = 0.3;
    } else ({
      bala: () => { if (q.id === 'cartuchos') { for (let i = 0; i < 4; i++) { this.tono(s, { f: 760 + (i * 137) % 260, f2: 520, tipo: 'triangle', dur: 0.045, g: 0.15, t0: t0 + i * 0.042 }); this.golpe(s, { f: 2100, f2: 800, dur: 0.03, g: 0.2, t0: t0 + i * 0.042 }); } } else if (q.id === 'cohetes') { this.bulto(s, { f: 110, g: 0.45, t0 }); M(540, 0.05, 0.2, 0.2); } else { const b = { pistola: 3300, m556: 2700, m762: 2200, magnum: 1650 }[q.id] || 2600; for (let i = 0; i < 6; i++) M(b * (1 + ((i * 0.37) % 1) * 0.5), i * 0.026 + (i % 2) * 0.008, 0.085 - i * 0.008, 0.09); this.bulto(s, { f: 230, g: 0.16, t0, dur: 0.07 }); } dura = 0.14; },
      mate: () => { this.tono(s, { f: 310, f2: 250, tipo: 'triangle', dur: 0.1, g: 0.32, t0 }); this.golpe(s, { f: 900, f2: 300, dur: 0.05, g: 0.24, t0 }); for (let i = 0; i < 5; i++) this.tono(s, { f: 420 + i * 95, f2: 640 + i * 120, dur: 0.055, g: 0.1, t0: t0 + 0.09 + i * 0.045 }); dura = 0.24; },
      botiquin: () => { this.soplo(s, { f: 1300, f2: 5200, q: 2.4, dur: 0.2, g: 0.32, t0 }); M(1500, 0.2, 0.17); this.bulto(s, { f: 170, g: 0.24, t0: t0 + 0.2 }); [659, 880].forEach((f, i) => this.tono(s, { f, dur: 0.24, g: 0.085, t0: t0 + 0.2 + i * 0.07 })); dura = 0.26; },
      chaleco: () => { this.soplo(s, { f: 380, f2: 1200, dur: 0.18, g: 0.34, t0 }); for (let i = 0; i < 9; i++) this.golpe(s, { f: 3400 + (i * 733) % 1500, f2: 2200, tipo: 'bandpass', q: 1.2, dur: 0.018, g: 0.2, t0: t0 + 0.14 + i * 0.014 }); this.bulto(s, { f: 125, g: 0.4, t0: t0 + 0.27 }); dura = 0.3; },
      yelmo: () => { this.bulto(s, { f: 150, g: 0.3, t0 }); [392, 790, 1082, 2116].forEach((f, i) => this.tono(s, { f, dur: 0.95 / (1 + i * 0.55), g: 0.13 / (1 + i * 0.5), t0, at: 0.002 })); dura = 0.2; },
      patas: () => { for (const t of [0, 0.13]) { this.tono(s, { f: 250, f2: 110, dur: 0.08, g: 0.36, t0: t0 + t }); this.golpe(s, { f: 1500, f2: 380, dur: 0.06, g: 0.34, t0: t0 + t }); } dura = 0.22; },
      visor: () => { [1900, 2350, 2900].forEach((f, i) => M(f, i * 0.06, 0.13, 0.06)); this.tono(s, { f: 2350, dur: 0.4, g: 0.045, t0: t0 + 0.14 }); dura = 0.2; },
      boya: () => { M(760, 0, 0.24, 0.16); this.bulto(s, { f: 160, g: 0.34, t0 }); M(3000, 0.12, 0.13, 0.14); dura = 0.2; },
    })[q.k]?.(); if (!p) this.prox = ahora + t0 + dura;
  }
  // Pasar de un arma a otra. Una sola mano: lo que estaba sonando se corta.
  saca(id) { if (!this.listo) return; this.cortar(); this.calla(this.sac); this.sac = this.voz('sacar:' + id, { g: 0.8, rate: al(0.05), bus: 'manos', prio: 8 }); if (id !== 'remo') this.pide('recargar:' + id); }
  // La recarga dura justo lo que tarda cada arma. Si se corta, cortar() la calla. de: 0 propia; si no, número de rival.
  recarga(id, p = null, de = 0) { if (!this.listo) return; this.cortar(de); const l = p ? this.tapado(this.lugar(p, 20, 3), p) : { g: 1, pan: 0 }; if (!l) return; if (!p) this.calla(this.sac); const v = this.voz('recargar:' + id, { g: p ? l.g * 0.55 : 0.85, pan: l.pan, lp: l.lp, bus: p ? 'mundo' : 'manos', prio: p ? 3 : 8, sigue: p ? 1 : 0 }); if (v) this.rec[de] = v; }
  // La recarga de un rival dura segundos: si girás o te alejás, el sonido cambia de lado con él.
  sigue(de, p) { const r = this.rec[de]; if (!r || !this.listo || r.fin < this.ctx.currentTime + 0.1) return; const l = this.tapado(this.lugar(p, 20, 3), p), t = this.ctx.currentTime; r.v.gain.setTargetAtTime(l ? l.g * 0.55 : 0, t, 0.06); if (l) r.p?.pan.setTargetAtTime(l.pan, t, 0.06); }
  cortar(de = 0) { this.calla(this.rec[de]); delete this.rec[de]; }
  apunta(sube) { if (this.listo) this.voz('apuntar:' + (sube ? 1 : 0), { g: sube ? 0.24 : 0.15, rate: al(0.1), bus: 'manos', prio: 1 }); }
  // ---------- Motores ----------
  // Una voz para el vehículo propio y otra para el más cercano. Cada una recibe { tipo, k (0 a 1, revoluciones), p, mio } o null.
  motores(l) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; this.mot ||= [0, 1].map(() => { const f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner?.(); f.type = 'lowpass'; g.gain.value = 0; f.connect(g); if (p) g.connect(p).connect(this.b.mundo); else g.connect(this.b.mundo); return { f, g, p, s: null, tipo: '' }; });
    this.mot.forEach((v, i) => {
      const m = l[i], u = m && this.on && (m.mio ? { g: 1, pan: 0, lp: 16000 } : this.lugar(m.p, 130, 7)); if (!u) { v.g.gain.setTargetAtTime(0, t, 0.09); if (v.s && (v.ocio = (v.ocio || t)) < t - 1.5) { v.s.stop(); v.s = null; v.tipo = ''; } return; } v.ocio = 0;
      if (v.tipo !== m.tipo) { const K = 'motor:' + m.tipo; if (!this.bufs.has(K) && !this.crudo.has(K)) { this.pide(K); return; } v.s?.stop(t + 0.05); v.s = c.createBufferSource(); v.s.buffer = this.buf(K); v.s.loop = true; v.s.connect(v.f); v.s.start(t, Math.random()); v.tipo = m.tipo; }
      const [r0, r1, vol] = { catanga: [0.62, 1.95, 0.3], chicharra: [0.6, 2.3, 0.22], chalana: [0.7, 1.7, 0.34] }[m.tipo], temblor = 1 + (Math.random() - 0.5) * 0.03 * (1 - m.k); v.s.playbackRate.setTargetAtTime((r0 + (r1 - r0) * m.k) * temblor, t, 0.12); v.f.frequency.setTargetAtTime(Math.min(u.lp, 900 + m.k * 5200), t, 0.1); v.g.gain.setTargetAtTime(u.g * vol * (0.5 + m.k * 0.6), t, 0.07); if (v.p) v.p.pan.setTargetAtTime(u.pan, t, 0.1);
    });
  }
  // ---------- Ambiente ----------
  bucles() { for (const q of [this.mar, ...this.ll]) if (!q.s && (this.bufs.has(q.k) || this.crudo.has(q.k))) { const s = (q.s = this.ctx.createBufferSource()); s.buffer = this.buf(q.k); s.loop = true; s.connect(q.f); s.start(0, Math.random() * 2); } }
  // altura: metros sobre el agua. k: cuánto avanzó la tormenta. lug: dónde está el oído.
  ambiente(altura, k, lug = 'campo') { if (!this.ctx) return; this.bucles(); this.lugarAqui = lug; const t = this.ctx.currentTime, d = lug === 'adentro' ? 0.4 : 1; this.mar.v.gain.setTargetAtTime(clamp(0.24 - altura * 0.0075, 0.03, 0.24) * d, t, 0.8); this.mar.f.frequency.setTargetAtTime(d < 1 ? 900 : clamp(9000 - altura * 170, 1600, 9000), t, 0.5); this.v1.v.gain.setTargetAtTime((0.05 + clamp(altura * 0.0022, 0, 0.07) + k * 0.09) * d, t, 0.8); this.v2.v.gain.setTargetAtTime((clamp(altura * 0.0012, 0, 0.035) + k * 0.05) * (d < 1 ? 0.7 : 1), t, 0.8); this.sala.gain.setTargetAtTime(d < 1 ? 0.34 : 0.13, t, 0.3); }
  lluvia(k) { if (!this.ctx) return; const t = this.ctx.currentTime, a = this.lugarAqui === 'adentro'; this.ll[0].v.gain.setTargetAtTime(k * (a ? 0.03 : 0.17), t, 0.4); this.ll[1].v.gain.setTargetAtTime(k * (a ? 0.24 : 0), t, 0.4); }
  // Con poca vida, el corazón. Se apaga al curarte.
  latido(vida) { if (!this.listo || vida > 28 || vida <= 0) return; const t = this.ctx.currentTime; if (t < (this.tL || 0)) return; this.tL = t + 0.62 + vida * 0.014; const s = this.nodo(0.5, 0, 'ui'); this.tono(s, { f: 74, f2: 46, dur: 0.13, g: 0.6, at: 0.008 }); this.golpe(s, { f: 260, f2: 90, dur: 0.07, g: 0.35 }); this.tono(s, { f: 66, f2: 42, dur: 0.12, g: 0.4, t0: 0.17, at: 0.008 }); this.golpe(s, { f: 220, f2: 80, dur: 0.06, g: 0.24, t0: 0.17 }); }
  // ---------- Todo lo demás ----------
  explota(p) { const l = this.lugar(p, 460, 16); if (!l) return; const c = smooth(150, 40, l.d); if (c > 0.02) this.voz(this.vari('explosion'), { g: 1.15 * l.g * c, pan: l.pan, lp: l.lp, rate: al(0.1), t: l.t, bus: 'arma', prio: 8 }); if (c < 0.98) this.voz(this.vari('lejos:2'), { g: 0.75 * (1 - c) * Math.pow(1 - l.d / 460, 1.2), pan: l.pan, rate: 0.6 * al(0.08), t: l.t, bus: 'arma', prio: 5 }); this.cola('b', 2, 0.5 * l.g + 0.05, l); if (l.d < 60) this.agacha(0.25, 0.8); if (l.d < 17) this.aturde(1 - l.d / 17); }
  hacer(q, p, mio) {
    if (!this.listo) return; if (q === 'explota') return this.explota(p); const A = { agua: 34, remo: 40, gaviota: 130, sale: 120, chapuzon: 60, salta: 16, abre: 60, choca: 110, arranca: 50, arrolla: 60, hunde: 80, rebota: 40, cura: 16, cae: 24, arde: 60, corcho: 24 }[q], l = mio || !p ? { g: 1, pan: 0, d: 0, t: 0 } : this.lugar(p, A || 60, q === 'gaviota' ? 24 : 5); if (!l) return;
    const B = (k, o) => this.voz(k, { pan: l.pan, lp: l.lp, t: l.t, bus: p || mio ? 'mundo' : 'ui', ...o, g: (o.g ?? 1) * l.g }); if (q === 'seco') return void B('clic', { g: 0.42, rate: al(0.06), bus: 'manos', prio: 7 }); if (q === 'sirena') return void B('sirena', { g: 0.5, bus: 'mundo', prio: 9 }); if (q === 'trueno') return void B(this.vari('trueno'), { g: 0.75, rate: al(0.2), pan: (Math.random() - 0.5) * 1.2, bus: 'mundo', prio: 8 });
    const s = this.nodo(l.g, l.pan, !p && ['acierto', 'cabeza', 'baja', 'boton', 'gana', 'pierde', 'cajon', 'dano'].includes(q) ? 'ui' : 'mundo'), G = o => this.golpe(s, o), T = o => this.tono(s, o), M = o => this.metal(s, o);
    ({
      remo: () => { this.soplo(s, { f: 420, f2: 1900, dur: 0.2, g: 0.6 }); this.soplo(s, { f: 900, f2: 3200, q: 1.6, dur: 0.14, g: 0.24, t0: 0.03 }); },
      gaviota: () => { const b = 1150 + Math.random() * 300, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { T({ f: b * 1.25, f2: b * 0.78, tipo: 'triangle', dur: 0.26, g: 0.16, t0: i * 0.31, at: 0.03 }); T({ f: b * 2.52, f2: b * 1.55, dur: 0.2, g: 0.05, t0: i * 0.31, at: 0.03 }); } },
      acierto: () => { G({ f: 5200, f2: 2600, tipo: 'bandpass', q: 1.2, dur: 0.028, g: 0.5 }); T({ f: 1180, f2: 900, tipo: 'triangle', dur: 0.05, g: 0.2, at: 0.001 }); },
      cabeza: () => { M({ f: 1560, dur: 0.17, g: 0.17 }); G({ f: 6400, f2: 3000, tipo: 'bandpass', q: 1.2, dur: 0.035, g: 0.55 }); T({ f: 2340, f2: 2300, dur: 0.22, g: 0.08, t0: 0.012 }); },
      dano: () => { B(this.vari('impacto:gente'), { g: 0.75, bus: 'mundo', prio: 7 }); this.bulto(s, { f: 110, g: 0.5, dur: 0.16 }); },
      sale: () => { T({ f: 300, f2: 900, dur: 0.35, g: 0.22 }); G({ f: 2600, f2: 3600, tipo: 'highpass', dur: 0.4, g: 0.06 }); },
      baja: () => { this.bulto(s, { f: 92, g: 0.42, dur: 0.2 }); [660, 880, 1320].forEach((f, i) => { T({ f, tipo: 'triangle', dur: 0.24, g: 0.18, t0: 0.03 + i * 0.06 }); T({ f: f * 2, dur: 0.14, g: 0.04, t0: 0.03 + i * 0.06 }); }); },
      chapuzon: () => { B(this.vari('impacto:agua'), { g: 0.7, rate: 0.62 }); G({ f: 1300, f2: 240, dur: 0.55, g: 0.6 }); for (let i = 0; i < 6; i++) T({ f: 260 + Math.random() * 300, f2: 620, dur: 0.06, g: 0.06, t0: 0.2 + i * 0.07 }); },
      salta: () => this.soplo(s, { f: 500, f2: 1300, dur: 0.12, g: 0.16 }),
      cae: () => { this.bulto(s, { f: 88, g: 0.55, dur: 0.14 }); G({ f: 1500, f2: 300, dur: 0.07, g: 0.25 }); },
      abre: () => { B(this.vari('impacto:madera'), { g: 0.6, rate: 0.8 }); M({ f: 760, g: 0.18, dur: 0.12, t0: 0.05 }); this.soplo(s, { f: 260, f2: 620, q: 3, dur: 0.28, g: 0.3, t0: 0.06 }); B(this.vari('impacto:madera'), { g: 0.4, rate: 0.66, t: l.t + 0.32 }); },
      choca: () => { B(this.vari('impacto:chapa'), { g: 1, rate: 0.55 }); B(this.vari('impacto:chapa'), { g: 0.6, rate: 0.8, t: l.t + 0.05 }); G({ f: 1500, f2: 120, dur: 0.3, g: 0.9 }); T({ f: 120, f2: 48, dur: 0.18, g: 0.5 }); for (let i = 0; i < 5; i++) M({ f: 1800 + Math.random() * 2400, g: 0.05, dur: 0.06, t0: 0.12 + Math.random() * 0.35 }); },
      chapa: () => B(this.vari('impacto:chapa'), { g: 0.5, rate: al(0.2) }),
      arranca: () => { for (let i = 0; i < 4; i++) { G({ f: 420, f2: 900, tipo: 'bandpass', q: 2, dur: 0.09, g: 0.34, t0: i * 0.11 }); T({ f: 62, f2: 84, tipo: 'sawtooth', dur: 0.09, g: 0.16, t0: i * 0.11 }); } G({ f: 1100, f2: 160, dur: 0.22, g: 0.5, t0: 0.46 }); },
      arrolla: () => { B(this.vari('impacto:gente'), { g: 1, rate: 0.7 }); this.bulto(s, { f: 84, g: 0.8, dur: 0.2 }); B(this.vari('impacto:chapa'), { g: 0.35, rate: 0.6 }); },
      hunde: () => { G({ f: 900, f2: 160, dur: 0.9, g: 0.6 }); for (let i = 0; i < 14; i++) T({ f: 120 + Math.random() * 180, f2: 380 + Math.random() * 200, dur: 0.09, g: 0.12, t0: 0.15 + i * 0.075 + Math.random() * 0.05 }); },
      rebota: () => M({ f: 1050, g: 0.22, dur: 0.1 }),
      arde: () => { G({ f: 500, f2: 3200, tipo: 'bandpass', q: 0.6, dur: 0.55, g: 0.9 }); G({ f: 240, f2: 90, dur: 0.6, g: 0.5, t0: 0.08 }); for (let i = 0; i < 7; i++) G({ f: 2600 + Math.random() * 2600, f2: 1800, tipo: 'bandpass', q: 1.5, dur: 0.02, g: 0.25, t0: 0.15 + Math.random() * 0.6 }); },
      corcho: () => { for (let i = 0; i < 5; i++) G({ f: 1500 + Math.random() * 1400, f2: 500, tipo: 'bandpass', q: 1.1, dur: 0.035, g: 0.5, t0: i * 0.022 + Math.random() * 0.01 }); this.bulto(s, { f: 190, g: 0.35, dur: 0.09 }); },
      cura: () => [440, 554, 659].forEach((f, i) => T({ f, dur: 0.28, g: 0.14, t0: i * 0.08 })),
      cajon: () => [523, 392].forEach((f, i) => { T({ f, tipo: 'triangle', dur: 0.4, g: 0.16, t0: i * 0.18 }); T({ f: f * 2.01, dur: 0.3, g: 0.04, t0: i * 0.18 }); }),
      gana: () => [392, 523, 659, 784, 1046].forEach((f, i) => { T({ f, tipo: 'triangle', dur: 0.7, g: 0.2, t0: i * 0.13 }); T({ f: f / 2, dur: 0.8, g: 0.14, t0: i * 0.13 }); }),
      pierde: () => [392, 330, 262].forEach((f, i) => T({ f, tipo: 'triangle', dur: 0.55, g: 0.18, t0: i * 0.2 })),
      boton: () => T({ f: 620, f2: 700, tipo: 'triangle', dur: 0.05, g: 0.1 }),
    })[q]?.();
  }
}
