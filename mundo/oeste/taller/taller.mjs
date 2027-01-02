// Hace los modelos del campo: mundo/oeste/modelos.bin y .json, y las texturas de mundo/oeste/tex/.  node mundo/oeste/taller/taller.mjs
// Lo de los surcos (repollos, trigo...) se hace aparte:  CUAL=huerta node mundo/oeste/taller/taller.mjs   y no necesita EZ-Tree
// Despues de cualquiera de las dos hay que correr  node prototipos/taller/al_juego.mjs : los naranjos, durazneros, sauces, pitas, cebollas y habas que usa el juego son los de WeedsJS, y ese paso los pone en lugar de estos. Tambien saca el repollo y la lechuga, que ya no van
// El ombu se hace aparte: despues de este, node mundo/oeste/taller/ombues.mjs
// Necesita Playwright y el paquete @dgreenheck/ez-tree (MIT): npm pack @dgreenheck/ez-tree, descomprimir y pasar la carpeta en EZ
import pw from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const aca = path.dirname(fileURLToPath(import.meta.url)), W = path.resolve(aca, '../../..'), EZ = process.env.EZ, PU = +(process.env.PUERTO || 8790), mime = { html: 'text/html', js: 'text/javascript', jpg: 'image/jpeg', png: 'image/png' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/ez/') ? path.join(EZ, u.slice(4)) : path.join(W, u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PU);
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 800, height: 600 } });
pg.on('console', m => { if (!/GPU stall|GL Driver/.test(m.text())) console.log(m.text().slice(0, 400)); }); pg.on('pageerror', e => console.log('ERROR', e.stack.slice(0, 600)));
fs.mkdirSync(W + '/mundo/oeste/tex', { recursive: true }); const SAL = process.env.SALE || '/tmp';
await pg.exposeFunction('guarda', (n, b64) => { const f = n.startsWith('/') ? SAL + n : path.join(W, 'mundo/oeste', n); fs.writeFileSync(f, Buffer.from(b64, 'base64')); console.log('escrito', f, (fs.statSync(f).size / 1024).toFixed(0) + ' KB'); });
await pg.goto(`http://localhost:${PU}/mundo/oeste/taller/${process.env.CUAL || 'taller'}.html`); await pg.waitForFunction(() => self.LISTO, null, { timeout: 280000 }).catch(e => console.log('no termino', e.message.slice(0, 100))); await b.close(); srv.close();
