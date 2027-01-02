// Lo que el juego le cuenta al motor de sonido. Van por memoria compartida, como el resto (src/datos.js): el que escribe llama a commit() y el motor, a pull().
export const MAXF = 128, MAXT = 64; // lugares que suenan sin parar, y cuantos golpes entran en la ronda antes de pisarse
export const O = { X: 0, Y: 1, Z: 2, YAW: 3, TAPA: 4, VOL: 5, LARGO: 6 };            // el que escucha. TAPA: 1 si esta adentro (lo de afuera se oye apagado)
export const F = { CUAL: 0, X: 1, Y: 2, Z: 3, VOL: 4, TONO: 5, TAPA: 6, FIJO: 7, EN: 8, POR: 9 }; // EN: en que segundo de la grabacion tiene que ir, para lo que se ve al compas (los tambores); -1, donde caiga. CUAL: numero de sonido + 1, 0 si esta callado. FIJO: 1 si no sale de ningun lugar (las camas). TAPA: cuanto lo tapa una pared, de 0 a 1
export const columnas = (escribe, lee) => ({
  oido: { len: O.LARGO, type: 'f32', writer: escribe, readers: [lee] },
  fuentes: { len: MAXF * F.POR, type: 'f32', stride: F.POR, writer: escribe, readers: [lee] },
  golpes: { len: 1 + MAXT * F.POR, type: 'f32', writer: escribe, readers: [lee] }, // [0]: cuantos van desde que empezo. Despues, una ronda con los ultimos MAXT: si el motor se pierde un commit(), igual los encuentra en el siguiente
});
// la tabla del banco: numeros por toma y por sonido
export const T = { DESDE: 0, LARGO: 1, CANALES: 2, POR: 3 }, S = { PRIMERA: 0, TOMAS: 1, VUELTA: 2, VOL: 3, CERCA: 4, LEJOS: 5, VARIA: 6, POR: 7 }; // CERCA: hasta cuantos metros suena entero. LEJOS: desde donde no se oye. VARIA: cuanto cambia el tono de una vez a otra
