// San Ignacio por dentro: las paredes, las bovedas y la cupula (blender/iglesia/levantar.py), con la luz guardada de cada momento del dia (blender/iglesia/hornear.py).
// Se arma en su propio lugar (x: al norte, y: arriba, z: la puerta en 0 y el altar en -61) y despues se la corre adonde va. Fuentes: docs/referencias/san-ignacio.md
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { materia, conDatos, claseDe, cargaTextura, U } from '../../src/dibujo/materia.js';
import { MOMENTOS } from '../../src/datos.js';
import { ponerAltares } from './altares.js';
const DE = `${SITIO}mundo/iglesia/`, abre = (n, que) => fetch(DE + n).then(r => { if (!r.ok) throw new Error(n + ': HTTP ' + r.status); return r[que](); });

export async function ponerIglesia({ escena, lugar = [0, 0, 0], tono = '#888' }) {
  const [J, bin, topesB, T, pisoB] = await Promise.all([abre('muros.json', 'json'), abre('muros.bin', 'arrayBuffer'), abre('topes.bin', 'arrayBuffer'), abre('luz.json', 'json'), abre('piso.bin', 'arrayBuffer')]), PISO = new Uint8Array(pisoB), topes = new Uint8Array(topesB);
  const luz = { tLuz: { value: U.tLuz.value }, kLuz: { value: 0 }, lTop: { value: new THREE.Vector2(1, 1) }, cual: { value: new THREE.Vector4(1, 0, 0, 0) } }, grupo = new THREE.Group(), cache = {}, aire = { uPul: new THREE.Vector4(0, 1, 1, 1), uLla: Array.from({ length: 9 }, () => new THREE.Vector4()) }; let puesta = false, crudo = null; grupo.name = 'iglesia';
  for (const r of J.mallas) {
    const [m, color] = J.color[r.m], g = new THREE.BufferGeometry(), q = new Uint16Array(bin, r.p, r.n * 4), P = new Float32Array(r.n * 3); for (let i = 0; i < r.n; i++) for (let e = 0; e < 3; e++) P[i * 3 + e] = J.lo[e] + q[i * 4 + e] / 65535 * J.tam[e];
    const N = new THREE.BufferAttribute(new Int8Array(bin, r.no, r.n * 4), 4, true), de = new Uint16Array(bin, r.c, r.n), B = new Uint8Array(r.n * 4); for (let i = 0; i < r.n; i++) for (let e = 0; e < 4; e++) B[i * 4 + e] = topes[de[i] * 4 + e]; // el maximo de luz de su paño, uno por momento del dia
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', N); g.setAttribute('giro', N); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, r.uv, r.n * 2), 2, true)); g.setAttribute('tope', new THREE.BufferAttribute(B, 4, true));
    g.setAttribute('dib', new THREE.BufferAttribute(r.d === undefined ? new Float32Array(r.n * 3) : new Float32Array(bin, r.d, r.n * 3), 3)); g.setIndex(new THREE.BufferAttribute(r.n > 65535 ? new Uint32Array(bin, r.i, r.ni) : new Uint16Array(bin, r.i, r.ni), 1));
    const o = new THREE.Mesh(conDatos(g, new THREE.Color(...color), tono, r.m === 'cal' ? .1 : 1, m), cache[claseDe(m)] ??= materia(m, new THREE.Color(1, 1, 1), tono, { junta: 1, vertexColors: true, gira: 1 }, luz)); o.name = 'iglesia__' + r.m; o.castShadow = o.receiveShadow = true; grupo.add(o);
  }
  const altares = await ponerAltares({ aire, luz, tono }); grupo.add(altares.grupo); grupo.position.set(...lugar); escena.add(grupo); grupo.updateMatrixWorld(true);
  return {
    grupo, aire, luz, altares,
    // la luz de ese momento del dia. Devuelve una funcion que la pone, para cambiar todo en el mismo cuadro
    async trae(id) {
      const [t, a] = await Promise.all([cargaTextura(`${DE}luz_${id}.webp`, 'color').then(t => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }), puntos(id)]), { o, t: tam, n } = T.grilla;
      return g => { const v = luz.tLuz.value; luz.tLuz.value = t; if (puesta) v.dispose(); puesta = true; luz.lTop.value.set(T[id].top * g, 1); luz.cual.value.set(...MOMENTOS.map(m => +(m.id === id))); luz.kLuz.value = 1;
        const V = volumenes(a, n); crudo = a; aire.tAirA?.dispose(); aire.tAirD?.dispose(); Object.assign(aire, { tAirA: V[0], tAirD: V[1], airO: new THREE.Vector3(...o).add(grupo.position), airT: new THREE.Vector3(...tam), airN: new THREE.Vector3(...n) }); aire.uPul.set(1, T[id].aire * g, (T[id].puntas || T[id].aire) * g, 1); altares.momento(id); for (const k in aire) U[k].value = aire[k]; };
    },
    // la altura del piso en ese lugar, o -1 si no se puede pasar. alto: a que altura estan los pies, para saber si es abajo o en las galerias (blender/iglesia/piso.py)
    piso(x, z, alto) { const i = Math.floor((x - lugar[0] + 13) * 10), j = Math.floor((z - lugar[2] + 62) * 10), n = alto - lugar[1] > 4 ? 1 : 0; if (i < 0 || j < 0 || i >= 260 || j >= 650) return -1; const v = PISO[(n * 650 + j) * 260 + i]; return v ? lugar[1] + (n ? 6.3 : -.2) + (v - 1) * .02 : -1; },
    // cuanta luz hay en ese punto, o -1 si es afuera: con esto el ojo se acomoda
    luzEn(p) {
      if (!crudo) return -1; const { o: [ox, oy, oz], t, n } = T.grilla, lx = p.x - lugar[0] - ox, ly = p.y - lugar[1] - oy, lz = p.z - lugar[2] - oz; if (lx < 0 || ly < 0 || lz < 0 || lx > t[0] || ly > t[1] || lz > t[2]) return -1;
      const x = enGrilla(lx, t[0], n[0]), y = enGrilla(ly, t[1], n[1]), z = enGrilla(lz, t[2], n[2]), ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let s = 0;
      for (let c = 0; c < 8; c++) { const a = c & 1, b = c >> 1 & 1, e = c >> 2, k = (((iy + b) * n[2] + iz + e) * n[0] + ix + a) * 4, w = (a ? x - ix : 1 - x + ix) * (b ? y - iy : 1 - y + iy) * (e ? z - iz : 1 - z + iz); s += w * ((crudo[k] / 255) ** 4 * .3 + (crudo[k + 1] / 255) ** 4 * .59 + (crudo[k + 2] / 255) ** 4 * .11); }
      return s * aire.uPul.y;
    },
  };
}
const enGrilla = (a, tam, n) => Math.min(n - 1.001, Math.max(0, a / tam * (n - 1)));
async function puntos(id) { const b = await createImageBitmap(await abre(`aire_${id}.webp`, 'blob'), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), x = new OffscreenCanvas(b.width, b.height).getContext('2d'); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, b.width, b.height).data; b.close(); return d; }
// la imagen trae los puntos de la grilla en fila; la placa los quiere en cubo (igual que en mundo/cabildo/cabildo.js)
function volumenes(d, [nx, ny, nz]) {
  return [0, 1].map(q => { const D = new Uint16Array(nx * ny * nz * 4), F = Uint16Array.from({ length: 256 }, (_, v) => THREE.DataUtils.toHalfFloat(q ? v / 255 : (v / 255) ** 2)); for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) { const de = ((q * ny + y) * nz + z) * nx * 4; for (let i = 0, a = (z * ny + y) * nx * 4; i < nx * 4; i++) D[a + i] = F[d[de + i]]; }
    const t = new THREE.Data3DTexture(D, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; });
}
