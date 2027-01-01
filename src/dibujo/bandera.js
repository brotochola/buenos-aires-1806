// La bandera del Fuerte: tela de verdad, con la misma cuenta que la ropa (mundo/vida/tela_nucleo.c). Es una red de 41 x 25 nudos cosida al mastil por un borde.
// Para que lado va y cuanto sopla: como la ropa y el humo, hacia +x y +z, con rafagas. Cuando afloja, cae; cuando arrecia, se estira.
// Un viento parejo la dejaria tiesa: lo que la hace flamear son los remolinos que se sueltan del mastil y corren por la tela hasta la punta. Aca son tres ondas que viajan, cada una a su paso, asi no se repite.
// Dibujo: real decreto del 28 de mayo de 1785, dos listas encarnadas de un cuarto y una amarilla al medio, con el escudo reducido a Castilla y Leon bajo la corona real.
//   creaBandera({ x, y, z, U })   devuelve la malla, con cuadro(dt, cam, sol)
import * as THREE from '../lib/three.js';
import { creaTela, creaColgado, compila } from '../../mundo/vida/tela_nucleo.js';
import { entra } from './recorte.js';

const ANCHO = 5.4, ALTO = 3.4, K = 41, L = 25, N = K * L, PISO = 30; // PISO: la cuenta de la tela no deja bajar de cero, y aca abajo no hay nada
const HACIA = Math.atan2(.6, .8), SOPLA = 5.2, LEJOS = 700; // rumbo del viento, metros por segundo, y hasta donde se la calcula

export function red() {
  const P = (dk, dl) => { const A = []; for (let l = 0; l + dl < L; l++) for (let k = 0; k < K; k++) if (k + dk >= 0 && k + dk < K) A.push([l * K + k, (l + dl) * K + k + dk]); return A; }, du = ANCHO / (K - 1), dv = ALTO / (L - 1), de = f => Float32Array.from({ length: N }, (_, i) => f(i % K, Math.floor(i / K)));
  const reposo = new Float32Array(N * 3); for (let l = 0; l < L; l++) for (let k = 0; k < K; k++) { const i = (l * K + k) * 3, t = l / (L - 1); reposo[i] = k * du + .07 * Math.sin(Math.PI * t); reposo[i + 1] = PISO + ALTO - l * dv; } // el borde del mastil hace panza: lo tira la driza de las dos puntas
  return { K, L, cerrada: false, huesos: ['mastil'], reposo, hueso: new Uint8Array(N * 4), peso: Float32Array.from({ length: N * 4 }, (_, i) => i % 4 ? 0 : 1), cuerpo: new Float32Array(N), fijo: Uint8Array.from({ length: N }, (_, i) => i % K ? 0 : 1), ancla: Int32Array.from({ length: N }, (_, i) => i - i % K), cuelga: de(k => k * du * 1.01 + .01),
    hilos: [{ corto: .97, tope: 1.004, vuelve: .30, pares: P(0, 1) }, { corto: .97, tope: 1.004, vuelve: .30, pares: P(1, 0) }, { corto: .94, tope: 1.05, vuelve: .06, pares: [...P(1, 1), ...P(-1, 1)] }, { corto: .80, tope: 1.01, vuelve: .03, pares: P(0, 2) }, { corto: .80, tope: 1.01, vuelve: .03, pares: P(2, 0) }] };
}

