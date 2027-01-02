// Un tramo de tapia de las quintas: tres metros de tierra apisonada con su bardita arriba, que es lo que la cubre de la lluvia. Solo cuentas, sin three.js.
// No tiene ninguna arista viva: la bardita dobla en redondo y cada punta termina en media vuelta. Los tramos se pisan en esa media vuelta: en una tapia seguida queda escondida adentro del tramo de al lado, y en una esquina o donde se corta es la punta redonda.
// Que es dato y que es supuesto: docs/referencias/paredes.md. Contra que se choca y donde van las manos al trepar: choques.js
const LARGO = 1.5; // medio tramo, como lo cuenta campo.js
// el corte: cuanto sale del eje y a que alto, de abajo a arriba, y cuanto cielo ve
const CORTE = { cerca: [[.22, -.4, .6], [.22, .5, .85], [.22, 1.60, .9], [.235, 1.68, .72], [.283, 1.715, .78], [.30, 1.755, 1], [.283, 1.80, 1], [.24, 1.825, 1], [.15, 1.84, 1], [0, 1.845, 1]], lejos: [[.22, -.4, .6], [.22, 1.67, .9], [.295, 1.73, .9], [.285, 1.80, 1], [.17, 1.838, 1], [0, 1.845, 1]] };
// lo desparejo: cuanto se corre cada punto, de costado y para arriba. En las dos puntas da cero, asi un tramo sigue al otro
const panza = (x, y) => .011 * Math.sin(x * 2.0944 + y * 2.1) * Math.cos(x * 1.0472) * Math.min(1, Math.max(0, y)), loma = (x, y) => y < 1.5 ? 0 : .016 * Math.sin(x * 2.0944 + .6) * Math.cos(x * 1.0472);
// Devuelve { p, n, e, c, i, g } como un Molde de casas.js: n acomoda el dibujo de la tierra; g es hacia donde mira de verdad, para la luz
export function tapia(fina) {
  const C = fina ? CORTE.cerca : CORTE.lejos, TR = fina ? 6 : 1, GA = fina ? 6 : 4, V = [], m = { p: [], n: [], e: [], c: [], i: [], g: [] }; // V: la vuelta, en planta: [centro, x y z de para donde sale]
  for (const s of [1, -1]) { for (let k = 0; k < TR; k++) V.push([s * (2 * k / TR - 1) * LARGO, 0, s]); for (let k = 0; k < GA; k++) { const a = k / GA * Math.PI; V.push([s * LARGO, s * Math.sin(a), s * Math.cos(a)]); } }
  const N = C.map((_, j) => { const a = C[Math.max(0, j - 1)], b = C[Math.min(C.length - 1, j + 1)], l = Math.hypot(b[1] - a[1], a[0] - b[0]); return j === C.length - 1 ? [0, 1] : [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
  const pone = (v, j, n) => { const [w, y, s] = C[j], [cx, dx, dz] = v, r = w + (fina && w ? panza(cx, y) * (dz > 0 ? 1 : -.8) : 0); m.p.push(cx + dx * r, y + (fina ? loma(cx, y) : 0), dz * r); m.n.push(...n); m.g.push(dx * N[j][0], N[j][1], dz * N[j][0]); m.e.push(Math.max(0, y), s); m.c.push(1, 1, 1); };
  for (let k = 0; k < V.length; k++) { const A = V[k], B = V[(k + 1) % V.length], x = A[1] + B[1], z = A[2] + B[2]; for (let j = 0; j + 1 < C.length; j++) { const n = N[j][1] + N[j + 1][1] > 1.2 ? [0, 1, 0] : Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0, 0] : [0, 0, Math.sign(z)], b = m.p.length / 3, tapa = !C[j + 1][0] && A[0] === B[0]; pone(A, j, n); pone(B, j, n); pone(B, j + 1, n); if (!tapa) pone(A, j + 1, n); m.i.push(b, b + 1, b + 2); if (!tapa) m.i.push(b, b + 2, b + 3); } }
  return m;
}
