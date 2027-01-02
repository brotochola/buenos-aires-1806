// EL MAPA, A MANO. Esto es lo que se edita; después: npm run mapa  (hace mapa.json, mapa.svg, ver.html, y el mapa chico y los nombres que se ven jugando)
//
// Coordenadas del juego: metros, x = norte, z = este (río), origen en el centro de la Recova. Todo punto es [x, z].
// hoy(lat, lon) convierte un punto de Google Maps: sirve para ubicar cosas por la ciudad actual (error de unos 50 m).
// OJO: acá van las medidas DE VERDAD. En el juego el camino a Flores es más corto: acortar.mjs hace la cuenta, y JUEGO (al final) tiene lo que se ubicó a mano para el juego.
// c = certeza: 'seguro' (fuente o plano de época), 'probable' (fuente posterior), 'supuesto' (intuido).
const GIRO = 3.5 * Math.PI / 180, COS = Math.cos(GIRO), SEN = Math.sin(GIRO); // la cuadrícula está girada 3,5 grados respecto del norte
export const hoy = (lat, lon) => { const n = (lat + 34.6084) * 111000, e = (lon + 58.37195) * 91700; return [Math.round(n * COS - e * SEN), Math.round(e * COS + n * SEN)]; };

// plano(px, py): un punto medido en pixeles sobre el plano de c. 1809 (imagen de 1024 x 570)
export const plano = (px, py) => { const x = 76 + (px - 624.3) * 6.5; return [Math.round(x < -40 ? x - 20 : x), Math.round(-147.5 + (py - 406) * 6.5)]; };

export const MARCO = { x0: -5900, x1: 4300, z0: -10300, z1: 1500 };

// ---------- calles del damero, con el nombre de hoy ----------
export const ESTE_OESTE = [ // x del eje, de sur a norte
  [-1906, 'Brasil'], [-1776, 'Av. Garay'], [-1645, 'Cochabamba'], [-1514, 'San Juan'], [-1384, 'Humberto I'], [-1254, 'Carlos Calvo'], [-1123, 'Estados Unidos'], [-992, 'Independencia'], [-862, 'Chile'], [-732, 'México'], [-601, 'Venezuela'], [-470, 'Belgrano'], [-340, 'Moreno'], [-210, 'Alsina'], [-79, 'Hipólito Yrigoyen'],
  [76, 'Rivadavia (calle de las Torres)'], [210, 'Bartolomé Mitre'], [340, 'Perón'], [470, 'Sarmiento'], [600, 'Corrientes'], [731, 'Lavalle'], [862, 'Tucumán'], [993, 'Viamonte'], [1124, 'Córdoba'], [1255, 'Paraguay'], [1386, 'M. T. de Alvear'], [1517, 'Santa Fe'], [1648, 'Arenales'], [1779, 'Juncal']];
export const NORTE_SUR = [ // z del eje, de este a oeste: nombre al sur / al norte de Rivadavia
  [115, 'Balcarce', '25 de Mayo (Santo Cristo)'], [-15, 'Defensa', 'Reconquista'], [-147.5, 'Bolívar', 'San Martín'], [-278, 'Perú', 'Florida'], [-408.5, 'Chacabuco', 'Maipú'], [-539, 'Piedras', 'Esmeralda'], [-669.5, 'Tacuarí', 'Suipacha'], [-800, 'B. de Irigoyen', 'C. Pellegrini'], [-930.5, 'Lima', 'Cerrito'], [-1061, 'Salta', 'Libertad'], [-1191.5, 'S. del Estero', 'Talcahuano'], [-1322, 'San José', 'Uruguay'], [-1452.5, 'Sáenz Peña', 'Paraná'], [-1583, 'V. Ceballos', 'Montevideo'], [-1713.5, 'Solís', 'Rodríguez Peña'], [-1844, 'Entre Ríos (camino de las Tunas)', 'Callao (camino de las Tunas)']];

// ---------- agua y relieve ----------
export const COSTA = [ // de sur a norte
  [-5900, 2300], [-4700, 1750], [-3900, 1250], [-3420, 900], [-3130, 830], [-2700, 800], [-2360, 640], [-2130, 480], [-2020, 405], [-1870, 365], [-1500, 380], [-1130, 372], [-900, 335], [-860, 335], [-500, 325], [-250, 335], [0, 333], [240, 320], [600, 335], [1050, 325], [1230, 312], [1420, 235], [1590, 170], [1810, -40], [1920, -180], [1990, -310], [2170, -470], [2400, -610], [2600, -760], [3000, -1180], [3500, -1720], [4000, -2230], [4300, -2560]];
export const BARRANCA = [ // el borde alto: de la costa sur (Pompeya) hasta Palermo
  hoy(-34.6520, -58.4830), hoy(-34.6490, -58.4660), hoy(-34.6440, -58.4500), hoy(-34.6420, -58.4380), hoy(-34.6440, -58.4250), hoy(-34.6425, -58.4120), hoy(-34.6390, -58.4000), [-2830, -830], [-2690, -690], [-2540, -600], [-2370, -395], [-2160, -95], [-2125, 60], [-2070, 215], [-1930, 200], [-1700, 205], [-1590, 262], [-1500, 200], [-1330, 178], [-1000, 168], [-890, 175], [-500, 180], [-150, 205], [120, 205], [420, 200], [760, 190], [1050, 165], [1200, 5], [1330, 20], [1440, -10], [1560, -120], [1660, -270], [1860, -420], [1920, -550], [1990, -700], [2030, -870], [2070, -1050], [2180, -1225], [2270, -1350], [2340, -1465], [2370, -1590], [2430, -1680], [2610, -1770], [2800, -2540], [3400, -3480], [3860, -4300], [4300, -5050]];
