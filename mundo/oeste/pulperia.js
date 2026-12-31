// Las pulperias de campo por adentro. Las paredes, el mostrador y la mesa vienen en el modelo (mundo/oeste/taller/construye.js); aca estan los muebles sueltos,
// contra que se choca y donde se para la gente. Medidas en metros desde el centro: x a lo largo, z hacia la galeria. Lo usan los dos hilos: nada de three.js arriba.
import { SITIO } from '../../src/rutas.js';
export const PISO = .14;
export const CAJAS = [ // [x0, x1, y0, y1, z0, z1]
  [-6, 6, -.6, PISO, -3.2, 6.3], [-6, -1.6, 0, 4.2, 2.76, 3.2], [-.4, 6, 0, 4.2, 2.76, 3.2], [-1.6, -.4, 2.35, 4.2, 2.76, 3.2], [-6, 6, 0, 4.2, -3.2, -2.76], [-6, -5.56, 0, 4.2, -2.76, 2.76], [5.56, 6, 0, 4.2, -2.76, 2.76], [-6, 6, 3.65, 3.8, -3, 3],
  ...[-5.6, -1.9, 1.9, 5.6].map(x => [x - .3, x + .3, 0, 2.5, 5.55, 6.1]), [-5.3, -2.2, 0, .62, 5.7, 6], [2.2, 5.3, 0, .62, 5.7, 6], [-1.8, -1.52, 0, 2.3, 1.5, 2.76], // la galeria y la hoja abierta
  [1.3, 1.5, 0, 3.7, -2.76, 2.76], [-4.3, 1.3, 0, 1.1, -1.1, -.45], [-4.75, -3.15, 0, .9, 1.05, 1.85], [.86, 1.2, 0, .6, .85, 2.55], [-4.6, 1.3, 0, 2.2, -2.76, -2.2], [-5.56, -4.75, 0, 1.0, -.75, .85],
  [-4.62, -4.1, 0, 1.4, .42, .96], [-3.76, -3.24, 0, 1.4, 1.98, 2.52], [.72, 1.32, 0, 1.4, 1.35, 2.05] ]; // los dos de los naipes y el de la guitarra (parroquianos.js)
// quienes estan: [z, x, giro, tipo]. El pulpero detras del mostrador, dos acodados de este lado y uno que escucha la guitarra. Los sentados (naipes y guitarra) estan en parroquianos.js
export const GENTE = [[-1.45, -1.6, 0, 'hombre'], [.02, -3.5, 2.7, 'paisano'], [.05, .1, 3.5, 'negro'], [.62, -.45, 1.1, 'paisano']];
export const adentroDe = (c, x, z) => { const s = Math.sin(c.g), k = Math.cos(c.g), a = x - c.x, b = z - c.z, u = (a * k - b * s) / (c.l / 13), v = (a * s + b * k) / (c.f / 9), f = (d, m) => Math.max(0, Math.min(1, d / m)); return f(5.56 - Math.abs(u), .5) * f(3.0 - v, .8) * f(v + 2.8, .4); };
export const enPiso = (c, x, z) => { const s = Math.sin(c.g), k = Math.cos(c.g), a = x - c.x, b = z - c.z, u = (a * k - b * s) / (c.l / 13), v = (a * s + b * k) / (c.f / 9); return Math.abs(u) < 6 && v > -3.2 && v < 6.3; };

// lo suelto: [modelo de mundo/pulperia/cosas.glb, x, y, z, giro, tamaño]
const COSAS = [['wine_barrel_01', -5.12, 0, -.35, .4, 1], ['wine_barrel_01', -5.1, 0, .42, 2.1, 1], ['wine_barrel_01', .82, 0, .1, 1.2, .92], ['wooden_crate_01', -5.1, 0, 2.35, 1.6, 1], ['wooden_bucket_02', .8, 0, 2.62, 0, .8], ['wooden_bucket_01', -5.2, .87, .4, .6, .8], ['wooden_broom', -5.45, 0, 1.45, 1.57, 1],
  ['wooden_stool_01', -4.4, 0, .72, .3, 1], ['wooden_stool_01', -3.5, 0, .68, 1.1, 1], ['wooden_stool_01', -4.35, 0, 2.18, 2.2, 1], ['wooden_stool_01', -3.45, 0, 2.2, .7, 1],
  ['wooden_candlestick', -3.95, .76, 1.45, 0, 1], ['wooden_bowl_02', -4.3, .76, 1.3, 0, 1], ['carved_wooden_plate', -3.6, .76, 1.6, .4, 1], ['wooden_lantern_01', 1.0, .965, -.78, .5, .8], ['wooden_cutting_board', -1.1, .965, -.8, .2, 1], ['wicker_basket_01', -3.7, .965, -.8, .2, 1], ['wicker_basket_02', -.35, .965, -.85, 1.4, 1], ['wooden_bowl_02', -2.55, .965, -.62, 0, 1], ['wooden_bowl_02', .12, .965, -.62, 1, 1], ['treasure_chest', .6, 0, -2.3, 0, .9]];
