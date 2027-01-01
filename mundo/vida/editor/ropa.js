// La ropa del editor: teñirla, y coserle la fisica a la pollera, al rebozo y al poncho. Aca se la arma y se la dibuja; el que la mueve es el hilo de fisica (fisica.js y ropaviva.js)
import * as THREE from '../../../src/lib/three.js';
import { ajustaPollera, ajustaManto, leeHuesos, tinteFisico } from '../tela.js';
import { compila, creaColgado } from '../tela_nucleo.js';
import { graba, palos } from '../ropaviva.js';
import { CLIPS } from './datos.js';
const PI = Math.PI, v = new THREE.Vector3(), w = new THREE.Vector3(), ARRIBA = new THREE.Vector3(0, 1, 0);
export const cualEs = m => m.name.replace(/\.?\d+$/, ''), POSE = 10 / 24; // el momento de Idle_Loop en que se simulo la tela en Blender (ver blender/gente/exporta.py)

// ---------- teñir ----------
// Cada tela trae su dibujo. Para que se vea el color elegido, se divide por el color promedio de la foto. Las casi negras no sirven para teñir: al aclararlas se les ven los escalones, asi que van lisas
const MEDIOS = new WeakMap(), DE_FABRICA = new WeakMap(); // aparte del material: al clonarlo, three pasa lo anotado en userData a texto
export function medioDe(m) {
  if (MEDIOS.has(m)) return MEDIOS.get(m); const medio = m.color.clone(); if (m.map?.image) { const g = new OffscreenCanvas(64, 64).getContext('2d', { willReadFrequently: true }); g.drawImage(m.map.image, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data, s = new THREE.Color(0, 0, 0), q = new THREE.Color(); let n = 0;
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; n += a; q.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace); s.r += q.r * a; s.g += q.g * a; s.b += q.b * a; } medio.multiply(s.multiplyScalar(1 / (n || 1))); }
  MEDIOS.set(m, medio); return medio; }
const claro = c => c.r * .3 + c.g * .59 + c.b * .11, q0 = new THREE.Color();
export function tiñe(m, color) { // color: '#rrggbb', o null para dejarla como viene
  const medio = medioDe(m); if (!DE_FABRICA.has(m)) DE_FABRICA.set(m, { color: m.color.clone(), map: m.map }); const F = DE_FABRICA.get(m), lisa = color && claro(medio) < .008, mapa = lisa ? null : F.map; if (m.map !== mapa) { m.map = mapa; m.needsUpdate = true; }
  if (!color) m.color.copy(F.color); else { q0.set(color); if (lisa || !mapa) m.color.copy(q0); else m.color.setRGB(...['r', 'g', 'b'].map(k => q0[k] / Math.max(medio[k], 1e-3) * F.color[k])); } }
export const colorDe = m => '#' + medioDe(m).getHexString();

