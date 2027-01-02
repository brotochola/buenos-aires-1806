// Lo que usa el juego para hacer sonar algo, desde el hilo que sea: escribe en las columnas y nada mas.
//   const E = emisor(s, banco.numero)      s: lo que devuelve joinSync. numero: { gallo: 0, ... }
//   E.golpe(E.n.gallo, x, y, z)            suena una vez y se olvida
//   E.fuente(3, E.n.fogon, x, y, z, 1)     el lugar 3 suena hasta que se calle. Se puede llamar en cada cuadro para moverlo
//   E.calla(3)   E.cama(0, E.n.viento_campo, .5)   E.oido(x, y, z, yaw)   y al final del cuadro, s.commit()
import { MAXF, MAXT, O, F } from './columnas.js';
export const CAMAS = 8; // los ultimos lugares quedan para los fondos
export function emisor(s, numero) {
  const { oido, fuentes, golpes } = s.cols; oido[O.VOL] = 1; for (let i = 0; i < MAXF; i++) fuentes[i * F.POR + F.TONO] = 1;
  function pon(A, k, cual, x, y, z, vol, tono, tapa, fijo, en = -1) { A[k] = cual + 1; A[k + F.X] = x; A[k + F.Y] = y; A[k + F.Z] = z; A[k + F.VOL] = vol; A[k + F.TONO] = tono; A[k + F.TAPA] = tapa; A[k + F.FIJO] = fijo; A[k + F.EN] = en; }
  return { n: numero,
    oido(x, y, z, yaw, tapa = 0) { oido[O.X] = x; oido[O.Y] = y; oido[O.Z] = z; oido[O.YAW] = yaw; oido[O.TAPA] = tapa; }, volumen(v) { oido[O.VOL] = v; },
    golpe(cual, x, y, z, vol = 1, tono = 1, tapa = 0) { if (cual === undefined) return; pon(golpes, 1 + (golpes[0] % MAXT) * F.POR, cual, x, y, z, vol, tono, tapa, 0); golpes[0]++; },
    plano(cual, vol = 1, tono = 1) { if (cual === undefined) return; pon(golpes, 1 + (golpes[0] % MAXT) * F.POR, cual, 0, 0, 0, vol, tono, 0, 1); golpes[0]++; }, // sin lugar: lo de la pagina
    fuente(i, cual, x, y, z, vol = 1, tono = 1, tapa = 0, en = -1) { if (cual === undefined) fuentes[i * F.POR] = 0; else pon(fuentes, i * F.POR, cual, x, y, z, vol, tono, tapa, 0, en); },
    cama(i, cual, vol = 1, tapa = 0) { const k = (MAXF - CAMAS + i) * F.POR; if (cual === undefined) fuentes[k] = 0; else pon(fuentes, k, cual, 0, 0, 0, vol, 1, tapa, 1); },
    calla(i) { fuentes[i * F.POR] = 0; } };
}
