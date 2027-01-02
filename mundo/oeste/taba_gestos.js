// Los gestos de los que juegan a la taba (taba.js): tirar, mirar agachado, estar con una rodilla en tierra, festejar, lamentarse y juntar el hueso.
// Se arman al cargar con las herramientas de mundo/pulperia/posturas.js, y quedan como una animacion mas de cada cuerpo: sirven cerca y lejos, y la ropa con fisica los sigue.
// Ejes de la persona: x = su izquierda, y = arriba, z = adelante, en metros. s: segundos desde que empezo
import { V, X, Y, curva, pulso, cabeza, brazo } from '../pulperia/posturas.js';
const { sin, cos } = Math, lado = l => l === '_l' ? 1 : -1;
// de pie, con la cadera y los pies donde se pida. dobla: cuanto se inclina el tronco. gira: hacia su izquierda. pies: [x, z, cuanto lo levanta, cuanto sube el talon]
export function planta(E, cad, dobla, gira, pies) {
  E.cadera(...cad); E.gira('pelvis', X, dobla * .45); E.gira('pelvis', Y, gira * .3); for (const [n, k] of [['spine_01', .22], ['spine_02', .18], ['spine_03', .15]]) { E.gira(n, X, dobla * k); E.gira(n, Y, gira * .23); }
  ['_l', '_r'].forEach((l, i) => { const [x, z, y = 0, t = 0] = pies[i], s = lado(l); E.alcanza('thigh' + l, 'calf' + l, 'foot' + l, V(x, .085 + y + t * .10, z), V(s * .14, .1, 1)); E.apunta('foot' + l, 'ball' + l, V(s * .22, -.42 - t * 1.5, 1)); });
}
// la mano como si colgara del brazo: a = 0 hacia abajo, con la palma hacia adelante; negativo la sube por delante con la palma hacia arriba, positivo la lleva hacia atras
const cuelga = (E, l, donde, a, cierra, codo = V(lado(l) * .5, -.3, -1), pulgar = .2) => brazo(E, l, donde, codo, V(0, -cos(a), -sin(a)), V(0, -sin(a), cos(a)), cierra, pulgar);
const quieta = (E, l, x, y, z) => brazo(E, l, V(x, y, z), V(lado(l) * .6, -.2, -1), V(lado(l) * -.05, -1, .18), V(-lado(l), -.05, .1), .30, .1);

