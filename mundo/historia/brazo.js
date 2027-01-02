// El brazo que se estira hasta una cosa, la agarra y la guarda. Va encima de la animacion del cuerpo: primero se pone el cuerpo como este (parado, caminando) y despues se corrige el brazo derecho.
// Son dos huesos (brazo y antebrazo), y el codo sale con el teorema del coseno. No crea nada en cada cuadro.
import * as THREE from '../../src/lib/three.js';
const DEDOS = ['index', 'middle', 'ring', 'pinky'], suave = t => t * t * (3 - 2 * t), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const TIEMPOS = { va: .46, agarra: .16, trae: .46, suelta: .3 }; // segundos: llegar, cerrar la mano, traerla al bolso y volver
export const TOTAL = TIEMPOS.va + TIEMPOS.agarra + TIEMPOS.trae + TIEMPOS.suelta;
export function creaBrazo(r) { // r: el cuerpo, con sus huesos
  const de = n => r.getObjectByName(n), H = ['spine_03', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r'].map(de), [TR, CL, UP, LO, MA] = H, F = DEDOS.flatMap(d => [1, 2, 3].map(i => de(`${d}_0${i}_r`))), PU = [1, 2, 3].map(i => de(`thumb_0${i}_r`)), TODOS = [...H, ...F, ...PU], guarda = TODOS.map(() => new THREE.Quaternion()); let tocado = false;
  const V = () => new THREE.Vector3(), S = V(), E = V(), W = V(), D = V(), P = V(), K = V(), A = V(), B = V(), N = V(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), antes = new THREE.Quaternion();
  const gira = (h, desde, hacia, k) => { // gira un hueso, en el mundo, para que lo que apuntaba a 'desde' apunte a 'hacia'
    Q.setFromUnitVectors(desde, hacia); if (k < 1) Q.slerp(Q1.identity(), 1 - k); h.parent.getWorldQuaternion(Q1); Q2.copy(Q1).invert().multiply(Q).multiply(Q1); h.quaternion.premultiply(Q2); h.updateMatrixWorld(true); };
  const api = {
    mano: MA, signo: 1,
    // antes de mover el cuerpo: se saca lo que se habia corregido, porque el que mueve el cuerpo no reescribe lo que no cambio
    limpia() { if (!tocado) return; for (let i = 0; i < TODOS.length; i++) TODOS[i].quaternion.copy(guarda[i]); tocado = false; },
    // despues. meta: a donde va la palma; k: cuanto manda el brazo (0 a 1); cierra: cuanto cierra la mano; lado: un vector que apunta a la derecha del cuerpo
    pone(meta, k, cierra, lado) {
      if (k <= 0) return; for (let i = 0; i < TODOS.length; i++) guarda[i].copy(TODOS[i].quaternion); tocado = true; r.updateMatrixWorld(true);
      // el hombro acompaña: la clavicula sube y se adelanta un poco hacia la cosa
      CL.getWorldPosition(A); UP.getWorldPosition(S); B.copy(S).sub(A).normalize(); D.copy(meta).sub(A).normalize(); gira(CL, B, N.copy(B).lerp(D, .22).normalize(), k);
      UP.getWorldPosition(S); LO.getWorldPosition(E); MA.getWorldPosition(W); const l1 = S.distanceTo(E), l2 = E.distanceTo(W); D.copy(meta).sub(S); let d = D.length(); D.divideScalar(d); P.copy(meta).addScaledVector(D, -.085); d = clamp(P.distanceTo(S), .18, (l1 + l2) * .995); // la palma llega a la cosa, la muñeca queda 8 cm antes
      const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), s = Math.sqrt(1 - c * c); K.set(0, -1, 0).addScaledVector(lado, .55); K.addScaledVector(D, -K.dot(D)).normalize(); // el codo, para abajo y un poco afuera
      N.copy(D).multiplyScalar(c).addScaledVector(K, s).normalize(); A.copy(E).sub(S).normalize(); gira(UP, A, N, k);
      LO.getWorldPosition(E); MA.getWorldPosition(W); P.copy(S).addScaledVector(D, d); A.copy(W).sub(E).normalize(); N.copy(P).sub(E).normalize(); gira(LO, A, N, k);
      // la mano sigue la linea del brazo, un poco levantada
      MA.getWorldPosition(W); F[3].getWorldPosition(B); A.copy(B).sub(W).normalize(); N.copy(D).addScaledVector(K, -.12).normalize(); gira(MA, A, N, k * .9);
      // los dedos: abiertos mientras va, cerrados sobre la cosa. El eje de doblar es la linea de los nudillos
      F[0].getWorldPosition(A); F[9].getWorldPosition(B); N.copy(B).sub(A).normalize(); const do_ = (-.10 + cierra * .62) * k; for (let i = 0; i < F.length; i++) { F[i].parent.getWorldQuaternion(Q1); K.copy(N).applyQuaternion(Q1.invert()); Q.setFromAxisAngle(K, do_ * api.signo); F[i].quaternion.premultiply(Q); F[i].updateMatrixWorld(true); }
    } }; return api;
}
export function curva(t, o) { // en el segundo t del gesto, deja en o: cuanto estira el brazo, cuanto cierra la mano y cuanto volvio con la cosa
  const { va, agarra, trae, suelta } = TIEMPOS; o[0] = 1; o[1] = 0; o[2] = 0; if (t < va) { o[0] = suave(t / va); return; } t -= va; if (t < agarra) { o[1] = suave(t / agarra); return; } t -= agarra; o[1] = 1; if (t < trae) { o[2] = suave(t / trae); return; } o[2] = 1; o[0] = o[1] = 1 - suave(clamp((t - trae) / suelta, 0, 1));
}
