// Posturas que no traen los clips: sentado, acodado, con la guitarra. Se arman al cargar, sin Blender: a cada cuadro de Idle_Loop
// (que aporta la respiracion y el peso del cuerpo) se le pone la cadera, las piernas y los brazos donde van, con cinematica inversa.
// Todo se mide en ejes de la persona: x = su izquierda, y = arriba, z = adelante, en metros. El cero es el piso (o el pie del asiento).
import * as THREE from '../../src/lib/three.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z); const a = V(), b = V(), c = V(), d = V(), q = new THREE.Quaternion(), p = new THREE.Quaternion(), w = new THREE.Quaternion(), m = new THREE.Matrix4();
export const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1); const TAU = Math.PI * 2, DEDOS = ['index', 'middle', 'ring', 'pinky'];
export const suave = t => t * t * (3 - 2 * t), pulso = (t, a, b, c, d) => t < a || t > d ? 0 : t < b ? suave((t - a) / (b - a)) : t <= c ? 1 : suave((d - t) / (d - c)); // sube de a a b, se queda y baja de c a d

// una curva suave que pasa por [[t, valor], ...]
export function curva(t, K) { let i = 1; while (i < K.length - 1 && t > K[i][0]) i++; const g = (a, b) => K[a] && K[b] ? (K[b][1] - K[a][1]) / (K[b][0] - K[a][0]) : 0, [x0, y0] = K[i - 1], [x1, y1] = K[i], h = x1 - x0, u = Math.min(1, Math.max(0, (t - x0) / h)), m0 = i > 1 ? g(i - 2, i) * h : 0, m1 = i < K.length - 1 ? g(i - 1, i + 1) * h : 0, v = u * u; return (2 * u * v - 3 * v + 1) * y0 + (u * v - 2 * v + u) * m0 + (3 * v - 2 * u * v) * y1 + (u * v - v) * m1; }

// ---------- la guitarra: medidas de la de Josef Pagés, Cádiz, 1798 (Victoria & Albert). Ejes: x del fondo a la cabeza, y hacia la primera orden, z afuera de la tapa ----------
export const GUITARRA = { largo: .98, caja: .45, fondo: .075, puente: .085, tiro: .645, boca: .30, m: new THREE.Matrix4() };
{ const x = V(.905, .37, .13).normalize(), z = V(-.10, -.02, 1); z.addScaledVector(x, -z.dot(x)).normalize(); const y = z.clone().cross(x); GUITARRA.m.makeBasis(x, y, z).setPosition(-.275, .635, .245); }
const enG = (x, y, z) => V(x, y, z).applyMatrix4(GUITARRA.m), dirG = (x, y, z) => V(x, y, z).transformDirection(GUITARRA.m);

