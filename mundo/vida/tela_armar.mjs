// Arma la fisica de la ropa: tela_nucleo.c -> tela_wasm.js. El resultado va al repo, asi el juego no necesita nada de esto para andar.
//   node mundo/vida/tela_armar.mjs            usa el clang del Box2D de WeedJS. Si esta en otro lado: CLANG=ruta
// El WASM queda adentro de un archivo de texto, como en src/lib/rapier.js: se carga con el resto del codigo, anda igual en Node, y un hilo lo tiene listo sin esperar nada.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), CLANG = process.env.CLANG || 'D:/xampp/htdocs/Box2d_3.2_C_-_liquidfun/emsdk/upstream/bin/clang.exe', sale = path.join(os.tmpdir(), `tela_${process.pid}.wasm`);
const ENLACE = ['--no-entry', '--import-memory', '--shared-memory', '--max-memory=268435456', '--export=__stack_pointer', '--strip-all'].map(x => '-Wl,' + x); // 256 MB: lo mismo que pide nuevaMemoria(), en tela_nucleo.js
try {
  execFileSync(CLANG, ['--target=wasm32', '-std=c11', '-O3', '-msimd128', '-matomics', '-mbulk-memory', '-nostdlib', '-ffreestanding', '-ffp-contract=off', '-fno-math-errno', '-Wall', '-Wextra', '-Werror', ...ENLACE, '-o', sale, path.join(AQUI, 'tela_nucleo.c')], { stdio: 'inherit' });
  const b = fs.readFileSync(sale), m = new WebAssembly.Module(b); fs.writeFileSync(process.argv[2] || path.join(AQUI, 'tela_wasm.js'), `// Hecho por tela_armar.mjs a partir de tela_nucleo.c. No tocar a mano.\nexport default '${b.toString('base64')}';\n`);
  console.log((b.length / 1024).toFixed(1), 'KB. Sale:', WebAssembly.Module.exports(m).map(x => x.name).join(', '));
} finally { fs.rmSync(sale, { force: true }); }
