// Cielo, luces, niebla y mar. Todo cambia de a poco mientras avanza la partida, según el clima que haya tocado.
import * as THREE from 'three';
import { lerp, clamp, smooth } from '../juego/util.js';
import { HALF, N } from '../juego/terreno.js';
import { RUIDO, TINTE, RUMBO } from './aire.js';
import { punto } from './isla3d.js';

// Cada clima son tres momentos: arranque, mitad y final de la partida. En el medio se mezclan.
// cenit, horizonte, sol, sombra del cielo, suelo, mar hondo, mar playo, densidad del aire, fuerza del sol, nubes, altura del sol
// noc: oscuridad (prende faroles y ventanas). tor: viento. llu: lluvia. cae: nieve que cae. est: estrellas. vel: cuánto tapa la bruma el cielo. hem: luz de ambiente.
const FIJO = { noc: 0, tor: 0, llu: 0, cae: 0, est: 0, lun: 0, vel: 0, hem: 1.9 }, m = (o, q = {}) => ({ ...FIJO, ...o, ...q });
const NOCHE = { cen: 0x0c1a3e, hor: 0x35507e, sol: 0xb4caff, amb: 0x7f9ee0, tie: 0x3d4a70, hon: 0x07203c, pla: 0x2a6f88, den: 0.0044, luz: 1.75, nub: 0.3, alt: 0.72, noc: 1, tor: 0.12, est: 1, lun: 1, hem: 2.5 };
const BRUMA = { cen: 0x9db1ba, hor: 0xccd4d1, sol: 0xfff0d8, amb: 0xc6d6dc, tie: 0xa29a8e, hon: 0x44707c, pla: 0x86b4ae, den: 0.0195, luz: 1.35, nub: 0.85, alt: 0.5, noc: 0.46, vel: 1, hem: 2.1 };
const NEVADA = { cen: 0x8ba0b8, hor: 0xd3dbe6, sol: 0xfff0e0, amb: 0xbccde6, tie: 0xb9bdca, hon: 0x123c50, pla: 0x4b9aa4, den: 0.0082, luz: 2.0, nub: 0.8, alt: 0.52, noc: 0.46, tor: 0.4, cae: 0.8, vel: 0.85, hem: 1.7 };
const TEMPORAL = { cen: 0x2c3a56, hor: 0x8a93a4, sol: 0xdfe4f2, amb: 0x9fb0d0, tie: 0x6f6b74, hon: 0x143546, pla: 0x43828c, den: 0.0066, luz: 1.5, nub: 0.95, alt: 0.45, noc: 0.56, tor: 0.95, llu: 1, vel: 0.7, hem: 2.3 };
const CLIMAS = {
  manana: [
    m({ cen: 0x1b78ad, hor: 0xffd8ac, sol: 0xffe4b4, amb: 0xa6cdf0, tie: 0xc99a5c, hon: 0x0a4c62, pla: 0x33c4ae, den: 0.0028, luz: 3.3, nub: 0.3, alt: 0.66, hem: 1.7 }),
    m({ cen: 0x36699a, hor: 0xffac74, sol: 0xffbd7c, amb: 0xa3bbe2, tie: 0xb47e55, hon: 0x0f4258, pla: 0x38a89c, den: 0.0035, luz: 3.2, nub: 0.52, alt: 0.45, noc: 0.5, tor: 0.5, hem: 2 }),
    m({ cen: 0x232c52, hor: 0xd96a5c, sol: 0xff8a52, amb: 0x8490c4, tie: 0x6a5262, hon: 0x16374f, pla: 0x3b8090, den: 0.0035, luz: 2.5, nub: 0.86, alt: 0.29, noc: 1, tor: 1, llu: 1, hem: 2.3 }),
  ],
  tarde: [
    m({ cen: 0x2f6298, hor: 0xffb468, sol: 0xffb668, amb: 0x9db4de, tie: 0xb8824f, hon: 0x0d455a, pla: 0x3aa99a, den: 0.003, luz: 3.2, nub: 0.42, alt: 0.4, noc: 0.42, tor: 0.12, hem: 1.8 }),
    m({ cen: 0x2c4078, hor: 0xf67a50, sol: 0xff9050, amb: 0x95a2d6, tie: 0x8f6256, hon: 0x14405a, pla: 0x3d8f92, den: 0.0033, luz: 2.7, nub: 0.5, alt: 0.27, noc: 0.56, tor: 0.25, hem: 2.1 }),
    m({ cen: 0x141d44, hor: 0xa0587c, sol: 0xf09a9a, amb: 0x8592d2, tie: 0x54506e, hon: 0x102c48, pla: 0x2f6a80, den: 0.0036, luz: 1.7, nub: 0.42, alt: 0.24, noc: 1, tor: 0.3, est: 0.7, hem: 2.5 }),
  ],
  noche: [m(NOCHE), m(NOCHE, { nub: 0.46, den: 0.005, tor: 0.25 }), m({ cen: 0x2a4d86, hor: 0xf0a088, sol: 0xffc09a, amb: 0x98aee2, tie: 0x84707a, hon: 0x0f3a54, pla: 0x3b90a0, den: 0.0042, luz: 2.2, nub: 0.4, alt: 0.3, noc: 0.52, tor: 0.12, est: 0.12, hem: 2.1 })],
  niebla: [m(BRUMA), m(BRUMA, { cen: 0x8c9fae, hor: 0xb9c2c6, den: 0.021, noc: 0.54, luz: 1.2 }), m(BRUMA, { cen: 0x56657e, hor: 0x8d96aa, sol: 0xe8dcd6, amb: 0xa3b2cc, tie: 0x6c6a78, hon: 0x2c5262, pla: 0x5b8c92, den: 0.0165, luz: 1.1, noc: 0.9, hem: 2.3 })],
  nieve: [m(NEVADA), m(NEVADA, { den: 0.0098, cae: 1, tor: 0.62 }), m(NEVADA, { cen: 0x3b4c74, hor: 0xa8a2ba, sol: 0xffc6b0, amb: 0x9aabd6, tie: 0x8088a4, hon: 0x102f48, pla: 0x3b7f90, den: 0.0084, luz: 1.6, alt: 0.32, noc: 0.92, tor: 0.7, hem: 2 })],
  tormenta: [m(TEMPORAL), m(TEMPORAL, { cen: 0x222d48, hor: 0x727c92, den: 0.0074, luz: 1.3, noc: 0.7, tor: 1 }), m({ cen: 0x2f74ad, hor: 0xffc88e, sol: 0xffd296, amb: 0xa2c2ea, tie: 0xa88660, hon: 0x0c465e, pla: 0x36b4a4, den: 0.0031, luz: 3.2, nub: 0.45, alt: 0.36, noc: 0.4, tor: 0.3, hem: 1.9 })],
};
const NUM = ['den', 'luz', 'nub', 'alt', ...Object.keys(FIJO)];

