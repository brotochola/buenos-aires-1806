// Conversaciones, al estilo de las aventuras de LucasArts: lo que dice el otro aparece sobre su cabeza y abajo se elige que contestar.
// Los dialogos estan escritos en ink (recursos/dialogos/*.ink, se editan con cualquier editor de texto y se recarga la pagina). Aca se leen, se muestran y se guarda la memoria.
import { SITIO } from '../rutas.js';
import { TOMASA, VECINOS, revuelve } from '../../mundo/vida/vecinos.js';
import { persona, frases, aspecto, DONDE } from '../../mundo/vida/personas.js';
const $ = id => document.getElementById(id), LLAVE = 'plaza1806-partida';

// ---------- la partida: que se sabe, que dia es y como quedo cada conversacion ----------
const nueva = () => ({ paso: 0, dia: 0, k: 1, datos: {}, oidos: [], quien: {} });
let P = nueva(); try { P = { ...P, ...JSON.parse(localStorage.getItem(LLAVE) || '{}') }; } catch { }
const guarda = () => { try { localStorage.setItem(LLAVE, JSON.stringify(P)); } catch { } };
const aprende = d => { P.datos[d] ??= { paso: P.paso, dia: P.dia }; }, sabe = d => !!P.datos[d], hace = d => P.datos[d] ? P.paso - P.datos[d].paso : -1, dias = d => P.datos[d] ? P.dia - P.datos[d].dia : -1;
const SEMANA = ['Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo', 'Lunes']; // el 22 de julio de 1806 cayó martes
export const fecha = () => { const n = 22 + P.dia; return `${SEMANA[P.dia % 7]} ${n > 31 ? n - 31 : n} de ${n > 31 ? 'agosto' : 'julio'}`; };
export const diaDelAnio = () => 34 + P.dia; // contado desde el miercoles 18 de junio, que es el 0: asi lo cuentan los papeles de la calle (mundo/papeles/textos.js)
export function pasaElTiempo(k) { const otro = k <= P.k; P.paso++; if (otro) P.dia++; P.k = k; guarda(); return otro; }
export const ajusta = k => { P.k = k; };

// ---------- la gente ----------
const CLAVE = { ...Object.fromEntries(VECINOS.map(v => [v.id, v.clave])), [TOMASA]: 'tomasa' }, NOMBRE = { juana: 'Juana', anselmo: 'Don Anselmo Arrieta', ramon: 'Ramón Leiva', tomasa: 'Tomasa' }, VISTA = { juana: 'la vendedora de tortas', anselmo: 'el señor del chaleco a rayas', ramon: 'el carretero', tomasa: 'la vieja de la manta' };
// los del campo no estan en la lista: su numero dice que cuerpo tienen (c-paisano_x_z). Los de los negocios tampoco (t-rubro.letrero.cuerpo.negocio)
const GENTE = new Map(), de = id => { if (!GENTE.has(id) && /^c-/.test(id)) { const p = persona({ id, n: -1, q: id.split('_')[0].slice(2).replace(/^(vende|volante|boyero|carnea|viaja|tropero|jinete|naipes|payador|taba)-/, '').replace('pulpero', 'hombre'), rol: 'campo' }); GENTE.set(id, p); } else if (!GENTE.has(id) && /^t-/.test(id)) GENTE.set(id, persona({ id, n: -1, rol: 'tienda' })); return GENTE.get(id); }, conoce = q => Object.entries(CLAVE).some(([id, c]) => c === q && P.quien[id]?.nombre);
export function censo(lista) { for (const p of lista) { const c = CLAVE[p.id]; GENTE.set(p.id, c ? { ...p, clave: c, nombre: NOMBRE[c], visto: VISTA[c], s: c === 'juana' || c === 'tomasa' ? 1 : 0, oficio: { juana: 'vendedora de tortas', anselmo: 'comerciante', ramon: 'carretero', tomasa: 'vendedora' }[c] } : persona(p)); } }
export const comoLoLlamo = id => { const p = de(id); return !p ? '' : P.quien[id]?.nombre ? (p.corto || p.nombre) : (p.visto || aspecto(p)); };
const COLOR = ['#ffd98a', '#ffb38f', '#b9e3a0', '#a8d8ef', '#f3b6c8', '#dcc8ff']; // cada uno habla de su color

// ---------- los libretos ----------
let ink = null; const libretos = {};
async function libreto(n) {
  ink ??= await import('../lib/ink.js'); if (!libretos[n]) { const r = await fetch(`${SITIO}recursos/dialogos/${n}.ink`, { cache: 'no-cache' }); if (!r.ok) throw new Error(`No se pudo bajar dialogos/${n}.ink`); const malos = [], c = new ink.Compiler(await r.text(), { errorHandler: (m, t) => { if (t > 1) malos.push(m); else console.warn(n, m); } }); const h = c.Compile(); if (malos.length) throw new Error(`${n}.ink: ${malos[0]}`); libretos[n] = h.ToJson(); }
  return new ink.Story(libretos[n]);
}
export const precarga = () => { for (const n of ['gente', 'pulperia', 'cabildo', 'tiendas', 'juana', 'tomasa', 'anselmo', 'ramon']) libreto(n).catch(e => console.error(e)); };

