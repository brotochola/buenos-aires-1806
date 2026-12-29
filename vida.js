// Gente y carretas. Las personas salen de blender/gente/ (MPFB + tela simulada); las animaciones son de Quaternius (CC0).
// Cada persona trae tres versiones: de cerca (50 mil triangulos), de lejos (7.500, una sola textura) y muy lejos (1.500).
// Las dos de lejos se dibujan con instancing y las anima la placa: cientos de personas son 4 dibujos.
// Solo las que estan al lado de la camara usan esqueleto de verdad, prestado de una reserva.
import * as THREE from './lib/three.js';
import { GLTFLoader, clone } from './lib/three.js';
const al = L => L[Math.floor(Math.random() * L.length)], C = (...c) => new THREE.Color(...c);
// el color de fabrica del poncho, el rebozo, la pollera... se multiplica por uno de estos
const MANTO = { hombre: [C(1, 1, 1), C(1.5, 1.35, 1.2), C(.55, .6, .8), C(1.25, .8, .65), C(.6, .55, .5)], mujer: [C(1, 1, 1), C(2.2, 1.25, .7), C(.5, .48, .45), C(3.8, 3.0, 1.9), C(1.7, .5, .4)] };
const ABAJO = { hombre: [C(1, 1, 1), C(1.7, 1.5, 1.2), C(.9, 1.1, 1.6)], mujer: [C(1, 1, 1), C(.3, 1.4, 3.0), C(.6, 1.8, 1.1), C(1.25, 2.6, 1.3), C(.35, .95, .9)] };
const L = new GLTFLoader(), trae = u => L.loadAsync(new URL('vida/' + u + '.glb', import.meta.url).href), FPS = 24;
export const CERCA = 9.5, LEJOS = 24, NADA = 220, RESERVA = 7;
export async function cargarVida({ materiaGente, animaEnPlaca, tGente, madera, max = 500 }) {
  const n = ['hombre', 'mujer', 'carreta', 'rueda', 'buey', 'caballo', 'burro', 'perro', 'objetos'], g = Object.fromEntries((await Promise.all(n.map(trae))).map((x, i) => [n[i], x])), S = [], mats = {}, grupo = new THREE.Group(), tipos = {};
  const mat = (q, m, o, k) => mats[q + m.name + k] ??= materiaGente(m, o); // un material por prenda y color, no por persona
  for (const q of ['hombre', 'mujer']) tipos[q] = prepara(q);

  function prepara(q) {
    const raiz = g[q].scene, mallas = []; raiz.traverse(o => { if (o.isSkinnedMesh) mallas.push(o); }); const de = r => mallas.find(o => r.test(o.name) || r.test(o.parent.name));
    // 1) todas las animaciones a una textura: una fila por cuadro, tres texeles por hueso
    const m0 = de(/^lejos/), B = m0.skeleton.bones, clips = {}; let filas = 0; for (const a of g[q].animations) { const c = Math.max(1, Math.round(a.duration * FPS)); clips[a.name] = { ini: filas, n: c, a }; filas += c; }
    const D = new Float32Array(B.length * 3 * filas * 4), mx = new THREE.AnimationMixer(raiz), M = new THREE.Matrix4();
    for (const c of Object.values(clips)) { mx.stopAllAction(); mx.clipAction(c.a).play(); for (let f = 0; f < c.n; f++) { mx.setTime(f / FPS); raiz.updateMatrixWorld(true); B.forEach((b, i) => { const e = M.multiplyMatrices(b.matrixWorld, m0.skeleton.boneInverses[i]).multiply(m0.bindMatrix).elements, p = ((c.ini + f) * B.length + i) * 12; for (let k = 0; k < 3; k++) for (let l = 0; l < 4; l++) D[p + k * 4 + l] = e[l * 4 + k]; }); } }
    mx.stopAllAction(); const tH = new THREE.DataTexture(D, B.length * 3, filas, THREE.RGBAFormat, THREE.FloatType); tH.needsUpdate = true;
    // 2) las dos versiones de lejos, instanciadas
    const orig = m0.material, matL = animaEnPlaca(materiaGente(orig, { lejos: true }), tH, true), matN = animaEnPlaca(new THREE.MeshNormalMaterial({ blending: THREE.NoBlending, side: THREE.DoubleSide }), tH), matD = animaEnPlaca(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), tH); matN.allowOverride = false;
    const multitud = [m0, de(/^puntito/), de(/^puntito/)].map((o, cual) => { // la tercera es el doble: solo se ve en las sombras, con todos adentro
      const G = o.geometry.clone(); const an = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), [co, ba] = [0, 0].map(() => new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage)); an.setUsage(THREE.DynamicDrawUsage); G.setAttribute('iAnim', an); G.setAttribute('iManto', co); G.setAttribute('iAbajo', ba);
      const I = new THREE.InstancedMesh(G, matL, max); I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.count = 0; I.frustumCulled = false; I.castShadow = cual === 2; I.visible = cual !== 2; I.receiveShadow = true; I.customDepthMaterial = matD; I.userData = { doble: cual === 2, an, co, ba, matL, matN }; grupo.add(I); return I; });
    // 3) la reserva de cuerpos de cerca, con esqueleto
    for (const o of mallas) if (/^lejos/.test(o.material.name)) { o.userData.fuera = true; } const libres = [];
    for (let i = 0; i < RESERVA; i++) { const r = clone(raiz), P = {}, fuera = []; r.traverse(o => { if (!o.isMesh) return; if (o.userData.fuera) return fuera.push(o); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = false; o.userData.m = o.material; (P[o.material.name] ??= []).push(o); }); fuera.forEach(o => o.removeFromParent()); r.visible = false; grupo.add(r); const mz = new THREE.AnimationMixer(r); libres.push({ r, P, mz, ac: Object.fromEntries(g[q].animations.map(a => [a.name, mz.clipAction(a)])) }); }
    return { clips, multitud, libres };
  }
  function viste(cu, s) { for (const [n, os] of Object.entries(cu.P)) for (const o of os) { const m = o.userData.m; o.material = n === 'manto' ? mat(s.q, m, { manto: MANTO[s.q][s.i] }, s.i) : n === 'abajo' ? mat(s.q, m, { tinte: ABAJO[s.q][s.j] }, s.j) : mat(s.q, m, {}, ''); } cu.mz.stopAllAction(); cu.ac[s.clip].reset().play(); cu.r.visible = true; s.cu = cu; }
  function suelta(s) { s.cu.r.visible = false; tipos[s.q].libres.push(s.cu); s.cu = null; }

  function persona(q, clip, escala = 1) {
    const c = tipos[q].clips[clip] ? clip : 'Idle_Loop', caja = new THREE.Object3D(); caja.scale.setScalar(escala * (.95 + Math.random() * .09));
    const s = { q, caja, clip: c, k: tipos[q].clips[c], i: Math.floor(Math.random() * MANTO[q].length), j: Math.floor(Math.random() * ABAJO[q].length), fase: Math.random() * 200, vel: .92 + Math.random() * .16, d: 0, cu: null }; S.push(s); return s;
  }
  const v = new THREE.Vector3(), vista = []; let T = 0;
  function actualiza(dt, ojo, tope = S.length) { // reparte a cada uno en su nivel segun la distancia
    for (const b of FIERAS) { b.caja.getWorldPosition(v); const d = v.distanceTo(ojo); b.caja.visible = d < NADA; if (b.som !== d < 65) { b.som = d < 65; b.caja.traverse(o => { if (o.isMesh) o.castShadow = b.som; }); } b.x += dt; if (d < 40 || (d < NADA && b.x > .1)) { b.mz.update(b.x); b.x = 0; } }
    T += dt; tGente.value = T; vista.length = 0; for (const t of Object.values(tipos)) for (const I of t.multitud) I.count = 0;
    S.forEach((s, i) => { s.d = i < tope ? s.caja.position.distanceTo(ojo) : 1e9; if (s.cu && s.d > CERCA * 1.15) suelta(s); if (s.d < NADA) vista.push(s); }); vista.sort((a, b) => a.d - b.d);
    const anota = (I, s) => { if (I.count >= max) return; const n = I.count++, { an, co, ba } = I.userData, m = MANTO[s.q][s.i], b = ABAJO[s.q][s.j]; I.setMatrixAt(n, s.caja.matrix); an.setXYZW(n, s.k.ini, s.k.n, s.fase % s.k.n, FPS * s.vel); co.setXYZ(n, m.r, m.g, m.b); ba.setXYZ(n, b.r, b.g, b.b); };
    for (const s of vista) { const t = tipos[s.q]; if (!s.cu && s.d < CERCA && t.libres.length) viste(t.libres.pop(), s); s.caja.updateMatrix();
      if (s.d < 90) anota(t.multitud[2], s);
      if (s.cu) { const { r, mz } = s.cu; r.position.copy(s.caja.position); r.quaternion.copy(s.caja.quaternion); r.scale.copy(s.caja.scale); mz.setTime(((T * FPS * s.vel + s.fase) % s.k.n) / FPS); continue; }
      anota(t.multitud[s.d < LEJOS ? 0 : 1], s); }
    for (const t of Object.values(tipos)) for (const I of t.multitud) { I.visible = I.count > 0 && !I.userData.doble; I.instanceMatrix.needsUpdate = I.userData.an.needsUpdate = I.userData.co.needsUpdate = I.userData.ba.needsUpdate = true; }
  }
  // en las sombras no hace falta el cuerpo entero: se cambia a todos por su doble de 1.500 triangulos
  let siendo = false; const dobles = si => { const antes = siendo; siendo = si; for (const t of Object.values(tipos)) { t.multitud.forEach(I => { I.visible = I.count > 0 && !!I.userData.doble === si; }); } for (const s of S) if (s.cu) s.cu.r.visible = !si; return antes; };
  // la oclusion ambiental dibuja la escena con un material propio, que no sabe de huesos: se le presta uno que si
  const normales = si => { for (const t of Object.values(tipos)) for (const I of t.multitud) I.material = si ? I.userData.matN : I.userData.matL; };
  // animales: modelos de mint.gg (CC0) con el esqueleto y las animaciones de vinish.dev (CC BY); ver blender/fauna
  const PELO = { buey: [C(1, 1, 1), C(.62, .42, .30), C(.40, .27, .20), C(.85, .70, .55)], caballo: [C(.55, .58, .60), C(.30, .30, .32), C(.95, 1.35, 1.7), C(.70, .85, .85)], burro: [C(1, 1, 1), C(1.6, 1.4, 1.2)], perro: [C(.75, .55, .36), C(.9, .8, .65), C(.32, .27, .24)] }, FIERAS = [];
  function animal(t, clip, e = 1) {
    const r = clone(g[t].scene), caja = new THREE.Group(), i = Math.floor(Math.random() * PELO[t].length); caja.add(r); caja.scale.setScalar(e * (.94 + Math.random() * .1)); r.traverse(o => { if (!o.isMesh) return; o.material = mats[t + i] ??= materiaGente(o.material, { tinte: PELO[t][i] }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; });
    const mz = new THREE.AnimationMixer(r), c = g[t].animations.find(a => a.name === clip) || g[t].animations[0], a = mz.clipAction(c); a.timeScale = .9 + Math.random() * .2; a.play(); mz.setTime(Math.random() * c.duration); const b = { caja, mz, x: 0 }; FIERAS.push(b); return b;
  }
  const objetos = {}; g.objetos.scene.updateMatrixWorld(true); g.objetos.scene.traverse(o => { if (!o.isMesh) return; o.material = materiaGente(o.material); objetos[o.name] = o; if (o.name === 'gallina') o.material.color.setRGB(.55, .58, .60); if (o.name === 'tuna') o.material.color.setRGB(.50, .50, .38); if (o.name === 'pita') o.material.color.setRGB(.62, .66, .60); if (o.name === 'galera') o.material.color.setRGB(.6, .55, .5); });
  function carreta(clip) { // con clip lleva su yunta; sin clip queda desuncida
    const G = new THREE.Group(), viste = o => { o.traverse(x => { if (x.isMesh) { x.material = mats['c' + x.material.name] ??= madera(x.material); x.castShadow = x.receiveShadow = true; } }); return o; }, c = viste(g.carreta.scene.clone()); c.rotation.y = -Math.PI / 2; G.add(c);
    const ruedas = [-1.02, 1.02].map(x => { const w = viste(g.rueda.scene.clone()), e = new THREE.Group(), q = new THREE.Group(); w.position.y = -1.15; q.add(w); q.rotation.y = -Math.PI / 2; e.add(q); e.position.set(x, 1.15, 0); e.rotation.x = Math.random() * 6; G.add(e); return e; });
    if (clip) for (const x of [-.62, .62]) { const b = animal('buey', clip); b.caja.position.set(x, 0, 5.0); b.mz.setTime(x > 0 ? .3 : .9); G.add(b.caja); } return { caja: G, ruedas };
  }
  const cuenta = () => ({ cerca: S.filter(s => s.cu).length, lejos: Object.values(tipos).reduce((a, t) => a + t.multitud[0].count, 0), muyLejos: Object.values(tipos).reduce((a, t) => a + t.multitud[1].count, 0) });
  return { grupo, persona, animal, objetos, carreta, actualiza, normales, dobles, FIERAS, cuenta, S };
}
