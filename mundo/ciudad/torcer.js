// Cuanto se corre cada punto de la ciudad para que las paredes no queden hechas con regla. Solo cuentas, sin three.js.
// Hay una sola cuenta para todo lugar: la pared, la cornisa, la reja, el cartel y el vecino de al lado preguntan lo mismo y se corren igual, asi que nada se despega de nada.
// La usan ciudad.js (la ciudad entera, una vez al cargar) y manzana.js (las manzanas de al lado del que juega, ademas partidas para que se doblen). Que es dato y que es supuesto: docs/referencias/paredes.md
import { porCara } from './cantos.js';
import { rectos, CASCO } from './casas.js';
export const MEDIDAS = {
  panza: .10, largo: 5.5,       // cuanto sale o entra la pared, y cada cuantos metros cambia. El ruido casi nunca llega al tope: lo comun es un tercio
  techo: .15, tirante: 6.5,     // cuanto sube o baja la linea del techo
  pie: .35, alto: 4.5,          // al pie la pared se corre menos: sale derecha del cimiento. A los 4,5 metros, todo
  tapia: [1.5, 2.4],            // la tapia es de tierra: cuanto mas que una casa se tuerce, para los costados y de alto
};
const PASO = [2, 1],            // cada cuantos metros se parte una casa, y cada cuantos una tapia, que se tuerce en menos distancia
  FRENTE = 9, FONDO = [16, 24], // metros al medio de la calle. Hasta FRENTE estan las fachadas: se parten en todos los cortes y se les redondean los cantos. De ahi hasta el fondo, en uno si y uno no, y entre los dos numeros de FONDO lo torcido se va apagando: lo de mas atras no se ve desde ningun lado
  JUNTO = 6;                    // y se apaga tambien en los metros que tocan a una iglesia, a un edificio del rey o a la plaza, que van derechos

// ---------- donde y cuanto ----------
// Un casillero por metro. fuerza: de 0 a 255, cuanto se tuerce ahi. nivel: cada cuantos cortes se parte: 1, en todos; 2, uno si y uno no; 0, nada, porque ahi ya no se tuerce (lejos)
const X0 = -CASCO.x - 60, Z0 = CASCO.z - 60, ANCHO = 2 * (CASCO.x + 60), ALTO = 460 - Z0;
export function donde(mapa) {
  const R = FONDO[1] + 4, D = new Float32Array(ANCHO * ALTO).fill(R * R), fuerza = new Uint8Array(ANCHO * ALTO), nivel = new Uint8Array(ANCHO * ALTO), entre = (v, a, b) => v < a ? a : v > b ? b : v; // D: a cuanto queda el medio de la calle, al cuadrado
  const recta = (ax, az, bx, bz) => { const ux = bx - ax, uz = bz - az, l = ux * ux + uz * uz; if (!l) return; const i0 = entre(Math.floor(Math.min(ax, bx) - R - X0), 0, ANCHO), i1 = entre(Math.ceil(Math.max(ax, bx) + R - X0), 0, ANCHO), j0 = entre(Math.floor(Math.min(az, bz) - R - Z0), 0, ALTO), j1 = entre(Math.ceil(Math.max(az, bz) + R - Z0), 0, ALTO);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const x = i + X0 - ax, z = j + Z0 - az, t = entre((x * ux + z * uz) / l, 0, 1), p = ux * t - x, q = uz * t - z, d = p * p + q * q, k = j * ANCHO + i; if (d < D[k]) D[k] = d; } };
  for (const { p } of [...mapa.calles, ...mapa.caminos]) for (let i = 1; i < p.length; i++) recta(...p[i - 1], ...p[i]);
  for (let k = 0; k < D.length; k++) { if (D[k] >= R * R) continue; const d = Math.sqrt(D[k]); fuerza[k] = 255 * entre((FONDO[1] - d) / (FONDO[1] - FONDO[0]), 0, 1); nivel[k] = d < FRENTE ? 1 : 2; }
  for (const [x0, x1, z0, z1] of rectos(mapa)) for (let j = entre(Math.floor(z0 - JUNTO - Z0), 0, ALTO); j < entre(Math.ceil(z1 + JUNTO - Z0), 0, ALTO); j++) for (let i = entre(Math.floor(x0 - JUNTO - X0), 0, ANCHO); i < entre(Math.ceil(x1 + JUNTO - X0), 0, ANCHO); i++) {
    const x = i + X0, z = j + Z0, d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), k = j * ANCHO + i; fuerza[k] = Math.min(fuerza[k], 255 * d / JUNTO); if (!d) nivel[k] = Math.min(nivel[k], 1) * 3; } // 3: derecho, pero es un frente y lleva los cantos redondos
  const en = (x, z) => { const i = Math.round(x - X0), j = Math.round(z - Z0); return i < 0 || j < 0 || i >= ANCHO || j >= ALTO ? -1 : j * ANCHO + i; };
  return { lejos: (x, z) => { const k = en(x, z); return k < 0 || !nivel[k]; }, fuerza: (x, z) => { const k = en(x, z); return k < 0 ? 0 : fuerza[k] / 255; }, nivel: (x, z) => { const k = en(x, z); return k < 0 || nivel[k] === 3 ? 0 : nivel[k]; }, frente: (x, z) => { const k = en(x, z); return k >= 0 && (nivel[k] & 1) === 1; } };
}

