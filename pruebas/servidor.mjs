// El servidor de esta computadora. Manda las mismas cabeceras que Vercel (salen de vercel.json): sin ellas el navegador no deja compartir memoria entre hilos, y el juego no arranca.
//   npm run ver              http://localhost:8000      PUERTO=8123 npm run ver, para otro
// Las pruebas lo usan con sirve(). Como Vercel, distingue mayusculas: en Windows, un archivo pedido con otra letra andaria aca y no publicado.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const RAIZ = fileURLToPath(new URL('..', import.meta.url)), CABECERAS = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers[0].headers.map(h => [h.key, h.value]));
const TIPO = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', wasm: 'application/wasm', glb: 'model/gltf-binary', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', ogg: 'audio/ogg', woff2: 'font/woff2', md: 'text/plain; charset=utf-8', txt: 'text/plain; charset=utf-8' };
// raiz: la carpeta. puerto: 0, uno libre. cambia(direccion, texto): para tocar un archivo al servirlo. tambien: { '/ez/': carpeta }, otras carpetas. falta(direccion): lo que se pidio y no esta
export async function sirve({ raiz = RAIZ, puerto = 0, quien = '127.0.0.1', cambia = null, tambien = {}, falta = null } = {}) {
  const srv = http.createServer((q, r) => {
    let u; try { u = decodeURIComponent(q.url.split('?')[0]); } catch { r.writeHead(400, CABECERAS); return r.end(); } const otra = Object.keys(tambien).find(k => u.startsWith(k)), base = path.resolve(otra ? tambien[otra] : raiz); let f = path.join(base, otra ? u.slice(otra.length) : u), d;
    const no = () => { falta?.(u); r.writeHead(404, CABECERAS); r.end(); }; if (f !== base && !f.startsWith(base + path.sep) && f !== base + path.sep) return no();
    try { d = fs.statSync(f); if (d.isDirectory()) { if (!u.endsWith('/')) { r.writeHead(301, { ...CABECERAS, location: encodeURI(u) + '/' }); return r.end(); } f = path.join(f, 'index.html'); u += 'index.html'; d = fs.statSync(f); } } catch { return no(); }
    const de = path.relative(fs.realpathSync.native(base), fs.realpathSync.native(f)), pide = path.relative(base, f); if (de !== pide && de.toLowerCase() === pide.toLowerCase()) return no();
    const c = { ...CABECERAS, 'content-type': TIPO[f.split('.').pop().toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' }; if (cambia && /\.(js|html)$/.test(f)) { r.writeHead(200, c); return r.end(cambia(u, fs.readFileSync(f, 'utf8'))); }
    c['last-modified'] = d.mtime.toUTCString(); if (Date.parse(q.headers['if-modified-since']) >= Math.floor(d.mtimeMs / 1000) * 1000) { r.writeHead(304, c); return r.end(); }
    c['content-length'] = d.size; r.writeHead(200, c); if (q.method === 'HEAD') return r.end(); fs.createReadStream(f).on('error', () => r.destroy()).pipe(r);
  });
  await new Promise((r, x) => { srv.once('error', x); srv.listen(puerto, quien, r); }); return { puerto: srv.address().port, cierra: () => { srv.close(); srv.closeAllConnections(); } };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const puerto = +process.env.PUERTO || 8000;
  sirve({ puerto, quien: '::' }).then(() => console.log(`El juego: http://localhost:${puerto}\nEl editor de personajes: http://localhost:${puerto}/mundo/vida/personajes.html\nCtrl+C para cortar.`), e => { console.log(e.code === 'EADDRINUSE' ? `El puerto ${puerto} ya está en uso: hay otro servidor abierto. Cerralo, o elegí otro con PUERTO=8123.` : e.message); process.exit(1); });
}
