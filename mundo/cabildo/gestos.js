// Las posturas de la gente del Cabildo (gente.js): el que escribe, el que hace guardia con la vara, el alcaide con las llaves, los presos y los regidores.
// Se arman al bajar los muebles, con las herramientas de mundo/pulperia/posturas.js. Ejes de la persona: x = su izquierda, y = arriba, z = adelante, en metros; el cero es el piso debajo de la cadera.
import { V, X, Y, Z, curva, pulso, sienta, cabeza, brazo } from '../pulperia/posturas.js';
const { sin, cos } = Math, TAU = Math.PI * 2, LADOS = [['_l', 1], ['_r', -1]];
const tronco = (E, dobla, gira = 0, ladea = 0) => { for (const [n, k] of [['spine_01', .5], ['spine_02', .3], ['spine_03', .2]]) { E.gira(n, X, dobla * k); E.gira(n, Y, gira * k); E.gira(n, Z, ladea * k); } };
const pies = (E, izq, der) => { [izq, der].forEach(([x, z, g = x * .9], i) => { const l = i ? '_r' : '_l', s = i ? -1 : 1; E.alcanza('thigh' + l, 'calf' + l, 'foot' + l, V(x, .085, z), V(s * .12, .08, 1)); E.apunta('foot' + l, 'ball' + l, V(sin(g), -.42, cos(g))); }); };