// ---------- cuanto ----------
// ruido suave entre -1 y 1, siempre el mismo para el mismo lugar
const azar = (x, y, z, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483629) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 1911520717); return ((h ^ h >>> 16) >>> 0) / 2147483647.5 - 1; };
const suave = t => t * t * t * (t * (t * 6 - 15) + 10);
function ruido(x, y, z, s) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = suave(x - i), v = suave(y - j), w = suave(z - k);
  const a = azar(i, j, k, s), b = azar(i + 1, j, k, s), c = azar(i, j + 1, k, s), d = azar(i + 1, j + 1, k, s), e = azar(i, j, k + 1, s), f = azar(i + 1, j, k + 1, s), g = azar(i, j + 1, k + 1, s), h = azar(i + 1, j + 1, k + 1, s);
  const p = a + (b - a) * u, q = c + (d - c) * u, r = e + (f - e) * u, t = g + (h - g) * u, m = p + (q - p) * v, n = r + (t - r) * v; return m + (n - m) * w;
}
// En un lugar del plano: cuanto se corre al pie hacia x y hacia z, cuanto a los 4,5 metros, y cuanto sube ahi el techo. Cinco numeros, en o[d]
// De alto va derecho entre el pie y el techo: la pared se inclina, pero no hace panza. Por eso no hace falta cortarla en altura, y una pared de diez metros queda con cinco tiras
const CINCO = 5; function corre(x, z, tapia, k, o, d) {
  if (!k) { o.fill(0, d, d + CINCO); return; } const M = MEDIDAS, a = 1 / M.largo, arriba = M.alto * a * 1.3, f = k * M.panza * (tapia ? M.tapia[0] : 1), q = 1 / M.tirante, c = tapia ? 2.6 : 1;
  o[d] = f * M.pie * ruido(x * a, 0, z * a, 1); o[d + 1] = f * M.pie * ruido(x * a, 0, z * a, 5); o[d + 2] = f * ruido(x * a, arriba, z * a, 1); o[d + 3] = f * ruido(x * a, arriba, z * a, 5);
  o[d + 4] = k * M.techo * (tapia ? M.tapia[1] : 1) * (ruido(x * q * c, 0, z * q * c, 3) * .8 + ruido(x * q * 3.1, 0, z * q * 3.1, 4) * .2);
}
// Lo mismo en cualquier punto: lo de las cuatro esquinas de su cuadrado, repartido. Entre corte y corte va derecho: por eso un borde largo y los varios cortos que se apoyan en el caen en la misma linea, y no se abre una rendija
// Las esquinas se guardan, porque cada una la piden muchos puntos: los cinco numeros y, si se pide el giro, cuanto cambian al moverse hacia x y hacia z
// de(x, h, z, tapia, o) deja en o cuanto se corre (3) y, con giro, cuanto cambia eso al moverse hacia x, hacia arriba y hacia z (3 x 3). h: metros sobre la calle. De lo segundo sale para donde se inclina la cara
export function campo(L, giro = true) { // L: lo que devuelve donde()
  const T = giro ? 15 : CINCO, N = 1 << 15, clave = new Float64Array(N).fill(NaN), val = new Float32Array(N * T), a = new Float32Array(CINCO), b = new Float32Array(CINCO), s = new Float32Array(15); let usados = 0;
  const nudo = (i, k, tapia) => { const c = ((i + 8192) * 16384 + k + 8192) * 2 + tapia; let q = Math.imul(i, 73856093) ^ Math.imul(k, 83492791) ^ tapia; q = (q ^ q >>> 15) & N - 1;
    while (clave[q] === clave[q] && clave[q] !== c) q = q + 1 & N - 1; if (clave[q] === c) return q * T; if (++usados > N * .8) { clave.fill(NaN); usados = 1; } clave[q] = c; const o = q * T, P = PASO[tapia], x = i * P, z = k * P, e = P / 2, f = L.fuerza(x, z); corre(x, z, tapia, f, val, o);
    if (giro) for (let n = 0; n < 2; n++) { const u = n ? 0 : e, w = n ? e : 0; corre(x + u, z + w, tapia, L.fuerza(x + 2 * u, z + 2 * w) / 2 + f / 2, a, 0); corre(x - u, z - w, tapia, L.fuerza(x - 2 * u, z - 2 * w) / 2 + f / 2, b, 0); for (let m = 0; m < CINCO; m++) val[o + CINCO * (n + 1) + m] = (a[m] - b[m]) / P; } return o; };
  const Q = new Float32Array(T * 4); let ui = NaN, uk = NaN, ut = -1; // las cuatro esquinas del ultimo cuadrado quedan a mano: los puntos de una cara vienen juntos
  return (x, h, z, tapia, o) => { if (L.lejos(x, z)) { o.fill(0); return; } const P = PASO[tapia], a = x / P, c = z / P, i = Math.floor(a), k = Math.floor(c), u = a - i, w = c - k, v = h / MEDIDAS.alto;
    if (i !== ui || k !== uk || tapia !== ut) { ui = i; uk = k; ut = tapia; for (let q = 0; q < 4; q++) { const n = nudo(i + (q & 1), k + (q >> 1), tapia); for (let e = 0; e < T; e++) Q[q * T + e] = val[n + e]; } }
    const p0 = (1 - u) * (1 - w), p1 = u * (1 - w), p2 = (1 - u) * w, p3 = u * w; for (let e = 0; e < T; e++) s[e] = Q[e] * p0 + Q[T + e] * p1 + Q[2 * T + e] * p2 + Q[3 * T + e] * p3;
    o[0] = s[0] + (s[2] - s[0]) * v; o[1] = s[4] * v; o[2] = s[1] + (s[3] - s[1]) * v; if (!giro) return;
    for (let n = 1; n < 3; n++) { const d = n * CINCO, r = n === 1 ? 3 : 9; o[r] = s[d] + (s[d + 2] - s[d]) * v; o[r + 1] = s[d + 4] * v; o[r + 2] = s[d + 1] + (s[d + 3] - s[d + 1]) * v; } o[6] = (s[2] - s[0]) / MEDIDAS.alto; o[7] = s[4] / MEDIDAS.alto; o[8] = (s[3] - s[1]) / MEDIDAS.alto; };
}
// la bardita de tejas de arriba de una tapia va con la tapia, no con los techos
const esTapia = (material, h) => +(material === 'tapia' || material === 'teja' && h < 2.75);
// corre todos los puntos de g sin partir ninguna cara, y los deja en P. Es lo que se ve a mas de 60 metros, donde los cortes ya no se notan
const MO = new Float32Array(12);
export function mueve(g, material, P, de) {
  const { p, e, i: I } = g, hecho = new Uint8Array(p.length / 3), va = (k, tapia) => { if (hecho[k]) return; hecho[k] = 1; const q = k * 3; de(p[q], e[k * 2], p[q + 2], tapia, MO); P[q] = p[q] + MO[0]; P[q + 1] = p[q + 1] + MO[1]; P[q + 2] = p[q + 2] + MO[2]; };
  if (material === 'teja') return porCara(g, L => { let hm = 1e9; for (const k of L) hm = Math.min(hm, e[k * 2]); for (const k of L) va(k, esTapia(material, hm)); }); const tapia = esTapia(material, 9); for (let t = 0; t < I.length; t++) va(I[t], tapia);
}

