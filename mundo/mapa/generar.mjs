// Lee mapa.js (lo que se edita a mano) y calco.json (manzanas y casas calcadas del plano), inventa el resto con una semilla fija
// y escribe mapa.json (datos para el juego), mapa.svg y ver.html (visor con zoom).   node mundo/mapa/generar.mjs
import fs from 'node:fs'; // las posiciones ya vienen con el camino acortado: ver acortar.mjs
import { mapaCorto, pasa, TRAMOS } from './acortar.mjs';
const aca = f => new URL(f, import.meta.url), { m: M, calco } = mapaCorto(JSON.parse(fs.readFileSync(aca('calco.json')))), { MARCO } = M;
let sem = 1806; const az = (a = 0, b = 1) => { sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ sem >>> 15, 1 | sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a); };
const elige = l => { let s = 0; for (const [, p] of l) s += p; let r = az(0, s); for (const [v, p] of l) if ((r -= p) <= 0) return v; return l[0][0]; };

// ---------- cuentas ----------
const dSeg = (x, z, a, b) => { const ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); };
const dLinea = (x, z, l) => { let d = 1e9; for (let i = 1; i < l.length; i++) d = Math.min(d, dSeg(x, z, l[i - 1], l[i])); return d; };
const dentro = (x, z, p) => { let s = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) s = !s; return s; };
const curva = (l, n = 6) => { const r = []; for (let i = 0; i < l.length - 1; i++) { const a = l[i - 1] || l[i], b = l[i], c = l[i + 1], d = l[i + 2] || c; for (let k = 0; k < n; k++) { const t = k / n, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); r.push([f(0), f(1)]); } } r.push(l.at(-1)); return r; };
const vuelta = (l, amp, paso, n = 8) => { const r = [], s = curva(l, n); let acc = 0; for (let i = 0; i < s.length; i++) { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) acc += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); const k = i && i < s.length - 1 ? amp * (Math.sin(acc / paso) + .6 * Math.sin(acc / paso * 2.3 + 1)) : 0; r.push([s[i][0] - (b[1] - a[1]) / L * k, s[i][1] + (b[0] - a[0]) / L * k]); } return r; };
const en = (l, z) => { for (let i = 1; i < l.length; i++) if ((l[i - 1][1] - z) * (l[i][1] - z) <= 0) return l[i - 1][0] + (l[i][0] - l[i - 1][0]) * (z - l[i - 1][1]) / (l[i][1] - l[i - 1][1] || 1); return l.at(-1)[0]; };
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], centro = p => [p.reduce((s, a) => s + a[0], 0) / p.length, p.reduce((s, a) => s + a[1], 0) / p.length];
const girado = (x, z, w, d, g = 0) => { const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180); return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => [x + (a * c - b * s) / 2, z + (a * s + b * c) / 2]); };

// ---------- terreno ----------
const COSTA = curva(M.COSTA, 5), BARR = curva(M.BARRANCA, 5), RIACH = vuelta(M.RIACHUELO, 38, 150, 22);
const ARR = M.ARROYOS.map(a => ({ ...a, p: a.fijo ? curva(a.p, 4) : a.ancho > 7 ? vuelta(a.p, 28, 75) : vuelta(a.p, 9, 45) })), CAM = M.CAMINOS.map(c => ({ ...c, p: curva(c.p, c.id === 'tunas' || c.id === 'bajo-norte' ? 4 : 5) }));
const SENDAS = M.SENDAS.map(l => curva(l, 4));
const FIRME = [...BARR, [MARCO.x1 + 900, BARR.at(-1)[1] - 1500], [MARCO.x1 + 900, MARCO.z0 - 900], [BARR[0][0], MARCO.z0 - 900]]; // tierra alta: al oeste de la barranca
const real = CAM.find(c => c.id === 'real-oeste').p, larga = CAM.find(c => c.id === 'larga-barracas').p;
const ABI = M.ABIERTOS, LUG = M.LUGARES, PLAZAF = ABI.find(a => a.id === 'plaza-flores');
const enAbierto = (x, z, m = 0) => ABI.some(a => m ? (dentro(x, z, a.p) || dLinea(x, z, [...a.p, a.p[0]]) < m) : dentro(x, z, a.p));
const chocaLugar = (x, z, r) => LUG.some(l => !l.tarde && Math.abs(x - l.p[0]) < Math.max(l.m[0], l.g ? l.m[1] : 0) / 2 + r && Math.abs(z - l.p[1]) < Math.max(l.m[1], l.g ? l.m[0] : 0) / 2 + r);
const enAtrio = (x, z, w, d) => ABI.some(a => a.t === 'atrio' && x + w / 2 > a.p[0][0] && x - w / 2 < a.p[2][0] && z + d / 2 > a.p[0][1] && z - d / 2 < a.p[2][1]);
const muestras = p => { const c = centro(p), r = [c]; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; for (const t of [0, .25, .5, .75]) { const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; r.push(q, [(q[0] + c[0]) / 2, (q[1] + c[1]) / 2]); } }); return r; };
const libre = (p, { firme = true, camino = 2, agua = 8, calle = 0 } = {}) => !ARR.some(r => r.p.some(([x, z]) => dentro(x, z, p))) && !LUG.some(l => l.patio && (dentro(...l.p, p) || muestras(p).some(([x, z]) => Math.abs(x - l.p[0]) < l.m[0] / 2 + 1 && Math.abs(z - l.p[1]) < l.m[1] / 2 + 1))) && muestras(p).every(([x, z]) => (!firme || dentro(x, z, FIRME)) && !enAbierto(x, z) && CAM.every(c => dLinea(x, z, c.p) > (calle || c.ancho / 2 + camino)) && (calle || SENDAS.every(l => dLinea(x, z, l) > 5 + camino)) && ARR.every(a => dLinea(x, z, a.p) > a.ancho / 2 + agua) && dLinea(x, z, RIACH) > 90);

