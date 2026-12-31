// Vuelve a dibujar mundo/plantas/hojas.webp:  node mundo/plantas/dibuja.mjs [foto.png]   Necesita Playwright.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const pw = createRequire(import.meta.url)('playwright'), aca = path.dirname(new URL(import.meta.url).pathname), b = await pw.chromium.launch(), pg = await b.newPage({ viewport: { width: 2070, height: 1560 } });
pg.on('pageerror', e => console.log('ERROR', e.stack.slice(0, 500))); await pg.exposeFunction('guarda', s => { fs.writeFileSync(aca + '/hojas.webp', Buffer.from(s, 'base64')); console.log('hojas.webp', (fs.statSync(aca + '/hojas.webp').size / 1024).toFixed(0) + ' KB'); });
await pg.setContent('<body style="margin:8px"></body>'); await pg.addScriptTag({ type: 'module', content: fs.readFileSync(aca + '/dibuja.js', 'utf8') }); await pg.waitForFunction(() => self.LISTO, null, { timeout: 60000 }); if (process.argv[2]) await pg.screenshot({ path: process.argv[2] }); await b.close();