// Una reja, una puerta o un balcon son duros: se corren y se inclinan enteros, como el pedazo de pared donde estan. Se mira cuanto se corrieron sus cuatro lados
// M: las matrices; q: donde empieza la de esta pieza; caja: [x0, y0, x1, y1] de la pieza, en sus medidas
const LA = new Float32Array(12), lado = (M, q, u, v, de, s, d) => { de(M[q + 12] + M[q] * u + M[q + 4] * v, M[q + 13] + M[q + 1] * u + M[q + 5] * v - s, M[q + 14] + M[q + 2] * u + M[q + 6] * v, 0, MO); LA[d] = MO[0]; LA[d + 1] = MO[1]; LA[d + 2] = MO[2]; };
export function acomoda(M, q, [x0, y0, x1, y1], de, suelo) {
  const ancho = x1 - x0, alto = y1 - y0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, s = suelo(M[q + 12], M[q + 14]); lado(M, q, x0, my, de, s, 0); lado(M, q, x1, my, de, s, 3); lado(M, q, mx, y0, de, s, 6); lado(M, q, mx, y1, de, s, 9);
  for (let e = 0; e < 3; e++) { const gx = ancho > .2 ? (LA[3 + e] - LA[e]) / ancho : 0, gy = alto > .2 ? (LA[9 + e] - LA[6 + e]) / alto : 0; M[q + e] += gx; M[q + 4 + e] += gy; M[q + 12 + e] += (LA[e] + LA[3 + e] + LA[6 + e] + LA[9 + e]) / 4 - gx * mx - gy * my; }
}

