// La red de tuneles en numeros. Es lo unico que se edita: de aca salen el plano (plano.mjs), las mallas (cavar.mjs) y las bocas del juego.
// De donde sale cada cosa y que tan cierta es: docs/referencias/tuneles.md. Despues de tocar algo: npm run tuneles
//
// x = norte, z = este, en metros, igual que el juego. El piso de la plaza y el del Cabildo estan en 0; para abajo es negativo.
// c, la certeza: 'seguro' (excavacion, plano o documento), 'probable' (fuente posterior o de divulgacion), 'supuesto' (criterio nuestro) y 'licencia' (no hay prueba, y Facundo lo quiere igual).
// etapa: en que entrega se construye. 2 = el tramo de prueba, bajo el Cabildo; 4 = el resto de la red; 6 = la mina de julio de 1806.

// El Cabildo se lee mejor desde su propia puerta: u = metros al norte del medio, v = metros para adentro desde el frente
export const CABILDO = { x: -31, z: -152 }, cab = (u, v) => [CABILDO.x + u, CABILDO.z - v];
const C = (u, v, ...r) => [...cab(u, v), ...r];
// Las galerias largas no van derechas como una regla: el que cava a la luz de una vela se desvia y corrige. k: hasta cuantos metros se corre. Las puntas quedan donde estan
const sinuoso = (p, k, s) => p.slice(1).reduce((L, b, i) => { const a = p[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 5)); for (let j = 1; j < n; j++) { const t = j / n, q = l * t, f = Math.min(1, q / 9, (l - q) / 9), o = k * f * (.72 * Math.sin(q * .105 + s * 1.7) + .28 * Math.sin(q * .31 + s * 3.1)), m = c => a[c] + (b[c] - a[c]) * t; L.push([m(0) - dz / l * o, m(1) + dx / l * o, m(2) + .05 * f * Math.sin(q * .23 + s), m(3) * (1 + .09 * f * Math.sin(q * .19 + s * 2)), m(4) * (1 + .045 * f * Math.sin(q * .27 + s * 5))].map(v => +v.toFixed(3))); } L.push(b); return L; }, [p[0]]);

