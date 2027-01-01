// cielo.mjs: las nubes (src/dibujo/nubes.js). Que haya en cada hora, que ninguna tape el sol (la ciudad tiene su luz grabada), que al cambiar la hora el cielo nuevo llegue rapido,
// y que no se note cuando una imagen del cielo reemplaza a la otra. Con SALE=carpeta deja una foto por hora
import { abre, espera } from './placa.mjs'; import fs from 'node:fs';
const SALE = process.env.SALE || ''; if (SALE) fs.mkdirSync(SALE, { recursive: true });
const J = await abre({ guardado: { gente: 0, tiempos: false }, tope: 170 }); let mal = 0; const dice = (ok, t) => { console.log(ok ? 'bien ' : 'MAL  ', t); if (!ok) mal++; };
// lee la imagen del cielo que se esta viendo: cuanto tapan las nubes de 8 grados para arriba, y cuanto en el lugar del sol
const LEE = `(() => { const { NUB, R, uC } = __plaza, m = NUB.mapa, n = m.width, b = new Uint8Array(n * n * 4), T = []; R.readRenderTargetPixels(m, 0, 0, n, n, b);
 for (let j = 0; j < n; j += 7) for (let i = 0; i < n; i += 7) { const x = i / n * 2 - 1, y = j / n * 2 - 1, r = Math.hypot(x, y) / .6302; if (r < 1.43) T.push([b[(j * n + i) * 4 + 3], Math.sin(r) / Math.max(r, .01)]); } const todo = T.reduce((a, t) => a + t[1], 0), f = g => T.reduce((a, t) => a + (g(t[0]) ? t[1] : 0), 0) / todo;
 const d = uC.dir.value, q = Math.hypot(d.x, d.z) || 1, a = Math.acos(d.y) * .6302, X = Math.round((.5 + .5 * a * d.x / q) * n), Y = Math.round((.5 + .5 * a * d.z / q) * n); let s = 0, k = 0; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { s += b[((Y + j) * n + X + i) * 4 + 3]; k++; }
 return JSON.stringify({ espesa: f(v => v > 200), algo: f(v => v > 20), sol: s / k / 255, alto: d.y }); })()`;
const nuevo = async () => { const t = Date.now(); while (!await J.dib(`__plaza.NUB.fija`)) { await espera(50); if (Date.now() - t > 8000) return 8000; } return Date.now() - t; };
try {
  await J.limpia(); await J.pg(`__plaza.ajusta('alta')`);
  for (const m of ['manana', 'amanecer', 'atardecer', 'noche']) {
    await J.pg(`__plaza.momento('${m}')`); await J.pg(`__plaza.mira([10,1.7,-60],.6,.35)`); await espera(150); await nuevo(); const ms = Math.round(await J.dib(`__plaza.NUB.tardo`)), q = JSON.parse(await J.dib(LEE));
    dice(q.algo > .15 && q.algo < .75 && q.espesa > .08 && q.espesa < .6, `${m}: las nubes tapan ${Math.round(q.espesa * 100)} % del cielo, y algo se ve en ${Math.round(q.algo * 100)} %`); if (m !== 'manana') dice(ms > 0 && ms < 2500, `${m}: el cielo nuevo estuvo en ${ms} ms`);
    if (m !== 'noche') { // el viento corre: se adelanta el reloj de a cuatro minutos y se vuelve a mirar
      let peor = q.sol; for (let k = 1; k <= 8; k++) { await J.dib(`__plaza.NUB.adelanta(240)`); await nuevo(); peor = Math.max(peor, JSON.parse(await J.dib(LEE)).sol); } dice(peor < .12, `${m}: en media hora ninguna nube tapa el sol (lo mas, ${(peor * 100).toFixed(1)} %)`); }
    if (SALE) { await espera(700); await J.foto(`${SALE}/${m}.jpg`); }
  }
  await J.pg(`__plaza.momento('manana')`); await J.pg(`__plaza.vuela([-682,18,-3562],1.2,.5)`); await espera(1500); await nuevo();
  const D = JSON.parse(await J.dib(`new Promise(ok => { const N = __plaza.NUB, q = new OffscreenCanvas(240, 135), h = q.getContext('2d', { willReadFrequently: true }), D = []; let a = null, i = 0; const f = () => { if (i++ >= 480) return ok(JSON.stringify(D)); requestAnimationFrame(f); const c = __plaza.R.domElement; h.drawImage(c, 0, 0, c.width, c.height * .8, 0, 0, 240, 135); const d = h.getImageData(0, 0, 240, 135).data; if (a) { let s = 0; for (let k = 0; k < d.length; k += 4) s += Math.abs(d[k] - a[k]); D.push([s / d.length * 4, N.funde]); } a = d.slice(); }; requestAnimationFrame(f); })`));
  const P = D.filter(d => d[1] < 0).map(d => d[0]).sort((a, b) => a - b), F = D.filter(d => d[1] >= 0).map(d => d[0]); dice(F.length > 40 && P[P.length >> 1] > .05 && Math.max(...F) < P[P.length >> 1] * 1.5 + .2, `al reemplazar una imagen por otra no se nota: cambia ${Math.max(...F).toFixed(2)} de 255 por cuadro, como mucho, y el viento solo, ${P[P.length >> 1].toFixed(2)}`);
  for (const q of ['baja', 'media', 'maxima']) { await J.pg(`__plaza.ajusta('${q}')`); await espera(1500); await nuevo(); const r = JSON.parse(await J.dib(LEE)); dice(r.algo > .15 && r.algo < .75, `en ${q} tambien hay nubes: ${Math.round(r.algo * 100)} %, con ${await J.dib(`__plaza.NUB.mapa.width`)} puntos`); }
} catch (e) { dice(false, e.message); } dice(!J.errores.length, 'sin errores ' + JSON.stringify(J.errores.slice(0, 3)).slice(0, 600));
await J.cierra(); console.log(mal ? `${mal} mal` : 'El cielo está bien.'); process.exit(mal ? 1 : 0);
