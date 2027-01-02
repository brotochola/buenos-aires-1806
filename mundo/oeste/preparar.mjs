// Pasa el mapa (mundo/mapa/mapa.json) a lo que lee el juego:
//   mundo/oeste/trazos.js   caminos, calles, arroyos, lagunas, barranca y costa. Lo necesita el relieve desde el arranque, en los dos hilos
//   mundo/oeste/datos.json  parcelas, casas, pozos, corrales, arboles y lugares. Se baja una vez
// Uso: node mundo/oeste/preparar.mjs [ruta de mapa.json]
import fs from 'fs'; import { fileURLToPath } from 'url';
const aca = fileURLToPath(new URL('.', import.meta.url)), ruta = process.argv[2] || aca + '../mapa/mapa.json', m = JSON.parse(fs.readFileSync(ruta, 'utf8'));
const r1 = v => Math.round(v * 10) / 10, pts = p => p.flatMap(q => [Math.round(q[0]), Math.round(q[1])]);
// lo que ya esta hecho en plaza.glb no se repite
const HECHO = { x: 470, z: -540 }, hecho = ([x, z]) => Math.abs(x) < HECHO.x && z > HECHO.z;
// saca los puntos que estan casi sobre la recta de sus vecinos
function afina(p, e) {
  if (p.length < 3) return p; const [ax, az] = p[0], [bx, bz] = p.at(-1), l = Math.hypot(bx - ax, bz - az) || 1; let k = 0, d = 0;
  for (let i = 1; i < p.length - 1; i++) { const q = Math.abs((p[i][0] - ax) * (bz - az) - (p[i][1] - az) * (bx - ax)) / l; if (q > d) { d = q; k = i; } }
  return d <= e ? [p[0], p.at(-1)] : [...afina(p.slice(0, k + 1), e).slice(0, -1), ...afina(p.slice(k), e)];
}
const ZANJON = new Set(['tercero-medio', 'tercero-sur', 'sur-a', 'sur-b', 'sur-independencia', 'tercero-constitucion']);
const T = {
  CAMINOS: m.caminos.map(c => ({ id: c.id, a: c.ancho, p: pts(c.p) })),
  CALLES: m.calles.filter(c => c.t === 'calle').map(c => pts(c.p)),
  HUELLAS: [...m.sendas, ...m.huellas].map(p => pts(afina(p, 2))),
  ARROYOS: m.arroyos.map(a => ({ id: a.id, a: a.ancho, z: ZANJON.has(a.id) ? 1 : 0, p: pts(a.p) })),
  LAGUNAS: m.lagunas.map(l => l.p), RIACHUELO: pts(afina(m.riachuelo, 6)), BARRANCA: pts(afina(m.barranca, 2)), COSTA: pts(afina(m.costa, 2)),
  PASOS: m.cruces.map(c => [r1(c.p[0]), r1(c.p[1]), c.g, c.largo, c.ancho || 1, c.t === 'vado' ? 0 : 1]), LLANOS: [...m.lugares.filter(l => l.t === 'pulperia' && l.m[0] < 20).map(l => [...l.p, 14, 40]), ...m.abiertos.filter(a => a.id === 'plaza-flores').map(a => [(a.p[0][0] + a.p[2][0]) / 2 - 30, (a.p[0][1] + a.p[2][1]) / 2, 115, 230])], PUENTES: m.puentes.map(c => [r1(c.p[0]), r1(c.p[1]), c.g, c.largo]),
};
fs.writeFileSync(aca + 'trazos.js', '// Hecho por preparar.mjs a partir del mapa: no editar a mano. Cada trazo es una lista x, z, x, z... en metros\n' + Object.entries(T).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n') + '\n');
const Z = ['quinta', 'huerta', 'chacra'], C = ['durazneros', 'frutales', 'trigo', 'pasto', 'huerta', 'alfalfa', 'rastrojo'], K = ['ninguno', 'membrillo', 'tuna', 'pita', 'tapia', 'zanja'], A = ['ombu', 'higuera', 'sauce', 'naranjo', 'tala', 'ceibo'], F = 'NSEO';
const D = {
  zonas: Z, cultivos: C, cercos: K, especies: A,
  parcelas: m.parcelas.map(p => [Z.indexOf(p.zona), C.indexOf(p.cultivo), K.indexOf(p.cerco), ...pts(p.p)]),
  // las del plano llevan tres datos mas: si es un ala de una casa mas grande, el centro de la primera; por que punta se pega, y 4 si la casa esta sobre la calle
  casas: m.casas.filter(c => !hecho(c.de || c.p)).map(c => [c.t === 'casa' ? 0 : c.t === 'rancho' ? 1 : 2, ...c.p.map(r1), ...c.m.map(r1), Math.round(c.g || 0), c.fr ? F.indexOf(c.fr) : -1, ...(c.calcada ? [...(c.de || c.p).map(r1), c.calle ? 4 : c.junta || 0] : [])]),
  pozos: m.pozos.filter(c => !hecho(c.p)).map(c => [c.t === 'pozo' ? 0 : 1, ...c.p.map(r1)]),
  corrales: m.corrales.map(c => [...c.p.map(Math.round), Math.round(c.r)]), arboles: m.arboles.map(a => [A.indexOf(a.t), ...a.p.map(Math.round)]),
  abiertos: m.abiertos.map(a => ({ id: a.id, n: a.n, t: a.t, p: pts(a.p) })), lugares: m.lugares.filter(l => !hecho(l.p)).map(l => ({ id: l.id, n: l.n, t: l.t, p: l.p.map(r1), m: l.m, g: l.g || 0, ...(l.hacia ? { fr: F.indexOf(l.hacia) } : {}), ...(l.patio ? { patio: 1 } : {}) })),
  manzanas: m.manzanas.map(pts),
};
fs.writeFileSync(aca + 'datos.json', JSON.stringify(D)); for (const f of ['trazos.js', 'datos.json']) console.log(f, (fs.statSync(aca + f).size / 1024).toFixed(0) + ' KB');
