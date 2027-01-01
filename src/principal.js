// Hilo principal. No dibuja ni calcula fisica: junta teclas y mouse, maneja el panel y se los pasa a los otros dos.
//   principal.js --mando--> fisica.js  (Rapier, WASM)  --posiciones--> visor.js (three.js sobre OffscreenCanvas)
//   principal.js --mando-----------------------------------------------^   la mirada va directo al dibujo, sin esperar a la fisica
// Los numeros van en columnas de sab-polyfill, sobre memoria compartida: tres lugares por par de hilos y nadie espera a nadie. Lo que pasa de vez en cuando, por postMessage.
import { createSync } from './lib/sab-polyfill/index.js';
import { clock } from './lib/sab-polyfill/metrics.js';
import { VISTAS, FUENTES, TONO, COLUMNAS, M, PIE, DIOS, ORBITA, ETAPAS_FISICA, ETAPAS_DIBUJO, D, T_FISICA, T_ENVIO, T_DIBUJO, T_PLACA, T_LLEGADA, MOMENTOS, clamp } from './datos.js';
import * as charla from './pagina/charla.js';
import { guia } from './pagina/guia.js';
import { panelFino } from './pagina/panel.js';
import { deTexto } from './ajustes.js';
import * as sonido from './pagina/sonido.js';
import { pantallaDeCarga } from './pagina/carga.js';
import { ponArmas } from './pagina/armas.js'; import { ruidosDe } from './pagina/ruidos.js';
import { BOCAS } from '../mundo/tuneles/trazado.js';

const $ = id => document.getElementById(id), cv = $('c'), tactil = matchMedia('(pointer:coarse)').matches;
const E = { vista: 'mercado', gente: 140, hora: 8.8, luz: 2, bruma: 8, barro: 45, luna: 3, fiesta: false, calidad: 'auto', toques: {}, ab: null, avanzado: false, mapa: true, sonido: true, fps: false, tiempos: false, tercera: true, zoom: 3.2, dios: false, plano: false, cierto: false, panel: false, p: null, yaw: 0, pit: 0, orb: null };
try { const g = JSON.parse(localStorage.getItem('plaza1806') || '{}'); if (g.luz !== 2) { delete g.hora; g.luz = 2; } if (Array.isArray(g.orb)) g.orb = null; Object.assign(E, g); } catch { }
{ const r = /[?&]ajustes=/.test(location.search) && deTexto(decodeURIComponent(location.search)); if (r) Object.assign(E, { calidad: r.calidad || E.calidad, toques: r.toques, ab: null }); } // los que vienen en la direccion mandan
E.mide = E.panel && E.avanzado;
sonido.prende(E.sonido);
E.hora = MOMENTOS.reduce((a, b) => Math.abs(b.hora - E.hora) < Math.abs(a.hora - E.hora) ? b : a).hora;

