// Hilo de fisica: Rapier (Rust compilado a WASM) a 60 pasos por segundo, pase lo que pase con el dibujo.
// Aca viven el que camina, la gente que va y viene, la carreta y los objetos sueltos. El dibujo solo recibe posiciones.
import RAPIER from './lib/rapier.js';
import { joinSync, clock } from './lib/sab-polyfill/index.js';
import { M, PIE, DIOS, ORBITA, OJOS, ALTO, detras, PUENTE, MAXG, MAXC, MAXB, PORB, CHOCAN, ETAPAS_FISICA, T_FISICA, T_ENVIO, clamp, suave } from './datos.js';
import { suelo, piso, GRILLA, RIO, enElRio } from './terreno.js';
import { choques, limite } from '../mundo/oeste/choques.js'; import { ARROYOS, RIACHUELO, enLaguna } from '../mundo/oeste/relieve.js';
import { VECINOS, sale } from '../mundo/vida/vecinos.js';
import { ESQUINA, CAJAS } from '../mundo/pulperia/cajas.js'; import { PRESENTES, BULTO, PARADO, esta } from '../mundo/cabildo/presentes.js'; import { CABILDO } from '../mundo/tuneles/trazado.js';
import { VENDEN, arma as armaPuestos } from '../mundo/plaza/puestos.js'; import { ponMercaderia, G_YO } from '../mundo/plaza/patadas.js'; import { MASA, ponPeso, empuja } from '../mundo/plaza/pesados.js'; // lo que se patea y lo que se empuja
import { ponTirados, delCampo } from '../mundo/oeste/tirados.js'; import { basuras } from '../mundo/oeste/campo.js'; import { paradas } from '../mundo/oeste/paradas.js';
import { ponNegocios } from '../mundo/tiendas/choques.js';
import { ponSubsuelo } from './subsuelo.js';
import { usaMemoria } from '../mundo/vida/tela_nucleo.js';
import { ponVestidos } from './vestidos.js';
import { ponCalles, GUARDADO } from './calles.js'; import { MONA, contraPared } from './haceres.js';
import { creaCaminos } from './caminos.js';
import { creaProezas } from './proezas.js'; import { creaMuneco, PIEZAS } from './muneco.js';

const H = 1 / 60, ANDA = 2.1, CORRE = 5.8, SALTO = 3.3, SALTO_CORRE = 3.75, PESO = 11; // parado sube 50 cm, como una persona con buenas piernas; a la carrera, 64
let S, m, ropa, mundo, cuerpo, tubo, pies, rayo; const f4 = new Float32Array(4);
self.onmessage = ({ data }) => { if (data.t) return RECIBE[data.t]?.(data); S = joinSync(data.sync); m = S.cols.mando; usaMemoria(data.memoria); ropa = ponVestidos(data.puerto); data.puerto.onmessage = ({ data: d }) => RECIBE[d.t]?.(d); arranca().catch(e => postMessage({ t: 'falla', txt: 'No arrancó la física: ' + (e?.message || e) })); };
const antes = [], RECIBE = { baja: () => mundo ? baja() : antes.push({ t: 'baja' }), mundo: d => mundo ? paredes(d) : antes.push(d), vida: d => mundo ? vida(d) : antes.push(d), viajan: d => mundo && viajan(d.L), calles: d => { TRAMOS = d.L; calles(); caminos(); }, vestuario: d => ropa.moldes(d), palos: d => { if (!mundo) return antes.push(d); for (const [a, b, c, r, h] of d.L) { mundo.createCollider(C.cylinder(h / 2, r).setTranslation(a, b + h / 2, c)); PALOS.push([a, b, c, r]); CAM?.disco(a, c, r); } }, /* los postes de los carteles */ momento: d => { const antes = turno; turno = d.k; G.length && muda(true); puertas(); if (turno === 2 && antes !== 2) CALLE?.oracion(G, 9); } /* la campana suena a los nueve segundos (suena.js) */, turno: d => CALLE?.turno(d.n, d.con, d.seg), hueco: d => { busca = { x: d.x, z: d.z, e: d.e, n: 4 }; }, charla: d => { charla = d.id ? d : null; if (charla) charla.g = charla.n >= 0 ? G[charla.n] : null; } };
let turno = 1, charla = null; // en que momento del dia estamos, y con quien se esta conversando // lo que llega antes que la WASM espera su turno
const C = RAPIER.ColliderDesc, B = RAPIER.RigidBodyDesc;

async function arranca() {
  postMessage({ t: 'carga', k: 'firme' });
  await RAPIER.init(); mundo = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); mundo.timestep = H; rayo = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  { const { x0, x1, z0, z1, p } = GRILLA, nx = Math.round((x1 - x0) / p), nz = Math.round((z1 - z0) / p), h = new Float32Array((nx + 1) * (nz + 1)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) h[i * (nz + 1) + j] = suelo(x0 + i * p, z0 + j * p);
    mundo.createCollider(C.heightfield(nz, nx, h, { x: x1 - x0, y: 1, z: z1 - z0 }).setTranslation((x0 + x1) / 2, 0, (z0 + z1) / 2).setFriction(.9)); }
  mundo.createCollider(C.cuboid((PUENTE.x1 - PUENTE.x0) / 2, .2, (PUENTE.z1 - PUENTE.z0) / 2).setTranslation((PUENTE.x0 + PUENTE.x1) / 2, -.08, (PUENTE.z0 + PUENTE.z1) / 2));
  cuerpo = mundo.createRigidBody(B.kinematicPositionBased()); tubo = mundo.createCollider(C.capsule(.58, .27).setTranslation(0, .85, 0).setCollisionGroups(G_YO), cuerpo);
  const tabla = await fetch(new URL('../mundo/vida/proezas.json', import.meta.url)).then(r => r.json()); MU = creaMuneco(RAPIER, mundo, tabla.reposo); PR = creaProezas(tabla, { mide, cara: CARA, libre: (a, b, c, d, e, f, l) => mundo.castRay(rayoA(a, b, c, d, e, f), l, true, undefined, undefined, tubo) === null, cabe });
  pies = mundo.createCharacterController(.02); pies.enableAutostep(.45, .12, false); pies.enableSnapToGround(.3); pies.setMaxSlopeClimbAngle(.92); pies.setMinSlopeSlideAngle(1.05); pies.setApplyImpulsesToDynamicBodies(false); // el empujon se hace a mano, empuja(), en mundo/plaza/pesados.js
  for (const k in CAJAS) PULPE[k] = CAJAS[k].map(([a0, a1, b0, b1, h0, h1]) => mundo.createCollider(C.cuboid((b1 - b0) / 2, (h1 - h0) / 2, (a1 - a0) / 2).setTranslation(ESQUINA[0] - (b0 + b1) / 2, (h0 + h1) / 2, ESQUINA[1] - (a0 + a1) / 2)));
  for (const p of PRESENTES) { const [a, l, h, d] = BULTO[p.c] || PARADO, s = Math.sin(p.g), c = Math.cos(p.g); DEL_CAB.push([p, mundo.createCollider(C.cuboid(a, h / 2, l).setTranslation(CABILDO.x + p.u + s * d, p.y + h / 2, CABILDO.z - p.v + c * d).setRotation({ x: 0, y: Math.sin(p.g / 2), z: 0, w: Math.cos(p.g / 2) }))]); } puertas();
  for (const d of antes) RECIBE[d.t](d); prox = clock(); bucle();
  await choques(RAPIER, mundo).then(f => { TIR = ponTirados(RAPIER, mundo, delCampo(basuras(), paradas()), S.cols.tirados); campo = (x, z) => { if (f(x, z)) { enElFondo(x, z); TIR.cerca(x, z); } }; }).catch(e => { console.error(e); postMessage({ t: 'falla', txt: 'No se pudo cargar el campo: ' + (e?.message || e) }); }); while (!firme) await new Promise(r => setTimeout(r, 50)); /* las paredes las manda el dibujo */ postMessage({ t: 'carga', k: 'firme', ya: true }); postMessage({ t: 'lista' });
}
// la pulperia: de dia las puertas cerradas; de noche abiertas, con los muebles. Si amanece con uno adentro, aparece en la vereda
const PULPE = {}, DEL_CAB = []; function puertas() { // DEL_CAB: los del Cabildo, que tampoco estan a toda hora
  for (const [p, c] of DEL_CAB) c.setEnabled(esta(p, turno));
  if (!PULPE.dia) return; const n = turno === 3; for (const c of PULPE.dia) c.setEnabled(!n); for (const c of PULPE.noche) c.setEnabled(n);
  const a = ESQUINA[1] - z, b = ESQUINA[0] - x; if (!n && a > .2 && a < 8.3 && b > .2 && b < 7.5 && y < 4) { x = ESQUINA[0] + 1.6; z = ESQUINA[1] - 1.2; y = suelo(x, z); planta(); }
  if (NEG) { NEG.cDia.setEnabled(!n); NEG.cNoche.setEnabled(n); const i = n ? NEG.cual(x, y, z) : -1; if (i >= 0) { [x, , z] = NEG.sale(i); y = suelo(x, z); planta(); } } // los negocios, al reves: abren de dia
}
// las paredes son los mismos triangulos que se ven
// tiendas: los negocios a los que se entra. Se les abre la pared, y la gente que camina sigue con las paredes enteras (tapa: las puertas de los de la plaza, que en pos ya vienen abiertas)
let NEG = null; const malla = ({ pos, ix }) => mundo.createCollider(C.trimesh(pos, ix).setFriction(.8)); function paredes({ pos, ix, tiendas, tapa }) { if (tiendas) { NEG = ponNegocios(tiendas); NEG.cDia = malla(NEG.dia); NEG.cNoche = malla(NEG.noche); malla(NEG.abre(pos, ix)); NEG.dia = NEG.noche = null; puertas(); } else malla({ pos, ix }); firme = true; MUROS = [pos, ix]; TAPA = tapa; caminos(); }
let TAPA = null;
let firme = false, campo = null; const LI = [0, 0], EN = (a, b) => { if (campo) return limite(LI, a, b); LI[0] = clamp(a, -329, 329); LI[1] = clamp(b, -280, 275); return LI; }; // hasta que llega el campo se anda solo por la plaza

