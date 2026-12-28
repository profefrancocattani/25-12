// Cómo se mueven los náufragos: pies que se plantan en el suelo, cadera, columna, manos sobre el arma y ropa que acompaña.
// Todo sale de la posición y la velocidad de la partida: acá no se decide nada, solo se dibuja.
import * as THREE from 'three';
import { clamp, lerp, smooth, angDiff } from '../juego/util.js';
import { ARMAS } from '../juego/datos.js';
import { caja, cil, bola, juntar } from './malla.js';
import { MODELOS, globoGeo } from './objetos.js';
import { punto } from './isla3d.js';
import { BANDOS } from '../juego/bandos.js';
import { B, LARGO, esqueleto, vestir, ficha, clave, colorDe, chaleco, chalecoLejos, yelmo, yelmoLejos, pata, materialCuerpo, relojTela } from './cuerpo.js';
export { colorDe };

const armaG = {}, geoArma = k => (armaG[k] ||= MODELOS[k]()), P2 = Math.PI * 2;
const BOCA = { g18c: -0.36, deagle: -0.44, mp5: -0.66, thompson: -0.72, m14: -1.06, svd: -1.2, awm: -1.22, barrett: -1.3, m249: -1 }; // dónde termina el caño
// Cómo se agarra cada arma, en las medidas de su modelo. cl: 0 corta, 1 larga, 2 al hombro, 3 remo. cu: culata. al: alto de la mira.
// d: mano derecha [y, z]. i: mano izquierda [y, z]. m: cargador [y, z].
const AG = {
  g18c: { s: 0.82, cl: 0, al: 0.14, d: [-0.06, 0.02], i: [-0.075, 0.0], m: [-0.17, 0.045] }, deagle: { s: 0.82, cl: 0, al: 0.18, d: [-0.07, 0.03], i: [-0.085, 0.01], m: [-0.17, 0.05] },
  mp5: { s: 0.8, cl: 1, cu: 0.36, al: 0.14, d: [-0.07, 0.03], i: [0, -0.4], m: [-0.17, -0.26] }, thompson: { s: 0.76, cl: 1, cu: 0.41, al: 0.13, d: [-0.07, 0.03], i: [-0.01, -0.4], m: [-0.2, -0.2] },
  saiga: { s: 0.76, cl: 1, cu: 0.4, al: 0.13, d: [-0.08, 0.04], i: [0, -0.41], m: [-0.23, -0.2] }, aa12: { s: 0.78, cl: 1, cu: 0.3, al: 0.18, d: [-0.1, 0.06], i: [-0.02, -0.37], m: [-0.24, -0.22] },
  ak47: { s: 0.77, cl: 1, cu: 0.41, al: 0.14, d: [-0.08, 0.06], i: [-0.01, -0.39], m: [-0.18, -0.29] }, m4a1: { s: 0.78, cl: 1, cu: 0.38, al: 0.17, d: [-0.07, 0.06], i: [0.01, -0.39], m: [-0.2, -0.2] },
  ar15: { s: 0.77, cl: 1, cu: 0.4, al: 0.2, d: [-0.07, 0.06], i: [0.02, -0.41], m: [-0.2, -0.2] }, m14: { s: 0.76, cl: 1, cu: 0.42, al: 0.17, d: [-0.08, 0.1], i: [0, -0.43], m: [-0.18, -0.24] },
  svd: { s: 0.76, cl: 1, cu: 0.445, al: 0.17, d: [-0.05, 0.09], i: [0, -0.4], m: [-0.12, -0.22] }, awm: { s: 0.75, cl: 1, cu: 0.49, al: 0.19, d: [-0.07, 0.14], i: [-0.065, -0.36], m: [-0.15, -0.2] },
  barrett: { s: 0.76, cl: 1, cu: 0.44, al: 0.2, d: [-0.09, 0.08], i: [0, -0.45], m: [-0.19, -0.26] }, m249: { s: 0.77, cl: 1, cu: 0.41, al: 0.15, d: [-0.08, 0.08], i: [-0.01, -0.42], m: [-0.15, -0.2] },
  rpg7: { s: 0.86, cl: 2, cu: 0.1, al: 0.18, d: [-0.06, -0.12], i: [-0.05, 0.1], m: [0.1, -0.7] }, remo: { s: 0.92, cl: 3, cu: 0.3, al: 0, d: [0, 0.12], i: [0, -0.42], m: [0, 0] },
};
// Dónde van la cadera, las manos y los pies en cada vehículo, en coordenadas del vehículo.
const ASIENTO = {
  catanga: { c: [0, 0.94, 0.2], lean: 0.04, m: [[-0.16, 1.17, -0.37], [0.16, 1.17, -0.37]], p: [[-0.15, 0.835, -0.5], [0.15, 0.835, -0.5]], abre: 0.35 },
  chicharra: { c: [0, 0.91, 0.24], lean: 0.42, m: [[-0.34, 1.1, -0.47], [0.34, 1.1, -0.47]], p: [[-0.21, 0.345, -0.1], [0.21, 0.345, -0.1]], abre: 0.5 },
  chalana: { c: [0, 0.65, 1.3], lean: 0.08, m: [[-0.3, 0.8, 0.98], [0.09, 0.92, 1.76]], p: [[-0.17, 0.4, 0.82], [0.17, 0.4, 0.88]], abre: 0.3 },
};

// ---------- Cuentas de huesos ----------
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), q4 = () => new THREE.Quaternion(), M4 = new THREE.Matrix4(), EU = new THREE.Euler(0, 0, 0, 'YXZ');
const giro = (q, x, y = 0, z = 0) => q.setFromEuler(EU.set(x, y, z, 'YXZ'));
const D = v3(), U = v3(), H1 = v3(), R1 = v3(), X = v3(), Y = v3(), Z = v3(), S = v3(), T = v3(), W = v3(), N1 = v3(), N2 = v3();
const Qa = q4(), Qb = q4(), Qi = q4(), Qc = q4(), Qt = q4(), Qp = q4(), Qpi = q4(), Qf = q4(), Qm = q4(), Qn = q4(), Q1 = [q4(), q4()], Q2 = [q4(), q4()];
// Dos huesos de largo l1 y l2 van de S a T y doblan hacia `polo`. lado: 1 rodillas, -1 codos. Deja las dos orientaciones en qa y qb.
function doblar(S, T, l1, l2, polo, lado, qa, qb) {
  D.subVectors(T, S); const L = clamp(D.length(), Math.abs(l1 - l2) + 0.03, l1 + l2 - 0.0015); if (D.lengthSq() < 1e-8) D.set(0, -1, 0); D.normalize(); const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), s = Math.sqrt(1 - c * c);
  U.copy(polo).addScaledVector(D, -polo.dot(D)); if (U.lengthSq() < 1e-5) U.set(0.02, D.z * lado, -D.y * lado); U.normalize(); H1.copy(D).multiplyScalar(c).addScaledVector(U, s); R1.copy(D).multiplyScalar(L).addScaledVector(H1, -l1).normalize();
  X.crossVectors(D, U).multiplyScalar(lado).normalize(); Y.copy(H1).negate(); Z.crossVectors(X, Y); qa.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); Y.copy(R1).negate(); Z.crossVectors(X, Y); qb.setFromRotationMatrix(M4.makeBasis(X, Y, Z));
}
// Orientación de una mano: f hacia donde apuntan los dedos, p hacia donde mira la palma.
function mano(q, f, p, izq) { Y.copy(f).negate().normalize(); X.copy(p).multiplyScalar(izq ? 1 : -1); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); return q.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); }
const suave = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), arco = u => Math.sin(Math.PI * clamp(u, 0, 1));
const tramo = (p, u) => { let i = 0; while (i < p.length - 2 && u > p[i + 1][0]) i++; const a = p[i], b = p[i + 1], k = smooth(a[0], b[0], u); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]; };
const PASO = [[0, 0.5], [2.5, 0.95], [3.4, 1.25], [5.1, 1.75], [7.7, 2.3], [30, 2.3]], largoPaso = v => { let i = 0; while (i < PASO.length - 2 && v > PASO[i + 1][0]) i++; const a = PASO[i], b = PASO[i + 1]; return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0])); };

const ropa = {}; // geometrías por personaje: quedan de una partida a la otra
const prenda = (a, n) => ((ropa[clave(a)] ||= [])[n] ||= vestir(ficha(a), n));
const lista = (a, n) => ropa[clave(a)]?.[n];
let modoRopa = null; // al pasar de un modo al otro se guarda un solo juego de prendas, para no llenar la memoria
const mudar = m => { if (m === modoRopa) return; modoRopa = m; for (const k in ropa) { ropa[k].forEach(g => g?.dispose()); delete ropa[k]; } };
// Con la portada abierta se prepara la ropa de la próxima partida, de a una prenda, para que el arranque no se trabe.
// n: cuántos por bando, [los del bando 0, los del 1]; sin bandos, null.
export function coserAntes({ rivales, n, bando }) {
  const b = !!n, tot = b ? n[0] + n[1] : rivales + 1; mudar(b ? 'b' : 't'); for (const k of [1, 0]) for (let id = 0; id < tot; id++) { const a = b ? { id, bando: id < n[bando] ? bando : 1 - bando } : { id, vos: id === 0 }; if (!lista(a, k)) { prenda(a, k); return; } }
}
let matCosas, geo;

