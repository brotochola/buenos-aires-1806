// La ropa con fisica en el juego, del lado del dibujo. La que calcula es la fisica: src/vestidos.js.
//
// Solo la llevan los cuerpos de cerca, los de la reserva de vida.js: veinte como mucho. Todo se arma durante la carga, y jugando no se crea nada: cuando alguien se acerca, recibe un cuerpo ya cosido.
// Lo que cuesta armar viene hecho en ropa/*.bin (ver ropa_hornear.mjs):
//   las camisas y los chalecos rehechos, que no dejan asomar la piel, y que piel queda abajo
//   las redes de la pollera, el rebozo y el poncho, y en que lugar de la red cae cada punto de la tela fina
//   el rebozo atado de la negra, para las versiones de lejos
//   la faja y las pantorrillas de las mujeres, ya pegadas a la pollera y a la piel: con la pollera suelta se ven
//
// Entre los dos hilos:
//   una sola vez, por el puerto, van los moldes: las redes y la tabla de animaciones de cada modelo. Vuelve en que lugar de la memoria se calcula cada tela
//   en cada cuadro, por la columna `vestidos` (src/datos.js), va quien esta en cada cuerpo, donde y en que momento de que animacion. Lo que se calcula no viaja: se lee ahi mismo (tela_nucleo.js)
// Todo se cuenta desde los pies de cada persona y en su propio tamaño. Asi los numeros son chicos en cualquier lugar del mapa, y la red sirve para altos y bajos.
import * as THREE from '../../src/lib/three.js';
import { A } from '../../src/ajustes.js';
import { VE, MAXV, clamp } from '../../src/datos.js';
import { trae } from './partes.js';
import { redPollera, redManto, tinteFisico } from './tela.js';
import { compila, creaColgado, apunta } from './tela_nucleo.js';
import { graba } from './ropaviva.js';

export const CLIPS = ['Walk_Loop', 'Walk_Formal_Loop', 'Idle_Loop', 'Idle_Talking_Loop', 'Taba_Tira', 'Taba_Mira', 'Taba_Rodilla', 'Taba_Festeja', 'Taba_Lamenta', 'Taba_Junta', 'Baila_Ella', 'Baila_El', 'Candombe_Mece', 'Candombe_Jarra',
  'Habla', 'Oye', 'Espera', 'Fuma', 'Reza', 'Saluda', 'Barre', 'Walk_Lento', 'Walk_Rapido', 'Walk_Mona']; // las que usan los que llevan tela. Con cualquier otra, la ropa va con los huesos: asi van los que se apoyan o se sientan, porque la tela no sabe donde esta la pared
const LEJOS = 1.12; // hasta cuanto mas alla del limite se termina de apagar
export const traeRopa = quienes => Promise.all(quienes.map(async q => [q, await trae(new URL(`ropa/${q}.bin`, import.meta.url))])).then(Object.fromEntries).then(async R => { if (R.mujer) R.mujer.brazos = new Uint16Array(await (await fetch(new URL('ropa/brazos_mujer.bin', import.meta.url))).arrayBuffer()); const E = await trae(new URL('ropa/enojo.bin', import.meta.url)); for (const q of ['mujer', 'negra']) if (R[q]) R[q].enojo = Object.fromEntries(['piel', 'ceja', 'pest'].map(n => [n, ['i', 'p', 'n'].map(k => E[`${q}_${n}_${k}`])])); return R; }); // los antebrazos que tapaba el rebozo (brazos_hornear.py), para la que va sin el
const GESTO = ['piel', 'sinPantorrilla', 'ceja', 'pest']; // las mallas que cambian con la bronca