// ---------- los otros dos hilos ----------
const falla = t => { const c = $('ct'); if (c) c.textContent = t; $('nota').textContent = t; }; // si el juego igual puede empezar, queda abajo del titulo
if (!self.crossOriginIsolated) { const t = 'A esta dirección le faltan los permisos para que los hilos del juego compartan memoria.' + (/^(localhost|127\.|\[::1\])/.test(location.hostname) ? ' Cerrá el servidor y abrilo con: npm run ver' : ''); falla(t); await new Promise(() => { }); /* y aca se queda. Son las cabeceras COOP y COEP: estan en vercel.json */ }
const sync = createSync({ transport: 'shared', columns: COLUMNAS }), s = sync.join('main'), m = s.cols.mando;
const sitio = () => { s.pull(); return s.cols.sitio; }; // donde esta parado, segun la fisica
const hilo = (u, n) => { const w = new Worker(new URL(u, import.meta.url), { type: 'module', name: n }); w.onerror = e => falla(`Error en el hilo de ${n}: ${e.message || 'no se pudo bajar un archivo. Recargá la página.'}`); return w; };
const pantalla = () => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1 });
let pinta = null, fisica = null, lista = false; const carga = pantallaDeCarga($('carga'), tactil), FALTAN = new Set(['dibujo', 'fisica']);
function listo(hilo) { FALTAN.delete(hilo); if (FALTAN.size) return; lista = true; carga.fin(); ayuda(modo !== ORBITA && !E.p); } // recien aca empieza el juego
if (!cv.transferControlToOffscreen) falla('Este navegador no puede dibujar en otro hilo (OffscreenCanvas). Probá con una versión nueva de Chrome, Edge, Firefox o Safari.');
else {
  pinta = hilo('./pinta.js', 'dibujo'); fisica = hilo('./fisica.js', 'física'); const directo = new MessageChannel(); // por aca el dibujo le cuenta a la fisica como es la plaza, una sola vez
  const c = cv.transferControlToOffscreen(), mapa = $('mapa').transferControlToOffscreen();
  pinta.postMessage({ sync: sync.setup('pinta'), lienzo: c, mapa, puerto: directo.port1, E, tactil, pantalla: pantalla() }, [c, mapa, directo.port1, ...sync.transfer('pinta')]);
  fisica.postMessage({ sync: sync.setup('fisica'), puerto: directo.port2 }, [directo.port2, ...sync.transfer('fisica')]);
  if (!tactil) fisica.postMessage({ t: 'armas' }); // en el telefono no hay armas ni blancos
  const NOTA = $('nota').textContent;
  pinta.onmessage = ({ data: d }) => {
    if (d.t === 'carga') carga.avisa(d); else if (d.t === 'lista') listo('dibujo'); else if (d.t === 'nota') $('nota').textContent = d.txt || NOTA; else if (d.t === 'diag') $('diag').textContent = d.txt; else if (d.t === 'falla') falla(d.txt); else if (d.t === 'luz') luzLista?.(); else if (d.t === 'gente') { charla.censo(d.lista); charla.precarga(); } else if (d.t === 'cerca') enfrente(d); else if (d.t === 'tunel') tunelListo?.('dibujo', d.mal); else if (d.t === 'ladra') sonido.ladra(d); else if (d.t === 'mirada') { yaw = d.yaw; pit = d.pit; envia(); } else if (d.t === 'llegue') { if (d.n === viaje.n) viaje.ya ? viaje.ya() : llega(viaje.v); }
    else if (d.t === 'perdida') { falla('La placa de video se reinició. Recargá la página y elegí la calidad Liviana.'); E.calidad = 'baja'; E.toques = {}; E.ab = null; guarda(); }
  };
  fisica.onmessage = ({ data: d }) => { if (d.t === 'carga') carga.avisa(d); else if (d.t === 'tunel') tunelListo?.('fisica', d.mal); else if (d.t === 'arma') { const p = sitio(); ruidosDe.x = p[0]; ruidosDe.y = p[1]; ruidosDe.z = p[2]; AR?.evento(d.d); } else if (d.t === 'mano') AR?.mano_(d); else if (d.t === 'lista') listo('fisica'); else if (d.t === 'falla') falla(d.txt); };
}
// ---------- hablar con alguien: el dialogo se lleva aca; la fisica lo frena y lo da vuelta, y el dibujo le acerca la camara ----------
let cerca = null; function enfrente(d) { cerca = d.id ? d : null; const b = $('hablar'); b.classList.toggle('on', !!cerca && !charla.charlando()); if (cerca) b.lastElementChild.textContent = cerca.boca ? (bajo ? `Salir por ${deBoca(cerca.boca).n}` : 'Bajar al túnel') : `Hablar con ${charla.comoLoLlamo(cerca.id).replace(/^el /, 'el ')}`; }
function habla() {
  if (!cerca || charla.charlando() || cambiando || modo !== PIE) return; if (cerca.boca) return bajo ? sube(cerca.boca) : baja(cerca.boca); const q = cerca; $('hablar').classList.remove('on'); AR?.guarda(); suelta(); if (document.pointerLockElement) document.exitPointerLock();
  fisica.postMessage({ t: 'charla', id: q.id, n: q.n, x: q.x, z: q.z, cerca: q.cerca });
  charla.empieza(q.id, x => { pinta.postMessage({ t: 'charla', d: { id: q.id, ...x } }); if (x.fin) { fisica.postMessage({ t: 'charla' }); try { if (!tactil) cv.requestPointerLock()?.catch?.(() => { }); } catch { } cv.focus({ preventScroll: true }); } });
}
$('hablar').onclick = habla;
// ---------- los tuneles (mundo/tuneles). Se bajan a la computadora la primera vez que uno entra, con la pantalla en negro. Se sale por cualquier boca: lo de alrededor se prepara antes de aparecer ----------
let bajo = null, tunelListo = null; const deBoca = id => BOCAS.find(b => b.id === id), respiro = q => new Promise(r => setTimeout(r, q)); // bajo: la boca por la que se entro, o null si se esta arriba
async function cruza(titulo, antes, llega) {
  if (cambiando || !lista || charla.charlando()) return false; cambiando = 'tunel'; const v = $('velo'); $('hablar').classList.remove('on'); v.firstElementChild.textContent = titulo; v.lastElementChild.textContent = ''; v.classList.remove('dia'); v.classList.add('on'); await respiro(750); let mal = null;
  try { await antes?.(); } catch (e) { mal = e; console.error(e); } if (!mal) llega(); await respiro(mal ? 0 : 450); if (mal) v.lastElementChild.textContent = 'No se pudo abrir el túnel. Probá de nuevo.'; if (mal) await respiro(2200); v.classList.remove('on'); cambiando = null; guardaLuego(); return !mal;
}
const traeTunel = b => new Promise((ya, no) => { const faltan = new Set(['dibujo', 'fisica']), fin = setTimeout(() => no(new Error('el túnel tardó demasiado')), 30000); tunelListo = (h, mal) => { if (mal) { clearTimeout(fin); no(new Error(mal)); } faltan.delete(h); if (!faltan.size) { clearTimeout(fin); ya(); } }; pinta.postMessage({ t: 'baja', d: b.abajo.p }); fisica.postMessage({ t: 'baja' }); });
const prepara = p => new Promise(ya => { const fin = setTimeout(() => viaje.ya?.(), 8000); viaje.n++; viaje.v = null; viaje.ya = () => { clearTimeout(fin); viaje.ya = null; viaje.n++; ya(); }; pinta.postMessage({ t: 'voy', d: { n: viaje.n, p } }); });
const baja = id => { const b = deBoca(id); return cruza(`Bajo ${b.n}`, () => traeTunel(b), () => { bajo = b; modo = PIE; fov = 64; yaw = b.abajo.yaw; pit = -.06; envia([b.abajo.p[0], b.abajo.piso, b.abajo.p[1]]); textosModo(); }); };
const sube = id => { const b = id ? deBoca(id) : bajo; return cruza(b.arriba.n, () => prepara(b.arriba.p), () => { bajo = null; yaw = b.arriba.yaw; pit = 0; envia(b.arriba.p); textosModo(); }); };
const manda = d => pinta?.postMessage({ t: 'E', d }); // ajustes: el dibujo los junta y los aplica una vez por cuadro