// ---------- herramientas ----------
export function esqueleto(raiz) {
  const H = {}; raiz.traverse(o => { if (o.isBone) H[o.name] = o; });
  const pos = (h, o) => o.setFromMatrixPosition(H[h].matrixWorld), rota = (h, g) => { const o = H[h]; o.parent.getWorldQuaternion(q); o.getWorldQuaternion(p); o.quaternion.copy(q.invert().multiply(g).multiply(p)); o.updateMatrixWorld(true); }; // gira un hueso en ejes de la persona
  const gira = (h, eje, g) => rota(h, w.setFromAxisAngle(eje, g)), apunta = (h, hijo, dir) => { pos(h, a); pos(hijo, b); rota(h, w.setFromUnitVectors(b.sub(a).normalize(), c.copy(dir).normalize())); };
  // dos huesos hasta un punto; hacia = para donde sale el codo o la rodilla
  function alcanza(h1, h2, h3, meta, hacia) {
    const A = pos(h1, V()), B = pos(h2, V()), C = pos(h3, V()), l1 = A.distanceTo(B), l2 = B.distanceTo(C), D = V().copy(meta).sub(A), l = Math.min(D.length(), (l1 + l2) * .998); D.normalize(); const x = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), P = V().copy(hacia).addScaledVector(D, -D.dot(hacia)).normalize(), R = A.clone().addScaledVector(D, x).addScaledVector(P, h);
    apunta(h1, h2, d.copy(R).sub(A)); pos(h2, B); apunta(h2, h3, V().copy(A).addScaledVector(D, l).sub(B)); }
  // la mano: hacia donde van los dedos y para donde mira la palma. La mitad del giro la hace el antebrazo, como en un brazo de verdad
  const base = (f, n, o) => { const y = V().copy(f).normalize(), z = V().copy(n).addScaledVector(y, -y.dot(n)).normalize(); return o.makeBasis(V().crossVectors(y, z), y, z); };
  const palma = l => { const i = pos('index_01' + l, V()), k = pos('pinky_01' + l, V()), f = pos('middle_01' + l, V()).sub(pos('hand' + l, V())); return [f, V().crossVectors(i.sub(k), f).multiplyScalar(l === '_l' ? -1 : 1)]; };
  function mano(l, dedos, hacia) {
    const vuelta = () => { const [f, n] = palma(l), A = base(f, n, new THREE.Matrix4()), B = base(dedos, hacia, new THREE.Matrix4()); return new THREE.Quaternion().setFromRotationMatrix(B.multiply(A.invert())); };
    const g = vuelta(), e = pos('hand' + l, V()).sub(pos('lowerarm' + l, V())).normalize(), t = 2 * Math.atan2(g.x * e.x + g.y * e.y + g.z * e.z, g.w), tw = Math.atan2(Math.sin(t), Math.cos(t)); gira('lowerarm' + l, e, tw * .55); rota('hand' + l, vuelta()); }
  function dedos(l, cierra, pulgar = 0) { // cierra: un numero, o uno por dedo; en radianes por falange
    DEDOS.forEach((n, i) => { const k = Array.isArray(cierra) ? cierra[i] : cierra; for (const f of ['_01', '_02', '_03']) { const [fi, no] = palma(l); gira(n + f + l, V().crossVectors(fi, no).normalize(), k * (f === '_03' ? .7 : 1)); } });
    if (pulgar) for (const f of ['_02', '_03']) { const [fi, no] = palma(l); gira('thumb' + f + l, V().crossVectors(fi, no).normalize(), pulgar); } }
  return { H, pos, gira, apunta, alcanza, mano, dedos, cadera(x, y, z) { const h = H.pelvis; h.position.copy(h.parent.worldToLocal(a.set(x, y, z))); h.updateMatrixWorld(true); } };
}
const BRAZO = l => ['upperarm' + l, 'lowerarm' + l, 'hand' + l], lado = l => l === '_l' ? 1 : -1;
// sentado: asiento a la altura h. pies: [x, z] de cada tobillo; agacha: cuanto se inclina el tronco hacia adelante
export function sienta(E, h, { pies = [[.15, .36], [-.15, .40]], agacha = .12, echa = -.02, talon = [0, 0] } = {}) {
  E.cadera(0, h + .105, echa); E.gira('pelvis', X, -.10); [['spine_01', .5], ['spine_02', .3], ['spine_03', .2]].forEach(([n, k]) => E.gira(n, X, (agacha + .10) * k));
  ['_l', '_r'].forEach((l, i) => { const [x, z] = pies[i]; E.alcanza('thigh' + l, 'calf' + l, 'foot' + l, V(x, .085 + talon[i], z), V(lado(l) * .10, .55, 1)); const g = x * .9; E.apunta('foot' + l, 'ball' + l, V(Math.sin(g), -.42 - talon[i] * 3, Math.cos(g))); });
}
export const cabeza = (E, abajo, costado = 0, ladea = 0) => { for (const h of ['neck_01', 'head']) { E.gira(h, X, abajo / 2); E.gira(h, Y, costado / 2); E.gira(h, Z, ladea / 2); } };
export const brazo = (E, l, donde, codo, dedos, palma, cierra = .25, pulgar = 0) => { E.alcanza(...BRAZO(l), donde, codo); E.mano(l, dedos, palma); E.dedos(l, cierra, pulgar); };