export const RIACHUELO = [hoy(-34.6750, -58.4450), hoy(-34.6690, -58.4360), hoy(-34.6665, -58.4270), hoy(-34.6610, -58.4165), hoy(-34.6580, -58.4050), hoy(-34.6545, -58.3960), hoy(-34.6570, -58.3880), hoy(-34.6600, -58.3800), hoy(-34.6565, -58.3735), hoy(-34.6525, -58.3685), hoy(-34.6470, -58.3640), hoy(-34.6435, -58.3590), [-3560, 560], [-3400, 690], [-3230, 1000]];
export const ARROYOS = [
  { id: 'maldonado', n: 'Arroyo Maldonado', c: 'probable', ancho: 14, nota: 'Trazado por la actual Juan B. Justo, con curvas supuestas. Barrancas de 4 o 5 metros en partes, juncales y lagunas.', p: [hoy(-34.6320, -58.5010), hoy(-34.6285, -58.4940), hoy(-34.6230, -58.4860), hoy(-34.6175, -58.4780), hoy(-34.6130, -58.4710), hoy(-34.6090, -58.4640), hoy(-34.6045, -58.4565), hoy(-34.6000, -58.4510), hoy(-34.5950, -58.4455), hoy(-34.5905, -58.4405), hoy(-34.5850, -58.4345), hoy(-34.5785, -58.4265), hoy(-34.5725, -58.4200), hoy(-34.5660, -58.4130)] },
  { id: 'cildanez', n: 'Arroyo Cildáñez', c: 'supuesto', ancho: 8, nota: 'Curso aproximado. Bajaba al bañado de Flores y al Riachuelo.', p: [hoy(-34.6430, -58.4960), hoy(-34.6450, -58.4800), hoy(-34.6520, -58.4680), hoy(-34.6600, -58.4570), hoy(-34.6680, -58.4400)] },
  { id: 'tercero-medio', n: 'Tercero del Medio (Matorras)', c: 'seguro', ancho: 5, fijo: 1, nota: 'Calcado del plano. En varios tramos el zanjón ocupa la calle misma: Tucumán, Pellegrini, Viamonte, Suipacha y Paraguay. Corría cuando llovía; en seco quedaba barro.', p: [[76, -1440], [230, -1330], [350, -1225], plano(680.0, 244.7), plano(693.3, 244.7), plano(701.7, 247.5), plano(711.7, 249.7), plano(705.8, 252.5), plano(705.0, 260.8), plano(707.5, 266.7), plano(715.8, 268.0), plano(725.8, 272.2), plano(735.0, 277.5), plano(744.2, 285.0), plano(744.2, 295.0), plano(745.8, 304.2), plano(753.3, 306.7), plano(764.2, 306.7), plano(767.5, 311.7), plano(765.8, 320.0), plano(769.2, 325.0), plano(783.3, 326.3), plano(787.5, 330.8), plano(792.5, 340.0), plano(803.3, 345.8), plano(807.5, 350.8), plano(805.8, 370.0), plano(815.8, 383.3), plano(804.2, 391.7), plano(799.2, 406.7), plano(798.3, 433.3), plano(800.0, 455.0), plano(802.5, 471.7)] },
  { id: 'tercero-sur', n: 'Tercero del Sur (zanjón de Granados)', c: 'seguro', ancho: 5, fijo: 1, nota: 'Calcado del plano. Salía al río por la calle Chile y el pasaje San Lorenzo.', p: [plano(482.1, 290.0), plano(482.1, 311.4), plano(491.4, 317.9), plano(504.3, 325.0), plano(506.4, 328.6), plano(503.6, 337.1), plano(504.3, 348.6), plano(510.0, 359.3), plano(504.3, 370.7), plano(497.1, 378.6), plano(493.6, 392.9), plano(488.6, 407.1), plano(480.0, 417.1), plano(477.9, 423.6), plano(482.1, 432.9), plano(490.0, 443.6), plano(491.4, 458.6), plano(482.1, 471.4), plano(476.4, 481.4), [-885, 338]] },
  { id: 'sur-a', n: 'Tercero del Sur, brazo de Venezuela', c: 'seguro', ancho: 3.5, fijo: 1, p: [plano(514.3, 305.7), plano(510.7, 318.6), plano(504.3, 325.0)] }, { id: 'sur-b', n: 'Tercero del Sur, brazo de Venezuela', c: 'seguro', ancho: 3.5, fijo: 1, p: [plano(517.9, 345.0), plano(510.0, 359.3)] },
  { id: 'sur-independencia', n: 'Tercero del Sur, brazo del medio', c: 'seguro', ancho: 4, fijo: 1, nota: 'Calcado del plano: baja entre Independencia y Estados Unidos por una franja sin edificar.', p: [plano(455.7, 294.3), plano(455.7, 307.1), plano(448.6, 318.6), plano(447.1, 344.3), plano(449.0, 368.6), plano(445.0, 384.3), plano(440.4, 404.3), plano(443.6, 414.3), plano(452.1, 420.3), plano(462.1, 419.7), plano(476.4, 422.9), [-893, -36]] },
  { id: 'tercero-constitucion', n: 'Tercero del Sur, brazo de Constitución', c: 'seguro', ancho: 4.5, fijo: 1, nota: 'Calcado del plano; el nacimiento, junto a los corrales del Alto, es supuesto.', p: [[-1935, -1080], [-1890, -900], plano(330.7, 312.1), plano(339.3, 337.1), plano(345.0, 351.4), plano(349.3, 356.4), plano(357.1, 357.1), plano(363.6, 364.3), plano(373.6, 375.0), plano(386.4, 383.6), plano(402.1, 390.0), plano(417.9, 398.6), plano(433.6, 404.3), plano(440.4, 404.7)] },
  { id: 'manso', n: 'Tercero del Norte (Manso)', c: 'probable', ancho: 6, nota: 'Nacía en dos lagunas de Balvanera y salía al norte de la Recoleta, según las calles que da Pulpería Argentina.', p: [[-560, -3000], [-200, -2960], [100, -2800], [470, -2830], [760, -2790], [1050, -2560], [1500, -2560], [1950, -2620], [2330, -2400], [2660, -2330], [3050, -2080], [3330, -1545]] }];
// puentes con nombre o lugar en las fuentes. Ninguna da fecha: en 1806 pueden haber estado o no
const TABLAS = 'Puente de tablas sin baranda, que mantenían el Cabildo y los vecinos. Las fuentes no dan la fecha.';
export const PUENTES = [ // g: 0 si la calle va de norte a sur, 90 si va de este a oeste. Se corre solo hasta donde el agua cruza la calle
  { id: 'p-granados', n: 'Puente de Granados', c: 'probable', p: [-862, -278], g: 0, nota: TABLAS + ' A la altura de Perú y Chile.' }, { id: 'p-beatitas', n: 'Puente de las Beatitas', c: 'probable', p: [-800, -147.5], g: 0, nota: TABLAS + ' En Bolívar, entre México y Chile.' }, { id: 'p-defensa', n: 'Puente de la calle Defensa', c: 'probable', p: [-880, -15], g: 0, nota: TABLAS + ' En el camino al Riachuelo.' },
  { id: 'p-lavalle', n: 'Puente de Lavalle y Libertad', c: 'probable', p: [731, -1020], g: 90, nota: TABLAS + ' Una fuente llama a este Puente de los Suspiros.' }, { id: 'p-suspiros', n: 'Puente de los Suspiros', c: 'supuesto', p: [993, -690], g: 0, nota: 'Pasarela angosta de tablas en Viamonte y Suipacha. Una fuente lo da por hecho a mediados del siglo XIX: el nombre, y quizás el puente, son posteriores a 1806.' }, { id: 'p-matorras', n: 'Puente de Matorras', c: 'probable', p: [1275, -278], g: 0, nota: TABLAS + ' En Paraguay y Florida, el más conocido.' }];