// ---------- mando: lo que decide el que mira. Va entero en cada cambio; si no hay buffer libre sale apenas vuelve uno, con lo ultimo ----------
const evento = { ms: 0, n: 0 }; let modo = PIE, yaw = 0, pit = 0, dist = 100, fov = 60; const T = [0, 0, 0], tecla = {}; let palo = [0, 0], G = null;
function envia(tele) {
  const t0 = performance.now();
  const k = (a, b) => (tecla[a] || tecla[b] ? 1 : 0);
  m[M.MODO] = modo; m[M.YAW] = yaw; m[M.PIT] = pit; m[M.F] = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - palo[1]; m[M.L] = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + palo[0]; m[M.U] = k('Space', modo === DIOS ? 'KeyE' : 'Space') - k('KeyC', 'KeyQ');
  m[M.CORRE] = k('ShiftLeft', 'ShiftRight'); m[M.TOPE] = E.gente; m[M.TX] = T[0]; m[M.TY] = T[1]; m[M.TZ] = T[2]; m[M.DIST] = dist; m[M.FOV] = fov; m[M.BAJO] = bajo ? 1 : 0; m[M.TERCERA] = E.tercera && !bajo && !AR?.i ? 1 : 0; /* con un arma en la mano se mira siempre desde los ojos; E.tercera no se toca, y al guardarla vuelve sola la vista de antes */ m[M.ZOOM] = E.zoom; m[M.VISTO] = document.hidden || G?.abierto() ? 0 : 1; /* con el mapa abierto el juego espera */
  if (tele) { m[M.TELE] = (m[M.TELE] + 1) % 1e6; m[M.PX] = tele[0]; m[M.PY] = tele[1]; m[M.PZ] = tele[2]; }
  const t = clock(); m[M.SEG] = Math.floor(t / 1000); m[M.MS] = t % 1000; s.commit(); evento.ms += performance.now() - t0; evento.n++;
}
const ojo = () => { const h = Math.cos(pit); return [T[0] + Math.sin(yaw) * h * dist, T[1] - Math.sin(pit) * dist, T[2] + Math.cos(yaw) * h * dist]; }; // de donde mira la orbita
const viaje = { n: 0, v: null }; // a que vista se esta yendo. El hilo de dibujo arma lo de alrededor mientras se sigue viendo el lugar de siempre, y contesta 'llegue': son dos o tres decimas de segundo, en lugar de quedar quieto
function ir(id) { const v = VISTAS.find(o => o.id === id) || VISTAS[0]; if (v.boca && lista) { quedate(); if (!bajo) baja(v.boca); return; } E.vista = v.id; boton(); if (!lista) return llega(v); viaje.n++; viaje.v = v; pinta.postMessage({ t: 'voy', d: { n: viaje.n, p: v.p } }); }
function quedate() { if (viaje.v) { viaje.n++; viaje.v = null; pinta?.postMessage({ t: 'voy', d: null }); } } // se arrepintio
function llega(v) {
  viaje.v = null; const alta = innerWidth < innerHeight, d = v.a.map((a, i) => a - v.p[i]), h = Math.hypot(d[0], d[2]); E.vista = v.id; bajo = null; modo = v.orb ? ORBITA : PIE; fov = v.f + (alta ? 14 : 0);
  yaw = Math.atan2(-d[0], -d[2]); pit = Math.atan2(d[1], h); if (v.orb) { T.splice(0, 3, ...v.a); dist = Math.hypot(h, d[1]) * (alta ? 1.5 : 1); } E.dios = false; if (v.orb) AR?.guarda(); envia(v.p); boton(); textosModo(); $('stick').classList.toggle('on', !v.orb); guardaLuego();
}
function dios(si) {
  if (bajo) return; // bajo tierra no hay donde volar
  quedate(); const deOrbita = modo === ORBITA ? ojo() : null; if (deOrbita) { E.vista = ''; boton(); }
  AR?.guarda(); E.dios = si; modo = si ? DIOS : PIE; envia(deOrbita); textosModo(); guardaLuego(); // al bajar o despegar, el lugar lo busca la fisica
}

