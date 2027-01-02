// El nombre del juego como dibujo: se ve bien desde el primer instante, sin esperar a que baje la letra. Se hornea una vez:
//   npm i --no-save opentype.js sharp && node prototipos/taller/titulo.mjs <redonda.ttf> <cursiva.ttf>   ->  recursos/interfaz/titulo.webp
// La letra es IM Fell DW Pica (OFL), de Google Fonts.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const r = createRequire(process.env.MODULOS || import.meta.url), ot = r('opentype.js'), lee = f => { const b = fs.readFileSync(f); return ot.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, [R, I] = process.argv.slice(2).map(lee);
// una linea: las letras con su kerning y un poco de aire entre una y otra
function linea(F, txt, cuerpo, aire, x0, y) { const e = cuerpo / F.unitsPerEm, G = F.stringToGlyphs(txt); let x = x0, d = ''; G.forEach((g, i) => { if (i) x += F.getKerningValue(G[i - 1], g) * e + aire; d += g.getPath(x, y, cuerpo).toPathData(1); x += g.advanceWidth * e; }); return [d, x]; }
const [a, W] = linea(R, 'LA RECONQUISTA', 118, 7, 0, 92), [, w] = linea(I, 'Buenos Aires 1806', 62, 1.5, 0, 0), [b] = linea(I, 'Buenos Aires 1806', 62, 1.5, 0, 172), H = 194, F = (y, g) => `M${(w + 34).toFixed(1)} ${y}H${W.toFixed(1)}v${g}H${(w + 34).toFixed(1)}z`; // el filete doble sigue a la segunda linea
fs.mkdirSync(new URL('../../recursos/interfaz/', import.meta.url), { recursive: true });
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${Math.ceil(W + 8)} ${H + 8}" fill="#fff4dc"><path d="${a}${b}${F(150, 4)}${F(157, 1.5)}"/></svg>`, sale = fileURLToPath(new URL('../../recursos/interfaz/titulo.webp', import.meta.url));
const q = await r('sharp')(Buffer.from(svg), { density: 144 }).resize(1600).webp({ lossless: true }).toFile(sale); console.log(q.width, 'x', q.height, (q.size / 1024).toFixed(1), 'KB');