// p: cada punto es [x, z, piso, ancho, alto]. forma: 'medio' = medio punto sobre paredes derechas; 'punta' = ojiva angosta
export const RAMALES = [
  // ---- bajo el Cabildo: planta de 1936 y cortes de 1991
  { id: 'tronco', n: 'Tronco, bajo el zaguán', c: 'seguro', etapa: 2, forma: 'medio', p: [C(0, 6.3, -2.65, 1.1, 1.65), C(0, 18.3, -2.95, 1.16, 1.9)] },
  { id: 'norte', n: 'Ramal norte, cortado', c: 'seguro', etapa: 2, forma: 'medio', p: [C(0, 6.3, -2.65, 1.1, 1.65), C(3, 6.3, -2.72, .95, 1.55)] },
  { id: 'embudo', n: 'Tronco, bajo el patio', c: 'seguro', etapa: 2, forma: 'medio', p: [C(0, 18.3, -2.95, 2.0, 1.95), C(0, 29.9, -3.05, 1.02, 1.6)] },
  { id: 'cisterna', n: 'Ramal a la cisterna', c: 'seguro', etapa: 2, forma: 'medio', p: [C(0, 25.4, -3.02, .85, 1.55), C(4.5, 25.4, -3.1, .8, 1.5)] },
  { id: 'diagonal', n: 'Ramal en diagonal', c: 'seguro', etapa: 2, forma: 'punta', p: [C(-.5, 18.9, -2.97, 1.0, 1.75), C(-6.6, 25.4, -3.4, .88, 1.52)] },
  { id: 'sur', n: 'Ramal al sur', c: 'seguro', etapa: 2, forma: 'punta', p: [C(-6.6, 25.4, -3.4, .88, 1.52), C(-30.9, 25.4, -3.57, .86, 1.47)] },
  // la union con el calabozo no figura en ningun plano. Lleva la forma del tunel 3 de 1991: boca de 1,10 x 0,60, un escalon de 40 cm y 1,50 de alto adentro
  { id: 'vuelta', n: 'Del ramal norte al calabozo', c: 'supuesto', etapa: 2, forma: 'medio', p: [C(3, 6.3, -2.72, .92, 1.52), C(4.6, 6.3, -2.8, .84, 1.5), C(4.6, 13.6, -3.1, .8, 1.5), C(5.62, 13.6, -3.15, .76, 1.5)] },
  { id: 'boca', n: 'Boca en el calabozo', c: 'supuesto', etapa: 2, forma: 'medio', seca: 1, p: [C(5.7, 13.6, -2.75, .6, 1.1), C(6.5, 13.6, -2.75, .6, 1.1)] },

  // ---- Manzana de las Luces: cuatro galerias, ubicadas por los edificios de la lamina de Schavelzon. La A mide 105,40 m
  { id: 'A', n: 'Galería A, del Colegio a San Ignacio', c: 'probable', etapa: 4, forma: 'medio', p: sinuoso([[-322.93, -193, -5.6, 1.4, 2.1], [-240, -193, -5.5, 1.5, 2.15], [-221, -181, -5.4, 1.4, 2.1]], .22, 1) },
  { id: 'B', n: 'Galería B, a lo largo de la iglesia', c: 'probable', etapa: 4, forma: 'medio', p: sinuoso([[-247, -202, -5.5, 1.75, 2.26], [-247, -154, -5.5, 1.57, 2.16]], .18, 2) },
  { id: 'C', n: 'Galería C, a la Casa de Ejercicios', c: 'probable', etapa: 4, forma: 'medio', p: sinuoso([[-253, -219, -5.5, 1.3, 2.05], [-204, -221, -5.4, 1.2, 2.0]], .25, 3) },
  { id: 'D', n: 'Galería D, hacia la Ranchería', c: 'probable', etapa: 4, forma: 'medio', p: sinuoso([[-326, -240, -5.6, 1.2, 2.0], [-296, -231, -5.6, 1.2, 2.0], [-260, -228, -5.5, 1.3, 2.05], [-253, -219, -5.5, 1.3, 2.05]], .25, 4) },
  { id: 'BC', n: 'De la galería B a la C', c: 'supuesto', etapa: 4, pieza: 'C', forma: 'medio', p: [[-247, -202, -5.5, 1.5, 2.15], [-253, -219, -5.5, 1.3, 2.05]] },
  { id: 'bajada', n: 'De la galería A a la bodega', c: 'supuesto', etapa: 4, pieza: 'bodega', forma: 'medio', p: [[-278, -193, -5.55, 1.4, 2.1], [-278, -189.3, -5.5, 1.4, 2.1]] },
  { id: 'rampa', n: 'Plano inclinado a la bodega', c: 'probable', etapa: 4, pieza: 'bodega', forma: 'medio', p: [[-278, -182.7, -5.5, 1.5, 2.15], [-278, -174.3, -2.9, 1.4, 2.1]] }, // "se bajaba por un plano inclinado"

  // ---- lo que nadie encontro: la leyenda. Con la forma de las galerias de San Ignacio
  { id: 'ignacio', n: 'Del Cabildo a San Ignacio', c: 'licencia', etapa: 4, forma: 'medio', p: sinuoso([C(-30.9, 25.4, -3.57, .86, 1.47), [-78, -177, -4.2, 1.1, 1.9], [-140, -174, -5.2, 1.3, 2.05], [-221, -181, -5.4, 1.4, 2.1]], .9, 5) },
  { id: 'plaza', n: 'Del Cabildo al medio de la plaza', c: 'licencia', etapa: 4, forma: 'medio', p: sinuoso([C(0, 6.3, -2.65, 1.1, 1.65), [-31, -146, -3.6, 1.2, 1.9], [-22, -118, -4.8, 1.3, 2.05], [-4, -88, -5.2, 1.5, 2.15]], .8, 6) },
  { id: 'catedral', n: 'A la Catedral', c: 'licencia', etapa: 4, forma: 'medio', p: sinuoso([[-4, -88, -5.2, 1.5, 2.15], [38, -101, -5.1, 1.3, 2.05], [78, -106, -4.6, 1.3, 2.05]], .9, 7) },
  { id: 'fuerte', n: 'Al Fuerte', c: 'licencia', etapa: 4, forma: 'medio', p: sinuoso([[-4, -88, -5.2, 1.5, 2.15], [-3, 0, -5.4, 1.4, 2.1], [6, 82, -6.3, 1.4, 2.1], [10, 108, -6.6, 1.4, 2.1], [39.55, 139.55, -6.2, 1.4, 2.1]], 1.1, 8) },

  // ---- la mina de julio de 1806. Que existio es seguro; por donde iba no se sabe
  { id: 'mina', n: 'Mina de Sentenach', c: 'supuesto', etapa: 6, forma: 'medio', p: [[-190, -318, -3.4, 1.0, 1.5], [-205, -316, -3.6, 1.0, 1.5], [-232, -308, -3.8, 1.0, 1.5]] },
];

