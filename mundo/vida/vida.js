// Gente y carretas. Las personas salen de blender/gente/ (MPFB + tela simulada); las animaciones son de Quaternius (CC0).
// Cada persona trae cuatro versiones: de cerca (50 mil triangulos), de lejos (7.500, una sola textura), muy lejos (1.500) y, a mas de 45 metros, una mota de 350 con el color en cada punto (blender/gente/mota.mjs).
// Las tres de lejos se dibujan con instancing y las anima la placa: cientos de personas son un dibujo por tipo. A la placa van solo las que entran en la vista (recorte.js).
// Solo las que estan al lado de la camara usan esqueleto de verdad, prestado de una reserva.
import * as THREE from '../../src/lib/three.js';
import { GLTFLoader, clone } from '../../src/lib/three.js';
import { A } from '../../src/ajustes.js'; // hasta donde va cada version de una persona
import { entra, entraSombra, envia, perezoso } from '../../src/dibujo/recorte.js';
import { cede } from '../../src/dibujo/detalle.js';
import { bajaFauna, cargaFauna } from '../animales/fauna.js'; // los animales y los que montan
import { trae as traePartes } from './partes.js';
import { armaVestuario, traeRopa } from './vestuario.js'; // la ropa de los de cerca, que se mueve sola
import { conPasos } from './pasos.js'; import { conProezas, REPOSO } from './proezas.js'; import { creaPosa } from './muneco.js'; import { creaAndar } from './andar.js'; import { creaPies } from './pies.js'; import { creaFaldon } from './faldon.js';
import { clipsDe } from '../pulperia/posturas.js'; import { ponFalda, pesaFalda, pollera } from './falda.js';
import { GESTOS } from '../oeste/taba_gestos.js'; import { GESTOS as VENDEN } from '../plaza/vendedoras_gestos.js'; import * as PUERTO from '../playa/puerto_gestos.js';
import { GESTOS as CANDOMBE, DE as DE_CANDOMBE } from '../candombe/gestos.js';
import { azar } from './vecinos.js'; // no es Math.random: cada persona tiene que salir igual en cada visita
const C = (...c) => new THREE.Color(...c);
// el color de fabrica del poncho, el rebozo, la pollera... se multiplica por uno de estos
const MANTO = {
  hombre: [C(1, 1, 1), C(1.5, 1.35, 1.2), C(.55, .6, .8), C(1.25, .8, .65), C(.6, .55, .5)], mujer: [C(2.6, 1.75, 1.05), C(4.3, 5.0, 5.1), C(1, 1, 1), C(6.9, 5.9, 3.6), C(5.9, 3.3, 2.3), C(4.0, 4.8, 2.5), C(3.4, 1.0, .75)], // rebozos de bayeta de colores claros, dice Vidal (p. 49); de negro van solo las amas, para ir a misa
 
  paisano: [C(1.45, 1.55, 1.75), C(1, 1, 1), C(.58, .68, .88), C(1.35, 1.40, 1.5), C(.62, .50, .40), C(.80, .62, .50)], // el poncho del campo que pinta Vidal: blanco crudo con rayas coloradas, y los azules de los pampas
  negro: [C(1, 1, 1), C(.45, 1.7, 2.4), C(1.2, 2.8, 1.7), C(.55, 1.4, 1.3), C(1.6, 3.4, 2.6)],
  negra: [C(1, 1, 1), C(.32, 1.0, 5.2), C(1.15, .36, 1.1), C(1.5, 3.2, 9), C(.55, 1.5, 2.2)], senor: [C(1, 1, 1), C(2.3, .95, .34), C(.75, .42, .22), C(1.0, 1.35, .48), C(2.6, 1.5, .75)], senora: [C(1, 1, 1)], forastero: [C(1, 1, 1)] };
const ABAJO = { hombre: [C(1, 1, 1), C(1.7, 1.5, 1.2), C(.9, 1.1, 1.6)], mujer: [C(1, 1, 1), C(.3, 1.4, 3.0), C(.6, 1.8, 1.1), C(1.25, 2.6, 1.3), C(.35, .95, .9)],
  paisano: [C(1, 1, 1), C(.60, .44, .36), C(.8, .66, .5)], /* el azul que habia parecia un pantalon de jean */ negro: [C(1, 1, 1), C(2.2, 1.8, 1.2), C(3.6, 3.2, 2.3)], negra: [C(1, 1, 1), C(.85, .32, .28), C(.40, .52, 1.0), C(1.9, 1.95, 2.1), C(.55, .35, .8)], senor: [C(1, 1, 1), C(.42, .42, .48), C(1.4, 1.5, 1.6)], senora: [C(1, 1, 1), C(1.6, .7, .8)], forastero: [C(1, 1, 1)] };
