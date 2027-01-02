// La gente de la pulperia, de noche: el pulpero, tres a los naipes, uno acodado en el mostrador, uno que escucha y el que toca la guitarra.
// Son los mismos cuerpos de la plaza con otras posturas (posturas.js) y otra ropa: el poncho se volvio a simular con cada uno ya en su lugar
// (blender/gente/ropa_pulperia.py). Hablan (recursos/dialogos/pulperia.ink) sin dejar lo que hacen: solo levantan la cabeza. No caminan ni pasan por la fisica: las cajas con que se los choca estan en mundo/pulperia/cajas.js.
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { mergeGeometries } from '../../src/lib/three.js';
import { materiaCosa } from '../../src/dibujo/materia.js';
import { clipsDe, GUITARRA } from './posturas.js';
import { decimales } from '../vida/vida.js'; import { cede as cedeCarga } from '../../src/dibujo/detalle.js';
import { ESQUINA } from './cajas.js';
const P = Math.PI, PISO = .14, LEJOS = 32;
// a, b: medidos desde la esquina. mira: 'b' hacia adentro, '-b' hacia la calle, 'a' hacia el fondo. poncho y pantalon: el color, de las listas de vida.js
const ESQUINEROS = [
  { id: 'pulpero', q: 'paisano', c: 'Pulpero', a: 3.76, b: 5.55, mira: '-b', pantalon: 2, enCamisa: true },
  { id: 'payador', q: 'hombre', c: 'Payador', a: 3.75, b: 1.02, mira: 'b', pantalon: 1, enCamisa: true, guitarra: true },
  { id: 'naipes1', q: 'hombre', c: 'Naipes', a: 6.65, b: 1.32, mira: 'b', poncho: 0, pantalon: 0, cartas: true },
  { id: 'naipes2', q: 'paisano', c: 'Naipes', a: 6.80, b: 2.86, sube: .015, mira: '-b', poncho: 0, pantalon: 0, cartas: true, fase: .37 },
  { id: 'naipes3', q: 'negro', c: 'Naipes', a: 5.97, b: 2.05, mira: 'a', poncho: 3, pantalon: 1, ponchoDe: 'paisano', cartas: true, fase: .69 },
  { id: 'acodado', q: 'paisano', c: 'Acodado', a: 2.86, b: 4.50, mira: 'a', poncho: 2, pantalon: 1, vaso: true },
  { id: 'escucha', q: 'hombre', c: 'Escucha', a: 3.02, b: 3.20, mira: '-b', gira: .16, poncho: 2, pantalon: 2, fase: .5 } ];
// los de la pulperia de campo (mundo/oeste/pulperia.js), medidos como alla: x a lo largo, z hacia la galeria, g hacia donde miran. Las posturas y la ropa son las mismas
const LARGOS = [
  { id: 'naipes', q: 'hombre', c: 'Naipes', x: -4.36, z: .72, g: 0, poncho: 1, pantalon: 1, cartas: true },
  { id: 'naipes', q: 'paisano', c: 'Naipes', x: -3.50, z: 2.24, g: P, sube: .015, poncho: 1, pantalon: 2, cartas: true, fase: .43 },
  { id: 'payador', q: 'hombre', c: 'Payador', x: 1.03, z: 1.7, g: -P / 2, pantalon: 0, enCamisa: true, guitarra: true, fase: .2 } ];
const HACIA = { a: P, b: -P / 2, '-b': P / 2 };