// ruido suave de una sola variable, entre -1 y 1: el viento no va y viene como un pendulo
const azar = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }, suave = t => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return azar(i) * (1 - u) + azar(i + 1) * u; };
// el viento de cada momento: cuanto sopla y para donde. fuerza: 1 es lo de siempre
export function creaViento() {
  let t = 40; const CRECE = Float32Array.from({ length: K }, (_, k) => Math.min(1, .25 + k * ANCHO / (K - 1) / 1.6)) /* hacia la punta */, F = [0, 0, 0], ONDAS = [[2.9, .34, .5], [1.55, .30, -.9], [.82, .20, 1.7]]; // largo de la onda, cuanto empuja, y cuanto se atrasa de arriba a abajo
  return { paso(dt) { t += dt; const v = SOPLA * Math.max(.16, .78 + .42 * suave(t * .13) + .30 * suave(t * .41 + 50) + .12 * suave(t * 1.3 + 90)); ONDAS.forEach(([l], i) => { F[i] += 2 * Math.PI / l * v * .55 * dt; }); return v; }, // a la mitad del viento, mas o menos, viajan los remolinos
    rumbo: () => HACIA + .30 * suave(t * .09 + 20) + .10 * suave(t * .6 + 70), // se hamaca de un lado al otro
    empuja(E, h, v) { E.fill(0); for (let i = 0; i < 3; i++) { const [l, a, d] = ONDAS[i], q = 2 * Math.PI / l * ANCHO / (K - 1), f = d * h - F[i] + 1.4 * suave(t * .5 + i * 9 + h * .6); for (let k = 1; k < K; k++) E[k] += a * v * CRECE[k] * Math.sin(q * k + f); } } }; // E: una fila de la red, a h metros del borde de arriba
}

export function simula(receta = compila(red())) {
  const tela = creaTela(receta, 0, { peso: 9.8, sopla: 9, frena: .25, pasito: 1 / 180 }), aire = creaViento(), S = tela.vel.length / 3, dv = ALTO / (L - 1), E = new Float32Array(K), M = tela.huesos; let ang = null, debe = 0, hora = 0;
  const gira = a => { const c = Math.cos(a), s = Math.sin(a); M.set([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]); };
  function paso(dt) { const v = aire.paso(dt), va = aire.rumbo(); ang ??= va; ang += (va - ang) * Math.min(1, dt * 2.5); gira(ang); const V = tela.opciones.viento, wx = Math.cos(va), wz = Math.sin(va); V[0] = wx * v; V[1] = v * .05; V[2] = wz * v;
    const n = tela.normal, vel = tela.vel; for (let l = 0, i = 0; l < L; l++) { aire.empuja(E, l * dv, v); for (let k = 0; k < K; k++, i++) { const nx = n[i], ny = n[S + i], nz = n[2 * S + i], f = (-wz * nx + wx * nz) * E[k] * 9 * dt; vel[i] += nx * f; vel[S + i] += ny * f; vel[2 * S + i] += nz * f; } } // de costado, y solo lo que le da de frente a la tela
    hora += dt * 1000; tela.paso(M, tela.capsulas, dt, hora); }
  return { tela, receta, M, get hora() { return hora; }, avanza(dt) { debe = Math.min(.1, debe + dt); while (debe >= 1 / 60) { debe -= 1 / 60; paso(1 / 60); } return hora - 1000 / 60 + debe * 1000; } }; // siempre de a un sesentavo: flamea igual en cualquier pantalla. Devuelve la hora que hay que mostrar, entre los dos ultimos
}

