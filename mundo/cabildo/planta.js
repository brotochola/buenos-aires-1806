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
  c('Patio chico', 1120, 1180, 1050, 1275, 'probable', 'patio'), c('', 1120, 1285, 1275, 1370, 'probable', 'patio'), c('Llaveros', 1057, 1115, 1155, 1365, 'supuesto'), c('Calabozo', 1197, 1285, 1055, 1275, 'supuesto'),
  c('Patio de mujeres', 230, 362, 1205, 1390, 'seguro', 'patio'), c('Cárcel de mujeres', 393, 510, 1175, 1325, 'seguro'),
  c('Terreno del fondo: cárcel nueva, en obra o sin empezar', 663, 1705, 300, 590, 'supuesto', 'patio'),
];