export const LAGUNAS = [ // [x, z, radio x, radio z]
  { n: 'Laguna de Zamudio', c: 'probable', p: [690, -1140, 24, 30] }, { n: 'Laguna del Tercero del Medio', c: 'probable', p: [120, -1435, 30, 45] }, { n: 'Laguna de Constitución', c: 'probable', p: [-1950, -1120, 60, 48] }, { n: 'Lagunas del Manso', c: 'probable', p: [-560, -3010, 45, 60] }, { n: '', c: 'probable', p: [-450, -2900, 35, 40] },
  { n: '', c: 'supuesto', p: [-3900, -2500, 90, 220] }, { n: '', c: 'supuesto', p: [-4500, -5200, 110, 260] }, { n: '', c: 'supuesto', p: [-4100, -6400, 80, 170] }, { n: '', c: 'supuesto', p: [2050, -6200, 45, 80] }];

// ---------- caminos ----------
export const CAMINOS = [
  { id: 'real-oeste', n: 'Camino Real del Oeste', c: 'seguro', ancho: 20, nota: 'Hoy Rivadavia. En la ciudad, calle de las Torres. Entre Miserere y la actual avenida La Plata va en oblicuo. Huellas hondas de carreta, sin piedra.', p: [[76, 115], [76, -1900], [66, -2450], [22, -3127], [-90, -3500], hoy(-34.6125, -58.4155), hoy(-34.6150, -58.4290), hoy(-34.6185, -58.4365), hoy(-34.6205, -58.4415), hoy(-34.6240, -58.4500), hoy(-34.6275, -58.4585), hoy(-34.6295, -58.4640), hoy(-34.6315, -58.4715), hoy(-34.6325, -58.4830), hoy(-34.6345, -58.4900)] },
  { id: 'larga-barracas', n: 'Calle Larga de Barracas', c: 'seguro', ancho: 18, nota: 'Hoy Montes de Oca. Por acá se entraba desde Quilmes, cruzando el puente de Gálvez.', p: [[-2090, -110], [-2260, -290], hoy(-34.6345, -58.3743), hoy(-34.6450, -58.3745), hoy(-34.6535, -58.3737), hoy(-34.6600, -58.3733), [-5900, -500]] },
  { id: 'sola', n: 'Camino al paso de Burgos', c: 'probable', ancho: 14, nota: 'Hacia el vado del Riachuelo, hoy Puente Alsina.', p: [[-1879, -1100], [-2350, -1750], [-2750, -2500], hoy(-34.6440, -58.4080), hoy(-34.6610, -58.4170), [-5900, -4800]] },
  { id: 'recoleta', n: 'Camino a los Recoletos', c: 'seguro', ancho: 14, nota: 'Calcado del plano: la diagonal que llega al convento.', p: [plano(883, 67), plano(905, 95), plano(925, 125), plano(941, 141), plano(960, 160), plano(986, 182)] },
  { id: 'bajo-norte', n: 'Camino del Bajo, a San Isidro', c: 'seguro', ancho: 14, nota: 'Calcado del plano: camino por la ribera con hileras de árboles a los costados. Se inundaba con las crecientes.', p: [[150, 236], [700, 236], [1240, 200], [1480, 130], [1730, -40], [2050, -420], [2560, -950], [3000, -1560], [3500, -2280], [4300, -3350]] },
  { id: 'pie-barranca', n: 'Camino al pie de la barranca', c: 'seguro', ancho: 10, nota: 'Del Retiro a los Recoletos, entre las quintas del bajo y el bañado. Está en el plano de 1805; en el de c. 1800 es la franja vacía entre las quintas y los pastos.', p: [[1986, -340], [2004, -410], [2010, -458], [2054, -604], [2132, -740], [2228, -925], [2318, -1098], [2378, -1208], [2438, -1318], [2494, -1440], [2580, -1530], [2700, -1590], [2860, -1610], [3000, -1560]] },
  { id: 'arriba-norte', n: 'Camino de arriba, a San Isidro', c: 'probable', ancho: 14, nota: 'Hoy Santa Fe y Cabildo: por la tierra alta.', p: [plano(866, 186), plano(867, 135), plano(873, 110), plano(880, 85), plano(885, 60), plano(885, 8), hoy(-34.5850, -58.4150), hoy(-34.5785, -58.4265), hoy(-34.5700, -58.4440)] },
  { id: 'chacarita', n: 'Camino a la Chacarita', c: 'probable', ancho: 12, nota: 'Cruza el Maldonado por un vado: con creciente no se pasaba.', p: [[600, -1844], [640, -2750], [760, -3500], hoy(-34.5990, -58.4320), hoy(-34.5945, -58.4440), hoy(-34.5885, -58.4530), hoy(-34.5760, -58.4720)] },
  { id: 'tunas', n: 'Camino de las Tunas', c: 'probable', ancho: 12, nota: 'Hoy Callao y Entre Ríos: huella de tierra entre cercos de tuna.', p: [[-1900, -1844], [1650, -1844]] }];

// calles entre quintas que no siguen el damero, calcadas del plano: las diagonales de la Recoleta y las del sur
export const SENDAS = [
  [plano(885, 8), plano(885, 60), plano(880, 85), plano(873, 110), plano(867, 135), plano(866, 186)],
  [plano(866, 144), plano(884, 144), plano(903, 159), plano(918, 172)],
  [plano(866, 157), plano(880, 170), plano(905, 190), plano(919, 203), plano(930, 212)],
  [plano(927, 160), plano(940, 173), plano(950, 187), plano(972, 209)],
  [plano(930, 187), plano(941, 201), plano(961, 223)],
  [plano(903, 219), plano(922, 227), plano(946, 245)],
  [plano(923, 127), plano(903, 163), plano(894, 180)],
  [plano(941, 141), plano(905, 192), plano(893, 206)],
  [plano(948, 167), plano(919, 203), plano(892, 234)],
  [plano(952, 187), plano(925, 224), plano(896, 262)],
  [plano(933, 234), plano(912, 265)],
  [plano(891, 226), plano(888, 240), plano(880, 245), plano(866, 245)],
  [plano(890, 234), plano(890, 264), plano(915, 266), plano(932, 273)],
  [plano(258, 270), plano(282, 316), plano(304, 368)],
  [plano(241, 336), plano(280, 316)],
  [plano(313, 333), plano(320, 350)],
  [plano(323, 333), plano(333, 367)],
  [plano(274, 186), plano(274, 202)],
  [plano(207, 184), plano(282, 184)],
  [plano(232, 203), plano(282, 203)]];
// las bajadas al río, entre el Retiro y los Recoletos: siguen las calles de arriba hasta el camino del pie. Las dibujan los planos de 1805 y de 1814
export const BAJADAS = [
  [[1904, -532], [1945, -490], [2009, -446]],
  [[1904, -669], [1975, -655], [2030, -632], [2062, -616]],
  [[2035, -800], [2080, -785], [2115, -762], [2141, -757]],
  [[2073, -1012], [2120, -985], [2185, -925], [2228, -925]],
  [[2262, -1336], [2320, -1285], [2360, -1232], [2386, -1222]],
  [[2338, -1438], [2380, -1385], [2426, -1342], [2447, -1338]],
  [[2375, -1585], [2420, -1530], [2480, -1478], [2524, -1474]]];
