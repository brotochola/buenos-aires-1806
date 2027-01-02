// Los nombres que aparecen en la pantalla al llegar a un lugar, y cuanto ocupa cada edificio: sale de mapa.json y queda en nombres.js, que es lo que lee el juego.  Uso: npm run mapa
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const aca = f => fileURLToPath(new URL(f, import.meta.url)), D = JSON.parse(fs.readFileSync(aca('mapa.json'), 'utf8')), r1 = v => Math.round(v * 10) / 10;
const caja = ([x, z], [mx, mz], g = 0) => { const s = Math.sin(g * Math.PI / 180), c = Math.cos(g * Math.PI / 180); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => { const u = a * mx / 2, v = b * mz / 2; return [x + u * c - v * s, z + u * s + v * c]; }); }; // el giro va como en el dibujo: mirando desde arriba, a favor del reloj
const area = P => Math.abs(P.reduce((t, [a, b], i) => { const [c, d] = P[(i + 1) % P.length]; return t + a * d - c * b; }, 0)) / 2;
// los de una sola palabra comun no dicen nada al llegar
const L = [...D.lugares.map(l => [l.n, l.poli || caja(l.p, l.m, l.g)]), ...D.abiertos.filter(a => a.n && a.n !== 'Campo abierto').map(a => [a.n, a.p])].sort((a, b) => area(a[1]) - area(b[1]));
// los caminos, por tramos. Adentro de la ciudad son una calle mas
const C = D.caminos.map(c => [c.n, c.p.filter(([x, z]) => Math.abs(x) > 900 || z < -1300)]).filter(c => c[1].length > 1);
const desde = L => L.reduce((o, q) => (o.push(o.at(-1) + q[1].length), o), [0]), puntos = L => L.flatMap(q => q[1].flat().map(r1));
fs.writeFileSync(aca('nombres.js'), `// Hecho por nombres.mjs: no editar a mano.
// Los lugares van del mas chico al mas grande, y despues los caminos. Las puntas del lugar i van de DESDE[i] a DESDE[i + 1], de a pares [x, z]
export const NOMBRES = ${JSON.stringify([...L, ...C].map(q => q[0]))};
export const LUGARES = ${L.length};
export const DESDE = new Uint16Array(${JSON.stringify(desde([...L, ...C]))});
export const PUNTAS = new Float32Array(${JSON.stringify(puntos([...L, ...C]))});
// por el id que tienen en el mapa: [x, z, medio largo en x, medio en z, giro en radianes]
export const EDIFICIOS = ${JSON.stringify(Object.fromEntries(D.lugares.map(l => [l.id, [...l.p, l.m[0] / 2, l.m[1] / 2, r1((l.g || 0) * 10 * Math.PI / 180) / 10]]))).replace(/\],"/g, '],\n  "')};
`);
console.log(`${L.length} lugares y ${C.length} caminos`);