// ---------- brujula, mapa y destino ----------
let teniaMouse = false; G = guia({ E, donde: () => { const p = sitio(); return modo === ORBITA ? [T[0], T[2]] : lista && p[1] ? [p[0], p[2]] : E.p ? [E.p[0], E.p[2]] : [0, 0]; }, yaw: () => yaw, aPie: () => lista && modo === PIE, cambia: (k, v) => { E[k] = v; manda({ [k]: v }); guardaLuego(); },
  pausa: si => { if (si) { teniaMouse = document.pointerLockElement === cv; suelta(); if (teniaMouse) document.exitPointerLock(); } else { envia(); if (teniaMouse) try { cv.requestPointerLock()?.catch?.(() => { }); } catch { } cv.focus({ preventScroll: true }); } } });

// ---------- guardar ----------
let tg; function guarda() { const p = sitio(); if (lista) { E.p = modo === ORBITA ? null : bajo ? bajo.arriba.p : [p[0], p[1], p[2]]; /* el que cierra estando abajo, vuelve en la boca */ E.orb = modo === ORBITA ? { t: [...T], d: dist } : null; E.yaw = yaw; E.pit = pit; } try { localStorage.setItem('plaza1806', JSON.stringify(E)); } catch { } }
function guardaLuego() { clearTimeout(tg); tg = setTimeout(guarda, 700); }

