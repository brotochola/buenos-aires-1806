// El hilo de fisica del editor, armado como el del juego (src/fisica.js): Rapier a 60 pasos por segundo, pase lo que pase con el dibujo, y con el mismo controlador para el que camina.
// Aca se decide adonde va cada uno, a que velocidad y en que momento del paso esta. Y con eso se mueve la tela (ropaviva.js). El dibujo solo recibe posiciones.
import RAPIER from '../../../src/lib/rapier.js';
import { joinSync, clock } from '../../../src/lib/sab-polyfill/index.js';
import { usaMemoria } from '../tela_nucleo.js';
import { Vestido } from '../ropaviva.js';
import { M, G, POR, H, QUIETA, MANOS, PRIMER_PASO, EN_LUGAR, PASEA, clamp } from './datos.js';

const C = RAPIER.ColliderDesc, B = RAPIER.RigidBodyDesc, MOLDES = new Map(); // lo que hace falta de cada modelo para mover su ropa. Lo arma el dibujo y lo manda una sola vez
let S, m, mundo, pies, puerto, gente = [], turno = 0, corte = 0, aislada = false, T = 0; const viento = [0, 0, 0], antes = [];
self.onmessage = ({ data }) => { usaMemoria(data.memoria); S = joinSync(data.sync); m = S.cols.mando; puerto = data.puerto; puerto.onmessage = ({ data: d }) => mundo ? RECIBE[d.t](d) : antes.push(d); if (data.prueba) self.__p = { get gente() { return gente; }, pasos, MOLDES, para() { parado = true; }, sigue() { parado = false; prox = clock(); } }; arranca().catch(e => postMessage({ t: 'falla', txt: 'No arrancó la física: ' + (e?.message || e) })); };

const RECIBE = {
  molde: d => { MOLDES.set(d.k, d); },
  // la gente que esta, toda de nuevo. aislada: hay una sola y la estan midiendo: camina en su lugar, sin viento, diga lo que diga el panel
  gente: d => { for (const p of gente) { mundo.removeRigidBody(p.cuerpo); p.vestido?.suelta(); } gente = d.L.map(nace); turno = d.turno; aislada = !!d.aislada; corte++; avisaTelas(); },
  ropa: d => { d.L.forEach((q, i) => viste(gente[i], q)); avisaTelas(); },
  mide: d => { puerto.postMessage({ t: 'medida', ...mide(gente[0], d) }); corte++; prox = clock(); },
};
function nace({ x, z, ox = x, oz = z, g = 0, t, pasos, ...q }) {
  const cuerpo = mundo.createRigidBody(B.kinematicPositionBased().setTranslation(x, 0, z)), tubo = mundo.createCollider(C.capsule(.58, .27).setTranslation(0, .85, 0), cuerpo);
  const p = { x, z, ox, oz, g, t, pasos, cuerpo, tubo, v: 0, va: [0, 0, 0, 0], manual: 0, charla: 0, anda: 0, choco: 0, T: 0, tPaso: 0, paso: PRIMER_PASO, vestido: null, de: null, capas: new Float64Array([QUIETA, 0, 1, MANOS, 0, 0, 0, 0, 0]), cabeza: [0, 0, 0] }; viste(p, q); return p;
}
function viste(p, { k, puestas }) { const E = k && MOLDES.get(k); if (p.de !== (k ?? null)) p.vestido?.suelta(); if (!E) { p.vestido = p.de = null; return; } if (p.de !== k) { p.de = k; p.vestido = new Vestido(E.tabla); } p.vestido.usa(Object.fromEntries(puestas.map(c => [c, E.telas[c]]))); }
const avisaTelas = () => puerto.postMessage({ t: 'telas', turno, L: gente.map(p => p.vestido ? Object.fromEntries(p.vestido.telas.map(t => [t.cual, { en: t.fis.en, id: t.fis.id }])) : null) });

async function arranca() {
  await RAPIER.init(); mundo = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); mundo.timestep = H; mundo.createCollider(C.cuboid(60, .5, 60).setTranslation(0, -.5, 0));
  pies = mundo.createCharacterController(.02); pies.enableSnapToGround(.3); pies.setApplyImpulsesToDynamicBodies(false); for (const d of antes.splice(0)) RECIBE[d.t](d); prox = clock(); bucle();
}

