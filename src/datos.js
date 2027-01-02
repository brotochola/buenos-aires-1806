// Lo que comparten los tres hilos: medidas de la plaza, vistas, fuentes y las columnas que viajan entre ellos.
import { columnas } from './sonido/columnas.js';
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const suave = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// ---------- planta del Fuerte (contorno exterior) y puente, sale de planta.json ----------
export const FUERTE = [[-71.89,97.86],[-42.36,102.68],[-40.47,115.73],[56.78,113.36],[56.19,99.96],[99.11,95.04],[90.11,136.91],[81.13,137.9],[83.27,189.37],[94.23,189.16],[103.33,237.23],[50.44,233.35],[49.02,219.47],[-60.03,220.28],[-60.74,234.68],[-110.96,233.69],[-94.17,197.39],[-83.34,199.14],[-68.03,128.53],[-75.43,126.22]];
export const PUENTE = { x0: 6.6, x1: 11.0, z0: 101, z1: 118, z2: 121 }; // las tablas y el pasaje de la puerta, a .12 del suelo; de z1 a z2 baja hasta el patio (pasaje(), en dibujo/arreglos.js)
export const BANDERA = [82.33, 123.98];

// ---------- vistas ----------
export const VISTAS = [
  { id: 'gente', n: 'Entre la gente', p: [10.5, 1.7, 27.5], a: [-6, 1.5, 22], f: 58 },
  { id: 'mercado', n: 'El mercado', p: [15, 1.7, 47], a: [-11, 6.2, 9], f: 60 },
  { id: 'arco', n: 'Bajo el arco', p: [1.2, 1.9, 7.5], a: [-1.5, 6.5, -60], f: 62 },
  { id: 'cabildo', n: 'Cabildo', p: [-22, 1.7, -112], a: [-31, 8.5, -152], f: 62 },
  { id: 'tunel', n: 'Túnel del Cabildo', p: [-31, 1.68, -155.3], a: [-31, 1.7, -140], f: 62, boca: 'cabildo' }, // boca: el boton baja al tunel (mundo/tuneles/trazado.js)
  { id: 'catedral', n: 'Catedral', p: [36, 1.7, -82], a: [95, 11, -114], f: 62 },
  { id: 'calle', n: 'Vereda norte', p: [76.4, 1.72, -90], a: [79.6, 2.9, -52], f: 64 },
  { id: 'rio', n: 'Desde la playa', p: [-52, -6, 282], a: [6, 4, 214], f: 62 },
  { id: 'puerto', n: 'El desembarco', p: [50, -6.1, 291], a: [32, -6.9, 311], f: 60 },
  { id: 'fuerte', n: 'Puerta del Fuerte', p: [-6, 1.7, 66], a: [12, 4, 118], f: 60 },
  { id: 'francisco', n: 'San Francisco', p: [-206, 1.7, -18], a: [-236, 9, 2], f: 66 },
  { id: 'domingo', n: 'Santo Domingo', p: [-467, 1.7, -17], a: [-491, 9, 6], f: 66 },
  { id: 'camino', n: 'Camino Real', p: [66, 1.9, -1780], a: [40, -1, -2010], f: 62 },
  { id: 'miserere', n: 'Corrales de Miserere', p: [62, -3, -2104], a: [96, -2.6, -2140], f: 62 },
  { id: 'matadero', n: 'Enlazando en Miserere', p: [262, .13, -2171], a: [259.5, -.4, -2159.3], f: 62 },
  { id: 'vado', n: 'Vado del zanjón', p: [78, -.35, -1392], a: [77, -2.4, -1439], f: 62 },
  { id: 'puente', n: 'Puente de tablas', p: [-908, 1.65, -14.2], a: [-890, .3, -15.4], f: 62 },
  { id: 'campo', n: 'Pulpería de campo', p: [-682, 17.3, -3562], a: [-696, 17.4, -3536], f: 60 },
  { id: 'flores', n: 'Plaza de Flores', p: [-618, 14, -3800], a: [-690, 15, -3829], f: 60 },
  { id: 'aire', n: 'Desde el aire', p: [150, 125, 285], a: [0, 0, 25], f: 42, orb: 1 },
  { id: 'planta', n: 'En planta', p: [0, 430, 41], a: [0, 0, 40], f: 42, orb: 1 },
];

