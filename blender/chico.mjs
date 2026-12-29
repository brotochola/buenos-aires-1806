// Achica blender/plaza.glb (posiciones en 16 bits, normales en 8) y lo deja como plaza.glb en la raiz.
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { weld, quantize, prune } from '@gltf-transform/functions';
const ruta = p => new URL(p, import.meta.url).pathname;
const io = new NodeIO().registerExtensions([KHRMeshQuantization]), d = await io.read(ruta('./plaza.glb'));
await d.transform(weld(), quantize({ quantizePosition: 16, quantizeNormal: 8 }), prune());
await io.write(ruta('../plaza.glb'), d);