// ---------- lo que se junta ----------
const hileras = {}, parcelas = [], casas = [], pozos = [], arboles = [], huellas = [], cuadras = [], corrales = [];
const casa = (x, z, w, d, t, g = 0, f = 0) => { casas.push({ p: [Math.round(x * 10) / 10, Math.round(z * 10) / 10], m: [Math.round(w * 10) / 10, Math.round(d * 10) / 10], g: Math.round(g), t, ...(f ? { calcada: 1 } : {}) }); };
const pozo = (x, z, t) => pozos.push({ p: [Math.round(x), Math.round(z)], t }), arbol = (x, z, t) => arboles.push({ p: [Math.round(x), Math.round(z)], t });
const CULT_CERCA = [['huerta', 5], ['frutales', 3], ['durazneros', 2], ['alfalfa', 1.5], ['pasto', 1.5]], CULT_QUINTA = [['huerta', 2.5], ['frutales', 2], ['durazneros', 3.5], ['alfalfa', 2], ['trigo', 1.5], ['pasto', 2]], CULT_CHACRA = [['trigo', 5], ['rastrojo', 1.5], ['durazneros', 1.6], ['alfalfa', .8], ['pasto', 5]];
const parcela = (p, zona, cultivos) => { const q = { p: p.map(a => a.map(Math.round)), zona, cultivo: elige(cultivos), cerco: elige(zona === 'chacra' ? [['zanja', 4], ['tuna', 2], ['ninguno', 5]] : [['tuna', 5], ['pita', 3], ['membrillo', 2], ['tapia', zona === 'huerta' ? 3 : .3]]) }; parcelas.push(q); return q; };
const mete = (p, s) => { const c = centro(p); return p.map(([x, z]) => { const d = Math.hypot(x - c[0], z - c[1]); return [x + (c[0] - x) / d * s, z + (c[1] - z) / d * s]; }); };
const giroDe = p => Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) * 180 / Math.PI;
// una quinta: casa sobre una esquina, ranchos, pozo o aljibe, corral y árboles
function poblar(p, zona) {
  const c = centro(p), g = giroDe(p), k = Math.floor(az(0, 4)), f = zona === 'chacra' ? .72 : .66, e = [c[0] + (p[k][0] - c[0]) * f, c[1] + (p[k][1] - c[1]) * f], hacia = [(c[0] - e[0]), (c[1] - e[1])], L = Math.hypot(...hacia), h = hacia.map(v => v / L);
  const rica = az() < (zona === 'chacra' ? .35 : .55);
  if (rica) casa(e[0], e[1], az(9, 16), az(14, 26), 'casa', g); else casa(e[0], e[1], az(4.5, 6), az(7, 11), 'rancho', g);
  pozo(e[0] + h[0] * 22, e[1] + h[1] * 22, rica && az() < .4 ? 'aljibe' : 'pozo');
  for (let i = 0, n = Math.floor(az(0, zona === 'chacra' ? 3.6 : 2.6)); i < n; i++) casa(e[0] + h[0] * (30 + i * 16) + az(-14, 14), e[1] + h[1] * (30 + i * 16) + az(-14, 14), az(4, 5.5), az(6, 9), 'rancho', g + az(-12, 12));
  if (az() < (zona === 'chacra' ? .8 : .3)) corrales.push({ p: [Math.round(e[0] + h[0] * 62), Math.round(e[1] + h[1] * 62)], r: Math.round(az(9, 17)) });
  if (az() < .6) arbol(e[0] - h[0] * 14 + az(-6, 6), e[1] - h[1] * 14 + az(-6, 6), 'ombu');
  if (az() < .35) for (let i = 0; i < 5; i++) arbol(e[0] + h[1] * (16 + i * 9), e[1] - h[0] * (16 + i * 9), elige([['naranjo', 2], ['higuera', 2], ['sauce', 1]]));
}

// ---------- la ciudad: manzanas calcadas ----------
const { xs, zs } = calco, tipo = (i, j) => M.EDIFICADAS.some(([x, z]) => xs[i] === x && zs[j] === z) ? 'E' : calco.manzanas[j]?.[i] ?? 'o', usado = new Set();
for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
  let [x0, x1, z0, z1] = [xs[i] + 5.5, xs[i + 1] - 5.5, zs[j] + 5.5, zs[j + 1] - 5.5]; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (tipo(i, j) !== 'E' || cx < -2100 || z1 < -1200 || cx > 1400) continue;
  for (const a of ABI) { if (a.t === 'atrio') continue; const [p, , q] = a.p; if (p[0] < x0 + 3 && q[0] > x1 - 3 && q[1] > z0 && p[1] < z1) { if (p[1] < z0 + 3) z0 = q[1] + 2; else z1 = p[1] - 2; } } // la que tiene media manzana de plaza: las casas, en la otra mitad
  if (enAbierto((x0 + x1) / 2, (z0 + z1) / 2)) { usado.add(i + ',' + j); continue; }
  usado.add(i + ',' + j); const lejos = Math.hypot(cx, cz), lleno = Math.max(.72, 1.04 - lejos / 4200), p = rect(x0, x1, z0, z1); cuadras.push({ p, t: 'edificada' });
  for (let l = 0; l < 4; l++) { sem = Math.imul(i * 64 + calco.fila[j] * 4 + l + 1, 0x9E3779B1) | 0; // cada frente tiene su propio azar: mover un edificio no cambia las casas de otra cuadra. Casas pegadas por los cuatro frentes; adentro, patios y huerta
    const ns = l % 2 === 0, a0 = ns ? x0 : z0 + 30, a1 = ns ? x1 : z1 - 30; let u = a0;
    while (u < a1 - 4) { let w = Math.min(az(9, 18), a1 - u); if (a1 - u - w < 7) w = a1 - u; const esq = ns && (u - a0 < 41 || a1 - u - w < 41), d = Math.min(az(18, esq ? 29 : lejos < 700 ? 42 : 30), (z1 - z0) / 2 - 1), m = u + w / 2;
      const x = ns ? m : l === 1 ? x1 - d / 2 : x0 + d / 2, z = ns ? (l === 0 ? z0 + d / 2 : z1 - d / 2) : m;
      const agua = ARR.some(r => dLinea(x, z, r.p) < 16);
      if (az() < lleno && !agua && !chocaLugar(x, z, Math.min(w, d) / 2) && !enAtrio(x, z, ns ? w : d, ns ? d : w)) { casa(x, z, ns ? w - .6 : d, ns ? d : w - .6, 'casa'); casas.at(-1).fr = 'ONES'[l]; if (d > 24 && w > 9.6 && az() < (lejos < 800 ? .5 : .2)) { const f = l === 1 || l === 2 ? -1 : 1; pozo(x + (ns ? w * .1 : f * d * .06), z + (ns ? f * d * .06 : w * .1), lejos < 800 ? 'aljibe' : 'pozo'); }; }
      u += w; } }
}
// los frentes de la plaza, corridos hasta donde los tiene el juego, y los edificios que van en ellos
for (const f of M.FRENTES) {
  const q = cuadras.find(c => Math.abs(c.p[1][0] - f.de) < 1 && Math.abs(c.p[0][1] - f.manzana[0][1]) < 2); q.p = f.manzana;
  for (const c of casas) if (Math.abs(c.p[0] + c.m[0] / 2 - f.de) < 1 && c.p[1] > f.z[0] && c.p[1] < f.z[1]) { const d = f.a - (c.p[0] + c.m[0] / 2); c.m[0] = Math.round((c.m[0] + d) * 10) / 10; c.p[0] = Math.round((c.p[0] + d / 2) * 10) / 10; }
}
for (const l of LUG.filter(l => l.tarde)) { const [x0, x1, z0, z1] = [l.p[0] - l.m[0] / 2, l.p[0] + l.m[0] / 2, l.p[1] - l.m[1] / 2, l.p[1] + l.m[1] / 2];
  for (let i = casas.length - 1; i >= 0; i--) { const c = casas[i], a0 = c.p[0] - c.m[0] / 2, a1 = c.p[0] + c.m[0] / 2, b0 = c.p[1] - c.m[1] / 2, b1 = c.p[1] + c.m[1] / 2; if (a1 <= x0 || a0 >= x1 || b1 <= z0 || b0 >= z1) continue;
    casas.splice(i, 1); const queda = (p0, p1, q0, q1, fr) => { if (p1 - p0 > 4 && q1 - q0 > 4) { casa((p0 + p1) / 2, (q0 + q1) / 2, p1 - p0, q1 - q0, 'casa'); casas.at(-1).fr = fr; } };
    if (c.fr !== 'N') { queda(a0, x0 - .4, b0, b1, c.fr); queda(Math.max(a0, x0), a1, b0, z0 - .4, 'N'); } }
  for (let i = pozos.length - 1; i >= 0; i--) { const [x, z] = pozos[i].p; if (x > x0 - 3 && x < x1 + 3 && z > z0 - 3 && z < z1 + 3) pozos.splice(i, 1); } }
