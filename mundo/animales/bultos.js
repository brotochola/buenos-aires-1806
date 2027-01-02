// Los animales y la gente del campo no se atraviesan: en cada cuadro el dibujo anota donde esta cada uno de los que se tienen cerca y cuanto ocupa, y la fisica le pone una caja ahi (bichos(), en src/fisica.js).
// Los animales que no cambian nunca de lugar (los atados de la plaza, los caballos de la playa) ya van con las cosas fijas: F.bulto() les saca el `solido`. Los jinetes de la plaza, que los mueve la fisica, y los bueyes de las carretas, tampoco van aca.
// De la gente van los de V.extra() que tienen `solido`: los parados en el campo, los que van a pie por el camino y los que guian los bueyes. Los vecinos de la ciudad los mueve la fisica, los de la taba van con los que viajan (oeste/habitantes.js) y los del puerto, por su columna (playa/puerto.js)
//   const S = ponerBultos(F, gente)
//   S.publica(columna)      despues de V.actualiza(), que es la que sabe a que distancia esta cada uno
import { MAXB, PORB, DE_GENTE } from '../../src/datos.js';
import { ESPECIES } from './especies.js';
const ENTRA = 26, SALE = 32, ANCHO = .22, ALTO = .83, MINIMO = .31, ECHADO = { descansa: .62, rumia: .62, duerme: .55 }; // a cuantos metros de la camara. MINIMO: medio alto de la caja mas baja. Lo que mide menos de 45 cm el que camina lo sube como un escalon, y pasaria por arriba de un pato
export function ponerBultos(F, gente = []) {
  const duenio = new Int16Array(MAXB).fill(-1), deAnimal = [], dePersona = [], TOPE = MAXB - DE_GENTE; // duenio: quien tiene cada lugar de la columna, por su numero en F.TODOS o en gente, que usa los ultimos DE_GENTE lugares. deAnimal y dePersona: al reves
  function reparte(C, T, lugar, desde, hasta, anota) {
    while (lugar.length < T.length) lugar.push(-1); // solo crece si se crean nuevos
    for (let k = desde; k < hasta; k++) { const i = duenio[k]; if (i < 0) continue; if (T[i].fuera || !T[i].solido || !(T[i].d < SALE)) { duenio[k] = lugar[i] = -1; C[k * PORB + 4] = 0; } }
    for (let i = 0, libre = desde; i < T.length; i++) { const b = T[i]; if (!b.solido || b.fuera || !(b.d < SALE)) continue; let k = lugar[i];
      if (k < 0) { if (b.d > ENTRA) continue; while (libre < hasta && duenio[libre] >= 0) libre++; if (libre === hasta) continue; k = libre; duenio[k] = i; lugar[i] = k; }
      anota(C, k * PORB, b); }
  }
  function animal(C, o, b) { const E = ESPECIES[b.t], e = b.talle / E.talle, M = b.caja.matrixWorld.elements, h = b.jinete ? 1.1 : Math.max(MINIMO, E.choca[1] * e * (ECHADO[b.clip] || 1));
    C[o] = M[12]; C[o + 1] = M[13] + h; C[o + 2] = M[14]; C[o + 3] = Math.atan2(M[8], M[10]); C[o + 4] = b.jinete ? Math.max(.34, E.choca[0] * e) : E.choca[0] * e; C[o + 5] = h; C[o + 6] = E.choca[2] * e; }
  function persona(C, o, s) { const p = s.caja.position; C[o] = p.x; C[o + 1] = p.y + ALTO; C[o + 2] = p.z; C[o + 3] = s.caja.rotation.y; C[o + 4] = C[o + 6] = ANCHO; C[o + 5] = ALTO; }
  const publica = C => { reparte(C, F.TODOS, deAnimal, 0, TOPE, animal); reparte(C, gente, dePersona, TOPE, MAXB, persona); };
  return { publica, duenio };
}
