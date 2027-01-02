// Convierte los padrones y los supuestos en puntos del mapa. Lo usa armar.mjs.
import { FILA, COL, EXTRANJEROS } from './padrones.js';
import { DE_1778 } from './de1778.js';
import { CON_NOMBRE, PULPERIAS } from './supuestos.js';
const VEREDA = { n: 'norte', s: 'sur', e: 'este', o: 'oeste', ne: 'nordeste', no: 'noroeste', se: 'sudeste', so: 'sudoeste' };
const mayus = s => s[0].toUpperCase() + s.slice(1), r = Math.round;
// Cajas [x0, x1, z0, z1] donde no puede haber negocios: iglesias, edificios del rey y atrios. No cuentan la Recova, los altos y los cafés, que son negocios
export const estorbos = mapa => [...mapa.lugares.filter(l => l.m && !['recova', 'altos-escalada', 'marco', 'tres-reyes', 'pulperia-plaza'].includes(l.id)).map(l => [l.p[0] - l.m[0] / 2, l.p[0] + l.m[0] / 2, l.p[1] - l.m[1] / 2, l.p[1] + l.m[1] / 2]), ...mapa.abiertos.filter(a => /^Atrio/.test(a.n)).map(a => { const x = a.p.map(q => q[0]), z = a.p.map(q => q[1]); return [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]; })];
const tapado = (est, [x, z]) => est.some(c => x > c[0] - 4 && x < c[1] + 4 && z > c[2] - 4 && z < c[3] + 4);
// Si el punto cae en un estorbo, lo corre por la misma vereda hasta el primer lugar libre de la cuadra
function correr(est, otros, p, enX) {
  if (!tapado(est, p)) return p;
  for (let d = 6; d <= 110; d += 6) for (const s of [d, -d]) { const q = enX ? [p[0] + s, p[1]] : [p[0], p[1] + s]; if (!tapado(est, q) && !otros.some(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 8) && otros.cuadra(p, q)) return q; }
  return p;
}
function vecindad(cajas, puntos) { puntos.cuadra = (p, q) => { const m = cajas.reduce((a, c) => lejos(c, ...p) < lejos(a, ...p) ? c : a); return lejos(m, ...q) <= lejos(m, ...p) + .1; }; return puntos; }
export function extranjeros(cajas, est, plazaMonserrat) {
  const oz = Math.min(...plazaMonserrat.map(a => a[1]));
  const filas = EXTRANJEROS.trim().split('\n').map(l => l.split('|'));
  for (const f of filas) if (f.length !== 7) throw Error('renglón mal armado: ' + f.join('|'));
  const porLado = new Map(), sueltos = new Map();
  for (const f of filas) { // los que no dicen vereda se reparten por las cuatro
    f.lado = f[1]; if (!f.lado && f[0] !== 'P.recova') { const k = sueltos.get(f[0]) || 0; sueltos.set(f[0], k + 1); f.lado = f[0].endsWith('.r') ? 'o' : 'esno'[k % 4]; }
    const k = f[0] + f.lado; if (!porLado.has(k)) porLado.set(k, []); porLado.get(k).push(f);
  }
  const puestos = vecindad(cajas, []);
  return filas.map((f, i) => {
    const [m, l, n, o, a, c, d] = f; let p;
    const g = porLado.get(m + f.lado), k = (g.indexOf(f) + 1) / (g.length + 1);
    if (m === 'P.recova') p = [r(-60 + 120 * k), -6];
    else {
      const [fi, co] = m.split('.'), [x0, x1] = FILA[fi], [z0, z1] = co === 'm' ? [oz - 52, oz] : COL[co], t = 14, L = f.lado;
      const x = x0 + t + (x1 - x0 - 2 * t) * k, z = z0 + t + (z1 - z0 - 2 * t) * k, e = 4, j = (g.indexOf(f)) * 11;
      p = L === 'n' ? [x1 - e, z] : L === 's' ? [x0 + e, z] : L === 'e' ? [x, z1 - e] : L === 'o' ? [x, z0 + e] : [L[0] === 'n' ? x1 - e : x0 + e, L[1] === 'e' ? z1 - e - j : z0 + e + j];
      p = correr(est, puestos, p.map(r), L === 'e' || L === 'o'); puestos.push(p);
    }
    const sabida = m === 'P.recova' ? 'Recova. El cuarto no se sabe' : l.length === 2 ? `Esquina ${VEREDA[l]} de la manzana` : l ? `Vereda de la manzana que mira al ${VEREDA[l]}. La puerta exacta no se sabe` : 'La manzana sale del padrón. En qué vereda estaba, lo elegimos nosotros';
    return { id: 'e' + i, n: n ? `${n}, ${o}` : mayus(o), t: 'comercio', r: mayus(o), p, prec: sabida + (c === 'd' ? '' : '. El número de manzana o la cuadra es una deducción'), a, mira: m === 'P.recova' ? undefined : f.lado, vs: l ? undefined : 1, c: c === 'd' ? 'dato' : c === 's' ? 'supuesto' : 'cerca', q: n, d: d.replace(/([^.])$/, '$1.'), f: ['p12'] };
  });
}
const lejos = (c, x, z) => Math.hypot(Math.max(c[0] - x, 0, x - c[1]), Math.max(c[2] - z, 0, z - c[3]));
// El punto se arrima a la vereda más cercana de la manzana más cercana. Si no hay manzana a 60 m, queda donde está
function arrimar(cajas, [x, z]) {
  const m = cajas.reduce((a, c) => lejos(c, x, z) < lejos(a, x, z) ? c : a); if (lejos(m, x, z) > 60) return [x, z];
  x = Math.min(m[1] - 4, Math.max(m[0] + 4, x)); z = Math.min(m[3] - 4, Math.max(m[2] + 4, z));
  const b = [m[1] - x, x - m[0], m[3] - z, z - m[2]], k = b.indexOf(Math.min(...b));
  return k === 0 ? [m[1] - 4, z] : k === 1 ? [m[0] + 4, z] : k === 2 ? [x, m[3] - 4] : [x, m[2] + 4];
}
export function supuestos(cajas, est, otros) {
  const puestos = vecindad(cajas, otros.map(s => s.p));
  const despejar = p => { const m = cajas.reduce((a, c) => lejos(c, ...p) < lejos(a, ...p) ? c : a), q = correr(est, puestos, p, Math.min(Math.abs(p[1] - m[2]), Math.abs(m[3] - p[1])) < 6); puestos.push(q); return q; };
  const l = CON_NOMBRE.map(([n, ru, p, a, cr, d, f], i) => ({ id: 's' + i, n, t: 'comercio', r: ru, p: despejar(arrimar(cajas, p).map(r)), prec: 'Lugar elegido por nosotros', cr, a, c: 'supuesto', d, f: [f] }));
  for (const [q, cant, [x0, x1, z0, z1]] of PULPERIAS) {
    const suyas = cajas.filter(c => c[0] >= x0 && c[1] <= x1 && c[2] >= z0 && c[3] <= z1); if (suyas.length * 4 < cant) throw Error('no entran las pulperías del cuartel ' + q);
    for (let i = 0; i < cant; i++) { // de a una esquina por manzana, girando
      const k = i % suyas.length, c = suyas[k]; let p;
const libre = () => !tapado(est, p) && ![...otros, ...l].some(s => Math.hypot(s.p[0] - p[0], s.p[1] - p[1]) < 15);
      for (let g = 0; g < 4; g++) { const h = (k * 3 + Math.floor(i / suyas.length) + g) % 4; p = [h & 1 ? c[1] - 4 : c[0] + 4, h & 2 ? c[3] - 4 : c[2] + 4].map(r); if (libre()) break; } // esquina libre
      if (!libre()) p = [r((c[0] + c[1]) / 2), r(c[2] + 4)]; // si no queda ninguna, a mitad de cuadra
      l.push({ id: `u${q}-${i}`, n: 'Pulpería', t: 'comercio', r: 'Pulpería', p, prec: 'Lugar elegido por nosotros', cr: `El padrón cuenta ${cant} pulperos en el cuartel ${q}, sin decir dónde. Casi todas las pulperías estaban en una esquina: se repartieron en las del cuartel, mientras hubo lugar`, a: '1806 o 1807', c: 'supuesto', d: 'No sabemos de quién era.', f: ['carrera', 'anatomia'], anon: 1 });
    }
  }
  return l;
}
// cajas: [x0, x1, z0, z1] de cada manzana. El punto se arrima a la vereda de la manzana más cercana
export function vecinos1778(cajas) {
  const usados = [];
  return DE_1778.map(([q, o, [x, z]], i) => {
    let b = 45, m = null; for (const c of cajas) { const d = Math.hypot(Math.max(c[0] - x, 0, x - c[1]), Math.max(c[2] - z, 0, z - c[3])); if (d < b) { b = d; m = c; } }
    if (m) { x = Math.min(m[1] - 4, Math.max(m[0] + 4, x)); z = Math.min(m[3] - 4, Math.max(m[2] + 4, z)); const enX = Math.min(x - m[0], m[1] - x) < 8; for (let k = 0; k < 10 && usados.some(u => Math.hypot(u[0] - x, u[1] - z) < 9); k++) { if (enX) z = z - 9 < m[2] + 4 ? m[3] - 4 : z - 9; else x = x - 9 < m[0] + 4 ? m[1] - 4 : x - 9; } }
    usados.push([x, z]);
    const dud = q.endsWith('?'), n = q.replace('?', '');
    return { id: 'v' + i, n: n ? `${n}${dud ? ' (?)' : ''}, ${o}` : mayus(o), t: 'vecino', r: mayus(o), p: [r(x), r(z)], prec: 'Cuadra estimada por el orden en que lo anota el padrón. Puede errarle por una cuadra', a: '1778', c: 'supuesto', q: n, d: (dud ? 'El nombre es de lectura dudosa. ' : n ? '' : 'El nombre no se pudo leer. ') + 'Es de 28 años antes: no sabemos si seguía en 1806.', f: ['p11'] };
  });
}
