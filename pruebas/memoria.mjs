// La memoria compartida entre hilos (transport 'shared', en src/lib/sab-polyfill): el que lee nunca tiene que ver un paso a medio escribir, ni uno mas viejo que el anterior. Tarda cuatro segundos y no abre el navegador.
//   node pruebas/memoria.mjs
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'; import { createSync, joinSync } from '../src/lib/sab-polyfill/index.js';
const N = 4000, SEG = 2, columnas = { a: { len: N, type: 'f32', writer: 'escribe', readers: ['lee'] }, b: { len: 64, type: 'u32', writer: 'escribe', readers: ['lee'] } }; // 16 KB, como un paso de la fisica
if (!isMainThread) { // escribe sin parar: en cada paso todos los lugares llevan el mismo numero
  const s = joinSync(workerData.setup), fin = Date.now() + SEG * 1000; let k = 0; while (Date.now() < fin) { k++; if (workerData.directo) { const o = s.out('a'), i = s.slot('a'), p = s.out('b'), j = s.slot('b'); for (let q = 0; q < N; q++) o[i + q] = k; for (let q = 0; q < 64; q++) p[j + q] = k; } else { s.cols.a.fill(k); s.cols.b.fill(k); } s.commit(); } parentPort.postMessage(k);
} else {
  let mal = 0; for (const [nombre, op, directo, hold] of [['copiando', { transport: 'shared' }, false, false], ['sin copiar', { transport: 'shared' }, true, true]]) {
    const sync = createSync({ ...op, sabCheck: false, columns: columnas }), s = joinSync(sync.setup('lee'), { hold: hold ? ['a'] : [] }), w = new Worker(new URL(import.meta.url), { workerData: { setup: sync.setup('escribe'), directo } }); let total = 0, leidos = 0, rotos = 0, atras = 0, ult = 0; w.on('message', k => { total = k; });
    await new Promise(r => { const mira = () => { for (let v = 0; v < 200; v++) { if (!s.pull()) continue; leidos++; let A = s.cols.a, B = s.cols.b; if (hold) { const c = s.chunks('a')[0], de = (T, n) => new T(c.held.buffer, c.held.byteOffset + c.offsets[n], c.ranges[n][1]); A = de(Float32Array, 'a'); B = de(Uint32Array, 'b'); } const k = B[0]; for (let i = 0; i < N; i++) if (A[i] !== k) { rotos++; break; } if (B[63] !== k) rotos++; if (k < ult) atras++; ult = k; s.release(); } total ? r() : setImmediate(mira); }; mira(); });
    s.pull(); const ultimo = hold ? new Uint32Array(s.chunks('a')[0].held.buffer, s.chunks('a')[0].held.byteOffset + s.chunks('a')[0].offsets.b, 1)[0] : s.cols.b[0], bien = !rotos && !atras && ultimo === total && leidos > 1000; if (!bien) mal++;
    console.log(`${bien ? 'bien' : 'MAL '} ${nombre.padEnd(11)} ${total} pasos escritos, ${leidos} leidos: ${rotos} a medio escribir, ${atras} fuera de orden, el ultimo ${ultimo === total ? 'llego' : 'NO llego (' + ultimo + ')'}`); await w.terminate();
  } process.exit(mal ? 1 : 0);
}
