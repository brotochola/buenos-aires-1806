// La planta baja del Cabildo, cuarto por cuarto, calcada de la planta de 1879 (CeDIAP 0782-B0004), que es anterior a la reforma de Benoit.
// Medidas tomadas sobre la lamina, con el frente en 60 m: pueden errar un 15 %. Fuentes y certezas: docs/referencias/cabildo.md
// Cada cuarto: [nombre, u0, u1, v0, v1, certeza de que en 1806 fuera eso, que es]. u = metros al norte del medio; v = metros para adentro desde el frente
// que es: 'sala', 'patio', 'escalera'. Los muros son lo que queda entre cuarto y cuarto.
const P = 27.2, c = (n, a, b, e, f, cer, q = 'sala') => [n, ...[(a - 908) / P, (b - 908) / P, (1825 - f) / P, (1825 - e) / P].map(w => +w.toFixed(1)), cer, q]; // de puntos de la lamina a metros
export const CUARTOS = [
  c('Galería', 100, 1710, 1700, 1785, 'seguro', 'patio'), c('Zaguán', 830, 990, 1400, 1670, 'seguro'),
  c('Cuerpo de guardia', 615, 780, 1520, 1670, 'probable'), c('Oficial', 1037, 1083, 1520, 1670, 'probable'), c('Alcaidía', 1097, 1180, 1520, 1670, 'probable'), c('Alcaidía', 1200, 1337, 1520, 1670, 'probable'),
  c('Escribanía', 125, 240, 1520, 1670, 'probable'), c('Escribanía', 258, 380, 1520, 1670, 'probable'), c('Escribanía', 395, 513, 1520, 1670, 'probable'), c('Escribanía', 537, 598, 1520, 1670, 'probable'), c('Escribanía', 1463, 1525, 1520, 1670, 'probable'), c('Escribanía', 1545, 1680, 1520, 1670, 'probable'),
  c('A los altos', 1367, 1443, 1520, 1670, 'supuesto', 'escalera'), c('Escalera vieja', 385, 520, 1400, 1497, 'seguro', 'escalera'), c('Letrina', 312, 370, 1400, 1497, 'seguro'), c('Sala de presos', 537, 793, 1405, 1497, 'probable'),
  c('Alcaide', 1037, 1172, 1385, 1497, 'probable'), c('Alcaide', 1197, 1355, 1385, 1497, 'probable'), c('Calabozo', 1455, 1680, 1395, 1497, 'supuesto'),
  c('Patio principal', 793, 1040, 615, 1355, 'probable', 'patio'), c('', 537, 793, 1203, 1380, 'probable', 'patio'), c('Capilla', 537, 780, 1030, 1195, 'probable'), c('Sala de presos', 663, 768, 625, 1005, 'supuesto'),
  c('Patio de los calabozos', 1057, 1630, 795, 1045, 'seguro', 'patio'), ...[[1085, 1192], [1213, 1315], [1340, 1440], [1463, 1563], [1587, 1683]].map(([a, b]) => c('Calabozo', a, b, 617, 755, 'seguro')),
  c('Patio chico', 1120, 1180, 1050, 1275, 'probable', 'patio'), c('', 1120, 1285, 1275, 1370, 'probable', 'patio'), c('Llaveros', 1057, 1115, 1155, 1365, 'supuesto'), c('Calabozo', 1197, 1285, 1055, 1265, 'supuesto'),
  c('Patio de mujeres', 230, 362, 1205, 1390, 'seguro', 'patio'), c('Cárcel de mujeres', 393, 510, 1175, 1325, 'seguro'),
  c('Terreno del fondo: cárcel nueva, en obra o sin empezar', 663, 1705, 300, 590, 'supuesto', 'patio'),
];

