// Arma lib/three.js y lib/rapier.js: un solo archivo cada una, para que las puedan importar los workers.
// (Los workers no entienden el importmap de la pagina, y los addons de three importan de 'three' a secas.)
// Se corre una sola vez por version:  cd lib && npm i --no-save three@0.187.0 @dimforge/rapier3d-simd-compat@0.21.0 esbuild && node armar.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync, copyFileSync } from 'fs';
const S = process.env.SALIDA || '.';
const A = 'three/addons/', three = `export * from 'three';
export { GLTFLoader } from '${A}loaders/GLTFLoader.js';
export { EffectComposer } from '${A}postprocessing/EffectComposer.js';
export { RenderPass } from '${A}postprocessing/RenderPass.js';
export { GTAOPass } from '${A}postprocessing/GTAOPass.js';
export { ShaderPass } from '${A}postprocessing/ShaderPass.js';
export { OutputPass } from '${A}postprocessing/OutputPass.js';
export { Reflector } from '${A}objects/Reflector.js';
export { mergeGeometries } from '${A}utils/BufferGeometryUtils.js';
export { clone } from '${A}utils/SkeletonUtils.js';`;
const arma = (contents, outfile) => build({ stdin: { contents, resolveDir: process.cwd() }, bundle: true, format: 'esm', minify: true, legalComments: 'inline', outfile });
await arma(three, S + '/three.js');
// El paquete "compat" trae la WASM adentro del .js en base64. Se saca a rapier.wasm: pesa un cuarto menos y el navegador la compila mientras baja.
const D = 'node_modules/@dimforge/rapier3d-simd-compat/dist/', js = readFileSync(D + 'rapier.mjs', 'utf8');
const sin = js.replace(/module_or_path:\w+\.toByteArray\("[^"]+"\)(\.buffer)?/, 'module_or_path:new URL("rapier.wasm",import.meta.url)'); if (sin === js) throw new Error('no encontre la WASM');
writeFileSync(S + '/rapier.js', sin.replace(/\n\/\/# sourceMappingURL.*/, '')); copyFileSync(D + 'rapier_wasm3d_bg.wasm', S + '/rapier.wasm');