// Armas, chalecos, yelmos, patas de rana, globos y lo que llevan en la mano: un solo dibujo por modelo para toda la gente.
class Piezas {
  constructor(escena, tope) { this.escena = escena; this.tope = tope; this.l = new Map(); }
  poner(g, m, sombra) { let q = this.l.get(g); if (!q) { q = new THREE.InstancedMesh(g, matCosas, this.tope); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.castShadow = sombra; q.n = 0; this.l.set(g, q); this.escena.add(q); } if (q.n < this.tope) m.toArray(q.instanceMatrix.array, q.n++ * 16); }
  cerrar() { for (const q of this.l.values()) { q.count = q.n; q.visible = q.n > 0; if (q.n) { q.instanceMatrix.clearUpdateRanges(); q.instanceMatrix.addUpdateRange(0, q.n * 16); q.instanceMatrix.needsUpdate = true; } q.n = 0; } }
  quitar() { for (const q of this.l.values()) { this.escena.remove(q); q.dispose(); } this.l.clear(); }
}

class Figura {
  constructor(a, escena, fino) {
    this.a = a; this.piezas = []; const m = g => { const q = new THREE.Object3D(); q.geometry = g; q.visible = false; this.piezas.push(q); return q; }; this.raiz = new THREE.Group(); this.cuerpo = new THREE.Group(); this.cuerpo.rotation.order = 'YXZ'; this.raiz.add(this.cuerpo); escena.add(this.raiz);
    this.esq = esqueleto(); const L = (this.L = this.esq.bones); this.cuerpo.add(L[0]); this.mat = materialCuerpo(fino); this.malla = new THREE.SkinnedMesh(prenda(a, 0), this.mat); this.malla.castShadow = true; this.malla.bind(this.esq, new THREE.Matrix4()); this.malla.boundingSphere = new THREE.Sphere(v3(0, 1, 0), 2.1); this.raiz.add(this.malla); this.nivel = 0;
    this.chal = m(geo.chal); this.yel = m(geo.yel); this.yel.position.set(0, 0.135, 0); this.arma = m(geoArma('remo')); this.atras = m(geoArma('remo')); this.cosa = m(geo.mate); L[B.pecho].add(this.chal, this.arma, this.atras); L[B.cabeza].add(this.yel); L[B.manoD].add(this.cosa); this.pt = [B.pieI, B.pieD].map(i => { const q = m(geo.pata); L[i].add(q); return q; }); this.globo = m(a.bando != null ? geo.globoB[a.bando] : a.vos ? geo.globoYo : geo.globo); this.raiz.add(this.globo);
    this.idA = 'remo'; this.idB = null; this.gol = this.pat = this.saca = 0; this.ph = a.id * 0.137 % 1; this.deb = 0; this.pie = [-1, 1].map(s => ({ s, x: 0, y: 0, z: 0, g: 0, ap: false, u: 1, rx: 0, rz: 0, b: 0, q: 0, h: 0 })); this.nuevo = true; this.mus = [0, 0]; this.cad = 0; this.re = { x: 0, v: 0 }; this.he = { x: 0, z: 0, vx: 0, vz: 0 };
    Object.assign(this, { ap: 0, cor: 0, ag: 0, nad: 0, air: 0, kr: 0, lib: 0, vel: 0, ax: 0, az: 0, ovx: 0, ovz: 0, vy0: 0, sue: true, can: 0, tir: 0, rec: 0, moj: -1, mk: 0, bar: 0, pen: 0, fz: 0, fx: 0, lean: 0, rol: 0, pel: 0, yv: a.y, col: 0, acu: 0, tz: v3(), pc: v3(), giraC: 0, sent: 0, mano: [v3(), v3()], usaba: null, tUsa: 0, ult: Array.from({ length: 6 }, () => v3()), desde: Array.from({ length: 6 }, () => v3()) });
  }
  // ---------- Avisos de la partida ----------
  pisa() { const e = Math.round(this.ph * 2) / 2 - this.ph; this.deb = e * 0.6; } // el pie toca justo cuando suena
  duele(de, n = 15) { const a = this.a, k = clamp(n / 22, 0.4, 1.5) * 5; let dx = Math.sin(a.id + this.ph * 9), dz = 1; if (de && de !== a) { dx = a.x - de.x; dz = a.z - de.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; } const c = Math.cos(a.yaw), s = Math.sin(a.yaw); this.he.vx += (dx * c - dz * s) * k; this.he.vz += (dx * s + dz * c) * k; }
  lanza() { this.tir = 1; }
  toma() { if (this.rec <= 0) this.rec = 1; }
  encara() { this.pat = 1; if (this.ap < 0.75 && !this.a.cayendo) { this.ap = 1; if (this.a.en) this.sentar(0, this.tt || 0); else if (this.P) this.posar(0, this.tt || 0); } }

  // ---------- Un cuadro ----------
  paso(dt, t, agua, lejos = 0) {
    const a = this.a; this.tt = t; this.agua = agua; const G = this.globo; if (a.fuera) { this.vuela(dt, t); return; }
    const w = a.cur < 2 && a.ranuras[a.cur] ? a.ranuras[a.cur].id : 'remo'; if (w !== this.idA) { this.idA = w; this.arma.geometry = geoArma(w); this.saca = 1; } this.saca = Math.max(0, this.saca - dt * 3.2);
    const o = a.cayendo ? null : a.ranuras[a.cur === 0 ? 1 : 0] || (a.cur === 2 ? a.ranuras[1] : null), ob = o && lejos < 70 ? o.id : null; if (ob !== this.idB) { this.idB = ob; if (ob) this.colgar(ob); } this.atras.visible = !!ob && this.L[0].visible;
    this.gol = Math.max(0, this.gol - dt * 2.6); this.pat = Math.max(0, this.pat - dt * 9); this.tir = Math.max(0, this.tir - dt * 1.75); this.rec = Math.max(0, this.rec - dt * 2.7);
    this.chal.visible = a.chaleco > 0 && !a.cayendo; const y = !!a.yelmo && !a.cayendo; if (y !== this.yel.visible || this.conY !== this.malla.geometry) { this.yel.visible = y; this.conY = this.malla.geometry; this.conY.setDrawRange(0, y ? this.conY.sinGorro : Infinity); } for (const p of this.pt) p.visible = !!a.patas && !a.cayendo;
    G.visible = a.cayendo; if (this.nuevo) { this.nuevo = false; this.yv = a.y; } if (a.en) { this.sentar(dt, t); return; } if (this.sent) { this.sent = 0; this.soltarPies(); }
    // Subir un escalón o una loma no pega saltos: la altura llega en un instante corto.
    const dy = a.y - this.yv; this.yv = a.cayendo || Math.abs(dy) > 0.7 || !a.suelo ? a.y : suave(this.yv, a.y, 22, dt); this.raiz.position.set(a.x, this.yv, a.z); this.cuerpo.rotation.set(0, a.yaw, 0); this.cuerpo.position.set(0, 0, 0); if (a.cayendo) { this.bajar(dt, t); return; }
    this.posar(dt, t);
  }
  colgar(id) { const g = AG[id], m = this.atras; m.geometry = geoArma(id); m.scale.setScalar(g.s * 0.96); this.L[g.cl === 0 ? B.musloD : B.pecho].add(m); if (g.cl === 0) { m.position.set(0.105, -0.05, 0.02); m.rotation.set(-Math.PI / 2 + 0.12, 0, 0); } else { m.position.set(0.2, g.cl === 2 ? -0.05 : -0.12, 0.17); m.rotation.set(Math.PI / 2 - 0.12, 0, -0.16, 'YXZ'); } }
  soltarPies() { for (const p of this.pie) { p.ap = false; p.u = 1; } this.reset = true; }

