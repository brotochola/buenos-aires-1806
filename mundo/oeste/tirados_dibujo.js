// El dibujo de lo que esta tirado por el campo (tirados.js). Cada clase tiene dos listas: las que nadie movio, cuya sombra se guarda con la de lo quieto, y las que alguien corrio, que la hacen en cada cuadro.
import * as THREE from '../../src/lib/three.js';
import { porVista } from '../../src/dibujo/recorte.js';
import { MAXT } from './tirados.js';
const VER = 115, PASO = 6;
// L: la lista; malla(que): { g, m, mundo } con la geometria, el material y el acomodo de cada clase
export function dibujaTirados({ L, grupo, malla }) {
  const { N, que, E } = L, P = L.P.slice(), movio = new Uint8Array(N), cerca = new Int32Array(N), T = {}, p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(), m0 = new THREE.Matrix4(); let n = 0, cx = 1e9, cz = 1e9, ver = -1, queda = 0;
  const lista = (m, tope, mueve) => { const o = new THREE.InstancedMesh(m.g, m.m, tope); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.count = 0; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; o.name = 'tirado'; if (mueve) o.userData.mueve = mueve; grupo.add(o); return porVista(o); };
  const cuantas = {}; for (const q of que) cuantas[q] = (cuantas[q] || 0) + 1; for (const q in cuantas) { const m = malla(q); if (m) T[q] = { a: lista(m, Math.min(cuantas[q], 160), 0), b: lista(m, Math.min(cuantas[q], MAXT), 1.2), mundo: m.mundo }; } const LISTAS = Object.values(T), DE = que.map(q => T[q]);
  const pon = (t, o) => { if (o.count >= o.instanceMatrix.count) return; if (t.mundo) m0.multiply(t.mundo); m0.toArray(o.instanceMatrix.array, o.count++ * 16); }, manda = o => { o.visible = o.count > 0; if (o.visible) o.instanceMatrix.needsUpdate = true; };
  // A y B: la columna en los dos ultimos pasos. Devuelve si alguna dejo su lugar en este cuadro: hay que rehacer la sombra de lo quieto
  return { T, P, cuadro(A, B, mez, ojo) {
    const camina = (ojo.x - cx) ** 2 + (ojo.z - cz) ** 2 > PASO * PASO, cambio = B[0] !== ver; if (cambio) { ver = B[0]; queda = 4; } if (!camina && !queda) return false; if (queda) queda--; const u = Math.min(1, mez); let salio = false;
    if (camina) { cx = ojo.x; cz = ojo.z; n = 0; for (let i = 0, k = 0; i < N; i++, k += 7) if (DE[i] && (P[k] - cx) ** 2 + (P[k + 2] - cz) ** 2 < VER * VER) cerca[n++] = i; }
    for (let s = 0, o = 1; s < MAXT; s++, o += 8) { const i = B[o] - 1; if (i < 0) continue; const k = i * 7, a = A[o] === B[o] ? A : B, d = a[o + 4] * B[o + 4] + a[o + 5] * B[o + 5] + a[o + 6] * B[o + 6] + a[o + 7] * B[o + 7] < 0 ? u - 1 : 1 - u;
      if (!movio[i]) { if (Math.abs(B[o + 1] - L.P[k]) + Math.abs(B[o + 2] - L.P[k + 1]) + Math.abs(B[o + 3] - L.P[k + 2]) < .004) continue; movio[i] = 1; salio = true; } for (let c = 0; c < 3; c++) P[k + c] = a[o + 1 + c] + (B[o + 1 + c] - a[o + 1 + c]) * u; for (let c = 3; c < 7; c++) P[k + c] = a[o + 1 + c] * d + B[o + 1 + c] * u; }
    const todo = camina || salio; for (const t of LISTAS) { t.b.count = 0; if (todo) t.a.count = 0; }
    for (let j = 0; j < n; j++) { const i = cerca[j]; if (!todo && !movio[i]) continue; const k = i * 7, t = DE[i]; p0.set(P[k], P[k + 1], P[k + 2]); q0.set(P[k + 3], P[k + 4], P[k + 5], P[k + 6]).normalize(); m0.compose(p0, q0, s0.setScalar(E[i])); pon(t, movio[i] ? t.b : t.a); }
    for (const t of LISTAS) { manda(t.b); if (todo) manda(t.a); } return salio; } };
}
