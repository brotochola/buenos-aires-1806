// Hilo principal. No dibuja ni calcula fisica: junta teclas y mouse, maneja los menus (src/pagina) y se los pasa a los otros dos.
//   principal.js --mando--> fisica.js  (Rapier, WASM)  --posiciones--> visor.js (three.js sobre OffscreenCanvas)
//   principal.js --mando-----------------------------------------------^   la mirada va directo al dibujo, sin esperar a la fisica
// Los numeros van en columnas de sab-polyfill, sobre memoria compartida: tres lugares por par de hilos y nadie espera a nadie. Lo que pasa de vez en cuando, por postMessage.
import { createSync } from './lib/sab-polyfill/index.js';
import { clock } from './lib/sab-polyfill/metrics.js';
import { VISTAS, FUENTES, TONO, COLUMNAS, M, PIE, DIOS, ORBITA, ETAPAS_FISICA, ETAPAS_DIBUJO, D, T_FISICA, T_ENVIO, T_DIBUJO, T_PLACA, T_LLEGADA, T_PERFIL, PERFIL, MOMENTOS, clamp } from './datos.js';
import * as charla from './pagina/charla.js';
import { marcador } from './pagina/marcador.js'; // lo que se ve jugando
import { guia } from './pagina/guia.js'; // la brujula y el mapa
import { pausa } from './pagina/pausa.js'; import { FABRICA, DEL_DIBUJO } from './pagina/opciones.js'; // la pausa y la configuracion
import { gritos } from './pagina/gritos.js'; // lo que le gritan a uno, escrito
import { obra } from './pagina/obra.js'; // la depuracion
import { lugarEn, NOMBRES, EDIFICIOS } from './pagina/lugares.js';
import { calcula, deTexto } from './ajustes.js';
import * as sonido from './pagina/sonido.js';
import { pantallaDeCarga } from './pagina/carga.js';
import { nuevaMemoria } from '../mundo/vida/tela_nucleo.js';
import { BOCAS } from '../mundo/tuneles/trazado.js';

const $ = id => document.getElementById(id), cv = $('c'), tactil = matchMedia('(pointer:coarse)').matches;
// lo elegido (opciones.js), lo que se toca en la depuracion y donde se estaba. Se guarda entero
const E = { ...FABRICA, vista: 'mercado', hora: 8.8, luz: 2, bruma: 8, barro: 45, luna: 3, fiesta: false, toques: {}, ab: null, fps: false, tiempos: false, aparece: true, dios: false, plano: false, cierto: false, destino: null, antes: null, p: null, yaw: 0, pit: 0, orb: null };
try { const g = JSON.parse(localStorage.getItem('plaza1806') || '{}'); if (g.luz !== 2) { delete g.hora; g.luz = 2; } if (Array.isArray(g.orb)) g.orb = null; Object.assign(E, g); } catch { }
{ const r = /[?&]ajustes=/.test(location.search) && deTexto(decodeURIComponent(location.search)); if (r) Object.assign(E, { calidad: r.calidad || E.calidad, toques: r.toques, ab: null }); } // los que vienen en la direccion mandan
for (const k of DEL_DIBUJO) delete E[k]; // estas van en E.toques
E.completa = false; // la pantalla completa hay que pedirla en cada visita
sonido.prende(E.sonido); sonido.volumen(E.volumen); const letra = () => document.documentElement.style.setProperty('--letra', E.letra); letra();
E.hora = MOMENTOS.reduce((a, b) => Math.abs(b.hora - E.hora) < Math.abs(a.hora - E.hora) ? b : a).hora;

const mr = marcador({ E }), GR = gritos(3); // los lugares: LUGARES, en mundo/plaza/vendedoras.js
let sigueGritos = false; function grita(d) { GR.dice(d.i, d.texto, d.id); if (GR.hay && !sigueGritos) { sigueGritos = true; requestAnimationFrame(siguenGritos); } }
function siguenGritos() { if (!GR.hay) { sigueGritos = false; return; } s.pull(); const g = s.cols.gritos; for (let i = 0; i < 3; i++) GR.lugar(i, g[i * 4], g[i * 4 + 1], g[i * 4 + 2], g[i * 4 + 3]); requestAnimationFrame(siguenGritos); } // solo mientras alguien grita

