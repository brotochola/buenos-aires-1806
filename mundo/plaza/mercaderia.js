// La mercaderia del mercado, dibujada: que forma tiene cada cosa, las pilas enteras (una sola malla mientras nadie las toca) y las piezas sueltas que mueve la fisica (patadas.js).
// Cuantas hay, donde van y cuanto pesan esta en puestos.js.
import * as THREE from '../../src/lib/three.js';
import { mergeGeometries } from '../../src/lib/three.js';
import { porVista } from '../../src/dibujo/recorte.js';
import { PILAS, TIPOS, pila as reparte } from './puestos.js';
import { MON, PZ } from './patadas.js';

export const bola = (a, b) => { const g = new THREE.SphereGeometry(1, a, b); g.deleteAttribute('uv'); return g; }, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
export const forma = (g, f, col) => { const p = g.attributes.position, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, ...f(x, y, z)); C.set(col(x, y, z), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
export const pasa = (g, x, y, z, e, gx = 0, gy = 0, gz = 0) => g.clone().applyMatrix4(m4.compose(v0.set(x, y, z), q4.setFromEuler(e4.set(gx, gy, gz, 'YXZ')), v1.setScalar(e)));
export const tiñe = (g, k) => { const c = g.attributes.color; for (let i = 0; i < c.array.length; i++) c.array[i] *= k[i % 3]; return g; }, onda = (x, y, z, k) => Math.sin(x * 5.1 * k + 1) * Math.sin(y * 4.3 * k + 2) * Math.sin(z * 4.7 * k);
const N = [18, 13], L = [7, 5]; // vueltas y filas de cada fruta, de cerca y de lejos
const UNA = {
  naranja: d => forma(bola(...d), (x, y, z) => { const h = 1 - .10 * Math.max(0, y - .82) * 5; return [x * h, y * h * .95, z * h]; }, (x, y, z) => { const v = .9 + .2 * onda(x, y, z, 1), t = y > .96 ? .35 : 1; return [.44 * v * t, .125 * v, .010 * v * t]; }),
  zapallo: d => forma(bola(d[0] === 18 ? 30 : 10, d[1]), (x, y, z) => { const a = Math.atan2(z, x), s = Math.hypot(x, z), r = 1 + .085 * (Math.abs(Math.cos(a * 5)) - .6) * s, h = .74 - .22 * Math.max(0, 1 - s * 2.4); return [x * r, y * h, z * r]; }, (x, y, z) => { const a = Math.atan2(z, x), v = .72 + .34 * Math.abs(Math.cos(a * 5)), m = .5 + .5 * onda(x, y, z, 1.4); return [(.17 + .13 * m) * v, (.115 + .015 * m) * v, (.045 - .018 * m) * v]; }),
  papa: d => forma(bola(...d), (x, y, z) => { const r = 1 + .16 * onda(x, y, z, .7); return [x * 1.3 * r, y * .82 * r, z * r]; }, (x, y, z) => { const v = .8 + .35 * onda(x, y, z, 1.7); return [.155 * v, .100 * v, .055 * v]; }),
  cebolla: d => forma(bola(...d), (x, y, z) => { const t = Math.max(0, y - .7) / .3; return [x * (1 - t * .55), y * .9 + t * t * .75, z * (1 - t * .55)]; }, (x, y, z) => { const v = .85 + .2 * Math.sin(Math.atan2(z, x) * 9); return [.27 * v, .095 * v, .035 * v]; }),
  huevo: d => forma(bola(...d), (x, y, z) => [x * 1.32 * (1 + .1 * x), y, z * (1 - .07 * x)], () => [.50, .41, .31]),
  // una perdiz muerta, de costado: cuerpo, cuello doblado, cabeza y cola
  perdiz: d => { const c = forma(bola(...d), (x, y, z) => [x * 1.35, y * .80, z * .88], (x, y, z) => { const v = .62 + .55 * Math.abs(onda(x, y, z, 2.6)) + (z > .3 ? .25 : 0); return [.225 * v, .145 * v, .078 * v]; }), k = forma(bola(d[0] >> 1, d[1] >> 1), (x, y, z) => [1.25 + (x + 1) * .55, -.18 + y * .26 - (x + 1) * .18, z * .24 + (x + 1) * .16], (x, y, z) => [.19, .125, .070]), t = forma(bola(5, 4), (x, y, z) => [2.35 + x * .30, -.50 + y * .24, .36 + z * .22], x => x > .6 ? [.10, .06, .035] : [.17, .11, .06]), a = forma(bola(d[0] >> 1, d[1] >> 1), (x, y, z) => [-.15 + x * 1.15, .30 + y * .42 - x * .10, .30 + z * .62], (x, y, z) => { const v = .55 + .6 * Math.abs(Math.sin(x * 14)); return [.165 * v, .10 * v, .055 * v]; }), w = forma(bola(6, 4), (x, y, z) => [-1.45 + x * .5, -.15 + y * .12, z * .34], () => [.13, .085, .05]); return mergeGeometries([c, k, t, a, w]); },
  // pescado de rio: sabalo o boga, con el lomo oscuro y la panza de plata
  pez: d => { const c = forma(bola(d[0], d[1]), (x, y, z) => { const f = 1 - .72 * Math.max(0, x) ** 1.6; return [x * 3.1, y * 1.05 * f, z * .42 * f]; }, (x, y) => { const v = .5 + .5 * -y; return [.13 + .42 * v, .13 + .42 * v, .10 + .39 * v]; }), t = forma(bola(6, 4), (x, y, z) => [3.0 + (x + 1) * .55, y * (.30 + .75 * (x + 1) / 2), z * .06], () => [.18, .14, .10]); return mergeGeometries([c, t]); },
};
const CACHE = {}; export const una = (q, cerca) => (CACHE[q + (cerca ? 1 : 0)] ??= UNA[q](cerca ? N : L)).clone();
// una pila entera, en sus dos tamaños. datos: lo que devuelve pila(), en puestos.js
export const montada = (q, T = PILAS[q]) => [1, 0].map(c => mergeGeometries(Array.from({ length: T.length / 10 }, (_, k) => { const t = T.subarray(k * 10, k * 10 + 10); return tiñe(pasa(una(q, c), ...t.subarray(0, 7)), t.subarray(7)); })));
export const montadaDe = (q, n, r, o) => montada(q, reparte(n, r, o));

// un huevo estrellado: la clara, la yema y tres pedazos de cascara
function estrellado() {
  const clara = new THREE.CircleGeometry(.052, 26, 0, Math.PI * 2).rotateX(-Math.PI / 2); clara.deleteAttribute('uv'); forma(clara, (x, y, z) => { const a = Math.atan2(z, x), d = Math.hypot(x, z), r = 1 + .24 * Math.sin(a * 3 + 1) + .15 * Math.sin(a * 5) + .10 * Math.sin(a * 8 + 2); return [x * r, d < .01 ? .006 : .0015, z * r]; }, () => [.30, .27, .20]);
  const yema = forma(bola(12, 6), (x, y, z) => [x * .0165 + .006, .003 + Math.max(0, y) * .008, z * .0155 - .004], () => [.62, .24, .012]), casc = [[.034, .01, .4], [-.03, .024, 2], [-.012, -.036, 4]].map(([a, b, g], i) => { const c = new THREE.SphereGeometry(.019, 9, 5, 0, 4.2, 0, 1.15); c.deleteAttribute('uv'); return pasa(forma(c, (x, y, z) => [x, y, z], () => [.52, .43, .33]), a, i === 1 ? .017 : -.006, b, 1, i === 1 ? 3 : .3, g, .25); });
  return mergeGeometries([clara, yema, ...casc]);
}

const CERCA = 13, HASTA = 70, ROTO = 9;
// las piezas sueltas. mallas: { tipo: { cerca: [geometria, material], lejos, mundo } }, para lo que no es fruta; las gallinas las mueve quien las hizo (gallina(i, M))
export function ponSueltas({ A, grupo, color, brilla, mallas = {}, gallina = null }) {
  const { M, e, tono } = A, NM = M.length, q0 = new THREE.Quaternion(), p0 = new THREE.Vector3(), s0 = new THREE.Vector3(), m0 = new THREE.Matrix4(), T = {};
  const nueva = (g, m, n, sombra) => { const o = new THREE.InstancedMesh(g, m, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage); o.count = 0; o.frustumCulled = false; o.castShadow = sombra; o.receiveShadow = true; o.matrixAutoUpdate = false; o.visible = false; o.name = 'suelta'; if (sombra) o.userData.mueve = 1; grupo.add(o); return porVista(o); };
  for (const q in TIPOS) { const n = M.reduce((a, m) => a + (m.q === q ? m.n : 0), 0); if (!n || q === 'gallina') continue; const m = mallas[q], fr = q === 'naranja' ? brilla : color; T[q] = { a: nueva(...(m ? m.cerca : [una(q, 1), fr]), n, true), b: nueva(...(m ? m.lejos : [una(q, 0), color]), n, false), mundo: m?.mundo || null }; }
  const rota = nueva(estrellado(), brilla, 400, false); let ver = -1, queda = 0, cx = 1e9, cz = 1e9;
  // B y N: la columna de la fisica en los dos ultimos pasos; mez: cuanto va del ultimo. Devuelve si habia algo que acomodar
  return { T, rota, cuadro(N, B, mez, ojo) {
    const camina = (ojo.x - cx) ** 2 + (ojo.z - cz) ** 2 > 4; if (B[0] !== ver) { ver = B[0]; queda = 4; } if (!queda && !camina) return false; if (queda) queda--; cx = ojo.x; cz = ojo.z; const k = Math.min(1, mez);
    for (const q in T) T[q].a.count = T[q].b.count = 0; rota.count = 0;
    for (let j = 0; j < NM; j++) { if (!B[MON + j]) continue; const m = M[j], t = T[m.q], d = Math.hypot(m.x - ojo.x, m.z - ojo.z); if (d > HASTA + 20) continue;
      for (let i = m.i0, h = i + m.n, o = PZ + i * 7; i < h; i++, o += 7) {
        if (B[o + 6] === ROTO) { if (rota.count >= 400) continue; p0.set(B[o], B[o + 1] + .004 + (i % 7) * .0006, B[o + 2]); q0.set(0, Math.sin(B[o + 3] / 2), 0, Math.cos(B[o + 3] / 2)); m0.compose(p0, q0, s0.set(B[o + 4], 1, B[o + 4])); m0.toArray(rota.instanceMatrix.array, rota.count++ * 16); continue; }
        const x = N[o] + (B[o] - N[o]) * k, y = N[o + 1] + (B[o + 1] - N[o + 1]) * k, z = N[o + 2] + (B[o + 2] - N[o + 2]) * k, s = N[o + 3] * B[o + 3] + N[o + 4] * B[o + 4] + N[o + 5] * B[o + 5] + N[o + 6] * B[o + 6] < 0 ? -1 : 1, u = (1 - k) * s;
        p0.set(x, y, z); q0.set(N[o + 3] * u + B[o + 3] * k, N[o + 4] * u + B[o + 4] * k, N[o + 5] * u + B[o + 5] * k, N[o + 6] * u + B[o + 6] * k).normalize(); m0.compose(p0, q0, s0.setScalar(e[i])); if (!t) { gallina?.(i, p0, q0); continue; } const c = Math.hypot(x - ojo.x, z - ojo.z) < CERCA ? t.a : t.b, n = c.count++; if (t.mundo) m0.multiply(t.mundo); m0.toArray(c.instanceMatrix.array, n * 16); const C = c.instanceColor.array; C[n * 3] = tono[i * 3]; C[n * 3 + 1] = tono[i * 3 + 1]; C[n * 3 + 2] = tono[i * 3 + 2]; } }
    for (const q in T) { lista(T[q].a); lista(T[q].b); } lista(rota); return true; } };
}
function lista(o) { const n = o.count; o.visible = n > 0; if (!n) return; o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; }
