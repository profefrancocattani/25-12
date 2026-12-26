// Dibujo de los vehículos: carrocería por tipo y color, ruedas instanciadas, polvo, estela, humo y fuego.
import * as THREE from 'three';
import { caja, cil, bola, toro, poner, juntar, pintar, plano } from './malla.js';
import { angDiff } from '../juego/util.js';
const HO = 0x39434b, HI = 0x54606a, CR = 0xf1ece0, MA = 0x9a6b45, GO = 0x2b2a2e, BR = 0xb98a3a, LUZ = 0xffe9a8;
const COLOR = [0xd9482f, 0x2f8f8a, 0xf2b632, 0x5b7fb5, 0x7f9a4e], OSC = c => new THREE.Color(c).multiplyScalar(0.72).getHex();
const barra = (x0, y0, z0, x1, y1, z1, r, c) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a), g = pintar(plano(new THREE.CylinderGeometry(r, r, d.length(), 6)), c); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); };
const domo = (r, c, x, y, z, sx, sy, sz) => poner(pintar(plano(new THREE.SphereGeometry(r, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2)), c), x, y, z, 0, 0, 0, sx, sy, sz);
// El frente mira hacia -z.
const MOLDE = {
  // Auto abierto con caparazón de escarabajo atrás y un farol de puerto en la trompa.
  catanga: c => juntar([
    caja(1.5, 0.16, 3.7, HO, 0, 0.42, 0), caja(1.62, 0.34, 1.5, c, 0, 0.62, -0.15), caja(1.3, 0.06, 1.3, GO, 0, 0.8, -0.1),
    domo(0.78, c, 0, 0.5, -1.35, 1, 0.62, 0.95), cil(0.17, 0.2, 0.2, 8, BR, 0, 0.98, -1.5), cil(0.14, 0.14, 0.1, 8, LUZ, 0, 0.98, -1.62, Math.PI / 2), caja(1.5, 0.12, 0.16, CR, 0, 0.42, -2.03), ...[-0.5, 0.5].map(x => cil(0.05, 0.05, 0.2, 6, HI, x, 0.42, -1.95, Math.PI / 2)),
    ...[-1, 1].map(s => domo(0.8, OSC(c), s * 0.08, 0.55, 1.2, 0.98, 0.78, 1.12)), caja(0.05, 0.62, 1.7, CR, 0, 0.86, 1.2), ...[-1, 1].map(s => cil(0.045, 0.045, 0.5, 6, HI, s * 0.42, 0.5, 2.02, Math.PI / 2)),
    ...[-1, 1].flatMap(s => [barra(s * 0.72, 0.75, 0.55, s * 0.62, 1.62, 0.4, 0.045, CR), barra(s * 0.72, 0.75, -0.95, s * 0.62, 1.62, 0.4, 0.035, CR)]), barra(-0.62, 1.62, 0.4, 0.62, 1.62, 0.4, 0.045, CR),
    caja(0.52, 0.12, 0.5, MA, 0, 0.72, 0.18), caja(0.52, 0.5, 0.1, MA, 0, 0.98, 0.46, -0.12), poner(toro(0.17, 0.025, 5, 12, GO), 0, 1.02, -0.52, -0.5), barra(0, 0.8, -0.72, 0, 1.0, -0.53, 0.025, HI),
    ...[[-1, -1.25], [1, -1.25], [-1, 1.25], [1, 1.25]].map(([s, z]) => caja(0.32, 0.07, 0.86, OSC(c), s * 0.86, 0.86, z)), poner(toro(0.24, 0.08, 6, 12, 0xff7a35), 0.83, 0.68, 0.1, 0, Math.PI / 2)]),
  // Moto de reparto con dos alas de chapa y un cajón de pescado.
  chicharra: c => juntar([
    barra(0, 0.62, -0.5, 0, 0.42, 0.1, 0.05, HI), caja(0.26, 0.3, 0.42, HO, 0, 0.42, 0.02), caja(0.3, 0.1, 0.5, HO, 0, 0.3, -0.05), caja(0.24, 0.2, 0.62, c, 0, 0.62, 0.02), caja(0.26, 0.09, 0.62, MA, 0, 0.76, 0.28),
    ...[-1, 1].map(s => poner(domo(0.42, OSC(c), 0, 0, 0, 0.3, 0.42, 1.15), s * 0.17, 0.5, 0.55, -0.12, s * 0.16, s * 0.2)), barra(0.16, 0.34, 0.05, 0.16, 0.36, 0.95, 0.045, BR), barra(-0.08, 0.4, 0.1, -0.08, 0.33, 0.62, 0.03, HI),
    caja(0.44, 0.26, 0.36, 0xd98a3a, 0, 0.98, 0.72), caja(0.46, 0.04, 0.38, 0x7b4a2a, 0, 1.1, 0.72), caja(0.46, 0.04, 0.38, 0x7b4a2a, 0, 0.87, 0.72), ...[-1, 1].map(s => caja(0.16, 0.04, 0.09, GO, s * 0.2, 0.32, -0.12))]),
  // Tren delantero de la moto: gira con el manubrio.
  frente: () => juntar([barra(-0.07, 0, 0, -0.07, 0.62, 0.17, 0.025, HI), barra(0.07, 0, 0, 0.07, 0.62, 0.17, 0.025, HI), barra(-0.33, 0.78, 0.24, 0.33, 0.78, 0.24, 0.022, HI), barra(0, 0.55, 0.15, 0, 0.78, 0.22, 0.035, HI), ...[-1, 1].flatMap(s => [cil(0.032, 0.032, 0.13, 6, GO, s * 0.35, 0.78, 0.24, 0, 0, Math.PI / 2), bola(0.1, 1, BR, s * 0.1, 0.62, 0.02), cil(0.08, 0.08, 0.05, 9, LUZ, s * 0.1, 0.62, -0.06, Math.PI / 2)]), caja(0.17, 0.04, 0.5, CR, 0, 0.34, 0.03)]),
  // Bote de madera con banda de color, banco y motor fuera de borda.
  chalana: c => {
    const casco = new THREE.BoxGeometry(1.9, 0.72, 4.5, 2, 1, 8), p = casco.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i), k = Math.max(0, (-z - 0.5) / 1.75); p.setX(i, p.getX(i) * (1 - k * k * 0.82) * (y < 0 ? 0.72 : 1)); p.setY(i, y + k * k * 0.34 + (y < 0 && k > 0 ? k * 0.1 : 0)); p.setZ(i, z - (y > 0 ? k * 0.22 : 0)); }
    const borda = (y, w, col) => [-1, 1].flatMap(s => [barra(s * 0.95, y, 2.2, s * 0.95, y, -0.5, w, col), barra(s * 0.95, y, -0.5, s * 0.72, y + 0.09, -1.45, w, col), barra(s * 0.72, y + 0.09, -1.45, s * 0.17, y + 0.34, -2.42, w, col)]);
    return juntar([poner(pintar(plano(casco), CR), 0, 0.02, 0), poner(caja(1.55, 0.03, 2.9, MA), 0, 0.385, 0.62), ...borda(0.47, 0.07, c), ...borda(0.24, 0.035, OSC(c)), caja(1.9, 0.2, 0.1, c, 0, 0.44, 2.22), caja(1.6, 0.07, 0.36, 0x7b5236, 0, 0.5, 0.05), caja(1.6, 0.07, 0.4, 0x7b5236, 0, 0.5, 1.35),
      caja(0.3, 0.42, 0.34, c, 0, 0.86, 2.42), caja(0.32, 0.06, 0.36, CR, 0, 0.98, 2.42), barra(0, 0.7, 2.46, 0, -0.35, 2.5, 0.06, HI), caja(0.04, 0.2, 0.3, HI, 0, -0.35, 2.52), barra(0, 0.86, 2.26, 0.1, 0.9, 1.72, 0.025, GO), poner(toro(0.24, 0.075, 6, 12, 0xff7a35), -0.98, 0.52, 0.7, 0, Math.PI / 2), caja(0.5, 0.26, 0.4, 0xd98a3a, 0.35, 0.52, -0.85), cil(0.02, 0.02, 0.9, 5, HI, 0, 1.1, -2.05), bola(0.07, 0, LUZ, 0, 1.56, -2.05)]); },
};
const rueda = (r, w) => juntar([cil(r, r, w, 14, GO, 0, 0, 0, 0, 0, Math.PI / 2), cil(r * 0.55, r * 0.55, w * 1.08, 8, CR, 0, 0, 0, 0, 0, Math.PI / 2), caja(w * 1.14, r * 0.9, 0.05, HI), caja(w * 1.14, 0.05, r * 0.9, HI)]);
const RUEDAS = { catanga: [[-0.86, 0.42, -1.25, 1], [0.86, 0.42, -1.25, 1], [-0.86, 0.42, 1.25, 0], [0.86, 0.42, 1.25, 0]], chicharra: [[0, 0.32, -0.72, 1], [0, 0.32, 0.68, 0]] };

