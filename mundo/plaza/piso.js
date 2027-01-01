// Por donde se gasta el piso de la plaza y de las calles de al lado. En las laminas de Vidal la tierra esta peinada por surcos largos de carreta, casi paralelos, y los senderos se ven mas claros.
// Sale en una textura de 660 x 621 m que lee materiaSuelo (materia.js). Son dos mapas, uno arriba del otro: por separado, el suelo pasaba de las 16 texturas que admite la placa
//   surco: para dos juegos de huellas que se pueden cruzar, a cuantos metros del eje esta cada punto y con cuanta fuerza se marca. x, y = las que corren a lo largo de x; z, w = las que corren a lo largo de z
//   uso:   rojo = pisado por la gente; verde = mugre del mercado; azul = lugar tranquilo, donde aguanta el pasto (en el mercado, nunca: docs/referencias/naturaleza.md), y de 1 para arriba, el pasto del fondo de las casas; alfa = pisado por carretas y animales
import * as THREE from '../../src/lib/three.js'; import { RUTAS } from '../../src/datos.js'; import { GRILLA } from '../../src/terreno.js';

// [puntos x,z ..., medio ancho del manojo, cuanto se marca]. Los puntos van siempre en el sentido en que crece x (o z): de eso sale para que lado cae el surco
const A_LO_LARGO_DE_X = [ // las calles entre manzanas, y las que cruzan el mercado de punta a punta
  [[-330, -278, 330, -278], 2.4, .8], [[-330, -148, 330, -148], 2.8, .9], [[-330, -15, -76, -15], 2.3, .8], [[82, -15, 330, -15], 2.3, .8], [[-330, 115, -84, 115], 2.4, .8], [[82, 115, 330, 115], 2.4, .8],
  [[-62, 22, -44, 42, -8, 46, 34, 43, 76, 26], 4.2, 1], [[-79, 66, -34, 69, 12, 72, 48, 65, 78, 60], 4.6, 1], [[-70, -30, -30, -25.5, 26, -26, 76, -32], 2.6, .75], [[-69, -118, -20, -112, 34, -122, 76, -116], 2.4, .5],
], A_LO_LARGO_DE_Z = [
  [[-210, -290, -210, 115], 2.4, .8], [[207, -290, 207, 115], 2.4, .8], [[76, -290, 76, 40, 76, 118, 79, 240], 3.2, 1], [[-79, -290, -79, -150, -69.5, -130, -69, 30, -78, 62, -79, 118], 2.8, .95],
  [[-5, -147, 3, -100, -3, -60, 0, -16], 2.4, .75], [[1, 16, 4, 40, 8.7, 70, 8.8, 98], 2.4, .9], [[-72, -144, -48, -78, -8, -20], 2.0, .55], [[73, -144, 40, -80, 8, -20], 2.0, .55],
];
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function curva(P) { const Q = []; for (let i = 0; i < P.length; i += 2) Q.push([P[i], P[i + 1]]); const R = [], en = i => Q[Math.min(Q.length - 1, Math.max(0, i))]; // pasa por todos los puntos, sin codos
  for (let i = 0; i < Q.length - 1; i++) { const [a, b, c, d] = [en(i - 1), en(i), en(i + 1), en(i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5); for (let k = 0; k < n; k++) { const t = k / n; R.push([0, 1].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } } R.push(Q.at(-1)); return R; }

export let tranquilo = () => 0; // (x, z): que tan tranquilo es un lugar, de 0 a 1, como lo lee el piso para pintar pasto. Anda despues de usoDeLaPlaza()
export let verdor = () => 0; // (x, z): cuanto pasto hay en el fondo de una casa, de 0 a 1
export function usoDeLaPlaza({ verdes = [], pelados = [] } = {}) { // lo que dice mundo/ciudad/fondos.js
  const N = 1024, { x0, x1, z0, z1 } = GRILLA, px = (x1 - x0) / N, pz = (z1 - z0) / N, D = new Float32Array(N * N).fill(1e9), Lt = new Float32Array(N * N), S = new Uint16Array(N * N * 8), U8 = new Uint8Array(N * N * 4), medio = THREE.DataUtils.toHalfFloat;
  // recorre los puntos a menos de `m` metros de la linea y le da a `hace` el casillero y los metros al costado, con signo
  function linea(P, m, hace) {
    const Q = curva(P), toca = []; for (let s = 0; s + 1 < Q.length; s++) { const [ax, az] = Q[s], [bx, bz] = Q[s + 1], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1, l = Math.sqrt(l2);
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - m - x0) / px)), i1 = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + m - x0) / px)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - m - z0) / pz)), j1 = Math.min(N - 1, Math.ceil((Math.max(az, bz) + m - z0) / pz));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + (i + .5) * px - ax, z = z0 + (j + .5) * pz - az, t = Math.min(1, Math.max(0, (x * ex + z * ez) / l2)), d = (x - ex * t) ** 2 + (z - ez * t) ** 2, q = j * N + i; if (d > m * m || d >= D[q]) continue; if (D[q] === 1e9) toca.push(q); D[q] = d; Lt[q] = Math.sqrt(d) * Math.sign(x * ez - z * ex) || 0; } }
    for (const q of toca) { hace(q, Lt[q]); D[q] = 1e9; }
  }
  const mas = (q, c, v) => { const k = q * 4 + c; U8[k] = Math.max(U8[k], v * 255); };
  [A_LO_LARGO_DE_X, A_LO_LARGO_DE_Z].forEach((L, c) => { const F = new Float32Array(N * N), G = new Float32Array(N * N), M = new Float32Array(N * N); for (const [P, a, f] of L) linea(P, a + 6, (q, l) => { const d = Math.abs(l), w = f * (1 - suave(a * .55, a + 2, d)); mas(q, 3, f * (1 - suave(a * .7, a + 6, d))); if (w > F[q]) { G[q] = F[q]; F[q] = w; M[q] = l; } else if (w > G[q]) G[q] = w; if (!M[q]) M[q] = l; });
    for (let q = 0; q < N * N; q++) { S[q * 4 + c * 2] = medio(M[q]); S[q * 4 + c * 2 + 1] = medio(F[q] - G[q]); } }); // donde dos manojos se tocan, la fuerza baja a cero: si no, ahi habria un corte
  for (const r of RUTAS) linea(r.flat(), 7, (q, l) => mas(q, 0, 1 - suave(.6, 6.5, Math.abs(l))));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = x0 + (i + .5) * px, z = z0 + (j + .5) * pz, q = (j * N + i) * 4, dx = Math.max(-66 - x, x - 66, 0), dz = Math.max(18 - z, z - 62, 0); U8[q + 1] = 255 * (1 - suave(0, 14, Math.hypot(dx, dz))); U8[q + 2] = 255 * (1 - Math.max(U8[q], U8[q + 3]) / 255) ** 1.5 * (1 - U8[q + 1] / 255) ** 2; }
  for (let q = 0; q < N * N * 4; q++) S[N * N * 4 + q] = medio(U8[q] / 255); const t = new THREE.DataTexture(S, N, 2 * N, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  tranquilo = (x, z) => { const i = Math.floor((x - x0) / px), j = Math.floor((z - z0) / pz); return i < 0 || j < 0 || i >= N || j >= N ? 0 : U8[(j * N + i) * 4 + 2] / 255 * (1 - U8[(j * N + i) * 4] / 255); };
  // el fondo de las casas va en el azul, de 1 para arriba: 1 es un lugar tranquilo y nada mas, y 2 es todo verde
  const VE = new Uint8Array(N * N); verdor = (x, z) => { const i = Math.floor((x - x0) / px), j = Math.floor((z - z0) / pz); return i < 0 || j < 0 || i >= N || j >= N ? 0 : VE[j * N + i] / 255; };
  const cada = (a, b, c, d, f) => { for (let j = Math.max(0, Math.floor((c - z0) / pz)), m = Math.min(N - 1, (d - z0) / pz); j <= m; j++) for (let i = Math.max(0, Math.floor((a - x0) / px)), l = Math.min(N - 1, (b - x0) / px); i <= l; i++) f(j * N + i, x0 + (i + .5) * px, z0 + (j + .5) * pz); };
  for (const [a, b, c, d, v] of verdes) cada(a, b, c, d, (q, x, z) => { VE[q] = 255 * v * suave(0, 1.6, Math.min(x - a, b - x, z - c, d - z)); });
  for (const [a, c, b, d, r] of pelados) { const ex = b - a, ez = d - c, l2 = ex * ex + ez * ez || 1, m = r + .9; cada(Math.min(a, b) - m, Math.max(a, b) + m, Math.min(c, d) - m, Math.max(c, d) + m, (q, x, z) => { if (!VE[q]) return; const k = Math.min(1, Math.max(0, ((x - a) * ex + (z - c) * ez) / l2)); VE[q] *= suave(r * .6, m, Math.hypot(x - a - ex * k, z - c - ez * k)); }); }
  for (let q = 0; q < N * N; q++) if (VE[q]) S[N * N * 4 + q * 4 + 2] = medio(1 + VE[q] / 255);
  return { tUsoP: { value: t }, cajaP: { value: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0) } };
}
