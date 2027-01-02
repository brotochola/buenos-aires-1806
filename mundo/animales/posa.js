// La placa mueve los huesos: lee las posturas de una textura, tres puntos por hueso y una fila por cuadro (las graba prototipos/taller/animales.mjs).
// Lo usan los animales y los jinetes del juego (fauna.js) y la pagina de prototipos (prototipos/manada.js).
//   enPlaca(material, posturas, pelo, hondo, pelaje, tintes)   le suma el movimiento a cualquier material, sin perder lo que ya hacia
import * as THREE from '../../src/lib/three.js';
import { cargaTextura } from '../../src/dibujo/materia.js';
export const tG = { value: 0 }, HASTA = [16, 45]; // tG: el reloj de los movimientos. En el juego queda en cero, porque ahi por donde va cada paso lo dice el procesador. HASTA: a cuantos metros un animal grande pasa de una malla a la que sigue
// iA e iB: el movimiento de antes y el de ahora (primer cuadro, cuantos cuadros, fase, cuadros por segundo). iT: cuando empezo el cambio, y cuanto dura
export const POSA = `attribute vec4 iA,iB,skinIndex,skinWeight;attribute vec2 iT;uniform highp sampler2D tH;uniform float tG;
mat4 huesoEn(int b,int f){vec4 x=texelFetch(tH,ivec2(b*3,f),0),y=texelFetch(tH,ivec2(b*3+1,f),0),z=texelFetch(tH,ivec2(b*3+2,f),0);return mat4(x.x,y.x,z.x,0.,x.y,y.y,z.y,0.,x.z,y.z,z.z,0.,x.w,y.w,z.w,1.);}
mat4 cuadro(vec4 c,int h){float t=mod(tG*c.w+c.z,c.y);int a=int(c.x)+int(t),b=int(c.x)+int(mod(floor(t)+1.,c.y));return huesoEn(h,a)*(1.-fract(t))+huesoEn(h,b)*fract(t);}
mat4 pose_;bool pose_ya=false;mat4 posa(){if(pose_ya)return pose_;pose_ya=true;float k=smoothstep(0.,1.,(tG-iT.x)/iT.y);mat4 m=mat4(0.);
 for(int i=0;i<4;i++){float w=skinWeight[i];if(w>0.){int h=int(skinIndex[i]);if(k<1.)m+=cuadro(iA,h)*w*(1.-k);if(k>0.)m+=cuadro(iB,h)*w*k;}}pose_=m;return m;}
// la pluma que se esconde mide cero, y su direccion tambien: dividir por ese largo daba un numero roto, y el brillo de las luces hacia de cada uno una mancha
vec3 unidad(vec3 v){float l=dot(v,v);return l>1e-12?v*inversesqrt(l):vec3(0.,1.,0.);}`;
// El pelo, las plumas y la lana: una foto que se repite y se proyecta al animal quieto, de costado, de arriba y de frente, asi no hace falta que la malla la tenga pegada. Da color y relieve (las dibujan taller/pelo.mjs y taller/plumas_y_lana.mjs)
//   foto     pelo, plumas o lana.  escala: cuantas veces entra en un metro.  fuerza: cuanto se marca
//   donde    en que parte del animal va, de 0 a 1 (en lenguaje de la placa)
//   cara     desde donde empieza la cabeza, que no lleva manchones: es solo para los overos, que tienen ademas un numero de dibujo, asi cada uno tiene los suyos
const FOTOS = {}, HONDO = { pelo: .0046, plumas: .0075, lana: .013 }; // cuanto relieve tiene cada una
export async function fotosDePelaje() { await Promise.all(['pelo', 'plumas', 'lana'].map(async n => { const t = FOTOS[n] = await cargaTextura(new URL(n + '.webp', import.meta.url).href); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; })); }
export const PELAJE = { caballo: { fuerza: .45, cara: 1.24 }, toro: { cara: 1.12, donde: 'smoothstep(.42,.25,max(vColor.r,vColor.g))*smoothstep(-.93,-.88,vRp.y)' }, vaca: { fuerza: .4 }, ternero: { escala: 3.4, fuerza: .8 }, burro: { escala: 2.6 }, mula: { escala: 2.4, fuerza: .85 },
  oveja: { foto: 'lana', escala: 5 }, oveja_paramo: { foto: 'lana', escala: 4.4 }, oveja_esquilada: { foto: 'lana', escala: 11, fuerza: .55 }, chancho: { escala: 3.4, fuerza: .45 }, chancho_lanudo: { escala: 2.6 }, perro: { escala: 4 }, perrito: { escala: 5.5 }, gato: { escala: 6, fuerza: .4 }, rata: { escala: 13 }, gallina: { foto: 'plumas', fuerza: 0, donde: 'min(vPluma,1.)' } /* ya trae sus plumas en la foto: esto solo cuida que la cresta y las patas no cambien de color */, pollito: { escala: 11, fuerza: .7, donde: 'min(vPluma,1.)' } };
