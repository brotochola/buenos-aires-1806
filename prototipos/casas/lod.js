// Modelos según la distancia, con la misma técnica del juego (src/dibujo/detalle.js): cada matriz lleva escrito en los lugares 3 y 7 desde y hasta dónde se ve,
// y en la franja del cambio los dos modelos se reparten los puntos de la pantalla. Acá cada casa tiene tres: cerca, medio y lejos.
import * as THREE from 'three';
const MEDIA = .06, CH = THREE.ShaderChunk;
CH.project_vertex = `#ifdef USE_INSTANCING
mat4 iM=instanceMatrix;{vec3 tr=vec3(iM[0].w,iM[1].w,iM[2].w);iM[0].w=0.;iM[1].w=0.;iM[2].w=0.;vec2 lo=vec2(0.,1.);
if(tr.x+tr.y+tr.z>0.&&projectionMatrix[2][3]!=0.){float d=length((cameraPosition-(modelMatrix*iM[3]).xyz)*vec3(1.,.5,1.));
if(tr.x>0.)lo.x=1.-clamp((d/tr.x-${1-MEDIA})/${2*MEDIA},0.,1.);if(tr.y>0.)lo.y=1.-clamp((d/tr.y-${1-MEDIA})/${2*MEDIA},0.,1.);if(tr.z>0.)transformed*=1.-smoothstep(.80,1.,d/tr.z);
#ifdef FUNDIDO
if(lo.x>=1.||lo.y<=0.)transformed=vec3(0.);
#endif
}
#ifdef FUNDIDO
vLod=lo;
#endif
}
#endif
` + CH.project_vertex.replaceAll('instanceMatrix','iM'); CH.worldpos_vertex = CH.worldpos_vertex.replaceAll('instanceMatrix','iM');
function fundir(m) { if (m.userData.fundido) return m; m.userData.fundido = true; const antes = m.onBeforeCompile, clave = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { antes?.call(m,s,r); s.vertexShader = '#define FUNDIDO\n'+s.vertexShader.replace('#include <common>','#include <common>\nflat varying vec2 vLod;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>','#include <common>\nflat varying vec2 vLod;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(n<vLod.x||n>=vLod.y)discard;}'); }; m.customProgramCacheKey = () => clave+'fundido'; return m; }
export const CORTES = [26, 75]; // metros: hasta acá el de cerca, hasta acá el del medio
const CASAS = []; export const estado = { fuerza: -1 };
// niveles: [grupo de cerca, grupo del medio, grupo de lejos], ya con sus materiales; M: dónde va la casa
export function casa(esc, nombre, niveles, M) { const pos = new THREE.Vector3().setFromMatrixPosition(M), N = niveles.map((g, j) => { g.updateMatrixWorld(true); const L = [], ya = new Map(); g.traverse(q => { if (!q.isMesh) return; const k = q.material; if (!ya.has(k)) ya.set(k, fundir(k)); const o = new THREE.InstancedMesh(q.geometry, k, 1); o.customDepthMaterial = q.customDepthMaterial; o.setMatrixAt(0, new THREE.Matrix4().multiplyMatrices(M, q.matrixWorld)); o.computeBoundingSphere(); /* antes de escribirle las distancias, que le arruinarían la cuenta */ o.castShadow = j === 0; o.receiveShadow = true; esc.add(o); L.push(o); }); return { L, caras:L.reduce((s,o) => s+(o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count)/3, 0) }; }); CASAS.push({ nombre, pos, N }); return N.map(n => n.caras); }
// sombra: en ese cuadro se dibuja el de cerca de todas, que es el que da la sombra (la placa igual no lo muestra de lejos)
export function repartir(cam, sombra) { for (const { pos, N } of CASAS) { const c = cam.position, d = Math.sqrt((c.x-pos.x)**2+((c.y-pos.y)*.5)**2+(c.z-pos.z)**2), f = estado.fuerza; N.forEach(({ L }, j) => { const desde = f >= 0 ? 0 : j ? CORTES[j-1] : 0, hasta = f >= 0 ? 0 : CORTES[j]||0, ve = f >= 0 ? f === j : d > desde*(1-MEDIA) && (!hasta || d < hasta*(1+MEDIA)); for (const o of L) { o.visible = ve || (sombra && j === 0); const A = o.instanceMatrix.array; const ds = !ve ? 1e6 : desde; if (A[3] !== ds || A[7] !== hasta) { A[3] = ds; A[7] = hasta; o.instanceMatrix.needsUpdate = true; } } }); } }
export const cerca = cam => CASAS.map(c => ({ n:c.nombre, d:c.pos.distanceTo(cam.position), caras:c.N.map(n => n.caras) })).sort((a,b) => a.d-b.d);
