// Las manzanas de al lado del que juega, torcidas y con los cantos redondos. Las arma otro hilo (manzana.js) y quedan en una memoria que miran los dos: aca se las pide, se las manda a la placa y se prende cada una en lugar de la derecha.
// Son un solo dibujo por material, como todo lo que no se mueve (juntar.js): a las nueve manzanas les cabe la misma geometria, cada una en su hueco.
import * as THREE from '../../src/lib/three.js';
import { ponLote } from '../../src/dibujo/juntar.js';
import { memoria, MATERIALES, HUECOS, PUNTOS, INDICES } from './torcer.js';
import { RADIOS } from './cantos.js';

const SE_VE = 60, PRONTO = 95, SUELTA = 115; // hasta cuantos metros se dibuja (mas alla, lo que se tuerce es mas o menos un punto de la pantalla), a cuantos se la pide, y a cuantos se deja su hueco para otra. Con estos numeros nunca hay mas de nueve
// bloques: los de ciudad.js, { i, j, d, cerca, recta, hueco }. d: a cuantos metros esta; cerca: si se la dibuja de cerca; recta: el grupo con lo que la torcida reemplaza
// pared(nombre): un material que dobla la luz en los cantos y donde la pared se tuerce. comun(nombre): el de las casas derechas. En tejas y pisos la luz torcida no se nota, y cada material nuevo alarga la carga
export function ponerTorcidas({ grupo, bloques, mapa, plantados, pared, comun, sombra, cambia }) { // cambia(): avisa que una se prendio, para que se rehagan las sombras de lo quieto
  const M = memoria(), pone = (A, t, normal) => new THREE.BufferAttribute(A, t, normal), at = { position: pone(M.p, 3), normal: pone(M.n, 4, true), giro: pone(M.g, 4, true), color: pone(M.c, 3), ext: pone(M.e, 2), borde: pone(M.b, 4) }, indice = pone(M.i, 1), NM = MATERIALES.length; at.borde.isFloat16BufferAttribute = true;
  const H = Array.from({ length: HUECOS }, () => ({ b: null, lista: false, o: new THREE.Object3D() })), lotes = MATERIALES.map((n, k) => {
    const g = new THREE.BufferGeometry(); for (const a in at) if (RADIOS[n] || a !== 'borde' && a !== 'giro') g.setAttribute(a, at[a]); g.setIndex(indice); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const x = new THREE.Mesh(g, RADIOS[n] ? pared(n) : comun(n)); x.castShadow = sombra(n); x.receiveShadow = true; grupo.add(x);
    return ponLote(x, { desde: new Uint32Array(HUECOS), cuantos: new Uint32Array(HUECOS), E: new Float32Array(HUECOS * 4), cadenas: H.map(h => [h.o, grupo]) }); });
  const hilo = new Worker(new URL('./manzana.js', import.meta.url), { type: 'module', name: 'manzanas' }); let faltan = 0, avisa = null; hilo.onerror = e => { console.error('manzanas', e.message); faltan = 0; avisa?.(); }; hilo.postMessage({ mapa, plantados, sab: M.sab });
  const prende = h => { const si = !!h.b && h.lista && h.b.cerca && h.b.d < SE_VE; h.o.visible = si; if (h.b) h.b.recta.visible = !si; };
  hilo.onmessage = ({ data: [k, i, j, nv, ni] }) => { faltan--; const h = H[k], b = h.b; if (b && b.i === i && b.j === j) { // si mientras tanto el hueco se le dio a otra, no va
      for (const a in at) { const t = at[a].itemSize; at[a].addUpdateRange(k * PUNTOS * t, nv * t); at[a].needsUpdate = true; } indice.addUpdateRange(k * INDICES, ni); indice.needsUpdate = true;
      lotes.forEach(({ lote: q }, m) => { const t = (k * NM + m) * 2; q.desde[k] = M.tramos[t]; q.cuantos[k] = M.tramos[t + 1]; for (let e = 0; e < 4; e++) q.E[k * 4 + e] = M.bolas[t * 2 + e]; q.ultimo.x = 1e9; }); h.lista = true; prende(h); cambia(); } if (!faltan) avisa?.(); };
  return { lotes, H, hilo,
    reparte() { // despues de que ciudad.js puso d y cerca en cada bloque
      for (const h of H) if (h.b && h.b.d > SUELTA) { h.b.hueco = null; h.b.recta.visible = true; h.b = null; h.lista = h.o.visible = false; }
      for (;;) { let b = null, h = null; for (const q of bloques) if (!q.hueco && q.cerca && q.d < PRONTO && (!b || q.d < b.d)) b = q; for (const q of H) if (!q.b) { h = q; break; } if (!b || !h) break; h.b = b; b.hueco = h; faltan++; hilo.postMessage([H.indexOf(h), b.i, b.j]); } // primero la mas cercana
      for (const h of H) prende(h); },
    listas: () => faltan ? new Promise(r => { avisa = () => { avisa = null; r(); }; }) : Promise.resolve() };
}
