// La pizarra: donde se arma el plan antes de bajar. Un mapa para marcar caminos y una ficha por grupo.
import { clamp, hyp } from '../juego/util.js';
import { HALF } from '../juego/terreno.js';
import { BANDOS, EQUIPOS } from '../juego/bandos.js';
import { QUE, RITMO, SALE, PUNTOS, TIPOS, planes, sugerir, normalizar, recorrido, repartir } from '../juego/plan.js';
import { $, reloj } from './tablero.js';

// Un color de tiza por grupo.
export const TIZAS = ['#ff5a1f', '#ffd23e', '#8be9dd', '#ff9ecb', '#c5f277', '#ffffff', '#c9a8ff', '#ffb38a'];
const TINTA = '#0e2f36', esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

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
// La chapa numerada de cada grupo, al final de su camino. mio: el grupo con el que bajás, que lleva aro doble.
export function chapas(g, X, Z, R, sel, mio, u = 1, vivo = null) {
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; const n = R.length;
  R.forEach((r, i) => {
    if (vivo && !vivo[i]) return; const f = r.traza[r.traza.length - 1], a = -Math.PI / 2 + (i + 0.5) * Math.PI * 2 / Math.max(n, 3), d = (r.cubre ? 30 : 47) * u, x = X(f[0]) + Math.cos(a) * d, y = Z(f[1]) + Math.sin(a) * d, rad = (i === sel ? 17 : 14) * u;
    g.lineWidth = 3 * u; g.strokeStyle = TINTA; g.beginPath(); g.moveTo(X(f[0]), Z(f[1])); g.lineTo(x, y); g.stroke();
    if (i === mio) { g.beginPath(); g.arc(x, y, rad + 6 * u, 0, 7); g.lineWidth = 9 * u; g.strokeStyle = TINTA; g.stroke(); g.lineWidth = 4 * u; g.strokeStyle = '#fff6e6'; g.stroke(); }
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fillStyle = TIZAS[i % TIZAS.length]; g.lineWidth = 5 * u; g.strokeStyle = TINTA; g.stroke(); g.fill(); g.fillStyle = TINTA; g.font = `800 ${Math.round(rad * 1.35)}px "Barlow Semi Condensed",sans-serif`; g.fillText(i + 1, x, y + rad * 0.08);
  });
  g.restore();
}