// ---------- los que hay. Cada uno: segundos que dura la vuelta y que hace en el momento t (0 a 1) ----------
export const POSTURAS = {
  // sin cantar: puntea lento, como los yaravies que oyo Vidal. La derecha va por ordenes; la izquierda cambia de posicion cuatro veces
  Payador: [8, (E, t) => {
    sienta(E, .465, { pies: [[.17, .30], [-.13, .46]], agacha: .17 }); cabeza(E, .20 + .05 * Math.sin(t * TAU), .20 + .10 * Math.sin(t * TAU + 1), -.10);
    const k = t * 4 % 1, n = Math.floor(t * 4), tr = [0, .045, .02, .07], x0 = tr[n], x1 = tr[(n + 1) % 4], tra = .60 + x0 + (x1 - x0) * suave(Math.max(0, (k - .86) / .14)), afloja = pulso(k, .82, .88, .94, 1);
    brazo(E, '_l', enG(tra - .01, -.075, -.045 - afloja * .008), V(.5, -1, .1), dirG(.12, .62, .75), dirG(.05, .80, -.60), [.62 - afloja * .2, .70 - afloja * .2, .66 - afloja * .2, .55], .15);
    const u = t * 16 % 1, g = Math.floor(t * 16) % 4, toca = pulso(u, 0, .12, .16, .5), rasga = g === 3 ? Math.sin(Math.min(1, u * 2) * Math.PI) : 0;
    brazo(E, '_r', enG(.215, .085 - rasga * .035, .062), V(-1, .05, -.25), dirG(.42, -.86, -.10), dirG(.12, -.05, -1), [0, 1, 2, 3].map(i => .36 + (g === i ? toca * .22 : 0)), .1 + (g === 0 ? toca * .2 : 0));
  }],
  // las tres cartas en la izquierda, contra el pecho; la derecha apoyada en la mesa. Cada tanto tira una
  Naipes: [10, (E, t) => {
    const tira = pulso(t, .55, .63, .67, .78), busca = pulso(t, .44, .50, .53, .60), mira = pulso(t, .10, .14, .26, .32); sienta(E, .45, { pies: [[.16, .25], [-.17, .22]], agacha: .17 + tira * .10 }); cabeza(E, .14 - mira * .12 + tira * .08, .12 + mira * .28);
    brazo(E, '_l', V(.13, .845, .265), V(.7, -1, -.1), V(-.50, .62, .42), V(-.25, .42, -.87), [.50, .55, .60, .65], .35);
    const D = V(-.17, .815, .30).lerp(V(.01, .93, .315), busca).lerp(V(-.04, .835, .475), tira); brazo(E, '_r', D, V(-.8, -.8, -.2), V(.35, -.12, 1).lerp(V(.85, .25, .4), busca * (1 - tira)), V(.10, -1, -.1).lerp(V(.3, -.3, -.9), busca * (1 - tira)), .22 + .22 * busca);
  }],
  // acodado de costado: el mostrador le queda a la izquierda (su canto, en x = .20 y 1.065 de alto)
  Acodado: [9, (E, t) => {
    const bebe = pulso(t, .50, .60, .68, .80); E.cadera(-.05, .915, 0); E.gira('pelvis', Z, -.07); [['spine_01', .5], ['spine_02', .3], ['spine_03', .2]].forEach(([n, k]) => { E.gira(n, Z, -.20 * k); E.gira(n, X, .08 * k); E.gira(n, Y, .12 * k); });
    E.alcanza('thigh_l', 'calf_l', 'foot_l', V(.10, .085, -.06), V(.1, 0, 1)); E.alcanza('thigh_r', 'calf_r', 'foot_r', V(-.17, .085, .17), V(-.2, 0, 1)); E.apunta('foot_l', 'ball_l', V(.25, -.42, 1)); E.apunta('foot_r', 'ball_r', V(-.35, -.42, 1));
    cabeza(E, .04 - bebe * .12, -.10 + .22 * Math.sin(t * TAU), .10); brazo(E, '_l', V(.36, 1.115, .27), V(.55, -.6, -.6), V(-.35, -.10, 1), V(-.1, -1, 0), .28);
    brazo(E, '_r', V(-.24, 1.03, .27).lerp(V(-.02, 1.43, .245), bebe), V(-.8, -.9, -.1), V(.75, .10, .55).lerp(V(.72, .45, .2), bebe), V(.55, -.05, -.75), [.62, .66, .70, .74], .4);
  }],
  // el pulpero: las dos manos en la tapa del mostrador (1.065 de alto, canto en z = .20) y un ojo en cada mesa
  Pulpero: [12, (E, t) => {
    const r = pulso(t, .15, .22, .42, .50) - pulso(t, .60, .67, .84, .92); E.cadera(r * .02, .925, -.07); [['spine_01', .5], ['spine_02', .3], ['spine_03', .2]].forEach(([n, k]) => { E.gira(n, X, .20 * k); E.gira(n, Y, r * .16 * k); });
    E.alcanza('thigh_l', 'calf_l', 'foot_l', V(.13, .085, .03), V(.1, 0, 1)); E.alcanza('thigh_r', 'calf_r', 'foot_r', V(-.14, .085, -.13), V(-.15, 0, 1)); E.apunta('foot_l', 'ball_l', V(.15, -.42, 1)); E.apunta('foot_r', 'ball_r', V(-.25, -.42, 1));
    cabeza(E, .02, r * .62, 0); for (const l of ['_l', '_r']) { const s = lado(l); brazo(E, l, V(s * .29, 1.132, .27), V(s * .7, -.5, -.8), V(-s * .22, -.06, 1), V(0, -1, .02), -.22); }
  }],
  // el que escucha: sentado, un brazo en la mesa al lado del vaso y la cabeza hacia la musica
  Escucha: [9, (E, t) => {
    const si = .05 * Math.sin(t * TAU * 6) * pulso(t, .3, .4, .75, .85); sienta(E, .45, { pies: [[.17, .33], [-.19, .24]], agacha: .10, talon: [0, .02] }); cabeza(E, .08 + si, .10 + .06 * Math.sin(t * TAU), .06);
    brazo(E, '_l', V(.27, .80, .29), V(.9, -.5, -.3), V(-.45, -.10, .9), V(-.1, -1, .05), .28); brazo(E, '_r', V(-.16, .625, .30), V(-1, -.1, -.1), V(.35, -.30, .9), V(.05, -1, -.25), .32);
  }],
};
// Cada postura: [segundos, que hace, sobre que clip]. Sin decir nada va sobre Idle_Loop; sobre 'Walk_Loop' y con 0 segundos, camina igual y solo cambia lo que toque (el que lleva una bolsa al hombro).
// los clips nuevos, listos para sumar a los del .glb. raiz: la persona recien cargada, sin girar ni mover
// Una postura de 14 segundos son 170 cuadros con todos los huesos: 100 ms seguidos. cede (detalle.js) la reparte entre varios cuadros del juego. Antes de ceder el cuerpo vuelve a estar parado: otro puede querer copiarlo
const BASE = new WeakMap();
// luego(E, raiz): lo que se acomoda con el cuerpo ya puesto (la pollera de las que se sientan en el suelo, mundo/vida/falda.js). Esos huesos ademas de girar cambian de lugar
export async function clipsDe(raiz, animaciones, cuales, { fps = 24, lista = POSTURAS, cede = () => 0, luego = null } = {}) { // lista: de donde salen (posturas de aca, o las de otro archivo)
  const E = esqueleto(raiz), B = Object.values(E.H), R = []; if (!BASE.has(raiz)) BASE.set(raiz, {}); const copias = BASE.get(raiz), de = n => copias[n] ??= copiaClip(raiz, B, animaciones.find(x => x.name === n), fps), { quieto } = de('Idle_Loop');
  const para = () => { B.forEach((h, i) => { h.position.copy(quieto[i][0]); h.quaternion.copy(quieto[i][1]); }); raiz.updateMatrixWorld(true); };
  for (const n of cuales) { const [segundos, f, sobre = 'Idle_Loop'] = lista[n], { base, clip: idle } = de(sobre), M = base.length, dura = segundos || idle.duration, N = Math.round(dura * fps / 2), T = new Float32Array(N + 1), Q = B.map(() => new Float32Array((N + 1) * 4)), P = new Float32Array((N + 1) * 3), SUELTOS = luego ? B.filter(h => h.name.startsWith('falda_')) : [], PS = SUELTOS.map(() => new Float32Array((N + 1) * 3)), vueltas = Math.max(1, Math.round(dura / idle.duration)); // un cuadro cada dos: el resto se mezcla
    for (let i = 0; i <= N; i++) { const turno = cede(); if (turno) { para(); await turno; } const t = i / N % 1, c = t * vueltas % 1 * M, c0 = Math.floor(c) % M, c1 = (c0 + 1) % M; T[i] = i * 2 / fps; B.forEach((h, k) => { h.position.lerpVectors(base[c0][k][0], base[c1][k][0], c % 1); h.quaternion.slerpQuaternions(base[c0][k][1], base[c1][k][1], c % 1); }); raiz.updateMatrixWorld(true); f(E, t); luego?.(E, raiz); SUELTOS.forEach((h, k) => h.position.toArray(PS[k], i * 3)); B.forEach((h, k) => { const o = Q[k], j = i * 4; h.quaternion.toArray(o, j); if (i && o[j] * o[j - 4] + o[j + 1] * o[j - 3] + o[j + 2] * o[j - 2] + o[j + 3] * o[j - 1] < 0) for (let e = 0; e < 4; e++) o[j + e] *= -1; }); E.H.pelvis.position.toArray(P, i * 3); }
    R.push(Object.assign(new THREE.AnimationClip(n, N * 2 / fps, [...B.map((h, k) => new THREE.QuaternionKeyframeTrack(h.name + '.quaternion', T, Q[k])), new THREE.VectorKeyframeTrack('pelvis.position', T, P), ...SUELTOS.map((h, k) => new THREE.VectorKeyframeTrack(h.name + '.position', T, PS[k]))]), idle.v ? { v: idle.v * idle.duration / (N * 2 / fps) } : null)); } // si se hizo sobre un paso, avanza lo mismo que ese paso
  para(); return R;
}
// el clip de abajo, copiado entero antes de tocar nada: el mezclador no vuelve a escribir un hueso cuyo valor no cambio, y los giros se irian sumando
function copiaClip(raiz, B, clip, fps) { const mz = new THREE.AnimationMixer(raiz), foto = () => B.map(h => [h.position.clone(), h.quaternion.clone()]), quieto = foto(); mz.clipAction(clip).play(); const base = Array.from({ length: Math.round(clip.duration * fps) }, (_, i) => { mz.setTime(i / fps); return foto(); }); mz.stopAllAction(); mz.uncacheRoot(raiz); return { base, quieto, clip }; }
