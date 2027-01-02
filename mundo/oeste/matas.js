// Las plantas sueltas del campo, con hojas de verdad (mundo/plantas/mallas.js): totora, junco y carrizo donde hay agua; cardos en lo seco; alfalfa en sus potreros; diente de leon y lengua de vaca en las orillas.
// Se siembran alrededor de los pies, en casilleros de 12 m, de a poco en cada cuadro. Que crece en cada lugar sale de un azar fijo: al volver esta igual.
// De cada una hay tres mallas, y cual se ve lo decide la placa (detalle.js). La alfalfa, de lejos, es una tarjeta: son miles y muy juntas.
import * as THREE from '../../src/lib/three.js';
import { mergeGeometries } from '../../src/lib/three.js';
import { suelo } from '../../src/terreno.js';
import { A } from '../../src/ajustes.js';
import { porVista, SOLO_SOMBRA } from '../../src/dibujo/recorte.js';
import { tramo, sale, F0, F1, encarga, yaMismo, deAntemano, tomada, LISTA } from '../../src/dibujo/detalle.js';
import { malla, matPlanta } from '../plantas/mallas.js';
import { via, orilla, bordes, laguna, banado, ruido, H2 } from './relieve.js';
import { hechoEnPlaza, parcelaEn, enCasa } from './campo.js';
// hasta cuantos metros va la malla entera, y hasta cuantos la simple
const ESPECIES = { totora: [3.5, 11], junco: [3, 10], cana: [4, 12], cardo: [4, 13], cardo_flor: [4, 13], abrojo: [4, 12], romaza: [4, 11], diente: [2, 5], alfalfa: [3, 9] }, QUE = Object.keys(ESPECIES), LA = 12, PASO = 6, SOMBRA = 20, Y = new THREE.Vector3(0, 1, 0);

// una mata de alfalfa: cinco plantas juntas, en un cubo de un metro (el alto se lo da cada mata)
const alfalfa = talla => mergeGeometries([[0, .02, .24, .62], [1, -.24, .06, .54], [0, .25, -.02, .58], [1, -.08, -.22, .6], [0, .10, -.02, .5]].map(([v, x, z, e], i) => { const g = malla('alfalfa' + v, talla).clone(); g.scale(e, e, e); g.rotateY(i * 2.1); g.translate(x, 0, z); return g; })).scale(1 / .56, 1 / .35, 1 / .56);
// de lejos, tres laminas cruzadas con un dibujo de hojitas
function tarjeta(materiaPlanta, conFina) {
  let sem = 99; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, c = new OffscreenCanvas(256, 256), x = c.getContext('2d'); for (let i = 0; i < 110; i++) { const u = 14 + az() * 228, v = 110 + az() * 140, r = 7 + az() * 9; x.fillStyle = `hsl(${88 + az() * 18} ${36 + az() * 14}% ${28 + az() * 30}%)`; for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(u + Math.cos(k * 2.09) * r * .5, v + Math.sin(k * 2.09) * r * .42, r * .5, r * .4, k * 2.09, 0, 7); x.fill(); } }
  { const d = x.getImageData(0, 0, 256, 256), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 12) { p[i] = 88; p[i + 1] = 118; p[i + 2] = 60; } x.putImageData(d, 0, 0); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.flipY = false; tx.needsUpdate = true;
  const P = [], U = [], N = [], E = [], C = [], I = []; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + .3, cx = Math.cos(a), sx = Math.sin(a), b = P.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(cx * u * .5, v, sx * u * .5); U.push((u + 1) / 2 * .98 + .01, .99 - v * .98); N.push(cx * u * .25, .95, sx * u * .25); E.push(v * .6, .5 + .5 * v); C.push(.62, .47, .74); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['ext', E, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(I); return [g, conFina(new THREE.MeshStandardMaterial({ map: tx, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true }), () => materiaPlanta(tx, { viento: .16, corte: .38 }))];
}