// ---------- casas sueltas, una por una, del plano: su lugar, su medida y su forma (las calca calcar_casas.py) ----------
// Una casa en L, en U o con patio son varias alas. La primera es la que da a la calle; las otras miran al patio. de: el centro de la primera. junta: por que punta se pega (1, -1, o 2 por las dos)
const RANCHITO = 105, enCuadra = (x, z) => cuadras.some(c => dentro(x, z, c.p)), RIO = [...COSTA, [MARCO.x1 + 900, 4000], [MARCO.x0 - 900, 4000]], FUERA = {};
{ const { callesEO: EO, callesNS: NS } = calco, LINEA = 5.8, puestas = [], MIRA = { N: [1, 0], S: [-1, 0], E: [0, 1], O: [0, -1] }, AL = { N: [0, -1], S: [0, 1], E: [1, 0], O: [-1, 0] }, quien = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? dx > 0 ? 'N' : 'S' : dz > 0 ? 'E' : 'O', OTRO = { N: 'S', S: 'N', E: 'O', O: 'E' };
  const celda = (v, l) => { for (let i = 0; i < l.length - 1; i++) if (v >= l[i] && v < l[i + 1]) return i; return -1; }, caja = A => [Math.min(...A.map(a => a[0] - a[2] / 2)), Math.max(...A.map(a => a[0] + a[2] / 2)), Math.min(...A.map(a => a[1] - a[3] / 2)), Math.max(...A.map(a => a[1] + a[3] / 2))];
  const L = calco.casas.map(([x, z, g, ...r]) => { const A = [[0, 0, r[0], r[1]]]; for (let k = 2; k < r.length; k += 4) A.push(r.slice(k, k + 4)); return { x, z, g, A, b: caja(A) }; }).sort((a, b) => (b.b[1] - b.b[0]) * (b.b[3] - b.b[2]) - (a.b[1] - a.b[0]) * (a.b[3] - a.b[2]));
  for (const [x, z, w, d, t] of [...M.JUEGO.bajo, ...M.CASILLAS]) casa(x, z, w, d, t, 0, 1);
  // los conventos y hospitales: cuatro alas alrededor de un patio con su aljibe. La primera da a la calle; las otras miran al patio
  for (const { p: [x, z], m: [W, D], patio: fr } of LUG) { if (!fr) continue; const f = 6.5, ns = fr === 'N' || fr === 'S', m = fr === 'N' || fr === 'E' ? 1 : -1, u = m * ((ns ? W : D) - f) / 2, v = ((ns ? D : W) - f) / 2, e = (ns ? W : D) - 2 * f, l = ns ? D : W, de = ns ? [x + u, z] : [x, z + u];
    (ns ? [[u, 0, f, l], [-u, 0, f, l], [0, -v, e, f], [0, v, e, f]] : [[0, u, l, f], [0, -u, l, f], [-v, 0, f, e], [v, 0, f, e]]).forEach(([a, b, w, d], k) => { casa(x + a, z + b, w, d, 'casa', 0, 1); Object.assign(casas.at(-1), { fr: k < 2 ? fr : ns ? k === 2 ? 'E' : 'O' : k === 2 ? 'N' : 'S', de: de.map(q => Math.round(q * 10) / 10), ...(k ? { junta: k === 1 ? 0 : 2 } : {}) }); }); pozo(x, z, 'aljibe'); }
  for (const q of L) {
    let { x, z, g, A, b } = q; const no = n => { FUERA[n] = (FUERA[n] || 0) + 1; }; if (x < -2080 && z > -700) { no('bañado'); continue; } if (Math.abs(x) < 490 && z > 100) { no('bajo de la Plaza'); continue; }
    // contra la calle: la casa que el plano dibuja sobre la vereda va justo en la linea, y ninguna la pasa
    const diag = dentro(x, z, M.DIAGONALES), cx = x + (b[0] + b[1]) / 2, cz = z + (b[2] + b[3]) / 2, i = celda(cx, xs), j = celda(cz, zs); let calle = '';
    if (!g && !diag && i >= 0 && j >= 0) { const corre = (a0, a1, l0, l1, h0, h1, n0, n1) => { const d0 = h0 ? l0 + LINEA - a0 : -1e9, d1 = a1 - (l1 - LINEA), m = -4; if (d0 > m && d0 >= (h1 ? d1 : -1e9)) { calle += n0; return d0; } if (h1 && d1 > m) { calle += n1; return -d1; } return 0; };
      x += corre(x + b[0], x + b[1], xs[i], xs[i + 1], EO[j][i] === '1', EO[j][i + 1] === '1', 'S', 'N'); z += corre(z + b[2], z + b[3], zs[j], zs[j + 1], NS[j][i] === '1', NS[j + 1][i] === '1', 'O', 'E'); }
    x += M.CORRIDAS.find(a => a[0] === q.x && a[1] === q.z)?.[2] || 0;
    const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180), P = (u, v) => [x + u * c - v * s, z + u * s + v * c], [b0, b1, b2, b3] = b, W = b1 - b0, D = b3 - b2, medio = P((b0 + b1) / 2, (b2 + b3) / 2), puntas = [[b0, b2], [b1, b2], [b1, b3], [b0, b3]].map(p => P(...p)), T = [medio, ...puntas], R = Math.min(W, D) / 2;
    const mal = T.some(p => enCuadra(...p)) ? 'manzana edificada' : chocaLugar(...medio, R + 2) ? 'lugar con nombre' : T.some(p => CAM.some(c => dLinea(...p, c.p) < c.ancho / 2 + 3)) ? 'camino' : T.some(p => SENDAS.some(l => dLinea(...p, l) < 6)) ? 'senda' : T.some(p => ARR.some(a => dLinea(...p, a.p) < a.ancho / 2 + 5)) ? 'arroyo' : T.some(p => ABI.some(a => (a.t === 'plaza' && !a.casas || a.t === 'atrio' || a.limpio) && dentro(...p, a.p))) ? 'plaza' : T.some(p => dLinea(...p, COSTA) < 50 || dentro(...p, RIO)) ? 'orilla' : T.some(p => dLinea(...p, BARR) < 9) ? 'barranca' : g && !diag && dentro(...medio, FIRME) && i >= 0 && j >= 0 && T.some(([u, v]) => EO[j][i] === '1' && u < xs[i] + LINEA || EO[j][i + 1] === '1' && u > xs[i + 1] - LINEA || NS[j][i] === '1' && v < zs[j] + LINEA || NS[j + 1][i] === '1' && v > zs[j + 1] - LINEA) ? 'calle' : puestas.some(([a, d, r]) => Math.hypot(a - medio[0], d - medio[1]) < r + Math.hypot(W, D) / 2 && pegan(puntas, a, d)) ? 'otra casa' : '';
    if (mal) { no(mal); continue; }
    // de que lado va el frente: a la calle; si no toca ninguna, lo decide mundo/oeste/campo.js, hacia la que tenga mas cerca
    let F = null; if (A.length === 1 && Math.min(W, D) > 16) { const f = 6.5, fr = calle[0] || 'E', ns = fr === 'N' || fr === 'S', m = fr === 'N' || fr === 'E' ? 1 : -1; F = [fr, fr, ns ? 'E' : 'N', ns ? 'O' : 'S']; // una caja muy honda no es un cuarto: es una casa con su patio
      const u = m * ((ns ? W : D) - f) / 2, v = ((ns ? D : W) - f) / 2, e = (ns ? W : D) - 2 * f, l = ns ? D : W; A = ns ? [[u, 0, f, l], [-u, 0, f, l], [0, -v, e, f], [0, v, e, f]] : [[0, u, l, f], [0, -u, l, f], [-v, 0, f, e], [v, 0, f, e]]; }
    else if (A.length > 1) { const [, , w0, d0] = A[0], largoX = w0 > d0, lado = largoX ? quien(0, A[1][1]) : quien(A[1][0], 0); F = [OTRO[lado], ...A.slice(1).map(a => largoX ? quien((b0 + b1) / 2 - a[0], 0) : quien(0, (b2 + b3) / 2 - a[1]))]; }
    const patio = A.length === 4, [px, pz] = P(A[0][0], A[0][1]), de = [Math.round(px * 10) / 10, Math.round(pz * 10) / 10], t = A.length === 1 && W * D < RANCHITO ? 'rancho' : 'casa';
    A.forEach((a, k) => { casa(...P(a[0], a[1]), a[2], a[3], t, g, 1); const q = casas.at(-1); if (A.length === 1) { if (t === 'casa' && calle) { q.fr = (W >= D ? /[EO]/ : /[NS]/).exec(calle)?.[0] || calle[0]; q.calle = 1; } return; }
      q.fr = F[k]; q.de = de; if (k) { const hacia = a2 => { const d = MIRA[quien(a2[0], a2[1])], e = AL[F[k]]; return d[0] * e[0] + d[1] * e[1]; }; q.junta = patio ? k === 1 ? 0 : 2 : hacia(A[0][2] > A[0][3] ? [0, A[0][1] - a[1]] : [A[0][0] - a[0], 0]); } });
    puestas.push([...medio, Math.hypot(W, D) / 2, puntas]); }
  function pegan(p, a, d) { const o = puestas.find(q => q[0] === a && q[1] === d)[3]; for (const q of [p, o]) for (let k = 0; k < 2; k++) { const e = [q[k + 1][0] - q[k][0], q[k + 1][1] - q[k][1]], l = Math.hypot(...e), v = s => s.map(r => (r[0] * e[0] + r[1] * e[1]) / l), A = v(p), B = v(o); if (Math.max(...A) < Math.min(...B) + .0 || Math.max(...B) < Math.min(...A)) return false; } return true; }
}
console.log('casas del plano', calco.casas.length, 'puestas', casas.filter(c => c.calcada && (!c.de || c.de + '' === c.p + '')).length, 'afuera', FUERA);
// manzanas cercadas con huerta, y quintas de una a seis manzanas al alejarse
const partir = (p, n, fn) => { if (n <= 0) return fn(p); const [a, b, c, d] = p, t = az(.38, .62), m = (u, v) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > Math.hypot(b[0] - c[0], b[1] - c[1])) { partir([a, m(a, b), m(d, c), d], n - 1, fn); partir([m(a, b), b, c, m(d, c)], n - 1, fn); } else { partir([a, b, m(b, c), m(a, d)], n - 1, fn); partir([m(a, d), m(b, c), c, d], n - 1, fn); } };
for (let j = zs.length - 2; j >= 0; j--) for (let i = 0; i < xs.length - 1; i++) {
  if (usado.has(i + ',' + j) || tipo(i, j) === 'o' && zs[j] > -1917) continue; const lejos = Math.max(0, -zs[j] - 900, xs[i] - 1200, -xs[i] - 1500); sem = Math.imul(i * 64 + calco.fila[j] * 4, 0x9E3779B1) | 0; // cada manzana tiene su propio azar: una casa de mas en una no cambia lo sembrado en las otras
  if (dentro((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2, M.DIAGONALES)) { usado.add(i + ',' + j); continue; }
  // una quinta ocupa todas las manzanas que el plano no separa con calles
  const { callesEO: EO, callesNS: NS } = calco, vale = (a, b) => { for (let u = 0; u < a; u++) for (let v = 0; v < b; v++) { if (i + u >= xs.length - 1 || j - v < 0 || usado.has(`${i + u},${j - v}`) || tipo(i + u, j - v) !== 'q') return false; if (u && EO[j - v][i + u] === '1' || v && NS[j - v + 1][i + u] === '1') return false; } return true; };
  let nx = 1, nz = 1; for (let k = 0; k < 4; k++) { if (nx < 4 && vale(nx + 1, nz)) nx++; if (nz < 4 && vale(nx, nz + 1)) nz++; }
  const hay = (l, n) => { for (let k = 0; k < n; k++) if (l(k) === '1') return 6; return .5; };
  const p = rect(xs[i] + hay(v => EO[j - v][i], nz), xs[i + nx] - hay(v => EO[j - v][i + nx], nz), zs[j - nz + 1] + hay(u => NS[j - nz + 1][i + u], nx), zs[j + 1] - hay(u => NS[j + 1][i + u], nx)), zona = lejos > 350 ? 'quinta' : 'huerta', ok = libre(p, { agua: 9, calle: 5.4 }) && muestras(p).every(([x, z]) => !dentro(x, z, M.DIAGONALES));
  if (!ok) { for (let u = 0; u < nx; u++) for (let v = 0; v < nz; v++) usado.add(`${i + u},${j - v}`); const trozo = (q, k) => { if (libre(q, { agua: 7, calle: 5.4 }) && muestras(q).every(([x, z]) => !dentro(x, z, M.DIAGONALES))) parcela(mete(q, 1.5), zona, CULT_CERCA); else if (k) partir(q, 1, r => trozo(r, k - 1)); }; partir(p, 1, q => trozo(q, 4)); continue; }
  for (let u = 0; u < nx; u++) for (let v = 0; v < nz; v++) usado.add(`${i + u},${j - v}`);
  partir(p, zona === 'huerta' ? Math.floor(az(1, 3.4)) : Math.floor(az(1, 2.6)) + (nx * nz > 2 ? 1 : 0), r => parcela(mete(r, 2), zona, zona === 'huerta' ? CULT_CERCA : CULT_QUINTA));
  // donde el plano no dibuja casas, no hay. Cada casa grande, y una de las chicas, con su pozo
  const suyas = casas.filter(c => c.calcada && (!c.de || c.de + '' === c.p + '') && dentro(...c.p, p)).sort((a, b) => b.m[0] * b.m[1] - a.m[0] * a.m[1]); let n = 0;
  for (const q of suyas) { if (q.t === 'rancho' && n || n > 3) break; const c = centro(p), dx = c[0] - q.p[0], dz = c[1] - q.p[1], l = Math.hypot(dx, dz) || 1, d = Math.max(...q.m) / 2 + 7; for (let k = 0; k < 6; k++) { const a = az(-.9, .9), e = d + az(0, 8), x = q.p[0] + (dx * Math.cos(a) - dz * Math.sin(a)) / l * e, z = q.p[1] + (dx * Math.sin(a) + dz * Math.cos(a)) / l * e; if (!dentro(x, z, p) || casas.some(o => Math.abs(o.p[0] - x) < o.m[0] / 2 + 3 && Math.abs(o.p[1] - z) < o.m[1] / 2 + 3)) continue; pozo(x, z, q.t === 'casa' && az() < .4 ? 'aljibe' : 'pozo'); if (q.t === 'casa' && az() < .3) arbol(x + az(-9, 9), z + az(-9, 9), elige([['ombu', 1], ['higuera', 2], ['naranjo', 2]])); n++; break; } }
}
// ---------- a lo largo del Camino Real: quintas hasta Almagro, después chacras largas y angostas ----------
sem = 1381165747; // desde aca el azar es otro, siempre el mismo: lo que cambie en la ciudad o en las quintas no mueve el resto del campo
const MALD = ARR.find(a => a.id === 'maldonado').p;
function franja(z1, z0, v0, v1, lado, zona, pedazos) { const X = (z, v) => en(real, z) + lado * v; const p = lado > 0 ? [[X(z0, v0), z0], [X(z0, v1), z0], [X(z1, v1), z1], [X(z1, v0), z1]] : [[X(z0, v1), z0], [X(z0, v0), z0], [X(z1, v0), z1], [X(z1, v1), z1]]; if (!libre(p, { agua: zona === 'quinta' ? 16 : 45 })) return 0; partir(p, pedazos, r => parcela(mete(r, 2), zona, zona === 'chacra' ? CULT_CHACRA : CULT_QUINTA)); return p; }
for (const lado of [1, -1]) {
  let z = -1992; for (; z > -2990;) { const an = az(170, 290); let v = 14; for (let k = 0; k < 9 && v < (z > -2700 ? 2300 : 1500); k++) { const l = az(170, 330) * (1 + v / 1800); if (az() > v / 3600) { const p = franja(z - 5, z - an + 5, v, v + l - 9, lado, 'quinta', v > 1100 ? 1 : Math.floor(az(1, 2.7))); if (p && az() < .72) poblar(p, 'quinta'); } v += l; } z -= an; }
  for (z -= 10; z > MARCO.z0 - 400;) { const an = az(210, 320); let v = 16, primera = true; while (v < 3000) { const l = az(260, 620) * (1 + v / 3000), p = az() > .1 + v / 5200 ? franja(z - 6, z - an + 6, v, v + l - 10, lado, 'chacra', Math.floor(az(0, 2.6))) : 0; if (p && (primera ? az() < .85 : az() < .3)) { poblar(p, 'chacra'); primera = false; } v += l; } z -= an; }
}
// lo que queda entre medio: potreros y quintas sueltas, cada vez más ralos
const cajaDe = p => [Math.min(...p.map(a => a[0])), Math.max(...p.map(a => a[0])), Math.min(...p.map(a => a[1])), Math.max(...p.map(a => a[1]))];
const pisa = p => { const b = cajaDe(p); return parcelas.some(q => { const d = cajaDe(q.p); return b[0] < d[1] && d[0] < b[1] && b[2] < d[3] && d[2] < b[3] && (muestras(p).some(m => dentro(m[0], m[1], q.p)) || muestras(q.p).some(m => dentro(m[0], m[1], p))); }); };
function relleno([ox, oz], ang, dx, dz, nx, nz, zona, prob) { const c = Math.cos(ang), s = Math.sin(ang); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const P = (a, b) => [ox + a * c - b * s, oz - (a * s + b * c)], a0 = i * dx, b0 = j * dz, p = [P(a0 + 4, b0 + dz - 4), P(a0 + dx - 4, b0 + dz - 4), P(a0 + dx - 4, b0 + 4), P(a0 + 4, b0 + 4)]; if (az() >= prob(...centro(p))) continue; if (!libre(p, { agua: 14 }) || pisa(p)) { continue; } { partir(p, Math.floor(az(0, 2.5)), r => parcela(mete(r, 2), zona, zona === 'chacra' ? CULT_CHACRA : CULT_QUINTA)); if (az() < .45) poblar(p, zona); } } }
for (const p of M.QUINTAS_DIAGONALES) { const q = mete(p, 7), una = r => parcela(r, 'quinta', CULT_QUINTA); if (q.length === 4) partir(q, Math.floor(az(1, 2.6)), r => una(mete(r, 1.5))); else una(q); if (!calco.casas.some(([x, z]) => dentro(x, z, p)) || az() < .3) poblar(q, 'quinta'); }
relleno([-3300, -250], -.14, 180, 210, 9, 14, 'quinta', (x, z) => .95 + z / 9000);
relleno([-3000, -2950], .05, 300, 330, 7, 6, 'chacra', () => .5);
relleno([480, -2007], .06, 190, 230, 15, 5, 'quinta', (x, z) => .95 - (-z - 1917) / 3200);
relleno([1100, -3000], .2, 330, 340, 7, 6, 'chacra', () => .5);
// Barracas: quintas a los dos lados de la calle Larga, sobre tierra baja
for (const lado of [1, -1]) for (let x = -2330; x > -5150;) { const an = az(110, 190); let v = 13; for (let k = 0; k < 4; k++) { const l = az(130, 230), z = en(larga.map(a => [a[1], a[0]]), x), z2 = en(larga.map(a => [a[1], a[0]]), x - an), p = lado > 0 ? [[x - an + 4, z2 + v], [x - 4, z + v], [x - 4, z + v + l - 8], [x - an + 4, z2 + v + l - 8]] : [[x - an + 4, z2 - v - l + 8], [x - 4, z - v - l + 8], [x - 4, z - v], [x - an + 4, z2 - v]]; if (az() < (x > -3700 ? 1 : .7) - k * .09 && libre(p, { firme: false }) && !pisa(p) && muestras(p).every(q => !dentro(q[0], q[1], FIRME) && dLinea(q[0], q[1], BARR) > 25 && dLinea(q[0], q[1], COSTA) > 300)) { partir(p, 1, r => parcela(mete(r, 2), 'quinta', CULT_QUINTA)); if (k === 0 || az() < .4) poblar(p, 'quinta'); } v += l; } x -= an; }
for (let i = 0; i < 13; i++) { const t = i / 13; casa(-5080 - i * 12 + az(-20, 20), -468 + (i % 2 ? 40 : -45) + az(-10, 10), az(9, 14), az(20, 38), 'barraca'); } // depósitos de cueros junto al Riachuelo
// norte: chacras perpendiculares al río, a los dos lados del Maldonado
{ const a = [.60, -.80], b = [-.80, -.60], o = [2660, -2420]; for (let u = 0; u < 5200;) { const an = az(280, 400); for (let v = 60; v < 7600;) { const l = az(330, 700), P = (s, t) => [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t], p = [P(u + 6, v), P(u + an - 6, v), P(u + an - 6, v + l - 10), P(u + 6, v + l - 10)], c = centro(p);
  const tapado = parcelas.some(q => { const k = centro(q.p); return Math.hypot(k[0] - c[0], k[1] - c[1]) < 900 && (muestras(p).some(m => dentro(m[0], m[1], q.p)) || q.p.some(m => dentro(m[0], m[1], p))); });
  if (!tapado && az() > .12 + v / 16000 && c[0] < MARCO.x1 + 100 && c[1] > MARCO.z0 - 400 && libre(p, { agua: 50 })) { partir(p, Math.floor(az(0, 2.5)), r => parcela(mete(r, 2), 'chacra', CULT_CHACRA)); if (v < 500 || az() < .28) poblar(p, 'chacra'); } v += l; } u += an; } }