  posar(dt, t) {
    const a = this.a, P = this.P, c = Math.cos(a.yaw), s = Math.sin(a.yaw), g = AG[this.idA], d = ARMAS[this.idA], v = Math.hypot(a.vx, a.vz), sg = a.suelo && !a.nada, id = a.id;
    // Estados que se mezclan de a poco
    const tira = P.t - (a.visto ?? -9) < 1.5 || a.apunta || (a.apuntaV && !a.corre) || this.gol > 0, listo = tira && !a.corre && !a.usa && !a.nada; if (dt) {
      this.ap = listo ? Math.min(1, this.ap + dt * 9) : suave(this.ap, 0, a.corre ? 12 : 5, dt); this.cor = suave(this.cor, a.corre && v > 5.5 ? 1 : 0, 8, dt); this.ag = suave(this.ag, a.agachado ? 1 : 0, 12, dt); this.nad = suave(this.nad, a.nada ? 1 : 0, 7, dt); this.air = suave(this.air, sg || a.nada ? 0 : 1, sg ? 20 : 11, dt); this.vel = suave(this.vel, v, 14, dt); this.kr = suave(this.kr, smooth(1.9, 5, v) * (1 - this.ag), 10, dt);
      this.can = clamp(this.can + (a.corre ? dt * 0.12 : -dt * 0.07), 0, 1); const ia = 1 / Math.max(dt, 0.008); this.ax = suave(this.ax, clamp((a.vx - this.ovx) * ia, -40, 40), 9, dt); this.az = suave(this.az, clamp((a.vz - this.ovz) * ia, -40, 40), 9, dt); this.ovx = a.vx; this.ovz = a.vz;
      if (!sg && !a.nada) this.vy0 = a.vy; else if (!this.sue && sg) this.re.v -= clamp(-this.vy0, 0, 12) * 0.42 + 0.4; this.sue = sg || a.nada;
      for (let k = Math.ceil(dt / 0.017), h = dt / k; k > 0; k--) { const r = this.re, e = this.he; r.v += (-190 * r.x - 17 * r.v) * h; r.x = clamp(r.x + r.v * h, -0.33, 0.06); e.vx += (-130 * e.x - 15 * e.vx) * h; e.vz += (-130 * e.z - 15 * e.vz) * h; e.x = clamp(e.x + e.vx * h, -0.5, 0.5); e.z = clamp(e.z + e.vz * h, -0.5, 0.5); }
    }
    const { ap, cor, ag, nad, air, kr } = this, fw = -(a.vx * s + a.vz * c), rt = a.vx * c - a.vz * s, af = -(this.ax * s + this.az * c), ar = this.ax * c - this.az * s;
    if (nad > 0.5) { this.nadar(dt, t, fw, v, c, s); return; } if (this.nado) { this.nado = false; this.soltarPies(); }

    // Cadera: gira hacia donde camina, y el torso queda mirando al frente
    let th = v > 0.4 ? Math.atan2(-rt, fw) : 0; const atrasa = Math.abs(th) > (this.marcha ? 1.75 : 2) ? 1 : 0; this.marcha = !atrasa; if (atrasa) th -= Math.sign(th) * Math.PI; const mueve = v > 0.4 && sg, pasos = this.pie; let hy = clamp(th, -1.2, lerp(1.2, 0.85, ap)); if (!mueve && sg) hy = clamp((angDiff(pasos[0].g, a.yaw) + angDiff(pasos[1].g, a.yaw)) / 2, -0.7, 0.7) * 0.75 - ap * (g.cl === 1 ? 0.28 : 0); if (dt) this.cad = suave(this.cad, hy, 11, dt);

    // Fase de la zancada, atada a la distancia recorrida
    const lado = Math.abs(Math.sin(th - hy)), st = lerp(lerp(0.78, 0.68, kr), 0.74, cor) * (1 - 0.25 * lado) * (atrasa ? 0.82 : 1) - ag * 0.07, L = largoPaso(v) * (1 - ag * 0.28), dur = clamp(st / (2 * L), 0.17, 0.6); if (mueve && dt) { if (!this.anda) { const r = [0, 1].map(i => (pasos[i].x - a.x) * a.vx + (pasos[i].z - a.z) * a.vz); this.ph = dur - (r[0] < r[1] ? 0 : 0.5) + 1; this.anda = true; } const q = clamp(this.deb, -dt * 0.7, dt * 0.7); this.deb -= q; this.ph = (this.ph + v * dt / (2 * L) + q) % 1; } else if (!mueve) this.anda = false;
    this.pies(dt, a, v, c, s, mueve, sg, dur, st, atrasa, ap, ag, kr, cor, g);

    // Altura y vaivén de la cadera
    const ph = this.ph * P2, mk = mueve ? Math.min(1, this.vel / 2) : 0, bob = mk * (lerp(-0.02 * Math.cos(2 * ph), -0.04 * Math.cos(2 * (ph - dur * Math.PI)), kr)), res = Math.sin(t * lerp(1.5, 4.2, this.can) + id) * lerp(0.006, 0.016, this.can);
    let alto = lerp(lerp(0.9, 0.872, Math.max(kr, ap * 0.5)), 0.845, cor) - ag * lerp(0.4, 0.35, mk) - mk * (1 - kr) * 0.008; const yb = Math.min(0, pasos[0].ap ? pasos[0].y - this.yv : 0, pasos[1].ap ? pasos[1].y - this.yv : 0); if (dt) this.pel = suave(this.pel, sg ? Math.max(yb, -0.3) * 0.85 : 0, 12, dt); alto = lerp(alto + bob + this.pel * (1 - 0.7 * ag), 0.9, air) + this.re.x * (1 - air * 0.5) + res * 0.4 - arco(1 - this.rec) * 0.13 * (this.rec > 0 ? 1 : 0) * (1 - kr);
    const ti = (1 - mk) * (1 - ag), osc = Math.sin(t * 0.42 + id * 1.7), Cx = Math.sin(ph) * 0.022 * mk * (1 - kr * 0.5) * -1 + osc * 0.014 * ti, Cz = ag * 0.05 + cor * 0.03;
    this.pc.set(Cx, alto, Cz);

    // Inclinación: arranque, frenada, curva, carrera
    if (dt) { this.lean = suave(this.lean, clamp(af * 0.011, -0.16, 0.2) + (fw > 0 ? kr * 0.09 * fw / Math.max(v, 1) : -0.05 * mk) + cor * 0.14, 9, dt); this.rol = suave(this.rol, clamp(ar * 0.012, -0.2, 0.2), 8, dt); }
    const zan = Math.sin(ph + 0.35), tw = mk * lerp(0.1, 0.2, kr), lean = this.lean + ag * 0.34 + air * 0.1 - this.re.x * 0.9 + (this.rec > 0 ? arco(1 - this.rec) * 0.42 * (1 - kr * 0.6) : 0), e = this.he, pit = a.pitch;
    giro(Qc, -lean * 0.42 - ag * 0.1 + e.z * 0.2, this.cad + zan * tw * (atrasa ? -1 : 1), -this.rol * 0.6 + Math.sin(ph) * 0.045 * mk + osc * 0.02 * ti);
    // Hombros: contrarrestan la cadera y, al apuntar, ofrecen el costado izquierdo
    const larga = g.cl === 1 || g.cl === 2, perfil = ap * (larga ? -0.52 : g.cl === 0 ? -0.12 : 0), hy2 = lerp(-zan * tw * 1.15 * (atrasa ? -1 : 1) + this.cad * 0.2, this.cad * 0.08, ap) + perfil - cor * 0.06;
    let gb = 0; if (g.cl === 3 && this.gol > 0) { const q = 1 - this.gol; gb = q < 0.28 ? lerp(0, -0.95, smooth(0, 0.28, q)) : q < 0.6 ? lerp(-0.95, 0.95, smooth(0.28, 0.6, q)) : lerp(0.95, 0, smooth(0.6, 1, q)); }
    giro(Qp, -lean - ap * 0.05 + pit * lerp(0.12, 0.34, ap) + e.z + this.pat * 0.035 * clamp((d.patada || 0.01) * 40, 0.4, 2) + res, hy2 + gb, -this.rol - e.x + (larga ? ap * 0.03 : 0) - Math.sin(ph) * 0.03 * mk); Qt.copy(Qc).slerp(Qp, 0.5);
    // Cabeza: estable, mira adonde apunta el personaje; con la culata en la cara se ladea
    const mir = (1 - ap) * ti * (a.yo ? 0.25 : 1), ch = Math.sin(t * 0.31 + id * 2.1) * Math.sin(t * 0.73 + id); giro(Qn, pit * 0.75 + mir * Math.sin(t * 0.47 + id) * 0.07 - cor * 0.02 + e.z * -0.5 - (this.rec > 0 ? arco(1 - this.rec) * 0.4 : 0), ch * 0.55 * mir + (larga ? ap * -0.04 : 0), (larga ? -0.13 * ap : 0) - e.x * 0.6 - this.rol * 0.3);

    this.armar(dt, t, g, d, { ap, cor, ag, kr, mk, ph, zan, ti, pit, rel: 0, aire: air }); this.montar(); this.piernas(lerp(0.12, 0.02, mk) + ag * 0.1); this.colgajos(dt, t, v, fw, rt, ph, mk);
  }

