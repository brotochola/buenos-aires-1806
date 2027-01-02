// Las lavanderas de la playa: de rodillas sobre la tosca, cada una con su piedra, su ropa y su paleta. Quienes eran y como lavaban: docs/referencias/lavanderas.md
// Son los cuerpos de la gente, con huesos. Antes eran la misma estatua que las vendedoras del mercado, que ofrece algo con la mano y no se mueve.
// Los gestos se arman al cargar (lavanderas_gestos.js) y la pollera ya viene caida sobre las piernas (pollera.js). La paleta va en la mano mientras pega, y despues queda en el piso.
// Tres versiones segun la distancia, como el resto de la gente, y todas con el mismo esqueleto. A la que no se ve no se le mueve ni un hueso.
import * as THREE from '../../src/lib/three.js';
import { entra, SOLO_SOMBRA } from '../../src/dibujo/recorte.js';
import { trae } from '../vida/partes.js';
import { clipsDe } from '../pulperia/posturas.js';
import { LAVAN as GESTOS, PIEDRA, DURA, TOMA, DEJA, RETUERCE, GOLPES, DEDOS, empuna } from './lavanderas_gestos.js';
import { mallaCaida, esqueletoCaido, mallaCorpino, esqueletoDePie } from './pollera.js';
import { LAVAN, pisoTosca } from './playa.js';