// ---------- los otros dos hilos ----------
const falla = t => { const c = $('ct'); if (c) c.textContent = t; mr.avisa(t, true); }; // si el juego igual puede empezar, queda escrito abajo a la izquierda
if (!self.crossOriginIsolated) { const t = 'A esta dirección le faltan los permisos para que los hilos del juego compartan memoria.' + (/^(localhost|127\.|\[::1\])/.test(location.hostname) ? ' Cerrá el servidor y abrilo con: npm run ver' : ''); falla(t); await new Promise(() => { }); /* y aca se queda. Son las cabeceras COOP y COEP: estan en vercel.json */ }
const sync = createSync({ transport: 'shared', columns: COLUMNAS }), s = sync.join('main'), m = s.cols.mando;
const sitio = () => { s.pull(); return s.cols.sitio; }; // donde esta parado, segun la fisica
const hilo = (u, n) => { const w = new Worker(new URL(u, import.meta.url), { type: 'module', name: n }); w.onerror = e => falla(`Error en el hilo de ${n}: ${e.message || 'no se pudo bajar un archivo. Recargá la página.'}`); return w; };
const pantalla = () => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1 });
let pinta = null, fisica = null, lista = false; const carga = pantallaDeCarga($('carga')), FALTAN = new Set(['dibujo', 'fisica']);
function listo(hilo) { FALTAN.delete(hilo); if (FALTAN.size) return; lista = true; sonido.empieza(sync); carga.fin(); mr.ajusta(); mr.teclas(); pista(); ubica(); if (E.tiempos) O.abre(true); } // recien aca empieza el juego
if (!cv.transferControlToOffscreen) falla('Este navegador no puede dibujar en otro hilo (OffscreenCanvas). Probá con una versión nueva de Chrome, Edge, Firefox o Safari.');
else {
  pinta = hilo('./pinta.js', 'dibujo'); fisica = hilo('./fisica.js', 'física'); const directo = new MessageChannel(), memoria = nuevaMemoria(); // memoria: donde la fisica mueve la ropa y el dibujo la mira // por aca el dibujo le cuenta a la fisica como es la plaza, una sola vez
  const c = cv.transferControlToOffscreen(), mapa = $('mapa').transferControlToOffscreen();
  pinta.postMessage({ sync: sync.setup('pinta'), lienzo: c, mapa, puerto: directo.port1, memoria, E, tactil, pantalla: pantalla() }, [c, mapa, directo.port1, ...sync.transfer('pinta')]);
  fisica.postMessage({ sync: sync.setup('fisica'), puerto: directo.port2, memoria }, [directo.port2, ...sync.transfer('fisica')]);
  pinta.onmessage = ({ data: d }) => {
    if (d.t === 'carga') carga.avisa(d); else if (d.t === 'lista') listo('dibujo'); else if (d.t === 'nota') mr.avisa(d.txt, true); else if (d.t === 'diag') $('diag').textContent = d.txt; else if (d.t === 'falla') falla(d.txt); else if (d.t === 'luz') luzLista?.(); else if (d.t === 'gente') { charla.censo(d.lista); charla.precarga(); traeDichos(); } else if (d.t === 'cerca') enfrente(d); else if (d.t === 'oido') { if (charla.oye(d.h, d.como)) mr.avisa('Oíste algo nuevo. Ya podés preguntar por eso.'); } else if (d.t === 'grito') grita(d); else if (d.t === 'tunel') tunelListo?.('dibujo', d.mal); else if (d.t === 'mirada') { yaw = d.yaw; pit = d.pit; envia(); } else if (d.t === 'llegue') { if (d.n === viaje.n) viaje.ya ? viaje.ya() : llega(viaje.v); }
    else if (d.t === 'perdida') { falla('La placa de video se reinició. Recargá la página y elegí la calidad Liviana.'); E.calidad = 'baja'; E.toques = {}; E.ab = null; guarda(); }
  };
  fisica.onmessage = ({ data: d }) => { if (d.t === 'carga') carga.avisa(d); else if (d.t === 'tunel') tunelListo?.('fisica', d.mal); else if (d.t === 'hueco') hallado?.(d.p); else if (d.t === 'lista') listo('fisica'); else if (d.t === 'falla') falla(d.txt); };
}
const avisaDia = mas => pinta?.postMessage({ t: 'dia', d: { ...charla.hoy(), ...mas } }); let pedidos = null; const traeDichos = () => { pedidos ??= charla.traeDichos().then(dichos => avisaDia({ dichos })).catch(e => console.error('dichos', e)); }; // los textos se bajan una vez, a memoria compartida: los leen la pagina y el dibujo
// ---------- hablar con alguien: el dialogo se lleva aca; la fisica lo frena y lo da vuelta, y el dibujo le acerca la camara ----------
let cerca = null; function enfrente(d) { cerca = d.id ? d : null; mr.habla(!cerca || charla.charlando() || lector?.abierto() ? '' : cerca.papel ? `Leer: ${cerca.papel}` : cerca.boca ? (bajo ? `Salir por ${deBoca(cerca.boca).n}` : 'Bajar al túnel') : `Hablar con ${charla.comoLoLlamo(cerca.id)}`); }
function habla() {
  if (!cerca || charla.charlando() || cambiando || modo !== PIE) return; if (cerca.boca) return bajo ? sube(cerca.boca) : baja(cerca.boca); if (cerca.papel) return leePapel(cerca); const q = cerca; mr.habla(''); suelta(); soltar();
  fisica.postMessage({ t: 'charla', id: q.id, n: q.n, x: q.x, z: q.z, cerca: q.cerca });
  charla.empieza(q.id, x => { if (x.dice === false) suena('hoja'); pinta.postMessage({ t: 'charla', d: { id: q.id, ...x } }); if (x.fin) { fisica.postMessage({ t: 'charla' }); sigue(); } });
}
$('hablar').onclick = habla;
// los papeles pegados en las paredes: la hoja grande y los textos se bajan recien al leer el primero
let lector = null, abriendo = false; async function leePapel(q) {
  if (abriendo || lector?.abierto()) return; abriendo = true; try { if (!lector) { const [{ ponerLector }, { PAPELES }] = await Promise.all([import('../mundo/papeles/lector.js'), import('../mundo/papeles/textos.js')]); lector = ponerLector(() => { if (cerca) enfrente(cerca); sigue(); }); lector.de = id => PAPELES.find(p => p.id === id); }
    if (cambiando || modo !== PIE || P.abierto()) return; mr.habla(''); suelta(); soltar(); suena('hoja'); lector.abrir(lector.de(q.cual), q.lugar); } catch (e) { console.error('papel', e); mr.avisa('No se pudo abrir el papel. Probá de nuevo.'); } finally { abriendo = false; }
}
// ---------- los tuneles (mundo/tuneles). Se bajan a la computadora la primera vez que uno entra, con la pantalla en negro. Se sale por cualquier boca: lo de alrededor se prepara antes de aparecer ----------
let bajo = null, tunelListo = null; const deBoca = id => BOCAS.find(b => b.id === id), respiro = q => new Promise(r => setTimeout(r, q)); // bajo: la boca por la que se entro, o null si se esta arriba
async function cruza(titulo, antes, llega, queja = 'No se pudo abrir el túnel. Probá de nuevo.') {
  if (cambiando || !lista || charla.charlando()) return false; cambiando = 'tunel'; const v = $('velo'); mr.habla(''); v.firstElementChild.textContent = titulo; v.lastElementChild.textContent = ''; v.classList.remove('dia'); v.classList.add('on'); await respiro(750); let mal = null;
  try { await antes?.(); } catch (e) { mal = e; console.error(e); } if (!mal) llega(); await respiro(mal ? 0 : 450); if (mal) v.lastElementChild.textContent = queja; if (mal) await respiro(2200); v.classList.remove('on'); cambiando = null; guardaLuego(); return !mal;
}
const traeTunel = b => new Promise((ya, no) => { const faltan = new Set(['dibujo', 'fisica']), fin = setTimeout(() => no(new Error('el túnel tardó demasiado')), 30000); tunelListo = (h, mal) => { if (mal) { clearTimeout(fin); no(new Error(mal)); } faltan.delete(h); if (!faltan.size) { clearTimeout(fin); ya(); } }; pinta.postMessage({ t: 'baja', d: b.abajo.p }); fisica.postMessage({ t: 'baja' }); });
const prepara = p => new Promise(ya => { const fin = setTimeout(() => viaje.ya?.(), 8000); viaje.n++; viaje.v = null; viaje.ya = () => { clearTimeout(fin); viaje.ya = null; viaje.n++; ya(); }; pinta.postMessage({ t: 'voy', d: { n: viaje.n, p } }); });
const baja = id => { const b = deBoca(id); return cruza(`Bajo ${b.n}`, () => traeTunel(b), () => { bajo = b; modo = PIE; yaw = b.abajo.yaw; pit = -.06; envia([b.abajo.p[0], b.abajo.piso, b.abajo.p[1]]); punto(); }); };
const sube = id => { const b = id ? deBoca(id) : bajo; return cruza(b.arriba.n, () => prepara(b.arriba.p), () => { bajo = null; yaw = b.arriba.yaw; pit = 0; envia(b.arriba.p); punto(); }); };
// aparecer en el lugar que se toco en el mapa: la fisica busca donde se puede estar parado, el dibujo prepara lo de alrededor, y recien ahi se salta
let hallado = null; const hueco = d => new Promise((ya, no) => { const fin = setTimeout(() => no(new Error('la física no contestó')), 5000); hallado = p => { clearTimeout(fin); hallado = null; ya(p); }; fisica.postMessage({ t: 'hueco', x: d.x, z: d.z, e: EDIFICIOS[d.lugar] }); });
function aparece(d) { let p; return cruza(d.n || '', async () => { p = await hueco(d); await prepara(p); }, () => { const dx = d.x - p[0], dz = d.z - p[2]; bajo = null; modo = PIE; E.dios = false; if (dx * dx + dz * dz > 9) yaw = Math.atan2(-dx, -dz); pit = 0; envia(p); punto(); ubica(); }, 'No se pudo llegar. Probá de nuevo.'); } // si se busco un lugar al lado, se llega mirando al que se toco
const suena = id => pinta?.postMessage({ t: 'suena', d: id }); // lo de la pagina: el mapa, una marca, una respuesta
const manda = d => pinta?.postMessage({ t: 'E', d }); // ajustes: el dibujo los junta y los aplica una vez por cuadro

