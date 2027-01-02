// El hilo de las manzanas: arma de cerca las casas de una manzana, torcidas y con los cantos redondos (torcer.js, cantos.js), y las deja en la memoria que comparte con el hilo de dibujo. Se las pide torcidas.js.
// Son unos 40 ms cada una: en el hilo de dibujo serian dos o tres cuadros perdidos, y hechas de antemano en un archivo, toda la ciudad pesaria mas que el resto del juego.
import { armar, fondosDelMapa } from './casas.js';
import { donde, campo, cortes, partir, memoria, MATERIALES, PUNTOS, INDICES } from './torcer.js';
import { cantos } from './cantos.js';
import { redondeaMalla } from './esquinas.js';
import { suelo } from '../../src/terreno.js';
import { cruceDe } from '../oeste/relieve.js';

export function taller(mapa, plantados, M) { // devuelve hace(hueco, i, j): escribe el bloque i, j en ese hueco de M
  const L = donde(mapa), de = campo(L), corta = cortes(L, de), fondos = fondosDelMapa(mapa, plantados);
  return (hueco, i, j) => {
    const [b] = armar(mapa, suelo, (x, z) => cruceDe(x, z, 2), plantados, [i, j], fondos).bloques, m = b ? redondeaMalla(b.cerca.m, b.zonas.filter(q => L.frente(q.x, q.z))) : {}, hay = MATERIALES.filter(n => m[n]), C = hay.length ? cantos(hay.map(n => [n, m[n]]), { donde: L.frente }) : null, v0 = M.nv = hueco * PUNTOS, i0 = M.ni = hueco * INDICES;
    MATERIALES.forEach((n, k) => { const t = (hueco * MATERIALES.length + k) * 2, e = t * 2, a = M.nv, c = M.ni; if (m[n]) partir(m[n], n, de, M, C.lista[hay.indexOf(n)], corta); if (M.nv - v0 > PUNTOS || M.ni - i0 > INDICES) throw new Error(`la manzana ${i}, ${j} no entra en su lugar: ${M.nv - v0} puntos y ${M.ni - i0} indices (torcer.js)`);
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let v = a; v < M.nv; v++) for (let d = 0; d < 3; d++) { const q = M.p[v * 3 + d]; if (q < lo[d]) lo[d] = q; if (q > hi[d]) hi[d] = q; } M.tramos[t] = c; M.tramos[t + 1] = M.ni - c; for (let d = 0; d < 3; d++) M.bolas[e + d] = (lo[d] + hi[d]) / 2; M.bolas[e + 3] = M.nv > a ? Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 : 0; });
    return [M.nv - v0, M.ni - i0];
  };
}
// del hilo de dibujo llegan: una vez, { mapa, plantados, sab }; despues, [hueco, i, j] por cada manzana que hace falta. Se contesta lo mismo con cuantos puntos e indices tiene
let hace = null; if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = ({ data: q }) => { if (q.sab) { hace = taller(q.mapa, q.plantados, memoria(q.sab)); return; } postMessage([...q, ...hace(...q)]); };
