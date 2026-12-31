// El mercado de la plaza chica, como lo dibujo y lo conto Vidal en 1820 (lamina del mercado y p. 23 y 24). Se vende en el suelo, sobre cueros:
// una doble fila de huevos y aves de norte a sur, la verdura contra las casas del sur y junto a la Recova, el pescado en sus carros y la carne en su corral.
// Empieza de noche y a las nueve ya se levanta (Gillespie, p. 118). Compran criados y esclavos: "las señoras nunca van al mercado".
import * as THREE from '../../src/lib/three.js';
import { mergeGeometries } from '../../src/lib/three.js';
import { semilla, azar } from '../vida/vecinos.js';
import { LAVAN, pisoTosca } from '../playa/playa.js';
import { piso } from '../../src/terreno.js';
import { cede } from '../../src/dibujo/detalle.js';

const P = Math.PI, az = semilla(1820), entre = (a, b) => a + az() * (b - a);
// las que venden sentadas. id, lugar, hacia donde miran y que venden. Las filas dejan libre el paso al arco grande de la Recova (x = 0)
export const SENTADAS = []; {
  const pon = (x, z, g, que) => SENTADAS.push({ x: x + entre(-.5, .5), z: z + entre(-.35, .35), g: g + entre(-.28, .28), que });
  const AVES = ['huevos', 'aves', 'perdices', 'aves', 'huevos', 'perdices', 'naranjas'], fila = [-39, -35.2, -31.3, -27.7, -23.8, -20, -16.2, -12.4, -8.6, -5.2, 5.2, 10.6, 14.4, 17.9];
  pon(-8.6, 29.7, 0, 'huevos'); pon(-12.4, 29.7, 0, 'aves'); SENTADAS.push({ x: 5.0, z: 29.8, g: .12, que: 'perdices' }); // la tercera es Tomasa (vecinos.js)
  fila.forEach((x, i) => { if (![-8.6, -12.4, 5.2].includes(x)) pon(x, 29.7, 0, AVES[i % 7]); if (x < 15) pon(x + 1.2, 36.4, P, AVES[(i * 3 + 2) % 7]); });
  for (let z = 25.5, i = 0; z < 63; z += 4.2, i++) pon(-69.4, z, P / 2, ['verdura', 'zapallos', 'verdura', 'naranjas'][i % 4]);
  for (let x = -63, i = 0; x < -40; x += 4.3, i++) pon(x, 12.9, 0, ['naranjas', 'verdura', 'zapallos'][i % 3]);
  SENTADAS.forEach((s, i) => { s.id = 'p' + i; s.y = piso(s.x, s.z); }); LAVAN.forEach(([x, z, g], i) => SENTADAS.push({ x, z, g, id: 'l' + i, y: pisoTosca(x, z) })); SENTADAS.forEach((s, i) => { s.q = i % 3 === 2 ? 'vieja' : 'mestiza'; });
}
const CARROS = [[-44, 84, .5], [-35.5, 87, -.3], [-27, 84, 2.9]], COLGADERO = [76.7, 85.3]; // los carros del pescado; las barras del corral de la carne (corral() en blender/plaza.py)
// los que estan parados: quien, donde, hacia donde mira y que hace ahi
export function parados() {
  const L = [], pon = (q, x, z, g, rol) => L.push({ q, x, z, g, rol }), uno = l => l[Math.floor(azar() * l.length)], CRIADOS = ['negra', 'negro', 'negra', 'mujer', 'negra', 'senor'];
  pon('negro', -51.6, 78.4, P / 2, 'carne'); pon('hombre', -51.9, 84.4, P / 2 - .3, 'carne'); pon('negro', -63, 79.6, .3, 'carne');
  CARROS.forEach(([x, z, g], i) => pon(['negro', 'paisano', 'negro'][i], x + Math.cos(g) * 1.35, z - Math.sin(g) * 1.35, g + P / 2 + .4, 'pesca')); pon('paisano', 12.2, 27.2, .4, 'aves'); pon('paisano', -24.4, 38.9, P - .5, 'aves');
  for (let i = 0; i < 6; i++) { pon(['mujer', 'hombre', 'negra'][i % 3], -62.9, -36 - i * 13, P / 2, 'puesto'); if (i !== 3) pon(uno(['mujer', 'senora', 'senor', 'negra', 'paisano']), -59.4, -36 - i * 13 + (azar() - .5) * 1.6, -P / 2, 'camina'); }
  SENTADAS.forEach((s, i) => { if (s.id[0] === 'p' && (i * .6180339) % 1 < .42) { const d = 1.95 + azar() * .4, l = (azar() - .5) * .9; pon(uno(CRIADOS), s.x + Math.sin(s.g) * d + Math.cos(s.g) * l, s.z + Math.cos(s.g) * d - Math.sin(s.g) * l, s.g + P, 'compra'); } });
  pon('negra', -49.4, 79.2, -P / 2 + .2, 'compra'); pon('negro', -49.2, 82.6, -P / 2 - .3, 'compra'); pon('negra', -42, 85.6, -2.6, 'compra'); return L;
}
// ---------- la mercaderia: cada pila es una sola malla, con el color en cada punto, en dos tamaños ----------
const bola = (a, b) => { const g = new THREE.SphereGeometry(1, a, b); g.deleteAttribute('uv'); return g; }, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
const forma = (g, f, col) => { const p = g.attributes.position, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, ...f(x, y, z)); C.set(col(x, y, z), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
const pasa = (g, x, y, z, e, gx = 0, gy = 0, gz = 0) => g.clone().applyMatrix4(m4.compose(v0.set(x, y, z), q4.setFromEuler(e4.set(gx, gy, gz, 'YXZ')), v1.setScalar(e)));
const tiñe = (g, k) => { const c = g.attributes.color; for (let i = 0; i < c.array.length; i++) c.array[i] *= k[i % 3]; return g; }, onda = (x, y, z, k) => Math.sin(x * 5.1 * k + 1) * Math.sin(y * 4.3 * k + 2) * Math.sin(z * 4.7 * k);
const N = [18, 13], L = [7, 5]; // vueltas y filas de cada fruta, de cerca y de lejos
const UNA = {
  naranja: d => forma(bola(...d), (x, y, z) => { const h = 1 - .10 * Math.max(0, y - .82) * 5; return [x * h, y * h * .95, z * h]; }, (x, y, z) => { const v = .9 + .2 * onda(x, y, z, 1), t = y > .96 ? .35 : 1; return [.44 * v * t, .125 * v, .010 * v * t]; }),
  zapallo: d => forma(bola(d[0] === 18 ? 30 : 10, d[1]), (x, y, z) => { const a = Math.atan2(z, x), s = Math.hypot(x, z), r = 1 + .085 * (Math.abs(Math.cos(a * 5)) - .6) * s, h = .74 - .22 * Math.max(0, 1 - s * 2.4); return [x * r, y * h, z * r]; }, (x, y, z) => { const a = Math.atan2(z, x), v = .72 + .34 * Math.abs(Math.cos(a * 5)), m = .5 + .5 * onda(x, y, z, 1.4); return [(.17 + .13 * m) * v, (.115 + .015 * m) * v, (.045 - .018 * m) * v]; }),
  repollo: d => forma(bola(...d), (x, y, z) => { const a = Math.atan2(z, x), r = 1 + .07 * Math.sin(a * 5 + y * 4) + .05 * Math.sin(a * 11 - y * 7); return [x * r, y * .86 * r, z * r]; }, (x, y, z) => { const a = Math.atan2(z, x), v = .75 + .5 * Math.max(0, Math.sin(a * 5 + y * 4)) + .25 * y; return [.095 * v, .155 * v, .060 * v]; }),
  papa: d => forma(bola(...d), (x, y, z) => { const r = 1 + .16 * onda(x, y, z, .7); return [x * 1.3 * r, y * .82 * r, z * r]; }, (x, y, z) => { const v = .8 + .35 * onda(x, y, z, 1.7); return [.155 * v, .100 * v, .055 * v]; }),
  cebolla: d => forma(bola(...d), (x, y, z) => { const t = Math.max(0, y - .7) / .3; return [x * (1 - t * .55), y * .9 + t * t * .75, z * (1 - t * .55)]; }, (x, y, z) => { const v = .85 + .2 * Math.sin(Math.atan2(z, x) * 9); return [.27 * v, .095 * v, .035 * v]; }),
  huevo: d => forma(bola(...d), (x, y, z) => [x * 1.32 * (1 + .1 * x), y, z * (1 - .07 * x)], () => [.50, .41, .31]),
  // una perdiz muerta, de costado: cuerpo, cuello doblado, cabeza y cola
  perdiz: d => { const c = forma(bola(...d), (x, y, z) => [x * 1.35, y * .80, z * .88], (x, y, z) => { const v = .62 + .55 * Math.abs(onda(x, y, z, 2.6)) + (z > .3 ? .25 : 0); return [.225 * v, .145 * v, .078 * v]; }), k = forma(bola(d[0] >> 1, d[1] >> 1), (x, y, z) => [1.25 + (x + 1) * .55, -.18 + y * .26 - (x + 1) * .18, z * .24 + (x + 1) * .16], (x, y, z) => [.19, .125, .070]), t = forma(bola(5, 4), (x, y, z) => [2.35 + x * .30, -.50 + y * .24, .36 + z * .22], x => x > .6 ? [.10, .06, .035] : [.17, .11, .06]), a = forma(bola(d[0] >> 1, d[1] >> 1), (x, y, z) => [-.15 + x * 1.15, .30 + y * .42 - x * .10, .30 + z * .62], (x, y, z) => { const v = .55 + .6 * Math.abs(Math.sin(x * 14)); return [.165 * v, .10 * v, .055 * v]; }), w = forma(bola(6, 4), (x, y, z) => [-1.45 + x * .5, -.15 + y * .12, z * .34], () => [.13, .085, .05]); return mergeGeometries([c, k, t, a, w]); },
  // pescado de rio: sabalo o boga, con el lomo oscuro y la panza de plata
  pez: d => { const c = forma(bola(d[0], d[1]), (x, y, z) => { const f = 1 - .72 * Math.max(0, x) ** 1.6; return [x * 3.1, y * 1.05 * f, z * .42 * f]; }, (x, y) => { const v = .5 + .5 * -y; return [.13 + .42 * v, .13 + .42 * v, .10 + .39 * v]; }), t = forma(bola(6, 4), (x, y, z) => [3.0 + (x + 1) * .55, y * (.30 + .75 * (x + 1) / 2), z * .06], () => [.18, .14, .10]); return mergeGeometries([c, t]); },
};
const CACHE = {}, una = (q, cerca) => (CACHE[q + (cerca ? 1 : 0)] ??= UNA[q](cerca ? N : L)).clone();
// pila: n piezas de radio r apoyadas unas sobre otras. tapa: cuantas van en el piso de arriba
function pila(q, n, r, { tapa = .38, chato = 1, tira = 0, varia = .12, abre = 1 } = {}) {
  const T = Array.from({ length: n }, (_, k) => { const alto = k >= n * (1 - tapa), j = alto ? k - Math.floor(n * (1 - tapa)) : k, a = k * 2.4 + az() * .3, d = r * 1.02 * abre * Math.sqrt(alto ? j : j + .3) * (alto ? .92 : 1.08); return [Math.cos(a) * d, r * chato * (alto ? 2.35 : .92), Math.sin(a) * d, r * entre(1 - varia, 1 + varia), tira ? 0 : entre(-.6, .6), az() * 6.28, tira ? entre(-.2, .2) : entre(-.6, .6), entre(.82, 1.14)]; });
  return [1, 0].map(c => mergeGeometries(T.map(t => tiñe(pasa(una(q, c), ...t.slice(0, 7)), [t[7], t[7] * entre(.96, 1.04), t[7]]))));
}
// media res colgada del garron: pata, nalga, lomo, costillar, paleta y cogote. De un lado el cuero de grasa, del otro las costillas
const TALLE = [[0, .055, .05], [.08, .075, .06], [.17, .15, .13], [.27, .235, .17], [.38, .20, .13], [.52, .235, .11], [.68, .285, .115], [.80, .27, .14], [.89, .17, .12], [.96, .105, .09], [1, .04, .04]];
const media = cerca => { const a = cerca ? 20 : 8, b = cerca ? 56 : 12, g = new THREE.CylinderGeometry(1, 1, 1, a, b), talle = t => { let i = 0; while (i < TALLE.length - 2 && TALLE[i + 1][0] < t) i++; const [p, q] = [TALLE[i], TALLE[i + 1]], k = (t - p[0]) / (q[0] - p[0]), s = k * k * (3 - 2 * k); return [p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s]; }; g.deleteAttribute('uv');
  // el color: vetas de grasa a lo largo por fuera, y por dentro las costillas, claras y finas
  const pinta = (x, y, z, t) => { const veta = Math.max(0, Math.sin(x * 9 + Math.sin(y * 21) * 1.3) * Math.sin(y * 13 + x * 4) + .35 * Math.sin(y * 47 + x * 17)), r = Math.max(0, Math.sin(t * 118 + x * 1.4)) ** 3, pecho = z > .15 && t > .44 && t < .80, f = pecho ? .06 + .60 * r : z > .15 ? .10 + .25 * veta : .22 + .62 * veta, v = .72 + .22 * Math.sin(x * 7 + y * 31); return [(.052 + .17 * f) * v, (.006 + .135 * f) * v, (.005 + .080 * f) * v]; };
  const cuerpo = forma(g, (x, y, z) => { const t = .5 - y, [w, h] = talle(t), pecho = z > .1 && t > .40 && t < .86, bulto = 1 + .06 * Math.sin(y * 19 + x * 3) + .04 * Math.sin(y * 37); return [x * w * bulto + .045 * Math.sin(t * 5), -.02 - t * 1.92, z * h * (pecho ? .22 : 1) * bulto + (pecho ? .02 : 0)]; }, (x, y, z) => pinta(x, y, z, .5 - y));
  const mano = forma(new THREE.CylinderGeometry(.055, .028, .52, cerca ? 10 : 5, 3).deleteAttribute('uv'), (x, y, z) => [.20 + x + (.26 - y) * .22, -1.66 + y, -.02 + z], (x, y) => y < -.15 ? [.20, .145, .09] : [.065, .013, .009]); return mergeGeometries([cuerpo, mano]); };

// lo que cuelga de la montura, en metros del caballo (el lomo a 1,50 y la cola para -z). Los lecheros eran chicos de las chacras que llegaban al galope, con dos tarros de barro o lata de cada lado en bolsas de cuero; las perdices venian atadas en racimos (Vidal)
export function alforjas(que) {
  const tarro = (cerca, lata) => { const a = cerca ? 16 : 7, T = [[.001, 0], [.080, 0], [.112, .07], [.115, .18], [.092, .27], [.052, .31], [.050, .355], [.062, .37], [.040, .372], [.044, .41], [.001, .415]], g = new THREE.LatheGeometry(T.map(p => new THREE.Vector2(...p)), a); g.deleteAttribute('uv'); return forma(g, (x, y, z) => [x, y, z], (x, y) => y > .371 ? [.16, .11, .065] : lata ? [.20, .205, .20] : [.17 + .05 * Math.sin(y * 40), .080, .045]); };
  const bolsa = cerca => forma(bola(cerca ? 20 : 8, cerca ? 14 : 6), (x, y, z) => { const c = v => Math.sign(v) * Math.abs(v) ** .55, t = Math.max(0, y); return [c(x) * .125 * (1 + .05 * Math.sin(z * 6)), c(y) * .17 + .012 * Math.sin(z * 7) * t, c(z) * .27]; }, (x, y, z) => { const v = .75 + .35 * onda(x, y, z, 1.3) + (y > .75 ? -.4 : 0); return [.125 * v, .068 * v, .036 * v]; });
  return [1, 0].map(c => { const L = []; for (const l of [-1, 1]) {
    if (que === 'leche') { L.push(pasa(bolsa(c), l * .40, 1.13, -.36, 1, 0, 0, l * .10)); for (const [z, lata] of [[-.48, l < 0], [-.23, l > 0]]) L.push(pasa(tarro(c, lata), l * .40, 1.04, z, 1, 0, 0, -l * .06)); }
    else for (let k = 0; k < 9; k++) L.push(pasa(una('perdiz', c), l * (.40 + .05 * (k % 2)), 1.30 - .10 * (k % 3), -.52 + k * .075, .072, k * .9, 0, P / 2 + l * .12)); }
    return mergeGeometries(L); });
}
export async function ponerMercado({ V, lod, lienzo, materiaGente, fijos }) {
  const TURNOS = [], Y = new THREE.Vector3(0, 1, 0), color = materiaGente(new THREE.MeshStandardMaterial({ name: 'fruta', roughness: .8, vertexColors: true })), brilla = materiaGente(new THREE.MeshStandardMaterial({ name: 'fruta', roughness: .38, vertexColors: true })); color.vertexColors = brilla.vertexColors = true;
  // una tanda de cosas iguales. L: { x, y, z, g, e, vuelco, id }. Cada una se va con quien la vende
  const M = (l, mundo) => { m4.compose(v0.set(l.x, l.y, l.z), q4.setFromEuler(e4.set(l.vuelco || 0, l.g || 0, l.rueda || 0, 'YXZ')), v1.setScalar(l.e || 1)); if (mundo) m4.multiply(mundo); return m4; };
  const tanda = (cerca, lejos, L, radio, hasta, mundo) => { if (!L.length) return; const a = new Float32Array(L.length * 16); L.forEach((l, i) => M(l, mundo).toArray(a, i * 16)); const q = lod(cerca, lejos, a, L.length, radio); q.hasta = hasta; TURNOS.push({ q, todas: a, ids: L.map(l => l.id) }); };
  const C = { cuero: [], naranja: [], zapallo: [], repollo: [], papa: [], cebolla: [], huevo: [], perdiz: [], petaca: [], gallina: [], canasta: [] };
  SENTADAS.forEach((s, i) => { fijos.push([s.x, s.y, s.z, s.g, .42, .42, .42, 0, .42, .1, s.id]); if (!s.que) return;
    const se = Math.sin(s.g), co = Math.cos(s.g), en = (n, dx, dz, o = {}) => { const x = s.x + co * dx + se * dz, z = s.z - se * dx + co * dz; C[n].push({ x, z, y: piso(x, z) + (o.y || 0), g: s.g + (o.g ?? az() * 6.28), e: (o.e || 1) * entre(.92, 1.08), id: s.id, vuelco: o.vuelco, rueda: o.rueda }); }, B = .02;
    en('cuero', 0, 1.02, { g: entre(-.3, .3) + (i % 2 ? P / 2 : 0) }); const mano = i % 2 ? 1 : -1;
    const atadas = (n, x0, z0) => { for (let k = 0; k < n; k++) en('gallina', x0 + (k % 3 - 1) * .27 + entre(-.04, .04), z0 + Math.floor(k / 3) * .34, { y: .115, rueda: P / 2 * (k % 2 ? 1 : -1), g: entre(-.5, .5) + P / 2, e: .92 }); };
    ({ huevos: () => { en('canasta', -.42 * mano, .85); en('huevo', -.42 * mano, .85, { y: .10, g: 0, e: .92 }); en('huevo', .22 * mano, .98, { y: B }); if (i % 3) en('huevo', .30 * mano, 1.36, { y: B, e: .8 }); atadas(2 + i % 2, .1, 1.42); },
      aves: () => { atadas(5 + i % 3, 0, .86); en('canasta', .72 * mano, .72); },
      perdices: () => { en('perdiz', -.30 * mano, .95, { y: B }); en('perdiz', .36 * mano, 1.12, { y: B, e: .9 }); en('petaca', .82 * mano, .55, { g: .2 }); if (i % 2) en('huevo', -.1, 1.44, { y: B, e: .85 }); },
      naranjas: () => { en('naranja', -.32, .95, { y: B }); en('naranja', .30, 1.15, { y: B, e: .95 }); en('canasta', .78 * mano, .62); en('naranja', .78 * mano, .62, { y: .10, e: .82 }); },
      verdura: () => { en('repollo', -.38 * mano, .98, { y: B }); en('cebolla', .22 * mano, .86, { y: B }); en('papa', .34 * mano, 1.30, { y: B }); if (i % 2) en('zapallo', -.95 * mano, .7); },
      zapallos: () => { en('zapallo', -.35 * mano, 1.05, { y: B }); en('zapallo', .55 * mano, 1.2, { y: B, e: .8 }); en('papa', .2, .72, { y: B }); en('canasta', .8 * mano, .55); en('cebolla', .8 * mano, .55, { y: .08, e: .8 }); } })[s.que](); });
  const pilas = {}; for (const [k, n, r, o] of [['naranja', 19, .040], ['zapallo', 5, .155, { tapa: .2, chato: .72, varia: .2, abre: 1.05 }], ['repollo', 7, .105, { tapa: .28 }], ['papa', 28, .034, { tapa: .35, varia: .25 }], ['cebolla', 22, .034], ['huevo', 30, .021, { tapa: .3, varia: .05 }], ['perdiz', 11, .075, { tapa: .35, tira: 1, varia: .06, abre: 1.15 }]]) { await cede(); pilas[k] = pila(k, n, r, o); }
  await cede(); for (const k in pilas) tanda([[pilas[k][0], k === 'naranja' ? brilla : color, 1]], [[pilas[k][1], color, 0]], C[k], 9, 70);
  { const o = V.objetos.canasta; tanda([[o.geometry, o.material, 1]], [[o.userData.lejos, o.material, 1]], C.canasta, 8, 80, o.matrixWorld); }
  { const o = V.objetos.gallina; [[.34, .33, .33], [.17, .20, .24], [.62, .80, 1.05]].forEach((c, t) => { const m = o.userData.de(c); tanda([[o.geometry, m, 1]], [[o.userData.lejos, m, 1]], C.gallina.filter((_, i) => i * 7 % 5 % 3 === t), 8, 80, o.matrixWorld); }); } // coloradas, oscuras y bataraces
  // cueros de vaca, con el pelo para arriba: colorado, overo y bayo. El borde se ondula
  const cuero = (base, mancha, n) => lienzo(512, 512, (x, w, h) => { const r = semilla(n * 977 + 5), bo = a => { const s = Math.max(0, Math.abs(Math.sin(2 * a + .15)) - .58) / .42; return (.335 + .135 * s ** 1.6 + .012 * Math.sin(a * 9 + n) + .008 * Math.sin(a * 23)) * w; }; x.beginPath(); for (let i = 0; i <= 180; i++) { const a = i / 180 * 6.2832, d = bo(a); x[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d * 1.06); } x.closePath(); x.clip(); x.fillStyle = base; x.fillRect(0, 0, w, h);
    if (mancha) for (let i = 0; i < 9; i++) { x.fillStyle = mancha; x.beginPath(); const a = r() * w, b = r() * h, R = 30 + r() * 62; for (let k = 0; k <= 24; k++) { const t = k / 24 * 6.2832, d = R * (1 + .3 * Math.sin(t * 3 + i) + .16 * Math.sin(t * 7)); x[k ? 'lineTo' : 'moveTo'](a + Math.cos(t) * d, b + Math.sin(t) * d * .8); } x.fill(); }
    for (let i = 0; i < 9000; i++) { const a = r() * w, b = r() * h, l = 5 + r() * 9, t = Math.atan2(b - h / 2, a - w / 2) * .35 + 1.57 + (r() - .5) * .5; x.strokeStyle = `rgba(${r() < .5 ? '20,12,6' : '235,205,165'},${.05 + r() * .10})`; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(t) * l, b + Math.sin(t) * l); x.stroke(); }
    const g = x.createLinearGradient(w * .40, 0, w * .60, 0); g.addColorStop(0, 'rgba(20,10,4,0)'); g.addColorStop(.5, 'rgba(20,10,4,.30)'); g.addColorStop(1, 'rgba(20,10,4,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const a = r() * w, b = r() * h, q = x.createRadialGradient(a, b, 2, a, b, 24 + r() * 50); q.addColorStop(0, 'rgba(120,92,62,.28)'); q.addColorStop(1, 'rgba(120,92,62,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); } });
  const gc = new THREE.PlaneGeometry(2.1, 2.0, 22, 20).rotateX(-P / 2), p = gc.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), o = Math.min(1, Math.hypot(x, z) / .95) ** 3; p.setY(i, .014 + o * (.020 + .022 * Math.sin(Math.atan2(z, x) * 7 + 1)) + .006 * Math.sin(x * 9 + z * 6)); } gc.computeVertexNormals();
  const gl = new THREE.PlaneGeometry(2.1, 2.0, 3, 3).rotateX(-P / 2).translate(0, .022, 0); for (const [t, [a, b]] of [['#3a261b', null], ['#8b7f6b', '#2f1d14'], ['#5b4835', null], ['#221813', '#85795f']].entries()) { await cede(); const m = materiaGente(new THREE.MeshStandardMaterial({ name: 'manta', map: cuero(a, b, t), alphaTest: .5, roughness: .85 })); tanda([[gc, m, 0]], [[gl, m, 0]], C.cuero.filter((_, i) => i % 4 === t), 16, 160); if (t === 0) petacas(m); }
  function petacas(m) { // petacas: cajas de cuero crudo cosido, apiladas (Vidal, p. 24)
    const g = (a, b, c, y) => { const q = new THREE.BoxGeometry(a, b, c, 5, 3, 4), p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / a * 2, h = p.getY(i) / b * 2, z = p.getZ(i) / c * 2, k = 1 + .07 * (1 - h * h) - .05 * Math.max(Math.abs(x) + Math.abs(z) - 1.6, 0); p.setXYZ(i, p.getX(i) * k, p.getY(i) + y + .012 * (1 - x * x) * h, p.getZ(i) * k); u.setXY(i, .36 + u.getX(i) * .28, .36 + u.getY(i) * .28); } q.computeVertexNormals(); return q; }, G = mergeGeometries([g(.62, .30, .42, .15), g(.65, .085, .45, .315), g(.58, .28, .40, .50).rotateY(.12), g(.61, .08, .43, .655).rotateY(.12)]); tanda([[G, m, 1]], [], C.petaca, 60, 0); }
  await cede(); // los carros del pescado
  { const o = V.objetos.carreton, g = o.geometry.attributes.position, alto = (() => { let y = 0; for (let i = 0; i < g.count; i++) { v0.fromBufferAttribute(g, i).applyMatrix4(o.matrixWorld); if (Math.abs(v0.x) < .35 && Math.abs(v0.z) < .45) y = Math.max(y, v0.y); } return y; })(), F = pila('pez', 26, .052, { tapa: .45, tira: 1, varia: .22, abre: 1.5 }), T = CARROS.map(([x, z, g], i) => ({ x, z, y: piso(x, z), g, id: 'carro' }));
    tanda([[o.geometry, o.material, 1]], [[o.userData.lejos, o.material, 1]], T, 14, 0, o.matrixWorld); tanda([[F[0], brilla, 1]], [[F[1], color, 0]], T.flatMap((t, i) => [-.42, .28].map(d => ({ ...t, x: t.x + Math.sin(t.g) * d, z: t.z + Math.cos(t.g) * d, y: t.y + alto + .01, g: t.g + d, id: 'pesca' + i }))), 12, 90); for (const t of T) fijos.push([t.x, t.y, t.z, t.g, .72, .6, 1.3, 0, .6, 0]); }
  await cede(); { const R = []; COLGADERO.forEach((z, k) => { for (let i = 0; i < 9; i++) { const x = -71 + i * 1.75; R.push({ x: x + entre(-.1, .1), y: 2.36, z, g: entre(-.5, .5) + (k ? P : 0), e: entre(.86, 1.02), id: 'res' + (k * 9 + i) }); } }); tanda([[media(1), color, 1]], [[media(0), color, 1]], R, 14, 120); }
  // ellas
  const TONOS = { mestiza: [[1, 1, 1], [.35, 1.6, 3.6], [2.4, 2.1, 1.7]], vieja: [[1, 1, 1], [3.2, 1.6, .5], [1.5, 1.9, 2.6]] };
  for (const q in TONOS) TONOS[q].forEach((c, t) => { const v = V.quieta(q), m = v.tinta(new THREE.Color(...c), .38); tanda([[v.cerca, m, 1]], [[v.lejos, m, 1]], SENTADAS.filter((s, i) => s.q === q && Math.floor(i / 3) % 3 === t), 15, 0); });
  // quienes estan a esta hora: los que se fueron se llevaron lo suyo
  return esta => { for (const { q, todas, ids } of TURNOS) { let n = 0; if (q.M === todas) q.M = new Float32Array(todas.length); ids.forEach((id, i) => { if (id !== 'carro' && !esta(id)) return; q.M.set(todas.subarray(i * 16, i * 16 + 16), n++ * 16); }); q.n = n; } };
}