  // ---------- Pies: cada uno queda clavado en el mundo hasta que le toca avanzar ----------
  suelo(x, z) { const y = this.lejos ? this.yv : this.P.fisica.apoyo(x, z, this.a.y + 0.12, 0.07); return Math.abs(y - this.a.y) > 0.42 + Math.hypot(x - this.a.x, z - this.a.z) * 0.6 ? this.a.y : y; }
  pies(dt, a, v, c, s, mueve, sg, dur, st, atrasa, ap, ag, kr, cor, g) {
    const F = this.pie, corr = this.reset || F.some(p => Math.hypot(p.x - a.x, p.z - a.z) > 1.7), larga = g.cl === 1 || g.cl === 2; this.reset = false;
    for (let i = 0; i < 2; i++) {
      const p = F[i], k = p.s, giroP = a.yaw + (mueve ? this.cad : 0) - k * (mueve ? lerp(0.09, 0.03, kr) : 0.15), an = mueve ? lerp(0.075, 0.05, kr) + ag * 0.03 + ap * 0.01 : 0.1 + ag * 0.02 + ap * 0.03; // ancho de apoyo
      // Lugar ideal parado: un pie apenas adelante; más abierto si apunta o está agachado
      const ad = (k < 0 ? 1 : -1) * (0.05 + ap * (larga ? 0.12 : 0.04) * (1 - ag) + ag * (k < 0 ? 0.27 : 0.45)), lx = k * an, ox = mueve ? lx * Math.cos(a.yaw + this.cad) : lx * c, oz = mueve ? -lx * Math.sin(a.yaw + this.cad) : -lx * s, qx = a.x + ox - ad * s, qz = a.z + oz - ad * c;
      if (corr) { p.x = qx; p.z = qz; p.g = giroP; p.y = this.suelo(qx, qz); p.b = p.y - this.yv; p.aire = false; p.ap = sg; p.u = 1; p.h = 0; p.q = 0; }
      if (!sg) { // en el aire: una rodilla sube, la otra pierna queda atrás; al caer se estiran a buscar el piso
        const sb = smooth(-5, 3.5, a.vy), del = (this.ph < 0.5 ? 1 : -1) * k > 0 ? 1 : 0, m = Math.min(1, v / 4), f = lerp(0.1 * (del ? 1 : -1) + 0.06, del ? 0.26 : -0.34 * m - 0.04, sb), up = lerp(0.03, del ? 0.4 : 0.2 + 0.12 * m, sb), x = a.x + lx * c - f * s, z = a.z - lx * s - f * c, kk = dt ? 1 - Math.exp(-14 * dt) : 0; if (!p.aire) { p.ap = false; p.u = 0; p.dy = p.y - a.y; p.rx = p.x - a.x; p.rz = p.z - a.z; } p.rx = lerp(p.rx, x - a.x, kk); p.rz = lerp(p.rz, z - a.z, kk); p.dy = lerp(p.dy ?? 0, up, kk); p.x = a.x + p.rx; p.z = a.z + p.rz; p.y = a.y + p.dy; p.h = lerp(p.h, del ? 0.25 : 0.95 * m * sb + 0.2, kk); p.g = lerp(p.g, p.g + angDiff(giroP, p.g), kk); p.aire = true; continue;
      }
      if (p.aire) { p.aire = false; p.ap = true; p.x = lerp(p.x, qx, 0.4); p.z = lerp(p.z, qz, 0.4); p.y = this.suelo(p.x, p.z); p.h = 0; p.g = giroP; p.q = 0; }
      if (!dt) continue;
      if (mueve) {
        const q = (this.ph + i * 0.5) % 1, ux = a.vx / v, uz = a.vz / v; if (q < dur) { if (!p.ap) this.planta(p, a); p.q = q / dur; if (atrasa) p.h = smooth(0.4, 0, p.q) * 0.55 - smooth(0.7, 1, p.q) * 0.2; else { const tac = smooth(0.12, 0, p.q) * (1 - kr) * 0.32, des = smooth(0.5, 1, p.q); p.h = des * lerp(0.7, 0.95, kr) - tac; } }
        else {
          if (p.ap) this.suelta(p, a, 0); const u = (p.u = Math.max(p.u, Math.min(1, (q - dur) / (1 - dur)))), ade = st * (atrasa ? 0.52 : 0.38), tx = ux * ade + ox, tz = uz * ade + oz, e = smooth(0, 1, u) * 0.55 + u * 0.45, rx = lerp(p.rx, tx, e), rz = lerp(p.rz, tz, e); p.x = a.x + rx; p.z = a.z + rz;
          p.b = suave(p.b, this.suelo(p.x, p.z) - this.yv, 22, dt); p.y = this.yv + p.b + Math.sin(Math.PI * Math.pow(u, 0.72)) * lerp(0.09, 0.3 + cor * 0.14, kr) * (1 - ag * 0.4); p.h = atrasa ? lerp(-0.2, 0.55, smooth(0.1, 0.9, u)) : lerp(0.8, -0.2, smooth(0.12, 0.96, u)) + kr * 0.75 * arco(u) * (1 - u); p.g = p.g + angDiff(giroP, p.g) * (1 - Math.exp(-16 * dt));
        }
      } else if (!p.ap) { p.u = Math.min(1, p.u + dt / 0.2); const e = smooth(0, 1, p.u); p.x = lerp(a.x + p.rx, qx, e); p.z = lerp(a.z + p.rz, qz, e); p.b = suave(p.b, this.suelo(p.x, p.z) - this.yv, 22, dt); p.y = this.yv + p.b + arco(p.u) * 0.07; p.h = lerp(arco(p.u) * 0.4 * (1 - p.u), k > 0 ? ag * 1.15 : 0, p.u); p.g += angDiff(giroP, p.g) * e; if (p.u >= 1) this.planta(p, a); }
      else { p.h = suave(p.h, k > 0 ? ag * 1.15 : 0, 14, dt); p.q = 0; const lej = Math.hypot(p.x - qx, p.z - qz), des = Math.abs(angDiff(p.g, giroP)); if ((lej > 0.13 + ag * 0.03 || des > 0.5) && F[1 - i].ap && (lej > Math.hypot(F[1 - i].x - a.x, F[1 - i].z - a.z) * 0.4 || des > 0.5)) this.suelta(p, a, 0); }
    }
  }
  suelta(p, a, u) { p.ap = false; p.u = u; p.rx = p.x - a.x; p.rz = p.z - a.z; p.b = p.y - this.yv; }
  planta(p, a) { p.ap = true; p.y = this.suelo(p.x, p.z); p.q = 0; if (this.huella && this.vel > 0.6) this.huella(a, p); }

  // Piernas: del hueco de la cadera al tobillo, con la rodilla hacia donde mira el pie
  piernas(abre) {
    const a = this.a, c = Math.cos(a.yaw), s = Math.sin(a.yaw); Qi.copy(Qc).invert(); for (let i = 0; i < 2; i++) {
      const p = this.pie[i], dx = p.x - a.x, dz = p.z - a.z; /* bajando una ladera a la carrera, el pie de apoyo no queda más arriba que la cadera */ this.pierna(i, dx * c - dz * s, Math.min(p.y - this.yv, this.pc.y - 0.26), dx * s + dz * c, angDiff(p.g, a.yaw), p.h, abre);
    }
  }
  pierna(i, x, y, z, gy, h, abre) { // punto de apoyo en coordenadas del cuerpo; h: cuánto levanta el talón
    const k = i ? 1 : -1, m = i ? B.musloD : B.musloI, L = this.L; giro(Qa, 0, gy, 0); giro(Qb, -h, 0, 0); T.set(0, LARGO.tobillo, 0.11).applyQuaternion(Qb); if (h < 0) T.set(0, LARGO.tobillo, -0.05).applyQuaternion(Qb).add(W.set(0, 0, 0.16)); T.z -= 0.11; T.applyQuaternion(Qa).add(W.set(x, y, z)); Qf.copy(Qa).multiply(Qb);
    S.set(k * 0.1, -0.02, 0).applyQuaternion(Qc).add(this.pc); N1.set(k * abre * 0.5, 0, -1).applyQuaternion(Qa).applyQuaternion(Qm.identity().slerp(Qc, 0.3)); doblar(S, T, LARGO.muslo, LARGO.canilla, N1, 1, Q1[0], Q2[0]); W.copy(H1).applyQuaternion(Qi); this.mus[i] = Math.atan2(-W.z, Math.max(0.02, -W.y));
    L[m].quaternion.copy(Qi).multiply(Q1[0]); Qm.copy(Q1[0]).invert(); L[m + 1].quaternion.copy(Qm).multiply(Q2[0]); Qm.copy(Q2[0]).invert(); L[m + 2].quaternion.copy(Qm).multiply(Qf);
  }
  montar() { // columna y cabeza, desde las orientaciones Qc, Qt, Qp y Qn
    const L = this.L; L[0].position.copy(this.pc); L[0].quaternion.copy(Qc); Qm.copy(Qc).invert(); L[B.torso].quaternion.copy(Qm).multiply(Qt); Qm.copy(Qt).invert(); L[B.pecho].quaternion.copy(Qm).multiply(Qp); Qm.copy(Qp).invert(); L[B.cabeza].quaternion.copy(Qm).multiply(Qn); const q = (this.tt * 0.27 + this.a.id * 0.37) % 1; L[B.ojos].scale.y = q < 0.03 || this.he.vx ** 2 + this.he.vz ** 2 > 6 ? 0.12 : 1;
  }