// ---------- las prendas rehechas ----------
// La camisa del modelo viene rota donde la tapaba el poncho, el rebozo o el saco, y el chaleco del forastero, arriba. blender/gente/camisas.py las rehizo sobre el cuerpo, y la piel de abajo ya no esta (D.fuera). Y el rebozo de la negra no se agarraba de nada: rebozo.py lo ato sobre el pecho
export function rehace(o, D) { // o: la malla del modelo. Si no hay una rehecha con su nombre, queda como esta
  const de = k => D['ropa_' + o.name + '_' + k]; if (!de('p')) return;
  const G = new THREE.BufferGeometry(), e = 1 / D.escala, { offset, repeat } = o.material.map ?? { offset: { x: 0, y: 0 }, repeat: { x: 1, y: 1 } }; G.setAttribute('position', new THREE.BufferAttribute(de('p').map(x => x * e), 3)); G.setAttribute('normal', new THREE.BufferAttribute(de('n'), 3)); G.setAttribute('uv', new THREE.BufferAttribute(de('uv').map((x, i) => i % 2 ? (x - offset.y) / repeat.y : (x - offset.x) / repeat.x), 2));
  G.setAttribute('skinIndex', new THREE.BufferAttribute(de('j'), 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(de('w'), 4, true)); G.setIndex(new THREE.BufferAttribute(de('t'), 1)); if (de('plano')) G.setAttribute('plano', new THREE.BufferAttribute(de('plano'), 2)); o.geometry = G;
}

// ---------- lo que choca con cada tela ----------
// de que hueso a que hueso, el radio en cada punta y, si hace falta, desde que parte del hueso (0 a 1). Un hueso sin lado es el medio entre el izquierdo y el derecho. La cabeza y los hombros no hacen falta: el rebozo ya sabe cuanto aire tiene abajo (ver aire, en tela.js)
const lados = L => L.flatMap(([a, b, ...r]) => ['_l', '_r'].map(l => [a + l, b + l, ...r]));
const PIERNAS = lados([['thigh', 'calf', [.094, .074]], ['calf', 'foot', [.074, .058]]]), BRAZOS = desde => lados([['upperarm', 'lowerarm', [.042, .040], desde], ['lowerarm', 'hand', [.040, .030]], ['hand', 'middle_02', [.034, .024]]]);
const EN_POLLERA = [...BRAZOS(0), ...lados([['thigh', 'calf', [.115, .095]]]), ['thigh', 'calf', [.130, .105]]], /* los muslos con la pollera encima, y lo que hay entre los dos: si no, la punta del rebozo cae ahi y cada pierna se la manda a la otra */ PANZA = [-.055, .055].map(x => ['pelvis', 'spine_03', [.095, .095], 0, [x, -.075, .029], [x, .094, .100]]), /* de la cadera al pecho, uno de cada lado: caminando, el aire aprieta el poncho contra el cuerpo y la camisa lo atravesaba */ ESPALDA = [-.065, .065].flatMap(x => [['pelvis', 'spine_01', [.11, .11], 0, [x, -.06, -.045], [x, 0, .032]], ['spine_01', 'spine_03', [.11, .11], 0, [x, 0, .032], [x, 0, .036]], ['spine_03', 'spine_03', [.11, .10], 0, [x, 0, .036], [x, .15, .045]]]), /* y atras, de la cola a los hombros: al agacharse, el paño cae sobre la espalda y la camisa lo atravesaba */ EN_PANTALON = [...BRAZOS(.4), ...PIERNAS, ...PANZA, ...ESPALDA]; // el poncho ya nace apoyado en los hombros, y llega a la rodilla
const RED_REBOZO = { '24x10': [20, 11], '36x13': [30, 16], '48x18': [40, 21] }, RED_PONCHO = { '24x10': [17, 19], '36x13': [25, 29], '48x18': [33, 37] }; // las que acompañan a cada red de pollera. La del poncho, con una columna justo en el tajo
const ATADO = [[14 / 58, 0], [44 / 58, 0]]; // donde esta anudado el rebozo de la negra (rebozo.py)
const AGARRE = { senora: [.43, .57, 0, .18], mujer: [.41, .55, 0, .18], negra: [ATADO[0][0], ATADO[1][0], 0, .02] }; // el pedacito del paño que va fijo: la coronilla, que es donde se lo sostuvo en Blender (tipos.py). El de la negra, todo el borde que da la vuelta al cuello, de una punta del nudo a la otra
const PONCHO = { hombre: [.397, .603], paisano: [.389, .611] }; // de donde a donde va el tajo, de adelante hacia atras (persona.py y tipos.py)

export function posa(T) { T.mz.stopAllAction(); T.mz.clipAction(T.clips.Idle_Loop).play(); T.mz.setTime(POSE); T.raiz.updateMatrixWorld(true); }
// Las redes de este modelo. Se arman una sola vez y sirven para todas las copias
export const redesDe = (T, cual) => (T.redes ??= {})[cual] ??= (() => {
  posa(T); const debajo = [], de = {}; T.raiz.traverse(o => { if (!o.isMesh) return; const n = o.name === 'flecos' ? 'flecos' : cualEs(o.material); de[n] ??= o; if (!/^(manto|flecos|ojo|pantorrilla)/.test(n)) debajo.push(o); });
  const tajo = PONCHO[T.q]; if (tajo) return { manto: ajustaManto(de.manto, ...RED_PONCHO[cual], [.44, .56, tajo[0] - .02, tajo[1] + .02], debajo, { tajo, flecos: de.flecos }) };
  return { abajo: ajustaPollera(de.abajo, ...cual.split('x').map(Number)), manto: ajustaManto(de.manto, ...RED_REBOZO[cual], AGARRE[T.q], debajo, { atado: T.q === 'negra' ? ATADO : null }) }; })();

// Al modelo le falta la piel de media pantorrilla para arriba, porque en el juego nunca se ve. Con la pollera suelta, en una zancada larga se veia el corte. Y una faja tapa la union de la blusa y la pollera
export function completaMujer(T, piel) {
  posa(T); const { raiz } = T, hueso = n => raiz.getObjectByName(n); let pollera; raiz.traverse(o => { if (o.isSkinnedMesh && cualEs(o.material) === 'abajo') pollera = o; });
  for (const l of ['_l', '_r']) { const a = hueso('calf' + l).getWorldPosition(new THREE.Vector3()), b = hueso('foot' + l).getWorldPosition(new THREE.Vector3()), h = a.distanceTo(b) * .92, g = new THREE.CylinderGeometry(.052, .036, h, 20, 6, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const t = .5 - P.getY(i) / h, k = 1 + .22 * Math.sin(Math.min(1, t * 1.5) * PI); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'pantorrilla', color: piel, roughness: .7, side: THREE.DoubleSide })); m.position.lerpVectors(a, b, .46); m.quaternion.setFromUnitVectors(ARRIBA, a.clone().sub(b).normalize()); hueso('calf' + l).attach(m); }
  let blusa; raiz.traverse(o => { if (o.isSkinnedMesh && cualEs(o.material) === 'camisa') blusa = o; });
  const E = 40, S = new Float32Array(E), c0 = new THREE.Vector3(), P = []; let y0 = -9; raiz.traverse(o => { if (o.isSkinnedMesh && /^(abajo|camisa)$/.test(cualEs(o.material))) for (let i = 0; i < o.geometry.attributes.position.count; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); if (o === pollera) y0 = Math.max(y0, v.y); P.push(v.x, v.y, v.z); } });
  const B = []; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < y0 + .012 && P[i + 1] > y0 - .075) B.push([P[i], P[i + 2]]); const x = B.map(q => q[0]), z = B.map(q => q[1]); c0.set((Math.min(...x) + Math.max(...x)) / 2, y0 - .032, (Math.min(...z) + Math.max(...z)) / 2);
  const Q = Array.from({ length: E }, () => []); for (const [a, b] of B) Q[Math.round((Math.atan2(a - c0.x, b - c0.z) / PI / 2 + 1) * E) % E].push(Math.hypot(a - c0.x, b - c0.z)); Q.forEach((q, k) => { q.sort((a, b) => a - b); S[k] = q[Math.floor(q.length * .85)] || 0; }); for (let q = 0; q < 6; q++) S.set(S.map((s, k) => .25 * S[(k + 1) % E] + .5 * s + .25 * S[(k + E - 1) % E])); // por afuera de lo que mas sobresale a cada lado
  const pos = [], ix = []; [-.031, -.022, .022, .031].forEach((h, f) => { for (let k = 0; k < E; k++) { const a = k / E * PI * 2, r = S[k] + (f === 0 || f === 3 ? -.010 : .007); pos.push(c0.x + Math.sin(a) * r, c0.y + h, c0.z + Math.cos(a) * r); if (f < 3) { const a_ = f * E + k, b_ = f * E + (k + 1) % E; ix.push(a_, b_, a_ + E, b_, b_ + E, a_ + E); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.applyMatrix4(hueso('pelvis').matrixWorld.clone().invert()); g.computeVertexNormals(); hueso('pelvis').add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'faja', color: '#3d4c63', roughness: .6, side: THREE.DoubleSide })));
  // de la faja para abajo la blusa va adentro de la pollera: si no, asoma a traves o cuelga por delante
  const G = blusa.geometry, tri = G.index.array, sale = Array.from({ length: G.attributes.position.count }, (_, i) => { blusa.getVertexPosition(i, v).applyMatrix4(blusa.matrixWorld); return v.y < c0.y - .028 || v.y < c0.y + .06 && Math.hypot(v.x - c0.x, v.z - c0.z) > S[Math.round((Math.atan2(v.x - c0.x, v.z - c0.z) / PI / 2 + 1) * E) % E] + .004; }); G.setIndex([...Array(tri.length / 3).keys()].filter(t => ![0, 1, 2].some(c => sale[tri[t * 3 + c]])).flatMap(t => [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]]));
}

