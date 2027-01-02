// Que hay en cada lugar del campo: cercos, arboles, casas, ranchos, pozos, corrales. Sale del mapa (mundo/oeste/datos.json) y de un azar fijo por lugar.
// Lo leen el hilo que dibuja y el de la fisica, por separado, y a los dos les da lo mismo. Se reparte en pedazos de 128 m que se arman cuando hacen falta.
import { enYarda } from '../candombe/lugar.js';
import { suelo } from '../../src/terreno.js';
import { PALOMAR } from './palomar.js';
import { RANCHOS, cualVa } from './ranchos.js';
import { OMBUES } from './ombues.js';
import { enLaguna, H2, ruido, aLaVia, cruceDe, adentro, PUENTES, PASOS, ARROYOS, llano, hondura, AGUA } from './relieve.js';
export const LADO = 128, CASA = 0, RANCHO = 1, BARRACA = 2, OESTE = { x0: -3400, x1: 3300, z0: -4950, z1: 275 };
// arboles y cercos: nombre del modelo, radio del tronco (o del cerco) para no atravesarlo
export const PLANTAS = ['ombu0', 'higuera0', 'sauce0', 'naranjo0', 'tala0', 'ceibo0', 'durazno0', 'durazno1', 'durazno2', 'membrillo0', 'tuna0', 'pita0'], TRONCO = [2.6, .18, .26, .13, .2, .26, .10, .10, .10];
// hasta cuantos metros se ve cada tamaño: [la de al lado, la de cerca]. Despues va la simple, y pasados los 120 una foto. 0: no tiene version de al lado. Lo lee oeste.js, y la pagina prototipos/cercos.html
export const HASTA = { ombu0: [0, 60], higuera0: [0, 34], sauce0: [20, 40], naranjo0: [9, 20], tala0: [0, 34], ceibo0: [0, 34], durazno0: [9, 20], durazno1: [9, 20], durazno2: [9, 20], membrillo0: [0, 34], tuna0: [13, 40], pita0: [7, 24] };
const TUNA = 10, PITA = 11; export const MEMBRILLO = 9, TAPIA = 12, PIQUE = 13; // de MEMBRILLO en adelante son cercos
const SUELTOS = ['ombu', 'higuera', 'sauce', 'naranjo', 'tala', 'ceibo'], tramo = 3;
let D = null, setos = null, enPedazo = null, listo = null; const hechos = new Map(), id = (i, j) => (i + 512) * 1024 + j + 512;
export const cargaCampo = () => listo ??= fetch(new URL('datos.json', import.meta.url)).then(r => { if (!r.ok) throw new Error('datos.json: HTTP ' + r.status); return r.json(); }).then(prepara);
export const datos = () => D;
const anota = (x0, x1, z0, z1, que, v) => { for (let i = Math.floor(x0 / LADO); i <= Math.floor(x1 / LADO); i++) for (let j = Math.floor(z0 / LADO); j <= Math.floor(z1 / LADO); j++) { const k = id(i, j); let e = enPedazo.get(k); if (!e) enPedazo.set(k, e = { parcelas: [], setos: [], casas: [], cosas: [], arboles: [], gallineros: [] }); e[que].push(v); } };
const punto = (x, z, que, v) => enLaguna(x, z) || anota(x, x, z, z, que, v);
export const hechoEnPlaza = (x, z) => Math.abs(x) < 480 && z > -545;
// el casco denso de afuera de la plaza lo hace otro archivo (las casas de las manzanas): con true, aca no se ponen ni sus casas ni sus iglesias ni sus aljibes
export const CASCO = { x: 900, z: -1000, aparte: true }, delCasco = (x, z) => CASCO.aparte && Math.abs(x) < CASCO.x && z > CASCO.z;
const FUERA = new Set(['fuerte', 'santo-domingo', 'merced', 'san-ignacio', 'san-francisco', 'galvez', 'burgos', 'toros']);