// ---------- partir ----------
// Donde se corta. Cada OCHO pasos siempre, y en el medio de cada tramo solo si ahi la pared se aparta de la recta mas de DESVIO. La vereda, el cordon y el zocalo casi no se corren (BAJO): se cortan mucho menos
// La respuesta depende del lugar y del alto, no de la cara: lo que se toca se corta en los mismos lugares, o se separa a lo sumo ese desvio. eje: 0, el corte es en x = c; 2, en z = c. alto: hasta donde llega la cara
const DESVIO = .008, OCHO = 8, BAJO = .8;
export function cortes(L, de, desvio = DESVIO) {
  const ya = new Map(), a = new Float32Array(12), b = new Float32Array(12), m = new Float32Array(12);
  return (k, otro, eje, tapia, alto) => { const P = PASO[tapia], c = k * P, r = Math.round(otro * 2) / 2, x = eje ? r : c, z = eje ? c : r, n = L.nivel(x, z); if (!n || k % n) return false; if (k % OCHO === 0) return true;
    const clave = ((k + 8192) * 16384 + Math.round(r * 2) + 8192) * 8 + eje + tapia + (alto < BAJO ? 4 : 0); let si = ya.get(clave); if (si !== undefined) return si; let d = 1; while (!(k & d)) d <<= 1; d *= P; // d: a cuanto estan los dos cortes entre los que cae este
    const en = (e, o) => de(eje ? x : x + e, alto < BAJO ? BAJO : MEDIDAS.alto, eje ? z + e : z, tapia, o); en(-d, a); en(d, b); en(0, m); si = Math.hypot(m[0] - (a[0] + b[0]) / 2, m[1] - (a[1] + b[1]) / 2, m[2] - (a[2] + b[2]) / 2) > desvio; ya.set(clave, si); return si; };
}
const CAMPOS = 5; // por punto: x, y, z, h (sobre la calle), cielo
// una cara parada se corta en tiras, de arriba abajo
function enTiras(Q, eje, tapia, alto, corta, sale) {
  const P = PASO[tapia], otro = 2 - eje; let n = Q.length / CAMPOS, a = 0, b = 0; for (let i = 1; i < n; i++) { if (Q[i * CAMPOS + eje] < Q[a * CAMPOS + eje]) a = i; if (Q[i * CAMPOS + eje] > Q[b * CAMPOS + eje]) b = i; }
  const x0 = Q[a * CAMPOS + eje], x1 = Q[b * CAMPOS + eje], z0 = Q[a * CAMPOS + otro], z1 = Q[b * CAMPOS + otro]; let resto = Q;
  for (let k = Math.floor(x0 / P + 1e-4) + 1; k * P < x1 - 1e-4; k++) { const c = k * P, z = z0 + (z1 - z0) * (c - x0) / (x1 - x0); if (!corta(k, z, eje, tapia, alto)) continue; const A = [], B = []; n = resto.length / CAMPOS;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = resto[i * CAMPOS + eje] - c, q = resto[j * CAMPOS + eje] - c; if (p <= 1e-5) for (let e = 0; e < CAMPOS; e++) A.push(resto[i * CAMPOS + e]); if (p >= -1e-5) for (let e = 0; e < CAMPOS; e++) B.push(resto[i * CAMPOS + e]);
      if (p < -1e-5 && q > 1e-5 || p > 1e-5 && q < -1e-5) { const t = p / (p - q); for (let e = 0; e < CAMPOS; e++) { const v = e === eje ? c : resto[i * CAMPOS + e] + (resto[j * CAMPOS + e] - resto[i * CAMPOS + e]) * t; A.push(v); B.push(v); } } }
    if (A.length >= 3 * CAMPOS) sale(A); if (B.length < 3 * CAMPOS) return; resto = B; }
  sale(resto);
}
// a una acostada o inclinada le alcanza con puntos en el borde, en los mismos cortes que las paredes que la tocan
function conBorde(Q, tapia, alto, corta) {
  const P = PASO[tapia], R = [], n = Q.length / CAMPOS; for (let i = 0; i < n; i++) { const a = i * CAMPOS, b = (i + 1) % n * CAMPOS, T = []; for (let e = 0; e < CAMPOS; e++) R.push(Q[a + e]);
    for (const eje of [0, 2]) { const p = Q[a + eje], q = Q[b + eje]; if (Math.abs(q - p) < 1e-3) continue; for (let k = Math.floor(Math.min(p, q) / P + 1e-4) + 1; k * P < Math.max(p, q) - 1e-4; k++) { const t = (k * P - p) / (q - p); if (corta(k, Q[a + 2 - eje] + (Q[b + 2 - eje] - Q[a + 2 - eje]) * t, eje, tapia, alto)) T.push(t); } }
    T.sort((x, y) => x - y); let va = 0; for (const t of T) { if (t - va < 1e-4) continue; va = t; for (let e = 0; e < CAMPOS; e++) R.push(Q[a + e] + (Q[b + e] - Q[a + e]) * t); } } return R;
}
// los triangulos de una cara con muchos puntos en el borde: cada vez se corta la punta que deja la diagonal mas corta, y salen todos parecidos
function triangula(Q, nx, ny, nz, sale) {
  const V = Array.from({ length: Q.length / CAMPOS }, (_, i) => i * CAMPOS); while (V.length > 3) { let mejor = -1, corta = Infinity; const n = V.length;
    for (let i = 0; i < n; i++) { const a = V[(i + n - 1) % n], b = V[i], c = V[(i + 1) % n], ux = Q[b] - Q[a], uy = Q[b + 1] - Q[a + 1], uz = Q[b + 2] - Q[a + 2], vx = Q[c] - Q[a], vy = Q[c + 1] - Q[a + 1], vz = Q[c + 2] - Q[a + 2], area = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz, l = vx * vx + vy * vy + vz * vz; if (area > 1e-5 && l < corta) { corta = l; mejor = i; } }
    if (mejor < 0) break; sale(V[(mejor + n - 1) % n], V[mejor], V[(mejor + 1) % n]); V.splice(mejor, 1); } for (let i = 2; i < V.length; i++) sale(V[0], V[i - 1], V[i]);
}
// ---------- la memoria ----------
// Los dos hilos miran la misma: manzana.js escribe aca los puntos, y desde aca van a la placa. Se reserva al cargar y se reusa. Hay HUECOS lugares, uno por manzana: a menos de PRONTO metros (torcidas.js) nunca hay mas de nueve
// De cada punto: p, donde esta; n, para donde mira la cara en el dibujo original (con ella se acomoda el revoque); g, para donde mira ya torcida (con ella se ilumina); c, el color; e, el alto sobre la calle y cuanto cielo ve; b, a que distancia quedan los cuatro cantos de su cara (cantos.js)
export const MATERIALES = ['cal', 'ladrillo', 'tapia', 'losa', 'teja', 'vereda', 'azotea', 'quincha'], HUECOS = 9, PUNTOS = 52000, INDICES = 86000;
const COLUMNAS = [['p', Float32Array, 3], ['n', Int16Array, 4], ['g', Int16Array, 4], ['c', Float32Array, 3], ['e', Float32Array, 2], ['b', Uint16Array, 4]], NM = MATERIALES.length;
export function memoria(sab) {
  const M = { nv: 0, ni: 0 }, n = HUECOS * PUNTOS; let de = 0; const va = (k, T, n) => { if (sab) M[k] = new T(sab, de, n); de += n * T.BYTES_PER_ELEMENT; }, todo = () => { de = 0; for (const [k, T, t] of COLUMNAS) va(k, T, n * t); va('i', Uint32Array, HUECOS * INDICES); va('tramos', Int32Array, HUECOS * NM * 2); va('bolas', Float32Array, HUECOS * NM * 4); }; // tramos: de cada hueco y cada material, donde empiezan sus indices y cuantos son. bolas: la esfera que lo envuelve
  todo(); if (!sab) { sab = new SharedArrayBuffer(de); todo(); } M.sab = sab; return M;
}
// un numero comun, en los 16 bits de un numero corto de la placa
const F32 = new Float32Array(1), U32 = new Uint32Array(F32.buffer), corto = v => { F32[0] = v; const x = U32[0], s = x >>> 16 & 0x8000, e = (x >>> 23 & 255) - 112; if (e <= 0) return s; if (e > 30) return s | 0x7bff; return s + (e << 10) + (x >>> 13 & 1023) + (x >>> 12 & 1); };
const U16 = v => Math.round(Math.max(-1, Math.min(1, v)) * 32767);
// g: un material de una Malla de casas.js ({ p, n, c, e, i }). Lo escribe partido y corrido en M, a partir del punto M.nv y del indice M.ni
// canto: uno de los que devuelve cantos(), que le da a cada pedazo los suyos. corta: lo que devuelve cortes()
export function partir(g, material, de, M, canto, corta) {
  const f = new Float32Array(12); let cara = 0;
  porCara(g, L => { const v0 = L[0], Q = [], nro = cara++; let hm = 1e9, alto = -1e9; for (const k of L) { const h = g.e[k * 2]; if (h < hm) hm = h; if (h > alto) alto = h; Q.push(g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2], h, g.e[k * 2 + 1]); }
    const ta = esTapia(material, hm), nx = g.n[v0 * 3], ny = g.n[v0 * 3 + 1], nz = g.n[v0 * 3 + 2], cr = g.c[v0 * 3], cg = g.c[v0 * 3 + 1], cb = g.c[v0 * 3 + 2];
    const pone = (K, W, G) => { const base = M.nv; for (let i = 0; i < K.length; i += CAMPOS) { const x = K[i], y = K[i + 1], z = K[i + 2], h = K[i + 3], k = M.nv++; de(x, h, z, ta, f); M.p[k * 3] = x + f[0]; M.p[k * 3 + 1] = y + f[1]; M.p[k * 3 + 2] = z + f[2]; M.n[k * 4] = U16(nx); M.n[k * 4 + 1] = U16(ny); M.n[k * 4 + 2] = U16(nz); M.c[k * 3] = cr; M.c[k * 3 + 1] = cg; M.c[k * 3 + 2] = cb; M.e[k * 2] = h; M.e[k * 2 + 1] = K[i + 4];
      const j = i / CAMPOS * 3, gx = G ? G[j] : nx, gy = G ? G[j + 1] : ny, gz = G ? G[j + 2] : nz, a = gx - (f[3] * gx + f[4] * gy + f[5] * gz), b = gy - (f[6] * gx + f[7] * gy + f[8] * gz), c = gz - (f[9] * gx + f[10] * gy + f[11] * gz), l = Math.hypot(a, b, c); M.g[k * 4] = U16(a / l); M.g[k * 4 + 1] = U16(b / l); M.g[k * 4 + 2] = U16(c / l); for (let q = 0; q < 4; q++) M.b[k * 4 + q] = corto(W[q * 4] * x + W[q * 4 + 1] * y + W[q * 4 + 2] * z + W[q * 4 + 3]); } return base; };
    const tri = (a, b, c) => { M.i[M.ni++] = a; M.i[M.ni++] = b; M.i[M.ni++] = c; };
    const parte = (Q, W) => { if (Math.abs(ny) < .05) enTiras(Q, 0, ta, alto, corta, A => enTiras(A, 2, ta, alto, corta, K => { const b = pone(K, W); for (let i = 2; i < K.length / CAMPOS; i++) tri(b, b + i - 1, b + i); })); else { const K = conBorde(Q, ta, alto, corta), b = pone(K, W); triangula(K, nx, ny, nz, (i, j, k) => tri(b + i / CAMPOS, b + j / CAMPOS, b + k / CAMPOS)); } };
    if (g.q?.[v0]) { let W = null, mas = -1; canto.corta(nro, Q.slice(), (A, w) => { let s = 0; for (let q = 0; q < 16; q += 4) s += w[q] !== 0 || w[q + 1] !== 0 || w[q + 2] !== 0; if (s > mas) { mas = s; W = w; } }); const G = []; for (const k of L) G.push(g.g[k * 3], g.g[k * 3 + 1], g.g[k * 3 + 2]); const b = pone(Q, W, G); for (let i = 2; i < L.length; i++) tri(b, b + i - 1, b + i); return; } // un pedazo de esquina: ya es chico, no se parte mas, y queda con los cantos del pedazo que mas tiene
    canto.corta(nro, Q, parte); });
}