export const GESTOS = {
  // la pluma va de renglon en renglon, cada tanto vuelve al tintero (a su derecha) y el que escribe levanta un poco la cabeza. Mesa de 78 cm, a 35 del cuerpo
  Escribe: [16, (E, t) => {
    const moja = pulso(t, .44, .48, .51, .56) + pulso(t, .94, .97, .985, 1), r = t * 2 % 1 * 5.5, k = Math.min(1, r % 1 / .86), vuelve = r % 1 > .86 ? (r % 1 - .86) / .14 : 0, x = -.155 + .15 * (k - vuelve), z = .475 - Math.floor(r + .14) * .009, letra = (1 - moja) * (1 - vuelve);
    sienta(E, .44, { pies: [[.17, .27], [-.16, .39]], agacha: .30, echa: .02 }); cabeza(E, .36 - .16 * moja, -.06 - .18 * moja, -.05);
    brazo(E, '_r', V(x, .828 + .0035 * sin(t * TAU * 90) * letra, z + .002 * sin(t * TAU * 61) * letra).lerp(V(-.31, .90, .49), moja), V(-1, -.45, -.35), V(.42, -.34, .84), V(.62, -.72, -.12), [.50, .62, .72, .80], .42);
    brazo(E, '_l', V(.17, .812, .41), V(1, -.45, -.25), V(-.62, -.05, .78), V(-.04, -1, .02), .10);
  }],
  // de guardia: la vara en la derecha, apoyada en el piso, y el peso en una pierna. Mira a un lado y al otro
  Guardia: [14, (E, t) => {
    const r = pulso(t, .12, .20, .36, .44) - pulso(t, .58, .66, .80, .88); E.cadera(.035, .918, 0); E.gira('pelvis', Z, .045); tronco(E, .02, r * .10, -.06); pies(E, [.11, -.02], [-.16, .10, -.5]); cabeza(E, .02, r * .55, .03);
    brazo(E, '_r', V(-.315, 1.12, .215), V(-.7, -1, -.35), V(.22, .08, 1), V(1, .02, -.22), [.95, 1.0, 1.0, 1.0], .5); brazo(E, '_l', V(.235, .86, .05), V(.7, -.2, -1), V(.02, -1, .22), V(-1, -.05, .1), .35, .1);
  }],
  // cuenta las llaves: el aro en la derecha, y la izquierda las pasa de a una
  Llaves: [9, (E, t) => {
    const p = t * 6 % 1, pasa = pulso(p, .05, .35, .45, .80), mira = pulso(t, .84, .90, .94, 1); E.cadera(-.02, .915, -.01); tronco(E, .06, .04); pies(E, [.13, .06], [-.12, -.05]); cabeza(E, .42 * (1 - mira) + .04, .10 * (1 - mira) - .1 * mira, 0);
    brazo(E, '_r', V(-.10, 1.13, .29), V(-1, -.8, -.25), V(.62, .25, .74), V(.35, -.75, -.25), [.75, .85, .95, 1.0], .45); brazo(E, '_l', V(.095 - .03 * pasa, 1.03 - .03 * pasa, .315), V(1, -.8, -.2), V(-.75, .25, .55), V(-.5, -.2, -.8), [.45, .6, .8, .9], .45);
  }],
  // agarrado a los barrotes (estan a 31 cm) con la frente casi apoyada
  Reja: [13, (E, t) => {
    const o = sin(t * TAU), r = pulso(t, .30, .38, .52, .60) - pulso(t, .70, .76, .86, .93); E.cadera(.02 * o, .905, .01); tronco(E, .14, .03 * o); pies(E, [.13, -.06], [-.14, .10]); cabeza(E, .06 - .05 * Math.abs(r), r * .42, .05 * o);
    for (const [l, s] of LADOS) brazo(E, l, V(s * .215, (s > 0 ? 1.36 : 1.26) + .004 * o, .262), V(s * .8, -1, -.2), V(-s * .16, .20, 1), V(-s * 1, .04, -.10), [1.0, 1.05, 1.1, 1.1], .6);
  }],
  // en el piso, contra la pared, las rodillas arriba y los antebrazos encima. La pared, a 16 cm de la cadera
  Piso: [12, (E, t) => {
    const o = sin(t * TAU), mira = pulso(t, .55, .63, .76, .85); E.cadera(0, .125, -.02); E.gira('pelvis', X, -.22); tronco(E, .20 + .02 * o); cabeza(E, .46 - .40 * mira, .30 * mira, .04);
    for (const [l, s] of LADOS) { E.alcanza('thigh' + l, 'calf' + l, 'foot' + l, V(s * .12, .085, s > 0 ? .46 : .54), V(s * .18, 1, .25)); E.apunta('foot' + l, 'ball' + l, V(s * .25, -.42, 1)); brazo(E, l, V(s * (s > 0 ? .03 : .10), .475 + .006 * o, s > 0 ? .47 : .43), V(s * 1, .05, -.1), V(-s * .55, -.62, .55), V(s * .1, -.75, -.65), .30, .1); }
  }],
  // sentado en la tarima, los codos en las rodillas y la cabeza colgando
  Abatido: [12, (E, t) => {
    const o = sin(t * TAU), mira = pulso(t, .40, .48, .60, .70); sienta(E, .42, { pies: [[.17, .30], [-.17, .34]], agacha: .74 + .02 * o }); cabeza(E, .30 - .62 * mira, .16 * mira, .05);
    for (const [l, s] of LADOS) brazo(E, l, V(s * .045, .575, .47 + (s > 0 ? .02 : 0)), V(s * 1, -.35, -.2), V(-s * .55, -.55, .62), V(-s * .55, .1, -.8), .45, .2);
  }],
  // acostado boca arriba en la tarima, a 47 cm: una rodilla arriba y una mano en la panza. La cabeza queda para atras (-z)
  Duerme: [6, (E, t) => {
    const r = sin(t * TAU), h = .47; E.cadera(0, h + .105, 0); E.gira('pelvis', X, -Math.PI / 2 + .03); cabeza(E, .16, .34, 0); E.gira('spine_02', X, .03 * r);
    E.alcanza('thigh_l', 'calf_l', 'foot_l', V(.13, h + .08, .83), V(.15, 1, 0)); E.apunta('foot_l', 'ball_l', V(.5, .8, .5)); E.alcanza('thigh_r', 'calf_r', 'foot_r', V(-.14, h + .085, .46), V(-.25, 1, .1)); E.apunta('foot_r', 'ball_r', V(-.2, -.35, 1));
    brazo(E, '_r', V(-.02, h + .245 + .008 * r, -.16), V(-1, -.25, .1), V(.95, -.10, .25), V(0, -1, .05), .22, .05); brazo(E, '_l', V(.31, h + .055, .06), V(1, .1, 0), V(.10, -.05, 1), V(.1, -1, 0), .25);
  }],
  // revuelve la olla grande con un palo. La olla esta a 60 cm, en el piso
  Revuelve: [4, (E, t) => {
    const a = t * TAU, x = cos(a) * .05, z = sin(a) * .045; E.cadera(.012 * cos(a), .895, -.05); E.gira('pelvis', X, .12); tronco(E, .22, .05 * cos(a)); pies(E, [.13, .05], [-.13, -.07]); cabeza(E, .22, .04, 0);
    brazo(E, '_r', V(-.10 + x, 1.04, .36 + z), V(-1, -.5, -.4), V(.55, -.15, .8), V(.75, -.3, -.55), [.9, .95, 1.0, 1.0], .5); brazo(E, '_l', V(.06 + x * .9, 1.19, .345 + z * .9), V(1, -.5, -.4), V(-.6, .05, .75), V(-.7, -.35, -.55), [.9, .95, 1.0, 1.0], .5);
  }],
  // las dos manos en el tapete, leyendo el libro abierto
  Lee: [13, (E, t) => {
    const o = sin(t * TAU), hoja = pulso(t, .62, .70, .78, .90), mira = pulso(t, .15, .21, .30, .37); E.cadera(.015 * o, .90, -.16); E.gira('pelvis', X, .18); tronco(E, .36, .05 * o); pies(E, [.14, .02], [-.14, -.24]); cabeza(E, .22 - .48 * mira, -.35 * mira + .08 * o, 0);
    brazo(E, '_l', V(.27, .838, .345), V(.9, -.3, -.8), V(-.30, -.05, 1), V(0, -1, .02), -.05); brazo(E, '_r', V(-.27, .838, .345).lerp(V(-.02, .90, .47), hoja), V(-.9, -.3, -.8), V(.30, -.05, 1).lerp(V(.6, -.1, .8), hoja), V(0, -1, .02), -.05 + .35 * hoja);
  }],
  // mira la plaza con las manos atras
  Ventana: [15, (E, t) => {
    const o = sin(t * TAU), r = pulso(t, .20, .28, .42, .52) - pulso(t, .66, .74, .84, .92), sube = pulso(t, .55, .57, .59, .62); E.cadera(.02 * o, .925 + .018 * sube, 0); tronco(E, -.05, r * .06); pies(E, [.12, .03], [-.12, 0]); cabeza(E, -.04 + .05 * sube, r * .45, 0);
    brazo(E, '_r', V(-.035, .955, -.205), V(-1, .1, -.55), V(.72, -.62, -.08), V(.05, .10, -1), .5, .2); brazo(E, '_l', V(.055, .935, -.245), V(1, .1, -.55), V(-.72, -.55, .05), V(-.05, .15, 1), .55, .2);
  }],
  // sentado en un sillon o en un escaño (47 cm), las manos en los muslos: oye y cada tanto dice que no
  Oye: [14, (E, t) => {
    const no = pulso(t, .55, .60, .72, .78) * sin(t * TAU * 22) * .16, si = pulso(t, .18, .22, .28, .33) * sin(t * TAU * 16) * .06; sienta(E, .47, { pies: [[.19, .33], [-.18, .42]], agacha: .02, echa: -.04 }); cabeza(E, .06 + si, .22 + no, 0);
    brazo(E, '_l', V(.185, .665, .27), V(1, -.1, -.5), V(-.20, -.16, 1), V(-.05, -1, -.12), .18); brazo(E, '_r', V(-.185, .665, .30), V(-1, -.1, -.5), V(.25, -.16, 1), V(.05, -1, -.12), .22);
  }],
};