// ---------- mando: lo que decide el que mira. Va entero en cada cambio; si no hay buffer libre sale apenas vuelve uno, con lo ultimo ----------
const evento = { ms: 0, n: 0 }; let modo = PIE, yaw = 0, pit = 0, dist = 100, fov = 60; const T = [0, 0, 0], tecla = {}; let palo = [0, 0], G = null, P = null, O = null; // G: el mapa. P: la pausa. O: la depuracion
function envia(tele) {
  const t0 = performance.now(); if (modo !== ORBITA) fov = E.angulo + (innerWidth < innerHeight ? 14 : 0);
  const k = (a, b) => (tecla[a] || tecla[b] ? 1 : 0);
  m[M.MODO] = modo; m[M.YAW] = yaw; m[M.PIT] = pit; m[M.F] = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - palo[1]; m[M.L] = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + palo[0]; m[M.U] = k('Space', modo === DIOS ? 'KeyE' : 'Space') - k('KeyC', 'KeyQ');
  m[M.CORRE] = k('ShiftLeft', 'ShiftRight'); m[M.TOPE] = E.gente; m[M.TX] = T[0]; m[M.TY] = T[1]; m[M.TZ] = T[2]; m[M.DIST] = dist; m[M.FOV] = fov; m[M.BAJO] = bajo ? 1 : 0; m[M.TERCERA] = E.tercera && !bajo ? 1 : 0; m[M.ZOOM] = E.zoom; m[M.VISTO] = document.hidden || G?.abierto() || P?.abierto() ? 0 : 1; /* con el mapa o la pausa abiertos, el juego espera */
  if (tele) { m[M.TELE] = (m[M.TELE] + 1) % 1e6; m[M.PX] = tele[0]; m[M.PY] = tele[1]; m[M.PZ] = tele[2]; }
  const t = clock(); m[M.SEG] = Math.floor(t / 1000); m[M.MS] = t % 1000; s.commit(); evento.ms += performance.now() - t0; evento.n++;
}
const ojo = () => { const h = Math.cos(pit); return [T[0] + Math.sin(yaw) * h * dist, T[1] - Math.sin(pit) * dist, T[2] + Math.cos(yaw) * h * dist]; }; // de donde mira la orbita
const viaje = { n: 0, v: null }; // a que vista se esta yendo. El hilo de dibujo arma lo de alrededor mientras se sigue viendo el lugar de siempre, y contesta 'llegue': son dos o tres decimas de segundo, en lugar de quedar quieto
function ir(id) { const v = VISTAS.find(o => o.id === id) || VISTAS[0]; if (v.boca && lista) { quedate(); if (!bajo) baja(v.boca); return; } E.vista = v.id; if (!lista) return llega(v); viaje.n++; viaje.v = v; pinta.postMessage({ t: 'voy', d: { n: viaje.n, p: v.p } }); }
function quedate() { if (viaje.v) { viaje.n++; viaje.v = null; pinta?.postMessage({ t: 'voy', d: null }); } } // se arrepintio
function llega(v) {
  viaje.v = null; const alta = innerWidth < innerHeight, d = v.a.map((a, i) => a - v.p[i]), h = Math.hypot(d[0], d[2]); if (v.orb && modo !== ORBITA && lista) { const q = sitio(); E.antes = [q[0], q[1], q[2]]; } E.vista = v.id; bajo = null; modo = v.orb ? ORBITA : PIE; if (v.orb) fov = v.f + (alta ? 14 : 0);
  yaw = Math.atan2(-d[0], -d[2]); pit = Math.atan2(d[1], h); if (v.orb) { T.splice(0, 3, ...v.a); dist = Math.hypot(h, d[1]) * (alta ? 1.5 : 1); } E.dios = false; envia(v.p); punto(); $('stick').classList.toggle('on', !v.orb); guardaLuego();
}
function dios(si) {
  if (bajo) return; // bajo tierra no hay donde volar
  quedate(); const deOrbita = modo !== ORBITA ? null : si ? ojo() : E.antes || VISTAS.find(v => v.id === 'mercado').p; if (deOrbita) E.vista = ''; // de mirar desde arriba se sale volando, o de vuelta donde se estaba parado
  E.dios = si; modo = si ? DIOS : PIE; envia(deOrbita); punto(); guardaLuego(); // al bajar o despegar, el lugar lo busca la fisica
}

