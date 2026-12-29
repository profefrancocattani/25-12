// La pizarra: donde se arma el plan antes de bajar. Un mapa para marcar caminos y una ficha por grupo.
import { clamp, hyp } from '../juego/util.js';
import { HALF } from '../juego/terreno.js';
import { BANDOS, EQUIPOS } from '../juego/bandos.js';
import { QUE, RITMO, SALE, PUNTOS, TIPOS, planes, sugerir, normalizar, recorrido, repartir } from '../juego/plan.js';
import { $, reloj } from './tablero.js';

// Un color de tiza por grupo.
export const TIZAS = ['#ff5a1f', '#ffd23e', '#8be9dd', '#ff9ecb', '#c5f277', '#ffffff', '#c9a8ff', '#ffb38a'];
const TINTA = '#0e2f36', TECLAS = 'Con las flechas movés una cruz por el mapa. Enter marca un punto del camino y Suprimir quita el último.', esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Los caminos de los grupos sobre un mapa. R: el recorrido de cada grupo. sel: el que se resalta. u: cuánto agrandar los trazos. vivo: cuáles se dibujan.
export function trazos(g, X, Z, R, sel, u = 1, vivo = null) {
  const iguales = R.map(r => r.traza.map(q => q[0].toFixed(0) + ',' + q[1].toFixed(0)).join(' ')), L = 15 * u; g.save(); g.lineJoin = g.lineCap = 'round';
  const linea = (i, ancho, color, raya) => { const t = R[i].traza; g.setLineDash(raya || []); g.lineWidth = ancho; g.strokeStyle = color; g.beginPath(); t.forEach((q, k) => (k ? g.lineTo(X(q[0]), Z(q[1])) : g.moveTo(X(q[0]), Z(q[1])))); g.stroke(); };
  R.forEach((r, i) => {
    if (i === sel || (vivo && !vivo[i])) return; const juntos = iguales.map((k, j) => (k === iguales[i] && j !== sel && (!vivo || vivo[j]) ? j : -1)).filter(j => j >= 0), m = juntos.length, yo = juntos.indexOf(i); g.globalAlpha = 0.9;
    if (!yo) linea(i, 9.5 * u, TINTA); g.lineDashOffset = -yo * L; linea(i, 5 * u, TIZAS[i % TIZAS.length], m > 1 ? [L, L * (m - 1)] : null); g.lineDashOffset = 0; // quienes comparten camino se reparten el trazo, a rayas
  });
  if (sel >= 0 && R[sel] && (!vivo || vivo[sel])) { g.globalAlpha = 1; linea(sel, 13 * u, TINTA); linea(sel, 7 * u, TIZAS[sel % TIZAS.length]); }
  g.restore();
}
// Dónde va la chapa numerada de cada grupo: cerca del final de su camino, corrida para no tapar puestos, bases ni otras chapas. e: píxeles del lienzo por metro. rp: el tamaño con que se dibujan los puestos.
export function sitios(R, F, e, sel, u = 1, vivo = null, rp = 15 * u, mio = sel, cajas = []) { // cajas: rectángulos en metros que tampoco hay que tapar (los nombres)
  const n = R.length, fijos = [...F.puestos.map(p => [p.x, p.z, rp * 1.35]), ...[...F.bases, ...(F.otras || [])].filter(b => !b.oculta).map(b => [b.x, b.z, rp * 1.2])], S = [];
  R.forEach((r, i) => {
    if (vivo && !vivo[i]) { S[i] = null; return; } const f = r.traza[r.traza.length - 1], a0 = -Math.PI / 2 + (i + 0.5) * Math.PI * 2 / Math.max(n, 3), d = (r.cubre ? 30 : 47) * u / e, rad = (i === sel ? 17 : 14) * u, ocupa = rad + (i === mio ? 11 : 3) * u; let m = null; // ocupa: el disco con su trazo; el del grupo propio, con el aro doble
    lejos: for (const k of [1, 1.5, 2]) for (const da of [0, 0.55, -0.55, 1.1, -1.1, 1.7, -1.7, 2.4, -2.4, Math.PI]) { const x = f[0] + Math.cos(a0 + da) * d * k, z = f[1] + Math.sin(a0 + da) * d * k; let pisa = 0; for (const [qx, qz, qr] of fijos) pisa += Math.max(0, (ocupa + qr) / e - hyp(x - qx, z - qz)); for (const o of S) if (o) pisa += Math.max(0, (ocupa + o.ocupa) / e - hyp(x - o.x, z - o.z)); for (const [x0, z0, x1, z1] of cajas) pisa += Math.max(0, ocupa / e - hyp(x - clamp(x, x0, x1), z - clamp(z, z0, z1))); if (!m || pisa < m.pisa - 1e-6) m = { x, z, rad, ocupa, pisa, fx: f[0], fz: f[1] }; if (!pisa) break lejos; } // si cerca no hay lugar libre, la chapa se aleja con una línea más larga
    S[i] = m;
  });
  return S;
}
// Las chapas, en dos capas: las líneas que las unen con su camino van debajo de los rombos; los discos, arriba de todo. mio: el grupo con el que bajás, que lleva aro doble.
export function chapas(g, X, Z, S, sel, mio, u = 1, capa = '') {
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  S.forEach((s, i) => {
    if (!s) return; const x = X(s.x), y = Z(s.z), rad = s.rad; if (capa !== 'discos') { g.lineWidth = 3 * u; g.strokeStyle = TINTA; g.beginPath(); g.moveTo(X(s.fx), Z(s.fz)); g.lineTo(x, y); g.stroke(); } if (capa === 'lineas') return;
    if (i === mio) { g.beginPath(); g.arc(x, y, rad + 6 * u, 0, 7); g.lineWidth = 9 * u; g.strokeStyle = TINTA; g.stroke(); g.lineWidth = 4 * u; g.strokeStyle = '#fff6e6'; g.stroke(); }
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fillStyle = TIZAS[i % TIZAS.length]; g.lineWidth = 5 * u; g.strokeStyle = TINTA; g.stroke(); g.fill(); g.fillStyle = TINTA; g.font = `800 ${Math.round(rad * 1.35)}px "Barlow Semi Condensed",sans-serif`; g.fillText(i + 1, x, y + rad * 0.08);
  });
  g.restore();
}
// Lo que ocupan las chapas, para que los nombres del mapa busquen otro hueco.
export const tapanChapas = (S, u = 1) => S.filter(Boolean).map(s => [s.x, s.z, s.ocupa ?? s.rad + 4 * u]);