// ---------- panel ----------
let yaAyudo = false;
function boton() { for (const b of $('vistas').children) b.setAttribute('aria-pressed', b.dataset.v === E.vista); }
function tercera(si) { if (bajo) return; if (modo !== PIE) { if (modo === DIOS) dios(false); else return; } E.tercera = si; if (si && E.zoom < 1.8) E.zoom = 3.2; envia(); textosModo(); guardaLuego(); }
function textosModo() { $('persona').textContent = E.tercera ? 'Primera persona (V)' : 'Tercera persona (V)';  $('dios').setAttribute('aria-pressed', !!E.dios); $('mira').classList.toggle('on', modo === PIE && !tactil && (!E.tercera || !!AR?.i)); $('mira').classList.toggle('cruz', !!AR?.i); }
// ---------- las armas (pagina/armas.js). Solo en la computadora: en el telefono AR queda en null y no cambia nada ----------
var AR = tactil ? null : ponArmas({ m, envia, cambio: textosModo, donde: sitio, puede: () => lista && modo === PIE && !charla.charlando() && !cambiando && !viaje.v && !G.abierto() && !$('libreta').open }); // var: los mensajes de la fisica pueden llegar antes que esta linea
function textos() {
  for (const b of $('momentos').children) b.setAttribute('aria-pressed', +b.dataset.h === E.hora); $('v-bruma').textContent = E.bruma + '%'; $('v-barro').textContent = E.barro + '%'; $('v-luna').textContent = E.luna + '%'; $('v-gente').textContent = E.gente;
  for (const k of ['bruma', 'barro', 'luna', 'gente']) $(k).value = E[k]; for (const [id, k] of [['fiesta', 'fiesta'], ['verMapa', 'mapa'], ['suena', 'sonido'], ['verFps', 'fps'], ['verTiempos', 'tiempos'], ['plano', 'plano'], ['cierto', 'cierto']]) $(id).checked = E[k];
  { const c = $('calidad'), toco = Object.keys(E.toques).length > 0, o = c.querySelector('[value=propia]'); o.hidden = !toco; if (toco) o.textContent = c.querySelector(`[value=${E.calidad}]`).textContent + ', con cambios'; c.value = toco ? 'propia' : E.calidad; } $('mapa').classList.toggle('on', E.mapa); $('fps').classList.toggle('on', E.fps); $('tiempos').classList.toggle('on', E.tiempos); document.body.classList.toggle('midiendo', E.tiempos); $('fuentes').classList.toggle('on', E.cierto);
}
const fino = panelFino({ E, caja: $('perillas'), tactil, cambio: () => { textos(); manda({ calidad: E.calidad, toques: E.toques }); guardaLuego(); } }); $('avanzado').open = !!E.avanzado;
const miro = () => { E.panel = $('panel').open; E.avanzado = $('avanzado').open; E.mide = E.panel && E.avanzado; manda({ mide: E.mide }); mide(); guardaLuego(); }; $('avanzado').addEventListener('toggle', miro); // la placa se mide solo si se esta mirando
const cambia = (k, v) => { E[k] = v; textos(); manda({ [k]: v }); guardaLuego(); };
for (const k of ['bruma', 'barro', 'luna', 'gente']) $(k).addEventListener('input', e => { cambia(k, +e.target.value); if (k === 'gente') envia(); });
$('plano').addEventListener('change', e => cambia('plano', e.target.checked)); $('cierto').addEventListener('change', e => cambia('cierto', e.target.checked)); $('calidad').addEventListener('change', e => fino.calidad(e.target.value));
$('fiesta').addEventListener('change', e => { if (e.target.checked && E.hora < 19) momento('noche', { fiesta: true }); else cambia('fiesta', e.target.checked); });
$('suena').addEventListener('change', e => { E.sonido = e.target.checked; sonido.prende(E.sonido); guardaLuego(); }); $('verMapa').addEventListener('change', e => cambia('mapa', e.target.checked)); $('verFps').addEventListener('change', e => { E.fps = e.target.checked; textos(); mide(); guardaLuego(); });
// ---------- cambio de momento: fundido a negro, cambia la luz mientras no se ve, y vuelve. Lo puede llamar cualquier evento de la historia ----------
let cambiando = null, luzLista = null;
async function momento(id, mas = {}) {
  const x = MOMENTOS.find(q => q.id === id); if (!x || cambiando || !lista || charla.charlando()) return; if (x.hora === E.hora && !Object.keys(mas).length) return; cambiando = id; const v = $('velo'), pausa = q => new Promise(r => setTimeout(r, q)), k = MOMENTOS.indexOf(x), dia = charla.pasaElTiempo(k); v.firstElementChild.textContent = x.t; v.lastElementChild.textContent = charla.fecha(); v.classList.toggle('dia', dia); v.classList.add('on'); await pausa(750);
  Object.assign(E, { hora: x.hora }, mas); textos(); fisica.postMessage({ t: 'momento', k }); const lista_ = new Promise(r => { luzLista = r; }); manda({ hora: x.hora, ...mas, aviso: 1 }); await Promise.race([lista_, pausa(6000)]); await pausa(650); v.classList.remove('on'); cambiando = null; guardaLuego();
}
const ahora = () => MOMENTOS.findIndex(q => q.hora === E.hora), espera = () => momento(MOMENTOS[(ahora() + 1) % 4].id); $('esperar').onclick = espera;
for (const x of MOMENTOS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.h = x.hora; b.textContent = x.n; b.onclick = () => momento(x.id); $('momentos').append(b); }
$('verTiempos').addEventListener('change', e => { cambia('tiempos', e.target.checked); mide(); });
$('persona').onclick = () => { tercera(!E.tercera); cv.focus({ preventScroll: true }); };
$('dios').onclick = () => { dios(!E.dios); cv.focus({ preventScroll: true }); };
$('panel').addEventListener('toggle', miro);
for (const v of VISTAS) { if (v.armas && tactil) continue; const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v.id; b.textContent = v.n; b.onclick = () => { ir(v.id); ayuda(!v.orb); }; $('vistas').append(b); }
for (const [, n, t, d, v] of FUENTES) { const b = document.createElement('button'), i = document.createElement('i'), q = document.createElement('b'); b.type = 'button'; i.style.background = TONO[t]; q.textContent = n + '. '; b.append(i, q, d); b.onclick = () => ir(v); $('fuentes').append(b); }
function ayuda(si) { if (!si || yaAyudo) return; yaAyudo = true; const a = $('ayuda'); if (tactil) a.textContent = 'Arrastrá para mirar. Caminás con el círculo de la izquierda.'; a.style.opacity = 1; setTimeout(() => a.style.opacity = 0, 4200); }