for (const [p, cultivo, cerco] of M.JUEGO.quintas) { for (let i = parcelas.length - 1; i >= 0; i--) if (muestras(parcelas[i].p).some(m => dentro(...m, p)) || muestras(p).some(m => dentro(...m, parcelas[i].p))) parcelas.splice(i, 1); parcelas.push({ p, zona: 'quinta', cultivo, cerco }); }
{ const [[x0, z0], , [x1, z1]] = PLAZAF.p; huellas.push([[x0 + 2, z0 + 2], [x1 - 4, z0 + 2], [x1 - 4, z1 - 2], [x0 + 2, z1 - 2]]);  pozos.push({ p: [-575, -3815], t: 'pozo' }); } // la vuelta de la plaza
for (const [x, z, w, d, t] of M.JUEGO.flores) casa(x, z, w, d, t);
for (const [x, z] of M.RANCHOS_FLORES) { casa(x, z, 5, 9, 'rancho', az(-10, 10)); if (az() < .6) pozo(x + 14, z + 10, 'pozo'); }
// ranchos y pescadores del bajo, al sur del Fuerte
for (let i = 0; i < 26; i++) { const x = az(-840, -130); casa(x, en(BARR.filter(a => a[0] < 300 && a[0] > -2000).map(a => [a[1], a[0]]), x) + az(24, 52), az(4, 5), az(6, 8), 'rancho', az(-8, 8)); }
// corrales de Miserere: palo a pique
for (const [x, z, r] of [[190, -2960, 34], [280, -2985, 28], [205, -3050, 30], [300, -3080, 38], [215, -3150, 26], [390, -3000, 24]]) corrales.push({ p: pasa([x, z]).map(Math.round), r });
for (const [x, z, r] of [[-1945, -735, 26], [-1950, -860, 22], [-2090, -8420, 20]]) corrales.push({ p: pasa([x, z]).map(Math.round), r });
// el bajo, del Retiro a los Recoletos: las quintas al pie de la barranca y los dos montes que dibuja el plano de 1814
for (const [p, cultivo, cerco] of M.QUINTAS_BAJO) parcelas.push({ p, zona: 'quinta', cultivo, cerco });
for (const [x, z, n, r] of M.MONTES) for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * Math.sqrt((i + .5) / n), p = [x + Math.cos(a) * d, z + Math.sin(a) * d]; if (!casas.some(c => Math.hypot(c.p[0] - p[0], c.p[1] - p[1]) < Math.max(...c.m) / 2 + 5) && SENDAS.every(l => dLinea(...p, l) > 6)) arbol(...p, ['sauce', 'tala', 'sauce', 'higuera'][i % 4]); }
// calles de árboles: lo que estaba sembrado en esas quintas se cambia por lo del plano, y después van las hileras. Donde hay una casa, una calle o agua, no va árbol
for (const [p, cultivo, cerco] of M.QUINTAS_ARBOLEDAS) { for (let i = parcelas.length - 1; i >= 0; i--) if (muestras(parcelas[i].p).some(m => dentro(...m, p)) || muestras(p).some(m => dentro(...m, parcelas[i].p))) parcelas.splice(i, 1); }
for (const [p, cultivo, cerco] of M.QUINTAS_ARBOLEDAS) parcelas.push({ p, zona: 'quinta', cultivo, cerco });
for (const [x0, x1, z0, z1] of M.CALLES_ARBOLEDAS) for (let i = parcelas.length - 1; i >= 0; i--) { const q = parcelas[i], [a0, a1, b0, b1] = cajaDe(q.p); if (a1 <= x0 || a0 >= x1 || b1 <= z0 || b0 >= z1) continue; // se parte en lo que queda a cada lado
  parcelas.splice(i, 1, ...[[a0, x0, b0, b1], [x1, a1, b0, b1], [Math.max(a0, x0), Math.min(a1, x1), b0, z0], [Math.max(a0, x0), Math.min(a1, x1), z1, b1]].filter(([a, b, c, d]) => b - a > 12 && d - c > 12).map(r => ({ ...q, p: rect(...r) }))); }
