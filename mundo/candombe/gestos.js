// Los cuerpos del candombe (candombe.js): los tres que tocan, los que bailan y los que miran. Que se sabe y que se supone: docs/referencias/candombe.md
// Se arman al cargar con las herramientas de mundo/pulperia/posturas.js, y quedan como una animacion mas de cada cuerpo: de cerca y de lejos.
// Cada vuelta dura un numero entero de pulsos, y candombe.js la lleva al compas de la grabacion. De cerca, las manos de los que tocan no salen de aca sino de los golpes de la grabacion (toque.json).
// Ejes de la persona: x = su izquierda, y = arriba, z = adelante, en metros. El cero es el piso.
import * as THREE from '../../src/lib/three.js';
import { V, X, Y, Z, pulso, cabeza, brazo } from '../pulperia/posturas.js';
const { sin, cos, PI, max } = Math, TAU = PI * 2, LADOS = ['_l', '_r'], lado = l => l === '_l' ? 1 : -1;
export const PULSO = 39.25 / 64; // segundos entre pulso y pulso, en promedio (toque.json)
export const BANCO = { alto: .43, z: -.06 };
// los tambores, en ejes del que lo toca. pie y boca: los centros de las dos puntas. gira: la vuelta sobre si mismo, para que la raya del cuero no quede igual en todos
const TAMBOR = { macu: { pie: [0, .150, -.80], boca: [0, .205, .36], gira: .4 }, llamador: { pie: [0, .012, .270], boca: [0, .778, .405], gira: 1.3 }, repicador: { pie: [0, .012, .290], boca: [0, .622, .395], gira: 3.9 } };
const en = ([x, y, z]) => V(x, y, z);
// la matriz que lleva el tambor de tambores.bin (parado, con el pie en el cero) a su lugar
export function lugarDe(k) { const t = TAMBOR[k], y = en(t.boca).sub(en(t.pie)).normalize(), x = V(0, 0, 1).cross(y).lengthSq() > .01 ? y.clone().cross(V(0, 0, 1)).normalize() : V(1, 0, 0), z = x.clone().cross(y), m = new THREE.Matrix4().makeBasis(x, y, z); return m.multiply(new THREE.Matrix4().makeRotationY(t.gira)).setPosition(...t.pie); }
// el tronco siempre igual, aunque la respiracion de abajo lo mueva: las manos tienen que caer en el parche
function derecho(E, dobla) { let g = -.02; E.apunta('pelvis', 'spine_01', V(0, 1, dobla * .2)); for (const [a, b, k] of [['spine_01', 'spine_02', .5], ['spine_02', 'spine_03', .8], ['spine_03', 'neck_01', 1]]) { g = dobla * k; E.apunta(a, b, V(0, cos(g), sin(g))); } for (const l of LADOS) E.apunta('clavicle' + l, 'upperarm' + l, V(lado(l), .10, .10 + dobla * .5)); }
function piernas(E, pies, abre, sube) { LADOS.forEach((l, i) => { const [x, z, t = 0] = pies[i], s = lado(l); E.alcanza('thigh' + l, 'calf' + l, 'foot' + l, V(x, .085 + t * .1, z), V(s * abre, sube, 1)); E.apunta('foot' + l, 'ball' + l, V(x * 1.1, -.42 - t * 1.5, 1)); }); }
// la mano abierta: el cuerpo de estar parado trae los dedos casi cerrados, y aca cada falange se estira hacia donde van los dedos. cae: cuanto se doblan hacia el parche
const F = V(), W = V(); function abierta(E, l, D, N, cae) { W.crossVectors(D, N).normalize(); ['index', 'middle', 'ring', 'pinky'].forEach((n, i) => { const abre = (i - 1.3) * .09 * lado(l); for (const [a, b, k] of [['_01', '_02', .5], ['_02', '_03', 1.1]]) { F.copy(D).addScaledVector(W, abre).addScaledVector(N, -cae * k); E.apunta(n + a + l, n + b + l, F.clone()); } E.gira(n + '_03' + l, W, -.45 + cae * .4); }); }
// la mano sobre el parche. h: 0 apoyada, 1 arriba del todo. n: para donde mira el parche; d: para donde van los dedos
const P = V(), D = V(), N = V();
function golpea(E, l, h, { mano, n, dedos, codo, alza = .15, abre = .55 }) { const s = lado(l); N.set(...n).normalize(); P.set(mano[0] * s, mano[1], mano[2]).addScaledVector(N, .014 + h * alza); D.set(dedos[0] * s, dedos[1], dedos[2]).normalize().addScaledVector(N, h * abre).normalize(); brazo(E, l, P.clone(), V(codo[0] * s, codo[1], codo[2]), D.clone(), N.clone().multiplyScalar(-1).addScaledVector(D, h * .3), 0, 0); abierta(E, l, D, N, .06 + .35 * h); }
const TOCAN = {
  // a caballo del tronco acostado, pegandole al parche que tiene adelante y abajo
  macu: { cuerpo(E) { E.cadera(0, .475, 0); derecho(E, .62); piernas(E, [[.36, .40], [-.37, .34]], 1.1, .9); }, mira: -.10, mano: [.075, .385, .375], n: [0, .05, 1], dedos: [-.22, -1, .03], codo: [1, .35, -.45], alza: .15, abre: .75 },
  llamador: { cuerpo(E) { E.cadera(0, BANCO.alto + .105, BANCO.z); derecho(E, .16); piernas(E, [[.27, .36], [-.29, .30, .15]], .75, .5); }, mira: .10, mano: [.085, .796, .265], n: [0, 1, .17], dedos: [-.28, -.10, 1], codo: [.9, -.35, -.5] },
  repicador: { cuerpo(E) { E.cadera(0, BANCO.alto + .105, BANCO.z); derecho(E, .40); piernas(E, [[.25, .42], [-.26, .36]], .75, .5); }, mira: -.02, mano: [.070, .640, .270], n: [0, 1, .17], dedos: [-.25, -.10, 1], codo: [.9, -.1, -.5], alza: .13 },
};
const toca = (E, k, iz, de) => { const t = TOCAN[k]; t.cuerpo(E); cabeza(E, t.mira, 0); golpea(E, '_l', iz, t); golpea(E, '_r', de, t); };
// de lejos: la derecha cae en cada pulso y la izquierda en el medio
const baja = t => { t -= Math.floor(t); return Math.pow(sin(PI * Math.pow(t, .75)), 1.2); };
// de pie, con las rodillas flojas, la cadera que va y viene y los pies descalzos que casi no dejan el piso. pies: [x, z, cuanto lo levanta, cuanto sube el talon]
function baila(E, { x, y, z, rueda, gira, dobla, pies }) {
  E.cadera(x, y, z); E.gira('pelvis', Z, rueda); E.gira('pelvis', Y, gira); E.gira('pelvis', X, dobla * .5); for (const [n, k] of [['spine_01', .5], ['spine_02', .35], ['spine_03', .25]]) { E.gira(n, Z, -rueda * k); E.gira(n, Y, -gira * k * 1.1); E.gira(n, X, dobla * .45 * k); }
  LADOS.forEach((l, i) => { const [a, b, u = 0, t = 0] = pies[i], s = lado(l); E.alcanza('thigh' + l, 'calf' + l, 'foot' + l, V(a, .085 + u + t * .09, b), V(s * .30, .1, 1)); E.apunta('foot' + l, 'ball' + l, V(s * .26, -.42 - t * 1.5, 1)); });
}
// dos compases: un pasito por pulso, a un lado y al otro, y la cadera que lo sigue (Concolorcorvo: "los mas deshonestos meneos": mueven la barriga y las caderas)
const paso = t => { const b = t * 8, s = sin(b * PI + .2), c = cos(b * PI + .2), dos = sin(b * TAU), va = k => max(0, sin((b + k) * PI)) ** 1.5; return { b, s, c, dos, iz: va(0), de: va(1) }; };
export const GESTOS = {
  Tambor_Macu: [PULSO * 4, (E, t) => toca(E, 'macu', baja(t * 4 + .5), baja(t * 4))], Tambor_Llama: [PULSO * 4, (E, t) => toca(E, 'llamador', baja(t * 8 + .5), baja(t * 8))], Tambor_Repica: [PULSO * 4, (E, t) => toca(E, 'repicador', baja(t * 8 + .5), baja(t * 8))],
  // ella: una mano le tiene la pollera y la otra en la cintura; en el segundo compas cambia
  Baila_Ella: [PULSO * 8, (E, t) => { const { s, c, dos, iz, de } = paso(t), u = .5 - .5 * cos(t * TAU), w = sin(t * TAU);
    baila(E, { x: .045 * s, y: .885 - .016 * dos, z: .012 * c, rueda: .13 * s, gira: .16 * c, dobla: .10, pies: [[.105 + .03 * s, .05 + .03 * w, .03 * iz, iz * .6], [-.105 + .03 * s, -.03 - .03 * w, .03 * de, de * .6]] }); cabeza(E, .04 + .03 * dos, .12 * w, -.06 * s);
    for (const l of LADOS) { const e = lado(l), k = l === '_l' ? u : 1 - u; brazo(E, l, V(e * .215 + .045 * s, .985 - .01 * dos, .06).lerp(V(e * (.40 + .03 * s * e), .80 + .05 * sin(t * 4 * TAU), .16 + .05 * c), k), V(e, -.1 + k * .2, -.55), V(-e * .55, -.75, .55).lerp(V(e * .15, -.85, .45), k), V(-e * .6, -.1, -.8).lerp(V(-e, -.1, .2), k), .35 + .35 * k, .2); } }],
  // el: mas abajo, los codos afuera y los brazos sueltos que acompañan
  Baila_El: [PULSO * 8, (E, t) => { const { s, c, dos, iz, de } = paso(t), w = sin(t * TAU), h = .5 - .5 * cos(t * TAU);
    baila(E, { x: .05 * s, y: .845 - .02 * dos - .03 * h, z: -.02 + .012 * c, rueda: .11 * s, gira: .20 * c, dobla: .13 + .07 * h, pies: [[.14 + .03 * s, .07 + .04 * w, .045 * iz, iz * .7], [-.14 + .03 * s, -.05 - .04 * w, .045 * de, de * .7]] }); cabeza(E, -.12 + .05 * dos, .16 * w, -.07 * s);
    for (const l of LADOS) { const e = lado(l), a = e * s; brazo(E, l, V(e * (.36 + .05 * a + .08 * h), 1.03 + .04 * dos * e + .11 * a + .12 * h, .20 + .07 * c * e), V(e, .1, -.5), V(-e * .35, .25 + .3 * a, 1), V(-e * .35, -.9, .1), .35, .2); } }],
  // los que miran: el cuerpo que se mece y la cabeza que lleva el pulso
  Candombe_Mece: [PULSO * 8, (E, t) => { const { s, c, dos } = paso(t), w = sin(t * TAU); baila(E, { x: .030 * s, y: .905 - .007 * dos, z: 0, rueda: .05 * s, gira: .04 * c, dobla: .03, pies: [[.11, .03, 0, max(0, -s) * .14], [-.11, -.02, 0, max(0, s) * .14]] }); cabeza(E, .03 + .045 * dos, .18 * w, -.03 * s);
    for (const l of LADOS) { const e = lado(l); brazo(E, l, V(e * .255 + .02 * s, .855, .05 + .035 * c * e), V(e * .6, -.1, -1), V(-e * .05, -1, .22), V(-e, -.05, .1), .30, .1); } }],
  Candombe_Jarra: [PULSO * 8, (E, t) => { const { s, c, dos } = paso(t), w = cos(t * TAU); baila(E, { x: -.035 + .018 * s, y: .900 - .006 * dos, z: 0, rueda: -.05 + .03 * s, gira: .05 * c, dobla: .02, pies: [[.15, .09, 0, max(0, s) * .25], [-.10, -.03]] }); cabeza(E, .02 + .05 * dos, .16 * w, .03 * s);
    brazo(E, '_r', V(-.225 + .018 * s, .985, .05), V(-1, -.05, -.55), V(.55, -.75, .55), V(.6, -.1, -.8), .35, .2); brazo(E, '_l', V(.26 + .01 * s, .855, .07), V(.6, -.1, -1), V(-.05, -1, .25), V(-1, -.05, .1), .30, .1); }],
};
export const DE = { negro: Object.keys(GESTOS).filter(n => n !== 'Baila_Ella'), negra: ['Baila_Ella', 'Candombe_Mece', 'Candombe_Jarra'] }; // quien usa cada uno
// las alturas de las manos, para que candombe.js las siga golpe a golpe: la vuelta entera va de apoyadas (0) a arriba (la mitad), y vuelve
export const ALTURAS = 12, alzar = k => ({ Alza: [ALTURAS * 2 / 12, (E, t) => { const h = 1 - Math.abs(2 * t - 1); toca(E, k, h, h); }] });
export const BRAZOS = ['upperarm', 'lowerarm', 'hand'];
