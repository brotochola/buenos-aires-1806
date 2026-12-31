// Version de lejos de los animales: los mismos puntos con menos triangulos. Escribe mundo/vida/lejos.bin: cuatro largos (Uint32) y despues los indices (Uint16).
// Necesita meshoptimizer (MIT):  npm i --no-save meshoptimizer && node blender/fauna/lejos.mjs [triangulos]
import fs from 'fs'; import { MeshoptSimplifier as M } from 'meshoptimizer/simplifier'; await M.ready;
const META = +(process.argv[2] || 2400), L = [], V = new URL('../../mundo/vida/', import.meta.url);
for (const q of ['buey', 'caballo', 'burro', 'perro']) {
  const b = fs.readFileSync(new URL(q + '.glb', V)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), base = 28 + n, p = j.meshes[0].primitives[0];
  const lee = (k, d, T) => { const a = j.accessors[k], v = j.bufferViews[a.bufferView], s = v.byteStride || d * T.BYTES_PER_ELEMENT, o = base + (v.byteOffset || 0) + (a.byteOffset || 0), r = new Float32Array(a.count * d), D = new DataView(b.buffer, b.byteOffset); for (let i = 0; i < a.count; i++) for (let e = 0; e < d; e++) r[i * d + e] = T === Int16Array ? D.getInt16(o + i * s + e * 2, true) / 32767 : T === Int8Array ? D.getInt8(o + i * s + e) / 127 : D.getUint16(o + i * s + e * 2, true); return r; };
  const nT = j.accessors[p.attributes.NORMAL].componentType === 5120 ? Int8Array : Int16Array, ix = Uint32Array.from(lee(p.indices, 1, Uint16Array)), [r, e] = M.simplifyWithAttributes(ix, lee(p.attributes.POSITION, 3, Int16Array), 3, lee(p.attributes.NORMAL, 3, nT), 3, [.3, .3, .3], null, META * 3, .08);
  console.log(q, ix.length / 3, '->', r.length / 3, 'triangulos, error', e.toFixed(4)); L.push(Uint16Array.from(r)); }
fs.writeFileSync(new URL('lejos.bin', V), Buffer.concat([Buffer.from(Uint32Array.from(L.map(l => l.length)).buffer), ...L.map(l => Buffer.from(l.buffer))]));
