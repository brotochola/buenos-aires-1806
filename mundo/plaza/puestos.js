// Que se vende en el suelo del mercado y donde esta cada cosa, pieza por pieza: lo leen igual el hilo de dibujo (mercaderia.js) y el de la fisica (patadas.js), asi no hay que mandar nada de uno a otro.
// Todo sale de la misma semilla. Un monton es una pila de cosas iguales; una pieza, cada zapallo, cada naranja, cada huevo. No usa three.js: el hilo de la fisica no lo carga.
import { semilla } from '../vida/vecinos.js';
import { piso } from '../../src/terreno.js';
const P = Math.PI, { sin, cos, sqrt, floor } = Math;

// Las que venden sentadas: lugar, hacia donde miran y que venden (mercado.js cuenta de donde sale). Las filas dejan libre el paso al arco grande de la Recova (x = 0)
const az = semilla(1820), entre = (a, b) => a + az() * (b - a);
export const VENDEN = []; {
  const pon = (x, z, g, que) => VENDEN.push({ x: x + entre(-.5, .5), z: z + entre(-.35, .35), g: g + entre(-.28, .28), que });
  const AVES = ['huevos', 'aves', 'perdices', 'aves', 'huevos', 'perdices', 'naranjas'], fila = [-39, -35.2, -31.3, -27.7, -23.8, -20, -16.2, -12.4, -8.6, -5.2, 5.2, 10.6, 14.4, 17.9];
  pon(-8.6, 29.7, 0, 'huevos'); pon(-12.4, 29.7, 0, 'aves'); VENDEN.push({ x: 5.0, z: 29.8, g: .12, que: 'perdices' }); // la tercera es Tomasa (vecinos.js)
  fila.forEach((x, i) => { if (![-8.6, -12.4, 5.2].includes(x)) pon(x, 29.7, 0, AVES[i % 7]); if (x < 15) pon(x + 1.2, 36.4, P, AVES[(i * 3 + 2) % 7]); });
  for (let z = 25.5, i = 0; z < 63; z += 4.2, i++) pon(-69.4, z, P / 2, ['verdura', 'zapallos', 'verdura', 'naranjas'][i % 4]);
  for (let x = -63, i = 0; x < -40; x += 4.3, i++) pon(x, 12.9, 0, ['naranjas', 'verdura', 'zapallos'][i % 3]);
  VENDEN.forEach((s, i) => { s.id = 'p' + i; s.y = piso(s.x, s.z); });
}

// ---------- que forma y que peso tiene cada cosa ----------
// n: cuantas van en la pila. r: radio, en metros. kg: lo que pesa una. rueda: cuanto la frena girar. Es una bola, un disco (cuanto mide de alto contra el ancho), algo largo y redondo (la perdiz), o una caja (media, y a que alto tiene el medio). dura: no se patea, frena al que camina
export const TIPOS = {
  naranja: { n: 19, r: .040, kg: .22, rueda: 1.1, rebota: .28 },
  zapallo: { n: 5, r: .155, pila: { tapa: .2, chato: .72, varia: .2, abre: 1.05 }, kg: 6.5, rueda: 1.6, rebota: .05, disco: .70 },
  papa: { n: 28, r: .034, pila: { tapa: .35, varia: .25 }, kg: .17, rueda: 5, rebota: .1 },
  cebolla: { n: 22, r: .034, kg: .15, rueda: 2.6, rebota: .12 },
  huevo: { n: 30, r: .021, pila: { tapa: .3, varia: .05 }, kg: .055, rueda: 5, rebota: .05 },
  perdiz: { n: 11, r: .075, pila: { tapa: .35, tira: 1, varia: .06, abre: 1.15 }, kg: .30, rueda: 7, rebota: .02, largo: 1 }, // la perdiz chica del campo pesa unos 300 gramos
  canasta: { n: 1, kg: 1.6, rueda: 2.2, rebota: .12, caja: [.28, .095, .21], sube: .095, r: .30 },
  gallina: { n: 1, kg: 1.9, rueda: 5, rebota: .02, caja: [.09, .12, .17], sube: .17, r: .24 },
  petaca: { n: 1, kg: 34, rueda: 3, rebota: .02, caja: [.32, .35, .22], sube: .35, r: .38, dura: 1 }, // cuatro cajas de cuero llenas, una arriba de otra
};
const qYXZ = (o, k, x, y, z) => { const a = cos(x / 2), b = cos(y / 2), c = cos(z / 2), d = sin(x / 2), e = sin(y / 2), f = sin(z / 2); o[k] = d * b * c + a * e * f; o[k + 1] = a * e * c - d * b * f; o[k + 2] = a * b * f - d * e * c; o[k + 3] = a * b * c + d * e * f; }; // el cuaternion de THREE.Euler(x, y, z, 'YXZ')
// la pila: n piezas de radio r apoyadas unas sobre otras. tapa: cuantas van en el piso de arriba. Por pieza: lugar, talle, giro (tres angulos) y tres para el color
export function pila(n, r, { tapa = .38, chato = 1, tira = 0, varia = .12, abre = 1 } = {}, al = semilla(floor(r * 1e5) + n)) {
  const en = (a, b) => a + al() * (b - a), base = floor(n * (1 - tapa)), o = new Float32Array(n * 10);
  for (let k = 0; k < n; k++) { const alto = k >= n * (1 - tapa), j = alto ? k - base : k, a = k * 2.4 + al() * .3, d = r * 1.02 * abre * sqrt(alto ? j : j + .3) * (alto ? .92 : 1.08), t = en(.82, 1.14); o.set([cos(a) * d, r * chato * (alto ? 2.35 : .92), sin(a) * d, r * en(1 - varia, 1 + varia), tira ? 0 : en(-.6, .6), al() * 6.28, tira ? en(-.2, .2) : en(-.6, .6), t, t * en(.96, 1.04), t], k * 10); }
  return o;
}
export const PILAS = {}; for (const q in TIPOS) { const t = TIPOS[q]; PILAS[q] = t.n > 1 ? pila(t.n, t.r, t.pila) : Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 1, 1); }