// ---------- la conversacion ----------
let act = null; // { id, p, h: el libreto, avisa, lineas }
export const charlando = () => !!act;
export async function empieza(id, avisa) { // avisa({ dice }) mientras dura y avisa({ fin }) al terminar
  const p = de(id); if (!p || act) return; act = { id, p, avisa, cola: [], opciones: [], fase: 'espera' }; const q = P.quien[id] ??= { veces: 0, notas: [] }; let h;
  document.body.classList.add('charlando'); $('ch-dice').textContent = ''; $('ch-op').replaceChildren(); $('charla').style.setProperty('--voz', COLOR[Math.floor(revuelve(id, 3) * COLOR.length)]); $('ch-quien').textContent = q.nombre ? p.nombre : ''; $('charla').classList.add('on'); avisa({ dice: false });
  try { h = await libreto(p.clave || p.libro || 'gente'); } catch (e) { console.error(e); act.cola = [{ t: 'Ahora no puedo hablar. ' + e.message }]; act.roto = true; return sigue(); }
  if (!act || act.id !== id) return; if (q.estado) try { h.state.LoadJson(q.estado); } catch (e) { console.warn('memoria vieja', e); }
  const F = { veces: () => q.veces, momento: () => P.k, sabe, tras: hace, dias, aprende, conoce, dia: () => 22 + P.dia }; for (const k in F) try { h.BindExternalFunction(k, F[k], k !== 'aprende'); } catch { } h.allowExternalFunctionFallbacks = false; h.onError = m => console.error(p.clave || 'gente', m);
  if (!p.clave) { const s = d => hace(d); s.gente = Object.values(P.quien).filter(x => x.veces).length; const f = frases(p, { k: P.k, f: 22 + P.dia, s, oidos: P.oidos, veces: q.veces, conoce, ultimo: q.rumor }); act.frases = f; for (const k in f) h.variablesState[k] = f[k]; if (p.quien) h.variablesState.quien = p.quien; }
  act.h = h; h.ChoosePathString('hola'); setTimeout(() => act?.id === id && saca(), 620); // la camara llega primero
}
function etiquetas(L) {
  const { p, id } = act, q = P.quien[id];
  for (const t of L || []) {
    if (t === 'nombre') { if (!q.nombre) { q.nombre = true; anota(null); } $('ch-quien').textContent = p.nombre; }
    else if (t === 'rumor') { const r = act.frases; if (r.rumor_id && !P.oidos.includes(r.rumor_id)) { P.oidos.push(r.rumor_id); q.rumor = r.rumor_id; anota(`Me contó: ${r.rumor}`); } otroRumor(); }
    else if (t.startsWith('nota:')) anota(t === 'nota:oficio' ? null : t.slice(5)); else if (t.startsWith('dato:')) aprende(t.slice(5));
    if (t === 'nota:oficio') q.oficio = true;
  }
}
function otroRumor() { const { p, id, h } = act, q = P.quien[id]; act.van = (act.van || 0) + 1; const s = d => hace(d); s.gente = 0; const f = act.van < 2 ? frases(p, { k: P.k, f: 22 + P.dia, s, oidos: P.oidos, veces: q.veces, conoce, ultimo: '' }) : { rumor: '', rumor_id: '' }; act.frases = f; h.variablesState.rumor = f.rumor; h.variablesState.rumor_id = f.rumor_id; } // cada uno sabe hasta dos cosas por conversacion
let tA; function anota(t) { const q = P.quien[act.id]; if (t && !q.notas.includes(t)) q.notas.push(t); $('ch-nota').classList.add('on'); clearTimeout(tA); tA = setTimeout(() => $('ch-nota').classList.remove('on'), 2600); }
function saca() { // lee del libreto hasta la proxima eleccion
  const { h } = act; while (h.canContinue) { const t = h.Continue().trim(), g = [...h.currentTags]; if (t || g.length) act.cola.push({ t, g }); } act.opciones = h.currentChoices.map(c => ({ i: c.index, t: c.text.trim(), chau: (c.tags || []).includes('chau') })); sigue();
}
let tY; function sigue() { // la linea que viene; si no hay mas, las opciones
  if (!act) return; clearTimeout(tY); const l = act.cola.shift(); if (l) { if (l.g) etiquetas(l.g); if (!l.t) return sigue(); act.fase = 'dice'; const d = $('ch-dice'); d.textContent = l.t; d.className = ''; void d.offsetWidth; d.className = 'on'; act.avisa({ dice: true }); $('ch-mas').hidden = false; tY = setTimeout(() => act?.avisa({ dice: false }), 500 + l.t.length * 48); if (!act.cola.length && act.opciones.length) opciones(); return; }
  if (act.fin || act.roto || !act.opciones.length) return termina(); opciones();
}
function opciones() {
  act.fase = 'elige'; $('ch-mas').hidden = true; const c = $('ch-op'); c.replaceChildren(...act.opciones.map((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.t; b.dataset.n = i + 1; if (o.chau) b.className = 'chau'; b.onclick = e => { e.stopPropagation(); elige(i); }; b.onpointerenter = () => marca(i); return b; })); marca(0);
}
let puesto = 0; const marca = i => { const L = [...$('ch-op').children]; if (!L.length) return; puesto = (i + L.length) % L.length; L.forEach((b, k) => b.classList.toggle('ya', k === puesto)); L[puesto].scrollIntoView({ block: 'nearest' }); };
function elige(i) {
  const o = act?.opciones[i]; if (!o || act.fase !== 'elige') return; act.fin = o.chau; act.opciones = []; $('ch-op').replaceChildren(); act.fase = 'yo'; const d = $('ch-dice'); d.textContent = o.t; d.className = 'yo on'; act.avisa({ dice: false }); act.h.ChooseChoiceIndex(o.i); clearTimeout(tY); tY = setTimeout(saca, 520 + o.t.length * 26);
}
function termina() {
  const { id, h, avisa } = act, q = P.quien[id]; clearTimeout(tY); if (h && !act.roto) { q.veces++; q.estado = h.state.ToJson(); q.paso = P.paso; } act = null; guarda(); document.body.classList.remove('charlando'); $('charla').classList.remove('on'); $('ch-op').replaceChildren(); $('ch-nota').classList.remove('on'); avisa({ fin: true });
}
const avanza = () => { if (act?.fase === 'dice') sigue(); else if (act?.fase === 'yo') { clearTimeout(tY); saca(); } };
export function tecla(e) { // devuelve si la tecla era de la conversacion
  if (!act) return false; const n = +e.key; if (act.fase === 'elige') { if (n >= 1 && n <= act.opciones.length) elige(n - 1); else if (e.code === 'ArrowDown' || e.code === 'KeyS') marca(puesto + 1); else if (e.code === 'ArrowUp' || e.code === 'KeyW') marca(puesto - 1); else if (/^(Enter|Space|KeyE)$/.test(e.code) && !e.repeat) elige(puesto); else if (e.code === 'Escape') { const k = act.opciones.findIndex(o => o.chau); if (k >= 0) elige(k); } } else if (/^(Enter|Space|KeyE|Escape)$/.test(e.code) && !e.repeat) avanza(); return true;
}
$('charla').addEventListener('pointerdown', e => { if (!e.target.closest('button')) avanza(); });

