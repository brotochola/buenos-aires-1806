// Pasa al juego los animales elegidos: de prototipos/animales/ a mundo/animales/fauna.bin (los lee mundo/animales/fauna.js).
//   node prototipos/taller/animales_al_juego.mjs            unos segundos. Va despues de animales.mjs, montura.mjs y jinetes.mjs
// fauna.bin es un solo archivo: el largo del indice (4 bytes), el indice en JSON, y todo lo demas seguido.
// Las posturas van aparte de las mallas y comprimidas: de cada numero se guarda cuanto cambio desde el cuadro anterior, y como casi nada cambia de golpe, pesan siete veces menos.
import fs from 'fs'; import zlib from 'zlib'; import { USA } from '../../mundo/animales/especies.js';
const DE = 'prototipos/animales/', A = 'mundo/animales/', MONTAN = ['nadie', 'paisano', 'negro', 'hombre', 'senor', 'mujer', 'negra', 'senora'], ANDARES = ['quieto', 'alerta', 'paso', 'trote'], ENLAZA = { paisano: ['galopito', 'galopito_lazo', 'galopito_tira'] }; // ENLAZA: el que ademas corre detras de un novillo (mundo/oeste/enlazada.js)
const J = { animales: {}, jinetes: {}, archivos: {} }, trozos = []; let largo = 0; const mete = (n, b) => { const falta = -b.length & 3; J.archivos[n] = [largo, b.length]; trozos.push(b, Buffer.alloc(falta)); largo += b.length + falta; };
// F: las filas que quedan, todas del mismo ancho. Se guarda columna por columna, la diferencia con la de arriba, y los bytes bajos separados de los altos
function aprieta(F) { const n = F.length, W = F[0].length, P = Buffer.alloc(n * W * 2); let k = 0; for (let c = 0; c < W; c++) for (let i = 0, a = 0; i < n; i++, k++) { const v = F[i][c] & 65535, d = (v - a) << 16 >> 16, z = (d << 1 ^ d >> 31) & 65535; a = v; P[k] = z & 255; P[n * W + k] = z >> 8; } return zlib.deflateRawSync(P, { level: 9 }); }
const palabras = f => { const b = fs.readFileSync(DE + f); return new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, filasDe = (a, W, desde, n) => Array.from({ length: n }, (_, i) => a.subarray((desde + i) * W, (desde + i + 1) * W));

for (const [q, clips] of Object.entries(USA)) {
  const g = fs.readFileSync(DE + q + '.glb'), { clips: C, ...e } = JSON.parse(g.subarray(20, 20 + g.readUInt32LE(12))).scenes[0].extras, a = palabras(q + '.bin'), W = e.huesos * 12, F = [], N = {};
  for (const c of clips) { if (!C[c]) throw new Error(`${q} no tiene ${c}`); N[c] = { ...C[c], ini: F.length }; F.push(...filasDe(a, W, C[c].ini, C[c].n)); }
  J.animales[q] = { ...e, filas: F.length, clips: N }; mete(q + '.glb', g); mete(q + '.pos', aprieta(F)); }
for (const n of ['recado.glb', 'apero.glb']) mete(n, fs.readFileSync(DE + n));
const T = JSON.parse(fs.readFileSync(DE + 'jinetes.json')); for (const q of MONTAN) {
  const { clips: C, telas, ...e } = T[q], a = palabras(`jinete_${q}.bin`), W = e.huesos * 12, F = [], N = {}, andares = [...ANDARES, ...ENLAZA[q] ?? []]; for (const c of andares) { N[c] = { ...C[c], ini: F.length }; F.push(...filasDe(a, W, C[c].ini, C[c].n)); }
  const r = J.jinetes[q] = { ...e, clips: N }; if (telas) { // la pollera y el rebozo: una fila por cuadro, o una cada tantos si esta quieto, y al final la de reposo. Primero toda la pollera y despues todo el manto
    r.telas = { ...telas, reposo: F.length }; F.push(...filasDe(a, W, telas.reposo, 1)); const t = palabras(`telas_${q}.bin`); let lee = 0; for (const [cual, red] of [['pollera', telas.pollera], ['manto', telas.manto]]) { const w = red.K * red.L * 3, en = {}; for (const [c, k] of Object.entries(C)) { const n = Math.ceil(k.n / (k.quieto ? telas.cada : 1)); en[c] = filasDe(t.subarray(lee), w, 0, n); lee += w * n; } const reposo = filasDe(t.subarray(lee), w, 0, 1); lee += w; mete(`${q}.${cual}`, aprieta([...andares.flatMap(c => en[c]), ...reposo])); } if (lee !== t.length) throw new Error(`${q}: sobran telas`); }
  r.filas = F.length; mete(q + '.pos', aprieta(F)); }
const indice = Buffer.from(JSON.stringify(J)), cabeza = Buffer.alloc(4); const relleno = Buffer.alloc(-(indice.length) & 3, 32); cabeza.writeUInt32LE(indice.length + relleno.length); fs.writeFileSync(A + 'fauna.bin', Buffer.concat([cabeza, indice, relleno, ...trozos]));
for (const n of ['pelo', 'plumas', 'lana']) fs.copyFileSync(DE + n + '.webp', A + n + '.webp');
const pesa = re => (Object.entries(J.archivos).filter(([k]) => re.test(k)).reduce((s, [, [, l]]) => s + l, 0) / 1e6).toFixed(2); console.log(`fauna.bin ${(fs.statSync(A + 'fauna.bin').size / 1e6).toFixed(2)} MB: mallas ${pesa(/glb$/)}, posturas ${pesa(/pos$/)}, telas ${pesa(/pollera|manto/)}`);