export class Cielo {
  constructor(escena) {
    this.escena = escena; this.dirSol = new THREE.Vector3(RUMBO[0], 0.8, RUMBO[1]).normalize(); this.niebla = escena.fog = new THREE.FogExp2(0xffdcb4, 0.004); this.bruma = new THREE.Color();
    this.u = { cen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sol: { value: new THREE.Color() }, dir: { value: this.dirSol }, t: { value: 0 }, nub: { value: 0.4 }, rayo: { value: 0 }, est: { value: 0 }, lun: { value: 0 }, vel: { value: 0 } }; this.clima = 'manana'; this.v = { ...CLIMAS.manana[0] };
    this.domo = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 cen,hor,sol,dir; uniform float t,nub,rayo,est,lun,vel; varying vec3 d; ${RUIDO} ${TINTE}
      // Un plato de nube: borde de arriba redondo, panza chata. Apilados forman las nubes de lente que deja el viento de la cordillera.
      void plato(inout vec3 c, vec2 a, vec2 o, vec2 r, vec3 lu, vec3 so, float op){ vec2 q=(a-o)/r; q.y+=.16*sin(q.x*1.7+o.x*9.); float y=q.y; q.y*=q.y<0.?2.3:1.; float e=1.-dot(q,q)+(ns(a*vec2(11.,70.)+o*7.)-.5)*.3; c=mix(c,mix(so,lu,smoothstep(-.42,.5,y-q.x*.22)),smoothstep(0.,.16,e)*op); }
      // Estrellas en una grilla plana estirada sobre la bóveda: sin costuras. La Cruz del Sur va aparte, del lado contrario a la luna.
      float brilla(vec2 p, float k){ vec2 i=floor(p), f=fract(p)-.5; float r=hs(i); vec2 o=vec2(hs(i+3.1),hs(i+7.7))-.5; return step(k,r)*smoothstep(.13,.0,length(f-o*.7))*(.35+.65*fract(r*91.))*(.75+.25*sin(t*(1.+3.*fract(r*37.))+r*50.)); }
      float cruz(vec2 a){ float q=0.; q+=smoothstep(.0085,.0,length(a-vec2(0.,.105))); q+=smoothstep(.0095,.0,length(a-vec2(.012,-.09))); q+=smoothstep(.0085,.0,length(a-vec2(-.072,.022))); q+=smoothstep(.007,.0,length(a-vec2(.062,.044))); q+=.5*smoothstep(.006,.0,length(a-vec2(.034,-.02))); return q; }
      void main(){ vec3 v=normalize(d); float up=max(v.y,0.), s=max(dot(v,dir),0.); vec3 h=tinte(hor,v), c=mix(h,cen,pow(smoothstep(0.,.52,up),.6)); c=mix(c,cen*.62,smoothstep(.35,1.,up)*.6);
      if(est>.01&&v.y>0.){ vec2 p=v.xz/(1.+v.y); float vi=smoothstep(.02,.22,v.y)*est, b=1.-abs(dot(p,vec2(.55,.83))+.12), mi=smoothstep(.72,1.,b)*fb(p*7.+3.); c+=vec3(.42,.5,.78)*mi*mi*.55*vi; c+=vec3(.86,.92,1.)*(brilla(p*64.,.90-.16*mi)*.9+brilla(p*31.+9.,.955)*1.5)*vi; c+=vec3(.9,.95,1.)*cruz(vec2(atan(v.z,v.x)+.62,asin(v.y)-.62)*vec2(.81,1.))*2.2*vi; }
      c+=sol*(pow(s,5.)*.13+pow(s,34.)*.26+(pow(s,420.)*1.1+smoothstep(.9980,.9987,s)*3.2)*(1.-smoothstep(.86,.95,nub)))*(1.-lun*.86);
      if(lun>.01){ float bo=smoothstep(.99905,.99925,s); vec2 q=vec2(dot(v,normalize(vec3(-dir.z,0.,dir.x))),v.y-dir.y)*60.; c=mix(c,vec3(.93,.96,1.)*(1.18-.42*smoothstep(.38,.7,fb(q*.9+2.))),bo*lun); c+=vec3(.42,.52,.80)*(pow(s,160.)*.34+pow(s,18.)*.13)*lun; }
      vec3 lu=mix(h,vec3(1.),.5)+sol*(.08+pow(s,5.)*.75), so=mix(cen,h,.46)*mix(1.,.46,nub);
      if(v.y>.012){ vec2 q=v.xz/(v.y+.2)*vec2(.55,1.5)+vec2(t*.007,t*.001); float n=fb(q), m=ns(q*3.1+n*2.)*.6+ns(q*7.3-n)*.4, f=n+.2*m, um=mix(.86,.45,nub), k=smoothstep(um,um+.075,f)*smoothstep(.012,.13,v.y);
        float li=smoothstep(-.045,.085,f-(fb(q+vec2(dir.x,dir.z)*.17)+.2*m)); c=mix(c,mix(so,lu,li*mix(1.,.62,nub)),k*.9); }
      float op=(1.-smoothstep(.55,.8,nub))*.94; if(op>.01&&v.y>.07&&v.y<.6){ vec2 a=vec2(atan(v.z,v.x),asin(v.y)); a.x+=.012*sin(t*.02);
        plato(c,a,vec2(.95,.235),vec2(.46,.030),lu,so,op); plato(c,a,vec2(1.02,.285),vec2(.33,.034),lu,so,op); plato(c,a,vec2(.98,.335),vec2(.17,.026),lu,so,op);
        plato(c,a,vec2(-.62,.20),vec2(.38,.024),lu,so,op); plato(c,a,vec2(-.55,.242),vec2(.23,.026),lu,so,op); plato(c,a,vec2(-2.15,.30),vec2(.42,.034),lu,so,op); plato(c,a,vec2(-2.08,.352),vec2(.24,.028),lu,so,op); }
      c=mix(c,h*(1.+sol*pow(s,8.)*.22),vel*(1.-.62*smoothstep(.12,.95,up)));
      c*=1.+.035*(ns(vec2(atan(v.z,v.x)*26.,v.y*150.))-.5); c+=vec3(.75,.8,1.)*rayo*(.3+.6*up); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.domo.renderOrder = -10; this.domo.frustumCulled = false; escena.add(this.domo);
    this.sol = new THREE.DirectionalLight(0xffffff, 3); this.sol.castShadow = true; this.sol.shadow.bias = -0.0006; this.sol.shadow.normalBias = 0.06; const c = this.sol.shadow.camera; c.near = 1; escena.add(this.sol, this.sol.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x998877, 1.5); escena.add(this.hemi); this.c = new THREE.Color(); this.rayo = 0; this.alcance(62, 2048);
    // Resplandor: el sol encandila un poco cuando lo mirás de frente y se apaga si algo lo tapa.
    this.brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto(), color: 0xffd9a0, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.brillo.scale.setScalar(330); this.brillo.renderOrder = 8; escena.add(this.brillo); this.ve = 1; this.tVe = 0;
    // Rayo: una tira quebrada que se rehace en cada descarga.
    this.ram = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(26 * 18), 3)), new THREE.MeshBasicMaterial({ color: 0xe8ecff, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false })); this.ram.frustumCulled = false; this.ram.visible = false; escena.add(this.ram);
  }
  truena(fuerza = 1) {
    this.rayo = fuerza; const p = this.ram.geometry.attributes.position, a = Math.random() * 6.283, L = []; let x = 0, y = 250, g = 4.2; const tira = (x0, y0, x1, y1, w) => L.push(x0 - w, y0, 0, x0 + w, y0, 0, x1 - w * 0.8, y1, 0, x0 + w, y0, 0, x1 + w * 0.8, y1, 0, x1 - w * 0.8, y1, 0);
    for (let i = 0; i < 16; i++) { const nx = x + (Math.random() - 0.5) * 30, ny = y - 16; tira(x, y, nx, ny, g * 0.5); if (i === 5 || i === 9) { let u = nx, w = ny; const s = Math.random() < 0.5 ? -1 : 1; for (let j = 0; j < 5; j++) { const q = u + s * (6 + Math.random() * 14), z = w - 11; tira(u, w, q, z, 0.9); u = q; w = z; } } x = nx; y = ny; g *= 0.95; }
    p.array.fill(0); p.array.set(L.slice(0, p.array.length)); p.needsUpdate = true; this.ram.userData = { x: Math.cos(a) * 620, z: Math.sin(a) * 620 }; this.ram.rotation.y = -a - Math.PI / 2;
  }
  alcance(r, px) { const c = this.sol.shadow.camera; this.lej = Math.max(130, r * 0.8); c.far = this.lej * 2; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); this.r = r; if (this.sol.shadow.mapSize.x !== px) { this.sol.shadow.mapSize.set(px, px); this.sol.shadow.map?.dispose(); this.sol.shadow.map = null; } }
  // k: avance de la partida, de 0 a 1. fisica sirve para saber si algo tapa el sol. alto: altura de la cámara sobre el suelo (desde arriba, la niebla se ve más rala).
  poner(k, t, cam, foco, mar, fisica, dt = 0.016, alto = 0) {
    const L = CLIMAS[this.clima] || CLIMAS.manana, f = clamp(k, 0, 1) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(f)), u = f - i, A = L[i], B = L[i + 1], V = this.v; for (const q of NUM) V[q] = lerp(A[q], B[q], u); this.lluvia = smooth(0.16, 0.72, V.llu); this.noche = smooth(0.34, 0.62, V.noc) * 0.92 + 0.08; this.nevado = this.clima === 'nieve' ? 1 : 0; const mix = (o, q) => o.set(A[q]).lerp(this.c.set(B[q]), u), al = V.alt, co = Math.cos(al); this.k = k;
    this.dirSol.set(RUMBO[0] * co, Math.sin(al), RUMBO[1] * co).normalize(); mix(this.u.cen.value, 'cen'); mix(this.u.hor.value, 'hor'); mix(this.u.sol.value, 'sol'); mix(this.sol.color, 'sol'); mix(this.hemi.color, 'amb'); mix(this.hemi.groundColor, 'tie'); this.bruma.copy(this.u.hor.value).lerp(this.u.cen.value, 0.22);
    this.niebla.color.copy(this.bruma).convertSRGBToLinear(); // Three.js pasa este color ya convertido para pantalla: se compensa acá
    this.niebla.density = V.den * lerp(1, 0.0035 / Math.max(0.0035, V.den), smooth(22, 85, alto)); this.u.nub.value = V.nub; this.u.est.value = V.est; this.u.lun.value = V.lun; this.u.vel.value = V.vel; this.u.t.value = t;
    this.rayo = Math.max(0, this.rayo - dt * 2.7); this.u.rayo.value = this.rayo * 0.8; this.sol.intensity = V.luz; this.hemi.intensity = V.hem + this.rayo * 2.4; this.domo.position.copy(cam.position);
    const R = this.ram; R.visible = this.rayo > 0.42 && (this.rayo > 0.8 || Math.sin(t * 70) > -0.2); if (R.visible) R.position.set(cam.position.x + (R.userData.x || 0), 10, cam.position.z + (R.userData.z || 0));
    if ((this.tVe -= dt) < 0) { this.tVe = 0.12; const p = cam.position, D = this.dirSol; this.libre = !fisica || fisica.rayo(p.x, p.y, p.z, D.x, D.y, D.z, 160) >= 159 ? 1 : 0; } this.ve = lerp(this.ve, this.libre ?? 1, Math.min(1, dt * 7)); this.brillo.position.copy(cam.position).addScaledVector(this.dirSol, 500); this.brillo.material.color.copy(this.sol.color); this.brillo.material.opacity = 0.26 * this.ve * (1 - smooth(0.5, 0.95, V.nub) * 0.55) * (1 - V.lun * 0.62) * (1 - V.vel * 0.5);
    const s = this.r * 2 / this.sol.shadow.mapSize.x * 4, x = Math.round(foco.x / s) * s, z = Math.round(foco.z / s) * s; this.sol.target.position.set(x, foco.y, z); this.sol.position.set(x + this.dirSol.x * this.lej, foco.y + this.dirSol.y * this.lej, z + this.dirSol.z * this.lej);
    if (mar) { mix(mar.u.hon.value, 'hon'); mix(mar.u.pla.value, 'pla'); mar.u.cen.value.copy(this.u.cen.value); mar.u.hor.value.copy(this.u.hor.value); mar.u.solc.value.copy(this.sol.color); mar.u.fogc.value.copy(this.bruma); mar.u.den.value = this.niebla.density; mar.u.t.value = t; mar.u.nub.value = this.u.nub.value; }
  }
}

