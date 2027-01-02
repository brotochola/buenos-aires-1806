// Lo de adentro de los negocios: quien atiende, donde se para y contra que se choca. Solo datos y cuentas: lo usan el dibujo (encargados.js), la fisica (choques.js) y el que escribe las charlas (mundo/vida/personas.js).
// Medidas en los ejes del negocio (armar.mjs): x a la derecha del que mira desde la calle, y desde la vereda, z hacia afuera. Si se corre un mueble en armar.mjs, hay que correrlo aca
// Que es dato y que es supuesto: docs/referencias/tiendas.md, "Quién atendía"
import { LOCAL, ESQUINA, PUERTA, RUBROS } from './rubros.js';
export const PISO = .11; const { a: A, f: F, h: H } = LOCAL, { m: PM, a: PA } = PUERTA, L = ESQUINA.l, W = .36;

// ---------- quien atiende: x, z y si esta sentado. Todos miran a la calle; los de esquina, a la punta ----------
// tipo: el cuerpo y la ropa, de CUERPOS
const M = (tipo, x, z = -2.36) => ({ tipo, x, z, g: 0 });
export const ATIENDE = {
  telas: M('tendero', .30), ropa: M('dependiente', .07), sombrereria: M('tendero', .06), libreria: M('tendero', .42), hojalateria: M('dependiente', .38), panaderia: M('panadera', .42), pulperia_c: M('pulpero', .10), cafe: M('dependiente', .25, -2.81),
  barberia: M('maestro', -.25, -2.15), almacen: M('oficial', .02, -2.15), talabarteria: M('oficial', .25, -2.0), herreria: M('maestro', .62, -2.0), carpinteria: M('oficial', .38, -1.62),
  zapateria: M('zapatero', .42, -1.30), plateria: M('platero', -.70, -2.80), pulperia: M('pulpero', 2.02, -3.11), botica: M('tendero', 2.86, -2.91) };
// que dice el letrero cambia el oficio, no el cuarto: el sastre atiende como el de la ropa hecha
// los cuerpos: q, de mundo/vida; c, la postura (gestos.js). n: cuantos hay de cada uno, que es cuantos negocios de ese tipo pueden verse a la vez
export const CUERPOS = {
  tendero: { n: 3, q: 'senor', c: 'Mostrador', chaleco: true, poncho: [0, 2, 4], pantalon: [1, 0, 2] },
  dependiente: { n: 3, q: 'hombre', c: 'Mostrador', enCamisa: true, sinSombrero: true, pantalon: [0, 1, 2] },
  pulpero: { n: 3, q: 'paisano', c: 'Mostrador', enCamisa: true, pantalon: [2, 1, 0] },
  panadera: { n: 1, q: 'negra', c: 'Mostrador', cosida: true, poncho: [2], pantalon: [2] },
  maestro: { n: 2, q: 'negro', c: 'Taller', enCamisa: true, pantalon: [1, 2] },
  oficial: { n: 2, q: 'hombre', c: 'Taller', enCamisa: true, pantalon: [1, 0] },
  zapatero: { n: 2, q: 'negro', c: 'Banco', enCamisa: true, pantalon: [2, 1] },
  platero: { n: 2, q: 'senor', c: 'Banco', chaleco: true, poncho: [3, 1], pantalon: [1, 2] } };
// el numero con que se lo reconoce en la partida: rubro, letrero, cuerpo y negocio de la lista. Con eso sale siempre la misma persona
export const claveDe = (rubro, letrero, quien) => `t-${rubro}.${letrero}.${CUERPOS[ATIENDE[rubro].tipo].q}.${quien}`;
export const deClave = id => { const [rubro, letrero, q, ...r] = id.slice(2).split('.'); return { rubro, letrero, q, quien: r.join('.') }; };

