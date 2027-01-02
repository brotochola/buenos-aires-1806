// Redondea los cantos de las casas: la esquina de la pared, el borde de la cornisa, el de la ventana, el cordon. Solo cuentas, sin three.js.
// No agrega triangulos: a cada punto se le anota a que distancia quedan los cantos de su cara, y cerca de un canto el sombreador dobla la luz (REDONDO, aca abajo). La silueta queda como estaba: de un canto de 4 cm se pierde 1, y a cinco metros son dos puntos de la pantalla.
// Lo usan manzana.js (las casas) y mundo/plaza/piezas.js (marcos, umbrales y antepechos). Que es dato y que es supuesto: docs/referencias/paredes.md
export const RADIOS = { cal: .04, ladrillo: .025, tapia: .09, losa: .03 }; // metros de cada lado del canto que se doblan. Lo que no esta aca (teja, madera, piso) queda como esta
const TOPE = .25,  // en una pieza angosta (un escalon de la cornisa), a lo sumo esta parte de su ancho
  PEGADO = .12,    // si a menos de esto hay otra cara enfrente, ahi no hay canto: es la casa de al lado, o algo apoyado
  LEJOS = 100;     // sin canto de ese lado

// un abanico de triangulos seguidos es una cara: le pasa a hace() los numeros de sus puntos
export function porCara(g, hace) { const L = []; for (let t = 0; t < g.i.length;) { const a = g.i[t]; L.length = 0; L.push(a, g.i[t + 1]); while (t < g.i.length && g.i[t] === a && (L.length === 2 || g.i[t + 1] === L[L.length - 1])) { L.push(g.i[t + 2]); t += 3; } hace(L); } }

// hacia donde mira un pedazo de esquina doblado (esquinas.js), que ahi no es lo que dice n. Lo deja en N[o]
function deCara(p, l, N, o) { let x = 0, y = 0, z = 0; for (let i = 0; i < l.length; i++) { const a = l[i] * 3, b = l[(i + 1) % l.length] * 3, e = l[0] * 3, ax = p[a] - p[e], ay = p[a + 1] - p[e + 1], az = p[a + 2] - p[e + 2], bx = p[b] - p[e], by = p[b + 1] - p[e + 1], bz = p[b + 2] - p[e + 2]; x += ay * bz - az * by; y += az * bx - ax * bz; z += ax * by - ay * bx; } const m = Math.hypot(x, y, z) || 1; N[o] = x / m; N[o + 1] = y / m; N[o + 2] = z / m; }

