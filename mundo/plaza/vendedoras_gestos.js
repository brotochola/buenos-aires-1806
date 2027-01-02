// Los gestos de las que venden sentadas en el suelo del mercado (vendedoras.js): esperar, acomodar lo suyo, pararse de golpe, gritar con los brazos en alto, amenazar, agarrarse la cabeza y volver a sentarse.
// Se arman al cargar con las herramientas de mundo/pulperia/posturas.js, como los de la taba (mundo/oeste/taba_gestos.js), y quedan como una animacion mas de cada cuerpo.
// Ejes de la persona: x = su izquierda, y = arriba, z = adelante, en metros. s: segundos desde que empezo
import { V, X, Y, Z, curva, pulso, cabeza, brazo } from '../pulperia/posturas.js';
const { sin } = Math, lado = l => l === '_l' ? 1 : -1, TAU = Math.PI * 2;

const tronco = (E, dobla, gira = 0, ladea = 0) => { for (const [n, k] of [['spine_01', .40], ['spine_02', .33], ['spine_03', .27]]) { E.gira(n, X, dobla * k); E.gira(n, Y, gira * k); E.gira(n, Z, ladea * k); } };
// sentada sobre los talones, con las rodillas adelante. alza: 0 sentada, 1 erguida sobre las rodillas
function rodillas(E, alza, dobla, gira = 0, x = 0, ladea = 0) {
  E.cadera(x, .285 + .225 * alza, -.13 + .13 * alza); E.gira('pelvis', X, .06); tronco(E, dobla, gira, ladea);
  ['_l', '_r'].forEach((l, i) => { const s = lado(l); E.alcanza('thigh' + l, 'calf' + l, 'foot' + l, V(s * .085, .075, -.28 - .08 * alza), V(s * .10, -.45 - .5 * alza, 1)); E.apunta('foot' + l, 'ball' + l, V(-s * .15, -.25, -1)); });
}
// parada. pies: [x, z, cuanto lo levanta]
function parada(E, [x, y, z], dobla, gira, pies, ladea = 0) {
  E.cadera(x, y, z); E.gira('pelvis', X, dobla * .35); E.gira('pelvis', Y, gira * .3); tronco(E, dobla * .65, gira * .7, ladea);
  ['_l', '_r'].forEach((l, i) => { const [a, b, c = 0] = pies[i], s = lado(l); E.alcanza('thigh' + l, 'calf' + l, 'foot' + l, V(a, .085 + c, b), V(s * .14, .1, 1)); E.apunta('foot' + l, 'ball' + l, V(s * .22, -.42 - c * 2, 1)); });
}
const falda = (E, l, o = 0) => { const s = lado(l); return [V(s * .115, .405 + o, .185), V(s, .1, -.35), V(-s * .42, -.28, .9), V(-s * .05, -1, -.25)]; }; // la mano apoyada en el muslo, sentada
const suelta = l => { const s = lado(l); return [V(s * .27, .84, .06), V(s * .6, -.2, -1), V(-s * .05, -1, .18), V(-s, -.05, .1)]; };                 // y al costado, parada
const alto = (l, s, o) => { const q = lado(l); return [V(q * (.30 + .05 * sin(s * 11 + q)), 1.0 + o + .045 * sin(s * 13 + q * .7), .16 + .05 * sin(s * 12)), V(q, -.15, -.25), V(q * .18, 1, -.05), V(-q * .25, .05, 1)]; }; // en alto, sacudiendose. o: alto del hombro
const mezcla = (a, b, k) => a.map((v, i) => v.clone().lerp(b[i], k));
const pon = (E, l, p, cierra = .25, pulgar = .1) => brazo(E, l, ...p, cierra, pulgar);