SENDAS.push(...BAJADAS);
// las quintas del bajo, entre el pie de la barranca y el camino: [polígono, cultivo, cerco]. El contorno es el del plano de c. 1800, y el de 1814 dibuja las mismas. Qué tenían sembrado es supuesto
export const QUINTAS_BAJO = [
  [[[2400, -1508], [2478, -1448], [2434, -1356], [2382, -1402]], 'pasto', 'tuna'],
  [[[2346, -1326], [2416, -1324], [2376, -1246], [2322, -1296]], 'alfalfa', 'tuna'],
  [[[2240, -1266], [2302, -1262], [2358, -1214], [2310, -1110], [2218, -1160]], 'frutales', 'membrillo'],
  [[[2126, -1108], [2212, -1152], [2302, -1104], [2222, -946], [2186, -935], [2122, -1000]], 'huerta', 'tuna'],
  [[[2076, -972], [2116, -975], [2176, -906], [2204, -896], [2132, -762], [2078, -792]], 'alfalfa', 'tuna'],
  [[[2024, -776], [2078, -776], [2117, -744], [2048, -624], [1985, -650]], 'huerta', 'tuna'],
  [[[1975, -638], [2040, -608], [1992, -462], [1948, -500]], 'huerta', 'tuna']];
// dos casas del filo de la barranca: el plano pone el borde un poco más al este que el juego, y caían en la pendiente. [x, z del calco, cuánto se corren en x]
export const CORRIDAS = [[2042.6, -943.1, -44], [2334.1, -1488.5, -24]];
// los montes sueltos de la barranca que dibuja el plano de 1814: [x, z, cuántos, radio]
export const MONTES = [[2200, -1185, 9, 34], [2085, -1030, 9, 30]];
// ---------- calles de árboles ----------
// Hileras que dibujan los planos de 1805 y de 1814. En medidas del juego: las quintas de atrás de la ciudad quedan a la misma distancia de ella que en el plano, aunque el camino esté acortado.
// t: la especie, que es supuesta. paso: metros entre árboles. camino: a los dos lados de un camino, entre esas dos x, a tantos metros del eje
export const ARBOLEDAS = [
  { id: 'larga', n: 'Calle Larga de Barracas', c: 'seguro', t: 'sauce', paso: 18, camino: 'larga-barracas', x: [-4360, -2790], a: 12.2 },
  { id: 'riachuelo', n: 'Calle de árboles al Riachuelo', c: 'probable', t: 'sauce', paso: 20, p: [[[-4655, -430], [-4655, 130]], [[-4690, -430], [-4690, 130]], [[-4745, -430], [-4745, 130]]] },
  { id: 'cruz', n: 'Quinta de las cuatro calles', c: 'probable', t: 'naranjo', paso: 10, p: [[[1210, -2206], [1210, -2026]], [[1180, -2206], [1180, -2026]], [[1390, -2126], [1224, -2126]], [[1390, -2096], [1224, -2096]], [[1166, -2126], [1014, -2126]], [[1166, -2096], [1014, -2096]]] },
  { id: 'sur', n: 'Quinta del sudoeste', c: 'probable', t: 'naranjo', paso: 11, p: [[[-814, -1962], [-814, -1724]], [[-834, -1962], [-834, -1812]], [[-874, -1862], [-1036, -1862]]] },
  { id: 'centro', n: 'Quinta de la doble hilera', c: 'probable', t: 'naranjo', paso: 11, p: [[[-246, -1968], [-246, -1634]], [[-264, -1968], [-264, -1634]]] }];
// lo que va con ellas: [polígono, cultivo, cerco], y las casas donde terminan, [x, z, ancho, fondo, frente]
export const QUINTAS_ARBOLEDAS = [
  [[[1224, -2214], [1400, -2214], [1400, -2140], [1224, -2140]], 'frutales', 'membrillo'], [[[1224, -2082], [1400, -2082], [1400, -2012], [1224, -2012]], 'huerta', 'membrillo'],
  [[[1006, -2214], [1166, -2214], [1166, -2140], [1006, -2140]], 'alfalfa', 'tuna'], [[[1006, -2082], [1166, -2082], [1166, -2012], [1006, -2012]], 'durazneros', 'tuna'],
  [[[472, -1842], [586, -1842], [586, -1724], [472, -1724]], 'frutales', 'tuna']];
// la calle que queda entre las hileras, sin sembrar: [x0, x1, z0, z1]
export const CALLES_ARBOLEDAS = [[-839, -809, -1985, -1715], [-1042, -866, -1867, -1857], [-269, -241, -1985, -1626]];
// y la huella por el medio
export const HUELLAS_ARBOLEDAS = [[[1195, -2214], [1195, -2114], [1195, -2014]], [[1402, -2111], [1204, -2111], [1006, -2111]], [[-824, -1976], [-824, -1860], [-824, -1745]], [[-255, -1976], [-255, -1804], [-255, -1632]], [[-4672, -470], [-4672, -157], [-4672, 156]]];
export const CASAS_ARBOLEDAS = [[1195, -2008, 26, 8, 'O'], [-4700, 168, 20, 8, 'O']];
// zona de las diagonales: ahí no hay damero
export const DIAGONALES = [plano(867, 143), plano(872, 112), plano(883, 66), plano(941, 140), plano(990, 182), plano(965, 225), plano(935, 275), plano(891, 264), plano(891, 186), plano(867, 186)];
export const QUINTAS_DIAGONALES = [
  [plano(868, 146), plano(884, 145), plano(901, 160), plano(892, 179), plano(880, 169), plano(868, 157)],
  [plano(867, 160), plano(891, 182), plano(886, 186), plano(868, 185)],
  [plano(884, 69), plano(901, 92), plano(898, 107), plano(874, 108)],
  [plano(901, 95), plano(921, 126), plano(903, 157), plano(885, 142), plano(868, 142), plano(874, 110), plano(898, 109)],
  [plano(924, 128), plano(940, 141), plano(918, 170), plano(904, 160)],
  [plano(903, 162), plano(917, 173), plano(905, 189), plano(894, 180)],
  [plano(942, 143), plano(953, 158), plano(940, 173), plano(927, 159)],
  [plano(926, 161), plano(939, 174), plano(919, 201), plano(906, 190)],
  [plano(949, 168), plano(957, 176), plano(951, 186), plano(941, 175)],
  [plano(940, 176), plano(950, 188), plano(941, 200), plano(930, 188)],
  [plano(929, 189), plano(940, 202), plano(933, 211), plano(920, 203)],
  [plano(919, 204), plano(932, 213), plano(924, 224), plano(905, 220)],
  [plano(904, 222), plano(923, 227), plano(896, 260), plano(892, 235)],
  [plano(904, 193), plano(918, 204), plano(892, 232), plano(891, 208)],
  [plano(953, 189), plano(973, 208), plano(962, 222), plano(943, 202)],
  [plano(942, 204), plano(960, 223), plano(947, 244), plano(925, 226)],
  [plano(924, 228), plano(932, 234), plano(911, 264), plano(898, 262)],
  [plano(934, 235), plano(946, 246), plano(936, 268), plano(914, 265)],
  [plano(961, 180), plano(975, 198), plano(972, 206), plano(953, 187)]];

