// Pone en escena las casas del centro que salen del mapa (casas.js). Al lado del que juega, torcidas y con los cantos redondos (torcidas.js); un poco mas lejos, con todo lo demas igual; a mas de A.ciudadCerca metros, cajas.
// Ninguna pared va derecha: todo lo de cerca se corre al cargar unos centimetros (torcer.js), y con ellas las rejas, las puertas y los carteles.
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { armar, LADO } from './casas.js';
import { conTiendas } from '../tiendas/lugares.js';
import { donde, campo, mueve, acomoda, MATERIALES } from './torcer.js';
import { ponerTorcidas } from './torcidas.js';
import { suelo, enMalla } from '../../src/terreno.js';
import { cruceDe } from '../oeste/relieve.js';
import { A } from '../../src/ajustes.js';
import { tramosDe } from '../../src/calles.js';

const SUPER = 4; // a mas de A.ciudadCajas metros, de a 4 x 4 bloques en una sola malla
const BASE = { teja: [.42, .17, .09], azotea: [.45, .30, .22] }; // los demas traen el color en cada punto
export async function ponerCiudad({ esc, materia, tono, plantados, cambia, mapa = null }) { // mapa: otro, para probar (prototipos/ver_tiendas.js)
  mapa ??= conTiendas(...await Promise.all(['mapa/mapa', 'tiendas/lugares'].map(async u => (await fetch(SITIO + `mundo/${u}.json`)).json()))); const { bloques, PZ: INS, fondos } = armar(mapa, suelo, (x, z) => cruceDe(x, z, 2), plantados), de = campo(donde(mapa), false), sombra = n => !/vereda|losa|madera|azotea/.test(n), mats = {}, nuevo = (n, x) => materia(n, new THREE.Color(...(BASE[n] || [1, 1, 1])), tono, { vertexColors: true, campo: true, ...x }), mat = n => mats[n] ??= nuevo(n);
  const malla = (n, L, sombra, tuerce) => { let nv = 0, ni = 0; for (const g of L) { nv += g.p.length; ni += g.i.length; } const P = new Float32Array(nv), N = new Float32Array(nv), C = new Float32Array(nv), E = new Float32Array(nv / 3 * 2), I = new Uint32Array(ni); let a = 0, b = 0; for (const g of L) { P.set(g.p, a); N.set(g.n, a); C.set(g.c, a); E.set(g.e, a / 3 * 2); for (let k = 0; k < g.i.length; k++) I[b + k] = g.i[k] + a / 3; a += g.p.length; b += g.i.length; } if (tuerce) mueve(L[0], n, P, de);
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.setAttribute('ext', new THREE.BufferAttribute(E, 2)); q.setIndex(new THREE.BufferAttribute(I, 1)); q.computeBoundingSphere(); const o = new THREE.Mesh(q, mat(n)); o.castShadow = sombra; o.receiveShadow = true; o.matrixAutoUpdate = false; return o; };
  const grupo = new THREE.Group(), solidos = [], Z = [], S = {}, B = []; // recta: lo que reemplaza la torcida, cuando esta
  for (const b of bloques) { const c = new THREE.Group(), l = new THREE.Group(), recta = new THREE.Group(); c.add(recta); for (const n in b.cerca.m) (MATERIALES.includes(n) ? recta : c).add(malla(n, [b.cerca.m[n]], sombra(n), true)); for (const n in b.lejos.m) { const o = malla(n, [b.lejos.m[n]], sombra(n)); l.add(o); solidos.push(o); } c.visible = false; grupo.add(c, l); const k = [b.i, b.j].map(v => Math.floor(v / SUPER)).join(), q = { i: b.i, j: b.j, x: b.x, z: b.z, d: Infinity, cerca: false, c, l, recta, hueco: null }; B.push(q); (S[k] ??= { b: [], g: [] }).b.push(q); for (const n in b.lejos.m) if (n !== 'losa') { const q = b.lejos.m[n], t = BASE[n]; S[k].g.push(t ? { ...q, c: q.c.map((v, i) => v * t[i % 3]) } : q); } }
  for (const s of Object.values(S)) { s.m = malla('cal', s.g, false); s.m.visible = false; s.g = null; grupo.add(s.m); Z.push(s); }
  esc.add(grupo); const torcidas = ponerTorcidas({ grupo, bloques: B, mapa, plantados, sombra, cambia, comun: mat, pared: n => nuevo(n, { gira: 1, canto: 1 }) }), o = new Float32Array(12);
  // contra que se choca en los fondos. Las tapias y las letrinas ya van en las paredes
  const CAJA = { pozo: [.72, .5, .72, 0, .45, 0], horno: [1, .9, 1, 0, .9, 0] }, fijos = [], troncos = []; for (const [n, x, z, g, e] of fondos.cosas) if (CAJA[n]) fijos.push([x, suelo(x, z), z, g, ...CAJA[n].map(v => v * e)]); else for (const a of [-1.9, 1.9]) for (const b of [-1.3, 1.3]) troncos.push([x + (Math.cos(g) * a + Math.sin(g) * b) * e, suelo(x, z), z + (Math.cos(g) * b - Math.sin(g) * a) * e, .1, 2.2]);
  for (const [x, z, n, e] of fondos.arboles) troncos.push([x, suelo(x, z), z, (n === 'higuera' ? .18 : .12) * e, 2.2]); for (const [ax, az, bx, bz] of fondos.tunas) { const x = (ax + bx) / 2, z = (az + bz) / 2; fijos.push([x, suelo(x, z), z, Math.atan2(az - bz, bx - ax), Math.hypot(bx - ax, bz - az) / 2, .9, .5, 0, .8, 0, , 1]); }
  // Las paredes cortadas a 25 cm del piso, para las gallinas de los fondos que quedan afuera del mapa de la Plaza. Son los mismos triangulos que frenan al jugador. Se sacan aca, al cargar: despues las mallas ya no estan en la memoria
  // MUROS: por bloque, [x, z, x, z] de cada pedazo. El piso se pregunta cada 4 metros, que es lo que mas tarda: alcanza, porque las paredes bajan un metro y medio mas
  const altos = new Map(), bajo = (x, z) => { const a = Math.round(x / 4), b = Math.round(z / 4), k = a * 4096 + b; let y = altos.get(k); if (y === undefined) altos.set(k, y = suelo(a * 4, b * 4)); return y; }, W = new Float32Array(6);
  const corta = ({ p: P, i: I }, S) => { for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; if (Math.max(P[a + 1], P[b + 1], P[c + 1]) - Math.min(P[a + 1], P[b + 1], P[c + 1]) < .1 || enMalla(P[a], P[a + 2]) && enMalla(P[b], P[b + 2]) && enMalla(P[c], P[c + 2])) continue;
    const h = bajo((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3) + .25; let k = 0; for (let e = 0; e < 3; e++) { const p = I[t + e] * 3, q = I[t + (e + 1) % 3] * 3, A = P[p + 1], B = P[q + 1]; if (A < h === B < h) continue; const u = (h - A) / (B - A); W[k++] = P[p] + (P[q] - P[p]) * u; W[k++] = P[p + 2] + (P[q + 2] - P[p + 2]) * u; } if (k === 4) S.push(W[0], W[1], W[2], W[3]); } };
  const MUROS = bloques.map(b => { const S = []; for (const n in b.lejos.m) if (n !== 'losa' && n !== 'vereda') corta(b.lejos.m[n], S); return { x: b.x, z: b.z, S: new Float32Array(S) }; }).filter(m => m.S.length);
  // las que hay a menos de r metros: caja(x, y, z, giro, medidas), como en mundo/oeste/choques.js. Un pedazo puede salirse de su bloque (de 131 m) hasta 30 metros
  function muros(x, z, r, caja) { for (const { x: a, z: b, S } of MUROS) { if (Math.abs(a - x) > 96 + r || Math.abs(b - z) > 96 + r) continue; for (let k = 0; k < S.length; k += 4) { const x0 = S[k], z0 = S[k + 1], dx = S[k + 2] - x0, dz = S[k + 3] - z0, l = Math.hypot(dx, dz) / 2, mx = x0 + dx / 2, mz = z0 + dz / 2; if (Math.abs(mx - x) < r + l && Math.abs(mz - z) < r + l) caja(mx, 0, mz, Math.atan2(-dz, dx), [l, .5, .05, 0, .5, 0]); } } }
  return { grupo, solidos, muros, fondos, fijos, troncos, piezas: INS, calles: tramosDe(mapa), torcidas,
    acomoda: (M, q, caja) => acomoda(M, q, caja, de, suelo), corre: (x, y, z) => { de(x, y - suelo(x, z), z, 0, o); return [x + o[0], y + o[1], z + o[2]]; }, // lo que va contra una pared se corre con ella
    reparte(c) { for (const s of Z) { let m = Infinity; for (const b of s.b) { b.d = Math.max(Math.abs(b.x - c.x), Math.abs(b.z - c.z)) - LADO / 2; m = Math.min(m, b.d); } const le = m > A.ciudadCajas; s.m.visible = le; for (const b of s.b) { b.cerca = !le && b.d < A.ciudadCerca - 65 && c.y < 90; b.c.visible = b.cerca; b.l.visible = !le && !b.cerca; } } torcidas.reparte(); } };
}