// ---------- brujula, mapa y destino ----------
const AQUI = [0, 0]; G = guia({ E, donde: () => { const p = sitio(), q = lista && p[1] ? p : E.p; AQUI[0] = modo === ORBITA ? T[0] : q ? q[0] : 0; AQUI[1] = modo === ORBITA ? T[2] : q ? q[2] : 0; return AQUI; }, yaw: () => yaw, aPie: () => lista && modo === PIE, cambia: (k, v) => { E[k] = v; manda({ [k]: v }); if (k === 'destino' && v) suena('marca'); guardaLuego(); },
  pausa: si => { if (si) { suena('mapa_abre'); suelta(); soltar(); } else sigue(); }, aparece });

// ---------- guardar ----------
let tg; function guarda() { const p = sitio(); if (lista) { E.p = modo === ORBITA ? null : bajo ? bajo.arriba.p : [p[0], p[1], p[2]]; /* el que cierra estando abajo, vuelve en la boca */ E.orb = modo === ORBITA ? { t: [...T], d: dist } : null; E.yaw = yaw; E.pit = pit; } try { localStorage.setItem('plaza1806', JSON.stringify(E)); } catch { } }
function guardaLuego() { clearTimeout(tg); tg = setTimeout(guarda, 700); }

// ---------- el mouse: se captura con un clic. Si el navegador lo suelta (Esc, o pasar a otro programa) se abre la pausa; si lo solto el juego, no ----------
let solte = false; const libre = () => document.pointerLockElement === cv, soltar = () => { if (libre()) { solte = true; document.exitPointerLock(); } }, captura = () => { if (!tactil && modo !== ORBITA) try { cv.requestPointerLock()?.catch?.(() => { }); } catch { } };
const pista = () => mr.clic(lista && !tactil && modo !== ORBITA && !libre() && !O.abierto() && !$('libreta').open), sigue = () => { envia(); if (!O.abierto()) captura(); cv.focus({ preventScroll: true }); pista(); }; // sigue: de vuelta al juego, despues de cualquier pantalla
document.addEventListener('pointerlockchange', () => { dedos.clear(); pista(); if (libre()) return; suelta(); const queria = solte; solte = false; if (!queria && !O.abierto()) abrePausa(); });

