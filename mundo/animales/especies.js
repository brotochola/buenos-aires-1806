// Los animales del juego: que tamaño y que pelajes tiene cada uno, que hace y cuanto ocupa. Lo que se sabe de cada uno en 1806 esta en docs/referencias/animales.md
//   talle    1 es el tamaño del modelo. El caballo criollo, por ejemplo, es mas chico que el ingles del modelo (1,44 m a la cruz contra 1,62)
//   pelos    [rojo, verde, azul, cuanto se le saca al color del modelo]. En los overos se suma 4 por el numero de dibujo de las manchas
//   usa      si se dibuja con la malla de otro animal
//   choca    medio ancho, medio alto y medio largo, en metros, para la fisica. Los que no lo tienen se atraviesan: las gallinas, las palomas, las gaviotas y la rata se escapan solas
const IGUAL = [[1, 1, 1, 0]], APAGADO = [[.95, .97, 1, .25]]; // con la luz del juego, los colorados de fabrica salian anaranjados
const CRIOLLOS = [[1.35, 1.3, 1.25, .3], [.6, .6, .65, .3], [2.4, 2.3, 2.05, .35], [6.8, 6.1, 5, .9], [5.2, 4, 2.7, .85], [2.2, 2.05, 1.8, 20.35], [.8, .75, .8, 8.2], [1.9, 1.8, 1.6, 12.35], [5.6, 4.6, 3.4, 16.8], [.7, .7, .7, 20.3]];
const [PARDA, NEGRA, BLANCA, COLORADA] = [[1, 1, 1, 0], [.2, .2, .22, .7], [2.5, 2.42, 2.25, .85], [1.15, .82, .62, .1]]; // las gallinas
const PALOMAS = [.84, .88, .91, .94, .97, 1, 1.03, 1.06].map((l, i) => [l * (1 + (i % 3 - 1) * .02), l, l * (1 + i % 2 * .03), 0]); // mas claras o mas oscuras, casi sin cambiar de color
export const ESPECIES = {
  caballo: { talle: .89, choca: [.28, .72, 1.05], pelos: [[.85, .87, .92, .28], [.48, .46, .46, .35], [1.6, 1.3, .98, .25], [1.15, 1.02, .88, .32], [2.6, 2.5, 2.35, .85], [3.6, 3.45, 3.2, .8], [.35, .34, .35, .6], [.95, .93, .92, 8.3], [.52, .49, .5, 12.4], [1.45, 1.22, 1, 20.25]] },
  mula: { talle: .95, choca: [.26, .66, .95], pelos: [[1, 1, 1, 0], [.6, .55, .5, .1], [1.5, 1.35, 1.2, .1]] },
  burro: { talle: .95, choca: [.24, .58, .80], pelos: [[1, 1, 1, 0], [.6, .55, .52, .1], [1.3, 1.15, 1, .1]] },
  vaca: { talle: .9, choca: [.32, .68, 1.02], pelos: IGUAL },
  toro: { talle: .95, choca: [.36, .76, 1.12], pelos: CRIOLLOS },
  buey: { usa: 'toro', talle: 1, choca: [.38, .80, 1.18], pelos: CRIOLLOS.slice(2) },
  ternero: { talle: 1, choca: [.18, .42, .52], pelos: IGUAL },
  oveja: { talle: .9, choca: [.20, .33, .48], pelos: [[1, 1, 1, 0], [.78, .72, .62, 0], [.40, .32, .26, .2]] },
  chancho_lanudo: { talle: .9, choca: [.20, .35, .60], pelos: [[.30, .27, .26, .4], [.72, .42, .28, .1], [.85, .78, .68, .1], [.48, .40, .34, .3]] },
  perro: { talle: 1, choca: [.13, .30, .42], pelos: [[1, 1, 1, 0], [.35, .33, .33, .4], [1.25, 1.1, .85, .2], [.75, .6, .48, .1]] },
  perrito: { talle: 1, choca: [.10, .22, .30], pelos: APAGADO },
  rata: { talle: 1, pelos: IGUAL }, gallina: { talle: 1, pelos: [PARDA, PARDA, PARDA, PARDA, COLORADA, COLORADA, COLORADA, NEGRA, NEGRA, BLANCA] /* de diez, cuatro pardas */ }, pavo: { talle: .88, choca: [.2, .4, .34], pelos: IGUAL }, pato: { talle: 1, choca: [.13, .2, .24], pelos: IGUAL }, paloma_barrada: { talle: 1, pelos: PALOMAS }, gaviota: { talle: 1.5, pelos: IGUAL }, garza_mora: { talle: 1.1, choca: [.14, .5, .28], pelos: IGUAL },
};
// Que movimientos baja el juego de cada malla. Con estos, prototipos/taller/animales_al_juego.mjs arma fauna.bin
const GANADO = ['paso', 'quieto', 'alerta', 'pasta', 'descansa', 'rumia', 'baja', 'sube'], PERRO = ['paso', 'trote', 'quieto', 'sentado', 'ladra', 'jadea', 'se_rasca', 'duerme'], CORRAL = ['paso', 'quieto', 'picotea'], VUELAN = [...CORRAL, 'aletea', 'planea'];
export const USA = {
  caballo: ['paso', 'trote', 'galopito', 'quieto', 'alerta', 'pasta', 'descansa', 'baja', 'sube'], burro: ['paso', 'quieto', 'alerta', 'pasta', 'baja', 'sube'], toro: [...GANADO, 'trote', 'galope'], vaca: GANADO, ternero: GANADO, oveja: GANADO, chancho_lanudo: ['paso', 'quieto', 'hoza', 'descansa', 'baja', 'sube'],
  perro: PERRO, perrito: PERRO, rata: ['galope', 'quieto', 'olfatea'], gallina: [...CORRAL, 'corre', 'aletea'], pavo: [...CORRAL, 'rueda'], pato: CORRAL, paloma_barrada: VUELAN, gaviota: VUELAN, garza_mora: ['paso', 'quieto'] };
// Que hace cada uno cuando nadie lo mueve, segun con que empezo: [movimiento, de cuantos segundos, a cuantos, cuan seguido]. Los que no estan aca siguen siempre con lo mismo (los echados, por ejemplo)
export const VIDAS = {
  pasta: [['pasta', 14, 40, 6], ['quieto', 5, 12, 2], ['alerta', 4, 9, 1]], quieto: [['quieto', 10, 30, 3], ['alerta', 5, 12, 1]], hoza: [['hoza', 12, 35, 6], ['quieto', 4, 10, 1]], picotea: [['picotea', 10, 30, 5], ['quieto', 3, 9, 2], ['rueda', 15, 15, .8]],
  sentado: [['sentado', 15, 50, 3], ['jadea', 10, 25, 2], ['se_rasca', 8, 8, 1], ['quieto', 6, 14, 1]], olfatea: [['olfatea', 4, 12, 3], ['quieto', 2, 6, 1]] };
