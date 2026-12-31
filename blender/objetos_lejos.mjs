// Version de lejos de los objetos (canastas, barriles, gallinas...): los mismos puntos con un octavo de los triangulos. A mas de catorce metros no se nota.
// Escribe mundo/vida/objetos_lejos.bin: el largo del encabezado (Uint32), el encabezado ({ nombre: cantidad de indices }, rellenado a 4) y los indices (Uint16).
// Necesita meshoptimizer (MIT):  npm i --no-save meshoptimizer && node blender/objetos_lejos.mjs
import fs from 'fs'; import { fileURLToPath } from 'url'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptSimplifier as M } from 'meshoptimizer/simplifier'; await M.ready;
const ruta = p => fileURLToPath(new URL(p, import.meta.url)), H = {}, d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(ruta('../mundo/vida/objetos.glb')), L = [];
for (const n of d.getRoot().listNodes().filter(n => n.getMesh()?.listPrimitives().length === 1)) {
  const p = n.getMesh().listPrimitives()[0], de = s => { const a = p.getAttribute(s), k = a.getElementSize(), r = new Float32Array(a.getCount() * k), e = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); r.set(e, i * k); } return r; };
  const ix = Uint32Array.from(p.getIndices().getArray()), P = de('POSITION'), N = de('NORMAL'), U = de('TEXCOORD_0'), Q = new Float32Array(P.length / 3 * 5); for (let i = 0; i < P.length / 3; i++) { Q.set(N.subarray(i * 3, i * 3 + 3), i * 5); Q.set(U.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
  const [r, e] = M.simplifyWithAttributes(ix, P, 3, Q, 5, [.25, .25, .25, .6, .6], null, Math.floor(ix.length / 3 / 8) * 3, .12), s = n.getScale(), a = p.getAttribute('POSITION'), t = n.getTranslation();
  console.log(n.getName().padEnd(9), ix.length / 3, '->', r.length / 3, 'error', e.toFixed(3), 'caja', a.getMin([]).map((v, i) => (v * s[i] + t[i]).toFixed(2)).join(' '), 'a', a.getMax([]).map((v, i) => (v * s[i] + t[i]).toFixed(2)).join(' ')); L.push(Uint16Array.from(r)); H[n.getName()] = r.length; }
let h = JSON.stringify(H); h = h.padEnd(Math.ceil(h.length / 4) * 4);
fs.writeFileSync(ruta('../mundo/vida/objetos_lejos.bin'), Buffer.concat([Buffer.from(Uint32Array.of(h.length).buffer), Buffer.from(h), ...L.map(l => Buffer.from(l.buffer))]));
