// Los animales no se atraviesan: en cada cuadro el dibujo anota donde esta cada uno de los que se tienen cerca y cuanto ocupa, y la fisica le pone una caja ahi (bichos(), en src/fisica.js).
// Los que no cambian nunca de lugar (los atados de la plaza, los caballos de la playa) ya van con las cosas fijas: F.bulto() les saca el `solido`. Los jinetes de la plaza, que los mueve la fisica, y los bueyes de las carretas, tampoco van aca.
//   const S = ponerBultos(F)
//   S.publica(columna)      despues de F.actualiza(), que es la que sabe a que distancia esta cada uno
import { MAXB, PORB } from '../../src/datos.js';
import { ESPECIES } from './especies.js';
const ENTRA = 26, SALE = 32, MINIMO = .31, ECHADO = { descansa: .62, rumia: .62, duerme: .55 }; // a cuantos metros de la camara. MINIMO: medio alto de la caja mas baja. Lo que mide menos de 45 cm el que camina lo sube como un escalon, y pasaria por arriba de un pato
export function ponerBultos(F) {
  const duenio = new Int16Array(MAXB).fill(-1), lugar = []; // duenio: que animal tiene cada lugar de la columna, por su numero en F.TODOS. lugar: al reves
  function publica(C) {
    const T = F.TODOS; while (lugar.length < T.length) lugar.push(-1); // solo crece si se crean animales nuevos
    for (let k = 0; k < MAXB; k++) { const i = duenio[k]; if (i < 0) continue; if (T[i].fuera || !T[i].solido || !(T[i].d < SALE)) { duenio[k] = lugar[i] = -1; C[k * PORB + 4] = 0; } }
    for (let i = 0, libre = 0; i < T.length; i++) { const b = T[i]; if (!b.solido || b.fuera || !(b.d < SALE)) continue; let k = lugar[i];
      if (k < 0) { if (b.d > ENTRA) continue; while (libre < MAXB && duenio[libre] >= 0) libre++; if (libre === MAXB) continue; k = libre; duenio[k] = i; lugar[i] = k; }
      const E = ESPECIES[b.t], e = b.talle / E.talle, M = b.caja.matrixWorld.elements, o = k * PORB, h = b.jinete ? 1.1 : Math.max(MINIMO, E.choca[1] * e * (ECHADO[b.clip] || 1));
      C[o] = M[12]; C[o + 1] = M[13] + h; C[o + 2] = M[14]; C[o + 3] = Math.atan2(M[8], M[10]); C[o + 4] = b.jinete ? Math.max(.34, E.choca[0] * e) : E.choca[0] * e; C[o + 5] = h; C[o + 6] = E.choca[2] * e; }
  }
  return { publica, duenio };
}
