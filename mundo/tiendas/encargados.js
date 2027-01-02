// Los que atienden los negocios. Son cuerpos quietos, como los de la pulperia (mundo/pulperia/parroquianos.js): hay dieciocho para todos, y cada uno se muda al negocio que se tiene mas cerca. Quien es cada uno, sale del negocio y no del cuerpo (mundo/vida/personas.js)
// De noche no hay nadie: esta cerrado
import { ponerParroquianos } from '../pulperia/parroquianos.js'; import { POSTURAS } from '../pulperia/posturas.js'; import { GESTOS } from './gestos.js';
import { ATIENDE, CUERPOS, PISO, claveDe } from './adentro.js';
import * as THREE from '../../src/lib/three.js';
const SE_VE = 24, SE_MUDA = 2.5, TIPOS = Object.keys(CUERPOS); // metros: desde donde se lo ve por la puerta, y cada cuanto que se camina se vuelve a repartir

// negocios: { q, letrero, quien, M }, de ponerTiendas()
export async function ponerEncargados({ V, grupo, lienzo, negocios, cede }) {
  const { q, letrero, quien, M } = negocios, N = q.length, rubro = q.map(k => k.replace(/_i$/, '')), claves = rubro.map((r, i) => claveDe(r, letrero[i], quien[i])), tipo = Uint8Array.from(rubro, r => TIPOS.indexOf(ATIENDE[r].tipo)), X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), G = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = ATIENDE[rubro[i]], e = q[i].endsWith('_i') ? -1 : 1, k = i * 16, x = a.x * e; X[i] = M[k] * x + M[k + 4] * PISO + M[k + 8] * a.z + M[k + 12]; Y[i] = M[k + 1] * x + M[k + 5] * PISO + M[k + 9] * a.z + M[k + 13]; Z[i] = M[k + 2] * x + M[k + 6] * PISO + M[k + 10] * a.z + M[k + 14]; G[i] = Math.atan2(M[k + 8], M[k + 10]); }
  const quienes = TIPOS.flatMap((t, k) => Array.from({ length: CUERPOS[t].n }, (_, j) => ({ ...CUERPOS[t], id: t + j, k, poncho: CUERPOS[t].poncho?.[j], pantalon: CUERPOS[t].pantalon?.[j], fase: j / CUERPOS[t].n, x: 0, z: 0, piso: -50, g: 0 })));
  const p = await ponerParroquianos({ V, grupo, lienzo, lista: { ...POSTURAS, ...GESTOS }, quienes, cede }), T = p.T, K = T.length, de = new Int16Array(K).fill(-1), mejor = new Int16Array(K), dist = new Float32Array(K), D2 = SE_VE * SE_VE; let ux = 1e9, uz = 1e9, abierto = true;
  const cual = new Uint8Array(K), desde = new Uint8Array(TIPOS.length), hasta = new Uint8Array(TIPOS.length); { const orden = quienes.map(k => k.id); T.sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id)); for (let s = 0; s < K; s++) { cual[s] = T[s].k; if (!s || cual[s] !== cual[s - 1]) desde[cual[s]] = s; hasta[cual[s]] = s + 1; } }
  { const H = new Map(), tibia = m => { let n = H.get(m); if (!n) { n = m.clone(); n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; if (n.color) { n.color.r *= 1.28; n.color.g *= 1.08; n.color.b *= .84; } H.set(m, n); } return n; }; for (const s of T) s.caja.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(tibia) : tibia(o.material); }); } // la misma luz rebotada que tienen las paredes (entibia, en armar.mjs)
  // para la lista de con quien se puede hablar. tapa: desde la vereda de enfrente o a traves de la pared, no
  const hablan = T.map((s, j) => ({ id: '', n: -1, q: s.q, rol: 'tienda', alto: 1.6, cerca: 1.3, p: new THREE.Vector3(0, -50, 0), b: s, fuera: true, tapa: o => { const i = de[j]; if (i < 0) return true; const k = i * 16, a = o.x - M[k + 12], b = o.z - M[k + 14]; return a * M[k + 8] + b * M[k + 10] > .25 || /^(pulperia|botica)$/.test(rubro[i]) && (a * M[k] + b * M[k + 2]) * (q[i].endsWith('_i') ? -1 : 1) < -.25; } }));
  function muda(s, i) { const o = T[s], h = hablan[s]; de[s] = i; h.fuera = i < 0; if (i < 0) { o.caja.visible = false; return; } o.caja.position.set(X[i], Y[i], Z[i]); o.caja.rotation.y = G[i]; o.caja.updateMatrixWorld(true); o.testa.getWorldPosition(o.cara); o.cara.y += .09; h.id = claves[i]; h.alto = o.cara.y - Y[i]; h.p.set(o.cara.x, Y[i], o.cara.z); }
  // cada tipo de cuerpo, a los negocios mas cercanos que lo piden. El que ya esta en uno de esos no se mueve. No crea nada: corre mientras se camina
  const sigue = new Uint8Array(N); function reparte(x, z) {
    for (let t = 0; t < TIPOS.length; t++) { const a = desde[t], b = hasta[t], n = b - a; let hay = 0; for (let i = 0; i < N; i++) { if (tipo[i] !== t) continue; const dx = X[i] - x, dz = Z[i] - z, d = dx * dx + dz * dz; if (d > D2) continue; let j = hay < n ? hay++ : n; while (j > 0 && dist[a + j - 1] > d) { if (j < n) { dist[a + j] = dist[a + j - 1]; mejor[a + j] = mejor[a + j - 1]; } j--; } if (j < n) { dist[a + j] = d; mejor[a + j] = i; } }
      for (let j = 0; j < hay; j++) sigue[mejor[a + j]] = 1; for (let s = a; s < b; s++) if (de[s] >= 0) { if (sigue[de[s]] === 1) sigue[de[s]] = 2; else if (!T[s].habla) muda(s, -1); }
      for (let j = 0; j < hay; j++) { const i = mejor[a + j]; if (sigue[i] === 1) { let s = a; while (s < b && de[s] >= 0) s++; if (s < b) muda(s, i); } sigue[i] = 0; } } }
  const ve = (s, d) => s.hay && d < SE_VE; for (const s of T) s.hay = false; grupo.updateMatrixWorld(true);
  return { T, hablan, de, claves, lugar: { X, Y, Z }, cuadro(dt, ojo, x, z, abre) {
    if (abre !== abierto) { abierto = abre; ux = 1e9; if (!abre) for (let s = 0; s < K; s++) { muda(s, -1); T[s].hay = false; } } if (!abre) return;
    if ((x - ux) ** 2 + (z - uz) ** 2 > SE_MUDA * SE_MUDA) { ux = x; uz = z; reparte(x, z); for (let s = 0; s < K; s++) T[s].hay = de[s] >= 0; } p.actualiza(dt, ojo, ve); } };
}
