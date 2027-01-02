// Los gestos del puerto (puerto.js): remar, aguantar el remo parado, llevar el timon, ir sentado en el bote, cargar un bulto al hombro, caminar con el, dejarlo y pasarlo de mano en mano.
// Se arman al cargar con las herramientas de mundo/pulperia/posturas.js. De que fuente sale cada cosa: docs/referencias/puerto.md
// Ejes de la persona: x = su izquierda, y = arriba, z = adelante, en metros
import { V, X, Y, Z, curva, pulso, suave, cabeza, brazo, sienta } from '../pulperia/posturas.js';
import { planta } from '../oeste/taba_gestos.js';
const { sin, cos, PI } = Math, TAU = PI * 2, lado = l => l === '_l' ? 1 : -1;

// ---------- el remo. Va apoyado en la borda: una punta la llevan las manos y la otra entra al agua ----------
// El mismo calculo mueve las manos (aca, al cargar) y el remo (puerto.js, en cada cuadro). Medidas en ejes del bote: a lo ancho, para arriba desde el agua, y de la popa a la proa
export const REMO = { borda: .95, alto: .78, dentro: .74, largo: 3.1, dura: 2.9, piso: .05, asiento: .36, atras: .5 }; // dentro: cuanto del remo queda del lado del que rema. asiento: a cuanto del medio se sienta. atras: la borda donde apoya, hacia la popa de donde esta sentado
// que tan girado va en el momento t (0 a 1): o[0], de atras hacia adelante; o[1], cuanto levanta el puño. De 0 a .42 la pala va en el agua
export function palada(t, o) { const k = t < .42 ? suave(t / .42) : 1 - suave((t - .42) / .58), hunde = t < .04 ? .5 + t / .08 : t < .40 ? 1 : t < .48 ? 1 - (t - .40) / .08 : t > .95 ? (t - .95) / .1 : 0; o[0] = -.44 + .80 * k; o[1] = .17 + .23 * hunde; return o; }
const P = [0, 0], puño = (s, r) => { const c = cos(P[1]), x = REMO.borda - r * c * cos(P[0]); return V(-s * (x - REMO.asiento), REMO.alto + r * sin(P[1]) - REMO.piso, REMO.atras - r * c * sin(P[0])); }; // donde queda el remo a r metros de la borda, visto por el que rema, que mira para atras
const rema = s => (E, t) => {
  palada(t, P); const va = (P[0] + .44) / .80, a = puño(s, REMO.dentro - .05), b = puño(s, REMO.dentro - .34), [izq, der] = s > 0 ? [a, b] : [b, a];
  sienta(E, .41, { pies: [[.13, .50], [-.13, .50]], agacha: .46 - .62 * va, echa: -.02 }); cabeza(E, -.10 + .30 * va * .5, 0);
  for (const [l, H] of [['_l', izq], ['_r', der]]) brazo(E, l, H.add(V(0, .035, -.085)), V(lado(l) * .55, -.75, -.35), V(-lado(l) * .10, -.25, 1), V(0, -1, -.25), .95, .5);
};
// los remos en alto, mientras suben y bajan los pasajeros: asi los dibuja Vidal
const alto = (E, t) => { const o = sin(t * TAU) * .012; sienta(E, .41, { pies: [[.15, .44], [-.15, .46]], agacha: .06, echa: -.02 }); cabeza(E, -.02, .25 * sin(t * TAU)); for (const [l, y] of [['_l', .66], ['_r', .92]]) brazo(E, l, V(lado(l) * .045 + o, y, .245), V(lado(l), -.55, -.2), V(-lado(l) * .25, .15, 1), V(-lado(l), 0, .2), 1.0, .5); };

// ---------- el bulto al hombro derecho ----------
const alHombro = (E, k = 1, izq = 0) => { // k: cuanto falta para tenerlo arriba. izq: la mano izquierda ayuda
  const H = E.pos('head', V()); brazo(E, '_r', V(-.235, 1.02, .42).lerp(H.clone().add(V(-.20, .13, .215)), k), V(-1, -.9, .25), V(.1, -.2, 1).lerp(V(.15, .55, -.55), k), V(.9, 0, .1).lerp(V(.15, -.75, -.5), k), .35, .1);
  if (izq > 0) brazo(E, '_l', E.pos('hand_l', V()).lerp(V(.16, 1.02, .42).lerp(H.clone().add(V(-.07, .01, .26)), k), izq), V(1, -.9, 0), V(-.3, -.1, 1).lerp(V(-.9, .35, .2), k), V(-.9, .1, 0).lerp(V(-.2, .1, -1), k), .3, .1); };