// ---------- qué es dato y qué supuesto ----------
export const FUENTES = [
  ['recova', 'Recova', 0, 'Largo y fondo del plano de 1867; frente según Vidal.', 'mercado'],
  ['fuerte', 'Fuerte', 1, 'Planta del plano de 1800. Las alturas son supuestas.', 'fuerte'],
  ['cabildo', 'Cabildo', 1, 'Once arcos y torre según Vidal. Medidas estimadas.', 'cabildo'],
  ['tunel', 'Túneles del Cabildo', 1, 'El trazado sale del plano de 1936 y la forma, de la excavación de 1991. El lugar del calabozo y cómo se une al túnel son supuestos.', 'tunel'],
  ['tuneles', 'Túneles bajo la plaza', 2, 'Una licencia: nadie encontró el que une el Cabildo con San Ignacio, la Catedral y el Fuerte. Las galerías de San Ignacio existen; su lugar exacto y sus medidas son probables.', 'tunel'],
  ['catedral', 'Catedral', 1, 'Sin fachada, según Vidal. Medidas estimadas.', 'catedral'],
  ['casas', 'Casas', 2, 'Las calles salen del plano de c. 1809. Cada casa es inventada, salvo el lugar de las que tienen nombre: Consulado, Aduana, Real Colegio y otras.', 'aire'],
  ['iglesias', 'Iglesias', 2, 'San Francisco y San Roque, según el plano de 1867. San Ignacio, Santo Domingo y La Merced, en la cuadra donde están hoy. Las formas son supuestas.', 'aire'],
  ['camino', 'Camino Real', 1, 'El trazado y las calles salen de los planos de 1800 a 1867. El ancho es supuesto.', 'camino'],
  ['arroyos', 'Zanjones', 1, 'Por dónde corrían, según los planos. La hondura, los vados y las orillas son supuestos.', 'vado'],
  ['quintas', 'Quintas y chacras', 2, 'La división de la tierra sigue el plano de c. 1809. Cada quinta, cerco y rancho es inventado.', 'campo'],
  ['flores', 'Flores', 2, 'La plaza y la capilla son una licencia: en julio de 1806 había unos ranchos, y la capilla se empezó en noviembre.', 'flores'],
  ['mercado', 'Mercado', 1, 'Ranchos y toldos según Vidal, que dibujó diez años después.', 'mercado'],
];
export const TONO = ['#3f7d4e', '#d39a2c', '#b8452a'];

