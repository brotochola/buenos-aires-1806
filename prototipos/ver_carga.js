// La pantalla de carga sola, con los avisos que manda el juego de verdad, pero con tiempos inventados: los hilos no estan, y dura 30 segundos para poder mirarla.
//   ?limpio  sin los botones    ?foto=3  empieza por esa y no avanza la carga
import { pantallaDeCarga } from '../src/pagina/carga.js'; import { POSTALES } from '../src/pagina/postales.js';
const Q = new URLSearchParams(location.search), $ = i => document.getElementById(i), DURA = 30; if (Q.has('limpio')) document.body.classList.add('limpio'); if (Q.has('foto')) localStorage.setItem('postal1806', Q.get('foto')); $('proto').inert = false;
// que parte, cuando empieza y cuando termina (de 0 a 1), y cuanto hay
const GUION = [['baja', 0, .3, 64e6], ['plaza', .12, .34], ['firme', .32, .36], ['campo', .34, .46], ['verde', .46, .52], ['cielo', .5, .54], ['materiales', .3, .8, 212], ['pulperia', .78, .82], ['gente', .8, .92, 140], ['carteles', .9, .94], ['ensayo', .94, 1, 60]];
const T = pantallaDeCarga($('carga'), { base: '../' }), t0 = performance.now(), fijo = Q.has('foto') ? +(Q.get('va') || .62) : 0; $('proto').inert = false; window.__lista = true; window.__telon = T;
const reloj = setInterval(() => { const u = fijo || Math.min(1, (performance.now() - t0) / 1000 / DURA); for (const [k, a, b, de] of GUION) if (u >= a) { const v = Math.min(1, (u - a) / (b - a)); T.avisa({ k, n: de ? Math.round(de * v) : undefined, de, ya: v >= 1 }); } if (u >= 1) { clearInterval(reloj); T.fin(); } }, 120);
$('menos').onclick = () => T.fotos.sigue(-1); $('mas').onclick = () => T.fotos.sigue(1); $('otra').onclick = () => location.reload(); addEventListener('keydown', e => { if (e.code === 'ArrowRight') T.fotos.sigue(1); else if (e.code === 'ArrowLeft') T.fotos.sigue(-1); });
if (!POSTALES.length) $('ct').textContent = 'Todavía no hay fotos.';
