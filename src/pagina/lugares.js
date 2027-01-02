// En que lugar con nombre se esta parado. Los lugares salen del mapa (mundo/mapa/nombres.js), del mas chico al mas grande: gana el primero que lo tiene adentro o muy cerca.
// Se pregunta dos veces por segundo y no crea nada.
import { NOMBRES, LUGARES, DESDE, PUNTAS } from '../../mundo/mapa/nombres.js';
export { NOMBRES, EDIFICIOS } from '../../mundo/mapa/nombres.js';
const LLEGA = 14, SALE = 26, CAMINO = 16; // a cuantos metros se llega a un lugar, a cuantos se lo deja (asi no aparece y desaparece al caminar por el borde), y el medio ancho de un camino

function lejos(i, x, z) { // metros hasta el lugar i. Adentro, cero. Un camino no tiene adentro
  let d = 1e9, dentro = false; const a = DESDE[i], b = DESDE[i + 1], cierra = i < LUGARES;
  for (let k = cierra ? a : a + 1, j = cierra ? b - 1 : a; k < b; j = k++) { const x0 = PUNTAS[j * 2], z0 = PUNTAS[j * 2 + 1], dx = PUNTAS[k * 2] - x0, dz = PUNTAS[k * 2 + 1] - z0, t = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))), u = x0 + dx * t - x, v = z0 + dz * t - z; d = Math.min(d, u * u + v * v);
    if (cierra && z0 > z !== z0 + dz > z && x < x0 + dx * (z - z0) / dz) dentro = !dentro; }
  return dentro ? 0 : Math.sqrt(d);
}
// el numero del lugar, o -1. antes: el de la vez anterior
export function lugarEn(x, z, antes = -1) {
  for (let i = 0; i < NOMBRES.length; i++) if (lejos(i, x, z) < (i >= LUGARES ? CAMINO : LLEGA) + (i === antes ? SALE - LLEGA : 0)) return i;
  return -1;
}
