// La gente del Cabildo: la guardia, los escribanos, los presos, las mujeres y los regidores. Quien es y donde esta cada uno: presentes.js. Como se pone: gestos.js. Que dicen: recursos/dialogos/cabildo.ink
// Son cuerpos fijos, como los de la pulperia (mundo/pulperia/parroquianos.js): bajan junto con los muebles, al acercarse, y se dibujan solo los de los cuartos que se ven.
import * as THREE from '../../src/lib/three.js'; import { mergeGeometries } from '../../src/lib/three.js';
import { materiaCosa } from '../../src/dibujo/materia.js'; import { cedeCuadro } from '../../src/dibujo/detalle.js';
import { ponerParroquianos } from '../pulperia/parroquianos.js'; import { POSTURAS } from '../pulperia/posturas.js';
import { CABILDO } from '../tuneles/trazado.js'; import { ARRIBA as SALAS, CUARTOS, ESCALERA, HUECOS, HUECOS_ARRIBA } from './planta.js'; import { GESTOS } from './gestos.js'; import { PRESENTES, SENTADA, esta } from './presentes.js';
// si entre dos puntos [u, v] no hay pared: cada tramo del camino tiene que caer adentro de un cuarto o de un hueco. Con esto no se le habla a nadie a traves de una pared
const LIBRE = [[CUARTOS, HUECOS], [SALAS, HUECOS_ARRIBA]].map(([C, L]) => [[-31, 31, -60, 4.6], ESCALERA.caja, ...C.map(c => c.slice(1, 5)), ...L.filter(h => h[6] !== 'cerrada').map(([e, c, a, b, w]) => e === 'v' ? [c - w / 2, c + w / 2, a, b] : [a, b, c - w / 2, c + w / 2])]).map(L => Float32Array.from(L.flat()));
export function sinPared(u0, v0, u1, v1, alto) { const L = LIBRE[alto > 3 ? 1 : 0], n = Math.ceil(Math.hypot(u1 - u0, v1 - v0) / .12); for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * i / n; let k = 0; while (k < L.length && !(u > L[k] - .02 && u < L[k + 1] + .02 && v > L[k + 2] - .02 && v < L[k + 3] + .02)) k += 4; if (k >= L.length) return false; } return true; }
const V3 = (...a) => new THREE.Vector3(...a), ARRIBA = V3(0, 1, 0);

