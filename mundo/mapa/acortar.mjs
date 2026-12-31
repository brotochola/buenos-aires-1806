// EL CAMINO, MÁS CORTO. La ciudad queda de tamaño real; el campo se acorta para que caminarlo no canse (pedido de facu, 30/12/2026):
// 1 km del fin de las cuadras edificadas a Miserere (eran 1,8) y 1,5 km de Miserere a la plaza de Flores (eran 5,5).
// mapa.js sigue escrito con las medidas de verdad: esto las pasa a las del juego antes de que generar.mjs invente las quintas.
//   1. Entre el fin de la ciudad y Miserere se sacan seis cuadras de quintas (de z = -1714 a -2497). Nada se achica: lo de más allá se corre.
//   2. De Miserere a Flores se juntan los lugares, cada uno con su tamaño. El camino se dobla lo mismo pero en menos trecho, y lo que está a los lados se corre con él.
import * as M from './mapa.js';
export const SACA = [-1714, -2497], NORTE = [-2420, -3203], F = [-3330, -8200], SACADO = SACA[0] - SACA[1], K = .195; // NORTE: arriba de la Recoleta el corte va más lejos, para no partir las diagonales del plano
const FIN = F[0] + SACADO + (F[1] - F[0]) * K;
// de la z de verdad a la del juego
export function corta(z, x = 0) { const [a, b] = x > 1500 ? NORTE : SACA; if (z >= a) return z; if (z > b) return a; if (z > F[0]) return z + SACADO; if (z > F[1]) return F[0] + SACADO + (z - F[0]) * K; return FIN + z - F[1]; }
// y al revés: sirve para decir las leguas de verdad en un cartel
export const TRAMOS = [[0, 0], [SACA[0], SACA[0]], [SACA[0] - .01, SACA[1]], [F[0] + SACADO, F[0]], [FIN, F[1]], [FIN - 6000, F[1] - 6000]]; // [z del juego, z de verdad]
const en = (l, z) => { for (let i = 1; i < l.length; i++) if ((l[i - 1][1] - z) * (l[i][1] - z) <= 0) return l[i - 1][0] + (l[i][0] - l[i - 1][0]) * (z - l[i - 1][1]) / (l[i][1] - l[i - 1][1] || 1); return z < l.at(-1)[1] ? l.at(-1)[0] : l[0][0]; };
const REAL = M.CAMINOS.find(c => c.id === 'real-oeste').p, X0 = en(REAL, F[0]), X1 = en(REAL, F[1]);
const corrida = z => z > F[0] ? 0 : z > F[1] ? (X0 - en(REAL, z)) * (1 - .3) : (X0 - X1) * (1 - .3); // cuánto se corre el camino hacia el norte
export const pasa = ([x, z, ...r]) => { const lado = Math.max(0, x - en(REAL, z)); return [Math.round((x + corrida(z) * (1 - Math.min(1, lado / 4000))) * 10) / 10, Math.round(corta(z, x) * 10) / 10, ...r]; };
const linea = l => l.filter((p, i) => !i || i === l.length - 1 || !seSaca(...p)).map(pasa).filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 3), bloque = p => { const c = [0, 1].map(k => p.reduce((s, a) => s + a[k], 0) / p.length), q = pasa(c); return p.map(a => [Math.round(a[0] + q[0] - c[0]), Math.round(a[1] + q[1] - c[1])]); };
export const seSaca = (x, z) => { const [a, b] = x > 1500 ? NORTE : SACA; return z < a && z > b; };

export function mapaCorto(calco) {
  const J = M.JUEGO, m = { ...M, MARCO: { ...M.MARCO, z0: J.z0 }, COSTA: linea(M.COSTA), BARRANCA: linea(M.BARRANCA), RIACHUELO: linea(M.RIACHUELO) };
  m.ARROYOS = M.ARROYOS.map(a => ({ ...a, p: J.arroyos[a.id] ?? (a.fijo ? a.p : linea(a.p)) })); m.CAMINOS = M.CAMINOS.map(c => ({ ...c, p: J.caminos[c.id] ?? linea(c.p) }));
  m.LAGUNAS = M.LAGUNAS.map((l, i) => ({ ...l, p: pasa(l.p) })); for (const l of m.LAGUNAS) if (l.p[1] < -1500 && l.p[3] > 70) { l.p[2] = Math.round(l.p[2] * .7); l.p[3] = Math.round(l.p[3] * .5); }
  m.ABIERTOS = M.ABIERTOS.map(a => ({ ...a, p: J.abiertos[a.id] ?? (a.p[0][1] < SACA[0] ? bloque(a.p) : a.p) }));
  m.LUGARES = M.LUGARES.map(l => ({ ...l, p: J.lugares[l.id] ?? (l.p[1] < SACA[0] ? pasa(l.p) : l.p), ...(l.p[1] < SACA[0] ? { real: l.p } : {}) }));
  m.RANCHOS_FLORES = M.RANCHOS_FLORES.map(pasa); m.ROTULOS = M.ROTULOS.map(([s, x, z, ...r]) => [s, ...(J.rotulos[s] ?? pasa([x, z])), ...r]);
  m.NORTE_SUR = M.NORTE_SUR.filter(([z]) => !seSaca(0, z - 1) || z >= SACA[0]).map(([z, ...r]) => [corta(z), ...r]);
  // el calco: se quitan las seis filas de manzanas
  const zs = [], filas = [], ns = []; calco.zs.forEach((z, j) => { if (z > SACA[1] - 5 && z < SACA[0] - 5) return; zs.push(corta(z)); ns.push(j); if (j < calco.manzanas.length) filas.push(j); });
  const c = { ...calco, zs, fila: filas, manzanas: filas.map(j => calco.manzanas[j]), callesEO: filas.map(j => calco.callesEO[j]), callesNS: ns.map(j => calco.callesNS[j]), casas: calco.casas.filter(([x, z]) => !seSaca(x, z)).map(([x, z, ...r]) => [...pasa([x, z]), ...r]) };
  return { m, calco: c };
}
