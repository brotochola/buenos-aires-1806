// PROVISORIO: las formas simples de las armas de prueba, una por comportamiento, hasta que esten los modelos de Blender. Cumplen el mismo contrato que un .glb (docs/ARMAS-MODELOS.md): metros, el agarre de la mano
// derecha en el origen, la punta hacia -z, y las piezas que se mueven colgadas de un nodo con su nombre. Asi se prueba el sistema entero, y el dia que una tenga `modelo` en mundo/armas/lista.js, su forma deja de usarse.
import * as THREE from '../lib/three.js';
import { mergeGeometries } from '../lib/three.js';
const P2 = Math.PI / 2, V = (x, y) => new THREE.Vector2(x, y);
// las normales de los puntos que coinciden se promedian si los triangulos miran casi para el mismo lado: lo curvo queda liso y los filos, filos
function alisa(g, tope = .62) {
  const P = g.attributes.position, n = P.count, F = [], M = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); const f = b.cross(c).clone(); for (let k = 0; k < 3; k++) { F.push(f); const q = [0, 1, 2].map(e => Math.round(P.getComponent(i + k, e) * 2e4)).join(); (M.get(q) || M.set(q, []).get(q)).push(f); } }
  for (let i = 0; i < n; i++) { const f = F[i], l = f.length() || 1, q = [0, 1, 2].map(e => Math.round(P.getComponent(i, e) * 2e4)).join(); a.set(0, 0, 0); for (const h of M.get(q)) { const lh = h.length(); if (lh > 1e-12 && h.dot(f) / lh / l > tope) a.add(h); } a.normalize().toArray(N, i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
// el perfil visto de costado, [hacia adelante, arriba], con un grosor: la madera de una caja o la cacha
function perfil(L, ancho, bisel = .006) { const s = new THREE.Shape(); s.moveTo(...L[0]); const c = new THREE.SplineCurve([...L.slice(1), L[0]].map(p => V(...p))); s.splineThru(c.points); const g = new THREE.ExtrudeGeometry(s, { depth: ancho - bisel * 2, bevelEnabled: true, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 3, curveSegments: 40 }); g.rotateY(P2); g.translate(-ancho / 2 + bisel, 0, 0); return alisa(g); }
// un cuerpo redondo a lo largo del cañon: [adelante, radio]
const torno = (L, y = 0, x = 0, lados = 20) => { const g = new THREE.LatheGeometry(L.map(([a, r]) => V(r, a)), lados); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, -g.attributes.position.getY(i), u.getX(i) * .1); } /* la veta va a lo largo */ g.rotateX(-P2); g.translate(x, y, 0); return g; };
const caja = (w, h, l, x, y, a, giro = 0) => { const g = new THREE.BoxGeometry(w, h, l); if (giro) g.rotateX(giro); g.translate(x, y, -a); return g; };
// una hoja: el contorno visto de costado y un grosor que se afina hacia el filo
function hoja(L, grosor) { const s = new THREE.Shape(L.map(p => V(...p))), g = new THREE.ExtrudeGeometry(s, { depth: grosor * .2, bevelEnabled: true, bevelSize: 0, bevelThickness: grosor * .4, bevelSegments: 1, curveSegments: 12 }); g.rotateY(P2); g.translate(-grosor * .1, 0, 0); return g; }
const nodo = (n, x, y, a) => { const o = new THREE.Object3D(); o.name = n; o.position.set(x, y, -a); return o; };

