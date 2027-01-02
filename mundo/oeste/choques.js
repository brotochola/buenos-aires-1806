// Con que se choca en el campo. Lo usa el hilo de la fisica: arma y desarma lo que hay alrededor del que camina, para no tener miles de cuerpos en el mundo.
import { suelo, GRILLA, RIO, CINTURA } from '../../src/terreno.js';
import { cargaCampo, pedazo, LADO, PLANTAS, MEMBRILLO, TRONCO, TAPIA, RANCHO, OESTE } from './campo.js';
import { CAJAS } from './pulperia.js';
import { solidos } from './ranchos.js';
import { paradas } from './paradas.js'; import { CLASE } from './tirados.js';
import { PALOMAR } from './palomar.js';
import { llano, alaCosta, hayOrilla, H2 } from './relieve.js';
const T = 24, P = 2.4, FINO = .6, R = 52, CADA = 10; // cuadros de piso de 24 m, con un punto cada 2,4 m, o cada 60 cm si hay una orilla; y lo demas a 52 m a la redonda, revisado cada 10 m que se camina
// medidas de cada cosa: [medio ancho, medio alto, medio fondo, corrido x, alto del centro, corrido z]
const CAJA = { lena: [[.6, .35, .85, 0, .33, 0]], tocon: [[.3, .15, .3, 0, .13, 0]], horno: [[1.0, .9, 1.0, 0, .9, 0]], parva: [[1.7, 1.6, 1.7, 0, 1.6, 0]], pique: [[1.05, 1.35, .18, 0, 1.35, 0]], pozo: [[.72, .5, .72, 0, .45, 0]], aljibe: [[.72, .5, .72, 0, .45, 0]], ladrillera: [[2.8, 1.8, 2.3, 0, 1.8, 0]], puente: [[1.6, .1, .55, 0, -.1, 0], [.08, .5, .55, -1.55, .5, 0], [.08, .5, .55, 1.55, .5, 0]], ramada: [[.1, 1.1, .1, -1.9, 1.1, -1.3], [.1, 1.1, .1, 1.9, 1.1, -1.3], [.1, 1.1, .1, -1.9, 1.1, 1.3], [.1, 1.1, .1, 1.9, 1.1, 1.3]] };
const CARRO = [1.15, 1.5, 2.0, 0, 1.5, 0], DURO = { barril: [.36, .45, .36, 0, .45, 0], barrica: [.31, .4, .31, 0, .4, 0], cajon: [.36, .27, .32, 0, .27, 0], fogon: [.4, .22, .4, 0, .22, 0], banco: [.16, .2, .18, 0, .2, 0] };
// todo lo que no se atraviesa a menos de R metros: caja(x, y, z, giro, medidas, tamaño) y tronco(x, y, z, radio). La usan la fisica y las gallinas (mundo/animales/gallinas.js)
// quietos: sin los barriles y los cajones de las paradas, que en la fisica tienen su propio cuerpo (tirados.js)
export function recorre(x, z, R, caja, tronco, quietos = false) { const cerca = (a, b, r) => (a - x) ** 2 + (b - z) ** 2 < r * r;
  for (let i = Math.floor((x - R - 30) / LADO); i <= Math.floor((x + R + 30) / LADO); i++) for (let j = Math.floor((z - R - 30) / LADO); j <= Math.floor((z + R + 30) / LADO); j++) { const q = pedazo(i, j), A = q.plantas;
    for (let k = 0; k < A.length; k += 6) { if (!cerca(A[k], A[k + 2], R)) continue; const m = A[k + 3], e = A[k + 4]; if (m === TAPIA) { caja(A[k], A[k + 1], A[k + 2], A[k + 5], [1.72 * e, .86, .22, 0, .84, 0]); caja(A[k], A[k + 1], A[k + 2], A[k + 5], [1.8 * e, .07, .3, 0, 1.77, 0]); } /* la pared y la tapa, que sobresale 8 cm: al trepar, las manos van en ese filo. De largo llegan hasta el final de la punta redonda de tapia.js */ else if (m >= MEMBRILLO) caja(A[k], A[k + 1], A[k + 2], A[k + 5], [1.5 * e, .8, PLANTAS[m] === 'tuna0' ? .5 : .32, 0, .8, 0, 1]); else tronco(A[k], A[k + 1], A[k + 2], TRONCO[m] * e); }
    for (const c of q.casas) if (cerca(c.x, c.z, R + 30)) { const y = suelo(c.x, c.z), cajas = (L, a, b, h = 1) => { for (const [x0, x1, y0, y1, z0, z1] of L) caja(c.x, y, c.z, c.g, [(x1 - x0) / 2 * a, (y1 - y0) / 2 * h, (z1 - z0) / 2 * b, (x0 + x1) / 2 * a, (y0 + y1) / 2 * h, (z0 + z1) / 2 * b]); }; if (c.que === 'pulperia') cajas(CAJAS, c.l / 13, c.f / 9); else if (c.t === RANCHO) cajas(solidos(c.r), c.e[0], c.e[2], c.e[1]); else caja(c.x, y, c.z, c.g, [c.l / 2, 2.6, c.f / 2, 0, 2.4, 0]); }
    for (const [n, a, b, g, e] of q.cosas) if (CAJA[n] && cerca(a, b, R)) for (const k of CAJA[n]) caja(a, n === 'puente' ? llano(a, b) + .02 : suelo(a, b), b, g, k, n === 'puente' || n === 'pique' ? 1 : e); }
  if (cerca(PALOMAR.x, PALOMAR.z, R)) tronco(PALOMAR.x, suelo(PALOMAR.x, PALOMAR.z), PALOMAR.z, PALOMAR.r + .07);
  for (const r of paradas()) if (cerca(r.x, r.z, R + 60)) { for (const [a, b, g] of r.carretas) if (cerca(a, b, R)) caja(a, suelo(a, b), b, g, CARRO); for (const [a, b, g, t, e] of r.cosas) if (DURO[t] && !(quietos && CLASE[t]) && cerca(a, b, R)) caja(a, suelo(a, b), b, g, DURO[t], e); for (const [a, b, g, e] of r.reses) if (cerca(a, b, R)) caja(a, suelo(a, b), b, g, [.6, .3, 1.0, 0, .3, 0], e); for (const [a, b, g] of r.enlace) if (cerca(a, b, R)) caja(a, suelo(a, b), b, g, [.4, .75, 1.1, 0, .75, 0]); for (const [a, b, g] of r.jinetes) if (cerca(a, b, R)) caja(a, suelo(a, b), b, g, [.3, 1.1, .95, 0, 1.1, 0]); }
}
export async function choques(RAPIER, mundo) {
  await cargaCampo(); const C = RAPIER.ColliderDesc, pisos = new Map(); let cosas = [], ux = 1e9, uz = 1e9;
  const adentroPlaza = (i, j) => i * T >= GRILLA.x0 && (i + 1) * T <= GRILLA.x1 && j * T >= GRILLA.z0 && (j + 1) * T <= GRILLA.z1;
  function piso(i, j) { const x0 = i * T, z0 = j * T, P_ = hayOrilla(x0, z0, T) ? FINO : P, n = Math.round(T / P_), h = new Float32Array((n + 1) * (n + 1)); for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) { const x = x0 + a * P_, z = z0 + b * P_; h[a * (n + 1) + b] = suelo(x, z) - (x > GRILLA.x0 + 1 && x < GRILLA.x1 - 1 && z > GRILLA.z0 + 1 && z < GRILLA.z1 - 1 ? .4 : 0); } return mundo.createCollider(C.heightfield(n, n, h, { x: T, y: 1, z: T }).setTranslation(x0 + T / 2, 0, z0 + T / 2).setFriction(.9)); }
  const caja = (x, y, z, g, [hx, hy, hz, ox, oy, oz, planta], e = 1) => cosas.push(mundo.createCollider(C.cuboid(hx * e, hy * e, hz * e).setTranslation(x + (ox * Math.cos(g) + oz * Math.sin(g)) * e, y + oy * e, z + (oz * Math.cos(g) - ox * Math.sin(g)) * e).setRotation({ x: 0, y: Math.sin(g / 2), z: 0, w: Math.cos(g / 2) }).setCollisionGroups(planta ? 0x7fffffff : 0xffffffff))); // a un cerco vivo no se trepa: ver sirve(), en fisica.js
  // con esto se revisa si hace falta rehacer. Tras un salto de vista el piso queda listo en el mismo paso
  return function alrededor(x, z) {
    if ((x - ux) ** 2 + (z - uz) ** 2 < CADA * CADA) return false; ux = x; uz = z; const quedan = new Set();
    for (let i = Math.floor((x - 60) / T); i <= Math.floor((x + 60) / T); i++) for (let j = Math.floor((z - 60) / T); j <= Math.floor((z + 60) / T); j++) { if (adentroPlaza(i, j)) continue; const k = i + ',' + j; quedan.add(k); if (!pisos.has(k)) pisos.set(k, piso(i, j)); }
    for (const [k, c] of pisos) if (!quedan.has(k)) { mundo.removeCollider(c, false); pisos.delete(k); }
    for (const c of cosas) mundo.removeCollider(c, false); cosas = [];
    recorre(x, z, R, caja, (x, y, z, r) => cosas.push(mundo.createCollider(C.cylinder(1.5, r).setTranslation(x, y + 1.4, z))), true);
    return true;
  };
}
// hasta donde se puede andar: el campo del mapa por el oeste, y por el este el rio hasta la cintura. El borde es la linea donde el agua llega a esa hondura, y se la recorre de costado, como una pared
// agua: cuanta se admite. El mapa del juego pide menos: si uno marca un punto en el rio, lo lleva a la orilla
export function limite(o, x, z, agua = CINTURA) {
  o[0] = Math.min(OESTE.x1, Math.max(OESTE.x0, x)); o[1] = Math.max(OESTE.z0, z); if (o[1] < 240 && (Math.abs(x) < 330 || alaCosta(o[0], o[1]) < -20)) return o;
  const h = (a, b) => RIO - agua - suelo(a, b); for (let i = 0, d; i < 4 && (d = h(o[0], o[1])) > 0; i++) { const gx = h(o[0] + .5, o[1]) - h(o[0] - .5, o[1]), gz = h(o[0], o[1] + .5) - h(o[0], o[1] - .5), g = gx * gx + gz * gz; if (g < 1e-5) break; const k = Math.min(d / g, 1 / Math.sqrt(g)); o[0] -= gx * k; o[1] -= gz * k; }
  while (h(o[0], o[1]) > .03) o[1] -= 1; return o;
}
