// Las casas del centro que no estan en plaza.glb: salen de mundo/mapa/mapa.json (posicion, medida y hacia que calle dan) y aca se levantan.
// Solo cuentas, sin three.js: lo usan el visor y blender/ciudad.mjs, que las suma al horneado de la luz.
// Cada casa se arma dos veces: de cerca, con vanos hundidos, cornisa, vereda y patio; de lejos, cajas. Contra las de lejos choca la fisica.
export const PLAZA = { x0: -205, x1: 203, z0: -273, z1: 111 };      // lo que ya trae plaza.glb
export const CASCO = { x: 900, z: -1000 };                          // hasta donde llega este archivo; mas alla, mundo/oeste/
const CONVENTOS = [[-334, -215, -9, 110], [-595, -475, -9, 110], [344, 464, -9, 110]]; // manzanas de San Francisco, Santo Domingo y La Merced: tambien en plaza.glb
const en = ([a, b, c, d], x, z) => x > a - 1 && x < b + 1 && z > c - 1 && z < d + 1, plaza = [PLAZA.x0, PLAZA.x1, PLAZA.z0, PLAZA.z1];
export const aparte = (x, z) => en(plaza, x, z) || CONVENTOS.some(q => en(q, x, z)) || (x > -245 && x < -218 && z > -206 && z < -148); // la ultima, San Ignacio

const CAL = [.80, .76, .68], COLORES = [CAL, CAL, CAL, CAL, [.55, .52, .46], [.62, .38, .30], [.66, .50, .28]], GRIS = [.55, .52, .46], HUECO = [.030, .024, .018];
const HOJA = { reja: [.10, .17, .12], puerta: [.055, .035, .02], puerta_v: [.10, .17, .12], puerta_a: [.10, .16, .24] }; // el color de postigos y puertas (los de plaza.glb), para el paño que los reemplaza de lejos
const HACIA = { O: [0, -1], E: [0, 1], N: [1, 0], S: [-1, 0] };
const dado = (x, z) => { let s = (Math.imul(Math.round(x * 10), 374761393) ^ Math.imul(Math.round(z * 10), 668265263)) | 0; return (a = 0, b = 1) => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a); }; };

export class Malla { // un monton de caras por material
  constructor() { this.m = {}; this.y = 0; } // y: el nivel de la calle de lo que se esta armando
  de(n) { return this.m[n] ??= { p: [], n: [], c: [], e: [], i: [] }; }
  cara(n, q, col = [1, 1, 1]) { const g = this.de(n), b = g.p.length / 3, [a, e, f] = q, u = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], v = [f[0] - a[0], f[1] - a[1], f[2] - a[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N) || 1;
    for (const p of q) { g.p.push(p[0], p[1], p[2]); g.n.push(N[0] / l, N[1] / l, N[2] / l); g.c.push(col[0], col[1], col[2]); const h = p[1] - this.y; g.e.push(h, Math.min(1, (h < .3 ? .52 : .58) + h * .075 + (N[1] / l > .5 && h > 2 ? .35 : 0))); } /* e: alto sobre la calle y cuanto cielo ve */ for (let k = 2; k < q.length; k++) g.i.push(b, b + k - 1, b + k); }
}
// ejes de un frente: u a lo largo, v hacia adentro, y hacia arriba. (ox, oz) es hacia donde mira
export function marco(x, z, ox, oz, y) { const f = (u, h, v) => [x - oz * u - ox * v, y + h, z + ox * u - oz * v]; f.g = Math.atan2(ox, oz); return f; }
function caja(M, n, F, u0, u1, h0, h1, v0, v1, c, sin = '') { // sin: caras que no se ven (f frente, a atras, i d costados, t techo)
  const P = (u, h, v) => F(u, h, v);
  if (!sin.includes('f')) M.cara(n, [P(u0, h0, v0), P(u0, h1, v0), P(u1, h1, v0), P(u1, h0, v0)], c); if (!sin.includes('a')) M.cara(n, [P(u1, h0, v1), P(u1, h1, v1), P(u0, h1, v1), P(u0, h0, v1)], c);
  if (!sin.includes('i')) M.cara(n, [P(u0, h0, v1), P(u0, h1, v1), P(u0, h1, v0), P(u0, h0, v0)], c); if (!sin.includes('d')) M.cara(n, [P(u1, h0, v0), P(u1, h1, v0), P(u1, h1, v1), P(u1, h0, v1)], c);
  if (!sin.includes('t')) M.cara(n, [P(u0, h1, v0), P(u0, h1, v1), P(u1, h1, v1), P(u1, h1, v0)], c);
}
function tejado(M, F, u0, u1, v0, v1, h, alto, col, ov = .4) { // a dos aguas, con la cumbrera a lo largo del frente
  const m = (v0 + v1) / 2, a = u0 - .15, b = u1 + .15, ba = h - ov * alto / (m - v0); M.cara('teja', [F(a, ba, v0 - ov), F(a, h + alto, m), F(b, h + alto, m), F(b, ba, v0 - ov)]); M.cara('teja', [F(b, ba, v1 + ov), F(b, h + alto, m), F(a, h + alto, m), F(a, ba, v1 + ov)]);
  M.cara('cal', [F(u0, h, v1), F(u0, h + alto, m), F(u0, h, v0)], col); M.cara('cal', [F(u1, h, v0), F(u1, h + alto, m), F(u1, h, v1)], col);
}
// un frente con sus vanos hundidos. vanos: [centro, medio ancho, desde, hasta]
function frente(M, F, u0, u1, h, vanos, mat, col, y0) {
  const cols = new Map(); for (const v of vanos) { const k = v[0]; if (!cols.has(k)) cols.set(k, []); cols.get(k).push(v); } let u = u0; const P = (a, b, c, d) => { if (b - a > .01 && d - c > .01) M.cara(mat, [F(a, c, 0), F(a, d, 0), F(b, d, 0), F(b, c, 0)], col); };
  for (const [, L] of [...cols].sort((a, b) => a[0] - b[0])) { L.sort((a, b) => a[2] - b[2]); const w = Math.max(...L.map(v => v[1])), c = L[0][0]; P(u, c - w, y0, h); let y = y0;
    for (const [, m, d, k] of L) { P(c - w, c + w, y, d); if (m < w) { P(c - w, c - m, d, k); P(c + m, c + w, d, k); } y = k; const q = .36, J = (a, b) => M.cara(mat, [...a, ...b], col);
      J([F(c - m, d, 0), F(c - m, k, 0)], [F(c - m, k, q), F(c - m, d, q)]); J([F(c + m, d, q), F(c + m, k, q)], [F(c + m, k, 0), F(c + m, d, 0)]); J([F(c - m, k, 0), F(c + m, k, 0)], [F(c + m, k, q), F(c - m, k, q)]); J([F(c - m, d, q), F(c + m, d, q)], [F(c + m, d, 0), F(c - m, d, 0)]); M.cara('madera', [F(c - m, d, q), F(c - m, k, q), F(c + m, k, q), F(c + m, d, q)], HUECO); }
    P(c - w, c + w, y, h); u = c + w; } P(u, u1, y0, h);
}
const cornisa = (M, F, u0, u1, h, c) => { for (const [v, a, b] of [[.10, .40, .30], [.18, .30, .14], [.27, .14, 0]]) { caja(M, 'cal', F, u0, u1, h - a, h - b, -v, 0, c, 'a'); M.cara('cal', [F(u0, h - a, -v), F(u1, h - a, -v), F(u1, h - a, 0), F(u0, h - a, 0)], c); } };