export class Pizarra {
  // tab: el tablero, que sabe dibujar el mapa. alEmpezar(plan, mirar) y alCambiar(plan): avisos hacia afuera.
  constructor(tab, { son = null, alEmpezar, alCerrar, alCambiar } = {}) {
    this.tab = tab; this.son = son; this.alEmpezar = alEmpezar; this.alCerrar = alCerrar; this.alCambiar = alCambiar; this.c = null; this.sel = 0; this.variante = 0; this.cache = []; this.arr = null; this.cur = null;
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
    clic('zSug', () => { this.variante = (this.variante + 1) % planes(this.c.tipo).length; this.sugerido(); this.cambio(`Plan sugerido: ${this.d.nombre.toLowerCase()}.`, true); });
    clic('zYa', () => this.sale(false)); clic('zMir', () => this.sale(true)); clic('zZoom', () => { this.todo = !this.todo; this.pinta(); });
    cv.addEventListener('pointerdown', e => this.toca(e)); cv.addEventListener('pointermove', e => this.arrastra(e)); const suelta = e => this.suelta(e); cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', e => { this.arr = null; suelta(e); });
    cv.addEventListener('keydown', e => this.tecla(e)); cv.addEventListener('blur', () => { if (this.cur) { this.cur = null; this.pinta(); } });
    $('pizarra').addEventListener('keydown', e => { if (e.key === 'Escape' && !$('pizarra').hidden) { e.stopPropagation(); this.cerrar(); } });
    addEventListener('resize', () => { if (!$('pizarra').hidden) this.pinta(); });
  }
  get abierta() { return !$('pizarra').hidden; }
  get g() { return this.d.grupos[this.sel]; }
  radios(id, pares, get, set) { const c = $(id); c.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; set(b.dataset.v); this.son?.hacer('boton', null, true); this.cambio(); }; (this.filas ||= []).push(() => { const v = String(get()), h = pares().map(([k, n]) => `<button role="radio" data-v="${k}" aria-checked="${String(k) === v}">${esc(n)}</button>`).join(''); if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; } }); }
  // c: { isla, lienzo, F, b, n, tam, tipo, limite, clima }. plan: el guardado, o null para empezar con el sugerido.
  abrir(c, plan) {
    this.c = c; this.ok = (a, b) => { const r = c.isla.rutas.buscar(a[0], a[1], b[0], b[1], 0, c.isla.terreno.at(a[0], a[1])); return !!r && r.llega; }; this.cache = []; this.cur = null; this.arr = null; this.variante = 0; this.todo = false;
    { const L = [...c.F.bases, ...c.F.puestos, ...(c.F.otras || [])], xs = L.map(p => p.x), zs = L.map(p => p.z), a = clamp(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + 170, 260, HALF * 2), m = (v, w) => clamp((Math.min(...v) + Math.max(...v)) / 2, w / 2 - HALF, HALF - w / 2); this.cerca = { cx: m(xs, a), cz: m(zs, a), ancho: a }; } // de entrada, el mapa muestra el frente con aire alrededor para los rodeos
    if (plan) this.d = normalizar(plan, c.F, c); else this.sugerido(); this.sel = this.d.mio; this.tab.mojar(c.isla.terreno, 0, 0);
    const T = TIPOS[c.tipo] || TIPOS[''], B = BANDOS[c.b]; $('zSub').textContent = `${T[0]} · ${B.nombre} · ${c.n} en ${this.d.grupos.length} grupos${c.rival && c.rival !== c.n ? `, contra ${c.rival}` : ''}`; $('zQueEs').textContent = `${T[1]} ${T[2]}`; $('pizarra').dataset.b = c.b;
    $('pizarra').hidden = false; this.nota(''); this.pinta(); $('pizarra').firstElementChild.scrollTop = 0; $('zYa').focus({ preventScroll: true });
  }
  sugerido() { const c = this.c, mio = this.d?.mio || 0; this.d = normalizar(sugerir(c.F, { b: c.b, n: c.n, tam: c.tam, tipo: c.tipo, v: this.variante, ok: this.ok }), c.F, c); this.d.mio = Math.min(mio, this.d.grupos.length - 1); }
  cerrar() { if (!this.abierta) return; $('pizarra').hidden = true; this.alCerrar?.(); }
  sale(mirar) { const d = this.plan(); $('pizarra').hidden = true; this.alEmpezar?.(d, mirar); }
  // Una copia del plan, lista para guardar o para pasarle a la batalla.
  plan() { return JSON.parse(JSON.stringify(this.d)); }
  nota(t) { $('zPista').textContent = t || (matchMedia('(pointer: coarse)').matches ? 'Tocá el mapa para marcar por dónde pasa el grupo. Tocá un punto para quitarlo, o un rombo para cambiar de puesto.' : 'Clic en el mapa: un punto del camino. Clic en un punto: lo quita. Arrastrarlo: lo mueve. Clic en un rombo: cambia de puesto.'); }
  cambio(nota = '', sugerido = false) { if (!sugerido) this.d.nombre = 'Tuyo'; this.nota(nota); this.pinta(); this.alCambiar?.(this.plan()); }
  rec(i) { const g = this.d.grupos[i], k = JSON.stringify([g.puesto, g.que, g.sale, g.ruta]), q = this.cache[i]; if (q && q.k === k) return q.r; const c = this.c, r = recorrido(c.F, c.b, g, c.isla.rutas, c.isla.terreno, 0); r.cubre = g.que === 'cubre'; this.cache[i] = { k, r }; return r; }

  // ---------- El mapa ----------
  get vista() { return this.todo || this.cerca.ancho >= HALF * 2 - 1 ? { cx: 0, cz: 0, ancho: HALF * 2 } : this.cerca; }
  aMundo(e) { const r = $('zC').getBoundingClientRect(), v = this.vista; return [v.cx + ((e.clientX - r.left) / r.width - 0.5) * v.ancho, v.cz + ((e.clientY - r.top) / r.height - 0.5) * v.ancho, v.ancho / r.width]; }
  toca(e) {
    if (e.button > 0) return; const [x, z, m] = this.aMundo(e), tol = Math.max(9, (e.pointerType === 'mouse' ? 13 : 24) * m), g = this.g, F = this.c.F; this.cur = null;
    let k = -1, d = tol; g.ruta.forEach((q, i) => { const l = hyp(q[0] - x, q[1] - z); if (l < d) { d = l; k = i; } }); if (k >= 0) { this.arr = { k, x: e.clientX, y: e.clientY, movio: false }; try { $('zC').setPointerCapture(e.pointerId); } catch { /* sin captura */ } return; }
    const p = F.puestos.findIndex(p => hyp(p.x - x, p.z - z) < tol); if (p >= 0) { if (g.puesto !== p) { g.puesto = p; this.cambio(`Grupo ${this.sel + 1}: ahora va al puesto ${p + 1}.`); } return; }
    this.agrega(x, z);
  }
  agrega(x, z) {
    const g = this.g, F = this.c.F; if (g.ruta.length >= PUNTOS) return this.nota(`Un camino lleva hasta ${PUNTOS} puntos. Quitá uno para marcar otro.`); const w = this.c.isla.terreno.at(x, z) > 0.4 ? F.hueco(x, z, 1.3, 8) : null; if (!w) return this.nota('Ahí no se puede pisar. Probá al lado, sobre tierra.');
    g.ruta.push([Math.round(w[0] * 10) / 10, Math.round(w[1] * 10) / 10]); this.son?.hacer('boton', null, true); this.cambio(`Punto ${g.ruta.length} de ${PUNTOS} para el grupo ${this.sel + 1}.`);
  }
  arrastra(e) { const a = this.arr; if (!a) return; if (!a.movio && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 7) return; a.movio = true; const [x, z] = this.aMundo(e), w = this.c.isla.terreno.at(x, z) > 0.4 ? this.c.F.hueco(x, z, 1.3, 8) : null; if (!w) return; this.g.ruta[a.k] = [Math.round(w[0] * 10) / 10, Math.round(w[1] * 10) / 10]; if (!this.tArr) this.tArr = requestAnimationFrame(() => { this.tArr = 0; this.pinta(); }); }
  suelta() { const a = this.arr; if (!a) return; this.arr = null; if (!a.movio) { this.g.ruta.splice(a.k, 1); this.cambio('Punto quitado.'); } else this.cambio('Punto movido.'); }
  // Con teclado: las flechas mueven una cruz; Enter marca un punto; Suprimir quita el último.
  tecla(e) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], g = this.g, p = this.c.F.puestos[g.puesto]; if (d) { e.preventDefault(); const c = this.cur || g.ruta[g.ruta.length - 1] || [p.x, p.z], s = e.shiftKey ? 30 : 8; const v = this.vista; this.cur = [clamp(c[0] + d[0] * s, v.cx - v.ancho / 2 + 4, v.cx + v.ancho / 2 - 4), clamp(c[1] + d[1] * s, v.cz - v.ancho / 2 + 4, v.cz + v.ancho / 2 - 4)]; this.pinta(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && this.cur) { e.preventDefault(); this.agrega(this.cur[0], this.cur[1]); return; } if ((e.key === 'Backspace' || e.key === 'Delete') && g.ruta.length) { e.preventDefault(); g.ruta.pop(); this.cambio('Quitaste el último punto.'); }
  }

  // ---------- Dibujo ----------
  pinta() {
    const c = this.c, d = this.d, F = c.F, cv = $('zC'), R = d.grupos.map((_, i) => this.rec(i)), u = clamp(560 / (cv.clientWidth || 560), 1, 2.6), sel = this.sel, g0 = this.g;
    const { g, X, Z } = this.tab.mapa(cv, c.lienzo, c.isla, { ...this.vista, nombres: true, cumbre: false, evita: this.tab.tapan(F, 19), debajo: (g, X, Z) => { trazos(g, X, Z, R, sel, u); this.tab.puestos(g, X, Z, F, 15 * u); } });
    chapas(g, X, Z, R, sel, d.mio, u); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    g0.ruta.forEach((q, i) => { const x = X(q[0]), y = Z(q[1]), r = 12 * u; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#fff6e6'; g.lineWidth = 5 * u; g.strokeStyle = TINTA; g.stroke(); g.fill(); g.lineWidth = 3 * u; g.strokeStyle = TIZAS[sel % TIZAS.length]; g.stroke(); g.fillStyle = TINTA; g.font = `800 ${Math.round(r * 1.4)}px "Barlow Semi Condensed",sans-serif`; g.fillText(i + 1, x, y + r * 0.08); });
    if (this.cur) { const x = X(this.cur[0]), y = Z(this.cur[1]), r = 16 * u; for (const [col, w] of [[TINTA, 8 * u], ['#fff6e6', 3.5 * u]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); } } g.restore();
    // Las fichas de los grupos.
    const G = $('zGrupos'), h = d.grupos.map((q, i) => `<button role="tab" data-g="${i}" aria-selected="${i === sel}" tabindex="${i === sel ? 0 : -1}" style="--k:${TIZAS[i % TIZAS.length]}"${i === d.mio ? ' class="mio"' : ''} aria-label="Grupo ${i + 1}, ${q.que === 'cubre' ? 'cubre el' : 'va al'} puesto ${q.puesto + 1}${i === d.mio ? ', bajás con este' : ''}"><b>${i + 1}</b><span>${q.que === 'cubre' ? 'cubre' : 'al'} ${q.puesto + 1}</span>${i === d.mio ? '<small>vos</small>' : ''}</button>`).join(''); if (G.dataset.h !== h) { const foco = G.contains(document.activeElement); G.dataset.h = h; G.innerHTML = h; if (foco) G.children[sel]?.focus(); }
    for (const f of this.filas) f(); const p = F.puestos[g0.puesto], r = R[sel], n = this.tam(sel), de = p.de < 0 ? 'sin dueño' : p.de === c.b ? 'de tu bando' : `de los ${BANDOS[p.de].nombre}`;
    $('zQuien').innerHTML = `<b style="--k:${TIZAS[sel % TIZAS.length]}">Grupo ${sel + 1}</b> ${n} ${n === 1 ? 'persona' : 'personas'}${sel === d.mio ? ', con vos' : ''} · ` + (r.mal >= 0 ? `<em>No hay paso hasta ${r.mal < g0.ruta.length ? `el punto ${r.mal + 1}` : 'el final'}: movelo o quitalo.</em>` : `llega a los ${reloj(r.t)} si no lo frenan`);
    $('zPueN').textContent = `${p.nombre}, ${de}.`; $('zQueN').textContent = QUE[g0.que][1]; $('zRitN').textContent = RITMO[g0.ritmo][1];
    $('zCam').textContent = g0.ruta.length ? `${g0.ruta.length} de ${PUNTOS} puntos. Pasa por ellos en orden${g0.que === 'cubre' ? ' y se queda en el último' : ''}.` : g0.que === 'cubre' ? 'Sin puntos: cubre desde unos veinte metros. Marcá un punto para elegir desde dónde.' : 'Sin puntos: va derecho al puesto.';
    $('zDes').disabled = $('zLim').disabled = !g0.ruta.length; const voy = sel === d.mio; $('zVoy').textContent = voy ? 'Bajás con este grupo' : 'Bajar con este grupo'; $('zVoy').setAttribute('aria-pressed', String(voy));
    // La línea de tiempo: cuándo llega cada grupo.
    const lim = c.limite, filas = [], orden = R.map((r, i) => [r.t, i]).sort((a, b) => a[0] - b[0]), pos = []; for (const [t, i] of orden) { const x = clamp(t / lim, 0, 1) * 100; let f = 0; while (filas[f] != null && x - filas[f] < 9) f++; filas[f] = x; pos[i] = [x, f]; }
    $('zHoraP').style.height = `${Math.max(1, filas.length) * 30 + 4}px`; $('zHoraP').innerHTML = pos.map(([x, f], i) => `<i style="left:${x.toFixed(1)}%;top:${f * 30 + 2}px;--k:${TIZAS[i % TIZAS.length]}"${i === sel ? ' class="on"' : ''}>${i + 1}</i>`).join(''); $('zHoraF').textContent = `${reloj(lim)}, sube el agua`;
    $('zZoom').hidden = this.cerca.ancho >= HALF * 2 - 1; $('zZoom').textContent = this.todo ? 'Acercar' : 'Ver toda la isla';
    $('zSug').textContent = d.nombre === 'Tuyo' ? 'Ver un plan sugerido' : `Plan ${d.nombre.toLowerCase()}. Ver otro`;
    $('zYa').textContent = `Bajar con el grupo ${d.mio + 1}`;
  }
  tam(i) { return repartir(this.c.n, this.d.tam)[i]; }
}
