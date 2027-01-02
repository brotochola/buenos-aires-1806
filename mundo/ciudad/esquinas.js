// Redondea de verdad las esquinas de las casas: corta las caras que llegan a la punta y las dobla en curva. Solo cuentas, sin three.js.
// cantos.js dobla la luz en 4 cm y la silueta queda recta; esto cambia la forma. Lo usan manzana.js (las casas del mapa) y src/dibujo/redondas.js (las de plaza.glb). Que es dato y que es supuesto: docs/referencias/paredes.md
// Hay una sola cuenta por esquina, y depende del lugar y no de la cara: la pared, el zocalo, la cornisa y la vereda se cortan en los mismos planos y se doblan alrededor del mismo eje, asi que nada se despega de nada.
//
// Una zona es una esquina: { x, z, na, nb, r, y, de, s }. (x, z): la punta. na y nb: [x, z], hacia donde miran las dos paredes. r: el radio. y: el nivel de la calle. de: desde que alto se redondea (0: desde el piso; mas: abajo hay una tapia o la casa de al lado). s: un numero cualquiera, para que no haya dos iguales. gajos y liso, si vienen: en cuantos pedazos, y sin cortar a lo alto, para gastar menos triangulos
const GAJOS = 6,                      // en cuantos pedazos se dobla
  ALTO = .8, HASTA = 12,              // cada cuantos metros de alto se corta, para que lo gastado cambie, y hasta donde
  VUELO = .34, VEREDA = 1.3,          // hasta cuantos metros afuera de la pared acompaña en redondo (la cornisa sale 27 cm), y donde deja de hacerlo. En el medio esta el cordon, que queda apenas matado
  RAMPA = .5,                         // en cuantos metros de alto pasa de filosa a redonda, cuando no arranca del piso
  GASTA = .055;                       // cuanto se come de mas el canto donde lo rozan la gente y los carros, en partes del radio
