// Texturas a WebP y vertices cuantizados. Uso: node achica.mjs entrada.glb salida.glb lado cuantizar(0|1) [clips que quedan]
import { createRequire } from 'module'; const r = createRequire(process.env.MODULOS || import.meta.url);
const { NodeIO } = await import(r.resolve('@gltf-transform/core')), { ALL_EXTENSIONS } = await import(r.resolve('@gltf-transform/extensions')), F = await import(r.resolve('@gltf-transform/functions')), sharp = r('sharp');
const [, , a, b, lado, q, clips] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(a), R = d.getRoot();
if (clips) for (const x of R.listAnimations()) if (!clips.split(',').includes(x.getName())) { x.listChannels().forEach(c => c.dispose()); x.listSamplers().forEach(s => s.dispose()); x.dispose(); }
for (const m of R.listMaterials()) { m.setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null).setMetallicFactor(0).setRoughnessFactor(.9); }
await d.transform(F.prune(), F.dedup(), F.resample(), F.weld(), F.textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 80, resize: [+lado, +lado] }), ...(+q ? [F.quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 })] : []));
await io.write(b, d); console.log(b, R.listMeshes().length, R.listAnimations().map(x => x.getName()).join(' '));
