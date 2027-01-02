// El Cabildo, de la galeria para adentro. Las paredes, los pisos y los techos salen de levantar.mjs y llegan junto con la plaza: sin ellas el edificio estaria hueco y se veria a traves.
// Las alturas, las puertas y los colores: planta.js. La luz guardada, una imagen por momento del dia: blender/cabildo/hornear.py
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { materia, conDatos, claseDe, cargaTextura, U } from '../../src/dibujo/materia.js';
import { mate, copias, modelos, entera } from '../../src/dibujo/muebles.js'; import { cedeCuadro } from '../../src/dibujo/detalle.js'; import { lector } from '../tuneles/lee.js';
import { MOMENTOS } from '../../src/datos.js'; import { COLOR, CUARTOS, ARRIBA, FRENTE, FONDO, LOTE, H } from './planta.js'; import { CABILDO } from '../tuneles/trazado.js'; import { puertas } from './puertas.js';
const HERRAJE = { madera: [.11, .066, .038], madera_verde: [.10, .17, .12], hierro: [.03, .03, .03] };

// si ese lugar de la plaza esta adentro del Cabildo: ahi no crece nada. El terreno del fondo es aparte
export const bajoTecho = (x, z) => { const u = x - CABILDO.x, v = CABILDO.z - z; return u > LOTE[0] && u < LOTE[1] && v > FRENTE[0] && v < (u < -9.4 ? FONDO[1] : FONDO[0]); };
const mallas = async () => { const [J, choca, bin, topes] = await Promise.all([...['muros', 'topes'].map(n => fetch(`${SITIO}mundo/cabildo/${n}.json`).then(r => r.json())), ...['muros', 'topes'].map(n => fetch(`${SITIO}mundo/cabildo/${n}.bin`).then(r => r.arrayBuffer()))]); return { J, choca, bin, topes: new Uint8Array(topes) }; };
export const pideCabildo = () => { const p = mallas(); p.catch(() => { }); return p; }; // se pide apenas empieza la carga, y se arma despues de la plaza