const entre = (v, a, b) => v < a ? a : v > b ? b : v, suave = t => t * t * (3 - 2 * t);
export function prepara({ x, z, na, nb, r, y, de = 0, s = 0, gajos = GAJOS, liso = 0 }) { // C: el eje de la curva. A y B: para volver de (u, v) a metros, aunque las dos paredes no esten a escuadra
  const det = na[0] * nb[1] - na[1] * nb[0], A = [nb[1] / det, -nb[0] / det], B = [-na[1] / det, na[0] / det], niveles = []; if (de) niveles.push(de, de + RAMPA / 2); for (let h = de ? de + RAMPA : ALTO / 2; h < HASTA && !liso; h += ALTO) niveles.push(h);
  return { cx: x - r * (A[0] + B[0]), cz: z - r * (A[1] + B[1]), na, nb, A, B, r, y, de, s, niveles, gajos, TAN: Array.from({ length: gajos - 1 }, (_, i) => Math.tan((i + 1) / gajos * Math.PI / 2)) };
}
const gasto = (Z, h) => { const a = Math.sin(h * 2.3 + Z.s * 7.1) * .5 + Math.sin(h * 5.1 + Z.s * 3.7) * .5; return GASTA * (a * .55 + 1.5 * Math.exp(-((h - .75) * (h - .75)) / .8)); };
// donde queda un punto. lado: 0, su cara sigue a la pared de na; 1, a la de nb. Afuera del cuadrante no se llama. Deja x, y, z en o[d]
function dobla(Z, x, y, z, lado, o, d) {
  const X = x - Z.cx, W = z - Z.cz, u = X * Z.na[0] + W * Z.na[1], v = X * Z.nb[0] + W * Z.nb[1], D = lado ? v : u; o[d] = x; o[d + 1] = y; o[d + 2] = z; if (D < 1e-5) return;
  const h = y - Z.y, m = Math.min(1.2, Math.abs(lado ? u : v) / D), afuera = entre((D - Z.r - VUELO) / (VEREDA - VUELO), 0, 1), k = Z.de ? suave(entre((h - Z.de) / RAMPA, 0, 1)) : 1, s = .5 * k * (1 - .8 * suave(afuera)); if (s < .02) return; // s: .5 es un circulo; hacia 0, un cuadrado
  const t = Math.pow(1 + Math.pow(m, 1 / s), -s) * (1 - k * (1 - afuera) * gasto(Z, h) * suave(Math.min(1, m))); o[d] = Z.cx + (u * Z.A[0] + v * Z.B[0]) * t; o[d + 2] = Z.cz + (u * Z.A[1] + v * Z.B[1]) * t;
}
// parte el poligono Q (S numeros por punto; los tres primeros, x y z) por el plano donde f vale 0. Deja en AA lo negativo y en BB lo positivo
let AA = null, BB = null; function filo(Q, S, f) {
  const n = Q.length / S; AA = []; BB = []; let p = f(Q, 0); for (let i = 0; i < n; i++) { const a = i * S, b = (i + 1) % n * S, q = f(Q, b); if (p < 1e-5) for (let e = 0; e < S; e++) AA.push(Q[a + e]); if (p > -1e-5) for (let e = 0; e < S; e++) BB.push(Q[a + e]);
    if (p < -1e-5 && q > 1e-5 || p > 1e-5 && q < -1e-5) { const t = p / (p - q); for (let e = 0; e < S; e++) { const v = Q[a + e] + (Q[b + e] - Q[a + e]) * t; AA.push(v); BB.push(v); } } p = q; }
  if (AA.length < S * 3) AA = null; if (BB.length < S * 3) BB = null;
}
const F = new Float64Array(12), E = 1e-3;
// Q: una cara. (nx, ny, nz): hacia donde mira. queda(Q): lo que no se toca. curva(Q, G): un pedazo ya doblado, y en G hacia donde mira en cada punto. Devuelve false, sin llamar a nadie, si la esquina no la toca
export function redondea(Z, Q, S, nx, ny, nz, queda, curva) {
  const u = (Q, a) => (Q[a] - Z.cx) * Z.na[0] + (Q[a + 2] - Z.cz) * Z.na[1], v = (Q, a) => (Q[a] - Z.cx) * Z.nb[0] + (Q[a + 2] - Z.cz) * Z.nb[1]; let mu = -1e9, mv = -1e9, cerca = 1e9, alto = -1e9; for (let a = 0; a < Q.length; a += S) { const p = u(Q, a), q = v(Q, a); mu = Math.max(mu, p); mv = Math.max(mv, q); cerca = Math.min(cerca, Math.max(p, q)); alto = Math.max(alto, Q[a + 1]); }
  if (mu < 2e-3 || mv < 2e-3 || cerca > Z.r + VEREDA || alto < Z.y + Z.de) return false;
  filo(Q, S, u); if (!BB) return false; const afueraU = AA; filo(BB, S, v); if (!BB) return false; if (afueraU) queda(afueraU); if (AA) queda(AA); let R = BB;
  // dos tangentes de la cara, para saber hacia donde mira despues de doblarla
  const l = Math.hypot(nx, nz), ax = l > .1 ? nz / l : 1, az = l > .1 ? -nx / l : 0, bx = ny * az, by = nz * ax - nx * az, bz = -ny * ax;
  const sale = (P, g) => { const lado = g >= Z.gajos / 2 ? 1 : 0, G = []; for (let a = 0; a < P.length; a += S) { const x = P[a], y = P[a + 1], z = P[a + 2]; for (let q = 0; q < 2; q++) { const i = q ? bx : ax, j = q ? by : 0, k = q ? bz : az; dobla(Z, x + i * E, y + j * E, z + k * E, lado, F, 0); dobla(Z, x - i * E, y - j * E, z - k * E, lado, F, 3); for (let e = 0; e < 3; e++) F[6 + q * 3 + e] = F[e] - F[3 + e]; }
      let gx = F[7] * F[11] - F[8] * F[10], gy = F[8] * F[9] - F[6] * F[11], gz = F[6] * F[10] - F[7] * F[9], m = Math.hypot(gx, gy, gz); if (gx * nx + gy * ny + gz * nz < 0) m = -m; if (Math.abs(m) < 1e-12) G.push(nx, ny, nz); else G.push(gx / m, gy / m, gz / m); dobla(Z, x, y, z, lado, F, 0); P[a] = F[0]; P[a + 1] = F[1]; P[a + 2] = F[2]; } curva(P, G); };
  const enAltura = (P, g) => { if (Math.abs(ny) < .9) for (const h of Z.niveles) { filo(P, S, (Q, a) => Q[a + 1] - Z.y - h); const arriba = BB; if (AA) sale(AA, g); if (!arriba) return; P = arriba; } sale(P, g); };
  for (let g = 0; g < Z.gajos - 1 && R; g++) { filo(R, S, (Q, a) => v(Q, a) - u(Q, a) * Z.TAN[g]); const resto = BB; if (AA) enAltura(AA, g); R = resto; } if (R) enAltura(R, Z.gajos - 1); return true;
}

