// La escoba: palo de duraznero y una mata de paja de guinea atada, como las cuenta Wilde (docs/referencias/vecinos.md). Va en las dos manos: pasa por los dos puños y llega al piso.
import * as THREE from '../../src/lib/three.js';
const LARGO = 1.42, MATA = .44; // metros
export function mallaEscoba(materia) { // dos mallas: el palo y la paja. El origen esta en la punta de la paja, y el palo sube por y
  const azar = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })(), G = new THREE.Group(), P = [], I = [];
  const palo = new THREE.CylinderGeometry(.0115, .0135, LARGO - .2, 9, 14); { const a = palo.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i) / LARGO, n = Math.sin(y * 31) > .93 ? 1.18 : 1; a.setX(i, a.getX(i) * n + Math.sin(y * 7 + 1) * .008); a.setZ(i, a.getZ(i) * n + Math.sin(y * 5) * .006); } palo.computeVertexNormals(); palo.translate(0, .2 + (LARGO - .2) / 2, 0); }
  for (let i = 0; i < 260; i++) { // cada paja: una tira finita de tres puntas, que sale de la atadura y se abre
    const g = azar() * 6.283, r = Math.sqrt(azar()), ab = .012 + .075 * r, cu = MATA * (.86 + azar() * .14), ca = Math.cos(g), sa = Math.sin(g), an = .0022 + azar() * .0018, t = azar() * 6.283, tx = Math.cos(t) * an, tz = Math.sin(t) * an, b = P.length / 3, apl = .62; // apl: aplastada de adelante para atras, por el uso
    for (const [k, h] of [[.016 * r, 0], [.02 * r, .1], [ab * .62 + .004, .55], [ab + (azar() - .5) * .02, 1]]) { const y = MATA - cu * h; P.push(ca * k - tx, y, sa * k * apl - tz, ca * k + tx, y, sa * k * apl + tz); }
    for (let k = 0; k < 3; k++) I.push(b + k * 2, b + k * 2 + 1, b + k * 2 + 2, b + k * 2 + 2, b + k * 2 + 1, b + k * 2 + 3); }
  const paja = new THREE.BufferGeometry(); paja.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); paja.setIndex(I); paja.computeVertexNormals();
  const ata = new THREE.TorusGeometry(.021, .006, 6, 14).rotateX(Math.PI / 2).translate(0, MATA - .045, 0), ata2 = ata.clone().translate(0, .016, 0);
  for (const [g, n, c] of [[palo, 'cabo', '#7d5f3f'], [paja, 'paja', '#b99a5c'], [ata, 'cuero', '#5b4630'], [ata2, 'cuero', '#5b4630']]) { const o = new THREE.Mesh(g, materia(n, c, '#d39a2c', { suelto: 1, alto: 1 })); o.castShadow = o.receiveShadow = true; G.add(o); } return G;
}
const a = new THREE.Vector3(), b = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
// pone la escoba en las manos de s: por los dos puños, y corrida a lo largo para que la paja toque el piso
export function agarraEscoba(V, s, o) { V.donde(s, 'puño', a); V.donde(s, 'puño_l', b); if (a.y < b.y) { o.position.copy(a); a.copy(b); b.copy(o.position); } a.sub(b).normalize(); const k = Math.max(0, b.y - .015) / Math.max(a.y, .25); o.position.copy(b).addScaledVector(a, -Math.min(k, LARGO - .1)); o.quaternion.setFromUnitVectors(Y, a); }
