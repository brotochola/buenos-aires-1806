// Carga en node, sin navegador, el modelo de una persona (mundo/vida/*.glb) sin sus fotos: solo mallas, huesos y animaciones.
import fs from 'node:fs';
globalThis.self ??= globalThis;
export const THREE = await import('../../../src/lib/three.js');
export async function carga(q) {
  const b = fs.readFileSync(new URL(`../../vida/${q}.glb`, import.meta.url)), l = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + l)), resto = b.subarray(20 + l), deMalla = x => /quant|meshopt/.test(x);
  J.materials = J.materials.map(m => ({ name: m.name })); delete J.textures; delete J.images; delete J.samplers; for (const k of ['extensionsUsed', 'extensionsRequired']) J[k] = (J[k] || []).filter(deMalla);
  let h = Buffer.from(JSON.stringify(J)); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const t = Buffer.alloc(20); b.copy(t, 0, 0, 8); t.writeUInt32LE(20 + h.length + resto.length, 8); t.writeUInt32LE(h.length, 12); t.writeUInt32LE(0x4E4F534A, 16);
  const R = Buffer.concat([t, h, resto]), g = await new THREE.GLTFLoader().parseAsync(R.buffer.slice(R.byteOffset, R.byteOffset + R.length), ''); g.scene.updateMatrixWorld(true); return g;
}
