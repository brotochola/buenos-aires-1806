// Dibuja los negocios. Vienen hechos en tiendas.bin (armar.mjs): aca se leen y se pone uno en cada lugar, un solo dibujo por rubro y por clase de material.
// El hueco de la pared lo deja mundo/ciudad/casas.js donde una casa del mapa dice tienda: 'telas'. Todavia no estan en el juego: se ven en /prototipos/tiendas.html
import * as THREE from '../../src/lib/three.js';
import { SITIO } from '../../src/rutas.js';
import { materiaCosa } from '../../src/dibujo/materia.js';

const CLASES = { comun: { roughness: .93, metalness: 0, n: 1 }, loza: { roughness: .28, metalness: 0, n: .3 }, metal: { roughness: .36, metalness: .75, n: .35 }, letrero: { roughness: .9, metalness: 0, n: 1 } };
const foto = (u, color) => new Promise((si, no) => new THREE.TextureLoader().load(SITIO + 'mundo/tiendas/' + u, t => { t.flipY = false; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; si(t); }, undefined, no));
// lugares: las listas de piezas de la ciudad (ciudad.js): tienda_telas: [[x, y, z, giro], ...]. acomoda: corre cada una con la pared torcida donde esta
export async function ponerTiendas({ esc, lugares, acomoda }) {
  const [J, b, c, n] = await Promise.all([fetch(SITIO + 'mundo/tiendas/tiendas.json').then(r => r.json()), fetch(SITIO + 'mundo/tiendas/tiendas.bin').then(r => r.arrayBuffer()), foto('lamina_c.webp', true), foto('lamina_n.webp')]);
  const mats = {}, G = new THREE.Group(), letreros = new THREE.Group(), m = new THREE.Matrix4(); G.add(letreros); esc.add(G);
  const mat = k => mats[k] ??= (() => { const { roughness, metalness, n: fuerza } = CLASES[k], o = new THREE.MeshStandardMaterial({ map: c, normalMap: n, normalScale: new THREE.Vector2(fuerza, fuerza), roughness, metalness, vertexColors: true }); o.defines = { ...o.defines, CAMPO: '', HORNO_PISO: '' }; const q = materiaCosa(o, { mugre: k === 'comun' ? .18 : 0 }); if (k === 'metal') q.envMapIntensity = 1.1; return q; })(); // CAMPO: la luz del cielo se corta con lo que trae cada punto (ext)
  for (const k in lugares) { if (!k.startsWith('tienda_')) continue; const d = J[k.slice(7)], L = lugares[k]; if (!d) { console.warn('negocio sin armar:', k); continue; }
    const M = new Float32Array(L.length * 16); L.forEach(([x, y, z, g], i) => { m.makeRotationY(g).setPosition(x, y, z).toArray(M, i * 16); acomoda?.(M, i * 16, d.caja); });
    for (const q in d.g) { const a = d.g[q], g = new THREE.BufferGeometry(), P = new Int16Array(b, a.p, a.nv * 3), p = new Float32Array(a.nv * 3), e = new Float32Array(a.nv * 2), E = new Uint8Array(b, a.e, a.nv), C = new Uint8Array(b, a.c, a.nv * 4), cc = new Float32Array(a.nv * 3);
      for (let i = 0; i < p.length; i++) p[i] = P[i] * 8 / 32767; for (let i = 0; i < a.nv; i++) { e[i * 2] = p[i * 3 + 1]; e[i * 2 + 1] = E[i] / 255; for (let j = 0; j < 3; j++) { const v = C[i * 4 + j] / 255; cc[i * 3 + j] = v * v * 1.5; } }
      for (const [n, v] of [['position', new THREE.BufferAttribute(p, 3)], ['normal', new THREE.BufferAttribute(new Int8Array(b, a.n, a.nv * 4), 4, true)], ['uv', new THREE.BufferAttribute(new Uint16Array(b, a.u, a.nv * 2), 2, true)], ['color', new THREE.BufferAttribute(cc, 3)], ['ext', new THREE.BufferAttribute(e, 2)]]) g.setAttribute(n, v); g.setIndex(new THREE.BufferAttribute(a.nv > 65535 ? new Uint32Array(b, a.i, a.ni) : new Uint16Array(b, a.i, a.ni), 1));
      const o = new THREE.InstancedMesh(g, mat(q), L.length); o.instanceMatrix.array.set(M); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.computeBoundingSphere(); (q === 'letrero' ? letreros : G).add(o); } }
  return { G, letreros, datos: J };
}