// ---------- medidas: cada hilo manda las suyas y aca solo se escriben, dos veces por segundo y si se estan viendo ----------
let tarde = 0, tR = performance.now(); setInterval(() => { const n = performance.now(); if (!document.hidden) tarde = Math.max(tarde, n - tR - 100); tR = n; }, 100); // cuanto llega tarde un reloj de 100 ms: si este hilo se traba, se ve aca
let mideEnvio, costoMide = 0; const LIMITE = 1000 / 60, n1 = (v, d) => v.toFixed(d).replace('.', ','), ms = v => n1(v, v < 10 ? 2 : v < 100 ? 1 : 0) + ' ms', filas = [];
{ // el cuadro de tiempos se arma una vez; despues solo se cambian numeros y barras. lee: de donde sale cada valor. espera: tiempo de viaje, no de trabajo
  const med = i => () => s.cols.medidas[i], sit = i => () => s.cols.sitio[i], caja = $('grupos');
  const grupo = (t, sub, total, L) => { const h = document.createElement('h3'), v = document.createElement('b'), p = document.createElement('p'); h.append(t, v); p.textContent = sub; const c = document.createElement('section'); c.append(h, p); caja.append(c); filas.push({ v, lee: total }); for (const [n, lee, espera] of L) { const f = document.createElement('div'), a = document.createElement('span'), b = document.createElement('b'), i = document.createElement('i'); a.textContent = n; if (espera) f.className = 'espera'; f.append(i, a, b); c.append(f); filas.push({ v: b, i, lee }); } };
  grupo('Placa de video', 'Por cuadro. Trabaja en paralelo con los hilos.', med(4), ETAPAS_DIBUJO.slice(D.SOMBRAS, D.FINAL + 1).map((n, i) => [n, med(T_PLACA + i)]));
  grupo('Hilo de dibujo', 'Por cuadro. Es preparar y dar las órdenes a la placa.', med(3), ETAPAS_DIBUJO.map((n, i) => [n, med(T_DIBUJO + i)]));
  grupo('Hilo de física', 'Por paso, sesenta por segundo.', sit(4), ETAPAS_FISICA.map((n, i) => [n, sit(T_FISICA + i)]));
  const prom = {}; mideEnvio = () => { let a = 0, k = 0; for (const r of s.report()) if (r.dir === 'out' && r.pack) { a += r.pack.avg; k++; } if (k) prom.sale = a; if (evento.n) prom.evento = evento.ms / evento.n; evento.ms = evento.n = 0; };
  grupo('Memoria compartida', 'Por paso. Las barras claras son espera, no trabajo.', sit(T_ENVIO), [['Física: dejar el paso', sit(T_ENVIO)], ['Física → dibujo: hasta que lo lee', med(T_LLEGADA), 1], ['Página: dejar los mandos', () => prom.sale || 0], ['Página → física: hasta que los lee', sit(T_ENVIO + 3), 1], ['Página → dibujo: hasta que los lee', med(T_LLEGADA + 3), 1]]);
  grupo('Hilo principal', 'Por tecla o movimiento del mouse.', () => prom.evento || 0, [['Atender y mandar', () => prom.evento || 0], ['Actualizar este cuadro', () => costoMide], ['Mayor demora en medio segundo', () => tarde, 1]]);
}

function mide() {
  s.pull(); { const p = s.cols.medidas; if (p[0] && p[4]) { if (E.mide) fino.muestra({ placa: p[4], hilo: p[3] }); window.__plaza?.junta?.push([...p]); } }
  if (!E.fps && !E.tiempos) { tarde = 0; return; } const t0 = performance.now(), p = s.cols.medidas, f = s.cols.sitio; if (!p[0]) return;
  $('fps').textContent = `${n1(p[0], 0)} fps`; if (E.tiempos) {
    mideEnvio(); $('t-fps').textContent = `${n1(p[0], 0)} fps`; const lento = p[4] > p[3] ? ['la placa', p[4]] : ['el hilo de dibujo', p[3]];
    $('t-res').textContent = `Un cuadro cada ${ms(p[1])}, el peor ${ms(p[2])}. Lo más lento: ${lento[0]}, ${ms(lento[1])}.`;
    for (const q of filas) { const v = q.lee(); q.v.textContent = v < 0 ? 'no se puede medir' : ms(v); if (q.i) q.i.style.transform = `scaleX(${clamp(v / LIMITE, 0, 1)})`; }
    $('t-pie').textContent = `Del mouse al dibujo: ${p[7] ? ms(p[7]) : 'sin mover'}. Pasos por segundo: ${n1(f[5], 0)}, sin usar ${n1(p[T_LLEGADA + 2], 0)}. Cada paso: ${n1(f[T_ENVIO + 5] / 1024, 1)} KB. ${n1(p[5], 0)} dibujos, ${n1(p[6] / 1e6, 1)} M triángulos. ${n1(f[6], 0)} cuerpos, ${n1(f[7], 0)} en movimiento. ${p[8]}×${p[9]}.`;
  } tarde = 0; costoMide = performance.now() - t0;
}
setInterval(mide, 500); if (AR) setInterval(AR.cerca, 500);

