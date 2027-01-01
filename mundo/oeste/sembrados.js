// Lo sembrado, en hileras: en las quintas, canteros de cebolla y de habas. El trigo recien nacido es pasto: esta en pasto.js.
// Las plantas son de mundo/plantas/mallas.js. A los pies va la planta entera (a), a unos pasos una simple (b), y mas lejos una foto de un metro veinte de hilera (s).
// Cual de las tres se ve lo decide la placa, en cada cuadro (detalle.js). Aca se arman las listas, con margen, y de a pedacitos.
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { materiaPlanta, cargaTextura } from '../../src/dibujo/materia.js';
import { suelo } from '../../src/terreno.js';
import { A } from '../../src/ajustes.js';
import { porVista, SOLO_SOMBRA } from '../../src/dibujo/recorte.js';
import { tramo, F0, F1, ADELANTA, encarga, yaMismo, deAntemano, tomada, LISTA } from '../../src/dibujo/detalle.js';
import { via, H2, ruido, cauce, laguna } from './relieve.js';
import { hechoEnPlaza, parcelaEn, enCasa } from './campo.js';
import { malla, matPlanta } from '../plantas/mallas.js';
const LA = 12, LARGO = 1.2, ENTRE = Math.PI * 2 / 8.976, CANTERO = 7, RALO = 36; // un surco cada 70 cm, igual que los del piso (materia.js); de cada siete, uno queda libre para pasar
const QUE = ['cebolla', 'haba'], CERCA = { cebolla: 4, haba: 5 }, MEDIO = { cebolla: 12, haba: 15 }; // metros hasta donde llega cada modelo, en Alta. Los mueven los controles de plantas enteras y simples

