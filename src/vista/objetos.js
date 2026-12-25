// Modelos de armas, ítems, cajones y globos.
import * as THREE from 'three';
import { pintar, poner, plano, caja, cil, bola, cono, toro, juntar } from './malla.js';
const HI = 0x54606a, HO = 0x39434b, MA = 0x9a6b45, NA = 0xff6a2b, AM = 0xf2b632, BL = 0xf1ece0, BR = 0xb98a3a, TU = 0x2f8f8a, RO = 0xcf3a2b;
const zc = (r1, r2, h, n, c, x, y, z) => cil(r1, r2, h, n, c, x, y, z, Math.PI / 2);

// Las armas apuntan hacia -z y se agarran cerca del origen.
export const MODELOS = {
  remo: () => juntar([zc(0.03, 0.03, 1.5, 6, MA, 0, 0, -0.45), caja(0.2, 0.035, 0.5, RO, 0, 0, -1.3), caja(0.2, 0.04, 0.1, BL, 0, 0, -1.12), caja(0.16, 0.05, 0.05, MA, 0, 0, 0.3)]),
  grapa: () => juntar([caja(0.07, 0.07, 0.34, HI, 0, 0.05, -0.16), caja(0.06, 0.05, 0.36, TU, 0, 0.11, -0.13, -0.09), caja(0.06, 0.18, 0.08, TU, 0, -0.06, 0.02, 0.22), caja(0.08, 0.09, 0.05, HO, 0, 0.05, -0.34)]),
  clavadora: () => juntar([caja(0.1, 0.14, 0.42, AM, 0, 0.04, -0.14), caja(0.06, 0.2, 0.08, HO, 0, -0.1, 0.04, 0.2), poner(cil(0.13, 0.13, 0.08, 12, HI), 0, -0.1, -0.22, 0, 0, Math.PI / 2), zc(0.026, 0.026, 0.26, 7, HO, 0, 0.05, -0.46), caja(0.05, 0.05, 0.2, HO, 0, 0.13, -0.06), caja(0.07, 0.1, 0.16, AM, 0, 0.02, 0.16)]),
  salero: () => juntar([zc(0.1, 0.07, 0.62, 8, BL, 0, 0.05, -0.4), zc(0.115, 0.115, 0.07, 8, HI, 0, 0.05, -0.7), caja(0.08, 0.12, 0.36, MA, 0, 0, 0.1, 0.2), caja(0.09, 0.07, 0.2, MA, 0, -0.05, -0.36), toro(0.1, 0.018, 5, 10, RO, 0, 0.05, -0.2)]),
  remachadora: () => juntar([caja(0.09, 0.13, 0.52, TU, 0, 0.04, -0.12), zc(0.03, 0.036, 0.46, 7, HO, 0, 0.06, -0.58), zc(0.06, 0.06, 0.08, 8, BR, 0, 0.06, -0.78), caja(0.06, 0.24, 0.1, BR, 0, -0.13, -0.18, -0.2), caja(0.05, 0.17, 0.07, HO, 0, -0.09, 0.06, 0.25), caja(0.07, 0.13, 0.26, MA, 0, -0.01, 0.26), caja(0.03, 0.06, 0.18, HO, 0, 0.14, -0.1)]),
  telegrafo: () => juntar([caja(0.1, 0.1, 0.5, MA, 0, 0.03, -0.1), zc(0.022, 0.022, 0.7, 6, BR, -0.028, 0.06, -0.66), zc(0.022, 0.022, 0.7, 6, BR, 0.028, 0.06, -0.66), caja(0.13, 0.04, 0.16, BR, 0, 0.1, -0.12), bola(0.045, 0, HO, 0, 0.16, -0.06), caja(0.05, 0.17, 0.07, MA, 0, -0.09, 0.08, 0.25), caja(0.07, 0.13, 0.28, MA, 0, -0.02, 0.28), caja(0.08, 0.13, 0.12, HO, 0, -0.08, -0.22)]),
  arponera: () => juntar([caja(0.07, 0.1, 0.8, HI, 0, 0, -0.22), zc(0.017, 0.017, 1.15, 6, BL, 0, 0.08, -0.62), cono(0.05, 0.18, 4, RO, 0, 0.08, -1.24, -Math.PI / 2), zc(0.045, 0.045, 0.32, 8, HO, 0, 0.18, -0.12), caja(0.03, 0.07, 0.05, HO, 0, 0.12, -0.12), caja(0.05, 0.18, 0.07, NA, 0, -0.1, 0.06, 0.25), caja(0.07, 0.14, 0.24, NA, 0, -0.02, 0.28), poner(cil(0.1, 0.1, 0.07, 10, AM), 0.06, -0.06, -0.3, 0, 0, Math.PI / 2)]),
  rompeolas: () => juntar([zc(0.15, 0.12, 0.62, 10, 0x2a7fa0, 0, 0.06, -0.34), zc(0.18, 0.18, 0.08, 10, BR, 0, 0.06, -0.66), bola(0.17, 1, 0x7fe0dc, 0, 0.2, 0.02), caja(0.06, 0.18, 0.08, HO, 0, -0.1, 0.04, 0.2), caja(0.1, 0.12, 0.26, BR, 0, 0, 0.18), toro(0.14, 0.022, 5, 10, BL, 0, 0.06, -0.42)]),
  clavos: () => juntar([caja(0.34, 0.2, 0.26, HI, 0, 0.1, 0), caja(0.36, 0.05, 0.28, AM, 0, 0.2, 0), ...[-0.1, 0, 0.1].map(x => cil(0.014, 0.014, 0.2, 5, BL, x, 0.3, 0, 0, 0, x))]),
  sal: () => juntar([cil(0.16, 0.18, 0.34, 8, BL, 0, 0.17, 0), cil(0.1, 0.16, 0.08, 8, RO, 0, 0.38, 0), caja(0.2, 0.12, 0.02, TU, 0, 0.18, 0.17)]),
  remaches: () => juntar([caja(0.38, 0.2, 0.26, TU, 0, 0.1, 0), caja(0.4, 0.05, 0.28, HO, 0, 0.2, 0), ...[-0.11, 0, 0.11].map(x => cil(0.045, 0.028, 0.12, 7, BR, x, 0.27, 0))]),
  arpones: () => juntar([-0.1, 0, 0.1].flatMap(x => [cil(0.016, 0.016, 0.75, 5, BL, x, 0.4, 0), cono(0.05, 0.14, 4, RO, x, 0.82, 0)]).concat(caja(0.32, 0.12, 0.14, MA, 0, 0.2, 0))),
  olas: () => juntar([bola(0.17, 1, 0x7fe0dc, 0, 0.2, 0), bola(0.13, 1, 0x49b9c4, 0.22, 0.14, 0.08), cil(0.2, 0.2, 0.05, 10, BR, 0.05, 0.03, 0)]),
  mate: () => juntar([cil(0.11, 0.11, 0.46, 10, RO, -0.08, 0.23, 0), cil(0.08, 0.1, 0.1, 10, HO, -0.08, 0.5, 0), bola(0.13, 1, 0x8a5a34, 0.18, 0.13, 0.05), cil(0.09, 0.09, 0.04, 10, BL, 0.18, 0.22, 0.05), cil(0.012, 0.012, 0.26, 5, BL, 0.22, 0.33, 0.05, 0, 0, -0.35)]),
  botiquin: () => juntar([caja(0.5, 0.34, 0.24, BL, 0, 0.17, 0), caja(0.24, 0.08, 0.02, RO, 0, 0.18, 0.125), caja(0.08, 0.24, 0.02, RO, 0, 0.18, 0.125), caja(0.18, 0.05, 0.05, HO, 0, 0.38, 0)]),
  chaleco: () => juntar([-0.14, 0.14].flatMap(x => [caja(0.2, 0.42, 0.14, NA, x, 0.3, 0), caja(0.21, 0.05, 0.15, BL, x, 0.34, 0)]).concat(caja(0.44, 0.05, 0.16, HO, 0, 0.18, 0))),
  yelmo: () => juntar([bola(0.24, 1, BR, 0, 0.28, 0), cil(0.24, 0.28, 0.1, 10, BR, 0, 0.06, 0), poner(cil(0.13, 0.13, 0.06, 10, HO), 0, 0.28, 0.21, Math.PI / 2), poner(cil(0.095, 0.095, 0.07, 10, 0x9fe0dc), 0, 0.28, 0.22, Math.PI / 2)]),
  patas: () => juntar([-0.14, 0.14].flatMap(x => [caja(0.13, 0.08, 0.2, 0x3f8f58, x, 0.06, -0.12), poner(caja(0.24, 0.03, 0.34, 0x57b070), x, 0.05, 0.14, 0, x, 0)])),
  visor: () => juntar([zc(0.07, 0.05, 0.3, 9, BR, -0.08, 0.14, 0), zc(0.07, 0.05, 0.3, 9, BR, 0.08, 0.14, 0), caja(0.12, 0.05, 0.1, HO, 0, 0.15, 0)]),
  boya: () => juntar([bola(0.2, 1, RO, 0, 0.2, 0), cil(0.205, 0.205, 0.07, 12, BL, 0, 0.2, 0), cil(0.05, 0.07, 0.1, 6, HO, 0, 0.42, 0), toro(0.05, 0.015, 4, 8, HO, 0, 0.5, 0)]),
};
const COL = { arma: 0xffd23e, bala: 0xf1ece0, mate: 0x7ed08a, botiquin: 0x7ed08a, chaleco: 0x6ec6e8, yelmo: 0x6ec6e8, patas: 0x6ec6e8, visor: 0x6ec6e8, boya: 0xff6a2b };
export const cajonGeo = () => { const P = [caja(1.5, 1, 1.5, 0xd98a3a, 0, 0.5, 0)]; for (const s of [-1, 1]) { P.push(caja(1.56, 0.14, 1.56, 0x7b4a2a, 0, 0.5 + s * 0.43, 0), caja(0.14, 1, 1.56, 0x7b4a2a, s * 0.7, 0.5, 0), caja(1.56, 1, 0.14, 0x7b4a2a, 0, 0.5, s * 0.7)); } P.push(toro(0.42, 0.13, 7, 14, NA, 0, 0.5, 0.82), toro(0.42, 0.13, 7, 14, NA, 0, 0.5, -0.82), caja(0.16, 0.3, 0.3, BL, 0, 0.92, 0.82)); return juntar(P); };
export const globoGeo = (c = NA) => { const P = [poner(bola(1.5, 2, c), 0, 0, 0, 0, 0, 0, 1, 1.12, 1), cono(0.3, 0.4, 8, c, 0, -1.72, 0)]; for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; P.push(caja(0.025, 1.5, 0.025, 0xf1ece0, Math.cos(a) * 0.13, -2.55, Math.sin(a) * 0.13, Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1)); } return juntar(P); };