  // ---------- Arma y manos, en el espacio del pecho ----------
  armar(dt, t, g, d, o) {
    const a = this.a, m = this.arma, { ap, cor, ph, mk, kr } = o, s = g.s, usa = a.usa; Qpi.copy(Qp).invert(); m.scale.setScalar(s); m.visible = !usa;
    // Apuntando: el arma sigue la mira y la culata queda en el hombro. Qa y N1 quedan en el espacio del pecho.
    giro(Qa, o.pit + this.pat * 0.05, o.rel, 0); Qa.premultiply(Qpi); const gx = g.cl === 0 ? 0.03 : g.cl === 2 ? 0.17 : 0.105, gyy = g.cl === 2 ? 0.045 : 0.178 - g.al * s, gz = g.cl === 0 ? -0.46 : g.cl === 2 ? -0.1 : -0.045 - (g.cu || 0) * s; N1.set(gx, gyy, gz + this.pat * 0.055 * clamp((d.patada || 0.01) * 45, 0.5, 1.7)).applyQuaternion(Qa); N1.y += 0.17;
    // Llevándola: cruzada y baja; en carrera, sube al pecho y se hamaca con los hombros
    const ham = Math.sin(ph) * mk, bal = Math.cos(2 * ph) * mk; if (g.cl === 0) { giro(Qb, lerp(-0.75, 0.5, cor) + bal * 0.03, lerp(0.35, 0.15, cor) + ham * 0.06, 0.1); N2.set(lerp(0.05, 0.13, cor), lerp(-0.14, -0.02, cor) + bal * 0.012, lerp(-0.34, -0.27, cor)); }
    else if (g.cl === 2) { giro(Qb, 0.12 + bal * 0.03, 0.06 + ham * 0.05, 0); N2.set(0.18, 0.215 + bal * 0.01, -0.08); }
    else if (g.cl === 3) { giro(Qb, -0.28 + ham * 0.12, 0.05, 0); N2.set(0.27, -0.33 + bal * 0.02, -0.12 + ham * 0.13 + 0.46); }
    else { giro(Qb, lerp(-0.62, 0.62, cor) + bal * 0.035, lerp(0.62, 0.95, cor) + ham * lerp(0.05, 0.16, kr), lerp(-0.12, 0.35, cor)); N2.set(lerp(0.13, 0.11, cor) + ham * 0.015, lerp(-0.1, -0.13, cor) + bal * lerp(0.008, 0.02, kr), lerp(-0.2, -0.19, cor)); }
    if (o.aire) { N2.y += o.aire * 0.05; }
    if (g.cl === 3 && ap > 0) { // remo: guardia a dos manos y golpe en arco
      const q = 1 - this.gol, b = this.gol > 0 ? (q < 0.28 ? smooth(0, 0.28, q) : q < 0.6 ? lerp(1, -1, smooth(0.28, 0.6, q)) : lerp(-1, 0, smooth(0.6, 1, q))) : 0; giro(Qa, 0.55 + Math.max(0, b) * 0.35 - Math.max(0, -b) * 0.75, 0.15 - b * 0.75, b * 0.5); N1.set(0.12 + b * 0.1, -0.05 + b * 0.12, -0.24 - Math.max(0, -b) * 0.12);
    }
    N2.lerp(N1, ap); Qb.slerp(Qa, ap);
    // Recarga: el arma se ladea, la izquierda saca el cargador, busca otro en el cinto, lo pone y monta
    let ur = -1; if (a.tRec > 0 && d.recarga) { ur = clamp(1 - a.tRec / d.recarga, 0, 1); const k = smooth(0, 0.12, ur) * smooth(1, 0.86, ur); N2.x -= k * (g.cl === 0 ? 0.0 : 0.02); N2.y -= k * (g.cl === 0 ? 0.07 : 0.06); N2.z += k * (g.cl === 0 ? 0.14 : 0.02); giro(Qm, k * 0.3 + arco((ur - 0.62) / 0.1) * 0.07, k * 0.22, k * -0.42); Qb.multiply(Qm); }
    if (this.saca > 0) { const q = this.saca, k = q * q * (3 - 2 * q); N2.y -= k * 0.3; N2.z += k * 0.14; N2.x += k * 0.08; giro(Qm, -k * 1.0 + arco(q) * 0.3, 0, k * 0.8); Qb.multiply(Qm); }
    m.position.copy(N2); m.quaternion.copy(Qb);

    // Manos. Primero, dónde agarran; después, los gestos que las sacan de ahí.
    const suelta = g.cl === 3 ? 1 - ap : 0; W.set(0, g.d[0] * s, (g.cl === 3 ? lerp(-0.5, g.d[1], ap) : g.d[1]) * s).applyQuaternion(Qb).add(N2); X.set(0, -0.3, -0.95).applyQuaternion(Qb); S.set(-1, 0, 0).applyQuaternion(Qb); if (g.cl === 3) { X.set(0, -0.95, -0.2); S.set(-1, 0, 0); const q = smooth(0, 1, ap); X.lerp(T.set(-0.9, -0.1, -0.35).applyQuaternion(Qb), q); S.lerp(T.set(0, -1, 0.1).applyQuaternion(Qb), q); }
    let fd = X.clone(), pd = S.clone(), ti = v3(0, g.i[0] * s, g.i[1] * s).applyQuaternion(Qb).add(N2), fi, pi; const td = W.clone(); if (g.cl === 0) { fi = v3(0.12, -0.3, -0.95).applyQuaternion(Qb); pi = v3(1, 0, 0).applyQuaternion(Qb); ti.x -= 0.01; } else if (g.cl === 2) { fi = v3(0.1, 0.5, -0.85).applyQuaternion(Qb); pi = v3(1, 0, 0).applyQuaternion(Qb); } else if (g.cl === 3) { fi = v3(0.9, -0.2, -0.3).applyQuaternion(Qb); pi = v3(0, 1, 0).applyQuaternion(Qb); } else { fi = v3(0.62, 0.12, -0.77).applyQuaternion(Qb); pi = v3(0.3, 0.95, 0.05).applyQuaternion(Qb); }
    let li = suelta, ld = 0, cosa = 0;
    if (ur >= 0) { const r = v3(0, g.m[0] * s, g.m[1] * s).applyQuaternion(Qb).add(N2), k = [[0, ti.x, ti.y, ti.z], [0.15, r.x, r.y, r.z], [0.3, r.x - 0.05, r.y - 0.16, r.z + 0.04], [0.44, -0.15, -0.24, -0.15], [0.52, -0.15, -0.24, -0.15], [0.68, r.x - 0.01, r.y - 0.03, r.z], [0.76, r.x, r.y, r.z], [0.86, N2.x - 0.02, N2.y + 0.07, N2.z - 0.02], [0.93, N2.x - 0.02, N2.y + 0.07, N2.z + 0.06], [1, ti.x, ti.y, ti.z]]; ti.set(...tramo(k, ur)); const q = smooth(0.02, 0.15, ur) * smooth(1, 0.92, ur); fi.lerp(v3(0.7, 0.45, -0.55), q); pi.lerp(v3(0.2, 0.75, -0.3), q); li = 0; }
    if (this.tir > 0) { const u = 1 - this.tir, k = smooth(0, 0.08, u) * smooth(1, 0.8, u); T.set(...tramo([[0, -0.2, -0.2, -0.14], [0.14, -0.2, -0.2, -0.14], [0.4, -0.36, 0.34, 0.24], [0.58, -0.12, 0.42, -0.42], [0.8, -0.02, -0.02, -0.42], [1, -0.2, -0.15, -0.2]], u)); ti.lerp(T, k); fi.lerp(v3(0.1, 0.8, -0.4), k); pi.lerp(v3(0.3, 0.1, -0.9), k); li *= 1 - k; }
    if (this.rec > 0) { const u = 1 - this.rec, k = arco(u); ti.lerp(T.set(-0.12, -0.46, -0.44), k); fi.lerp(v3(0.1, -0.9, -0.4), k); pi.lerp(v3(0.8, 0, 0.3), k); li *= 1 - k; }
    if (usa) { // mate: ceba y toma. Botiquín: se venda el antebrazo.
      const u = clamp(usa.t / usa.d, 0, 1); if (usa.k === 'mate') { const b = smooth(0.12, 0.3, u) * smooth(0.95, 0.8, u); td.set(lerp(0.12, 0.035, b), lerp(-0.08, 0.215, b) + Math.sin(t * 7) * 0.004, lerp(-0.3, -0.235, b)); fd = v3(-0.75, 0.15, -0.55); pd = v3(-0.45, 0.1, 0.8); ti.set(-0.13, -0.1, -0.29); fi = v3(0.75, 0.1, -0.6); pi = v3(0.5, 0.1, 0.8); cosa = 1; giro(Qn, lerp(-0.12, 0.2, b), -0.05, 0); }
      else { const q = t * 7.5; ti.set(-0.06, -0.02, -0.33); fi = v3(0.95, 0.1, -0.2); pi = v3(0, -1, 0); td.set(-0.03 + Math.sin(q * 0.23) * 0.05, -0.02 + Math.sin(q) * 0.075, -0.33 + Math.cos(q) * 0.07); fd = v3(-0.8, -0.2, -0.5); pd = v3(-0.2, -0.4, 0.8); cosa = 2; giro(Qn, -0.38, 0.08, 0); }
      li = 0;
    }
    const fin = a.festeja ?? a.rinde; if (fin != null && !a.en) { // terminó la batalla: brazos arriba, de fiesta o entregándose
      const k = smooth(0, 0.6, this.P.t - fin - (a.id % 5) * 0.12), f = a.festeja != null, q = t * 7 + a.id; m.visible = f && k < 0.5; for (const [i, tt, ff, pp] of [[-1, ti, fi, pi], [1, td, fd, pd]]) { tt.lerp(T.set(i * (f ? 0.3 : 0.26), f ? 0.66 + Math.sin(q + i) * 0.07 : 0.42, f ? -0.08 : -0.16), k); ff.lerp(W.set(i * 0.1, 1, 0), k); pp.lerp(W.set(f ? -i : 0, 0, f ? 0.2 : -1), k); } li *= 1 - k; if (!f) giro(Qn, -0.3 * k, 0, 0);
    }
    this.cosa.visible = cosa > 0; if (cosa) { this.cosa.geometry = cosa === 1 ? geo.mate : geo.venda; this.cosa.position.set(-0.035, -0.085, -0.005); if (cosa === 1) this.cosa.quaternion.copy(this.L[B.manoD].getWorldQuaternion(Qm)).invert().multiply(giro(Qa, 0, this.a.yaw, 0)); else this.cosa.rotation.set(0, 0, 0); }
    const J = [td, fd, pd, ti, fi, pi], us = usa ? usa.k : ''; if (us !== this.usaba) { if (this.usaba != null) { this.ult.forEach((v, i) => this.desde[i].copy(v)); this.tUsa = 0.16; } this.usaba = us; } if (this.tUsa > 0) { const q = smooth(0, 0.16, this.tUsa); J.forEach((v, i) => v.lerp(this.desde[i], q)); this.tUsa -= dt; } J.forEach((v, i) => this.ult[i].copy(v));
    this.brazo(1, td, fd, pd, ld, o); this.brazo(0, ti, fi, pi, li, o); this.mano[0].copy(ti); this.mano[1].copy(td);
  }
  // Un brazo llega a T con la palma puesta; `lib` lo deja suelto, acompañando el paso.
  brazo(i, Tp, f, p, lib, o) {
    const k = i ? 1 : -1, m = i ? B.brazoD : B.brazoI, L = this.L; f.normalize(); p.addScaledVector(f, -p.dot(f)).normalize(); mano(Qf, f, p, !i); S.set(k * 0.195, 0.185, 0); T.copy(Tp).addScaledVector(f, -0.082).addScaledVector(p, -0.03); N1.set(k * lerp(0.55, 0.4, o.ap), -0.85, lerp(0.45, 0.1, o.ap)); doblar(S, T, LARGO.brazo, LARGO.ante, N1, -1, Q1[1], Q2[1]);
    if (lib > 0.001) { const b = Math.sin(o.ph) * (i ? 1 : -1) * -1, am = o.mk * lerp(0.35, 0.85, o.kr), dob = lerp(0.25, 1.25, o.kr * o.mk) + b * 0.25 * o.mk, ab = 0.1 + o.aire * 0.7 + Math.sin(this.tt * 1.3 + this.a.id) * 0.012; giro(Qa, b * am - 0.02 + o.aire * 0.3, 0, k * ab); giro(Qb, dob, 0, -k * 0.25 * o.kr).premultiply(Qa); Q1[1].slerp(Qa, lib); Q2[1].slerp(Qb, lib); Qf.slerp(Qb, lib); }
    L[m].quaternion.copy(Q1[1]); Qm.copy(Q1[1]).invert(); L[m + 1].quaternion.copy(Qm).multiply(Q2[1]); Qm.copy(Q2[1]).invert(); L[m + 2].quaternion.copy(Qm).multiply(Qf);
  }
  // Mochila, faldón y bufanda: van con atraso y se levantan con la velocidad
  colgajos(dt, t, v, fw, rt, ph, mk) {
    const L = this.L, a = this.a, id = a.id, k = Math.min(1, v / 7), al = clamp(-a.vy * 0.05, -0.3, 0.6) * this.air; if (dt) { this.fz = suave(this.fz, clamp(fw * 0.085, -0.25, 0.7) + al * 1.2 - this.re.v * 0.05, 9, dt); this.fx = suave(this.fx, clamp(rt * 0.06, -0.45, 0.45), 8, dt); }
    const fl = Math.sin(t * 11 + id) * 0.09 * k + Math.sin(t * 2.1 + id) * 0.03; L[B.faldon].rotation.set(-clamp(this.fz * 0.3 + fl * 0.6 + Math.sin(2 * ph) * 0.06 * mk + 0.8 * Math.max(0, -Math.min(...this.mus)) + 0.3 * Math.max(0, Math.max(...this.mus) - 0.2), -0.1, 0.95), 0, this.fx * 0.3); const mo = L[B.mochila]; mo.position.y = 0.16 + Math.cos(2 * ph + 0.9) * 0.012 * mk * (0.4 + k) - this.re.x * 0.12; mo.rotation.set(-0.02 + Math.sin(2 * ph + 0.6) * 0.035 * mk * k + this.re.v * 0.02, Math.sin(ph + 0.6) * 0.05 * mk, Math.sin(ph) * 0.03 * mk);
    L[B.cola].rotation.set(-clamp(0.03 + fl * 0.4, -0.02, 0.07), Math.sin(t * 1.3 + id) * 0.12, this.fx * 0.9 + Math.sin(t * 6.3 + id) * 0.12 * (0.3 + k)); L[B.cola2].rotation.set(Math.sin(t * 9.4 + id * 2) * 0.07 * (0.15 + k), 0, Math.sin(t * 7.1 + id) * 0.25 * (0.2 + k));
  }

