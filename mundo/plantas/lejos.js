// Los arboles de lejos. Hay dos maneras, y las dos llevan las hojas y las ramas del arbol de cerca (las arma taller/copas.mjs):
//   malla(arbol, 'copa') con matCopa()   el tronco de verdad, y la copa en tarjetas con la foto de cada gajo
//   Fotos                                muy lejos: una foto del arbol entero, del lado desde el que se lo mira. Un dibujo por pedazo de campo
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { materiaCopa, materiaLejos, cargaTextura } from '../../src/dibujo/materia.js';
import { cargaMallas, copas } from './mallas.js';
// que lleva cada foto: 0 arbol, 1 naranjo, limonero, durazno o sauce, 2 membrillo, 3 tuna, 4 pita (materiaLejos). Los cercos no giran hacia la camara
const CLASE = { naranjo0: 1, limonero0: 1, durazno0: 1, durazno1: 1, sauce0: 1, membrillo0: 2, tuna0: 3, pita0: 4 };
let color = null, mira = null, celdas = null, pide = null, copa = null, foto = null; const indice = {};
export const cargaLejos = () => pide ??= Promise.all([cargaTextura(SITIO + 'mundo/plantas/copas_c.webp'), cargaTextura(SITIO + 'mundo/plantas/copas_n.webp'), cargaMallas()]).then(([c, n]) => { color = c; mira = n; c.colorSpace = THREE.SRGBColorSpace; for (const t of [c, n]) { t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; }
  const L = Object.entries(copas.fotos); celdas = new Float32Array(L.length * 32); L.forEach(([k, f], i) => { indice[k] = i; for (let v = 0; v < 8; v++) celdas.set(f.L[v % f.L.length], (i * 8 + v) * 4); }); });
export const matCopa = () => { if (!copa) { copa = new THREE.MeshStandardMaterial({ map: color, alphaTest: .42, roughness: .72, side: THREE.DoubleSide, vertexColors: true }); copa.userData.hacer = () => materiaCopa(color, mira, { enDos: true }); } return copa; };
export const matFoto = () => { if (!foto) { foto = new THREE.MeshBasicMaterial({ visible: false }); foto.userData.hacer = () => materiaLejos(color, mira, celdas); } return foto; };
const base = new THREE.PlaneGeometry(2, 1); base.translate(0, .5, 0); base.setAttribute('ext', new THREE.BufferAttribute(new Float32Array([2, 1, 2, 1, 0, 1, 0, 1]), 2));
// hasta `tope` fotos en un solo dibujo
export class Fotos {
  constructor(tope) { this.n = 0; this.A = new Float32Array(tope * 4); this.F = new Float32Array(tope * 4); this.K = new Float32Array(tope * 3); this.y0 = 1e9; this.y1 = -1e9; }
  // e y h: cuanto mas ancha y mas alta que el modelo. desde: a cuantos metros aparece (negativo: no depende de los ajustes). f: cuanto se adelanta (sale, en detalle.js)
  pon(cual, x, y, z, giro, e, h, desde, f) { const t = copas.fotos[cual], i = this.n++; this.A.set([x, y + t.y0 * h, z, desde], i * 4); this.F.set([t.w * e, (t.y1 - t.y0) * h, giro, f + 2 * (CLASE[cual] || 0)], i * 4); this.K.set([indice[cual], t.e0, t.e1], i * 3); this.y0 = Math.min(this.y0, y); this.y1 = Math.max(this.y1, y); }
  malla(x, z, r) { // centro y radio, en el piso, de lo que ocupan
    const g = new THREE.InstancedBufferGeometry(), n = this.n; g.index = base.index; for (const a of ['position', 'normal', 'uv', 'ext']) g.setAttribute(a, base.attributes[a]); for (const [k, a, p] of [['lugar', this.A, 4], ['forma', this.F, 4], ['cual', this.K, 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a.slice(0, n * p), p)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, (this.y0 + this.y1) / 2 + 3, z), Math.hypot(r, (this.y1 - this.y0) / 2) + 6);
    const o = new THREE.Mesh(g, matFoto()); o.userData = { ...matFoto().userData }; o.receiveShadow = false; o.matrixAutoUpdate = false; return o; }
}