// ---------- las mallas ----------
const atr = (X, n, ent = false) => new THREE.BufferAttribute(X, n, ent), suelta = (X, tope) => Float32Array.from(X, x => x / 32767 * tope), EJES = ['getX', 'getY', 'getZ', 'getW'];
const cruda = (a, n) => { const R = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) R[i * n + c] = a[EJES[c]](i); return R; };
const PARTES = [['p', 'position', 3], ['n', 'normal', 3], ['uv', 'uv', 2], ['j', 'skinIndex', 4], ['w', 'skinWeight', 4]], HILO = [['lugar', 3], ['aparta', 3], ['mira', 3]];
const quedan = (ix, si) => { const R = []; for (let t = 0; t < ix.length / 3; t++) if (si[t >> 3] >> (t & 7) & 1) R.push(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]); return R; }; // los triangulos que no quedaron tapados: un si o un no por cada uno
// D: lo guardado. Devuelve cada malla que cambia, con el nombre de la que reemplaza en el modelo
function mallas(D, original, decimales) {
  const S = {}, de = (k, x) => x === 'p' ? suelta(D[k + '_p'], D.alto) : x === 'n' ? suelta(D[k + '_n'], 1) : D[`${k}_${x}`];
  const arma = (P, ix) => { const G = new THREE.BufferGeometry(); for (const [x, n, c] of PARTES) G.setAttribute(n, atr(P[x], c, x === 'w')); for (const [n, c] of HILO) if (P[n]) G.setAttribute(n, atr(P[n], c)); G.setIndex(atr(ix, 1)); return decimales(G); };
  const lee = G => Object.fromEntries(PARTES.map(([x, n, c]) => { const R = cruda(G.attributes[n], c); return [x, x === 'j' ? Uint8Array.from(R) : x === 'w' ? Uint8Array.from(R, v => Math.round(v * 255)) : R]; }));
  const suma = (P, ix, k) => { const n = P.p.length / 3, m = D[k + '_p'].length / 3, une = (a, b) => { const R = new a.constructor(a.length + b.length); R.set(a); R.set(b, a.length); return R; }, Q = Object.fromEntries(PARTES.map(([x]) => [x, une(P[x], de(k, x))])); for (const [x, c] of HILO) if (P[x]) Q[x] = une(P[x], new Float32Array(m * c)); return [Q, une(Uint16Array.from(ix), D[k + '_t'].map(i => i + n))]; }; // los puntos de mas no cuelgan de la red: los llevan los huesos
  for (const { n, nueva, tela } of D.mallas) {
    const G = original(n), P = nueva ? Object.fromEntries(PARTES.map(([x]) => [x, de(n, x)])) : lee(G); let ix = nueva ? D[n + '_t'] : G.index.array;
    if (tela) { const { K, L } = Object.values(D.telas).find(t => t.malla === n || t.flecos === n); P.lugar = Float32Array.from(D[n + '_lugar'], (x, i) => x / 65535 * [K, L, 1][i % 3]); P.aparta = suelta(D[n + '_aparta'], 1); P.mira = suelta(D[n + '_mira'], 1); }
    let Q = P; if (n === 'abajo' && D.faja_p) [Q, ix] = suma(P, ix, 'faja'); S[n] = arma(Q, ix);
  }
  { const G = original('piel'), P = lee(G), ix = G.index.array, queda = quedan(ix, D.piel_queda); // la piel que quedo tapada no se dibuja, y la de al lado del escote va unos milimetros mas adentro
    D.piel_hunde_i.forEach((i, j) => { for (let c = 0; c < 3; c++) P.p[i * 3 + c] += D.piel_hunde_d[j * 3 + c] / 32767 * .05 / D.escala; }); S.piel = D.pantorrilla_p ? arma(...suma(P, queda, 'pantorrilla')) : arma(P, Uint16Array.from(queda));
    if (D.pantorrilla_p) { const G = S.sinPantorrilla = new THREE.BufferGeometry(); Object.assign(G.attributes, S.piel.attributes); G.setIndex(atr(Uint16Array.from(queda), 1)); } }
  if (D.enojo) { S.enojo = {}; const corre = {}; // las que venden: la misma cabeza y cuanto se corre cada punto al enojarse (enojo_hornear.py). Cuanto de eso se ve lo dice morphTargetInfluences, de 0 a 1. La que no tiene antebrazos los recupera
    for (const n of GESTO) { const de = S[n] ?? original(n), G = S.enojo[n] = new THREE.BufferGeometry(), k = n === 'sinPantorrilla' ? 'piel' : n; Object.assign(G.attributes, de.attributes); corre[k] ??= (() => { const [I, P, N] = D.enojo[k], m = de.attributes.position.count * 3, p = new Float32Array(m), x = new Float32Array(m); I.forEach((i, j) => { for (let c = 0; c < 3; c++) { p[i * 3 + c] = P[j * 3 + c] / 1e6; x[i * 3 + c] = N[j * 3 + c] / 32767 * 2; } }); return [atr(p, 3), atr(x, 3)]; })();
      G.morphAttributes.position = [corre[k][0]]; G.morphAttributes.normal = [corre[k][1]]; G.morphTargetsRelative = true; const a = de.index.array; if (k !== 'piel' || !D.brazos) { G.setIndex(de.index); continue; } const ix = new a.constructor(a.length + D.brazos.length); ix.set(a); ix.set(D.brazos, a.length); G.setIndex(atr(ix, 1)); } }
  return S;
}

