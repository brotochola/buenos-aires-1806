// Las casas del mapa que rodean la plaza, como triangulos sueltos, para que hornear_luz.py sepa que tapan luz.  node blender/ciudad.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { armar } from '../mundo/ciudad/casas.js'; import { suelo } from '../src/terreno.js';
const aca = path.dirname(fileURLToPath(import.meta.url)), T = []; for (const b of armar(JSON.parse(fs.readFileSync(path.join(aca, '../mundo/mapa/mapa.json'))), suelo).bloques) if (Math.abs(b.x) < 440 && b.z > -450) for (const g of Object.values(b.lejos.m)) for (const i of g.i) T.push(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]);
fs.writeFileSync(path.join(aca, 'ciudad.bin'), new Uint8Array(new Float32Array(T).buffer)); console.log('ciudad:', T.length / 9, 'triangulos');
