// Los ranchos del campo: que clases hay, cual le toca a cada lugar del mapa y de que medida queda. Solo numeros: lo leen el hilo que dibuja y el de la fisica, y a los dos les tiene que dar lo mismo.
// Las paredes y el techo los arma rancho.js con estos mismos numeros (ahi se explica cada uno), y armar_ranchos.js los deja listos para el juego. Se miran de cerca en prototipos/casas.
// clase: cuanto tiene el que vive ahi. Las medidas son en metros: largo es el frente, ancho el fondo
const TABLA = { puerta: 'tabla', postigo: 1 }, CUERO = { puerta: 'cuero', cueroVentana: 1 };
export const RANCHOS = [
  { clase: 'cuidado', semilla: 3, largo: 7.4, ancho: 4.4, alto: 2.2, cumbre: 3.95, estado: .15, cal: .95, galeria: 1.8, ...TABLA, abre: .9, paja: 0xe9dfc0, ventanas: [[1.55, 2.2, .98, 1.62], [-2.5, -1.85, .98, 1.62]], hunde: .02 },
  { clase: 'cuidado', semilla: 23, largo: 10.2, ancho: 4.8, alto: 2.25, cumbre: 4.05, estado: .3, cal: .85, galeria: 1.7, ...TABLA, abre: .55, paja: 0xd9d1b6, barro: 0xd8d6d6, puertaX: [-.2, .75], ventanas: [[2.7, 3.3, 1, 1.58], [-3.5, -2.9, 1, 1.58]], hunde: .06 },
  { clase: 'comun', semilla: 27, largo: 9.0, ancho: 4.4, alto: 2.15, cumbre: 3.85, estado: .45, cal: .55, ...TABLA, abre: .6, paja: 0xd3cdb6, barro: 0xd8d6d6, puertaX: [-.2, .75], ventanas: [[2.3, 2.9, 1, 1.55], [-3.1, -2.5, 1, 1.55]], hunde: .1 },
  { clase: 'comun', semilla: 31, largo: 6.6, ancho: 4.2, alto: 2.0, cumbre: 3.65, estado: .6, puerta: 'cuero', paja: 0xcfc6ac, barro: 0xd6d2cf, puertaX: [.1, 1.0], ventanas: [[-1.9, -1.35, 1, 1.5]], hunde: .12 },
  { clase: 'comun', semilla: 37, largo: 8.0, ancho: 4.9, alto: 2.1, cumbre: 3.95, estado: .5, palos: 1, ...TABLA, postigo: 0, abre: .4, paja: 0xd6c9a4, barro: 0xd2cdc6, puertaX: [-1.1, -.2], ventanas: [[1.5, 2.05, 1, 1.5]], hunde: .1 },
  { clase: 'comun', semilla: 13, techo: 2, techoDe: 'techo_alto', largo: 7.0, ancho: 5.0, alto: 2.05, cumbre: 3.75, estado: .5, palos: 1, ...TABLA, postigo: 0, abre: .7, barro: 0xd6d2cf, puertaX: [-1, -.05], ventanas: [[1.4, 1.95, 1, 1.5]] },
  { clase: 'pobre', semilla: 7, largo: 5.8, ancho: 3.9, alto: 1.95, cumbre: 3.5, estado: .75, ...CUERO, paja: 0xc6c8c4, barro: 0xd2d3da, ventanas: [[1.35, 1.85, 1, 1.45]], hunde: .16, puntal: 1 },
  { clase: 'pobre', semilla: 19, largo: 7.2, ancho: 4.1, alto: 1.9, cumbre: 3.4, estado: .85, palos: 1, ...CUERO, paja: 0xbcb9a8, barro: 0xcbc7c4, puertaX: [-.9, -.05], ventanas: [[1.5, 2, .95, 1.4]], hunde: .22, puntal: 2 },
  { clase: 'pobre', semilla: 43, largo: 8.8, ancho: 4.3, alto: 1.95, cumbre: 3.55, estado: .9, ...CUERO, paja: 0xb4b5ac, barro: 0xcfcdcd, puertaX: [.2, 1.05], ventanas: [[-2.6, -2.1, 1, 1.45]], hunde: .26, hueco: .7, puntal: 1 },
  { clase: 'caido', semilla: 11, largo: 6.0, ancho: 4.0, alto: 2.0, cumbre: 3.5, estado: 1, puerta: '', paja: 0xa9b0b4, barro: 0xc2c6d0, ventanas: [[-2.3, -1.75, 1, 1.5]], puertaX: [-.9, 0], hunde: .3, hueco: 1, derrumbe: 1, puntal: 1 },
  { clase: 'tapera', semilla: 41, techo: 0, largo: 9.4, ancho: 5.2, alto: 2.75, cumbre: 4, grueso: .46, estado: 1, cal: .72, puerta: '', barro: 0xcfcbc8, puertaX: [-.7, .35], puertaAlto: 1.9, ventanas: [[-3.1, -2.3, 1, 1.75], [1.5, 2.2, 1, 1.7]], derrumbe: 1 },
  { clase: 'tapera', semilla: 53, techo: 0, largo: 6.8, ancho: 4.4, alto: 2.4, cumbre: 3.6, grueso: .42, estado: 1, puerta: '', barro: 0xcac6c0, puertaX: [-.5, .5], puertaAlto: 1.85, ventanas: [[1.3, 1.9, 1, 1.6]], derrumbe: 1 },
];
// De cada cien, cuantos de cada clase. Es un supuesto: no hay un censo que diga como estaba cada rancho
const CUANTOS = [['cuidado', .13], ['comun', .44], ['pobre', .30], ['caido', .06], ['tapera', .07]];
export const claseDe = azar => { for (const [c, p] of CUANTOS) if ((azar -= p) < 0) return c; return 'comun'; };
const entre = (x, a, b) => Math.max(a, Math.min(b, x));
// El mapa da el lugar y una medida aproximada, que en los mas grandes (12 x 9) es mas el solar que la casa: por eso se achica. De su clase se elige el que mas se le parece (con algo de azar, para que dos vecinos no salgan iguales) y se lo estira hasta un 12 %: mas, y la puerta se ve deforme.
// l, f: frente y fondo del mapa; a, b: dos azares de 0 a 1. Devuelve el numero de rancho y cuanto se estira en cada eje
export function cualVa(l, f, a, b) {
  const clase = claseDe(a), quiere = 5.6 + (l - 5) * .65; let n = -1, mejor = 1e9; RANCHOS.forEach((r, i) => { if (r.clase !== clase) return; const d = Math.abs(r.largo - quiere) + 2.8 * ((b * 7.13 + i * .618) % 1); if (d < mejor) { mejor = d; n = i; } });
  const r = RANCHOS[n]; return { n, e: [entre(quiere / r.largo, .92, 1.12), .95 + .11 * b, entre(f / r.ancho, .94, 1.12)] };
}
// Con que se choca, en las medidas del rancho sin estirar: [x0, x1, y0, y1, z0, z1]. En la tapera se entra: no tiene techo ni puerta, y quedan las cuatro paredes con sus huecos
const SOLIDOS = new Map(); export function solidos(n) {
  let S = SOLIDOS.get(n); if (S) return S; const r = RANCHOS[n], a = r.largo / 2, b = r.ancho / 2, g = r.grueso || .38, [p0, p1] = r.puertaX || [-.5, .42];
  if (r.techo === 0) S = [[-a, a, -.5, 2, -b, -b + g], [-a, -a + g, -.5, 2.4, -b, b], [-a, p0, -.5, 2, b - g, b], [p1, a - 1.7, -.5, 2, b - g, b], [a - g, a, -.5, 1.8, -b, b - 1.9], [a - 1.5, a + .5, -.5, .35, b - 1.5, b + .5]];
  else { S = [[-a, a, -.5, 2.9, -b, b]]; if (r.galeria) for (let k = 0; k < 5; k++) { const x = -a + .05 + (2 * a - .1) * k / 4; if (k !== 2) S.push([x - .09, x + .09, -.5, 2, b + r.galeria - .09, b + r.galeria + .09]); } for (let k = 0; k < (r.puntal || 0); k++) { const x = [-a * .55, a * .45][k]; S.push([x - .07, x + .07, -.5, 1.4, b, b + 1.25]); } if (r.derrumbe) S.push([a - .6, a + 1, -.5, .5, b - .6, b + 1]); }
  SOLIDOS.set(n, S); return S;
}
