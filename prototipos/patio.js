// El patio de un rancho para la pagina de las gallinas: que hay y donde, y contra que se choca. Son numeros solos, asi la prueba sin navegador (pruebas/bandada.mjs) usa el mismo patio.
// El frente del rancho mira a +z, y uno entra por ahi, desde z = 10.
const PI = Math.PI;
// [modelo de mundo/oeste/modelos.json, x, z, giro]
export const PIEZAS = [['rancho1', 0, -9.5, 0], ['ramada', 7.2, -8.2, 0], ['horno', -6.6, -6.2, .5], ['pozo', 5.6, -2.6, .3], ['tala0', -6.4, 2.2, 1.1],
  // el corral de palo a pique: hace un rincon en (9,5), a proposito, para ver que hacen si uno las arrincona
  ...Array.from({ length: 6 }, (_, i) => ['pique', 9.5, -4.4 + i * 2.1, PI / 2]), ...Array.from({ length: 3 }, (_, i) => ['pique', 8.4 - i * 2.1, 7.15, 0])];
// lo que se ve de fondo, mas alla de donde se puede caminar
export const LEJOS = [['ombu0', -24, -20, 0], ['tala0', 18, -27, 2], ['ceibo0', 30, 3, 1], ['tala0', -31, 6, 3], ['tala0', 11, 31, .5], ['tala0', -16, 29, 2], ['rancho0', 33, -22, -.9], ['tala0', 27, -19, 1]];
// [objeto de mundo/vida/objetos.glb, x, z, giro, tamaño]
export const OBJETOS = [['fogon', -2.6, -3.4, .4, 1], ['banco', -3.5, -2.9, 1.1, 1], ['banco', -2.1, -2.5, 2.9, 1], ['tronco', -2.9, -4.5, .3, 1], ['barril', 4.1, -6.5, 0, 1], ['tinaja', 3.3, -6.6, 1, 1], ['barril', 8.6, -6.9, .8, 1], ['canasta', 2.5, -6.5, 0, 1], ['cajon', 7.4, -7.2, .3, 1], ['balde', 4.4, -2.4, 0, 1]];
// cajas: [x, z, medio ancho, medio fondo, giro]. ruedas: [x, z, radio]
const CAJAS = [[0, -9.5, 3.8, 2.4, 0], [7.4, -7.2, .36, .32, .3], [-2.9, -4.5, .5, .2, .3], ...PIEZAS.filter(p => p[0] === 'pique').map(([, x, z, g]) => [x, z, 1.05, .18, g])];
const RUEDAS = [[-6.6, -6.2, 1.12], [5.6, -2.6, .92], [-6.4, 2.2, .24], [-2.6, -3.4, .42], [-3.5, -2.9, .2], [-2.1, -2.5, .2], [4.1, -6.5, .36], [3.3, -6.6, .3], [8.6, -6.9, .36], [2.5, -6.5, .25], [4.4, -2.4, .18],
  ...[[-1.9, -1.3], [1.9, -1.3], [-1.9, 1.3], [1.9, 1.3]].map(([a, b]) => [7.2 + a, -8.2 + b, .12]), ...[-3.6, -1.45, 1.45, 3.6].map(x => [x, -5.5, .12])]; // los postes de la ramada y los de la galeria
const C = new Float32Array(CAJAS.flatMap(([x, z, a, b, g]) => [x, z, a, b, Math.cos(g), Math.sin(g)])), R = new Float32Array(RUEDAS.flat()), nC = CAJAS.length, nR = RUEDAS.length;
// si ahi entra algo de ese radio. No crea nada: la bandada la llama miles de veces por segundo
export function entra(x, z, radio) {
  for (let i = 0; i < nR; i++) { const a = x - R[i * 3], b = z - R[i * 3 + 1], r = R[i * 3 + 2] + radio; if (a * a + b * b < r * r) return false; }
  for (let i = 0; i < nC; i++) { const o = i * 6, a = x - C[o], b = z - C[o + 1], u = Math.abs(a * C[o + 4] - b * C[o + 5]) - C[o + 2], w = Math.abs(a * C[o + 5] + b * C[o + 4]) - C[o + 3]; if (u < radio && w < radio && (u <= 0 || w <= 0 || u * u + w * w < radio * radio)) return false; }
  return true; }
export const GALLINA = .13, PERSONA = .3; // el radio de cada uno
export const libre = (x, z) => entra(x, z, GALLINA);
// por donde andan los vecinos que caminan solos
export const VUELTAS = [[[-9, 5.5], [-1, 4.2], [6.6, 4.6], [7.4, 1], [3, .2], [-2.4, -.8], [-8.6, -1.2]], [[12, 10.5], [2.5, 9.2], [1.5, 1.6], [-.5, -6.3], [-4.5, -6.3], [-4.9, -3.6], [-9.6, -2.6], [-9, 8.6]], [[7.8, -5.3], [3.1, -4.9], [-.4, -1.4], [3.6, 3.2], [7.6, 3.4]]];
