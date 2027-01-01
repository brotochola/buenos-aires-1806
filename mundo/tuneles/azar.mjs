// Ruidos para cavar.mjs. Siempre dan lo mismo: la misma semilla, el mismo tunel.
export function sorteo(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const revuelve = (i, j, k, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647 - 1e6 | 0) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (Math.imul(h, 2246822519) >>> 0) / 4294967296; };
export const ruido = s => (x, y, z) => { // de -1 a 1, sin saltos
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w), q = (p, r, t) => revuelve(i + p, j + r, k + t, s), m = (p, r, t) => p + (r - p) * t;
  return m(m(m(q(0, 0, 0), q(1, 0, 0), a), m(q(0, 1, 0), q(1, 1, 0), a), b), m(m(q(0, 0, 1), q(1, 0, 1), a), m(q(0, 1, 1), q(1, 1, 1), a), b), c) * 2 - 1;
};
export const panal = s => (x, y, z) => { // distancia al centro mas cercano de un panal irregular: cucharadas, una al lado de la otra
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const p = i + a, q = j + b, r = k + c, d = (p + revuelve(p, q, r, s) - x) ** 2 + (q + revuelve(p, q, r, s + 1) - y) ** 2 + (r + revuelve(p, q, r, s + 2) - z) ** 2; if (d < m) m = d; } return Math.sqrt(m);
};