// ---------- teclado, mouse y dedos ----------
addEventListener('keydown', e => {
  if (charla.charlando()) { if (!e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); charla.tecla(e); } return; }
  if (G.abierto()) { if (!e.ctrlKey && !e.metaKey && !e.altKey) G.tecla(e); return; }
  if (!lista || e.target.matches?.('input[type=range],select') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' && $('libreta').open) return $('libreta').close();
  if (AR && !e.repeat) { if (e.code === 'KeyF') return AR.alterna(); if (AR.i) { if (e.code === 'KeyR') return void AR.recarga(); if (/^Digit[1-9]$/.test(e.code)) return AR.saca(+e.code[5]); if (e.code === 'KeyV') { AR.guarda(); return tercera(true); } } } // con un arma en la mano, la R y los numeros son de ella. La V la guarda y pasa a tercera
  if (!e.repeat) { if (e.code === 'KeyE' && modo === PIE) { e.preventDefault(); return habla(); } if (e.code === 'KeyL') return verLibreta(); if (e.code === 'KeyR') return espera(); if (e.code === 'KeyG') return dios(!E.dios); if (e.code === 'KeyV') return tercera(!E.tercera); if (e.code === 'KeyM') { e.preventDefault(); if (!cambiando && !$('libreta').open) G.abre(); return; } if (/^Digit[1-4]$/.test(e.code)) { momento(MOMENTOS[e.code[5] - 1].id); return; } if (e.code === 'KeyT') { $('verTiempos').click(); return; } if (e.code === 'KeyX') { fino.salta(); return; } }
  if (!/^(Key[WASDQEC]|Arrow|Space|Shift)/.test(e.code)) return; if (modo !== ORBITA && !e.code.startsWith('Shift')) e.preventDefault(); if (e.repeat) return;
  tecla[e.code] = 1; if (e.code === 'Space') m[M.SALTO] = (m[M.SALTO] + 1) % 1e6; envia(); if (modo !== ORBITA) { $('ayuda').style.opacity = 0; guardaLuego(); }
});
function verLibreta() { const d = $('libreta'); if (d.open) return d.close(); charla.libreta(); suelta(); if (document.pointerLockElement) document.exitPointerLock(); d.showModal(); }
$('verLibreta').onclick = verLibreta; $('libreta').addEventListener('click', e => { if (e.target === $('libreta')) $('libreta').close(); }); $('lb-cerrar').onclick = () => $('libreta').close(); $('lb-nuevo').onclick = () => { charla.deNuevo(); charla.libreta(); };
const suelta = () => { for (const k in tecla) tecla[k] = 0; envia(); };
addEventListener('keyup', e => { if (tecla[e.code]) { tecla[e.code] = 0; envia(); guardaLuego(); } }); addEventListener('blur', suelta); document.addEventListener('visibilitychange', () => envia());
const gira = (dx, dy, k, tope) => { yaw -= dx * k * fov / 60; pit = clamp(pit - dy * k * fov / 60, -tope, tope); envia(); guardaLuego(); };
const libre = () => document.pointerLockElement === cv, dedos = new Map(); let sep = 0;
const orbita = (dx, dy, corre) => { // un dedo o boton izquierdo gira; dos dedos o boton derecho corre el centro
  if (!corre) { const k = 2 * Math.PI / innerHeight; yaw -= dx * k; pit = clamp(pit - dy * k, -1.5707, -.07); } else { const k = 2 * dist * Math.tan(fov * Math.PI / 360) / innerHeight, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pit); T[0] += (-cy * dx + sy * sp * dy) * k; T[1] += Math.cos(pit) * dy * k; T[2] += (sy * dx + cy * sp * dy) * k; }
  envia(); guardaLuego();
}, acerca = f => { dist = clamp(dist * f, 20, 700); envia(); guardaLuego(); };
cv.addEventListener('pointerdown', e => { if (charla.charlando()) return; cv.focus({ preventScroll: true }); if (modo !== ORBITA && e.pointerType === 'mouse') { if (libre()) return; captura = true; try { cv.requestPointerLock()?.catch?.(() => { }); } catch { } } dedos.set(e.pointerId, [e.clientX, e.clientY]); sep = 0; try { cv.setPointerCapture(e.pointerId); } catch { } });
// el clic que captura el mouse no dispara. Va con mousedown: con un boton apretado, el segundo no manda otro pointerdown
let captura = false; cv.addEventListener('mousedown', e => { if (captura || !libre()) { captura = false; return; } AR?.boton(e.button); }); if (!tactil) { addEventListener('mouseup', e => { if (e.button === 0) AR?.solto(); }); addEventListener('blur', () => AR?.solto(2)); } // soltar el clic tira las boleadoras; si se pierde el mouse, se bajan sin tirar
// un clic captura el mouse y Esc lo suelta; si el navegador no deja, se mira arrastrando
document.addEventListener('mousemove', e => { if (libre() && modo !== ORBITA && !charla.charlando()) gira(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200), .0022, 1.5); });
document.addEventListener('pointerlockchange', () => { dedos.clear(); if (!libre()) { AR?.solto(2); suelta(); } });
cv.addEventListener('pointermove', e => {
  const a = dedos.get(e.pointerId); if (!a || libre()) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; a[0] = e.clientX; a[1] = e.clientY; if (modo !== ORBITA) return gira(dx, dy, .0032, 1.35);
  if (dedos.size > 1) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (sep) acerca(sep / d); sep = d; orbita(dx / 2, dy / 2, true); } else orbita(dx, dy, e.buttons & 2);
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { dedos.delete(e.pointerId); sep = 0; }); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (charla.charlando()) return; if (modo === PIE && AR && (AR.i || performance.now() - AR.rueda < 400)) { e.preventDefault(); AR.corre(Math.sign(e.deltaY)); return; } if (modo === PIE) { e.preventDefault(); const z = (E.tercera ? E.zoom : 1.4) * Math.pow(1.12, Math.sign(e.deltaY)); if (z < 1.5) { if (E.tercera) tercera(false); } else if (E.tercera || e.deltaY > 0) { const antes = E.tercera; E.zoom = clamp(z, 1.5, 7); if (!antes) { E.zoom = 1.8; tercera(true); } envia(); guardaLuego(); } return; } if (modo !== ORBITA) return; e.preventDefault(); acerca(Math.pow(.95, -e.deltaY * .01)); }, { passive: false });
{ const q = $('stick'), i = q.firstElementChild; let id = null; const mv = e => { const r = q.getBoundingClientRect(); let x = (e.clientX - r.left - 58) / 48, y = (e.clientY - r.top - 58) / 48; const l = Math.max(1, Math.hypot(x, y)); palo = [x / l, y / l]; i.style.transform = `translate(${palo[0] * 38}px,${palo[1] * 38}px)`; envia(); };
  q.addEventListener('pointerdown', e => { id = e.pointerId; q.setPointerCapture(id); mv(e); }); q.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); for (const t of ['pointerup', 'pointercancel']) q.addEventListener(t, () => { id = null; palo = [0, 0]; i.style.transform = ''; envia(); guardaLuego(); }); }