// L: [[material, g], ...], con g como en casas.js ({ p, n, i }). donde(x, z): si ahi vale la pena, porque a mas de 25 metros un canto no se ve
// Devuelve, para cada g, { corta }: parte una cara donde un canto termina a mitad de camino, y le da a cada pedazo sus cuatro cantos
export function cantos(L, { radios = RADIOS, donde = () => true } = {}) {
  // ---------- las caras, todas juntas ----------
  let nc = 0, np = 0; for (const [, g] of L) porCara(g, l => { nc++; np += l.length; });
  const V = new Float64Array(np * 3), de = new Int32Array(nc + 1), N = new Float64Array(nc * 3), R = new Float64Array(nc), base = [], O = [0, 1, 2].map(e => L[0][1].p[e]); nc = np = 0; // O: se cuenta desde cerca, para no perder decimales
  for (const [m, g] of L) { base.push(nc); porCara(g, l => { R[nc] = radios[m] || 0; if (g.q?.[l[0]]) deCara(g.p, l, N, nc * 3); else for (let e = 0; e < 3; e++) N[nc * 3 + e] = g.n[l[0] * 3 + e]; let x = 0, z = 0; for (const k of l) { for (let e = 0; e < 3; e++) V[np * 3 + e] = g.p[k * 3 + e] - O[e]; x += g.p[k * 3] / l.length; z += g.p[k * 3 + 2] / l.length; np++; } if (R[nc] && !donde(x, z)) R[nc] = 0; de[++nc] = np; }); }
  // en que cubo de CEL metros esta cada una, para encontrar rapido a las vecinas
  const CEL = 2, NB = 1 << 16, cubo = (i, j, k) => { const s = Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791); return (s ^ s >>> 15) & NB - 1; }, cab = new Int32Array(NB).fill(-1), sig = [], quien = [], vista = new Int32Array(nc).fill(-1); let vuelta = 0;
  const lo = [0, 0, 0], hi = [0, 0, 0], enCubos = hace => { const c = v => Math.floor(v / CEL); for (let i = c(lo[0]); i <= c(hi[0]); i++) for (let j = c(lo[1]); j <= c(hi[1]); j++) for (let k = c(lo[2]); k <= c(hi[2]); k++) hace(cubo(i, j, k)); };
  for (let c = 0; c < nc; c++) { for (let e = 0; e < 3; e++) { lo[e] = Infinity; hi[e] = -Infinity; for (let k = de[c]; k < de[c + 1]; k++) { lo[e] = Math.min(lo[e], V[k * 3 + e] - .01); hi[e] = Math.max(hi[e], V[k * 3 + e] + .01); } } enCubos(b => { quien.push(c); sig.push(cab[b]); cab[b] = quien.length - 1; }); }
  const alrededor = (x, y, z, X, Y, Z, r, hace) => { lo[0] = Math.min(x, X) - r; hi[0] = Math.max(x, X) + r; lo[1] = Math.min(y, Y) - r; hi[1] = Math.max(y, Y) + r; lo[2] = Math.min(z, Z) - r; hi[2] = Math.max(z, Z) + r; vuelta++; enCubos(b => { for (let q = cab[b]; q >= 0; q = sig[q]) { const c = quien[q]; if (vista[c] !== vuelta) { vista[c] = vuelta; hace(c); } } }); };
  // que tramo de la recta p + d t queda adentro de la cara c. Deja el principio y el final en tr
  const tr = [0, 0]; function tramo(c, px, py, pz, dx, dy, dz) { const nx = N[c * 3], ny = N[c * 3 + 1], nz = N[c * 3 + 2], a = de[c], b = de[c + 1]; let t0 = -Infinity, t1 = Infinity;
    for (let k = a; k < b; k++) { const q = (k + 1 < b ? k + 1 : a) * 3, x = V[k * 3], y = V[k * 3 + 1], z = V[k * 3 + 2], ex = V[q] - x, ey = V[q + 1] - y, ez = V[q + 2] - z, l = Math.hypot(ex, ey, ez); if (l < 1e-6) continue; const mx = (ny * ez - nz * ey) / l, my = (nz * ex - nx * ez) / l, mz = (nx * ey - ny * ex) / l, s = (px - x) * mx + (py - y) * my + (pz - z) * mz, v = dx * mx + dy * my + dz * mz;
      if (Math.abs(v) < 1e-7) { if (s < 0) return false; } else if (v > 0) t0 = Math.max(t0, -s / v); else t1 = Math.min(t1, -s / v); } tr[0] = t0; tr[1] = t1; return t1 > t0 + 1e-4; }

  // ---------- los lados, juntados por la recta donde estan ----------
  const D = new Float64Array(np * 3), M = new Float64Array(np * 3), T0 = new Float64Array(np), T1 = new Float64Array(np), P0 = new Float64Array(np * 3), cara = new Int32Array(np), otro = new Int32Array(np).fill(-1), rectas = new Map();
  for (let c = 0; c < nc; c++) { if (!R[c]) continue; for (let k = de[c]; k < de[c + 1]; k++) { const q = (k + 1 < de[c + 1] ? k + 1 : de[c]) * 3, o = k * 3, d = [V[q] - V[o], V[q + 1] - V[o + 1], V[q + 2] - V[o + 2]], l = Math.hypot(...d); if (l < 2e-3) continue; for (let e = 0; e < 3; e++) d[e] /= l;
    M[o] = N[c * 3 + 1] * d[2] - N[c * 3 + 2] * d[1]; M[o + 1] = N[c * 3 + 2] * d[0] - N[c * 3] * d[2]; M[o + 2] = N[c * 3] * d[1] - N[c * 3 + 1] * d[0]; // hacia adentro de la cara
    const g = (Math.abs(d[0]) > 1e-4 ? d[0] : Math.abs(d[1]) > 1e-4 ? d[1] : d[2]) < 0 ? -1 : 1, t = (V[o] * d[0] + V[o + 1] * d[1] + V[o + 2] * d[2]) * g; for (let e = 0; e < 3; e++) { D[o + e] = d[e] * g; P0[o + e] = V[o + e] - D[o + e] * t; } T0[k] = g > 0 ? t : t - l; T1[k] = g > 0 ? t + l : t; cara[k] = c;
    let a = 0, b = 7; for (let e = 0; e < 3; e++) { a = Math.imul(a ^ Math.floor(D[o + e] * 500 + .37), 1540483477) ^ Math.floor(P0[o + e] / .0037 + .31); b = Math.imul(b ^ a, 668265263) + Math.floor(P0[o + e] / .0037 + .31) | 0; a ^= a >>> 13; b ^= b >>> 15; } const key = (a >>> 0) * 1048576 + (b >>> 0 & 1048575); otro[k] = rectas.get(key) ?? -1; rectas.set(key, k); } }

  // ---------- los cantos: en que tramos de cada lado hay uno, y de que radio ----------
  const libres = new Map(), rad = new Float64Array(np).fill(Infinity), punto = (a, i, b, j) => a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2]; let largo = 0; // libres: lado -> [desde, hasta, desde, hasta...]
  const H = []; // pedazos del tramo que siguen libres
  const saca = (a, b) => { for (let q = H.length - 2; q >= 0; q -= 2) { const x = H[q], y = H[q + 1]; if (b <= x || a >= y) continue; H.splice(q, 2); if (b < y) H.splice(q, 0, b, y); if (a > x) H.splice(q, 0, x, a); } };
  const ancho = (k, px, py, pz) => { const c = cara[k]; let w = 0; for (let q = de[c]; q < de[c + 1]; q++) w = Math.max(w, (V[q * 3] - px) * M[k * 3] + (V[q * 3 + 1] - py) * M[k * 3 + 1] + (V[q * 3 + 2] - pz) * M[k * 3 + 2]); return w; };
  for (const primero of rectas.values()) { if (otro[primero] < 0) continue; const J = [], ts = []; for (let k = primero; k >= 0; k = otro[k]) { J.push(k); ts.push(T0[k], T1[k]); } let distintas = false; for (const k of J) if (punto(N, cara[k] * 3, N, cara[J[0]] * 3) < .8) distintas = true; if (!distintas) continue;
    ts.sort((a, b) => a - b); const o = primero * 3, d0 = D[o], d1 = D[o + 1], d2 = D[o + 2], p0 = P0[o], p1 = P0[o + 1], p2 = P0[o + 2];
    for (let q = 1; q < ts.length; q++) { const a = ts[q - 1], b = ts[q], m = (a + b) / 2; if (b - a < 2e-3) continue; const hay = J.filter(k => T0[k] < m && T1[k] > m); let A = -1, B = -1, pares = 0;
      for (let i = 0; i < hay.length; i++) for (let j = i + 1; j < hay.length; j++) { const x = hay[i], y = hay[j], nx = cara[x] * 3, ny = cara[y] * 3; if (punto(N, nx, N, ny) > .8 || punto(M, x * 3, N, ny) > -.1 || punto(M, y * 3, N, nx) > -.1) continue; if (pares && (punto(N, nx, N, cara[A] * 3) < .99 || punto(N, ny, N, cara[B] * 3) < .99)) pares = 9; if (!pares) { A = x; B = y; } pares++; }
      if (!pares || pares > 8) continue; H.length = 0; H.push(a, b);
      alrededor(p0 + d0 * a, p1 + d1 * a, p2 + d2 * a, p0 + d0 * b, p1 + d1 * b, p2 + d2 * b, PEGADO, c => { for (const k of [A, B]) { const w = cara[k] * 3, n = punto(N, c * 3, N, w), v = de[c] * 3, s = (V[v] - p0) * N[w] + (V[v + 1] - p1) * N[w + 1] + (V[v + 2] - p2) * N[w + 2], g = k * 3;
        if (n > .999 && Math.abs(s) < .002) { if (tramo(c, p0 - M[g] * .003, p1 - M[g + 1] * .003, p2 - M[g + 2] * .003, d0, d1, d2)) saca(tr[0], tr[1]); } // la pared sigue del otro lado
        else if (n < -.99 && s > -.002 && s < PEGADO) { if (tramo(c, p0 + M[g] * .004 + N[w] * s, p1 + M[g + 1] * .004 + N[w + 1] * s, p2 + M[g + 2] * .004 + N[w + 2] * s, d0, d1, d2)) saca(tr[0], tr[1]); } } }); // hay algo pegado enfrente
      for (let h = 0; h < H.length; h += 2) { const a = H[h], b = H[h + 1]; if (b - a < .01) continue; let r = Math.min(R[cara[A]], R[cara[B]]); const m = (a + b) / 2, px = p0 + d0 * m, py = p1 + d1 * m, pz = p2 + d2 * m;
        for (const k of [A, B]) { const w = ancho(k, px, py, pz); if (w * TOPE >= r) continue; const g = k * 3, e = w + .01, n = cara[k] * 3; let sigue = false; alrededor(px + M[g] * e, py + M[g + 1] * e, pz + M[g + 2] * e, px + M[g] * e, py + M[g + 1] * e, pz + M[g + 2] * e, .01, c => { const v = de[c] * 3; if (!sigue && punto(N, c * 3, N, n) > .999 && Math.abs((V[v] - px) * N[n] + (V[v + 1] - py) * N[n + 1] + (V[v + 2] - pz) * N[n + 2]) < .002 && tramo(c, px + M[g] * e, py + M[g + 1] * e, pz + M[g + 2] * e, d0, d1, d2) && tr[0] < 0 && tr[1] > 0) sigue = true; }); if (!sigue) r = w * TOPE; }
        largo += b - a; for (const k of [A, B]) { const l = libres.get(k) ?? libres.set(k, []).get(k); if (l.length && a - l[l.length - 1] < .003) l[l.length - 1] = b; else l.push(a, b); rad[k] = Math.min(rad[k], r); } } } }

  // ---------- lo que usa torcer.js ----------
  // parte el poligono Q (cinco numeros por punto: x, y, z, alto, cielo) por el plano p . w = d. Deja en AA lo de abajo y en BB lo de arriba
  let AA, BB; const filo = (Q, wx, wy, wz, d) => { const n = Q.length / 5; AA = []; BB = []; for (let i = 0; i < n; i++) { const a = i * 5, b = (i + 1) % n * 5, p = Q[a] * wx + Q[a + 1] * wy + Q[a + 2] * wz - d, q = Q[b] * wx + Q[b + 1] * wy + Q[b + 2] * wz - d; if (p < 1e-5) for (let e = 0; e < 5; e++) AA.push(Q[a + e]); if (p > -1e-5) for (let e = 0; e < 5; e++) BB.push(Q[a + e]);
    if (p < -1e-5 && q > 1e-5 || p > 1e-5 && q < -1e-5) { const t = p / (p - q); for (let e = 0; e < 5; e++) { const v = Q[a + e] + (Q[b + e] - Q[a + e]) * t; AA.push(v); BB.push(v); } } } if (AA.length < 15) AA = null; if (BB.length < 15) BB = null; };
  // los cuatro cantos de un pedazo: hacia los costados (-ta, +ta) y hacia abajo y arriba (-bi, +bi), con las mismas ta y bi del sombreador. Cada uno son cuatro numeros: la distancia, en radios, es p . (a, b, c) + d
  const corta = (c, Q, sale) => { const nx = N[c * 3], ny = N[c * 3 + 1], nz = N[c * 3 + 2], l = Math.hypot(nz, nx), ta = Math.abs(ny) > .985 ? [1, 0, 0] : [nz / l, 0, -nx / l], bi = [ny * ta[2] - nz * ta[1], nz * ta[0] - nx * ta[2], nx * ta[1] - ny * ta[0]], W = []; for (let q = 0; q < 4; q++) W.push(0, 0, 0, LEJOS); const S = []; if (R[c]) for (let k = de[c]; k < de[c + 1]; k++) if (libres.has(k)) S.push(k);
    const anda = (i, Q, W) => { if (i >= S.length) return sale(Q, W); const k = S[i], o = k * 3, m0 = M[o], m1 = M[o + 1], m2 = M[o + 2], x = m0 * ta[0] + m1 * ta[1] + m2 * ta[2], y = m0 * bi[0] + m1 * bi[1] + m2 * bi[2], lado = x > .97 ? 0 : x < -.97 ? 1 : y > .97 ? 2 : y < -.97 ? 3 : -1; if (lado < 0) return anda(i + 1, Q, W);
      const r = rad[k], d = (V[o] + O[0]) * m0 + (V[o + 1] + O[1]) * m1 + (V[o + 2] + O[2]) * m2, con = W.slice(); con.splice(lado * 4, 4, m0 / r, m1 / r, m2 / r, -d / r);
      const d0 = D[o], d1 = D[o + 1], d2 = D[o + 2], o0 = O[0] * d0 + O[1] * d1 + O[2] * d2, F = libres.get(k); let t0 = Infinity, t1 = -Infinity, w = 0; for (let q = 0; q < Q.length; q += 5) { const t = Q[q] * d0 + Q[q + 1] * d1 + Q[q + 2] * d2 - o0; if (Math.abs(d1) < .9 || Q[q + 3] > 0) { t0 = Math.min(t0, t); } else t0 = Math.min(t0, Math.max(t, t - Q[q + 3] / d1)); t1 = Math.max(t1, t); w = Math.max(w, Q[q] * m0 + Q[q + 1] * m1 + Q[q + 2] * m2 - d); } // lo que esta bajo tierra no cuenta
      let hay = 0; for (let q = 0; q < F.length; q += 2) hay += Math.max(0, Math.min(t1, F[q + 1]) - Math.max(t0, F[q])); if (hay > (t1 - t0) * .9) return anda(i + 1, Q, con); if (hay < .15) return anda(i + 1, Q, W);
      if (w > 1) { filo(Q, m0, m1, m2, d + .3); const A = AA, B = BB; if (B) anda(i + 1, B, W); Q = A; if (!Q) return; } // de una pared ancha se corta solo una tira al lado del canto
      for (let q = 0; q < F.length && Q; q += 2) for (let e = 0; e < 2 && Q; e++) { const t = F[q + e]; if (t < t0 + .02 || t > t1 - .02) { if (e && t > t1 - .02) { anda(i + 1, Q, con); Q = null; } continue; } filo(Q, d0, d1, d2, t + o0); const A = AA, B = BB; if (A) anda(i + 1, A, e ? con : W); Q = B; } if (Q) anda(i + 1, Q, W); };
    anda(0, Q, W); };
  return { lista: L.map((_, i) => ({ corta: (c, Q, sale) => corta(base[i] + c, Q, sale) })), cuantos: libres.size / 2, largo };
}

