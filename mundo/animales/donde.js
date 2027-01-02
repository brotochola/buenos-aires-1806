// Donde anda cada bando de palomas y de gaviotas. Los techos salen de lugares.bin; los lugares del piso estan aca, a mano. Que es dato y que es supuesto: docs/referencias/animales.md
import { PALOMA, GAVIOTA } from './aves.js';
import { PALOMAR } from '../oeste/palomar.js';
import { MATADERO } from '../oeste/paradas.js';
const PISO = [ // x, z, radio, y para quien: 1 palomas, 2 gaviotas
  [-12, 26, 7, 1], [22, 46, 7, 1], [-40, 40, 6, 1], [48, 30, 6, 1], [10, -40, 9, 1], [-25, -70, 9, 1], [40, -95, 9, 1], [-30, -125, 8, 1], [20, -118, 9, 1], [-32, -22, 6, 1], // las dos plazas: donde se vende de comer, y enfrente del Cabildo
  [-28, 262, 7, 3], [16, 258, 7, 3], [52, 264, 7, 3], [-68, 262, 7, 3], [92, 262, 7, 3], [-105, 262, 8, 2], [135, 264, 8, 2], [-165, 265, 9, 2], [180, 265, 9, 2], [225, 266, 9, 2], [-215, 266, 9, 2], [272, 266, 9, 2], // la playa donde desembarcan, abajo del Fuerte, y la orilla para los dos lados
  [-106.6, -2630.4, 2.2, 1], [-116.4, -2636, 1.8, 1], [-84, -2627, 4, 1], [-80, -2646, 4, 1], // el palomar: al lado de la puerta, atras, y en el camino, donde cae grano de las carretas
  ...[[6, 8, 5], [-14, 6, 5], [16, 10, 5], [12, 20, 5], [-22, -2, 5]].map(([a, b, r]) => [MATADERO.x - b, MATADERO.z + a, r, 2]), // el matadero: a mas de quince metros de la corrida del novillo (enlazada.js), que pasa al galope y las espanta. a y b son los mismos de paradas.js
];
export const PLAZA = [0, -20, 130], PUERTO = [0, 225, 130], COSTA = [20, 262, 260], QUINTA = [PALOMAR.x, PALOMAR.z, 48], CARNE = [MATADERO.x, MATADERO.z, 48];
export const enElPiso = piso => PISO.map(([x, z, r, de]) => ({ x, y: piso(x, z), z, r, de, puestos: null }));
// reparte las que se piden en bandos, cada uno en su lugar. cuantas: [palomas de la plaza, palomas del puerto, gaviotas de la costa, palomas del palomar, gaviotas del matadero]
export function reparte(B, sitios, [plaza, puerto, gaviotas, quinta = 0, carne = 0]) { const van = new Set(), pon = (especie, n, porBando, zona) => { const c = Math.max(1, Math.round(n / porBando)); for (let k = 0; k < c; k++) { const m = Math.round(n * (k + 1) / c) - Math.round(n * k / c); if (m < 1) continue; let s = -1, d0 = 1e9; sitios.forEach((q, j) => { if (van.has(j) || !(q.de & 1 << especie) || q.puestos && q.puestos.length / 4 < m) return; const d = Math.hypot(q.x - zona[0], q.z - zona[1]); if (d > zona[2]) return; const e = d * .2 + (q.puestos ? k % 3 === 2 ? 0 : 60 : k % 3 === 2 && especie === PALOMA ? 60 : 0) + (j * 37 % 19); if (e < d0) { d0 = e; s = j; } }); if (s < 0) continue; van.add(s); B.bando({ especie, n: m, sitio: s, zona }); } };
  if (plaza) pon(PALOMA, plaza, 24, PLAZA); if (puerto) pon(PALOMA, puerto, 18, PUERTO); if (gaviotas) pon(GAVIOTA, gaviotas, 8, COSTA); if (carne) pon(GAVIOTA, carne, 8, CARNE);
  // las del palomar vuelven siempre al suyo
  const nidos = []; sitios.forEach((q, j) => { if (q.puestos && Math.hypot(q.x - QUINTA[0], q.z - QUINTA[1]) < 9) nidos.push(j); }); for (let k = 0, c = Math.min(nidos.length, Math.ceil(quinta / 22)); k < c; k++) B.bando({ especie: PALOMA, n: Math.round(quinta * (k + 1) / c) - Math.round(quinta * k / c), sitio: nidos[k], zona: QUINTA, casa: nidos[k] }); }
