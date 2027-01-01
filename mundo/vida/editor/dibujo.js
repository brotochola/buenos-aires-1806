// El hilo de dibujo del editor: three.js sobre un lienzo prestado, como en el juego. Arma a las personas, les mueve la cara y las dibuja.
//   editor.js (la pagina) --mando--> fisica.js (Rapier y la tela) --por donde anda cada uno, y cuanto se aparto su ropa--> dibujo.js
// El panel dice que quiere ver, entero, cada vez que algo cambia; aca se busca la forma mas corta de llegar a eso. Si mientras tanto pide otra cosa, vale lo ultimo.
import * as THREE from '../../../src/lib/three.js';
import { joinSync, clock } from '../../../src/lib/sab-polyfill/index.js';
import { usaMemoria } from '../tela_nucleo.js';
import { planea } from '../cara/habla.js';
import { creaEscena } from './escena.js';
import { Persona } from './persona.js';
import { COLORES_ROPA } from './receta.js';
import { mide, cronometro, med } from './medir.js';
import { M, G, D, MAX, POR, CLIPS, PRIMER_PASO, RETRASO, clamp } from './datos.js';

let S, mando, puerto, E, cron, gente = [], elegida = 0, ancho = 0, marca = false, turno = 0, detalle = null, alambre = false, gestos = [], mano = null; const v = new THREE.Vector3(), w = new THREE.Vector3();
self.onmessage = ({ data: d }) => { if (S) return RECIBE[d.t](d);
  usaMemoria(d.memoria); S = joinSync(d.sync); mando = S.cols.mando; puerto = d.puerto; puerto.onmessage = ({ data: x }) => DE_LA_FISICA[x.t](x); try { E = creaEscena(d.lienzo); } catch (e) { return postMessage({ t: 'falla', txt: 'La placa de video no pudo arrancar: ' + e.message }); } E.talle(d.pantalla); cron = cronometro(E.R); requestAnimationFrame(cuadro);
  if (d.prueba) self.__p = { E, S, THREE, vive, retrata, recibe, get gente() { return gente; }, get elegida() { return gente[elegida]; }, de, clava(si) { clavada = si; } }; };

// ---------- lo que pide el panel ----------
let quiero = null, porMedir = null, ocupado = false, casas = []; const RECIBE = {
  gente: d => { quiero = d; procesa(); }, mide: d => { porMedir = d; procesa(); }, talle: d => E.talle(d), luz: d => E.pone(d.cual),
  detalle: d => { detalle = d.d; for (const p of gente) p.conDetalle(detalle); alambra(); if (gente.length) ficha(); }, alambre: d => { alambre = d.si; alambra(); },
  gestos: d => { gestos = d.L; mano = d.mano; animos(); }, dice: d => { const plan = d.texto ? planea(d.texto) : null; for (const i of d.L) gente[i]?.animo.dice(plan); }, pestanea: () => gente.forEach(p => p.animo.pestanea()),
  quien: ({ x, y, n }) => { let q = -1, m = 90; gente.forEach((p, i) => { for (const h of [.5, 1, 1.5]) { v.set(p.x, h, p.z).project(E.cam); const d = Math.hypot((v.x + 1) / 2 * E.ancho - x, (1 - v.y) / 2 * E.alto - y); if (d < m) { m = d; q = i; } } }); postMessage({ t: 'quien', n, i: q }); },
};
const alambra = () => { for (const p of gente) p.raiz.traverse(o => { if (o.isMesh) o.material.wireframe = alambre; }); }, animos = () => gente.forEach((p, i) => { p.animo.gesto = gestos[i] ?? 'neutra'; p.animo.mano = mano; });
async function procesa() { if (ocupado) return; ocupado = true; while (quiero || porMedir) try { if (quiero) { const d = quiero; quiero = null; await ponla(d); } else { const d = porMedir; porMedir = null; await midelos(d); } } catch (e) { console.error(e); postMessage({ t: 'falla', txt: 'No se pudo cargar el personaje: ' + e.message }); } ocupado = false; }
const cuerpos = L => L.map(r => r.q).join(); let numero = 0;
async function ponla(d) { // si los cuerpos son los mismos, se les pone encima lo que cambio. Si no, nacen otros
  if (cuerpos(d.recetas) === cuerpos(gente.map(p => p.R))) { await Promise.all(d.recetas.map((r, i) => JSON.stringify(gente[i].R) !== JSON.stringify(r) && gente[i].usa(r))); for (const p of gente) p.conTela(d.fisica, d.red); aLaFisica(gente, { ropa: true }); }
  else { const nuevas = []; try { for (const r of d.recetas) { nuevas.push(await Persona.nace(r, E.esc, { detalle, red: d.red })); if (quiero && cuerpos(quiero.recetas) !== cuerpos(d.recetas)) { nuevas.forEach(p => p.suelta()); return; } } } catch (e) { nuevas.forEach(p => p.suelta()); throw e; }
    nuevas.forEach((p, i) => { p.conTela(d.fisica, d.red); p.t = i * 1.7; }); await aLaFisica(nuevas, { sitios: d.sitios }); gente.forEach(p => p.suelta()); gente = nuevas; gente.forEach(p => { p.raiz.visible = true; }); E.CAM.salta = true; } // las de antes se siguen viendo hasta que la fisica ya movio a las nuevas
  elegida = d.elegida; ancho = d.ancho; marca = d.marca; numero = d.n; casas = d.sitios; animos(); alambra(); ficha();
}
let musculos = null; function ficha() { const p = gente[elegida]; musculos ??= p.cara.datos.gestos.map(([k]) => k); postMessage({ t: 'ficha', n: numero, q: p.R.q, colores: Object.fromEntries(COLORES_ROPA.map(k => [k, p.colorDe(k)])), pasos: CLIPS.filter((c, i) => i >= PRIMER_PASO && p.ac[i]), tri: p.triangulos(), musculos }); }

