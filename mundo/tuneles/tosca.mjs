// La pared de tosca cavada a pico: color y relieve de 1,60 m de lado, que se repiten sin costura. La llama cavar.mjs.
// Cada golpe es un surco corto e inclinado, que entra de un lado y se va perdiendo del otro. Los nuevos comen a los viejos, como en la pared de verdad.
// El grano sale de la foto de tierra que ya usa la plaza (Poly Haven, CC0). El color, de la foto del tunel del Cabildo: pardo grisaceo, algo rosado, con motas claras.
import { createRequire } from 'node:module'; const sharp = createRequire(import.meta.url)('sharp');
const N = 1024, LADO = 1.6, MM = LADO / N, aqui = p => new URL(p, import.meta.url);
let semilla = 1806; const az = () => { semilla = (semilla + 0x6D2B79F5) | 0; let t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mezcla = (a, b, k) => a + (b - a) * k, suave = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

function ruido(n) { // ruido que se repite cada n celdas
  const g = Float32Array.from({ length: n * n }, az); return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => g[((r % n + n) % n) * n + (p % n + n) % n]; return mezcla(mezcla(q(i, j), q(i + 1, j), a), mezcla(q(i, j + 1), q(i + 1, j + 1), a), b); };
}
function borra(H, r) { // promedio de lo que hay alrededor, dando la vuelta en los bordes
  const a = new Float32Array(N * N), b = new Float32Array(N * N), n = 2 * r + 1;
  for (let j = 0; j < N; j++) { let s = 0; for (let i = -r; i <= r; i++) s += H[j * N + (i + N) % N]; for (let i = 0; i < N; i++) { a[j * N + i] = s / n; s += H[j * N + (i + r + 1) % N] - H[j * N + (i - r + N) % N]; } }
  for (let i = 0; i < N; i++) { let s = 0; for (let j = -r; j <= r; j++) s += a[((j + N) % N) * N + i]; for (let j = 0; j < N; j++) { b[j * N + i] = s / n; s += a[((j + r + 1) % N) * N + i] - a[((j - r + N) % N) * N + i]; } } return b;
}
export async function tosca() {
  const H = new Float32Array(N * N), F = new Float32Array(N * N), on = [[3, .012], [7, .007], [15, .0032], [34, .0016], [90, .0009]].map(([n, a]) => [ruido(n), a]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let h = 0; for (const [r, a] of on) h += (r(i / N, j / N) - .5) * 2 * a; H[j * N + i] = h; }
  const tiembla = ruido(60), borde = ruido(150);
  for (let g = 0; g < 620; g++) { // un golpe: largo, ancho y hondura en metros. Casi todos caen para el mismo lado, porque el que cava no cambia de mano
    const cx = az() * N, cy = az() * N, a = (az() < .8 ? 1.0 : -.75) + (az() + az() - 1) * .55, l = (.065 + az() * .11) / MM, w = (.011 + az() * .013) / MM, d = .006 + az() * .011, c = Math.cos(a), s = Math.sin(a), R = Math.ceil(l * .6 + w * 2), lado = az() < .5 ? 1 : -1;
    const base = H[((cy | 0) % N) * N + ((cx | 0) % N)];
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const i = ((Math.round(cx) + x) % N + N) % N, j = ((Math.round(cy) + y) % N + N) % N, k = j * N + i, t = (x * c + y * s) / l + .5; if (t < -.08 || t > 1.08) continue; const q = (tiembla(i / N, j / N) - .5) * .7, b = (-x * s + y * c) / w + q, m = Math.abs(b); if (m > 1.9) continue;
      const entra = suave(-.05, .16, t) * (1 - t * .82) * suave(1.06, .8, t), p = b * lado > 0 ? 1 - m * m : 1 - m ** 1.25, k0 = entra * Math.min(1, Math.max(0, p) * 2.2), honda = H[k] + Math.min(0, base - H[k]) * .6 * k0 - d * entra * p; // una pared del surco cae derecha, la otra tendida
      if (p > 0) { F[k] = Math.max(F[k] * .5, k0); H[k] = honda; } else H[k] += .0011 * entra * suave(1, 1.25, m) * suave(1.9, 1.25, m) * borde(i / N, j / N) * suave(.004, -.002, H[k] - base); // la tierra que levanta el fierro
    } }
  for (let g = 0; g < 7; g++) { let x = az() * N, y = az() * N, a0 = az() * 6.28, a = a0; const n = 120 + az() * 240; for (let k = 0; k < n; k++) { a += (az() - .5) * 1.1 + (a0 - a) * .12; x += Math.cos(a) * 1.3; y += Math.sin(a) * 1.3; for (let q = -1; q <= 1; q++) { const i = ((x + q | 0) % N + N) % N, j = ((y | 0) % N + N) % N; H[j * N + i] -= (q ? .0008 : .003) * Math.min(1, k / 20, (n - k) / 40); } } } // rajaduras
  const mota = new Float32Array(N * N); for (let g = 0; g < 800; g++) { const x = az() * N, y = az() * N, r = .7 + az() ** 7 * 6, el = .6 + az() * .8, gi = az() * 3, k = az() < .78 ? 1 : -1; for (let q = -9; q <= 9; q++) for (let p = -9; p <= 9; p++) { const m = suave(r, r * .55, Math.hypot(p * Math.cos(gi) + q * Math.sin(gi), (q * Math.cos(gi) - p * Math.sin(gi)) * el) * (1 + az() * .25)); if (!m) continue; const i = ((x + p | 0) % N + N) % N, j = ((y + q | 0) % N + N) % N, n = j * N + i; if (k > 0) mota[n] = Math.max(mota[n], m * (.35 + .5 * (r / 8))); H[n] += k * m * r * .00016; } } // piedritas claras y huequitos

  const gr = Float32Array.from(await sharp(aqui('../../recursos/tex/tierra_c.jpg').pathname.slice(1)).resize(N, N).greyscale().raw().toBuffer(), v => v / 255), fondo = borra(gr, 22), liso = borra(H, 13);
  const C = Buffer.alloc(N * N * 3), B = Buffer.alloc(N * N * 3), veta = ruido(4), veta2 = ruido(11); let lo = 1e9, hi = -1e9; for (const h of H) { lo = Math.min(lo, h); hi = Math.max(hi, h); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, at = (x, y) => H[((y + N) % N) * N + (x + N) % N], dx = (at(i + 1, j) - at(i - 1, j)) / (2 * MM), dy = (at(i, j + 1) - at(i, j - 1)) / (2 * MM), l = Math.hypot(dx, dy, 1);
    B[k * 3] = 127.5 - dx / l * 127.5; B[k * 3 + 1] = 127.5 + dy / l * 127.5; B[k * 3 + 2] = (H[k] - lo) / (hi - lo) * 255; // como las demas: normal en rojo y verde, altura en azul
    const g = (gr[k] - fondo[k]), v = veta(i / N, j / N) * .6 + veta2(i / N, j / N) * .4, t = 1 + g * 1.5 + (v - .5) * .2 + F[k] * .10 + Math.max(-.34, Math.min(.16, (H[k] - liso[k]) * 34)), rosa = (v - .5) * .05;
    const base = [143 * (1 + rosa), 122, 105 * (1 - rosa)]; for (let c = 0; c < 3; c++) C[k * 3 + c] = Math.max(0, Math.min(255, mezcla(base[c] * t, [203, 192, 170][c] * (1 + g), mota[k])));
  }
  const img = (b) => sharp(b, { raw: { width: N, height: N, channels: 3 } }); await img(C).webp({ quality: 82 }).toFile(aqui('tosca_c.webp').pathname.slice(1)); await img(B).webp({ quality: 88, smartSubsample: true }).toFile(aqui('tosca_n.webp').pathname.slice(1));
  return { H, N };
}
if (process.argv[1]?.endsWith('tosca.mjs')) { const { H } = await tosca(); // una prueba a ojo: la textura repetida 2 x 2, con una luz de costado
  const S = 2 * 700, out = Buffer.alloc(S * S * 3), c = await sharp(aqui('tosca_c.webp').pathname.slice(1)).raw().toBuffer(), n = await sharp(aqui('tosca_n.webp').pathname.slice(1)).raw().toBuffer(), L = [-.62, .5, .6];
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = ((j * N * 2 / S | 0) % N) * N + (i * N * 2 / S | 0) % N, x = n[k * 3] / 127.5 - 1, y = n[k * 3 + 1] / 127.5 - 1, z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), e = .18 + 1.15 * Math.max(0, x * L[0] + y * L[1] + z * L[2]); for (let q = 0; q < 3; q++) out[(j * S + i) * 3 + q] = Math.min(255, c[k * 3 + q] * e); }
  if (process.argv[2]) await sharp(out, { raw: { width: S, height: S, channels: 3 } }).jpeg({ quality: 88 }).toFile(process.argv[2]); }