  // ---------- Nadar ----------
  nadar(dt, t, fw, v, c, s) {
    const a = this.a, k = clamp(v / 2.2, 0, 1); this.nado = true; this.mus.fill(0); if (dt) { this.br = suave(this.br || 0, k, 4, dt); this.bz = ((this.bz || 0) + dt * lerp(2.4, a.patas ? 5.6 : 4.8, k)) % (P2 * 4); } const b = this.br || 0, f = this.bz || 0, ro = Math.sin(f) * 0.32 * b, sup = this.agua - this.yv, y0 = lerp(Math.max(0.42, sup - 0.5), sup - 0.2, b); this.raiz.position.y = this.yv; this.pc.set(0, y0 + Math.sin(t * 1.8 + a.id) * 0.025, lerp(0.04, 0.5, b));
    const mov = v > 0.3 ? Math.atan2(-(a.vx * c - a.vz * s), fw) : 0; this.giraC = suave(this.giraC, mov * b, 5, dt); giro(Qc, lerp(-0.2, -1.36, b), this.giraC, ro * 0.6); giro(Qp, lerp(-0.12, -1.16, b) + this.he.z, this.giraC + ro * 0.3, ro); Qt.copy(Qc).slerp(Qp, 0.5); giro(Qn, lerp(a.pitch * 0.6, -0.15, b), 0, ro * 0.35); this.pc.x = Math.sin(this.giraC) * this.pc.z; this.pc.z *= Math.cos(this.giraC); this.arma.visible = false; this.cosa.visible = false; this.montar(); Qi.copy(Qc).invert(); Qpi.copy(Qp).invert();
    for (const i of [0, 1]) { // brazada de crol, o manos que sostienen a flote
      const q = f + (i ? Math.PI : 0), l = i ? 1 : -1, cr = v3(l * (0.02 + 0.12 * Math.max(0, Math.sin(q))), 0.18 + 0.55 * Math.cos(q), -0.05 - 0.36 * Math.sin(q)), qt = f * 1.2 + i * 2, fl = v3(l * (0.36 + 0.1 * Math.cos(qt)), 0.02 + 0.04 * Math.sin(qt * 2), -0.24 + 0.14 * Math.sin(qt)); fl.lerp(cr, b); const fi = v3(0, lerp(-0.1, 0.4 + Math.cos(q), b), lerp(-0.9, -0.5 * Math.sin(q), b) - 0.05), pi = v3(-l * (1 - b), -1 + b, lerp(0, -1, b)); this.brazo(i, fl, fi, pi, 0, { ap: 0, ph: 0, mk: 0, kr: 0, aire: 0 });
      const m = i ? B.musloD : B.musloI, pat = Math.sin(t * lerp(3.2, 9.5, b) + i * Math.PI); giro(Qa, lerp(0.75 + pat * 0.3, pat * 0.3 - 0.06, b), 0, l * lerp(0.28, 0.06, b)); giro(Qb, lerp(-1.15 + Math.cos(t * 3.2 + i * 3) * 0.3, -0.22 - Math.max(0, pat) * 0.35, b)); this.L[m].quaternion.copy(Qa); this.L[m + 1].quaternion.copy(Qb); this.L[m + 2].rotation.set(lerp(-0.3, -1.05, b), 0, 0);
    } this.colgajos(dt, t, v * 0.3, 1.5, 0, 0, 0);
  }
  // ---------- Caer en globo ----------
  bajar(dt, t) {
    const a = this.a, c = Math.cos(a.yaw), s = Math.sin(a.yaw), fw = -(a.vx * s + a.vz * c), rt = a.vx * c - a.vz * s, id = a.id, G = this.globo; this.mus.fill(0); if (dt) { this.lean = suave(this.lean, fw * 0.045, 3, dt); this.rol = suave(this.rol, rt * 0.04, 3, dt); } const h = Math.sin(t * 1.7 + id) * 0.09; this.arma.visible = this.cosa.visible = false; G.scale.setScalar(1); G.position.set(0, 4.95, 0); G.rotation.set(0, a.yaw, h * 0.7); this.cuerpo.rotation.set(-this.lean * 0.7, a.yaw, -this.rol * 0.7 + h * 0.8); this.pc.set(0, 0.92, 0.02);
    giro(Qc, -this.lean * 0.5 + 0.1, Math.sin(t * 0.8 + id) * 0.12, 0); giro(Qp, 0.04, 0, 0); Qt.copy(Qc).slerp(Qp, 0.5); giro(Qn, -0.42 + Math.sin(t * 0.6 + id) * 0.12, Math.sin(t * 0.5 + id * 2) * 0.5, 0); this.montar(); const o = { ap: 0, ph: 0, mk: 0, kr: 0, aire: 0 }; for (const i of [0, 1]) { const k = i ? 1 : -1; this.brazo(i, v3(k * 0.13, 0.74, -0.03), v3(-k * 0.1, 1, 0.05), v3(-k, 0, 0.2), 0, o); const q = Math.sin(t * 2.3 + id + i * 2.2), m = i ? B.musloD : B.musloI; giro(Qa, 0.32 + q * 0.28 - this.lean * 0.9, 0, k * 0.08); this.L[m].quaternion.copy(Qa); this.L[m + 1].rotation.set(-0.5 + q * 0.3 - Math.abs(this.lean) * 0.6, 0, 0); this.L[m + 2].rotation.set(-0.45, 0, 0); }
    this.colgajos(dt, t, 7, 4 + fw * 0.4, rt, 0, 0); this.soltarPies(); this.sue = true; this.vy0 = 0; this.caia = true;
  }
  // ---------- Afuera: se le aflojan las piernas, el globo se infla en la mochila y se lo lleva ----------
  vuela(dt, t) {
    const a = this.a, q = t - (this.tf ??= t), id = a.id, G = this.globo; if (q > 9) { this.raiz.visible = false; return; } if (this.sent) { this.sent = 0; this.yv = a.y; } this.arma.visible = this.cosa.visible = this.atras.visible = false; const inf = clamp((q - 0.15) * 1.9, 0.04, 1), s = Math.max(0, q - 0.75), su = s * s * 1.5 + s * 0.8, cae = smooth(0, 0.5, q) * (1 - smooth(0, 0.55, s)), aire = smooth(0.05, 0.7, s); G.visible = true; G.scale.setScalar(inf < 1 ? inf * (1 + 0.12 * Math.sin(inf * 9)) : 1); G.position.set(0, 4.55 - (1 - inf) * 2.6 - cae * 0.35, 0.2); G.rotation.set(0, a.yaw, Math.sin(t * 1.4 + id) * 0.09);
    const pen = Math.sin(s * 2.4 + id) * 0.2 * Math.exp(-s * 0.18) * aire; this.raiz.position.set(a.x + Math.sin(s * 0.9 + id) * 0.5 * Math.min(1, s), a.y + su, a.z); this.cuerpo.position.set(0, 0, 0); this.cuerpo.rotation.set(pen, a.yaw + s * 0.35, pen * 0.7); this.pc.set(0, lerp(lerp(0.88, 0.42, cae), 0.92, aire), 0);
    const sal = smooth(1.3, 1.9, s) * (1 - smooth(4.6, 5.2, s)), flo = Math.sin(t * 2.1 + id); giro(Qc, -0.3 * cae - 0.22 * aire, 0, 0); giro(Qp, -0.62 * cae - 0.34 * aire * (1 - sal * 0.7), 0, flo * 0.03); Qt.copy(Qc).slerp(Qp, 0.5); giro(Qn, lerp(-0.95 * cae - 0.8 * aire, -0.3, sal), sal * 0.25, 0.12 * (1 - sal)); this.montar(); const o = { ap: 0, ph: 0, mk: 0, kr: 0, aire: 0 }; Qpi.copy(Qp).invert();
    for (const i of [0, 1]) { const k = i ? 1 : -1, m = i ? B.musloD : B.musloI, p = Math.sin(t * 2 + id + i * 1.8); T.set(k * 0.25, -0.32, -0.16 - cae * 0.1 + p * 0.05); if (i) T.lerp(W.set(0.3 + Math.sin(t * 8) * 0.12 * sal, 0.62, -0.12), sal); this.brazo(i, T.clone(), i && sal > 0.5 ? v3(0.1, 1, 0) : v3(0, -1, -0.15), i && sal > 0.5 ? v3(0, 0, -1) : v3(-k, 0, 0), 0, o); /* ya en el aire, saluda */
      Qi.copy(Qc).invert(); this.pierna(i, k * 0.12, 0, cae * 0.16, 0, cae * 0.8, 0.4); this.L[m].quaternion.slerp(giro(Qa, 0.2 + p * 0.2, 0, k * 0.08), aire); this.L[m + 1].quaternion.slerp(giro(Qa, -0.35 + p * 0.18), aire); this.L[m + 2].quaternion.slerp(giro(Qa, -0.5), aire); }
    this.colgajos(dt, t, 2, 0.5, 0, 0, 0);
  }
  // ---------- Al volante ----------
  sentar(dt, t) {
    const a = this.a, v = a.en, m = v.malla, q = ASIENTO[v.tipo], g = AG[this.idA], d = ARMAS[this.idA]; if (!m) return; const larga = g.cl === 1 || g.cl === 2, tira = g.cl !== 3 && (a.tRec > 0 || this.P.t - (a.visto ?? -9) < 2.2 || !!a.apuntaV); this.sent = 1; this.ap = dt ? suave(this.ap, tira ? 1 : 0, 10, dt) : tira ? 1 : this.ap; const ap = this.ap, rel = angDiff(a.yaw, v.yaw), moto = v.tipo === 'chicharra';
    if (dt) { const e = this.he, h = Math.min(dt, 0.03); e.vx += (-130 * e.x - 15 * e.vx) * h; e.vz += (-130 * e.z - 15 * e.vz) * h; e.x = clamp(e.x + e.vx * h, -0.5, 0.5); e.z = clamp(e.z + e.vz * h, -0.5, 0.5); const ac = clamp((v.v - (this.vv ?? v.v)) / Math.max(dt, 0.008), -20, 20); this.vv = v.v; this.lean = suave(this.lean, ac * 0.012, 6, dt); this.rol = suave(this.rol, v.giro * clamp(v.v / 12, -1, 1) * (moto ? -0.18 : 0.16), 6, dt); }
    this.raiz.position.copy(m.position); this.yv = a.y; this.cuerpo.position.set(0, 0, 0); this.cuerpo.quaternion.copy(m.quaternion); this.pc.set(...q.c); const vib = Math.sin(t * 31) * 0.004 * clamp(Math.abs(v.v) / 8, 0.2, 1); this.pc.y += vib; giro(Qc, 0.06, rel * 0.22 * ap, 0); const lean = lerp(q.lean, moto ? 0.2 : 0.02, ap) + this.lean; giro(Qp, -lean + a.pitch * 0.3 * ap + this.he.z, (rel - (larga ? 0.42 : 0.1)) * ap, this.rol - this.he.x); Qt.copy(Qc).slerp(Qp, 0.5); giro(Qn, lerp(0.02, a.pitch * 0.75, ap), lerp(v.giro * 0.35, rel, ap), this.rol * 0.4 - (larga ? 0.12 * ap : 0));
    const o = { ap, cor: 0, ag: 0, kr: 0, mk: 0, ph: 0, zan: 0, ti: 0, pit: a.pitch, rel, aire: 0 }; if (ap > 0.02) { this.armar(dt, t, g, d, o); this.arma.visible = ap > 0.3; } else { this.arma.visible = false; this.cosa.visible = false; } this.montar(); Qi.copy(Qc).invert();
    if (ap < 0.98) { // manos en el volante, el manubrio o el timón
      Qpi.copy(Qp).invert(); W.set(0, 0.12, 0).applyQuaternion(Qc).add(this.pc); N2.set(0, 0.18, 0.01).applyQuaternion(Qt).add(W); const cen = v.tipo === 'catanga' ? v3(0, 1.17, -0.37) : v3(0, 1.1, -0.72); for (const i of [0, 1]) { const k = i ? 1 : -1, h = v3(...q.m[i]); if (v.tipo === 'catanga') { h.sub(cen).applyQuaternion(giro(Qa, -0.6, 0, 0).multiply(giro(Qb, 0, 0, v.giro * 1.1))).add(cen); } else if (moto) h.sub(cen).applyQuaternion(giro(Qa, 0, v.giro * 0.5, 0)).add(cen); else if (i) h.x += v.giro * 0.18; h.sub(N2).applyQuaternion(Qpi); const f = v.tipo === 'chalana' && i ? v3(-0.2, -0.7, 0.6) : v3(-k * 0.12, moto ? -0.15 : 0.35, -0.95), p = moto ? v3(0, -1, -0.1) : v.tipo === 'chalana' ? v3(0, -1, 0) : v3(-k * 0.75, -0.1, -0.4); const l = [B.brazoI, B.brazoD][i], ant = [0, 1, 2].map(j => this.L[l + j].quaternion.clone()); this.brazo(i, h, f.applyQuaternion(Qpi), p.applyQuaternion(Qpi), 0, o); if (ap > 0.02) for (let j = 0; j < 3; j++) this.L[l + j].quaternion.slerp(ant[j], ap); }
    }
    for (const i of [0, 1]) this.pierna(i, ...q.p[i], i ? -0.12 : 0.12, moto ? 0 : -0.5, q.abre); this.colgajos(dt, t, Math.abs(v.v) * 0.45, v.v * 0.4, 0, 0, 0); this.L[B.faldon].rotation.x = 0.9; this.mojar(dt);
  }
  // Ropa mojada que se seca de a poco, y barro en las botas
  mojar(dt) { const u = this.mat.u, a = this.a, h = this.agua - this.yv; if (h > 0.04 && !a.en) { this.moj = Math.max(this.moj, a.nada ? 1.6 : h + 0.06); this.mk = 1; this.bar = Math.max(0, this.bar - dt * 0.5); } else { this.mk = Math.max(0, this.mk - dt / 26); if (!this.mk) this.moj = -1; if (this.vel > 1 && !a.en) this.bar = Math.min(1, this.bar + dt * 0.012); } u.uMoj.value.set(this.moj, this.mk); u.uBar.value = 0.25 + this.bar * 0.75; u.uGol.value = clamp((this.he.vx ** 2 + this.he.vz ** 2) * 0.03, 0, 1); }
  boca(v) { this.arma.updateWorldMatrix(true, false); return this.arma.localToWorld(v.set(0, 0.06, BOCA[this.idA] || -0.8)); }
  cabezaEn(v) { const c = this.L[B.cabeza]; c.updateWorldMatrix(true, false); return c.localToWorld(v.set(0, 0.07, -0.13)); }
  quitar(e) { e.remove(this.raiz); this.esq.dispose(); this.mat.dispose(); }
}