// ---------- lo que la fisica necesita de cada modelo ----------
const PLEGADO = { sopla: 3.2, roce: .10, margen: .010, brazos: 6 }; export const chocaCon = (cual, red) => cual !== 'manto' ? PIERNAS : red.geoFlecos ? EN_PANTALON : EN_POLLERA, opcionesDe = cual => cual === 'manto' ? PLEGADO : {};
export const cuantoAdelanta = (cual, red) => cual !== 'manto' ? 0 : red.geo.attributes.plano ? .010 : .022; // ver tinteFisico(), en tela.js. El rebozo atado se simulo con lugar para la blusa, y no necesita tanto: con mas, taparia las puntas del pañuelo, que le caen encima
const hecha = red => red.hecha ??= compila(red); // la receta en la memoria de los dos hilos. Aparte, porque la usan el que calcula y el que cuelga
// La tabla de sus animaciones y sus telas, sin nada de three.js: se manda una sola vez
export function molde(T, cual) {
  const L = redesDe(T, cual), telas = Object.fromEntries(Object.entries(L).map(([c, red]) => [c, { red: hecha(red), inversas: Float32Array.from(red.inversas.flatMap(M => M.elements)), choca: chocaCon(c, red), opciones: opcionesDe(c) }]));
  T.tabla ??= (() => { const todos = Object.entries(L).flatMap(([c, red]) => [...red.huesos, ...chocaCon(c, red).flatMap(([a, b]) => [a, b])]).flatMap(n => T.raiz.getObjectByName(n) ? [n] : [n + '_l', n + '_r']); return graba(T.raiz, T.mz, CLIPS.map(c => T.clips[c]), [...new Set([...todos, 'neck_01', 'head'])]); })(); return { tabla: T.tabla, telas };
}