// F: marco del frente; L: ancho; fondo; s: cuanto baja el muro bajo el nivel de la calle, para que no quede en el aire donde el terreno cae
export function casa(c, F, L, fondo, r, C, J, PZ, extra = {}) { // extra.suelta: no tiene vecino del lado de u = L, asi que cierra su patio con otra tapia
  const pone = (n, u, h, sx = 1, sy = 1, v = 0) => { const p = F(u, h, v); (PZ[n] ??= []).push([...p, F.g, sx, sy]); }, s = -1.6 - (extra.baja || 0), pisos = extra.pisos || (r() < (extra.lejos ? .05 : .15) && L > 9 ? 2 : 1), col = COLORES[(r() * COLORES.length) | 0], lad = r() < .05, mat = lad ? 'ladrillo' : 'cal', cw = lad ? [.42, .19, .12] : col, moldu = lad ? CAL : r() < .8 ? CAL : col;
  const h = r(4.5, 5.4) + (pisos - 1) * 4.5, fd = Math.min(7, fondo * .4), teja = extra.teja ?? (pisos === 1 && r() < (extra.lejos ? .42 : .24)), n = Math.max(1, Math.floor(L / 3.25)), b = L / n, pu = n >> 1, V = [], ph = r(.7, 1.05);
  for (let i = 0; i < n; i++) { const u = b * (i + .5); if (i === pu && b > 1.9) { const q = ['puerta', 'puerta', 'puerta_v', 'puerta_a'][(r() * 4) | 0]; V.push([u, .75, .05, 2.9, HOJA[q]]); pone(q, u, 0); if (r() < .7) pone(r() < .25 && h > 4.9 ? 'portal_f' : 'portal', u, 0); } else if (b > 1.7) { V.push([u, .575, .95, 2.95]); pone(r() < .18 ? 'reja_luz' : 'reja', u, .95); }
    if (pisos > 1 && b > 1.7) { V.push([u, .55, 4.87, 7.37]); pone('balcon', u, 4.87); } }
  frente(C, F, 0, L, h, V, mat, cw, s); caja(C, mat, F, 0, L, s, h, 0, fd, cw, 'ft' + (extra.flanco || '')); caja(J, mat, F, 0, L, s, h, 0, fd, cw, 't');
  for (const [u, m, d, k, c] of V) J.cara('madera', [F(u - m, d, -.12), F(u - m, k, -.12), F(u + m, k, -.12), F(u + m, d, -.12)], c || HOJA.reja);
  cornisa(C, F, 0, L, h, moldu); caja(J, 'cal', F, 0, L, h - .3, h, -.2, 0, moldu, 'a'); const zo = r() < .5 ? GRIS : cw; { let u = 0; if (b > 1.9) { const c0 = b * (pu + .5); caja(C, 'cal', F, 0, c0 - 1.1, s, .62, -.06, 0, zo, 'a'); u = c0 + 1.1; } caja(C, 'cal', F, u, L, s, .62, -.06, 0, zo, 'a'); }
  if (pisos > 1) caja(C, 'cal', F, 0, L, 4.45, 4.61, -.08, 0, moldu, 'a');
  // vereda de una vara, con cordon y postes
  if (!extra.lejos || r() < .5) { caja(C, 'vereda', F, 0, L, s, .10, -.87, -.06, [.30, .17, .11], 'a'); caja(C, 'losa', F, 0, L, s, .12, -1.0, -.87, [.36, .33, .29], 'a'); caja(J, 'vereda', F, 0, L, s, .11, -1.0, -.01, [.30, .17, .11], 'a'); if (r() < .4) { const k = Math.max(1, (L / 3.4) | 0); for (let i = 0; i < k; i++) pone('poste', L * (i + .5) / k, 0, 1, r(.92, 1.05), -1.22); } }
  if (extra.flanco) { // casa de esquina: el costado tambien tiene ventanas, cornisa y vereda
    const [ox, oz] = extra.mira, iz = extra.flanco === 'i', o = F(iz ? 0 : L, 0, iz ? fd : 0), S = marco(o[0], o[2], iz ? oz : -oz, iz ? -ox : ox, o[1]), W = [], ps = (n, u, y, v = 0) => { const p = S(u, y, v); (PZ[n] ??= []).push([...p, S.g, 1, 1]); }, k = fd > 5.4 ? 2 : 1;
    for (let i = 0; i < k; i++) { const u = fd * (i + .5) / k; W.push([u, .575, .95, 2.95]); ps(r() < .18 ? 'reja_luz' : 'reja', u, .95); if (pisos > 1) { W.push([u, .55, 4.87, 7.37]); ps('balcon', u, 4.87); } J.cara('madera', [S(u - .57, .95, -.12), S(u - .57, 2.95, -.12), S(u + .57, 2.95, -.12), S(u + .57, .95, -.12)], HOJA.reja); }
    frente(C, S, 0, fd, h, W, mat, cw, s); if (!teja) cornisa(C, S, 0, fd, h, moldu); caja(C, 'cal', S, 0, fd, s, .62, -.06, 0, zo, 'a'); const a = iz ? fd - fondo : -1, b = iz ? fd + 1 : fondo; caja(C, 'vereda', S, a, b, s, .10, -.87, -.06, [.30, .17, .11], 'a'); caja(C, 'losa', S, a, b, s, .12, -1.0, -.87, [.36, .33, .29], 'a'); caja(J, 'vereda', S, a, b, s, .11, -1.0, -.01, [.30, .17, .11], 'a'); }
  if (teja) { tejado(C, F, 0, L, 0, fd, h, 1.9, cw); tejado(J, F, 0, L, 0, fd, h, 1.9, cw); }
  else { for (const M of [C, J]) M.cara('azotea', [F(0, h, 0), F(0, h, fd), F(L, h, fd), F(L, h, 0)]); for (const M of [C, J]) { caja(M, mat, F, 0, L, h, h + ph, 0, .3, cw); caja(M, mat, F, 0, .3, h, h + ph, .3, fd, cw, 'f'); caja(M, mat, F, L - .3, L, h, h + ph, .3, fd, cw, 'f'); caja(M, mat, F, .3, L - .3, h, h + ph * .8, fd - .3, fd, cw, 'id'); } caja(C, 'cal', F, 0, L, h + ph, h + ph + .09, -.06, .36, moldu);
    if (r() < .25) { const k = Math.max(1, Math.round(L / 5)); for (let i = 0; i <= k; i++) pone('pinaculo', .25 + (L - .5) * i / k, h + ph + .09, .85, .9, .15); } const k = Math.max(1, (L / 4.5) | 0); for (let i = 0; i < k; i++) pone('gargola', L * (i + .5) / k, h + .12); }
  if (r() < .4) pone('chimenea', L * r(.25, .75), h, 1, r(.8, 1.1), fd * .7);
  if (fondo > 14) { // el patio: una tira de cuartos a un costado, otra al fondo y la tapia
    const an = Math.min(4.5, L * .38), hh = Math.min(h, 4.6), izq = r() < .5, a = izq ? 0 : L - an, q = fondo * .45; for (const M of [C, J]) { caja(M, mat, F, a, a + an, s, hh - .4, fd, q, cw, 'fat'); M.cara('azotea', [F(a, hh - .4, fd), F(a, hh - .4, q), F(a + an, hh - .4, q), F(a + an, hh - .4, fd)]); caja(M, mat, F, 0, L, s, hh, q, q + 5, cw, 't'); for (const [d, e] of izq ? [[q + 5, fondo]] : [[fd, q], [q + 5, fondo]]) if (e - d > .3) caja(M, 'tapia', F, 0, .24, s, 2.6, d, e, [.40, .29, .19], 'f'); if (extra.suelta) for (const [d, e] of izq ? [[fd, q], [q + 5, fondo]] : [[q + 5, fondo]]) if (e - d > .3) caja(M, 'tapia', F, L - .24, L, s, 2.6, d, e, [.40, .29, .19], 'f'); caja(M, 'tapia', F, .24, L, s, 2.4, fondo - .24, fondo, [.40, .29, .19], 'i'); }
    if (r() < .5) { tejado(C, F, 0, L, q, q + 5, hh, 1.4, cw); tejado(J, F, 0, L, q, q + 5, hh, 1.4, cw); } else for (const M of [C, J]) M.cara('azotea', [F(0, hh, q), F(0, hh, q + 5), F(L, hh, q + 5), F(L, hh, q)]);
    C.cara('vereda', [F(0, .04, fd), F(0, .04, q), F(L, .04, q), F(L, .04, fd)], [.30, .17, .11]); const G = (u, h_, v) => F(izq ? an - v : a + v, h_, u); G.g = Math.atan2(F(izq ? 1 : -1, 0, 0)[0] - F(0, 0, 0)[0], F(izq ? 1 : -1, 0, 0)[2] - F(0, 0, 0)[2]);
    for (let i = 0; fd + 1.6 + i * 2.6 < q - 1; i++) (PZ[i % 2 ? 'puerta' : 'reja'] ??= []).push([...G(fd + 1.6 + i * 2.6, i % 2 ? 0 : .95, -.28), G.g, 1, .8]);
    plantasDelPatio(F, L, fondo, fd, q, izq ? an : 0, izq ? L : L - an, izq, G, PZ);
  }
  plantasDelFrente(F, L, n, pu, b, pisos, PZ, extra);
}
// ---------- plantas ----------
// Tienen su propio azar: si se sacan o se cambian, las casas quedan igual. Los modelos estan en mundo/plantas/plantas.js
const siembra = (PZ, n, p, g, sx = 1, sy = sx, recto) => (PZ['pl_' + n] ??= []).push([...p, g, sx, sy, recto]) /* recto: para donde mira el balcon, si ahi entra un cajon (mundo/plantas/plantas.js) */, flor = r => 'clavel' + (r() * 2 | 0), trepa = r => r() < .55 ? 'jazmin' : 'madreselva';
function plantasDelFrente(F, L, n, pu, b, pisos, PZ, extra) {
  const o = F(0, 0, 0), r = dado(o[0] + 31.7, o[2] - 12.3), c0 = b * (pu + .5); if (b > 1.9 && r() < (extra.lejos ? .10 : .20)) { const rosa = r() < .35, y = extra.lejos ? .02 : .1; for (const s of r() < .5 ? [-1, 1] : [1]) if (c0 + s * 1.4 > .3 && c0 + s * 1.4 < L - .3) siembra(PZ, rosa ? 'rosal' : flor(r), F(c0 + s * 1.42, y, rosa ? -.36 : -.28), r(0, 6.28), rosa ? .95 : 1.2); }
  if (pisos > 1 && b > 1.7 && r() < .6) for (let i = 0; i < n; i++) { const k = r() * 3.4 | 0; for (let j = 0; j < k; j++) siembra(PZ, flor(r), F(b * (i + .5) + [-.72, .70, .06][j] + r(-.07, .07), 4.83, -.60), r(0, 6.28), r(.92, 1.12), undefined, j ? undefined : F.g); }
}
// el patio va de u = a a u = d, y de v = fd (la espalda de la casa) a v = q; atras de q + 5 esta el fondo
function plantasDelPatio(F, L, fondo, fd, q, a, d, izq, G, PZ) {
  const o = F(0, 0, 0), r = dado(o[0] - 17.1, o[2] + 23.9), w = d - a, l = q - fd, ref = r() < .5; let u0 = a, u1 = d;
  if (w > 4.8 && l > 4.4 && r() < .5) { const u = izq ? a + 2.5 : d - 2.5; siembra(PZ, 'parral', F(u, .04, fd + 2.1), F.g); izq ? u0 += 4.5 : u1 -= 4.5; }
  if (u1 - u0 > 2.8 && l > 3.4) { const k = r(3.0, 4.2) / 3.7; siembra(PZ, r() < .62 ? 'naranjo' : 'limonero', F((u0 + u1) / 2, .02, fd + Math.max(1.8, l * r(.45, .6))), r(0, 6.28), k * Math.min(.66, (u1 - u0) / 2 / 2.8 / k), k); }
  if (w > 3 && r() < .6) siembra(PZ, 'pared_' + trepa(r), F(ref ? a + 1.5 : d - 1.5, .04, fd + .01), F.g + Math.PI, 1, r(.95, 1.25)); // en la espalda de la casa, mirando al patio
  for (let i = 0; i < 3; i++) if (l > 2 && r() < .5) { const v = fd + .6 + i * 1.3; if (v < q - .4) siembra(PZ, r() < .3 ? 'rosal' : flor(r), G(v, .04, -.42), r(0, 6.28)); }
  if (fondo - q > 10.5 && L > 5 && r() < .55) siembra(PZ, r() < .6 ? 'naranjo' : 'limonero', F(L * r(.35, .65), 0, (q + 5 + fondo) / 2), r(0, 6.28), .66, 1);
}
export function rancho(F, L, fondo, r, C, J) { // barro y paja, sin ochavas ni molduras
  const col = r() < .5 ? [.40, .29, .19] : [.70, .64, .54], h = r(2.2, 2.7), n = r() < .5 ? 'tapia' : 'cal'; for (const M of [C, J]) { caja(M, n, F, 0, L, -1.6, h, 0, fondo, col, 't'); const m = fondo / 2, al = fondo * .42, b = h - .28; M.cara('quincha', [F(-.4, b, -.5), F(-.4, h + al, m), F(L + .4, h + al, m), F(L + .4, b, -.5)], [.42, .33, .18]); M.cara('quincha', [F(L + .4, b, fondo + .5), F(L + .4, h + al, m), F(-.4, h + al, m), F(-.4, b, fondo + .5)], [.42, .33, .18]); for (const u of [0, L]) M.cara(n, [F(u, h, 0), F(u, h + al, m), F(u, h, fondo)], col); M.cara('madera', [F(L * .5 - .45, 0, -.03), F(L * .5 - .45, 1.9, -.03), F(L * .5 + .45, 1.9, -.03), F(L * .5 + .45, 0, -.03)], [.09, .06, .035]); M.cara('madera', [F(L * .5 + 1, .9, -.03), F(L * .5 + 1, 1.6, -.03), F(L * .5 + 1.6, 1.6, -.03), F(L * .5 + 1.6, .9, -.03)], [.05, .035, .02]); }
}