// ---------- plazas, huecos y corrales: polígonos ----------
const caja = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const ABIERTOS = [
  { id: 'plaza-mayor', n: 'Plaza Mayor', t: 'plaza', c: 'seguro', p: caja(-73, 70, -147, -10), piso: caja(-75, 70, -147, 0) }, { id: 'plaza-fuerte', n: 'Plaza del Fuerte', t: 'plaza', c: 'seguro', p: caja(-73, 70, 10, 92), piso: caja(-75, 70, 0, 92) },
  { id: 'monserrat', n: 'Plaza de Monserrat', t: 'plaza', c: 'seguro', nota: 'Media manzana entre Lima y Buen Orden. Carretas y pulperías. La plaza de toros que hubo acá ya estaba demolida.', p: caja(-464, -346, -872, -806) },
  { id: 'concepcion-plaza', n: 'Plaza de la Concepción', t: 'plaza', c: 'seguro', casas: 1, nota: 'Una manzana entera frente a la iglesia. La casa sola del medio está en los planos de c. 1800 y de 1805; no encontré qué era.', p: caja(-1116, -998, -923, -807) },
  { id: 'plaza-nueva', n: 'Plaza Nueva', t: 'plaza', c: 'seguro', nota: 'Media manzana, la del lado de Carlos Pellegrini. Después, mercado del Plata.', p: caja(345, 462, -793, -746) },
  { id: 'alto', n: 'Alto de San Pedro', t: 'plaza', c: 'seguro', nota: 'Hoy plaza Dorrego: parada de las carretas que venían del Riachuelo.', p: caja(-1350, -1290, -80, -22) },
  { id: 'zamudio', n: 'Hueco de Zamudio', t: 'hueco', c: 'seguro', nota: 'Hoy plaza Lavalle: baldío con laguna, de mala fama.', p: caja(606, 856, -1186, -936) },
  { id: 'lorea', n: 'Hueco de Lorea', t: 'hueco', c: 'seguro', limpio: 1, nota: 'Parada de carretas al sur de la calle de las Torres. La calle pasa por el medio: tiene media manzana de cada lado.', p: caja(-72, 68, -1502, -1408) },
  { id: 'engracia', n: 'Hueco de doña Engracia', t: 'hueco', c: 'probable', nota: 'Hoy plaza Libertad.', p: caja(1260, 1380, -1056, -936) },
  { id: 'cabecitas', n: 'Hueco de las Cabecitas', t: 'hueco', c: 'probable', nota: 'Hoy plaza Vicente López. En el plano se ve abierto, con un par de casas.', p: caja(1650, 1800, -1580, -1335) },
  { id: 'corrales-alto', n: 'Corrales del Alto', t: 'corrales', c: 'seguro', limpio: 1, nota: 'Los mataderos del sur, cerca de la actual plaza Constitución. El contorno y las tres casillas son los del plano de 1805.', p: [[-2030, -924], [-1782, -924], [-1782, -794], [-1651, -794], [-1651, -545], [-1770, -545], [-1770, -676], [-2030, -676]] },
  { id: 'sauces', n: 'Hueco de los Sauces', t: 'hueco', c: 'probable', nota: 'Hoy plaza Garay.', p: caja(-1875, -1755, -1710, -1590) },
  { id: 'hueco-oeste', n: 'Hueco del oeste', t: 'hueco', c: 'seguro', nota: 'Descampado que se ve en el plano, cruzado por huellas. No encontré su nombre.', p: caja(-606, -470, -1970, -1530) },
  { id: 'retiro', n: 'Campo del Retiro', t: 'plaza', c: 'seguro', nota: 'Descampado sobre la barranca, con la plaza de toros, el cuartel y el parque de artillería.', p: [[1400, -550], [1650, -545], [1640, -330], [1530, -130], [1425, -30], [1340, -20], [1290, -230], [1390, -420]] },
  { id: 'miserere', n: 'Corrales de Miserere', t: 'corrales', c: 'seguro', nota: 'Matadero y corrales de palo a pique, con cercos de tuna. Acá llegó Liniers el 10 de agosto de 1806.', p: [[42, -2870], [470, -2880], [500, -3290], [330, -3330], [-10, -3290], [30, -3127]] },
  { id: 'campo-norte', n: 'Campo abierto', t: 'hueco', c: 'seguro', nota: 'Claro grande que se ve arriba en el plano, con ranchos sueltos y huellas.', p: caja(480, 1120, -2745, -2385) },
  { id: 'plaza-flores', n: 'Plaza de Flores', t: 'plaza', c: 'probable', nota: 'LICENCIA: en julio de 1806 era un potrero donado para la plaza, con unos ranchos cerca. En el juego ya está el pueblo.', p: [[-1780, -8600], [-1660, -8600], [-1660, -8480], [-1780, -8480]] },
  { id: 'corral-flores', n: 'Corrales de Flores', t: 'corrales', c: 'probable', nota: 'Manzana donada para corrales y mataderos.', p: [[-2150, -8480], [-2030, -8480], [-2030, -8360], [-2150, -8360]] }];

// en las plazas no queda ninguna casa del plano; con casas: 1 sí, y en un hueco con limpio: 1 tampoco
// los atrios: abiertos a la calle y sin casas delante. Se ven en los planos de c. 1800 y de 1814 como una muesca en la manzana
ABIERTOS.push(...[['capuchinas', 'las Capuchinas', -239, -215.5, -585, -544.5], ['san-miguel', 'San Miguel', 172, 201.5, -664.5, -634], ['piedad', 'la Piedad', 171, 201.5, -1492, -1457.8], ['socorro', 'el Socorro', 1758, 1772.5, -642, -608], ['monserrat-iglesia', 'Monserrat', -463.2, -455, -1018, -986], ['catalinas', 'Santa Catalina', 998.5, 1030, -142.5, -108]].map(([id, n, ...c]) => ({ id: 'atrio-' + id, n: 'Atrio de ' + n, t: 'atrio', c: 'seguro', p: caja(...c) })));
// manzanas que en el plano de c. 1800 están a medio hacer y en los de 1805 y 1814 ya tienen casas en todo el borde: [x, z] de su esquina sudoeste
// casas que están en el plano de 1805 y no en el de c. 1800: las tres casillas de los mataderos. [x, z, ancho, fondo, qué]
export const CASILLAS = [[-1998, -842, 7, 9, 'rancho'], [-1998, -765, 7, 9, 'rancho'], [-1998, -694, 7, 9, 'rancho']];
export const EDIFICADAS = [[-470, -930], [-340, -930], [338, -800]];