// Cuantas gallinas hay en cada casa; h da un numero de 0 a 1, siempre el mismo para la misma casa. Menos de la mitad de los ranchos tiene, y alguna de las quintas; en unas pocas hay muchas. Que habia esta contado (Gillespie, Vidal); cuantas, es un supuesto: docs/referencias/animales.md
const gallinas = (c, h) => c.ala ? 0 : c.que === 'pulperia' ? 7 : /capilla|iglesia/.test(c.que) || c.clase === 'tapera' ? 0 : c.t === RANCHO ? h(7) > .45 ? 0 : h(13) < .2 ? 16 + Math.floor(h(14) * 13) : 4 + Math.floor(h(14) * 5) : h(7) > .15 ? 0 : h(13) < .3 ? 20 + Math.floor(h(14) * 15) : 5 + Math.floor(h(14) * 6);
const BASURAS = []; export const basuras = () => BASURAS; // los montones de leños, piedras y huesos de al lado de los ranchos: [x, z, giro]. Van aparte porque se pueden mover (tirados.js)
export function prepara(j) { BASURAS.length = 0;
  D = j; enPedazo = new Map(); const casas = []; D.lugares = D.lugares.filter(l => !FUERA.has(l.id));
  // casas y ranchos: [tipo, x, z, largo, fondo, giro, semilla, techo]. El largo es el del frente
  const mete = (t, x, z, mx, mz, g, fr, s, mas) => { let largo, fondo, giro = g * Math.PI / 180; if (t === CASA && fr >= 0) { largo = fr < 2 ? mz : mx; fondo = fr < 2 ? mx : mz; giro += [Math.PI / 2, -Math.PI / 2, 0, Math.PI][fr]; } else { if (mx >= mz) { largo = mx; fondo = mz; } else { largo = mz; fondo = mx; giro += Math.PI / 2; } const c = Math.cos(giro), q = Math.sin(giro), r = fondo / 2 + 9; if (aLaVia(x - q * r, z - c * r) < aLaVia(x + q * r, z + c * r)) giro += Math.PI; }
    // el mapa dice donde hay un rancho y de que tamaño era el lugar; cual es (y su medida justa) sale de ranchos.js
    if (t === RANCHO) { const v = cualVa(largo, fondo, H2(x, z, 91), H2(x, z, 92)), r = RANCHOS[v.n]; largo = r.largo * v.e[0]; fondo = r.ancho * v.e[2]; mas = { ...mas, r: v.n, e: v.e, clase: r.clase, sale: (r.galeria || 0) * v.e[2] }; }
    const c = { t, x, z, l: largo, f: fondo, g: giro, s, ...mas }; casas.push(c); punto(x, z, 'casas', c); return c; };
  // las calcadas del plano (las que traen el centro de su primera ala, a y b) son todas de aca, tambien las del borde del casco. Las alas de una misma casa comparten sus caras: color, alto y techo. junta: por que punta se pega a la primera (1, -1, o 2 por las dos); 4, que no es un ala y da a la calle
  let grupo = null; D.casas.forEach(([t, x, z, mx, mz, g, fr, a, b, junta], i) => { const plano = a !== undefined; if (hechoEnPlaza(plano ? a : x, plano ? b : z) || !plano && t !== RANCHO && delCasco(x, z) || cruceDe(x, z, 2)) return; const c = mete(t, x, z, mx, mz, plano ? -g : g, fr, H2(i, 77)); if (!plano || t === RANCHO) return;
    c.plano = true; c.a = a; c.b = b; c.calle = junta === 4; c.junta = c.calle ? 0 : junta; c.ala = a !== x || b !== z; c.sale = c.ala || !c.calle && D.casas[i + 1]?.[7] !== a ? 3 : 0; c.atras = c.calle ? 3 : 0; /* lo que sobresale el corredor, para que no le pase un cerco */ if (grupo && grupo[0].a === a && grupo[0].b === b) grupo.push(c); else grupo = [c]; c.grupo = grupo; });
  for (const l of D.lugares) { const [x, z] = l.p; if (l.patio || delCasco(x, z)) continue; /* las cuatro alas de los que tienen patio ya vienen con las casas */ if (l.t === 'pulperia' && l.m[0] < 20) { mete(CASA, x, z, l.m[0], l.m[1], l.g, -1, .5, { que: 'pulperia' }); } else if (l.t === 'horno') punto(x, z, 'cosas', ['ladrillera', x, z, H2(x, z) * 6, 1]); else if (l.t === 'iglesia') mete(CASA, x, z, l.m[0], l.m[1], l.g, l.fr ?? (l.m[1] >= l.m[0] ? 2 : 1), .3, { que: l.id === 'capilla-flores' ? 'capilla' : 'iglesia' }); else mete(CASA, x, z, l.m[0], l.m[1], l.g, -1, .2 + H2(x, z) * .1, { que: 'grande' }); }
  // las cosas de cada rancho y de cada quinta
  const libre = (x, z, r) => !hechoEnPlaza(x, z) && aLaVia(x, z) > r && !cruceDe(x, z, r) && !casas.some(c => Math.abs(c.x - x) < 26 && Math.abs(c.z - z) < 26 && Math.hypot(c.x - x, c.z - z) < Math.max(c.l, c.f) * .55 + r);
  casas.forEach((c, i) => { if (c.t !== RANCHO) return; const h = k => H2(i, k, 5), a = c.g, cerca = (d, l) => [c.x + Math.sin(a) * d + Math.cos(a) * l, c.z + Math.cos(a) * d - Math.sin(a) * l], prueba = (n, p, d, l, r, e = 1) => { if (h(n.length * 7 + d) > p) return; const [x, z] = cerca(d, l); if (libre(x, z, r)) punto(x, z, 'cosas', [n, x, z, a + (h(l + 40) - .5) * .8, e]); };
    // la leña contra el costado, los tocones de lo que se taló y, en los mas pobres, lo que quedo tirado
    const mal = { pobre: .7, caido: .9, tapera: .6 }[c.clase] || .12, F = c.f / 2 + c.sale; for (let k = 0; k < 4; k++) if (h(60 + k) < .38) { const [x, z] = cerca((h(64 + k) < .6 ? -1 : 1) * (c.f / 2 + 5 + h(68 + k) * 9), (h(72 + k) - .5) * (c.l + 16)); if (libre(x, z, 1.2)) punto(x, z, 'cosas', ['tocon', x, z, h(76 + k) * 6.28, .75 + h(80 + k) * .6]); }
    if (h(84) < mal) { const [x, z] = cerca(F + 2 + h(85) * 1.5, (h(86) < .5 ? -1 : 1) * c.l * .36); if (!enLaguna(x, z)) BASURAS.push([x, z, h(87) * 6.28]); } if (c.clase === 'tapera') return;
    if (h(88) < .55) { const [x, z] = cerca((h(89) - .6) * c.f * .5, (h(90) < .5 ? -1 : 1) * (c.l / 2 + 1.35)); if (libre(x, z, -1)) punto(x, z, 'cosas', ['lena', x, z, a + Math.PI / 2 + (h(91) - .5) * .2, .8 + h(92) * .2]); }
    if (c.clase !== 'caido') prueba('horno', .5, 3.5, 7.5, 1.5); prueba('ramada', .42, 6.5, -5.5, 3); if (c.z < -2550) prueba('parva', .45, -9, 6 + h(3) * 5, 2, .8 + h(4) * .35); });
  for (const [t, x, z] of D.pozos) if (!hechoEnPlaza(x, z) && !delCasco(x, z) && aLaVia(x, z) > 1 && !cruceDe(x, z, 2)) punto(x, z, 'cosas', [t ? 'aljibe' : 'pozo', x, z, H2(x * 10, z) * 6.28, 1]);
  for (const [x, z, r] of D.corrales) { const n = Math.round(2 * Math.PI * r / 2), boca = Math.floor(H2(x, z, 8) * n); for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, v = (i - boca + n) % n; if (v < 2 || hechoEnPlaza(px, pz)) continue; punto(px, pz, 'cosas', ['pique', px, pz, -a + Math.PI / 2, 1]); } const a = (boca + .5) / n * 2 * Math.PI + .9 / r; punto(x, z, 'cosas', ['tranquera', x + Math.cos(a + 1.9 / r) * (r + 1.7), z + Math.sin(a + 1.9 / r) * (r + 1.7), -a + .15, 1]); }
  for (const [x, z, g, l] of PUENTES) for (let i = 0; i < l + 2; i++) { const a = g * Math.PI / 180, d = i - (l + 1) / 2; punto(x, z, 'cosas', ['puente', x + (g ? 0 : d), z + (g ? d : 0), g ? 0 : Math.PI / 2, 1, 1]); }
  // los ombues no salen del mapa: son pocos, uno cada varios cientos de metros, y estan elegidos uno por uno en ombues.js. Donde el mapa dibuja uno va otro arbol: un sauce en las hileras del camino del Bajo, una higuera al lado de las casas
  for (const [t, x, z] of D.arboles) if (!hechoEnPlaza(x, z) && aLaVia(x, z) > .8) { const n = SUELTOS[t] !== 'ombu' ? SUELTOS[t] : z > 100 ? 'sauce' : 'higuera'; punto(x, z, 'arboles', [x, z, PLANTAS.indexOf(n + 0), (n === 'sauce' ? .74 : .85) + H2(x, z, 4) * .42, H2(x, z, 5) * 6.28]); }
  for (let i = 0; i < OMBUES.length; i += 4) punto(OMBUES[i], OMBUES[i + 1], 'arboles', [OMBUES[i], OMBUES[i + 1], 0, OMBUES[i + 2], OMBUES[i + 3]]);
  // los gallineros: [x, z, radio de la tierra que escarban, cuantas]. En el rancho andan adelante de la puerta; en la quinta y en la pulperia, atras. Las mueve mundo/animales/gallinas.js, y la tierra pelada la pinta oeste.js
  D.gallineros = []; for (const c of casas) { const h = k => H2(c.x, c.z, 40 + k), n = gallinas(c, h); if (!n) continue; const s = Math.sin(c.g), k = Math.cos(c.g), ran = c.t === RANCHO, d = ran ? c.f * .5 + c.sale + 4.5 : -c.f * .5 - 4.5, l = c.que === 'pulperia' ? 2 : (h(15) - .5) * (ran ? 7 : c.l * .6), x = c.x + s * d + k * l, z = c.z + k * d - s * l; if (delCasco(c.x, c.z) || hechoEnPlaza(x, z) || aLaVia(x, z) < 1 || cruceDe(x, z, 2) || enLaguna(x, z)) continue; const q = [x, z, 3 + .5 * Math.sqrt(n), n]; D.gallineros.push(q); punto(x, z, 'gallineros', q); }
  // cercos: tramos de tres metros alrededor de cada parcela. Donde dos vecinos comparten el borde va uno solo
  const S = [], vistos = new Set(), K = D.cercos;
  D.parcelas.forEach((p, n) => { const [zona, cul, ce] = p, P = p.slice(3), m = P.length / 2, q = { n, zona, cul: D.cultivos[cul], ce: K[ce], P }; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < m; i++) { x0 = Math.min(x0, P[i * 2]); x1 = Math.max(x1, P[i * 2]); z0 = Math.min(z0, P[i * 2 + 1]); z1 = Math.max(z1, P[i * 2 + 1]); } anota(x0, x1, z0, z1, 'parcelas', q);
    let entrada = -1, mv = 1e9; for (let i = 0; i < m; i++) { const k = (i + 1) % m, v = aLaVia((P[i * 2] + P[k * 2]) / 2, (P[i * 2 + 1] + P[k * 2 + 1]) / 2) - Math.hypot(P[i * 2] - P[k * 2], P[i * 2 + 1] - P[k * 2 + 1]) * .001; if (v < mv) { mv = v; entrada = i; } } q.entrada = entrada; if (q.ce === 'ninguno') return;
    const T = { membrillo: MEMBRILLO, tuna: TUNA, pita: PITA, tapia: TAPIA, zanja: PITA }[q.ce]; for (let i = 0; i < m; i++) { const k = (i + 1) % m, ax = P[i * 2], az = P[i * 2 + 1], dx = P[k * 2] - ax, dz = P[k * 2 + 1] - az, l = Math.hypot(dx, dz), c = Math.max(1, Math.round(l / tramo)), g = Math.atan2(-dz, dx), boca = i === entrada ? c >> 1 : -9;
      for (let e = 0; e < c; e++) { const x = ax + dx * (e + .5) / c, z = az + dz * (e + .5) / c; if (hechoEnPlaza(x, z)) continue; if (e === boca || e === boca + 1) { if (e === boca && c > 8) { const px = ax + dx * (e + .12) / c, pz = az + dz * (e + .12) / c; if (aLaVia(px, pz) > -.5) punto(px, pz, 'cosas', ['tranquera', px + Math.cos(g + 1.25) * 1.75, pz - Math.sin(g + 1.25) * 1.75, g + 1.25, 1]); } vistos.add(Math.round(x / 3) * 8192 + Math.round(z / 3)); continue; }
        const h = H2(x * 3, z * 3, 21); if (h < (T === TAPIA ? .015 : .05) || q.ce === 'zanja' && h < .62) continue; const kx = Math.round(x / 3), kz = Math.round(z / 3); let hay = false; for (const [a, b] of Math.abs(dx) > Math.abs(dz) ? [[0, 0], [0, 1], [0, -1]] : [[0, 0], [1, 0], [-1, 0]]) if (vistos.has((kx + a) * 8192 + kz + b)) hay = true; if (hay || aLaVia(x, z) < .4 || cruceDe(x, z, 1)) continue; vistos.add(kx * 8192 + kz);
        const y = T === TAPIA ? 0 : 1; S.push(x + y * (h - .5) * .5, z + y * (H2(x, z, 22) - .5) * .5, T, l / c / tramo, g + (y && H2(x, z, 23) < .5 ? Math.PI : 0)); } } });
  // un cerco no pasa por adentro de una casa
  const cerca = new Map(); for (const c of casas) { const r = Math.max(c.l, c.f) / 2 + 2; for (let a = Math.floor((c.x - r) / 32); a <= Math.floor((c.x + r) / 32); a++) for (let b = Math.floor((c.z - r) / 32); b <= Math.floor((c.z + r) / 32); b++) { const k = a * 4096 + b; if (!cerca.has(k)) cerca.set(k, []); cerca.get(k).push(c); } }
  // con la galeria, que sale del lado del frente (en las que dan a la calle, atras)
  enCasa = (x, z, r) => { for (const c of RESERVADOS) if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return c; const L = cerca.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)); if (L) for (const c of L) { const s = Math.sin(c.g), k = Math.cos(c.g), dx = x - c.x, dz = z - c.z; let d; if (Math.abs(dx * k - dz * s) < c.l / 2 + r && (d = dx * s + dz * k) > -c.f / 2 - (c.atras || 0) - r && d < c.f / 2 + (c.sale || 0) + r) return c; } return null; };
  setos = new Float32Array(S); for (let i = 0; i < S.length; i += 5) if (!enCasa(S[i], S[i + 1], .8)) punto(S[i], S[i + 1], 'setos', i); return D;
}
export let enCasa = () => null;
const RESERVADOS = []; export const reserva = c => { RESERVADOS.push(c); }; // el lugar de una casa que no sale del mapa (mundo/historia/cuartos.js): ahi no crece pasto ni se planta nada. Se avisa antes de armar el campo
export const enOmbu = (x, z, r) => { for (let i = 0; i < OMBUES.length; i += 4) { const a = OMBUES[i] - x, b = OMBUES[i + 1] - z; if (a * a + b * b < r * r) return true; } return false; }; // si cae a menos de r metros del pie de un ombu
const enElClaro = (x, z) => (x - PALOMAR.x) ** 2 + (z - PALOMAR.z) ** 2 < PALOMAR.claro ** 2 || enYarda(x, z); // al lado del palomar no hay frutales, ni donde se baila el candombe
// lo del interior de las manzanas del centro (mundo/ciudad/fondos.js). Lo manda la ciudad, antes de que alguien pida un pedazo
export function agrega({ cosas, arboles, tunas, gallineros }) {
  for (const c of cosas) punto(c[1], c[2], 'cosas', c); for (const [x, z, n, e, g] of arboles) punto(x, z, 'arboles', [x, z, PLANTAS.indexOf(/\d$/.test(n) ? n : n + 0), e, g]); for (const [x, z, r] of gallineros) punto(x, z, 'gallineros', [x, z, r, 3 + Math.floor(H2(x, z, 54) * 5)]); hechos.clear(); // de 3 a 7 gallinas en cada fondo que tiene
  for (const [ax, az, bx, bz] of tunas) { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / tramo)), g = Math.atan2(az - bz, bx - ax); for (let k = 0; k < n; k++) { const x = ax + (bx - ax) * (k + .5) / n, z = az + (bz - az) * (k + .5) / n; punto(x, z, 'arboles', [x, z, TUNA, l / n / tramo, g + (H2(x, z, 23) < .5 ? Math.PI : 0)]); } }
}

