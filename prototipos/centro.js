// Las casas del centro, iguales a las del juego, para una pagina de prototipos: las paredes torcidas y, encima, sus rejas, puertas, balcones y remates.
// Las piezas de plaza.glb van solo cerca de los puntos que se miran, [x, z], porque se dibujan todas juntas
import * as THREE from '../src/lib/three.js';
import { GLTFLoader } from '../src/lib/three.js';
import { materia } from '../src/dibujo/materia.js';
import { ponerCiudad } from '../mundo/ciudad/ciudad.js';
import { ponerPiezas } from '../mundo/plaza/piezas.js';
import { SITIO } from '../src/rutas.js';
const TONO = '#b8452a';
export async function ponerCentro({ esc, cambia, puntos }) {
  const C = await ponerCiudad({ esc, materia, tono: TONO, plantados: [], cambia }), lejos = (x, z) => Math.min(...puntos.map(p => Math.hypot(p[0] - x, p[1] - z))), { scene } = await new GLTFLoader().parseAsync(await (await fetch(SITIO + 'mundo/plaza/plaza.glb')).arrayBuffer(), ''), PZ = {}, hechos = {}; scene.updateMatrixWorld(true);
  const plana = o => { const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), w = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, i * 3); }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setIndex(g.index); return r; };
  scene.traverse(o => { if (!o.isMesh) return; const [ed, mt] = (o.name.includes('__') ? o.name : o.parent.name).split('__'); if (ed.startsWith('pz_')) (PZ[ed.slice(3)] ??= []).push([plana(o), hechos[mt] ??= materia(o.material.name, o.material.color, TONO), o.material.name]); });
  const L = {}; for (const k in C.piezas) L[k] = C.piezas[k].filter(l => lejos(l[0], l[2]) < 190);
  ponerPiezas(PZ, {}, L, (cerca, lejanas, M, n) => { for (let i = 0; i < n; i++) M[i * 16 + 3] = M[i * 16 + 7] = M[i * 16 + 11] = 0; if (n) for (const [g, m, s] of cerca) { const o = new THREE.InstancedMesh(g, m, n); o.instanceMatrix.array.set(M.subarray(0, n * 16)); o.frustumCulled = false; o.castShadow = !!s; o.receiveShadow = true; o.matrixAutoUpdate = false; esc.add(o); } }, { materia, acomoda: C.acomoda });
  return C;
}
