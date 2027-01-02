// Las posturas de los que atienden (encargados.js): con las manos en el mostrador, parado en el taller y sentado al banco. Se arman al cargar, con las herramientas de mundo/pulperia/posturas.js
// Ejes de la persona: x = su izquierda, y = arriba, z = adelante, en metros; el cero es el piso debajo de la cadera
import { V, X, Y, pulso, sienta, cabeza, brazo } from '../pulperia/posturas.js';
const { sin } = Math, TAU = Math.PI * 2, LADOS = [['_l', 1], ['_r', -1]];
const tronco = (E, dobla, gira = 0) => { for (const [n, k] of [['spine_01', .5], ['spine_02', .3], ['spine_03', .2]]) { E.gira(n, X, dobla * k); E.gira(n, Y, gira * k); } };
const pies = (E, izq, der) => { [izq, der].forEach(([x, z, g = x * .9], i) => { const l = i ? '_r' : '_l', s = i ? -1 : 1; E.alcanza('thigh' + l, 'calf' + l, 'foot' + l, V(x, .085, z), V(s * .12, .08, 1)); E.apunta('foot' + l, 'ball' + l, V(sin(g), -.42, Math.cos(g))); }); };
export const GESTOS = {
  // las dos manos en la tapa (87 cm sobre el piso del cuarto, canto en z = .21) y un ojo en la puerta
  Mostrador: [13, (E, t) => {
    const r = pulso(t, .14, .21, .40, .48) - pulso(t, .58, .65, .82, .90); E.cadera(r * .02, .915, -.06); tronco(E, .30, r * .14); pies(E, [.13, .02], [-.14, -.12, -.25]); cabeza(E, -.12, r * .55);
    for (const [l, s] of LADOS) brazo(E, l, V(s * .25, .940, .285), V(s * .7, -.3, -.8), V(-s * .22, -.10, 1), V(0, -1, .02), -.16);
  }],
  // parado al lado de lo que estaba haciendo: se limpia las manos en un trapo que ya no esta y mira quien entro
  Taller: [11, (E, t) => {
    const f = sin(t * TAU * 5) * pulso(t, .05, .12, .55, .64), r = pulso(t, .62, .70, .84, .92); E.cadera(-.025, .92, 0); tronco(E, .05, .04 - r * .08); pies(E, [.14, .07], [-.12, -.03]); cabeza(E, .16 * (1 - r), -.10 + r * .25);
    brazo(E, '_l', V(.055 + .012 * f, .985, .275), V(1, -.7, -.5), V(-.80, .10, .45), V(-.25, -.35, -.9), .45, .25); brazo(E, '_r', V(-.060 + .022 * f, 1.020 + .012 * f, .315), V(-1, -.7, -.5), V(.80, .02, .35), V(.10, -.45, -.85), .50, .25);
  }],
  // sentado en el banquito de 44 cm, con el trabajo entre las manos. La derecha tira, como quien cose un cuero o lima una pieza
  Banco: [9, (E, t) => {
    const q = t * 6 % 1, tira = pulso(q, .25, .50, .58, .92) * (1 - pulso(t, .76, .80, .93, .98)), mira = pulso(t, .76, .81, .92, .98); sienta(E, .44, { pies: [[.18, .30], [-.17, .34]], agacha: .30 - .08 * mira }); cabeza(E, .36 - .34 * mira, .05 * sin(t * TAU));
    brazo(E, '_l', V(.065, .755, .385), V(1, -.6, -.3), V(-.75, .05, .60), V(-.25, .25, -.9), .55, .3); brazo(E, '_r', V(-.07 - .10 * tira, .775 + .05 * tira, .395 - .03 * tira), V(-1, -.5, -.3), V(.70, -.10, .65), V(.20, -.55, -.75), .62, .4);
  }],
};
