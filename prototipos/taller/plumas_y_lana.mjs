// Dibuja otras dos superficies para los animales, hermanas de la del pelo (pelo.mjs), que tambien se repiten sin costura. Rojo: relieve y tono fino. Verde: manchas suaves de tono. Azul: no se usa.
//   plumas.webp   plumas encimadas como tejas, 8 a lo ancho y 8 a lo largo, con la punta hacia la izquierda (la cola)
//   lana.webp     mechones enrulados
// Uso: node prototipos/taller/plumas_y_lana.mjs
import sharp from 'sharp'; import { fileURLToPath } from 'url';
const L = 512, azar = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }, m = (a, p) => ((a % p) + p) % p, mix = (a, b, k) => a + (b - a) * k, suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const ruido = (x, y, P, s = 0) => { x *= P / L; y *= P / L; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), a = (p, q) => azar(m(p, P) + s, m(q, P) + s * 7); return mix(mix(a(i, j), a(i + 1, j), u), mix(a(i, j + 1), a(i + 1, j + 1), u), w); };
const tono = (x, y) => ruido(x, y, 5, 3) * .5 + ruido(x, y, 11, 4) * .3 + ruido(x, y, 23, 5) * .2;

// Una pluma nace en (columna + 1) y su punta llega dos columnas mas alla. Gana la que nace mas cerca de la cabeza (a la derecha): es la que tapa a las de atras
const N = 8, C = L / N, LARGO = 2.1, ANCHO = .66;
function pluma(x, y) { const u = x / C, v = y / C, c0 = Math.floor(u);
  for (let c = c0 + Math.ceil(LARGO); c >= c0; c--) for (const r of [0, 1, -1]) { const corre = m(c, 2) * .5, fila = Math.floor(v - corre + .5) + r, k = [m(c, N), m(fila, N)], raiz = c + 1 + (azar(k[0] + 40, k[1]) - .5) * .35, s = (raiz - u) / LARGO; if (s < 0 || s > 1) continue; // s: de la raiz (0) a la punta (1)
    const d = (v - fila - corre - (azar(k[0], k[1] + 90) - .5) * .16 - (azar(k[0] + 7, k[1]) - .5) * .25 * s) / ANCHO, borde = Math.sqrt(Math.max(0, 1 - Math.max(0, (s - .45) / .55) ** 2.4)); if (Math.abs(d) > borde) continue;
    const orilla = 1 - Math.max(Math.abs(d) / borde, suave(.45, 1, s) * .98), barba = Math.sin((s * LARGO * C + Math.abs(d) * C * .8) * 1.15 + azar(k[0], k[1]) * 6) * .5 + .5; // las barbas salen del cañon en diagonal
    return mix(.30, .80, s) + (azar(k[0] + 11, k[1] + 5) - .5) * .20 + (barba - .5) * .15 - (1 - suave(0, .10, orilla)) * .16 + (1 - suave(.02, .06, Math.abs(d))) * .10; } return .3; }

// La lana: pelos cortos que siguen un remolino, asi se enrulan en mechones. El remolino es el mismo ruido, que hace girar el rumbo mas de una vuelta
function lana(x, y) { let s = 0, t = 0, X = x, Y = y; const honda = ruido(x, y, 26, 31); for (let k = 0; k < 16; k++) { const g = ruido(X, Y, 20, 51) * 15, w = 1 - k / 16; s += w * azar(m(Math.round(X), L), m(Math.round(Y), L) + 5000); t += w; X += Math.cos(g); Y += Math.sin(g); } return s / t + (honda - .5) * .28; }

for (const [nombre, f, estira] of [['plumas', pluma, false], ['lana', lana, true]]) { const R = new Float32Array(L * L), B = Buffer.alloc(L * L * 3); for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { let s = 0; for (const [a, b] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) s += f(x + a, y + b); R[y * L + x] = s / 4; }
  let a = 0, b = 1; if (estira) { const q = [...R].sort((a, b) => a - b); a = q[q.length * .03 | 0]; b = q[q.length * .97 | 0]; }
  for (let i = 0; i < L * L; i++) { B[i * 3] = 255 * Math.min(1, Math.max(0, (R[i] - a) / (b - a))); B[i * 3 + 1] = 255 * tono(i % L, i / L | 0); } await sharp(B, { raw: { width: L, height: L, channels: 3 } }).webp({ quality: 88, smartSubsample: true }).toFile(fileURLToPath(new URL(`../animales/${nombre}.webp`, import.meta.url))); console.log(nombre + '.webp'); }