// ---------- con la fisica ----------
const mandados = new Set(), llegan = new Map(); let nacen = null, vestidas = '', alMedir = null;
const DE_LA_FISICA = { telas: d => { (nacen?.turno === d.turno ? nacen.L : d.turno === turno ? gente : []).forEach((p, i) => p.enchufa(d.L[i])); }, medida: d => alMedir?.(d) };
// sitios: donde nace cada uno. ropa: son los mismos, que se cambiaron. Devuelve una promesa que se cumple con el primer paso de los nuevos
function aLaFisica(L, { sitios, ropa = false, aislada = false }) {
  const F = L.map(p => p.paraLaFisica), T = JSON.stringify(F); if (ropa && T === vestidas) return; vestidas = T; F.forEach(({ k }, i) => { if (!k || mandados.has(k)) return; mandados.add(k); puerto.postMessage({ t: 'molde', k, ...L[i].molde() }); });
  if (ropa) { for (const p of L) for (const t of p.telas) if (!t.malla.visible) t.tela = null; puerto.postMessage({ t: 'ropa', L: F }); return; }
  nacen = { turno: ++turno, L }; puerto.postMessage({ t: 'gente', turno, aislada, L: F.map((f, i) => ({ ...f, ...sitios[i] })) }); return new Promise(r => llegan.set(turno, r));
}
// se guardan los dos ultimos pasos y se dibuja en el medio, asi 60 pasos se ven suaves a 40, 60 o 144 cuadros
const ANT = new Float32Array(MAX * POR), ACT = new Float32Array(MAX * POR); let tAnt = 0, tAct = 0, corteAct = -1, mez = 1, hora = 0, clavada = false;
function recibe() {
  S.pull(); const r = S.cols.reloj, t = r[0] * 1000 + r[1]; if (t !== tAct) { const corte = r[3] !== corteAct || t - tAct > 400; if (!corte) ANT.set(ACT); ACT.set(S.cols.gente); if (corte) ANT.set(ACT); tAnt = corte ? t - 1 : tAct; tAct = t; corteAct = r[3]; const ll = llegan.get(r[2]); if (ll) { llegan.delete(r[2]); ll(); } }
  mez = clavada ? 1 : clamp((clock() - RETRASO - tAnt) / Math.max(1, tAct - tAnt), 0, 1.25); hora = tAnt + (tAct - tAnt) * mez;
}
const e = { x: 0, z: 0, giro: 0, anda: 0, t: 0, tPaso: 0, charla: 0, paso: 0 }; function de(i) { const o = i * POR, en = k => ANT[o + k] + (ACT[o + k] - ANT[o + k]) * mez, g = ANT[o + G.GIRO], d = ACT[o + G.GIRO] - g; e.x = en(G.X); e.z = en(G.Z); e.giro = g + Math.atan2(Math.sin(d), Math.cos(d)) * mez; e.anda = clamp(en(G.ANDA), 0, 1); e.t = en(G.T); e.tPaso = en(G.T_PASO); e.charla = clamp(en(G.CHARLA), 0, 1); e.paso = ACT[o + G.PASO]; return e; }

