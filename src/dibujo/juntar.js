// Muchas mallas quietas con el mismo material, en un solo dibujo.
// Cada dibujo le cuesta unos 5 microsegundos al hilo, y la ciudad eran 1.700 mallas con 9 materiales. Aca se copian todas las de un material a una sola geometria, ya en coordenadas del mundo,
// y en cada cuadro se le pasa a la placa la lista de pedazos que se ven (multiDrawElementsWEBGL): cada manzana se sigue descartando por separado. Al material no se le toca nada: es el mismo programa de siempre.
//   juntar(raiz, enLugar)   junta lo que cuelga de `raiz` y lo pone en `enLugar` (o en la misma raiz). Las mallas originales salen de la escena, pero mandan igual: si a una, o a un grupo de
//                           los que la contenian, le apagan `visible` o la mudan de capa, su pedazo deja de dibujarse. Lo repetido, lo que tiene huesos y lo que se mueve (userData.mueve) queda como estaba.
//   atajo(gl)               una vez, con el contexto recien hecho: es quien cambia el dibujo entero por la lista de pedazos
//   repasa()                una vez por cuadro, despues de mirar() (recorte.js): elige los pedazos
import * as THREE from '../lib/three.js';
import { deCamara, planos, SOLO_SOMBRA } from './recorte.js';

export const LOTES = []; let VA = null; // VA: la lista del lote que se esta por dibujar
const M3 = new THREE.Matrix3(), V = new THREE.Vector3(), PV = new THREE.Matrix4(), SOL = new Float64Array(20);

export function atajo(gl) {
  const ext = gl.getExtension('WEBGL_multi_draw'), uno = gl.drawElements.bind(gl);
  gl.drawElements = (modo, n, tipo, desde) => { const q = VA; if (!q) return uno(modo, n, tipo, desde); VA = null; if (ext) ext.multiDrawElementsWEBGL(modo, q.N, 0, tipo, q.D, 0, q.k); else for (let i = 0; i < q.k; i++) uno(modo, q.N[i], tipo, q.D[i]); };
}

const lista = n => ({ N: new Int32Array(n), D: new Int32Array(n), k: 0, total: 0 });
const suma = (q, L, i) => { L.N[L.k] = q.cuantos[i]; L.D[L.k++] = q.desde[i] * 4; L.total += q.cuantos[i]; };
const prendido = c => { for (let i = 0; i < c.length; i++) if (!c[i].visible) return false; return (c[0].layers.mask & 1) === 1; };
const toca = (P, E, e) => { const x = E[e], y = E[e + 1], z = E[e + 2], r = -E[e + 3]; for (let k = 0; k < 20; k += 4) if (P[k] * x + P[k + 1] * y + P[k + 2] * z + P[k + 3] < r) return false; return true; };