// ---------- columnas: que dato escribe cada hilo y quien lo lee ----------
// sab-polyfill junta las columnas que van de un hilo a otro en un SharedArrayBuffer con tres lugares: uno lo llena el que escribe, otro lo mira el que lee y el del medio espera.
// commit() y pull() cambian el propio por el del medio: nadie espera a nadie, y nunca se lee un paso a medio escribir. Nada llega solo: el que lee llama a pull().
export const MAXG = 420, MAXC = 256, DE_CALLE = 80; // personas y objetos sueltos, como maximo. DE_CALLE: cuantas de esas personas andan por las calles, cerca del que juega (calles.js)
export const CHOCAN = 32; // cuerpos del puerto con los que se choca, como maximo (mundo/playa/puerto.js)
export const MAXV = 24, VE = { S: 0, MS: 1, CAB: 2, POR: 17, TURNO: 0, CUAL: 1, CLIP: 2, T: 3, ANTES: 4, T_ANTES: 5, MEZ: 6, VEL: 7, X: 8, Z: 9, GIRO: 10, VX: 11, VZ: 12, VG: 13, CAB_GIRA: 14, CAB_SUBE: 15, TALLE: 16 }; // S y MS: la hora que se esta dibujando. Despues, POR numeros por cuerpo. TURNO: cambia cuando el cuerpo pasa a otra persona; 0 si no lo usa nadie
export const DE_GENTE = 24, MAXB = 64 + DE_GENTE, PORB = 7; // los animales con los que se choca: cuantos a la vez, como maximo, y cuantos numeros por cada uno: el medio del cuerpo (x y z), el giro, y medio ancho, medio alto y medio largo. El que tiene el medio ancho en cero no esta (mundo/animales/bultos.js)
export const COLUMNAS = {
  mando: { len: 24, type: 'f32', writer: 'main', readers: ['fisica', 'pinta'] },            // teclas, mirada y modo (indices en M)
  reloj: { len: 3, type: 'f32', writer: 'fisica', readers: ['pinta'] },                    // hora del paso (segundos, milisegundos) y ultimo salto de vista atendido
  ojo: { len: 4, type: 'f32', stride: 4, writer: 'fisica', readers: ['pinta'] },           // ojos del que camina
  yo: { len: 4, type: 'f32', stride: 4, writer: 'fisica', readers: ['pinta'] },            // en tercera persona: hacia donde mira el cuerpo, a que velocidad va, si esta en el aire y cuanto se puede alejar la camara (0 a 1)
  proeza: { len: 4, type: 'f32', stride: 4, writer: 'fisica', readers: ['pinta'] },        // caer, reponerse y trepar (proezas.js): cual es, por que segundo va y su numero, que cambia con cada una
  muneco: { len: 80, type: 'f32', stride: 4, writer: 'fisica', readers: ['pinta'] },       // el cuerpo cuando cae como un muñeco (muneco.js): once piezas de 7 numeros, y cuanto se corre el cuerpo de donde cuelga la camara (x, z)
  postura: { len: 84, type: 'f32', writer: 'pinta', readers: ['fisica'] },                  // de ida: la postura con que se lo esta dibujando, para arrancar la caida. Si sirve (0 o 1), donde estaba (x, y, z) y las once piezas
  gente: { len: MAXG * 4, type: 'f32', stride: 4, writer: 'fisica', readers: ['pinta'] },  // x y z giro
  hace: { len: MAXG * 4, type: 'i16', stride: 4, writer: 'fisica', readers: ['pinta'] },   // que hace cada uno, cuantas veces empezo algo, con quien charla y si es el que habla (haceres.js)
  carro: { len: 4, type: 'f32', stride: 4, writer: 'fisica', readers: ['pinta'] },         // la carreta en viaje: x y z giro
  cosas: { len: MAXC * 7, type: 'f32', stride: 7, writer: 'fisica', readers: ['pinta'] },  // x y z + cuaternion
  fruta: { len: 15721, type: 'f32', writer: 'fisica', readers: ['pinta'] },                // la mercaderia que alguien desparramo: LARGO, en mundo/plaza/patadas.js
  tirados: { len: 1025, type: 'f32', writer: 'fisica', readers: ['pinta'] },               // los troncos, las piedras y los leños de alrededor: LARGO, en mundo/oeste/tirados.js
  gritos: { len: 12, type: 'f32', stride: 4, writer: 'pinta', readers: ['main'] },         // donde va escrito cada uno de los tres gritos: x, y, talle y borde (src/pagina/gritos.js)
  vestidos: { len: VE.CAB + MAXV * VE.POR, type: 'f32', writer: 'pinta', readers: ['fisica'] }, // los que estan cerca y llevan ropa con fisica: quien, donde y en que momento de que animacion (indices en VE)
  puerto: { len: CHOCAN * 5, type: 'f32', stride: 5, writer: 'pinta', readers: ['fisica'] }, // las carretillas, los botes y los que trabajan en la playa: x y z giro y que es (0: nada)
  bichos: { len: MAXB * PORB, type: 'f32', stride: PORB, writer: 'pinta', readers: ['fisica'] },  // los animales y la gente del campo que estan cerca, para no atravesarlos. Los ultimos DE_GENTE lugares son de la gente
  sitio: { len: 32, type: 'f32', writer: 'fisica', readers: ['main'] },                    // cuatro veces por segundo: posicion para guardar y medidas
  ...columnas('pinta', 'sonido'),                                                           // lo que suena y desde donde se escucha (src/sonido/columnas.js). Lo lee el hilo del audio
  medidas: { len: 48 + 1 + 240, type: 'f32', writer: 'pinta', readers: ['main'] },         // dos veces por segundo: cuadros, tiempos, dibujos, y cuanto tardo cada uno de los ultimos cuadros (T_PERFIL)
};
export const M = { MODO: 0, YAW: 1, PIT: 2, F: 3, L: 4, U: 5, CORRE: 6, SALTO: 7, TOPE: 8, TELE: 9, PX: 10, PY: 11, PZ: 12, TX: 13, TY: 14, TZ: 15, DIST: 16, FOV: 17, VISTO: 18, SEG: 19, MS: 20, TERCERA: 21, ZOOM: 22, BAJO: 23 }; // BAJO: 1 si se esta en los tuneles (mundo/tuneles)
export const PIE = 0, DIOS = 1, ORBITA = 2, OJOS = 1.68;
// tercera persona: de donde cuelga la camara, a que altura y cuanto se corre hacia el hombro derecho. La fisica prueba el camino y el dibujo la pone
export const HOMBRO = .42, ALTO = 1.52;
export const detras = (o, yaw, pit, d) => { const h = Math.cos(pit), s = Math.sin(yaw), c = Math.cos(yaw), k = Math.min(1, d / 2); o[0] = c * HOMBRO * k + s * h * d; o[1] = -Math.sin(pit) * d; o[2] = -s * HOMBRO * k + c * h * d; return o; };