// quienes son: un tercio de la ciudad era negra o mulata (censos de 1778 y 1810); ricos hay pocos
export const GENTE = { hombre: .16, paisano: .20, negro: .19, negra: .15, mujer: .17, senor: .08, senora: .05 }, HOMBRES = ['hombre', 'paisano', 'negro', 'senor'], MUJERES = ['negra', 'mujer', 'senora'];
export const alguien = (de = Object.keys(GENTE)) => { let t = azar() * de.reduce((a, q) => a + GENTE[q], 0); for (const q of de) if ((t -= GENTE[q]) <= 0) return q; return de[0]; };
// A que hueso va cada punto viene en enteros de 8 bits. DirectX no los lee como decimales, y Chrome rehacia el programa de cada prenda la primera vez que se dibujaba: 70 ms cada uno. Con decimales de 16 bits no hace falta
const MEDIO = Uint16Array.from({ length: 256 }, (_, i) => THREE.DataUtils.toHalfFloat(i));
// el que despues lea el hueso, con getX..getW: getComponent devuelve el numero sin traducir
export const decimales = g => { const a = g.attributes.skinIndex; if (!a || a.isFloat16BufferAttribute) return g; const H = new Uint16Array(a.count * 4); for (let i = 0; i < a.count; i++) for (let k = 0; k < 4; k++) H[i * 4 + k] = MEDIO[a.getComponent(i, k)]; g.setAttribute('skinIndex', new THREE.Float16BufferAttribute(H, 4)); return g; };
// El interior de la boca: aca no se abre nunca, y al inclinar la cabeza asomaba por la barbilla como un cuadradito rojo. Se achica hacia adentro sin despegarlo de los labios. Son siempre los mismos puntos, los de ese rincon de la foto
const bocaAdentro = ({ attributes: { position: P, uv: U } }) => {
  const es = i => U.getX(i) > .757 && U.getY(i) > .862 && Math.abs(P.getX(i)) < .1, clave = i => Math.round(P.getX(i) * 1e5) + ',' + Math.round(P.getY(i) * 1e5) + ',' + Math.round(P.getZ(i) * 1e5), D = [], borde = new Set(); let l = -1;
  for (let i = 0; i < P.count; i++) if (es(i)) { D.push(i); if (l < 0 || P.getZ(i) > P.getZ(l)) l = i; } else if (P.getY(i) > .6) borde.add(clave(i)); if (l < 0) return;
  const y = P.getY(l), z = P.getZ(l) - .05, q = D.filter(i => !borde.has(clave(i))); for (const i of q) P.setXYZ(i, P.getX(i) * .65, y + (P.getY(i) - y) * .65, z + (P.getZ(i) - z) * .65);
};
const L = new GLTFLoader(), trae = u => fetch(new URL(u + '.glb', import.meta.url)).then(r => r.arrayBuffer()).then(async b => { await cede(); return L.parseAsync(b, ''); }).then(r => { r.scene.traverse(o => { if (o.isSkinnedMesh) { decimales(o.geometry); if (/^piel/.test(o.material.name)) bocaAdentro(o.geometry); } }); return r; }), FPS = 24;
const RESERVA = { hombre: 4, mujer: 5, senor: 3, senora: 3, forastero: 1, negro: 7, negra: 5 };
// muchas prendas usan la misma imagen (tejidos, ojos, piel): cada una sube a la placa una sola vez
function unicas(G) { const V = new Map(); for (const { parser, scene } of G) scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) { const t = m[k]; if (!t?.isTexture) continue; const J = parser.json, a = parser.associations.get(t), i = a && J.textures[a.textures], im = i && J.images[i.extensions?.EXT_texture_webp?.source ?? i.source], n = im && J.bufferViews[im.bufferView]?.byteLength; if (!n) continue;
  const c = [im.name.replace(/^(?!n_)[a-z]+_/, ''), n, t.image.width, t.colorSpace, t.wrapS, t.wrapT, t.channel, t.repeat.x, t.repeat.y, t.offset.x, t.offset.y].join(), u = V.get(c); if (!u) V.set(c, t); else if (u !== t) m[k] = u; } }); }
