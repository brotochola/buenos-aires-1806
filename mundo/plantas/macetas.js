// Macetas para poner cualquier flor en cualquier lado: balcones, puertas, patios, la pulperia.
// Una maceta y una flor son dos cosas aparte: se elige una de cada una y cabe() dice a que altura y de que tamaño va la flor para que llene la boca.
// Todas nacen en el piso (y = 0), en metros. Las usan mundo/plantas/plantas.js y la pagina de prototipos.
// Los recipientes son los de una casa de entonces: barro cocido, medio tonel, tinaja y cajon. Que se usaran de maceta es una suposicion
import * as THREE from '../../src/lib/three.js';
import { mergeGeometries } from '../../src/lib/three.js';
const TAU = Math.PI * 2, TIERRA = [.045, .032, .022];
// color y ext (cuanto se mueve con el viento: nada; cuanta luz le llega) en cada punto, como piden los materiales de las plantas
export const pinta = (g, col, luz = .85) => { const n = g.attributes.position.count, C = new Float32Array(n * 3), E = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const c = typeof col === 'function' ? col(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) : col; C.set(c, i * 3); E[i * 2] = .1; E[i * 2 + 1] = luz; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('ext', new THREE.BufferAttribute(E, 2)); return g; };
export const torno = (P, n, col) => pinta(new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), n), col);

// barro cocido: el borde mas claro, y al pie las sales blancas que deja el agua
const barro = (r, h) => mergeGeometries([torno([[0, 0], [r * .68, 0], [r * .92, h * .76], [r * 1.08, h * .77], [r * 1.1, h], [r * .96, h], [r * .92, h * .84]], 16, (x, y) => { const s = .5 + .5 * Math.sin(x * 90 + y * 60); return y < h * .12 ? [.36, .24, .17] : [.36 + s * .05, .145 + s * .03, .072 + s * .02]; }), torno([[r * .95, h * .85], [0, h * .88]], 12, TIERRA)]);
// medio tonel: duelas y dos aros de hierro
const tina = () => { const R = 14, L = []; for (let i = 0; i < R; i++) { const a = i / R * TAU, g = new THREE.CylinderGeometry(.27, .235, .40, 1, 1, true, 0, TAU / R * .97), t = .8 + .4 * ((i * .618) % 1); g.translate(0, .20, 0); g.rotateY(a); L.push(pinta(g, [.15 * t, .10 * t, .062 * t])); } for (const y of [.09, .31]) { const r = .238 + y * .0875; L.push(torno([[r, y - .018], [r + .008, y - .018], [r + .009, y + .018], [r, y + .018]], 16, [.05, .042, .038])); } L.push(torno([[.262, .35], [0, .37]], 12, TIERRA)); return mergeGeometries(L); };
// tinaja panzona, de las del agua, que rajada terminaba con una planta. Lleva las marcas de los dedos del alfarero
const tinaja = () => mergeGeometries([torno([[0, 0], [.115, 0], [.135, .02], [.205, .13], [.245, .27], [.235, .40], [.185, .50], [.165, .535], [.195, .56], [.200, .585], [.170, .585], [.155, .55]], 20, (x, y, z) => { const s = .5 + .5 * Math.sin(y * 95 + Math.atan2(z, x) * 2), m = .5 + .5 * Math.sin(x * 23 + z * 17 + y * 9); return y < .05 ? [.30, .20, .145] : [.31 + s * .04 + m * .05, .135 + s * .02 + m * .03, .075 + s * .012 + m * .02]; }), torno([[.168, .53], [0, .545]], 12, TIERRA)]);
// cajon de tablas, para el borde de un balcon o de una ventana
const cajon = () => { const L = [], tabla = (w, h, d, x, y, z, t) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); L.push(pinta(g, [.165 * t, .118 * t, .078 * t])); }; for (const s of [-1, 1]) for (const [k, y] of [.055, .155].entries()) { tabla(.70, .094, .018, 0, y, s * .115, .85 + .2 * ((k * 3 + s + 2) * .37 % 1)); tabla(.018, .094, .212, s * .341, y, 0, .8 + .2 * k); } tabla(.70, .016, .23, 0, .008, 0, .7); const t = new THREE.BoxGeometry(.664, .01, .212); t.translate(0, .172, 0); L.push(pinta(t, TIERRA)); return mergeGeometries(L); };

// tierra: a que altura esta. boca: hasta donde puede abrirse la planta al salir, en metros del centro. radio: contra que se choca. fila: en un cajon entran varias, a esta distancia del medio
export const MACETAS = {
  chica: { nombre: 'Maceta de barro', hace: () => barro(.15, .25), tierra: .215, boca: .30, radio: .16 }, grande: { nombre: 'Maceta grande', hace: () => barro(.21, .34), tierra: .29, boca: .40, radio: .22 },
  tina: { nombre: 'Medio tonel', hace: tina, tierra: .36, boca: .48, radio: .27 }, tinaja: { nombre: 'Tinaja', hace: tinaja, tierra: .54, boca: .42, radio: .24 }, cajon: { nombre: 'Cajón', hace: cajon, tierra: .175, boca: .17, radio: .3, fila: [-.22, 0, .22] } };
// las flores, sin maceta. radio y alto: cuanto miden al tamaño en que vienen. minimo y maximo: cuanto se pueden achicar o agrandar sin que parezcan otra planta
export const FLORES = { clavel: { radio: .30, minimo: .75, maximo: 1.25 }, rosa: { radio: .46, minimo: .55, maximo: .95 }, calendula: { radio: .17, minimo: .8, maximo: 1.25 }, salvia: { radio: .26, minimo: .55, maximo: 1.1 } };
const geos = {}; export const geoMaceta = m => geos[m] ??= MACETAS[m].hace();
// donde va la flor adentro de la maceta: una lista de [x, y, z, tamaño]
export function cabe(flor, maceta) { const m = MACETAS[maceta], f = FLORES[flor], e = Math.min(f.maximo, Math.max(f.minimo, m.boca / f.radio)); return (m.fila ?? [0]).map(x => [x, m.tierra, 0, e]); }