for (const [x, z, w, d, fr] of M.CASAS_ARBOLEDAS) { casa(x, z, w, d, 'casa', 0, 1); casas.at(-1).fr = fr; }
for (const A of M.ARBOLEDAS) {
  const L = A.camino ? [1, -1].map(l => { const c = CAM.find(c => c.id === A.camino).p, r = []; for (let i = 1; i < c.length; i++) { const [a, b] = [c[i - 1], c[i]], l2 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; r.push([a[0] - (b[1] - a[1]) / l2 * A.a * l, a[1] + (b[0] - a[0]) / l2 * A.a * l]); } return r; }) : A.p;
  for (const l of L) { let acc = 0; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; acc <= n; acc += A.paso) { const x = a[0] + (b[0] - a[0]) * acc / n, z = a[1] + (b[1] - a[1]) * acc / n;
    if (A.x && (x < A.x[0] || x > A.x[1])) continue; if (casas.some(c => Math.abs(c.p[0] - x) < Math.max(...c.m) / 2 + 4 && Math.abs(c.p[1] - z) < Math.max(...c.m) / 2 + 4) || CAM.some(c => dLinea(x, z, c.p) < c.ancho / 2 + 3) || ARR.some(r => dLinea(x, z, r.p) < r.ancho / 2 + 5) || dLinea(x, z, RIACH) < 60) continue; arbol(x, z, A.t); hileras[A.id] = (hileras[A.id] || 0) + 1; } acc -= n; } }
}
huellas.push(...M.HUELLAS_ARBOLEDAS); console.log('hileras', hileras);
// árboles: Alameda y camino del Bajo, ombúes y sauces
{ const l = CAM.find(c => c.id === 'bajo-norte').p; let acc = 0; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; for (; acc < L; acc += 22) for (const s of [-13, 13]) { const x = a[0] + (b[0] - a[0]) * acc / L + n[0] * s, z = a[1] + (b[1] - a[1]) * acc / L + n[1] * s; if (x < 2700 && dLinea(x, z, COSTA) > 25) arbol(x, z, x < 800 ? 'ombu' : 'sauce'); } acc -= L; } }
for (const a of ARR.filter(a => a.ancho > 7 || a.id === 'manso')) for (const [x, z] of a.p) for (let k = 0; k < 2; k++) if (az() < .5) arbol(x + az(-30, 30), z + az(-30, 30), elige([['sauce', 3], ['ceibo', 1], ['tala', 1]]));
for (const [x, z] of RIACH) if (az() < .4) arbol(x + az(-70, 70), z + az(50, 90) * (az() < .5 ? 1 : -1), 'sauce');
// huellas de carreta en los campos abiertos
const huella = (...l) => { const [a, b, c] = l.map(p => pasa(p)); huellas.push([a, c, b]); };
huella([42, -2900], [470, -3270], [180, -3120]); huella([30, -3127], [490, -2900], [300, -3010]); huella([1120, -2700], [480, -2400], [860, -2620]); huella([500, -2740], [1110, -2400], [760, -2520]); huella([-470, -1560], [-600, -1960], [-560, -1700]); huella([-600, -1540], [-475, -1960], [-500, -1700]); huella([1630, -540], [1350, -40], [1440, -260]); huella([1410, -540], [1530, -140], [1520, -400]); huella([-73, -140], [70, 85], [-40, -30]); huella([-60, 85], [66, -140], [30, 20]); huella([731, -940], [731, -1186], [736, -1017]); huella([1258, -278], [1400, -300], [1300, -262]); huella([-1835, -8590], [-1720, -8490], [-1790, -8520]);

