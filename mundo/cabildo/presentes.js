// La gente del Cabildo: quien es, donde esta y que hace. Lo leen el dibujo (gente.js) y la fisica, que les pone un cuerpo para chocar.
// u, v: metros al norte del medio y para adentro, como en planta.js. y: a que altura tiene los pies. g: para donde mira, 0 hacia la plaza, PI/2 hacia el norte. c: la postura, de gestos.js o de mundo/pulperia/posturas.js
// cuando: en que momentos esta (0 amanecer, 1 mañana, 2 tarde, 3 noche). Todos son supuestos: lo que cuentan sale de docs/referencias/cabildo.md
import { ARRIBA, CUARTOS, H } from './planta.js';
const P = Math.PI, B = H.piso, A = H.altos, S = .05;
export const PRESENTES = [
  // --- la entrada y la guardia
  { id: 'portero', q: 'hombre', c: 'Guardia', u: -2.2, v: 7.3, y: B, g: P / 2, poncho: 2, pantalon: 1, enCamisa: true, vara: true },
  { id: 'guardia1', q: 'hombre', c: 'Naipes', u: -8.55, v: 7.0, y: B, g: P, poncho: 1, pantalon: 1, cartas: true },
  { id: 'guardia2', q: 'paisano', c: 'Naipes', u: -7.9, v: 8.52, y: B, sube: .015, g: 0, poncho: 2, pantalon: 1, cartas: true, fase: .41 },
  { id: 'alcaide', q: 'senor', c: 'Llaves', u: 9.3, v: 9.95, y: B, g: -.9, poncho: 2, pantalon: 1, llaves: true },
  // --- los de la pluma
  { id: 'anotador', q: 'senor', c: 'Escribe', u: 13.9, v: 9.12, y: B, g: .1, poncho: 0, pantalon: 2, chaleco: true, pluma: true, fase: .3, cuando: '12' },
  { id: 'escribano', q: 'senor', c: 'Escribe', u: -26.85, v: 10.22, y: B, g: .08, poncho: 1, pantalon: 1, chaleco: true, pluma: true, cuando: '123' },
  { id: 'copista', q: 'hombre', c: 'Escribe', u: 27.22, v: 9.75, y: B, g: P / 2, pantalon: 2, enCamisa: true, pluma: true, sinSombrero: true, fase: .6, cuando: '12' },
  // --- la carcel
  { id: 'deposito', q: 'negro', c: 'Reja', u: 17.75, v: 38.31, y: B, g: 0, pantalon: 1, enCamisa: true },
  { id: 'pocero', q: 'paisano', c: 'Reja', u: 8.45, v: 38.31, y: B, g: 0, pantalon: 1, enCamisa: true, fase: .5 },
  { id: 'engrillado', q: 'paisano', c: 'Piso', u: -5.30, v: 34.2, y: B, g: -P / 2, pantalon: 2, enCamisa: true, cerca: 1.9 },
  { id: 'cigarrero', q: 'hombre', c: 'Abatido', u: -7.50, v: 37.1, y: B, g: P / 2, pantalon: 1, enCamisa: true, sinSombrero: true, cerca: 1.7 },
  { id: 'dormido', q: 'negro', c: 'Duerme', u: -8.02, v: 41.1, y: B, g: P / 2, pantalon: 2, enCamisa: true, mudo: true },
  { id: 'vago', q: 'paisano', c: 'Abatido', u: -11.05, v: 13.76, y: B, g: 0, poncho: 0, pantalon: 1, enCamisa: true, cerca: 1.7, fase: .55 },
  // --- las mujeres
  { id: 'cocinera', q: 'negra', c: 'Revuelve', u: -23.3, v: 21.16, y: S, g: 0, poncho: 2, pantalon: 1, palo: true },
  { id: 'casada', q: 'mujer', c: 'Idle_Talking_Loop', u: -16.7, v: 21.6, y: B, g: -2.2, poncho: 2, pantalon: 2 },
  // --- arriba
  { id: 'ujier', q: 'negro', c: 'Idle_Loop', u: -9.75, v: 6.75, y: A, g: -P / 2, poncho: 1, pantalon: 0 },
  { id: 'regidor1', q: 'senor', c: 'Lee', u: 3.16, v: 8.45, y: A, g: -P / 2, poncho: 0, pantalon: 1, cuando: '123' },
  { id: 'regidor2', q: 'senor', c: 'Oye', u: 1.55, v: 9.93, y: A, sube: .035, g: -.25, poncho: 2, pantalon: 0, cuando: '123', fase: .4 },
  { id: 'regidor3', q: 'senor', c: 'Ventana', u: 1.0, v: 1.62, y: A, g: -.35, poncho: 3, pantalon: 1, cuando: '12', afuera: true },
  { id: 'actas', q: 'senor', c: 'Escribe', u: -3.84, v: 8.45, y: A, g: P / 2, poncho: 4, pantalon: 1, chaleco: true, pluma: true, fase: .8, cuando: '123' },
];
export const SENTADA = { id: 'verdulera', q: 'mestiza', u: -24.33, v: 20.2, y: S, g: 1.35, color: [.34, .20, .13], cerca: 1.75 };
for (const p of [...PRESENTES, SENTADA]) { const L = p.y > 3 ? ARRIBA : CUARTOS, i = L.findIndex(([, u0, u1, v0, v1]) => p.u > u0 - .6 && p.u < u1 + .6 && p.v > v0 - .6 && p.v < v1 + .6); p.cuarto = (p.y > 3 ? CUARTOS.length : 0) + Math.max(0, i); } // el cuarto de cada uno: se lo dibuja solo si se ve
export const esta = (p, k) => !p.cuando || p.cuando.includes(k);
// contra que se choca de cada uno: [medio ancho, medio largo hacia adelante, alto, cuanto va el centro hacia adelante]
export const BULTO = { Piso: [.3, .42, .9, .28], Abatido: [.3, .38, 1.2, .18], Duerme: [.3, .85, .75, 0], Escribe: [.3, .3, 1.3, 0], Naipes: [.28, .3, 1.3, .05], Oye: [.3, .36, 1.3, .12] }, PARADO = [.24, .2, 1.7, 0];