// ---------- la libreta: a quien se conoce y que conto cada uno ----------
export function libreta() {
  const c = $('lb-lista'), L = Object.entries(P.quien).filter(([id, q]) => q.veces && de(id)).sort((a, b) => (b[1].notas.length > 0) - (a[1].notas.length > 0) || b[1].paso - a[1].paso); $('lb-fecha').textContent = `${fecha()} de 1806`;
  if (!L.length) { const p = document.createElement('p'); p.textContent = 'Todavía no hablaste con nadie. Acercate a alguien y apretá E.'; c.replaceChildren(p); return; }
  c.replaceChildren(...L.map(([id, q]) => { const p = de(id), s = document.createElement('section'), h = document.createElement('h3'), i = document.createElement('p'); h.textContent = q.nombre ? p.nombre : comoLoLlamo(id)[0].toUpperCase() + comoLoLlamo(id).slice(1); const donde = p.clave ? DONDE[p.clave][P.k] : p.libro === 'cabildo' ? 'En el Cabildo.' : p.libro === 'tiendas' ? P.k === 3 ? 'Cerró. Abre cuando aclara.' : 'En su negocio.' : p.libro && P.k === 3 ? 'En la pulpería de la esquina.' : ''; i.textContent = [q.oficio || p.clave ? p.oficio[0].toUpperCase() + p.oficio.slice(1) : 'No sé a qué se dedica', donde && `Ahora: ${donde[0].toLowerCase()}${donde.slice(1)}`].filter(Boolean).join('. ').replace(/\.\. /g, '. '); s.append(h, i); if (q.notas.length) { const u = document.createElement('ul'); u.append(...q.notas.map(n => { const l = document.createElement('li'); l.textContent = n; return l; })); s.append(u); } return s; }));
}
export const deNuevo = () => { P = { ...nueva(), k: P.k }; guarda(); };
self.__charla = { get P() { return P; }, get act() { return act; }, GENTE, empieza, elige, avanza, aprende };