function deFuego(mat, { caño, r0, r1, y, lock, perf, ancho, boca, baq, acampana = 0, guardamonte = .05 }) {
  const G = new THREE.Group(), pon = (geos, m, padre = G) => { const o = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g)) : geos[0], mat(m)); padre.add(o); return o; };
  pon([perfil(perf, ancho)], 'madera');
  const d = caño - lock; pon([torno([[lock - .03, 0], [lock - .03, r0], [lock + d * .25, r0 * .94], [lock + d * .55, r0 * .8], [caño - .05, r1], ...(acampana ? [[caño - .03, r1 * 1.1], [caño, acampana]] : [[caño - .012, r1], [caño - .01, r1 * 1.15], [caño, r1 * 1.15]]), [caño, r1 * .62 + acampana * .25], [caño - .05, r1 * .55], [caño - .05, 0]], y, 0, 28)], 'hierro');
  const aros = [.42, .78].map(k => lock + d * k).filter(a => a < perf.reduce((m, p) => Math.max(m, p[0]), 0) - .02); if (aros.length) pon(aros.map(a => torno([[a - .011, r0 * 1.08], [a - .011, ancho * .56], [a + .011, ancho * .56], [a + .011, r0 * 1.08]], y - .012)), 'bronce');
  const x = ancho / 2; pon([caja(.006, .030, .135, x + .002, y - .014, lock + .01), caja(.016, .010, .034, x + .008, y - .004, lock + .032)], 'hierro'); // la platina y la cazoleta
  const gm = new THREE.TorusGeometry(guardamonte * .5, .0032, 8, 20, Math.PI); gm.rotateY(P2); gm.rotateX(Math.PI); gm.scale(1, .8, 1.25); gm.translate(0, y - .062, -(lock - .065)); pon([gm], 'bronce');
  // la llave: se modela montada, y cae hacia adelante
  const ll = nodo('llave', x + .010, y - .010, lock - .022); G.add(ll); pon([perfil([[-.006, -.004], [.006, -.005], [.004, .010], [-.005, .022], [.002, .031], [.016, .033], [.017, .038], [-.002, .040], [-.014, .050], [-.016, .046], [-.010, .034], [-.014, .020]], .0075, .002), caja(.008, .006, .013, 0, .0395, .012)], 'hierro', ll);
  const ra = nodo('rastrillo', x + .009, y + .003, lock + .050); G.add(ra); pon([perfil([[.003, -.002], [.003, .003], [-.016, .004], [-.021, .012], [-.024, .034], [-.0275, .034], [-.026, .010], [-.030, .002], [-.030, -.002]], .013, .0015)], 'hierro', ra);
  const ga = nodo('gatillo', 0, y - .045, lock - .065); G.add(ga); pon([caja(.005, .026, .006, 0, -.010, 0, -.2)], 'hierro', ga);
  const b0 = lock + .05, ba = nodo('baqueta', 0, y - r0 - .010, b0); G.add(ba); pon([torno([[0, 0], [0, .0036], [baq - .03, .0036], [baq - .03, .0062], [baq, .0062], [baq, 0]])], 'hierro', ba);
  G.add(nodo('boca', 0, y, caño), nodo('cazoleta', x + .010, y + .006, lock + .034), nodo('mano_d', 0, 0, 0), nodo('mano_i', 0, y - .03, boca)); return G;
}
const FORMAS = {
  larga: m => deFuego(m, { caño: 1.02, r0: .0165, r1: .0115, y: .052, lock: .10, ancho: .044, boca: .42, baq: .86, perf: [[-.37, .030], [-.37, -.085], [-.25, -.062], [-.12, -.030], [-.02, -.022], [.05, .008], [.2, .020], [.55, .026], [.80, .030], [.80, .050], [.5, .054], [.10, .058], [.03, .056], [-.05, .030], [-.16, .024], [-.28, .030]] }),
  corta: m => deFuego(m, { caño: .30, r0: .0135, r1: .0100, y: .050, lock: .055, ancho: .036, boca: .1, baq: .22, guardamonte: .044, perf: [[-.075, -.070], [-.050, -.100], [-.022, -.088], [0, -.040], [.035, .002], [.12, .018], [.24, .026], [.245, .046], [.12, .053], [.03, .055], [-.012, .040], [-.045, -.010]] }),
  perdigones: m => deFuego(m, { caño: .68, r0: .0210, r1: .0165, acampana: .030, y: .054, lock: .10, ancho: .052, boca: .34, baq: .50, perf: [[-.35, .030], [-.35, -.088], [-.24, -.064], [-.12, -.032], [-.02, -.024], [.05, .004], [.2, .014], [.46, .022], [.46, .050], [.3, .056], [.10, .062], [.03, .060], [-.05, .032], [-.16, .024], [-.27, .030]] }),
  hojaCorta: m => deFilo(m, [[0, -.014], [.20, -.013], [.27, .006], [.29, .018], [.18, .018], [0, .014]], .005, .11),
  hojaLarga: m => deFilo(m, [[0, -.016], [.35, -.018], [.62, .004], [.74, .034], [.60, .030], [.35, .010], [0, .014]], .006, .12, true),
  asta: m => { const G = new THREE.Group(), q = new THREE.Mesh(torno([[-.95, 0], [-.95, .014], [-.3, .016], [1.05, .0135], [1.05, 0]]), m('madera')), h = new THREE.Mesh(mergeGeometries([torno([[1.0, .0145], [1.02, .0175], [1.12, .012], [1.12, 0]]).toNonIndexed(), hoja([[1.11, -.010], [1.17, -.024], [1.38, 0], [1.17, .024], [1.11, .010]], .008)]), m('hierro')); G.add(q, h, nodo('punta', 0, 0, 1.38), nodo('mano_d', 0, 0, 0), nodo('mano_i', 0, 0, .55)); return G; },
  arrojadiza: m => { const G = new THREE.Group(), q = new THREE.Mesh(perfil([[-.04, -.035], [-.02, -.085], [.016, -.085], [.018, 0], [.016, .20], [-.016, .20], [-.018, .04]], .026, .006), m('madera')), h = new THREE.Mesh(hoja([[-.030, .165], [.030, .172], [.105, .125], [.118, .175], [.105, .232], [.030, .202], [-.030, .205]], .020), m('hierro')); G.add(q, h, nodo('punta', 0, .18, .11), nodo('mano_d', 0, 0, 0)); return G; },
};
function deFilo(m, L, g, mango, guarda) {
  const G = new THREE.Group(), h = new THREE.Mesh(hoja(L.map(([a, b]) => [a + .035, b]), g), m('hierro')), q = new THREE.Mesh(perfil([[-mango * .62, -.016], [-mango * .62, .012], [-.02, .015], [.032, .013], [.032, -.013], [-.02, -.017]], .024, .007), m('madera')); G.add(h, q);
  const B = [caja(.030, .036, .008, 0, 0, .036)]; if (guarda) { const t = new THREE.TorusGeometry(.055, .0035, 8, 24, Math.PI); t.rotateY(P2); t.rotateX(Math.PI); t.scale(1, .75, .95); t.translate(0, -.016, .018); B.push(t.toNonIndexed()); B[0] = B[0].toNonIndexed(); G.add(new THREE.Mesh(mergeGeometries(B), m('bronce'))); } else G.add(new THREE.Mesh(B[0], m('bronce')));
  G.add(nodo('punta', 0, L.reduce((a, p) => p[0] > a[0] ? p : a)[1], L.reduce((a, p) => Math.max(a, p[0]), 0) + .035), nodo('mano_d', 0, 0, 0)); return G;
}
export const forma = (n, mat) => (FORMAS[n] || FORMAS.hojaCorta)(mat);
