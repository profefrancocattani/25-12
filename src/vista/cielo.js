// Cielo, luces, niebla y mar. Todo cambia de a poco: arranca una mañana clara y termina en tormenta.
import * as THREE from 'three';
import { lerp, clamp } from '../juego/util.js';
import { HALF, N } from '../juego/terreno.js';

const CLIMAS = [ // cenit, horizonte, sol, sombra del cielo, suelo, mar hondo, mar playo, densidad, fuerza del sol
  { cen: 0x2f8fae, hor: 0xffdcb4, sol: 0xfff0d0, amb: 0xbfe3ee, tie: 0xb99a63, hon: 0x0d5560, pla: 0x37b3a4, den: 0.0036, luz: 2.9, nub: 0.35 },
  { cen: 0x4a7f98, hor: 0xffb98a, sol: 0xffd2a0, amb: 0xb4cfdb, tie: 0xa5835c, hon: 0x124a55, pla: 0x3b9d95, den: 0.0046, luz: 2.6, nub: 0.6 },
  { cen: 0x4b5c7a, hor: 0xe58f83, sol: 0xffb08a, amb: 0xa9b1cb, tie: 0x7d6a68, hon: 0x183f50, pla: 0x3f8288, den: 0.0062, luz: 2.1, nub: 0.9 },
];
const RUIDO = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;

export class Cielo {
  constructor(escena) {
    this.escena = escena; this.dirSol = new THREE.Vector3(-0.55, 0.62, 0.42).normalize(); this.niebla = escena.fog = new THREE.FogExp2(0xffdcb4, 0.004);
    this.u = { cen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sol: { value: new THREE.Color() }, dir: { value: this.dirSol }, t: { value: 0 }, nub: { value: 0.4 }, rayo: { value: 0 } };
    this.domo = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 cen,hor,sol,dir; uniform float t,nub,rayo; varying vec3 d; ${RUIDO}
      void main(){ vec3 v=normalize(d); float up=max(v.y,0.); vec3 c=mix(hor,cen,pow(smoothstep(0.,.62,up),.62)); float s=max(dot(v,dir),0.); c+=sol*(pow(s,14.)*.26+pow(s,260.)*1.4+smoothstep(.9988,.9993,s)*2.5);
      if(v.y>.015){ vec2 q=v.xz/(v.y+.16)*1.25+t*.006; float n=fb(q)+.35*fb(q*2.7+4.); float k=smoothstep(.86-nub*.42,1.02-nub*.24,n)*smoothstep(.015,.16,v.y); vec3 lu=mix(hor,vec3(1.),.42)+sol*pow(s,4.)*.3; vec3 so=mix(cen,hor,.42)*(.92-nub*.2); c=mix(c,mix(so,lu,smoothstep(1.16,.82,n)),k*.86); }
      c+=vec3(.75,.8,1.)*rayo*(.35+.65*up); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.domo.renderOrder = -10; this.domo.frustumCulled = false; escena.add(this.domo);
    this.sol = new THREE.DirectionalLight(0xffffff, 3); this.sol.castShadow = true; this.sol.shadow.bias = -0.0006; this.sol.shadow.normalBias = 0.06; const c = this.sol.shadow.camera; c.near = 1; escena.add(this.sol, this.sol.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x998877, 1.5); escena.add(this.hemi); this.c = new THREE.Color(); this.rayo = 0; this.alcance(62, 2048);
  }
  alcance(r, px) { const c = this.sol.shadow.camera; this.lej = Math.max(130, r * 0.8); c.far = this.lej * 2; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); this.r = r; if (this.sol.shadow.mapSize.x !== px) { this.sol.shadow.mapSize.set(px, px); this.sol.shadow.map?.dispose(); this.sol.shadow.map = null; } }
  // k: avance de la partida, de 0 a 1
  poner(k, t, cam, foco, mar) {
    const f = clamp(k, 0, 1) * (CLIMAS.length - 1), i = Math.min(CLIMAS.length - 2, Math.floor(f)), u = f - i, A = CLIMAS[i], B = CLIMAS[i + 1], mix = (o, q) => o.set(A[q]).lerp(this.c.set(B[q]), u);
    mix(this.u.cen.value, 'cen'); mix(this.u.hor.value, 'hor'); mix(this.u.sol.value, 'sol'); mix(this.sol.color, 'sol'); mix(this.hemi.color, 'amb'); mix(this.hemi.groundColor, 'tie'); this.niebla.color.copy(this.u.hor.value).lerp(this.u.cen.value, 0.3); this.niebla.density = lerp(A.den, B.den, u); this.u.nub.value = lerp(A.nub, B.nub, u); this.u.t.value = t;
    this.rayo = Math.max(0, this.rayo - 0.045); this.u.rayo.value = this.rayo * 0.8; this.sol.intensity = lerp(A.luz, B.luz, u); this.hemi.intensity = lerp(1.55, 1.75, u) + this.rayo * 2.4; this.domo.position.copy(cam.position);
    const s = this.r * 2 / this.sol.shadow.mapSize.x * 4, x = Math.round(foco.x / s) * s, z = Math.round(foco.z / s) * s; this.sol.target.position.set(x, foco.y, z); this.sol.position.set(x + this.dirSol.x * this.lej, foco.y + this.dirSol.y * this.lej, z + this.dirSol.z * this.lej);
    if (mar) { mix(mar.u.hon.value, 'hon'); mix(mar.u.pla.value, 'pla'); mar.u.cie.value.copy(this.u.hor.value).lerp(this.u.cen.value, 0.55); mar.u.solc.value.copy(this.sol.color); mar.u.fogc.value.copy(this.niebla.color); mar.u.den.value = this.niebla.density; mar.u.t.value = t; }
  }
}