// ---------- el vestuario ----------
export function armaVestuario({ guardada, materiaGente, decimales }) {
  const MOLDES = {}, CUERPOS = [], HECHAS = {}; let turnos = 0, antes = 0;
  // una vez por modelo, antes de copiarlo. mx: su AnimationMixer
  function prepara(q, raiz, mx, animaciones, pesa) { // pesa: le pasa la pollera a los huesos de falda.js
    const D = guardada[q], M = {}; raiz.traverse(o => { if (o.isMesh) M[o.name] = o; }); HECHAS[q] = mallas(D, n => M[n].geometry, decimales); if (pesa) for (const m of D.mallas) if (m.nueva && (m.n === 'abajo' || q === 'mujer' && m.n === 'sim')) { pesa(HECHAS[q][m.n]); decimales(HECHAS[q][m.n]); } const telas = {};
    for (const n of D.lejos ?? []) { const G = M[n].geometry.attributes, k = 'lejos_' + n, de = x => D[`${k}_${x}`], p = suelta(de('p'), D.alto), m = suelta(de('n'), 1), j = de('j'), w = de('w'); de('i').forEach((i, t) => { G.position.setXYZ(i, p[t * 3], p[t * 3 + 1], p[t * 3 + 2]); G.normal.setXYZ(i, m[t * 3], m[t * 3 + 1], m[t * 3 + 2]); G.skinIndex.setXYZW(i, ...j.subarray(t * 4, t * 4 + 4)); G.skinWeight.setXYZW(i, ...Array.from(w.subarray(t * 4, t * 4 + 4), x => x / 255)); }); M[n].geometry.setIndex(quedan(M[n].geometry.index.array, de('queda'))); } // el rebozo atado de la negra, tambien en las versiones de lejos
    for (const [cual, t] of Object.entries(D.telas)) { const de = x => D[`red_${cual}_${x}`], red = compila(cual === 'abajo' ? redPollera(t.K, t.L, de('reposo')) : redManto(t.K, t.L, de('reposo'), { ...t.con, ...Object.fromEntries(['cabeza', 'hueso', 'peso', 'mirada', 'aire', 'techo'].map(x => [x, de(x)])), huesos: t.huesos })); telas[cual] = { red, inversas: de('inversas'), choca: t.choca, opciones: t.opciones, mallas: [t.malla, t.flecos].filter(Boolean), adelanta: t.adelanta }; }
    if (!Object.keys(telas).length) return; const H = Object.values(telas).flatMap(t => [...t.red.huesos, ...t.choca.flatMap(c => [c[0], c[1]])]).flatMap(n => raiz.getObjectByName(n) ? [n] : [n + '_l', n + '_r']);
    MOLDES[q] = { telas, tabla: graba(raiz, mx, CLIPS.map(c => animaciones.find(a => a.name === c)), [...new Set([...H, 'neck_01', 'head'])], 24) }; // 24 por segundo es como vienen: con mas no se gana nada
  }
  // cada cuerpo de la reserva: le cambia las mallas, y si lleva tela le hace sus propios materiales
  function cose(q, cu, grupo) {
    const M = {}; cu.r.traverse(o => { if (!o.isMesh) return; M[o.name] = o; if (HECHAS[q][o.name]) o.geometry = HECHAS[q][o.name]; }); if (!MOLDES[q] || CUERPOS.length >= MAXV) return;
    const lugar = { value: new THREE.Vector4(0, 0, 0, 1) }, fisica = { value: 0 }, R = cu.ropa = { q, cu, s: null, turno: 0, peso: 0, vx: 0, vz: 0, vg: 0, x: 0, z: 0, g: 0, sombra: false, lugar: lugar.value, fisica, telas: [], piel: HECHAS[q].sinPantorrilla ? M.piel : null, cara: HECHAS[q].enojo ? ['ceja', 'pest'].map(n => [M[n], M[n].geometry, HECHAS[q].enojo[n]]) : [], bronca: [0] }; if (R.cara.length) for (const o of [M.piel, M.ceja, M.pest]) o.morphTargetInfluences = R.bronca;
    for (const [cual, t] of Object.entries(MOLDES[q].telas)) {
      const { K, L } = t.red, colgado = creaColgado(t.red), tRed = new THREE.DataTexture(colgado.tabla, K * 3, L, THREE.RGBAFormat, THREE.FloatType), color = new THREE.Color(1, 1, 1), L_ = t.mallas.map(n => M[n]), m = tinteFisico(materiaGente(L_[0].userData.m, cual === 'manto' ? { manto: color } : { tinte: color, pollera: true }), { tRed: { value: tRed }, uRed: { value: new THREE.Vector2(K, L) }, uFisica: fisica, uLugar: lugar }, t.adelanta);
      tRed.needsUpdate = true; for (const o of L_) { o.material = m; o.userData.tiñe = cual === 'manto' ? color : m.color; } const red = sombraDe(t.red, tRed); grupo.add(red); R.telas.push({ cual, colgado, tRed, red, inversas: t.inversas, huesos: t.red.huesos.map(n => cu.r.getObjectByName(n)), tela: null }); }
    CUERPOS.push(R);
  }
  // La sombra de la tela la hace la red, que tiene la misma forma y unos cientos de triangulos. Lee la misma tabla que la tela fina, y el cuerpo la da su doble, sin la ropa (animaEnPlaca, en materia.js)
  const GRILLAS = {}; function sombraDe({ K, L, cerrada }, tRed) {
    const G = GRILLAS[[K, L]] ??= (() => { const g = new THREE.BufferGeometry(), ix = []; for (let l = 0; l + 1 < L; l++) for (let k = 0; k < (cerrada ? K : K - 1); k++) { const a = l * K + k, b = l * K + (k + 1) % K; ix.push(a, a + K, b, b, a + K, b + K); } g.setAttribute('position', atr(new Float32Array(K * L * 3), 3)); g.setIndex(ix); return g; })();
    const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.tRed = { value: tRed }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRed;').replace('#include <begin_vertex>', '{int k=textureSize(tRed,0).x/3;transformed=texelFetch(tRed,ivec2(gl_VertexID%k*3,gl_VertexID/k),0).xyz;}').replace('void main() {', 'void main() {\nvec3 transformed;'); }; m.customProgramCacheKey = () => 'red1';
    const o = new THREE.Mesh(G, m); o.name = 'sombra de la tela'; o.customDepthMaterial = m; o.castShadow = true; o.visible = o.frustumCulled = o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.userData.mueve = 2.2; return o;
  }
  // doble: si es para las sombras. Devuelve si la tela de esta persona ya se hace la suya
  const daSombra = (s, doble) => { const R = s.cu?.ropa; if (!doble || !R) return false; return R.sombra = s.ve && s.d < 18 && R.turno > 0 && R.fisica.value > .5; };
  const enSombra = si => { for (const R of CUERPOS) for (const t of R.telas) t.red.visible = si && !!R.s && R.sombra; };

  // lo que va por el puerto, una sola vez. Y lo que vuelve: donde se calcula cada tela
  const moldes = () => ({ t: 'vestuario', cuerpos: CUERPOS.map(R => R.q), moldes: Object.fromEntries(Object.entries(MOLDES).map(([q, { tabla, telas }]) => [q, { tabla, telas: Object.fromEntries(Object.entries(telas).map(([c, { red, inversas, choca, opciones }]) => [c, { red, inversas, choca, opciones }])) }])) });
  const enchufa = L => L.forEach((d, i) => { for (const t of CUERPOS[i].telas) t.tela = apunta(d[t.cual]); });

  const piernas = (R, si) => { if (R.piel) R.piel.geometry = (R.s?.sinManto ? HECHAS[R.q].enojo : HECHAS[R.q])[si ? 'piel' : 'sinPantorrilla']; }, empieza = (cu, s) => { const R = cu.ropa; if (R) { R.s = s; R.bronca[0] = s.enojo || 0; for (const [o, calma, enojo] of R.cara) o.geometry = s.sinManto ? enojo : calma; piernas(R, false); R.sombra = false; R.turno = R.peso = 0; R.fisica.value = 0; } }, termina = cu => { const R = cu.ropa; if (R) { R.s = null; R.turno = 0; for (const t of R.telas) t.red.matrixWorld.setPosition(0, -1e4, 0); } }; // lejos: los faroles buscan quien tiene sombra por el lugar de cada malla
  // los huesos de una persona, contados desde sus pies y en su tamaño: lo que se movio cada uno desde el reposo
  function huesos(t, p, e) { const M = t.colgado.huesos, I = t.inversas, px = p.x, py = p.y, pz = p.z; for (let k = 0, o = 0; k < t.huesos.length; k++) { const W = t.huesos[k].matrixWorld.elements; for (let c = 0; c < 4; c++, o += 4) { const a = I[o] / e, b = I[o + 1] / e, d = I[o + 2] / e, w = I[o + 3] / e; M[o] = W[0] * a + W[4] * b + W[8] * d + (W[12] - px) * w; M[o + 1] = W[1] * a + W[5] * b + W[9] * d + (W[13] - py) * w; M[o + 2] = W[2] * a + W[6] * b + W[10] * d + (W[14] - pz) * w; } } }
  // un cuadro de alguien que se ve, con los huesos ya puestos. hora: la del paso que se esta dibujando
  function cuelga(s, dt, hora) {
    const R = s.cu.ropa, p = s.caja.position, e = s.caja.scale.x; let hay = R.turno > 0; for (const t of R.telas) { if (!hay || !t.tela) { hay = false; break; } t.tela.id = R.turno; if (Atomics.load(t.tela.yo, 1) !== R.turno) { hay = false; break; } huesos(t, p, e); if (!t.colgado.cuelga(t.tela, hora)) { hay = false; break; } t.tRed.needsUpdate = true; }
    if (hay) for (const t of R.telas) t.red.matrixWorld.makeScale(e, e, e).setPosition(p); R.peso = hay ? Math.min(1, R.peso + dt * 3) : 0; R.fisica.value = R.peso * lejos(s); piernas(R, R.fisica.value > .5); R.lugar.set(p.x, p.y, p.z, e); // entra de a poco, y se apaga igual al alejarse
  }
  const lejos = s => A.ropaFisica ? clamp((LEJOS - s.d / A.ropaFisica) / (LEJOS - 1), 0, 1) : 0;
  // quien esta en cada cuerpo, para la fisica. C: la columna. indice: que numero tiene cada uno en la lista de la fisica, o -1 si lo mueve el dibujo
  function publica(C, hora, T, FPS, clips) {
    const dh = (hora - antes) / 1000; antes = hora; C[VE.S] = Math.floor(hora / 1000); C[VE.MS] = hora % 1000;
    for (let i = 0, o = VE.CAB; i < CUERPOS.length; i++, o += VE.POR) { const R = CUERPOS[i], s = R.s, c = s ? CLIPS.indexOf(s.clip) : -1; if (c < 0 || !lejos(s)) { R.turno = C[o + VE.TURNO] = 0; continue; }
      const p = s.caja.position, g = s.caja.rotation.y, cu = T * FPS * s.vel + s.fase, nuevo = !R.turno; if (nuevo) { R.turno = turnos = turnos % 1e6 + 1; R.peso = 0; }
      if (nuevo || dh <= 0 || dh > .2 || Math.hypot(p.x - R.x, p.z - R.z) > .5) { if (nuevo || dh > 0) R.vx = R.vz = R.vg = 0; } else { R.vx = (p.x - R.x) / dh; R.vz = (p.z - R.z) / dh; R.vg = Math.atan2(Math.sin(g - R.g), Math.cos(g - R.g)) / dh; } R.x = p.x; R.z = p.z; R.g = g;
      const a = s.mz < 1 ? CLIPS.indexOf(s.antes) : -1; C[o + VE.TURNO] = R.turno; C[o + VE.CUAL] = s.extra ? -1 : s.n; C[o + VE.CLIP] = c; C[o + VE.T] = cu % s.k.n / FPS; C[o + VE.ANTES] = a; C[o + VE.T_ANTES] = a < 0 ? 0 : (cu - s.fase + s.faseA) % clips(s.q)[s.antes].n / FPS; C[o + VE.MEZ] = a < 0 ? 1 : s.mz; C[o + VE.VEL] = s.vel * s.ritmo;
      C[o + VE.X] = p.x; C[o + VE.Z] = p.z; C[o + VE.GIRO] = g; C[o + VE.VX] = R.vx; C[o + VE.VZ] = R.vz; C[o + VE.VG] = R.vg; C[o + VE.CAB_GIRA] = s.cab[0]; C[o + VE.CAB_SUBE] = -s.cab[1]; C[o + VE.TALLE] = s.caja.scale.x; }
  }
  return { mallas: q => HECHAS[q], prepara, cose, daSombra, enSombra, moldes, enchufa, empieza, termina, cuelga, publica, CUERPOS };
}