// los dos frentes que dan a la plaza por el sur, donde los tiene el juego: de = donde caería el damero, a = donde está el frente, z = desde y hasta dónde
export const FRENTES = [
  { z: [-142, -20.5], de: -84.5, a: -75, manzana: [[-204, -142], [-75, -142], [-75, -20], [-204, -20]] },
  { z: [-9.5, 54], de: -84.5, a: -72, manzana: [[-204, -9.5], [-73.2, -9.5], [-70, 54], [-84.5, 70], [-84.5, 109.5], [-204, 109.5]], calle: [70, 115] }];
// el mercado de la Plaza del Fuerte, igual que en el juego (blender/plaza.py): [x, z, ancho, fondo, giro, qué es]
export const MERCADO = [[33, 33, 9.5, 4.6, 18, 'rancho'], [42, 27.5, 7, 5.5, 14, 'rancho'], [-52, 40, 7, 4.4, -60, 'rancho'],
  ...[[-4, 22, 5], [5, 24.5, -10], [-20, 20.5, 3], [-36, 20.5, -4], [16, 22.5, 8], [26, 21, -3], [-28, 36, 30], [-6, 33, 170]].map(([x, z, g]) => [x, z, 2.6, 2, g, 'toldo']),
  ...[0, 1, 2, 3, 4, 5].map(i => [-61.5, -36 - i * 13, 2.8, 2, 90, 'toldo'])];