// un pedazo del campo, con todo lo que tiene. plantas: [x, y, z, modelo, tamaño, giro]... se calculan recien cuando alguien las pide
// Se guardan todos los que haya (son unos 2000): cada vez que uno camina 5 metros se miran los 625 de alrededor, y rehacerlos traba el juego un decimo de segundo
export function pedazo(i, j) {
  const k = id(i, j); let r = hechos.get(k); if (r) return r; const e = enPedazo?.get(k), x0 = i * LADO, z0 = j * LADO; let P = null; r = { i, j, x: x0, z: z0, get plantas() { return P ??= plantasDe(e, x0, z0); }, casas: e?.casas || [], cosas: e?.cosas || [], parcelas: e?.parcelas || [], gallineros: e?.gallineros || [] };
  if (hechos.size > 4000) hechos.delete(hechos.keys().next().value); hechos.set(k, r); return r;
}
function plantasDe(e, x0, z0) {
  const pl = []; if (e) { for (const s of e.setos) pl.push(setos[s], suelo(setos[s], setos[s + 1]), setos[s + 1], setos[s + 2], setos[s + 3], setos[s + 4]); for (const [x, z, m, t, g] of e.arboles) if (!enCasa(x, z, 1.5)) pl.push(x, suelo(x, z), z, m, t, g);
    for (const p of e.parcelas) monte(p, x0, z0, pl); }
  return new Float32Array(pl);
}
// los frutales van en hileras, a lo largo del primer lado de la quinta
function monte(p, x0, z0, pl) {
  const paso = { durazneros: 5.0, frutales: 6.2, huerta: 13, pasto: 0 }[p.cul]; if (!paso) return; const P = p.P, ax = P[0], az = P[1], l = Math.hypot(P[2] - ax, P[3] - az) || 1, ux = (P[2] - ax) / l, uz = (P[3] - az) / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
  for (const [x, z] of [[x0, z0], [x0 + LADO, z0], [x0, z0 + LADO], [x0 + LADO, z0 + LADO]]) { const a = (x - ax) * ux + (z - az) * uz, b = -(x - ax) * uz + (z - az) * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  for (let a = Math.floor(a0 / paso); a <= a1 / paso; a++) for (let b = Math.floor(b0 / paso); b <= b1 / paso; b++) { const h = H2(a, b, p.n), f = H2(a, b, p.n + 5000), x = ax + ux * a * paso - uz * b * paso + (h - .5) * .7, z = az + uz * a * paso + ux * b * paso + (f - .5) * .7; if (x < x0 || x >= x0 + LADO || z < z0 || z >= z0 + LADO || f < .09 || !adentro(P, x, z) || borde(P, x, z) < 3.2) continue;
    if (p.cul === 'huerta' && f < .72 || aLaVia(x, z) < 1.5 || cruceDe(x, z, 2) || enLaguna(x, z) || enCasa(x, z, 2.5) || hechoEnPlaza(x, z) || enElClaro(x, z)) continue; const m = p.cul === 'durazneros' ? (h < .45 ? 6 : h < .78 ? 7 : 8) : h < .36 ? 3 : h < .52 ? 1 : h < .74 ? 6 : h < .90 ? 7 : 8; pl.push(x, suelo(x, z), z, m, .72 + H2(a, b, p.n + 9) * .45, f * 97); }
}
const borde = (P, x, z) => { let d = 1e9; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const ex = P[i] - P[j], ez = P[i + 1] - P[j + 1], l = Math.hypot(ex, ez) || 1; d = Math.min(d, Math.abs((x - P[j]) * ez - (z - P[j + 1]) * ex) / l); } return d; };
export const parcelaEn = (x, z) => { const e = enPedazo?.get(id(Math.floor(x / LADO), Math.floor(z / LADO))); if (e) for (const p of e.parcelas) if (adentro(p.P, x, z)) return p; return null; };
