// Lo que esta tirado por el campo y se puede mover: las piedras, los leños y los huesos de al lado de los ranchos, y la carga, los troncos de sentarse y los trastos de las paradas.
// Tienen que sentirse pesados (Facundo, 2/1/2027). Lo que llega a la rodilla frena al que camina y se empuja despacio (plaza/pesados.js). Lo que esta a ras del suelo se patea: una piedra rueda un metro, un leño apenas se cruza, y el que se los lleva por delante corriendo trastabilla.
// Lo leen el hilo de la fisica (ponTirados) y el de dibujo (tirados_dibujo.js). No usa three.js.
import { suelo } from '../../src/terreno.js';
import { MASA, ponPeso } from '../plaza/pesados.js';
const { sin, cos, min, max, sqrt, abs } = Math;
const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c); // la de Math pide memoria cada vez que se la llama
// kg: lo que pesa a tamaño natural. h: medio tamaño; c: donde tiene el medio. bajo: se pisa y se patea, no frena como una pared. forma: palo (acostado a lo largo de x), tarro (parado) o, si no dice, caja
// Las medidas las da prototipos/taller/cosas_de_rancho.mjs. El peso de las piedras, a 2,6 kilos el litro; el de los leños, a 700 gramos
export const CLASE = {
  leno1: { kg: 13, h: [.488, .089, .092], c: [0, .089, .007], bajo: 1, forma: 'palo' }, leno3: { kg: 12, h: [.478, .079, .094], c: [0, .079, 0], bajo: 1, forma: 'palo' }, leno5: { kg: 9, h: [.492, .065, .071], c: [0, .065, 0], bajo: 1, forma: 'palo' },
  piedra1: { kg: 2.9, h: [.074, .053, .072], c: [.01, .054, .006], bajo: 1 }, piedra3: { kg: 3.2, h: [.070, .051, .089], c: [.002, .051, .002], bajo: 1 }, piedra5: { kg: 4.2, h: [.098, .054, .079], c: [-.01, .054, -.001], bajo: 1 },
  piedron1: { kg: 13, h: [.119, .067, .157], c: [-.016, .067, -.007], bajo: 1 }, hueso: { kg: 4, h: [.304, .175, .213], c: [0, .175, 0], bajo: 1 }, // el craneo de vaca con guampas de los ranchos
  craneo: { h: [.214, .213, .261], c: [0, .213, 0], bajo: 1 }, soga: { h: [.254, .191, .203], c: [0, .189, 0], bajo: 1, forma: 'tarro' },
  tronco: { h: [.429, .178, .178], c: [0, .178, .017], forma: 'palo' }, barril: { h: [.404, .475, .412], c: [0, .475, 0], forma: 'tarro' }, barrica: { h: [.341, .424, .341], c: [0, .424, 0], forma: 'tarro' }, cajon: { h: [.43, .182, .212], c: [0, .182, 0] }, balde: { h: [.274, .157, .274], c: [0, .157, 0], forma: 'tarro' }, canasta: { h: [.310, .096, .237], c: [0, .095, 0] },
  tinaja: { h: [.173, .261, .172], c: [0, .260, 0], forma: 'tarro' }, olla: { h: [.211, .183, .208], c: [0, .182, 0], forma: 'tarro' }, banco: { h: [.181, .221, .194], c: [0, .219, 0] }, trigo: { h: [.214, .428, .199], c: [0, .420, 0] },
}; for (const n in CLASE) CLASE[n].kg ??= MASA[n];
// un monton de al lado de un rancho: [que, corrido x, alto, corrido z, giro, tamaño, vuelco]. Es el mismo desorden que antes era una sola malla
const MONTON = [['hueso', .2, -.03, .1, .7, .95, .25], ['leno3', -1.1, -.03, .5, .4, 1.1], ['leno1', -1.35, -.03, .05, 1.3, .9], ['leno5', 1.3, -.03, -.9, 2.4, .9], ['piedra1', .9, -.02, .8, 1, 1.3], ['piedra3', 1.15, -.02, .55, 2, 1.1], ['piedra5', -.4, -.02, -1.0, .3, 1.4], ['piedron1', -.75, -.04, -1.15, 1.7, 1.5], ['piedra1', -.2, -.02, 1.3, 3, 1.1]];
// ---------- la lista: la misma y en el mismo orden para los dos hilos. N: cuantas; que: el nombre de cada una; P: donde descansa (x y z y cuaternion); E: su tamaño ----------
export function arma(basuras, cosas, alto = suelo) { // basuras: [x, z, giro]; cosas: [x, z, giro, que, tamaño, alto, vuelco]
  const N = basuras.length * MONTON.length + cosas.length, que = new Array(N), P = new Float32Array(N * 7), E = new Float32Array(N); let n = 0;
  const pon = (q, x, y, z, g, e, v) => { const a = sin(v / 2), b = cos(v / 2), c = sin(g / 2), d = cos(g / 2); que[n] = q; E[n] = e; P.set([x, y, z, a * d, b * c, -a * c, b * d], n++ * 7); }; // el mismo giro que THREE.Euler(v, g, 0, 'YXZ')
  for (const [x, z, g] of basuras) { const s = sin(g), c = cos(g); for (const [q, a, y, b, h, e, v = 0] of MONTON) { const u = x + a * c + b * s, w = z - a * s + b * c; pon(q, u, alto(u, w) + y, w, g + h, e, v); } }
  for (const [x, z, g, q, e, y = 0, v = 0] of cosas) pon(q, x, alto(x, z) + y, z, g, e, v); return { N, que, P, E };
}
// la del juego: lo de al lado de los ranchos (campo.js) y lo de las paradas (paradas.js). Primero tiene que haber llegado cargaCampo()
export const delCampo = (basuras, paradas) => arma(basuras, paradas.flatMap(r => r.cosas.filter(c => CLASE[c[3]])));

