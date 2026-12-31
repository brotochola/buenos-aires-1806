// El terreno en una cuenta: plaza a nivel, foso del Fuerte, barranca y playa. Lo usan el dibujo y la fisica, asi se pisa lo mismo que se ve.
import { FUERTE, PUENTE, clamp, suave } from './datos.js';
import { sueloCampo, lomas } from '../mundo/oeste/relieve.js';

export function dFuerte(x, z) { // distancia con signo al contorno del Fuerte (negativa adentro)
  let d = 1e9, s = 1;
  for (let i = 0, j = FUERTE.length - 1; i < FUERTE.length; j = i++) {
    const [ax, az] = FUERTE[i], [bx, bz] = FUERTE[j], ex = bx - ax, ez = bz - az, wx = x - ax, wz = z - az, t = clamp((wx * ex + wz * ez) / (ex * ex + ez * ez), 0, 1);
    d = Math.min(d, (wx - ex * t) ** 2 + (wz - ez * t) ** 2);
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) s = -s;
  } return s * Math.sqrt(d);
}
const rz = (x, z) => Math.sin(x * .031) * 4 + Math.sin(x * .011 + 2) * 7 + Math.sin(x * .09) * 1.2;
function sueloPlaza(x, z) {
  const b = -7.6 * suave(186, 232, z + rz(x, z) * .6) - 1.2 * suave(238, 330, z + rz(x, z) * .9 + Math.sin(x * .21) * 1.3 + Math.sin(x * .053 + 1) * 4), d = (x > -140 && x < 130 && z > 70 && z < 262) ? dFuerte(x, z) : 99;
  if (d < 0) return d < -4 ? 0 : (m => m - m * -d / 4)(Math.min(b, -2.9));
  return Math.min(b, -2.9 * (1 - suave(5, 9.5, d)) * (1 - suave(186, 215, z)));
}
// de la plaza al campo: en el centro manda la cuenta de siempre, y desde 340 m para los costados o detras de las casas va entrando el relieve de mundo/oeste/relieve.js
export function suelo(x, z) {
  const a = Math.abs(x); if (z < 100) return a < 480 && z > -545 ? sueloPlaza(x, z) : sueloCampo(x, z); if (a <= 340) return sueloPlaza(x, z);
  const t = suave(340, 640, a); return t < 1 ? (sueloPlaza(x, z) + lomas(x, z)) * (1 - t) + sueloCampo(x, z) * t : sueloCampo(x, z);
}
export const piso = (x, z) => (x > PUENTE.x0 && x < PUENTE.x1 && z > PUENTE.z0 && z < PUENTE.z1) ? .12 : suelo(x, z);
// la grilla del piso cercano: la malla que se dibuja y el mapa de alturas de Rapier salen de los mismos puntos
export const GRILLA = { x0: -330, x1: 330, z0: -290, z1: 331.6, p: 2.4 };
