// Dibujo de la isla: relieve pintado, edificios, vegetación y formas especiales.
import * as THREE from 'three';
import { clamp, lerp, smooth, fbm, noise2, hyp, makeRng } from '../juego/util.js';
import { HALF, CELL, N } from '../juego/terreno.js';
import { pintar, poner, plano, caja, cil, bola, cono, toro, juntar, deformar } from './malla.js';

const PX = 1024, mezcla = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const ARENA = [214, 192, 148], PASTO = [196, 164, 82], VERDE = [134, 148, 78], SECO = [214, 182, 104], ROCA = [122, 112, 120], ROCA2 = [150, 138, 138], TIERRA = [158, 122, 88], FONDO = [92, 128, 116], CIMA = [226, 216, 198];

// Pinta el suelo en un lienzo. El mismo lienzo se usa en el mapa.
export function pintarSuelo(isla) {
  const cv = document.createElement('canvas'); cv.width = cv.height = PX; const g = cv.getContext('2d'), im = g.createImageData(PX, PX), d = im.data, T = isla.terreno, m = HALF * 2 / PX, Q = 256, pend = new Float32Array(Q * Q), sen = new Float32Array(Q * Q);
  for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const x = (i + 0.5) * HALF * 2 / Q - HALF, z = (j + 0.5) * HALF * 2 / Q - HALF; pend[j * Q + i] = T.pend(x, z); sen[j * Q + i] = isla.aSenda(x, z); }
  const leer = (A, x, y) => { const fx = clamp(x * Q / PX - 0.5, 0, Q - 1.01), fy = clamp(y * Q / PX - 0.5, 0, Q - 1.01), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j; return lerp(lerp(A[j * Q + i], A[j * Q + i + 1], u), lerp(A[j * Q + Q + i], A[j * Q + Q + i + 1], u), v); };
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const wx = (x + 0.5) * m - HALF, wz = (y + 0.5) * m - HALF, h = T.at(wx, wz), o = (y * PX + x) * 4; let c;
    if (h < -2) c = FONDO; else {
      const n = noise2(wx * 0.055, wz * 0.055), f = noise2(wx * 0.7, wz * 0.7), p = leer(pend, x, y) + (f - 0.5) * 0.22, s = leer(sen, x, y) + (noise2(wx * 0.25, wz * 0.25) - 0.5) * 3;
      c = mezcla(PASTO, VERDE, smooth(0.42, 0.72, n)); c = mezcla(c, SECO, smooth(0.55, 0.9, noise2(wx * 0.13 + 9, wz * 0.13)) * 0.7); c = mezcla(c, CIMA, smooth(26, 40, h + n * 8) * 0.55); c = mezcla(c, TIERRA, smooth(2.6, 1.1, s) * 0.85); c = mezcla(ARENA, c, smooth(1.2, 2.8, h + (f - 0.5) * 0.9)); c = mezcla(c, mezcla(ROCA, ROCA2, f), smooth(0.72, 0.98, p)); if (h < 0) c = mezcla(ARENA, FONDO, smooth(0, -2, h)); const v = 0.93 + f * 0.13; c = [c[0] * v, c[1] * v, c[2] * v];
    } d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); g.fillStyle = 'rgba(150,118,88,.42)'; for (const c of isla.cajas) if (c.muro && c.y0 - T.at(c.x0, c.z0) < 1) { g.beginPath(); g.ellipse(((c.x0 + c.x1) / 2 + HALF) / m, ((c.z0 + c.z1) / 2 + HALF) / m, (c.x1 - c.x0) / 2 / m + 3, (c.z1 - c.z0) / 2 / m + 3, 0, 0, 7); g.fill(); }
  return cv;
}