addEventListener('resize', () => pinta?.postMessage({ t: 'pantalla', d: pantalla() }));

// ---------- arranque: donde habia quedado ----------
{ const { p, orb, yaw: y, pit: i, dios: d, vista } = E; $('panel').open = !!E.panel; ir(vista); if (modo === ORBITA && orb) { T.splice(0, 3, ...orb.t); dist = orb.d; yaw = y; pit = i; envia(); } else if (modo === PIE && p) { yaw = y; pit = i; E.dios = !!d; modo = d ? DIOS : PIE; envia(p); textosModo(); } textos(); }
fisica?.postMessage({ t: 'momento', k: ahora() }); charla.ajusta(ahora());
// lo que usan las pruebas. ajusta('alta sombraHz:30'): lo mismo que pegar ese texto en el panel. junta: si es una lista, va guardando las medidas
window.__plaza = { armas: AR, baja, sube, bajo: () => bajo?.id || null, gira: (y, i) => { yaw = y; pit = i; envia(); }, fino, junta: null, ajusta: t => { const r = deTexto(t); fino.pon(r.calidad || E.calidad, r.toques); }, habla, G, E, momento, ir, dios, cambia, s, sync, mira: (p, y, i) => { yaw = y; pit = i; modo = PIE; envia(p); }, vuela: (p, y, i) => { yaw = y; pit = i; modo = DIOS; envia(p); }, tecla: (k, v) => { tecla[k] = v; envia(); } };
window.__visor = 1;
