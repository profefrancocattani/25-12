// Interfaz sobre la escena: mareógrafo, mapa, barras, armas y avisos.
import { clamp } from '../juego/util.js';
import { HALF, N } from '../juego/terreno.js';
import { ARMAS, BALAS, ITEMS } from '../juego/datos.js';
import { colorDe } from './gente.js';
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
  mapa(cv, lienzo, isla, { cx = 0, cz = 0, ancho = HALF * 2, nombres = false, cumbre = true } = {}) {
    const g = cv.getContext('2d'), W = cv.width, px = Math.max(W * 0.027, 13 * W / (cv.clientWidth || W)),  e = W / ancho, X = x => (x - cx) * e + W / 2, Z = z => (z - cz) * e + W / 2; g.fillStyle = '#135e6b'; g.fillRect(0, 0, W, W); g.imageSmoothingEnabled = true; const s = HALF * 2 * e; g.drawImage(lienzo, X(-HALF), Z(-HALF), s, s); g.imageSmoothingEnabled = nombres; const c = s / (N - 1); g.drawImage(this.agua, X(-HALF) - c / 2, Z(-HALF) - c / 2, c * N, c * N); g.fillStyle = 'rgba(70,44,34,.85)'; for (const o of isla.pisosMapa) { if (o.y < (this.nivelMapa || 0) - 2.5) continue; g.fillStyle = o.c; g.fillRect(X(o.x0), Z(o.z0), (o.x1 - o.x0) * e, (o.z1 - o.z0) * e); }
    if (cumbre) { const x = X(isla.cumbre.x), y = Z(isla.cumbre.z), r = nombres ? px * 0.4 : 9; g.lineWidth = nombres ? 7 : 5; g.strokeStyle = '#0e2f36'; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); g.lineWidth = nombres ? 4 : 3; g.strokeStyle = '#ffd23e'; } }
    if (nombres) { g.textAlign = 'center'; g.font = `700 ${Math.round(px)}px "Barlow Semi Condensed",sans-serif`; g.lineJoin = 'round'; for (const l of isla.lugares) { const dy = px * (l.id === isla.cumbre.id ? 1.25 : l.id === 'chapas' ? 1.4 : 0.25); g.lineWidth = W * 0.007; g.strokeStyle = 'rgba(14,47,54,.85)'; g.strokeText(l.nombre, X(l.x), Z(l.z) + dy); g.fillStyle = '#fff6e6'; g.fillText(l.nombre, X(l.x), Z(l.z) + dy); } }
    return { X, Z, e, g };
  }
  flecha(g, x, y, yaw, r, col) { g.save(); g.translate(x, y); g.rotate(-yaw); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.8); g.lineTo(0, r * 0.38); g.lineTo(-r * 0.72, r * 0.8); g.closePath(); g.lineWidth = r * 0.42; g.strokeStyle = '#0e2f36'; g.stroke(); g.fillStyle = col; g.fill(); g.restore(); }
  regla(nivel, prox, alt, cima) {
    const cv = $('regla'), g = cv.getContext('2d'), W = cv.width, H = cv.height, max = Math.ceil((cima + 5) / 5) * 5, Y = h => H - 14 - clamp(h / max, 0, 1.02) * (H - 34); g.clearRect(0, 0, W, H); const x0 = 6, w = 66; g.fillStyle = '#fff6e6'; g.fillRect(x0, 8, w, H - 14);
    for (let m = 0; m <= max; m++) { const y = Y(m), c = Math.floor(m / 5) % 2; g.fillStyle = c ? '#d63a26' : '#0e2f36'; if (m % 5 === 0) { g.fillRect(x0, y - 2.5, this.tactil ? 18 : 30, 5); if (this.tactil && m % 10) continue; g.font = `800 ${this.tactil ? 42 : 25}px "Big Shoulders Stencil",sans-serif`; g.textAlign = 'right'; g.fillText(m, x0 + w - 4, y + (this.tactil ? 15 : 9)); } else g.fillRect(x0, y - 1.5, 14, 3); }
    g.fillStyle = 'rgba(38,150,150,.8)'; g.fillRect(x0, Y(nivel), w, H - 6 - Y(nivel)); g.fillStyle = '#d9fff8'; g.fillRect(x0 - 4, Y(nivel) - 3, w + 8, 6); g.setLineDash([9, 6]); g.strokeStyle = '#ff5a1f'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0 - 4, Y(prox)); g.lineTo(x0 + w + 14, Y(prox)); g.stroke(); g.setLineDash([]);
    const y = Y(alt); g.beginPath(); g.moveTo(x0 + w + 6, y); g.lineTo(x0 + w + 26, y - 13); g.lineTo(x0 + w + 26, y + 13); g.closePath(); g.lineWidth = 6; g.strokeStyle = '#0e2f36'; g.stroke(); g.fillStyle = alt < prox ? '#ff5a1f' : '#ffd23e'; g.fill(); g.font = `800 ${this.tactil ? 46 : 34}px "Big Shoulders Stencil",sans-serif`; g.textAlign = 'left'; g.strokeStyle = '#0e2f36'; const tx = Math.max(0, Math.round(alt)) + (this.tactil ? '' : ' m'); g.strokeText(tx, x0 + w + 34, y + 14); g.fillText(tx, x0 + w + 34, y + 14);
  }
  cartel(t, sub = '', dur = 3.2) { $('cartel').innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); $('cartel').classList.add('v'); this.tCartel = dur; }
  diario(P, e) {
    const li = document.createElement('li'), con = e.id === 'caida' ? 'una caída' : ARMAS[e.id]?.nombre || ITEMS[e.id]?.nombre || '', por = { frio: 'el agua helada', caida: 'una caída' }[e.id] || (e.a.yo ? 'tu propia explosión' : 'su propia explosión');
    li.textContent = !e.de ? `${e.a.yo ? 'Vos quedaste' : e.a.nombre + ' quedó'} afuera por ${por}` : e.a.yo ? `${e.de.nombre} te sacó · ${con}` : e.de.yo ? `Sacaste a ${e.a.nombre} · ${con}` : `${e.de.nombre} sacó a ${e.a.nombre} · ${con}`;
    if (e.a.yo || e.de?.yo) li.className = 'yo'; $('diario').prepend(li); while ($('diario').children.length > 5) $('diario').lastChild.remove(); setTimeout(() => li.remove(), 7000);
  }
  acierto(c, m) { const q = $('acierto'); q.className = ''; void q.offsetWidth; q.className = 'v' + (m ? ' m' : c ? ' c' : ''); }
  golpe(yo, de) { const i = document.createElement('i'), dx = de.x - yo.x, dz = de.z - yo.z, a = Math.atan2(-dx, -dz) - yo.yaw; i.style.transform = `rotate(${-a}rad)`; $('golpes').append(i); setTimeout(() => i.remove(), 900); }
  paso(dt, P, yo, vista) {
    const M = P.marea; this.poner('vivos', P.vivos); this.poner('bajas', yo ? yo.bajas : 0); this.poner('tVivos', P.vivos === 1 ? 'queda' : 'quedan'); this.poner('tBajas', yo?.bajas === 1 ? 'baja' : 'bajas'); this.poner('mTexto', M.fin ? 'La isla quedó bajo el agua' : M.subiendo ? (M.fase >= 6 ? 'Última subida' : 'El agua está subiendo') : 'La marea sube en'); this.poner('mReloj', M.fin ? '' : reloj(M.falta)); this.clase('marea', 'sube', M.subiendo); if (this.tCartel > 0 && (this.tCartel -= dt) <= 0) $('cartel').classList.remove('v');
    if (P.t - this.tAgua > 0.5 || P.t < this.tAgua) { this.tAgua = P.t; this.mojar(P.terreno, M.nivel, M.proximo); } const f = vista.foco; this.tm = (this.tm || 0) + dt; if (this.tm > 0.05) {
      this.tm = 0; const { X, Z, g } = this.mapa($('miniC'), vista.lienzo, P.isla, { cx: clamp(f.x, -130, 130), cz: clamp(f.z, -130, 130), ancho: 140 }); for (const c of P.cajones) if (!c.abierto) { g.fillStyle = '#ff5a1f'; g.strokeStyle = '#fff6e6'; g.lineWidth = 4; g.beginPath(); g.rect(X(c.x) - 9, Z(c.z) - 9, 18, 18); g.stroke(); g.fill(); }
      for (const r of P.ruidos) { const q = P.t - r.t; if (q < 1.1 && r.de !== yo && Math.hypot(r.x - f.x, r.z - f.z) < 90) { g.strokeStyle = `rgba(214,58,38,${1 - q / 1.1})`; g.lineWidth = 5; g.beginPath(); g.arc(X(r.x), Z(r.z), 8 + q * 16, 0, 7); g.stroke(); } } if (!yo || yo.fuera) for (const a of P.gente) if (!a.fuera && a !== f) this.flecha(g, X(a.x), Z(a.z), a.yaw, 9, hex(colorDe(a))); this.flecha(g, X(f.x), Z(f.z), f.yaw, 15, '#ff5a1f'); if (yo && !yo.fuera) this.regla(M.nivel, M.proximo, yo.y, M.cima);
    }
    if (!yo || yo.fuera) return; const v = Math.ceil(yo.vida); this.clase('bVida', 'poca', v < 35); if (this.v.vida !== v) { this.v.vida = v; $('bVida').firstElementChild.style.transform = `scaleX(${v / 100})`; $('bVida').lastElementChild.textContent = v; } const ch = Math.round(yo.chaleco); if (this.v.ch !== ch) { this.v.ch = ch; $('bChal').firstElementChild.style.transform = `scaleX(${ch / 100})`; }
    const T = this.tactil, k = (t, n, q) => `<span class="${q ? '' : 'no'}">${T ? '' : `<b>${t}</b> `}${n} ${q}</span>`; this.html('cosas', k(4, 'Mate', yo.mate) + k(5, 'Botiquín', yo.botiquin) + k('G', 'Boya', yo.boya) + (yo.yelmo ? '<span>Yelmo</span>' : '') + (yo.patas ? '<span>Patas de rana</span>' : '') + (yo.visor ? '<span>Largavistas</span>' : ''));
    const fila = (i, w) => { const d = w && ARMAS[w.id]; return `<button data-r="${i}" class="${yo.cur === i ? 'on ' : ''}${w ? '' : 'va '}${w && d.bala && !w.n ? 'seca' : ''}"><i>${i + 1}</i>${w ? esc(d.nombre) : 'Vacío'}<span>${w && d.bala ? `<b>${w.n}</b> / ${yo.balas[d.bala]}` : ''}</span></button>`; }; this.html('armas', fila(0, yo.ranuras[0]) + fila(1, yo.ranuras[1]) + fila(2, { id: 'remo' }));
    const u = yo.usa ? [ITEMS[yo.usa.k].nombre, yo.usa.t / yo.usa.d] : yo.tRec > 0 && yo.ranuras[yo.cur] ? ['Recargando', 1 - yo.tRec / ARMAS[yo.ranuras[yo.cur].id].recarga] : null; const U = $('uso'); if (u) { U.style.display = 'block'; U.firstElementChild.textContent = u[0]; U.lastElementChild.style.transform = `scaleX(${clamp(u[1], 0, 1)})`; } else if (this.v.uso !== 0) U.style.display = 'none'; this.v.uso = u ? 1 : 0;
    this.clase('borde', 'frio', yo.nada); this.clase('borde', 'poca', !yo.nada && v < 35);
  }
  aviso(h) { if (h) this.html('aviso', h); this.clase('aviso', 'v', !!h); }
}
void BALAS;
