// Gente y carretas. Las personas salen de blender/gente/ (MPFB + tela simulada); las animaciones son de Quaternius (CC0).
// Cada persona trae cuatro versiones: de cerca (50 mil triangulos), de lejos (7.500, una sola textura), muy lejos (1.500) y, a mas de 45 metros, una mota de 350 con el color en cada punto (blender/gente/mota.mjs).
// Las tres de lejos se dibujan con instancing y las anima la placa: cientos de personas son un dibujo por tipo. A la placa van solo las que entran en la vista (recorte.js).
// Solo las que estan al lado de la camara usan esqueleto de verdad, prestado de una reserva.
import * as THREE from '../../src/lib/three.js';
import { GLTFLoader, clone } from '../../src/lib/three.js';
import { A } from '../../src/ajustes.js'; // hasta donde va cada version de una persona
import { entra, entraSombra, envia, perezoso } from '../../src/dibujo/recorte.js';
import { cede } from '../../src/dibujo/detalle.js';
import { azar } from './vecinos.js'; // no es Math.random: cada persona tiene que salir igual en cada visita
const C = (...c) => new THREE.Color(...c);
// el color de fabrica del poncho, el rebozo, la pollera... se multiplica por uno de estos
const MANTO = {
  hombre: [C(1, 1, 1), C(1.5, 1.35, 1.2), C(.55, .6, .8), C(1.25, .8, .65), C(.6, .55, .5)], mujer: [C(2.6, 1.75, 1.05), C(4.3, 5.0, 5.1), C(1, 1, 1), C(6.9, 5.9, 3.6), C(5.9, 3.3, 2.3), C(4.0, 4.8, 2.5), C(3.4, 1.0, .75)], // rebozos de bayeta de colores claros, dice Vidal (p. 49); de negro van solo las amas, para ir a misa
 
  paisano: [C(1.45, 1.55, 1.75), C(1, 1, 1), C(.58, .68, .88), C(1.35, 1.40, 1.5), C(.62, .50, .40), C(.80, .62, .50)], // el poncho del campo que pinta Vidal: blanco crudo con rayas coloradas, y los azules de los pampas
  negro: [C(1, 1, 1), C(.45, 1.7, 2.4), C(1.2, 2.8, 1.7), C(.55, 1.4, 1.3), C(1.6, 3.4, 2.6)],
  negra: [C(1, 1, 1), C(.32, 1.0, 5.2), C(1.15, .36, 1.1), C(1.5, 3.2, 9), C(.55, 1.5, 2.2)], senor: [C(1, 1, 1), C(2.3, .95, .34), C(.75, .42, .22), C(1.0, 1.35, .48), C(2.6, 1.5, .75)], senora: [C(1, 1, 1)], forastero: [C(1, 1, 1)] };
const ABAJO = { hombre: [C(1, 1, 1), C(1.7, 1.5, 1.2), C(.9, 1.1, 1.6)], mujer: [C(1, 1, 1), C(.3, 1.4, 3.0), C(.6, 1.8, 1.1), C(1.25, 2.6, 1.3), C(.35, .95, .9)],
  paisano: [C(1, 1, 1), C(.45, .55, .75), C(.8, .66, .5)], negro: [C(1, 1, 1), C(2.2, 1.8, 1.2), C(3.6, 3.2, 2.3)], negra: [C(1, 1, 1), C(.85, .32, .28), C(.40, .52, 1.0), C(1.9, 1.95, 2.1), C(.55, .35, .8)], senor: [C(1, 1, 1), C(.42, .42, .48), C(1.4, 1.5, 1.6)], senora: [C(1, 1, 1), C(1.6, .7, .8)], forastero: [C(1, 1, 1)] };