// ---------- el dibujo ----------
const PX = 190, W = Math.round(ANCHO * PX), H = Math.round(ALTO * PX);
export function dibuja() {
  const c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647, ROJO = '#9a1d18', ORO = '#d6a024';
  x.fillStyle = ROJO; x.fillRect(0, 0, W, H); x.fillStyle = ORO; x.fillRect(0, H / 4, W, H / 2);
  escudo(x, W * .36, H / 2, H * .40);
  // los paños van cosidos: dos por lista roja y cuatro en la amarilla, con su costura y el doblez que hace sombra
  for (let i = 1; i < 8; i++) { const y = H / 8 * i, u = i === 2 || i === 6; x.fillStyle = `rgba(30,8,0,${u ? .30 : .13})`; x.fillRect(0, y - 2, W, 4); x.fillStyle = `rgba(255,235,190,${u ? .22 : .10})`; x.fillRect(0, y + 2, W, 1.5); }
  x.fillStyle = '#b9ab8c'; x.fillRect(0, 0, 13, H); x.fillStyle = 'rgba(40,20,5,.45)'; x.fillRect(13, 0, 2, H); // la vaina de lona, del lado del mastil
  x.fillStyle = 'rgba(40,10,0,.22)'; x.fillRect(W - 16, 0, 2, H); x.fillRect(0, 9, W, 1.5); x.fillRect(0, H - 11, W, 1.5); // los dobladillos
  const D = x.getImageData(0, 0, W, H), d = D.data, n1 = Array.from({ length: 40 }, az), r1 = t => { const i = Math.floor(t), f = t - i; return n1[(i % 40 + 40) % 40] * (1 - f) + n1[(i + 1) % 40] * f; };
  const BORDE = Float32Array.from({ length: H }, (_, j) => W - 2 - 16 * r1(j * .021 + 5) ** 3 - 7 * r1(j * .11) ** 2 - (az() < .5 ? 4 * az() : 0) - 34 * Math.max(0, 1 - (H - j) / 70) * (.4 + .6 * r1(j * .07 + 3)) - 12 * Math.max(0, 1 - j / 40)); // las hilachas son desparejas, y la esquina de abajo, que es la que mas golpea, se fue comiendo
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) { // el hilo, lo que destiño el sol y lo que mancho la lluvia. Hacia la punta esta mas gastada, y el borde, deshilachado
    const u = k / W, hilo = 1 + ((k & 1) ? .035 : -.035) + ((j & 1) ? .03 : -.03) + (az() - .5) * .07, mancha = .93 + .14 * r1(u * 7 + r1(j / H * 5) * 2), gasta = .17 + .20 * u; const g = (d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15); for (let e = 0; e < 3; e++) d[i + e] = Math.max(0, Math.min(255, (d[i + e] + (g * 1.12 + 14 - d[i + e]) * gasta) * hilo * mancha));
    if (k > BORDE[j]) d[i + 3] = 0; }
  x.putImageData(D, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Castilla y Leon, bajo la corona. a: alto del escudo sin la corona
function escudo(x, cx, cy, a) {
  const b = a * .80, y0 = cy - a * .34, T = (f, s, g) => { x.beginPath(); g(); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.stroke(); } }, NEGRO = '#2a1408', ORO = '#d9a833'; x.save(); x.lineJoin = x.lineCap = 'round';
  const forma = m => { x.moveTo(cx - b / 2 + m, y0 + m); x.lineTo(cx + b / 2 - m, y0 + m); x.lineTo(cx + b / 2 - m, y0 + a * .62); x.quadraticCurveTo(cx + b / 2 - m, y0 + a * .92 - m, cx, y0 + a - m); x.quadraticCurveTo(cx - b / 2 + m, y0 + a * .92 - m, cx - b / 2 + m, y0 + a * .62); x.closePath(); };
  T(NEGRO, 0, () => forma(-5)); T('#e0b44a', 0, () => forma(-3)); x.save(); x.beginPath(); forma(1); x.clip(); x.fillStyle = '#8d1813'; x.fillRect(cx - b, y0, b, a * 1.1); x.fillStyle = '#d8d2c2'; x.fillRect(cx, y0, b, a * 1.1); x.restore(); x.lineWidth = 2; T(0, NEGRO, () => { x.moveTo(cx, y0); x.lineTo(cx, y0 + a); });
  { // el castillo de oro: tres torres con almenas, puerta y ventanas azules
    const u = a / 30, ex = cx - b * .255, ey = y0 + a * .70, caja = (l, t, w, h) => { x.rect(ex + l * u, ey - t * u, w * u, h * u); }, torre = (l, w, t, h) => { caja(l, t, w, h); for (const q of [0, .4, .8]) caja(l - .3 + q * w, t + 1.3, w * .2 + .6, 1.4); }; x.lineWidth = 1.6;
    T(ORO, NEGRO, () => { caja(-4.6, 7, 9.2, 7); }); T(ORO, NEGRO, () => torre(-4.8, 2.7, 10.5, 4)); T(ORO, NEGRO, () => torre(2.1, 2.7, 10.5, 4)); T(ORO, NEGRO, () => torre(-1.7, 3.4, 13.6, 7)); T('#2b4a6e', NEGRO, () => { x.arc(ex, ey - 2.6 * u, 1.25 * u, Math.PI, 0); x.lineTo(ex + 1.25 * u, ey); x.lineTo(ex - 1.25 * u, ey); x.closePath(); }); x.fillStyle = '#2b4a6e'; for (const [l, t] of [[-3.9, 9.3], [3, 9.3], [-.45, 11.6]]) x.fillRect(ex + l * u, ey - t * u, .9 * u, 1.5 * u); x.lineWidth = 1; x.strokeStyle = 'rgba(42,20,8,.6)'; x.beginPath(); for (const t of [5.2, 3.5, 1.7]) { x.moveTo(ex - 4.6 * u, ey - t * u); x.lineTo(ex - 1.5 * u, ey - t * u); x.moveTo(ex + 1.5 * u, ey - t * u); x.lineTo(ex + 4.6 * u, ey - t * u); } x.stroke(); }
  { // el leon, parado en las patas de atras, con las garras adelante y mirando al mastil. Cada pieza es una mancha cerrada de bordes curvos; van primero todas en oscuro, apenas mas gordas, y encima el color
    const u = a / 30, ex = cx + b * .245, ey = y0 + a * .775, p = ([X, Y]) => [ex + X * u, ey - Y * u], suave = P => { const n = P.length, m = (i, j) => [(P[i][0] + P[j][0]) / 2, (P[i][1] + P[j][1]) / 2]; x.beginPath(); x.moveTo(...p(m(n - 1, 0))); for (let i = 0; i < n; i++) x.quadraticCurveTo(...p(P[i]), ...p(m(i, (i + 1) % n))); x.closePath(); }, garra = (X, Y, g) => [-.5, 0, .5].map(q => { const c = Math.cos(g + q), s = Math.sin(g + q); return [[X - s * .32, Y + c * .32], [X + c * .75, Y + s * .75], [X + c * 1.25, Y + s * 1.25], [X + s * .32, Y - c * .32]]; });
    const PIEZAS = [
      [[3.1, 4.2], [4.6, 3.6], [5.4, 5.2], [4.6, 7.2], [3.7, 8.6], [3.9, 10.2], [5.0, 11.2], [5.2, 12.2], [4.2, 11.9], [3.0, 10.4], [2.9, 8.4], [3.9, 6.6], [4.5, 5.2], [4.0, 4.6], [3.0, 5.2]], [[4.6, 11.4], [5.6, 11.6], [6.0, 13.2], [5.0, 14.2], [4.9, 13.0], [4.0, 13.2], [4.2, 12.0]], // la cola y su mechon
      [[.2, 4.2], [1.6, 3.6], [3.2, 4.0], [3.5, 5.6], [2.4, 7.4], [1.4, 9.2], [.6, 11.6], [-1.6, 12.2], [-2.6, 10.6], [-2.3, 8.8], [-.6, 7.2], [.1, 5.8]], // el cuerpo: pecho ancho, cintura fina y ancas
      [[1.9, 5.6], [3.5, 5.0], [3.6, 3.6], [2.8, 2.5], [3.0, 1.2], [2.2, .3], [.6, .1], [.5, .7], [1.7, 1.1], [1.8, 2.3], [1.2, 3.4]], [[1.6, 5.4], [.6, 3.4], [-.9, 3.2], [-2.2, 2.3], [-3.5, 2.3], [-3.6, 1.6], [-2.2, 1.4], [-.5, 2.0], [1.4, 2.4], [2.6, 4.2]], // las patas
      [[-1.0, 10.9], [-2.6, 10.8], [-3.9, 11.6], [-4.9, 11.6], [-4.9, 10.8], [-3.7, 10.4], [-2.4, 9.5], [-1.0, 9.4]], [[-.9, 9.6], [-2.4, 8.9], [-3.6, 8.4], [-4.8, 8.7], [-5.0, 7.9], [-3.6, 7.4], [-1.8, 7.7], [-.5, 8.3]], // los brazos
      [[-1.9, 15.4], [-.7, 15.9], [-.2, 15.0], [.9, 14.9], [.7, 13.9], [1.5, 13.1], [.8, 12.4], [1.2, 11.2], [.2, 10.9], [-.2, 9.8], [-1.1, 10.3], [-2.1, 9.9], [-2.3, 11.2], [-3.0, 12.2], [-2.6, 14.0]], // la melena
      [[-1.2, 14.9], [-2.4, 15.1], [-3.1, 14.4], [-4.3, 14.1], [-4.4, 13.3], [-3.2, 13.1], [-4.0, 12.4], [-3.6, 11.9], [-2.3, 12.2], [-1.1, 13.0]], // la cabeza, con la boca abierta
      ...garra(-5.0, 11.2, 2.9), ...garra(-5.0, 8.3, 3.1), ...garra(-3.6, 1.9, 3.2), ...garra(.4, .4, 3.3)];
    x.lineWidth = .62 * u; x.strokeStyle = NEGRO; for (const P of PIEZAS) { suave(P); x.stroke(); } x.fillStyle = '#6b2039'; for (const P of PIEZAS) { suave(P); x.fill(); }
    x.strokeStyle = 'rgba(30,6,14,.55)'; x.lineWidth = .22 * u; x.beginPath(); for (const [A, B, C] of [[[-.4, 14.6], [.1, 13.6], [-.2, 12.7]], [[.2, 13], [.4, 12.1], [-.3, 11.4]], [[-1.2, 12.2], [-1, 11.4], [-1.6, 10.8]], [[2.6, 6.4], [2.0, 5.2], [1.1, 4.4]], [[-1.2, 9], [-.2, 8.2], [.8, 8.6]]]) { x.moveTo(...p(A)); x.quadraticCurveTo(...p(B), ...p(C)); } x.stroke();
    x.strokeStyle = '#a8281c'; x.lineWidth = .36 * u; x.beginPath(); x.moveTo(...p([-3.0, 12.7])); x.quadraticCurveTo(...p([-4.0, 12.9]), ...p([-4.8, 12.5])); x.stroke(); x.fillStyle = '#e8dcc0'; x.beginPath(); x.arc(...p([-2.7, 14.1]), .26 * u, 0, 7); x.fill();
    x.fillStyle = ORO; x.strokeStyle = NEGRO; x.lineWidth = .2 * u; x.beginPath(); for (const [i, q] of [[-3.0, 15.0], [-3.4, 16.8], [-2.5, 15.9], [-1.9, 17.3], [-1.3, 16.0], [-.3, 16.9], [-.6, 15.2]].entries()) x[i ? 'lineTo' : 'moveTo'](...p(q)); x.closePath(); x.fill(); x.stroke(); }
  { // la corona real: aro con piedras, cinco florones, los arcos con perlas, y el mundo con su cruz
    const u = a / 30, ey = y0 - 2.2 * u, p = (X, Y) => [cx + X * u, ey - Y * u]; x.lineWidth = .3 * u; T('#8d1813', NEGRO, () => { x.moveTo(...p(-8.2, 2)); x.quadraticCurveTo(...p(-10.5, 8.4), ...p(0, 9.6)); x.quadraticCurveTo(...p(10.5, 8.4), ...p(8.2, 2)); x.closePath(); });
    for (const q of [-9.4, -4.9, 0, 4.9, 9.4]) { x.lineWidth = 1.25 * u; x.strokeStyle = NEGRO; const arco = () => { x.beginPath(); x.moveTo(...p(q * .84, 2)); x.quadraticCurveTo(...p(q * 1.12, 8), ...p(0, 9.8)); x.stroke(); }; arco(); x.lineWidth = .8 * u; x.strokeStyle = ORO; arco(); }
    x.lineWidth = .34 * u; T(ORO, NEGRO, () => x.rect(cx - 8.6 * u, ey - 2.4 * u, 17.2 * u, 2.8 * u)); for (const [i, q] of [-7, -3.5, 0, 3.5, 7].entries()) { T(i % 2 ? '#8d1813' : '#2b4a6e', 0, () => x.arc(...p(q, 1), .6 * u, 0, 7)); T(ORO, NEGRO, () => { x.moveTo(...p(q - 1, 2.4)); x.lineTo(...p(q - 1.3, 4.1)); x.lineTo(...p(q, 5.1)); x.lineTo(...p(q + 1.3, 4.1)); x.lineTo(...p(q + 1, 2.4)); x.closePath(); }); }
    T(ORO, NEGRO, () => x.arc(...p(0, 10.9), 1.25 * u, 0, 7)); x.lineWidth = 1.1 * u; x.strokeStyle = NEGRO; for (const [w, k] of [[1.3, NEGRO], [.65, ORO]]) { x.lineWidth = w * u; x.strokeStyle = k; x.beginPath(); x.moveTo(...p(0, 12)); x.lineTo(...p(0, 14.6)); x.moveTo(...p(-1.1, 13.4)); x.lineTo(...p(1.1, 13.4)); x.stroke(); } }
  x.restore();
}

