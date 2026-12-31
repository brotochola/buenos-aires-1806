// Dibujar solo lo que entra en la vista, y no recalcular lo que nadie mira.
// three.js descarta objetos enteros, pero un InstancedMesh con 400 rejas es un solo objeto: si se ve una, dibuja las 400.
//   porVista(im)      `im` sigue siendo la lista completa: la llena quien quiera, como siempre, y es la que hace sombra (lo que queda fuera de cuadro tambien la da).
//                     En la imagen la reemplaza un gemelo que lleva solo las que se ven. No hace falta tocar nada mas.
//   mirar(cam, alto)  una vez por cuadro, con la camara ya en su lugar; alto: puntos de alto del lienzo
//   recorta()         una vez por cuadro, justo antes de dibujar
//   entra(x, y, z, r) si una esfera toca la vista; entraSombra, si la toca la sombra de alguien
//   envia(a, n)        manda a la placa solo los primeros n lugares de una columna, y no la columna entera
//   fondos(si)        prende o apaga la pasada previa de las hojas
//   perezoso(o)       mientras `o` no se ve, no se recalculan las matrices de lo que tiene adentro (los huesos, sobre todo)
//   congela(o)        lo que no se mueve nunca: su matriz se calcula una sola vez, y despues ni se recorre
//   soloLoQueSeVe(e)  lo que esta apagado tampoco se recorre: su posicion se calcula al volver a prenderlo
import * as THREE from './lib/three.js';
import { MEDIA } from './detalle.js';

export const SOLO_SOMBRA = 5; // la capa de las listas completas: la camara la mira solo mientras se dibujan las sombras (dibujaSombras, en visor.js)
const LISTAS = [], VP = new THREE.Matrix4(), PM = new THREE.Matrix4(), INV = new THREE.Matrix4(), MUNDO = new Float64Array(20), SUYO = new Float64Array(20), ojo = new THREE.Vector3(), o1 = new THREE.Vector3(), UNO = new THREE.Matrix4(); let puntos = 1, camara = null;
export const deCamara = () => ({ P: MUNDO, ojo, cam: camara });

export function planos(m, P) { // izquierda, derecha, abajo, arriba y cerca
  const e = m.elements; for (let k = 0; k < 5; k++) { const s = k & 1 ? -1 : 1, i = k >> 1, a = e[3] + s * e[i], b = e[7] + s * e[4 + i], c = e[11] + s * e[8 + i], d = e[15] + s * e[12 + i], l = 1 / Math.hypot(a, b, c); P[k * 4] = a * l; P[k * 4 + 1] = b * l; P[k * 4 + 2] = c * l; P[k * 4 + 3] = d * l; }
}
export function mirar(cam, alto) { cam.updateMatrixWorld(); VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); planos(VP, MUNDO); ojo.setFromMatrixPosition(cam.matrixWorld); camara = cam; puntos = alto / (2 * Math.tan(cam.fov * Math.PI / 360)); }
export function entra(x, y, z, r) { const P = MUNDO; for (let k = 0; k < 20; k += 4) if (P[k] * x + P[k + 1] * y + P[k + 2] * z + P[k + 3] < -r) return false; return true; }
// si se ve algo de la sombra que da en el piso alguien de `alto` metros parado en x, y, z. Se prueban los pies, la cabeza y la punta: queda afuera solo si los tres estan del mismo lado de un borde. Con el sol bajo una sombra pasa de 25 m
export function entraSombra(x, y, z, alto, sol, r) { const P = MUNDO, l = Math.min(80, alto / sol.y), tx = x - sol.x * l, tz = z - sol.z * l; for (let k = 0; k < 20; k += 4) { const a = P[k], b = P[k + 1], c = P[k + 2], d = P[k + 3] + r, p = a * x + b * y + c * z + d; if (p < 0 && p + b * alto < 0 && a * tx + b * y + c * tz + d < 0) return false; } return true; }
export function envia(a, n) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }

export function porVista(im) {
  const v = new THREE.InstancedMesh(im.geometry, im.material, im.instanceMatrix.count); v.instanceMatrix.setUsage(THREE.DynamicDrawUsage); v.name = im.name; v.count = 0; v.frustumCulled = false; v.castShadow = false; v.matrixAutoUpdate = false;
  for (const k of ['geometry', 'receiveShadow', 'renderOrder', 'boundingSphere']) Object.defineProperty(v, k, { get() { if (k === 'boundingSphere' && !im.boundingSphere) im.computeBoundingSphere(); return im[k]; }, set() { } }); // siempre lo mismo que la lista: si a una le cambian el material, la otra lo toma
  Object.defineProperty(v, 'material', { get: () => im.material.userData.partes?.[1] || im.material, set() { } });
  im.layers.set(SOLO_SOMBRA); im.add(v); LISTAS.push({ im, v, f: null, E: new Float32Array(im.instanceMatrix.count * 4), T: new Float32Array(im.instanceMatrix.count * 2), ant: new Int32Array(im.instanceMatrix.count), k: -1, n: -1, ver: -1 }); return im;
}
// Si el material viene en dos partes (materiaPlanta, en materia.js), el gemelo pinta el color, y un segundo gemelo escribe antes la profundidad. Los dos comparten la lista de lugares
function fondo(q) {
  const { im, v } = q, f = q.f = new THREE.InstancedMesh(im.geometry, undefined, 1); f.instanceMatrix = v.instanceMatrix; f.name = im.name; f.frustumCulled = false; f.castShadow = false; f.matrixAutoUpdate = false; f.renderOrder = -1; f.boundingSphere = new THREE.Sphere();
  for (const [k, get] of [['geometry', () => im.geometry], ['material', () => im.material.userData.partes?.[0] || im.material]]) Object.defineProperty(f, k, { get, set() { } }); im.add(f);
}
export const fondos = si => { for (const { v, f } of LISTAS) if (f) f.visible = si && v.visible; }; // las pasadas que vuelven a dibujar la escena con otro material no los necesitan
const seVe = o => { for (; o.parent; o = o.parent) if (!o.visible) return false; return o.isScene; };
export function recorta() {
  for (const q of LISTAS) {
    const { im, v, E, T, ant } = q; if (!(v.layers.mask & 1) || !seVe(im)) continue; const n = im.count, A = im.instanceMatrix.array, ver = im.instanceMatrix.version; let igual = ver === q.ver && n === q.n;
    if (!igual) { // la esfera de cada una, en las medidas de la lista
      q.ver = ver; q.n = n; const g = im.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const { center: c, radius } = g.boundingSphere;
      for (let i = 0, k = 0, e = 0; i < n; i++, k += 16, e += 4) { E[e] = A[k] * c.x + A[k + 4] * c.y + A[k + 8] * c.z + A[k + 12]; E[e + 1] = A[k + 1] * c.x + A[k + 5] * c.y + A[k + 9] * c.z + A[k + 13]; E[e + 2] = A[k + 2] * c.x + A[k + 6] * c.y + A[k + 10] * c.z + A[k + 14];
        E[e + 3] = Math.sqrt(Math.max(A[k] ** 2 + A[k + 1] ** 2 + A[k + 2] ** 2, A[k + 4] ** 2 + A[k + 5] ** 2 + A[k + 6] ** 2, A[k + 8] ** 2 + A[k + 9] ** 2 + A[k + 10] ** 2)) * radius * 1.05 + .02;
        const de = A[k + 3], ha = A[k + 7], ac = A[k + 11]; T[i * 2] = de > 0 ? (de * (1 - MEDIA)) ** 2 : 0; T[i * 2 + 1] = Math.min(ha > 0 ? (ha * (1 + MEDIA)) ** 2 : Infinity, ac > 0 ? ac * ac : Infinity); } } // el tramo en que se ve cada una (detalle.js). Las listas vienen con margen, y lo que sobra no hace falta mandarlo
    let P = MUNDO, o = ojo; if (!im.matrixWorld.equals(UNO)) { planos(PM.multiplyMatrices(VP, im.matrixWorld), P = SUYO); o = o1.copy(ojo).applyMatrix4(INV.copy(im.matrixWorld).invert()); }
    let k = 0; const f = puntos * puntos * 4; // lo que mide menos de un punto de la pantalla tampoco se dibuja: solo titila
    for (let i = 0, e = 0; i < n; i++, e += 4) { const x = E[e], y = E[e + 1], z = E[e + 2], r = E[e + 3];
      if (P[0] * x + P[1] * y + P[2] * z + P[3] < -r || P[4] * x + P[5] * y + P[6] * z + P[7] < -r || P[16] * x + P[17] * y + P[18] * z + P[19] < -r || P[8] * x + P[9] * y + P[10] * z + P[11] < -r || P[12] * x + P[13] * y + P[14] * z + P[15] < -r) continue;
      const dx = x - o.x, dy = y - o.y, dz = z - o.z; if (r * r * f < dx * dx + dy * dy + dz * dz) continue; if (T[e >> 1] > 0 || T[(e >> 1) + 1] < Infinity) { const a = e * 4 + 12, d = (A[a] - o.x) ** 2 + ((A[a + 1] - o.y) * .5) ** 2 + (A[a + 2] - o.z) ** 2; if (d < T[e >> 1] || d > T[(e >> 1) + 1]) continue; } if (ant[k] !== i) { ant[k] = i; igual = false; } k++; }
    v.visible = k > 0; const dos = !!im.material.userData.partes; if (dos && !q.f) fondo(q); if (q.f) { q.f.visible = dos && k > 0; q.f.count = k; } if (igual && k === q.k && !im.instanceColor === !v.instanceColor) continue; q.k = v.count = k; if (!k) continue;
    const B = v.instanceMatrix.array; for (let j = 0, b = 0; j < k; j++) { let a = ant[j] * 16; for (let e = 0; e < 16; e++) B[b++] = A[a++]; } envia(v.instanceMatrix, k);
    if (im.instanceColor) { v.instanceColor ??= new THREE.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count * 3), 3).setUsage(THREE.DynamicDrawUsage); const C = im.instanceColor.array, D = v.instanceColor.array; for (let j = 0, b = 0; j < k; j++) { let a = ant[j] * 3; D[b++] = C[a++]; D[b++] = C[a++]; D[b++] = C[a++]; } envia(v.instanceColor, k); }
  }
}

const base = THREE.Object3D.prototype.updateMatrixWorld;
export const perezoso = o => { o.updateMatrixWorld = function (f) { if (this.visible) base.call(this, f); }; return o; };
// three.js recorre toda la escena en cada cuadro para rehacer las posiciones, tambien lo apagado: de 10.000 objetos, 8.000. Era 1 ms del hilo.
// enCuadro: solo en ese recorrido. Quien pide una posicion a mano (updateMatrixWorld(true), getWorldPosition) la recibe siempre al dia
let enCuadro = false; THREE.Object3D.prototype.updateMatrixWorld = function (f) { if (enCuadro && !this.visible) { if (f) this.matrixWorldNeedsUpdate = true; return; } base.call(this, f); };
export function soloLoQueSeVe(esc) { esc.updateMatrixWorld = function (f) { enCuadro = true; try { base.call(this, f); } finally { enCuadro = false; } }; }
export function congela(raiz) { raiz.traverse(o => { if (o.matrixAutoUpdate) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); raiz.updateMatrixWorld(true); raiz.updateMatrixWorld = function (f) { if (!enCuadro || f) base.call(this, f); }; }