// quienes, lista y objetos: para los de otro edificio (mundo/cabildo/gente.js). Ahi cada uno trae x, z, piso y g, lista son sus posturas y objetos(k, pone, hueso) les pone algo en la mano
export async function ponerParroquianos({ V, grupo, lienzo, campo = false, quienes = null, lista, objetos, cede = cedeCarga }) {
  const QUIENES = quienes || (campo ? LARGOS : ESQUINEROS);
  const [J, bin] = await Promise.all([fetch(SITIO + 'mundo/pulperia/ropa.json').then(r => r.json()), fetch(SITIO + 'mundo/pulperia/ropa.bin').then(r => r.arrayBuffer())]), T = [], v = new THREE.Vector3(); let t = 0;
  const guitarra = QUIENES.some(k => k.guitarra) && hazGuitarra(lienzo), mazo = hazCartas(lienzo), vaso = hazVaso();
  for (const q of new Set(QUIENES.map(k => k.q))) { const g = V.modelo(q), cl = [...g.animations]; for (const n of new Set(QUIENES.filter(k => k.q === q).map(k => k.c))) if (!cl.some(c => c.name === n)) cl.push(...await clipsDe(g.scene, g.animations, [n], { lista, cede })); for (const k of QUIENES) if (k.q === q) { await cede(); T.push(await arma(k, cl.find(c => c.name === k.c))); } }

  // la tela viene en metros y con el cuerpo en reposo; las mallas del .glb estan comprimidas en otra medida, y se la lleva a esa
  function tela(n, o) {
    const r = J.telas[n], nv = r.nv, q = new Uint16Array(bin, r.p, nv * 4), w = new Uint16Array(bin, r.u, nv * 2), j = new Uint8Array(bin, r.j, nv * 4), g = new THREE.BufferGeometry(), po = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), ju = new Uint8Array(nv * 4), hu = o.skeleton.bones, lleva = J.huesos.map(h => hu.findIndex(b => b.name === h));
    const D = medida(o).clone().invert(), U = new THREE.Matrix3(); if (o.material.map) { o.material.map.updateMatrix(); U.copy(o.material.map.matrix).invert(); } const u2 = new THREE.Vector2();
    for (let i = 0; i < nv; i++) { v.set(...[0, 1, 2].map(e => r.min[e] + q[i * 4 + e] / 65535 * r.esc[e])).applyMatrix4(D).toArray(po, i * 3); u2.set(r.uv[0] + w[i * 2] / 65535 * r.uv[2], r.uv[1] + w[i * 2 + 1] / 65535 * r.uv[3]).applyMatrix3(U).toArray(uv, i * 2); for (let e = 0; e < 4; e++) ju[i * 4 + e] = lleva[j[i * 4 + e]]; }
    g.setAttribute('position', new THREE.BufferAttribute(po, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, r.n, nv * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(ju, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bin, r.w, nv * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, r.i, r.ni), 1)); return decimales(g);
  }
  // al que le hablan levanta la cabeza y mira a la cara; mientras dice algo, la mueve un poco. Cuello y cabeza se reparten el giro
  const giro = new THREE.Quaternion(), deP = new THREE.Quaternion(), eY = new THREE.Vector3(0, 1, 0), costado = new THREE.Vector3(), va = new THREE.Vector3(), al = new THREE.Vector3(), tope = (x, m) => Math.max(-m, Math.min(m, x));
  function levanta(s, dt, ojo) {
    s.atiende = tope(Math.max(0, s.atiende + (s.habla ? dt / .7 : -dt / .9)), 1); if (!s.atiende) return; const k = s.atiende * s.atiende * (3 - 2 * s.atiende), h = s.habla === 'dice' ? k : 0; s.caja.updateMatrixWorld(true);
    va.copy(s.frente).applyQuaternion(s.testa.getWorldQuaternion(giro)); s.testa.getWorldPosition(al); al.y += .09; al.subVectors(ojo, al).normalize();
    const g0 = Math.atan2(va.x, va.z), d = Math.atan2(al.x, al.z) - g0, g = tope(Math.atan2(Math.sin(d), Math.cos(d)), 1.2) * k + Math.sin(t * 1.7) * .05 * h, baja = tope(Math.asin(va.y) - Math.asin(al.y), .6) * k + (Math.sin(t * 5.1) * .035 + Math.sin(t * 2.3) * .03) * h;
    for (const b of s.par) { costado.set(Math.cos(g0), 0, -Math.sin(g0)); b.parent.getWorldQuaternion(deP); b.getWorldQuaternion(b.quaternion); b.quaternion.premultiply(giro.setFromAxisAngle(costado, baja / 2)).premultiply(giro.setFromAxisAngle(eY, g / 2)).premultiply(deP.invert()); b.updateMatrixWorld(true); }
  }
  function medida(o) { return new THREE.Matrix4().multiplyMatrices(o.skeleton.bones[1].matrixWorld, o.skeleton.boneInverses[1]); } // con el cuerpo en reposo: de la medida comprimida a metros
  // la piel que quedo debajo de la camisa se saca: con los brazos adelante asoma por los hombros
  function pelada(o, k) {
    const g = o.geometry, D = medida(o), p = g.attributes.position, ji = g.attributes.skinIndex, wi = g.attributes.skinWeight, B = o.skeleton.bones, cu = v.setFromMatrixPosition(B.find(b => b.name === 'neck_01').matrixWorld).y, tapa = new Uint8Array(p.count), x = new THREE.Vector3(), H = n => new THREE.Vector3().setFromMatrixPosition(B.find(b => b.name === n).matrixWorld), codo = { l: H('lowerarm_l'), r: H('lowerarm_r') }, mun = { l: H('hand_l'), r: H('hand_r') };
    for (let i = 0; i < p.count; i++) { let m = 0; for (let e = 1; e < 4; e++) if (wi.getComponent(i, e) > wi.getComponent(i, m)) m = e; const h = B[ji[['getX', 'getY', 'getZ', 'getW'][m]](i)].name; if (!/^(clavicle|upperarm|lowerarm|spine)/.test(h)) continue; x.fromBufferAttribute(p, i).applyMatrix4(D); if (/^lowerarm/.test(h)) { const l = h.at(-1), e = mun[l].clone().sub(codo[l]); tapa[i] = x.sub(codo[l]).dot(e) / e.lengthSq() < (k.q === 'negro' ? .95 : .72) ? 1 : 0; continue; } tapa[i] = /^upperarm/.test(h) || Math.abs(x.x) > .095 || (x.z < .02 && x.y < cu + .02) || x.y < cu - .16 ? 1 : 0; }
    const I = g.index.array, L = []; for (let i = 0; i < I.length; i += 3) if (!(tapa[I[i]] && tapa[I[i + 1]] && tapa[I[i + 2]])) L.push(I[i], I[i + 1], I[i + 2]); const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(L); return n;
  }
  async function arma(k, clip) { // con el juego andando: se hace en pedazos, y quien se este vistiendo todavia no esta en la escena
    const { r, P: M } = V.suelto(k.q, k.poncho ?? 0, k.pantalon ?? 0), caja = new THREE.Group(), tl = `${k.q}_${k.c}`; r.updateMatrixWorld(true);
    const cuello = r.getObjectByName('neck_01'), testa = r.getObjectByName('head'), frente = new THREE.Vector3(0, 0, 1).applyQuaternion(testa.getWorldQuaternion(new THREE.Quaternion()).invert()); // con el cuerpo en reposo mira hacia +z
    const varon = /^(hombre|paisano|negro|senor)$/.test(k.q); if (varon) for (const o of M['piel'] || Object.entries(M).filter(([n]) => /^piel/.test(n)).flatMap(e => e[1])) { await cede(); o.geometry = pelada(o, k); }
    for (const n in M) if (k.chaleco && /^(manto|botones_saco|cuello)$/.test(n) || k.sinSombrero && /^(sombrero|cinta)$/.test(n)) for (const o of M[n]) o.visible = false;
    if (J.telas['camisa_' + k.q]) for (const o of M.camisa) { await cede(); o.geometry = tela('camisa_' + k.q, o); }
    if (k.ponchoDe) { const m = V.suelto(k.ponchoDe, k.poncho, 0).P.manto[0].material, [s] = M.manto, fl = s.clone(); M.cuello?.forEach(o => { o.visible = false; }); fl.name = 'flecos'; s.name = 'sim'; s.parent.add(fl); M.manto = [s, fl]; for (const o of M.manto) o.material = m; } // el de la chaqueta, con poncho prestado
    for (const o of M.manto) { const fl = /^flecos/.test(o.name); const n = (fl ? 'flecos_' : 'poncho_') + tl; if (k.enCamisa) o.visible = false; else if (J.telas[n]) { await cede(); o.geometry = tela(n, o); } }
    r.traverse(o => { if (o.isSkinnedMesh) { o.frustumCulled = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .85, .1), 1.25); } });
    const mz = new THREE.AnimationMixer(r), ac = mz.clipAction(clip); ac.play(); mz.setTime(0); r.updateMatrixWorld(true);
    // lo que tiene en la mano va colgado del hueso, asi la acompaña
    const cuelga = (o, h, m) => { const b = r.getObjectByName(h); o.matrixAutoUpdate = false; o.matrix.copy(b.matrixWorld).invert().multiply(m); b.add(o); }, hu = n => new THREE.Vector3().setFromMatrixPosition(r.getObjectByName(n).matrixWorld);
    if (k.cartas) { const a = hu('index_02_l').lerp(hu('thumb_03_l'), .5), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.42, P + .25, .10, 'YXZ')).setPosition(a.x - .004, a.y + .012, a.z); cuelga(mazo.clone(), 'hand_l', m); }
    if (k.vaso) { const a = hu('middle_02_r').lerp(hu('thumb_03_r'), .5); cuelga(vaso.clone(), 'hand_r', new THREE.Matrix4().makeTranslation(a.x, a.y - .045, a.z)); }
    objetos?.(k, cuelga, hu); caja.add(r); if (k.guitarra) caja.add(guitarra); if (quienes) { caja.position.set(k.x, k.piso + (k.sube || 0), k.z); caja.rotation.y = k.g; } else if (campo) { caja.position.set(k.x, PISO + (k.sube || 0), k.z); caja.rotation.y = k.g; } else { caja.position.set(ESQUINA[0] - k.b, PISO + (k.sube || 0), ESQUINA[1] - k.a); caja.rotation.y = HACIA[k.mira] + (k.gira || 0); } grupo.add(caja); caja.updateMatrixWorld(true); const cara = testa.getWorldPosition(new THREE.Vector3()); cara.y += .09; return { ...k, cuello, testa, par: [cuello, testa], frente, cara, limpio: [cuello, testa].map(b => b.quaternion.clone()), atiende: 0, habla: null, caja, r, mz, dura: clip.duration, fase: (k.fase || 0) * clip.duration };
  }
  // a cada pulperia de campo se mudan los mismos tres: de una no se ve la otra
  const w = new THREE.Vector3(); function muda(c, y) { grupo.position.set(c.x, y, c.z); grupo.rotation.y = c.g; for (const s of T) { s.caja.position.x = s.x * c.l / 13; s.caja.position.z = s.z * c.f / 9; } grupo.updateMatrixWorld(true); for (const s of T) { s.testa.getWorldPosition(s.cara); s.cara.y += .09; s.piso = s.caja.getWorldPosition(w).y; } }
  return { T, muda, actualiza(dt, ojo, ve) { t += dt; for (const s of T) { const d = s.caja.getWorldPosition(al).distanceTo(ojo); s.caja.visible = ve ? ve(s, d) : d < LEJOS; if (s.caja.visible) { for (let i = 0; i < 2; i++) s.par[i].quaternion.copy(s.limpio[i]); s.mz.setTime((t + s.fase) % s.dura); for (let i = 0; i < 2; i++) s.limpio[i].copy(s.par[i].quaternion); levanta(s, dt, ojo); } } } };
}

