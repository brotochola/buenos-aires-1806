// Pagina para mirar los animales: todos juntos en una foto de familia, o de a uno, solo o en tropa.
// En la direccion: ?que=caballo&n=50&clip=galope&malla=cerca&yaw=1.2&pit=.15&d=6&red=1&t=3.5 (t: congela el tiempo en ese segundo). Sin "que", van todos
import * as THREE from '../src/lib/three.js';
import { traeAnimal, traeRecado, traeJinete, Manada, reloj } from './manada.js';
import { FICHA, NOMBRE_CLIP, FAMILIA } from './fichas.js';
import { R, esc, cam, pasto, LADO, CAM, camara, mira } from './escena.js';
import { cartel, sacaCarteles, ponCarteles } from './carteles.js';
const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search), PI = Math.PI, azar = (a, b) => a + Math.random() * (b - a), coma = (x, n) => x.toFixed(n).replace('.', ',');
$('que').append(new Option('Todos juntos', 'todos'), ...Object.entries(FICHA).map(([k, f]) => new Option(f.nombre, k))); if (URLP.has('monta')) $('que').value = 'caballo';
for (const [id, k] of [['que', 'que'], ['cuantos', 'n'], ['malla', 'malla'], ['monta', 'monta']]) if (URLP.has(k)) $(id).value = URLP.get(k); $('red').checked = URLP.has('red'); if (URLP.has('recado')) $('recado').checked = URLP.get('recado') !== '0';
const FIJO = URLP.has('t') ? +URLP.get('t') : null, MIRA = URLP.get('mira')?.split(',').map(Number); // mira: para ver algo de cerca, ?mira=x,y,z en metros

// ---------- lo que se baja, una sola vez ----------
const deVuelo = (a, c) => a.clips.vuela && /^(aletea|planea)$/.test(c); // las dos partes del vuelo sueltas son para la bandada (palomas.html): acá va el vuelo entero
const TROPA = [['pasta', 9], ['hoza', 9], ['picotea', 9], ['quieto', 3], ['alerta', 2], ['descansa', 2], ['paso', 5], ['trote', 2], ['galopito', 1], ['galope', 1], ['corre', 1], ['aletea', .5], ['revuelca', .5], ['rumia', 3], ['sentado', 3], ['duerme', 2], ['ladra', 1], ['jadea', 1], ['se_rasca', 1], ['se_lame', 2], ['olfatea', 3], ['come', 4], ['tierra', 1], ['rueda', 3]]; // que hace cada uno por su cuenta, y cuan seguido
const NADIE_ENCIMA = ['descansa', 'revuelca', 'levanta'], GENTE = [...$('monta').options].map(o => o.value).filter(q => q && q !== 'varios'), CON_ORIGINAL = ['caballo', 'toro'];
const animales = {}, trae = q => animales[q] ??= traeAnimal(FICHA[q].usa ?? q, CON_ORIGINAL.includes(q)), gente = {}, traeGente = q => gente[q] ??= traeJinete(q, recado); let recado = null;
const elige = (clips, ensillado) => { const L = TROPA.filter(([c]) => clips[c] && !deVuelo({ clips }, c) && !(ensillado && NADIE_ENCIMA.includes(c))); let t = Math.random() * L.reduce((a, [, p]) => a + p, 0); for (const [c, p] of L) if ((t -= p) <= 0) return c; return L[0][0]; };

// ---------- lo que se ve ----------
let manadas = [], jefe = null, turno = 0, caja = 60, primera = true; const suelo = { x: 0, z: 0 }, enFamilia = () => $('que').value === 'todos';
function limpia() { for (const m of manadas) m.suelta(); sacaCarteles(); manadas = []; jefe = null; }
async function arma() { const yo = ++turno; await (enFamilia() ? armaFamilia(yo) : armaUno(yo)); if (yo !== turno) return; for (const e of document.querySelectorAll('.deuno')) e.hidden = enFamilia(); const f = FICHA[$('que').value]; for (const k of ['recado', 'monta']) $(k).closest('label').hidden = !f?.ensilla; $('malla').querySelector('[value=original]').hidden = !CON_ORIGINAL.includes($('que').value); $('fuente').hidden = !f; if (f) $('fuente').innerHTML = `<b>${f.fuente[0]}.</b> ${f.fuente[1]}`; }