export const SUBE = 1.1, BAJA = 1.7, COLA = .45; // lo que tardan en pararse y en volver a sentarse. COLA: lo que se quedan asi al final, mientras entra el gesto que sigue. Sin eso la animacion volvia a empezar y se hundian un instante
const PIE = [[.13, .17], [-.13, .03]], CAD = [0, .905, .08]; // como quedan paradas
// de sentada a parada: primero sube sobre las rodillas, adelanta el pie izquierdo, se empuja y arrima el otro. k: de 0 a 1
function seLevanta(E, k, brazos) {
  const y = curva(k, [[0, .285], [.25, .50], [.5, .56], [.8, .84], [1, CAD[1]]]), z = curva(k, [[0, -.13], [.25, 0], [.5, .05], [1, CAD[2]]]), dobla = curva(k, [[0, .10], [.3, .24], [.55, .46], [.85, .16], [1, .05]]);
  E.cadera(0, y, z); E.gira('pelvis', X, .06 * (1 - k) + dobla * .3); tronco(E, dobla * .7);
  const pl = pulso(k, .18, .32, .36, .48), el = curva(k, [[0, -.28], [.2, -.30], [.45, .24], [1, PIE[0][1]]]), er = curva(k, [[0, -.28], [.3, -.36], [.62, -.32], [.9, PIE[1][1]], [1, PIE[1][1]]]), pr = pulso(k, .6, .72, .78, .92), fl = Math.min(1, Math.max(0, (k - .2) / .22)), fr = Math.min(1, Math.max(0, (k - .62) / .28));
  E.alcanza('thigh_l', 'calf_l', 'foot_l', V(.085 + .045 * fl, .075 + .01 * fl + .10 * pl, el), V(.12, -.5 + 1.1 * fl, 1)); E.apunta('foot_l', 'ball_l', V(-.15 + .37 * fl, -.25 - .17 * fl, -1 + 2 * fl).add(V(0, -.6 * Math.sin(fl * Math.PI), 0)));
  E.alcanza('thigh_r', 'calf_r', 'foot_r', V(-.085 - .045 * fr, .075 + .01 * fr + .05 * pr, er), V(-.12, -.6 + .7 * fr, 1)); E.apunta('foot_r', 'ball_r', V(.15 - .37 * fr, -.25 - .17 * fr, -1 + 2 * fr).add(V(0, -.8 * Math.sin(fr * Math.PI), 0)));
  cabeza(E, -.05 - dobla * .7); brazos(k, y);
}