// ---------- lo que se elige: la configuracion y la depuracion pasan por aca ----------
const punto = () => { $('mira').classList.toggle('on', modo === PIE && !tactil && !E.tercera); O?.pinta(); pista(); }; // el punto del medio, en primera persona
function tercera(si) { if (bajo) return; if (modo === ORBITA) return dios(false); if (modo === DIOS) dios(false); E.tercera = si; if (si && E.zoom < 1.8) E.zoom = 3.2; envia(); punto(); guardaLuego(); }
const lee = k => DEL_DIBUJO.has(k) ? calcula(E.calidad, E.toques, tactil)[k] : E[k];
function delDibujo(k, v) { // al cambiar la calidad se queda lo que se eligio en el cuaderno, y se va lo que se toco en la depuracion
  const c = k === 'calidad' ? v : E.calidad, t = { ...E.toques }; if (k === 'calidad') { for (const q in t) if (!DEL_DIBUJO.has(q)) delete t[q]; } else if (calcula(c, {}, tactil)[k] === +v) delete t[k]; else t[k] = +v; O.fino.pon(c, t);
}
function cambia(k, v) {
  if (k === 'calidad' || DEL_DIBUJO.has(k)) return delDibujo(k, v); if (k === 'fiesta' && v && E.hora < 19) return momento('noche', { fiesta: true }); if (k === 'tercera' && modo === PIE) return tercera(v);
  if (k === 'completa') { const r = v ? document.documentElement.requestFullscreen?.() : document.fullscreenElement && document.exitFullscreen(); r?.catch?.(() => { }); return; }
  E[k] = v; manda({ [k]: v }); envia(); guardaLuego(); if (k === 'sonido') sonido.prende(v); if (k === 'volumen') sonido.volumen(v); if (k === 'letra') letra(); if (k in A_LA_VISTA) mr.ajusta();
}
const A_LA_VISTA = { brujula: 1, mapa: 1, reloj: 1, recuerda: 1, fps: 1 }; // lo que cambia lo que se ve jugando
document.addEventListener('fullscreenchange', () => { E.completa = !!document.fullscreenElement; P.pinta(); if (E.completa) navigator.keyboard?.lock?.(['Escape'])?.catch?.(() => { }); else navigator.keyboard?.unlock?.(); }); // asi Esc abre la pausa; para salir de la pantalla completa se lo deja apretado
let tPausa = 0; function abrePausa() { if (!lista || cambiando || P.abierto() || G.abierto() || charla.charlando() || $('libreta').open) return; tPausa = performance.now(); P.abre(); }
const verObra = (si = !O.abierto()) => { O.abre(si); si ? soltar() : sigue(); };

// ---------- donde se esta ----------
let enLugar = -3; function ubica() { const p = s.cols.sitio, i = bajo ? -2 : modo === ORBITA ? -1 : lugarEn(p[0], p[2], enLugar); if (i === enLugar) return; enLugar = i; mr.lugar(nombre()); }
const nombre = () => enLugar === -2 ? `Bajo ${bajo.n}` : NOMBRES[enLugar] || '', enCiudad = () => { const p = sitio(); return Math.abs(p[0]) < 900 && p[2] > -1300; };