// en una pared a pique no crece nada: mas de 45 grados, medidos en 60 centimetros
const aPique = (x, z) => Math.hypot(suelo(x + .3, z) - suelo(x - .3, z), suelo(x, z + .3) - suelo(x, z - .3)) > .6;

export function ponerMatas(G, usoEn, px, materiaPlanta, conFina) {
  const lista = (g, m, tope, sombra) => { const o = new THREE.InstancedMesh(g, m, tope); o.count = o.m = 0; o.otra = new Float32Array(tope * 16); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (sombra) { o.castShadow = true; o.layers.set(SOLO_SOMBRA); } else o.receiveShadow = true; G.add(o); return sombra ? o : porVista(o); };
  // de cada especie: con que malla se ve de aca hasta alla. v: solo una de cada dos (las variantes se notan de cerca)
  const T = QUE.map(q => { const m = matPlanta(), alf = q === 'alfalfa', [a, b] = ESPECIES[q], de = (v, t) => alf ? alfalfa(t) : malla(q + v, t); return { L: [...(alf ? [0] : [0, 1].filter(v => v === 0 || q !== 'cardo_flor')).map((v, i, l) => ({ o: lista(de(v, 'cerca'), m, 160), v: l.length > 1 ? v : null, de: 0, a })), { o: lista(de(0, 'medio'), m, 900), v: null, de: a, a: b }, { o: alf ? lista(...tarjeta(materiaPlanta, conFina), 7000) : lista(malla(q + 0, 'lejos'), m, 3600), v: null, de: b, a: 0 }], x: lista(de(0, alf ? 'lejos' : 'medio'), m, 700, true) }; }), TODAS = T.flatMap(t => [...t.L.map(l => l.o), t.x]);
  const mapa = new Map(), V4 = [0, 0, 0, 0], q4 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), OR = { baja: 0, agua: 9, corte: 0 };
  const deAgua = (x, z, zanja) => { const m = ruido(x * .055, z * .055, 35); return m < .44 ? 'totora' : m < .60 || zanja ? 'junco' : 'cana'; }, talle = (q, h) => ({ totora: .62 + .5 * h, junco: .8 + .7 * h, cana: .72 + .42 * h, cardo: .62 + .62 * h, cardo_flor: .75 + .4 * h, abrojo: .65 + .5 * h, romaza: .45 + .35 * h, diente: 1.1 + .7 * h })[q];

  function* casillero(i, j) {
    const L = QUE.map(() => []), pone = (q, X, Z, e, giro, hasta, an = 1, hunde = .02) => { if (q !== 'alfalfa' && aPique(X, Z)) return; q4.setFromAxisAngle(Y, giro); m4.compose(a3.set(X, suelo(X, Z) - hunde, Z), q4, b3.set(e * an, e, e * an)); const M = m4.toArray(new Array(16)); M[11] = hasta; L[QUE.indexOf(q)].push(M); }, ralea = (u, de) => Math.min(de + 16 * (1 / Math.max(u, .02) - 1), 1e3); // lejos quedan cada vez menos: a 40 m la mitad, a 60 m un tercio
    const E = [0, 6, 12].flatMap(a => [0, 6, 12].map(b => [i * LA + a, j * LA + b])), agua = E.some(([a, b]) => banado(a, b) > .3 || laguna(a, b) > .02), alf = E.some(([a, b]) => parcelaEn(a, b)?.cul === 'alfalfa');
    const lugar = function* (n, s, hace) { for (let k = 0; k < n; k++) { if (k % 30 === 29) yield; const X = (i + H2(i * 31 + k, j, s)) * LA, Z = (j + H2(i, j * 31 + k, s + 1)) * LA; if (hechoEnPlaza(X, Z)) continue; via(X, Z, V4, 0); if (V4[2] && Math.abs(V4[0]) - V4[2] < .8) continue; const u = usoEn(X, Z); if (px[u] > 140 || enCasa(X, Z, .3)) continue; hace(X, Z, H2(k, i * 7 + j, s + 2), H2(k, j * 5 + i, s + 3), Math.max(px[u + 1], px[u + 2]) / 255); } yield; };
    if (agua) yield* lugar(220, 101, (X, Z, r, h) => { const hu = laguna(X, Z) * 3.6; if (hu > .5 ? r > (hu > 1.9 ? .15 : .75) : banado(X, Z) < .5 || r > .8 || (parcelaEn(X, Z)?.cul ?? 'pasto') !== 'pasto') return; /* en lo sembrado el pajonal se saca */ const q = deAgua(X, Z); pone(q, X, Z, talle(q, h), r * 97, ralea(H2(X * 9, Z * 9, 66), 22), 1, .05); });
    if (alf) yield* lugar(420, 111, (X, Z, r, h) => { if (parcelaEn(X, Z)?.cul === 'alfalfa') pone('alfalfa', X, Z, .26 + h * .16, r * 97, ralea(H2(X * 9, Z * 9, 66), 26), 1.7); });
    // cardales: por manchones, de una clase o de otra. En lo sembrado y en los potreros casi no hay
    yield* lugar(16, 121, (X, Z, r, h, arado) => { orilla(X, Z, OR); if (arado > .45 || OR.baja > .06 || laguna(X, Z) > .1 || banado(X, Z) > .4 || suelo(X, Z) < -7.9) return; const P = parcelaEn(X, Z), m = ruido(X * .035, Z * .035, 36); if (r > (P ? .22 : m > .52 ? .95 : .55)) return; const q = P || h < .06 ? 'romaza' : m > .60 ? 'abrojo' : r < .10 ? 'cardo_flor' : 'cardo'; pone(q, X, Z, talle(q, h), r * 97, ralea(H2(X * 9, Z * 9, 66), 34)); });
    // las orillas de los arroyos y los zanjones: juncos en manchones donde empieza el agua; arriba del borde, diente de leon, y en lo mojado alguna lengua de vaca. Ver docs/referencias/zanjones.md
    bordes(i * LA, j * LA, LA, .35, (x, z, hx, hz, corte, a, m, lado) => {
      if (hechoEnPlaza(x, z)) return; via(x, z, V4, 0); if (V4[2] && Math.abs(V4[0]) - V4[2] < .3) return; const s = Math.round(m * 20) + (lado > 0 ? 7e5 : 0), h = H2(s, 1, 81), h2 = H2(s, 2, 82), h3 = H2(s, 3, 83);
      if (h < .5 && ruido(x * .11, z * .11, 47) > .42) for (let e = 0; e < 2; e++) { const u = .15 + H2(s, e, 94) ** 1.5 * 2.6, X = x - hx * u + hz * (H2(s, e, 95) - .5) * .5, Z = z - hz * u - hx * (H2(s, e, 95) - .5) * .5; if (!enCasa(X, Z, .2)) pone('diente', X, Z, talle('diente', H2(s, e, 96)), H2(s, e, 97) * 97, 16 + h2 * 10, 1, .005); }
      const junco = ruido(x * .075, z * .075, 44) > (a.z ? .70 : .60); if (!junco && h2 > .05) return; let k = .1; while (k < a.a && orilla(x + hx * k, z + hz * k, OR).agua > .10) k += .12; if (k >= a.a) return; // hasta donde llega el agua
      if (!junco) return pone('romaza', x + hx * (k - .35), z + hz * (k - .35), talle('romaza', h3), h3 * 97, 40);
      const q = deAgua(x, z, a.z || a.a < 3); for (const e of q === 'junco' ? [0, 1] : [0]) { const u = k - .15 + H2(s, e, 84) * .55; pone(q, x + hx * u + (H2(s, e, 85) - .5) * .4, z + hz * u + (H2(s, e, 86) - .5) * .4, talle(q, H2(s, e, 88)) * .92, H2(s, e, 87) * 97, ralea(H2(s, e, 89), 26), 1, .05); }
    });
    return L.some(l => l.length) ? L.map(l => l.length ? { n: l.length, M: new Float32Array(l.flat()), F: Float32Array.from(l, M => sale(M[12], M[14])) } : null) : null;
  }

  const va = new THREE.Vector3(), uP = new THREE.Vector3(1e9, 0, 0), uS = new THREE.Vector3(1e9, 0, 0); let hay = true, nueva = false;
  function* llena(de, RA, cuanto) {
    const c = de.clone(), ci = Math.floor(c.x / LA), cj = Math.floor(c.z / LA), R = Math.ceil((RA + PASO) / LA), K = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const d = Math.hypot(Math.max(0, Math.abs((ci + i + .5) * LA - c.x) - LA / 2), Math.max(0, Math.abs((cj + j + .5) * LA - c.z) - LA / 2)); if (d < RA + PASO) K.push([d, ci + i, cj + j]); } K.sort((a, b) => a[0] - b[0]);
    for (const [, i, j] of K) { const k = i + ',' + j; if (!mapa.has(k)) { mapa.set(k, yield* casillero(i, j)); yield; } } for (const o of TODAS) o.m = 0;
    const copia = (o, M, p, desde, hasta, achica) => { if (o.m >= o.instanceMatrix.count) return; const w = o.m++ * 16, X = o.otra; for (let e = 0; e < 16; e++) X[w + e] = M[p + e]; tramo(X, w, desde, hasta, achica); };
    for (const [d0, i, j] of K) { const C = mapa.get(i + ',' + j); if (!C) continue; for (let t = 0; t < T.length; t++) { const q = C[t]; if (!q) continue; const { M, F, n } = q, { L, x } = T[t]; for (let a = 0; a < n; a++) { const p = a * 16, z = Math.min(M[p + 11], RA * (.82 + .18 * ((a * .618) % 1))); if (z < d0 - PASO || cuanto < 1 && (a * .618) % 1 >= cuanto) continue; const d = Math.hypot(M[p + 12] - c.x, M[p + 14] - c.z), f = F[a]; if (d > z + PASO) continue;
          for (const l of L) if ((l.v === null || l.v === (a & 1)) && d > l.de * f * F0 - PASO && (!l.a || d < l.a * f * F1 + PASO)) copia(l.o, M, p, l.de * f, l.a * f, z); if (d < SOMBRA) copia(x, M, p, 0, 0, 0); } } yield; } yield LISTA;
    for (const o of TODAS) { const m = o.instanceMatrix; [m.array, o.otra] = [o.otra, m.array]; o.count = o.m; o.visible = o.count > 0; m.clearUpdateRanges(); m.addUpdateRange(0, o.count * 16); m.needsUpdate = o.visible; } nueva = true;
    if (mapa.size > 420) for (const k of mapa.keys()) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i - ci, j - cj) * LA > RA + 60) mapa.delete(k); }
  }
  return {
    cuadro(c, salto) { // devuelve true si hay que volver a guardar el mapa de sombras de lo quieto (visor.js): cada 12 metros, y no en cada paso
      const RA = A.pastoLejos, cuanto = A.pastoCuanto / 100; if (!RA || !cuanto || c.y - suelo(c.x, c.z) > 40) { if (hay) for (const o of TODAS) o.visible = false; hay = false; uP.x = 1e9; return false; } hay = true;
      if (uP.distanceTo(c) > PASO * .7) { const ya = salto || uP.x > 1e8, hecha = salto && tomada('matas'); uP.copy(hecha ? va : c); if (ya) yaMismo('matas', hecha || llena(c, RA, cuanto)); else encarga('matas', llena(c, RA, cuanto)); }
      if (nueva && uS.distanceTo(c) > 12) { nueva = false; uS.copy(c); return true; } return false; },
    viaja(p) { va.copy(p); const RA = A.pastoLejos, cuanto = A.pastoCuanto / 100; if (RA && cuanto && p.y - suelo(p.x, p.z) <= 40) deAntemano('matas', llena(va, RA, cuanto)); }, // para llegar a p con todo puesto
    rehace() { uP.set(1e8, 0, 0); }, cuenta: () => Object.fromEntries(QUE.map((q, i) => [q, T[i].L.map(l => l.o.count).join('+')])) };
}