async function armaUno(yo) {
  const q = $('que').value, f = FICHA[q], a = await trae(q); if (yo !== turno) return; const n = +$('cuantos').value || 1, conRecado = !!f.ensilla && ($('recado').checked || !!$('monta').value), quien = conRecado ? $('monta').value : '';
  const quienes = !conRecado ? [] : (recado ??= await traeRecado(a), quien === 'varios') ? await Promise.all(GENTE.map(traeGente)) : [await traeGente(quien || 'nadie')]; if (yo !== turno) return;
  if (quien) $('recado').checked = true; limpia(); const manada = new Manada(a, n, recado), grande = Math.max(a.largo, .5); manadas = [manada]; esc.add(manada.grupo); caja = Math.max(grande * 9, Math.sqrt(n) * grande * 1.45);
  const clip = a.clips[URLP.get('clip')] ? URLP.get('clip') : 'quieto'; jefe = manada.suma({ clip, talle: f.talle, fase: +(URLP.get('fase') ?? 0), pelo: f.pelos[+(URLP.get('pelo') ?? 0)], recado: conRecado, jinete: quienes[0] });
  for (let i = 1; i < n; i++) { const c = elige(a.clips, conRecado), b = manada.suma({ recado: conRecado, jinete: quienes[i % quienes.length], x: azar(-caja, caja), z: azar(-caja, caja), rumbo: azar(-PI, PI), clip: c, talle: f.talle * azar(.93, 1.06), pelo: f.pelos[Math.floor(Math.random() * f.pelos.length)] }); b.dura = azar(2, 14); }
  $('acciones').replaceChildren(...Object.keys(a.clips).filter(c => !a.clips[c].puente && !deVuelo(a, c) && !(conRecado && NADIE_ENCIMA.includes(c))).map(c => { const b = document.createElement('button'); b.textContent = NOMBRE_CLIP[c]; b.dataset.clip = c; b.onclick = () => hace(c); return b; }));
  const alto = a.alto * f.talle; CAM.min = Math.min(1.6, Math.max(.35, a.largo * .7)); const vista = { yaw: 1.25, pit: .16, d: Math.max(1.1, 7.5 * Math.min(1, Math.max(alto, a.largo * .45) / 1.4)) }; if (primera) camara(vista); else Object.assign(CAM, vista); primera = false; vuela = +(clip === 'vuela'); alza(0);
}
function hace(c) { manadas[0].hace(jefe, c); }
// el que vuela sube de a poco hasta VUELO metros, contando lo que ya sube en su movimiento
const VUELO = 2.2; let vuela = 0; function alza(dt) { const c = manadas[0].animal.clips[jefe.clip]; vuela = Math.min(1, Math.max(0, vuela + (c.sube ? dt : -dt) / 1.6)); const s = manadas[0].animal.clips.vuela?.sube ?? 0; jefe.y = vuela * vuela * (3 - 2 * vuela) * Math.max(0, VUELO - s * jefe.talle); }
const altoDelCuerpo = () => { const a = manadas[0].animal, s = a.clips.vuela?.sube ?? 0, k = vuela * vuela * (3 - 2 * vuela); return jefe.y + (a.alto * .7 * (1 - k) + s * k) * jefe.talle; };

async function armaFamilia(yo) { // cada especie, un dibujo. Los lugares se reparten segun el largo de cada uno
  const pide = Object.fromEntries(FAMILIA.flatMap(f => f.que).map(q => [q, trae(q)])); for (const q in pide) pide[q] = await pide[q]; if (yo !== turno) return; limpia(); const RUMBO = .95, ve = q => { $('que').value = q; arma(); };
  for (const { z, que } of FAMILIA) { const L = []; let x = 0; for (const q of que) { const f = FICHA[q], a = pide[q], ancho = Math.max(.42, f.nombre.length * .0053 * (18 - z), (a.clips.vuela || a.clips.picotea ? a.largo * .55 : a.largo) * f.talle * .86) + .16 + Math.abs(z) * .02; L.push({ q, f, a, x: x + ancho / 2 }); x += ancho; }
    for (const l of L) { const px = l.x - x / 2;
      const m = new Manada(l.a, 1), b = m.suma({ x: px, z, rumbo: RUMBO, clip: 'quieto', talle: l.f.talle, pelo: l.f.pelos[0] }); b.dura = azar(1, 9); b.casa = [px, z]; manadas.push(m); esc.add(m.grupo); jefe ??= b; cartel(l.f.nombre, { x: px, z, hace: () => ve(l.q) }); } }
  $('acciones').replaceChildren(); CAM.min = 1; const vista = { yaw: 0, pit: .31, d: 17.5 }; if (primera) camara(vista); else Object.assign(CAM, vista); primera = false;
}
const QUIETOS = c => !['paso', 'trote', 'galopito', 'galope', 'corre', 'aletea', 'vuela', 'nada', 'levanta', 'revuelca'].includes(c);
for (const id of ['que', 'cuantos', 'recado', 'monta']) $(id).onchange = arma;