export async function ponerCabildo({ pedido, escena, tono, halo, estrena, falla, gente }) { // gente: la baja y la arma (gente.js); se llama despues de los muebles
  const { J, choca, bin, topes } = await pedido, luz = { tLuz: { value: U.tLuz.value }, kLuz: { value: 0 }, lTop: { value: new THREE.Vector2(1, 1) }, cual: { value: new THREE.Vector4(1, 0, 0, 0) } }, grupo = new THREE.Group(), cache = {}, aire = { uPul: new THREE.Vector4(0, 1, 1, 1), uLla: Array.from({ length: 9 }, () => new THREE.Vector4()) }; let puesta = false, crudo = null; grupo.name = 'cabildo_adentro';
  const solidos = J.mallas.map(r => {
    const [m, color] = COLOR[r.m], g = new THREE.BufferGeometry(), q = new Uint16Array(bin, r.p, r.n * 4), P = new Float32Array(r.n * 3); for (let i = 0; i < r.n; i++) for (let e = 0; e < 3; e++) P[i * 3 + e] = J.lo[e] + q[i * 4 + e] / 65535 * J.tam[e];
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, r.no, r.n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, r.uv, r.n * 2), 2, true));
    { const de = new Uint16Array(bin, r.c, r.n), T = new Uint8Array(r.n * 4); for (let i = 0; i < r.n; i++) for (let e = 0; e < 4; e++) T[i * 4 + e] = topes[de[i] * 4 + e]; g.setAttribute('tope', new THREE.BufferAttribute(T, 4, true)); } // el maximo de luz de su cara, uno por momento del dia
    g.setAttribute('dib', new THREE.BufferAttribute(r.d === undefined ? new Float32Array(r.n * 3) : new Float32Array(bin, r.d, r.n * 3), 3)); // en las bovedas, por donde va el dibujo del revoque
    g.setIndex(new THREE.BufferAttribute(r.n > 65535 ? new Uint32Array(bin, r.i, r.ni) : new Uint16Array(bin, r.i, r.ni), 1));
    const o = new THREE.Mesh(conDatos(g, new THREE.Color(...color), tono, r.m === 'sucia' ? 1.5 : r.m === 'cal' ? .6 : 1, m), cache[claseDe(m)] ??= materia(m, new THREE.Color(1, 1, 1), '#888', { junta: 1, vertexColors: true }, luz)); // la cal de los cuartos con presos esta mas caida
    o.name = 'cabildo_adentro__' + r.m; o.castShadow = o.receiveShadow = true; grupo.add(o); return o;
  });
  // las puertas y las rejas no tienen lugar en la imagen: toman la luz del aire, como la gente
  for (const [m, [P, N, I]] of Object.entries(puertas(J.hojas))) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1));
    if (m === 'topes') { solidos.push(new THREE.Mesh(g)); continue; } const o = new THREE.Mesh(g, materia(m, new THREE.Color(...HERRAJE[m]), tono)); o.name = 'cabildo_puertas__' + m; o.castShadow = o.receiveShadow = true; grupo.add(o); }
  { const P = [], I = []; for (const c of choca) { const a = P.length / 3; P.push(...c); I.push(...[0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7].map(i => a + i)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); solidos.push(new THREE.Mesh(g)); } // los muebles: se choca contra una caja por cada uno, aunque todavia no hayan bajado
  escena.add(grupo); grupo.updateMatrixWorld(true);
  const adentro = ponerCosas({ aire, halo, estrena, falla, luz, de: escena, gente });
  return {
    grupo, solidos, hojas: J.hojas,
    // la luz de ese momento del dia. Devuelve una funcion que la pone: se cambia en el mismo cuadro que la de la plaza
    async trae(id) {
      const [T, t, a] = await Promise.all([tabla ??= fetch(SITIO + 'mundo/cabildo/luz.json').then(r => r.json()), cargaTextura(`${SITIO}mundo/cabildo/luz_${id}.webp`, 'color').then(t => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }), puntos(id)]), { o, t: tam, n } = T.grilla; let listo = false;
      return g => { if (listo) return; listo = true; const v = luz.tLuz.value; luz.tLuz.value = t; if (puesta) v.dispose(); puesta = true; luz.lTop.value.set(adentro.top = T[id].top * g, 1); adentro.noche = id === 'noche'; adentro.momento(MOMENTOS.findIndex(m => m.id === id)); luz.cual.value.set(...MOMENTOS.map(m => +(m.id === id))); luz.kLuz.value = 1;
        const V = volumenes(a, n); crudo = a; aire.tAirA?.dispose(); aire.tAirD?.dispose(); Object.assign(aire, { tAirA: V[0], tAirD: V[1], airO: new THREE.Vector3(...o), airT: new THREE.Vector3(...tam), airN: new THREE.Vector3(...n) }); aire.uPul.set(1, T[id].aire * g, 1, 1); };
    },
    aire, cuadro: adentro.cuadro, anima: adentro.anima, trae_cosas: adentro.trae, cosas: adentro,
    // cuanta luz hay en ese punto, o -1 si es afuera: con esto el ojo se acomoda (acostumbra, en visor.js)
    luzEn(p) {
      const v = CABILDO.z - p.z, u = p.x - CABILDO.x; if (!aire.tAirA || v < FRENTE[0] || v > FONDO[1] || u < LOTE[0] || u > LOTE[1] || p.y > H.alero || p.y > H.azotea && v > FRENTE[1]) return -1;
      const o = aire.airO, t = aire.airT, n = aire.airN, d = crudo, x = enGrilla(p.x - o.x, t.x, n.x), y = enGrilla(p.y - o.y, t.y, n.y), z = enGrilla(p.z - o.z, t.z, n.z), ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let s = 0;
      for (let c = 0; c < 8; c++) { const a = c & 1, b = c >> 1 & 1, e = c >> 2, k = (((iy + b) * n.z + iz + e) * n.x + ix + a) * 4, w = (a ? x - ix : 1 - x + ix) * (b ? y - iy : 1 - y + iy) * (e ? z - iz : 1 - z + iz); s += w * ((d[k] / 255) ** 4 * .3 + (d[k + 1] / 255) ** 4 * .59 + (d[k + 2] / 255) ** 4 * .11); } // entre los ocho puntos que lo rodean
      return s * aire.uPul.y;
    },
  };
}
let tabla = null; const enGrilla = (a, tam, n) => Math.min(n - 1.001, Math.max(0, a / tam * (n - 1))); // en que lugar de la grilla cae, sin salirse