const FINO = { alta: 2, media: 1, baja: 0 }, CORTE = { alta: [11, 46], media: [6, 34], baja: [0, 22] }, CUPO = { alta: [34, 40], media: [24, 26], baja: [16, 0] }; // CUPO: cuántos van con detalle medio y cuántos con sombra dibujada
export class Gente3D {
  constructor(escena, P, calidad = 'media') {
    matCosas ||= new THREE.MeshLambertMaterial({ vertexColors: true }); geo ||= { chal: juntar(chaleco()), yel: juntar(yelmo()), chalL: juntar(chalecoLejos()), yelL: juntar(yelmoLejos()), pata: juntar(pata()), globo: globoGeo(), globoYo: globoGeo(0xffd23e), globoB: BANDOS.map(b => globoGeo(b.color)), venda: juntar([cil(0.034, 0.034, 0.05, 10, 0xf1ece0, 0, 0, 0, 0, 0, Math.PI / 2), cil(0.014, 0.014, 0.054, 8, 0xb9c4c4, 0, 0, 0, 0, 0, Math.PI / 2)]), mate: juntar([bola(0.042, 1, 0x8a5a34, 0, 0, 0), cil(0.032, 0.034, 0.018, 10, 0xb9c4c4, 0, 0.036, 0), cil(0.028, 0.028, 0.006, 10, 0x5f7a3a, 0, 0.045, 0), caja(0.006, 0.12, 0.006, 0xd9dcdc, 0.006, 0.09, 0.02, 0.35)]) };
    mudar(P.batalla ? 'b' : 't'); this.escena = escena; this.P = P; this.l = P.gente.map(a => { const f = new Figura(a, escena, FINO[calidad]); f.P = P; return f; }); this.pz = new Piezas(escena, P.gente.length * 2); escena.onBeforeRender = () => this.juntar(); this.c1 = this.cs = 1e9; this.fr = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.esf = new THREE.Sphere(v3(), 2.2); this.n = 0; this.calidad(calidad);
    // Sombra de contacto: apoya a cada personaje en el piso, también cuando la calidad no dibuja sombras
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.som = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: punto(), color: 0x1c1826, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), P.gente.length * 3); this.som.frustumCulled = false; this.som.renderOrder = 2; this.som.count = 0; escena.add(this.som); this.o = new THREE.Object3D();
  }
  calidad(q) { this.q = q; for (const f of this.l) if (f.mat.defines.FINO !== FINO[q]) { f.mat.defines.FINO = FINO[q]; f.mat.needsUpdate = true; } for (const f of this.l) f.malla.receiveShadow = q === 'alta'; }
  de(a) { return this.l[a.id]; }
  set huella(h) { for (const f of this.l) f.huella = h; }
  paso(dt, t, agua, cam, ocultar) {
    relojTela(t); const pos = cam.position || cam, lup = cam.fov ? Math.tan(cam.fov * Math.PI / 360) / 0.7265 : 1; if (cam.fov) { cam.updateMatrixWorld(); this.fr.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); } if (this.n++ % 6 === 0) this.repartir(); const c2 = CORTE[this.q][0], c1 = this.c1; let pide = null, pd = 1e9, ns = 0;
    for (const f of this.l) {
      const a = f.a, R = a.fuera ? f.raiz.position : a, gl = f.globo.visible, d = Math.hypot(R.x - pos.x, R.y - pos.y, R.z - pos.z), e = d * lup; /* quien queda afuera se mide donde sube, no donde cayó */ if (d > 330 && lup > 0.5) { f.raiz.visible = false; f.acu = 0; continue; } f.raiz.visible = a !== ocultar && !(a.fuera && t - (f.tf ?? t) > 9); f.lejos = e > 60; f.d = d; f.e = e; f.malla.castShadow = d < this.cs + (f.malla.castShadow ? 3 : 0); f.acu += dt;
      // Fuera de cuadro o lejos se anima menos seguido
      this.esf.center.set(R.x, R.y + (gl ? 3.3 : 1), R.z); this.esf.radius = gl ? 4.2 : 2.2; const ve = !cam.fov || d < 12 || this.fr.intersectsSphere(this.esf); f.ve = ve; if (dt && (!ve && !a.en ? (this.n + a.id) % 6 : e > 110 ? (this.n + a.id) % 3 : e > 48 ? (this.n + a.id) % 2 : 0)) { if (a.en?.malla) { f.raiz.position.copy(a.en.malla.position); f.cuerpo.quaternion.copy(a.en.malla.quaternion); } else if (!a.fuera) f.raiz.position.set(a.x, f.yv, a.z); continue; }
      const h = Math.min(f.acu, 0.1); f.acu = 0; f.paso(h, t, agua, e); if (!a.fuera && !a.en && !a.cayendo) f.mojar(h);
      const n = e < c2 ? 2 : e < c1 ? 1 : 0; let k = n; while (k > 0 && !lista(a, k)) k--; if (k < n && e < pd) { pd = e; pide = [a, n]; } if (f.nivel !== k) { f.nivel = k; f.malla.geometry = prenda(a, k); f.conY = null; f.paso(0, t, agua, e); }
      if (ve && e < 55 && !a.en && !a.cayendo && !a.nada && !a.fuera && a !== ocultar) ns = this.apoya(f, ns);
    }
    // Las prendas de cerca se cosen de a una, cada pocos cuadros, para que no se note
    if (this.n % 3 === 0) { if (!pide) for (const f of this.l) if (!lista(f.a, 1) && !f.a.fuera) { pide = [f.a, 1]; break; } if (pide) prenda(...pide); } this.som.count = ns; this.som.instanceMatrix.needsUpdate = true;
  }
  apoya(f, n) { const o = this.o, a = f.a, alto = Math.max(0, f.yv - this.P.fisica.apoyo(a.x, a.z, a.y + 0.1)), k = Math.max(0, 1 - alto * 0.55); if (k <= 0) return n; const T = this.P.terreno, y = f.yv - alto, plano = y > T.at(a.x, a.z) + 0.08, px = plano ? 0 : T.at(a.x + 0.3, a.z) - T.at(a.x - 0.3, a.z), pz = plano ? 0 : T.at(a.x, a.z + 0.3) - T.at(a.x, a.z - 0.3); o.rotation.set(-Math.atan(-pz / 0.6), 0, Math.atan(px / 0.6)); o.position.set(a.x, y + 0.03, a.z); o.scale.setScalar(1.25 * (0.6 + k * 0.4)); o.updateMatrix(); this.som.setMatrixAt(n++, o.matrix); for (const p of f.pie) if (p.ap) { o.position.set(p.x, p.y + 0.025, p.z); o.scale.setScalar(0.42); o.updateMatrix(); this.som.setMatrixAt(n++, o.matrix); } return n; }
  // Con mucha gente cerca, el detalle y la sombra dibujada quedan para quienes están más cerca; la mancha del piso la conservan todos.
  repartir() { const [n1, ns] = CUPO[this.q], c1 = CORTE[this.q][1], L = this.l.filter(f => f.raiz.visible && f.e != null), corte = (k, n) => (L.length > n ? L.map(f => f[k]).sort((a, b) => a - b)[n] : 1e9); this.c1 = Math.min(c1, Math.max(18, corte('e', n1))); this.cs = Math.max(16, corte('d', ns)); }
  // Justo antes de dibujar, con los huesos ya en su lugar, se copia dónde quedó cada pieza.
  juntar() { for (const f of this.l) { if (!f.raiz.visible || !(f.ve || f.d < 40)) continue; const l = f.e > 20; for (const q of f.piezas) if (q.visible) { const g = q.geometry; this.pz.poner(l ? (g === geo.chal ? geo.chalL : g === geo.yel ? geo.yelL : g) : g, q.matrixWorld, g !== geo.chal); } } this.pz.cerrar(); }
  quitar() { this.escena.onBeforeRender = () => {}; this.pz.quitar(); this.l.forEach(f => f.quitar(this.escena)); this.escena.remove(this.som); this.som.geometry.dispose(); this.som.material.dispose(); this.som.dispose(); }
}
