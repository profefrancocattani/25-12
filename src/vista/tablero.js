// Interfaz sobre la escena: mareógrafo, mapa, barras, armas y avisos.
import { clamp } from '../juego/util.js';
import { HALF, N } from '../juego/terreno.js';
import { ARMAS, BALAS, ITEMS } from '../juego/datos.js';
import { colorDe } from './gente.js';
import { VEHICULOS } from '../juego/vehiculos.js';
import { BANDOS } from '../juego/bandos.js';
export const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const reloj = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const hex = n => '#' + n.toString(16).padStart(6, '0');

export class Tablero {
  constructor() { this.v = {}; this.agua = document.createElement('canvas'); this.agua.width = this.agua.height = N; this.tAgua = -9; this.pulsos = []; this.tCartel = 0; this.tactil = false; }
  poner(id, txt) { if (this.v[id] !== txt) { this.v[id] = txt; $(id).textContent = txt; } }
  clase(id, c, si) { const k = id + '.' + c; if (this.v[k] !== si) { this.v[k] = si; $(id).classList.toggle(c, si); } }
  html(id, h) { if (this.v['h' + id] !== h) { this.v['h' + id] = h; $(id).innerHTML = h; } }
  // Capa de agua para los mapas: lo inundado y, rayado, lo que se inunda en la próxima subida.
  mojar(terreno, nivel, prox) {
    this.nivelMapa = nivel;
    const g = this.agua.getContext('2d'), im = g.createImageData(N, N), d = im.data; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const h = terreno.h[i * N + j], o = (j * N + i) * 4; if (h < nivel) { const p = clamp((nivel - h) / 9, 0, 1); d[o] = 47 - p * 28; d[o + 1] = 150 - p * 62; d[o + 2] = 150 - p * 50; d[o + 3] = 255; } else if (h < prox) { d[o] = 255; d[o + 1] = 90; d[o + 2] = 31; d[o + 3] = (i + j) % 4 < 2 ? 165 : 40; } } g.putImageData(im, 0, 0);
  }
  // Dibuja el mapa centrado en (cx, cz) con un ancho en metros dado.
  mapa(cv, lienzo, isla, { cx = 0, cz = 0, ancho = HALF * 2, nombres = false, cumbre = true, debajo = null, evita = [] } = {}) {
    const g = cv.getContext('2d'), W = cv.width, px = Math.max(W * 0.027, 13 * W / (cv.clientWidth || W)),  e = W / ancho, X = x => (x - cx) * e + W / 2, Z = z => (z - cz) * e + W / 2; g.fillStyle = '#135e6b'; g.fillRect(0, 0, W, W); g.imageSmoothingEnabled = true; const s = HALF * 2 * e; g.drawImage(lienzo, X(-HALF), Z(-HALF), s, s); g.imageSmoothingEnabled = nombres; const c = s / (N - 1); g.drawImage(this.agua, X(-HALF) - c / 2, Z(-HALF) - c / 2, c * N, c * N); g.fillStyle = 'rgba(70,44,34,.85)'; for (const o of isla.pisosMapa) { if (o.y < (this.nivelMapa || 0) - 2.5) continue; g.fillStyle = o.c; g.fillRect(X(o.x0), Z(o.z0), (o.x1 - o.x0) * e, (o.z1 - o.z0) * e); }
    if (cumbre) { const x = X(isla.cumbre.x), y = Z(isla.cumbre.z), r = nombres ? px * 0.4 : 9; g.lineWidth = nombres ? 7 : 5; g.strokeStyle = '#0e2f36'; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); g.lineWidth = nombres ? 4 : 3; g.strokeStyle = '#ffd23e'; } }
    debajo?.(g, X, Z); // las marcas van antes que los nombres, para no tapar letras
    if (nombres) { // cada nombre busca un hueco para no pisar a otro
      g.textAlign = 'center'; g.font = `700 ${Math.round(px)}px "Barlow Semi Condensed",sans-serif`; g.lineJoin = 'round'; const puestos = [], cr = [X(isla.cumbre.x), Z(isla.cumbre.z)], mio = px * 0.5; puestos.push([cr[0] - mio, cr[1] - mio, cr[0] + mio, cr[1] + mio]); for (const [x, z, q] of evita) puestos.push([X(x) - q, Z(z) - q, X(x) + q, Z(z) + q]);
      for (const l of isla.lugares) { const w = g.measureText(l.nombre).width / 2 + px * 0.12; let mejor = null; for (const [ax, ay] of [[0, 0.3], [0, 1.25], [0, -0.75], [0.7, 0.3], [-0.7, 0.3], [0.6, 1.3], [-0.6, 1.3], [0.6, -0.8], [-0.6, -0.8], [0, 2.1], [0, -1.6]]) { const x = clamp(X(l.x) + ax * w, w + 4, W - w - 4), y = Z(l.z) + ay * px, r = [x - w, y - px * 0.82, x + w, y + px * 0.24], pisa = puestos.reduce((m, q) => m + Math.max(0, Math.min(r[2], q[2]) - Math.max(r[0], q[0])) * Math.max(0, Math.min(r[3], q[3]) - Math.max(r[1], q[1])), 0); if (!mejor || pisa < mejor.pisa) mejor = { x, y, r, pisa }; if (!pisa) break; } puestos.push(mejor.r); g.lineWidth = px * 0.3; g.strokeStyle = 'rgba(14,47,54,.85)'; g.strokeText(l.nombre, mejor.x, mejor.y); g.fillStyle = '#fff6e6'; g.fillText(l.nombre, mejor.x, mejor.y); }
    }
    return { X, Z, e, g };
  }
  flecha(g, x, y, yaw, r, col) { g.save(); g.translate(x, y); g.rotate(-yaw); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.8); g.lineTo(0, r * 0.38); g.lineTo(-r * 0.72, r * 0.8); g.closePath(); g.lineWidth = r * 0.42; g.strokeStyle = '#0e2f36'; g.stroke(); g.fillStyle = col; g.fill(); g.restore(); }
  // Vehículos libres: cuadrado, auto; círculo, moto; gota, bote.
  naves(g, X, Z, P, r) {
    for (const v of P.garage.l) { if (v.de || !v.sirve) continue; g.save(); g.translate(X(v.x), Z(v.z)); g.rotate(-v.yaw); g.beginPath(); if (v.tipo === 'catanga') g.rect(-r * 0.62, -r, r * 1.24, r * 2); else if (v.tipo === 'chicharra') g.arc(0, 0, r * 0.62, 0, 7); else { g.moveTo(0, -r * 1.25); g.quadraticCurveTo(r * 1.1, -r * 0.1, r * 0.6, r); g.lineTo(-r * 0.6, r); g.quadraticCurveTo(-r * 1.1, -r * 0.1, 0, -r * 1.25); } g.closePath(); g.lineWidth = r * 0.5; g.strokeStyle = '#0e2f36'; g.stroke(); g.fillStyle = '#9fe0dc'; g.fill(); g.restore(); }
  }
  // Los tres puestos: rombo del color de quien lo tiene, con el avance de la toma alrededor. Las bases, un cuadrado.
  tapan(F, r) { return [...F.bases.map(b => [b.x, b.z, r]), ...F.puestos.map(p => [p.x, p.z, r * 1.5])]; } // lugares donde no conviene escribir
  puestos(g, X, Z, F, r, hundidos = true) {
    F.bases.forEach((b, i) => { g.fillStyle = BANDOS[i].css; g.strokeStyle = '#0e2f36'; g.lineWidth = r * 0.4; g.beginPath(); g.rect(X(b.x) - r * 0.8, Z(b.z) - r * 0.8, r * 1.6, r * 1.6); g.stroke(); g.fill(); });
    F.puestos.forEach((p, i) => { if (p.hundido && !hundidos) return; const x = X(p.x), y = Z(p.z); g.globalAlpha = p.hundido ? 0.35 : 1; g.beginPath(); g.moveTo(x, y - r * 1.25); g.lineTo(x + r * 1.25, y); g.lineTo(x, y + r * 1.25); g.lineTo(x - r * 1.25, y); g.closePath(); g.lineWidth = r * 0.55; g.strokeStyle = '#0e2f36'; g.stroke(); g.fillStyle = p.de < 0 ? '#efe6d3' : BANDOS[p.de].css; g.fill(); g.fillStyle = p.de === 1 ? '#06203c' : '#2a1c0c'; g.font = `800 ${Math.round(r * 1.5)}px "Barlow Semi Condensed",sans-serif`; g.textAlign = 'center'; g.fillText(i + 1, x, y + r * 0.52); if (p.k > 0 && p.k < 1 && p.va >= 0) { g.beginPath(); g.arc(x, y, r * 1.75, -Math.PI / 2, -Math.PI / 2 + p.k * Math.PI * 2); g.lineWidth = r * 0.36; g.strokeStyle = BANDOS[p.de >= 0 ? p.de : p.va].css; g.stroke(); } g.globalAlpha = 1; });
  }
  regla(nivel, prox, alt, cima) {
    const cv = $('regla'), g = cv.getContext('2d'), W = cv.width, H = cv.height, max = Math.ceil((cima + 5) / 5) * 5, Y = h => H - 14 - clamp(h / max, 0, 1.02) * (H - 34); g.clearRect(0, 0, W, H); const x0 = 6, w = 66; g.fillStyle = '#fff6e6'; g.fillRect(x0, 8, w, H - 14);
    for (let m = 0; m <= max; m++) { const y = Y(m), c = Math.floor(m / 5) % 2; g.fillStyle = c ? '#d63a26' : '#0e2f36'; if (m % 5 === 0) { g.fillRect(x0, y - 2.5, this.tactil ? 18 : 30, 5); if (this.tactil && m % 10) continue; g.font = `800 ${this.tactil ? 42 : 25}px "Big Shoulders Stencil",sans-serif`; g.textAlign = 'right'; g.fillText(m, x0 + w - 4, y + (this.tactil ? 15 : 9)); } else g.fillRect(x0, y - 1.5, 14, 3); }
    g.fillStyle = 'rgba(38,150,150,.8)'; g.fillRect(x0, Y(nivel), w, H - 6 - Y(nivel)); g.fillStyle = '#d9fff8'; g.fillRect(x0 - 4, Y(nivel) - 3, w + 8, 6); g.setLineDash([9, 6]); g.strokeStyle = '#ff5a1f'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0 - 4, Y(prox)); g.lineTo(x0 + w + 14, Y(prox)); g.stroke(); g.setLineDash([]);
    const y = Y(alt); g.beginPath(); g.moveTo(x0 + w + 6, y); g.lineTo(x0 + w + 26, y - 13); g.lineTo(x0 + w + 26, y + 13); g.closePath(); g.lineWidth = 6; g.strokeStyle = '#0e2f36'; g.stroke(); g.fillStyle = alt < prox ? '#ff5a1f' : '#ffd23e'; g.fill(); g.font = `800 ${this.tactil ? 46 : 34}px "Big Shoulders Stencil",sans-serif`; g.textAlign = 'left'; g.strokeStyle = '#0e2f36'; const tx = Math.max(0, Math.round(alt)) + (this.tactil ? '' : ' m'); g.strokeText(tx, x0 + w + 34, y + 14); g.fillText(tx, x0 + w + 34, y + 14);
  }
  cartel(t, sub = '', dur = 3.2) { $('cartel').innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); $('cartel').classList.add('v'); $('hud').classList.add('con-cartel'); this.tCartel = dur; }
  // Lo que te pasa a vos sale en el cartel; acá van solo las noticias del resto.
  diario(P, e) {
    if (e.a.yo || e.de?.yo) return; const li = document.createElement('li'), con = this.tactil ? '' : ARMAS[e.id]?.nombre || ITEMS[e.id]?.nombre || VEHICULOS[e.id]?.nombre || (e.id === 'estalla' ? 'explosión' : ''), por = { frio: 'el agua helada', caida: 'una caída', choque: 'un choque', estalla: 'la explosión de un vehículo' }[e.id] || 'su propia explosión';
    const quien = a => (a.bando != null ? `<b class="c${a.bando}">${esc(a.nombre)}</b>` : esc(a.nombre)); li.innerHTML = !e.de ? `${quien(e.a)} quedó afuera por ${por}` : `${quien(e.de)} sacó a ${quien(e.a)}${con ? ' · ' + esc(con) : ''}`; $('diario').prepend(li); while ($('diario').children.length > (this.tactil ? 2 : 3)) $('diario').lastChild.remove(); setTimeout(() => li.remove(), 4500);
  }
  acierto(c, m) { const q = $('acierto'); q.className = ''; void q.offsetWidth; q.className = 'v' + (m ? ' m' : c ? ' c' : ''); }
  golpe(yo, de) { const i = document.createElement('i'), dx = de.x - yo.x, dz = de.z - yo.z, a = Math.atan2(-dx, -dz) - yo.yaw; i.style.transform = `rotate(${-a}rad)`; $('golpes').append(i); setTimeout(() => i.remove(), 900); }
  paso(dt, P, yo, vista) {
    if (yo && (yo.suelo || yo.nada)) this.piso = yo.y; // la altura se toma con los pies apoyados: un salto no cuenta
    const M = P.marea, juega = yo && !yo.fuera, bajo = juega && !yo.cayendo && !(yo.en && !yo.en.d.tierra) && !M.fin && (M.subiendo || M.falta < 25) && (this.piso ?? yo.y) < M.proximo + 0.4; const B = P.batalla; if (this.v.modo !== !!B) { this.v.modo = !!B; for (const [i, si] of [['fVivos', !B], ['fB0', B], ['fB1', B], ['fPue', B]]) $(i).classList.toggle('no', !si); for (const b of [0, 1]) $('fB' + b).classList.toggle('mio', !!B && !!yo && B.mio === b); } if (B) { for (const b of [0, 1]) { const n = B.vivos(b); this.poner('nB' + b, n); this.clase('fB' + b, 'poca', n <= B.umbral + 3); } B.puestos.forEach((p, i) => { const k = `${p.de}${p.hundido}${p.k > 0 && p.k < 1}`; if (this.v['pip' + i] !== k) { this.v['pip' + i] = k; const q = $('pips').children[i]; q.style.setProperty('--k', p.de < 0 ? '#efe6d3' : BANDOS[p.de].css); q.className = (p.hundido ? 'h' : '') + (p.k > 0 && p.k < 1 && !p.hundido ? ' v' : ''); } }); } this.poner('vivos', P.vivos); this.poner('tVivos', P.vivos === 1 ? 'Queda' : 'Quedan'); { const n = yo ? (B ? B.sumaMia('bajas') : yo.bajas) : 0; this.poner('bajas', n); this.clase('fBajas', 'no', !n); } this.poner('mTexto', M.fin ? 'Todo bajo el agua' : M.subiendo ? (M.fase >= 6 ? 'Última subida' : 'Está subiendo') : 'El agua sube en'); this.poner('mReloj', M.fin ? '' : reloj(M.falta)); this.clase('marea', 'sube', M.subiendo);
    // El mareógrafo y el aviso de altura salen solo cuando el lugar donde estás se va a inundar.
    this.clase('fSubi', 'no', !bajo || M.fase >= 6); this.poner('mAlto', Math.ceil(M.proximo) + ' m'); this.clase('regla', 'v', !!bajo); if (this.tCartel > 0 && (this.tCartel -= dt) <= 0) { $('cartel').classList.remove('v'); $('hud').classList.remove('con-cartel'); }
    if (P.t - this.tAgua > 0.5 || P.t < this.tAgua) { this.tAgua = P.t; this.mojar(P.terreno, M.nivel, M.proximo); } const f = vista.foco; this.tm = (this.tm || 0) + dt; if (this.tm > 0.05) {
      this.tm = 0; const { X, Z, g } = this.mapa($('miniC'), vista.lienzo, P.isla, { cx: clamp(f.x, 75 - HALF, HALF - 75), cz: clamp(f.z, 75 - HALF, HALF - 75), ancho: 150 }); for (const c of P.cajones) if (!c.abierto) { g.fillStyle = '#ff5a1f'; g.strokeStyle = '#fff6e6'; g.lineWidth = 4; g.beginPath(); g.rect(X(c.x) - 9, Z(c.z) - 9, 18, 18); g.stroke(); g.fill(); }
      if (B) this.puestos(g, X, Z, B, this.tactil ? 17 : 12); this.naves(g, X, Z, P, this.tactil ? 14 : 9); for (const r of P.ruidos) { const q = P.t - r.t; if (q < 1.1 && !r.motor && r.de !== yo && Math.hypot(r.x - f.x, r.z - f.z) < 90) { g.strokeStyle = `rgba(214,58,38,${1 - q / 1.1})`; g.lineWidth = 5; g.beginPath(); g.arc(X(r.x), Z(r.z), 8 + q * 16, 0, 7); g.stroke(); } } if (!yo || (yo.fuera && !B)) { for (const a of P.gente) if (!a.fuera && a !== f) this.flecha(g, X(a.x), Z(a.z), a.yaw, 9, a.bando != null ? BANDOS[a.bando].css : hex(colorDe(a))); } else if (B) for (const a of P.gente) if (!a.fuera && a !== f && (a.bando === yo.bando || P.t - a.visto < 1.6)) this.flecha(g, X(a.x), Z(a.z), a.yaw, this.tactil ? 14 : 10, BANDOS[a.bando].css); this.flecha(g, X(f.x), Z(f.z), f.yaw, this.tactil ? 25 : 15, '#ff5a1f'); if (bajo && !this.tactil) this.regla(M.nivel, M.proximo, yo.y, M.cima);
    }
    const N = juega ? yo.en : null; this.clase('fNave', 'no', !N); if (N) { const q = Math.ceil(100 * N.vida / N.d.vida); this.poner('nNave', N.d.nombre); this.poner('vNave', q + ' %'); this.clase('fNave', 'mal', q < 35); }
    if (!juega) return; const v = Math.ceil(yo.vida); this.clase('vida', 'poca', v < 35); if (this.v.vida !== v) { this.v.vida = v; $('bVida').firstElementChild.style.transform = `scaleX(${v / 100})`; $('nVida').textContent = v; } const ch = Math.round(yo.chaleco); if (this.v.ch !== ch) { this.v.ch = ch; $('bChal').firstElementChild.style.transform = `scaleX(${ch / 100})`; this.clase('bChal', 'no', !ch); }
    // Solo aparece lo que llevás: sin ranuras vacías ni ítems en cero.
    const T = this.tactil, w = yo.ranuras[yo.cur], d = w && ARMAS[w.id], k = (t, n, q) => (q ? `<span><b>${t}</b>${n} ${q}</span>` : ''); if (!T) this.html('cosas', k(4, 'Mate', yo.mate) + k(5, 'Botiquín', yo.botiquin) + k('G', 'Granada', yo.boya));
    const fila = (i, w) => { if (!w) return ''; const d = ARMAS[w.id], on = yo.cur === i; return `<button data-r="${i}" class="${on ? 'on' : ''}${d.bala && !w.n ? ' seca' : ''}">${T ? '' : `<i>${i + 1}</i>`}<span>${esc(d.nombre)}</span>${on && d.bala ? `<b>${w.n}</b><small>${yo.balas[d.bala]}</small>` : ''}</button>`; }; this.html('armas', fila(0, yo.ranuras[0]) + fila(1, yo.ranuras[1]) + fila(2, { id: 'remo' }));
    if (T) { const B = this.botones ||= Object.fromEntries([...document.querySelectorAll('#tacto [data-t]')].map(b => [b.dataset.t, b])), ver = (q, si) => { if (this.v['t' + q] !== si) { this.v['t' + q] = si; B[q].classList.toggle('no', !si); } }, cura = yo.mate + yo.botiquin; ver('apunta', !!d && !d.golpe && !yo.en); ver('recarga', !!d?.bala && w.n <= d.carga * 0.5 && yo.balas[d.bala] > 0 && yo.tRec <= 0); ver('boya', yo.boya > 0); ver('mate', cura > 0 && yo.vida < 100); this.poner('nBoya', yo.boya); this.poner('nCura', cura); }
    const u = yo.usa ? [ITEMS[yo.usa.k].nombre, yo.usa.t / yo.usa.d] : yo.tRec > 0 && yo.ranuras[yo.cur] ? ['Recargando', 1 - yo.tRec / ARMAS[yo.ranuras[yo.cur].id].recarga] : null; const U = $('uso'); if (u) { U.style.display = 'block'; U.firstElementChild.textContent = u[0]; U.lastElementChild.style.transform = `scaleX(${clamp(u[1], 0, 1)})`; } else if (this.v.uso !== 0) U.style.display = 'none'; this.v.uso = u ? 1 : 0; this.clase('hud', 'en-uso', !!u);
    this.clase('borde', 'frio', yo.nada); this.clase('borde', 'poca', !yo.nada && v < 35);
  }
  // La ranura que cambió da un salto corto.
  salta(i) { const q = $('armas'); q.removeAttribute('data-n'); void q.offsetWidth; q.dataset.n = i; clearTimeout(this.tSal); this.tSal = setTimeout(() => q.removeAttribute('data-n'), 420); }
  aviso(h) { if (h) this.html('aviso', h); this.clase('aviso', 'v', !!h); }
}
void BALAS;
