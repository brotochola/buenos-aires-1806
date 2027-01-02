// La pollera de las que se arrodillan o se sientan en el suelo. La tela iba cosida a la cadera: al sentarse, el ruedo se hundia en la tierra y las rodillas quedaban al aire.
// Aca se le suman al esqueleto treinta huesos colgados de la cadera, diez alrededor por tres de alto. Mientras nadie los mueve van duros con la cadera, y la pollera queda igual que antes, punto por punto.
// Un gesto armado al cargar (clipsDe, en mundo/pulperia/posturas.js) llama a pollera(E) al final, y la tela cubre los muslos, cae en las rodillas y se apoya en el suelo.
//   ponFalda(raiz)     una vez por modelo, recien bajado: suma los huesos a los esqueletos
//   pesaFalda(G, raiz) a cada malla con pollera: le pasa a esos huesos lo que colgaba de la cadera
import * as THREE from '../../src/lib/three.js';
const K = 10, F = 3, PI = Math.PI, TAU = PI * 2, nombre = (k, f) => `falda_${k}_${f}`, V = () => new THREE.Vector3(), M = () => new THREE.Matrix4();
const FILAS = [.34, .68, 1], DATOS = new WeakMap(); // a que altura va cada fila: 0 la cintura, 1 el ruedo
const X = ['getX', 'getY', 'getZ', 'getW'];
// como se mide la pollera: en metros, desde la cadera, con los ejes de la persona
function medidas(raiz) { let o = null; raiz.traverse(q => { if (q.isSkinnedMesh && /^abajo/.test(q.name)) o = q; }); if (!o) return null; const S = o.skeleton, p = S.bones.findIndex(b => b.name === 'pelvis'), inv = S.boneInverses[p], e = inv.elements, s = Math.hypot(e[0], e[1], e[2]), c = V().setFromMatrixPosition(M().copy(inv).invert()); return { o, p, inv, s, c }; }

export function ponFalda(raiz) {
  const m = medidas(raiz); if (!m) return; const { o, inv, s, c } = m, P = o.geometry.attributes.position, v = V(); let y0 = 1e9, y1 = -1e9; const L = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(c).multiplyScalar(s).toArray(L, i * 3); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
  // cada hueso, en el medio de los puntos que va a llevar; la fila de arriba de todo es la cintura, que no se mueve
  const N = Array.from({ length: F + 1 }, () => Array.from({ length: K }, () => [0, 0, 0, 0]));
  for (let i = 0; i < P.count; i++) { const x = L[i * 3], y = L[i * 3 + 1], z = L[i * 3 + 2], t = (y1 - y) / (y1 - y0), a = Math.atan2(x, z) / TAU * K; [0, ...FILAS].forEach((h, f) => { const w = Math.max(0, 1 - Math.abs(t - h) / .09); if (w) for (let k = 0; k < K; k++) { const d = Math.abs(a - k - Math.round((a - k) / K) * K), u = w * Math.max(0, 1 - d); if (u) { const n = N[f][k]; n[0] += x * u; n[1] += y * u; n[2] += z * u; n[3] += u; } } }); }
  const R = N.map(f => f.map(n => V().set(n[0], n[1], n[2]).divideScalar(n[3] || 1))), gira = M().extractRotation(M().copy(inv).invert()).invert(), D = { y0, y1, s, c, R, marco: R.map((_, f) => R[f].map((_, k) => marco(R, k, f).invert())), huesos: [] }; // gira: los ejes de la persona, vistos desde el hueso de la cadera
  const SK = new Set(); let pelvis = null; raiz.traverse(q => { if (q.isSkinnedMesh) SK.add(q.skeleton); if (q.isBone && q.name === 'pelvis') pelvis = q; });
  for (let f = 1; f <= F; f++) for (let k = 0; k < K; k++) { const b = new THREE.Bone(), l = M().makeTranslation(R[f][k].x, R[f][k].y, R[f][k].z).premultiply(gira); b.name = nombre(k, f - 1); l.decompose(b.position, b.quaternion, b.scale); b.scale.set(1, 1, 1); pelvis.add(b); b.updateMatrix(); D.huesos.push(b.matrix.clone());
    for (const S of SK) { const p = S.bones.findIndex(q => q.name === 'pelvis'); S.bones.push(b); S.boneInverses.push(M().copy(b.matrix).invert().multiply(S.boneInverses[p])); } }
  for (const S of SK) S.init(); DATOS.set(raiz, D); pelvis.userData.falda = true;
}