// Salas de albañileria, con boveda. eje: para donde corre la boveda. arranca: a que altura empieza a curvarse; clave: lo mas alto; ojo: cuanto se abre el ojo adentro (1 = como en la plaza)
const sala = (u0, u1, v0, v1) => { const [x0, z1] = cab(u0, v0), [x1, z0] = cab(u1, v1); return { x0, x1, z0, z1 }; }, rueda = (x, z, r) => ({ redonda: r, x0: x - r, x1: x + r, z0: z - r, z1: z + r }); // rueda: las redondas
// cielo: arriba esta abierta y se ve el dia. nichos: [donde, contados desde el medio de la pared; ancho, alto, hondo, a cuanto del piso], en las dos paredes largas
export const SALAS = [
  { id: 'cisterna', n: 'Cisterna', c: 'seguro', etapa: 2, ...sala(4.4, 9.5, 18.6, 31.3), eje: 'z', piso: -3.75, arranca: -1.6, clave: -.55, muro: 'cal', techo: 'ladrillo', ojo: 1.75 }, // 12,70 x 5,10 en la planta de 1936. La hondura es supuesta
  { id: 'calabozo', n: 'Calabozo subterráneo', c: 'supuesto', etapa: 2, ...sala(6.2, 9.6, 12.2, 16.4), eje: 'z', piso: -2.75, arranca: -1.3, clave: -.4, muro: 'cal', techo: 'cal', ojo: 1.05 },       // que existio es seguro (Benoit, 1882). El lugar y las medidas, supuestos
  { id: 'bodega', n: 'Bodega del Colegio', c: 'probable', etapa: 4, pieza: 'bodega', x0: -285, x1: -271, z0: -189, z1: -183, eje: 'x', piso: -5.5, arranca: -3.8, clave: -2.6, muro: 'cal', techo: 'ladrillo', ojo: 1.6, nichos: [[-5.3, -3.7, -2.1, 2.1, 3.7, 5.3], 1.1, 1.3, .85, .12] }, // los nichos, del tamaño de una pipa de vino. Cuantos eran no se sabe
  { id: 'rellano', n: 'Entrada a la bodega', c: 'supuesto', etapa: 4, pieza: 'bodega', x0: -279, x1: -277, z0: -174, z1: -172.2, eje: 'z', piso: -2.9, arranca: -1.3, clave: -.5, muro: 'cal', techo: 'ladrillo', ojo: 1 },
  { id: 'silo', n: 'Silo del Fuerte', c: 'supuesto', etapa: 4, ...rueda(41, 141, 1.68), eje: 'x', piso: -6.2, arranca: -2.28, clave: -.6, muro: 'ladrillo', techo: 'ladrillo', ojo: 1.15 }, // 12 pies de ancho y 20 de alto. Que fuera redondo, y que estuviera en esta parte del patio, es supuesto
  { id: 'cuello-fuerte', n: 'Escotillón del silo', c: 'supuesto', etapa: 4, ...rueda(41, 141, .46), eje: 'x', piso: -1.1, arranca: 0, clave: 0, muro: 'ladrillo', techo: 'ladrillo', cielo: 1 },
  { id: 'cuello-catedral', n: 'Escotillón del pórtico', c: 'licencia', etapa: 4, ...rueda(78, -106, .6), eje: 'x', piso: -1.1, arranca: 0, clave: 0, muro: 'ladrillo', techo: 'ladrillo', cielo: 1 },
];
// dos escalones para bajar del ramal a la cisterna: [sala, x0, x1, z0, z1, alto]. Supuestos: sin ellos, el salto es de 65 cm
export const ESCALONES = [['cisterna', CABILDO.x + 4.4, CABILDO.x + 4.82, CABILDO.z - 26, CABILDO.z - 24.8, -3.42]];

// Donde hay un escalon se pisa una rampa que no se ve, para no trabarse en el filo: [u y altura abajo, u y altura arriba, v, ancho]. Las usa subsuelo.js
export const RAMPAS = [[5.34, -3.19, 6.04, -2.7, 13.6, 1.2], [5.3, -3.79, 4.38, -3.085, 25.4, 1.2]];

// La puerta del calabozo, con la lumbrera arriba, como la conto Benoit. Da al oeste, a la escalera del patio chico
export const PUERTA = { u: 8.35, v: 16.4, ancho: .86, alto: 1.62, piso: -2.75, lumbrera: { ancho: .62, y0: -.98, y1: -.6, hondo: .75 } };
export const PUERTAS = [{ ...PUERTA, etapa: 2, x: cab(PUERTA.u, PUERTA.v)[0], z: cab(PUERTA.u, PUERTA.v)[1], afuera: -1 }, { etapa: 4, x: -278, z: -172.2, afuera: 1, ancho: 1, alto: 1.78, piso: -2.9, lumbrera: { ancho: .7, y0: -.98, y1: -.64, hondo: .7 } }]; // afuera: para que lado de z queda el dia