// ---------- edificios y lugares con nombre: p = centro, m = [norte-sur, este-oeste] en metros, g = giro en grados ----------
// t: iglesia, publico, casa, quinta, chacra, pulperia, horno, puente. tarde = se pone encima de la manzana ya hecha y las casas vecinas se corren
// hacia: a qué calle da el frente (N, S, E, O). patio: lo mismo, para los conventos y hospitales de cuatro alas alrededor de un patio: las alas van con las casas
export const LUGARES = [
  { id: 'fuerte', n: 'El Fuerte', t: 'publico', c: 'seguro', nota: 'El mismo contorno que usa el juego (datos.js).', p: [0, 165], m: [214, 142], poli: [[-71.89,97.86],[-42.36,102.68],[-40.47,115.73],[56.78,113.36],[56.19,99.96],[99.11,95.04],[90.11,136.91],[81.13,137.9],[83.27,189.37],[94.23,189.16],[103.33,237.23],[50.44,233.35],[49.02,219.47],[-60.03,220.28],[-60.74,234.68],[-110.96,233.69],[-94.17,197.39],[-83.34,199.14],[-68.03,128.53],[-75.43,126.22]] },
  { id: 'recova', n: 'Recova', t: 'publico', c: 'seguro', p: [0, 0], m: [131, 18] },
  // la única pulpería del centro que ya está en el juego: esquina en x = -75, z = -20, y se mete 8,2 m hacia el oeste y 7,4 hacia el sur (mundo/pulperia/cajas.js)
  { id: 'pulperia-plaza', n: 'Pulpería de la Plaza', t: 'pulperia', c: 'supuesto', tarde: 1, nota: 'La del juego: se puede entrar de noche. Que hubiera pulperías en las esquinas es seguro; que hubiera una justo en esta, no.', p: [-78.7, -24.1], m: [7.4, 8.2] },
  { id: 'altos-escalada', n: 'Altos de Escalada', t: 'casa', c: 'probable', tarde: 1, nota: 'Casa de altos con arcos, frente a la Plaza del Fuerte. Misma posición que en el juego.', p: [-86.6, 22.6], m: [30, 63.8], g: -2.6 },
  { id: 'cabildo', n: 'Cabildo', t: 'publico', c: 'seguro', p: [-31, -176], m: [60, 50] },
  { id: 'catedral', n: 'Catedral', t: 'iglesia', c: 'seguro', nota: 'Sin fachada en 1806.', p: [112, -113], m: [60, 33] },
  { id: 'san-ignacio', n: 'San Ignacio', t: 'iglesia', c: 'seguro', p: [-232, -178], m: [22, 52] },
  { id: 'colegio', n: 'Real Colegio de San Carlos', t: 'publico', c: 'probable', p: [-288, -183], m: [76, 60] },
  { id: 'rancheria', n: 'Cuartel de la Ranchería', t: 'publico', c: 'probable', p: [-235, -305.5], m: [40, 45] },
  { id: 'imprenta', n: 'Imprenta de Niños Expósitos', t: 'publico', c: 'probable', nota: 'Desde 1783, en la esquina de Perú y Alsina.', p: [-230, -257], m: [30, 30] },
  { id: 'san-francisco', n: 'San Francisco', t: 'iglesia', c: 'seguro', nota: 'Al este de Defensa y al sur de Alsina, con el atrio en la esquina, como en el plano de 1867 (números 43 y 44). El frente mira al norte.', p: [-262, 4], m: [56, 24] },
  { id: 'san-roque', n: 'San Roque', t: 'iglesia', c: 'seguro', nota: 'Capilla sobre el atrio de San Francisco: el frente mira al oeste. Número 43 del plano de 1867.', p: [-223, 34], m: [14, 38] },
  { id: 'santo-domingo', n: 'Santo Domingo', t: 'iglesia', c: 'seguro', nota: 'El frente mira al norte, a la calle Belgrano. En 1806 tenía una sola torre, la del este.', p: [-517, 7], m: [56, 26] },
  { id: 'merced', n: 'La Merced', t: 'iglesia', c: 'seguro', nota: 'El frente mira al oeste, a la calle Reconquista.', p: [360, 17], m: [24, 50] },
  { id: 'comedias', n: 'Coliseo Provisional', t: 'publico', c: 'probable', nota: 'Teatro, de 1804, frente a la Merced. Lote de 20 varas y media por 45, sin revocar, con un portón de pino.', p: [324.5, -39], m: [17, 38] },
  { id: 'catalinas', n: 'Santa Catalina', t: 'iglesia', c: 'probable', hacia: 'O', nota: 'Al este de San Martín y al norte de Viamonte, con el atrio en la esquina.', p: [1014, -81], m: [30, 52] },
  { id: 'catalinas-claustro', n: 'Convento de Santa Catalina', t: 'publico', c: 'probable', patio: 'E', nota: 'El claustro de las monjas, detrás de la iglesia. Que estaba ahí es seguro; la medida es supuesta.', p: [1062, -62], m: [60, 62] },
  { id: 'san-miguel', n: 'San Miguel', t: 'iglesia', c: 'seguro', hacia: 'N', nota: 'Esquina de Bartolomé Mitre y Suipacha, con el atrio en la esquina.', p: [149, -650], m: [44, 24] },
  { id: 'san-nicolas', n: 'San Nicolás', t: 'iglesia', c: 'seguro', p: [626, -838], m: [24, 48] },
  { id: 'piedad', n: 'La Piedad', t: 'iglesia', c: 'seguro', hacia: 'N', nota: 'Con el atrio sobre Bartolomé Mitre.', p: [148, -1472], m: [44, 24] },
  { id: 'socorro', n: 'El Socorro', t: 'iglesia', c: 'seguro', hacia: 'N', nota: 'Sobre Juncal, cerca de Suipacha.', p: [1735, -625], m: [44, 22] },
  { id: 'capuchinas', n: 'Las Capuchinas', t: 'iglesia', c: 'seguro', hacia: 'N', nota: 'Hoy San Juan Bautista, en Alsina y Piedras, con el atrio en la esquina.', p: [-264, -561], m: [48, 24] },
  { id: 'capuchinas-claustro', n: 'Convento de las Capuchinas', t: 'publico', c: 'probable', patio: 'E', nota: 'El claustro de las monjas, al lado de la iglesia. La medida es supuesta.', p: [-311, -577], m: [44, 62] },
  { id: 'monserrat-iglesia', n: 'Monserrat', t: 'iglesia', c: 'seguro', hacia: 'S', nota: 'Sobre Belgrano, entre Lima y Salta.', p: [-425, -1002], m: [58, 26] },
  { id: 'concepcion', n: 'La Concepción', t: 'iglesia', c: 'seguro', hacia: 'N', nota: 'Mira al norte, a Independencia; la plaza le queda al oeste.', p: [-1037, -700], m: [60, 24] },
  { id: 'ejercicios', n: 'Casa de Ejercicios', t: 'publico', c: 'seguro', patio: 'N', nota: 'De la beata Antonia de Paz y Figueroa, empezada hacia 1795. En Independencia, entre Lima y Salta.', p: [-1042, -1026], m: [86, 58] },
  { id: 'san-telmo', n: 'San Pedro Telmo', t: 'iglesia', c: 'seguro', hacia: 'N', nota: 'En Humberto I, al este de Defensa. Mira al norte.', p: [-1419, 47], m: [56, 26] },
  { id: 'residencia', n: 'La Residencia', t: 'publico', c: 'seguro', patio: 'N', nota: 'Al lado de San Telmo: hospital de hombres de los betlemitas y cárcel de mujeres.', p: [-1428, 11], m: [74, 40] },
  { id: 'betlemitas', n: 'Hospital de los Betlemitas', t: 'publico', c: 'seguro', patio: 'O', nota: 'El primero que tuvieron, en Defensa y México. El mayor ya era el de la Residencia.', p: [-766, 24], m: [57, 67] },
  { id: 'hospital-mujeres', n: 'Hospital de Mujeres', t: 'publico', c: 'probable', p: [150, -564], m: [45, 40] },
  { id: 'consulado', n: 'Real Consulado', t: 'publico', c: 'probable', nota: 'San Martín 137, en la vereda este, donde está el Banco Provincia. Solar propio de 1.750 m² desde 1805.', p: [280, -117], m: [35, 50] },
  { id: 'aduana', n: 'Aduana', t: 'publico', c: 'seguro', nota: 'La Aduana Vieja: Belgrano entre Balcarce y el río. 65 m de frente por 84 de fondo.', p: [-517.5, 153.5], m: [84, 65] },
  { id: 'virreina', n: 'Casa de la Virreina Vieja', t: 'casa', c: 'seguro', nota: 'Esquina noroeste de Perú y Belgrano. Pretil calado y escudo sobre la puerta.', p: [-450, -303], m: [28, 40] },
  { id: 'marco', n: 'Café de Marco', t: 'casa', c: 'probable', p: [-194, -163], m: [22, 24] },
  { id: 'tres-reyes', n: 'Fonda de los Tres Reyes', t: 'casa', c: 'probable', nota: 'Acá pararon oficiales ingleses en junio de 1806.', p: [98, 100], m: [26, 22] },
  { id: 'toros', n: 'Plaza de toros', t: 'publico', c: 'seguro', nota: 'De ladrillo, inaugurada el 14 de octubre de 1801.', p: [1500, -330], m: [78, 78], redondo: 1 },
  { id: 'cuartel-retiro', n: 'Cuartel del Retiro', t: 'publico', c: 'seguro', nota: 'Posición calcada del plano.', p: [1600, -240], m: [30, 90], g: 35 },
  { id: 'recoletos', n: 'Recoletos y el Pilar', t: 'iglesia', c: 'seguro', nota: 'Convento franciscano, con huerta cercada.', p: [2420, -1755], m: [36, 100], g: 45 },
  { id: 'balvanera', n: 'Balvanera', t: 'iglesia', c: 'seguro', nota: 'Capilla y hospicio franciscano, 1797-1799.', p: [232, -2640], m: [34, 40] },
  { id: 'gonzalez-varela', n: 'Casa de González Varela, "Miserere"', t: 'pulperia', c: 'seguro', nota: 'Casa de alto con dos patios, pulpería, cuartos para troperos y horno de ladrillos.', p: [112, -2690], m: [52, 60] },
  { id: 'white', n: 'Quinta que fue de Liniers', t: 'quinta', c: 'probable', nota: 'Después de White.', p: [-250, -3850], m: [24, 34] },
  { id: 'valente', n: 'Quinta de Dos Santos Valente', t: 'quinta', c: 'probable', nota: 'Quinta grande con capilla. El camino la bordea.', p: [-240, -4750], m: [34, 30] },
  { id: 'lezama', n: 'Quinta de Gallego y Valcárcel', t: 'quinta', c: 'probable', nota: 'Hoy parque Lezama, en el borde de la barranca.', p: [-2010, 60], m: [24, 34] },
  { id: 'convalecencia', n: 'La Convalecencia', t: 'publico', c: 'probable', patio: 'E', nota: 'Chacra y hospicio de los betlemitas, arriba de la barranca. Calcada del plano de Cerviño, de 1814.', p: [-3150, -1275], m: [80, 54] },
  { id: 'santa-lucia', n: 'Capilla de Santa Lucía', t: 'iglesia', c: 'probable', p: hoy(-34.6365, -58.3750), m: [12, 26] },
  { id: 'galvez', n: 'Puente de Gálvez', t: 'puente', c: 'seguro', nota: 'De madera. Por acá entraron los ingleses en junio de 1806.', p: hoy(-34.6566, -58.3735), m: [70, 9] },
  { id: 'burgos', n: 'Paso de Burgos', t: 'puente', c: 'probable', nota: 'Vado, sin puente.', p: hoy(-34.6610, -58.4168), m: [50, 12] },
  { id: 'chacarita', n: 'Chacarita de los Colegiales', t: 'chacra', c: 'probable', nota: 'Chacra del Colegio de San Carlos: casas con galería de arcos, patio, capilla, graneros y hornos. Acá paró Liniers el 9 de agosto.', p: hoy(-34.5890, -58.4560), m: [70, 80] },
  { id: 'capilla-flores', n: 'Capilla de San José de Flores', t: 'iglesia', c: 'probable', nota: 'LICENCIA: se empezó en noviembre de 1806, así que en julio y agosto no estaba. Unos 10 metros, con el frente al este.', p: [-1880, -8545], m: [6, 11] },
  { id: 'casa-flores', n: 'Casa de la chacra de Flores', t: 'chacra', c: 'probable', nota: 'De Ramón Francisco Flores. Lugar supuesto, cerca del camino.', p: [-1960, -8400], m: [28, 24] },
  { id: 'millan', n: 'Quinta de Millán', t: 'quinta', c: 'probable', nota: 'Cuatro cuadras zanjeadas y cercadas. Lugar supuesto.', p: [-1690, -8720], m: [18, 22] },
  { id: 'pulperia-almagro', n: 'Pulpería', t: 'pulperia', c: 'supuesto', p: [-505, -5180], m: [9, 16] },
  { id: 'pulperia-flores', n: 'Pulpería de campo', t: 'pulperia', c: 'supuesto', nota: 'Rancho de barro y paja, con un trapo de color en la punta de una caña.', p: [-1850, -8240], m: [8, 15] },
  { id: 'pulperia-larga', n: 'Pulpería de la calle Larga', t: 'pulperia', c: 'supuesto', p: [-3900, -375], m: [8, 16] },
  { id: 'horno-1', n: 'Hornos de ladrillo', t: 'horno', c: 'supuesto', p: [-1450, -2300], m: [26, 18] }, { id: 'horno-2', n: 'Horno de ladrillo', t: 'horno', c: 'supuesto', p: [1330, -2580], m: [20, 16] }];

