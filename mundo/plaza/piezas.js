// Las piezas que se repiten en toda la ciudad: rejas, puertas, balcones, portales y remates. Una sola lista por pieza, para los edificios de la plaza y para las casas (mundo/ciudad/casas.js).
// La version de lejos sale de la de cerca: los mismos materiales, sin los relieves chicos ni las caras que dan a la pared. Antes estaba escrita a mano y era una tabla marron: a 75 metros
// una ventana perdia de golpe el marco blanco y los postigos verdes, y en las casas ni eso: quedaba el agujero.
// Hay un tercer escalon, para mas de MEDIO metros: solo los frentes, con el color en cada punto y en una sola malla. Ahi una ventana mide cinco puntos de la pantalla.
import * as THREE from '../../src/lib/three.js';
import { materia } from '../../src/dibujo/materia.js';
import { bordesDePieza } from '../ciudad/cantos.js';

const RADIO = { reja: 60, reja_luz: 60, puerta: 60, puerta_v: 60, puerta_a: 60, balcon: 70, portal_f: 80, balaustre: 60, pinaculo: 70, aljibe: 90, viga: 45, mechinal: 90, gargola: 60, bala: 60, poste: 120 }; // hasta donde va entera
const SIEMPRE = new Set(['portal', 'chimenea']), SIN_LEJOS = new Set(['viga', 'mechinal', 'gargola', 'bala', 'poste']), EXENTAS = new Set(['aljibe', 'balaustre', 'pinaculo']), SIN_SOMBRA = new Set(['mechinal', 'viga']);
const MEDIO = 170, EN_CASAS = 430; // las de las casas llegan hasta donde la manzana todavia puede estar entera; despues las reemplaza un paño pintado en la pared (casas.js)

// las partes sueltas de una malla: que triangulos tiene cada una, y su caja
function sueltas(g) {
  const p = g.attributes.position, I = g.index.array, por = new Map(), id = new Int32Array(p.count), pa = [], r = a => { while (pa[a] !== a) a = pa[a] = pa[pa[a]]; return a; };
  for (let i = 0; i < p.count; i++) { const k = [0, 1, 2].map(e => Math.round(p.getComponent(i, e) * 1000)).join(); if (!por.has(k)) { por.set(k, pa.length); pa.push(pa.length); } id[i] = por.get(k); }
  for (let i = 0; i < I.length; i += 3) { const a = r(id[I[i]]); pa[r(id[I[i + 1]])] = a; pa[r(id[I[i + 2]])] = r(a); }
  const S = new Map(), v = new THREE.Vector3(); for (let i = 0; i < I.length; i++) { const k = r(id[I[i]]); if (!S.has(k)) S.set(k, { t: [], c: new THREE.Box3() }); const s = S.get(k); s.t.push(I[i]); s.c.expandByPoint(v.fromBufferAttribute(p, I[i])); }
  return [...S.values()].map(({ t, c }) => { const d = c.getSize(new THREE.Vector3()), [l, m, e] = d.toArray().sort((a, b) => b - a); return { t, c, d, barra: m < .07, fina: e < .03, largo: l, area: l * m }; });
}
// lo torneado (jarrones, balaustres, el brocal del aljibe): el mismo perfil, con pocas caras. El radio a cada altura sale de los bordes que la cruzan
function torno(g, { t, c, d }, menos) {
  const p = g.attributes.position, x = (c.min.x + c.max.x) / 2, z = (c.min.z + c.max.z) / 2, fino = d.x < .25, chico = menos || fino, n = menos && fino ? 1 : chico ? 3 : 7, R = new Float32Array(n + 1);
  for (let j = 0; j <= n; j++) { const h = c.min.y + d.y * Math.min(.995, Math.max(.005, j / n)); for (let i = 0; i < t.length; i++) { const a = t[i], b = t[i % 3 === 2 ? i - 2 : i + 1], ya = p.getY(a), yb = p.getY(b); if ((ya - h) * (yb - h) > 0 || ya === yb) continue; const f = (h - ya) / (yb - ya); R[j] = Math.max(R[j], Math.hypot(p.getX(a) + (p.getX(b) - p.getX(a)) * f - x, p.getZ(a) + (p.getZ(b) - p.getZ(a)) * f - z)); } }
  return new THREE.LatheGeometry([...R].map((r, j) => new THREE.Vector2(r, c.min.y + d.y * j / n)), chico ? 4 : 8).translate(x, 0, z);
}
let lisa; const malla = (P, N) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); o.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); o.setIndex(new THREE.BufferAttribute(Uint16Array.from({ length: P.length / 3 }, (_, i) => i), 1)); return o; };
export function deLejos(partes, exenta, frentes) { // partes: [[geometria, material], ...]. frentes: el tercer escalon
  const todo = new THREE.Box3(); for (const [g] of partes) { g.computeBoundingBox(); todo.union(g.boundingBox); } const T = todo.getSize(new THREE.Vector3()), S = T.x * T.y, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), R = [], X = { P: [], N: [], C: [] };
  for (const [g, m] of partes) {
    const L = sueltas(g), mayor = Math.max(...L.map(s => s.area)), Q = L.filter(s => s.barra ? s.largo > .3 : s.area > (s.fina ? .5 : .15) * mayor); if (Q.reduce((s, q) => s + q.area, 0) < .04 * S) continue; // los relieves de los postigos no van; si no queda casi nada, tampoco el material (bisagras, llamadores, la soga)
    const junto = frentes && !m.emissive.getHex(), { P, N } = junto ? X : { P: [], N: [] }, p = g.attributes.position, nr = g.attributes.normal, pon = (g, i) => { const { position: p, normal: n } = g.attributes; P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); };
    for (const s of Q) { if (frentes && s.barra) continue;
      if (s.t.length > 300 && Math.abs(s.d.x - s.d.z) < .15 * s.d.x) { const o = torno(g, s, frentes), I = o.index.array; for (let i = 0; i < I.length; i++) pon(o, I[i]); continue; }
      const punta = s.c.min.x < todo.min.x + .25 ? -1 : s.c.max.x > todo.max.x - .25 ? 1 : 0;
      for (let i = 0; i < s.t.length; i += 3) { const [A, B, C] = [s.t[i], s.t[i + 1], s.t[i + 2]]; a.fromBufferAttribute(p, A); b.fromBufferAttribute(p, B).sub(a); c.fromBufferAttribute(p, C).sub(a); b.cross(c).normalize();
        if (!exenta && b.z < (frentes ? .7 : -.7)) continue; if (s.barra && !exenta && !(b.z > .7 || b.x * punta > .7 || s.largo === s.d.x && b.y > .7)) continue; pon(g, A); pon(g, B); pon(g, C); }
    }
    if (junto) while (X.C.length < P.length) X.C.push(m.color.r, m.color.g, m.color.b); else R.push([malla(P, N), m]);
  }
  if (X.P.length) { const g = malla(X.P, X.N); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(X.C), 3)); R.push([g, lisa ??= materia('lejos', new THREE.Color(1, 1, 1), '#b8452a', { vertexColors: true })]); }
  return R;
}