// El mar lee la grilla de alturas de la isla: por eso la espuma sigue la costa mientras el agua sube.
export class Mar {
  constructor(escena, terreno, dirSol) {
    const d = new Float32Array(N * N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) d[j * N + i] = terreno.h[i * N + j];
    const half = new Uint16Array(N * N); for (let i = 0; i < d.length; i++) half[i] = THREE.DataUtils.toHalfFloat(d[i]); this.tex = new THREE.DataTexture(half, N, N, THREE.RedFormat, THREE.HalfFloatType); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    this.u = { alt: { value: this.tex }, t: { value: 0 }, niv: { value: 0 }, hon: { value: new THREE.Color() }, pla: { value: new THREE.Color() }, cie: { value: new THREE.Color() }, solc: { value: new THREE.Color() }, fogc: { value: new THREE.Color() }, den: { value: 0.004 }, dir: { value: dirSol } };
    const g = new THREE.PlaneGeometry(1800, 1800, 1, 1).rotateX(-Math.PI / 2);
    this.malla = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
      fragmentShader: `uniform sampler2D alt; uniform float t,niv,den; uniform vec3 hon,pla,cie,solc,fogc,dir; varying vec3 w; ${RUIDO}
      float ola(vec2 p){ return ns(p*.34+vec2(t*.5,t*.22))*.55+ns(p*.9-vec2(t*.4,-t*.55))*.3+ns(p*2.3+vec2(-t*.8,t*.6))*.15; }
      void main(){ vec2 uv=(w.xz+${HALF.toFixed(1)})/${(HALF * 2).toFixed(1)}; uv=(uv*${(N - 1).toFixed(1)}+.5)/${N.toFixed(1)}; float h=(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?-11.:texture2D(alt,uv).r; float pr=max(niv-h,0.);
      vec3 V=cameraPosition-w; float D=length(V); V/=D; float det=exp(-D*.012); float e=.35; float a=ola(w.xz); vec3 n=normalize(vec3((a-ola(w.xz+vec2(e,0.)))*1.5*det,1.,(a-ola(w.xz+vec2(0.,e)))*1.5*det));
      vec3 c=mix(pla,hon,1.-exp(-pr*.42)); c*=.86+.3*a; float fr=pow(1.-max(dot(n,V),0.),4.); c=mix(c,cie,clamp(fr*.72,0.,.8)); vec3 H=normalize(V+dir); c+=solc*pow(max(dot(n,H),0.),220.)*1.6*(.4+.6*det);
      float b=sin(pr*5.2-t*1.7+ns(w.xz*.5)*4.)*.5+.5; float es=smoothstep(.34,.0,pr)+smoothstep(.72,.95,b)*smoothstep(1.7,.25,pr)*.75; es*=.55+.75*ns(w.xz*2.6+t*.3); float cr=smoothstep(.76,.86,a)*det*.55; es=clamp(es+cr,0.,1.); c=mix(c,vec3(.95,1.,.97)*(.72+.28*solc),es);
      float al=clamp(.42+pr*.24+es*.6,0.,.96); float f=1.-exp(-den*den*D*D); c=mix(c,fogc,f); al=mix(al,1.,f); gl_FragColor=vec4(c,al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.malla.renderOrder = 2; escena.add(this.malla); this.escena = escena;
  }
  nivel(y, cam) { this.malla.position.set(Math.round(cam.x / 10) * 10, y, Math.round(cam.z / 10) * 10); this.u.niv.value = y; }
  quitar() { this.escena.remove(this.malla); this.malla.geometry.dispose(); this.malla.material.dispose(); this.tex.dispose(); }
}