// ---------- cada cuadro ----------
const C = { cuadro: [], huesos: [], cara: [], tela: [], dibuja: [], placa: [] }, junta = (k, x) => { C[k].push(x); if (C[k].length > 90) C[k].shift(); }, prom = L => L.reduce((a, b) => a + b, 0) / (L.length || 1); let antes = 0, salta = 0, vistos = 0, midiendo = false;
function vive(dt) { // un paso de todos
  const t0 = performance.now(), n = gente.length, mira = mando[M.MIRA] ? E.cam.position : null, cab = S.cols.cabezas; for (let i = 0; i < n; i++) gente[i].pone(de(i)); const t1 = performance.now();
  for (let i = 0; i < n; i++) { const p = gente[i]; p.animo.fuerza = mando[M.FUERZA] * (mando[M.CHARLA] >> i & 1 ? mando[M.FUERZA_DE] : 1); p.gesticula(dt, mira); cab.set(p.gira, i * 3); } S.commit('cabezas'); const t2 = performance.now(); for (const p of gente) p.cuelga(hora, !!mando[M.RED]); junta('huesos', t1 - t0); junta('cara', t2 - t1); junta('tela', performance.now() - t2); }
function retrata(dt) {
  const c = E.CAM; c.yaw = mando[M.YAW]; c.pit = mando[M.PIT]; c.d = mando[M.D]; c.sube = mando[M.SUBE]; if (mando[M.SALTA] !== salta) { salta = mando[M.SALTA]; c.salta = true; } E.acomoda(dt, gente, gente[elegida], ancho, marca); const t = performance.now(); cron.mide(E.dibuja, x => junta('placa', x)); junta('dibuja', performance.now() - t); vistos++; }
function cuenta() { // lo que se muestra en el panel, y donde esta la boca del que habla: de ahi sale el globo
  const m = S.cols.medidas, p = gente[mando[M.QUIEN]]; if (vistos % 20 === 1) { for (const [k, i] of [['cuadro', D.CUADRO], ['huesos', D.HUESOS], ['cara', D.CARA], ['tela', D.TELA], ['dibuja', D.DIBUJA]]) m[i] = prom(C[k]); m[D.PLACA] = C.placa.length ? med(C.placa) : -1; } m[D.GIRO] = gente[elegida].g; m[D.VISTOS] = vistos; m[D.ANCHO] = E.R.domElement.width; m[D.ALTO] = E.R.domElement.height;
  if (p) { const o = p.cara.ojos[0], boca = v.set(0, o.y - .058, o.z + .03).applyMatrix4(p.cara.cabeza.matrixWorld), lejos = w.setFromMatrixColumn(E.cam.matrixWorld, 0).multiplyScalar(.10).add(boca).project(E.cam); boca.project(E.cam); m[D.BOCA_X] = (boca.x + 1) / 2 * E.ancho; m[D.BOCA_Y] = (1 - boca.y) / 2 * E.alto; m[D.BOCA_L] = Math.abs((lejos.x + 1) / 2 * E.ancho - m[D.BOCA_X]); } S.commit('medidas'); }
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const real = ahora - antes; antes = ahora; recibe(); if (midiendo || clavada || !gente.length || !mando[M.VISTO]) return; if (real < 1000) junta('cuadro', real); const dt = clamp(real / 1000, .001, .05); vive(dt * mando[M.TIEMPO]); retrata(dt); cuenta(); cron.junta(); }

// ---------- medir ----------
async function midelos({ L, fisica, red, ajustes = {} }) { // de a uno, solo en la escena, y despues vuelve cada uno adonde estaba
  midiendo = true; const quedan = gente, sitios = gente.map((p, i) => ({ x: p.x, z: p.z, ox: casas[i].x, oz: casas[i].z, g: p.g, t: i * 1.7 })), d0 = mando[M.D]; quedan.forEach(p => { p.raiz.visible = false; p.telas.forEach(t => { if (t.dibujo) t.dibujo.visible = false; }); }); let p = null, i = 0;
  try { for (const { receta: r, detalle: q, d, frase } of L) { postMessage({ t: 'midiendo', i: ++i, de: L.length, quien: r.n }); if (p?.R.q !== r.q) { p?.suelta(); p = await Persona.nace(r, E.esc, { detalle: q, red }); p.conTela(fisica, red); gente = [p]; await aLaFisica(gente, { sitios: [{ x: 0, z: 0, t: 0 }], aislada: true }); p.raiz.visible = true; } else p.conDetalle(q);
    puerto.postMessage({ t: 'mide', ...ajustes }); const f = await new Promise(r => { alMedir = r; }); Object.assign(E.CAM, { d, salta: true }); p.animo.gesto = 'sonrisa'; const plan = planea(frase), x = await mide(p, E, { ...de(0) }, () => { if (!p.animo.plan) p.animo.dice(plan); }, () => hora, ajustes);
    postMessage({ t: 'medida', r: { ...x, anda: f.anda, tela: f.tela, conTela: p.telaViva && p.telas.length > 0, quien: r.n, d } }); } }
  finally { p?.suelta(); gente = quedan; E.CAM.d = d0; E.CAM.salta = true; await aLaFisica(gente, { sitios }); gente.forEach(p => { p.raiz.visible = true; }); midiendo = false; for (const k in C) C[k].length = 0; postMessage({ t: 'medido' }); }
}