export async function ponerSembrados(G, usoEn, px, conFina, canteros = []) { // canteros: los del fondo de las casas del centro (mundo/ciudad/fondos.js)
  const [J, tx] = await Promise.all([fetch(SITIO + 'mundo/oeste/huerta.json').then(r => r.json()), cargaTextura(SITIO + 'mundo/oeste/tex/huerta.webp')]); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true;
  const mat = conFina(new THREE.MeshStandardMaterial({ map: tx, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true }), () => materiaPlanta(tx, { viento: .03, corte: .4, rugosa: .95, ambiente: .4, enDos: true })) /* mate: a contraluz la hoja brillosa se veia blanca */;
  const geo = (p, n, u, e, c, i) => { const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(p, 3)); g.setAttribute('normal', F(n, 3)); g.setAttribute('uv', F(u, 2)); g.setAttribute('ext', F(e, 2)); g.setAttribute('color', F(c, 3)); g.setIndex(i); return g; };
  // la foto: una tarjeta a lo largo de la hilera y dos cruzadas, para cuando se mira de punta
  const tarjeta = q => { const { alto, foto: [u0, v0, du, dv] } = J.meta[q], P = [], N = [], U = [], E = [], C = [], I = [], una = (x0, z0, x1, z1, a, b) => { const n = P.length / 3, l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l * .3, nz = (x1 - x0) / l * .3; for (const [x, z, y, u] of [[x0, z0, 0, a], [x1, z1, 0, b], [x1, z1, 1, b], [x0, z0, 1, a]]) { P.push(x, y * alto, z); N.push(nx, .95, nz); U.push(u0 + du * (.004 + u * .992), 1 - v0 - dv * (.996 - y * .99)) /* la textura entra con el arriba arriba */; E.push(y * alto * 2, .38 + .22 * y); C.push(1, 1, 1); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    una(-.6, 0, .6, 0, 0, 1); const w = .25; una(-.3, -w, -.3, w, 0, w / .6); una(.3, w, .3, -w, .5, .5 + w / .6); return geo(P, N, U, E, C, I); };
  const TOPE = { a: 3000, b: 14000, s: 16000 }, B = {}, lista = (g, tope, m = mat) => { const o = new THREE.InstancedMesh(g, m, tope); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(tope * 3), 3); o.otra = new Float32Array(tope * 16); o.otroC = new Float32Array(tope * 3); o.m = o.count = 0; o.visible = false; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage); G.add(o); return o; };
  for (const q of QUE) { for (const v of 'abs') { const o = v === 's' ? lista(tarjeta(q), TOPE.s) : lista(malla(q + 0, v === 'a' ? 'cerca' : 'medio'), TOPE[v], matPlanta()); o.receiveShadow = true; B[q + v] = porVista(o); } const o = B[q + 'x'] = lista(B[q + 'b'].geometry, 6000, B[q + 'b'].material); o.castShadow = true; o.layers.set(SOLO_SOMBRA); } // x: la que da sombra, siempre la simple

  // que hay en cada casillero: [x, y, z, a lo largo de x?, cual, tamano, claro, surco]
  const mapa = new Map(), V4 = [0, 0, 0, 0], NADA = [];
  const enFondo = new Map(); for (const q of canteros) for (let i = Math.floor(q[0] / LA); i <= Math.floor(q[1] / LA); i++) for (let j = Math.floor(q[2] / LA); j <= Math.floor(q[3] / LA); j++) { const k = i + ',' + j; enFondo.has(k) ? enFondo.get(k).push(q) : enFondo.set(k, [q]); }
  const fondo = (i, j, Q) => { const L = []; for (const [x0, x1, z0, z1, alX, s] of Q) { const [a0, a1, b0, b1] = alX ? [z0, z1, x0, x1] : [x0, x1, z0, z1], e0 = .74 + H2(s, 1, 44) * .26; for (let a = a0 + ENTRE / 2, k = 0; a < a1; a += ENTRE, k++) for (let b = b0 + LARGO / 2; b < b1; b += LARGO) { const X = alX ? b : a, Z = alX ? a : b; if (Math.floor(X / LA) !== i || Math.floor(Z / LA) !== j || H2(X * 7, Z * 7, 41) < .07) continue; L.push(X, suelo(X, Z) - .015, Z, alX ? 1 : 0, k * 2 < (a1 - a0) / ENTRE ? s % 2 : (s >> 1) % 2, e0 * (.9 + H2(X * 5, Z * 5, 45) * .2), .84 + H2(X * 3, Z * 3, 45) * .30, k); } } return L; };
  function* casillero(i, j) {
    const Q = enFondo.get(i + ',' + j); if (Q) return fondo(i, j, Q); let hay = false; for (let a = 1; a < 12 && !hay; a += 3) for (let b = 1; b < 12; b += 3) { const u = usoEn(i * LA + a, j * LA + b); if (Math.max(px[u + 1], px[u + 2]) > 168) { hay = true; break; } } if (!hay) return NADA; const L = [];
    for (const alX of [false, true]) { const p0 = (alX ? j : i) * LA, q0 = (alX ? i : j) * LA; for (let k = Math.ceil((p0 - ENTRE / 4) / ENTRE); ; k++) { const s = (k + .25) * ENTRE; if (s >= p0 + LA) break; yield; for (let m = 0; m < LA / LARGO; m++) { const t = q0 + (m + .5) * LARGO, X = alX ? t : s, Z = alX ? s : t, u = usoEn(X, Z), g = px[u + 1], b = px[u + 2]; if (px[u] || Math.max(g, b) <= 168 || (b >= g) !== alX) continue;
      const P = parcelaEn(X, Z); if (P?.cul !== 'huerta') continue; const c = Math.floor(k / CANTERO), h = H2(k * 3 + (alX ? 7 : 0), Math.round(t / LARGO), 41); const r = H2(c, P.n, 43); if (((k % CANTERO) + CANTERO) % CANTERO === 0 || h < .035 || r > .97) continue; const q = r < .48 ? 0 : 1, e = .70 + H2(c, P.n, 44) * .34 + (ruido(X * .3, Z * .3, 78) - .5) * .3; // un cantero cada tanto queda en descanso
      if (hechoEnPlaza(X, Z) || enCasa(X, Z, .8) || cauce(X, Z) > .1 || laguna(X, Z) > .05) continue; via(X, Z, V4, 0); if (V4[2] && Math.abs(V4[0]) - V4[2] < 1.5) continue;
      L.push(X, suelo(X, Z) - .015, Z, alX ? 1 : 0, q, e, .84 + H2(Math.round(t / LARGO), k, 45) * .30, k); } } } return L;
  }
  // un casillero, listo para copiar: por cada cosa, la matriz y el color de sus plantas y de sus fotos, y a que renglon pertenece cada planta
  function* arma(L) {
    const S = L.length / 8, P = {}, F = new Float32Array(S), fin = new Float32Array(S), mete = (A, C, n, x, y, z, g, e, f) => { const c = Math.cos(g) * e, s = Math.sin(g) * e; A.set([c, 0, -s, 0, 0, e, 0, 0, s, 0, c, 0, x, y, z, 1], n * 16); C.fill(f, n * 3, n * 3 + 3); };
    for (const [k, q] of QUE.entries()) { const de = []; for (let a = 0; a < S; a++) if (L[a * 8 + 4] === k) de.push(a); if (!de.length) continue; const { paso } = J.meta[q], N = Math.round(LARGO / paso), p = P[q] = { de, N, M: new Float32Array(de.length * N * 16), C: new Float32Array(de.length * N * 3), Ms: new Float32Array(de.length * 16), Cs: new Float32Array(de.length * 3) };
      for (const [i, a] of de.entries()) { const b = a * 8, x = L[b], y = L[b + 1], z = L[b + 2], alX = L[b + 3], e = L[b + 5], f = L[b + 6]; mete(p.Ms, p.Cs, i, x, y, z, alX ? 0 : Math.PI / 2, e, f); for (let e_ = 0; e_ < 3; e_++) { p.Ms[i * 16 + e_] /= e; p.Ms[i * 16 + 8 + e_] /= e; }
        for (let n = 0; n < N; n++) { const h = H2(x * 40 + n, z * 40, 46), r = H2(x * 40 + n, z * 40, 47), s = (n + .5) * paso - LARGO / 2 + (h - .5) * paso * .35, l = (r - .5) * .07; mete(p.M, p.C, i * N + n, x + (alX ? s : l), y, z + (alX ? l : s), h * 40, e * (.82 + r * .34), f * (.9 + h * .2)); } if (i % 30 === 29) yield; } }
    for (let a = 0; a < S; a++) { const x = L[a * 8], z = L[a * 8 + 2], h = H2(x * 3, z * 3, 48); F[a] = 1 + ADELANTA * (H2(x * 3, z * 3, 51) * 2 - 1); fin[a] = L[a * 8 + 7] & 1 ? RALO * (.85 + h * .3) : 1e3 + h; } return { L, S, P, F, fin }; // de lejos, un surco si y uno no: el que se va, se va achicando
  }
  const PASO = 2, va = new THREE.Vector3(), uP = new THREE.Vector3(1e9, 0, 0), uS = new THREE.Vector3(1e9, 0, 0); let nueva = false;
  function* llena(de, LEJOS) {
    const c = de.clone(), ci = Math.floor(c.x / LA), cj = Math.floor(c.z / LA), R = Math.ceil((LEJOS + PASO) / LA), T = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const d = Math.hypot(Math.max(0, Math.abs((ci + i + .5) * LA - c.x) - LA / 2), Math.max(0, Math.abs((cj + j + .5) * LA - c.z) - LA / 2)); if (d < LEJOS + PASO) T.push([d, ci + i, cj + j]); } T.sort((a, b) => a[0] - b[0]);
    const nuevos = []; for (const [d, i, j] of T) { const k = i + ',' + j; if (!mapa.has(k)) nuevos.push([k, i, j]); } for (const [k, i, j] of nuevos) { const L = yield* casillero(i, j); mapa.set(k, L.length ? yield* arma(L) : null); yield; }
    for (const k in B) B[k].m = 0; const kA = A.plantaEntera / 34, kB = A.plantaSimple / 120, copia = (o, M, C, a, desde, hasta, achica) => { if (o.m >= o.instanceMatrix.count) return; const n = o.m++, X = o.otra, K = o.otroC, p = n * 16, q = a * 16; for (let e = 0; e < 16; e++) X[p + e] = M[q + e]; tramo(X, p, desde, hasta, achica); K[n * 3] = C[a * 3]; K[n * 3 + 1] = C[a * 3 + 1]; K[n * 3 + 2] = C[a * 3 + 2]; };
    for (const [d0, i, j] of T) { const g = mapa.get(i + ',' + j); if (!g) continue; const { L, P, F, fin } = g; for (const q in P) { const { de, N, M, C, Ms, Cs } = P[q], ra = CERCA[q] * kA, rb = MEDIO[q] * kB, a_ = B[q + 'a'], b_ = B[q + 'b'], s_ = B[q + 's'], x_ = B[q + 'x'];
        for (let i = 0; i < de.length; i++) { const a = de[i], f = F[a], d = Math.hypot(L[a * 8] - c.x, L[a * 8 + 2] - c.z), ve = Math.min(fin[a], LEJOS * (.80 + .2 * (fin[a] % 1))), A_ = ra * f, B_ = Math.min(rb * f, ve); if (d > ve + PASO) continue; if (d > rb * f * F0 - PASO) copia(s_, Ms, Cs, i, rb * f, 0, ve);
          if (d < rb * f * F1 + PASO) for (let n = i * N; n < i * N + N; n++) { copia(b_, M, C, n, A_, rb * f, ve); if (d < A_ * F1 + PASO) copia(a_, M, C, n, 0, A_, 0); if (d < 24) copia(x_, M, C, n, 0, 0, 0); } } yield; } }
    yield LISTA; for (const k in B) { const o = B[k], m = o.instanceMatrix, t = o.instanceColor; [m.array, o.otra] = [o.otra, m.array]; [t.array, o.otroC] = [o.otroC, t.array]; o.count = o.m; o.visible = o.count > 0; for (const [x, k] of [[m, 16], [t, 3]]) { x.clearUpdateRanges(); x.addUpdateRange(0, o.count * k); x.needsUpdate = o.visible; } }
    if (mapa.size > 420) for (const k of mapa.keys()) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i - ci, j - cj) * LA > LEJOS + 60) mapa.delete(k); } nueva = B.cebollax.m + B.habax.m > 0;
  }
  let hay = true;
  return {
    cuadro(c, salto) { // devuelve true si hay que volver a guardar el mapa de sombras de lo quieto (visor.js): cada 12 metros, y no en cada paso
      const LEJOS = A.pastoLejos; if (!LEJOS || c.y - suelo(c.x, c.z) > 40) { if (hay) for (const k in B) B[k].visible = false; hay = false; uP.x = 1e9; return false; } hay = true;
      if (uP.distanceTo(c) > PASO * .7) { const ya = salto || uP.x > 1e8, hecha = salto && tomada('sembrados'); uP.copy(hecha ? va : c); if (ya) yaMismo('sembrados', hecha || llena(c, LEJOS)); else encarga('sembrados', llena(c, LEJOS)); }
      if (nueva && uS.distanceTo(c) > 12) { nueva = false; uS.copy(c); return true; } return false; },
    viaja(p) { va.copy(p); const LEJOS = A.pastoLejos; if (LEJOS && p.y - suelo(p.x, p.z) <= 40) deAntemano('sembrados', llena(va, LEJOS)); }, // para llegar a p con todo puesto
    rehace() { uP.set(1e8, 0, 0); } };
}
