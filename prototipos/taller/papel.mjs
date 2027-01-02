// El papel de la interfaz. Se hornea una vez: node prototipos/taller/papel.mjs  ->  recursos/interfaz/{cuaderno,portada,plano}.webp
// Verjurado, como el de la epoca: rayas finas del molde, los corondeles cada tanto, fibras, manchas de humedad y el borde sin cortar.
import sharp from 'sharp'; import { fileURLToPath } from 'node:url'; const SALE = fileURLToPath(new URL('../../recursos/interfaz/', import.meta.url));
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const LADO = 256, TABLA = new Float32Array(LADO * LADO); { const r = azar(1806); for (let i = 0; i < TABLA.length; i++) TABLA[i] = r(); }
function ruido(x, y) { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = xi & 255, b = xi + 1 & 255, c = (yi & 255) * LADO, d = (yi + 1 & 255) * LADO; return (TABLA[c + a] * (1 - u) + TABLA[c + b] * u) * (1 - v) + (TABLA[d + a] * (1 - u) + TABLA[d + b] * u) * v; }
const nube = (x, y, o) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += ruido(x, y) * a; t += a; a *= .5; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; } return s / t; };
const tope = (v, a, b) => v < a ? a : v > b ? b : v, sube = (a, b, v) => { v = tope((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

async function hoja(nombre, W, H, { color, sucio, borde = 9, lomo = null, dobleces = [], manchas = 26, verjura = 1, semilla = 1, q = 80 }) {
  const B = Buffer.alloc(W * H * 4), r = azar(semilla * 977), S = semilla * 31.7, L = Array.from({ length: manchas }, () => [r() * W, r() * H, 2 + r() ** 3 * 46, .25 + r() * .75]);
  const mancha = new Float32Array(W * H); for (const [mx, my, mr, f] of L) for (let y = Math.max(0, my - mr * 1.5 | 0); y < Math.min(H, my + mr * 1.5); y++) for (let x = Math.max(0, mx - mr * 1.5 | 0); x < Math.min(W, mx + mr * 1.5); x++) { const d = Math.hypot(x - mx, y - my) / mr * (1 + (nube(x / 9, y / 9, 2) - .5) * .7); mancha[y * W + x] += d < 1 ? f * (mr > 14 ? .05 + .2 * d ** 8 : .8 * (1 - d * d)) : 0; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, orilla = borde ? Math.min(x, y, W - 1 - x, H - 1 - y) - borde * (.35 + .9 * nube(x / 34 + S, y / 34, 3)) - (ruido(x / 2.3, y / 2.3) - .5) * 1.6 : 99;
    let l = 1 + (nube(x / 210 + S, y / 210, 4) - .5) * .11 + (nube(x / 5 + S, y / 3, 2) - .5) * .05 + (ruido(x * 1.9, y * 1.9) - .5) * .022;
    l += verjura * (Math.sin(y * 2.05 + (nube(x / 260, y / 50, 2) - .5) * 3) * .0085); const cd = Math.abs((x + 6 * (nube(y / 300, S, 2) - .5)) % 74 - 37); l += verjura * (cd < 1.5 ? .024 * (1.5 - cd) : cd < 9 ? -.011 * (1 - cd / 9) : 0); // las rayas y los corondeles
    const fib = nube(x / 40 + S, y / 1.2, 2) * nube(x / 1.3, y / 46 + S, 2); l -= fib > .44 ? (fib - .44) * .5 : 0;
    const bordeL = borde ? sube(70, 0, orilla) * .13 + sube(14, 0, orilla) * .1 : 0; let m = tope(mancha[i], 0, 1) * .42 + bordeL + sube(.57, .8, nube(x / 330 + S * 2, y / 270, 4)) * .2;
    if (lomo !== null) { const d = Math.abs(x - lomo), a = x - lomo; l -= .3 * Math.exp(-d / 9) + .13 * Math.exp(-d / 46) - (a > 0 ? .035 * Math.exp(-((d - 78) ** 2) / 1300) : .02 * Math.exp(-((d - 90) ** 2) / 1600)); }
    for (const [eje, donde, f] of dobleces) { const d = (eje ? y : x) - donde - (nube((eje ? x : y) / 90, donde, 2) - .5) * 2.5, a = Math.abs(d); l += f * (a < 1.3 ? -.13 : d > 0 ? .045 * Math.exp(-a / 15) : -.05 * Math.exp(-a / 22)); m += f * .1 * Math.exp(-a / 7) * ruido((eje ? x : y) / 13, donde); }
    for (let c = 0; c < 3; c++) B[i * 4 + c] = tope((color[c] * (1 - m) + sucio[c] * m) * l, 0, 255); B[i * 4 + 3] = tope((orilla + .7) * 255 / 1.4, 0, 255);
  }
  const s = await sharp(B, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: q, alphaQuality: 90, effort: 5 }).toFile(SALE + nombre + '.webp'); console.log(nombre, W, H, (s.size / 1024 | 0) + ' KB');
}
const TRAPO = { color: [237, 226, 200], sucio: [158, 118, 70] };
await Promise.all([
  hoja('cuaderno', 1500, 900, { ...TRAPO, lomo: 750, semilla: 2 }),
  hoja('portada', 600, 880, { ...TRAPO, semilla: 5, manchas: 14 }),
  hoja('plano', 520, 1080, { color: [226, 220, 200], sucio: [150, 122, 84], borde: 0, dobleces: [[1, 360, 1], [1, 720, .8], [0, 262, .35]], semilla: 9, manchas: 20, verjura: .7 })]);