export class Pizarra {
  // tab: el tablero, que sabe dibujar el mapa. alEmpezar(plan, mirar) y alCambiar(plan): avisos hacia afuera.
  constructor(tab, { son = null, alEmpezar, alCerrar, alCambiar } = {}) {
    this.tab = tab; this.son = son; this.alEmpezar = alEmpezar; this.alCerrar = alCerrar; this.alCambiar = alCambiar; this.c = null; this.sel = 0; this.variante = 0; this.propio = null; this.cache = []; this.arr = null; this.pend = null; this.cur = null;
    const cv = $('zC'), clic = (id, f) => { $(id).onclick = e => { f(e); this.son?.hacer('boton', null, true); }; };
    this.radios('zPue', () => this.c.F.puestos.map((p, i) => [i, String(i + 1)]), () => this.g.puesto, v => { this.g.puesto = +v; });
    this.radios('zQue', () => Object.entries(QUE).map(([k, q]) => [k, q[0]]), () => this.g.que, v => { this.g.que = v; });
    this.radios('zRit', () => Object.entries(RITMO).map(([k, q]) => [k, q[0]]), () => this.g.ritmo, v => { this.g.ritmo = v; });
    this.radios('zSal', () => SALE.map(s => [s, s ? `A los ${s} s` : 'Ya']), () => this.g.sale, v => { this.g.sale = +v; });
    this.radios('zEqu', () => [['mixto', 'Mixto'], ...Object.entries(EQUIPOS).map(([k, e]) => [k, e.nombre])], () => this.g.equipo, v => { this.g.equipo = v; });
    $('zGrupos').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; this.sel = +b.dataset.g; this.cur = null; this.son?.hacer('boton', null, true); this.pinta(); };
    $('zGrupos').onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = this.d.grupos.length; this.sel = (this.sel + d + n) % n; this.pinta(); $('zGrupos').children[this.sel].focus(); };
    clic('zDes', () => { if (this.g.ruta.pop()) this.cambio('Quitaste el último punto.'); }); clic('zLim', () => { if (this.g.ruta.length) { this.g.ruta = []; this.cambio('Camino borrado: va derecho.'); } });
    clic('zVoy', () => { this.d.mio = this.sel; this.cambio(); }); clic('zX', () => this.cerrar());
    clic('zSug', () => this.otro());
    clic('zYa', () => this.sale(false)); clic('zMir', () => this.sale(true)); clic('zZoom', () => { this.todo = !this.todo; this.pinta(); });
    cv.addEventListener('pointerdown', e => this.toca(e)); cv.addEventListener('pointermove', e => this.arrastra(e)); const suelta = e => this.suelta(e); cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', e => { this.arr = null; suelta(e); });
    cv.addEventListener('touchstart', e => { if (e.touches.length === 1 && this.punto(e.touches[0], 24) >= 0) e.preventDefault(); }, { passive: false }); // sobre un punto, el dedo lo arrastra; en el resto del mapa, deslizar desplaza la pizarra
    cv.addEventListener('keydown', e => this.tecla(e)); cv.addEventListener('blur', () => { if (this.cur) { this.cur = null; this.pinta(); } }); cv.addEventListener('focus', () => { if (!this.mudo && cv.matches(':focus-visible')) this.nota(TECLAS); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && this.abierta) { e.stopPropagation(); e.preventDefault(); this.cerrar(); } }, true); // desde la ventana: cierra aunque el foco haya quedado fuera de la pizarra
    addEventListener('resize', () => { if (!$('pizarra').hidden) this.pinta(); });
  }
  get abierta() { return !$('pizarra').hidden; }
  get g() { return this.d.grupos[this.sel]; }
  radios(id, pares, get, set) { const c = $(id); c.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; set(b.dataset.v); this.son?.hacer('boton', null, true); this.cambio(); }; (this.filas ||= []).push(() => { const v = String(get()), h = pares().map(([k, n]) => `<button role="radio" data-v="${k}" aria-checked="${String(k) === v}">${esc(n)}</button>`).join(''); if (c.dataset.h !== h) { const foco = c.contains(document.activeElement) ? document.activeElement.dataset.v : null; c.dataset.h = h; c.innerHTML = h; if (foco != null) [...c.children].find(b => b.dataset.v === foco)?.focus({ preventScroll: true }); } }); } // al rearmar la fila, el foco sigue en la opción elegida
  // c: { isla, lienzo, F, b, n, tam, tipo, limite, clima }. plan: el guardado, o null para empezar con el sugerido.
  abrir(c, plan) {
    this.c = c; this.ok = (a, b) => { const r = c.isla.rutas.buscar(a[0], a[1], b[0], b[1], 0, c.isla.terreno.at(a[0], a[1])); return !!r && r.llega; }; this.cache = []; this.cur = null; this.arr = null; this.pend = null; this.propio = null; this.variante = 0; this.todo = false;
    { const L = [...c.F.bases, ...c.F.puestos, ...(c.F.otras || [])], xs = L.map(p => p.x), zs = L.map(p => p.z), a = clamp(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + 170, 260, HALF * 2), m = (v, w) => clamp((Math.min(...v) + Math.max(...v)) / 2, w / 2 - HALF, HALF - w / 2); this.cerca = { cx: m(xs, a), cz: m(zs, a), ancho: a }; } // de entrada, el mapa muestra el frente con aire alrededor para los rodeos
    if (plan) { this.d = normalizar(plan, c.F, c); this.variante = this.d.nombre === 'Tuyo' ? -1 : Math.max(0, planes(c.tipo).indexOf(this.d.nombre)); if (plan.tuyo && this.d.nombre !== 'Tuyo') this.propio = { ...normalizar(plan.tuyo, c.F, c), nombre: 'Tuyo' }; } else { this.d = null; this.sugerido(); } this.sel = this.d.mio; this.tab.mojar(c.isla.terreno, 0, 0); // sin plan guardado para esta batalla no se hereda nada de la anterior
    const T = TIPOS[c.tipo] || TIPOS[''], B = BANDOS[c.b]; $('zSub').textContent = `${T[0]} · ${B.nombre} · ${c.n} en ${this.d.grupos.length} grupos${c.rival && c.rival !== c.n ? `, contra ${c.rival}` : ''}`; $('zQueEs').textContent = `${T[1]} ${T[2]}`; $('pizarra').dataset.b = c.b;
    $('pizarra').hidden = false; $('lienzo').tabIndex = -1; this.nota(''); this.pinta(); $('pizarra').scrollTop = 0; $('pizarra').querySelector('.zLado').scrollTop = 0; $('zYa').focus({ preventScroll: true });
  }
  sugerido() { const c = this.c, mio = this.d?.mio || 0; this.d = normalizar(sugerir(c.F, { b: c.b, n: c.n, tam: c.tam, tipo: c.tipo, v: this.variante, ok: this.ok }), c.F, c); this.d.mio = Math.min(mio, this.d.grupos.length - 1); this.sel = Math.min(this.sel, this.d.grupos.length - 1); }
  // El botón de planes sugeridos los recorre de a uno. Si venías con un plan tuyo, queda guardado y vuelve al final de la ronda.
  otro() {
    const N = planes(this.c.tipo).length; if (this.d.nombre === 'Tuyo') { this.propio = this.plan(); this.variante = 0; } else this.variante++;
    if (this.variante >= N) { if (this.propio) { this.d = this.propio; this.propio = null; this.variante = -1; this.sel = Math.min(this.sel, this.d.grupos.length - 1); this.cur = null; this.nota('Volviste a tu plan.'); this.pinta(); this.alCambiar?.(this.plan()); return; } this.variante = 0; }
    this.sugerido(); this.cur = null; this.cambio(`Plan sugerido: ${this.d.nombre.toLowerCase()}.${this.propio ? ' El tuyo sigue guardado: vuelve al final de la ronda.' : ''}`, true);
  }
  cerrar() { if (!this.abierta) return; $('pizarra').hidden = true; $('lienzo').tabIndex = 0; this.alCerrar?.(); }
  sale(mirar) { const d = this.plan(); if (this.propio) d.tuyo = this.propio; this.propio = null; $('pizarra').hidden = true; $('lienzo').tabIndex = 0; this.alEmpezar?.(d, mirar); }
  // Una copia del plan, lista para guardar o para pasarle a la batalla.
  plan() { return JSON.parse(JSON.stringify(this.d)); }
  nota(t) { $('zPista').textContent = t || (matchMedia('(pointer: coarse)').matches ? 'Tocá el mapa para marcar el camino. Tocá un punto para quitarlo; un rombo, para cambiar de puesto.' : 'Clic en el mapa: un punto del camino. Clic en un punto: lo quita. Arrastrarlo: lo mueve. Clic en un rombo: cambia de puesto.'); }
  // sugerido: el cambio fue pasar a un plan sugerido. Mientras haya un plan tuyo guardado, mirar los sugeridos no lo pisa: recién se guarda otro al editarlo o al bajar con él.
  cambio(nota = '', sugerido = false) { if (!sugerido) { if (this.propio) { this.propio = null; nota += (nota ? ' ' : '') + 'Desde ahora este es tu plan.'; } this.d.nombre = 'Tuyo'; this.variante = -1; } this.nota(nota); this.pinta(); if (!this.propio) this.alCambiar?.(this.plan()); }
  rec(i) { const g = this.d.grupos[i], k = JSON.stringify([g.puesto, g.que, g.sale, g.ruta]), q = this.cache[i]; if (q && q.k === k) return q.r; const c = this.c, r = recorrido(c.F, c.b, g, c.isla.rutas, c.isla.terreno, 0); r.cubre = g.que === 'cubre'; this.cache[i] = { k, r }; return r; }

  // ---------- El mapa ----------
  get vista() { return this.todo || this.cerca.ancho >= HALF * 2 - 1 ? { cx: 0, cz: 0, ancho: HALF * 2 } : this.cerca; }
  aMundo(e) { const r = $('zC').getBoundingClientRect(), v = this.vista; return [v.cx + ((e.clientX - r.left) / r.width - 0.5) * v.ancho, v.cz + ((e.clientY - r.top) / r.height - 0.5) * v.ancho, v.ancho / r.width]; }
  // El punto del camino que queda bajo el puntero, o -1. px: cuánto perdona, en píxeles de pantalla.
  punto(e, px) { const [x, z, m] = this.aMundo(e); let k = -1, d = Math.max(9, px * m); this.g.ruta.forEach((q, i) => { const l = hyp(q[0] - x, q[1] - z); if (l < d) { d = l; k = i; } }); return k; }
  toca(e) {
    if (e.button > 0) return; const dedo = e.pointerType !== 'mouse', px = dedo ? 24 : 13; this.cur = null; if (dedo && this.pend) { this.pend = null; return; } // un segundo dedo: es un pellizco, no un toque
    const k = this.punto(e, px); if (k >= 0) { this.arr = { k, x: e.clientX, y: e.clientY, movio: false }; try { $('zC').setPointerCapture(e.pointerId); } catch { /* sin captura */ } return; }
    if (dedo) { this.pend = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } // con el dedo se marca al levantarlo: así deslizar sobre el mapa desplaza la pizarra sin dejar un punto
    this.marca(e, px);
  }
  // Un toque o un clic en el mapa: sobre un rombo cambia el puesto del grupo; en otro lado suma un punto al camino.
  marca(e, px) {
    const [x, z, m] = this.aMundo(e), g = this.g; let p = -1, d = Math.max(9, px * m); this.c.F.puestos.forEach((q, i) => { const l = hyp(q.x - x, q.z - z); if (l < d) { d = l; p = i; } }); // el rombo más cercano, no el primero de la lista
    if (p >= 0) { if (g.puesto !== p) { g.puesto = p; this.cambio(`Grupo ${this.sel + 1}: ahora va al puesto ${p + 1}.`); } else this.nota(`El grupo ${this.sel + 1} ya va al puesto ${p + 1}.`); return; }
    this.agrega(x, z);
  }
  agrega(x, z) {
    const g = this.g, F = this.c.F; if (g.ruta.length >= PUNTOS) return this.nota(`Un camino lleva hasta ${PUNTOS} puntos. Quitá uno para marcar otro.`); const w = this.c.isla.terreno.at(x, z) > 0.4 ? F.hueco(x, z, 1.3, 8) : null; if (!w) return this.nota('Ahí no se puede pisar. Probá al lado, sobre tierra.'); if (this.bajoBoton(w)) return this.nota('Ahí queda tapado por el botón de la vista. Probá al lado.'); if (g.ruta.some(q => hyp(q[0] - w[0], q[1] - w[1]) < 1)) return this.nota('Ahí ya hay un punto del camino.');
    g.ruta.push([Math.round(w[0] * 10) / 10, Math.round(w[1] * 10) / 10]); this.son?.hacer('boton', null, true); this.cambio(`Punto ${g.ruta.length} de ${PUNTOS} para el grupo ${this.sel + 1}.`);
  }
  // Lo que va encima del mapa (el botón de la vista y, en pantallas chicas, la franja del aviso), en metros: ahí no se pone una chapa.
  encima() { const r = $('zC').getBoundingClientRect(), v = this.vista, out = []; if (!r.width) return out; for (const id of ['zZoom', 'zPista']) { const e = $(id), q = e.getBoundingClientRect(); if (e.hidden || !q.width || q.left >= r.right || q.right <= r.left || q.top >= r.bottom || q.bottom <= r.top) continue; const arriba = id === 'zPista' ? Math.min(q.top, r.bottom - 48) : q.top; /* la franja cambia de alto con cada aviso: se reserva siempre lo mismo */ out.push([v.cx + ((q.left - r.left) / r.width - 0.5) * v.ancho, v.cz + ((arriba - r.top) / r.height - 0.5) * v.ancho, v.cx + ((q.right - r.left) / r.width - 0.5) * v.ancho, v.cz + ((q.bottom - r.top) / r.height - 0.5) * v.ancho]); } return out; }
  // ¿Ese lugar del mapa queda debajo del botón de la vista?
  bajoBoton(w) { const b = $('zZoom'); if (b.hidden) return false; const r = $('zC').getBoundingClientRect(), q = b.getBoundingClientRect(), v = this.vista, x = r.left + ((w[0] - v.cx) / v.ancho + 0.5) * r.width, y = r.top + ((w[1] - v.cz) / v.ancho + 0.5) * r.height, m = 17 * (this.u || 1) * r.width / 1000; return x > q.left - m && x < q.right + m && y > q.top - m && y < q.bottom + m; }
  arrastra(e) { const a = this.arr; if (!a) return; if (!a.movio && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 7) return; a.movio = true; const v = this.vista, [x0, z0] = this.aMundo(e), x = clamp(x0, v.cx - v.ancho / 2 + 4, v.cx + v.ancho / 2 - 4), z = clamp(z0, v.cz - v.ancho / 2 + 4, v.cz + v.ancho / 2 - 4), w = this.c.isla.terreno.at(x, z) > 0.4 ? this.c.F.hueco(x, z, 1.3, 8) : null; if (!w || this.bajoBoton(w)) return; this.g.ruta[a.k] = [Math.round(w[0] * 10) / 10, Math.round(w[1] * 10) / 10]; if (!this.tArr) this.tArr = requestAnimationFrame(() => { this.tArr = 0; this.pinta(); }); }
  suelta(e) { const q = this.pend; if (q) { this.pend = null; if (e.type === 'pointerup' && e.pointerId === q.id && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 10) this.marca(e, 24); return; } const a = this.arr; if (!a) return; this.arr = null; if (!a.movio) { this.g.ruta.splice(a.k, 1); this.cambio('Punto quitado.'); } else this.cambio('Punto movido.'); }
  // Con teclado: las flechas mueven una cruz; Enter marca un punto; Suprimir quita el último.
  tecla(e) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], g = this.g, p = this.c.F.puestos[g.puesto]; if (d) { e.preventDefault(); const c = this.cur || g.ruta[g.ruta.length - 1] || [p.x, p.z], s = e.shiftKey ? 30 : 8; const v = this.vista; this.cur = [clamp(c[0] + d[0] * s, v.cx - v.ancho / 2 + 4, v.cx + v.ancho / 2 - 4), clamp(c[1] + d[1] * s, v.cz - v.ancho / 2 + 4, v.cz + v.ancho / 2 - 4)]; this.pinta(); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (this.cur) this.agrega(this.cur[0], this.cur[1]); else this.nota(TECLAS); return; } if ((e.key === 'Backspace' || e.key === 'Delete') && g.ruta.length) { e.preventDefault(); g.ruta.pop(); this.cambio('Quitaste el último punto.'); }
  }

  // ---------- Dibujo ----------
  pinta() {
    const c = this.c, d = this.d, F = c.F, cv = $('zC'), R = d.grupos.map((_, i) => this.rec(i)), u = clamp(700 / (cv.clientWidth || 700), 1, 2.6), sel = this.sel, g0 = this.g, N = this.tab.mapa(cv, c.lienzo, c.isla, { ...this.vista, nombres: true, cumbre: false, medir: true, evita: this.tab.tapan(F, 15 * u) }).rotulos, S = sitios(R, F, cv.width / this.vista.ancho, sel, u, null, 15 * u, d.mio, [...N, ...this.encima()]); this.S = S; this.u = u; // u: cuánto agrandar las marcas para que sus números no bajen de 13 px en pantalla
    const { g, X, Z } = this.tab.mapa(cv, c.lienzo, c.isla, { ...this.vista, nombres: true, cumbre: false, evita: [...this.tab.tapan(F, 15 * u), ...tapanChapas(S, u)], debajo: (g, X, Z) => { trazos(g, X, Z, R, sel, u); chapas(g, X, Z, S, sel, d.mio, u, 'lineas'); this.tab.puestos(g, X, Z, F, 15 * u); } });
    this.tab.puestos(g, X, Z, F, 15 * u, true, false); /* los rombos otra vez, arriba de los nombres: su número no se tapa */ chapas(g, X, Z, S, sel, d.mio, u, 'discos'); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    g0.ruta.forEach((q, i) => { const x = X(q[0]), y = Z(q[1]), r = 13.5 * u; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#fff6e6'; g.lineWidth = 5 * u; g.strokeStyle = TINTA; g.stroke(); g.fill(); g.lineWidth = 3 * u; g.strokeStyle = TIZAS[sel % TIZAS.length]; g.stroke(); g.fillStyle = TINTA; g.font = `800 ${Math.round(r * 1.4)}px "Barlow Semi Condensed",sans-serif`; g.fillText(i + 1, x, y + r * 0.08); });
    if (this.cur) { const x = X(this.cur[0]), y = Z(this.cur[1]), r = 16 * u; for (const [col, w] of [[TINTA, 8 * u], ['#fff6e6', 3.5 * u]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); } } g.restore();
    // Las fichas de los grupos.
    const G = $('zGrupos'), h = d.grupos.map((q, i) => `<button role="tab" data-g="${i}" aria-selected="${i === sel}" tabindex="${i === sel ? 0 : -1}" style="--k:${TIZAS[i % TIZAS.length]}"${i === d.mio ? ' class="mio"' : ''} aria-label="Grupo ${i + 1}, ${q.que === 'cubre' ? 'cubre el' : 'va al'} puesto ${q.puesto + 1}${i === d.mio ? ', bajás con este' : ''}"><b>${i + 1}</b><span>${q.que === 'cubre' ? 'cubre' : 'al'} ${q.puesto + 1}</span>${i === d.mio ? '<small>vos</small>' : ''}</button>`).join(''); if (G.dataset.h !== h) { const foco = G.contains(document.activeElement); G.dataset.h = h; G.innerHTML = h; if (foco) G.children[sel]?.focus(); }
    for (const f of this.filas) f(); const p = F.puestos[g0.puesto], r = R[sel], n = this.tam(sel), de = p.de < 0 ? 'sin dueño' : p.de === c.b ? 'de tu bando' : `de los ${BANDOS[p.de].nombre}`;
    $('zQuien').innerHTML = `<b style="--k:${TIZAS[sel % TIZAS.length]}">Grupo ${sel + 1}</b> ${n} ${n === 1 ? 'persona' : 'personas'}${sel === d.mio ? ', con vos' : ''} · ` + (r.mal >= 0 ? `<em>No hay paso hasta ${r.mal < g0.ruta.length ? `el punto ${r.mal + 1}` : 'el final'}: movelo o quitalo.</em>` : `llega a los ${reloj(r.t)} si no lo frenan`);
    const sinAbrir = c.tipo === 'avance' && !d.grupos.some(g => g.puesto === 0 && g.que !== 'cubre'); // en un asalto los puestos se abren de a uno: alguien tiene que tomar el primero
    $('zPueN').innerHTML = `${esc(p.nombre)}, ${de}.` + (sinAbrir ? ' <em>Falta un grupo que tome el puesto 1: hasta que caiga, los demás puestos no se abren.</em>' : c.tipo === 'avance' && g0.puesto > 0 && g0.que !== 'cubre' ? ` Espera cerca hasta que caiga el puesto ${g0.puesto}.` : ''); $('zQueN').textContent = QUE[g0.que][1]; $('zRitN').textContent = RITMO[g0.ritmo][1];
    $('zCam').textContent = g0.ruta.length ? `${g0.ruta.length} de ${PUNTOS} puntos. Pasa por ellos en orden${g0.que === 'cubre' ? ' y se queda en el último' : ''}.` : g0.que === 'cubre' ? 'Sin puntos: cubre desde unos veinte metros. Marcá un punto para elegir desde dónde.' : 'Sin puntos: va derecho al puesto.';
    if (!g0.ruta.length && [$('zDes'), $('zLim')].includes(document.activeElement)) { this.mudo = true; $('zC').focus({ preventScroll: true }); this.mudo = false; } /* un botón apagado suelta el foco: pasa al mapa */ $('zDes').disabled = $('zLim').disabled = !g0.ruta.length; const voy = sel === d.mio; $('zVoy').textContent = voy ? 'Bajás con este grupo' : 'Bajar con este grupo'; $('zVoy').setAttribute('aria-pressed', String(voy));
    // La línea de tiempo: cuándo llega cada grupo.
    const lim = c.limite, sep = 100 * 30 / ($('zHoraP').clientWidth || 330), filas = [], orden = R.map((r, i) => [r.t, i]).sort((a, b) => a[0] - b[0]), pos = []; for (const [t, i] of orden) { const x = clamp(t / lim, 0, 1) * 100; let f = 0; while (filas[f] != null && x - filas[f] < sep) f++; filas[f] = x; pos[i] = [x, f]; }
    $('zHoraP').style.height = `${Math.max(1, filas.length) * 30 + 4}px`; $('zHoraP').innerHTML = pos.map(([x, f], i) => `<i style="left:${x.toFixed(1)}%;top:${f * 30 + 2}px;--k:${TIZAS[i % TIZAS.length]}"${i === sel ? ' class="on"' : ''}>${i + 1}</i>`).join(''); $('zHoraF').textContent = `${reloj(lim)}, sube el agua`;
    $('zZoom').hidden = this.cerca.ancho >= HALF * 2 - 1; $('zZoom').textContent = this.todo ? 'Acercar' : 'Ver toda la isla';
    $('zSug').textContent = d.nombre === 'Tuyo' ? 'Ver un plan sugerido' : `Plan ${d.nombre.toLowerCase()}. ${this.propio && this.variante === planes(c.tipo).length - 1 ? 'Volver al tuyo' : 'Ver otro'}`;
    $('zYa').textContent = `Bajar con el grupo ${d.mio + 1}`;
  }
  tam(i) { return repartir(this.c.n, this.d.tam)[i]; }
}