// quien es cada una: el cuerpo, el color de la blusa no cambia, el de la pollera si (ABAJO, en vida.js). Casi todas eran negras o mulatas; una blanca era rara (Wilde)
const QUIENES = [['negra', 1], ['negra', 0], ['mujer', 3], ['negra', 3], ['negra', 4], ['negra', 2]], CORPINO = [[.42, .33, .23], [.20, .25, .33], [.50, .44, .34], [.27, .21, .16], [.40, .18, .12], [.30, .28, .17]], ROPA = [[.46, .43, .36], [.38, .34, .27], [.44, .41, .35], [.25, .09, .06], [.42, .37, .29], [.12, .15, .21]];
const CERCA = 15, MEDIA = 42, LEJOS = 420, QUIETAS = 130, CAE = RETUERCE[1] + .6; // metros: hasta donde va cada version; mas alla de QUIETAS no se mueven, porque no se nota
const { sin, cos, max, min, abs, hypot, PI } = Math, sube = (t, a, b) => { t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- lo que usan ----------
const semilla = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const deforma = (g, f) => { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
// la paleta de madera: mango y hoja de una sola pieza. El mango va a lo largo de z, y se agarra en el cero; pega con la cara de abajo
function hazPaleta() {
  return deforma(new THREE.BoxGeometry(2, 2, 2, 8, 4, 28), v => { const t = (v.z + 1) / 2, hoja = sube(t, .34, .46), punta = sube(t, .93, 1), ancho = .0145 + .034 * hoja - .012 * punta, grueso = .0135 - .0035 * hoja - .003 * punta, a = Math.atan2(v.y, v.x), r = 1 / (abs(cos(a)) ** 3.2 + abs(sin(a)) ** 3.2) ** (1 / 3.2), k = max(abs(v.x), abs(v.y)); v.set(cos(a) * r * k * ancho, sin(a) * r * k * grueso + .0006 * sin(t * 40), -.075 + t * .445); });
}
// la piedra donde lava: un pedazo de tosca gastada, hundido en el piso. Como las planchas de la playa, cada cara lleva su propia normal (el dibujo de la piedra se apoya en ella)
const hazPiedra = n => { const r = semilla(n * 531 + 7), LA = 11, on = Array.from({ length: LA }, (_, i) => [(i + .25 + r() * .5) / LA * 2 * PI, .88 + r() * .26]), AN = [[1.34, -.25], [1.22, .045], [1.04, PIEDRA.y - .035], [.90, PIEDRA.y], [.48, PIEDRA.y - .006]], P = [], I = []; for (const [k, y] of AN) for (const [a, b] of on) { const q = 1 / (abs(cos(a)) ** 4 + abs(sin(a)) ** 4) ** .25, j = y < .1 ? .025 : .008; P.push(cos(a) * q * k * b * .335 + (r() - .5) * j, y + (y > .16 || y < 0 ? 0 : (r() - .5) * .03), sin(a) * q * k * b * .215 + (r() - .5) * j); } P.push(0, PIEDRA.y - .010, 0);
  for (let c = 0; c < AN.length; c++) for (let i = 0; i < LA; i++) { const a = c * LA + i, b = c * LA + (i + 1) % LA; if (c === AN.length - 1) I.push(a, P.length / 3 - 1, b); else I.push(a, a + LA, b, b, a + LA, b + LA); }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setIndex(I); s.computeVertexNormals(); const g = s.toNonIndexed(), u = new THREE.Vector3(), v = new THREE.Vector3(); g.computeVertexNormals(); for (let k = 0; k < I.length; k++) { u.fromBufferAttribute(g.attributes.normal, k).lerp(v.fromBufferAttribute(s.attributes.normal, I[k]), .4).normalize(); g.attributes.normal.setXYZ(k, u.x, u.y, u.z); } return g; };
// las telas hechas un bollo, ya calculadas (taller/ropa.mjs). El color de cada punto es la luz del cielo que le llega. De lejos, la misma tela con un cuarto de los puntos
const red = (n, p) => { const I = []; for (let j = 0; j + p < n; j += p) for (let i = 0; i + p < n; i += p) { const a = j * n + i, b = a + p, c = a + p * n; I.push(a, c, b, b, c, c + p); } return new THREE.BufferAttribute(new Uint16Array(I), 1); };
const hazTela = (D, k) => { const n = D.lados[k], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(D[k + '_p'], x => x / 30000), 3)); g.setIndex(red(n, 1)); g.computeVertexNormals(); const l = D[k + '_l'], C = new Float32Array(n * n * 3); for (let i = 0; i < C.length; i++) C[i] = .22 + .78 * l[i / 3 | 0] / 255; g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const poco = new THREE.BufferGeometry(); for (const x in g.attributes) poco.setAttribute(x, g.attributes[x]); poco.setIndex(red(n, 3)); return [g, poco]; };
// la prenda que lavan, moviendose: ya viene calculada con las manos y la paleta (taller/fregar.mjs). Aca solo se lee el cuadro que toca y se sacan las normales de la cuadricula. Las listas son de cada una y se reusan
function hazPrenda(F) {
  const n = F.lado, N = n * n, P = F.p, L = F.l, g = new THREE.BufferGeometry(), A = ['position', 'normal', 'color'].map(k => { const a = new THREE.BufferAttribute(new Float32Array(N * 3), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }), [p, nn, c] = A.map(a => a.array), E = 1 / 30000;
  // t: el segundo de la vuelta. suelta: cuanto volvio a la piedra, cuando deja todo para conversar
  function pon(t, suelta) {
    const f = t * F.fps, k = Math.floor(f), u = f - k, a = k % F.cuadros, b = (a + 1) % F.cuadros, ia = a * N * 3, ib = b * N * 3, la = a * N, lb = b * N, v = 1 - suelta; for (let i = 0; i < N * 3; i++) p[i] = ((P[ia + i] * (1 - u) + P[ib + i] * u) * v + P[i] * suelta) * E;
    for (let i = 0, k = 0; i < N; i++, k += 3) { const x = i % n, d = x < n - 1 ? k + 3 : k, e = x ? k - 3 : k, h = i < N - n ? k + n * 3 : k, m = i >= n ? k - n * 3 : k, ax = p[d] - p[e], ay = p[d + 1] - p[e + 1], az = p[d + 2] - p[e + 2], bx = p[h] - p[m], by = p[h + 1] - p[m + 1], bz = p[h + 2] - p[m + 2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nn[k] = nx * l; nn[k + 1] = ny * l; nn[k + 2] = nz * l; c[k] = c[k + 1] = c[k + 2] = .25 + .75 / 255 * ((L[la + i] * (1 - u) + L[lb + i] * u) * v + L[i] * suelta); }
    A[0].needsUpdate = A[1].needsUpdate = A[2].needsUpdate = true;
  }
  return [g, pon];
}
export async function ponerLavanderas({ esc, V, materia, fijos = [], cede = () => 0, lugares = LAVAN, piso = pisoTosca, suena = null }) {
  const [D, RO, CU, FR] = await Promise.all(['polleras', 'ropa', 'cuerpos', 'fregar'].map(n => trae(new URL(`./${n}.bin`, import.meta.url)))), G = new THREE.Group(), T = []; G.name = 'lavanderas'; esc.add(G);
  const TONO = '#b8452a', SUELTO = { suelto: true, alto: true }, palo = materia('cabo', new THREE.Color(.135, .082, .043), TONO, SUELTO), roca = materia('tosca', new THREE.Color(.118, .088, .060), TONO, SUELTO), gPaleta = hazPaleta(), redes = [red(FR.lado, 1), red(FR.lado, 1), red(FR.lado, 2)], mojada = ROPA.map(c => materia('tela', new THREE.Color(...c).multiplyScalar(.82), TONO, { ...SUELTO, vertexColors: true, roughness: .62 })), telas = ROPA.map(c => materia('tela', new THREE.Color(...c), TONO, { ...SUELTO, vertexColors: true })), TE = Object.fromEntries(['canasta', 'monton'].map(k => [k, hazTela(RO, k)]));
  const clips = {}; for (const q of new Set(lugares.map((_, i) => QUIENES[i % QUIENES.length][0]))) { await cede(); const g = V.modelo(q); clips[q] = await clipsDe(g.scene, g.animations, Object.keys(GESTOS), { lista: GESTOS, cede }); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m4 = new THREE.Matrix4(), uno = new THREE.Vector3(1, 1, 1), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), ARRIBA = new THREE.Vector3(0, 1, 0);

  // ---------- las versiones de lejos: los mismos puntos de cada prenda con menos triangulos ----------
  const geos = {}, hecha = (k, f) => geos[k] ??= f(), menos = (q, n, g, k) => hecha(q + n + k, () => { const I = CU[`${q}_${n}_${k}`]; /* k: i, la de cerca; 0 y 1, las de lejos */ if (!I?.length) return null; const h = new THREE.BufferGeometry(); for (const x in g.attributes) h.setAttribute(x, g.attributes[x]); h.setIndex(new THREE.BufferAttribute(I, 1)); return h; });
  const deCorpino = {}, corpinos = CORPINO.map((c, k) => m => deCorpino[k] ??= V.ropaDeTela(m, new THREE.Color(...c)));
  const esfera = new THREE.Sphere(new THREE.Vector3(0, .5, .2), 1.1);
  async function arma(i) {
    const [x, z, g] = lugares[i], [q, color] = QUIENES[i % QUIENES.length], { r, P } = V.suelto(q, 0, color), caja = new THREE.Group(), cerca = [], media = [], poco = []; await cede(); r.updateMatrixWorld(true);
    const caida = esqueletoCaido(D, q, r), nada = new THREE.Matrix4(), cuelga = (geo, mat, sk) => { const o = new THREE.SkinnedMesh(geo, mat); r.add(o); o.bind(sk, nada); return o; }, TODAS = [];
    for (const n in P) for (const o of P[n]) { // el rebozo se va, y en su lugar va el corpiño
      if (n === 'manto') { o.removeFromParent(); TODAS.push(['corpino', cuelga(hecha(q + 'corpino', () => mallaCorpino(CU, q)), corpinos[i % corpinos.length](o.material), esqueletoDePie(o))]); } else if (n === 'abajo') { o.removeFromParent(); TODAS.push(['abajo', cuelga(hecha(q + 'abajo', () => mallaCaida(D, q, o.geometry.attributes.uv, o.geometry.index)), o.material, caida)]); } else TODAS.push([n.split('.')[0], o]); }
    for (const [n, o] of TODAS) { if (n === 'camisa') o.geometry = menos(q, n, o.geometry, 'i'); o.receiveShadow = true; o.castShadow = false; o.boundingSphere = esfera; cerca.push(o); [media, poco].forEach((L, k) => { const g = menos(q, n, o.geometry, k); if (!g) return; const s = o.clone(); s.geometry = g; s.bind(o.skeleton, o.bindMatrix); s.boundingSphere = esfera; o.parent.add(s); L.push(s); if (k && /^(piel|abajo|corpino|panuelo)$/.test(n)) { const h = s.clone(); h.bind(o.skeleton, o.bindMatrix); h.boundingSphere = esfera; h.layers.set(SOLO_SOMBRA); h.castShadow = true; h.receiveShadow = false; o.parent.add(h); } }); } await cede(); // la sombra la hace siempre la version mas liviana
    const cosa = (geo, mat, hace = true) => { const o = new THREE.Mesh(geo, mat); o.castShadow = hace; o.receiveShadow = true; caja.add(o); return o; }, tela = telas[i % telas.length], otra = telas[(i + 1) % telas.length];
    const paleta = cosa(gPaleta, palo), [gPrenda, ponPrenda] = hazPrenda(FR), prenda = cosa(gPrenda, mojada[i % mojada.length]), lado = i % 2 ? 1 : -1, piedra = cosa(hazPiedra(i), roca); piedra.position.set(0, 0, PIEDRA.z); piedra.rotation.y = sin(i * 7) * .12; paleta.matrixAutoUpdate = false;
    const { canasta } = V.objetos, ropa = [], en = (dx, dz) => piso(x + cos(g) * dx + sin(g) * dz, z - sin(g) * dx + cos(g) * dz), y = piso(x, z); // al lado, la canasta con lo que falta, y del otro lado lo que ya lavo
    { const o = new THREE.Mesh(canasta.geometry, canasta.material), dx = lado * .72, dz = .12; o.applyMatrix4(canasta.matrixWorld); o.position.add(a.set(dx, en(dx, dz) - y, dz)); o.castShadow = o.receiveShadow = true; caja.add(o); const s = cosa(TE.canasta[0], otra), l = cosa(TE.monton[0], tela); s.position.set(dx, en(dx, dz) - y + .09, dz); s.rotation.y = i * 2; s.scale.set(1.15, 1.5, 1.15); l.position.set(-lado * .62, en(-lado * .62, .46) - y, .46); l.rotation.y = i; ropa.push([s, TE.canasta], [l, TE.monton]); }
    caja.add(r); caja.scale.setScalar(.96 + (i * 37 % 10) / 10 * .07); caja.position.set(x, y, z); caja.rotation.y = g; caja.userData.mueve = 1.5; G.add(caja);
    const mz = new THREE.AnimationMixer(r), ac = clips[q].map(k => mz.clipAction(k)); ac.forEach((k, n) => { k.play(); k.setEffectiveWeight(n ? 0 : 1); }); const H = n => r.getObjectByName(n), cuello = H('neck_01'), testa = H('head'), frente = new THREE.Vector3(0, 0, 1).applyQuaternion(testa.getWorldQuaternion(new THREE.Quaternion()).invert());
    const s = { id: 'l' + i, i, q, caja, r, mz, ac, t: (i * 8.3) % DURA, vel: .94 + (i * 29 % 10) / 10 * .12, charla: 0, dice: 0, habla: null, mira: 0, golpes: 0, fuera: false, par: [cuello, testa], limpio: [new THREE.Quaternion(), new THREE.Quaternion()], testa, frente, mano: H('hand_r'), dedos: DEDOS.map(H), versiones: [cerca, media, poco], ropa, cual: -1, paleta, prenda, ponPrenda, salta: i, enMano: 0, suelo: [new THREE.Vector3(), new THREE.Quaternion()], ve: true };
    s.con = { id: s.id, n: -1, q, rol: 'piso', que: 'lavandera', alto: .95 * caja.scale.x, cerca: 1.75, p: caja.position, b: s };
    fijos.push([x, y, z, g, .42, .42, .60, 0, .42, .26, s.id]);
    // donde queda la paleta: justo donde la mano la suelta, acostada en el piso
    caja.updateMatrixWorld(true); pone(s, TOMA); agarre(s, s.suelo[0], s.suelo[1]); s.suelo[0].y = max(.02, en(s.suelo[0].x, s.suelo[0].z + .15) - y + .02); q0.setFromAxisAngle(ARRIBA, Math.atan2(a.set(0, 0, 1).applyQuaternion(s.suelo[1]).x, a.z)); s.suelo[1].copy(q0); return s;
  }
  function pone(s, t) { s.ac[0].time = t; s.mz.update(0); s.caja.updateMatrixWorld(true); }
  // la paleta en la mano, en ejes de la persona: el mango sale por el lado del pulgar y la hoja pega hacia donde apuntan los nudillos
  function agarre(s, p, q) {
    empuna(s.dedos, s.mano, p, q); s.caja.worldToLocal(p); q.premultiply(s.caja.getWorldQuaternion(q1).invert());
  }
  const tope = (x, m) => max(-m, min(m, x)), corto = x => Math.atan2(sin(x), cos(x));
  // levanta la cabeza y mira a la cara. Al que pasa lo mira de reojo cuando para a descansar
  function levanta(s, dt, ojo, d) {
    const quiere = s.habla ? 1 : d < 7 && s.t > 4.3 && s.t < 6.2 ? .75 : 0; s.mira += (quiere - s.mira) * (1 - Math.exp(-dt * (quiere ? 4 : 3))); if (s.mira < .004) return; const k = s.mira; s.testa.getWorldPosition(a); a.y += .09; a.subVectors(ojo, a).normalize(); b.copy(s.frente).applyQuaternion(s.testa.getWorldQuaternion(q0));
    const g0 = Math.atan2(b.x, b.z), g = tope(corto(Math.atan2(a.x, a.z) - g0), 1.15) * k, baja = tope(Math.asin(b.y) - Math.asin(a.y), .6) * k + (sin(s.reloj * 5.1) * .035 + sin(s.reloj * 2.3) * .03) * s.dice; c.set(cos(g0), 0, -sin(g0));
    for (let i = 0; i < 2; i++) { const h = s.par[i]; h.parent.getWorldQuaternion(q0); h.getWorldQuaternion(h.quaternion); h.quaternion.premultiply(q1.setFromAxisAngle(c, baja / 2)).premultiply(q1.setFromAxisAngle(ARRIBA, g / 2)).premultiply(q0.invert()); h.updateMatrixWorld(true); }
  }
  // que version se dibuja
  function version(s, n) { if (s.cual === n) return; s.cual = n; for (let k = 0; k < 3; k++) for (const o of s.versiones[k]) o.visible = k === n; for (const [o, g] of s.ropa) o.geometry = g[n ? 1 : 0]; s.prenda.geometry.setIndex(redes[n]); s.salta = 0; }
  // lo que suena entre un cuadro y el otro: cada golpe de la paleta, y el agua que cae al retorcer
  function suenan(s, antes, d) {
    const p = s.caja.position, t = s.t; for (let k = 0; k < GOLPES.length; k++) if (antes < GOLPES[k] && t >= GOLPES[k]) { s.golpes++; if (d < 130) suena?.('lavandera', p.x, p.y + .2, p.z); }
    if (d < 20 && antes < CAE && t >= CAE) suena?.('agua_cae', p.x, p.y + .2, p.z);
  }
  function mueve(s, dt, ojo, d) {
    s.reloj = (s.reloj || s.i) + dt; const antes = s.t, habla = s.habla ? 1 : 0; s.charla += tope(habla - s.charla, dt / .7); s.dice += tope((s.habla === 'dice' ? 1 : 0) - s.dice, dt / .5);
    if (habla && s.charla === 1) s.t = 0; else if (!habla && s.charla < .3 || s.charla === 0) s.t = (s.t + dt * s.vel) % DURA; // despues de conversar arranca de nuevo a fregar
    if (!s.charla) suenan(s, antes, d);
    if (d > QUIETAS) return; const e = s.charla * s.charla * (3 - 2 * s.charla), ac = s.ac; ac[0].setEffectiveWeight(1 - e); ac[1].setEffectiveWeight(e * (1 - s.dice)); ac[2].setEffectiveWeight(e * s.dice); ac[0].time = s.t; ac[1].time = s.reloj % ac[1].getClip().duration; ac[2].time = s.reloj % ac[2].getClip().duration;
    for (let i = 0; i < 2; i++) s.par[i].quaternion.copy(s.limpio[i]); s.mz.update(0); for (let i = 0; i < 2; i++) s.limpio[i].copy(s.par[i].quaternion); s.caja.updateMatrixWorld(true); if (d < 24) levanta(s, dt, ojo, d);
    // la paleta: en la mano o en el piso. El cambio cae justo cuando la mano esta ahi
    const t = s.t, quiere = t > TOMA && t < DEJA && s.charla < .5 ? 1 : 0; s.enMano += tope(quiere - s.enMano, dt * 7); agarre(s, s.paleta.position, s.paleta.quaternion); s.paleta.position.lerp(s.suelo[0], 1 - s.enMano); s.paleta.quaternion.slerp(s.suelo[1], 1 - s.enMano); s.paleta.updateMatrix(); s.paleta.updateMatrixWorld(true);
    // la prenda: de cerca cambia en cada cuadro, a media distancia en uno de cada tres
    if (s.cual < 2 ? s.cual === 0 || s.salta-- <= 0 : s.salta >= 0) { s.salta = s.cual < 2 ? 2 : -1; s.ponPrenda(s.cual < 2 ? t : 0, s.cual < 2 ? e : 0); }
  }
  for (let i = 0; i < lugares.length; i++) { await cede(); T.push(await arma(i)); }
  // en cada cuadro. ojo: la camara
  function cuadro(dt, ojo) {
    dt = min(dt, .05); for (let n = 0; n < T.length; n++) { const s = T[n], p = s.caja.position, d = hypot(p.x - ojo.x, p.y - ojo.y, p.z - ojo.z); s.caja.visible = !s.fuera && d < LEJOS; if (!s.caja.visible) continue; s.ve = entra(p.x, p.y + .5, p.z, 1.6); if (!s.ve && d > 20 && !s.habla && !s.charla) { const antes = s.t; s.t = (s.t + dt * s.vel) % DURA; suenan(s, antes, d); continue; } version(s, d < CERCA || s.habla ? 0 : d < MEDIA ? 1 : 2); mueve(s, dt, ojo, d); }
  }
  for (const s of T) { version(s, 2); mueve(s, .016, c.set(0, 0, 0), 30); }
  return { G, T, cuadro, hablan: T.map(s => s.con), turno(esta) { for (const s of T) s.fuera = !esta(s.id); } };
}
