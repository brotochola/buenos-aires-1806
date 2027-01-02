// Las puertas, rejas y ventanas del Cabildo por dentro: una por cada hueco de planta.js. Se arman al cargar, a partir de la lista que deja levantar.mjs (muros.json, `hojas`).
//   porton, puerta: dos hojas de tablero, abiertas contra el derrame o adentro del espesor del muro.   cerrada: las dos hojas, cerradas al fondo de su nicho
//   reja: una hoja de barrotes, abierta.   candado: la misma, cerrada.   ventana y tronera: barrotes fijos en el muro.   paso: nada
// Y la baranda de la escalera vieja, de madera, alrededor del hueco.
// Devuelve las mallas que se ven, de a una por material, y `topes`: contra que se choca (los barrotes fijos y las hojas que asoman al cuarto)
import { CABILDO } from '../tuneles/trazado.js'; import { ESCALERA, H } from './planta.js';
const { cos, sin, PI, max, round, hypot } = Math, GRUESO = .045;

export function puertas(HOJAS) {
  const M = { madera: [[], [], []], madera_verde: [[], [], []], hierro: [[], [], []], topes: [[], [], []] };
  // una caja parada en `o` [u, v, y], que se extiende a lo largo de d [du, dv]. s: a lo largo; t: de espesor, hacia la izquierda de d; y: para arriba
  const caja = (m, o, d, s0, s1, t0, t1, y0, y1, tapas = true) => { const [P, N, I] = M[m], e = [-d[1], d[0]], A = [[s0, s1], [Math.min(t0, t1), Math.max(t0, t1)], [y0, y1]];
    for (let k = 0; k < (tapas ? 3 : 2); k++) for (const q of [0, 1]) { const [a, b] = [[1, 2], [0, 2], [0, 1]][k], n0 = P.length / 3, n = [0, 0, 0]; n[k] = q ? 1 : -1; const W = [n[0] * d[0] + n[1] * e[0], n[2], -(n[0] * d[1] + n[1] * e[1])];
      for (const [i, j] of (q === (k === 1 ? 0 : 1)) ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]]) { const c = [0, 0, 0]; c[k] = A[k][q]; c[a] = A[a][i]; c[b] = A[b][j]; P.push(CABILDO.x + o[0] + d[0] * c[0] + e[0] * c[1], o[2] + c[2], CABILDO.z - (o[1] + d[1] * c[0] + e[1] * c[1])); N.push(...W); } I.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3); } };
  // una hoja de tablero: dos parantes, tres travesaños y los tableros hundidos. Las del porton llevan clavos y un cerrojo
  const hoja = (m, o, d, w, h, lado, clavos) => { const c = (s0, s1, y0, y1, g = GRUESO) => caja(m, o, d, s0, s1, lado * (GRUESO - g) / 2, lado * (GRUESO + g) / 2, y0, y1), p = .1, col = max(1, round(w / .62)), a = (w - p) / col, T = h > 3 ? [.02, h * .3, h * .62, h - .13] : [.02, h * .44, h - .12];
    for (let i = 0; i <= col; i++) c(i * a + .004, i * a + p - .004, .015, h - .015); for (const y of T) for (let i = 0; i < col; i++) c(i * a + p, i * a + a, y, y + (y === T[0] ? .2 : .12)); for (let j = 0; j + 1 < T.length; j++) for (let i = 0; i < col; i++) { const y0 = T[j] + (j ? .12 : .2), y1 = T[j + 1]; c(i * a + p, i * a + a, y0, y1, .016); c(i * a + p + .06, i * a + a - .06, y0 + .06, y1 - .06, .03); }
    for (const y of T.slice(0, -1)) caja('hierro', o, d, .0, w * .55, lado > 0 ? GRUESO : -GRUESO - .006, lado > 0 ? GRUESO + .006 : -GRUESO, y + .05, y + .09); // los herrajes, del lado de adentro
    if (clavos) for (const y of T) for (let s = .05; s < w; s += .13) caja('hierro', o, d, s - .014, s + .014, lado > 0 ? -.012 : GRUESO * -1 - .012 + GRUESO, 0, y + .05, y + .078); else caja('hierro', o, d, w - .075, w - .035, lado > 0 ? -.01 : 0, lado > 0 ? 0 : .01, h * .44 + .02, h * .44 + .1); };
  const reja = (o, d, w, h) => { const n = max(2, round(w / .115)); for (let i = 0; i <= n; i++) caja('hierro', o, d, i * w / n - .011, i * w / n + .011, -.011, .011, .01, h - .01, false); const T = h > 1.3 ? [.06, h * .36, h * .68, h - .1] : h > .6 ? [h * .3, h * .7] : [h * .5]; for (const y of T) caja('hierro', o, d, -.01, w + .01, -.017, .017, y, y + .035); };
  const tope = (o, d, w, h, g = .03) => caja('topes', o, d, 0, w, -g, g, 0, h);
  for (const { eje, c, a, b, ancho, alto, que, y, arriba, sigue } of HOJAS) {
    const w = ancho / 2, g = b - a, D = (f, q) => eje === 'v' ? [f, q] : [q, f], E = (x, z) => eje === 'v' ? [c + x, z, y] : [z, c + x, y], m = arriba || eje === 'u' || a > 5 ? 'madera' : 'madera_verde', voltea = eje === 'v' ? 1 : -1; // D y E: del hueco (x a lo ancho, z para adentro) al plano
    if (que === 'porton' || que === 'puerta') for (const s of [-1, 1]) { // s: la hoja de cada lado
      const entra = sigue ? a + sigue : g > w + .06 ? a + .03 : b - .01, abre = sigue ? Math.atan2(que === 'porton' ? .22 : .2, g - sigue) - .05 : g > w + .06 ? 0 : .12, d = D(s * sin(abre), cos(abre)), o = E(s * (w - .012), entra); hoja(m, o, d, w - .01, alto - .01, s * voltea, que === 'porton'); if (entra + w > b + .05) tope(o, d, w, alto); }
    else if (que === 'cerrada') for (const s of [-1, 1]) { const d = D(-s, 0), o = E(s * w, a + .2); hoja(m, o, d, w - .003, alto, -s * voltea); }
    else if (que === 'reja') { const dentro = g > ancho + .1, d = D(.03, 1), o = E(-w + .04, dentro ? a + .05 : b - .02); reja(o, d, ancho - .04, alto - .02); if (!dentro) tope(o, d, ancho - .04, alto); }
    else if (que === 'candado') { const o = E(-w + .01, a + .09), d = D(1, 0), h = alto - .02; reja(o, d, ancho - .02, h); tope(o, d, ancho - .02, h, .06); caja('hierro', o, d, ancho - .17, ancho - .03, -.03, .03, h * .46, h * .54); caja('hierro', o, d, ancho - .13, ancho - .07, eje === 'v' ? -.075 : .03, eje === 'v' ? -.03 : .075, h * .41, h * .49); }
    else if (que === 'ventana' || que === 'tronera') { const o = E(-w, a + .09); reja(o, D(1, 0), ancho, alto); tope(o, D(1, 0), ancho, alto, .05); }
  }
  // un liston de `p` a `q` [u, v, y], cortado a plomo en las puntas. Sirve para lo que va en cuesta
  const liston = (m, p, q, ancho, alto) => { const [P, N, I] = M[m], l = hypot(q[0] - p[0], q[1] - p[1]), e = [-(q[1] - p[1]) / l * ancho / 2, (q[0] - p[0]) / l * ancho / 2], W = [p, q].flatMap(a => [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([s, h]) => [CABILDO.x + a[0] + e[0] * s, a[2] + alto * h, CABILDO.z - a[1] - e[1] * s])), medio = [0, 1, 2].map(k => W.reduce((s, w) => s + w[k], 0) / 8);
    for (const c of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 4, 7, 3], [1, 5, 6, 2], [0, 1, 5, 4], [3, 2, 6, 7]]) { let C = c.map(i => W[i]); const a = C[1].map((v, k) => v - C[0][k]), b = C[3].map((v, k) => v - C[0][k]); let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const L = hypot(...n); n = n.map(v => v / L); if (n.reduce((s, v, k) => s + v * (C[0][k] - medio[k]), 0) < 0) { C.reverse(); n = n.map(v => -v); } const k = P.length / 3; for (const w of C) { P.push(...w); N.push(...n); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); } };
  { const { caja: [u0, u1, v0, v1], ancho: a, entra, tramos: [n0, n1, n2] } = ESCALERA, h = (H.altos - H.piso) / (n0 + n1 + n2 + 3), ub = u1 - entra + .05, um = u0 + a - .05, va = v1 - a + .05, vb = v0 + a - .05, y = k => H.piso + k * h;
    for (const [p, q] of [[[ub, va, y(1)], [um, va, y(n0 + 1)]], [[um, va, y(n0 + 1)], [um, vb, y(n0 + n1 + 1.5)]], [[um, vb, y(n0 + n1 + 2)], [ub, vb, H.altos]], [[ub, vb, H.altos], [u1, vb, H.altos]]]) { const l = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = max(2, round(l / .14)), en = t => p.map((v, k) => v + (q[k] - v) * t), sube = (w, c) => [w[0], w[1], w[2] + c];
      liston('madera', sube(p, .86), sube(q, .86), .075, .055); liston('madera', sube(p, .1), sube(q, .1), .045, .05); liston('topes', p, q, .08, .95); caja('madera', p, d, -.045, .045, -.045, .045, -.15, 1); for (let i = 1; i < n; i++) { const w = en(i / n); caja('madera', w, d, -.016, .016, -.016, .016, .12, .88, false); } } }
  return M;
}