// Una pieza suelta (el marco de una ventana, un umbral): P, N, I son los puntos, hacia donde miran y los triangulos, en sus propias medidas. Devuelve los mismos triangulos, con borde
// Lo torneado no se toca: se lo reconoce porque hacia donde mira un punto no es hacia donde mira su cara
export function bordesDePieza(P, N, I, radio) {
  const nudo = new Map(), id = []; for (let k = 0; k < P.length / 3; k++) { const q = Math.round(P[k * 3] * 5000) + '_' + Math.round(P[k * 3 + 1] * 5000) + '_' + Math.round(P[k * 3 + 2] * 5000); id.push(nudo.get(q) ?? (nudo.set(q, k), k)); } // el archivo trae los puntos redondeados: los que son el mismo se igualan
  const plano = { p: [], n: [], i: [] }, curvo = { p: [], n: [], i: [] }; for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [id[I[t]], id[I[t + 1]], id[I[t + 2]]]; if (a === b || b === c || a === c) continue; const u = [0, 1, 2].map(e => P[b * 3 + e] - P[a * 3 + e]), v = [0, 1, 2].map(e => P[c * 3 + e] - P[a * 3 + e]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-9) continue;
    const liso = [0, 1, 2].every(e => { const k = I[t + e] * 3; return (n[0] * N[k] + n[1] * N[k + 1] + n[2] * N[k + 2]) / l > .98; }), g = liso ? plano : curvo; [a, b, c].forEach((k, q) => { g.i.push(g.p.length / 3); for (let e = 0; e < 3; e++) { g.p.push(P[k * 3 + e]); g.n.push(liso ? n[e] / l : N[I[t + q] * 3 + e]); } }); }
  const R = { p: plano.p.concat(curvo.p), n: plano.n.concat(curvo.n), borde: [] }; if (plano.i.length) { const K = cantos([['a', plano], ['b', curvo]].filter(q => q[1].i.length), { radios: { a: radio } }).lista[0]; let c = 0;
    porCara(plano, L => { const nro = c++, Q = []; for (const k of L) Q.push(plano.p[k * 3], plano.p[k * 3 + 1], plano.p[k * 3 + 2], 1, 0); let W = null, mas = -1; K.corta(nro, Q, (A, w) => { let s = 0; for (let q = 3; q < 16; q += 4) s += w[q] !== LEJOS; if (s > mas && A.length) { mas = s; W = w; } }); /* aca no se corta nada: la cara se queda con los cantos del pedazo que mas tiene */
      for (const k of L) for (let q = 0; q < 16; q += 4) R.borde.push(W[q] * plano.p[k * 3] + W[q + 1] * plano.p[k * 3 + 1] + W[q + 2] * plano.p[k * 3 + 2] + W[q + 3]); }); }
  while (R.borde.length < R.p.length / 3 * 4) R.borde.push(LEJOS); return R;
}

// Lo que dobla la luz, para el sombreador (src/dibujo/materia.js). vBo: la distancia a los cuatro cantos, en radios. vCo: el costado de una cara acostada; el de una parada sale de hacia donde mira. Devuelve cuanto se suma a la normal
// El radio cambia de un lugar a otro, asi no parece hecho con maquina. Y de lejos, cuando el canto mide menos que un punto de la pantalla, se apaga: si no, titila
export const REDONDO = `varying vec4 vBo;flat varying vec3 vCo;vec3 redondo(vec3 n,vec3 p){vec4 fino=fwidth(vBo);if(min(min(vBo.x,vBo.y),min(vBo.z,vBo.w))>1.7)return vec3(0.);
  float g=.45+1.2*vn(vec2(p.x+p.z,p.y)*2.7+n.xz*5.);vec4 u=clamp(1.-vBo/g,0.,1.)*clamp(1.6-fino/g,0.,1.);vec3 t=abs(n.y)>.985?vCo:normalize(cross(vec3(0.,1.,0.),n));return t*(u.y-u.x)+cross(n,t)*(u.w-u.z);}`;
