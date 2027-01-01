// Lo que comparten los tres hilos del editor: la memoria compartida (sab-polyfill, como en el juego) y las listas que usan el panel, el dibujo y la fisica. Sin three.js: la pagina no lo necesita.
const PI = Math.PI;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const MAX = 16, POR = 8; // cuantas personas entran, y cuantos numeros lleva cada una en `gente`
export const COLUMNAS = {
  mando: { len: 24, type: 'f32', writer: 'main', readers: ['fisica', 'pinta'] },     // lo que decide el panel y se usa en cada cuadro (indices en M)
  reloj: { len: 4, type: 'f32', writer: 'fisica', readers: ['pinta'] },              // hora del paso (segundos, milisegundos), de que tanda de gente habla, y cuantas veces hubo un corte: ahi no se mezcla con el paso anterior
  gente: { len: MAX * POR, type: 'f32', stride: POR, writer: 'fisica', readers: ['pinta'] }, // de cada persona, lo que dice G
  cabezas: { len: MAX * 3, type: 'f32', stride: 3, writer: 'pinta', readers: ['fisica'] },   // cuanto gira, sube y se ladea la cabeza ademas de lo que trae la animacion: el rebozo de la señora cuelga de ahi
  costo: { len: 4, type: 'f32', writer: 'fisica', readers: ['main'] },               // milisegundos por paso: andar, tela; y pasos por segundo
  medidas: { len: 16, type: 'f32', writer: 'pinta', readers: ['main'] },             // lo que se ve en el panel, y donde esta la boca del que habla (indices en D)
};
export const M = { F: 0, L: 1, RITMO: 2, MODO: 3, PASO: 4, VIENTO: 5, TIEMPO: 6, MIRA: 7, RED: 8, YAW: 9, PIT: 10, D: 11, SUBE: 12, SALTA: 13, FUERZA: 14, FUERZA_DE: 15, HABLA: 16, CHARLA: 17, QUIEN: 18, VISTO: 19, CADA: 20 }; // HABLA y CHARLA: un bit por persona, las que estan diciendo algo y las que estan en una charla. QUIEN: de quien se sigue la boca. SALTA: cambia cuando la camara tiene que llegar de golpe. CADA: la tela se calcula una vez cada tantos pasos
export const G = { X: 0, Z: 1, GIRO: 2, ANDA: 3, T: 4, T_PASO: 5, CHARLA: 6, PASO: 7 }; // ANDA y CHARLA: de 0 a 1, cuanto pesa el paso y cuanto las manos del que habla. T y T_PASO: segundos de cada animacion
export const D = { CUADRO: 0, HUESOS: 1, CARA: 2, TELA: 3, DIBUJA: 4, PLACA: 5, GIRO: 6, VISTOS: 7, BOCA_X: 8, BOCA_Y: 9, BOCA_L: 10, ANCHO: 11, ALTO: 12 };
export const H = 1 / 60, RETRASO = 22; // un paso de la fisica, en segundos. Y milisegundos: se dibuja lo que paso hace un ratito, para tener siempre un paso de antes y uno de despues
export const ANDARES = { Walk_Formal_Loop: 'Paso de paseo', Walk_Loop: 'Paso de todos los días', Walk_Farol: 'Con el farol en alto', Jog_Fwd_Loop: 'Al trote', Sprint_Loop: 'Corriendo' };
export const CLIPS = ['Idle_Loop', 'Idle_Talking_Loop', ...Object.keys(ANDARES)], QUIETA = 0, MANOS = 1, PRIMER_PASO = 2; // las animaciones, por numero. El que no tiene un paso usa el primero que tenga
export const MODOS = { quieta: 'Quieto', lugar: 'En el lugar', pasea: 'Pasea' }, [EN_QUIETA, EN_LUGAR, PASEA] = [0, 1, 2]; // el orden es el numero que viaja
export const REDES = { '24x10': 'Gruesa', '36x13': 'Media', '48x18': 'Fina' };
export const CADAS = { 2: '30 veces por segundo', 1: '60 veces por segundo' };
export const FISICAS = new Set(['senora', 'mujer', 'negra', 'hombre', 'paisano']); // quienes llevan pollera, rebozo o poncho
export const VISTAS = { Cara: { d: .95, pit: .02 }, Busto: { d: 1.9, pit: .03 }, Cuerpo: { d: 5.1, pit: .08 } }, LADOS = { Frente: 0, 'Tres cuartos': .6, Costado: PI / 2, Espalda: PI };
