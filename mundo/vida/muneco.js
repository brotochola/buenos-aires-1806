// Entre el muñeco de la fisica (src/muneco.js) y los huesos que se dibujan. lee(): de la postura de ahora, las once piezas. pone(): las once piezas a los huesos, mezcladas con la animacion.
import { Quaternion, Vector3 } from '../../src/lib/three.js';
import { PIEZAS } from '../../src/muneco.js';
// los huesos que no tienen pieza propia se reparten lo que giran las dos de al lado: [hueso, pieza de un lado, pieza del otro, cuanto]
const REPARTE = [['pelvis', 0, 0, 0], ['spine_01', 0, 1, .33], ['spine_02', 0, 1, .67], ['spine_03', 1, 1, 0], ['neck_01', 1, 2, .5], ['head', 2, 2, 0], ...PIEZAS.slice(3).map((p, i) => [p[0], i + 3, i + 3, 0])];
export function creaPosa(r, reposo) {
  const q0 = n => new Quaternion().fromArray(reposo[n], 3), H = PIEZAS.map(p => ({ gira: r.getObjectByName(p[0]), donde: r.getObjectByName(p[1]), inv: q0(p[0]).invert() })), L = REPARTE.map(([n, a, b, u]) => ({ o: r.getObjectByName(n), a, b, u, q0: q0(n), base: new Quaternion(), puse: new Quaternion(9) })), D = H.map(() => new Quaternion()), q = new Quaternion(), e = new Quaternion(), v = new Vector3(), pelvis = H[0].gira, pBase = new Vector3(), pPuse = new Vector3(9e9), h = n => r.getObjectByName(n), PUNTAS = ['l', 'r'].flatMap(l => [[h('thigh_' + l), h('calf_' + l), h('foot_' + l), h('ball_' + l)], [h('upperarm_' + l), h('lowerarm_' + l), h('hand_' + l), h('hand_' + l)]]), A = new Vector3(), B = new Vector3(), C = new Vector3(), K = new Vector3(), T = new Vector3(), u = new Vector3(), f = new Vector3(), d = new Vector3(), qf = new Quaternion();
  const apunta = (o, de, a) => { q.setFromUnitVectors(de.normalize(), a.normalize()); o.getWorldQuaternion(e); q.multiply(e); o.parent.getWorldQuaternion(e).invert(); o.quaternion.copy(q.premultiply(e)); o.updateMatrixWorld(true); }; // gira un hueso para que apunte a otro lado
  const TOCA = [...L, ...PUNTAS.map(p => ({ o: p[2], base: new Quaternion(), puse: new Quaternion(9) }))]; let puesto = false;
  // el mezclador de three.js no vuelve a escribir un hueso si su animacion no cambio desde el cuadro anterior: ahi seguiria lo que puso el muñeco, mezclado una y otra vez. Por eso se guarda lo que decia la animacion
  const vuelve = () => { for (let i = 0; i < TOCA.length; i++) { const { o, base, puse } = TOCA[i]; if (o.quaternion.equals(puse)) o.quaternion.copy(base); else base.copy(o.quaternion); } if (pelvis.position.equals(pPuse)) pelvis.position.copy(pBase); else pBase.copy(pelvis.position); };
  const anota = () => { for (let i = 0; i < TOCA.length; i++) TOCA[i].puse.copy(TOCA[i].o.quaternion); pPuse.copy(pelvis.position); puesto = true; };
  return {
    lee(pose) { r.updateMatrixWorld(true); for (let i = 0; i < H.length; i++) { H[i].donde.getWorldPosition(v); H[i].gira.getWorldQuaternion(q); v.toArray(pose, i * 7); q.toArray(pose, i * 7 + 3); } },
    // w: cuanto manda el muñeco, de 0 a 1
    pone(pose, w) {
      if (w <= 0) { if (puesto) { vuelve(); puesto = false; } return; } if (puesto) vuelve(); else { for (let i = 0; i < TOCA.length; i++) TOCA[i].base.copy(TOCA[i].o.quaternion); pBase.copy(pelvis.position); } for (let i = 0; i < H.length; i++) D[i].fromArray(pose, i * 7 + 3).multiply(H[i].inv);
      r.updateMatrixWorld(true); v.fromArray(pose, 0); pelvis.parent.worldToLocal(v); pelvis.position.lerp(v, w);
      for (let i = 0; i < L.length; i++) { const { o, a, b, u, q0 } = L[i]; q.copy(D[a]); if (u) q.slerp(D[b], u); q.multiply(q0); o.parent.getWorldQuaternion(e).invert(); q.premultiply(e); o.quaternion.slerp(q, w); o.updateWorldMatrix(false, false); }
      r.updateMatrixWorld(true); if (w === 1) return anota();
      // a mitad de camino entre dos posturas un pie o una mano puede pasar por abajo del piso: se lo sube derecho y se dobla la rodilla o el codo
      const piso = r.position.y + .025; for (let i = 0; i < PUNTAS.length; i++) { const [raiz, medio, fin, punta] = PUNTAS[i]; punta.getWorldPosition(C); fin.getWorldPosition(B); const falta = piso - Math.min(C.y, B.y); if (falta <= 0) continue; raiz.getWorldPosition(A); medio.getWorldPosition(K); fin.getWorldQuaternion(qf);
        const L1 = A.distanceTo(K), L2 = K.distanceTo(B); T.copy(B); T.y += falta; u.copy(T).sub(A); const l = Math.min(Math.max(u.length(), Math.abs(L1 - L2) + .02), (L1 + L2) * .999); u.normalize(); f.copy(K).sub(A); f.y += .12; f.addScaledVector(u, -f.dot(u)); if (f.lengthSq() < 1e-6) continue; f.normalize(); const c = Math.max(-1, Math.min(1, (L1 * L1 + l * l - L2 * L2) / (2 * L1 * l)));
        T.copy(A).addScaledVector(u, l); C.copy(A).addScaledVector(u, L1 * c).addScaledVector(f, L1 * Math.sqrt(1 - c * c)); apunta(raiz, K.sub(A), d.copy(C).sub(A)); medio.getWorldPosition(K); fin.getWorldPosition(B); apunta(medio, B.sub(K), d.copy(T).sub(K)); medio.getWorldQuaternion(e).invert(); fin.quaternion.copy(qf.premultiply(e)); fin.updateMatrixWorld(true); }
      anota();
    },
  };
}
