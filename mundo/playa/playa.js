// La playa y el pie de la barranca: toscas, juncos, totoras, casitas, redes, ropa tendida y las carretillas que entran al agua.
// Que habia y donde: docs/referencias/rio.md y docs/referencias/naturaleza.md. Las vistas de 1794 muestran casitas al pie de la barranca, sobre todo al sur del Fuerte. Carpas, ninguna
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { GLTFLoader, mergeGeometries } from '../../src/lib/three.js';
import { suelo, dFuerte } from '../../src/terreno.js';
import { leeRuido } from '../../src/dibujo/materia.js';
import { suave } from '../../src/datos.js';
import { azar } from '../vida/vecinos.js';
import { cede } from '../../src/dibujo/detalle.js';

let sem = 77; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, Y = new THREE.Vector3(0, 1, 0), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), qt = new THREE.Quaternion(), m4 = new THREE.Matrix4(), eu = new THREE.Euler();
const h2 = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
const ruido = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; }, rugo = (x, z) => ruido(x, z) * .5 + ruido(x * 2.1 + 7, z * 2.1) * .28 + ruido(x * 4.7, z * 4.7 + 3) * .22;
const matrices = (L, f) => { const M = new Float32Array(L.length * 16); L.forEach((l, i) => { f(l, i); m4.compose(v0, qt, v1).toArray(M, i * 16); }); return M; };

// Tosca: la unica piedra natural de la costa. Planchas bajas y pardas, con pozos, que asoman del barro en lenguas y se meten en el agua
export const LAVAN = [[63.5, 273.2, .5], [67.2, 271.6, .1], [74.5, 274.0, -.4], [90, 272.4, .3], [-22, 272.6, .2], [98.5, 274.8, -.7]];
const altoTosca = (x, z) => {
  const orilla = suave(256, 270, z) * (1 - suave(300, 316, z)), zona = .55 * suave(-60, 10, x) * (1 - suave(125, 175, x)) + .42 * (1 - suave(-190, -120, x)) + .25, n = rugo(x * .085 + z * .03, z * .055 + 4), k = n + zona * .24 - (1 - orilla) * .6 - .575; if (k < -.04) return 0;
  const lo = Math.floor(rugo(x * .35, z * .35) * 5) / 5, pozo = suave(.62, .72, ruido(x * .9 + 31, z * .9)); return Math.max(0, suave(-.03, .05, k) * (.09 + lo * .22) * (1 - pozo * .75) + (rugo(x * 2.3, z * 2.3) - .5) * .09 * suave(0, .05, k)); };
