// Los gestos de las lavanderas (lavanderas.js): arrodilladas al borde del agua, friegan la ropa en una piedra, le pegan con la paleta, la retuercen y descansan. Fuentes: docs/referencias/lavanderas.md
// Se arman al cargar con las herramientas de mundo/pulperia/posturas.js. `hinca` sirve para cualquiera que este de rodillas en el piso.
// Ejes de la persona: x = su izquierda, y = arriba, z = adelante, en metros. El cero es el piso. s: segundos desde que empezo
import * as THREE from '../../src/lib/three.js';
import { V, X, Y, curva, pulso, cabeza, brazo, suave } from '../pulperia/posturas.js';
const { sin, cos, PI, min, max } = Math, LADOS = ['_l', '_r'], lado = l => l === '_l' ? 1 : -1;
export const RODILLA = { x: .105, y: .060, z: .16 }; // donde apoya cada rodilla. No se mueven nunca: por eso la pollera puede venir con la caida ya hecha (taller/polleras.mjs)
export const HUESOS = ['pelvis', 'thigh_l', 'thigh_r']; // a que huesos sigue la pollera caida. El cuarto es la raiz: lo que apoya en el piso no se mueve
export const MEDIO = .80; // la postura en que se la dejo caer (baja, aca abajo)
// de rodillas. baja: cuanto se echa atras el muslo, en radianes: 0 es erguida sobre las rodillas, 1 es sentada en los talones. dobla: cuanto se inclina el tronco, gira: hacia su izquierda
export function hinca(E, baja, dobla = 0, gira = 0) {
  const h = E.H, a = E.pos('pelvis', V()), t = E.pos('thigh_l', V()), largo = t.distanceTo(E.pos('calf_l', V())), cae = a.y - t.y, { x, y, z } = RODILLA;
  E.cadera(0, y + cos(baja) * largo * .985 + cae, z - sin(baja) * largo); E.gira('pelvis', X, dobla * .34); E.gira('pelvis', Y, gira * .2);
  for (const [n, k] of [['spine_01', .24], ['spine_02', .22], ['spine_03', .20]]) { E.gira(n, X, dobla * k); E.gira(n, Y, gira * .26); }
  for (const l of LADOS) { const s = lado(l); E.apunta('thigh' + l, 'calf' + l, V(s * x, y, z).sub(E.pos('thigh' + l, V()))); const r = E.pos('calf' + l, V()); E.apunta('calf' + l, 'foot' + l, V(s * .085, .070, r.z - .385).sub(r)); E.apunta('foot' + l, 'ball' + l, V(-s * .12, -.34, -1)); }
}

export const PIEDRA = { y: .165, z: .56 }; // la tapa de la piedra donde lava, y a cuanto de ella
// lo que dura la vuelta entera, y en que segundo agarra y deja la paleta. Cada golpe cae en GOLPES
export const DURA = 27, TOMA = 9.5, DEJA = 17.5, RETUERCE = [20.6, 21.3, 24.6, 25.5], CADA = 11 / 12, GOLPES = Array.from({ length: 7 }, (_, i) => 11 + i * CADA); // los clips guardan doce posturas por segundo: los golpes caen justo en una, si no la paleta quedaba a mitad de camino
export const DONDE_PALETA = [-.34, .10, .44]; // donde la deja: la muñeca, en el momento de soltarla
// la paleta empuñada, en ejes del mundo: el mango (z) sale por el lado del pulgar y la hoja pega hacia donde apuntan los nudillos. Lo usan el juego y el taller de la tela
export const DEDOS = ['middle_02_r', 'thumb_03_r', 'index_01_r', 'pinky_01_r']; const ea = V(), eb = V(), ec = V(), em = new THREE.Matrix4();
export function empuna([d, u, i, m], mano, p, q) {
  const en = (h, o) => o.setFromMatrixPosition(h.matrixWorld); en(d, p).lerp(en(u, ea), .42); en(i, ea).sub(en(m, eb)).normalize(); en(m, eb).lerp(en(i, ec), .5).sub(en(mano, ec)).normalize(); eb.addScaledVector(ea, -ea.dot(eb)).normalize().negate(); ec.crossVectors(eb, ea); q.setFromRotationMatrix(em.makeBasis(ec, eb, ea));
}
// de una postura a otra
const mez = (a, b, k) => a.clone().lerp(b, k);