export class Vehiculos3D {
  constructor(escena, P) {
    this.escena = escena; this.P = P; this.g = new THREE.Group(); escena.add(this.g); this.geo = {}; this.mat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.quem = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x4a433f }); this.nuevo = new THREE.Color(1, 1, 1); const L = P.garage.l, n = t => L.filter(v => v.tipo === t).length, inst = (g, k) => { const m = new THREE.InstancedMesh(g, this.mat, Math.max(1, k)); m.frustumCulled = false; m.castShadow = true; m.count = 0; this.g.add(m); return m; };
    this.r = { catanga: inst(rueda(0.42, 0.28), n('catanga') * 4), chicharra: inst(rueda(0.32, 0.14), n('chicharra') * 2) }; this.frente = inst(MOLDE.frente(), n('chicharra')); this.o = new THREE.Object3D(); this.m4 = new THREE.Matrix4();
    this.l = L.map(v => { const c = COLOR[v.color], m = new THREE.Mesh((this.geo[v.tipo + v.color] ||= MOLDE[v.tipo](c)), this.mat); m.castShadow = true; m.rotation.order = 'YXZ'; m.v = v; this.g.add(m); v.malla = m; m.t = 0; return m; });
  }
  paso(dt, t, cam, efec) {
    const { o, P } = this, agua = P.marea.nivel; for (const k in this.r) this.r[k].count = 0; this.frente.count = 0;
    for (const m of this.l) {
      const v = m.v, D = Math.hypot(v.x - cam.x, v.z - cam.z); m.visible = D < 340 && v.hunde < 2.9; if (!m.visible) continue; if (v.roto && m.material !== this.quem) m.material = this.quem;
      const bote = !v.d.tierra, flota = bote && !v.hunde && agua - P.terreno.at(v.x, v.z) > 0.4; m.position.set(v.x, v.y + (flota ? Math.sin(t * 1.5 + v.i) * 0.045 : v.de && !v.aire ? Math.sin(t * 38) * 0.006 : 0), v.z); m.rotation.set(v.cab + v.hunde * 0.35 + (flota ? Math.sin(t * 1.1 + v.i * 2) * 0.025 : 0), v.yaw, v.rol + v.hunde * 0.15 + (flota ? Math.sin(t * 0.9 + v.i) * 0.035 : 0)); m.updateMatrixWorld();
      if (RUEDAS[v.tipo]) { const w = this.r[v.tipo], tono = v.roto ? this.quem.color : this.nuevo; for (const [x, y, z, gira] of RUEDAS[v.tipo]) { o.position.set(x, y, z); o.rotation.set(-v.rueda, gira ? v.giro * 0.5 : 0, 0, 'YXZ'); o.updateMatrix(); w.setColorAt(w.count, tono); w.setMatrixAt(w.count++, this.m4.multiplyMatrices(m.matrixWorld, o.matrix)); } if (v.tipo === 'chicharra') { o.position.set(0, 0.32, -0.72); o.rotation.set(0, v.giro * 0.5, 0); o.updateMatrix(); this.frente.setColorAt(this.frente.count, tono); this.frente.setMatrixAt(this.frente.count++, this.m4.multiplyMatrices(m.matrixWorld, o.matrix)); } }
      if (D > 130) continue; m.t += dt; const k = Math.abs(v.v), e = (f, s) => [v.x + v.fx * f - v.fz * s, v.z + v.fz * f + v.fx * s];
      if (m.t > 0.05) { m.t = 0; const a = () => Math.random() - 0.5;
        if (bote && k > 1.2 && flota) for (const s of [-1, 1]) { const [x, z] = e(-2.3, s * 0.6); efec.part(x, agua + 0.08, z, a() - v.fz * s * k * 0.09, 0.5 + k * 0.07, a() + v.fx * s * k * 0.09, 0.93, 1, 0.98, 0.7, 0.24 + k * 0.012, 0.9, { cre: 0.5, gr: 3 }); if (k > 6) { const [p, q] = e(1.7, s * 0.7); efec.part(p, agua + 0.1, q, a() - v.fz * s * 2, 1.5, a() + v.fx * s * 2, 0.93, 1, 0.98, 0.7, 0.2, 0.5, { gr: 6 }); } }
        if (!bote && k > 3 && !v.aire) { const moja = agua - v.y > 0.05, [x, z] = e(-v.d.l * 0.42, a() * v.d.w); if (moja) efec.part(x, agua + 0.1, z, a() * 2, 2 + k * 0.1, a() * 2, 0.93, 1, 0.98, 0.75, 0.2, 0.6, { gr: 8 }); else if (k > 5) efec.polvo(x, v.y, z); }
        const mal = v.vida / v.d.vida; if (!v.ahogado && v.hunde === 0 && (v.fuego || v.roto || mal < 0.4) && !(v.roto && Math.random() < 0.6)) { const [x, z] = e(v.d.l * (bote ? -0.45 : 0.3), 0), g = v.fuego || v.roto || mal < 0.18 ? 0.22 : 0.6; efec.part(x, v.y + 0.9, z, a() * 0.6, 1.7, a() * 0.6, g, g, g, 0.5, 0.4, 1.5, { cre: 0.8 }); if (v.fuego) for (let i = 0; i < 3; i++) efec.part(x + a(), v.y + 0.8, z + a(), a(), 2 + Math.random() * 1.6, a(), 1, 0.45 + Math.random() * 0.35, 0.12, 0.95, 0.5, 0.45, { cre: -0.4 }); }
      }
    }
    for (const w of [this.r.catanga, this.r.chicharra, this.frente]) { w.instanceMatrix.needsUpdate = true; if (w.instanceColor) w.instanceColor.needsUpdate = true; }
  }
  quitar() { this.escena.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.mat.dispose(); this.quem.dispose(); for (const m of this.l) m.v.malla = null; }
}
// Pose sentada: el cuerpo sigue al vehículo y el torso gira hacia donde apunta.
const A = new THREE.Vector3();
export function sentar(f, a, t, apunta) {
  const v = a.en, m = v.malla, C = f.cuerpo; if (!m) return; f.raiz.position.copy(A.set(0, v.d.asiento[1], -v.d.asiento[0]).applyMatrix4(m.matrixWorld)); C.rotation.set(m.rotation.x, v.yaw, m.rotation.z); C.position.y = -0.6; f.torso.rotation.set(0, apunta ? angDiff(a.yaw, v.yaw) : 0, 0); f.cab.rotation.x = apunta ? a.pitch * 0.6 : 0;
  const moto = v.tipo === 'chicharra', g = moto ? 0.95 : 1.38; f.pI.position.y = f.pD.position.y = 0.82; f.pI.rotation.set(g, 0, moto ? -0.22 : -0.08); f.pD.rotation.set(g, 0, moto ? 0.22 : 0.08); f.globo.visible = false; f.arma.visible = apunta;
  if (apunta) { f.hom.rotation.set(a.pitch + (a.tRec > 0 ? -0.4 + Math.sin(t * 9) * 0.08 : 0), 0, 0); f.arma.position.set(0.17, -0.06, -0.46 + f.pat * 0.09); f.arma.rotation.set(0, 0, 0); f.bD.rotation.set(1.32, 0, -0.18); f.bI.rotation.set(1.42, 0, 0.62); }
  else if (v.tipo === 'chalana') { f.hom.rotation.set(0, 0, 0); f.bD.rotation.set(-0.95, 0, 0.2 + v.giro * 0.3); f.bI.rotation.set(0.75, 0, 0); }
  else { f.hom.rotation.set(0, 0, 0); f.bD.rotation.set(1.15 + v.giro * 0.18, 0, -0.12); f.bI.rotation.set(1.15 - v.giro * 0.18, 0, 0.12); }
}