// ---------- cambio de momento: fundido a negro, cambia la luz mientras no se ve, y vuelve. Lo puede llamar cualquier evento de la historia ----------
let cambiando = null, luzLista = null;
async function momento(id, mas = {}) {
  const x = MOMENTOS.find(q => q.id === id); if (!x || cambiando || !lista || charla.charlando()) return; if (x.hora === E.hora && !Object.keys(mas).length) return; cambiando = id; const v = $('velo'), k = MOMENTOS.indexOf(x), dia = charla.pasaElTiempo(k); v.firstElementChild.textContent = x.t; v.lastElementChild.textContent = charla.fecha(); v.classList.toggle('dia', dia); v.classList.add('on'); await respiro(750);
  Object.assign(E, { hora: x.hora }, mas); O.pinta(); mr.momento(x); fisica.postMessage({ t: 'momento', k }); avisaDia(); const lista_ = new Promise(r => { luzLista = r; }); manda({ hora: x.hora, ...mas, aviso: 1 }); await Promise.race([lista_, respiro(6000)]); await respiro(650); v.classList.remove('on'); cambiando = null; guardaLuego();
}
const ahora = () => MOMENTOS.findIndex(q => q.hora === E.hora), espera = () => momento(MOMENTOS[(ahora() + 1) % 4].id);
// ---------- medidas: cada hilo manda las suyas y aca solo se escriben, dos veces por segundo y si se estan viendo ----------
let tarde = 0, tR = performance.now(); setInterval(() => { const n = performance.now(); if (!document.hidden) tarde = Math.max(tarde, n - tR - 100); tR = n; }, 100); // cuanto llega tarde un reloj de 100 ms: si este hilo se traba, se ve aca
let costoMide = 0, nPerfil = 0; const n1 = (v, d) => v.toFixed(d).replace('.', ','), ms = v => n1(v, v < 10 ? 2 : v < 100 ? 1 : 0) + ' ms', prom = { sale: 0, evento: 0 };
function mideEnvio() { let a = 0, k = 0; for (const r of s.report()) if (r.dir === 'out' && r.pack) { a += r.pack.avg; k++; } if (k) prom.sale = a; if (evento.n) prom.evento = evento.ms / evento.n; evento.ms = evento.n = 0; }
// de donde sale cada valor: [nombre, lee(), es espera y no trabajo]
const med = i => () => s.cols.medidas[i], sit = i => () => s.cols.sitio[i], GRUPOS = [
  ['Placa de video', med(4), ETAPAS_DIBUJO.slice(D.SOMBRAS, D.FINAL + 1).map((n, i) => [n, med(T_PLACA + i)]), 'Lo que tarda la placa en cada cuadro. Trabaja al mismo tiempo que los hilos.'],
  ['Hilo de dibujo', med(3), ETAPAS_DIBUJO.map((n, i) => [n, med(T_DIBUJO + i)]), 'Preparar cada cuadro y darle las órdenes a la placa.'],
  ['Hilo de física', sit(4), ETAPAS_FISICA.map((n, i) => [n, sit(T_FISICA + i)]), 'Cada paso de la física: son sesenta por segundo.'],
  ['Memoria compartida', sit(T_ENVIO), [['Física: dejar el paso', sit(T_ENVIO)], ['Hasta que el dibujo lo lee', med(T_LLEGADA), 1], ['Página: dejar los mandos', () => prom.sale], ['Hasta que la física los lee', sit(T_ENVIO + 3), 1], ['Hasta que el dibujo los lee', med(T_LLEGADA + 3), 1]], 'Lo que tardan los datos en pasar de un hilo a otro. Las barras verdes son espera, no trabajo.'],
  ['Hilo de la página', () => prom.evento, [['Atender teclas y mouse', () => prom.evento], ['Escribir este cuadro', () => costoMide], ['Mayor demora', () => tarde, 1]], 'Las teclas, el mouse y los menús. La mayor demora es cuánto se trabó en el último medio segundo.']];
function numeros() { // los de arriba de la hoja, y lo que se lee al pasar por encima
  const p = s.cols.medidas, f = s.cols.sitio; return { fps: p[0], cada: p[1], peor: p[2], mas: `${n1(p[5], 0)} dibujos, ${n1(p[6] / 1e6, 1)} M triángulos.`,
    ayuda: `Del mouse al dibujo: ${p[7] ? ms(p[7]) : 'sin mover'}. Pasos: ${n1(f[5], 0)} por segundo, ${n1(p[T_LLEGADA + 2], 0)} sin usar. Cuerpos: ${n1(f[6], 0)}, ${n1(f[7], 0)} en movimiento. Imagen: ${p[8]}×${p[9]}.` };
}
function mide() {
  s.pull(); const p = s.cols.medidas; if (lista) ubica(); if (!p[0]) return; const t0 = performance.now(), n = p[T_PERFIL]; for (let i = Math.max(nPerfil, n - PERFIL); i < n; i++) O.cuadro(p[T_PERFIL + 1 + i % PERFIL]); nPerfil = n;
  if (p[4]) window.__plaza?.junta?.push([...p.subarray(0, T_PERFIL)]); if (E.fps) mr.fps(n1(p[0], 0)); if (O.abierto()) { if (p[4]) O.fino.muestra({ placa: p[4], hilo: p[3] }); mideEnvio(); O.numeros(); } tarde = 0; costoMide = performance.now() - t0;
}
setInterval(mide, 500);