// El mar lee la grilla de alturas de la isla: por eso la espuma sigue la costa mientras el agua sube.
export class Mar {
  constructor(escena, terreno, dirSol) {
    const d = new Float32Array(N * N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) d[j * N + i] = terreno.h[i * N + j];
    const half = new Uint16Array(N * N); for (let i = 0; i < d.length; i++) half[i] = THREE.DataUtils.toHalfFloat(d[i]); this.tex = new THREE.DataTexture(half, N, N, THREE.RedFormat, THREE.HalfFloatType); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    const col = () => ({ value: new THREE.Color() }); this.u = { alt: { value: this.tex }, t: { value: 0 }, niv: { value: 0 }, hon: col(), pla: col(), cen: col(), hor: col(), solc: col(), fogc: col(), den: { value: 0.004 }, nub: { value: 0.4 }, llu: { value: 0 }, dir: { value: dirSol } };
    const g = new THREE.PlaneGeometry(1800, 1800, 1, 1).rotateX(-Math.PI / 2);
    this.malla = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
      fragmentShader: `uniform sampler2D alt; uniform float t,niv,den,nub,llu; uniform vec3 hon,pla,cen,hor,solc,fogc,dir; varying vec3 w; ${RUIDO} ${TINTE}
      float ola(vec2 p){ return ns(p*.30+vec2(t*.5,t*.22))*.55+ns(p*.85-vec2(t*.4,-t*.55))*.3+ns(p*2.3+vec2(-t*.8,t*.6))*.15; }
      void main(){ vec2 uv=(w.xz+${HALF.toFixed(1)})/${(HALF * 2).toFixed(1)}; uv=(uv*${(N - 1).toFixed(1)}+.5)/${N.toFixed(1)}; float h=(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?-11.:texture2D(alt,uv).r; float pr=max(niv-h,0.);
      vec3 V=cameraPosition-w; float D=length(V); V/=D; float det=exp(-D*.011), e=.35, a=ola(w.xz); vec2 gr=vec2(a-ola(w.xz+vec2(e,0.)),a-ola(w.xz+vec2(0.,e))); gr+=llu*det*(vec2(ns(w.xz*7.+t*9.),ns(w.xz*7.3-t*9.))-.5)*.16; vec3 n=normalize(vec3(gr.x*1.9*(.12+.88*det),1.,gr.y*1.9*(.12+.88*det)));
      // Color del agua: turquesa playo, petróleo hondo, y rachas de viento que la oscurecen de a manchones
      float rac=ns(w.xz*.021+vec2(t*.05,-t*.02)); vec3 c=mix(pla,hon,1.-exp(-pr*.40)); c*=.80+.34*a+.16*rac; c+=pla*smoothstep(.56,.86,a)*.30*det;
      // Luz que baila en el fondo playo
      float ca=1.-abs(ns(w.xz*1.15+vec2(t*.42,-t*.2))*2.-1.), cb=1.-abs(ns(w.xz*1.5-vec2(t*.3,t*.36)+4.)*2.-1.); c+=solc*pow(ca*cb,5.)*.85*smoothstep(3.4,.4,pr)*det;
      // Reflejo del cielo, con sus nubes
      vec3 R=reflect(-V,n); R.y=abs(R.y)+.02; vec3 ci=mix(tinte(hor,R),cen,pow(smoothstep(0.,.52,R.y),.6)); vec2 q=R.xz/(R.y+.2)*vec2(.55,1.5)+vec2(t*.007,0.); ci=mix(ci,mix(hor,vec3(1.),.35)*mix(1.,.62,nub),smoothstep(mix(.62,.36,nub),mix(.80,.60,nub),ns(q)*.65+ns(q*2.1)*.35)*.6);
      float fr=.03+.97*pow(1.-max(dot(n,V),0.),4.6); c=mix(c,ci,clamp(fr*.86,0.,.86));
      // Camino del sol: brillo ancho y chispas sueltas
      vec3 H=normalize(V+dir); float sp=max(dot(n,H),0.); c+=solc*(pow(sp,170.)*1.5+pow(sp,26.)*.13)*(1.-nub*.45); c+=solc*step(.86,ns(w.xz*5.+vec2(t*1.6,-t*1.1)))*pow(sp,34.)*2.2*det*(1.-nub*.5);
      // Espuma: borde que va y viene, líneas que siguen la costa y pinceladas de cresta
      float vai=pr+.16*sin(t*.75+ns(w.xz*.06)*9.), ro=ns(w.xz*1.9+vec2(t*.25,0.))*.6+ns(w.xz*4.7-t*.2)*.4, b=sin(pr*4.6-t*1.45+ns(w.xz*.32)*5.)*.5+.5;
      float es=smoothstep(.40,.16,vai+(ro-.5)*.42)+smoothstep(.80,.90,b*.72+ro*.42)*smoothstep(2.1,.35,pr)*.85; float cr=smoothstep(.76,.84,ns(vec2(w.x*.35+t*.5,w.z*1.5))*.5+a*.62)*smoothstep(1.2,3.2,pr)*(.22+.6*nub)*det; es=clamp(es+cr,0.,1.); c=mix(c,vec3(.93,1.,.98)*(.62+.42*solc),es*.94);
      float al=clamp(.40+pr*.25+es*.6+fr*.4,0.,.97), f=1.-exp(-den*den*D*D); c=mix(c,tinte(fogc,-V),f); al=mix(al,1.,f); gl_FragColor=vec4(c,al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.malla.renderOrder = 2; escena.add(this.malla); this.escena = escena;
  }
  nivel(y, cam) { this.malla.position.set(Math.round(cam.x / 10) * 10, y, Math.round(cam.z / 10) * 10); this.u.niv.value = y; }
  quitar() { this.escena.remove(this.malla); this.malla.geometry.dispose(); this.malla.material.dispose(); this.tex.dispose(); }
}
