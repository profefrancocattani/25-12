// Lo que deja cada uno al pasar: huellas de bota, marcas de ruedas, agujeros de bala, tizne de explosiones y vainas en el piso.
import * as THREE from 'three';
import { hyp } from '../juego/util.js';
import { cil, juntar } from './malla.js';

const CUPO = { alta: 640, media: 360, baja: 130 }, N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4(), P0 = new THREE.Vector3(), O = new THREE.Object3D(), NV = 56;
export const MARCA = { bota: 0, rueda: 1, tiro: 2, tierra: 3, tizne: 4 };

export class Marcas {
  constructor(escena, P, calidad) {
    this.escena = escena; this.P = P; /* en las batallas grandes hay más lugar, y las huellas no borran los agujeros de bala */ this.k = P.gente.length > 40 ? 3 : 1; this.n = [0, 0]; this.tope = (CUPO[calidad] || 360) * this.k; this.rod = new Map(); this.cerca = 34; const g = new THREE.PlaneGeometry(1, 1), max = CUPO.alta * this.k; this.d = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.d.setUsage(THREE.DynamicDrawUsage); g.setAttribute('d', this.d);
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { t: { value: 0 }, niv: { value: 0 }, nie: { value: 0 } },
      vertexShader: 'attribute vec4 d; varying vec2 u; varying vec4 e; varying vec3 w; void main(){ u=uv-.5; e=d; vec4 p=instanceMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `uniform float t, niv, nie; varying vec2 u; varying vec4 e; varying vec3 w;
        float az(vec2 p){ return fract(sin(dot(floor(p),vec2(12.99,78.23))+e.w*43.)*43758.5); }
        void main(){ float k=e.x, a=0., ed=(t-e.y)/e.z; vec3 c=vec3(.040,.022,.013);
          if(k<.5){ vec2 q=u; q.x*=2.6; q.x+=q.y*.12; float p=length((q-vec2(0.,.14))/vec2(.46,.32)), l=length((q-vec2(0.,-.32))/vec2(.34,.16)); a=max(smoothstep(1.,.86,p),smoothstep(1.,.8,l)); a*=.62+.38*step(.42,fract(u.y*13.)); a*=.74; }
          else if(k<1.5){ float x=abs(u.x)*2.; a=smoothstep(1.,.82,x)*(.5+.5*step(.45,fract(u.y*5.+x*.9)))*.58*smoothstep(.5,.42,abs(u.y)); }
          else if(k<2.5){ float r=length(u)*2., s=atan(u.y,u.x), f=.62+.20*sin(s*5.+e.w*40.)+.12*sin(s*11.+e.w*90.); c=mix(vec3(.02),vec3(.80,.74,.64),smoothstep(.26,.40,r)); a=r<.36?.95:smoothstep(f,f-.12,r)*.62; }
          else if(k<3.5){ float r=length(u)*2.; a=smoothstep(1.,.2,r)*.6; }
          else { float r=length(u)*2., s=atan(u.y,u.x), f=.74+.13*sin(s*4.+e.w*20.)+.10*sin(s*9.+e.w*70.); a=smoothstep(f,f*.25,r)*.72; c=vec3(.05,.045,.045); }
          if(nie>.5&&k<1.5){ c=vec3(.16,.20,.34); a*=1.15; }
          float ds=distance(w,cameraPosition); a*=smoothstep(1.,.6,ed)*smoothstep(k>3.5?90.:42.,k>3.5?60.:24.,ds)*smoothstep(niv+.02,niv+.14,w.y); if(a<.01) discard; gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}` }), max);
    this.m.count = 0; this.m.frustumCulled = false; this.m.renderOrder = 1; escena.add(this.m); this.lleno = 0;
    // Vainas: caen, rebotan y quedan un rato
    this.vG = juntar([cil(0.011, 0.011, 0.05, 6, 0xe0b04a, 0, 0, 0, Math.PI / 2, 0, 0), cil(0.013, 0.013, 0.007, 6, 0xb98a2c, 0, 0, 0.026, Math.PI / 2, 0, 0)]); this.vM = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1c06 }); this.v = new THREE.InstancedMesh(this.vG, this.vM, NV); this.v.count = 0; this.v.frustumCulled = false; escena.add(this.v); this.l = [];
  }
  calidad(q) { this.tope = (CUPO[q] || 360) * this.k; this.n = [0, 0]; this.lleno = this.m.count = 0; this.m.instanceMatrix.array.fill(0); }
  normal(x, z) { const T = this.P.terreno; return N.set(T.at(x - 0.25, z) - T.at(x + 0.25, z), 0.5, T.at(x, z - 0.25) - T.at(x, z + 0.25)).normalize(); }
  // Pega una marca en (x, y, z) mirando hacia n, con el eje largo hacia (fx, fz).
  pega(k, x, y, z, n, fx, fy, fz, an, la, vida, alza = 0.012) {
    const g = this.k > 1 && k > MARCA.rueda ? 1 : 0, L = this.k > 1 ? this.tope >> 1 : this.tope, i = g * L + this.n[g]; this.n[g] = (this.n[g] + 1) % L; this.lleno = Math.max(this.lleno, i + 1); B.set(fx, fy, fz).addScaledVector(n, -(fx * n.x + fy * n.y + fz * n.z)); if (B.lengthSq() < 1e-5) B.set(n.y, n.z, n.x).addScaledVector(n, -(n.y * n.x + n.z * n.y + n.x * n.z)); B.normalize(); A.crossVectors(B, n); M.makeBasis(A.multiplyScalar(an), B.multiplyScalar(la), P0.copy(n)); M.setPosition(x + n.x * alza, y + n.y * alza, z + n.z * alza); this.m.setMatrixAt(i, M); this.d.setXYZW(i, k, this.t || 0, vida, Math.random()); this.m.count = this.lleno; this.m.instanceMatrix.needsUpdate = true; this.d.needsUpdate = true;
  }
  huella(a, p, cam) { // solo sobre el suelo: en pisos de madera o chapa no queda marca
    const T = this.P.terreno; if (hyp(p.x - cam.x, p.z - cam.z) > this.cerca || a.en || a.cayendo) return; const h = T.at(p.x, p.z); if (Math.abs(p.y - h) > 0.09 || h < this.P.marea.nivel + 0.1) return; this.pega(MARCA.bota, p.x, h, p.z, this.normal(p.x, p.z), -Math.sin(p.g), 0, -Math.cos(p.g), 0.32, 0.42, (a.yo ? 34 : 24) * (this.nieve ? 1.8 : 1), 0.02);
  }
  ruedas(cam) {
    const T = this.P.terreno; for (const v of this.P.garage.l) { if (v.tipo === 'chalana' || Math.abs(v.v) < 1.5 || hyp(v.x - cam.x, v.z - cam.z) > 48) { this.rod.delete(v); continue; } const q = this.rod.get(v); if (!q) { this.rod.set(v, { x: v.x, z: v.z }); continue; } const dx = v.x - q.x, dz = v.z - q.z, L = hyp(dx, dz); if (L < 0.75) continue; q.x = v.x; q.z = v.z; if (L > 4 || v.aire && v.y - T.at(v.x, v.z) > 0.25) continue; const auto = v.tipo === 'catanga'; for (const s of auto ? [-0.78, 0.78] : [0]) { const x = v.x - v.fx * v.d.l * 0.3 - v.fz * s - dx / 2, z = v.z - v.fz * v.d.l * 0.3 + v.fx * s - dz / 2, h = T.at(x, z); if (Math.abs(v.y - h) > 0.4 || h < this.P.marea.nivel + 0.1) continue; this.pega(MARCA.rueda, x, h, z, this.normal(x, z), dx, 0, dz, auto ? 0.3 : 0.17, L * 1.12, 26, 0.022); } }
  }
  impacto(e, mat, cam) { if (!e.n || e.hueco || mat === 'agua' || e.que === 'gente' || e.que === 'chapa' || hyp(e.x - cam.x, e.z - cam.z) > 46) return; N.set(...e.n); if (N.lengthSq() < 0.5) return; N.normalize(); const s = e.que === 'suelo', r = s ? 0.2 : mat === 'piedra' ? 0.14 : 0.12; this.pega(s ? MARCA.tierra : MARCA.tiro, e.x, e.y, e.z, N, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, r, r, 45, 0.008); }
  tizne(x, y, z, r) { const h = this.P.terreno.at(x, z); if (h < this.P.marea.nivel || y - h > 2.5) return; this.pega(MARCA.tizne, x, h, z, this.normal(x, z), Math.random() - 0.5, 0, Math.random() - 0.5, r, r, 60, 0.05); }
  vaina(p, yaw, piso) { const f = 1.6 + Math.random() * 0.9, c = Math.cos(yaw), s = Math.sin(yaw); if (this.l.length >= NV) this.l.shift(); this.l.push({ x: p.x + s * 0.35, y: p.y - 0.02, z: p.z + c * 0.35, vx: c * f + (Math.random() - 0.5) * 0.5, vy: 1.7 + Math.random() * 0.8, vz: -s * f + (Math.random() - 0.5) * 0.5, g: Math.random() * 6, w: 14 + Math.random() * 12, piso: piso + 0.015, v: 6 }); }
  paso(dt, t, cam) {
    this.t = t; const U = this.m.material.uniforms; U.t.value = t; U.niv.value = this.P.marea.nivel; U.nie.value = this.nieve ? 1 : 0; this.ruedas(cam); let n = 0; this.l = this.l.filter(q => (q.v -= dt) > 0); for (const q of this.l) { if (q.w) { q.piso = this.P.fisica.apoyo(q.x, q.z, q.y - 0.5) + 0.015; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.g += q.w * dt; if (q.y < q.piso) { q.y = q.piso; if (q.vy < -1) { q.vy *= -0.32; q.vx *= 0.45; q.vz *= 0.45; q.w *= 0.5; } else q.w = 0; } } O.position.set(q.x, q.y, q.z); O.rotation.set(q.w ? q.g : 0, q.g * 0.7, 0); O.scale.setScalar(Math.min(1, q.v * 2) * 1.5); O.updateMatrix(); this.v.setMatrixAt(n++, O.matrix); } this.v.count = n; if (n) this.v.instanceMatrix.needsUpdate = true;
  }
  quitar() { this.escena.remove(this.m, this.v); this.m.geometry.dispose(); this.m.material.dispose(); this.m.dispose(); this.vG.dispose(); this.vM.dispose(); this.v.dispose(); }
}