// ---------- teclado, mouse y dedos ----------
addEventListener('keydown', e => {
  if (charla.charlando()) { if (!e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); charla.tecla(e); } return; }
  if (G.abierto()) { if (!e.ctrlKey && !e.metaKey && !e.altKey) G.tecla(e); return; }
  if (!lista || e.ctrlKey || e.metaKey || e.altKey) return; if (P.abierto()) { if (!(e.code === 'Escape' && performance.now() - tPausa < 250) && P.tecla(e)) e.preventDefault(); return; } // el mismo Esc que solto el mouse no la cierra
  if ($('libreta').open) { if (e.code === 'Escape' || e.code === 'KeyL') { e.preventDefault(); $('libreta').close(); } return; }
  if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) O.abierto() && libre() ? soltar() : abrePausa(); return; } if (!e.repeat && e.code === 'KeyT') return verObra(); if (!e.repeat && e.code === 'KeyX') return O.fino.salta();
  if (e.target.closest?.('#obra') && (e.target.tagName === 'SELECT' || /^(Space|Enter|Tab|Arrow)/.test(e.code))) return; // en la hoja de la depuracion, esas teclas son del control
  if (!e.repeat) { if (e.code === 'KeyE' && modo === PIE) { e.preventDefault(); return habla(); } if (e.code === 'KeyL') return verLibreta(); if (e.code === 'KeyR') return espera(); if (e.code === 'KeyG') return dios(!E.dios); if (e.code === 'KeyV') return tercera(!E.tercera); if (e.code === 'KeyM') { e.preventDefault(); if (!cambiando && !$('libreta').open) G.abre(); return; } if (/^Digit[1-4]$/.test(e.code)) { momento(MOMENTOS[e.code[5] - 1].id); return; } }
  if (!/^(Key[WASDQEC]|Arrow|Space|Shift)/.test(e.code)) return; if (modo !== ORBITA && !e.code.startsWith('Shift')) e.preventDefault(); if (e.repeat) return;
  tecla[e.code] = 1; if (e.code === 'Space') m[M.SALTO] = (m[M.SALTO] + 1) % 1e6; envia(); if (modo !== ORBITA) guardaLuego();
});
function verLibreta() { const d = $('libreta'); if (d.open) return d.close(); charla.libreta(); suelta(); soltar(); d.showModal(); pista(); }
$('libreta').addEventListener('close', () => sigue()); $('libreta').addEventListener('click', e => { if (e.target === $('libreta')) $('libreta').close(); }); $('lb-cerrar').onclick = () => $('libreta').close(); $('lb-nuevo').onclick = () => { charla.deNuevo(); avisaDia(); charla.libreta(); };
const suelta = () => { for (const k in tecla) tecla[k] = 0; envia(); };
addEventListener('keyup', e => { if (tecla[e.code]) { tecla[e.code] = 0; envia(); guardaLuego(); } }); addEventListener('blur', suelta); document.addEventListener('visibilitychange', () => envia());
const gira = (dx, dy, k, tope) => { k *= fov / 60 * E.pulso / 100; yaw -= dx * k; pit = clamp(pit - (E.alreves ? -dy : dy) * k, -tope, tope); envia(); guardaLuego(); };
const dedos = new Map(); let sep = 0;
const orbita = (dx, dy, corre) => { // un dedo o boton izquierdo gira; dos dedos o boton derecho corre el centro
  if (!corre) { const k = 2 * Math.PI / innerHeight; yaw -= dx * k; pit = clamp(pit - dy * k, -1.5707, -.07); } else { const k = 2 * dist * Math.tan(fov * Math.PI / 360) / innerHeight, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pit); T[0] += (-cy * dx + sy * sp * dy) * k; T[1] += Math.cos(pit) * dy * k; T[2] += (sy * dx + cy * sp * dy) * k; }
  envia(); guardaLuego();
}, acerca = f => { dist = clamp(dist * f, 20, 700); envia(); guardaLuego(); };
cv.addEventListener('pointerdown', e => { if (charla.charlando()) return; cv.focus({ preventScroll: true }); if (modo !== ORBITA && e.pointerType === 'mouse') { if (libre()) return; captura(); } dedos.set(e.pointerId, [e.clientX, e.clientY]); sep = 0; try { cv.setPointerCapture(e.pointerId); } catch { } });
// un clic captura el mouse y Esc lo suelta; si el navegador no deja, se mira arrastrando
document.addEventListener('mousemove', e => { if (libre() && modo !== ORBITA && !charla.charlando()) gira(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200), .0022, 1.5); });
cv.addEventListener('pointermove', e => {
  const a = dedos.get(e.pointerId); if (!a || libre()) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; a[0] = e.clientX; a[1] = e.clientY; if (modo !== ORBITA) return gira(dx, dy, .0032, 1.35);
  if (dedos.size > 1) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (sep) acerca(sep / d); sep = d; orbita(dx / 2, dy / 2, true); } else orbita(dx, dy, e.buttons & 2);
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { dedos.delete(e.pointerId); sep = 0; }); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (charla.charlando()) return; if (modo === PIE) { e.preventDefault(); const z = (E.tercera ? E.zoom : 1.4) * Math.pow(1.12, Math.sign(e.deltaY)); if (z < 1.5) { if (E.tercera) tercera(false); } else if (E.tercera || e.deltaY > 0) { const antes = E.tercera; E.zoom = clamp(z, 1.5, 7); if (!antes) { E.zoom = 1.8; tercera(true); } envia(); guardaLuego(); } return; } if (modo !== ORBITA) return; e.preventDefault(); acerca(Math.pow(.95, -e.deltaY * .01)); }, { passive: false });
{ const q = $('stick'), i = q.firstElementChild; let id = null; const mv = e => { const r = q.getBoundingClientRect(); let x = (e.clientX - r.left - 58) / 48, y = (e.clientY - r.top - 58) / 48; const l = Math.max(1, Math.hypot(x, y)); palo = [x / l, y / l]; i.style.transform = `translate(${palo[0] * 38}px,${palo[1] * 38}px)`; envia(); };
  q.addEventListener('pointerdown', e => { id = e.pointerId; q.setPointerCapture(id); mv(e); }); q.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); for (const t of ['pointerup', 'pointercancel']) q.addEventListener(t, () => { id = null; palo = [0, 0]; i.style.transform = ''; envia(); guardaLuego(); }); }
