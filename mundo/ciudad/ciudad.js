// Pone en escena las casas del centro que salen del mapa (casas.js). De cerca, con todo; a mas de A.ciudadCerca metros, cajas.
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { armar } from './casas.js';
import { suelo } from '../../src/terreno.js';
import { cruceDe } from '../oeste/relieve.js';
import { A } from '../../src/ajustes.js';
import { tramosDe } from '../../src/calles.js';

const SUPER = 4; // a mas de A.ciudadCajas metros, de a 4 x 4 bloques en una sola malla
const BASE = { teja: [.42, .17, .09], azotea: [.45, .30, .22] }; // los demas traen el color en cada punto
export async function ponerCiudad({ esc, materia, tono, plantados }) {
  const mapa = await (await fetch(SITIO + 'mundo/mapa/mapa.json')).json(), { bloques, PZ: INS, fondos } = armar(mapa, suelo, (x, z) => cruceDe(x, z, 2), plantados), mats = {}, mat = n => mats[n] ??= materia(n, new THREE.Color(...(BASE[n] || [1, 1, 1])), tono, { vertexColors: true, campo: true });
  const malla = (n, L, sombra) => { let nv = 0, ni = 0; for (const g of L) { nv += g.p.length; ni += g.i.length; } const P = new Float32Array(nv), N = new Float32Array(nv), C = new Float32Array(nv), E = new Float32Array(nv / 3 * 2), I = new Uint32Array(ni); let a = 0, b = 0; for (const g of L) { P.set(g.p, a); N.set(g.n, a); C.set(g.c, a); E.set(g.e, a / 3 * 2); for (let k = 0; k < g.i.length; k++) I[b + k] = g.i[k] + a / 3; a += g.p.length; b += g.i.length; }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.setAttribute('ext', new THREE.BufferAttribute(E, 2)); q.setIndex(new THREE.BufferAttribute(I, 1)); q.computeBoundingSphere(); const o = new THREE.Mesh(q, mat(n)); o.castShadow = sombra; o.receiveShadow = true; o.matrixAutoUpdate = false; return o; };
  const grupo = new THREE.Group(), solidos = [], Z = [], S = {};
  for (const b of bloques) { const c = new THREE.Group(), l = new THREE.Group(); for (const n in b.cerca.m) c.add(malla(n, [b.cerca.m[n]], !/vereda|losa|madera|azotea/.test(n))); for (const n in b.lejos.m) { const o = malla(n, [b.lejos.m[n]], !/vereda|losa|madera|azotea/.test(n)); l.add(o); solidos.push(o); } c.visible = false; grupo.add(c, l); const k = [b.x, b.z].map(v => Math.floor(v / 131 / SUPER)).join(); (S[k] ??= { b: [], g: [] }).b.push({ x: b.x, z: b.z, c, l }); for (const n in b.lejos.m) if (n !== 'losa') { const q = b.lejos.m[n], t = BASE[n]; S[k].g.push(t ? { ...q, c: q.c.map((v, i) => v * t[i % 3]) } : q); } }
  for (const s of Object.values(S)) { s.m = malla('cal', s.g, false); s.m.visible = false; s.g = null; grupo.add(s.m); Z.push(s); }
  esc.add(grupo);
  // contra que se choca en los fondos. Las tapias y las letrinas ya van en las paredes
  const CAJA = { pozo: [.72, .5, .72, 0, .45, 0], horno: [1, .9, 1, 0, .9, 0] }, fijos = [], troncos = []; for (const [n, x, z, g, e] of fondos.cosas) if (CAJA[n]) fijos.push([x, suelo(x, z), z, g, ...CAJA[n].map(v => v * e)]); else for (const a of [-1.9, 1.9]) for (const b of [-1.3, 1.3]) troncos.push([x + (Math.cos(g) * a + Math.sin(g) * b) * e, suelo(x, z), z + (Math.cos(g) * b - Math.sin(g) * a) * e, .1, 2.2]);
  for (const [x, z, n, e] of fondos.arboles) troncos.push([x, suelo(x, z), z, (n === 'higuera' ? .18 : .12) * e, 2.2]); for (const [ax, az, bx, bz] of fondos.tunas) { const x = (ax + bx) / 2, z = (az + bz) / 2; fijos.push([x, suelo(x, z), z, Math.atan2(az - bz, bx - ax), Math.hypot(bx - ax, bz - az) / 2, .9, .5, 0, .8, 0]); }
  return { grupo, solidos, fondos, fijos, troncos, piezas: INS, calles: tramosDe(mapa), reparte(c) { for (const s of Z) { const B = s.b.map(b => Math.max(Math.abs(b.x - c.x), Math.abs(b.z - c.z)) - 65), le = Math.min(...B) > A.ciudadCajas; s.m.visible = le; s.b.forEach((b, i) => { if (le) { b.c.visible = b.l.visible = false; return; } const d = Math.max(Math.abs(b.x - c.x), Math.abs(b.z - c.z)) - 65, cerca = d < A.ciudadCerca - 65 && c.y < 90; b.c.visible = cerca; b.l.visible = !cerca; }); } } };
}