// lo inventado no pisa un lugar con nombre, ni la plaza o la gente de Flores, ni un camino
{ const F = M.JUEGO.flores, calcadas = new Set(F.map(f => f[0] + ',' + f[1])), pisa = (x, z, r) => LUG.some(l => l.p[1] < -1500 && Math.hypot(x - l.p[0], z - l.p[1]) < Math.hypot(...l.m) / 2 + r) || enAbierto(x, z, r) && z < -1500 || CAM.some(c => dLinea(x, z, c.p) < c.ancho / 2 + r) || z < -3400 && F.some(f => Math.hypot(x - f[0], z - f[1]) < 14 + r);
  for (let i = casas.length - 1; i >= 0; i--) { const c = casas[i]; if (c.p[1] < -1500 && !calcadas.has(c.p + '') && pisa(...c.p, Math.max(...c.m) / 2 + 1)) casas.splice(i, 1); }
  for (const [l, r] of [[pozos, 3], [arboles, 4]]) for (let i = l.length - 1; i >= 0; i--) if (l[i].p[1] < -1500 && !(l === pozos && dentro(...l[i].p, PLAZAF.p)) && pisa(...l[i].p, r)) l.splice(i, 1); }

for (let i = casas.length - 1; i >= 0; i--) { const c = casas[i]; if (!c.calcada && !c.fr && casas.some(o => o.calcada && Math.hypot(o.p[0] - c.p[0], o.p[1] - c.p[1]) < (Math.hypot(...o.m) + Math.hypot(...c.m)) / 2)) casas.splice(i, 1); }

