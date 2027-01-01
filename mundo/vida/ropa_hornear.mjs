// Guarda la ropa con fisica lista para el juego: mundo/vida/ropa/*.bin. Hay que volver a correrlo si cambian los modelos (*.glb), las camisas (gente/*.bin) o las redes (tela.js, editor/ropa.js).
//   node mundo/vida/ropa_hornear.mjs [quienes]      de fabrica, los ocho: senora,mujer,negra,...
// Abre el editor de personajes en Chrome, sin ventana, y le pide la ropa que el ya sabe armar (editor/hornear.js).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { abre } from '../../pruebas/ropa.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), SALE = path.join(AQUI, 'ropa'), quienes = (process.argv[2] || 'senora,mujer,negra,hombre,paisano,negro,senor,forastero').split(','); fs.mkdirSync(SALE, { recursive: true });
const n = await abre(); try {
  for (const q of quienes) { const r = await n.dib(`(async()=>{const{hornea}=await import('/mundo/vida/editor/hornear.js'),{b,cuenta}=await hornea('${q}');let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return{b:btoa(s),cuenta}})()`), b = Buffer.from(r.b, 'base64'); fs.writeFileSync(path.join(SALE, q + '.bin'), b); console.log(q.padEnd(10), Math.round(b.length / 1024) + ' KB', JSON.stringify(r.cuenta)); }
  if (n.errores.length) console.log('errores:', n.errores.join('\n'));
} finally { await n.cierra(); }
process.exit(0);