export const SUELTA = 2.2; // en que segundo de Taba_Tira sale el hueso de la mano
export const JUNTA = 1.0;  // en que segundo de Taba_Junta lo agarra
export const GESTOS = {
  // la pesa en la mano, lleva el brazo atras, da un paso y la suelta por abajo, con la palma hacia arriba: asi gira para atras
  Taba_Tira: [4.2, (E, t) => {
    const s = t * 4.2, dobla = curva(s, [[0, .06], [1.2, .12], [1.8, .50], [2.02, .54], [2.2, .40], [2.5, .18], [3.2, .14], [4.2, .06]]), mira = curva(s, [[0, .24], [1.8, .26], [2.2, .06], [2.5, -.04], [2.9, .14], [3.3, .28], [4.2, .24]]), paso = curva(s, [[0, 0], [1.35, 0], [1.95, 1], [3.3, 1], [3.9, 0], [4.2, 0]]), alza = pulso(s, 1.35, 1.6, 1.68, 1.95) + pulso(s, 3.3, 3.55, 3.65, 3.9);
    planta(E, [curva(s, [[0, .0], [1.5, -.03], [2.2, .05], [3.3, .04], [4.2, .0]]), curva(s, [[0, .912], [1.2, .90], [1.85, .835], [2.1, .825], [2.45, .885], [4.2, .912]]), curva(s, [[0, 0], [1.4, -.03], [1.85, .03], [2.25, .20], [2.7, .23], [3.3, .16], [3.9, 0], [4.2, 0]])], dobla, curva(s, [[0, 0], [1.3, -.10], [1.85, -.38], [2.1, -.05], [2.4, .22], [3.2, .05], [4.2, 0]]), [[.11, .03 + .36 * paso, .05 * alza], [-.12, -.05, 0, pulso(s, 1.95, 2.3, 3.0, 3.6) * .7]]);
    cabeza(E, mira - dobla, 0);
    cuelga(E, '_r', V(curva(s, [[0, -.22], [1.5, -.26], [1.85, -.27], [2.2, -.17], [2.6, -.14], [4.2, -.22]]), curva(s, [[0, 1.00], [.35, 1.03], [.55, .99], [.75, 1.04], [.95, .99], [1.3, .97], [1.6, .80], [1.85, .76], [2.03, .68], [2.2, .98], [2.42, 1.32], [2.7, 1.38], [3.1, 1.20], [3.7, 1.02], [4.2, 1.00]]), curva(s, [[0, .27], [1.3, .27], [1.6, .02], [1.85, -.30], [2.03, .20], [2.2, .70], [2.42, .82], [2.7, .74], [3.1, .52], [3.7, .29], [4.2, .27]])), curva(s, [[0, -1.5], [1.3, -1.5], [1.6, -.55], [1.85, .75], [2.03, -.10], [2.2, -1.35], [2.42, -1.85], [2.8, -1.95], [3.3, -1.7], [3.9, -1.5], [4.2, -1.5]]), curva(s, [[0, .55], [2.1, .55], [2.25, .08], [3.0, .15], [4.2, .45]]));
    quieta(E, '_l', curva(s, [[0, .27], [1.85, .33], [2.3, .37], [3.2, .31], [4.2, .27]]), curva(s, [[0, .86], [1.85, .80], [2.3, .94], [3.2, .86], [4.2, .86]]), curva(s, [[0, .04], [1.85, .36], [2.3, -.10], [3.2, .05], [4.2, .04]]));
  }],
  // agachado, con las manos en las rodillas: asi se mira donde cae
  Taba_Mira: [5, (E, t) => {
    const o = sin(t * 6.283), p = sin(t * 12.566 + 1); planta(E, [.02 * o, .80, -.15], .74 + .02 * p, .05 * o, [[.19, .05], [-.18, .01]]); cabeza(E, .18 - .74, .12 * o);
    for (const l of ['_l', '_r']) { const s = lado(l); brazo(E, l, V(s * .20 + .008 * o, .575, .145), V(s * 1, .2, -.35), V(-s * .22, -.72, .62), V(s * .10, -.62, -.72), .30, .1); }
  }],
  // el que junta las apuestas, con una rodilla en tierra. De a ratos señala el hueso
  Taba_Rodilla: [7, (E, t) => {
    const o = sin(t * 6.283), muestra = pulso(t, .30, .37, .50, .58), dobla = .20 + .10 * muestra; E.cadera(0, .52, -.03); E.gira('pelvis', X, dobla * .4); for (const [n, k] of [['spine_01', .25], ['spine_02', .2], ['spine_03', .15]]) { E.gira(n, X, dobla * k); E.gira(n, Y, (.05 * o + .14 * muestra) * .33); }
    E.alcanza('thigh_l', 'calf_l', 'foot_l', V(.15, .085, .37), V(.10, 1, .55)); E.apunta('foot_l', 'ball_l', V(.15, -.42, 1)); E.alcanza('thigh_r', 'calf_r', 'foot_r', V(-.13, .13, -.42), V(-.10, -.9, .8)); E.apunta('foot_r', 'ball_r', V(-.05, -1, -.05));
    cabeza(E, .16 - dobla * .5 + .03 * o, .16 * o); brazo(E, '_l', V(.14, .62, .34), V(1, .1, -.3), V(-.45, -.35, .8), V(-.15, -1, -.2), .35, .1);
    brazo(E, '_r', V(-.20, .60, .17).lerp(V(-.10, .62, .55), muestra), V(-1, -.3, -.4), V(.25, -.55, .8).lerp(V(.15, -.55, .85), muestra), V(.1, -.8, -.55), muestra > .5 ? [.05, .9, 1, 1] : .32, .15);
  }],
  // levanta el puño y se golpea la pierna
  Taba_Festeja: [2.8, (E, t) => {
    const s = t * 2.8, arriba = pulso(s, .05, .40, 1.15, 1.50), golpe = pulso(s, 1.25, 1.55, 1.62, 1.95), salto = pulso(s, .22, .42, .48, .68), bate = arriba * sin(s * 15) * .07, hunde = pulso(s, .05, .2, .22, .35) + pulso(s, .62, .74, .78, 1.0), dobla = .05 - arriba * .10 + golpe * .34;
    planta(E, [0, .912 - hunde * .07 + salto * .07 - golpe * .05, -golpe * .05], dobla, -.10 * arriba + .15 * golpe, [[.12, .05, salto * .05, salto * .5], [-.13, -.04, salto * .05, salto * .5]]); cabeza(E, -.10 * arriba + .1 * golpe - dobla * .6, .15 * sin(s * 2.2));
    const M = V(-.27, .86, .05).lerp(V(-.30, 1.92 + bate, .14), arriba).lerp(V(-.19, .73, .17), golpe); brazo(E, '_r', M, V(-1, -.5 + arriba * .2, -.5), V(-.05, -1, .2).lerp(V(.10, 1, .05), arriba).lerp(V(.15, -.9, .4), golpe), V(1, -.05, .1).lerp(V(.2, 0, 1), arriba).lerp(V(.3, -.3, -1), golpe), .3 + arriba * 1.0 - golpe * .15, .2 + arriba * .5); // el puño
    quieta(E, '_l', .27 + .07 * arriba, .86 + .16 * arriba, .06 + .1 * arriba);
  }],
  // se agarra la cabeza, se da vuelta y deja caer los brazos
  Taba_Lamenta: [3.2, (E, t) => {
    const s = t * 3.2, agarra = pulso(s, .10, .55, 1.25, 1.75), vuelta = pulso(s, .3, .9, 1.9, 2.9), cae = pulso(s, 1.4, 1.8, 2.1, 2.9), dobla = .05 + .12 * agarra + .16 * cae;
    planta(E, [.03 * vuelta, .912 - .015 * cae, 0], dobla, .55 * vuelta, [[.12, .05], [-.13, -.04, 0, .35 * vuelta]]); cabeza(E, .22 * agarra + .30 * cae - dobla * .3, .18 * sin(s * 7) * agarra);
    const T = E.pos('head', V()); brazo(E, '_r', V(-.27, .86, .05).lerp(V(T.x - .135, T.y + .135, T.z + .035), agarra), V(-1, -.25, .15), V(-.05, -1, .2).lerp(V(.75, .55, .10), agarra), V(1, -.05, .1).lerp(V(.45, -.75, .1), agarra), .3, .15); quieta(E, '_l', .27 + .09 * agarra, .86, .06 - .05 * agarra);
  }],
  // se agacha, lo agarra del barro y se endereza mirandolo
  Taba_Junta: [2.4, (E, t) => {
    const s = t * 2.4, baja = curva(s, [[0, 0], [.2, .05], [.92, 1], [1.08, 1], [1.75, .08], [2.4, 0]]), ve = pulso(s, 1.5, 1.85, 2.1, 2.4), dobla = .05 + 1.16 * baja;
    planta(E, [-.02 * baja, .912 - .47 * baja, -.10 * baja], dobla, .16 * baja, [[.15, .18 * pulso(s, 0, .4, 1.7, 2.2) + .02], [-.15, -.10 * baja, 0, baja * .95]]); cabeza(E, .30 * baja + .22 * ve - dobla * .35, 0);
    brazo(E, '_r', V(-.25, .88, .08).lerp(V(-.10, .125, .40), baja).lerp(V(-.14, 1.06, .30), ve), V(-1, -.1, -.5), V(-.05, -1, .25).lerp(V(.1, -.9, .45), baja).lerp(V(.35, .2, .9), ve), V(1, -.05, .1).lerp(V(.2, -.35, -1), baja).lerp(V(.1, 1, -.15), ve), curva(s, [[0, .3], [.7, .05], [.95, .1], [1.1, .6], [2.4, .55]]), .25);
    brazo(E, '_l', V(.27, .86, .05).lerp(V(.20, .47, .24), baja), V(1, .1, -.5), V(-.05, -1, .18).lerp(V(-.3, -.6, .75), baja), V(-1, -.05, .1).lerp(V(-.1, -.8, -.6), baja), .3, .1);
  }],
};