export const pisoTosca = (x, z) => z > 250 && z < 318 ? suelo(x, z) + Math.max(0, altoTosca(x, z) - .05) : suelo(x, z);
async function toscas(esc, materia) {
  const p = .5, x0 = -235, nx = 980, z0 = 256, nz = 122, H = new Float32Array(nx * nz), id = new Int32Array(nx * nz).fill(-1), P = [], I = []; for (let j = 0; j < nz; j++) { await cede(); for (let i = 0; i < nx; i++) H[j * nx + i] = altoTosca(x0 + i * p, z0 + j * p); }
  const v = (i, j) => { const k = j * nx + i; if (id[k] < 0) { id[k] = P.length / 3; const x = x0 + i * p + (h2(i, j) - .5) * .3, z = z0 + j * p + (h2(j, i) - .5) * .3; P.push(x, suelo(x, z) + H[k] - .05, z); } return id[k]; };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; if (H[k] + H[k + 1] + H[k + nx] + H[k + nx + 1] < .03) continue; const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); I.push(a, c, b, b, c, d); }
  await cede(); // cada cara con su propia normal, asi las planchas quedan con filo
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g0.setIndex(I); const g = g0.toNonIndexed(); g.computeVertexNormals(); const n = g.attributes.normal, s = g0.clone(); s.computeVertexNormals(); const sn = s.attributes.normal; for (let q = 0; q < I.length; q++) { v0.fromBufferAttribute(n, q).lerp(v1.fromBufferAttribute(sn, I[q]), .45).normalize(); n.setXYZ(q, v0.x, v0.y, v0.z); }
  await cede(); g.setIndex([...Array(I.length).keys()]); const o = new THREE.Mesh(g, materia('tosca', new THREE.Color(.118, .088, .060), '#b8452a')); o.receiveShadow = true; o.castShadow = false; esc.add(o); return I.length / 3;
}
// matas de tallos: cada tallo es una tira que se afina y se dobla
function mata(n, alto, ancho, abre, dobla, tramos = 3, junto = .22) {
  const P = [], N = [], I = []; for (let i = 0; i < n; i++) { const a = az() * 6.283, r = Math.sqrt(az()) * junto, x = Math.cos(a) * r, z = Math.sin(a) * r, h = alto * (.62 + az() * .5), g = a + (az() - .5) * 1.6, dx = Math.cos(g), dz = Math.sin(g), l = abre * (.3 + az()), d = dobla * az(), w = ancho * (.7 + az() * .6), b = P.length / 3;
    for (let k = 0; k <= tramos; k++) { const t = k / tramos, f = l * t + d * t * t, y = h * (t - d * .35 * t * t), e = w * (1 - t * .85) / 2; P.push(x + dx * f - dz * e, y, z + dz * f + dx * e, x + dx * f + dz * e, y, z + dz * f - dx * e); N.push(dx * .5, .85, dz * .5, dx * .5, .85, dz * .5); if (k) I.push(b + k * 2 - 2, b + k * 2 - 1, b + k * 2, b + k * 2, b + k * 2 - 1, b + k * 2 + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
function plantas(materia, lod) {
  const ver = new THREE.Color(.135, .135, .052), seco = new THREE.Color(.30, .235, .115), mJ = materia('junco', ver, '#b8452a'), mS = materia('junco', seco, '#b8452a'), mP = materia('junco', new THREE.Color(.165, .150, .060), '#b8452a'), mE = materia('junco', new THREE.Color(.075, .040, .020), '#b8452a');
  const J = [], T = [], P = []; for (let i = 0; i < 16000 && J.length + T.length < 1100; i++) { const x = -325 + az() * 650, z = 262 + az() * 46, y = suelo(x, z), h = -8.25 - y, lejos = suave(100, 190, Math.abs(x + 5)), n = rugo(x * .045 + 9, z * .05); if (h < -.30 || h > .42 || n < .62 - lejos * .22 || dFuerte(x, z) < 6) continue; (rugo(x * .06 + 40, z * .06) > .56 ? T : J).push([x, y - .03, z, .8 + az() * .55]); }
  const pon = l => { v0.set(l[0], l[1], l[2]); qt.setFromAxisAngle(Y, az() * 6.28); v1.set(l[3], l[3] * (.85 + az() * .3), l[3]); };
  lod([[mata(58, 1.45, .013, .30, .22, 3, .30), mJ, 1]], [[mata(17, 1.45, .040, .30, .22, 2, .30), mJ, 0]], matrices(J, pon), J.length, 42);
  const esp = []; for (let i = 0; i < 7; i++) { const a = az() * 6.28, r = az() * .22, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.65 + az() * .35, c = new THREE.CylinderGeometry(.013, .013, .17, 6); c.translate(x * 1.6, h, z * 1.6); c.deleteAttribute('uv'); esp.push(c); const t = new THREE.CylinderGeometry(.003, .004, h, 4, 1, true); t.translate(x * 1.3, h / 2, z * 1.3); t.deleteAttribute('uv'); esp.push(t); }
  lod([[mata(38, 1.75, .026, .26, .55, 4, .26), mS, 1], [mergeGeometries(esp), mE, 0]], [[mata(13, 1.7, .070, .26, .55, 2, .26), mS, 0]], matrices(T, pon), T.length, 42);
  // lomadas de pasto corto entre la barranca y el agua: ahi tendian la ropa
  for (let i = 0; i < 90000 && P.length < 9000; i++) { const x = -260 + az() * 520, z = 226 + az() * 44, y = suelo(x, z); if (y > -7.0 || leeRuido(x * .10 + 31, -z * .10 + 31) < .515 + az() * .05 || altoTosca(x, z) > .02 || dFuerte(x, z) < 1) continue; P.push([x, y - .015, z, .7 + az() * .8]); }
  lod([[mata(26, .17, .009, .13, .10, 2, .16), mP, 0]], [], matrices(P, pon), P.length, 40); return { juncos: J.length, totoras: T.length, pasto: P.length };
}
const CASAS = [['casita_b', -84, 241, .10], ['casita_a', -112, 238.5, -.12], ['casita_c', -131, 243, .22], ['casita_b', -158, 239, -.2], ['casita_a', -190, 241.5, .08], ['casita_c', -215, 238, -.1]], TENDALES = [[-119, 252, .4], [-140, 254, -.3], [-78, 254, 1.2]], PALOS = [[-70, 236, 1.45], [-172, 247, .1], [-146, 233, .05]];
export async function ponerPlaya(esc, { materia, materiaGente, lod, lienzo, fijos, V }) {
  await toscas(esc, materia); await cede(); plantas(materia, lod); await cede();
  const { scene } = await new GLTFLoader().loadAsync(SITIO + 'mundo/playa/playa.glb'), P = {}, M = {}; const red = lienzo(128, 128, (x, w, h) => { x.strokeStyle = '#4a3a24'; x.lineWidth = 3.4; for (let i = -4; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + w, h); x.stroke(); x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 - w, h); x.stroke(); } }); red.wrapS = red.wrapT = THREE.RepeatWrapping;
  scene.traverse(o => { if (!o.isMesh) return; const [b, m] = (o.name.includes('__') ? o.name : o.parent.name).split('__'); (P[b] ??= []).push([o.geometry, M[m] ??= m === 'red' ? materiaGente(new THREE.MeshStandardMaterial({ name: 'manta', map: red, alphaTest: .22, roughness: 1 })) : materia(m === 'cabo' ? 'cabo' : m, o.material.color, '#b8452a'), m]); });
  const pon = (n, x, y, z, g, r = 0) => { const o = new THREE.Group(); for (const [geo, mat] of P[n]) { const q = new THREE.Mesh(geo, mat); q.castShadow = q.receiveShadow = true; o.add(q); } o.position.set(x, y, z); o.rotation.set(0, g, r, 'YXZ'); esc.add(o); o.updateMatrixWorld(true); return o; };
  for (const [n, x, z, g] of CASAS) { const y = Math.min(suelo(x, z), suelo(x, z + 2)) + .12, [l, w] = { casita_a: [7.2, 4.2], casita_b: [6, 3.9], casita_c: [5.4, 3.7] }[n]; pon(n, x, y, z, g); fijos.push([x, y, z, g, l / 2 + .2, 1.6, w / 2 + .2, 0, 1.6, 0]); }
  for (const [x, z, g] of TENDALES) pon('tendal', x, suelo(x, z), z, g); for (const [x, z, g] of PALOS) { pon('empalizada', x, suelo(x, z), z, g); fijos.push([x, suelo(x, z), z, g, 4.6, .6, .12, 0, .5, 0]); }
  // ropa sobre el pasto, estirada y con arrugas
  const g = new THREE.PlaneGeometry(1, 1, 16, 16).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), b = Math.max(Math.abs(x), Math.abs(z)) * 2; p.setXYZ(i, x + Math.sin(z * 9) * .03 * b, .045 + .022 * Math.sin(x * 13 + z * 5) + .015 * Math.sin(z * 21 + x * 3) - .02 * b ** 4, z + Math.sin(x * 8 + 1) * .035 * b); } g.computeVertexNormals(); g.setIndex(g.index); const q = g.clone(); q.deleteAttribute('uv');
  const COL = [[.70, .67, .60], [.62, .58, .50], [.36, .12, .08], [.16, .20, .28], [.66, .63, .56]]; COL.forEach((c, k) => { const L = []; for (let i = 0; i < 60 && L.length < 7; i++) { const [cx, cz] = [[72, 258], [58, 256], [90, 259], [-26, 258]][i % 4], x = cx + (az() - .5) * 13, z = cz + (az() - .5) * 8; if (altoTosca(x, z) > .02) continue; L.push([x, suelo(x, z), z, .7 + az() * .7, 1.1 + az() * .9, (az() - .5) * .5]); } lod([[q, materia('tela', new THREE.Color(...c), '#b8452a'), 0]], [], matrices(L, l => { v0.set(l[0], l[1], l[2]); qt.setFromAxisAngle(Y, l[5]); v1.set(l[3], 1, l[4]); }), L.length, 120); });
  // carretillas con sus dos caballos, esperando pasajeros con el agua por la panza; y los pescadores, a caballo, abriendo la red
  const bicho = (x, z, giro, quien, color) => { const b = V.animal('caballo', 'quieto'); if (quien) V.monta(b, quien, color); b.caja.position.set(x, suelo(x, z), z); b.caja.rotation.y = giro; esc.add(b.caja); fijos.push(V.bulto(b)); };
  for (const [x, z] of [[-60, 268], [-54, 272], [-63, 275], [18, 279], [23, 274], [95, 271]]) V.sueltos.pon('gaviota', esc, x, z, 6); for (const [x, z] of [[-58, 285], [10, 292], [70, 288]]) V.sueltos.ronda('gaviota', esc, x, z, 17, 10); // «frecuentaban los lugares publicos», dice Vidal de las gaviotas (p. 38)
  for (const [x, z, giro] of [[4, 306, 1.35], [33, 307, 1.8], [44, 268, 1.62]]) { const s = Math.sin(giro), c = Math.cos(giro), at = (a, b) => [x + c * a + s * b, z - s * a + c * b]; pon('carretilla', x, suelo(x, z), z, giro); fijos.push([x, suelo(x, z), z, giro, 1.5, 1.2, 1.1, 0, 1.2, 0]); for (const l of [-.5, .5]) bicho(...at(3.5, l), giro + Math.PI / 2); }
  { const a = [-92, 306], b = [-122, 303], quien = ['paisano', 'negro']; [a, b].forEach(([x, z], i) => bicho(x, z, i ? 2.9 : 3.4, quien[i], i));
    const L = []; for (let i = 0; i <= 44; i++) { const t = i / 44; L.push([a[0] + (b[0] - a[0]) * t, -8.22, a[1] + (b[1] - a[1]) * t + Math.sin(Math.PI * t) * 17]); } const co = new THREE.SphereGeometry(.075, 7, 5); co.deleteAttribute('uv'); lod([[co, materia('cabo', new THREE.Color(.34, .22, .11), '#b8452a'), 0]], [], matrices(L, l => { v0.set(...l); qt.identity(); v1.setScalar(1); }), L.length, 160); }
}