// ---------- lo que tienen en las manos ----------
const pincel = (c, w, h, n, a) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${a},${Math.random() * .09})`; const y = Math.random() * h; c.fillRect(0, y, w, .6 + Math.random() * 1.6); } }; // veta a lo largo
// la guitarra: seis ordenes dobles, clavijas de palo, puente bajo. Contorno y medidas de la de Pagés (1798), sin su nacar: esta es la de una pulperia
function hazGuitarra(lienzo) {
  const L = GUITARRA, S = new THREE.Shape(), N = 40, an = x => { const K = [[0, 0], [.0025, .034], [.009, .064], [.022, .094], [.045, .121], [.078, .139], [.115, .1475], [.17, .137], [.215, .108], [.262, .0865], [.305, .096], [.35, .114], [.385, .120], [.42, .104], [.44, .070], [.45, .026]]; let i = 1; while (i < K.length - 1 && x > K[i][0]) i++; const g = (a, b) => (K[b][1] - K[a][1]) / (K[b][0] - K[a][0]), [x0, y0] = K[i - 1], [x1, y1] = K[i], h = x1 - x0, t = (x - x0) / h, m0 = i > 1 ? g(i - 2, i) : 1.6, m1 = i < K.length - 1 ? g(i - 1, i + 1) : -6; return (2 * t ** 3 - 3 * t * t + 1) * y0 + (t ** 3 - 2 * t * t + t) * h * m0 + (-2 * t ** 3 + 3 * t * t) * y1 + (t ** 3 - t * t) * h * m1; };
  const B = []; for (let i = 0; i <= N; i++) { const x = (1 - Math.cos(i / N * P)) / 2 * L.caja; B.push([x, Math.max(.003, an(x))]); } const borde = [...B, ...[...B].reverse().map(([x, y]) => [x, -y])]; borde.forEach(([x, y], i) => i ? S.lineTo(x, y) : S.moveTo(x, y));
  const fondo = new THREE.ShapeGeometry(S); { const h = new THREE.Path(); h.absarc(L.boca, 0, .040, 0, P * 2, true); S.holes.push(h); } const tapa = new THREE.ShapeGeometry(S, 40);
  const pinta = (w, h, f) => { const t = lienzo(w, h, f); t.anisotropy = 8; return t; }, uvs = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / .5, p.getY(i) / .32 + .5); return g; };
  const abeto = pinta(1024, 655, (c, w, h) => { c.fillStyle = '#c49a62'; c.fillRect(0, 0, w, h); pincel(c, w, h, 900, '60,30,10'); pincel(c, w, h, 300, '240,200,140'); const e = w / .5, X = L.boca * e, Y = h / 2; for (const [r, g, col] of [[.0435, 3, '#1c0f08'], [.0475, 2, '#caa870'], [.053, 9, '#2a160b'], [.059, 2, '#caa870'], [.0625, 3, '#1c0f08']]) { c.strokeStyle = col; c.lineWidth = g; c.beginPath(); c.arc(X, Y, r * e, 0, 7); c.stroke(); } c.strokeStyle = '#b99058'; c.lineWidth = 7; c.setLineDash([7, 9]); c.beginPath(); c.arc(X, Y, .053 * e, 0, 7); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#25130a'; c.lineWidth = 5; c.beginPath(); borde.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * e, h - (y / .32 + .5) * h)); c.closePath(); c.stroke(); const s = c.createRadialGradient(X - 30, Y + 60, 10, X - 30, Y + 60, 150); s.addColorStop(0, 'rgba(50,25,10,.45)'); s.addColorStop(1, 'rgba(50,25,10,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h); }); // el gastado de la mano
  const cipres = pinta(512, 256, (c, w, h) => { c.fillStyle = '#86603a'; c.fillRect(0, 0, w, h); pincel(c, w, h, 500, '40,18,6'); pincel(c, w, h, 160, '200,140,80'); });
  const mt = (o, n) => materiaCosa(new THREE.MeshStandardMaterial({ name: n, roughness: .42, metalness: 0, ...o }), { mugre: 0 }), G = new THREE.Group(), pon = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; G.add(o); return o; }, quita = g => { const n = g.index ? g.toNonIndexed() : g; for (const k in n.attributes) if (!/^(position|normal|uv)$/.test(k)) n.deleteAttribute(k); return n; };
  const caja = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
  pon(uvs(tapa), mt({ map: abeto }, 'tapa')); const mc = mt({ map: cipres }, 'cipres');
  { const V = [], U = [], I = [], n = borde.length; borde.concat([borde[0]]).forEach(([x, y], i) => { V.push(x, y, 0, x, y, -L.fondo); U.push(i / 14, 0, i / 14, .25); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); fondo.translate(0, 0, -L.fondo); uvs(fondo); { const nn = fondo.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 0, -1); }
    const nut = L.puente + L.tiro, mango = new THREE.CylinderGeometry(.0245, .0275, nut - L.caja + .01, 14, 1, false, 0, P); mango.rotateZ(-P / 2); mango.rotateX(P); mango.scale(1, 1, .95); mango.translate((nut + L.caja) / 2, 0, 0); mango.computeBoundingBox(); if (mango.boundingBox.max.z > .01) mango.scale(1, 1, -1);
    const taco = caja(.05, .052, L.fondo * .95, L.caja + .008, 0, -L.fondo / 2), cab = new THREE.Shape([[0, -.026], [.03, -.034], [.235, -.043], [.25, -.030], [.25, .030], [.235, .043], [.03, .034], [0, .026]].map(p => new THREE.Vector2(...p))), ca = new THREE.ExtrudeGeometry(cab, { depth: .016, bevelEnabled: false }); ca.translate(0, 0, -.016); ca.rotateY(.20); ca.translate(nut + .003, 0, .002);
    pon(mergeGeometries([g, fondo, mango, taco, ca].map(quita)), mc);
    const ebano = [caja(nut - L.boca - .046, .049, .0045, (nut + L.boca + .046) / 2, 0, .0022), caja(.024, .165, .008, L.puente - .006, 0, .004), caja(.02, .02, .006, L.puente - .006, .088, .003), caja(.02, .02, .006, L.puente - .006, -.088, .003)], hueso = [caja(.005, .05, .008, nut + .001, 0, .004)], tripa = [];
    for (let f = 1; f <= 10; f++) tripa.push(caja(.0016, .049, .0014, nut - L.tiro * (1 - 2 ** (-f / 12)), 0, .0051));                       // trastes de tripa atada
    for (let o = 0; o < 6; o++) for (const s of [-1, 1]) { const y0 = (o - 2.5) * .0118 + s * .0016, y1 = (o - 2.5) * .0074 + s * .0012, c = new THREE.CylinderGeometry(.00045 + (5 - o) * .00008, .00045 + (5 - o) * .00008, L.tiro, 5); c.rotateZ(-P / 2 + Math.atan2(y1 - y0, L.tiro)); c.translate(L.puente + L.tiro / 2, (y0 + y1) / 2, .0085); tripa.push(c); }
    for (let i = 0; i < 12; i++) { const y = i < 6 ? -.021 : .021, x = nut + .045 + (i % 6) * .033, e = Math.sin(.2) * (x - nut), p = new THREE.CylinderGeometry(.0035, .003, .05, 7), h = new THREE.SphereGeometry(.0085, 9, 6); p.rotateX(P / 2); p.translate(x, y, -.012 - e); h.scale(1, .45, 1.25); h.translate(x, y, -.044 - e); ebano.push(p, h); }
    const osc = mt({ color: new THREE.Color(.035, .02, .012), roughness: .38 }, 'ebano'), cla = mt({ color: new THREE.Color(.46, .36, .22), roughness: .5 }, 'tripa'); pon(mergeGeometries(ebano.map(quita)), osc); pon(mergeGeometries([...tripa, ...hueso].map(quita)), cla); const ad = new THREE.CircleGeometry(.041, 24); ad.translate(L.boca, 0, -.03); pon(ad, mt({ color: new THREE.Color(.012, .007, .004), roughness: 1 }, 'hueco')); }
  G.matrixAutoUpdate = false; G.matrix.copy(L.m); return G;
}
// tres cartas en abanico, de baraja española, sucias de uso: el dorso es liso, con un punteado azul
function hazCartas(lienzo) {
  const palo = [(c) => { c.fillStyle = '#b98a1e'; c.strokeStyle = '#7a2c14'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(0, 0, 7, 0, 7); c.stroke(); }, (c) => { c.fillStyle = '#34506e'; c.fillRect(-4, -26, 8, 40); c.fillStyle = '#a3341f'; c.fillRect(-12, 10, 24, 6); c.fillRect(-4, 16, 8, 12); }, (c) => { c.fillStyle = '#a3341f'; c.beginPath(); c.moveTo(-15, -20); c.lineTo(15, -20); c.quadraticCurveTo(14, 6, 0, 8); c.quadraticCurveTo(-14, 6, -15, -20); c.fill(); c.fillStyle = '#b98a1e'; c.fillRect(-3, 6, 6, 12); c.fillRect(-11, 18, 22, 5); }];
  const n = [[4, 0], [1, 1], [6, 2]], tx = lienzo(4 * 128, 206, (c, w, h) => { for (let k = 0; k < 4; k++) { c.save(); c.beginPath(); c.rect(k * 128, 0, 128, h); c.clip(); c.translate(k * 128, 0); c.fillStyle = '#c3b188'; c.fillRect(0, 0, 128, h); if (k < 3) { c.strokeStyle = '#5a4632'; c.lineWidth = 2; c.strokeRect(9, 9, 110, h - 18); const [q, p] = n[k]; for (let i = 0; i < q; i++) { c.save(); c.translate(q === 1 ? 64 : 38 + (i % 2) * 52, q === 1 ? h / 2 : 42 + Math.floor(i / 2) * (122 / Math.max(1, Math.ceil(q / 2) - 1))); const e = q === 1 ? 2.2 : .82; c.scale(e, e); palo[p](c); c.restore(); } } else { c.fillStyle = '#4d6076'; for (let y = 8; y < h; y += 11) for (let x = 8 + (y % 22 ? 5 : 0); x < 124; x += 11) c.fillRect(x, y, 4, 4); } for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(70,45,20,${Math.random() * .12})`; c.beginPath(); c.arc(Math.random() * 128, Math.random() * h, 3 + Math.random() * 16, 0, 7); c.fill(); } c.restore(); } });
  const L = []; for (let k = 0; k < 3; k++) for (const s of [1, -1]) { const g = new THREE.PlaneGeometry(.056, .090), u = g.attributes.uv, q = s > 0 ? k : 3; if (s < 0) g.rotateY(P); for (let i = 0; i < 4; i++) u.setX(i, (q + .02 + u.getX(i) * .96) / 4); g.translate(0, .040, k * .0011 + s * .0003); g.rotateZ((1 - k) * .30); L.push(g); }
  const o = new THREE.Mesh(mergeGeometries(L), materiaCosa(new THREE.MeshStandardMaterial({ name: 'naipes', map: tx, roughness: .8 }), { mugre: 0 })); o.frustumCulled = false; return o;
}
function hazVaso() { // de vidrio verdoso, con dos dedos de aguardiente
  const g = new THREE.LatheGeometry([[.001, .004], [.026, 0], [.028, .01], [.033, .075], [.031, .075], [.026, .014], [.001, .012]].map(p => new THREE.Vector2(...p)), 18), m = materiaCosa(new THREE.MeshStandardMaterial({ name: 'vidrio', color: new THREE.Color(.10, .11, .095), roughness: .1 }), { mugre: 0 }); m.transparent = true; m.opacity = .45; const l = new THREE.CylinderGeometry(.0285, .026, .03, 16); l.translate(0, .029, 0);
  const G = new THREE.Group(), li = new THREE.Mesh(l, materiaCosa(new THREE.MeshStandardMaterial({ name: 'caña', color: new THREE.Color(.30, .15, .04), roughness: .15 }), { mugre: 0 })), va = new THREE.Mesh(g, m); li.frustumCulled = va.frustumCulled = false; G.add(li, va); return G;
}