export const deAve = ({ cuerpo }) => ({ foto: 'plumas', escala: 2.4 / cuerpo, donde: 'min(vPluma,1.)' });
function conPelo(s, { foto = 'pelo', escala = 2.3, fuerza = 1, cara = 9, donde = '1.', ave = false }) { const N = (x, n = 2) => x.toFixed(n); s.uniforms.tPelo = { value: FOTOS[foto] };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp,vRn;' + (ave ? 'attribute float _pluma;varying float vPluma;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp=position;vRn=normal;' + (ave ? 'vPluma=_pluma;' : ''));
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRp,vRn;uniform sampler2D tPelo;float altoPelo;${ave ? 'varying float vPluma;' : ''}
vec3 miraPelo(vec3 w,float k,vec2 o){vec2 e=vec2(${foto === 'plumas' ? 'mix(k,k*.32,clamp(vPluma-1.,0.,1.))' : 'k'},k);return texture2D(tPelo,vRp.${foto === 'plumas' ? 'yz' : 'zy'}*k+o).rgb*w.x+texture2D(tPelo,vRp.xz*e+o).rgb*w.y+texture2D(tPelo,vRp.xy*e+o).rgb*w.z;}`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{vec3 w=pow(abs(normalize(vRn)),vec3(3.));w/=w.x+w.y+w.z;float cual=dibujo;vec3 c=diffuseColor.rgb;float esPelo=${donde};vec3 f=miraPelo(w,${N(escala)},vec2(0.)),g=miraPelo(w,${N(escala * .239)},vec2(.3,.7));altoPelo=f.r*esPelo;
if(cual>0.){float t=miraPelo(w,.42,vec2(cual*.37,cual*.61)).b+(f.r-.5)*.005-smoothstep(-.80,-.90,vRp.x)*.5-smoothstep(${N(cara - .25)},${N(cara)},vRp.x)*.5-smoothstep(-.30,-.52,vRp.y)*.5;c=mix(c,vec3(.52,.465,.385),smoothstep(.498,.522,t));}
c*=mix(1.,(.68+.64*f.r)*(.74+.52*g.g),esPelo*${N(fuerza)});diffuseColor.rgb=mix(propio,c,esPelo);roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.86),esPelo);}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,normal),r2=cross(normal,a);float d=dot(a,r1);normal=normalize(abs(d)*normal-sign(d)*(dFdx(altoPelo)*r1+dFdy(altoPelo)*r2)*${N(fuerza * HONDO[foto] / escala, 5)});}`); }
// ENCIMA, al reves: la pollera y el rebozo de la que monta, mas adelante que el recado que tapan.
// hondo: cuantos metros mas atras se dibuja lo que va debajo de otra ropa. La ropa se hizo sobre gente parada, y al sentarse asomaban las rodillas y los codos
export function enPlaca(m, tH, pelo, hondo = 0, pelaje = null, tintes = null) { // le agrega a un material la lectura de posturas, y si pelo, el color de cada animal: iPelo = tinte, y cuanto se le saca al color de la foto (mas 2 si va ensillado: se hunde la piel que tapa el recado; mas 4 por el numero de dibujo si es overo)
  const antes = m.onBeforeCompile, clave = m.customProgramCacheKey(); m.onBeforeCompile = s => { antes(s); s.uniforms.tH = { value: tH }; s.uniforms.tG = tG;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + POSA + (pelo ? '\nattribute vec4 iPelo;attribute float _bajo;varying vec4 vPelo;' : ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=unidad(mat3(posa())*objectNormal);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (pelo ? 'float puesto=step(1.5,mod(iPelo.w,4.));vPelo=vec4(iPelo.rgb,iPelo.w-2.*puesto);transformed-=normal*_bajo*puesto*.034;' : '') + 'transformed=(posa()*vec4(transformed,1.)).xyz;');
    if (hondo) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tapado;').replace('#include <logdepthbuf_vertex>', `#include <logdepthbuf_vertex>\nfloat atras_=mvPosition.z-tapado*${hondo.toFixed(3)};vec4 mas_=projectionMatrix*vec4(mvPosition.xy,atras_,1.);gl_Position.z=mas_.z/mas_.w*gl_Position.w;`);
    if (pelo && !m.isMeshDepthMaterial) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPelo;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 propio=diffuseColor.rgb;float dibujo=floor(vPelo.w/4.+.01);diffuseColor.rgb=min(mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),max(0.,vPelo.w-4.*dibujo))*vPelo.rgb,vec3(.8));diffuseColor.rgb=max(diffuseColor.rgb,vec3(.002));') /* en el borde de un triangulo la placa estira el color mas alla de sus puntas: al lado de una pluma negra daba menos que cero, y eso terminaba en un puntito blanco */; if (pelaje && !m.isMeshDepthMaterial) conPelo(s, pelaje);
    if (tintes) { [s.uniforms.uDeArriba, s.uniforms.uDeAbajo] = tintes.map(value => ({ value })); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uDeArriba,uDeAbajo;').replace('mix(vec3(1.),tM,vM)', 'mix(mix(vec3(1.),uDeArriba,max(vM,0.)),uDeAbajo,max(-vM,0.))'); } }; // la version de lejos de una persona: su mascara dice que es poncho o rebozo, y que es pantalon o pollera
  m.customProgramCacheKey = () => clave + 'manada4' + (tintes ? 't' : '') + (pelo ? 1 : 0) + hondo + (pelaje ? JSON.stringify(pelaje) : ''); return m;
}
const MEDIO = Uint16Array.from({ length: 2048 }, (_, i) => THREE.DataUtils.toHalfFloat(i)); // el numero de hueso va en decimales de 16 bits: con enteros de 8, DirectX rehace el programa la primera vez que se dibuja

export const texturaDe = (datos, huesos, filas) => { const t = new THREE.DataTexture(datos, huesos * 3, filas, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true; return t; };
// que hueso mueve al punto i: el numero puede venir ya en decimales (vida.js, decimales), y getComponent lo devuelve sin traducir
export const huesoDe = (a, i, c) => c === 0 ? a.getX(i) : c === 1 ? a.getY(i) : c === 2 ? a.getZ(i) : a.getW(i);
export const conHuesos = (g, desde = 0) => { const a = g.attributes.skinIndex; if (a.isFloat16BufferAttribute && !desde) return g; const H = new Uint16Array(a.count * 4); for (let i = 0; i < H.length; i++) H[i] = MEDIO[huesoDe(a, i >> 2, i & 3) + desde]; g.setAttribute('skinIndex', new THREE.Float16BufferAttribute(H, 4)); return g; };
export const sombraDe = (m, tH, esPiel, hondo) => enPlaca(new THREE.MeshDepthMaterial({ map: m.alphaTest ? m.map : null, alphaTest: m.alphaTest, side: m.side }), tH, esPiel, hondo);
// La misma malla con otra lista de datos encima, sin copiar los puntos
export const prestada = g => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(g.index); n.boundingSphere = g.boundingSphere; return n; };
