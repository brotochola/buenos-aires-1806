// Achica los modelos bajados: node achica.mjs entrada.glb salida.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, quantize, prune, dedup } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(process.argv[2]);
await d.transform(dedup(), weld(), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 14 }), prune());
await io.write(process.argv[3], d);
