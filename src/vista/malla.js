// Ayudas para armar mallas de baja poligonización con color por vértice y juntarlas en una sola.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3();

export function pintar(g, color, variar = 0) {
  if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(color); const r = C.r, gg = C.g, b = C.b;
  for (let i = 0; i < n; i += 3) { const v = 1 + (variar ? (Math.sin(i * 12.9898 + r * 78.2) * 43758.5453 % 1) * variar : 0); for (let j = 0; j < 3; j++) { a[(i + j) * 3] = r * v; a[(i + j) * 3 + 1] = gg * v; a[(i + j) * 3 + 2] = b * v; } }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function poner(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); g.applyMatrix4(M); return g; }
export const plano = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
export const caja = (w, h, d, c, ...p) => poner(pintar(new THREE.BoxGeometry(w, h, d), c), ...p);
export const cil = (r1, r2, h, n, c, ...p) => poner(pintar(plano(new THREE.CylinderGeometry(r1, r2, h, n)), c), ...p);
export const bola = (r, det, c, ...p) => poner(pintar(plano(new THREE.IcosahedronGeometry(r, det)), c), ...p);
export const cono = (r, h, n, c, ...p) => poner(pintar(plano(new THREE.ConeGeometry(r, h, n)), c), ...p);
export const toro = (r, t, n, m, c, ...p) => poner(pintar(plano(new THREE.TorusGeometry(r, t, n, m)), c), ...p);
export const juntar = l => mergeGeometries(l, false);
export function deformar(g, f) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