// ---------- coser la fisica a una prenda ya puesta ----------
export function cose(red, prendas, cual) { // prendas: las mallas que lleva. Con poncho son dos: el paño y los flecos
  const { K, L } = red, colgado = creaColgado(hecha(red)), tRed = new THREE.DataTexture(colgado.tabla, K * 3, L, THREE.RGBAFormat, THREE.FloatType), choca = chocaCon(cual, red);
  const U = { tRed: { value: tRed }, uRed: { value: new THREE.Vector2(K, L) }, uFisica: { value: 0 } }, flecos = red.geoFlecos && prendas.find(o => o.name === 'flecos'), malla = prendas.find(o => o !== flecos), mallas = [[malla, red.geo]]; if (flecos) mallas.push([flecos, red.geoFlecos]); const antes = mallas.map(([o]) => o.geometry);
  const adelanta = cuantoAdelanta(cual, red);
  for (const [o, geo] of mallas) { o.geometry = geo; tinteFisico(o.material, U, adelanta); o.material.needsUpdate = true; o.customDepthMaterial = tinteFisico(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), U); }
  const t = { cual, red, malla, choca, colgado, tRed, U, tela: null, dibujo: null, suelta() { tRed.dispose(); colgado.suelta(); muestraRed(t, false); for (const [o] of mallas) o.customDepthMaterial.dispose(); }, descose() { t.suelta(); mallas.forEach(([o], i) => { o.material = o.userData.original.clone(); o.geometry = antes[i]; o.customDepthMaterial = undefined; }); } }; return t;
}
// Un cuadro de tela: adonde llevan los huesos a cada nudo ahora mismo, y encima lo que la fisica dice que se aparto a esa hora. La placa hace el resto. H: los huesos de esta persona
export function cuelga(t, H, hora) {
  if (t.tela) leeHuesos(t.red, H, t.colgado.huesos); const hay = !!t.tela && t.colgado.cuelga(t.tela, hora); t.U.uFisica.value = hay ? 1 : 0; if (hay) t.tRed.needsUpdate = true; // recien puesta, hasta que llega el primer calculo la llevan los huesos
}
export const enchufa = (t, tela) => { t.tela = tela ?? null; }; // en que lugar de la memoria la esta calculando la fisica
// la red y lo que la choca, dibujados
export function muestraRed(t, H, escena) { // H: los huesos, o nada para sacarla
  t.malla.material.transparent = !!H; t.malla.material.opacity = H ? .35 : 1; if (!H) { if (t.dibujo) { t.dibujo.removeFromParent(); t.dibujo.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); t.dibujo = null; } return; }
  if (!t.dibujo) { const { K, L, cerrada } = t.red, pares = [], g = new THREE.BufferGeometry(), G = t.dibujo = new THREE.Group(); for (let l = 0; l < L; l++) for (let k = 0; k < K; k++) { if (k + 1 < K || cerrada) pares.push(l * K + k, l * K + (k + 1) % K); if (l + 1 < L) pares.push(l * K + k, (l + 1) * K + k); } g.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(t.colgado.tabla, 12).setUsage(THREE.DynamicDrawUsage), 3, 0)); g.setIndex(pares); t.caps = new Float32Array(t.choca.length * 8);
    G.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: t.cual === 'manto' ? '#ff6a3c' : '#ffd23c' })), ...t.choca.map(() => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#3cc8ff', wireframe: true })))); G.children.forEach(o => { o.frustumCulled = false; }); escena.add(G); }
  const [lineas, ...tubos] = t.dibujo.children, en = n => H[n].matrixWorld.elements; lineas.geometry.attributes.position.data.needsUpdate = true; palos(t.choca, (n, V, o, k) => { const a = en(H[n] ? n : n + '_l'), b = en(H[n] ? n : n + '_r'); for (let c = 12; c < 15; c++) V[o + c - 12] = (a[c] + b[c]) / 2 + (k ? a[c - 12] * k[0] + a[c - 8] * k[1] + a[c - 4] * k[2] : 0); }, t.caps);
  tubos.forEach((m, i) => { const c = t.caps.subarray(i * 8, i * 8 + 8), a = v.set(c[0], c[1], c[2]), b = w.set(c[3], c[4], c[5]), l = a.distanceTo(b); if (!m.geometry.attributes.position) m.geometry = new THREE.CylinderGeometry(c[7], c[6], l, 12, 3); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(ARRIBA, b.clone().sub(a).normalize()); });
}
