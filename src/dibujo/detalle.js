// Cambiar de modelo sin que se note, y armar cosas sin que se trabe.
//
// 1) El cambio lo decide la placa, en cada cuadro y para cada cosa por separado. Antes lo decidia el procesador cada tantos metros: cruzada la marca, cien plantas cambiaban
//    juntas y de golpe. Ahora cada matriz lleva escrito desde y hasta que distancia se ve (en los lugares 3, 7 y 11, que en una matriz de estas son siempre cero), y en la franja del
//    cambio los dos modelos se reparten los puntos de la pantalla: donde uno no pinta, pinta el otro. Es la tecnica de los "LOD con trama" (dithered crossfade) de Unity, Unreal y SpeedTree.
//      [3]  desde: aparece a esta distancia (0: desde siempre)     [7]  hasta: desaparece a esta distancia (0: nunca)     [11] se achica hasta nada a esta distancia (pasto y sembrados)
//    Las listas se arman con margen, asi no hace falta que esten al dia: si una cosa sobra, la placa no la dibuja.
// 2) Lo que lleva tiempo se escribe como funcion* y se reparte: encarga() lo anota, y trabaja() avanza unos milisegundos por cuadro.
//    Al saltar de un lugar a otro, lo de al lado del lugar nuevo se arma antes de ir, con deAntemano(), mientras se sigue viendo el de siempre. Lo demas se reparte igual al llegar, pero mas rapido.
//    Lo que no se puede tener antes (el pasto usa la misma imagen para los dos lugares) va con primeroCerca(): lo que se tiene al lado se hace en ese cuadro.
import * as THREE from '../lib/three.js';
import { envia } from './recorte.js';
import { H2 } from '../../mundo/oeste/relieve.js';

export const ADELANTA = .08, MEDIA = .06, F0 = 1 - ADELANTA - MEDIA, F1 = 1 + ADELANTA + MEDIA; // cada cosa cambia un poco antes o un poco despues que su vecina (8 %), y tarda un 12 % de la distancia en hacerlo
export const lejosDe = (c, x, y, z) => Math.sqrt((c.x - x) ** 2 + ((c.y - y) * .5) ** 2 + (c.z - z) ** 2); // la altura cuenta la mitad: la misma cuenta que en la placa
export const tramo = (A, p, desde, hasta, achica) => { A[p + 3] = desde; A[p + 7] = hasta; A[p + 11] = achica; };
export const sale = (x, z) => 1 + ADELANTA * (H2(x * 3, z * 3, 51) * 2 - 1); // cuanto se adelanta o se atrasa la que esta parada en x, z
// Reparte las copias de una cosa entre sus modelos, del mas fino al mas simple. M: las matrices de las n copias; niveles: [{ L: [InstancedMesh...], hasta }] (hasta 0: siempre, o hasta donde diga la matriz de esa copia en el lugar 7).
// En la franja del cambio van en los dos. margen: cuantos metros se puede andar antes de volver a llamarla
const cuantas = new Int32Array(8);
export function reparte(M, n, c, niveles, margen) {
  cuantas.fill(0); for (let k = 0; k < n; k++) { const q = k * 16, d = lejosDe(c, M[q + 12], M[q + 13], M[q + 14]), f = sale(M[q + 12], M[q + 14]); let desde = 0;
    for (let j = 0; j < niveles.length; j++) { const { L, hasta: h } = niveles[j], hasta = (h || M[q + 7]) * f; if (d < desde * (1 - MEDIA) - margen) break; if (L.length && (!hasta || d < hasta * (1 + MEDIA) + margen) && cuantas[j] < L[0].instanceMatrix.count) { const p = cuantas[j]++ * 16; for (const o of L) { const A = o.instanceMatrix.array; for (let e = 0; e < 16; e++) A[p + e] = M[q + e]; tramo(A, p, desde, hasta, 0); } } if (!h) break; desde = hasta; } }
  for (let j = 0; j < niveles.length; j++) for (const o of niveles[j].L) { o.count = cuantas[j]; if (o.count) envia(o.instanceMatrix, o.count); }
}

