// Hace las hojas del mapa chico (recursos/mapa): el mismo dibujo del mapa grande, sin los nombres, cortado en cuadrados.  Uso: npm run mapa
// Va aparte de generar.mjs porque necesita sharp. Si cambia mapa.svg, hay que volver a hacerlas.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp'; import { HOJA, PUNTOS, HAY } from './hojas.js';
const aca = f => fileURLToPath(new URL(f, import.meta.url)), sale = aca('../../recursos/mapa'), t0 = Date.now(); fs.rmSync(sale, { recursive: true, force: true }); fs.mkdirSync(sale, { recursive: true });
const svg = fs.readFileSync(aca('mapa.svg'), 'utf8').replace(/<text[\s\S]*?<\/text>/g, '').replace(/<g id="escala"[\s\S]*?<\/g>/, ''), cola = []; let pesa = 0;
for (let i = HAY.i0; i <= HAY.i1; i++) for (let j = HAY.j0; j <= HAY.j1; j++) cola.push([i, j]); const cuantas = cola.length;
sharp.concurrency(1); await Promise.all(Array.from({ length: Math.max(1, os.cpus().length - 2) }, async () => { for (let q; q = cola.pop();) { const [i, j] = q;
  const b = await sharp(Buffer.from(svg.replace(/viewBox="[^"]*" width="\d+" height="\d+"/, `viewBox="${j * HOJA} ${-(i + 1) * HOJA} ${HOJA} ${HOJA}" width="${PUNTOS}" height="${PUNTOS}"`)), { unlimited: true }).flatten({ background: '#e5dabd' }).webp({ quality: 82, effort: 5 }).toBuffer(); pesa += b.length; fs.writeFileSync(path.join(sale, `${i}_${j}.webp`), b); } }));
console.log(`${cuantas} hojas, ${(pesa / 1e6).toFixed(1)} MB, en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