export const LAVAN = {
  Lava_Ropa: [DURA, (E, t) => {
    const s = t * DURA, ret = pulso(s, 20.0, 21.5, 24.4, 25.9), pega = pulso(s, TOMA + .15, TOMA + .75, DEJA - .75, DEJA - .15), busca = pulso(s, 8.7, TOMA - .1, TOMA + .1, TOMA + .7) + pulso(s, DEJA - .7, DEJA - .1, DEJA + .1, DEJA + .8), frota = 1 - max(ret, pulso(s, 8.6, 9.2, 17.9, 18.6)), resp = pulso(s, 4.2, 4.9, 5.6, 6.3); // resp: para un momento y estira la espalda
    const f = frota * (1 - resp), w = s * 2 * PI * 1.15, va = sin(w) * f;
    // el golpe: sube, queda un instante arriba y cae de golpe
    const u = ((s - GOLPES[0]) / CADA + 100 + 1e-6) % 1, enGolpes = s > GOLPES[0] - .62 && s < GOLPES.at(-1) + .35, alto = enGolpes ? u < .12 ? 0 : u < .62 ? suave((u - .12) / .50) : u < .74 ? 1 : 1 - ((u - .74) / .26) ** 2.2 : 0, alza = alto * pega;
    hinca(E, .74 + .05 * va - .10 * alza + .34 * ret + .10 * resp, .96 + .07 * va - .20 * alza - .66 * ret - .34 * resp, -.10 * busca - .14 * alza + .10 * sin(s * 2.7) * ret);
    cabeza(E, -.34 + .10 * alza + .40 * ret - .05 * va + .18 * resp, .05 * sin(s * .9) - .25 * busca, .04 * sin(s * .7));
    const y = PIEDRA.y + .065, z = PIEDRA.z - .11, tuerce = sin((s - 21.2) * 2.3) * ret;
    // la izquierda: friega, sostiene el borde mientras la otra pega, y retuerce
    const I = V(.085 + .012 * sin(w * .5), y + .012 * cos(w) * f, z + .085 * va + .03 * pega).add(V(.07 * pega, 0, 0)), RI = V(.125, .52 + .02 * sin(s * 3), .36);
    brazo(E, '_l', mez(I, RI, ret), V(.9, .25, -.55), mez(V(-.30, -.38, .85), V(-.15, .35 * tuerce + .1, .95), ret), mez(V(-.12, -.90, -.40), V(-.10, -1, .35 * tuerce), ret), .34 + .62 * ret, .25);
    // la derecha: friega, va a buscar la paleta, pega y la deja
    const D = V(-.085 - .012 * sin(w * .5 + 1), y + .012 * sin(w) * f, z + .085 * sin(w - .35) * f), B = V(...DONDE_PALETA), G = V(-.115 - .10 * alto, PIEDRA.y + .165 + .48 * alto, PIEDRA.z - .24 - .10 * alto), RD = V(-.125, .52 - .02 * sin(s * 3), .36), a = 1.75 * alto;
    const M = mez(mez(mez(D, B, min(1, busca)), G, pega), RD, ret), dd = mez(mez(mez(V(.30, -.38, .85), V(.05, -.96, .28), min(1, busca)), V(.06, -cos(a), sin(a)), pega), V(.15, -.35 * tuerce + .1, .95), ret), pp = mez(mez(mez(V(.12, -.90, -.40), V(.97, .05, .2), min(1, busca)), V(1, .03, .03), pega), V(.10, -1, -.35 * tuerce), ret);
    const puño = max(pega, pulso(s, TOMA - .1, TOMA + .1, DEJA - .1, DEJA + .1)); brazo(E, '_r', M, V(-.9, .25 - .5 * alza, -.55), dd, pp, .34 + .62 * ret * (1 - puño) + .72 * puño, .25 + .25 * puño);
  }],
  // sentada en los talones, con las manos en la falda: escucha, o descansa
  Lava_Oye: [7, (E, t) => { const o = sin(t * 2 * PI); hinca(E, 1.06, .10 + .015 * o, .03 * o); cabeza(E, -.05, .05 * o, .03); for (const l of LADOS) { const s = lado(l); brazo(E, l, V(s * .105, .335, .145), V(s, .1, -.5), V(-s * .42, -.28, .86), V(-s * .05, -1, -.30), .30, .1); } }],
  // lo mismo, pero contesta con las manos
  Lava_Dice: [6, (E, t) => {
    const s = t * 6, o = sin(t * 2 * PI), uno = pulso(s, .3, .9, 1.5, 2.2), dos = pulso(s, 2.5, 3.1, 4.2, 5.0), m = sin(s * 5.2) * .025; hinca(E, 1.06, .12 + .04 * uno - .03 * dos, .06 * o); cabeza(E, -.05 + .05 * uno, .05 * o, .05 * dos);
    const R = V(-.105, .335, .145), L = V(.105, .335, .145); brazo(E, '_r', R.lerp(V(-.20, .56 + m, .34), max(uno, dos)), V(-1, -.2, -.5), mez(V(.42, -.28, .86), V(.10, .45, .88), max(uno, dos)), mez(V(.05, -1, -.30), V(.55, .75, -.25), max(uno, dos)), .30 - .08 * uno, .1);
    brazo(E, '_l', L.lerp(V(.20, .54 - m, .33), dos), V(1, -.2, -.5), mez(V(-.42, -.28, .86), V(-.10, .45, .88), dos), mez(V(-.05, -1, -.30), V(-.55, .75, -.25), dos), .30, .1); }],
};