// los marcos, dinteles, antepechos y umbrales, de cerca, llevan el canto redondo, mas chico que el de la pared. En metros
const CANTO = { cal: .018, losa: .015 };
function redondas(PZ, materia) {
  const ya = new Map(), mats = {}; return ([g, m, nombre]) => { if (!CANTO[nombre]) return [g, m]; if (!ya.has(g)) { const r = bordesDePieza(g.attributes.position.array, g.attributes.normal.array, g.index.array, CANTO[nombre]), q = new THREE.BufferGeometry(); for (const [k, v, t] of [['position', r.p, 3], ['normal', r.n, 3], ['borde', r.borde, 4]]) q.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), t)); ya.set(g, [q, mats[nombre + m.color.getHexString()] ??= materia(nombre, m.color, '#b8452a', { canto: 1 })]); } return ya.get(g); };
}

// PZ: pieza -> [[geometria, material, nombre del material], ...]; deLaPlaza, deLasCasas: pieza -> [[x, y, z, giro, ancho, alto], ...]. acomoda(M, lugar, caja): corre una pieza con la pared torcida donde esta (ciudad.js)
export function ponerPiezas(PZ, deLaPlaza, deLasCasas, lod, { materia, acomoda }) {
  const redonda = redondas(PZ, materia), caja = new THREE.Box3();
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  for (const k in PZ) {
    const A = deLaPlaza[k] || [], B = deLasCasas[k] || [], L = [...A, ...B]; if (!L.length) continue; const M = new Float32Array(L.length * 16); caja.makeEmpty(); for (const [g] of PZ[k]) { g.computeBoundingBox(); caja.union(g.boundingBox); } const { min, max } = caja, C = [min.x, min.y, max.x, max.y];
    L.forEach((l, i) => { p.set(l[0], l[1], l[2]); q.setFromAxisAngle(Y, l[3]); k === 'viga' ? s.set(l[4], l[4], l[5]) : s.set(l[4], l[5], 1); m.compose(p, q, s).toArray(M, i * 16); if (i >= A.length) { acomoda(M, i * 16, C); M[i * 16 + 7] = EN_CASAS; } });
    const una = SIEMPRE.has(k) || SIN_LEJOS.has(k), lejos = f => una ? null : deLejos(PZ[k], EXENTAS.has(k), f).map(x => [...x, k === 'balcon' && !f]);
    lod(PZ[k].map(redonda).map(([g, m]) => [g, m, !SIN_SOMBRA.has(k)]), lejos(false), M, L.length, SIEMPRE.has(k) ? 0 : RADIO[k] || 90, lejos(true), MEDIO);
  }
}
