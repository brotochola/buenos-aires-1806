// Lo sembrado, en hileras: en las quintas, canteros de repollo, lechuga, cebolla y habas; en los trigales, trigo recien nacido.
// Los modelos salen de oeste/taller/huerta.js. A los pies va la planta entera (a), a unos pasos una simple (b), y mas lejos una foto de un metro veinte de hilera.
import * as THREE from '../lib/three.js';
import { materiaPlanta, cargaTextura } from '../materia.js';
import { suelo } from '../terreno.js';
import { A } from '../ajustes.js';
import { porVista } from '../recorte.js';
import { via, H2, ruido, cauce, laguna } from './relieve.js';
import { hechoEnPlaza, parcelaEn, enCasa } from './campo.js';
const LA = 12, LARGO = 1.2, ENTRE = Math.PI * 2 / 8.976, CANTERO = 7, RALO = 36; // un surco cada 70 cm, igual que los del piso (materia.js); de cada siete, uno queda libre para pasar
const QUE = ['repollo', 'lechuga', 'cebolla', 'haba', 'trigo'], CERCA = { repollo: 4, lechuga: 3.2, cebolla: 3.6, haba: 5, trigo: 2.6 }, MEDIO = { repollo: 11, lechuga: 8, cebolla: 6.5, haba: 11, trigo: 5 }; // metros hasta donde llega cada modelo
const TONO = { repollo: [1, 1, 1], lechuga: [1, 1, .95], cebolla: [1, 1, 1], haba: [1, 1, 1], trigo: [1.05, 1, .9] };

