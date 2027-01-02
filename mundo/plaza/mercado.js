// El mercado de la plaza chica, como lo dibujo y lo conto Vidal en 1820 (lamina del mercado y p. 23 y 24). Se vende en el suelo, sobre cueros:
// una doble fila de huevos y aves de norte a sur, la verdura contra las casas del sur y junto a la Recova, el pescado en sus carros y la carne en su corral.
// Empieza de noche y a las nueve ya se levanta (Gillespie, p. 118). Compran criados y esclavos: "las señoras nunca van al mercado".
import * as THREE from '../../src/lib/three.js';
import { mergeGeometries } from '../../src/lib/three.js';
import { VENDEN, arma } from './puestos.js';
import { bola, forma, pasa, una, onda, montada, montadaDe, ponSueltas } from './mercaderia.js';
import { MON } from './patadas.js';
import { semilla, azar } from '../vida/vecinos.js';
import { LAVAN, pisoTosca } from '../playa/playa.js';
import { piso } from '../../src/terreno.js';
import { cede } from '../../src/dibujo/detalle.js';

const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
const P = Math.PI, az = semilla(1820), entre = (a, b) => a + az() * (b - a);
// las que venden sentadas salen de puestos.js. Las lavanderas van en la misma lista
export const SENTADAS = [...VENDEN], PUESTO = arma(VENDEN); // PUESTO: los montones y las piezas, iguales a los de la fisica
VENDEN.forEach((s, i) => { s.q = i % 3 === 1 ? 'mujer' : 'negra'; }); // con esqueleto: las mueve vendedoras.js
LAVAN.forEach(([x, z, g], i) => SENTADAS.push({ x, z, g, id: 'l' + i, y: pisoTosca(x, z), q: i % 3 === 2 ? 'vieja' : 'mestiza' }));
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
// los cueros, las pilas, las gallinas atadas y las piezas que se sueltan. A: lo que devuelve arma(), en puestos.js. grupo: donde van las piezas sueltas
export async function mercaderia({ A, V, lod, lienzo, materiaGente, grupo }) {
  const TURNOS = [], Y = new THREE.Vector3(0, 1, 0), color = materiaGente(new THREE.MeshStandardMaterial({ name: 'fruta', roughness: .8, vertexColors: true })), brilla = materiaGente(new THREE.MeshStandardMaterial({ name: 'fruta', roughness: .38, vertexColors: true })); color.vertexColors = brilla.vertexColors = true;
  // una tanda de cosas iguales. L: { x, y, z, g, e, vuelco, id }. Cada una se va con quien la vende
  const M = (l, mundo) => { m4.compose(v0.set(l.x, l.y, l.z), q4.setFromEuler(e4.set(l.vuelco || 0, l.g || 0, l.rueda || 0, 'YXZ')), v1.setScalar(l.e || 1)); if (mundo) m4.multiply(mundo); return m4; };
  const tanda = (cerca, lejos, L, radio, hasta, mundo) => { if (!L.length) return; const a = new Float32Array(L.length * 16); L.forEach((l, i) => M(l, mundo).toArray(a, i * 16)); const q = lod(cerca, lejos, a, L.length, radio); q.hasta = hasta; TURNOS.push({ q, todas: a, ids: L.map(l => l.id), de: L.map(l => l.j ?? -1) }); };
  const C = { cuero: A.cueros }, canasta = V.objetos.canasta; A.M.forEach((m, j) => { m.j = j; (C[m.q] ??= []).push(m); }); // las pilas enteras; la que alguien toco la dibuja SUELTAS, pieza por pieza
  for (const k of ['naranja', 'zapallo', 'papa', 'cebolla', 'huevo', 'perdiz']) { await cede(); const [a, b] = montada(k); tanda([[a, k === 'naranja' ? brilla : color, 1]], [[b, color, 0]], C[k] || [], 9, 70); }
  tanda([[canasta.geometry, canasta.material, 1]], [[canasta.userData.lejos, canasta.material, 1]], C.canasta || [], 8, 80, canasta.matrixWorld);
  const ATADAS = (C.gallina || []).map(l => { const b = V.animal('gallina', 'quieto', l.e); b.vida = null; b.caja.position.set(l.x, l.y, l.z); b.caja.rotation.set(0, l.g, l.rueda, 'YXZ'); V.grupo.add(b.caja); return { b, id: l.id, i: l.i0 }; }), DE_PIEZA = new Map(ATADAS.map(a => [a.i, a.b.caja])); // las gallinas atadas, echadas de costado: respiran y mueven la cabeza
  let petaca = null; // cueros de vaca, con el pelo para arriba: colorado, overo y bayo. El borde se ondula
  const cuero = (base, mancha, n) => lienzo(512, 512, (x, w, h) => { const r = semilla(n * 977 + 5), bo = a => { const s = Math.max(0, Math.abs(Math.sin(2 * a + .15)) - .58) / .42; return (.335 + .135 * s ** 1.6 + .012 * Math.sin(a * 9 + n) + .008 * Math.sin(a * 23)) * w; }; x.beginPath(); for (let i = 0; i <= 180; i++) { const a = i / 180 * 6.2832, d = bo(a); x[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d * 1.06); } x.closePath(); x.clip(); x.fillStyle = base; x.fillRect(0, 0, w, h);
    if (mancha) for (let i = 0; i < 9; i++) { x.fillStyle = mancha; x.beginPath(); const a = r() * w, b = r() * h, R = 30 + r() * 62; for (let k = 0; k <= 24; k++) { const t = k / 24 * 6.2832, d = R * (1 + .3 * Math.sin(t * 3 + i) + .16 * Math.sin(t * 7)); x[k ? 'lineTo' : 'moveTo'](a + Math.cos(t) * d, b + Math.sin(t) * d * .8); } x.fill(); }
    for (let i = 0; i < 9000; i++) { const a = r() * w, b = r() * h, l = 5 + r() * 9, t = Math.atan2(b - h / 2, a - w / 2) * .35 + 1.57 + (r() - .5) * .5; x.strokeStyle = `rgba(${r() < .5 ? '20,12,6' : '235,205,165'},${.05 + r() * .10})`; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(t) * l, b + Math.sin(t) * l); x.stroke(); }
    const g = x.createLinearGradient(w * .40, 0, w * .60, 0); g.addColorStop(0, 'rgba(20,10,4,0)'); g.addColorStop(.5, 'rgba(20,10,4,.30)'); g.addColorStop(1, 'rgba(20,10,4,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const a = r() * w, b = r() * h, q = x.createRadialGradient(a, b, 2, a, b, 24 + r() * 50); q.addColorStop(0, 'rgba(120,92,62,.28)'); q.addColorStop(1, 'rgba(120,92,62,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); } });
  const gc = new THREE.PlaneGeometry(2.1, 2.0, 22, 20).rotateX(-P / 2), p = gc.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), o = Math.min(1, Math.hypot(x, z) / .95) ** 3; p.setY(i, .014 + o * (.020 + .022 * Math.sin(Math.atan2(z, x) * 7 + 1)) + .006 * Math.sin(x * 9 + z * 6)); } gc.computeVertexNormals();
  const gl = new THREE.PlaneGeometry(2.1, 2.0, 3, 3).rotateX(-P / 2).translate(0, .022, 0); for (const [t, [a, b]] of [['#3a261b', null], ['#8b7f6b', '#2f1d14'], ['#5b4835', null], ['#221813', '#85795f']].entries()) { await cede(); const m = materiaGente(new THREE.MeshStandardMaterial({ name: 'manta', map: cuero(a, b, t), alphaTest: .5, roughness: .85 })); tanda([[gc, m, 0]], [[gl, m, 0]], C.cuero.filter((_, i) => i % 4 === t), 16, 160); if (t === 0) petaca = petacas(m); }
  function petacas(m) { // petacas: cajas de cuero crudo cosido, apiladas (Vidal, p. 24)
    const g = (a, b, c, y) => { const q = new THREE.BoxGeometry(a, b, c, 5, 3, 4), p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / a * 2, h = p.getY(i) / b * 2, z = p.getZ(i) / c * 2, k = 1 + .07 * (1 - h * h) - .05 * Math.max(Math.abs(x) + Math.abs(z) - 1.6, 0); p.setXYZ(i, p.getX(i) * k, p.getY(i) + y + .012 * (1 - x * x) * h, p.getZ(i) * k); u.setXY(i, .36 + u.getX(i) * .28, .36 + u.getY(i) * .28); } q.computeVertexNormals(); return q; }, G = mergeGeometries([g(.62, .30, .42, .15), g(.65, .085, .45, .315), g(.58, .28, .40, .50).rotateY(.12), g(.61, .08, .43, .655).rotateY(.12)]); return [G, m]; }
  await cede();
  const SUELTAS = ponSueltas({ A, grupo, color, brilla, mallas: { canasta: { cerca: [canasta.geometry, canasta.material], lejos: [canasta.userData.lejos, canasta.material], mundo: canasta.matrixWorld }, petaca: { cerca: petaca, lejos: petaca } }, gallina: (i, p, q) => { const c = DE_PIEZA.get(i); c.position.copy(p); c.quaternion.copy(q); } });
  // quienes estan a esta hora: los que se fueron se llevaron lo suyo
  let esta = () => true, F = null; const tocada = j => j >= 0 && F && F[MON + j] > 0;
  function arma_() { for (const { q, todas, ids, de } of TURNOS) { let n = 0; if (q.M === todas) q.M = new Float32Array(todas.length); for (let i = 0; i < ids.length; i++) { if (ids[i] !== 'carro' && !esta(ids[i]) || tocada(de[i])) continue; const M = q.M; for (let k = 0, a = i * 16, b = n * 16; k < 16; k++) M[b + k] = todas[a + k]; n++; } q.n = n; } }
  const habia = new Uint8Array(A.M.length); let ver = -1;
  return { SUELTAS, tanda, color, brilla, turno(f) { esta = f; for (const { b, id } of ATADAS) b.fuera = !esta(id); arma_(); },
    // en cada cuadro. N y B: la columna de la fisica en los dos ultimos pasos. Devuelve si alguna pila se desarmo o volvio a su lugar
    cuadro(N, B, mez, ojo) { F = B; SUELTAS.cuadro(N, B, mez, ojo); if (B[0] === ver) return false; ver = B[0]; let cambio = false; for (let j = 0; j < habia.length; j++) if (habia[j] !== B[MON + j]) { habia[j] = B[MON + j]; cambio = true; if (!habia[j] && A.M[j].q === 'gallina') acuesta(j); } if (cambio) arma_(); return cambio; } };
  function acuesta(j) { const m = A.M[j], c = DE_PIEZA.get(m.i0); c.position.set(m.x, m.y, m.z); c.rotation.set(0, m.g, m.rueda, 'YXZ'); }
}
export async function ponerMercado({ V, lod, lienzo, materiaGente, fijos, grupo }) {
  for (const s of SENTADAS) fijos.push([s.x, s.y, s.z, s.g, .42, .42, .42, 0, .42, .1, s.id]);
  const MER = await mercaderia({ A: PUESTO, V, lod, lienzo, materiaGente, grupo }), { tanda, color, brilla } = MER;
  await cede(); // los carros del pescado
  { const o = V.objetos.carreton, g = o.geometry.attributes.position, alto = (() => { let y = 0; for (let i = 0; i < g.count; i++) { v0.fromBufferAttribute(g, i).applyMatrix4(o.matrixWorld); if (Math.abs(v0.x) < .35 && Math.abs(v0.z) < .45) y = Math.max(y, v0.y); } return y; })(), F = montadaDe('pez', 26, .052, { tapa: .45, tira: 1, varia: .22, abre: 1.5 }), T = CARROS.map(([x, z, g], i) => ({ x, z, y: piso(x, z), g, id: 'carro' }));
    tanda([[o.geometry, o.material, 1]], [[o.userData.lejos, o.material, 1]], T, 14, 0, o.matrixWorld); tanda([[F[0], brilla, 1]], [[F[1], color, 0]], T.flatMap((t, i) => [-.42, .28].map(d => ({ ...t, x: t.x + Math.sin(t.g) * d, z: t.z + Math.cos(t.g) * d, y: t.y + alto + .01, g: t.g + d, id: 'pesca' + i }))), 12, 90); for (const t of T) fijos.push([t.x, t.y, t.z, t.g, .72, .6, 1.3, 0, .6, 0]); }
  await cede(); { const R = []; COLGADERO.forEach((z, k) => { for (let i = 0; i < 9; i++) { const x = -71 + i * 1.75; R.push({ x: x + entre(-.1, .1), y: 2.36, z, g: entre(-.5, .5) + (k ? P : 0), e: entre(.86, 1.02), id: 'res' + (k * 9 + i) }); } }); tanda([[media(1), color, 1]], [[media(0), color, 1]], R, 14, 120); }
  // ellas
  const TONOS = { mestiza: [[1, 1, 1], [.35, 1.6, 3.6], [2.4, 2.1, 1.7]], vieja: [[1, 1, 1], [3.2, 1.6, .5], [1.5, 1.9, 2.6]] };
  for (const q in TONOS) TONOS[q].forEach((c, t) => { const v = V.quieta(q), m = v.tinta(new THREE.Color(...c), .38); tanda([[v.cerca, m, 1]], [[v.lejos, m, 1]], SENTADAS.filter((s, i) => s.q === q && Math.floor(i / 3) % 3 === t), 15, 0); });
  return MER;
}