export async function ponerGente({ V, grupo, lienzo, seVe }) {
  const mt = (name, color, roughness, mas = {}) => materiaCosa(new THREE.MeshStandardMaterial({ name, color: new THREE.Color(...color), roughness, ...mas }), { mugre: .2 }), palo = mt('vara', [.10, .055, .028], .55), hierro = mt('llave', [.05, .045, .04], .5), barba = mt('pluma', [.62, .58, .50], .8, { side: THREE.DoubleSide }), G = { vara: hazVara(), llaves: hazLlaves(), pluma: hazPluma(), palo: new THREE.CylinderGeometry(.011, .014, 1.05, 8).translate(0, -.40, 0) };
  const suelta = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; return o; }, q = new THREE.Quaternion(), M = (p, hacia) => new THREE.Matrix4().compose(p, q.setFromUnitVectors(ARRIBA, hacia.normalize()), V3(1, 1, 1));
  // lo que cada uno tiene en la mano, en ejes de la persona y en el primer cuadro de su postura
  const objetos = (k, cuelga, hu) => {
    if (k.vara) { const a = hu('middle_02_r').lerp(hu('thumb_02_r'), .5); cuelga(suelta(G.vara, palo), 'hand_r', new THREE.Matrix4().makeTranslation(a.x, 0, a.z)); }
    if (k.llaves) { const a = hu('index_02_r').lerp(hu('thumb_03_r'), .5); cuelga(suelta(G.llaves, hierro), 'hand_r', new THREE.Matrix4().makeRotationY(.6).setPosition(a)); }
    if (k.pluma) { const a = hu('index_03_r').lerp(hu('thumb_03_r'), .5), d = V3(-.34, .80, -.42).normalize(); cuelga(suelta(G.pluma, barba), 'hand_r', M(a.addScaledVector(d, -.032), d)); }
    if (k.palo) { const a = hu('middle_02_r').lerp(hu('thumb_03_r'), .5); cuelga(suelta(G.palo, palo), 'hand_r', M(a, V3(-.06, 1, -.20))); }
  };
  const p = await ponerParroquianos({ V, grupo, lienzo, cede: cedeCuadro, lista: { ...POSTURAS, ...GESTOS }, objetos, quienes: PRESENTES.map(k => ({ ...k, x: CABILDO.x + k.u, z: CABILDO.z - k.v, piso: k.y })) });
  // la que pela las verduras, sentada en el piso: es de las del mercado, que no tienen huesos
  const S = SENTADA, m = V.quieta(S.q), o = new THREE.Mesh(m.cerca, m.tinta(new THREE.Color(...S.color), .38)); o.name = 'sentada'; o.receiveShadow = true; o.position.set(CABILDO.x + S.u, S.y, CABILDO.z - S.v); o.rotation.y = S.g; grupo.add(o); grupo.updateMatrixWorld(true);
  const pela = { ...S, caja: o, cara: V3(o.position.x, S.y + .9, o.position.z), habla: null }, T = [...p.T, pela]; let momento = 1; for (const s of T) s.hay = true;
  const ve = (s, d) => s.hay && (s.afuera ? d < 48 : d < 26 && seVe[s.cuarto] > 0); // seVe: que cuartos se ven ahora, de cabildo.js
  return {
    T, pon(k) { momento = k; for (const s of T) s.hay = esta(s, k); },
    cuadro(dt, ojo) { p.actualiza(dt, ojo, ve); o.visible = ve(pela, o.position.distanceTo(ojo)); },
    hablan: () => T.filter(s => !s.mudo).map(s => ({ id: 'k-' + s.id, n: -1, q: s.q, rol: 'cabildo', alto: s.cara.y - s.y, cerca: s.cerca || 1.5, p: V3(s.cara.x, s.y, s.cara.z), b: s, tapa: p => !s.caja.visible || Math.abs(p.y - s.y) > 1.6 || !sinPared(p.x - CABILDO.x, CABILDO.z - p.z, s.u, s.v, s.y) })),
  };
}
const limpia = g => { const n = g.index ? g.toNonIndexed() : g; for (const k in n.attributes) if (!/^(position|normal|uv)$/.test(k)) n.deleteAttribute(k); return n; };
// la vara de justicia: la llevaban los alguaciles. A la guardia le dejaron eso, porque las armas hubo que entregarlas
function hazVara() { const g = [new THREE.CylinderGeometry(.0105, .0125, 1.72, 9).translate(0, .87, 0), new THREE.SphereGeometry(.019, 10, 8).translate(0, 1.735, 0)]; return mergeGeometries(g.map(limpia)); }
// un aro con nueve llaves de las de antes: caño, ojo y paleta
function hazLlaves() {
  const L = [new THREE.TorusGeometry(.046, .0032, 6, 26).translate(0, -.046, 0)];
  for (let i = 0; i < 9; i++) { const l = .085 + .05 * ((i * 7) % 5) / 4, a = (i - 4) * .17, x = Math.sin(a * 1.9) * .030, y = -.046 - Math.cos(a * 1.9) * .046, k = [new THREE.TorusGeometry(.0125, .0026, 5, 14).translate(0, -.013, 0), new THREE.CylinderGeometry(.0030, .0032, l, 6).translate(0, -.026 - l / 2, 0), new THREE.BoxGeometry(.018, .016, .003).translate(.010, -.026 - l + .010, 0), new THREE.BoxGeometry(.008, .006, .0032).translate(.016, -.026 - l + .024, 0)]; for (const g of k) L.push(g.rotateY(.9 * ((i * 5) % 7 - 3) / 3).rotateZ(a * .55).translate(x, y, ((i * 3) % 5 - 2) * .004)); }
  return mergeGeometries(L.map(limpia));
}
// la pluma de ganso: el cañon, apenas curvo, y la barba de un lado mas ancha que del otro. La punta, en el cero
function hazPluma() {
  const P = [], I = [], U = [], n = 14, L = .235, c = t => [.018 * t * t, t * L, 0]; const cal = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map(t => V3(...c(t)))), 12, .0021, 5); const g0 = limpia(cal);
  for (let i = 0; i <= n; i++) { const t = .24 + .76 * i / n, [x, y] = c(t), w = Math.sin(Math.PI * Math.min(1, (t - .24) / .76) ** .62) * .019 + .0006; P.push(x - w, y + w * .8, .0035, x, y, 0, x + w * .55, y + w * .5, .0035); U.push(0, t, .5, t, 1, t); if (i < n) for (const k of [0, 1]) { const a = i * 3 + k; I.push(a, a + 1, a + 4, a, a + 4, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return mergeGeometries([g0, limpia(g)]);
}