// ---------- andar ----------
// al cambiar de paso sigue con el mismo pie adelante. Cada uno dura distinto: con los segundos tal cual, las piernas saltaban y se llevaban la pollera por delante
function mismoPie(p, de) { const L = p.vestido && MOLDES.get(p.de)?.tabla.clips, a = L?.[de]?.dura, b = L?.[p.paso]?.dura; if (a && b) { const u = p.tPaso / a % 1; p.tPaso = b * (Math.max(0, Math.round(p.tPaso / b - u)) + u); } }
function anda(p, i, dt) {
  const f = aislada ? 0 : m[M.F], l = aislada ? 0 : m[M.L], modo = aislada ? EN_LUGAR : m[M.MODO], quierePaso = aislada ? p.paso : m[M.PASO]; const de = p.paso; p.paso = p.pasos[quierePaso] ? quierePaso : p.pasos.findIndex(Boolean); if (p.paso !== de) mismoPie(p, de); const ritmo = p.pasos[p.paso], max = ritmo * (aislada ? 1 : m[M.RITMO]);
  const { x, z, g, tPaso } = p; p.t += dt; p.manual = f || l ? 8 : Math.max(0, p.manual - dt); let quiere = 0, dobla = 0;
  if (p.manual > 0) { if (f || l) { quiere = f > 0 || l && !f ? max : 0; dobla = l * 2.2; } } else if (modo === EN_LUGAR) quiere = max;
  else if (modo === PASEA) { const c = p.t % 16; quiere = c > 13.6 ? 0 : max; dobla = c < 4 ? 0 : c < 5.6 ? 1.1 : c < 9 ? .28 : c < 10.4 ? -1.6 : 0; // pasea sola: derecho, dobla, se para y vuelve
    if (Math.hypot(p.x - p.ox, p.z - p.oz) > 5) { const a = Math.atan2(p.ox - p.x, p.oz - p.z) - p.g; dobla = clamp(Math.atan2(Math.sin(a), Math.cos(a)) * 2, -1.2, 1.2); } if (p.choco > .15) dobla = 1.8; } // y si se choca con otro, lo esquiva
  p.v += clamp(quiere - p.v, -3 * dt, 2.2 * dt); if (p.v > .05 || p.manual > 0) p.g += dobla * dt;
  if (modo === EN_LUGAR && !p.manual) p.g -= Math.atan2(Math.sin(p.g), Math.cos(p.g)) * Math.min(1, dt * 3);
  else if (p.v > 0 && dt) { const d = p.v * dt; pies.computeColliderMovement(p.tubo, { x: Math.sin(p.g) * d, y: -.6 * dt, z: Math.cos(p.g) * d }); const q = pies.computedMovement(); p.choco = Math.hypot(q.x, q.z) < d * .6 ? Math.min(1, p.choco + dt) : Math.max(0, p.choco - dt * .5); p.x += q.x; p.z += q.z; p.cuerpo.setNextKinematicTranslation({ x: p.x, y: 0, z: p.z }); }
  p.charla += ((m[M.HABLA] >> i & 1) - p.charla) * (1 - Math.exp(-dt * 3)); p.anda = clamp(p.v / (ritmo * .55), 0, 1); p.T += dt; p.tPaso += dt * Math.max(.35, p.v / ritmo); p.va = [p.x - x, p.z - z, p.g - g, p.tPaso - tPaso]; // lo que cambio en este paso
}
// La tela alcanza con calcularla 30 veces por segundo: media gente en un paso y media en el siguiente. Pero cada calculo es para la postura del paso que viene: cuando el dibujo llegue a esa hora ya va a tener uno de antes y uno de despues para mezclar
function mueveTela(p, i, dt, hora) {
  const cada = m[M.CADA] || 1, falta = cada - 1; if (!p.vestido?.telas.length || (vuelta + i) % cada && !p.vestido.estrena) return; const k = p.anda, c = p.capas, h = S.cols.cabezas, [vx, vz, vg, vp] = p.va; c[1] = c[4] = p.T + dt * falta; c[2] = (1 - k) * (1 - p.charla); c[5] = (1 - k) * p.charla; c[6] = p.paso; c[7] = p.tPaso + vp * falta; c[8] = k; for (let j = 0; j < 3; j++) p.cabeza[j] = h[i * 3 + j];
  p.vestido.postura.pone(c, p.x + vx * falta, p.z + vz * falta, p.g + vg * falta, p.cabeza); p.vestido.cae(dt * cada, viento, hora + H * 1000 * falta);
}

