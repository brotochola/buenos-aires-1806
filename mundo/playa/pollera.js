// La pollera ya caida de una mujer arrodillada en el piso. La tela se calculo una sola vez, sin navegador (taller/polleras.mjs); aca se arma la malla y se la cuelga de los huesos.
import * as THREE from '../../src/lib/three.js';
import { decimales } from '../vida/vida.js';
import { HUESOS } from './lavanderas_gestos.js';
// D: polleras.bin, leido con partes.js. uv y indice: los de la pollera del modelo, que es la misma tela
export function mallaCaida(D, q, uv, indice) {
  const k = q + '_cerca_', p = D[k + 'p'], n = p.length / 3, g = new THREE.BufferGeometry(), J = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) J[i] = i & 3;
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, x => x / 20000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(D[k + 'n'], 3, true)); g.setAttribute('uv', uv); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(D[k + 'w'], 4, true)); g.setIndex(indice); return decimales(g);
}
// el esqueleto de la tela: los mismos huesos del cuerpo, contados desde la postura en que cayo. r: el cuerpo, todavia de pie y sin mover de lugar
export function esqueletoCaido(D, q, r) {
  const raiz = r.getObjectByName('Root'), B = [...HUESOS.map(n => r.getObjectByName(n)), raiz]; r.updateMatrixWorld(true);
  return new THREE.Skeleton(B, [...D.info[q].huesos.map(e => new THREE.Matrix4().fromArray(e).invert()), raiz.matrixWorld.clone().invert()]);
}
// el corpiño, que le cierra la espalda (taller/cuerpos.mjs). C: cuerpos.bin
export function mallaCorpino(C, q) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(C[q + '_p'], x => x / 20000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(C[q + '_n'], 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(C[q + '_uv'], 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(C[q + '_si'], 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(C[q + '_sw'], 4, true)); g.setIndex(new THREE.BufferAttribute(C[q + '_i'], 1)); return decimales(g);
}
// los huesos de o, contados desde donde estan ahora: con la persona de pie
export const esqueletoDePie = o => new THREE.Skeleton(o.skeleton.bones, o.skeleton.bones.map(h => h.matrixWorld.clone().invert()));
