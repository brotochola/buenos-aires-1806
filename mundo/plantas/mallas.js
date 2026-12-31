// Las plantas de hojas verdaderas: naranjo, sauce, cardo, totora, rosas... Salen de WeedsJS (MIT) y las guarda prototipos/taller/al_juego.mjs; aca se leen.
// Cada una viene en tres tamaños (cerca, medio, lejos) y las que se repiten mucho, en dos variantes: malla('totora1', 'medio'). Todas usan el mismo material, matPlanta().
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { materiaPlanta, cargaTextura } from '../../src/dibujo/materia.js';
export const TALLAS = ['cerca', 'medio', 'lejos'];
let J = null, bin = null, nervios = null, pide = null, material = null; const hechas = {};
export const cargaMallas = () => pide ??= Promise.all([fetch(SITIO + 'mundo/plantas/mallas.json').then(r => r.json()), fetch(SITIO + 'mundo/plantas/mallas.bin').then(r => r.arrayBuffer()), cargaTextura(SITIO + 'mundo/plantas/nervios.webp', 'color')]).then(q => { [J, bin, nervios] = q; nervios.anisotropy = 4; nervios.minFilter = THREE.LinearMipmapLinearFilter; nervios.generateMipmaps = true; });
export const altoDe = q => J.alto[q];
export function malla(cual, talla) { const k = cual + '.' + talla; if (hechas[k]) return hechas[k]; const r = J.mallas[k]; if (!r) throw new Error('no hay malla ' + k); const n = r.nv, p = new Uint16Array(bin, r.p, n * 3), e = new Uint8Array(bin, r.e, n * 2), c = new Uint8Array(bin, r.c, n * 4), P = new Float32Array(n * 3), E = new Float32Array(n * 2), C = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = r.lo[k] + p[i * 3 + k] / 65535 * r.esc[k]; C[i * 4 + k] = (c[i * 4 + k] / 255) ** 2 * 65535; } C[i * 4 + 3] = c[i * 4 + 3] * 257; E[i * 2] = e[i * 2] / 255 * r.v; E[i * 2 + 1] = e[i * 2 + 1] / 255; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, r.n, n * 4), 4, true)); g.setAttribute('ext', new THREE.BufferAttribute(E, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, r.u, n * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(new (r.largo ? Uint32Array : Uint16Array)(bin, r.i, r.ni), 1)); return hechas[k] = g; }
// el simple mientras se prepara el fino (visor.js, afina)
export const matPlanta = () => { if (!material) { material = new THREE.MeshStandardMaterial({ roughness: .72, side: THREE.DoubleSide, vertexColors: true }); material.userData.hacer = () => materiaPlanta(nervios, { malla: true }); } return material; };