// ---------- el cuadro ----------
const datos = { cuadros: 0, desde: performance.now(), hilo: 0 }; let antes = performance.now();
function avanza(dt) {
  reloj.value += dt; if (!manadas.length) return; for (const m of manadas) m.mueve(dt);
  if (enFamilia()) { for (const m of manadas) { const b = m.lista[0]; if ((b.dura -= dt) < 0) { const c = Object.keys(m.animal.clips).filter(c => QUIETOS(c) && !m.animal.clips[c].puente); m.hace(b, c[Math.floor(Math.random() * c.length)]); b.dura = azar(6, 16); } } return; }
  const [manada] = manadas, f = FICHA[$('que').value]; for (const b of manada.lista) if (b !== jefe && (b.dura -= dt) < 0) { if (b.clip === 'revuelca' && manada.llevaHecho(b) < .96) continue; const c = elige(manada.animal.clips, b.recado); manada.hace(b, c); b.dura = c === 'revuelca' ? 8 : azar(5, 18); } else if (b.v) b.rumbo += Math.sin(reloj.value * .3 + b.talle * 90) * dt * .25;
  alza(dt); // el del medio queda siempre en el medio: se corre todo lo demas, y la foto del pasto. Los que se alejan mucho vuelven a entrar por el otro lado
  const { x, z } = jefe; for (const b of manada.lista) { b.x -= x; b.z -= z; if (b !== jefe) { b.x = ((b.x + caja) % (caja * 2) + caja * 2) % (caja * 2) - caja; b.z = ((b.z + caja) % (caja * 2) + caja * 2) % (caja * 2) - caja; } } suelo.x = (suelo.x + x) % LADO; suelo.z = (suelo.z + z) % LADO; pasto.offset.set(suelo.x / LADO, -suelo.z / LADO);
}
function dibuja() {
  const t0 = performance.now(); if (!manadas.length) return; if (MIRA) mira(...MIRA); else if (enFamilia()) mira(-1.7, .4, -.6, 15); else mira(0, jefe.jinete?.gente ? 1.25 : altoDelCuerpo(), 0);
  for (const m of manadas) { m.fijo = $('malla').value && (m.animal.mallas[$('malla').value] ? $('malla').value : 'cerca') || null; m.animal.material.wireframe = $('red').checked; m.dibuja(cam); } ponCarteles(); datos.hilo += performance.now() - t0; R.info.reset(); R.render(esc, cam);
}
function cuenta(ahora) { datos.cuadros++; if (ahora - datos.desde < 500 || !manadas.length) return; const n = manadas.map(m => m.cuenta).reduce((a, b) => ({ animales: a.animales + b.animales, triangulos: a.triangulos + b.triangulos, dibujos: a.dibujos + b.dibujos })), f = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`, uno = !enFamilia();
  $('datos').innerHTML = f('Cuadros por segundo', Math.round(datos.cuadros * 1000 / (ahora - datos.desde))) + f('Animales a la vista', n.animales) + f(jefe.jinete ? 'Triángulos, con jinetes' : 'Triángulos de los animales', Math.round(n.triangulos).toLocaleString('es-AR')) + f('Dibujos (más otros tantos de sombra)', n.dibujos) + f('Trabajo del procesador', coma(datos.hilo / datos.cuadros, 2) + ' ms') + (uno ? f('Alto', coma(manadas[0].animal.alto * jefe.talle, 2) + ' m') : '') + (uno && jefe.v ? f('Velocidad', coma(manadas[0].velocidad(jefe) * 3.6, 1) + ' km/h') : ''); Object.assign(datos, { cuadros: 0, desde: ahora, hilo: 0 });
  for (const b of $('acciones').children) b.setAttribute('aria-pressed', b.dataset.clip === (jefe.quiere ?? jefe.clip)); }
await arma(); if (FIJO !== null) avanza(FIJO);
globalThis.PROTO = { get manada() { return manadas[0]; }, get manadas() { return manadas; }, get jefe() { return jefe; }, CAM, avanza, dibuja, R, hace, lista: true }; // para las pruebas
R.setAnimationLoop(ahora => { const dt = Math.min(.1, (ahora - antes) / 1000); antes = ahora; if (FIJO === null) avanza(Math.max(0, dt)); dibuja(); cuenta(ahora); });