// ---------- bucle: pasos fijos de 1/60. Si se atrasa recupera hasta cuatro; con la pestaña oculta descansa ----------
let prox = 0, dados = 0, tM = 0, cAnda = 0, cTela = 0, parado = false, vuelta = 0;
function paso() {
  vuelta++; const dt = H * m[M.TIEMPO], t0 = performance.now(); T += dt; const vi = aislada ? 0 : m[M.VIENTO], rafaga = vi * (.7 + .3 * Math.sin(T * 1.7) + .25 * Math.sin(T * 4.1 + 1)); viento[0] = rafaga * .8; viento[2] = rafaga * .6;
  for (let i = 0; i < gente.length; i++) anda(gente[i], i, dt); mundo.step(); const t1 = performance.now(); if (dt) for (let i = 0; i < gente.length; i++) mueveTela(gente[i], i, dt, prox); cAnda += t1 - t0; cTela += performance.now() - t1; dados++;
}
function publica(hora) {
  const c = S.cols, g = c.gente; gente.forEach((p, i) => { const o = i * POR; g[o + G.X] = p.x; g[o + G.Z] = p.z; g[o + G.GIRO] = p.g; g[o + G.ANDA] = p.anda; g[o + G.T] = p.T; g[o + G.T_PASO] = p.tPaso; g[o + G.CHARLA] = p.charla; g[o + G.PASO] = p.paso; });
  c.reloj[0] = Math.floor(hora / 1000); c.reloj[1] = hora % 1000; c.reloj[2] = turno; c.reloj[3] = corte; S.commit('gente');
}
const pasos = (n, con = {}) => { S.pull(); for (const k in con) m[M[k]] = con[k]; for (let i = 0; i < n; i++) { paso(); prox += H * 1000; } publica(prox - H * 1000); }; // para las pruebas. con: lo que se quiera cambiar del panel, como { MODO: 1 }
function bucle() {
  S.pull(); const t = clock(), duerme = m[M.VISTO] === 0; if (duerme || parado) prox = Math.max(prox, t); else {
    let k = 0; while (prox <= t && k < 4) { paso(); prox += H * 1000; k++; } if (k) publica(prox - H * 1000); if (prox < t - 100) prox = t;
    if (t - tM > 250) { const c = S.cols.costo; c[0] = dados ? cAnda / dados : 0; c[1] = dados ? cTela / dados : 0; c[2] = dados / (t - tM) * 1000; cAnda = cTela = dados = 0; tM = t; S.commit('costo'); } }
  setTimeout(bucle, duerme || parado ? 100 : Math.max(0, prox - clock()));
}

// Cuanto cuesta una persona por paso, caminando. Se suma a lo largo de muchos pasos seguidos, asi los redondeos del reloj se compensan. Lo que interrumpe siempre suma tiempo, nunca resta: vale la muestra del primer cuarto
function mide(p, { tandas = 16, pasos = 40 }) {
  const A = [], L = [], firme = X => X.sort((a, b) => a - b)[X.length >> 2] ?? 0, uno = () => { vuelta++; const t0 = performance.now(); anda(p, 0, H); mundo.step(); const t1 = performance.now(); mueveTela(p, 0, H, prox); return [t1 - t0, performance.now() - t1]; };
  for (let i = 0; i < 90; i++) uno(); for (let t = 0; t < tandas; t++) { let a = 0, b = 0; for (let i = 0; i < pasos; i++) { const [x, y] = uno(); a += x; b += y; } A.push(a / pasos); L.push(b / pasos); } return { anda: firme(A), tela: firme(L) };
}