// quienes son: un tercio de la ciudad era negra o mulata (censos de 1778 y 1810); ricos hay pocos
export const GENTE = { hombre: .16, paisano: .20, negro: .19, negra: .15, mujer: .17, senor: .08, senora: .05 }, HOMBRES = ['hombre', 'paisano', 'negro', 'senor'], MUJERES = ['negra', 'mujer', 'senora'];
export const alguien = (de = Object.keys(GENTE)) => { let t = azar() * de.reduce((a, q) => a + GENTE[q], 0); for (const q of de) if ((t -= GENTE[q]) <= 0) return q; return de[0]; };
export const MANO = [-.157, 1.40, .536]; // donde queda la mano que lleva el farol
// A que hueso va cada punto viene en enteros de 8 bits. DirectX no los lee como decimales, y Chrome rehacia el programa de cada prenda la primera vez que se dibujaba: 70 ms cada uno. Con decimales de 16 bits no hace falta
const MEDIO = Uint16Array.from({ length: 256 }, (_, i) => THREE.DataUtils.toHalfFloat(i));
// el que despues lea el hueso, con getX..getW: getComponent devuelve el numero sin traducir
export const decimales = g => { const a = g.attributes.skinIndex; if (!a || a.isFloat16BufferAttribute) return g; const H = new Uint16Array(a.count * 4); for (let i = 0; i < a.count; i++) for (let k = 0; k < 4; k++) H[i * 4 + k] = MEDIO[a.getComponent(i, k)]; g.setAttribute('skinIndex', new THREE.Float16BufferAttribute(H, 4)); return g; };
const L = new GLTFLoader(), trae = u => fetch(new URL(u + '.glb', import.meta.url)).then(r => r.arrayBuffer()).then(async b => { await cede(); return L.parseAsync(b, ''); }).then(r => { r.scene.traverse(o => { if (o.isSkinnedMesh) decimales(o.geometry); }); return r; }), FPS = 24;
const RESERVA = { hombre: 4, mujer: 5, senor: 3, senora: 3, forastero: 1 };
// muchas prendas usan la misma imagen (tejidos, ojos, piel): cada una sube a la placa una sola vez
function unicas(G) { const V = new Map(); for (const { parser, scene } of G) scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) { const t = m[k]; if (!t?.isTexture) continue; const J = parser.json, a = parser.associations.get(t), i = a && J.textures[a.textures], im = i && J.images[i.extensions?.EXT_texture_webp?.source ?? i.source], n = im && J.bufferViews[im.bufferView]?.byteLength; if (!n) continue;
  const c = [im.name.replace(/^(?!n_)[a-z]+_/, ''), n, t.image.width, t.colorSpace, t.wrapS, t.wrapT, t.channel, t.repeat.x, t.repeat.y, t.offset.x, t.offset.y].join(), u = V.get(c); if (!u) V.set(c, t); else if (u !== t) m[k] = u; } }); }
