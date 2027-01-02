// Las paredes de la ciudad tal como se ven, para buscar en ellas donde va algo: un cartel (ubicar.mjs), un papel (papeles/ubicar.mjs) o alguien que se apoya (vida/rincones.mjs). Son cuentas sueltas, fuera del juego.
// Los triangulos son los de plaza.glb y los de las casas que arma mundo/ciudad/casas.js.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { armar } from '../ciudad/casas.js'; import { suelo } from '../../src/terreno.js'; import { conTiendas } from '../tiendas/lugares.js'; import { cruceDe } from '../oeste/relieve.js';
export const R = fileURLToPath(new URL('../..', import.meta.url)), lee = f => JSON.parse(fs.readFileSync(path.join(R, f))), mapa = conTiendas(lee('mundo/mapa/mapa.json'), lee('mundo/tiendas/lugares.json'));

// ---------- los triangulos, en casilleros de 4 m ----------
const T = [], C = new Map(), LADO = 4, clave = (i, j) => i * 100003 + j;
function tri(p) { const y0 = Math.min(p[1], p[4], p[7]), y1 = Math.max(p[1], p[4], p[7]); if (y1 < .5 || y0 > 7) return; const n = T.push(p) - 1; for (let i = Math.floor(Math.min(p[0], p[3], p[6]) / LADO); i <= Math.floor(Math.max(p[0], p[3], p[6]) / LADO); i++) for (let j = Math.floor(Math.min(p[2], p[5], p[8]) / LADO); j <= Math.floor(Math.max(p[2], p[5], p[8]) / LADO); j++) { const k = clave(i, j); C.has(k) ? C.get(k).push(n) : C.set(k, [n]); } }
{ const b = fs.readFileSync(path.join(R, 'mundo/plaza/plaza.glb')), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l)), o0 = 28 + l, LEE = { 5120: ['readInt8', 1, 127], 5121: ['readUInt8', 1, 255], 5122: ['readInt16LE', 2, 32767], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 1], 5126: ['readFloatLE', 4, 1] };
  const lista = (k, n) => { const a = j.accessors[k], v = j.bufferViews[a.bufferView], [f, s, m] = LEE[a.componentType], paso = v.byteStride || s * n, d = o0 + (v.byteOffset || 0) + (a.byteOffset || 0), S = new Float64Array(a.count * n); for (let i = 0; i < a.count; i++) for (let e = 0; e < n; e++) S[i * n + e] = b[f](d + i * paso + e * s) / (a.normalized ? m : 1); return S; };
  for (const q of j.nodes) { if (q.mesh === undefined || /^(pz_|costa)/.test(q.name)) continue; if (q.rotation || q.matrix) throw new Error('nodo girado: ' + q.name); const t = q.translation || [0, 0, 0], s = q.scale || [1, 1, 1]; for (const p of j.meshes[q.mesh].primitives) { const P = lista(p.attributes.POSITION, 3), I = lista(p.indices, 1); for (let i = 0; i < I.length; i += 3) tri([0, 1, 2].flatMap(k => [0, 1, 2].map(e => P[I[i + k] * 3 + e] * s[e] + t[e]))); } } }