export class Botin3D {
  constructor(escena) {
    this.g = new THREE.Group(); escena.add(this.g); this.escena = escena; this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x332a20 }); this.t = {}; this.o = new THREE.Object3D(); for (const k in MODELOS) if (k !== 'remo') { const m = new THREE.InstancedMesh(MODELOS[k](), this.mat, 160); m.count = 0; m.frustumCulled = false; m.castShadow = true; this.g.add(m); this.t[k] = m; }
    const aro = new THREE.RingGeometry(0.42, 0.56, 20).rotateX(-Math.PI / 2); this.aro = new THREE.InstancedMesh(aro, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, depthWrite: false }), 700); this.aro.frustumCulled = false; this.aro.renderOrder = 3; this.g.add(this.aro); this.c = new THREE.Color();
  }
  paso(P, t, cam) {
    for (const k in this.t) this.t[k].count = 0; let n = 0; const o = this.o; for (const b of P.botin) {
      const k = b.k === 'arma' || b.k === 'bala' ? b.id : b.k, m = this.t[k], dx = b.x - cam.x, dz = b.z - cam.z; if (!m || m.count >= 160 || dx * dx + dz * dz > 8100) continue; const y = P.altura(b), arma = b.k === 'arma';
      o.position.set(b.x, y + (arma ? 0.55 : 0.18) + Math.sin(t * 2 + b.i) * 0.06, b.z); o.rotation.set(arma ? 0.2 : 0, t * 0.9 + b.i, 0); o.scale.setScalar(arma ? 1.25 : 1.15); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix);
      if (n < 700) { o.position.set(b.x, y + 0.06, b.z); o.rotation.set(0, 0, 0); o.scale.setScalar(arma ? 1.25 : 0.85); o.updateMatrix(); this.aro.setMatrixAt(n, o.matrix); this.aro.setColorAt(n++, this.c.set(COL[b.k])); }
    } for (const k in this.t) this.t[k].instanceMatrix.needsUpdate = true; this.aro.count = n; this.aro.instanceMatrix.needsUpdate = true; if (this.aro.instanceColor) this.aro.instanceColor.needsUpdate = true;
  }
  quitar() { this.escena.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.mat.dispose(); this.aro.material.dispose(); }
}
void pintar; void plano;