export const GESTOS = {
  // espera: las manos en la falda, mira a un lado y al otro, y cada tanto acomoda lo que vende
  Vende_Espera: [14, (E, t) => {
    const o = sin(t * TAU), p = sin(t * TAU * 3 + 1), arregla = pulso(t, .52, .58, .70, .77), otra = pulso(t, .60, .64, .70, .76), mira = pulso(t, .10, .15, .24, .30) - pulso(t, .34, .39, .46, .51);
    rodillas(E, .03 * arregla, .10 + .015 * p + .42 * arregla, .10 * mira, .008 * o); cabeza(E, .06 + .10 * arregla, .55 * mira + .08 * o * (1 - arregla), .03 * o);
    const M = V(-.10 + .07 * sin(t * TAU * 9), .20, .60 + .03 * sin(t * TAU * 11)); pon(E, '_r', mezcla(falda(E, '_r', .004 * p), [M, V(-1, .3, -.2), V(.25, -.55, .8), V(.1, -.8, -.55)], arregla), .30 - .05 * arregla);
    pon(E, '_l', mezcla(falda(E, '_l', .004 * p), [V(.16, .21, .58 + .03 * sin(t * TAU * 10)), V(1, .3, -.2), V(-.25, -.55, .8), V(-.1, -.8, -.55)], otra), .30);
  }],
  // ofrece: muestra con la palma hacia arriba lo que tiene adelante y mira al que pasa
  Vende_Ofrece: [7, (E, t) => {
    const a = pulso(t, .08, .18, .44, .54), b = pulso(t, .58, .66, .80, .90), o = sin(t * TAU * 2); rodillas(E, 0, .12 + .10 * a + .06 * b, .10 * a - .08 * b); cabeza(E, -.12 * (a + b) + .05, .06 * o, .05 * a - .05 * b);
    pon(E, '_r', mezcla(falda(E, '_r'), [V(-.22 + .07 * sin(t * TAU * 5), .47 + .02 * o, .46), V(-1, -.5, -.3), V(-.15, .05, 1), V(.1, 1, .1)], a), .22); pon(E, '_l', mezcla(falda(E, '_l'), [V(.24 + .05 * sin(t * TAU * 5), .50 + .02 * o, .42), V(1, -.5, -.3), V(.25, .10, 1), V(-.1, 1, .1)], b), .22);
  }],
  // se queja sin pararse: se endereza, levanta los brazos abiertos y los deja caer en la falda
  Vende_Queja: [2.9, (E, t) => {
    const s = t * 2.9, a = pulso(s, .05, .38, 1.35, 1.95), g = pulso(s, 2.0, 2.15, 2.2, 2.5); rodillas(E, .45 * a, .10 - .12 * a, .10 * sin(s * 3) * a); cabeza(E, -.16 * a + .10 * g, .16 * sin(s * 5) * a, .06 * a);
    for (const l of ['_l', '_r']) { const q = lado(l); pon(E, l, mezcla(falda(E, l), [V(q * .42, 1.08 + .05 * sin(s * 9 + q), .26), V(q, -.7, -.3), V(q * .45, .75, .45), V(-q * .25, .55, .6)], a), .18); }
  }],
  // se para de golpe
  Vende_Levanta: [SUBE + COLA, (E, t) => seLevanta(E, Math.min(1, t * (1 + COLA / SUBE)), k => { const a = pulso(k, .45, 1, 2, 3), q = pulso(k, .05, .3, .55, .8);
    for (const l of ['_l', '_r']) { const m = mezcla(falda(E, l, .30 * Math.min(1, k * 2)), [V(lado(l) * .17, .62, .36), V(lado(l), .1, -.4), V(-lado(l) * .1, -.6, .8), V(0, -.9, -.4)], q); pon(E, l, mezcla(m, alto(l, 0, .70), a), .25 + .4 * a); } })],
  // los dos brazos en alto, sacudiendolos, con el cuerpo que acompaña
  Vende_Grita: [2.6, (E, t) => {
    const s = t * 2.6, w = TAU / 2.6, hunde = .5 + .5 * sin(s * w * 4), adel = .5 + .5 * sin(s * w * 2), paso = pulso(t, .05, .14, .18, .28), vuelve = pulso(t, .55, .64, .68, .78), ad = pulso(t, .10, .26, .58, .74);
    parada(E, [.02 * sin(s * w), .90 - .022 * hunde, .08 + .05 * ad], -.02 + .10 * adel, .14 * sin(s * w), [[.13, .17 + .10 * ad, .045 * (paso + vuelve)], [-.14, .03]]); cabeza(E, -.14 + .07 * hunde, .12 * sin(s * w * 2), .07 * sin(s * w * 3));
    for (const l of ['_l', '_r']) { const q = lado(l), f = q > 0 ? 0 : .9; pon(E, l, [V(q * (.33 + .07 * sin(s * w * 5 + f)), 1.74 + .075 * sin(s * w * 5 + f + 1), .15 + .09 * sin(s * w * 5 + f)), V(q, -.15, -.25), V(q * .25, 1, .12), V(-q * .35, .1, 1)], .30 + .18 * sin(s * w * 5 + f), .1); }
  }],
  // amenaza: un puño que va y viene, y la otra mano en la cintura
  Vende_Amenaza: [2.6, (E, t) => {
    const s = t * 2.6, w = TAU / 2.6, g = sin(s * w * 6), e = pulso(t, 0, .12, .80, .98); parada(E, [0, .897, .09], .10 + .05 * e, .22 + .05 * g, [[.13, .20], [-.14, .02]]); cabeza(E, -.10, -.18 + .05 * g, .05);
    pon(E, '_r', [V(-.26, 1.50 + .07 * g, .34 + .10 * g), V(-1, -.7, -.1), V(.05, .95, .45 + .25 * g), V(.55, -.35, .75)], 1.25, .6); pon(E, '_l', [V(.235, 1.0, .02), V(1, .2, -.75), V(-.55, -.45, .6), V(-.85, .1, -.45)], .5, .2);
  }],
  // mira el desparramo: se agarra la cabeza y la mueve
  Vende_Lamenta: [3.4, (E, t) => {
    const s = t * 3.4, w = TAU / 3.4, a = pulso(t, 0, .14, .62, .80), b = pulso(t, .66, .80, .86, 1); parada(E, [.025 * sin(s * w * 2), .895, .06], .14 + .12 * b, .16 * sin(s * w), [PIE[0], PIE[1]], .05 * sin(s * w * 2)); cabeza(E, .22 + .05 * b, .20 * sin(s * w * 3), .07 * sin(s * w * 2)); const T = E.pos('head', V());
    for (const l of ['_l', '_r']) { const q = lado(l); pon(E, l, mezcla(mezcla(suelta(l), [V(T.x + q * .125, T.y + .125, T.z + .045), V(q, -.15, .25), V(-q * .7, .62, .05), V(-q * .45, -.75, .1)], a), [V(q * .36, 1.02, .30), V(q, -.5, -.4), V(q * .35, .0, 1), V(0, 1, .15)], b), .28); }
  }],
  // y vuelve a sentarse, rezongando
  Vende_Sienta: [BAJA + COLA, (E, t) => seLevanta(E, 1 - Math.min(1, t * (1 + COLA / BAJA)), k => { for (const l of ['_l', '_r']) pon(E, l, mezcla(falda(E, l, .30 * Math.min(1, k * 2)), suelta(l), pulso(k, .35, .8, 2, 3)), .3); })],
};