// una iglesia: nave a dos aguas, frente con fronton, contrafuertes, una torre o ninguna, y cupula. La forma es supuesta
function torno(M, n, F, u, v, h, prof, seg, c) { const A = prof.map(([q, y]) => Array.from({ length: seg }, (_, i) => { const a = (i + .5) / seg * Math.PI * 2; return F(u + Math.cos(a) * q, h + y, v + Math.sin(a) * q); })); for (let k = 0; k < A.length - 1; k++) for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; M.cara(n, [A[k][i], A[k + 1][i], A[k + 1][j], A[k][j]], c); } }
export function iglesia(F, L, fondo, r, C, J, PZ, { torre = 1, cupula = true, alto = 13 } = {}) {
  const w = torre ? L - 4.6 : L, h = alto, AZUL = [.16, .26, .40], q = [[0, -1.6], [0, h], [w * .2, h + 1], [w / 2, h + 3.2], [w * .8, h + 1], [w, h], [w, -1.6]];
  for (const M of [C, J]) { M.cara('cal', q.map(([u, y]) => F(u, y, 0)), CAL); M.cara('cal', q.slice().reverse().map(([u, y]) => F(u, y, .9)), CAL); for (let i = 1; i < 6; i++) { const [a, b] = q[i], [c, d] = q[i + 1] || q[i]; M.cara('cal', [F(a, b, 0), F(a, b, .9), F(c, d, .9), F(c, d, 0)], CAL); } caja(M, 'cal', F, 0, w, -1.6, h - 1, .9, fondo, CAL, 'ft'); tejado2(M, F, 0, w, .9, fondo, h - 1, 2.6);
    M.cara('madera', [F(w / 2 - 1.4, 0, -.04), F(w / 2 - 1.4, 4.6, -.04), F(w / 2 + 1.4, 4.6, -.04), F(w / 2 + 1.4, 0, -.04)], [.075, .05, .03]); M.cara('madera', [F(w / 2 - .9, h * .62, -.04), F(w / 2 - .9, h * .62 + 2.2, -.04), F(w / 2 + .9, h * .62 + 2.2, -.04), F(w / 2 + .9, h * .62, -.04)], HUECO);
    if (torre) { const a = w, b = w + 4.6; caja(M, 'cal', F, a, b, -1.6, h + 4, -.3, 4.3, CAL); for (const [x, z] of [[a, -.3], [b - 1, -.3], [a, 3.3], [b - 1, 3.3]]) caja(M, 'cal', F, x, x + 1, h + 4, h + 8.6, z, z + 1, CAL, 't'); caja(M, 'cal', F, a - .2, b + .2, h + 8.6, h + 9, -.5, 4.5, CAL); torno(M, 'cal', F, (a + b) / 2, 2, h + 9, [[2.1, 0], [2, .8], [1.5, 1.8], [.7, 2.5], [.4, 2.9], [.4, 3.5], [.05, 5]], 10, AZUL); }
    if (cupula) { torno(M, 'cal', F, w / 2, fondo * .72, h - 1, [[w * .33, 0], [w * .33, 4.4], [w * .36, 4.5]], 16, CAL); torno(M, 'cal', F, w / 2, fondo * .72, h + 3.5, Array.from({ length: 8 }, (_, i) => [w * .35 * Math.cos(i / 7 * 1.45), w * .35 * Math.sin(i / 7 * 1.45)]), 16, AZUL); torno(M, 'cal', F, w / 2, fondo * .72, h + 3.4 + w * .35, [[.7, 0], [.6, 1.4], [.05, 2.8]], 8, CAL); } }
  for (const u of [.4, w * .3, w * .7, w - .4]) caja(C, 'cal', F, u - .4, u + .4, -1.6, h - .6, -.2, 0, CAL, 'a'); cornisa(C, F, 0, w, h, CAL); cornisa(C, F, 0, w, h * .55, CAL); PZ.portal_f?.push([...F(w / 2, 0, 0), F.g, 1.5, 1.45]);
  for (let v = 6; v < fondo - 2; v += 6) for (const [a, b] of [[-1, 0], [w, w + 1]]) if (!(torre && a === w && v < 5)) caja(C, 'cal', F, a, b, -1.6, h * .7, v, v + .9, CAL);
}
const tejado2 = (M, F, u0, u1, v0, v1, h, alto) => { const m = (u0 + u1) / 2; M.cara('teja', [F(u0 - .5, h - .15, v0), F(m, h + alto, v0), F(m, h + alto, v1 + .3), F(u0 - .5, h - .15, v1 + .3)]); M.cara('teja', [F(u1 + .5, h - .15, v1 + .3), F(m, h + alto, v1 + .3), F(m, h + alto, v0), F(u1 + .5, h - .15, v0)]); M.cara('cal', [F(u1, h, v1), F(m, h + alto, v1), F(u0, h, v1)], CAL); };
// ---------- los edificios con nombre ----------
// Las fuentes de cada uno, y que es supuesto, en docs/referencias/edificios.md
const PINO = [.30, .19, .10], PIEDRA = [.74, .69, .60];
function arcada(M, F, u0, u1, h, n, s, c, g = .5) { // galeria: pilares y arcos de medio punto. g: grueso
  const b = (u1 - u0) / n, m = b / 2 - .32, y = h - .45 - m, K = 6; for (let i = 0; i <= n; i++) { const u = u0 + b * i, a = Math.max(u0, u - .32), d = Math.min(u1, u + .32); caja(M, 'cal', F, a, d, s, y, 0, g, c, 't'); caja(M, 'cal', F, a - .06, d + .06, y - .16, y, -.06, g + .06, c); }
  for (let i = 0; i < n; i++) { const q = u0 + b * (i + .5), A = Array.from({ length: K + 1 }, (_, k) => [q - m * Math.cos(k / K * Math.PI), y + m * Math.sin(k / K * Math.PI)]); for (let k = 0; k < K; k++) { const [a, p] = A[k], [d, r] = A[k + 1]; M.cara('cal', [F(a, p, 0), F(a, h, 0), F(d, h, 0), F(d, r, 0)], c); M.cara('cal', [F(d, r, g), F(d, h, g), F(a, h, g), F(a, p, g)], c); M.cara('cal', [F(a, p, 0), F(d, r, 0), F(d, r, g), F(a, p, g)], c); } }
  for (let i = 0; i <= n; i++) { const u = u0 + b * i, a = Math.max(u0, u - .32), d = Math.min(u1, u + .32); M.cara('cal', [F(a, y, 0), F(a, h, 0), F(d, h, 0), F(d, y, 0)], c); M.cara('cal', [F(d, y, g), F(d, h, g), F(a, h, g), F(a, y, g)], c); }
}
function calado(M, F, u0, u1, h, c) { // pretil con ojos redondos
  const n = Math.max(1, Math.round((u1 - u0) / 1.5)), b = (u1 - u0) / n, K = 8, R = .3, t = .26, H = 1.15; for (let i = 0; i < n; i++) { const u = u0 + b * (i + .5), y = h + H / 2, B = k => { const a = (k + .5) / K * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), e = Math.min(b / 2 / Math.abs(x), H / 2 / Math.abs(z)); return [[u + R * x, y + R * z], [u + e * x, y + e * z]]; };
    const E = [[u + b / 2, h], [u + b / 2, h + H], [u - b / 2, h + H], [u - b / 2, h]]; for (let k = 0; k < K; k++) { const [p, q] = B(k), [r, s] = B(k + 1), co = E.find(([a, d]) => Math.sign(a - u) === Math.sign(q[0] + s[0] - 2 * u) && Math.sign(d - y) === Math.sign(q[1] + s[1] - 2 * y) && Math.abs(q[0] - s[0]) > .05 && Math.abs(q[1] - s[1]) > .05), L = [p, q, ...(co ? [co] : []), s, r];
      M.cara('cal', L.map(([a, d]) => F(a, d, 0)).reverse(), c); M.cara('cal', L.map(([a, d]) => F(a, d, t)), c); M.cara('cal', [F(...p, 0), F(...r, 0), F(...r, t), F(...p, t)], c); } }
  caja(M, 'cal', F, u0, u1, h + H, h + H + .12, -.07, t + .07, c);
}
function portada(M, F, u, PZ, { m = 1.2, k = 3.6, escudo = false, curvo = true, jarrones = 3 } = {}) { // pilastras o columnas, entablamento y fronton curvo partido
  const w = m + 1.15, T = k + .55; for (const s of [-1, 1]) { const q = u + s * (m + .62); caja(M, 'cal', F, q - .5, q + .5, -1.6, .75, -.62, 0, PIEDRA, 'a'); caja(M, 'cal', F, q - .34, q + .34, .75, T, -.2, 0, PIEDRA, 'at'); torno(M, 'cal', F, q, -.34, .75, [[.27, 0], [.27, .14], [.21, .2], [.215, 1.2], [.18, T - 1.1], [.25, T - .98], [.27, T - .75]], 10, PIEDRA); }
  caja(M, 'cal', F, u - w, u + w, T, T + .3, -.62, 0, PIEDRA, 'a'); caja(M, 'cal', F, u - w - .12, u + w + .12, T + .3, T + .48, -.76, 0, PIEDRA, 'a'); M.cara('cal', [F(u - w, T, -.62), F(u + w, T, -.62), F(u + w, T, 0), F(u - w, T, 0)], PIEDRA); const y = T + .48;
  if (curvo) for (const s of [-1, 1]) { const A = Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [u + s * (w - t * (w - .62)), y + 1.25 * Math.sin(t * 1.9) + .1]; }), g = .28; for (let i = 0; i < 7; i++) { let [a, b] = [A[i], A[i + 1]]; if (s < 0) [a, b] = [b, a]; [a, b] = [b, a]; const lo = p => Math.max(y, p[1] - g); M.cara('cal', [F(a[0], lo(a), -.5), F(a[0], a[1], -.5), F(b[0], b[1], -.5), F(b[0], lo(b), -.5)], PIEDRA); M.cara('cal', [F(a[0], a[1], -.5), F(a[0], a[1], 0), F(b[0], b[1], 0), F(b[0], b[1], -.5)], PIEDRA); M.cara('cal', [F(b[0], lo(b), -.5), F(b[0], lo(b), 0), F(a[0], lo(a), 0), F(a[0], lo(a), -.5)], PIEDRA); }
    const v = u + s * .62; caja(M, 'cal', F, Math.min(v, v - s * .3), Math.max(v, v - s * .3), y + .85, y + 1.35, -.5, 0, PIEDRA, 'a'); }
  if (escudo) { const E = [[-.5, 1.3], [.5, 1.3], [.5, .6], [.3, .25], [0, .05], [-.3, .25], [-.5, .6]].map(([a, b]) => [u + a, y + b + .1]); M.cara('cal', E.map(([a, b]) => F(a, b, -.24)), PIEDRA); E.forEach((p, i) => { const q = E[(i + 1) % 7]; M.cara('cal', [F(...p, 0), F(...q, 0), F(...q, -.24), F(...p, -.24)], PIEDRA); }); caja(M, 'cal', F, u - .34, u + .34, y + 1.42, y + 1.62, -.3, 0, PIEDRA, 'a'); }
  const jarro = (a, h) => PZ.pinaculo?.push([...F(a, h, -.3), F.g, 1.1, 1.1]); if (jarrones) { jarro(u - w + .3, y); jarro(u + w - .3, y); if (jarrones > 2) jarro(u, y + (escudo ? 1.62 : .1)); }
}
const portada2 = (M, F, u, h, PZ) => { // remate sobre la cornisa, encima del balcon del medio
  const P = [[-2.3, 0], [-2.3, 1], [-1.7, 1.15], [-1.3, 1.6], [-1.1, 2.1], [-.5, 2.5], [0, 2.6], [.5, 2.5], [1.1, 2.1], [1.3, 1.6], [1.7, 1.15], [2.3, 1], [2.3, 0]].map(([a, b]) => [u + a, h + b]); M.cara('cal', P.map(([a, b]) => F(a, b, -.1)), PIEDRA); M.cara('cal', P.slice().reverse().map(([a, b]) => F(a, b, .35)), PIEDRA); for (let i = 0; i < P.length - 1; i++) M.cara('cal', [F(...P[i], -.1), F(...P[i], .35), F(...P[i + 1], .35), F(...P[i + 1], -.1)], PIEDRA);
  const E = [[-.5, 1.3], [.5, 1.3], [.5, .6], [.3, .25], [0, .05], [-.3, .25], [-.5, .6]].map(([a, b]) => [u + a, h + b + .55]); M.cara('cal', E.map(([a, b]) => F(a, b, -.26)), [.5, .46, .4]); E.forEach((p, i) => { const q = E[(i + 1) % 7]; M.cara('cal', [F(...p, 0), F(...q, 0), F(...q, -.26), F(...p, -.26)], PIEDRA); }); for (const [a, b] of [[-2.05, 1.1], [0, 2.6], [2.05, 1.1]]) PZ.pinaculo?.push([...F(u + a, h + b, .12), F.g, 1, 1]);
};
// cuatro alas alrededor de un patio, con galeria de arcos. lados: que caras de afuera tienen ventanas (f frente, i d costados, a fondo)
function grande(F, L, fondo, r, C, J, PZ, { pisos = 1, h1 = 5.2, teja = true, d = 7, lados = 'f', galeria = 0, puerta = {}, pretil = false, col = CAL, balcones = false, rio = false } = {}) {
  const h = h1 + (pisos - 1) * 4.5, s = -4.6, O = (u, v, ox, oz) => { const o = F(u, 0, v); return marco(o[0], o[2], ox, oz, o[1]); }, ox = Math.round(Math.sin(F.g)), oz = Math.round(Math.cos(F.g)), pone = (n, G, u, y, sx = 1, sy = 1, v = 0) => (PZ[n] ??= []).push([...G(u, y, v), G.g, sx, sy]);
  const afuera = { f: [F, L], d: [O(L, 0, -oz, ox), fondo], a: [O(L, fondo, -ox, -oz), L], i: [O(0, fondo, oz, -ox), fondo] }, dentro = [[O(L - d, d, -ox, -oz), L - 2 * d], [O(d, fondo - d, ox, oz), L - 2 * d], [O(d, d, -oz, ox), fondo - 2 * d], [O(L - d, fondo - d, oz, -ox), fondo - 2 * d]], pu = puerta.m || 1.2, pk = puerta.k || 3.6;
  for (const k in afuera) { const [G, l] = afuera[k], V = [], n = Math.max(1, Math.round(l / 4)), b = l / n, ce = k === 'f';
    if (lados.includes(k)) { for (let i = 0; i < n; i++) { const u = b * (i + .5); if (ce && Math.abs(u - l / 2) < pu + 1.9) continue; V.push([u, .575, .95, 2.95]); pone('reja', G, u, .95); if (pisos > 1) { V.push([u, .55, 5.6, 8.1]); if (balcones) pone('balcon', G, u, 5.6); else pone('reja', G, u, 5.6, .95, 1.2); } } }
    if (ce) { V.push([l / 2, pu, .02, pk, HOJA.puerta]); if (pisos > 1) { V.push([l / 2, .7, 5.9, 8.4]); if (balcones) pone('balcon', G, l / 2, 5.9, 1.25, 1); } pone('puerta', G, l / 2, 0, pu / .75, pk / 2.9); }
    frente(C, G, 0, l, h, V, 'cal', col, s); J.cara('cal', [G(0, s, 0), G(0, h, 0), G(l, h, 0), G(l, s, 0)], col); for (const [u, m, a, c, t] of V) J.cara('madera', [G(u - m, a, -.12), G(u - m, c, -.12), G(u + m, c, -.12), G(u + m, a, -.12)], t || HOJA.reja);
    if (lados.includes(k)) { cornisa(C, G, 0, l, h, CAL); caja(J, 'cal', G, 0, l, h - .3, h, -.2, 0, CAL, 'a'); caja(C, 'cal', G, 0, ce ? l / 2 - pu - 1.2 : l, s, .7, -.07, 0, GRIS, 'a'); if (ce) caja(C, 'cal', G, l / 2 + pu + 1.2, l, s, .7, -.07, 0, GRIS, 'a'); if (pisos > 1) caja(C, 'cal', G, 0, l, h1 - .1, h1 + .08, -.09, 0, CAL, 'a'); if (!(k === 'd' && rio)) for (const M of [C, J]) { caja(M, 'vereda', G, 0, l, s, .1, -.87, 0, [.30, .17, .11], 'a'); caja(M, 'losa', G, 0, l, s, .12, -1, -.87, [.36, .33, .29], 'a'); } }
    if (!teja) { if (pretil && lados.includes(k)) { calado(C, G, 0, l, h, CAL); for (let i = 0, q = Math.round(l / 4.5); i <= q; i++) pone('pinaculo', G, .2 + (l - .4) * i / q, h + 1.27, 1, 1, .13); } else caja(C, 'cal', G, 0, l, h, h + .9, 0, .3, col); caja(J, 'cal', G, 0, l, h, h + 1.1, 0, .3, col); } }
  if (puerta.arriba) for (const q of [-1.35, 1.35]) caja(C, 'cal', F, L / 2 + q - .22, L / 2 + q + .22, 4.65, h - .4, -.16, 0, PIEDRA, 'a'); if (puerta.arriba) portada2(C, F, L / 2, h, PZ);
  portada(C, F, L / 2, PZ, { m: pu, k: pk, ...puerta }); caja(J, 'cal', F, L / 2 - pu - 1.1, L / 2 + pu + 1.1, pk, pk + 1.1, -.6, 0, PIEDRA, 'a');
  for (const [G, l] of dentro) { const n = Math.max(1, Math.round(l / 3.6)), V = []; for (let i = 0; i < n; i++) { const u = l * (i + .5) / n; V.push([u, .55, i % 2 ? .95 : .05, 2.9]); if (pisos > 1) V.push([u, .5, 5.6, 7.8]); } frente(C, G, 0, l, h, V, 'cal', col, -1.6); J.cara('cal', [G(0, -1.6, 0), G(0, h, 0), G(l, h, 0), G(l, -1.6, 0)], col); if (!teja) for (const M of [C, J]) caja(M, 'cal', G, 0, l, h, h + .7, 0, .25, col); 
    if (galeria) { arcada(C, O2(G, -galeria), galeria, l - galeria, 4, Math.max(2, Math.round((l - 2 * galeria) / 3.2)), -1.6, col); J.cara('cal', [G(galeria, 3.2, -galeria), G(galeria, 4, -galeria), G(l - galeria, 4, -galeria), G(l - galeria, 3.2, -galeria)], col); for (const M of [C, J]) M.cara('teja', [G(galeria - .3, 3.95, -galeria - .3), G(0, 4.75, 0), G(l, 4.75, 0), G(l - galeria + .3, 3.95, -galeria - .3)]); } }
  for (const M of [C, J]) { M.cara('vereda', [F(d, .05, d), F(d, .05, fondo - d), F(L - d, .05, fondo - d), F(L - d, .05, d)], [.30, .17, .11]);
    if (teja) { tejado(M, F, 0, L, 0, d, h, 2.1, col, .5); tejado(M, F, 0, L, fondo - d, fondo, h, 2.1, col, .5); for (const [G, l] of [afuera.i, afuera.d]) tejado(M, G, d * .45, l - d * .45, 0, d, h, 2.05, col, .5); }
    else for (const [a, b, c, e] of [[0, L, 0, d], [0, L, fondo - d, fondo], [0, d, d, fondo - d], [L - d, L, d, fondo - d]]) M.cara('azotea', [F(a, h, c), F(a, h, e), F(b, h, e), F(b, h, c)]); }
  if (rio) { // galeria de arcos hacia el rio, sobre un zocalo alto
    const [G, l] = afuera.d, w = 3.4, n = Math.round(l / 4); arcada(C, O2(G, -w), 0, l, 4.2, n, .1, col); for (const M of [C, J]) { caja(M, 'cal', G, 0, l, s, .1, -w, 0, GRIS, 'a'); M.cara('teja', [G(-.2, 4.1, -w - .4), G(-.2, 5, 0), G(l + .2, 5, 0), G(l + .2, 4.1, -w - .4)]); } J.cara('cal', [G(0, 3.2, -w), G(0, 4.2, -w), G(l, 4.2, -w), G(l, 3.2, -w)], col); }
  (PZ.aljibe ??= []).push([...F(L / 2, .05, fondo / 2), F.g, 1.15, 1.1]);
}
const O2 = (G, v0) => { const f = (u, h, v) => G(u, h, v + v0); f.g = G.g; return f; };
function coliseo(F, L, fondo, r, C, J, PZ) { // el teatro de 1804: un galpon de ladrillo sin revocar, con un porton de pino
  const h = 7.2, al = 3.6, co = [.42, .19, .12], m = L / 2, V = [[m, 1.5, .02, 3.7], [m - 5.4, .5, .05, 2.3], [m + 5.4, .5, .05, 2.3], [m - 4.4, .42, 4.9, 5.7], [m + 4.4, .42, 4.9, 5.7]]; frente(C, F, 0, L, h, V, 'ladrillo', co, -1.6);
  for (const M of [C, J]) { caja(M, 'ladrillo', F, 0, L, -1.6, h, M === C ? .36 : 0, fondo, co, M === C ? 'ft' : 't'); for (const [v, k] of [[0, 1], [fondo, 0]]) { const q = [F(0, h, v), F(m, h + al, v), F(L, h, v)]; M.cara('ladrillo', k ? q : q.reverse(), co); } const y = h - .22; M.cara('teja', [F(-.5, y, -.35), F(-.5, y, fondo + .35), F(m, h + al + .06, fondo + .35), F(m, h + al + .06, -.35)]); M.cara('teja', [F(m, h + al + .06, -.35), F(m, h + al + .06, fondo + .35), F(L + .5, y, fondo + .35), F(L + .5, y, -.35)]); }
  caja(C, 'ladrillo', F, 0, L, -1.6, h, 0, .37, co, 'fat');
  for (const [u, w, a, b] of V) { const n = Math.max(2, Math.round(w * 2 / .24)); if (b < 4) for (let i = 0; i < n; i++) caja(C, 'madera', F, u - w + 2 * w * i / n + .008, u - w + 2 * w * (i + 1) / n - .008, a, b, .16 + (i % 2) * .012, .2, PINO, 'a'); J.cara('madera', [F(u - w, a, -.12), F(u - w, b, -.12), F(u + w, b, -.12), F(u + w, a, -.12)], b < 4 ? PINO : HUECO); }
  for (const y of [.7, 1.9, 3.1]) caja(C, 'madera', F, m - 1.45, m + 1.45, y, y + .2, .1, .17, PINO, 'a'); caja(C, 'madera', F, m - 1.8, m + 1.8, 3.7, 3.98, -.04, .3, [.16, .10, .06], 'a'); for (const u of [m - 2.4, m + 2.4]) (PZ.poste ??= []).push([...F(u, 0, -1.3), F.g, 1, 1]);
  for (let v = 5; v < fondo - 2; v += 5.5) for (const [a, b] of [[-.5, 0], [L, L + .5]]) caja(C, 'ladrillo', F, a, b, -1.6, h - 1.2, v, v + .7, co);
}
const COMO = { colegio: { hacia: 'E', pisos: 2, galeria: 3, lados: 'f', puerta: { curvo: false, jarrones: 2 } }, rancheria: { galeria: 2.6, h1: 4.4, d: 6, lados: 'fid', puerta: { curvo: false, jarrones: 0, k: 3.1 } }, comedias: { hacia: 'E' }, consulado: { hacia: 'O', pisos: 2, teja: false, balcones: true, galeria: 2.6, lados: 'f', puerta: { curvo: false, jarrones: 2, arriba: true } }, aduana: { hacia: 'N', h1: 5.6, d: 8, galeria: 3, lados: 'fid', rio: true, puerta: { m: 1.5, k: 4.1 } },
  virreina: { hacia: 'E', teja: false, pretil: true, h1: 5.8, d: 6.5, lados: 'fid', galeria: 0, puerta: { escudo: true } }, 'hospital-mujeres': { galeria: 2.6, d: 6, puerta: { curvo: false, jarrones: 0, k: 3.2 } }, imprenta: { casa: 1, pisos: 1 } };