// ---------- los montones de una lista de vendedoras, y sus piezas ----------
// M: los montones, con las de cada tipo seguidas. n: cuantas piezas en total. rep: donde descansa cada una (x y z y cuaternion); e: su talle; de: de que monton es; mon: lugar y radio de cada monton (x y z r)
export function arma(L, al = semilla(1821), alto = piso) { // alto(x, z): el suelo
  const en = (a, b) => a + al() * (b - a), C = Object.fromEntries([...Object.keys(TIPOS), 'cuero'].map(q => [q, []]));
  L.forEach((s, i) => { if (!s.que) return; const se = sin(s.g), co = cos(s.g), B = .02, mano = i % 2 ? 1 : -1;
    const pon = (q, dx, dz, o = {}) => { const x = s.x + co * dx + se * dz, z = s.z - se * dx + co * dz; C[q].push({ q, x, z, y: alto(x, z) + (o.y || 0), g: s.g + (o.g ?? al() * 6.28), e: (o.e || 1) * en(.92, 1.08), id: s.id, v: i, vuelco: o.vuelco || 0, rueda: o.rueda || 0 }); };
    const atadas = (n, x0, z0) => { for (let k = 0; k < n; k++) pon('gallina', x0 + (k % 3 - 1) * .27 + en(-.04, .04), z0 + floor(k / 3) * .34, { y: .115, rueda: P / 2 * (k % 2 ? 1 : -1), g: en(-.5, .5) + P / 2, e: .92 }); };
    pon('cuero', 0, 1.02, { g: en(-.3, .3) + (i % 2 ? P / 2 : 0) });
    ({ huevos: () => { pon('canasta', -.42 * mano, .85); pon('huevo', -.42 * mano, .85, { y: .10, g: 0, e: .92 }); pon('huevo', .22 * mano, .98, { y: B }); if (i % 3) pon('huevo', .30 * mano, 1.36, { y: B, e: .8 }); atadas(2 + i % 2, .1, 1.42); },
      aves: () => { atadas(5 + i % 3, 0, .86); pon('canasta', .72 * mano, .72); },
      perdices: () => { pon('perdiz', -.30 * mano, .95, { y: B }); pon('perdiz', .36 * mano, 1.12, { y: B, e: .9 }); pon('petaca', .82 * mano, .55, { g: .2 }); if (i % 2) pon('huevo', -.1, 1.44, { y: B, e: .85 }); },
      naranjas: () => { pon('naranja', -.32, .95, { y: B }); pon('naranja', .30, 1.15, { y: B, e: .95 }); pon('canasta', .78 * mano, .62); pon('naranja', .78 * mano, .62, { y: .10, e: .82 }); },
      verdura: () => { pon('zapallo', -.38 * mano, .98, { y: B, e: .72 }); pon('cebolla', .22 * mano, .86, { y: B }); pon('papa', .34 * mano, 1.30, { y: B }); if (i % 2) pon('zapallo', -.95 * mano, .7); },
      zapallos: () => { pon('zapallo', -.35 * mano, 1.05, { y: B }); pon('zapallo', .55 * mano, 1.2, { y: B, e: .8 }); pon('papa', .2, .72, { y: B }); pon('canasta', .8 * mano, .55); pon('cebolla', .8 * mano, .55, { y: .08, e: .8 }); } })[s.que](); });
  const M = Object.keys(TIPOS).flatMap(q => C[q]); let n = 0; for (const m of M) { m.i0 = n; m.n = TIPOS[m.q].n; n += m.n; }
  const rep = new Float32Array(n * 7), e = new Float32Array(n), tono = new Float32Array(n * 3), de = new Uint16Array(n), mon = new Float32Array(M.length * 4), a = new Float32Array(4), b = new Float32Array(4);
  M.forEach((m, j) => { const T = PILAS[m.q]; qYXZ(a, 0, m.vuelco, m.g, m.rueda); let R = 0; const [ax, ay, az, aw] = a;
    for (let k = 0; k < m.n; k++) { const i = m.i0 + k, o = k * 10, [x, y, z] = [T[o] * m.e, T[o + 1] * m.e, T[o + 2] * m.e]; qYXZ(b, 0, T[o + 4], T[o + 5], T[o + 6]); const [bx, by, bz, bw] = b, ux = 2 * (ay * z - az * y), uy = 2 * (az * x - ax * z), uz = 2 * (ax * y - ay * x); // girar el lugar y componer los giros
      rep.set([m.x + x + aw * ux + ay * uz - az * uy, m.y + y + aw * uy + az * ux - ax * uz, m.z + z + aw * uz + ax * uy - ay * ux, aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], i * 7);
      e[i] = T[o + 3] * m.e; de[i] = j; tono.set(T.subarray(o + 7, o + 10), i * 3); R = Math.max(R, Math.hypot(x, z) + (m.n > 1 ? e[i] : TIPOS[m.q].r)); }
    mon.set([m.x, m.y, m.z, R], j * 4); });
  return { V: L, M, n, rep, e, tono, de, mon, cueros: C.cuero };
}
