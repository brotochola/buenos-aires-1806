// Las posturas de posturas.js, para Blender: de parado a sentado (o acodado) en 40 cuadros. Uso: node posturas.mjs salida.json hombre:Naipes paisano:Acodado ...
import fs from 'fs'; import * as THREE from '../../src/lib/three.js'; import { clipsDe } from '../../mundo/pulperia/posturas.js';
const N = 40, R = {}, [, , sale, ...L] = process.argv;
// del .glb hacen falta solo los huesos y los clips: las mallas y las fotos se sacan antes de leerlo
async function lee(q) {
  const b = fs.readFileSync(new URL(`../../mundo/vida/${q}.glb`, import.meta.url)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n); for (const o of j.nodes) { delete o.mesh; delete o.skin; } const huesos = new Set(j.skins[0].joints); for (const k of ['meshes', 'skins', 'materials', 'textures', 'images', 'samplers', 'extensionsRequired', 'extensionsUsed']) delete j[k];
  j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }]; const g = await new THREE.GLTFLoader().parseAsync(JSON.stringify(j), ''); g.scene.traverse(o => { if ([...huesos].some(i => j.nodes[i].name === o.name)) o.isBone = true; }); return g;
}
globalThis.self ??= globalThis; globalThis.ProgressEvent ??= class { };
for (const x of L) {
  const [q, c] = x.split(':'), g = await lee(q), r = g.scene, H = []; r.traverse(o => { if (o.isBone) H.push(o); }); r.updateMatrixWorld(true); const rep = H.map(h => h.matrixWorld.clone().invert()), clip = (await clipsDe(r, g.animations, [c]))[0], mz = new THREE.AnimationMixer(r);
  const toma = (k, t) => { mz.stopAllAction(); mz.clipAction(k).reset().play(); mz.setTime(t); return H.map(h => [h.position.clone(), h.quaternion.clone()]); }, A = toma(g.animations.find(a => a.name === 'Idle_Loop'), .4), B = toma(clip, 0); mz.stopAllAction();
  R[x] = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, k = t * t * (3 - 2 * t); H.forEach((h, e) => { h.position.lerpVectors(A[e][0], B[e][0], k); h.quaternion.slerpQuaternions(A[e][1], B[e][1], k); }); r.updateMatrixWorld(true); return Object.fromEntries(H.map((h, e) => [h.name, h.matrixWorld.clone().multiply(rep[e]).toArray().map(v => +v.toFixed(5))])); });
}
fs.writeFileSync(sale, JSON.stringify(R)); console.log(Object.keys(R), Object.keys(R[L[0]][0]).length);
