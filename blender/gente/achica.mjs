// Achica las personas: texturas en WebP, posiciones y normales cuantizadas. Uso: node chico-gente.mjs entrada.glb salida.glb
import { createRequire } from 'module'; const r = createRequire(process.env.MODULOS || import.meta.url);
const { NodeIO } = await import(r.resolve('@gltf-transform/core')), { ALL_EXTENSIONS } = await import(r.resolve('@gltf-transform/extensions')), F = await import(r.resolve('@gltf-transform/functions')), sharp = r('sharp');
const [, , a, b] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(a);
await d.transform(F.dedup({ keepUniqueNames: true }), F.resample(), F.weld(), F.textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82 }), F.quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeWeight: 8, quantizationVolume: 'scene' }), F.prune({ keepAttributes: true, keepSolidTextures: true }));
await io.write(b, d); const R = d.getRoot(); console.log(b, R.listMeshes().map(m => m.getName() + ':' + m.listPrimitives().map(p => p.getMaterial()?.getName() + '/' + p.listSemantics().join(','))).join(' | ').slice(0, 1500), R.listAnimations().map(x => x.getName()).join(' '));
