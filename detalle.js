// Cambiar de modelo sin que se note, y armar cosas sin que se trabe.
//
// 1) El cambio lo decide la placa, en cada cuadro y para cada cosa por separado. Antes lo decidia el procesador cada tantos metros: cruzada la marca, cien plantas cambiaban
//    juntas y de golpe. Ahora cada matriz lleva escrito desde y hasta que distancia se ve (en los lugares 3, 7 y 11, que en una matriz de estas son siempre cero), y en la franja del
//    cambio los dos modelos se reparten los puntos de la pantalla: donde uno no pinta, pinta el otro. Es la tecnica de los "LOD con trama" (dithered crossfade) de Unity, Unreal y SpeedTree.
//      [3]  desde: aparece a esta distancia (0: desde siempre)     [7]  hasta: desaparece a esta distancia (0: nunca)     [11] se achica hasta nada a esta distancia (pasto y sembrados)
//    Las listas se arman con margen, asi no hace falta que esten al dia: si una cosa sobra, la placa no la dibuja.
// 2) Lo que lleva tiempo se escribe como funcion* y se reparte: encarga() lo anota, y trabaja() avanza unos milisegundos por cuadro.
import * as THREE from './lib/three.js';

export const ADELANTA = .08, MEDIA = .06, F0 = 1 - ADELANTA - MEDIA, F1 = 1 + ADELANTA + MEDIA; // cada cosa cambia un poco antes o un poco despues que su vecina (8 %), y tarda un 12 % de la distancia en hacerlo
export const lejosDe = (c, x, y, z) => Math.sqrt((c.x - x) ** 2 + ((c.y - y) * .5) ** 2 + (c.z - z) ** 2); // la altura cuenta la mitad: la misma cuenta que en la placa
export const tramo = (A, p, desde, hasta, achica) => { A[p + 3] = desde; A[p + 7] = hasta; A[p + 11] = achica; };

// En los pedazos de three.js, para que valga tambien en los materiales simples y en las sombras. El sol mira en paralelo (isOrthographic): ahi no hay distancia que valga, y dan sombra todas las de la lista
const CH = THREE.ShaderChunk; CH.project_vertex = `#ifdef USE_INSTANCING
mat4 iM=instanceMatrix;{vec3 tr=vec3(iM[0].w,iM[1].w,iM[2].w);iM[0].w=0.;iM[1].w=0.;iM[2].w=0.;vec2 lo=vec2(0.,1.);
if(tr.x+tr.y+tr.z>0.&&!isOrthographic){float d=length((cameraPosition-(modelMatrix*iM[3]).xyz)*vec3(1.,.5,1.));
if(tr.x>0.)lo.x=1.-clamp((d/tr.x-${1 - MEDIA})/${2 * MEDIA},0.,1.);if(tr.y>0.)lo.y=1.-clamp((d/tr.y-${1 - MEDIA})/${2 * MEDIA},0.,1.);if(tr.z>0.)transformed*=1.-smoothstep(.80,1.,d/tr.z);
#ifdef FUNDIDO
if(lo.x>=1.||lo.y<=0.)transformed=vec3(0.);
#else
if(lo.x>.5||lo.y<=.5)transformed=vec3(0.);
#endif
}
#ifdef FUNDIDO
vLod=lo;
#endif
}
#endif
` + CH.project_vertex.replaceAll('instanceMatrix', 'iM'); CH.worldpos_vertex = CH.worldpos_vertex.replaceAll('instanceMatrix', 'iM');
export const TRAMA = '{float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(n<vLod.x||n>=vLod.y)discard;}';
// en el onBeforeCompile de un material: que se funda. Solo hace falta (y solo cuesta) en lo repetido
// sinTrama: para la segunda pasada de algo que ya repartio los puntos en la primera
export function fundido(s, siempre, sinTrama) {
  if (!siempre && !s.instancing) return; s.vertexShader = '#define FUNDIDO\n' + s.vertexShader.replace('#include <common>', '#include <common>\nflat varying vec2 vLod;'); if (sinTrama) return;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec2 vLod;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + TRAMA);
}

const OBRAS = new Map();
export const enObra = quien => OBRAS.has(quien);
export function encarga(quien, obra) { if (!OBRAS.has(quien)) OBRAS.set(quien, obra); } // si ya habia una a medio hacer, se termina esa: lo que falte se vuelve a pedir
export function trabaja(ms = 1.5) { // el que se encargo primero va primero. Cada `yield` tiene que quedar a menos de medio milisegundo del anterior
  const t = performance.now(); for (const [k, g] of OBRAS) do { if (g.next().done) { OBRAS.delete(k); break; } if (performance.now() - t > ms) return; } while (true);
}
export function yaMismo(quien, obra) { OBRAS.delete(quien); while (!obra.next().done); } // sin repartir: al cargar, o al saltar de una vista a otra