// Lo mismo para todas las caras de una manzana (las de casas.js). m: { material: { p, n, c, e, i } }. Devuelve otro igual, con dos columnas mas en lo que se toco: q, 1 en los puntos de un pedazo doblado, y g, hacia donde mira ahi. n queda como era: con ella se acomoda el dibujo del revoque
// Las tejas de un techo no se tocan: el alero tapa la punta de la pared
import { porCara } from './cantos.js';
const S = 8; export function redondeaMalla(m, zonas) {
  if (!zonas.length) return m; const L = zonas.map(z => ({ ...prepara(z), x0: z.x - 2.2, x1: z.x + 2.2, z0: z.z - 2.2, z1: z.z + 2.2 })), R = {};
  for (const k in m) { const g = m[k]; if (k === 'madera' || k === 'quincha') { R[k] = g; continue; } const o = { p: [], n: [], c: [], e: [], i: [], q: [], g: [] }; R[k] = o;
    const pone = (Q, N, G) => { const b = o.p.length / 3, n = Q.length / S; for (let a = 0, v = 0; a < Q.length; a += S, v += 3) { o.p.push(Q[a], Q[a + 1], Q[a + 2]); o.e.push(Q[a + 3], Q[a + 4]); o.c.push(Q[a + 5], Q[a + 6], Q[a + 7]); o.n.push(N[0], N[1], N[2]); o.q.push(G ? 1 : 0); if (G) o.g.push(G[v], G[v + 1], G[v + 2]); else o.g.push(N[0], N[1], N[2]); } for (let j = 2; j < n; j++) o.i.push(b, b + j - 1, b + j); };
    porCara(g, l => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, h = 1e9; const Q = []; for (const v of l) { const x = g.p[v * 3], z = g.p[v * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); h = Math.min(h, g.e[v * 2]); Q.push(x, g.p[v * 3 + 1], z, g.e[v * 2], g.e[v * 2 + 1], g.c[v * 3], g.c[v * 3 + 1], g.c[v * 3 + 2]); }
      const N = [g.n[l[0] * 3], g.n[l[0] * 3 + 1], g.n[l[0] * 3 + 2]]; let va = [Q]; if (k !== 'teja' || h < 2.75) for (const q of L) { if (x0 > q.x1 || x1 < q.x0 || z0 > q.z1 || z1 < q.z0) continue; const sigue = []; for (const P of va) if (!redondea(q, P, S, N[0], N[1], N[2], A => sigue.push(A), (A, G) => pone(A, N, G))) sigue.push(P); va = sigue; }
      for (const P of va) pone(P, N, null); }); }
  return R;
}