// ---------- calles y cruces ----------
// Cada tramo de calle existe solo si el plano lo dibuja. Donde el zanjón ocupa la calle, el tramo se corta. Donde la cruza: puente, tablones o vado.
const tramos = [], cruces = [], corte = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], k = r[0] * s[1] - r[1] * s[0]; if (Math.abs(k) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k; return t >= 0 && t <= 1 && u >= 0 && u < 1 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null; };
const esE = (i, j) => tipo(i, j) === 'E' && !enAbierto((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
const cruzar = (a, b, urbano, ancho) => { for (const r of ARR) for (let k = 1; k < r.p.length; k++) { const q = corte(a, b, r.p[k - 1], r.p[k]); if (!q || cruces.some(c => Math.hypot(c.p[0] - q[0], c.p[1] - q[1]) < 16)) continue; const [e, f] = [r.p[k - 1], r.p[k]], sen = Math.abs((b[0] - a[0]) * (f[1] - e[1]) - (b[1] - a[1]) * (f[0] - e[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(f[0] - e[0], f[1] - e[1]) || 1); cruces.push({ p: q.map(v => Math.round(v * 10) / 10), g: Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI), t: urbano ? 'tablon' : 'vado', largo: Math.round(Math.min(26, (r.ancho + 9) / Math.max(.4, sen))), ancho, arroyo: r.id }); } };
{ const { callesEO: EO, callesNS: NS } = calco, poner = (a, b, urbano) => { let mojado = 0; for (let k = 0; k <= 20; k++) { const x = a[0] + (b[0] - a[0]) * k / 20, z = a[1] + (b[1] - a[1]) * k / 20; if (ARR.some(r => dLinea(x, z, r.p) < 13)) mojado++; } const zanjon = mojado > 9; if ([.25, .5, .75].every(t => enAbierto(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))) return; const fr = a[0] === b[0] && M.FRENTES.find(f => Math.abs(a[0] - f.de - 5.5) < 1 && (a[1] + b[1]) / 2 > f.manzana[0][1] && (a[1] + b[1]) / 2 < f.manzana.at(-1)[1]); if (fr) { if (fr.calle) tramos.push({ p: fr.calle.map(z => [a[0], z]), t: 'calle' }); return; } /* ahí la calle es la plaza misma */ tramos.push({ p: [a, b], t: zanjon ? 'zanjon' : 'calle' }); if (!zanjon) cruzar(a, b, urbano, 9); };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length; i++) if (EO[j][i] === '1' && !dentro(xs[i], (zs[j] + zs[j + 1]) / 2, M.DIAGONALES) && dentro(xs[i], (zs[j] + zs[j + 1]) / 2, FIRME) && Math.abs(xs[i] - 76) > 1) poner([xs[i], zs[j]], [xs[i], zs[j + 1]], esE(i - 1, j) || esE(i, j));
  for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length - 1; i++) if (NS[j][i] === '1' && !dentro((xs[i] + xs[i + 1]) / 2, zs[j], M.DIAGONALES) && dentro((xs[i] + xs[i + 1]) / 2, zs[j], FIRME)) poner([xs[i], zs[j]], [xs[i + 1], zs[j]], esE(i, j - 1) || esE(i, j)); }
for (const l of [...CAM.map(c => c.p), ...SENDAS]) for (let i = 1; i < l.length; i++) cruzar(l[i - 1], l[i], false, 14);
const puentes = M.PUENTES.map(b => { const c = cruces.filter(c => (Math.abs(c.g) % 180 > 45 ? 90 : 0) === b.g).map(c => [Math.hypot(c.p[0] - b.p[0], c.p[1] - b.p[1]), c]).sort((a, c) => a[0] - c[0])[0]; if (c && c[0] < 95) { const q = { ...b, p: c[1].p, largo: c[1].largo }; cruces.splice(cruces.indexOf(c[1]), 1); return q; } console.log('ojo: el puente', b.n, 'no cae en ningún cruce', c && [Math.round(c[0]), c[1].p]); let m = [1e9]; for (const r of ARR) for (const q of r.p) { const d = Math.hypot(q[0] - b.p[0], q[1] - b.p[1]); if (d < m[0]) m = [d, q]; } return { ...b, p: m[1].map(Math.round), largo: 14 }; });
console.log('calles: tramos', tramos.length, 'ocupados por zanjón', tramos.filter(t => t.t === 'zanjon').length, tramos.filter(t => t.t === 'zanjon').map(t => JSON.stringify(t.p)).join(' '), '| tablones', cruces.filter(c => c.t === 'tablon').length, 'vados', cruces.filter(c => c.t === 'vado').length, '| puentes', puentes.map(p => p.id + ' ' + p.p).join(', '));

// ---------- mapa.json ----------
const R = l => l.map(([x, z]) => [Math.round(x), Math.round(z)]);
const datos = { nota: 'Hecho por generar.mjs: no editar a mano, editar mapa.js. Metros, [x norte, z este], origen en el centro de la Recova. m = [medida en x, medida en z], g = giro en grados.', marco: MARCO, tramos: TRAMOS, costa: R(COSTA), barranca: R(BARR), riachuelo: R(RIACH), arroyos: ARR.map(a => ({ ...a, p: R(a.p) })), lagunas: M.LAGUNAS, caminos: CAM.map(a => ({ ...a, p: R(a.p) })), calles: tramos, sendas: SENDAS.map(R), cruces, puentes, abiertos: ABI, mercado: M.MERCADO, lugares: LUG, manzanas: cuadras.map(c => R(c.p)), parcelas, casas, pozos, corrales, arboles, huellas };
fs.writeFileSync(aca('mapa.json'), JSON.stringify(datos).replace(/,"(costa|barranca|riachuelo|arroyos|lagunas|caminos|calles|sendas|cruces|puentes|abiertos|mercado|lugares|manzanas|parcelas|casas|pozos|corrales|arboles|huellas)":/g, ',\n"$1":').replace(/\},\{/g, '},\n{'));
const { svg, visor } = await import('./dibujar.mjs'); const s = svg({ ...datos, M, girado });
fs.writeFileSync(aca('mapa.svg'), s); fs.writeFileSync(aca('ver.html'), visor(s));
const cuenta = (l, k) => l.reduce((o, a) => (o[a[k]] = (o[a[k]] || 0) + 1, o), {});
console.log('manzanas', cuadras.length, '| parcelas', parcelas.length, cuenta(parcelas, 'zona'), cuenta(parcelas, 'cultivo'), '| casas', casas.length, cuenta(casas, 't'), 'calcadas', casas.filter(c => c.calcada).length, '| pozos', cuenta(pozos, 't'), '| svg', Math.round(s.length / 1024), 'KB');
