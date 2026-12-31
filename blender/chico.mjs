// Achica blender/plaza.glb (posiciones en 16 bits, normales en 8), le mete el uv de las sombritas que hizo hornear.py y lo deja como plaza.glb en la raiz.
import { readFileSync } from 'fs'; import { fileURLToPath } from 'url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { weld, quantize, prune } from '@gltf-transform/functions';
const ruta = p => fileURLToPath(new URL(p, import.meta.url)); // en Windows .pathname empieza con una barra de mas
const io = new NodeIO().registerExtensions([KHRMeshQuantization]), d = await io.read(ruta('./plaza.glb')), LADO = JSON.parse(readFileSync(ruta('./ao.json'))), bin = readFileSync(ruta('./ao.bin')), buf = d.getRoot().listBuffers()[0]; let hechas = 0;
for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; m.listPrimitives().forEach((p, i) => {
  const mat = p.getMaterial().getName(), k = [`${m.getName()}|${mat}`, `${m.getName()}_${i}|${mat}`, `${n.getName()}|${mat}`].find(k => LADO[k]); if (!k) return; hechas++; const [off, nv, ni] = LADO[k], b = bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + nv * 4 + ni * 4 + nv * 4), viejo = new Uint32Array(b, 0, nv), ind = new Uint32Array(b, nv * 4, ni), uv = new Uint16Array(b, nv * 4 + ni * 4, nv * 2);
  for (const s of ['POSITION', 'NORMAL']) { const a = p.getAttribute(s).getArray(), q = new Float32Array(nv * 3); for (let j = 0; j < nv; j++) for (let e = 0; e < 3; e++) q[j * 3 + e] = a[viejo[j] * 3 + e]; p.setAttribute(s, d.createAccessor().setType('VEC3').setArray(q).setBuffer(buf)); }
  p.setIndices(d.createAccessor().setType('SCALAR').setArray(nv > 65535 ? new Uint32Array(ind) : new Uint16Array(ind)).setBuffer(buf)); p.setAttribute('TEXCOORD_0', d.createAccessor().setType('VEC2').setNormalized(true).setArray(new Uint16Array(uv)).setBuffer(buf)); }); }
console.log('mallas con sombritas:', hechas, 'de', Object.keys(LADO).length);
await d.transform(weld(), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 16 }), prune({ keepAttributes: true }));
await io.write(ruta('../mundo/plaza/plaza.glb'), d);