// las prendas de una persona usan los mismos huesos: con un solo esqueleto se calculan y se suben a la placa una vez, y no una por prenda
const unEsqueleto = r => { let e = null; r.traverse(o => { if (o.isSkinnedMesh) { if (e && e.bones.length === o.skeleton.bones.length && e.bones.every((b, i) => b === o.skeleton.bones[i])) o.skeleton = e; else e ??= o.skeleton; } }); return r; };
const VENDEN_MAX = 64, MULTITUDES = [], MOTA = 45, SOMBRA_FINA = 18; // metros: desde donde la persona es una mota, y hasta donde su sombra usa la version de 1.500
export async function cargarVida({ materiaGente, animaEnPlaca, tGente, madera, sol = null, max = 500 }) { // sol: hacia donde esta, para saber si la sombra de alguien que no se ve entra en la vista
  const CUERPOS = [...Object.keys(GENTE), 'forastero'], n = [...CUERPOS, 'mestiza', 'vieja', 'carreta', 'rueda', 'objetos'], fauna = bajaFauna(), guardada = traeRopa(CUERPOS), lisas = traePartes(new URL('ropa/sin_rebozo.bin', import.meta.url)), g = Object.fromEntries((await Promise.all(n.map(trae))).map((x, i) => [n[i], x])), S = [], mats = {}, grupo = new THREE.Group(), tipos = {}; unicas(Object.values(g));
  for (const q of CUERPOS) g[q].animations = await conPasos(q, g[q].animations); g.forastero.animations = await conProezas(g.forastero.animations);
  for (const q of ['mujer', 'negra']) { const r = g[q].scene; ponFalda(r); r.traverse(o => { if (!o.isSkinnedMesh) return; const m = o.geometry.attributes._manto; if (m) pesaFalda(o.geometry, r, i => m.getX(i) < -.5 || q === 'mujer' && m.getX(i) > .5); else if (/^abajo/.test(o.name) || q === 'mujer' && /^sim/.test(o.name)) pesaFalda(o.geometry, r); else return; decimales(o.geometry); }); } // las que se sientan en el suelo. El rebozo de la mujer llega casi al piso: va con la pollera
  for (const q of ['mujer', 'negra']) for (const n in VENDEN) g[q].animations.push(...await clipsDe(g[q].scene, g[q].animations, [n], { lista: VENDEN, cede, luego: pollera })); // las que venden en el mercado (mundo/plaza/vendedoras.js)
  for (const q of ['hombre', 'paisano', 'negro']) for (const n in GESTOS) g[q].animations.push(...await clipsDe(g[q].scene, g[q].animations, [n], { lista: GESTOS, cede })); // los que juegan a la taba (mundo/oeste/taba.js)
  for (const q in DE_CANDOMBE) g[q].animations.push(...await clipsDe(g[q].scene, g[q].animations, DE_CANDOMBE[q], { lista: CANDOMBE, cede })); // los del candombe (mundo/candombe/)
  for (const q in PUERTO.QUIENES) for (const n of PUERTO.QUIENES[q]) g[q].animations.push(...await clipsDe(g[q].scene, g[q].animations, [n], { lista: PUERTO.GESTOS, cede })); // los del puerto (mundo/playa/puerto.js)
  const objetosLejos = await (await fetch(new URL('objetos_lejos.bin', import.meta.url))).arrayBuffer();
  const MOTAS = {}; { const b = await (await fetch(new URL('motas.bin', import.meta.url))).arrayBuffer(), n = new Uint32Array(b, 0, 1)[0], C = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n; for (const q in C) { const c = C[q], g = MOTAS[q] = new THREE.BufferGeometry(), pon = (k, T, d, s, nor) => g.setAttribute(k, new THREE.BufferAttribute(new T(b, o + s, c.n * d), d, nor)); pon('position', Int16Array, 3, c.P, true); pon('normal', Int8Array, 4, c.N, true); pon('skinIndex', Uint8Array, 4, c.J, false); pon('skinWeight', Uint8Array, 4, c.W, true); pon('tono_', Uint8Array, 4, c.C, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + c.I, c.i), 1)); decimales(g); } }
  const caras = {}, PIEL = { negra: C(.96, 1.10, 1.18) }; await Promise.all(CUERPOS.map(async q => { try { const r = await fetch(new URL(`cara_${q}.webp`, import.meta.url)), t = new THREE.Texture(await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' })); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; caras[q] = t; } catch (e) { console.warn('cara', q, e); } }));
  const mat = (q, m, o, k) => mats[q + m.name + k] ??= materiaGente(m, o); // un material por prenda y color, no por persona
  const LISAS = await lisas, ROPA = armaVestuario({ guardada: await guardada, materiaGente, decimales }); for (const q of CUERPOS) { await cede(); tipos[q] = prepara(q); }

  function prepara(q) {
    const raiz = g[q].scene, mallas = []; raiz.traverse(o => { if (o.isSkinnedMesh) mallas.push(o); }); const de = r => mallas.find(o => r.test(o.name) || r.test(o.parent.name));
    // 1) todas las animaciones a una textura: una fila por cuadro, tres texeles por hueso
    const m0 = de(/^lejos/), B = m0.skeleton.bones, clips = {}; let filas = 0; for (const a of g[q].animations) { const c = Math.max(1, Math.round(a.duration * FPS)); clips[a.name] = { ini: filas, n: c, a, v: a.v || 0, en: { head: new Float32Array(c * 3), hand_r: new Float32Array(c * 3), puño: new Float32Array(c * 3) } }; filas += c; } // v: a cuantos metros por segundo no patina. en: donde van la cabeza, la mano derecha y lo que tiene agarrado, para lo que se lleva encima
    const LLEVA = ['head', 'hand_r'].map(n => B.find(b => b.name === n)), AGARRA = ['middle_02_r', 'thumb_03_r'].map(n => raiz.getObjectByName(n)), PIES = ['l', 'r'].map(l => ['foot_', 'ball_'].map(n => B.find(b => b.name === n + l)));
    const D = new Float32Array(B.length * 3 * filas * 4), mx = new THREE.AnimationMixer(raiz), M = new THREE.Matrix4();
    for (const c of Object.values(clips)) { mx.stopAllAction(); mx.clipAction(c.a).play(); for (let f = 0; f < c.n; f++) { mx.setTime(f / FPS); raiz.updateMatrixWorld(true); for (const b of LLEVA) { const e = b.matrixWorld.elements; for (let k = 0; k < 3; k++) c.en[b.name][f * 3 + k] = e[12 + k]; } for (const b of AGARRA) for (let k = 0; k < 3; k++) c.en.puño[f * 3 + k] += b.matrixWorld.elements[12 + k] / 2; B.forEach((b, i) => { const e = M.multiplyMatrices(b.matrixWorld, m0.skeleton.boneInverses[i]).multiply(m0.bindMatrix).elements, p = ((c.ini + f) * B.length + i) * 12; for (let k = 0; k < 3; k++) for (let l = 0; l < 4; l++) D[p + k * 4 + l] = e[l * 4 + k]; });
      if (/^(Walk|Jog|Sprint)/.test(c.a.name)) { c.pies ??= PIES.map((_, l) => ({ lado: l ? -1 : 1, f: 0, x: 0, z: -9, g: 0 })); PIES.forEach(([t, d], l) => { const a = t.matrixWorld.elements, b = d.matrixWorld.elements, z = (a[14] + b[14]) / 2, q = c.pies[l]; if (z > q.z) Object.assign(q, { f: (f + 1) % c.n, x: (a[12] + b[12]) / 2, z, g: Math.atan2(b[12] - a[12], b[14] - a[14]) }); }); } } } // pies: en que cuadro del paso apoya cada pie (cuando llega mas adelante), donde, y hacia donde apunta
    mx.stopAllAction(); ROPA.prepara(q, raiz, mx, g[q].animations, G => pesaFalda(G, raiz)); const tH = new THREE.DataTexture(D, B.length * 3, filas, THREE.RGBAFormat, THREE.FloatType); tH.needsUpdate = true;
    // 2) las tres versiones de lejos, instanciadas
    const orig = m0.material, sinFoto = orig.clone(); sinFoto.map = sinFoto.normalMap = sinFoto.roughnessMap = sinFoto.metalnessMap = sinFoto.aoMap = null; sinFoto.color.set(1, 1, 1); sinFoto.roughness = .9;
    const matL = animaEnPlaca(materiaGente(orig, { lejos: true }), tH, true), matM = animaEnPlaca(materiaGente(sinFoto, { lejos: true, mota: true }), tH, true, 2), matE = animaEnPlaca(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), tH, false, 2), matD = animaEnPlaca(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), tH, false, 4, MUJERES.includes(q) ? 2 : 1);
    const chico = de(/^puntito/).geometry, crea = (geo, cual, mat, sombra, max) => { // las dos ultimas son los dobles: solo se ven en las sombras
      const doble = cual > 2, G = geo.clone(); const an = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), [co, ba] = [0, 0].map(() => new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage)); an.setUsage(THREE.DynamicDrawUsage); G.setAttribute('iAnim', an); G.setAttribute('iManto', co); G.setAttribute('iAbajo', ba);
      const I = new THREE.InstancedMesh(G, mat, max); I.name = 'multitud' + cual; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.count = 0; I.frustumCulled = false; I.castShadow = doble; I.visible = !doble; I.receiveShadow = true; I.customDepthMaterial = sombra; I.userData = { mueve: doble ? 2.2 : 0, doble, max, an, co, ba }; grupo.add(I); MULTITUDES.push(I); return I; }, multitud = [m0.geometry, chico, MOTAS[q], chico, MOTAS[q]].map((G, n) => crea(G, n, G === MOTAS[q] ? matM : matL, G === MOTAS[q] ? matE : matD, max));
    // las que venden van sin rebozo, y a las de arriba les falta lo que el rebozo tapaba: tienen las suyas, con el color en cada punto (blender/gente/sin_rebozo.mjs)
    let sinManto = null; if (LISAS[q + '_lejos_P']) { const [a, b, c] = ['lejos', 'puntito', 'mota'].map(n => { const de = k => LISAS[`${q}_${n}_${k}`], G = new THREE.BufferGeometry(), P = de('P'), N = de('N'), C = de('C'), pon = (k, A, d, nor) => G.setAttribute(k, new THREE.BufferAttribute(A, d, nor)); pon('position', P, 3, true); pon('normal', new Int8Array(N.buffer, N.byteOffset, N.length), 4, true); pon('skinIndex', de('J'), 4, false); pon('skinWeight', de('W'), 4, true); pon('tono_', C, 4, true); pon('_manto', Float32Array.from({ length: P.length / 3 }, (_, i) => C[i * 4 + 3] ? 0 : -1), 1, false); G.setIndex(new THREE.BufferAttribute(de('I'), 1)); pesaFalda(G, raiz, i => !C[i * 4 + 3]); decimales(G); return G; });
      const mat = animaEnPlaca(materiaGente(sinFoto, { lejos: true, mota: true }), tH, true); sinManto = [a, b, c, b, c].map((G, n) => crea(G, n, mat, matD, VENDEN_MAX)); }
    // 3) la reserva de cuerpos de cerca, con esqueleto
    for (const o of mallas) if (/^lejos/.test(o.material.name)) { o.userData.fuera = true; } const libres = [];
    for (let i = 0; i < (RESERVA[q] || 4); i++) { const r = perezoso(unEsqueleto(clone(raiz))), P = {}, fuera = []; r.traverse(o => { if (!o.isMesh) return; if (o.userData.fuera) return fuera.push(o); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = false; o.userData.m = o.material; (P[o.material.name] ??= []).push(o); }); fuera.forEach(o => o.removeFromParent()); r.visible = false; grupo.add(r); const mz = new THREE.AnimationMixer(r), cu = { r, P, mz, ac: Object.fromEntries(g[q].animations.map(a => [a.name, mz.clipAction(a)])) }; ROPA.cose(q, cu, grupo); libres.push(cu); }
    return { clips, multitud, sinManto: sinManto || multitud, libres };
  }
  const prenda = (q, n, i, j) => n === 'manto' ? { manto: MANTO[q][i] } : n === 'abajo' ? { tinte: ABAJO[q][j], pollera: MUJERES.includes(q) } : /^piel/.test(n) ? { cara: caras[q], tinte: PIEL[q] } : { pollera: MUJERES.includes(q) };
  const tela = (q, n, m, i, j, vende) => mat(q, m, prenda(q, n, i, j), n === 'manto' ? i : n === 'abajo' ? j : vende && /^(piel|pelo_ceja|pelo_pest)/.test(n) ? 'enojo' : ''); // la cara que se enoja lleva su propio material: el programa de la placa es otro
  // los que montan llevan la misma ropa. color: un numero, que elige el poncho o el rebozo y el pantalon o la pollera
  const deLista = (L, k) => L[k % L.length], ropaDe = (q, pieza, m, color, lejos) => materiaGente(m, lejos ? { lejos: true } : pieza === 'piernas' ? { tinte: PIEL[q] } : prenda(q, m.name, color % MANTO[q].length, color % ABAJO[q].length)), tintesDe = (q, color) => [deLista(MANTO[q], color), deLista(ABAJO[q], color)];
  // la tela que se mueve sola es de cada cuerpo y solo cambia de color; las demas prendas se comparten
  const pinta = (cu, q, i, j, vende) => { for (const [n, os] of Object.entries(cu.P)) for (const o of os) { if (o.userData.tiñe) o.userData.tiñe.copy(n === 'manto' ? MANTO[q][i] : ABAJO[q][j]); else o.material = tela(q, n, o.userData.m, i, j, vende); } };
  function viste(cu, s) { pinta(cu, s.q, s.i, s.j, s.sinManto); for (const o of cu.P.manto || []) o.visible = !s.sinManto; ROPA.empieza(cu, s); cu.mz.stopAllAction(); cu.ac[s.clip].reset().play(); cu.r.visible = s.ve; s.cu = cu; }
  // los cuerpos de cerca, vestidos: para compilar sus materiales y subir sus fotos antes de que alguien se acerque
  const probador = () => { for (const q in tipos) tipos[q].libres.forEach((cu, n) => { const vende = n === 1 && !!cu.ropa?.cara.length; pinta(cu, q, 0, 0, vende); if (vende) ROPA.empieza(cu, { sinManto: true }), ROPA.termina(cu); }); }; // el segundo va como las que venden
  function suelta(s) { ROPA.termina(s.cu); s.cu.r.visible = false; tipos[s.q].libres.push(s.cu); s.cu = null; }

  // un cuerpo aparte, siempre con esqueleto: para los que se quedan en su lugar con una postura propia (ver parroquianos.js)
  function suelto(q, i = 0, j = 0) { const r = unEsqueleto(clone(g[q].scene)), P = {}, fuera = []; r.traverse(o => { if (!o.isMesh) return; if (o.userData.fuera) return fuera.push(o); o.castShadow = false; o.receiveShadow = true; (P[o.material.name] ??= []).push(o); }); fuera.forEach(o => o.removeFromParent()); for (const [n, os] of Object.entries(P)) for (const o of os) o.material = tela(q, n, o.material, i, j); return { r, P }; }
  function persona(q, clip, mas = {}) { // mas: { rol, i, j }
    const c = tipos[q].clips[clip] ? clip : 'Idle_Loop', caja = new THREE.Object3D(), r = [azar(), azar(), azar(), azar(), azar()]; caja.scale.setScalar(.95 + r[0] * .09);
    const s = { n: S.length, q, caja, clip: c, k: tipos[q].clips[c], get i() { return this.i_ % MANTO[q].length; }, set i(v) { this.i_ = v; }, i_: mas.i ?? Math.floor(r[1] * MANTO[q].length), j: mas.j ?? Math.floor(r[2] * ABAJO[q].length), fase: r[3] * 200, vel: .92 + r[4] * .16, ritmo: 1, d: 0, cu: null, rol: mas.rol, mz: 1, cab: [0, 0] }; S.push(s); return s;
  }
  // los del campo tampoco van en la lista: no los mueve la fisica (ver mundo/oeste/habitantes.js)
  const EXTRA = [], extra = (q, clip) => { const s = persona(q, clip); S.pop(); s.extra = true; EXTRA.push(s); return s; };
  // el que maneja el jugador no va en la lista de los demas: se crea al final para no correrles la numeracion
  let propio = null; function forastero() { propio = persona('forastero', 'Idle_Loop', { rol: 'yo' }); S.pop(); propio.caja.scale.setScalar(1); propio.fuera = true; return propio; }
  // como anda, salta, cae y trepa el jugador: que animaciones se mezclan y en que momento va cada una (andar.js). La sombra usa la que mas pesa
  const anda = (s, dt, v, brinco, g, que = 0, t = 0) => { const a = s.paso ??= creaAndar(g); a.paso(dt, v, brinco, g, que, t); s.caja.rotation.set(0, g, a.lado, 'YXZ'); s.clip = a.mayor; s.k = tipos[s.q].clips[s.clip]; s.vel = 0; s.fase = a.fase(s.clip, s.k, FPS, T); };
  // el muñeco (src/muneco.js). s.pose: las once piezas que manda la fisica; s.flojo: cuanto mandan, de 0 a 1; s.copia: donde dejar la postura de ahora, o null
  function cae(s) { const P = s.cu.posa ??= creaPosa(s.cu.r, REPOSO); P.pone(s.pose, s.flojo || 0); if (s.copia) P.lee(s.copia); }
  // las sombras de la gente se dibujan con las animaciones guardadas, y el muñeco no es ninguna: mientras cae, la sombra la hace el cuerpo de verdad
  function muestra(s) { const si = !!(s.flojo && s.cu && s.ve); if (s.cu && s.cu.hace !== si) { s.cu.hace = si; for (const k in s.cu.P) for (const o of s.cu.P[k]) o.castShadow = si; } return si; }
  // cambia de animacion mezclando la vieja con la nueva durante un tercio de segundo
  function clip(s, n) { if (s.clip === n || !tipos[s.q].clips[n]) return; if (s.cu && s.mz < 1 && s.antes !== n) s.cu.ac[s.antes].stop(); s.antes = s.clip; s.faseA = s.fase; s.mz = 0; s.clip = n; s.k = tipos[s.q].clips[n]; if (s.cu) s.cu.ac[n].reset().play(); }
  // un gesto que se hace una vez, desde el principio. momento: en que segundo va. El que lo pide lo saca antes de que termine, si no vuelve a empezar
  function gesto(s, n) { clip(s, n); s.para = null; s.fase = 1e-3 - T * FPS * s.vel; }
  // pone su animacion en un punto de la vuelta (0 a 1). Para lo que va con la musica: se llama en cada cuadro
  const va = (s, k) => { s.fase = k * s.k.n - T * FPS * s.vel; };
  const momento = s => T * s.vel + s.fase / FPS;
  // donde tiene ahora la cabeza o la mano derecha, parado en su lugar. Lo que se lleva encima va con ese hueso, sin necesidad de tener el esqueleto puesto
  const alla = new THREE.Vector3(), enCuadro = (k, h, t, o) => { const P = k.en[h], f = t % k.n, i = Math.floor(f) % k.n, j = (i + 1) % k.n, u = f - Math.floor(f), d = c => P[i * 3 + c] + (P[j * 3 + c] - P[i * 3 + c]) * u; return o.set(d(0), d(1), d(2)); };
  function donde(s, h, o) { const t = T * FPS * s.vel + s.fase; enCuadro(s.k, h, t, o); return s.cu && s.mz < 1 ? o.lerp(enCuadro(tipos[s.q].clips[s.antes], h, t - s.fase + s.faseA, alla), 1 - s.mz) : o; }
  const paso = (s, n = s.clip) => tipos[s.q].clips[n].v * s.vel * s.caja.scale.x; // a cuantos metros por segundo camina, sin patinar
  // las piernas van con lo que avanza de verdad: el que frena para doblar o esquivar da los pasos mas lentos. d: segundos desde el cuadro anterior
  // El que se para baja el pie: a los 3 decimos de segundo pasa a estar parado, y si tiene a otro al lado, conversa. para: la animacion con la que venia
  function marcha(s, d) { if (s.habla) return; const p = s.caja.position, l = Math.hypot(p.x - s.px, p.z - s.pz) / d / paso(s, s.para || s.clip); s.px = p.x; s.pz = p.z; if (!d) return; s.quieto = l < .05 ? (s.quieto || 0) + d : 0;
    if (!s.para && s.quieto > .3) { s.para = s.clip; clip(s, s.clip === 'Walk_Farol' ? 'Idle_Farol' : vista.some(o => o !== s && (o.caja.position.x - p.x) ** 2 + (o.caja.position.z - p.z) ** 2 < 4) && Math.random() < .7 ? 'Idle_Talking_Loop' : 'Idle_Loop'); } else if (s.para && l > .15) { clip(s, s.para); s.para = null; } if (s.para) return;
    if (!(l < 3)) { s.ritmo = 1; return; } /* recien aparece, o salto de lugar */ s.ritmo += (l - s.ritmo) * (1 - Math.exp(-d * 12)); s.fase -= d * FPS * s.vel * (1 - s.ritmo); }
  // los que tienen farol lo llevan solo de noche: cambia el paso y el brazo
  function deNoche(si) { for (const s of S) if (s.farol && !s.habla) { s.para = null; clip(s, si ? 'Walk_Farol' : s.dia); } }
  // gente en una sola postura (sentada): una malla con su textura, en dos tamaños
  const listas = {}, quieta = n => listas[n] ??= prepQuieta(n), prepQuieta = n => { const M = {}; g[n].scene.updateMatrixWorld(true); g[n].scene.traverse(o => { if (!o.isMesh) return; const G = o.geometry; for (const k of ['position', 'normal']) { const a = G.attributes[k], F = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { F[i * 3] = a.getX(i); F[i * 3 + 1] = a.getY(i); F[i * 3 + 2] = a.getZ(i); } G.setAttribute(k, new THREE.BufferAttribute(F, 3)); } G.applyMatrix4(o.matrixWorld); M[/lejos/.test(o.name) ? 'lejos' : 'cerca'] = G; M.mat ??= o.material; }); return { ...M, tinta: (c, apaga = 0) => materiaGente(M.mat, { lejos: true, manto: c, apaga }) }; };
  const v = new THREE.Vector3(), vista = []; let T = 0;
  // el que conversa te mira: gira el cuello y la cabeza hasta 40 grados, ademas de lo que diga la animacion. s.mira: un punto, para el que mira otra cosa
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), eY = new THREE.Vector3(0, 1, 0), eX = new THREE.Vector3(1, 0, 0);
  function cabeza(s, dt, ojo) {
    const H = s.cu.cz ??= ['neck_01', 'head'].map(n => s.cu.r.getObjectByName(n)); let y = 0, x = 0; s.cu.r.updateMatrixWorld(true); H[1].getWorldPosition(v); const ve = s.habla ? ojo : s.mira; if (ve) { const dx = ve.x - v.x, dz = ve.z - v.z, mas = s.habla ? .35 : .6, a = Math.atan2(dx, dz) - s.caja.rotation.y; y = Math.max(-.7, Math.min(.7, Math.atan2(Math.sin(a), Math.cos(a)))); x = Math.max(-mas, Math.min(mas, -Math.atan2(ve.y - v.y - .07, Math.hypot(dx, dz)) - .21)); if (s.habla === 'dice') x += Math.sin(T * 3.1) * .035 + Math.sin(T * 7.3) * .02; }
    const k = 1 - Math.exp(-dt * 5); s.cab[0] += (y - s.cab[0]) * k; s.cab[1] += (x - s.cab[1]) * k; if (!ve && Math.abs(s.cab[0]) + Math.abs(s.cab[1]) < .01) s.cab[0] = s.cab[1] = 0;
    // el giro se da en ejes de la persona y se pasa a los de cada hueso. Las partes son las mismas que usa la fisica de la ropa (tuerce(), en ropaviva.js)
    for (const h of H) { (h.userData.quieto ??= new THREE.Quaternion()).copy(h.quaternion); h.parent.getWorldQuaternion(q0); s.caja.getWorldQuaternion(q1); q0.invert().multiply(q1); const g = q1.setFromAxisAngle(eY, s.cab[0] * (h === H[0] ? .4 : .6)).multiply(q2.setFromAxisAngle(eX, s.cab[1] * (h === H[0] ? .35 : .65))); h.quaternion.premultiply(q3.copy(q0).multiply(g).multiply(q0.invert())); h.updateMatrixWorld(true); }
  }
  const q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
  // lo que se ve de alguien: el cuerpo, o la sombra aunque el cuerpo quede fuera de cuadro
  const daSombra = (p, alto = 1.8) => !sol || sol.y < .02 || entraSombra(p.x, p.y, p.z, alto, sol, A.sombraHz < 50 ? 3 : alto > 2 ? 1.6 : .7); // si las sombras no se rehacen en cada cuadro, con mas margen: el que entra girando ya la tiene
  const cerca = [], porCerca = (a, b) => a.d - b.d, doblesFinos = MULTITUDES.filter(I => I.name === 'multitud3'), versiones = s => s.sinManto ? tipos[s.q].sinManto : tipos[s.q].multitud; let faroles = [];
  function anota(I, s) { if (I.count >= I.userData.max) return; const n = I.count++, { an, co, ba } = I.userData, m = MANTO[s.q][s.i], b = ABAJO[s.q][s.j]; I.setMatrixAt(n, s.caja.matrix); an.setXYZW(n, s.k.ini, s.k.n, s.fase % s.k.n, ROPA.daSombra(s, I.userData.doble) ? -FPS * s.vel : FPS * s.vel); co.setXYZ(n, m.r, m.g, m.b); ba.setXYZ(n, b.r, b.g, b.b); }
  function mide(s, ojo, si) { const p = s.caja.position; s.d = (si || s.habla) && !s.fuera ? p.distanceTo(ojo) : 1e9; if (s.cu && s.d > A.genteEntera * 1.15) suelta(s); if (s.d >= A.genteNada) return; s.ve = entra(p.x, p.y + .9, p.z, 1.5); vista.push(s); if (s === propio || s.habla || s.d < A.genteEntera) cerca.push(s); }
  // hora: la del paso de la fisica que se esta dibujando. Las animaciones van con ese reloj y no con el de los cuadros, asi la fisica sabe en que postura esta cada uno
  let antes = 0; const soplo = [0, 0, 0];
  function actualiza(dt, ojo, tope, hora) { // reparte a cada uno en su nivel segun la distancia
    F.actualiza(dt, ojo);
    const dT = Math.max(0, Math.min(.1, (hora - antes) / 1000)); T += dT; antes = hora; tGente.value = T; vista.length = cerca.length = 0; for (const I of MULTITUDES) I.count = 0;
    for (let i = 0; i < S.length; i++) mide(S[i], ojo, i < tope || S[i].calle); for (const s of EXTRA) mide(s, ojo, true); for (const s of vista) if (s.k.v || s.para) marcha(s, dT); if (propio) mide(propio, ojo, true);
    cerca.sort(porCerca); for (const s of cerca) { const t = tipos[s.q]; if (s.habla && !s.cu && !t.libres.length) { let o = null; for (const x of vista) if (x.cu && x.q === s.q && !x.habla && (!o || x.d > o.d)) o = x; if (o) suelta(o); } if (!s.cu && (s === propio || s.d < A.genteEntera) && t.libres.length) viste(t.libres.pop(), s); }
    // los que estan al lado de un farol que hace sombra van primeros en la lista de dobles, aunque no se vean: esa sombra se dibuja aparte, con esos solos (sombraFaroles, en visor.js)
    for (const s of vista) { const p = s.caja.position; s.alFarol = false; for (const f of faroles) if (f.id !== null && (p.x - f.x) ** 2 + (p.z - f.z) ** 2 < 90) { s.alFarol = true; s.caja.updateMatrix(); anota(versiones(s)[3], s); break; } } for (const I of doblesFinos) I.userData.alFarol = I.count;
    { const sopla = .8 * (.7 + .3 * Math.sin(T * 1.7) + .25 * Math.sin(T * 4.1 + 1)); soplo[0] = sopla * .8; soplo[2] = sopla * .6; } // el mismo viento que mueve la ropa de los demas (src/vestidos.js)
    for (const s of vista) { const t = tipos[s.q], p = s.caja.position, som = s === propio || s.d < A.sombraGente && (s.ve || daSombra(p)); s.som = som; if (s.cu) s.cu.r.visible = s.ve; if (!som && !s.ve) continue; s.caja.updateMatrix();
      if (som && !s.alFarol && !(s === propio && muestra(s))) anota(versiones(s)[s.d < SOMBRA_FINA ? 3 : 4], s); if (s.sombra) { if (s.cu) suelta(s); continue; } // en primera persona, de uno se ve solo la sombra
      if (!s.ve) continue;
      if (s.cu) { const { r, mz, ac } = s.cu; r.puesto = false; r.position.copy(s.caja.position); r.quaternion.copy(s.caja.quaternion); r.scale.copy(s.caja.scale); if (s.paso) { s.paso.pone(ac, T); mz.update(0); (s.cu.pies ??= creaPies(r))(dT, s.paso.w.Idle_Loop, s.paso.enAire); cae(s); (s.cu.faldon ??= creaFaldon(r))(dT, soplo); continue; }
        const cu = T * FPS * s.vel + s.fase; if (s.mz < 1) { s.mz = Math.min(1, s.mz + dt * 3); const a = ac[s.antes], k = tipos[s.q].clips[s.antes]; a.enabled = true; a.play().setEffectiveWeight(1 - s.mz); a.time = ((cu - s.fase + s.faseA) % k.n) / FPS; if (s.mz === 1) a.stop(); }
        ac[s.clip].setEffectiveWeight(s.mz); ac[s.clip].time = (cu % s.k.n) / FPS; for (const h of s.cu.cz || []) if (h.userData.quieto) h.quaternion.copy(h.userData.quieto); mz.update(0); if (s.posa) s.posa(r); /* lo que no sale de una animacion: las manos de los que tocan */ if (s.habla || s.mira || s.cab[0] || s.cab[1]) cabeza(s, dt, ojo); if (s.cu.ropa) { s.cu.ropa.bronca[0] = s.enojo || 0; r.updateMatrixWorld(true); r.puesto = true; ROPA.cuelga(s, dt, hora); } continue; }
      anota(versiones(s)[s.d < A.genteSimple ? 0 : s.d < MOTA ? 1 : 2], s); }
    for (const I of MULTITUDES) { const n = I.count, u = I.userData; I.visible = n > 0 && !u.doble; if (!n) continue; envia(I.instanceMatrix, n); envia(u.an, n); envia(u.co, n); envia(u.ba, n); }
  }
  // en las sombras no hace falta el cuerpo entero: se cambia a todos por su doble de 1.500 triangulos
  let siendo = false; const dobles = si => { const antes = siendo; siendo = si; for (const I of MULTITUDES) I.visible = I.count > 0 && I.userData.doble === si; for (const s of vista) if (s.cu) s.cu.r.visible = !si && s.ve; ROPA.enSombra(si); return antes; };
  const F = await cargaFauna({ datos: await fauna, materiaGente, ropaDe, tintesDe, gente: q => g[q].scene, daSombra, grupo });
  const objetos = {}; g.objetos.scene.updateMatrixWorld(true); g.objetos.scene.traverse(o => { if (!o.isMesh) return; const crudo = o.material; o.userData.de = c => { const m = materiaGente(crudo, { cosa: true }); m.color.setRGB(...c); return m; }; /* la misma cosa de otro color */ o.material = materiaGente(o.material, { cosa: true }); objetos[o.name] = o; if (o.name === 'gallina') o.material.color.setRGB(.55, .58, .60); if (o.name === 'tuna') o.material.color.setRGB(.50, .50, .38); if (o.name === 'pita') o.material.color.setRGB(.62, .66, .60); if (o.name === 'galera') o.material.color.setRGB(.6, .55, .5); });
  { const n = new Uint32Array(objetosLejos, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(objetosLejos, 4, n))); let o = 4 + n; for (const k in H) { const a = objetos[k].geometry, g = objetos[k].userData.lejos = new THREE.BufferGeometry(); for (const q in a.attributes) g.setAttribute(q, a.attributes[q]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(objetosLejos, o, H[k]), 1)); o += H[k] * 2; } } // de lejos: un octavo de los triangulos (blender/objetos_lejos.mjs)
  let nCarreta = 0; function carreta(yunta) { // sin yunta queda desuncida
    const G = new THREE.Group(), v = 1 + nCarreta++ % 3; /* tres juegos de manchas */ G.userData.mueve = 6; const viste = (o, eje) => { o.traverse(x => { if (x.isMesh) { x.material = mats['c' + x.material.name + v + (eje || '')] ??= madera(x.material, { suelto: v, eje }); x.castShadow = x.receiveShadow = true; } }); return o; }, c = viste(g.carreta.scene.clone()); c.rotation.y = -Math.PI / 2; G.add(c);
    const ruedas = [-1.02, 1.02].map(x => { const w = viste(g.rueda.scene.clone(), 1.15), e = new THREE.Group(), q = new THREE.Group(); w.position.y = -1.15; q.add(w); q.rotation.y = -Math.PI / 2; e.add(q); e.position.set(x, 1.15, 0); e.rotation.x = Math.random() * 6; G.add(e); return e; });
    if (yunta) for (const x of [-.62, .62]) { const b = F.animal('buey', 'paso'); b.solido = false; /* su caja es la de la carreta */ b.caja.position.set(x, 0, 5.0); G.add(b.caja); } return { caja: G, ruedas };
  }
  // le avisa a f(persona, x, z, rumbo, lado) cada vez que alguien que camina apoya un pie, a menos de `hasta` metros. lado: 1 el izquierdo, -1 el derecho
  function pisadas(hasta, f) {
    for (const s of vista) { const P = s.k.pies; if (!P || s.d > hasta) { s.va = null; continue; } const n = s.k.n, b = s.paso ? s.fase % n : (T * FPS * s.vel + s.fase) % n, a = s.va === s.k ? s.iba : b, p = s.caja.position; s.va = s.k; s.iba = b; if (a === b) continue;
      for (const q of P) { if (!(a <= b ? q.f > a && q.f <= b : q.f > a || q.f <= b)) continue; const d = s.piso_ ??= [1e9, 0]; if ((p.x - d[0]) ** 2 + (p.z - d[1]) ** 2 < .04) continue; d[0] = p.x; d[1] = p.z; const g = s.caja.rotation.y, k = s.caja.scale.x, co = Math.cos(g) * k, se = Math.sin(g) * k; f(s, p.x + q.x * co + q.z * se, p.z - q.x * se + q.z * co, g + q.g, q.lado); } }
  }
  const cuenta = () => ({ cerca: S.filter(s => s.cu).length, lejos: MULTITUDES.reduce((a, I) => a + (I.name === 'multitud0' ? I.count : 0), 0), muyLejos: MULTITUDES.reduce((a, I) => a + (/[12]$/.test(I.name) ? I.count : 0), 0) });
  const ropaDeTela = (m, color) => materiaGente(m, { tinte: color, pollera: true }); // la misma tela de m, teñida: para las prendas que se arman aparte (mundo/playa/lavanderas.js)
  return { grupo, modelo: q => g[q], ropaDeTela, suelto, clip, gesto, va, get tiempo() { return T; }, momento, donde, paso, anda, forastero, get propio() { return propio; }, deNoche, quieta, persona, extra, animal: F.animal, monta: F.monta, hace: F.hace, empieza: F.empieza, cuelga: F.cuelga, ata: F.ata, bulto: F.bulto, fauna: F, objetos, carreta, actualiza, ropa: ROPA, publicaRopa: (C, hora) => ROPA.publica(C, hora, T, FPS, q => tipos[q].clips), dobles, doblesFinos, dobleDe: s => versiones(s)[3], conFaroles(L) { faroles = L; F.conFaroles(L); }, vista, pisadas, cuenta, probador, S, EXTRA };
}