// ---------- el que camina: capsula de 1,70 m con el controlador de personajes de Rapier ----------
let x = 0, y = 0, z = 0, vx = 0, vz = 0, vy = 0, ey = 0, tele = 0, modo = PIE, salto = 0, enPiso = true, andado = 0, va = 0, impulso = 0, vuela = 0, brinco = 0; const IMPULSO = .125; // impulso: segundos desde que se apreto saltar; vuela: segundos en el aire; brinco: que parte del salto se dibuja, ver anda() en vida.js // va: a cuanto se mueve de verdad, para el paso; contra una pared es cero
function abajo(px, py, pz, max = 600) { rayo.origin.x = px; rayo.origin.y = py; rayo.origin.z = pz; rayo.dir.x = rayo.dir.z = 0; rayo.dir.y = -1; const t = mundo.castRay(rayo, max, true, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, tubo); return t ? py - t.timeOfImpact : piso(px, pz); }
// ---------- treparse y caer (proezas.js). Se sube a lo que esta fijo y a las cosas pesadas; a la gente, a los animales y a las carretas, no ----------
let PR = null, apurado = 9, lejosDelPiso = 9, despega_ = SALTO, salte = false, suelto = false; const CARA = { x: 0, y: 0, z: 0 }, rayoA = (a, b, c, d, e, f) => { rayo.origin.x = a; rayo.origin.y = b; rayo.origin.z = c; rayo.dir.x = d; rayo.dir.y = e; rayo.dir.z = f; return rayo; }; // apurado: segundos desde que se apreto la barra. lejosDelPiso: desde que se dejo de pisar. despega_: con que velocidad despego. salte: esta en el aire porque salto, y no porque se cayo. suelto: mientras trepa no choca, asi no voltea el barril al que se sube
const sirve = c => { if (c.collisionGroups() >>> 31 === 0) return false; /* los animales y las tunas vienen marcados con ese bit, que no cambia con que chocan */ const b = c.parent(); if (b) return b.isDynamic() && b.mass() >= 20; return !DEL_CAB.some(p => p[1].handle === c.handle) && !PISO.some(p => p[0].handle === c.handle) && !(c.shapeType() === RAPIER.ShapeType.Cylinder && c.radius() < .35); }; // un poste o un tronco no tienen donde pararse
const mide = (a, b, c, d, e, f, l) => { const t = mundo.castRayAndGetNormal(rayoA(a, b, c, d, e, f), l, true, undefined, undefined, tubo, undefined, sirve); if (!t) return -1; CARA.x = t.normal.x; CARA.y = t.normal.y; CARA.z = t.normal.z; return t.timeOfImpact; };
let persona = null; const cabe = (a, b, c) => { const [q, w] = EN(a, c); if (Math.abs(q - a) + Math.abs(w - c) > .05) return false; persona ??= new RAPIER.Capsule(.55, .22); return !mundo.intersectionWithShape({ x: a, y: b + .8, z: c }, QUIETO, persona, undefined, undefined, tubo); };
// la barra: si adelante hay donde subirse, trepa; si no, salta. Se mira hacia donde se camina o, parado, hacia donde mira el cuerpo y despues hacia donde mira la camara
function barra(f, l, s, c, v) { let a = -s * f + c * l, b = -c * f - s * l, n = Math.hypot(a, b); if (n < .1) return PR.trepa(x, y, z, Math.sin(cara), Math.cos(cara), v, !enPiso) || PR.trepa(x, y, z, -s, -c, v, !enPiso); return PR.trepa(x, y, z, a / n, b / n, v, !enPiso); }
function trepando() {
  if (!suelto) tubo.setEnabled(!(suelto = true)); PR.paso(H, false, 0, 0, (m[M.F] || m[M.L]) && !charla); x = PR.x; y = PR.y; z = PR.z; enPiso = true; brinco = vuela = impulso = 0; va = 0;
  if (PR.llego) { const v = m[M.F] || m[M.L] ? m[M.CORRE] ? 3.4 : 1.2 : 0; PR.termina(); vx = Math.sin(PR.rumbo) * v; vz = Math.cos(PR.rumbo) * v; vy = 0; lejosDelPiso = 0; } cuerpo.setNextKinematicTranslation({ x, y, z }); ey += (y - ey) * (1 - Math.exp(-H * 20));
}
// ---------- darse de frente contra algo, corriendo: cae como un muñeco (muneco.js) y despues se repone. Solo en tercera persona: la postura con que arranca la manda el dibujo ----------
let MU = null, camX = 0, camZ = 0; const SIN_MU = 0xffffbfff; // los rayos que no ven al muñeco. camX, camZ: lo que le falta a la camara para llegar a donde quedo parado
const duro = c => { const b = c.parent(); return b ? b.isDynamic() && b.mass() >= 20 : !DEL_CAB.some(p => p[1].handle === c.handle) && !PISO.some(p => p[0].handle === c.handle); };
function chocado(q) {
  const v = Math.hypot(vx, vz), A = S.cols.postura; if (v < 4.4 || !m[M.TERCERA] || !A[0] || Math.hypot(q.x, q.z) > v * H * .45) return false;
  for (let i = 0; i < pies.numComputedCollisions(); i++) { const c = pies.computedCollision(i), n = c.normal1, h = Math.hypot(n.x, n.z); if (!c.collider || n.y > .5 || h < .5 /* para abajo si puede mirar: es una tapa o una cornisa, que da en la cabeza */ || n.x * vx + n.z * vz > -.72 * v * h || c.witness1.y < y + .6 || !duro(c.collider)) continue;
    for (let k = 0; k < PIEZAS.length * 7; k++) MU.pose[k] = A[k + 4] + (k % 7 === 0 ? x - A[1] : k % 7 === 1 ? y - A[2] : k % 7 === 2 ? z - A[3] : 0); PR.choca(cara); MU.empieza(vx * .9, vy, vz * .9, n.x / h, n.z / h, v * .34); tubo.setEnabled(!(suelto = true)); return true; }
  return false;
}
function cayendo() {
  MU.paso(H); PR.paso(H, true, 0, 0, 0); vx = vz = vy = va = brinco = vuela = impulso = 0; enPiso = true; [x, z] = EN(MU.x, MU.z); const r = rayoA(MU.x, MU.y + .1, MU.z, 0, -1, 0), t = mundo.castRay(r, 3, true, undefined, SIN_MU, tubo), b = t ? MU.y + .1 - t.timeOfImpact : suelo(x, z); y += (b - y) * .2; ey = y; PR.ojo = MU.pose[15] - y - 1.55; camX = camZ = 0;
  if (MU.listo) { MU.termina(); PR.repone(MU, b); camX = MU.x - PR.x; camZ = MU.z - PR.z; x = PR.x; y = PR.y; z = PR.z; cara = PR.rumbo; lejosDelPiso = 0; } cuerpo.setNextKinematicTranslation({ x, y, z });
}
// ---------- bajo tierra (subsuelo.js). Los tuneles se traen recien cuando alguien baja ----------
let sub = null, trae = null; function baja() { (trae ??= ponSubsuelo(RAPIER, H).then(s => { sub = s; })).then(() => postMessage({ t: 'tunel' }), e => { trae = null; console.error(e); postMessage({ t: 'tunel', mal: e?.message || String(e) }); }); }
const abajoEsta = () => sub && m[M.BAJO] === 1;
function bajoTierra() {
  if (m[M.TELE] !== tele) { tele = m[M.TELE]; modo = PIE; salto = m[M.SALTO]; sub.pon(m[M.PX], m[M.PY], m[M.PZ]); } sub.anda(m[M.F], m[M.L], m[M.YAW], m[M.CORRE]);
  ({ x, y, z, vx, vy, vz, ey, va, andado } = sub); enPiso = true; brinco = vuela = impulso = 0; PR.termina();
}
// ---------- aparecer en un lugar tocado en el mapa. En el medio de un edificio no se puede: se busca un lugar parado afuera, del lado que tiene mas aire y de donde se pueda salir caminando ----------
let busca = null, parado = null; // busca: { x, z, e: [x, z, medio largo en x, medio en z, giro] si es un edificio, n: pasos que faltan }. Rapier se entera de las paredes nuevas recien en el paso siguiente
function hallando() {
  campo?.(busca.x, busca.z); if (--busca.n) return; const { x: a, z: b, e } = busca, D = [0, 0]; busca = null; let p = null, resto = null; ronda = 0; visto.fill(0); cx = a; cz = b;
  if (e) { let m = -1e9; const s = Math.sin(e[4]), c = Math.cos(e[4]); for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (let d = 14; d > 3; d -= 2.5) { // de cada lado, lo mas lejos que se pueda hasta 14 metros
    const u = i * (e[2] + d), v = j * (e[3] + d), q = e[0] + u * c - v * s, w = e[1] + u * s + v * c; if (!sePuede(q, w) || !salida(q, w)) continue; const aire = Math.min(45, tiro(q, piso(q, w) + 1.2, w, i * c - j * s, 0, i * s + j * c, 45)) - Math.hypot(q, w) / 200 - (14 - d); if (aire > m) { m = aire; p = [q, w]; } break; } } // entre dos iguales, el que mira a la plaza
  for (let r = 0; !p && r < 90; r += 1.5) for (let k = 0, n = Math.max(1, Math.ceil(r * 4)); k < n; k++) { const g = k / n * Math.PI * 2; D[0] = a + Math.cos(g) * r; D[1] = b + Math.sin(g) * r; if (sePuede(D[0], D[1])) { if (salida(D[0], D[1])) { p = D; break; } resto ??= [D[0], D[1]]; } }
  p ??= resto ?? EN(a, b); postMessage({ t: 'hueco', p: [p[0], abajo(p[0], piso(p[0], p[1]) + 2.5, p[1]) + OJOS, p[1]] });
}
const tiro = (a, b, c, dx, dy, dz, max) => { rayo.origin.x = a; rayo.origin.y = b; rayo.origin.z = c; rayo.dir.x = dx; rayo.dir.y = dy; rayo.dir.z = dz; const t = mundo.castRay(rayo, max, true, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, tubo); return t ? t.timeOfImpact : max; }; // cuantos metros hay libres para ese lado
const QUIETO = { x: 0, y: 0, z: 0, w: 1 }, aLaLinea = (p, x, z) => { let d = 1e9; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], t = clamp(((x - p[i - 2]) * dx + (z - p[i - 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); d = Math.min(d, Math.hypot(p[i - 2] + dx * t - x, p[i - 1] + dz * t - z)); } return d; };
const mojado = (x, z) => enElRio(x, z) > .1 || aLaLinea(RIACHUELO, x, z) < 40 || ARROYOS.some(a => aLaLinea(a.p, x, z) < a.a * .8) || enLaguna(x, z);
function sePuede(a, b) { // parado ahi: adentro del mapa, en seco, sin nada que lo toque y sin techo
  const [q, w] = EN(a, b); if (Math.abs(q - a) + Math.abs(w - b) > .1 || CAM?.tapa(a, b) || mojado(a, b)) return false; const h = piso(a, b); parado ??= new RAPIER.Capsule(.5, .32); return !mundo.intersectionWithShape({ x: a, y: h + 1.05, z: b }, QUIETO, parado, undefined, undefined, tubo) && tiro(a, h + 1, b, 0, 1, 0, 30) === 30;
}
// ¿se puede salir de ahi? Un patio tapiado no sirve, ni el fondo de una manzana: hay que poder alejarse 150 metros. El fondo de una manzana, descontando las casas, mide hasta 134 en diagonal. Se prueba de a un metro, derecho hasta chocar y despues doblando. Cada vuelta deja su numero en las celdas, asi un patio se recorre una sola vez
const LADO = 480, LEJOS = 150, visto = new Uint16Array(LADO * LADO), pila = new Int32Array(LADO * LADO), llega = new Uint8Array(4096); let ronda = 0, cx = 0, cz = 0;
function salida(q, w) {
  const i0 = Math.round(q - cx) + LADO / 2, j0 = Math.round(w - cz) + LADO / 2, k0 = i0 * LADO + j0; if (visto[k0]) return !!llega[visto[k0]]; if (++ronda >= llega.length) return false; llega[ronda] = 0; let n = 0; pila[n++] = k0; visto[k0] = ronda;
  while (n) { const k = pila[--n], i = k / LADO | 0, j = k % LADO; if (Math.hypot(i - i0, j - j0) >= LEJOS) { llega[ronda] = 1; return true; }
    for (let d = 0; d < 4; d++) { const u = i + (d === 0) - (d === 1), v = j + (d === 2) - (d === 3), c = u * LADO + v; if (u < 0 || v < 0 || u >= LADO || v >= LADO) continue; if (visto[c]) { if (visto[c] !== ronda && llega[visto[c]]) { llega[ronda] = 1; return true; } continue; }
      const a = cx + u - LADO / 2, b = cz + v - LADO / 2, y = piso(a, b) + 1.05; if (tiro(a, y, b, i - u, 0, j - v, 1) < 1) continue; /* una pared fina entre las dos */ visto[c] = ronda; if (!mundo.intersectionWithShape({ x: a, y, z: b }, QUIETO, parado, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, tubo)) pila[n++] = c; } }
  return false;
}
const DES = { x: 0, y: 0, z: 0 };
function planta() { cuerpo.setTranslation({ x, y, z }, true); cuerpo.setNextKinematicTranslation({ x, y, z }); vx = vz = vy = va = 0; ey = y; enPiso = true; PR.termina(); MU.termina(); camX = camZ = 0; apurado = 9; }
function yo() {
  const mo = m[M.MODO]; if (m[M.TELE] !== tele) { tele = m[M.TELE]; x = m[M.PX]; y = m[M.PY] - OJOS; z = m[M.PZ]; if (mo === PIE) { campo?.(x, z); if (modo !== PIE && y > suelo(x, z) + 3) y = abajo(x, y + 1, z); } modo = mo; salto = m[M.SALTO]; planta(); }
  if (mo !== modo) { if (mo === DIOS && y < 12) y += 14; if (mo === PIE) { [x, z] = EN(x, z); campo?.(x, z); y = abajo(x, y + 1, z); } modo = mo; planta(); } // despega para que se note; al bajar, pisa lo que haya: la calle o una azotea
  if (modo === ORBITA) return; const f = charla ? 0 : m[M.F], l = charla ? 0 : m[M.L], s = Math.sin(m[M.YAW]), c = Math.cos(m[M.YAW]);
  if (modo === DIOS) { const v = (m[M.CORRE] ? 90 + Math.max(0, y - 40) * .8 : 24) * H, h = Math.cos(m[M.PIT]); x = clamp(x + (-s * h * f + c * l) * v, -3400, 3300); z = clamp(z + (-c * h * f - s * l) * v, -4950, 900); y = clamp(y + (Math.sin(m[M.PIT]) * f + m[M.U]) * v, suelo(x, z) - 1.2, 500); ey = y; cuerpo.setNextKinematicTranslation({ x, y: y + 900, z }); return; } // volando no choca: la capsula se guarda lejos
  if (!firme || !campo && (Math.abs(x) > 330 || z < -285)) return; campo?.(x, z); apurado += H; if (m[M.SALTO] !== salto) { salto = m[M.SALTO]; if (!charla) apurado = 0; } camX *= .965; camZ *= .965; if (PR.que === 8) return cayendo(); if (PR.trepando) return trepando(); if (suelto) tubo.setEnabled(!(suelto = false)); /* la barra apretada un instante antes de tocar el piso tambien vale */ const n = Math.max(1, Math.hypot(f, l)), agua = z > 200 ? Math.max(0, RIO - y) : 0, v = PR.freno * (m[M.CORRE] ? CORRE : ANDA) * (1 - .45 * suave(.08, .5, agua)) * (1 - (m[M.CORRE] ? .6 : .3) * suave(.4, 1, agua)), /* en el agua hay que empujar: por la rodilla se va a la mitad, y por la cintura ya da lo mismo correr */ k = 1 - Math.exp(-H * (!enPiso ? f || l ? 2.2 : .5 : PR.freno < 1 ? 14 : agua > .3 ? 5 : 9)); /* en el aire se sigue con el envion: apenas se corrige */ vx += ((-s * f + c * l) / n * v - vx) * k; vz += ((-c * f - s * l) / n * v - vz) * k;
  if (PR.avanza >= 0) { vx = Math.sin(PR.rumbo) * PR.avanza; vz = Math.cos(PR.rumbo) * PR.avanza; }
  if (charla) { const q = charla.g || charla, dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1, w = clamp((d - charla.cerca) * 2.6, -1.3, 1.6); vx += (dx / d * w - vx) * k; vz += (dz / d * w - vz) * k; } // conversando, uno se arrima solo hasta la distancia de charla
  if (apurado < .16 && agua < .6 && !impulso && (!PR.que || PR.que === 1 || PR.suelta)) { const antes = apurado; apurado = 9; if (antes < H / 2 && barra(f, l, s, c, Math.hypot(vx, vz))) return trepando(); if (lejosDelPiso < .1) { impulso = H; if (PR.que) PR.termina(); } else apurado = antes; }
  if (!enPiso && salte && (f || l) && agua < .6 && vuela > 1.1 && Math.round(vuela * 60) % 3 === 0 && barra(f, l, s, c, Math.hypot(vx, vz))) return trepando(); // el que salto contra algo y sigue yendo para adelante se agarra del borde
  if (enPiso) vy = -.6; if (impulso) { impulso += H * (1 + Math.min(1, va / CORRE) * 3); if (impulso >= IMPULSO) { vy = despega_ = SALTO + (SALTO_CORRE - SALTO) * suave(3, 5.4, va); impulso = 0; vuela = 1; lejosDelPiso = 9; enPiso = false; salte = true; } } vy -= PESO * H; // primero flexiona; corriendo, casi nada
  if (enPiso && vy < 0 && Math.hypot(vx, vz) < .004) { vx = vz = va = vuela = lejosDelPiso = 0; } else {
    if (vy > 0) pies.disableSnapToGround(); else pies.enableSnapToGround(.3); DES.x = vx * H; DES.y = vy * H; DES.z = vz * H; pies.computeColliderMovement(tubo, DES, undefined, G_YO); empuja(pies, vx, vz, y, H); const q = pies.computedMovement(); va += (Math.min(Math.hypot(q.x, q.z) / H, Math.hypot(vx, vz)) - va) * .3; const antes = enPiso, cae = vy; enPiso = pies.computedGrounded() && vy <= 0; if (enPiso && !antes && agua < .5) PR.golpea(-cae, va > 3.2 && !!(f || l), cara); if (enPiso) salte = false; lejosDelPiso = enPiso ? 0 : lejosDelPiso + H; if ((f || l) && agua < .3 && chocado(q)) return;
    [x, z] = EN(x + q.x, z + q.z); y += q.y; if (vy > 0 && q.y < vy * H * .3) vy = 0; if (enPiso) andado += Math.hypot(q.x, q.z); if (y < suelo(x, z) - 3) { y = suelo(x, z); vy = 0; } }
  PR.paso(H, enPiso, vy, vuela, (f || l) && !charla); vuela = enPiso ? 0 : vuela + H; brinco = vuela > .14 ? 1 + clamp((despega_ - vy) / 2 / despega_, 0, 1) : impulso ? -Math.min(1, impulso / IMPULSO) : 0; // bajar un escalon no es saltar
  cuerpo.setNextKinematicTranslation({ x, y, z }); ey += (y - ey) * (enPiso ? 1 - Math.exp(-H * 16) : 1); // los escalones se suben de golpe y la vista los suaviza
}

// ---------- tercera persona: el cuerpo se da vuelta hacia donde camina y la camara se acerca si hay una pared en el medio ----------
let cara = 0, kCam = 1; const dC = [0, 0, 0];
function cuerpoYCamara() {
  const v = Math.hypot(vx, vz); let a = null; if (charla) { const q = charla.g || charla; a = Math.atan2(q.x - x, q.z - z); } else if (!m[M.TERCERA]) a = m[M.YAW] + Math.PI; else if (v > .3) a = Math.atan2(vx, vz); if (PR.que === 8) a = null; else if (PR.que > 1) a = PR.rumbo; if (a !== null) [cara] = gira(cara, a, H * (PR.trepando ? 14 : 9));
  if (!m[M.TERCERA] || modo !== PIE || !firme) { kCam = 1; return; } const d = m[M.ZOOM]; detras(dC, m[M.YAW], m[M.PIT], d); const l = Math.hypot(...dC) || 1, r = .24, s = Math.sin(m[M.YAW]), c = Math.cos(m[M.YAW]); let k = 1;
  rayo.origin.x = x + camX; rayo.origin.y = ey + ALTO; rayo.origin.z = z + camZ; for (const [a_, b_] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const ex = dC[0] + c * a_, ey_ = dC[1] + b_, ez = dC[2] - s * a_; rayo.dir.x = ex; rayo.dir.y = ey_; rayo.dir.z = ez; const t = mundo.castRay(rayo, 1.08, true, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, tubo); if (t) k = Math.min(k, Math.max(.06, t.timeOfImpact - .22 / l)); }
  kCam += (k - kCam) * (k < kCam ? .45 : .06); // se acerca de golpe y se aleja despacio
}

// los pozos, los hornos y los arboles de atras de las casas (mundo/ciudad/fondos.js) son mas de 6.000, y Rapier los repasa a todos en cada paso: un milisegundo mas. Solo estan los que el que juega tiene a 45 metros, y se cambian cada diez que camina
let FONDO = null, deFondo = []; function enElFondo(x, z, R = 45) {
  if (!FONDO) return; for (const c of deFondo) mundo.removeCollider(c, false); deFondo = []; const cerca = (a, b, r) => (a - x) ** 2 + (b - z) ** 2 < (R + r) ** 2;
  for (const q of FONDO.fijos) if (cerca(q[0], q[2], q[4])) deFondo.push(fijo(q)); for (const q of FONDO.troncos) if (cerca(q[0], q[2], 0)) deFondo.push(tronco(q));
}
const fijo = ([bx, by, bz, g, hx, hy, hz, ox, oy, oz, , liso]) => mundo.createCollider(C.cuboid(hx, hy, hz).setTranslation(bx + ox * Math.cos(g) + oz * Math.sin(g), by + oy, bz - ox * Math.sin(g) + oz * Math.cos(g)).setRotation({ x: 0, y: Math.sin(g / 2), z: 0, w: Math.cos(g / 2) }).setCollisionGroups(liso ? 0x7fffffff : 0xffffffff)), tronco = ([x, y, z, r, h]) => mundo.createCollider(C.cylinder(h / 2, r).setTranslation(x, y + h / 2, z));

// ---------- gente, animales, carretas y cosas: la lista la arma el dibujo cuando los crea ----------
// MER: la mercaderia del suelo de la plaza (patadas.js). TIR: los troncos, los leños, las piedras y los barriles del campo (tirados.js). Cada uno escribe derecho en su columna
let MER = null, TIR = null; function patea() { const anda = modo === PIE && firme, k = Math.min(MER ? MER.paso(x, y, z, vx, vz, anda) : 1, TIR ? TIR.paso(x, y, z, vx, vz, anda) : 1); if (anda && k < 1) { vx *= k; vz *= k; } } // lo que uno se lleva por delante lo frena
let G = [], QUIEN = new Map(), CARRO = null, COSAS = [], tope = 0, n = 0;
function vida(d) {
  G = d.gente.map(g => { const b = mundo.createRigidBody((g.pts || g.boyero || g.rol === 'vecino' ? B.kinematicPositionBased() : B.fixed()).setTranslation(g.x, g.y, g.z)), c = mundo.createCollider(g.jinete ? C.cuboid(.34, 1.1, .95).setTranslation(0, 1.1, 0) : C.capsule(.6, .23).setTranslation(0, .83, 0), b); return { ...g, b, c, si: true, esq: 0, lado: 1, ritmo: 1, apuro: 1, i: g.i || 0 }; }); G.forEach((g, i) => { g.n = i; g.hace = 0; g.rezaDe = g.rezaA = 0; }); for (const g of G) if (deCalle(g)) { g.puesto = false; g.x = g.z = GUARDADO; } QUIEN = new Map(G.map(g => [g.c.handle, g]));
  for (const q of d.fijos) { const c = fijo(q); if (q[10]) PISO.push([c, q[10]]); } for (const q of d.troncos) tronco(q); FONDO = d.fondos; enElFondo(x, z);
  if (d.carro) { const c = d.carro, b = mundo.createRigidBody(B.kinematicPositionBased().setTranslation(c.x, 0, c.z)); mundo.createCollider(C.cuboid(1.2, 1.5, 2.1).setTranslation(0, 1.5, 0), b); mundo.createCollider(C.cuboid(1.0, .75, 1.3).setTranslation(0, .75, 5), b); CARRO = { ...c, y: 0, b, i: 1, anda: 1 }; }
  COSAS = d.cosas.slice(0, MAXC).map(o => { // cada una con la forma mas simple que le calza. Nacen dormidas: no cuestan nada hasta que alguien las toca
    const b = mundo.createRigidBody(B.dynamic().setTranslation(o.p[0], o.p[1], o.p[2]).setRotation({ x: o.q[0], y: o.q[1], z: o.q[2], w: o.q[3] }).setSleeping(true).setLinearDamping(.25).setAngularDamping(2.2)), [hx, hy, hz] = o.h;
    const c = /cajon|banco|craneo|trigo/.test(o.tipo) ? C.cuboid(hx, hy, hz) : o.tipo === 'tronco' ? C.cylinder(hx, (hy + hz) / 2).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }) : C.cylinder(hy, (hx + hz) / 2);
    mundo.createCollider(c.setTranslation(o.c[0], o.c[1], o.c[2]).setMass((MASA[o.tipo] || 8) * o.e ** 3).setFriction(.75).setRestitution(.12), b); return ponPeso(b, o.tipo, hy * 2); });
  MER = ponMercaderia(RAPIER, mundo, armaPuestos(VENDEN), { piso, F: S.cols.fruta });
  COSAS.forEach((b, i) => escribe(b, i)); tope = 0; FIJOS = d; muda(false); calles(); caminos();
}
// por donde camina la gente (caminos.js): se arma una sola vez, cuando ya llegaron las paredes, las cosas fijas y las calles
let CAM = null, MUROS = null, FIJOS = null, buscadas = 0; const PALOS = []; function caminos() {
  if (CAM || !MUROS || !FIJOS || !TRAMOS) return; const X = TRAMOS.flatMap(t => [t[0], t[2]]), Z = TRAMOS.flatMap(t => [t[1], t[3]]), c = creaCaminos({ x0: Math.min(-130, ...X) - 30, x1: Math.max(130, ...X) + 30, z0: Math.min(-200, ...Z) - 30, z1: Math.max(330, ...Z) + 30 }); c.paredes(...MUROS); if (TAPA) c.paredes(TAPA.pos, TAPA.ix);
  for (const [bx, by, bz, g, hx, hy, hz, ox, oy, oz, que] of [...FIJOS.fijos, ...FONDO.fijos]) { const a = bx + ox * Math.cos(g) + oz * Math.sin(g), b = bz - ox * Math.sin(g) + oz * Math.cos(g), h = piso(a, b); if (!que && by + oy - hy < h + 1.7 && by + oy + hy > h + .25) c.caja(a, b, g, hx, hz); } for (const [a, , b, r] of [...FIJOS.troncos, ...FONDO.troncos, ...PALOS]) c.disco(a, b, r); for (const [a0, a1, b0, b1, h0, h1] of [...CAJAS.siempre, ...CAJAS.dia]) if (h1 > 1) c.caja(ESQUINA[0] - (b0 + b1) / 2, ESQUINA[1] - (a0 + a1) / 2, 0, (b1 - b0) / 2, (a1 - a0) / 2); // las puertas de la pulperia
  c.cierra([[0, -35], [0, 30], ...TRAMOS.map(t => [(t[0] + t[2]) / 2, (t[1] + t[3]) / 2])]); CAM = c; MUROS = FIJOS = null; for (const g of G) despega(g); CALLE?.corta();
}
const libre = (a, b, lejos = 2) => !CAM || !CAM.tapa(a, b) ? [a, b] : CAM.cerca(a, b, lejos), despega = g => { g.hacia = null; g.suelto = false; if (!CAM || !g.pts || g.siempre || g.x > 9e5) return; const p = libre(g.x, g.z, 8); if (p) { [g.x, g.z] = p; ubica(g); } }; // despega: al que quedo adentro de algo lo pone en el lugar libre mas cercano
const tapado = (g, a, b) => CAM.tapa(a, b) || g.jinete && CAM.tapa(a + Math.sin(g.g) * .9, b + Math.cos(g.g) * .9); // al caballo se le mira tambien la cabeza
// a donde va en este momento: derecho al punto que le toca, o a la proxima esquina de la vuelta que hay que dar. Una vez por segundo mira si el camino sigue libre; se busca de a una vuelta por paso
function meta(g, i) {
  const q = g.pts[g.i]; if (!CAM || g.suelto) return q; if (g.hacia !== q) { g.hacia = q; g.via = null; g.k = 0; g.mira = false; if (g.siempre && CAM.tapa(g.x, g.z)) { g.suelto = true; return q; } } // el vecino que esta adentro de la pulperia o de su casa anda como siempre
  if (!g.mira || (n + i * 7) % 60 === 0) { const w = g.via ? g.via[g.k] : q; g.mira = true; if (!CAM.linea(g.x, g.z, w[0], w[1])) { if (buscadas) g.mira = false; else { buscadas = 1; g.via = CAM.ruta(g.x, g.z, q[0], q[1]); g.k = 0; if (!g.via) g.viaja = 999; } } } // sin paso: pega la vuelta, o sigue con el punto que viene
  if (!g.via) return q; if (g.k < g.via.length - 1 && Math.hypot(g.via[g.k][0] - g.x, g.via[g.k][1] - g.z) < (g.jinete ? 1.6 : .55)) g.k++; return g.via[g.k];
}
const PISO = [], ubica = (g, alto) => { const p = { x: g.x, y: g.y = alto ?? piso(g.x, g.z), z: g.z }; g.b.setTranslation(p, true); if (g.b.isKinematic()) g.b.setNextKinematicTranslation(p); };
// los de la calle (calles.js). Uno ve un lugar si cae adelante y no hay una pared en el medio; volando alto, lo que esta a menos de 110 metros
const deCalle = g => g.calle && !g.jinete; let CALLE = null, TRAMOS = null, salta = 0, RIN; fetch(new URL('../mundo/vida/rincones.bin', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && new Float32Array(b)).catch(() => null).then(R => { RIN = R; calles(); }); function calles() {
  if (!TRAMOS || !G.length || CALLE || RIN === undefined) return;
  const prende = (g, si) => { g.si = si; g.c.setEnabled(si); }; CALLE = ponCalles(TRAMOS, G.filter(g => g.calle), { RIN, momento: () => turno, ve, libre, pone: (g, alto) => { g.hacia = null; g.suelto = false; ubica(g, alto); prende(g, true); }, saca: g => prende(g, false), pared: (a, b, dx, dz) => lanza(a, piso(a, b) + 1.3, b, dx, 0, dz, 9), pisa: (a, b) => { const h = piso(a, b) + 1.2; return h - (lanza(a, h, b, 0, -1, 0, 1.5) ?? 1.2); } }); tope = -1;
}
const lanza = (a, b, c, dx, dy, dz, l) => { rayo.origin.x = a; rayo.origin.y = b; rayo.origin.z = c; rayo.dir.x = dx; rayo.dir.y = dy; rayo.dir.z = dz; return mundo.castRay(rayo, l, true, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, tubo)?.timeOfImpact; }; // a cuantos metros pega contra algo fijo
function ve(a, b) {
  const t = m[M.TERCERA] && modo === PIE ? kCam : 0, ox = x + dC[0] * t, oy = ey + OJOS + dC[1] * t, oz = z + dC[2] * t, dx = a - ox, dz = b - oz, d = Math.hypot(dx, dz) || 1; if (modo !== PIE && ey - suelo(x, z) > 15) return d < 110;
  if (-(dx * Math.sin(m[M.YAW]) + dz * Math.cos(m[M.YAW])) / d < .4) return false; return lanza(ox, oy, oz, dx / d, (piso(a, b) + 1.5 - oy) / d, dz / d, d - 1) === undefined;
}
// las carretas (1), los jinetes (2) y los que juegan a la taba (3) los mueve el dibujo (mundo/oeste/habitantes.js): aca son solo cuerpos con los que se choca
const VIAJE = []; function viajan(L) {
  for (let i = 0; i * 5 < L.length; i++) { const [px, py, pz, g, que] = L.subarray(i * 5, i * 5 + 5); let v = VIAJE[i]; if (!que) { if (v?.si) { v.si = false; v.b.setEnabled(false); } continue; }
    if (!v) { const b = mundo.createRigidBody(B.kinematicPositionBased().setTranslation(px, py, pz)); if (que === 1) { mundo.createCollider(C.cuboid(1.2, 1.5, 2.1).setTranslation(0, 1.5, 0), b); mundo.createCollider(C.cuboid(1.0, .75, 1.3).setTranslation(0, .75, 5), b); mundo.createCollider(C.cuboid(1.0, .75, 2.8).setTranslation(0, .75, 9.6), b); } else mundo.createCollider(que === 3 ? C.capsule(.6, .23).setTranslation(0, .83, 0) : C.cuboid(.34, 1.1, .95).setTranslation(0, 1.1, 0), b); v = VIAJE[i] = { b, si: true, x: 1e9, z: 0 }; }
    const p = { x: px, y: py, z: pz }, r = { x: 0, y: Math.sin(g / 2), z: 0, w: Math.cos(g / 2) }; if (!v.si) { v.si = true; v.b.setEnabled(true); } if (Math.hypot(px - v.x, pz - v.z) > 3) { v.b.setTranslation(p, true); v.b.setRotation(r, true); } v.b.setNextKinematicTranslation(p); v.b.setNextKinematicRotation(r); v.x = px; v.z = pz; }
}
// el puerto (mundo/playa/puerto.js) tambien lo mueve el dibujo, y llega por su columna. Cada lugar de la lista es siempre la misma cosa mientras el puerto anda; si cambia, se hace otro cuerpo
const MUELLE = [], dP = { x: 0, y: 0, z: 0 }, dR = { x: 0, y: 0, z: 0, w: 1 }; let muelle = false; const FORMAS = [null, [[1.2, 1.3, 1.6, 0, 1.3, 0], [1.05, .8, 1.3, 0, .8, 3.3]], [[.34, 1.1, .95, 0, 1.1, 0]], null, [[.95, .6, 3.3, 0, .3, 0]]];
function puerto() {
  const C5 = S.cols.puerto; if (!C5[4] && !muelle) return; muelle = false;
  for (let i = 0; i < CHOCAN; i++) { const o = i * 5, que = C5[o + 4]; let v = MUELLE[i]; if (v && v.que !== que) { if (v.si) { v.si = false; v.b.setEnabled(false); } if (que) { mundo.removeRigidBody(v.b); v = MUELLE[i] = null; } } if (!que) continue; muelle = true;
    dP.x = C5[o]; dP.y = C5[o + 1]; dP.z = C5[o + 2]; dR.y = Math.sin(C5[o + 3] / 2); dR.w = Math.cos(C5[o + 3] / 2);
    if (!v) { const b = mundo.createRigidBody(B.kinematicPositionBased().setTranslation(dP.x, dP.y, dP.z)); if (que === 3) mundo.createCollider(C.capsule(.6, .23).setTranslation(0, .83, 0), b); else for (const f of FORMAS[que]) mundo.createCollider(C.cuboid(f[0], f[1], f[2]).setTranslation(f[3], f[4], f[5]), b); v = MUELLE[i] = { b, que, si: true, x: 1e9, z: 0 }; }
    if (!v.si) { v.si = true; v.b.setEnabled(true); } if (Math.abs(dP.x - v.x) + Math.abs(dP.z - v.z) > 3) { v.b.setTranslation(dP, true); v.b.setRotation(dR, true); } v.b.setNextKinematicTranslation(dP); v.b.setNextKinematicRotation(dR); v.x = dP.x; v.z = dP.z; }
}
// los animales que se tienen cerca: donde estan y cuanto ocupan lo dice el dibujo en cada cuadro (mundo/animales/bultos.js). Un cuerpo por lugar de la columna, que se crea la primera vez que hace falta
const BICHO = new Array(MAXB).fill(null), BA = new Float32Array(MAXB * PORB), vB = { x: 0, y: 0, z: 0 }, qB = { x: 0, y: 0, z: 0, w: 1 }; function bichos() {
  const c = S.cols.bichos; for (let k = 0, o = 0; k < MAXB; k++, o += PORB) { let b = BICHO[k]; const hx = c[o + 4], hubo = BA[o + 4]; if (hx === 0) { if (hubo) { b.b.setEnabled(false); BA[o + 4] = 0; } continue; }
    const dx = c[o] - BA[o], dz = c[o + 2] - BA[o + 2], salta = !hubo || dx * dx + dz * dz > 2.25, medida = hx !== hubo || c[o + 5] !== BA[o + 5] || c[o + 6] !== BA[o + 6]; if (!salta && !medida && dx === 0 && dz === 0 && c[o + 1] === BA[o + 1] && c[o + 3] === BA[o + 3]) continue;
    if (!b) { const r = mundo.createRigidBody(B.kinematicPositionBased()); b = BICHO[k] = { b: r, c: mundo.createCollider(C.cuboid(hx, c[o + 5], c[o + 6]), r) }; } else if (medida) { vB.x = hx; vB.y = c[o + 5]; vB.z = c[o + 6]; b.c.setHalfExtents(vB); } if (!hubo) b.b.setEnabled(true);
    vB.x = c[o]; vB.y = c[o + 1]; vB.z = c[o + 2]; qB.y = Math.sin(c[o + 3] / 2); qB.w = Math.cos(c[o + 3] / 2); if (salta) { b.b.setTranslation(vB, true); b.b.setRotation(qB, true); } b.b.setNextKinematicTranslation(vB); b.b.setNextKinematicRotation(qB); for (let i = 0; i < PORB; i++) BA[o + i] = c[o + i]; }
}
// cambia el momento del dia: los vecinos van a donde les toca, unos entran a su casa y el resto sigue desde otro punto de su camino
function muda(lejos) {
  G.forEach((g, i) => {
    g.casa = g.rol ? !sale(g.id, g.rol, turno, g.farol) : false; if (deCalle(g)) return; const v = VECINOS.find(q => q.id === g.id), r = v?.rutina[turno];
    if (r) { g.pts = r.pts || null; [g.x, g.z, g.g] = r.pts ? [...r.pts[0], 0] : r; g.i = 0; g.siempre = true; g.g0 = g.g; } else if (lejos && g.pts && !g.boyero) { const k = Math.random(), i = Math.floor(Math.random() * g.pts.length), a = g.pts[i], b = g.pts[(i + 1) % g.pts.length]; g.x = a[0] + (b[0] - a[0]) * k; g.z = a[1] + (b[1] - a[1]) * k; g.i = (i + 1) % g.pts.length; g.g = Math.atan2(b[0] - a[0], b[1] - a[1]); }
    ubica(g); despega(g);
  }); CALLE?.corta(); MER.presentes(id => sale(id, 'piso', turno)); for (const [c, id] of PISO) c.setEnabled(sale(id, 'piso', turno)); tope = -1;
}
const escribe = (b, i) => { const c = S.cols.cosas, p = b.translation(), q = b.rotation(), k = i * 7; c[k] = p.x; c[k + 1] = p.y; c[k + 2] = p.z; c[k + 3] = q.x; c[k + 4] = q.y; c[k + 5] = q.z; c[k + 6] = q.w; };
const gira = (g, meta, v) => { const d = Math.atan2(Math.sin(meta - g), Math.cos(meta - g)); return [g + clamp(d, -v, v), Math.abs(d)]; };
const choca = (g, a, r) => { rayo.origin.x = g.x; rayo.origin.y = g.y + .4; rayo.origin.z = g.z; rayo.dir.x = Math.sin(a); rayo.dir.y = 0; rayo.dir.z = Math.cos(a); return mundo.castRay(rayo, r, true, undefined, undefined, g.c); }, topa = (g, a, r) => choca(g, a, r)?.timeOfImpact ?? r;
// el que camina guarda distancia: se abre del que tiene a menos de 75 cm, y si lo tiene adelante afloja el paso
function distancia(g) {
  let c = .56, q = null; for (const v of G) { if (v === g || !v.si || v.jinete) continue; const e = (v.x - g.x) ** 2 + (v.z - g.z) ** 2; if (e < c) { c = e; q = v; } } if (!q) return;
  const s = Math.sin(g.g), k = Math.cos(g.g), a = q.x - g.x, b = q.z - g.z; if (g.esq <= 0 || c < .2) g.lado = a * k - b * s > 0 ? -1 : 1; if (g.esq < .3) { g.esq = .3; g.apuro = .25 + (.56 - c); } if (a * s + b * k > .25 && g.freno === 1) g.freno = .7;
}
function gente() {
  buscadas = 0; const quiero = m[M.TOPE]; if (CALLE) { if (salta !== tele) { salta = tele; CALLE.corta(); } const o = modo === ORBITA; CALLE.paso(o ? m[M.TX] : x, o ? m[M.TZ] : z, quiero); }
  if (quiero !== tope) { tope = quiero; G.forEach((g, i) => { const si = deCalle(g) ? g.puesto : (g.siempre || i < tope) && !g.casa; if (g.si !== si) { g.si = si; g.c.setEnabled(si); } }); }
  for (let i = 0; i < G.length; i++) { const g = G[i]; if (!g.si) continue; g.g0 ??= g.pts ? undefined : g.g;
    if (charla?.g === g) { if (!g.jinete && !(g.calle && contraPared(g.hace))) [g.g] = gira(g.g, Math.atan2(x - g.x, z - g.z), H * 3.2); g.viaja = g.ritmo = 0; continue; } // conversa: se para y se da vuelta hacia uno
    if (CALLE?.reza(g)) { g.viaja = g.ritmo = 0; continue; }
    if (g.para > 0) { g.para -= H; g.viaja = g.ritmo = 0; if (g.con) [g.g] = gira(g.g, Math.atan2(g.con.x - g.x, g.con.z - g.z), H * 2); if (g.para <= 0) g.con = null; continue; } // conversa con otro
    if (!g.pts) { if (g.g !== g.g0) [g.g] = gira(g.g, g.g0, H * 2); continue; }
    g.viaja = (g.viaja || 0) + H; const [px, pz] = meta(g, i), dx = px - g.x, dz = pz - g.z; if (Math.hypot(dx, dz) < (g.jinete ? 2 : .8) && !(g.via && g.k < g.via.length - 1) || g.viaja > 150) { if (g.calle && g.puesto) CALLE.sigue(g, g.viaja > 150); else g.i = (g.i + 1) % g.pts.length; g.viaja = 0; continue; }
    const muro = CAM && !g.suelto && CAM.tapa(g.x + Math.sin(g.g) * (g.jinete ? 1.9 : .6), g.z + Math.cos(g.g) * (g.jinete ? 1.9 : .6)); // tiene una pared a un paso: afloja y dobla mas cerrado. Enterarse recien al tocarla lo hacia andar a los tirones, y la ropa no lo podia seguir
    if ((n + i) % 10 === 0) { const l = g.jinete ? 3.2 : 1.5, h0 = choca(g, g.g, l), h = h0 && CAM && !g.jinete && !g.suelto && !h0.collider.parent() && g.z > CAM.z0 ? null : h0, /* de las paredes y de lo que esta fijo se ocupa el mapa de caminos */ a = h?.timeOfImpact ?? l, o = h && QUIEN.get(h.collider.handle), junto = o?.pts && o.ritmo > .6 && Math.cos(o.g - g.g) > .5 && a > l * .4; g.freno = a < (g.jinete ? 1.35 : .42) ? .25 : 1; g.apuro = clamp((l - a) / (l * .7), 0, 1); if (a < l && !junto && !muro) { if (g.esq <= 0) g.lado = topa(g, g.g - .8, l) >= topa(g, g.g + .8, l) - .05 ? -1 : 1; g.esq = .7; }
      if (!g.jinete) distancia(g); } // mira metro y medio adelante, y si hay algo dobla para el lado libre: apenas si esta lejos, y rapido si lo tiene encima. Al que va para el mismo lado lo sigue
    if (charla?.g && !g.jinete) { const a = (x + charla.g.x) / 2 - g.x, b = (z + charla.g.z) / 2 - g.z, s = Math.sin(g.g), c = Math.cos(g.g); if (a * a + b * b < 5 && a * s + b * c > 0) { if (g.esq <= 0) g.lado = a * c - b * s > 0 ? -1 : 1; g.esq = .5; g.apuro = .8; } } // no se cruza entre dos que conversan: los rodea
    if (g.esq > 0) g.esq = muro ? 0 : g.esq - H; const [ng, d] = gira(g.g, g.esq > 0 ? g.g + g.lado * .9 : Math.atan2(dx, dz) + (g.modo === MONA ? Math.sin(n * .016) * .55 + Math.sin(n * .041) * .25 : 0), H * (g.jinete ? .8 : g.esq > 0 ? .45 + 1.55 * g.apuro : muro ? 2.2 : 1.5)); g.g = ng; g.ritmo += ((d > 1 ? .3 : 1) * (g.freno ?? 1) * (muro ? .4 : 1) * (g.roce ?? 1) - g.ritmo) * H * 5; g.roce = 1; const p = g.v * H * g.ritmo; /* frena y arranca de a poco */ let a = g.x + Math.sin(g.g) * p, b = g.z + Math.cos(g.g) * p; if (CAM && !g.suelto && tapado(g, a, b) && !CAM.tapa(g.x, g.z)) { const s = Math.sin(g.g), c = Math.cos(g.g), lx = !tapado(g, a, g.z), lz = !tapado(g, g.x, b), porX = lx && (!lz || Math.abs(s) > Math.abs(c)), v = porX ? s : lz ? c : 0, q = clamp(v * 3, -1, 1) * p; g.roce = Math.max(.5, Math.abs(v)); a = porX ? g.x + q : g.x; b = porX ? g.z : g.z + q; if (tapado(g, a, b)) { a = g.x; b = g.z; } } /* nadie entra en una pared: la va rozando, y afloja de a poco (roce). Si la velocidad cae de golpe, la ropa queda un instante con el paso de antes */ g.x = a; g.z = b; g.y = piso(g.x, g.z); g.b.setNextKinematicTranslation({ x: g.x, y: g.y, z: g.z }); if (g.jinete) g.b.setNextKinematicRotation({ x: 0, y: Math.sin(g.g / 2), z: 0, w: Math.cos(g.g / 2) }); }
}
function carreta() { // dobla despacio; el boyero va al lado de la yunta. Si estas adelante, frena
  const c = CARRO; if (!c) return; const [px, pz] = c.pts[c.i], sn = Math.sin(c.g), cs = Math.cos(c.g), dx = x - c.x, dz = z - c.z, l = dx * cs - dz * sn, a = dx * sn + dz * cs, tapa = modo === PIE && Math.abs(l) < 1.6 && a > 5 && a < 8.6; c.anda += ((tapa ? 0 : 1) - c.anda) * .06; if (c.anda < .02) c.anda = 0;
  if (Math.hypot(px - c.x, pz - c.z) < 3) c.i = (c.i + 1) % c.pts.length; const p = c.v * H * c.anda; [c.g] = gira(c.g, Math.atan2(px - c.x, pz - c.z), H * .16 * c.anda); c.x += Math.sin(c.g) * p; c.z += Math.cos(c.g) * p; c.y = piso(c.x, c.z);
  c.b.setNextKinematicTranslation({ x: c.x, y: c.y, z: c.z }); c.b.setNextKinematicRotation({ x: 0, y: Math.sin(c.g / 2), z: 0, w: Math.cos(c.g / 2) }); S.cols.carro.set([c.x, c.y, c.z, c.g]);
  const h = G[c.h]; if (h) { h.x = c.x + Math.cos(c.g) * 1.75 + Math.sin(c.g) * 5.4; h.z = c.z - Math.sin(c.g) * 1.75 + Math.cos(c.g) * 5.4; h.y = piso(h.x, h.z); h.g = c.g; h.b.setNextKinematicTranslation({ x: h.x, y: h.y, z: h.z }); }
}

// ---------- bucle: pasos fijos de 1/60. Si se atrasa recupera hasta cuatro; con la pestaña oculta descansa ----------
let prox = 0, pasos = 0, tM = 0, tE = 0; const costo = new Float64Array(ETAPAS_FISICA.length), corta = k => { const t = performance.now(); costo[k] += t - tE; tE = t; }; // corta(k): lo que paso desde el corte anterior fue la etapa k
function paso() {
  tE = performance.now(); n++; if (busca) { hallando(); if (abajoEsta()) mundo.step(); } if (abajoEsta()) { bajoTierra(); cuerpoYCamara(); corta(0); pasos++; return; } /* arriba todo queda quieto hasta que uno vuelve */ if (!busca) { patea(); yo(); } cuerpoYCamara(); corta(0); gente(); corta(1); carreta(); bichos(); puerto(); corta(2); mundo.step(); corta(3); ropa.paso(S.cols.vestidos, prox, G); corta(4); for (let i = 0; i < COSAS.length; i++) { const b = COSAS[i]; if (!b.isSleeping()) { if (b.translation().y < -25) b.setTranslation({ x: b.translation().x, y: suelo(b.translation().x, b.translation().z) + 1, z: b.translation().z }, true); escribe(b, i); } }
  MER?.lee(); TIR?.lee(); corta(5); pasos++;
}
function informaEnvio(c, dt) { // sab-polyfill lleva la cuenta de cada canal
  for (const r of S.report()) if (r.to === 'pinta') { if (r.pack) c[T_ENVIO] = r.pack.avg; c[T_ENVIO + 4] = r.sent / dt * 1000; c[T_ENVIO + 5] = r.bytesPerMsg; } else if (r.from === 'main') c[T_ENVIO + 3] = r.latency ? r.latency.avg : 0;
}
function bucle() {
  S.pull(); const t = clock(); if (m[M.VISTO] === 0) prox = t; else {
    let k = 0; while (prox <= t && k < 4) { paso(); prox += H * 1000; k++; } if (k) { tE = performance.now();
      const c = S.cols, g = c.gente; for (let i = 0, j = 0; i < G.length && i < MAXG; i++) { const q = G[i]; g[j++] = q.x; g[j++] = q.y; g[j++] = q.z; g[j++] = q.g; }
      if (CALLE) { const h = c.hace; for (let i = 0, j = 0; i < G.length && i < MAXG; i++, j += 4) { const q = G[i], a = q.jinete ? 0 : q.calle || CALLE.reza(q) ? CALLE.haceAhora(q) : 0; if (a !== q.hizo) { q.hizo = a; q.vez = (q.vez | 0) + 1 & 32767; } h[j] = a; h[j + 1] = q.vez; h[j + 2] = q.con && q.para > 0 ? q.con.n : -1; h[j + 3] = q.con && q.para > 0 ? q.turno : 0; } }
      const hora = prox - H * 1000; c.reloj[0] = Math.floor(hora / 1000); c.reloj[1] = hora % 1000; c.reloj[2] = tele; c.ojo[0] = x + camX; if (PR.que > 7) c.muneco.set(MU.pose); c.muneco[77] = -camX; c.muneco[78] = -camZ; c.ojo[1] = ey + PR.ojo * (m[M.TERCERA] ? .3 : 1) + (abajoEsta() ? sub.ojos : OJOS) + (enPiso ? Math.sin(andado * 4.2) * .018 : 0); c.ojo[2] = z + camZ; c.ojo[3] = ey; c.yo[0] = cara; c.yo[1] = modo === PIE ? va : 0; c.yo[2] = modo === PIE ? brinco : 0; c.yo[3] = kCam; c.proeza[0] = modo === PIE ? PR.que : 0; c.proeza[1] = PR.t; c.proeza[2] = PR.n; corta(6); S.commit('reloj'); }
    if (prox < t - 100) prox = t;
    if (t - tM > 250) { const c = S.cols.sitio; c[0] = x; c[1] = y + OJOS; c[2] = z; c[4] = 0; costo.forEach((v, i) => { v = pasos ? v / pasos : 0; c[T_FISICA + i] = v; c[4] += v; }); costo.fill(0); informaEnvio(c, t - tM); c[5] = pasos / (t - tM) * 1000; c[6] = mundo.bodies.len(); c[7] = COSAS.reduce((a, b) => a + !b.isSleeping(), 0); pasos = 0; tM = t; S.commit('sitio'); } }
  setTimeout(bucle, m[M.VISTO] === 0 ? 200 : Math.max(0, prox - clock()));
}
self.__fisica = { get sub() { return sub; }, get yo() { return { x, y, z, vx, vy, vz, enPiso, modo, tele, cara, que: PR.que, t: PR.t, alto: PR.alto }; }, get mundo() { return mundo; }, get G() { return G; }, get COSAS() { return COSAS; }, get MER() { return MER; }, get TIR() { return TIR; }, get ropa() { return ropa; }, get CARRO() { return CARRO; }, get CALLE() { return CALLE; }, get PR() { return PR; }, ve, salida };