// ranchos sueltos junto a la futura plaza de Flores (3 a 8 en 1806; supuesto)
export const RANCHOS_FLORES = [[-1925, -8630], [-1880, -8330], [-1935, -8300], [-1770, -8420], [-1960, -8690]];

// rótulos grandes: [texto, x, z, tamaño en metros, giro]
export const ROTULOS = [['RÍO DE LA PLATA', 700, 930, 300, 90], ['PAMPA', 3650, -9100, 300, 0], ['BAÑADO DE FLORES', -4650, -6900, 230, 0], ['BAÑADOS DEL RIACHUELO', -4400, -2350, 135, 0], ['BARRACAS', -2620, 330, 150, 0], ['CHACRAS DE FLORES', -700, -8500, 200, 0], ['QUINTAS', 1650, -2150, 0, 0], ['ALMAGRO', 900, -4850, 150, 0], ['CABALLITO', -200, -6500, 150, 0], ['PALERMO', 3500, -2950, 170, 0]];

// ---------- lo que en el juego va en otro lado ----------
// Medidas del juego, con el camino ya acortado (ver acortar.mjs). Lo que no está acá se corre solo.
export const JUEGO = { z0: -5000,
  arroyos: { manso: [[-560, -2217], [-200, -2177], [100, -2030], [470, -2040], [760, -2000], [1050, -1790], [1350, -1780], [1620, -2050], [1950, -2380], [2330, -2300], [2660, -2230], [3050, -2060], [3330, -1545]] },
  caminos: { tunas: [[-1900, -1714], [1650, -1714]],
    'real-oeste': [[76, 115], [76, -1714], [66, -1950], [22, -2344], [-54, -2580], [-90, -2680], [-151, -2925], [-255, -3063], [-313, -3155], [-415, -3311], [-520, -3470], [-605, -3620], [-655, -3740], [-668, -3840], [-672, -3960], [-720, -4200], [-848, -4565], [-894, -5625]] },
  abiertos: { 'hueco-oeste': [[-606, -1714], [-470, -1714], [-470, -1530], [-606, -1530]], 'plaza-flores': [[-657, -3887], [-545, -3887], [-545, -3787], [-655, -3787]] },
  rotulos: { 'PAMPA': [3050, -4600], 'CHACRAS DE FLORES': [150, -4350], 'CABALLITO': [420, -3200], 'ALMAGRO': [1000, -2700], 'PALERMO': [3400, -2950], 'BAÑADO DE FLORES': [-3350, -4150], 'BAÑADOS DEL RIACHUELO': [-4400, -2050] },
  lugares: { 'horno-1': [-1450, -1640], 'capilla-flores': [-692, -3830] },
  // las dos quintas con nombre, con su monte y su cerco: [polígono, cultivo, cerco]
  quintas: [[[[-92, -2740], [45, -2740], [40, -2900], [-128, -2900]], 'durazneros', 'pita'], [[[-32, -2570], [140, -2570], [140, -2728], [-84, -2728]], 'durazneros', 'membrillo'], [[[-195, -2960], [-308, -3120], [-470, -3120], [-440, -2960]], 'frutales', 'pita'], [[[-98, -2600], [-125, -2745], [-265, -2745], [-265, -2600]], 'frutales', 'tuna']],
  // Flores con pueblo, a pedido de facu: en julio de 1806 había unos ranchos y nada más. Alrededor de la plaza y sobre el camino: [x, z, largo en x, largo en z, qué es]
  // las casas del bajo, entre la Plaza y el río: esa parte se hizo a mano y no sale del calco. [x, z, ancho, fondo, qué]
  bajo: [[-453, 158, 8.2, 10.9, 'rancho'], [-398, 129, 8.8, 8.3, 'casa'], [-359, 148, 17.5, 19.4, 'casa'], [-333, 148, 6.7, 10.2, 'rancho'], [-299, 205, 5.5, 8.8, 'rancho'], [-276, 133, 7.8, 9.7, 'casa'], [-258, 201, 7.8, 8.5, 'rancho'], [-243, 154, 8.7, 7.4, 'rancho'], [-176, 175, 7.7, 8.3, 'casa'], [-141, 129, 9, 10.9, 'rancho'], [-141, 194, 6, 8.2, 'casa'], [-120, 167, 5.8, 8.3, 'rancho'], [-60, 274, 6.6, 7.8, 'casa'], [-10, 279, 8.8, 9.6, 'rancho'], [37, 275, 7.1, 7.9, 'rancho'], [144, 209, 8.9, 8, 'casa'], [162, 131, 14.1, 21.6, 'casa'], [221, 193, 12.1, 14.8, 'casa'], [308, 184, 5.7, 10.9, 'rancho'], [338, 225, 6.9, 8.4, 'rancho'], [349, 173, 8.2, 12, 'rancho'], [354, 223, 8.8, 10.2, 'rancho'], [383, 178, 8.9, 11, 'casa'], [394, 134, 8.6, 11.8, 'casa'], [420, 182, 5.4, 10.2, 'casa']],
  flores: [[-532, -3870, 9, 18, 'casa'], [-532, -3838, 5.5, 10, 'rancho'], [-532, -3806, 9, 15, 'casa'], [-560, -3776, 10, 9, 'casa'], [-606, -3776, 8, 5, 'rancho'], [-560, -3898, 11, 9, 'casa'], [-618, -3898, 9, 5, 'rancho'], [-697, -3780, 9, 17, 'casa'], [-693, -3742, 5, 9, 'rancho'], [-700, -3896, 9, 14, 'casa'], [-705, -3942, 5, 9, 'rancho']] };
