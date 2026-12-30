// Achica el forastero sin volver a comprimir las texturas. Uso: node cuantiza.mjs entrada.glb salida.glb
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import * as F from '@gltf-transform/functions';
const [, , a, b] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(a);
await d.transform(F.resample({ tolerance: 1e-4 }), F.quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeWeight: 8, quantizationVolume: 'scene' }), F.prune({ keepAttributes: true, keepSolidTextures: true }));
await io.write(b, d);