// ---------- lo que la planta no dice: alturas, puertas, escaleras y altos. Todo supuesto. De aca salen las paredes (levantar.mjs) ----------
// Alturas, en metros desde el piso de la plaza. Las de adelante salen de la fachada: el entrepiso de la galeria esta a 5,60 y el techo a 11
export const H = { piso: .12, techo: 5.05, altos: 5.6, cielo: 10.55, alero: 11, atras: 4, azotea: 4.75, tapia: 3 };
// Donde termina el cuerpo de dos pisos, el largo del lote y hasta donde llega el fondo
export const FRENTE = [4.6, 16.7], LOTE = [-29.7, 29.7], FONDO = [45.4, 53];
// Los altos: una antesala y la Sala Capitular, sobre el zaguan. [nombre, u0, u1, v0, v1]
export const ARRIBA = [['Antesala', -18.9, -9, 5.7, 11.2], ['Sala Capitular', -8.1, 8.1, 5.7, 11.2]];
// Techos en boveda de medio cañon: [cuarto, donde arranca, clave, para donde corre]. Los cinco calabozos la tenian (1784); en la capilla es supuesta
export const BOVEDAS = [...[24, 25, 26, 27, 28].map(i => [i, 2.35, 3.75, 'v']), [21, 2.9, 4.5, 'u']];
// Los huecos en las paredes. ['v', u, v0, v1]: se cruza yendo para adentro; ['u', v, u0, u1]: se cruza yendo para el norte. Despues: ancho, alto, que es y desde que altura
//   porton, puerta (abierta), cerrada, reja (puerta de barrotes, abierta), candado (la misma, cerrada, con un preso atras), paso (sin hoja), ventana y tronera (con reja)
const G = FRENTE[0];
export const HUECOS = [
  // --- de la galeria para adentro. Van en el eje de cada arco, salvo donde la planta tiene una pared
  ['v', -27, G, 5.7, 1.3, 2.7, 'puerta'], ['v', -21.6, G, 5.7, 1.3, 2.7, 'puerta'], ['v', -16.2, G, 5.7, 1.3, 2.7, 'puerta'], ['v', -12.5, G, 5.7, 1.1, 1.7, 'ventana', 1.1], ['v', -9.1, G, 5.7, 1.1, 1.7, 'ventana', 1.1], ['v', -5.6, G, 5.7, 1.3, 2.7, 'puerta'],
  ['v', .05, G, 5.7, 2.9, 3.5, 'porton'], ['v', 5.55, G, 5.7, 1.1, 2.7, 'puerta'], ['v', 8.45, G, 5.7, 1.1, 1.7, 'ventana', 1.1], ['v', 11.5, G, 5.7, 1.3, 2.7, 'puerta'], ['v', 14.5, G, 5.7, 1.1, 1.7, 'ventana', 1.1], ['v', 17.65, G, 5.7, 1.1, 2.7, 'cerrada'], ['v', 21.6, G, 5.7, 1.3, 2.7, 'puerta'], ['v', 26.9, G, 5.7, 1.3, 2.7, 'puerta'],
  // --- zaguan: a la guardia, al oficial, a los presos (una reja) y al patio
  ['u', 9, -4.7, -2.9, 1.1, 2.4, 'puerta'], ['u', 9, 3, 4.7, 1.1, 2.4, 'puerta'], ['u', 13.7, -4.2, -2.9, 1.4, 1.5, 'ventana', 1], ['v', .05, 15.6, 17.3, 3.2, 3.6, 'paso'],
  // --- adelante
  ['u', 8.5, -11.4, -10.8, 1, 2.3, 'puerta'], ['v', -8.6, 11.2, 12.1, 1.1, 2.2, 'reja'], ['u', 8.5, 6.4, 6.9, 1, 2.3, 'puerta'], ['u', 8.5, 10, 10.7, 1, 2.3, 'puerta'], ['v', 8.2, 11.2, 12.1, 1, 2.3, 'puerta'], ['u', 14.1, 9.7, 10.6, 1, 2.3, 'puerta'], ['v', 26, 11.2, 12.1, 1, 2.1, 'reja'], ['v', -15.05, 11.2, 12.1, 1, 2.4, 'paso'],
  // --- el patio principal y lo que da a el
  ['v', -9, 15.4, 16.4, 1.1, 2.2, 'reja'], ['u', 26.2, -4.7, -4.2, 1.7, 2.8, 'puerta'], ['u', 37, -5.1, -4.2, 1.1, 2.1, 'reja'], ['u', 32.4, -5.1, -4.2, .8, .6, 'tronera', 2.2], ['u', 41.6, -5.1, -4.2, .8, .6, 'tronera', 2.2], ['u', 19.5, 4.9, 5.5, 1, 2.2, 'puerta'], ['u', 33.3, 4.9, 5.5, 1.5, 2.5, 'reja'], ['v', .35, 44.5, 45.4, 1.3, 2.4, 'puerta'],
  // --- las mujeres: se entra por el patio de al lado, y la letrina esta en el suyo
  ['u', 20, -14.6, -13.6, 1, 2.1, 'reja'], ['u', 20.5, -20.1, -18.9, 1, 2.1, 'puerta'], ['v', -20.9, 15.6, 16, .9, 2, 'puerta'],
  // --- el patio chico, con la bajada al calabozo
  ['v', 11.9, 16.2, 16.7, 1, 2.2, 'puerta'], ['u', 22.6, 7.6, 7.8, .9, 2.1, 'puerta'], ['u', 24.2, 10, 10.6, .95, 2, 'reja'], ['v', 8.9, 28.5, 28.7, 1, 2.1, 'reja'],
  // --- los cinco calabozos, con una tronera al lado de cada puerta
  ...[8.45, 13.1, 17.75, 22.25, 25.75].flatMap((u, i) => [['v', u, 37.9, 39.3, .95, 1.95, i % 2 || i > 2 ? 'reja' : 'candado'], ...(i < 4 ? [['v', u + 1.35, 37.9, 39.3, .5, .45, 'tronera', 1.5]] : [])]),
];
export const HUECOS_ARRIBA = [-16.2, -10.8, -5.4, 0, 5.4].map(u => ['v', u, G, 5.7, 1.3, 2.7, 'puerta']).concat([-27, -21.6, 10.8, 16.2, 21.6, 27].map(u => ['v', u, G, 5.2, 1.3, 2.7, 'cerrada']), [['v', -14.85, 11.2, 12.1, 1, 2.3, 'paso'], ['u', 8.45, -9, -8.1, 1.5, 2.7, 'puerta'], ['v', -16.75, 15.6, FRENTE[1], 1.2, 1.6, 'ventana', 1.25]]);
// La escalera vieja: una caja con tres tramos alrededor de un hueco, de mamposteria. Se entra y se sale por la misma punta, una puerta arriba de la otra. [u0, u1, v0, v1, para donde sube, escalones]
export const ESCALERA = { caja: [-19.2, -14.3, 12.1, 15.6], ancho: 1.1, entra: 1.1, tramos: [10, 4, 10] }; // 27 contrahuellas con los dos descansos: 20 cm cada una
// La bajada al calabozo de abajo, al aire libre, en el patio chico: termina en la puerta del tunel (PUERTA, en mundo/tuneles/trazado.js)
export const BAJADA = { u: [7.92, 8.78], v: [16.4, 20.2], piso: -2.75, escalones: 14 };
// De que es cada cara: [el material de src/dibujo/materia.js, el color]. Con esto se pinta y con esto rebota la luz
export const COLOR = {
  fuera: ['cal', [.80, .76, .68]], cal: ['cal_interior', [.72, .67, .57]], sucia: ['cal_interior', [.50, .44, .35]], muro: ['ladrillo_fuerte', [.36, .22, .16]], azotea: ['azotea', [.45, .30, .22]],
  ladrillo: ['vereda', [.30, .17, .11]], patio: ['vereda', [.27, .17, .115]], losa: ['losa', [.36, .33, .29]], umbral: ['losa', [.33, .30, .26]], tablas: ['madera', [.13, .075, .042]], madera: ['madera', [.085, .052, .03]], tablas_techo: ['madera', [.12, .078, .048]],
};