function lote(L, material) {
  const g = new THREE.BufferGeometry(), n = L.length, de = L.map(l => l.o.geometry); let nv = 0, ni = 0; for (const q of de) { nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
  const desde = new Uint32Array(n), cuantos = new Uint32Array(n), E = new Float32Array(n * 4), I = new Uint32Array(ni), pos = new Float32Array(nv * 3), nor = new Int16Array(nv * 4), otros = Object.keys(de[0].attributes).filter(k => k !== 'position' && k !== 'normal').map(k => { const a = de[0].attributes[k]; return [k, new a.array.constructor(nv * a.itemSize), a.itemSize, a.normalized]; });
  let a = 0, b = 0; L.forEach(({ o }, i) => {
    const q = de[i], P = q.attributes.position, N = q.attributes.normal, m = P.count, M = o.matrixWorld; M3.getNormalMatrix(M); q.computeBoundingSphere(); V.copy(q.boundingSphere.center).applyMatrix4(M).toArray(E, i * 4); E[i * 4 + 3] = q.boundingSphere.radius * M.getMaxScaleOnAxis() * 1.0001 + .01;
    const e = M.elements, f = M3.elements; for (let v = 0, k = a * 3, l = a * 4; v < m; v++, k += 3, l += 4) { const x = P.getX(v), y = P.getY(v), z = P.getZ(v), p = N.getX(v), r = N.getY(v), s = N.getZ(v), nx = f[0] * p + f[3] * r + f[6] * s, ny = f[1] * p + f[4] * r + f[7] * s, nz = f[2] * p + f[5] * r + f[8] * s, d = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); // un millon de puntos: con los vectores de three.js tardaba un segundo
      pos[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; nor[l] = Math.round(nx * d); nor[l + 1] = Math.round(ny * d); nor[l + 2] = Math.round(nz * d); }
    for (const [k, A, t] of otros) { const s = q.attributes[k], F = s.array, salto = s.isInterleavedBufferAttribute ? s.data.stride : t, de0 = s.offset || 0; for (let v = 0; v < m; v++) for (let c = 0; c < t; c++) A[(a + v) * t + c] = F[v * salto + de0 + c]; }
    const x = q.index?.array, c = x ? q.index.count : m; for (let k = 0; k < c; k++) I[b + k] = (x ? x[k] : k) + a; desde[i] = b; cuantos[i] = c; a += m; b += c;
  });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); for (const [k, A, t, no] of otros) g.setAttribute(k, new THREE.BufferAttribute(A, t, no)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
  // subida la geometria, la copia que queda del lado del procesador no la lee nadie
  for (const k in g.attributes) g.attributes[k].onUpload(function () { this.array = new this.array.constructor(0); }); g.index.onUpload(function () { this.array = new this.array.constructor(0); });
  const { o } = L[0], x = new THREE.Mesh(g, material); x.userData = { ...o.userData }; x.castShadow = o.castShadow; x.receiveShadow = o.receiveShadow; x.renderOrder = o.renderOrder; x.name = o.name; return ponLote(x, { desde, cuantos, E, cadenas: L.map(l => l.cadena) });
}
// x: la malla con la geometria de todos. desde, cuantos: los indices de cada pedazo; E: su esfera; cadenas: lo que tiene que estar prendido para que se vea
export function ponLote(x, { desde, cuantos, E, cadenas }) {
  const g = x.geometry, n = desde.length, q = { x, desde, cuantos, E, cadenas, n, orden: new Uint32Array(n).map((_, i) => i), d2: new Float32Array(n), ultimo: new THREE.Vector3(1e9, 0, 0), ve: lista(n), som: lista(n) }; x.frustumCulled = false; x.matrixAutoUpdate = false; x.lote = q;
  const dibuja = L => { VA = L; g.drawRange.count = L.total; }, suelta = () => { VA = null; }; // three.js cuenta los triangulos por drawRange
  x.onBeforeRender = (R, esc, cam) => { if (cam === q.cam) return dibuja(q.ve); const T = q.som; T.k = T.total = 0; for (let i = 0; i < n; i++) if (prendido(q.cadenas[i])) suma(q, T, i); dibuja(T); };
  x.onBeforeShadow = (R, o, cam, sol) => { planos(PV.multiplyMatrices(sol.projectionMatrix, sol.matrixWorldInverse), SOL); const T = q.som; T.k = T.total = 0; for (let i = 0; i < n; i++) if (prendido(q.cadenas[i]) && toca(SOL, E, i * 4)) suma(q, T, i); dibuja(T); };
  x.onAfterRender = x.onAfterShadow = suelta; LOTES.push(q); return x;
}

export function juntar(raiz, enLugar = raiz) {
  raiz.updateMatrixWorld(true); const G = new Map(); const ve = (o, C) => { if (o.userData.mueve || o.lote) return; const c = [o, ...C]; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.children.length) {
      const k = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, ...Object.entries(o.geometry.attributes).map(([k, a]) => k + a.itemSize + (k === 'position' || k === 'normal' ? '' : a.array.constructor.name)).sort()].join(); (G.get(k) || G.set(k, []).get(k)).push({ o, cadena: c }); }
    for (const h of o.children) ve(h, c); }; for (const h of [...raiz.children]) ve(h, []);
  const S = []; for (const L of G.values()) { if (L.length < 2) continue; const x = lote(L, L[0].o.material); for (const { o } of L) { o.removeFromParent(); o.geometry.dispose(); o.geometry = null; } enLugar.add(x); x.updateMatrixWorld(true); S.push(x); }
  const vacia = o => { for (const h of [...o.children]) vacia(h); if (o !== raiz && o.type !== 'Mesh' && !o.children.length && !o.isLight) o.removeFromParent(); }; vacia(raiz); return S;
}

export function repasa() {
  const { P, ojo, cam } = deCamara(); for (const q of LOTES) {
    const { x, n, E, orden, d2, ve } = q; q.cam = cam; ve.k = ve.total = 0; let p = x.parent, si = true; for (; p; p = p.parent) if (!p.visible) { si = false; break; } if (!si) continue;
    // de cerca a lejos, para que lo tapado no se pinte. De un cuadro a otro el orden casi no cambia, asi que se corrige cada tres metros y sale barato
    if (q.ultimo.distanceToSquared(ojo) > 9) { q.ultimo.copy(ojo); for (let i = 0; i < n; i++) d2[i] = Math.hypot(E[i * 4] - ojo.x, E[i * 4 + 1] - ojo.y, E[i * 4 + 2] - ojo.z) - E[i * 4 + 3]; for (let i = 1; i < n; i++) { const v = orden[i], d = d2[v]; let j = i - 1; while (j >= 0 && d2[orden[j]] > d) { orden[j + 1] = orden[j]; j--; } orden[j + 1] = v; } }
    for (let j = 0; j < n; j++) { const i = orden[j]; if (toca(P, E, i * 4) && prendido(q.cadenas[i])) suma(q, ve, i); }
    x.layers.mask = ve.k ? 1 | 1 << SOLO_SOMBRA : 1 << SOLO_SOMBRA; // si no se ve ningun pedazo, la camara ni lo mira; la sombra, si
  }
}