export class Isla3D {
  constructor(escena, isla, calidad, aniso) {
    this.g = new THREE.Group(); this.escena = escena; this.isla = isla; this.u = { niv: { value: 0 }, t: { value: 0 } }; this.gira = []; escena.add(this.g);
    this.lienzo = pintarSuelo(isla); this.suelo(aniso); this.edificios(); this.formas(); this.verde(); this.densidad(calidad);
  }
  mojar(mat, copa = false) { // todo lo que queda apenas por encima del agua se ve mojado
    mat.onBeforeCompile = s => { s.uniforms.uNiv = this.u.niv; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAl;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix*q;\n#endif\n vAl = (modelMatrix*q).y; }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAl; uniform float uNiv;').replace('#include <color_fragment>', '#include <color_fragment>\n float moj = smoothstep(uNiv+.75, uNiv+.1, vAl); diffuseColor.rgb *= 1.-moj*.42; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05,.2,.22), smoothstep(uNiv, uNiv-7., vAl)*.7);');
      if (copa) { // las hojas que quedan pegadas a la cámara se deshacen en puntos; el tronco sigue entero
        s.vertexShader = s.vertexShader.replace('varying float vAl;', 'varying float vAl; varying float vCo; varying vec3 vPw;').replace('vAl = (modelMatrix*q).y;', 'vPw = (modelMatrix*q).xyz; vAl = vPw.y; vCo = position.y;');
        s.fragmentShader = s.fragmentShader.replace('varying float vAl;', 'varying float vAl; varying float vCo; varying vec3 vPw;').replace('#include <color_fragment>', '#include <color_fragment>\n if (vCo > 2.9) { float dc = smoothstep(1.8, 4.2, distance(vPw, cameraPosition)); if (dc < fract(52.9829189*fract(dot(floor(gl_FragCoord.xy), vec2(.06711056,.00583715))))) discard; }');
      } }; mat.customProgramCacheKey = () => (copa ? 'copa' : 'mojado'); return mat;
  }
  suelo(aniso) {
    const T = this.isla.terreno, pos = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2), id = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const o = i * N + j; pos[o * 3] = i * CELL - HALF; pos[o * 3 + 1] = T.h[o]; pos[o * 3 + 2] = j * CELL - HALF; uv[o * 2] = i / (N - 1); uv[o * 2 + 1] = 1 - j / (N - 1); if (i < N - 1 && j < N - 1) { const a = o, b = o + 1, c = o + N + 1, d = o + N; id.push(a, b, d, b, c, d); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); const tx = new THREE.CanvasTexture(this.lienzo); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = aniso;
    const m = new THREE.Mesh(g, this.mojar(new THREE.MeshLambertMaterial({ map: tx, flatShading: true }))); m.receiveShadow = true; m.castShadow = true; this.g.add(m); this.tx = tx;
  }
  edificios() {
    const lotes = new Map(), T = this.isla.terreno; for (const c of this.isla.cajas) {
      if (c.ver === false) continue; const w = c.x1 - c.x0, h = c.y1 - c.y0, d = c.z1 - c.z0, x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2, z = (c.z0 + c.z1) / 2, k = Math.floor((x + 200) / 66) * 10 + Math.floor((z + 200) / 66), L = lotes.get(k) || []; lotes.set(k, L); void T;
      const col = new THREE.Color(c.c), g = caja(w, h, d, col, x, y, z); if (c.piedra) { poner(g, -x, -y, -z); poner(g, 0, 0, 0, 0, Math.sin(x * 9) * 0.12, Math.sin(z * 7) * 0.05); poner(g, x, y, z); } L.push(g);
      const osc = '#' + col.clone().multiplyScalar(0.78).getHexString(), clr = '#' + col.clone().lerp(new THREE.Color(0xffffff), 0.16).getHexString();
      if (c.muro && h > 0.6) { const largoX = w > d, L0 = largoX ? w : d, n = Math.floor(L0 / 0.62); for (let i = 1; i < n; i++) { const p = -L0 / 2 + i * L0 / n; L.push(largoX ? caja(0.05, h, d + 0.05, osc, x + p, y, z) : caja(w + 0.05, h, 0.05, osc, x, y, z + p)); } } // chapa acanalada
      if (c.chapa) { const lx = w > d, L0 = lx ? w : d, n = Math.floor(L0 / 0.42); for (let i = 0; i < n; i++) { const p = -L0 / 2 + (i + 0.5) * L0 / n; L.push(lx ? caja(0.16, h * 0.9, d + 0.1, osc, x + p, y, z) : caja(w + 0.1, h * 0.9, 0.16, osc, x, y, z + p)); } }
      if (c.cajon) { for (const s of [-1, 1]) { L.push(caja(w + 0.05, 0.1, d + 0.05, clr, x, y + s * (h / 2 - 0.05), z)); L.push(caja(0.1, h, d + 0.05, clr, x + s * (w / 2 - 0.05), y, z)); L.push(caja(w + 0.05, h, 0.1, clr, x, y, z + s * (d / 2 - 0.05))); } }
      if (c.fardo) for (const s of [-0.28, 0.28]) L.push(caja(0.05, h + 0.03, d + 0.03, 0x8a4b36, x + s * w, y, z));
    }
    const mat = this.mojar(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); this.mat = mat; for (const L of lotes.values()) { const m = new THREE.Mesh(juntar(L), mat); L.forEach(g => g.dispose()); m.castShadow = m.receiveShadow = true; this.g.add(m); }
  }
  formas() {
    const L = [], brillo = []; for (const f of this.isla.formas) {
      const { x, y, z, c } = f, ry = -f.giro * Math.PI / 2, add = g => L.push(poner(g, x, y, z, 0, ry, 0));
      if (f.t === 'cil') add(cil(f.r2, f.r, f.h, f.n, c, 0, f.h / 2, 0));
      else if (f.t === 'cono') add(cono(f.r, f.h, 14, c, 0, f.h / 2, 0)); else if (f.t === 'piramide') add(poner(cono(f.r, f.h, 4, c, 0, f.h / 2, 0), 0, 0, 0, 0, Math.PI / 4, 0));
      else if (f.t === 'aguas') { const lx = f.eje === 'x', a = lx ? f.w : f.d, b = lx ? f.d : f.w, s = new THREE.Shape(); s.moveTo(-b / 2, 0); s.lineTo(b / 2, 0); s.lineTo(0, f.h); s.lineTo(-b / 2, 0); const g = pintar(new THREE.ExtrudeGeometry(s, { depth: a, bevelEnabled: false }), c); poner(g, 0, 0, -a / 2); const col = new THREE.Color(c).multiplyScalar(0.8), P = [g], an = Math.atan2(f.h, b / 2), la = Math.hypot(f.h, b / 2), n = Math.floor(a / 0.7); for (let i = 0; i <= n; i++) for (const q of [-1, 1]) P.push(caja(la, 0.06, 0.07, col, q * b / 4, f.h / 2 + 0.02, -a / 2 + i * a / n, 0, 0, -q * an)); P.push(caja(0.3, 0.14, a + 0.1, col, 0, f.h, 0)); const j = juntar(P); if (lx) poner(j, 0, 0, 0, 0, Math.PI / 2, 0); add(j); }
      else if (f.t === 'rueda') add(cil(f.r, f.r, 0.3, 12, c, 0, 0, 0, Math.PI / 2, 0, 0));
      else if (f.t === 'ancla') { add(caja(0.3, 3, 0.3, c, 0, 1.6, 0, 0, 0, 0.18)); add(poner(toro(0.42, 0.11, 6, 10, c), -0.3, 3.4, 0)); add(caja(1.7, 0.24, 0.24, c, -0.2, 2.6, 0, 0, 0, 0.18)); add(poner(pintar(plano(new THREE.TorusGeometry(1.3, 0.17, 6, 12, Math.PI)), c), 0.28, 1.4, 0, 0, 0, Math.PI + 0.18)); }
      else if (f.t === 'farol') { add(cil(f.r * 0.95, f.r * 0.95, f.h, 8, 0x9fc3c4, 0, f.h / 2, 0)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; add(caja(0.12, f.h, 0.12, 0x54606a, Math.cos(a) * f.r, f.h / 2, Math.sin(a) * f.r)); } this.haz(x, y + f.h / 2, z); }
      else if (f.t === 'cupula') { add(pintar(plano(new THREE.SphereGeometry(f.r, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2)), c)); add(caja(1.7, 0.12, f.r * 0.98, 0x35505a, 0, f.r * 0.76, f.r * 0.52, 0.76, 0, 0)); }
      else if (f.t === 'telescopio') { add(poner(cil(0.55, 0.75, 7, 10, c), 0, 3.1, 3.4, 0.85, 0, 0)); add(poner(cil(0.72, 0.72, 0.5, 10, 0xe2a93b), 0, 5.3, 5.9, 0.85, 0, 0)); }
      else if (f.t === 'mastil') { const r = 0.75, n = Math.round(f.h / 1.8); for (let i = 0; i < n; i++) { const k = 1 - i / n * 0.72, k2 = 1 - (i + 1) / n * 0.72, y0 = i * 1.8, col = Math.floor(i / 2) % 2 ? f.c2 : c; for (let s = 0; s < 3; s++) { const a = s * 2.094, b = a + 2.094; const A = new THREE.Vector3(Math.cos(a) * r * k, y0, Math.sin(a) * r * k), B = new THREE.Vector3(Math.cos(a) * r * k2, y0 + 1.8, Math.sin(a) * r * k2), D = new THREE.Vector3(Math.cos(b) * r * k2, y0 + 1.8, Math.sin(b) * r * k2); add(this.barra(A, B, 0.1, col)); add(this.barra(A, D, 0.05, col)); } } if (f.h > 10 && c !== 0x54606a) { add(cil(0.04, 0.04, 3, 5, 0x54606a, 0, f.h + 1.4, 0)); brillo.push([x, y + f.h + 3, z]); } }
      else if (f.t === 'plato') { const g = poner(pintar(plano(new THREE.SphereGeometry(f.r * 1.3, 14, 4, 0, Math.PI * 2, 0, 0.88)), c), 0, -f.r * 1.3, 0, Math.PI, 0, 0); add(poner(g, 0, 0.5, 0, 0.7, 0, 0)); add(poner(cono(0.12, 2.1, 5, 0x54606a), 0, 1.5, 0.9, 0.7, 0, 0)); }
      else if (f.t === 'proa') { const s = new THREE.Shape(); s.moveTo(-0.1, 0); s.lineTo(0.2, 0); s.lineTo(3.6, f.h); s.lineTo(-0.1, f.h); s.lineTo(-0.1, 0); add(poner(pintar(new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false }), c), 0, 0, -0.35)); add(caja(4, 0.16, 0.22, 0x7b5236, 3.2, f.h + 0.5, 0, 0, 0, 0.28)); }
      else if (f.t === 'boya') { const r = f.r; add(cil(r, r * 0.72, r * 0.9, 12, c, 0, r * 0.45, 0)); add(cil(r * 0.99, r * 0.99, r * 0.26, 12, 0xf1ece0, 0, r * 1.02, 0)); add(cil(r * 0.3, r * 0.92, r * 1.05, 8, c, 0, r * 1.62, 0)); add(toro(r * 0.2, r * 0.06, 5, 8, 0x54606a, 0, r * 2.3, 0)); }
      else if (f.t === 'aspas') { const P = []; for (let i = 0; i < 8; i++) P.push(poner(caja(0.42, f.r * 0.8, 0.05, i % 2 ? c : 0xcf3a2b, 0, f.r * 0.6, 0, 0, 0.45, 0), 0, 0, 0, 0, 0, i * Math.PI / 4)); const m = new THREE.Mesh(juntar(P), this.mat); m.position.set(x, y, z); m.castShadow = true; this.g.add(m); this.gira.push(m); }
    }
    const m = new THREE.Mesh(juntar(L), this.mat); m.castShadow = m.receiveShadow = true; this.g.add(m);
    this.luces = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(brillo.flat(), 3)), new THREE.PointsMaterial({ color: 0xff4030, size: 1.5, transparent: true, depthWrite: false, map: punto() })); this.g.add(this.luces);
  }
  barra(a, b, r, c) { const d = b.clone().sub(a), l = d.length(), g = pintar(new THREE.BoxGeometry(r, l, r), c); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; }
  haz(x, y, z) { const g = new THREE.CylinderGeometry(0.7, 9, 85, 14, 1, true); g.translate(0, -42.5, 0); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: (this.kHaz = { value: 0.2 }) }, vertexShader: 'varying float l; void main(){ l = abs(position.x)/85.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float k; varying float l; void main(){ gl_FragColor = vec4(1.,.9,.66, k*pow(1.-l,1.7)); }' })); m.position.set(x, y, z); this.g.add(m); this.hazM = m; }
  instancias(g, lista, f, sombra = true, mat = this.mat) { const m = new THREE.InstancedMesh(g, mat, Math.max(1, lista.length)), o = new THREE.Object3D(); m.count = lista.length; lista.forEach((q, i) => { o.rotation.set(0, 0, 0); f(o, q, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = sombra; m.receiveShadow = true; m.computeBoundingSphere(); this.g.add(m); return m; }
  // Pasto según la calidad: se arma siempre completo y se dibuja la parte que toca.
  densidad(calidad) { const k = { alta: 1, media: 0.47, baja: 0.15 }[calidad] ?? 0.47; for (const m of this.pasto) m.count = Math.round(m.total * k); }
  verde() {
    const { arboles, rocas, matas, terreno: T } = this.isla, R = makeRng(77), copa = this.mojar(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), true);
    // Árboles bandera: el viento del oeste les peinó la copa hacia un solo lado.
    const V = [0, 1, 2].map(v => { const P = [], r = makeRng(v * 31 + 5), inc = 0.26 + v * 0.08; for (let i = 0; i < 4; i++) P.push(cil(0.2 - i * 0.035, 0.26 - i * 0.035, 1.35, 6, 0x6b4c3a, i * i * inc * 0.3 + 0.05, 0.55 + i * 1.15, 0, 0, 0, -inc * i * 0.42)); const cols = [0x5f7a3c, 0x71893f, 0x4f6d42, 0x8a9444]; for (let i = 0; i < 6 + v; i++) { const t = i / (5 + v), s = lerp(1.35, 0.62, t) * r.range(0.9, 1.15); P.push(bola(1, 0, cols[(i + v) % 4], 0.5 + t * 3.7, 3.7 + r.range(-0.25, 0.5) + t * 0.75, r.range(-0.55, 0.55), r() * 3, r() * 3, 0, s * 1.2, s * 0.62, s * 0.95)); } return juntar(P); });
    V.forEach((g, v) => this.instancias(g, arboles.filter(a => a.v === v), (o, a) => { o.position.set(a.x, a.y - 0.15, a.z); o.rotation.y = a.g; o.scale.setScalar(a.s); }, true, copa));
    [0, 1, 2].forEach(v => { const r = makeRng(v + 90), g = pintar(deformar(new THREE.IcosahedronGeometry(1, 1), p => { const k = 0.8 + noise2(p.x * 1.7 + v * 5 + 9, p.z * 1.7 + p.y * 2.1 + 9) * 0.42; p.multiplyScalar(k); if (p.y < -0.5) p.y = -0.5; }), [0x8b8590, 0x7b7480, 0x9a9294][v], 0.08); void r; plano(g); this.instancias(g, rocas.filter(q => q.v === v), (o, q) => { o.position.set(q.x, q.y + q.al * 0.12, q.z); o.rotation.y = q.g; o.scale.set(q.r, q.al, q.r); }); });
    const mt = juntar([bola(0.55, 0, 0x5d6b3a, 0, 0.35, 0, 0, 0, 0, 1, 0.8, 1), bola(0.42, 0, 0x6f7a3e, 0.45, 0.28, 0.2, 1, 0, 0, 1, 0.8, 1), bola(0.4, 0, 0x4f5e38, -0.35, 0.26, 0.3, 0, 1, 0, 1, 0.8, 1)]), fl = []; for (let i = 0; i < 12; i++) fl.push(bola(0.07, 0, i % 3 ? 0xf0b429 : 0x5b4a8a, Math.cos(i * 2.4) * (0.3 + (i % 4) * 0.12), 0.62 + (i % 3) * 0.08 - (i % 4) * 0.06, Math.sin(i * 2.4) * (0.3 + (i % 4) * 0.12))); const pm = (o, q) => { o.position.set(q.x, q.y - 0.05, q.z); o.rotation.y = q.g; o.scale.setScalar(q.s); }; this.instancias(mt, matas.filter(q => !q.flor), pm); this.instancias(juntar([mt.clone(), ...fl]), matas.filter(q => q.flor), pm);
    // Coirones: matas de pasto duro que se mueven con el viento
    const pisos = this.isla.pisosMapa, techado = (x, z) => pisos.some(o => x > o.x0 - 0.4 && x < o.x1 + 0.4 && z > o.z0 - 0.4 && z < o.z1 + 0.4);
    const n = 15000, L = []; for (let i = 0; i < n * 3 && L.length < n; i++) { const x = R.range(-172, 172), z = R.range(-172, 172), h = T.at(x, z); if (h < 1.9 || T.pend(x, z) > 0.8 || noise2(x * 0.06 + 2, z * 0.06) < 0.36 || this.isla.aSenda(x, z) < 2 || techado(x, z)) continue; L.push({ x, z, y: h, g: R() * 6.28, s: R.range(0.65, 1.35), c: R() }); }
    const hojas = []; for (let i = 0; i < 6; i++) { const a = i * 1.05, g = new THREE.BufferGeometry(), dx = Math.cos(a), dz = Math.sin(a), w = 0.055; g.setAttribute('position', new THREE.Float32BufferAttribute([-dz * w + dx * 0.04, 0, dx * w + dz * 0.04, dz * w + dx * 0.04, 0, -dx * w + dz * 0.04, dx * 0.3, 0.52 + (i % 3) * 0.12, dz * 0.3], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([0.5, 0.38, 0.16, 0.5, 0.38, 0.16, 0.92, 0.75, 0.36], 3)); hojas.push(g); }
    const pm2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); pm2.onBeforeCompile = s => { s.uniforms.uT = this.u.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wi = instanceMatrix*vec4(0.,0.,0.,1.); transformed *= smoothstep(1.6, 4., distance(wi.xyz, cameraPosition)); transformed.x += transformed.y*transformed.y*(.35+.3*sin(uT*2.1+wi.x*.35+wi.z*.21)); '); };
    const gp = juntar(hojas), cc = new THREE.Color(), zonas = new Map(); for (const q of L) { const k = Math.floor((q.x + 200) / 50) * 10 + Math.floor((q.z + 200) / 50); (zonas.get(k) || zonas.set(k, []).get(k)).push(q); } this.pasto = [];
    for (const Z of zonas.values()) { const m = this.instancias(gp, Z, (o, q, i, im) => { o.position.set(q.x, q.y - 0.04, q.z); o.rotation.y = q.g; o.scale.setScalar(q.s); im.setColorAt(i, cc.setHSL(0.11 + q.c * 0.045, 0.5, 0.62 + q.c * 0.2)); }, false, pm2); m.total = Z.length; this.pasto.push(m); }
  }
  paso(t, nivel, cam) { this.u.niv.value = nivel; this.u.t.value = t; for (const m of this.gira) m.rotation.z = t * 1.6; if (this.hazM) { this.hazM.rotation.y = t * 0.55; } this.luces.material.opacity = 0.35 + 0.65 * (Math.sin(t * 2.6) > 0.2 ? 1 : 0); for (const m of this.pasto) m.visible = hyp(m.boundingSphere.center.x - cam.x, m.boundingSphere.center.z - cam.z) < 105; }
  quitar() { this.escena.remove(this.g); const M = new Set(); this.g.traverse(o => { o.geometry?.dispose(); if (o.material) M.add(o.material); if (o.isInstancedMesh) o.dispose(); }); M.forEach(m => m.dispose()); this.tx.dispose(); }
}
let _p; export function punto() { if (_p) return _p; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.4, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (_p = new THREE.CanvasTexture(c)); }