export const MAXT = 128, LARGO = 1 + MAXT * 8; // la columna que escribe la fisica: un numero que cambia cada vez que algo se movio, y por cada cuerpo: cual es (mas uno) y x y z y cuaternion
const CERCA = 30, LEJOS = 48, PIE = 6.5;
const G_PIEZA = 0x0002 << 16 | 0xfffb; // como lo del mercado (plaza/patadas.js): lo que esta a ras del suelo no le hace de pared al que camina
// L: la lista. Solo tienen cuerpo las que estan cerca del que camina, y nacen dormidas: no cuestan nada hasta que alguien las toca. Donde queda cada una se recuerda mientras dure la partida
export function ponTirados(RAPIER, mundo, L, F = new Float32Array(LARGO)) {
  if (F.length !== LARGO) throw new Error('La columna de lo tirado tiene que medir ' + LARGO);
  const C = RAPIER.ColliderDesc, B = RAPIER.RigidBodyDesc, { N, que, E } = L, P = L.P.slice(), donde = new Int16Array(N).fill(-1), cuerpo = new Array(MAXT).fill(null), cual = new Int32Array(MAXT).fill(-1), espera = new Uint8Array(MAXT), v = { x: 0, y: 0, z: 0 }, w = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0, w: 1 }, pt = { x: 0, y: 0, z: 0 }; let vivos = 0;
  const MOLDE = B.dynamic().setSleeping(true).setLinearDamping(.35).setAngularDamping(2.4), toca = () => { F[0] = F[0] % 1e6 + 1; }, kg = i => CLASE[que[i]].kg * E[i] ** 3;
  function nace(i) { const s = cuerpo.indexOf(null); if (s < 0) return; const t = CLASE[que[i]], e = E[i], k = i * 7, [hx, hy, hz] = t.h; q.x = P[k + 3]; q.y = P[k + 4]; q.z = P[k + 5]; q.w = P[k + 6]; const b = cuerpo[s] = mundo.createRigidBody(MOLDE.setTranslation(P[k], P[k + 1], P[k + 2]).setRotation(q));
    const r = (hy + hz) / 2, o = t.forma === 'palo' ? C.cylinder(hx * e, r * e).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }) : t.forma === 'tarro' ? C.cylinder(hy * e, (hx + hz) / 2 * e) : t.bajo ? C.roundCuboid(hx * e * .7, hy * e * .7, hz * e * .7, hy * e * .3) : C.cuboid(hx * e, hy * e, hz * e);
    o.setTranslation(t.c[0] * e, t.c[1] * e, t.c[2] * e).setMass(kg(i)).setFriction(.8).setRestitution(.06); if (t.bajo) o.setCollisionGroups(G_PIEZA); mundo.createCollider(o, b); ponPeso(b, que[i], hy * 2 * e); cual[s] = i; donde[i] = s; espera[s] = 0; F[1 + s * 8] = i + 1; for (let c = 0; c < 7; c++) F[2 + s * 8 + c] = P[k + c]; vivos++; }
  function muere(s) { mundo.removeRigidBody(cuerpo[s]); cuerpo[s] = null; donde[cual[s]] = -1; cual[s] = -1; F[1 + s * 8] = 0; vivos--; }
  return { F, P, cuerpo, cual, get vivos() { return vivos; },
    // cada tantos metros que se camina: cuales tienen cuerpo
    cerca(x, z) { let hubo = false; for (let s = 0; s < MAXT; s++) if (cuerpo[s]) { const k = cual[s] * 7; if (hypot(P[k] - x, P[k + 2] - z) > LEJOS) { muere(s); hubo = true; } } for (let i = 0, k = 0; i < N; i++, k += 7) if (donde[i] < 0 && abs(P[k] - x) < CERCA && abs(P[k + 2] - z) < CERCA) { nace(i); hubo = true; } if (hubo) toca(); },
    // antes de cada paso. Devuelve que parte de la velocidad le queda al que camina
    paso(x, y, z, vx, vz, anda) { const sp = hypot(vx, vz); if (!vivos || !anda || sp < .25) return 1; const corre = min(1, sp / 5.8), ux = vx / sp, uz = vz / sp; let queda = 1;
      for (let s = 0; s < MAXT; s++) { if (!cuerpo[s]) continue; if (espera[s]) { espera[s]--; continue; } const i = cual[s], t = CLASE[que[i]], k = i * 7; if (!t.bajo) continue; const a = P[k] - x, b = P[k + 2] - z; if (a * a + b * b > 1.2 || P[k + 1] > y + .35 || P[k + 1] < y - .35) continue;
        const qx = P[k + 3], qy = P[k + 4], qz = P[k + 5], qw = P[k + 6], ex = 1 - 2 * (qy * qy + qz * qz), ez = 2 * (qx * qz - qy * qw), largo = t.h[0] * E[i], m = max(-largo, min(largo, -(a * ex + b * ez))), px = a + ex * m, pz = b + ez * m, d = hypot(px, pz); if (d > .22 + t.h[2] * E[i]) continue; // el punto de la cosa que esta mas cerca del pie
        const ox = d > .03 ? px / d : ux, oz = d > .03 ? pz / d : uz, ade = ux * ox + uz * oz; if (ade < .1) continue; const pesa = kg(i), f = PIE / (PIE + pesa), c = cuerpo[s], l = c.linvel(v); if (l.x * ux + l.z * uz > sp * .5) continue;
        const J = pesa * sp * f * (.45 + .30 * corre); v.x = (ux * .6 + ox * .4) * J; v.z = (uz * .6 + oz * .4) * J; v.y = pesa < 8 ? J * .10 * corre : 0; pt.x = x + px; pt.z = z + pz; pt.y = P[k + 1] + t.c[1] * E[i] * 1.3; c.applyImpulseAtPoint(v, pt, true); espera[s] = corre > .6 ? 14 : 22;
        queda = min(queda, 1 - min(.72, (.10 + pesa * .034) * (.55 + .45 * corre))); } // trastabilla: una piedra le saca una quinta parte de la velocidad, un leño la mitad
      return queda; },
    // despues de cada paso: solo lo que se esta moviendo
    lee() { if (!vivos) return; let hubo = false; for (let s = 0; s < MAXT; s++) { const b = cuerpo[s]; if (!b || b.isSleeping()) continue; hubo = true; const k = cual[s] * 7, o = 2 + s * 8, p = b.translation(v), g = b.rotation(q); P[k] = F[o] = p.x; P[k + 1] = F[o + 1] = p.y; P[k + 2] = F[o + 2] = p.z; P[k + 3] = F[o + 3] = g.x; P[k + 4] = F[o + 4] = g.y; P[k + 5] = F[o + 5] = g.z; P[k + 6] = F[o + 6] = g.w; } if (hubo) toca(); } };
}