export async function ponerSembrados(G, usoEn, px, conFina) {
  const [J, tx] = await Promise.all([fetch('oeste/huerta.json').then(r => r.json()), cargaTextura('oeste/tex/huerta.webp')]); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true;
  const mat = conFina(new THREE.MeshStandardMaterial({ map: tx, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true }), () => { const m = materiaPlanta(tx, { viento: .03, corte: .4 }); m.roughness = .95; m.envMapIntensity = .4; return m; }) /* mate: a contraluz la hoja brillosa se veia blanca */;
  const geo = (p, n, u, e, c, i) => { const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(p, 3)); g.setAttribute('normal', F(n, 3)); g.setAttribute('uv', F(u, 2)); g.setAttribute('ext', F(e, 2)); g.setAttribute('color', F(c, 3)); g.setIndex(i); return g; };
  const planta = m => geo(m.p.map(v => v / 1e4), m.n.map(v => v / 127), m.u.map((v, i) => i % 2 ? 1 - v / 65535 : v / 65535), m.e.map(v => v / 255), m.c.flatMap(v => [v / 128, v / 128, v / 128]), m.i);
  // la foto: una tarjeta a lo largo de la hilera y dos cruzadas, para cuando se mira de punta
  const tarjeta = q => { const { alto, foto: [u0, v0, du, dv] } = J.meta[q], P = [], N = [], U = [], E = [], C = [], I = [], una = (x0, z0, x1, z1, a, b) => { const n = P.length / 3, l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l * .3, nz = (x1 - x0) / l * .3; for (const [x, z, y, u] of [[x0, z0, 0, a], [x1, z1, 0, b], [x1, z1, 1, b], [x0, z0, 1, a]]) { P.push(x, y * alto, z); N.push(nx, .95, nz); U.push(u0 + du * (.004 + u * .992), 1 - v0 - dv * (.996 - y * .99)) /* la textura entra con el arriba arriba */; E.push(y * alto * 2, .38 + .22 * y); C.push(1, 1, 1); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    una(-.6, 0, .6, 0, 0, 1); const w = q === 'trigo' ? .16 : .25; una(-.3, -w, -.3, w, 0, w / .6); una(.3, w, .3, -w, .5, .5 + w / .6); return geo(P, N, U, E, C, I); };
  const TOPE = { a: 700, b: 2600, s: 9000 }, B = {}; for (const q of QUE) for (const v of 'abs') { const tope = q === 'trigo' && v !== 's' ? 1400 : TOPE[v], o = new THREE.InstancedMesh(v === 's' ? tarjeta(q) : planta(J.m[q + v]), mat, tope); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(tope * 3), 3); o.count = 0; o.visible = false; o.frustumCulled = false; o.receiveShadow = true; o.castShadow = v === 'a'; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage); G.add(o); B[q + v] = porVista(o); }

  // que hay en cada casillero: [x, y, z, a lo largo de x?, cual, tamano, claro, surco]
  const mapa = new Map(), V4 = [0, 0, 0, 0], NADA = [];
  function casillero(i, j) {
    let hay = false; for (let a = 1; a < 12 && !hay; a += 3) for (let b = 1; b < 12; b += 3) { const u = usoEn(i * LA + a, j * LA + b); if (Math.max(px[u + 1], px[u + 2]) > 168) { hay = true; break; } } if (!hay) return NADA; const L = [];
    for (const alX of [false, true]) { const p0 = (alX ? j : i) * LA, q0 = (alX ? i : j) * LA; for (let k = Math.ceil((p0 - ENTRE / 4) / ENTRE); ; k++) { const s = (k + .25) * ENTRE; if (s >= p0 + LA) break; for (let m = 0; m < LA / LARGO; m++) { const t = q0 + (m + .5) * LARGO, X = alX ? t : s, Z = alX ? s : t, u = usoEn(X, Z), g = px[u + 1], b = px[u + 2]; if (px[u] || Math.max(g, b) <= 168 || (b >= g) !== alX) continue;
      const P = parcelaEn(X, Z); if (!P || P.cul !== 'huerta' && P.cul !== 'trigo') continue; const c = Math.floor(k / CANTERO), h = H2(k * 3 + (alX ? 7 : 0), Math.round(t / LARGO), 41); let q = 4, e = .62 + ruido(X * .06, Z * .06, 77) * .7;
      if (P.cul === 'huerta') { if (((k % CANTERO) + CANTERO) % CANTERO === 0 || h < .035) continue; const r = H2(c, P.n, 43); q = r < .32 ? 0 : r < .54 ? 1 : r < .77 ? 2 : 3; e = .70 + H2(c, P.n, 44) * .34 + (ruido(X * .3, Z * .3, 78) - .5) * .3; if (r > .97) continue; } else if (h < .06 || ruido(X * .11, Z * .11, 79) < .2) continue; // un cantero cada tanto queda en descanso
      if (hechoEnPlaza(X, Z) || enCasa(X, Z, .8) || cauce(X, Z) > .1 || laguna(X, Z) > .05) continue; via(X, Z, V4, 0); if (V4[2] && Math.abs(V4[0]) - V4[2] < 1.5) continue;
      L.push(X, suelo(X, Z) - .015, Z, alX ? 1 : 0, q, e, .84 + H2(Math.round(t / LARGO), k, 45) * .30, k); } } } return L;
  }
  const mete = (o, x, y, z, g, e, ey, col, f) => { if (o.count >= o.instanceMatrix.count) return; const n = o.count++, c = Math.cos(g) * e, s = Math.sin(g) * e; o.instanceMatrix.array.set([c, 0, -s, 0, 0, ey, 0, 0, s, 0, c, 0, x, y, z, 1], n * 16); o.instanceColor.array.set([col[0] * f, col[1] * f, col[2] * f], n * 3); };
  let ul = null, sombras = 0; const uP = new THREE.Vector3(1e9, 0, 0);
  function cuadro(c, salto) { // devuelve true si cambiaron las que hacen sombra: hay que volver a guardar el mapa de lo quieto (visor.js)
    const LEJOS = Math.min(62, A.pastoLejos), R = Math.ceil(LEJOS / LA); // llegan hasta donde llega el pasto
    const ci = Math.floor(c.x / LA), cj = Math.floor(c.z / LA), id = ci + ',' + cj; if (!LEJOS || c.y - suelo(c.x, c.z) > 40) { for (const k in B) B[k].visible = false; ul = null; return false; }
    const falta = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const d = Math.hypot(i, j); if (d * LA < LEJOS + 4 && !mapa.has((ci + i) + ',' + (cj + j))) falta.push([d, ci + i, cj + j]); } falta.sort((a, b) => a[0] - b[0]); let n = salto || !ul ? 400 : 3; for (const [, i, j] of falta) { if (!n--) break; mapa.set(i + ',' + j, casillero(i, j)); }
    if (!falta.length && ul === id && uP.distanceToSquared(c) < 1) return false; ul = id; uP.copy(c); for (const k in B) B[k].count = 0;
    for (const [k, L] of mapa) { const [i, j] = k.split(',').map(Number), d = Math.hypot(i - ci, j - cj) * LA; if (d > LEJOS + 40) { mapa.delete(k); continue; }
      for (let a = 0; a < L.length; a += 8) { const x = L[a], y = L[a + 1], z = L[a + 2], alX = L[a + 3], q = QUE[L[a + 4]], e = L[a + 5], f = L[a + 6], D = Math.hypot(x - c.x, z - c.z, (c.y - y) * .5); if (D > LEJOS) continue; const col = TONO[q];
        if (D > MEDIO[q]) { const ralo = D > RALO; if (ralo && L[a + 7] & 1) continue; const nace = Math.min(1, (LEJOS - D) / 8); mete(B[q + 's'], x, y, z, alX ? 0 : Math.PI / 2, 1, e * nace, col, f ); continue; } // de lejos, un surco si y uno no
        const { paso } = J.meta[q], N = Math.round(LARGO / paso), v = D < CERCA[q] ? 'a' : 'b'; for (let p = 0; p < N; p++) { const h = H2(x * 40 + p, z * 40, 46), r = H2(x * 40 + p, z * 40, 47), s = (p + .5) * paso - LARGO / 2 + (h - .5) * paso * .35, l = (r - .5) * (q === 'trigo' ? .10 : .07); mete(B[q + v], x + (alX ? s : l), y, z + (alX ? l : s), h * 40, e * (.82 + r * .34), e * (.82 + r * .34), col, f * (.9 + h * .2)); } } }
    for (const k in B) { const o = B[k]; o.visible = o.count > 0; if (o.visible) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }
    const antes = sombras; sombras = QUE.reduce((s, q) => s + B[q + 'a'].count, 0); return antes + sombras > 0;
  }
  return { cuadro, rehace() { ul = null; } };
}
