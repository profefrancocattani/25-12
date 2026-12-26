// Aire: la bruma toma color según hacia dónde mirás (cálida del lado del sol, fría del otro). La comparten cielo, mar, tierra y horizonte.
import * as THREE from 'three';
export const RUMBO = [-0.795, 0.607]; // hacia dónde cae el sol, en planta
export const RUIDO = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
export const TINTE = `vec3 tinte(vec3 c, vec3 d){ float s=dot(d.xz,vec2(${RUMBO[0]},${RUMBO[1]})), q=max(s,0.); return c*mix(vec3(.80,.95,1.12),vec3(1.08,1.,.88),smoothstep(-1.,.9,s))+c*vec3(.5,.22,.02)*q*q*q*q*.5*(1.-smoothstep(0.,.5,d.y)); }`;
// La bruma entra antes del revelado de color, igual que en el mar y el cielo: así las tres se funden en el mismo tono.
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogW = mvPosition.xyz*mat3(viewMatrix);\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vFogW; ${TINTE}\n#endif`;
C.tonemapping_fragment = '#ifdef USE_FOG\n { float fD = length(vFogW); gl_FragColor.rgb = mix(gl_FragColor.rgb, tinte(fogColor, vFogW/max(fD,.001)), 1.-exp(-fogDensity*fogDensity*fD*fD)); }\n#endif\n' + C.tonemapping_fragment;
C.fog_fragment = '';
