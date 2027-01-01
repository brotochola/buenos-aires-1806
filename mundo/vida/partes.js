// Un archivo con muchas listas de numeros adentro. Adelante, cuatro bytes con el largo de un texto en JSON; el texto dice que es cada lista, donde empieza y cuantos numeros tiene, y lo que se quiera agregar.
// Asi vienen las cabezas (gente/*.bin, que arma blender/gente/caras_vivas.py) y la ropa del juego (ropa/*.bin, que arma ropa_hornear.mjs). Cada lista se usa ahi mismo, sin copiarla.
export const TIPOS = { f4: Float32Array, u1: Uint8Array, u2: Uint16Array, i2: Int16Array };
export function lee(b) { const l = new DataView(b).getUint32(0, true), { partes, ...C } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))); for (const [k, [t, o, c]] of Object.entries(partes)) C[k] = new TIPOS[t](b, 4 + l + o, c); return C; }
export async function trae(u) { const r = await fetch(u); if (!r.ok) throw new Error('no está ' + u); return lee(await r.arrayBuffer()); }
// listas: { nombre: lista }. mas: lo que va en el texto
export function junta(listas, mas = {}) {
  const tipo = x => Object.keys(TIPOS).find(t => x instanceof TIPOS[t]), partes = {}; let n = 0; for (const [k, x] of Object.entries(listas)) { partes[k] = [tipo(x), n, x.length]; n += x.byteLength + 3 & ~3; }
  let txt = new TextEncoder().encode(JSON.stringify({ partes, ...mas })); const largo = txt.length + 3 & ~3, R = new Uint8Array(4 + largo + n).fill(32); new DataView(R.buffer).setUint32(0, largo, true); R.set(txt, 4); for (const [k, x] of Object.entries(listas)) R.set(new Uint8Array(x.buffer, x.byteOffset, x.byteLength), 4 + largo + partes[k][1]); return R; // el texto se completa con espacios, asi todo queda en un multiplo de cuatro
}