// arma todo lo que cae en el casco. suelo(x, z) da la altura. Devuelve bloques de 131 m: { x, z, cerca, lejos } y las piezas repetidas
// saltea(x, z): donde cruza un zanjon no se construye
export function armar(mapa, suelo, saltea = () => false) {
  const enManzana = (x, z) => mapa.manzanas.find(m => m.length === 4 && x > m[0][0] && x < m[2][0] && z > m[0][1] && z < m[2][1]);
  const B = new Map(), PZ = {}, bloque = (x, z, y) => { const i = Math.floor(x / 131), j = Math.floor(z / 131), k = i + ',' + j; if (!B.has(k)) B.set(k, { x: (i + .5) * 131, z: (j + .5) * 131, cerca: new Malla(), lejos: new Malla() }); const b = B.get(k); b.cerca.y = b.lejos.y = y; return b; };
  const esquina = c => { if (c.fr !== 'O' && c.fr !== 'E') return ''; const m = enManzana(...c.p); if (!m) return ''; return c.p[0] - c.m[0] / 2 - m[0][0] < 1.2 ? (c.fr === 'O' ? 'i' : 'd') : m[2][0] - c.p[0] - c.m[0] / 2 < 1.2 ? (c.fr === 'O' ? 'd' : 'i') : ''; };
  const vecino = ([x, , z]) => mapa.casas.some(c => Math.abs(c.p[0] - x) < c.m[0] / 2 && Math.abs(c.p[1] - z) < c.m[1] / 2);
  const mio = ([x, z]) => Math.abs(x) < CASCO.x && z > CASCO.z && !aparte(x, z); let casas = 0;
  for (const c of mapa.casas) { const [x, z] = c.p; if (!mio(c.p) || saltea(x, z) || (c.t === 'rancho' && (Math.abs(x) > 480 || z < -545))) continue; // los ranchos sueltos de mas afuera los pone mundo/oeste/
    const fr = c.fr || 'O', [ox, oz] = HACIA[fr], ns = ox !== 0, L = (ns ? c.m[1] : c.m[0]) + (c.fr ? .6 : 0), fondo = ns ? c.m[0] : c.m[1], fx = x + ox * fondo / 2, fz = z + oz * fondo / 2, y = suelo(fx + ox * 1.2, fz + oz * 1.2), b = bloque(x, z, y), F = marco(fx - (-oz) * L / 2, fz - ox * L / 2, ox, oz, y), r = dado(x, z); casas++;
    const baja = Math.max(0, y - Math.min(suelo(x - c.m[0] / 2, z - c.m[1] / 2), suelo(x + c.m[0] / 2, z - c.m[1] / 2), suelo(x - c.m[0] / 2, z + c.m[1] / 2), suelo(x + c.m[0] / 2, z + c.m[1] / 2)));
    if (c.t === 'rancho') rancho(F, L, fondo, r, b.cerca, b.lejos); else casa(c, F, L, fondo, r, b.cerca, b.lejos, PZ, { lejos: Math.hypot(x, z) > 620 || !c.fr, baja, mira: [ox, oz], flanco: esquina(c), suelta: fondo > 14 && !vecino(F(L + .8, 0, fondo * .6)) }); }
  for (const l of mapa.lugares) { const [x, z] = l.p; if (!mio(l.p) || !l.m || !(l.t === 'iglesia' || COMO[l.id])) continue; // da a la calle que tiene mas cerca
    const m = enManzana(x, z) || [[-1e4, z - l.m[1] / 2], 0, [1e4, 1e4]], lados = [['S', x - l.m[0] / 2 - m[0][0]], ['N', m[2][0] - x - l.m[0] / 2], ['O', z - l.m[1] / 2 - m[0][1]], ['E', m[2][1] - z - l.m[1] / 2]].filter(([f]) => l.t !== 'iglesia' || ('NS'.includes(f) === l.m[0] > l.m[1])).sort((a, b) => a[1] - b[1]), como = COMO[l.id]; if (como?.hacia) lados[0] = [como.hacia, 0];
    const [ox, oz] = HACIA[lados[0][0]], ns = ox !== 0, L = ns ? l.m[1] : l.m[0], fondo = ns ? l.m[0] : l.m[1], fx = x + ox * fondo / 2, fz = z + oz * fondo / 2, F = marco(fx + oz * L / 2, fz - ox * L / 2, ox, oz, suelo(fx + ox, fz + oz)), b = bloque(x, z, suelo(fx + ox, fz + oz)), r = dado(x, z);
    l.t === 'iglesia' ? iglesia(F, L, fondo, r, b.cerca, b.lejos, PZ, { torre: l.id === 'capuchinas' ? 0 : 1, cupula: l.id !== 'capuchinas' }) : l.id === 'comedias' ? coliseo(F, L, fondo, r, b.cerca, b.lejos, PZ) : como.casa ? casa(l, F, L, fondo, r, b.cerca, b.lejos, PZ, { baja: 1, ...como }) : grande(F, L, fondo, r, b.cerca, b.lejos, PZ, como); }
  for (const q of mapa.pozos) if (mio(q.p) && !saltea(...q.p)) (PZ.aljibe ??= []).push([q.p[0], suelo(...q.p), q.p[1], dado(...q.p)() * 6.28, q.t === 'aljibe' ? 1 : .85, 1]);
  // donde la manzana no tiene casa, una tapia: el frente queda cerrado
  for (const m of mapa.manzanas) { const X = m.map(p => p[0]), Z = m.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); if (!mio([(x0 + x1) / 2, (z0 + z1) / 2]) || m.length !== 4) continue;
    for (const [fr, a, b, fijo] of [['O', x0, x1, z0], ['E', x0, x1, z1], ['N', z0, z1, x1], ['S', z0, z1, x0]]) { const ns = fr === 'N' || fr === 'S', [ox, oz] = HACIA[fr], T = [];
      for (const c of [...mapa.casas.filter(c => c.p[0] > x0 && c.p[0] < x1 && c.p[1] > z0 && c.p[1] < z1), ...mapa.lugares.filter(l => l.m && l.p[0] > x0 && l.p[0] < x1 && l.p[1] > z0 && l.p[1] < z1)]) { const cara = ns ? c.p[0] + ox * c.m[0] / 2 : c.p[1] + oz * c.m[1] / 2; if (Math.abs(cara - fijo) < 6) { const k = ns ? 1 : 0; T.push([c.p[k] - c.m[k] / 2 - .4, c.p[k] + c.m[k] / 2 + .4]); } }
      T.sort((p, q) => p[0] - q[0]); let u = a; for (const [p, q] of [...T, [b, b]]) { for (let w = u; p - w > .12;) { const l = Math.min(p - w, 16), k = w + l / 2, x = ns ? fijo : k, z = ns ? k : fijo; if (saltea(x, z)) { w += l; continue; } const F = marco(x + oz * l / 2, z - ox * l / 2, ox, oz, suelo(x, z)), bl = bloque(x - ox * 3, z - oz * 3, suelo(x, z)); for (const M of [bl.cerca, bl.lejos]) { if (p - u < 2.6) { caja(M, 'cal', F, 0, l, -1.6, 3.6, .02, .5, CAL); continue; } caja(M, 'tapia', F, 0, l, -1.6, 2.5, 0, .45, [.40, .29, .19]); caja(M, 'teja', F, 0, l, 2.5, 2.58, -.1, .55); } if (p - u >= 2.6 && l > 4.2) { const r = dado(x + 7.7, z - 3.1); if (r() < .42) siembra(PZ, 'tapia_' + trepa(r), F(r(2, l - 2), 0, 0), F.g, r(.85, 1.15), 1); } w += l; } u = Math.max(u, q); } } }
  // el fondo de las manzanas: frutales y algun paraiso, donde no hay casa. [x, z, alto, clase]
  const arboles = []; for (const m of mapa.manzanas) { const [x0, z0] = m[0], [x1, z1] = m[2]; if (Math.max(Math.abs(x0), Math.abs(x1)) > 480 || z0 < -545 || CONVENTOS.some(q => en(q, (x0 + x1) / 2, (z0 + z1) / 2))) continue; const r = dado(x0, z0 + 5); for (let i = 0; i < 26; i++) { const x = r(x0 + 24, x1 - 24), z = r(z0 + 24, z1 - 24); if (mapa.casas.some(c => Math.abs(c.p[0] - x) < c.m[0] / 2 + 1.5 && Math.abs(c.p[1] - z) < c.m[1] / 2 + 1.5) || mapa.lugares.some(c => c.m && Math.abs(c.p[0] - x) < c.m[0] / 2 + 2 && Math.abs(c.p[1] - z) < c.m[1] / 2 + 2)) continue; arboles.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, r(3, 6), r() < .3 ? 1 : 0]); if (arboles.length % 9 === 8) break; } }
  return { bloques: [...B.values()], PZ, casas, arboles };
}
