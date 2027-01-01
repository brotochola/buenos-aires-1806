// Lo que al modelo de la plaza (plaza.glb, que sale de blender/plaza.py) se le corrige al cargarlo.
//
// 1) separa(): dos caras en el mismo plano titilan al mover la camara, porque a cada punto de la pantalla le toca una o la otra por el redondeo. En la plaza habia 1.700 m2 asi: la punta de una tapia
//    contra la casa de al lado, el zocalo gris contra la cal, la Recova por dentro y por fuera. Cada material de la lista corre sus caras dos o tres centimetros, para adentro o para afuera, y gana siempre el mismo.
//    pruebas/encimadas.mjs las cuenta, ya corridas.
// 2) pasaje(): entre la punta del puente y el patio del Fuerte no habia piso: se caminaba en el aire y abajo se veia el foso.
import * as THREE from '../lib/three.js';

const CORRE = { // edificio: { material: [las caras de los costados, las que miran para arriba] } en metros. Mas: para afuera; menos: para adentro
  casas: { vereda: [-.035, 0], tapia: [-.02, 0], cal_gris: [0, -.015], cal_ocre: [0, -.03], cal_rosa: [0, -.045], ladrillo: [0, -.06] }, // los cuatro colores son las casas pegadas: se pisan en lo alto de la pared medianera
  cabildo: { losa: [.02, .015], cal_interior: [-.02, -.015], azotea: [-.02, 0] }, recova: { cal_interior: [-.02, -.015] },
  iglesias: { cal_gris: [.03, 0], vereda: [-.02, 0] }, fuerte: { cal_gris: [.03, 0], losa: [.02, 0] }, pulperia: { vereda: [-.02, 0] },
  mercado: { tela: [0, .01], tela_roja: [0, .01], tela_azul: [0, .01], tela_cruda: [0, .01] } };
// lee(i, e) y normal(i, e): la coordenada e del punto i. escala: cuantos metros mide uno del modelo. Devuelve las posiciones nuevas, o null si a ese material no le toca
export function separa(edificio, material, n, lee, normal, escala) {
  const c = CORRE[edificio]?.[material]; if (!c) return null; const P = new Float32Array(n * 3), l = c[0] / escala, a = c[1] / escala, E = new Map(), r = 2000 * escala, clave = i => Math.round(lee(i, 0) * r) + ',' + Math.round(lee(i, 1) * r) + ',' + Math.round(lee(i, 2) * r);
  // en una esquina se juntan dos caras: se corren las dos juntas, y el de arriba con ellas. Si cada una fuera por su lado quedaria una rendija. E: para donde miran las caras de costado que se tocan en cada punto
  if (l) for (let i = 0; i < n; i++) { const x = normal(i, 0), y = normal(i, 1), z = normal(i, 2), h = Math.hypot(x, z); if (Math.abs(y) >= .2 || !h) continue; const k = clave(i), L = E.get(k); if (!L) E.set(k, [[x / h, z / h]]); else if (!L.some(q => q[0] * x / h + q[1] * z / h > .9)) L.push([x / h, z / h]); }
  for (let i = 0; i < n; i++) { const x = normal(i, 0), y = normal(i, 1), z = normal(i, 2), h = Math.hypot(x, z), lado = Math.abs(y) < .2 && h; let dx = lado ? x / h : 0, dz = lado ? z / h : 0; for (const q of E.get(clave(i)) || []) if (Math.abs(q[0] * dx + q[1] * dz) < .5) { dx += q[0]; dz += q[1]; } P[i * 3] = lee(i, 0) + dx * l; P[i * 3 + 1] = lee(i, 1) + (y > .9 ? a : 0); P[i * 3 + 2] = lee(i, 2) + dz * l; } return P;
}
export function separaMalla(o, edificio, material) {
  const g = o.geometry, p = g.attributes.position, m = g.attributes.normal, C = ['getX', 'getY', 'getZ'], P = separa(edificio, material, p.count, (i, e) => p[C[e]](i), (i, e) => m[C[e]](i), o.matrixWorld.getMaxScaleOnAxis()); if (P) g.setAttribute('position', new THREE.BufferAttribute(P, 3));
}

// El piso del pasaje: ladrillo al nivel del puente, que baja hasta el del patio en los ultimos tres metros, apoyado en un macizo que llega al fondo del foso. Los costados quedan metidos en las paredes
export const PISO_PASAJE = { x0: 5, x1: 12.85, y: .12, z0: 114.15, z1: 118, z2: 121.05 };
const corrido = x => (PISO_PASAJE.x0 - x) * .0204; // la puerta esta un grado girada, como todo ese frente
function caja(C) { const P = [], N = [], a = new THREE.Vector3(), b = new THREE.Vector3(); for (const q of C) { const [A, B, , D] = q; a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).cross(b.set(D[0] - A[0], D[1] - A[1], D[2] - A[2])).normalize(); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...q[i]); N.push(a.x, a.y, a.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(P.slice(0, P.length / 3).map((_, i) => i)); return g; }
export function pasaje(escena) {
  const { x0, x1, y, z0, z1, z2 } = PISO_PASAJE, f = x => z0 + corrido(x), color = {}; escena.traverse(o => { if (o.isMesh) color[o.material.name] ??= o.material; });
  const pone = (n, C) => { const o = new THREE.Mesh(caja(C), color[n]); o.name = 'fuerte__' + n; escena.add(o); o.updateMatrixWorld(true); };
  pone('vereda', [[[x0, y, z1], [x1, y, z1], [x1, y, f(x1)], [x0, y, f(x0)]], [[x0, -.01, z2], [x1, -.01, z2], [x1, y, z1], [x0, y, z1]], [[x0, y, f(x0)], [x1, y, f(x1)], [x1, -.06, f(x1)], [x0, -.06, f(x0)]], [[x0, -.4, z1], [x0, -.4, z2], [x0, -.01, z2], [x0, y, z1]], [[x1, y, z1], [x1, -.01, z2], [x1, -.4, z2], [x1, -.4, z1]]]);
  const d = .02; pone('ladrillo_fuerte', [[[x0, -.05, f(x0) + d], [x1, -.05, f(x1) + d], [x1, -3.4, f(x1) + d], [x0, -3.4, f(x0) + d]]]);
}