// ---------- contra que se choca: [x0, x1, y0, y1, z0, z1] ----------
const hojas = [[-.94, -.84, 0, PA, -1.16, -.30], [.84, .94, 0, PA, -1.16, -.30]], mostrador = (x0 = -.95, x1 = A - .05, z0 = -2.15, z1 = -1.65) => [x0, x1, 0, .98, z0, z1], estante = (z = -F + .38, x0 = -A, x1 = A) => [x0, x1, 0, 2.9, -F, z], R = (x, z, r, h, y = 0) => [x - r, x + r, y, h, z - r, z + r];
const COSAS = {
  telas: [mostrador(), estante()], ropa: [mostrador(), estante()], sombrereria: [mostrador(), estante(-F + .44)], libreria: [mostrador(), estante(), [-.80, 0, 0, .9, -.95, -.40]], hojalateria: [mostrador(), estante()],
  panaderia: [mostrador(), estante(), R(.44, -.72, .24, .45), R(-1.3, -1.5, .24, .7), R(-1.28, -2.0, .24, .7), R(1.25, .32, .22, .8), R(-1.25, .34, .28, .4)],
  pulperia_c: [mostrador(-1.1), estante(), R(1.28, -1.05, .28, .95)], cafe: [mostrador(-1.1, A - .05, -2.60, -2.15), estante(), [-1.61, -.89, 0, .78, -1.96, -1.36], [.89, 1.61, 0, .78, -1.96, -1.36], R(-.67, -1.62, .15, .5), R(.67, -1.62, .15, .5)],
  barberia: [[.2, 1.3, 0, .85, -3.0, -2.5], estante(-F + .38, .1), R(.35, -1.5, .17, .5)], zapateria: [estante(), [.05, .78, 0, .70, -.92, -.45]], plateria: [estante(), [-1.2, -.2, 0, .8, -2.4, -1.8], [-.02, .80, 0, .9, -.95, -.38]],
  talabarteria: [estante(), [.08, .92, 0, .95, -.96, -.48], R(-1.1, -2.5, .30, .4)], almacen: [[-1.5, 1.5, 0, 1.7, -F, -2.68], [.83, 1.5, 0, 1.0, -2.2, -1.6], R(-1.25, -1.9, .22, .75), R(-1.15, -1.35, .20, .7), [.2, .76, 0, .5, -.86, -.54], R(1.32, .40, .27, 1.3), [-1.65, -1.03, 0, 1.4, .06, .52]],
  herreria: [[-1.6, -.3, 0, 2.5, -3.4, -2.35], [.10, .58, 0, .85, -1.52, -1.18], [-1.76, -.96, 0, 1.8, 0, .32], [.9, 1.8, 0, 1.1, 0, .25]], carpinteria: [[-.02, .82, 0, .86, -1.15, -.55], [.95, 1.55, 0, .4, -2.9, -1.3], [-1.6, 1.0, 0, 3, -F, -F + .38], R(-.85, -1.7, .17, .5), [-1.72, -.98, 0, 2.5, 0, .36], [1.0, 1.55, 0, 2.5, 0, .36]],
  pulperia: [[1.1, 3.9, 0, .98, -2.9, -2.35], [1.3, L, 0, 2.9, -L, -L + .38], R(3.95, -1.3, .3, .98), R(3.95, -2.15, .3, .98), R(.85, -1.05, .27, .92)], botica: [[1.5, 3.8, 0, 1.02, -2.7, -2.15], [.75, L, 0, 2.9, -L, -L + .3], [W, W + .3, 0, 2.9, -L, -2.5]] };