// En los pedazos de three.js, para que valga tambien en los materiales simples y en las sombras. El sol mira en paralelo (projectionMatrix[2][3] en cero; isOrthographic three.js no lo llena al dibujar sombras): ahi no hay distancia que valga, y dan sombra todas las de la lista
const CH = THREE.ShaderChunk; CH.project_vertex = `#ifdef USE_INSTANCING
mat4 iM=instanceMatrix;{vec3 tr=vec3(iM[0].w,iM[1].w,iM[2].w);iM[0].w=0.;iM[1].w=0.;iM[2].w=0.;vec2 lo=vec2(0.,1.);
if(tr.x+tr.y+tr.z>0.&&projectionMatrix[2][3]!=0.){float d=length((cameraPosition-(modelMatrix*iM[3]).xyz)*vec3(1.,.5,1.));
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

const OBRAS = new Map(), SALTO = new Set(), POCO = 1.5, MUCHO = 6; // SALTO: las que quedaron de un salto. Los milisegundos por cuadro: caminando no se tienen que notar; recien llegado a un lugar importa mas que se complete pronto
export const enObra = quien => OBRAS.has(quien), obras = () => OBRAS.size + VIAJE.size;
export function encarga(quien, obra, apuro) { if (!OBRAS.has(quien)) OBRAS.set(quien, obra); if (apuro) SALTO.add(quien); } // si ya habia una a medio hacer, se termina esa: lo que falte se vuelve a pedir. apuro: es lo que quedo de un salto
export function trabaja(ms = SALTO.size ? MUCHO : POCO) { // el que se encargo primero va primero. Cada `yield` tiene que quedar a menos de medio milisegundo del anterior
  if (VIAJE.size) return adelanta(); const t = performance.now(); for (const [k, g] of OBRAS) do { if (g.next().done) { OBRAS.delete(k); SALTO.delete(k); break; } if (performance.now() - t > ms) return; } while (true);
}
// Un viaje. Las listas se arman en una copia que no se ve: la obra avanza hasta que hace `yield LISTA`, y ahi espera. Lo que sigue es cambiar una copia por la otra, y se hace en el cuadro del salto, con tomada().
// Mientras dura no se arma nada del lugar de siempre, porque usa esas mismas copias: son dos o tres decimas de segundo, y las listas tienen margen
export const LISTA = 'lista'; const VIAJE = new Map(), VIAJA = 9; // milisegundos por cuadro
export function deAntemano(quien, obra) { OBRAS.delete(quien); SALTO.delete(quien); VIAJE.set(quien, { obra, lista: false }); }
export const viajando = () => VIAJE.size > 0, preparado = () => { for (const v of VIAJE.values()) if (!v.lista) return false; return true; }, noVa = () => VIAJE.clear();
function adelanta() { const t = performance.now(); for (const v of VIAJE.values()) while (!v.lista) { const q = v.obra.next(); if (q.done || q.value === LISTA) v.lista = true; if (performance.now() - t > VIAJA) return; } }
export function tomada(quien) { const v = VIAJE.get(quien); VIAJE.delete(quien); return v?.obra; } // lo que falta de la que se preparo, si se preparo
// para lo que se arma una sola vez, al cargar: `await cede()` cada tanto, y el hilo no pasa mas de 8 ms sin dibujar. Con la pantalla de carga puesta no hay nada que dibujar, y se cede menos seguido (ritmo)
let tomo = 0, corrido = 8; export const ritmo = ms => { corrido = ms; }; export const cede = () => performance.now() - tomo < corrido ? 0 : new Promise(r => setTimeout(() => { tomo = performance.now(); r(); }));
// lo mismo para lo que se arma mientras uno juega: 4 ms por cuadro y a esperar el que sigue. Con cede entran dos pedazos en un cuadro, y el juego baja a 30
let tomoJ = 0; export const cedeCuadro = () => performance.now() - tomoJ < 4 ? 0 : new Promise(r => requestAnimationFrame(() => { tomoJ = performance.now(); r(); }));
export function yaMismo(quien, obra) { OBRAS.delete(quien); SALTO.delete(quien); while (!obra.next().done); } // sin repartir: solo al cargar, con la pantalla de carga puesta
export function primeroCerca(quien, cerca, resto) { yaMismo(quien, cerca); OBRAS.set(quien, resto); SALTO.add(quien); } // al saltar. Lo que hubiera a medio hacer del lugar anterior se tira. Ninguna de las dos corre hasta que le toca: el resto encuentra hecho lo de cerca