addEventListener('resize', () => pinta?.postMessage({ t: 'pantalla', d: pantalla() }));

// ---------- la depuracion y la pausa ----------
O = obra({ E, tactil, grupos: GRUPOS, mide: numeros, cambia, momento, ir, cosas: FUENTES, fuentes: [[TONO[0], 'Dato: hay plano, pintura o documento'], [TONO[1], 'Deducido de las fuentes'], [TONO[2], 'Supuesto']], fino: () => { manda({ calidad: E.calidad, toques: E.toques }); guardaLuego(); }, abre: si => { E.tiempos = si; manda({ tiempos: si }); guardaLuego(); pista(); }, // la placa se mide solo mientras se mira
  acciones: [['Volar (G)', () => dios(!E.dios), 'Modo Dios: se atraviesa todo y se sube con Espacio o E.', () => E.dios], ['Primera persona (V)', () => tercera(!E.tercera), 'Cambia entre ver al personaje de atrás y mirar con sus ojos.', () => !E.tercera], ['Desde el aire', () => ir('aire'), 'La plaza desde arriba. Se gira arrastrando, y la rueda acerca. Con la V se vuelve a caminar.', () => E.vista === 'aire' && modo === ORBITA], ['En planta', () => ir('planta'), 'Mirando derecho hacia abajo, como un plano. Con la V se vuelve a caminar.', () => E.vista === 'planta' && modo === ORBITA], ['Abrir el mapa (M)', () => G.abre(), 'Para saltar a otro lugar.'], ['Dejar pasar el tiempo (R)', () => espera(), 'Pasa al momento siguiente del día.']] });
P = pausa({ lee, pone: cambia, lugar: () => nombre() || (enCiudad() ? 'En la ciudad' : 'En el campo'), fecha: () => `${charla.fecha()}, ${MOMENTOS[ahora()].t.toLowerCase()}.`, abre: () => { suelta(); soltar(); }, cierra: si => { if (si) sigue(); else envia(); },
  menu: [['Seguir jugando', () => P.cierra()], ['Ver el mapa', () => { P.cierra(false); G.abre(); }], ['Leer la libreta', () => { P.cierra(false); verLibreta(); }], ['Dejar pasar el tiempo', () => { P.cierra(); espera(); }], ['Depuración', () => { P.cierra(false); verObra(true); }]] });

// ---------- arranque: donde habia quedado ----------
{ const { p, orb, yaw: y, pit: i, dios: d, vista } = E; ir(vista); if (modo === ORBITA && orb) { T.splice(0, 3, ...orb.t); dist = orb.d; yaw = y; pit = i; envia(); } else if (modo === PIE && p) { yaw = y; pit = i; E.dios = !!d; modo = d ? DIOS : PIE; envia(p); punto(); } mr.ajusta(); mr.momento(MOMENTOS[ahora()]); }
fisica?.postMessage({ t: 'momento', k: ahora() }); charla.ajusta(ahora()); { const d = /[?&]dia=(\d+)/.exec(location.search); if (d) charla.alDia(+d[1]); } avisaDia(); // ?dia=9 para caer en un dia: el 0 es el 18 de junio (calendario.js)
// lo que usan las pruebas. ajusta('alta sombraHz:30'): lo mismo que pegar ese texto en el panel. junta: si es una lista, va guardando las medidas
window.__plaza = { baja, sube, bajo: () => bajo?.id || null, gira: (y, i) => { yaw = y; pit = i; envia(); }, get fino() { return O.fino; }, junta: null, ajusta: t => { const r = deTexto(t); O.fino.pon(r.calidad || E.calidad, r.toques); }, habla, G, P, O, mr, E, aparece, tercera, verObra, momento, ir, dios, cambia, s, sync, mira: (p, y, i) => { yaw = y; pit = i; modo = PIE; envia(p); }, vuela: (p, y, i) => { yaw = y; pit = i; modo = DIOS; envia(p); }, tecla: (k, v) => { tecla[k] = v; envia(); } };
window.__visor = 1;