const ESTANTES = [-3.75, -2.32, -.89, .54]; export const VELAS = [[1.0, 1.32, -.78], [-3.95, 1.1, 1.45]];

export async function ponerInterior({ THREE, GLTFLoader, materiaCosa, grupo, suelo }) {
  const [J, glb] = await Promise.all([fetch(SITIO + 'mundo/pulperia/pulperia.json').then(r => r.json()), new GLTFLoader().loadAsync(SITIO + 'mundo/pulperia/cosas.glb')]), M4 = THREE.Matrix4, G = new THREE.Group(); G.visible = false; grupo.add(G);
  // lo que hay en los estantes se copia de la pulperia de la esquina, estante por estante
  const e0 = new M4().makeRotationX(-Math.PI / 2), e1 = new M4().makeRotationX(Math.PI / 2), T = J.cosas.map(([n, m, t]) => ({ n, m: new M4().fromArray(m).premultiply(e0).multiply(e1), t })), L = [], est = T.filter(c => c.n === 'wooden_bookshelf_worn'), v = new THREE.Vector3();
  est.forEach((s, i) => { const inv = s.m.clone().invert(), pie = new M4().makeTranslation(ESTANTES[i], PISO, -2.45); for (const c of T) { const m = inv.clone().multiply(c.m); v.setFromMatrixPosition(m); if (c !== s && (Math.abs(v.x) > .72 || Math.abs(v.z) > .32 || v.y > 2.3 || v.y < .05)) continue; L.push([c.n, new M4().makeTranslation(v.x, v.y, v.z).multiply(new M4().extractRotation(m).scale(new THREE.Vector3().setFromMatrixScale(m))), pie, c.t]); } });
  for (const [n, x, y, z, g, e] of COSAS) L.push([n, new M4().makeRotationY(g).scale(v.setScalar(e)), new M4().makeTranslation(x, PISO + y, z), [1, 1, 1]]);
  const P = {}; for (const l of L) (P[l[0]] ??= []).push(l); const I = [], c3 = new THREE.Color(); glb.scene.updateMatrixWorld(true);
  glb.scene.traverse(o => { if (!o.isMesh) return; const n = (/^pz__/.test(o.name) ? o.name : o.parent.name).slice(4), Q = P[n] || P[n.replace(/_\d+$/, '')]; if (!Q) return; const mt = materiaCosa(o.material, { mugre: .15 }); if (/glass/.test(o.material.name)) { mt.transparent = true; mt.opacity = .18; mt.depthWrite = false; }
    const q = new THREE.InstancedMesh(o.geometry, mt, Q.length); Q.forEach((l, i) => q.setColorAt(i, c3.setRGB(l[3][0] * .50, l[3][1] * .38, l[3][2] * .27))); q.castShadow = !mt.transparent; q.receiveShadow = true; q.frustumCulled = false; G.add(q); I.push([q, Q, o.matrixWorld]); });
  let puesta = null; const m = new M4(), b = new M4();
  return c => { G.visible = !!c; if (!c || c === puesta) return; puesta = c; b.makeRotationY(c.g).setPosition(c.x, suelo(c.x, c.z), c.z); for (const [q, Q, w] of I) { Q.forEach((l, i) => { v.setFromMatrixPosition(l[2]); q.setMatrixAt(i, m.copy(b).multiply(new M4().makeTranslation(v.x * c.l / 13, v.y, v.z * c.f / 9)).multiply(l[1]).multiply(w)); }); q.instanceMatrix.needsUpdate = true; } };
}