// las prendas de una persona usan los mismos huesos: con un solo esqueleto se calculan y se suben a la placa una vez, y no una por prenda
const unEsqueleto = r => { let e = null; r.traverse(o => { if (o.isSkinnedMesh) { if (e && e.bones.length === o.skeleton.bones.length && e.bones.every((b, i) => b === o.skeleton.bones[i])) o.skeleton = e; else e ??= o.skeleton; } }); return r; };
const MOTA = 45, SOMBRA_FINA = 18; // metros: desde donde la persona es una mota, y hasta donde su sombra usa la version de 1.500
export async function cargarVida({ materiaGente, animaEnPlaca, tGente, madera, sol = null, max = 500 }) { // sol: hacia donde esta, para saber si la sombra de alguien que no se ve entra en la vista
  const CUERPOS = [...Object.keys(GENTE), 'forastero'], n = [...CUERPOS, 'mestiza', 'vieja', 'jinete', 'carreta', 'rueda', 'buey', 'caballo', 'burro', 'perro', 'objetos'], g = Object.fromEntries((await Promise.all(n.map(trae))).map((x, i) => [n[i], x])), S = [], mats = {}, grupo = new THREE.Group(), tipos = {}; unicas(Object.values(g));
  const LEJANA = {}; { const b = await (await fetch(new URL('lejos.bin', import.meta.url))).arrayBuffer(), n = new Uint32Array(b, 0, 4); let o = 16; ['buey', 'caballo', 'burro', 'perro'].forEach((q, i) => { LEJANA[q] = new THREE.BufferAttribute(new Uint16Array(b, o, n[i]), 1); o += n[i] * 2; }); } // los mismos puntos con la quinta parte de los triangulos (blender/fauna/lejos.mjs)
  const objetosLejos = await (await fetch(new URL('objetos_lejos.bin', import.meta.url))).arrayBuffer();
  const MOTAS = {}; { const b = await (await fetch(new URL('motas.bin', import.meta.url))).arrayBuffer(), n = new Uint32Array(b, 0, 1)[0], C = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n; for (const q in C) { const c = C[q], g = MOTAS[q] = new THREE.BufferGeometry(), pon = (k, T, d, s, nor) => g.setAttribute(k, new THREE.BufferAttribute(new T(b, o + s, c.n * d), d, nor)); pon('position', Int16Array, 3, c.P, true); pon('normal', Int8Array, 4, c.N, true); pon('skinIndex', Uint8Array, 4, c.J, false); pon('skinWeight', Uint8Array, 4, c.W, true); pon('tono_', Uint8Array, 4, c.C, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + c.I, c.i), 1)); decimales(g); } }
  const caras = {}, PIEL = { negra: C(.96, 1.10, 1.18) }; await Promise.all(CUERPOS.map(async q => { try { const r = await fetch(new URL(`cara_${q}.webp`, import.meta.url)), t = new THREE.Texture(await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' })); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; caras[q] = t; } catch (e) { console.warn('cara', q, e); } }));
  const mat = (q, m, o, k) => mats[q + m.name + k] ??= materiaGente(m, o); // un material por prenda y color, no por persona
  for (const q of CUERPOS) { await cede(); tipos[q] = prepara(q); }

  function prepara(q) {
    const raiz = g[q].scene, mallas = []; raiz.traverse(o => { if (o.isSkinnedMesh) mallas.push(o); }); const de = r => mallas.find(o => r.test(o.name) || r.test(o.parent.name));
    // 1) todas las animaciones a una textura: una fila por cuadro, tres texeles por hueso
    const m0 = de(/^lejos/), B = m0.skeleton.bones, clips = {}; let filas = 0; for (const a of g[q].animations) { const c = Math.max(1, Math.round(a.duration * FPS)); clips[a.name] = { ini: filas, n: c, a }; filas += c; }
    const D = new Float32Array(B.length * 3 * filas * 4), mx = new THREE.AnimationMixer(raiz), M = new THREE.Matrix4();
    for (const c of Object.values(clips)) { mx.stopAllAction(); mx.clipAction(c.a).play(); for (let f = 0; f < c.n; f++) { mx.setTime(f / FPS); raiz.updateMatrixWorld(true); B.forEach((b, i) => { const e = M.multiplyMatrices(b.matrixWorld, m0.skeleton.boneInverses[i]).multiply(m0.bindMatrix).elements, p = ((c.ini + f) * B.length + i) * 12; for (let k = 0; k < 3; k++) for (let l = 0; l < 4; l++) D[p + k * 4 + l] = e[l * 4 + k]; }); } }
    mx.stopAllAction(); const tH = new THREE.DataTexture(D, B.length * 3, filas, THREE.RGBAFormat, THREE.FloatType); tH.needsUpdate = true;
    // 2) las tres versiones de lejos, instanciadas
    const orig = m0.material, sinFoto = orig.clone(); sinFoto.map = sinFoto.normalMap = sinFoto.roughnessMap = sinFoto.metalnessMap = sinFoto.aoMap = null; sinFoto.color.set(1, 1, 1); sinFoto.roughness = .9;
    const matL = animaEnPlaca(materiaGente(orig, { lejos: true }), tH, true), matM = animaEnPlaca(materiaGente(sinFoto, { lejos: true, mota: true }), tH, true, 2), matE = animaEnPlaca(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), tH, false, 2), matD = animaEnPlaca(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), tH);
    const chico = de(/^puntito/).geometry, multitud = [m0.geometry, chico, MOTAS[q], chico, MOTAS[q]].map((geo, cual) => { // las dos ultimas son los dobles: solo se ven en las sombras
      const doble = cual > 2, mota = geo === MOTAS[q], G = geo.clone(); const an = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), [co, ba] = [0, 0].map(() => new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage)); an.setUsage(THREE.DynamicDrawUsage); G.setAttribute('iAnim', an); G.setAttribute('iManto', co); G.setAttribute('iAbajo', ba);
      const I = new THREE.InstancedMesh(G, mota ? matM : matL, max); I.name = 'multitud' + cual; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.count = 0; I.frustumCulled = false; I.castShadow = doble; I.visible = !doble; I.receiveShadow = true; I.customDepthMaterial = mota ? matE : matD; I.userData = { mueve: doble ? 2.2 : 0, doble, an, co, ba }; grupo.add(I); return I; });
    // 3) la reserva de cuerpos de cerca, con esqueleto
    for (const o of mallas) if (/^lejos/.test(o.material.name)) { o.userData.fuera = true; } const libres = [];
    for (let i = 0; i < (RESERVA[q] || 4); i++) { const r = perezoso(unEsqueleto(clone(raiz))), P = {}, fuera = []; r.traverse(o => { if (!o.isMesh) return; if (o.userData.fuera) return fuera.push(o); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = false; o.userData.m = o.material; (P[o.material.name] ??= []).push(o); }); fuera.forEach(o => o.removeFromParent()); r.visible = false; grupo.add(r); const mz = new THREE.AnimationMixer(r); libres.push({ r, P, mz, ac: Object.fromEntries(g[q].animations.map(a => [a.name, mz.clipAction(a)])) }); }
    return { clips, multitud, libres };
  }
  const tela = (q, n, m, i, j) => n === 'manto' ? mat(q, m, { manto: MANTO[q][i] }, i) : n === 'abajo' ? mat(q, m, { tinte: ABAJO[q][j], pollera: MUJERES.includes(q) }, j) : mat(q, m, /^piel/.test(n) ? { cara: caras[q], tinte: PIEL[q] } : { pollera: MUJERES.includes(q) }, '');
  function viste(cu, s) { for (const [n, os] of Object.entries(cu.P)) for (const o of os) { const m = o.userData.m; o.material = tela(s.q, n, m, s.i, s.j); } cu.mz.stopAllAction(); cu.ac[s.clip].reset().play(); cu.r.visible = s.ve; s.cu = cu; }
  // un cuerpo de cerca de cada tipo, vestido: para compilar sus materiales y subir sus fotos antes de que alguien se acerque
  const probador = () => Object.entries(tipos).map(([q, t]) => { const cu = t.libres[0]; if (!cu) return null; for (const [n, os] of Object.entries(cu.P)) for (const o of os) o.material = tela(q, n, o.userData.m, 0, 0); return cu.r; }).filter(Boolean);
  function suelta(s) { s.cu.r.visible = false; tipos[s.q].libres.push(s.cu); s.cu = null; }

  // un cuerpo aparte, siempre con esqueleto: para los que se quedan en su lugar con una postura propia (ver parroquianos.js)
  function suelto(q, i = 0, j = 0) { const r = unEsqueleto(clone(g[q].scene)), P = {}, fuera = []; r.traverse(o => { if (!o.isMesh) return; if (o.userData.fuera) return fuera.push(o); o.castShadow = false; o.receiveShadow = true; (P[o.material.name] ??= []).push(o); }); fuera.forEach(o => o.removeFromParent()); for (const [n, os] of Object.entries(P)) for (const o of os) o.material = tela(q, n, o.material, i, j); return { r, P }; }
  function persona(q, clip, mas = {}) { // mas: { rol, i, j }
    const c = tipos[q].clips[clip] ? clip : 'Idle_Loop', caja = new THREE.Object3D(), r = [azar(), azar(), azar(), azar(), azar()]; caja.scale.setScalar(.95 + r[0] * .09);
    const s = { q, caja, clip: c, k: tipos[q].clips[c], get i() { return this.i_ % MANTO[q].length; }, set i(v) { this.i_ = v; }, i_: mas.i ?? Math.floor(r[1] * MANTO[q].length), j: mas.j ?? Math.floor(r[2] * ABAJO[q].length), fase: r[3] * 200, vel: .92 + r[4] * .16, d: 0, cu: null, rol: mas.rol, mz: 1, cab: [0, 0] }; S.push(s); return s;
  }
  // los del campo tampoco van en la lista: no los mueve la fisica (ver mundo/oeste/habitantes.js)
  const EXTRA = [], extra = (q, clip) => { const s = persona(q, clip); S.pop(); s.extra = true; EXTRA.push(s); return s; };
  // el que maneja el jugador no va en la lista de los demas: se crea al final para no correrles la numeracion
  let propio = null; function forastero() { propio = persona('forastero', 'Idle_Loop', { rol: 'yo' }); S.pop(); propio.caja.scale.setScalar(1); propio.fuera = true; return propio; }
  // Como anda el jugador: quieto, paso, trote y corrida se mezclan segun la velocidad, todos en la misma parte del ciclo (0 a 1, arranca con el pie izquierdo adelante).
  // LARGO es cuantos metros avanza cada ciclo: con eso el pie apoyado no patina. Los numeros los da blender/gente/paso/paso.py
  const LARGO = { Walk_Loop: 1.80, Jog_Fwd_Loop: 2.65, Sprint_Loop: 3.18 }, sube = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // El salto: impulso, vuelo y caida, en segundos (los mismos tramos que SALTO en blender/gente/paso/marcha.py). brinco llega de la fisica: 0 en el piso, de 0 a -1 mientras toma impulso, de 1 a 2 en el aire
  const SALTA = /^Jump/, SALTO = { impulso: 6 / 48, vuelo: 28 / 48, caida: 20 / 48 };
  function anda(s, dt, v, brinco, g) {
    const p = s.paso ??= { ciclo: 0, g, lado: 0, t: 0, cae: 9, w: { Idle_Loop: 1, Walk_Loop: 0, Jog_Fwd_Loop: 0, Sprint_Loop: 0, Jump_Loop: 0, Jump_Run_Loop: 0 } }, aire = brinco > .5, { impulso, vuelo, caida } = SALTO;
    // en que cuadro del salto se esta: en el aire lo dice la velocidad vertical, asi el pie llega al piso justo cuando toca
    if (brinco) { if (!p.salta) p.corre = sube(v, 1.2, 4.2); p.salta = true; p.t = aire ? impulso + (brinco - 1) * vuelo : -brinco * impulso; p.cae = 0; } else if (p.salta) { p.salta = false; if (p.corre > .5) p.ciclo = .0; }
    if (!brinco && p.cae < 9) { p.cae += dt; p.t = impulso + vuelo + p.cae; } const dura = caida - .24 * sube(v, .4, 3), J = brinco ? 1 : 1 - sube(p.cae, dura * .3, dura), m = sube(v, .1, .9), t = sube(v, 2.3, 3.3), c = sube(v, 3.7, 4.7), M = 1 - J;
    const q = { Idle_Loop: (1 - m) * M, Walk_Loop: m * (1 - t) * M, Jog_Fwd_Loop: m * t * (1 - c) * M, Sprint_Loop: m * c * M, Jump_Loop: J * (1 - (p.corre || 0)), Jump_Run_Loop: J * (p.corre || 0) };
    const k = 1 - Math.exp(-dt * (J > 0 ? 28 : 16)); let suma = 0, largo = 0, x = 0; for (const n in q) { p.w[n] += (q[n] - p.w[n]) * k; if (p.w[n] < .002) p.w[n] = 0; suma += p.w[n]; if (LARGO[n]) { largo += LARGO[n] * p.w[n]; x += p.w[n]; } } for (const n in q) p.w[n] /= suma;
    if (p.w.Idle_Loop > .97) p.ciclo = .2; // arranca con los pies casi juntos, como esta parado
    if (!aire) p.ciclo = (p.ciclo + dt * v / (x > .001 ? largo / x : LARGO.Walk_Loop)) % 1;
    const d = Math.atan2(Math.sin(g - p.g), Math.cos(g - p.g)); p.g = g; if (dt > 0) p.lado += (Math.max(-.11, Math.min(.11, -d / dt * v * .012)) - p.lado) * (1 - Math.exp(-dt * 7)); s.caja.rotation.set(0, g, aire ? 0 : p.lado, 'YXZ'); // al doblar corriendo, el cuerpo se inclina hacia adentro
    s.clip = Object.keys(p.w).reduce((a, b) => p.w[b] > p.w[a] ? b : a); s.k = tipos[s.q].clips[s.clip]; s.vel = 0; s.fase = LARGO[s.clip] ? p.ciclo * s.k.n : SALTA.test(s.clip) ? Math.min(p.t * FPS, s.k.n - 1.01) : (T * FPS) % s.k.n; // la sombra usa el paso que mas pesa
  }
  // cambia de animacion mezclando la vieja con la nueva durante un tercio de segundo
  function clip(s, n) { if (s.clip === n || !tipos[s.q].clips[n]) return; s.antes = s.clip; s.mz = 0; s.clip = n; s.k = tipos[s.q].clips[n]; if (s.cu) s.cu.ac[n].reset().play(); }
  // los que tienen farol lo llevan solo de noche: cambia el paso y el brazo
  function deNoche(si) { for (const s of S) if (s.farol && !s.habla) clip(s, si ? 'Walk_Farol' : s.dia); }
  // gente en una sola postura (sentada, a caballo): una malla con su textura, en dos tamaños
  const listas = {}, quieta = n => listas[n] ??= prepQuieta(n), prepQuieta = n => { const M = {}; g[n].scene.updateMatrixWorld(true); g[n].scene.traverse(o => { if (!o.isMesh) return; const G = o.geometry; for (const k of ['position', 'normal']) { const a = G.attributes[k], F = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { F[i * 3] = a.getX(i); F[i * 3 + 1] = a.getY(i); F[i * 3 + 2] = a.getZ(i); } G.setAttribute(k, new THREE.BufferAttribute(F, 3)); } G.applyMatrix4(o.matrixWorld); M[/lejos/.test(o.name) ? 'lejos' : 'cerca'] = G; M.mat ??= o.material; }); return { ...M, tinta: (c, apaga = 0) => materiaGente(M.mat, { lejos: true, manto: c, apaga }) }; };
  // el jinete va prendido al lomo: se mueve con el hueso, asi acompaña el paso
  function monta(b, color) { const j = J ??= quieta('jinete'), m = new THREE.Mesh(j.cerca, mats['j' + color.getHexString()] ??= j.tinta(color)); let h; b.caja.updateMatrixWorld(true); b.caja.traverse(o => { if (o.isBone && /^Spine1/.test(o.name)) h = o; }); m.matrixAutoUpdate = false; m.matrix.copy(h.userData.reposo).invert().multiply(new THREE.Matrix4().makeTranslation(0, 1.675, -.13)); m.castShadow = m.receiveShadow = true; b.dos.push([m, j.cerca, j.lejos]); h.add(m); return b; }
  // algo que cuelga de la montura y se mueve con el lomo. geos: de cerca y de lejos, en metros del animal
  function cuelga(b, [cerca, lejos], mat) { let h; b.caja.updateMatrixWorld(true); b.caja.traverse(o => { if (o.isBone && /^Spine1/.test(o.name)) h = o; }); const m = new THREE.Mesh(cerca, mat); m.matrixAutoUpdate = false; m.matrix.copy(h.userData.reposo).invert(); m.castShadow = m.receiveShadow = true; b.dos.push([m, cerca, lejos]); h.add(m); return b; }
  let J = null; g.caballo.scene.updateMatrixWorld(true); g.caballo.scene.traverse(o => { if (o.isBone) o.userData.reposo = o.matrixWorld.clone(); });
  const v = new THREE.Vector3(), vista = []; let T = 0;
  // el que conversa te mira: gira el cuello y la cabeza hasta 40 grados, ademas de lo que diga la animacion
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), eY = new THREE.Vector3(0, 1, 0), eX = new THREE.Vector3(1, 0, 0);
  function cabeza(s, dt, ojo) {
    const H = s.cu.cz ??= ['neck_01', 'head'].map(n => s.cu.r.getObjectByName(n)); let y = 0, x = 0; s.cu.r.updateMatrixWorld(true); H[1].getWorldPosition(v); if (s.habla) { const dx = ojo.x - v.x, dz = ojo.z - v.z, a = Math.atan2(dx, dz) - s.caja.rotation.y; y = Math.max(-.7, Math.min(.7, Math.atan2(Math.sin(a), Math.cos(a)))); x = Math.max(-.35, Math.min(.35, -Math.atan2(ojo.y - v.y - .07, Math.hypot(dx, dz)) - .21)); if (s.habla === 'dice') x += Math.sin(T * 3.1) * .035 + Math.sin(T * 7.3) * .02; }
    const k = 1 - Math.exp(-dt * 5); s.cab[0] += (y - s.cab[0]) * k; s.cab[1] += (x - s.cab[1]) * k; if (!s.habla && Math.abs(s.cab[0]) + Math.abs(s.cab[1]) < .01) s.cab[0] = s.cab[1] = 0;
    // el giro se da en ejes de la persona y se pasa a los de cada hueso
    for (const h of H) { (h.userData.quieto ??= new THREE.Quaternion()).copy(h.quaternion); h.parent.getWorldQuaternion(q0); s.caja.getWorldQuaternion(q1); q0.invert().multiply(q1); const g = q1.setFromAxisAngle(eY, s.cab[0] * .5).multiply(q2.setFromAxisAngle(eX, s.cab[1] * .5)); h.quaternion.premultiply(q3.copy(q0).multiply(g).multiply(q0.invert())); h.updateMatrixWorld(true); }
  }
  const q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
  // lo que se ve de alguien: el cuerpo, o la sombra aunque el cuerpo quede fuera de cuadro
  const daSombra = (p, alto = 1.8) => !sol || sol.y < .02 || entraSombra(p.x, p.y, p.z, alto, sol, A.sombraHz < 50 ? 3 : alto > 2 ? 1.6 : .7); // si las sombras no se rehacen en cada cuadro, con mas margen: el que entra girando ya la tiene
  const cerca = [], porCerca = (a, b) => a.d - b.d, doblesFinos = CUERPOS.map(q => tipos[q].multitud[3]); let faroles = [];
  function anota(I, s) { if (I.count >= max) return; const n = I.count++, { an, co, ba } = I.userData, m = MANTO[s.q][s.i], b = ABAJO[s.q][s.j]; I.setMatrixAt(n, s.caja.matrix); an.setXYZW(n, s.k.ini, s.k.n, s.fase % s.k.n, FPS * s.vel); co.setXYZ(n, m.r, m.g, m.b); ba.setXYZ(n, b.r, b.g, b.b); }
  function mide(s, ojo, si) { const p = s.caja.position; s.d = (si || s.habla) && !s.fuera ? p.distanceTo(ojo) : 1e9; if (s.cu && s.d > A.genteEntera * 1.15) suelta(s); if (s.d >= A.genteNada) return; s.ve = entra(p.x, p.y + .9, p.z, 1.5); vista.push(s); if (s === propio || s.habla || s.d < A.genteEntera) cerca.push(s); }
  function actualiza(dt, ojo, tope = S.length) { // reparte a cada uno en su nivel segun la distancia
    for (const b of FIERAS) { if (b.fuera) { b.caja.visible = false; continue; } b.caja.getWorldPosition(v); const d = v.distanceTo(ojo), som = d < A.sombraAnimales; if (b.som !== som) { b.som = som; b.caja.traverse(o => { if (o.isMesh) o.castShadow = som; }); } b.x += dt * (b.marcha ?? 1); b.caja.visible = d < A.genteNada && (entra(v.x, v.y + 1, v.z, 2.6) || som && daSombra(v, 2.8)); if (!b.caja.visible) continue; pinta(b, d > 16); if (d < 40 || b.x > .1) { b.mz.update(b.x); b.x = 0; } }
    T += dt; tGente.value = T; vista.length = cerca.length = 0; for (const q of CUERPOS) for (const I of tipos[q].multitud) I.count = 0;
    for (let i = 0; i < S.length; i++) mide(S[i], ojo, i < tope); for (const s of EXTRA) mide(s, ojo, true); if (propio) mide(propio, ojo, true);
    cerca.sort(porCerca); for (const s of cerca) { const t = tipos[s.q]; if (s.habla && !s.cu && !t.libres.length) { let o = null; for (const x of vista) if (x.cu && x.q === s.q && !x.habla && (!o || x.d > o.d)) o = x; if (o) suelta(o); } if (!s.cu && (s === propio || s.d < A.genteEntera) && t.libres.length) viste(t.libres.pop(), s); }
    // los que estan al lado de un farol que hace sombra van primeros en la lista de dobles, aunque no se vean: esa sombra se dibuja aparte, con esos solos (sombraFaroles, en visor.js)
    for (const s of vista) { const p = s.caja.position; s.alFarol = false; for (const f of faroles) if (f.id !== null && (p.x - f.x) ** 2 + (p.z - f.z) ** 2 < 90) { s.alFarol = true; s.caja.updateMatrix(); anota(tipos[s.q].multitud[3], s); break; } } for (const I of doblesFinos) I.userData.alFarol = I.count;
    for (const s of vista) { const t = tipos[s.q], p = s.caja.position, som = s === propio || s.d < A.sombraGente && (s.ve || daSombra(p)); s.som = som; if (s.cu) s.cu.r.visible = s.ve; if (!som && !s.ve) continue; s.caja.updateMatrix();
      if (som && !s.alFarol) anota(t.multitud[s.d < SOMBRA_FINA ? 3 : 4], s); if (s.sombra) { if (s.cu) suelta(s); continue; } // en primera persona, de uno se ve solo la sombra
      if (!s.ve) continue;
      if (s.cu) { const { r, mz, ac } = s.cu; r.position.copy(s.caja.position); r.quaternion.copy(s.caja.quaternion); r.scale.copy(s.caja.scale); if (s.paso) { for (const n in s.paso.w) { const a = ac[n], w = s.paso.w[n]; if (!a) continue; if (!w) { a.stop(); continue; } a.enabled = true; a.play().setEffectiveWeight(w); a.time = LARGO[n] ? s.paso.ciclo * a.getClip().duration : SALTA.test(n) ? Math.min(s.paso.t, a.getClip().duration - .03) : T % a.getClip().duration; } mz.update(0); continue; }
        const cu = T * FPS * s.vel + s.fase; if (s.mz < 1) { s.mz = Math.min(1, s.mz + dt * 3); const a = ac[s.antes], k = tipos[s.q].clips[s.antes]; a.enabled = true; a.play().setEffectiveWeight(1 - s.mz); a.time = (cu % k.n) / FPS; if (s.mz === 1) a.stop(); }
        ac[s.clip].setEffectiveWeight(s.mz); ac[s.clip].time = (cu % s.k.n) / FPS; for (const h of s.cu.cz || []) if (h.userData.quieto) h.quaternion.copy(h.userData.quieto); mz.update(0); if (s.habla || s.cab[0] || s.cab[1]) cabeza(s, dt, ojo); continue; }
      anota(t.multitud[s.d < A.genteSimple ? 0 : s.d < MOTA ? 1 : 2], s); }
    for (const q of CUERPOS) for (const I of tipos[q].multitud) { const n = I.count, u = I.userData; I.visible = n > 0 && !u.doble; if (!n) continue; envia(I.instanceMatrix, n); envia(u.an, n); envia(u.co, n); envia(u.ba, n); }
  }
  // en las sombras no hace falta el cuerpo entero: se cambia a todos por su doble de 1.500 triangulos
  function pinta(b, lejos) { if (b.lejos === lejos) return; b.lejos = lejos; for (const [o, c, l] of b.dos) o.geometry = lejos ? l : c; }
  let siendo = false; const dobles = si => { const antes = siendo; siendo = si; for (const b of FIERAS) if (si) { b.era = b.lejos; pinta(b, true); } else if (b.era !== undefined) { pinta(b, b.era); b.era = undefined; } for (const q of CUERPOS) for (const I of tipos[q].multitud) I.visible = I.count > 0 && I.userData.doble === si; for (const s of vista) if (s.cu) s.cu.r.visible = !si && s.ve; return antes; };
  // animales: modelos de mint.gg (CC0) con el esqueleto y las animaciones de vinish.dev (CC BY); ver blender/fauna
  const PELO = { buey: [C(1, 1, 1), C(.62, .42, .30), C(.40, .27, .20), C(1, .62, .42), C(.34, .26, .22), C(.95, .80, .65), C(.80, .45, .28)], caballo: [C(.55, .58, .60), C(.30, .30, .32), C(.95, 1.35, 1.7), C(.70, .85, .85)], burro: [C(1, 1, 1), C(1.6, 1.4, 1.2)], perro: [C(.75, .55, .36), C(.9, .8, .65), C(.32, .27, .24)] }, FIERAS = [], ESFERAS = {}, MANCHA = { buey3: 3.7, buey4: 9.2, buey5: 15.4 }; // overos, como los que dibujo Vidal
  function animal(t, clip, e = 1) {
    const r = unEsqueleto(clone(g[t].scene)), dos = [], caja = perezoso(new THREE.Group()), i = Math.floor(Math.random() * PELO[t].length); caja.userData.mueve = 3; caja.add(r); caja.scale.setScalar(e * (.94 + Math.random() * .1)); r.traverse(o => { if (!o.isMesh) return; o.material = mats[t + i] ??= materiaGente(o.material, { tinte: PELO[t][i], mancha: MANCHA[t + i] }); o.castShadow = o.receiveShadow = true; const G = o.geometry, l = G.userData.lejana ??= Object.assign(new THREE.BufferGeometry(), { attributes: G.attributes, index: LEJANA[t], boundingSphere: G.boundingSphere }); dos.push([o, G, l]); });
    const mz = new THREE.AnimationMixer(r), c = g[t].animations.find(a => a.name === clip) || g[t].animations[0], a = mz.clipAction(c); a.timeScale = .9 + Math.random() * .2; a.play(); mz.setTime(Math.random() * c.duration); r.updateMatrixWorld(true); dos.forEach(([o], k) => { if (!o.isSkinnedMesh) return; const de = t + c.name + k; if (!ESFERAS[de]) { o.computeBoundingSphere(); o.boundingSphere.radius *= 1.35; ESFERAS[de] = o.boundingSphere; } o.boundingSphere = ESFERAS[de].clone(); }); const b = { caja, mz, x: 0, dos, lejos: null }; // la esfera alcanza para todas las posturas, y es la misma para todos los que hacen lo mismo: calcularla son 3 ms
    FIERAS.push(b); return b;
  }
  const objetos = {}; g.objetos.scene.updateMatrixWorld(true); g.objetos.scene.traverse(o => { if (!o.isMesh) return; const crudo = o.material; o.userData.de = c => { const m = materiaGente(crudo, { cosa: true }); m.color.setRGB(...c); return m; }; /* la misma cosa de otro color */ o.material = materiaGente(o.material, { cosa: true }); objetos[o.name] = o; if (o.name === 'gallina') o.material.color.setRGB(.55, .58, .60); if (o.name === 'tuna') o.material.color.setRGB(.50, .50, .38); if (o.name === 'pita') o.material.color.setRGB(.62, .66, .60); if (o.name === 'galera') o.material.color.setRGB(.6, .55, .5); });
  { const n = new Uint32Array(objetosLejos, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(objetosLejos, 4, n))); let o = 4 + n; for (const k in H) { const a = objetos[k].geometry, g = objetos[k].userData.lejos = new THREE.BufferGeometry(); for (const q in a.attributes) g.setAttribute(q, a.attributes[q]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(objetosLejos, o, H[k]), 1)); o += H[k] * 2; } } // de lejos: un octavo de los triangulos (blender/objetos_lejos.mjs)
  let nCarreta = 0; function carreta(clip) { // con clip lleva su yunta; sin clip queda desuncida
    const G = new THREE.Group(), v = 1 + nCarreta++ % 3; /* tres juegos de manchas */ G.userData.mueve = clip ? 9 : 6; const viste = (o, eje) => { o.traverse(x => { if (x.isMesh) { x.material = mats['c' + x.material.name + v + (eje || '')] ??= madera(x.material, { suelto: v, eje }); x.castShadow = x.receiveShadow = true; } }); return o; }, c = viste(g.carreta.scene.clone()); c.rotation.y = -Math.PI / 2; G.add(c);
    const ruedas = [-1.02, 1.02].map(x => { const w = viste(g.rueda.scene.clone(), 1.15), e = new THREE.Group(), q = new THREE.Group(); w.position.y = -1.15; q.add(w); q.rotation.y = -Math.PI / 2; e.add(q); e.position.set(x, 1.15, 0); e.rotation.x = Math.random() * 6; G.add(e); return e; });
    if (clip) for (const x of [-.62, .62]) { const b = animal('buey', clip); b.caja.position.set(x, 0, 5.0); b.mz.setTime(x > 0 ? .3 : .9); G.add(b.caja); } return { caja: G, ruedas };
  }
  const cuenta = () => ({ cerca: S.filter(s => s.cu).length, lejos: Object.values(tipos).reduce((a, t) => a + t.multitud[0].count, 0), muyLejos: Object.values(tipos).reduce((a, t) => a + t.multitud[1].count + t.multitud[2].count, 0) });
  return { grupo, modelo: q => g[q], suelto, clip, anda, cuelga, forastero, get propio() { return propio; }, deNoche, quieta, monta, persona, extra, animal, objetos, carreta, actualiza, dobles, doblesFinos, dobleDe: s => tipos[s.q].multitud[3], conFaroles(L) { faroles = L; }, vista, FIERAS, cuenta, probador, S };
}
