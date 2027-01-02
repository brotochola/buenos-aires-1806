// El tramo de cerco de tuna, de tres metros, en sus tres tamaños. Es siempre la misma planta: las mismas pencas, en el mismo lugar y del mismo color. Lo unico que cambia es cuantos triangulos lleva cada penca.
// Hasta el 2/1/2027 la de lejos era otra: 61 pencas contra 231, y 27 cm mas baja. A los 19 metros se veia cambiar de forma (devlog, capitulo 100).
// Lo usan el taller entero (taller.js), tunas.mjs, que rehace solo esto, y la pagina prototipos/cercos.html
import * as THREE from '../../../src/lib/three.js';
import { mergeGeometries } from '../../../src/lib/three.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0);

// Una penca es un huevo aplastado. De radio uno: despues se estira a su medida.
// de cerca, 42 triangulos
const entera = () => { const g = new THREE.SphereGeometry(1, 7, 4); g.deleteAttribute('uv'); return g; };
// Las simples son dos tapas pegadas por el borde. lados: cuantos tiene el contorno. panza: con un punto en el medio de cada tapa, que le da el grueso; sin el, es una lamina.
// ancho: una figura de pocos lados tapa menos que el ovalo, y una lamina de canto no tapa nada. Con esto, mirada desde todos lados, tapa lo mismo.
// canto: cuanto se dobla la luz hacia el borde. Con 3 es como mas se parece a la entera; la lamina lleva menos, porque de atras la curva le queda al reves
export function lenteja(lados, { panza = true, ancho = 1, canto = 3 } = {}) {
  const p = [], n = [], ix = []; for (const s of panza ? [1, -1] : [1]) { const o = p.length / 3; if (panza) { p.push(0, 0, s); n.push(0, 0, s); } for (let i = 0; i < lados; i++) { const a = (i / lados + .25) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); p.push(x * ancho, y * ancho, 0); n.push(x * canto, y * canto, s); }
    if (panza) for (let i = 0; i < lados; i++) { const a = o + 1 + i, b = o + 1 + (i + 1) % lados; ix.push(o, ...(s > 0 ? [a, b] : [b, a])); } else for (let i = 1; i < lados - 1; i++) ix.push(o, o + i, o + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
}
export const PENCAS = { cerca: entera, medio: () => lenteja(6, { ancho: 1.05 }), lejos: () => lenteja(6, { panza: false, ancho: 1.05, canto: 1.5 }) };

export function tuna(penca1) {
  let sem = 500; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, P = [];
  const penca = (o, d, e, n) => { const g = penca1(), v = az(), c = [.115 + v * .06, .165 + v * .06, .062 + v * .03]; g.translate(0, .95, 0);
    g.applyMatrix4(new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromUnitVectors(Y, d).multiply(new THREE.Quaternion().setFromAxisAngle(Y, az() * 6.28)), V(e * .66, e, e * .15)));
    const q = g.attributes.position.count, C = new Float32Array(q * 3), E = new Float32Array(q * 2); for (let i = 0; i < q; i++) { const y = g.attributes.position.getY(i); C.set(c, i * 3); E[i * 2] = y; E[i * 2 + 1] = .45 + .55 * Math.min(1, y / 1.3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('ext', new THREE.BufferAttribute(E, 2)); P.push(g); // ext: alto sobre el piso, y cuanta luz del cielo le llega
    if (n) for (let i = 0, k = 1 + (az() < .8) + (az() < .3); i < k; i++) { const f = V((az() - .5) * 1.8, .7 + az() * .6, (az() - .5) * 1.8).normalize().lerp(d, .3).normalize(); penca(o.clone().addScaledVector(d, e * (1.5 + az() * .3)), f, e * (.80 + az() * .2), n - 1); } };
  for (let i = 0; i < 12; i++) penca(V(-1.5 + (i + az()) / 12 * 3, -.05, (az() - .5) * .9), V((az() - .5) * .9, 1, (az() - .5) * .9).normalize(), .24 + az() * .07, 3);
  const g = mergeGeometries(P); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; // todas las mallas del campo llevan uv, aunque la tuna no tiene dibujo
}