// ---------- en la escena ----------
export function creaBandera({ x, y, z, U }) {
  const sim = simula(), ve = creaColgado(sim.receta), T = new Float32Array(N * 12), B = new THREE.InterleavedBuffer(T, 12), g = new THREE.BufferGeometry(), uv = new Float32Array(N * 2), I = []; B.setUsage(THREE.DynamicDrawUsage);
  for (let l = 0; l < L; l++) for (let k = 0; k < K; k++) { const i = l * K + k; uv[i * 2] = k / (K - 1); uv[i * 2 + 1] = 1 - l / (L - 1); if (l && k) I.push(i - K - 1, i - 1, i, i - K - 1, i, i - K); }
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(B, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(B, 3, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, PISO + ALTO / 2, 0), ANCHO + 1);
  const luz = { value: new THREE.Vector3() }, m = new THREE.MeshStandardMaterial({ map: dibuja(), side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, roughness: .92, alphaTest: .5 });
  // del lado que no le da el sol, la tela se ve encendida: lo deja pasar
  m.onBeforeCompile = s => { s.uniforms.sol = U.sol; s.uniforms.pasa = luz; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 sol,pasa;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{float d=-dot(inverseTransformDirection(normal,viewMatrix),sol);reflectedLight.directDiffuse+=diffuseColor.rgb*(.25+.75*diffuseColor.rgb)*pasa*max(d,0.);}'); }; m.customProgramCacheKey = () => 'bandera';
  const o = new THREE.Mesh(g, m); o.name = 'bandera'; o.castShadow = o.receiveShadow = true; o.position.set(x, y - ALTO / 2 - PISO, z); o.userData.mueve = ANCHO + 1; // mueve: su sombra se hace en cada cuadro
  const pone = hora => { ve.huesos.set(sim.M); ve.cuelga(sim.tela, hora); T.set(ve.tabla); B.needsUpdate = true; }; for (let i = 0; i < 240; i++) sim.avanza(1 / 60); pone(sim.hora);
  let quieta = false; o.cuadro = (dt, cam, sol) => { const d = Math.hypot(cam.position.x - x, cam.position.z - z); o.castShadow = d < 260; luz.value.set(sol.color.r, sol.color.g, sol.color.b).multiplyScalar(sol.intensity * .5 / Math.PI); quieta = d > LEJOS || d > 60 && !entra(x, y, z, ANCHO + 1); if (!quieta) pone(sim.avanza(dt)); }; // de cerca se la mueve aunque no se vea: se ve la sombra
  return o;
}
