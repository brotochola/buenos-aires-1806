// Achica las postales elegidas: de los png de 3840 x 2160 que saca pruebas/postales.mjs a lo que baja la pantalla de carga y lo que muestra el README.
//   node prototipos/taller/postales.mjs <carpeta de los png> [cuales]   ->  recursos/postales/<id>.webp (2560) y <id>-1920.webp, y docs/postales/<id>.jpg (1600)
// Cual de las tomas va, y como se retoca apenas el contraste, esta en ELEGIDAS
import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { ELEGIDAS } from './elegidas.mjs';
const [de, cuales] = process.argv.slice(2), va = r => { const d = fileURLToPath(new URL('../../' + r, import.meta.url)); fs.mkdirSync(d, { recursive: true }); return d; }, W = va('recursos/postales/'), D = va('docs/postales/'); let total = 0;
await Promise.all(Object.entries(ELEGIDAS).filter(([id]) => !cuales || cuales.split(',').includes(id)).map(async ([id, toma]) => {
  const o = sharp(path.join(de, toma + '.png')).removeAlpha(), de2 = (w, f) => o.clone().resize(w, w * 9 / 16, { kernel: 'lanczos3', fit: 'cover' }).sharpen({ sigma: .5, m1: .4, m2: 1.2 })[f === 'jpg' ? 'jpeg' : 'webp'](f === 'jpg' ? { quality: 86, mozjpeg: true } : { quality: 84, effort: 6, smartSubsample: true });
  const [a, b, c] = await Promise.all([de2(2560, 'webp').toFile(W + id + '.webp'), de2(1920, 'webp').toFile(W + id + '-1920.webp'), de2(1600, 'jpg').toFile(D + id + '.jpg')]); total += a.size + b.size + c.size; console.log(id.padEnd(16), ...[a, b, c].map(q => (q.size / 1024).toFixed(0).padStart(5) + ' KB'));
})); console.log((total / 1e6).toFixed(1), 'MB');