// el cuarto: piso, techo y paredes, con el hueco de cada puerta
const e = .08, cuarto = (x0, x1, z0, z1, h) => [[x0, x1, PISO - .3, PISO, z0, z1], [x0, x1, h, h + e, z0, z1], [x1, x1 + e, 0, h, z0, z1], [x0, x1, 0, h, z0 - e, z0]], umbral = [-PM, PM, -.2, PISO + .03, -W, .05];
function paredes(rubro) {
  if (!RUBROS[rubro].esquina) return [...cuarto(-A, A, -F, -W, H), [-A - e, -A, 0, H, -F, -W], umbral, [-A, -PM, 0, H, -W, -W + e], [PM, A, 0, H, -W, -W + e], [-PM, PM, PA, H, -W, -W + e], ...hojas];
  const p = rubro === 'pulperia', a = p ? 0 : ESQUINA.pilar, b = p ? ESQUINA.poste + ESQUINA.hueco : a + 2 * PM, lados = [], po = 2 * ESQUINA.poste; // las dos paredes de la calle son la misma, dada vuelta
  for (const [x0, x1, y0, y1, z0, z1] of [[a, b, -.2, PISO + .03, -W, .05], [b, L, 0, H, -W, -W + e], ...(a ? [[0, a, 0, H, -W, -W + e]] : []), [0, b, PA - .2, H, -W, 0], [b - .07, b + .03, 0, PA, -1.22, -W], ...(a ? [[a - .03, a + .07, 0, PA, -1.15, -W]] : [])]) lados.push([x0, x1, y0, y1, z0, z1], [-z1, -z0, y0, y1, -x1, -x0]);
  return [...cuarto(W, L, -L, -W, H), ...lados, ...(p ? [[.02, .02 + po, 0, PA, -.02 - po, -.02]] : [])];
}
const bulto = k => { const q = ATIENDE[k]; return [q.x - .24, q.x + .24, 0, 1.75, q.z - .18, q.z + .16]; }; // el que atiende
export const deDia = Object.fromEntries(Object.keys(RUBROS).map(k => [k, [...paredes(k), ...COSAS[k], bulto(k)]]));
// de noche, las hojas cerradas. Las paredes del cuarto van igual: lo que se saco de la casa para hacerle lugar puede ser la pared de otro lado
const cerradas = Object.fromEntries(Object.keys(RUBROS).map(k => { if (!RUBROS[k].esquina) return [k, [[-PM, PM, -.2, PA + .1, -.36, -.24]]]; const p = k === 'pulperia', a = p ? 0 : ESQUINA.pilar, b = p ? ESQUINA.poste + ESQUINA.hueco : a + 2 * PM, z = p ? [-.30, -.10] : [-.36, -.24]; return [k, [[a, b, -.2, PA + .1, ...z], [-z[1], -z[0], -.2, PA + .1, -b, -a]]]; }));
export const deNoche = Object.fromEntries(Object.keys(RUBROS).map(k => [k, [...cerradas[k], ...(RUBROS[k].esquina ? cuarto(W, L, -L, -W, H) : [...cuarto(-A, A, -F, -W, H), [-A - e, -A, 0, H, -F, -W]])]]));
// lo que hay que sacar de las paredes de la ciudad para que se pueda entrar: los huecos y el cuarto
export const VACIO = Object.fromEntries(Object.keys(RUBROS).map(k => { if (!RUBROS[k].esquina) return [k, [[-PM + .01, PM - .01, .03, PA, -W - .2, .30], [-A, A, PISO - .02, H, -F, -W]]]; const p = k === 'pulperia', a = p ? 0 : ESQUINA.pilar, b = p ? ESQUINA.poste + ESQUINA.hueco : a + 2 * PM; return [k, [[a + .01, b - .01, .03, PA, -W - .2, .30], [-.30, W + .2, .03, PA, -b + .01, -a - .01], [W, L, PISO - .02, H, -L, -W]]]; }));
// donde aparece el que se quedo adentro a la hora de cerrar, y si un punto esta adentro
export const AFUERA = k => RUBROS[k].esquina ? [1.1, 1.15] : [0, 1.15];
export const adentro = (k, x, z) => RUBROS[k].esquina ? x > .05 && x < L + .1 && z < -.05 && z > -L - .1 : Math.abs(x) < A + .1 && z < .02 && z > -F - .1;
