// Lee las piezas de tunel que hace cavar.mjs. La usan los dos hilos: el dibujo baja cada pieza (piezas/*.bin) al acercarse, y la fisica baja una sola vez choca.bin, con las paredes de toda la red.
// Los numeros viajan como diferencia con el anterior y separados en byte bajo y byte alto, y todo junto en gzip, que el navegador ya sabe abrir: asi pesan la tercera parte. El que los escribe es empaca(), en cavar.mjs
import { SITIO } from '../../src/rutas.js';
export const ESCALA = 1 / 1024; // las posiciones van en 1/1024 m, igual en todas las piezas: en la junta, los puntos de una y otra caen exactamente en el mismo lugar
async function abre(n) { const r = await fetch(`${SITIO}mundo/tuneles/${n}`); if (!r.ok) throw new Error(`túnel ${n}: HTTP ${r.status}`); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), l = new DataView(b).getUint32(0, true); return { c: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), B: new Uint8Array(b, 4 + l) }; }
export function lector(B) { let o = 0; return {
  corto(n, a, de, cada) { let v = 0; for (let i = 0, k = de; i < n; i++, k += cada) { const z = B[o + i] | B[o + n + i] << 8; v += z >>> 1 ^ -(z & 1); a[k] = v; } o += n * 2; }, // 16 bits
  byte(n, a, de, cada) { let v = 0; for (let i = 0, k = de; i < n; i++, k += cada) { v = v + B[o + i] & 255; a[k] = v; } o += n; },
  orden(n, a, base = 0) { let alto = 0; for (let i = 0; i < n; i++) { const v = B[o + i] | B[o + n + i] << 8 | B[o + 2 * n + i] << 16; a[i] = base + alto - v; if (!v) alto++; } o += n * 3; } }; } // los triangulos: cuanto falta para el punto mas nuevo
const respira = () => new Promise(r => setTimeout(r)); // deja pasar un cuadro: desarmar una pieza entera de una vez se notaba al correr
export async function leePieza(id) {
  const { c, B } = await abre(`piezas/${id}.bin`), L = lector(B), n = c.n, pos = new Uint16Array(n * 4), nor = new Int8Array(n * 4), mat = new Uint8Array(n * 4), met = new Int16Array(n * 2), ind = new (n < 65536 ? Uint16Array : Uint32Array)(c.ni);
  await respira(); for (let k = 0; k < 4; k++) L.corto(n, pos, k, 4); await respira(); const no = new Uint8Array(nor.buffer); for (let k = 0; k < 4; k++) L.byte(n, no, k, 4); await respira(); for (let k = 0; k < 4; k++) L.byte(n, mat, k, 4); for (let k = 0; k < 2; k++) L.corto(n, met, k, 2); await respira(); L.orden(c.ni, ind); await respira(); return { ...c, pos, nor, mat, met, ind };
}
export async function leeParedes() { // para la fisica: toda la red, en metros
  const { c, B } = await abre('choca.bin'), L = lector(B), N = c.reduce((a, q) => a + q.n, 0), NI = c.reduce((a, q) => a + q.ni, 0), pos = new Float32Array(N * 3), ix = new Uint32Array(NI), u = new Uint16Array(Math.max(...c.map(q => q.n)) * 3); let a = 0, b = 0;
  for (const q of c) { for (let k = 0; k < 3; k++) L.corto(q.n, u, k, 3); for (let i = 0; i < q.n; i++) for (let k = 0; k < 3; k++) pos[(a + i) * 3 + k] = q.lo[k] + u[i * 3 + k] * ESCALA; L.orden(q.ni, ix.subarray(b, b + q.ni), a); a += q.n; b += q.ni; } return { pos, ix };
}