// ---------- tiempos: en que se parte el trabajo de cada hilo. Cada hilo escribe sus milisegundos desde el lugar T_* de su columna ----------
export const ETAPAS_FISICA = ['El que camina', 'Gente que camina', 'Carreta', 'Rapier: choques y empujones', 'Ropa con física', 'Leer los objetos', 'Escribir las columnas'];
export const ETAPAS_DIBUJO = ['Recibir y mezclar pasos', 'Cámara y ajustes', 'Detalle según distancia', 'Ubicar gente y objetos', 'Animar gente y animales', 'Sombras', 'Escena', 'Oclusión en vivo', 'Color final', 'Minimapa'];
export const D = { RECIBE: 0, CAMARA: 1, DETALLE: 2, UBICA: 3, ANIMA: 4, SOMBRAS: 5, ESCENA: 6, OCLUSION: 7, FINAL: 8, MAPA: 9 }; // de SOMBRAS a FINAL trabaja tambien la placa
export const T_FISICA = 8, T_ENVIO = 16, T_DIBUJO = 16, T_PLACA = 28, T_LLEGADA = 36, T_PERFIL = 48, PERFIL = 240; // en T_PERFIL, cuantos cuadros van; despues, los milisegundos de los ultimos PERFIL: el cuadro n esta en T_PERFIL + 1 + n % PERFIL

// ---------- los momentos del dia: la luz salta de uno a otro, con un fundido ----------
export const MOMENTOS = [['amanecer', 'Amanecer', 7.05, 'Amanece'], ['manana', 'Mañana', 8.8, 'Media mañana'], ['atardecer', 'Atardecer', 16.9, 'Cae la tarde'], ['noche', 'Noche', 20.5, 'Anochece']].map(([id, n, hora, t]) => ({ id, n, hora, t }));
// por donde camina la gente de la plaza: de punto a punto, ida y vuelta. El piso se gasta por aca (piso.js)
export const RUTAS = [[[-50, 33], [0, 33], [0, -30], [-50, -40]], [[70, -30], [74, -80], [30, -70]], [[0, 60], [0, -100], [-20, -140]], [[-66, -20], [-66, -130]], [[40, 14], [60, 40], [10, 52]], [[8.7, 95], [0, 60], [0, 20]], [[70, 20], [66, 62], [20, 62]], [[-10, -146], [60, -146], [60, -100]], [[-62, 30], [-40, 62], [-10, 55]], [[30, -30], [-40, -25], [-50, -100], [20, -120]],
  // por la calle de San Francisco y Santo Domingo (hoy Defensa), y del atrio de uno al del otro
  [[-80, -13], [-215, -14], [-345, -15], [-478, -13], [-545, -15]], [[-222, 6], [-212, -14], [-90, -16], [-70, -45]]];