export const largo = r => r.p.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - r.p[i][0], b[1] - r.p[i][1]), 0);
export const en = (id, m, lado = 0) => { const r = RAMALES.find(r => r.id === id); for (let i = 1, q = m; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (q > l && i < r.p.length - 1) { q -= l; continue; } const c = k => a[k] + (b[k] - a[k]) * q / l, o = lado * c(3) / 2; return { x: c(0) - dz / l * o, z: c(1) + dx / l * o, piso: c(2), ancho: c(3), alto: c(4), nx: -dz / l, nz: dx / l }; } }; // un punto a m metros del comienzo de un ramal. lado: -1 y 1 son las paredes

// Pozos verticales, cavados en la tosca. Por los que tienen cielo baja el dia. En la Manzana de las Luces se cita uno asi (probable); el otro es supuesto. El de la Catedral es por donde se sale
const pozo = (id, ramal, m, r, mas) => { const q = en(ramal, m); return { id, etapa: 4, x: q.x, z: q.z, r, y0: q.piso + q.alto * .6, y1: 0, ...mas }; };
export const POZOS = [pozo('luz-A', 'A', 21, .5, { c: 'probable', cielo: 1 }), pozo('luz-D', 'D', 50, .48, { c: 'supuesto', cielo: 1 }), { id: 'catedral', c: 'licencia', etapa: 4, x: 78, z: -106, r: .54, y0: -3.4, y1: -.95 }];
// Donde se vino abajo un pedazo de techo: queda un monton de tierra contra una pared y un hueco arriba. Siempre se pasa. Y los nichos para apoyar una vela, uno cada tanto. Todo supuesto: por 1806 llevaban 40 años abandonados
export const DERRUMBES = [['ignacio', 38, 1], ['ignacio', 104, -1], ['plaza', 44, 1], ['catedral', 52, -1], ['fuerte', 61, 1], ['fuerte', 168, -1], ['D', 24, 1], ['C', 31, -1]].map(([r, m, lado]) => ({ ...en(r, m, lado), lado }));
export const HORNACINAS = RAMALES.filter(r => r.etapa === 4 && largo(r) > 30).flatMap(r => Array.from({ length: Math.floor((largo(r) - 12) / 17) }, (_, i) => ({ ...en(r.id, 10 + i * 17, i % 2 ? 1 : -1), lado: i % 2 ? 1 : -1 })));

// Escaleras de mano, de palo, hasta los escotillones: pie y punta. La punta asoma afuera. Las usan cavar.mjs, tapas.js y subsuelo.js
export const ESCALERAS = [{ boca: 'catedral', pie: [78.46, -4.6, -106], punta: [78.3, .62, -106], ancho: .36 }, { boca: 'fuerte', pie: [42.2, -6.2, 141], punta: [41.24, .62, 141], ancho: .38 }];

// Por donde se entra y se sale. arriba y abajo: donde aparece el que cruza, y para donde mira. Al del Cabildo se baja por el patio chico (BAJADA, en mundo/cabildo/planta.js)
export const BOCAS = [
  { id: 'cabildo', n: 'el Cabildo', c: 'seguro', etapa: 2, arriba: { p: [cab(8.35, 17.1)[0], -.67, cab(8.35, 17.1)[1]], yaw: 0, n: 'Patio chico del Cabildo' } /* en el tercer escalon, contando desde abajo */, abajo: { p: [...cab(8.35, 15.5)], piso: -2.75, yaw: Math.PI }, cerca: 1.9 },
  { id: 'colegio', n: 'el Colegio', c: 'probable', etapa: 4, arriba: { p: [-288, 1.68, -157.6], yaw: Math.PI, n: 'Real Colegio' }, abajo: { p: [-278, -172.95], piso: -2.9, yaw: 0 }, cerca: 1.9 },
  { id: 'catedral', n: 'la Catedral', c: 'licencia', etapa: 4, tapa: [78, -106, .6], arriba: { p: [76.5, 1.68, -107], yaw: Math.PI, n: 'Pórtico de la Catedral' }, abajo: { p: [77.5, -106], piso: -4.6, yaw: Math.PI / 2 }, cerca: 2 },
  { id: 'fuerte', n: 'el Fuerte', c: 'supuesto', etapa: 4, tapa: [41, 141, .46], arriba: { p: [39.6, 1.68, 142], yaw: Math.PI / 2, n: 'Patio del Fuerte' }, abajo: { p: [41.2, 141], piso: -6.2, yaw: Math.PI / 4 }, cerca: 2 },
];
export const HASTA = 4, hecha = q => q.etapa <= HASTA; // hasta que etapa esta construido