export const { bloques, PZ } = armar(mapa, suelo, (x, z) => cruceDe(x, z, 2)); for (const b of bloques) for (const g of Object.values(b.cerca.m)) for (let i = 0; i < g.i.length; i += 3) tri([0, 1, 2].flatMap(k => g.p.slice(g.i[i + k] * 3, g.i[i + k] * 3 + 3)));
// las piezas repetidas (rejas, portales, balcones) y los faroles tapan pared: [x, y desde, y hasta, z, radio]
const PIEZA = { reja: [0, 2.1, .85], reja_luz: [0, 2.1, .85], balcon: [-.3, 2.8, 1.25], portal: [0, 3.5, 1.3], portal_f: [0, 4.3, 1.4], puerta: [0, 2.9, .8], puerta_v: [0, 2.9, .8], puerta_a: [0, 2.9, .8] }, TAPA = [];
for (const L of [lee('mundo/plaza/piezas.json'), PZ]) for (const k in PIEZA) for (const [x, y, z, , sx = 1, sy = 1] of L[k] || []) TAPA.push([x, y + PIEZA[k][0] * sy, y + PIEZA[k][1] * sy, z, PIEZA[k][2] * sx]);
for (const k in PZ) if (k.startsWith('tienda_')) for (const [x, y, z] of PZ[k]) TAPA.push([x, y, y + 4.2, z, /pulperia(_i)?$|botica/.test(k) ? 2.5 : 1.9]); // los negocios, con lo que cuelga y su letrero
for (const [x, y, z] of lee('mundo/tiendas/lugares_plaza.json')) TAPA.push([x, y, y + 4.2, z, 1.9]);
for (const [x, y, z] of lee('mundo/plaza/faroles.json')) TAPA.push([x, y - .5, y + .8, z, .5]);
// las puntas de las casas van redondas (mundo/ciudad/esquinas.js): ahi un cartel quedaria en el aire
for (const b of bloques) for (const q of b.zonas) TAPA.push([q.x, q.y + q.de, q.y + 15, q.z, q.r + .04]); for (const [x, z, , , , , r, de] of lee('mundo/plaza/esquinas.json').zonas) TAPA.push([x, de, 15, z, r + .04]);
const G = new Map(); TAPA.forEach(t => { const k = clave(Math.floor(t[0] / 8), Math.floor(t[3] / 8)); G.has(k) ? G.get(k).push(t) : G.set(k, [t]); });
export const tapado = (x, z, y0, y1, w) => { const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const t of G.get(clave(i + a, j + b)) || []) if (y1 > t[1] && y0 < t[2] && Math.hypot(t[0] - x, t[3] - z) < t[4] + w / 2) return true; return false; };

// rayo horizontal desde (x, y, z) hacia (dx, dz), que va por un eje. Devuelve distancia y normal
export function rayo(x, y, z, dx, dz, max) {
  const v = new Set(); let d = max, nn = null; for (let i = Math.floor(Math.min(x, x + dx * max) / LADO); i <= Math.floor(Math.max(x, x + dx * max) / LADO); i++) for (let j = Math.floor(Math.min(z, z + dz * max) / LADO); j <= Math.floor(Math.max(z, z + dz * max) / LADO); j++) for (const n of C.get(clave(i, j)) || []) { if (v.has(n)) continue; v.add(n); const p = T[n];
    const e1 = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], e2 = [p[6] - p[0], p[7] - p[1], p[8] - p[2]], h = [-dz * e2[1], dz * e2[0] - dx * e2[2], dx * e2[1]], a = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(a) < 1e-9) continue; const s = [x - p[0], y - p[1], z - p[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / a; if (u < -1e-6 || u > 1 + 1e-6) continue;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], w = (dx * q[0] + dz * q[2]) / a; if (w < -1e-6 || u + w > 1 + 1e-6) continue; const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / a; if (t > .02 && t < d) { d = t; nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; } }
  if (!nn) return null; const l = Math.hypot(...nn); return { d, n: nn.map(c => c / l) };
}
// un cartel de w x h con el centro a la altura y, mirando desde (x, z) hacia (dx, dz). null si la pared no es lisa ahi
export function apoya(x, y, z, dx, dz, w, h, max = 14) {
  const c = rayo(x, y, z, dx, dz, max); if (!c || Math.abs(c.n[0] * dx + c.n[2] * dz) < .985) return null; for (const a of [-1, -.88, -.75, -.5, -.25, 0, .25, .5, .75, .88, 1]) for (const b of [-1, 0, 1]) { if (!a && !b) continue; const u = a * (w / 2 + .06), q = rayo(x + Math.abs(dz) * u, y + b * (h / 2 + .04), z + Math.abs(dx) * u, dx, dz, max); if (!q || Math.abs(q.d - c.d) > .012) return null; }
  for (const a of [-1, 1]) for (const e of [.15, .35, .55]) { const u = a * (w / 2 + e), q = rayo(x + Math.abs(dz) * u, y - h / 2, z + Math.abs(dx) * u, dx, dz, max); if (q && q.d < c.d - .2) return null; } // un pilar pegado al borde lo taparia de costado
  const px = x + dx * c.d, pz = z + dz * c.d; return tapado(px, pz, y - h / 2, y + h / 2, w) ? null : [px, y, pz, -dx, -dz];
}