// ---------- los muebles (blender/cabildo/cosas.py). Se bajan al acercarse al Cabildo, no con la plaza. Van en un grupo por cuarto, y se dibujan solo los cuartos que se pueden ver ----------
const CERCA = 80, VEO = 17; // a cuantos metros se piden, y desde cuantos se ve un cuarto
// los cuartos van numerados: primero los de abajo (c0, c1...) y despues los altos (a0, a1). De cada uno: sus bordes, si esta al aire libre y si se ve ahora
const ABAJO = CUARTOS.length, TODOS = [...CUARTOS, ...ARRIBA], CAJA = Float32Array.from(TODOS.flatMap(c => c.slice(1, 5))), AL_AIRE = new Uint8Array(TODOS.length), SE_VE = new Uint8Array(TODOS.length), numero = q => (q[0] === 'a' ? ABAJO : 0) + +q.slice(1); for (const i of [0, 19, 20, 23, 29, 33, 35]) AL_AIRE[i] = 1;
function ponerCosas({ aire, halo, estrena, falla, luz, de, gente }) {
  const G = new THREE.Group(), cuartos = TODOS.map(() => null), yo = { top: 1, noche: false, cuadro, trae, listas: false, personas: null, momento(k) { ahora = k; yo.personas?.pon(k); }, anima(dt, ojo) { if (G.visible) yo.personas?.cuadro(dt, ojo); } }; let pide = null, ahora = 1, copiadas = [], velas = null, distancia = null, llamas = null, siempre = null, ulV = -1; G.name = 'cabildo_cosas'; G.visible = false;
  function trae() { return pide ??= baja().catch(e => { pide = null; console.error(e); falla('No se pudieron cargar los muebles del Cabildo: ' + e.message); }); }
  async function baja() {
    const abre = n => fetch(SITIO + n).then(r => { if (!r.ok) throw new Error(n + ': HTTP ' + r.status); return r; }), [J, B, ...glb] = await Promise.all([abre('mundo/cabildo/cosas.json').then(r => r.json()), abre('mundo/cabildo/cosas.bin').then(r => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), ...['cabildo', 'pulperia'].map(n => abre(`mundo/${n}/cosas.glb`).then(r => r.arrayBuffer()))]), L = lector(new Uint8Array(B));
    for (const r of J.mallas) { // los numeros vienen como los de los tuneles: la diferencia con el anterior
      const [q, m] = r.n.split('__'), n = r.nv, p = new Uint16Array(n * 3), P = new Float32Array(n * 3), no = new Uint8Array(n * 4), w = new Uint16Array(n * 2), T = new Float32Array(n * 2), c = new Uint8Array(n * 3), C = new Uint16Array(n * 4).fill(65535), I = new (n > 65535 ? Uint32Array : Uint16Array)(r.ni);
      for (let k = 0; k < 3; k++) L.corto(n, p, k, 3); for (let k = 0; k < 3; k++) L.byte(n, no, k, 4); for (let k = 0; k < 2; k++) L.corto(n, w, k, 2); for (let k = 0; k < 3; k++) L.byte(n, c, k, 3); L.orden(r.ni, I);
      for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { P[i * 3 + e] = r.min[e] + p[i * 3 + e] / 65535 * r.esc[e]; C[i * 4 + e] = (c[i * 3 + e] / 255) ** 2 * r.ct * 65535; } T[i * 2] = r.uv[0] + w[i * 2] / 65535 * r.uv[2]; T[i * 2 + 1] = r.uv[1] + w[i * 2 + 1] / 65535 * r.uv[2]; if (entera(m)) T[i * 2 + 1] = 1 - T[i * 2 + 1]; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(no.buffer), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setAttribute('tinte', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
      const o = new THREE.Mesh(g, await mate(m, false)), i = numero(q); o.receiveShadow = true; o.castShadow = !!AL_AIRE[i]; if (!cuartos[i]) G.add(cuartos[i] = new THREE.Group()); cuartos[i].add(o); await cedeCuadro(); }
    // los modelos bajados van todos juntos, y en cada cuadro se dibujan los de los cuartos que se ven
    const M = {}, D = {}; for (const [q, n, m, t] of J.cosas) { (M[n] ??= []).push([m, t]); (D[n] ??= []).push(q); } for (const x of glb) { copiadas.push(...copias(await modelos(x, M), M)); await cedeCuadro(); } for (const n in M) if (!copiadas.some(o => o.name === n)) falla('Cabildo: falta ' + n); for (const o of copiadas) { o.receiveShadow = true; o.userData = { de: Uint8Array.from(D[o.name], numero), M: o.instanceMatrix.array.slice(), C: o.instanceColor.array.slice() }; G.add(o); }
    velas = Float32Array.from(J.velas.flatMap(w => w.slice(0, 3))); distancia = new Float32Array(J.velas.length); /* w[3]: las que arden tambien de dia, donde casi no entra luz */ siempre = halo(J.velas.filter(w => w[3]), 2.1, 1.05, true); siempre.material.uniforms.vela = { value: .3 }; G.add(siempre); llamas = halo(J.velas.filter(w => !w[3]), 2.1, 1.05, true); llamas.visible = false; G.add(llamas); de.add(G); G.updateMatrixWorld(true); await estrena(G); SE_VE.fill(2); /* ni si ni no: el primer cuadro los acomoda a todos */ G.visible = yo.listas = true;
    if (gente) { const g = new THREE.Group(); g.visible = false; g.name = 'cabildo_gente'; G.add(g); const p = await gente(g, SE_VE); await estrena(g); p.pon(ahora); g.visible = true; yo.personas = p; }
  }
  // de cada modelo repetido van primero las copias de los cuartos que se ven, y se dibujan solo esas
  function acomoda(o) { const { de, M, C } = o.userData, A = o.instanceMatrix.array, B = o.instanceColor.array; let n = 0; for (let i = 0; i < de.length; i++) { if (!SE_VE[de[i]]) continue; for (let k = 0; k < 16; k++) A[n * 16 + k] = M[i * 16 + k]; for (let k = 0; k < 3; k++) B[n * 3 + k] = C[i * 3 + k]; n++; } o.count = n; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; if (n) o.computeBoundingSphere(); }
  function brillan(p) { const n = distancia.length; for (let i = 0; i < n; i++) distancia[i] = (velas[i * 3] - p.x) ** 2 + (velas[i * 3 + 1] - p.y) ** 2 + (velas[i * 3 + 2] - p.z) ** 2; for (let k = 0; k < 9; k++) { let m = 0; for (let i = 1; i < n; i++) if (distancia[i] < distancia[m]) m = i; aire.uLla[k].set(velas[m * 3], velas[m * 3 + 1], velas[m * 3 + 2], .45); distancia[m] = Infinity; } } // las nueve velas mas cercanas
  function cuadro(p, t) { // p: el ojo
    const u = p.x - CABILDO.x, v = CABILDO.z - p.z, lejos = Math.hypot(Math.max(0, Math.abs(u) - 30), Math.max(0, FRENTE[0] - v, v - FONDO[1])); if (!pide && lejos < CERCA) trae(); if (!yo.listas) return; G.visible = lejos < 70; if (!G.visible) return;
    const arriba = p.y > H.altos, adentro = arriba ? 0 : v < FRENTE[0] ? VEO * 1.3 : VEO, altos = arriba ? VEO : v < 0 ? 45 : 0; let cambia = false; // desde arriba no se ve adentro de los cuartos de abajo
    for (let i = 0, e = 0; i < SE_VE.length; i++, e += 4) { const a = Math.max(0, CAJA[e] - u, u - CAJA[e + 1]), b = Math.max(0, CAJA[e + 2] - v, v - CAJA[e + 3]), h = i >= ABAJO ? altos : AL_AIRE[i] ? 60 : adentro, si = a * a + b * b < h * h ? 1 : 0; if (si === SE_VE[i]) continue; SE_VE[i] = si; cambia = true; if (cuartos[i]) cuartos[i].visible = si === 1; }
    if (cambia) for (const o of copiadas) acomoda(o);
    if (llamas.visible !== yo.noche) { llamas.visible = yo.noche; siempre.material.uniforms.vela.value = yo.noche ? 1.7 : .3; } if (!yo.noche) { if (ulV >= 0) { for (const l of aire.uLla) l.w = 0; aire.uPul.w = 1; luz.lTop.value.x = yo.top; ulV = -1; } return; }
    const pulso = .95 + .05 * Math.sin(t * 7.3 + 2 * Math.sin(t * 3.1)) * Math.sin(t * 2.2 + 1) + .02 * Math.sin(t * 17); aire.uPul.w = pulso; luz.lTop.value.x = yo.top * pulso;
    if (t - ulV > .3 || t < ulV || ulV < 0) { ulV = t; brillan(p); }
  }
  return yo;
}
async function puntos(id) { const b = await createImageBitmap(await (await fetch(`${SITIO}mundo/cabildo/aire_${id}.webp`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), x = new OffscreenCanvas(b.width, b.height).getContext('2d'); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, b.width, b.height).data; b.close(); return d; }
// la imagen trae los puntos de la grilla en fila: primero cuanta luz hay en cada uno (a la cuarta, para que entren un patio y un calabozo) y despues de donde viene, altura por altura.
// La placa los quiere en cubo, y la luz al cuadrado: va en 16 bits, que en 8 un calabozo quedaria con once escalones de luz
function volumenes(d, [nx, ny, nz]) {
  return [0, 1].map(q => { const D = new Uint16Array(nx * ny * nz * 4), F = Uint16Array.from({ length: 256 }, (_, v) => THREE.DataUtils.toHalfFloat(q ? v / 255 : (v / 255) ** 2)); for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) { const de = ((q * ny + y) * nz + z) * nx * 4; for (let i = 0, a = (z * ny + y) * nx * 4; i < nx * 4; i++) D[a + i] = F[d[de + i]]; }
    const t = new THREE.Data3DTexture(D, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; });
}