// reparte lo que llevaba la cadera entre los cuatro huesos que rodean a cada punto. Lo que llevaban las piernas queda como estaba. cuales(i): si ese punto es de la pollera
export function pesaFalda(G, raiz, cuales = () => true) {
  const D = DATOS.get(raiz); if (!D) return; const { p, o } = medidas(raiz), n0 = o.skeleton.bones.findIndex(b => b.name === nombre(0, 0)), P = G.attributes.position, J = G.attributes.skinIndex, W = G.attributes.skinWeight, v = V(), I = new Uint8Array(P.count * 4), Q = new Float32Array(P.count * 4), ij = [0, 0, 0, 0], t4 = [];
  for (let i = 0; i < P.count; i++) { for (let e = 0; e < 4; e++) { I[i * 4 + e] = J[X[e]](i); Q[i * 4 + e] = W[X[e]](i); } if (!cuales(i)) continue; let w = 0; t4.length = 0; for (let e = 0; e < 4; e++) { const q = Q[i * 4 + e]; if (!q) continue; if (I[i * 4 + e] === p) w += q; else t4.push([I[i * 4 + e], q]); } if (!w) continue;
    v.fromBufferAttribute(P, i).sub(D.c).multiplyScalar(D.s); const t = (D.y1 - v.y) / (D.y1 - D.y0), a = ((Math.atan2(v.x, v.z) / TAU * K) % K + K) % K, k = Math.floor(a), u = a - k; let f = 0; while (f < F - 1 && t > FILAS[f]) f++; const h0 = f ? FILAS[f - 1] : .06, g = Math.min(1, Math.max(0, (t - h0) / (FILAS[f] - h0)));
    const pon = (h, q) => { if (q > .004) t4.push([h, q * w]); }; if (f) { pon(n0 + (f - 1) * K + k, (1 - g) * (1 - u)); pon(n0 + (f - 1) * K + (k + 1) % K, (1 - g) * u); } else pon(p, 1 - g); pon(n0 + f * K + k, g * (1 - u)); pon(n0 + f * K + (k + 1) % K, g * u);
    t4.sort((x, y) => y[1] - x[1]); t4.length = Math.min(4, t4.length); const s = t4.reduce((x, y) => x + y[1], 0); for (let e = 0; e < 4; e++) { I[i * 4 + e] = t4[e]?.[0] ?? 0; Q[i * 4 + e] = t4[e] ? t4[e][1] / s : 0; } }
  G.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(Q, 4));
}

const a_ = V(), b_ = V(), n_ = V(); // los ejes de la tela en un lugar: hacia afuera, hacia abajo y a lo largo del ruedo
function marco(R, k, f) { a_.copy(R[f][(k + 1) % K]).sub(R[f][(k + K - 1) % K]); b_.copy(R[Math.min(F, f + 1)][k]).sub(R[Math.max(0, f - 1)][k]).normalize(); n_.crossVectors(a_, b_).normalize(); a_.crossVectors(b_, n_); return M().makeBasis(n_.clone().negate(), b_.clone(), a_.clone().negate()); }

// donde va cada fila, de sentada sobre los talones y de erguida sobre las rodillas: [adelante, alto], [al costado, alto], [atras, alto], en metros desde la cadera; el alto, desde el suelo
const SENTADA = [[[.21, .325], [.235, .27], [.23, .25]], [[.475, .195], [.35, .115], [.36, .14]], [[.60, .030], [.47, .028], [.46, .030]]], ERGUIDA = [[[.17, .38], [.23, .37], [.20, .37]], [[.215, .17], [.30, .17], [.37, .19]], [[.31, .030], [.40, .030], [.54, .030]]];
const ALTO = [.285, .51, .905], mezcla = (a, b, k) => a + (b - a) * k, suave = t => (t = Math.min(1, Math.max(0, t)), t * t * (3 - 2 * t));
// acomoda la pollera a la postura que ya tiene el cuerpo. E: esqueleto(), de posturas.js
const PALOS = [['thigh_l', 'calf_l', .125, .105], ['thigh_r', 'calf_r', .125, .105], ['calf_l', 'foot_l', .105, .075], ['calf_r', 'foot_r', .105, .075]];
export function pollera(E, raiz) {
  const D = DATOS.get(raiz); if (!D) return; const H = E.H, W = H.pelvis.matrixWorld, c = E.pos('pelvis', V()), h = c.y, s = suave((h - ALTO[0]) / (ALTO[1] - ALTO[0])), p = suave((h - ALTO[1]) / (ALTO[2] - ALTO[1])), T = [[], [], [], []], v = V(), A = V(), B = V(), q = V();
  for (let k = 0; k < K; k++) { const g = k / K * TAU, co = Math.cos(g), se = Math.sin(g), ad = co > 0 ? 0 : 2, wl = se * se; T[0].push(V().copy(D.R[0][k]).applyMatrix4(EJES(W, D)));
    for (let f = 0; f < F; f++) { const L = [SENTADA, ERGUIDA].map(t => { const [r, y] = t[f][ad], [rl, yl] = t[f][1]; return [se * rl, y * (1 - wl) + yl * wl, co * r]; }), o = V().set(c.x + mezcla(L[0][0], L[1][0], s), mezcla(L[0][1], L[1][1], s), c.z + mezcla(L[0][2], L[1][2], s));
      if (p > 0) o.lerp(v.copy(D.R[f + 1][k]).applyMatrix4(EJES(W, D)), p); o.y = Math.max(o.y, .03);
      for (let vez = 0; vez < 2; vez++) for (const [a, b, ra, rb] of PALOS) { E.pos(a, A); E.pos(b, B); B.sub(A); const t = Math.min(1, Math.max(0, q.copy(o).sub(A).dot(B) / B.lengthSq())); q.copy(o).sub(A).addScaledVector(B, -t); const d = q.length(), r = mezcla(ra, rb, t) * (p === 1 ? 0 : 1); if (d < r) { q.x += se * .05; q.z += co * .05; q.y = Math.max(q.y, 0); q.normalize(); o.addScaledVector(q, r - d); } }
      o.y = Math.max(o.y, .03); T[f + 1].push(o); } }
  W_.copy(W).invert(); for (let f = 1; f <= F; f++) for (let k = 0; k < K; k++) { const b = H[nombre(k, f - 1)], m = marco(T, k, f).multiply(D.marco[f][k]); m.setPosition(T[f][k]); m.premultiply(W_).decompose(b.position, b.quaternion, v); b.updateMatrixWorld(true); }
}
// de metros desde la cadera, como fue cosida, a donde la lleva la cadera ahora
const W_ = M(), e_ = M(), EJES = (W, D) => { const b = D.huesos[0], R = D.R[1][0]; return e_.copy(W).multiply(t_.copy(b).multiply(u_.makeTranslation(-R.x, -R.y, -R.z))); }, t_ = M(), u_ = M();