const torcido = E => { E.gira('spine_02', Z, -.07); E.gira('spine_03', X, .07); E.gira('neck_01', Z, -.12); E.gira('head', Z, -.06); }; // el cuerpo se va para el lado contrario y el cuello le hace lugar
// s: de 0 (las manos en el bulto) a 1 (ya lo tiene al hombro). desde: a que altura estaba
function alza(E, s, desde) {
  const baja = desde < .8 ? pulso(s, 0, .28, .36, .74) : 0, hunde = .36 * baja, dobla = .06 + 1.02 * baja + .14 * pulso(s, 0, .2, .3, .6), k = suave(Math.min(1, Math.max(0, (s - .46) / .40))), M = V(0, curva(s, [[0, .85], [.28, desde], [.36, desde], [.60, 1.10], [1, 1.25]]), curva(s, [[0, .30], [.28, .52], [.36, .50], [.60, .36], [1, .34]]));
  planta(E, [0, .912 - hunde, -.17 * baja], dobla, 0, [[.16, .10], [-.16, -.10, 0, .5 * baja]]); cabeza(E, -.35 * baja, 0); if (k > 0) { E.gira('spine_02', Z, -.07 * k); E.gira('neck_01', Z, -.12 * k); }
  if (k <= 0) for (const l of ['_l', '_r']) brazo(E, l, V(lado(l) * .21, M.y, M.z), V(lado(l), -.5, -.5), V(-lado(l) * .1, -.75 * baja - .2, .8), V(-lado(l), 0, .1), .35, .1);
  else { const H = E.pos('head', V()); brazo(E, '_r', V(-.21, M.y, M.z).lerp(H.clone().add(V(-.20, .13, .215)), k), V(-1, -.9, .25), V(.1, -.2, 1).lerp(V(.15, .55, -.55), k), V(1, 0, .1).lerp(V(.15, -.75, -.5), k), .35, .1);
    const suelta = suave(Math.max(0, (s - .86) / .14)); brazo(E, '_l', V(.21, M.y, M.z).lerp(H.clone().add(V(-.07, -.02, .27)), k).lerp(V(.26, .88, .06), suelta), V(1, -.9, -.2), V(-.1, -.2, 1).lerp(V(-.9, .35, .3), k).lerp(V(0, -1, .15), suelta), V(-1, 0, .1).lerp(V(-.2, .1, -1), k).lerp(V(-1, 0, .1), suelta), .3, .1); }
}
export const ALZA = 2.2, TOMA = 1.7, PASA = 2.8; // segundos que dura cada uno
export const GESTOS = {
  Puerto_RemaA: [REMO.dura, rema(1)], Puerto_RemaB: [REMO.dura, rema(-1)], Puerto_RemoAlto: [6, alto],
  // el patron, a popa: mira adelante, con la izquierda en la caña
  Puerto_Timon: [6, (E, t) => { const o = sin(t * TAU) * .04; sienta(E, .51, { pies: [[.17, .34], [-.15, .42]], agacha: .05, talon: [0, 0] }); E.gira('spine_02', Y, .16); cabeza(E, .02, -.10 + .2 * sin(t * TAU + 1)); brazo(E, '_l', V(.27 + o, .87, -.27), V(.8, .1, -.8), V(.15, -.2, -1), V(0, -1, .1), .7, .3); brazo(E, '_r', V(-.17, .66, .30), V(-1, -.1, -.3), V(.3, -.35, .9), V(.05, -1, -.2), .3, .1); }],
  Puerto_Sentado: [7, (E, t) => { const o = sin(t * TAU); sienta(E, .41, { pies: [[.13, .36], [-.14, .33]], agacha: .13 + .02 * o }); cabeza(E, .03, .22 * o); for (const l of ['_l', '_r']) brazo(E, l, V(lado(l) * .13, .56, .28), V(lado(l), -.1, -.4), V(-lado(l) * .35, -.35, .9), V(0, -1, -.2), .3, .1); }],
  // parado, agarrado de una estaca de la carretilla
  Puerto_Parado: [5, (E, t) => { const o = sin(t * TAU); planta(E, [.015 * o, .90, 0], .04, .05 * o, [[.17, .07], [-.17, -.05]]); cabeza(E, .03, .2 * o); brazo(E, '_l', V(.36, 1.12, .20), V(1, -.8, -.3), V(.25, .1, 1), V(-.6, -.6, 0), .9, .4); brazo(E, '_r', V(-.27, .87, .05), V(-.6, -.2, -1), V(.05, -1, .18), V(1, 0, .1), .3, .1); }],
  Walk_Bulto: [0, E => { torcido(E); alHombro(E); }, 'Walk_Loop'],
  Puerto_Bulto: [4, E => { torcido(E); alHombro(E); }], // quieto, con el bulto encima
  Puerto_Alza: [ALZA, (E, t) => alza(E, t, .28)], Puerto_Baja: [ALZA, (E, t) => alza(E, 1 - t, .28)], Puerto_Toma: [TOMA, (E, t) => alza(E, t, 1.30)], Puerto_Deja: [TOMA, (E, t) => alza(E, 1 - t, 1.30)],
  // uno lo saca de abajo y lo estira, el otro lo recibe: los dos hacen lo mismo al mismo tiempo
  Puerto_Pasa: [PASA, (E, t) => { const va = pulso(t, .12, .42, .58, .88), dobla = .30 - .08 * va; planta(E, [0, .87 + .03 * va, -.06 + .09 * va], dobla, 0, [[.17, .12], [-.17, -.14]]); cabeza(E, .05, 0); for (const l of ['_l', '_r']) brazo(E, l, V(lado(l) * .20, .78 + .28 * va, .36 + .22 * va), V(lado(l), -.6, -.5), V(-lado(l) * .15, -.1, 1), V(-lado(l), .35, 0), .35, .1); }],
};
// a quien le hace falta cada uno: los de la playa y los marineros, todos. Los pasajeros, solo ir sentados y parados
const DE_VIAJE = ['Puerto_Sentado', 'Puerto_Parado']; export const QUIENES = { negro: Object.keys(GESTOS), hombre: Object.keys(GESTOS).filter(n => !/Bulto|Alza|Baja|Toma|Deja/.test(n)), senor: DE_VIAJE, paisano: DE_VIAJE };
