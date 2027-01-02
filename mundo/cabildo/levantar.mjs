// Levanta las paredes del Cabildo por dentro con los numeros de planta.js: npm run cabildo. Todo en Node, sin Blender.
//   node mundo/cabildo/levantar.mjs      ->  muros.bin y muros.json (lo que se dibuja y contra lo que se choca) y, para hornear la luz, blender/cabildo/planos.json
// Se piensa al reves: el edificio es un bloque macizo, y cada cuarto, patio y puerta es una caja de aire que se le saca. Despues se le agrega lo que va adentro: escalones, vigas y entrepisos.
// Como todo son cajas derechas, se corta el espacio por cada borde que haya y se pregunta, pedacito por pedacito, si es aire o pared. Donde se tocan hay una cara. Las caras seguidas se juntan en rectangulos.
// Lo que no es derecho va aparte: el derrame de puertas y ventanas (se abren en abanico para adentro) y las bovedas.
import fs from 'node:fs'; import { CUARTOS, H, FRENTE, LOTE, FONDO, ARRIBA, BOVEDAS, HUECOS, HUECOS_ARRIBA, ESCALERA, BAJADA, COLOR } from './planta.js'; import { CABILDO } from '../tuneles/trazado.js';
const LADO = 2048, AQUI = new URL('.', import.meta.url), R3 = v => Math.round(v * 1000) / 1000;
const [L0, L1] = LOTE, [F0, F1] = FRENTE, [B0, B1] = FONDO, FILO = -9.4; // FILO: desde donde el fondo es terreno, y no techo

// ---------- las cajas: [u0, u1, v0, v1, y0, y1, de quien es]. Vale la ultima que toque ----------
const MACIZO = [[L0, L1, F0, F1, 0, H.alero, 'afuera'], [L0, L1, F1, B0, 0, H.azotea, 'afuera'], [L0, FILO, B0, B1, 0, H.azotea - .35, 'afuera'], [FILO, L1, B0, B1, 0, H.tapia, 'tapia']];
MACIZO.push(...[[L0, L0 + .3, F1, B1], [L1 - .3, L1, F1, B0], [L0, FILO, B1 - .3, B1]].map(q => [...q, 0, H.azotea + .35, 'afuera'])); // el pretil
const AIRE = [], DENTRO = [], CUALES = []; // CUALES: que es cada cuarto, para saber de que material va
const ABOVEDADO = new Map(BOVEDAS.map(b => [b[0], b]));
CUARTOS.forEach(([n, u0, u1, v0, v1, , que], i) => { if (!i) return; const id = 'c' + i, atras = v1 > F1, fondo = i === CUARTOS.length - 1; CUALES[id] = { n, que: fondo ? 'fondo' : que, i, u0, u1, v0, v1 };
  if (fondo) return AIRE.push([FILO + .5, L1 - .5, B0, B1 - .5, -1, 30, id]); if (que === 'patio') return AIRE.push([u0, u1, v0, v1, .05, 30, id]);
  if (i === 13) return AIRE.push([u0, u1, v0, v1, H.piso, H.cielo, id]); const b = ABOVEDADO.get(i), alto = b ? b[1] : atras ? H.atras : H.techo; AIRE.push([u0, u1, v0, v1, H.piso, alto, id]);
  if (!b) vigas(u0, u1, v0, v1, alto, .16, .2, .64); });
ARRIBA.forEach(([n, u0, u1, v0, v1], i) => { const id = 'a' + i; CUALES[id] = { n, que: i ? 'capitular' : 'sala', u0, u1, v0, v1 }; AIRE.push([u0, u1, v0, v1, H.altos, H.cielo, id]); vigas(u0, u1, v0, v1, H.cielo, .2, .26, .72); });
vigas(...ESCALERA.caja, H.cielo, .16, .2, .64);
function vigas(u0, u1, v0, v1, y, a, h, cada) { const porV = v1 - v0 <= u1 - u0 + .5, l = porV ? u1 - u0 : v1 - v0, n = Math.max(1, Math.round(l / cada)); for (let k = 0; k < n; k++) { const c = (porV ? u0 : v0) + (k + .5) * l / n; DENTRO.push(porV ? [c - a / 2, c + a / 2, v0, v1, y - h, y, 'viga'] : [u0, u1, c - a / 2, c + a / 2, y - h, y, 'viga']); } } // van en el sentido mas corto

// ---------- los huecos. Los que dan a la galeria y las troneras tienen derrame ----------
const SUELTAS = [], HOJAS = []; // SUELTAS: caras que no son de una caja. HOJAS: donde va cada puerta, ventana y reja (las pone cabildo.js)
const DERRAME = { ventana: [.32, .42], puerta: [.4, .2], tronera: [.3, .25], porton: [.55, .22] }; // cuanto sigue derecho el hueco, y cuanto se abre de cada lado
[...HUECOS.map(h => [h, H.piso]), ...HUECOS_ARRIBA.map(h => [h, H.altos])].forEach(([[eje, c, a, b, ancho, alto, que, base = 0], piso], i) => {
  const id = 'h' + i, y0 = piso + base, y1 = y0 + alto, w = ancho / 2, g = b - a, D = (eje === 'v' && a === F0 || que === 'tronera') && g > .6 && DERRAME[que], caja = (w0, p, q, yb, ya, quien) => eje === 'v' ? [c - w0, c + w0, p, q, yb, ya, quien] : [p, q, c - w0, c + w0, yb, ya, quien];
  CUALES[id] = { n: que, que: 'hueco', base }; HOJAS.push({ eje, c, a, b, ancho, alto, que, y: y0, arriba: piso > 1 ? 1 : 0, sigue: D ? D[0] : 0 });
  if (que === 'cerrada') return AIRE.push(caja(w, a, a + .3, y0, y1, id)); // un nicho, con la hoja al fondo
  if (!D) return AIRE.push(caja(w, a - .001, b + .001, y0, y1, id));
  const [sigue, abre] = D, m = a + sigue, sube = base ? .22 : .12, baja = base ? .25 : 0; AIRE.push(caja(w, a - .001, m, y0, y1, id)); CUALES[id + 'd'] = { n: que, que: 'derrame' }; AIRE.push(caja(w + abre, m, b + .001, y0 - baja, y1 + sube, id + 'd'));
  const P = (d, v, y) => eje === 'v' ? [c + d, v, y] : [v, c + d, y], W = w + abre; // el derrame: dos costados, el dintel y, si hay, el antepecho
  SUELTAS.push({ q: 'hueco', p: [P(-w, m, y0), P(-W, b, y0 - baja), P(-W, b, y1 + sube), P(-w, m, y1)] }, { q: 'hueco', p: [P(W, b, y0 - baja), P(w, m, y0), P(w, m, y1), P(W, b, y1 + sube)] }, { q: 'hueco', p: [P(-w, m, y1), P(-W, b, y1 + sube), P(W, b, y1 + sube), P(w, m, y1)] });
  if (base) SUELTAS.push({ q: 'hueco', p: [P(w, m, y0), P(W, b, y0 - baja), P(-W, b, y0 - baja), P(-w, m, y0)] });
});

// ---------- escaleras ----------
{ const { caja: [u0, u1, v0, v1], ancho: a, entra, tramos } = ESCALERA, sube = (H.altos - H.piso) / (tramos[0] + tramos[1] + tramos[2] + 3), ub = u1 - entra, um = u0 + a; let n = 0; const pone = (p, q, r, s) => DENTRO.push([p, q, r, s, H.piso - .1, H.piso + ++n * sube, 'escalon']);
  for (let k = 0, h = (ub - um) / tramos[0]; k < tramos[0]; k++) pone(ub - (k + 1) * h, ub - k * h, v1 - a, v1); pone(u0, um, v1 - a, v1);                  // por la pared del fondo, hacia el sur
  for (let k = 0, h = (v1 - v0 - 2 * a) / tramos[1]; k < tramos[1]; k++) pone(u0, um, v1 - a - (k + 1) * h, v1 - a - k * h); pone(u0, um, v0, v0 + a);       // doblando
  for (let k = 0, h = (ub - um) / tramos[2]; k < tramos[2]; k++) pone(um + k * h, um + (k + 1) * h, v0, v0 + a);                                            // y de vuelta
  DENTRO.push([ub, u1, v0, v0 + a, H.altos - .32, H.altos, 'escalon']); // el descanso de arriba, encima de la puerta por donde se entro
  for (const q of [[um, um + .12, v0 + a, v1 - a], [um, ub, v0 + a - .12, v0 + a]]) void q; }
{ const { u: [u0, u1], v: [v0, v1], piso, escalones: n } = BAJADA, h = (.05 - piso) / n, l = (v1 - v0 - .35) / (n - 1); CUALES.bajada = { n: 'Bajada al calabozo', que: 'bajada' }; AIRE.push([u0, u1, v0, F1, piso, -.7, 'bajada'], [u0, u1, F1, v1, piso, .05, 'bajada']);
  for (let k = 1; k < n; k++) DENTRO.push([u0, u1, v1 - k * l, v1 - (k - 1) * l, piso - .2, .05 - k * h, 'escalon']); DENTRO.push([u1, u1 + .16, F1, v1, .05, .92, 'baranda']); }

// ---------- el corte ----------
const ejes = [0, 2, 4].map(k => [...new Set([...MACIZO, ...AIRE, ...DENTRO].flatMap(c => [c[k], c[k + 1]]).concat(k === 4 ? [-4, 40] : k ? [0, 60] : [-36, 36]).map(R3))].sort((a, b) => a - b)), N = ejes.map(e => e.length - 1), idx = ejes.map(e => new Map(e.map((v, i) => [v, i])));
const Q = new Int16Array(N[0] * N[1] * N[2]), nombres = ['', 'tierra'], numero = new Map(), en = (i, j, k) => (k * N[1] + j) * N[0] + i; // Q: 0 es el aire de afuera; negativo, pared; positivo, aire de un cuarto
const num = (q, pared) => { const k = (pared ? '#' : '') + q; if (!numero.has(k)) { nombres.push(q); numero.set(k, (nombres.length - 1) * (pared ? -1 : 1)); } return numero.get(k); };
const llena = (c, v) => { const [a, b, d, e, f, g] = [0, 0, 1, 1, 2, 2].map((q, t) => idx[q].get(R3(c[t]))); for (let k = f; k < g; k++) for (let j = d; j < e; j++) for (let i = a; i < b; i++) Q[en(i, j, k)] = v; };
for (let k = 0; ejes[2][k] < 0; k++) Q.fill(-1, k * N[0] * N[1], (k + 1) * N[0] * N[1]); for (const c of MACIZO) llena(c, num(c[6], true)); for (const c of AIRE) llena(c, num(c[6])); for (const c of DENTRO) llena(c, num(c[6], true));

// ---------- de que material es cada cara ----------
const PISO = { c1: 'losa', a1: 'tablas', a0: 'ladrillo' }, SUCIO = new Set(['c14', 'c15', 'c18', 'c22', 'c24', 'c25', 'c26', 'c27', 'c28', 'c32', 'c34']); // SUCIO: donde hay presos
function material(aire, pared, n) { // n: para donde mira. Devuelve null si no hace falta dibujarla
  const a = aire ? nombres[aire] : 'afuera', p = nombres[-pared], C = CUALES[a] || { que: 'afuera' }, arriba = n === 5, abajo = n === 4;
  if (p === 'viga') return 'madera'; if (p === 'escalon') return arriba ? 'ladrillo' : 'cal'; if (p === 'baranda') return 'cal';
  if (C.que === 'derrame') return arriba ? 'umbral' : null; if (C.que === 'bajada') return arriba ? 'ladrillo' : p === 'tierra' ? 'muro' : 'cal';
  if (a === 'afuera') return arriba ? p === 'tierra' ? null : 'azotea' : abajo ? null : 'fuera';
  if (C.que === 'fondo') return arriba ? null : 'fuera'; if (C.que === 'patio') return arriba ? 'patio' : 'fuera';
  if (C.que === 'hueco') return arriba && !C.base ? 'umbral' : 'cal'; if (arriba) return PISO[a] || 'ladrillo'; if (abajo) return 'tablas_techo'; return SUCIO.has(a) ? 'sucia' : 'cal';
}
const CARAS = []; // { m, p: cuatro puntos [u, v, y] }
for (let e = 0; e < 3; e++) { const [a, b] = [[1, 2], [0, 2], [0, 1]][e], A = N[a], B = N[b], G = new Array(A * B); // e: el eje al que mira la cara
  for (let s = 1; s < N[e]; s++) for (const lado of [0, 1]) { // lado 0: mira para el menos; 1: para el mas
    G.fill(null); let hay = false; for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const c = [0, 0, 0]; c[a] = i; c[b] = j; c[e] = s; const q1 = Q[en(...c)]; c[e] = s - 1; const q0 = Q[en(...c)], [aire, pared] = lado ? [q1, q0] : [q0, q1]; if (aire < 0 || pared >= 0) continue; const m = material(aire, pared, e * 2 + lado); if (m) { G[j * A + i] = m + '|' + aire; hay = true; } }
    if (!hay) continue; if (e === 1 && R3(ejes[1][s]) === F0 && !lado) for (let i = 0; i < G.length; i++) if (G[i]) G[i] = 'fuera|g'; if (e === 2 && Math.abs(ejes[2][s] - H.alero) < .01) continue; // arriba del cuerpo de adelante esta el techo de tejas
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const t = G[j * A + i]; if (!t) continue; let w = 1, h = 1; while (i + w < A && G[j * A + i + w] === t) w++; for (let si = true; si && j + h < B;) { for (let k = 0; k < w; k++) if (G[(j + h) * A + i + k] !== t) { si = false; break; } if (si) h++; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) G[(j + y) * A + i + x] = null;
      const P = (x, y) => { const c = [0, 0, 0]; c[a] = ejes[a][x]; c[b] = ejes[b][y]; c[e] = ejes[e][s]; return c; }; CARAS.push({ m: t.split('|')[0], p: [P(i, j), P(i + w, j), P(i + w, j + h), P(i, j + h)], recta: true, n: [e, lado ? 1 : -1] }); } } }

// ---------- lo que no es recto: derrames y bovedas ----------
for (const { p } of SUELTAS) CARAS.push({ m: 'cal', p });
for (const [i, y0, y1, corre] of BOVEDAS) { const [, u0, u1, v0, v1] = CUARTOS[i], largo = corre === 'v', w = (largo ? u1 - u0 : v1 - v0) / 2, c = largo ? (u0 + u1) / 2 : (v0 + v1) / 2, [l0, l1] = largo ? [v0, v1] : [u0, u1], n = 14, f = k => [c - w * Math.cos(k / n * Math.PI), y0 + (y1 - y0) * Math.sin(k / n * Math.PI)], P = (d, l, y) => largo ? [d, l, y] : [l, d, y], m = SUCIO.has('c' + i) ? 'sucia' : 'cal';
  for (let k = 0, s = y0; k < n; k++) { const [d0, h0] = f(k), [d1, h1] = f(k + 1), s1 = s + Math.hypot(d1 - d0, h1 - h0); CARAS.push({ m, p: [P(d0, l0, h0), P(d0, l1, h0), P(d1, l1, h1), P(d1, l0, h1)], curva: [c, y0], arco: [s, s, s1, s1], corre: largo ? 1 : 2 }); s = s1; // arco: cuanto se lleva caminado por la curva en cada punta. Con eso el revoque sigue de un gajo al otro
    for (const l of [l0, l1]) CARAS.push({ m, p: [P(d0, l, y0), P(d1, l, y0), P(d1, l, h1), P(d0, l, h0)], tapa: l === l0 ? 1 : -1 }); }
  for (let q = CARAS.length - 1; q >= 0; q--) { const C = CARAS[q]; if (C.recta && C.n[0] === 2 && C.n[1] < 0 && C.p.every(p => p[0] > u0 - .01 && p[0] < u1 + .01 && p[1] > v0 - .01 && p[1] < v1 + .01 && Math.abs(p[2] - y0) < .01)) CARAS.splice(q, 1); } } // el techo chato que quedaba abajo de la boveda

// ---------- al mundo, y que cada una mire para el lado del aire ----------
const mundo = ([u, v, y]) => [CABILDO.x + u, y, CABILDO.z - v], resta = (a, b) => a.map((v, i) => v - b[i]), cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], largo = a => Math.hypot(...a);
const solido = (u, v, y) => { const i = ejes[0].findLastIndex(q => q <= u), j = ejes[1].findLastIndex(q => q <= v), k = ejes[2].findLastIndex(q => q <= y); return Q[en(i, j, k)] < 0; };
for (const C of CARAS) { const P = C.p.map(mundo); let n = cruz(resta(P[1], P[0]), resta(P[3], P[0])); if (largo(n) < 1e-9) n = cruz(resta(P[2], P[1]), resta(P[3], P[1])); const l = largo(n); n = n.map(v => v / l); const m = [0, 1, 2].map(k => C.p.reduce((s, p) => s + p[k], 0) / 4); let quiere;
  if (C.recta) { const e = [0, 0, 0]; e[C.n[0]] = C.n[1]; quiere = [e[0], e[2], -e[1]]; } else if (C.curva || C.tapa) { const b = BOVEDAS.find(([i]) => { const [, u0, u1, v0, v1] = CUARTOS[i]; return m[0] > u0 - .01 && m[0] < u1 + .01 && m[1] > v0 - .01 && m[1] < v1 + .01; }), [, u0, u1, v0, v1] = CUARTOS[b[0]]; quiere = resta(mundo([(u0 + u1) / 2, (v0 + v1) / 2, b[1]]), mundo(m)); }
  else { const h = .06, a = solido(m[0] + n[0] * h, m[1] - n[2] * h, m[2] + n[1] * h); quiere = n; C.duda = a; } // el derrame: se acomoda mas abajo, mirando al medio del hueco
  if (punto(n, quiere) < 0) { P.reverse(); C.arco?.reverse(); n = n.map(v => -v); } C.P = P; C.N = n; }
{ let k = CARAS.findIndex(c => !c.recta && !c.curva && !c.tapa); for (const h of HOJAS) { if (!h.sigue) continue; const c = h.eje === 'v' ? [h.c, (h.a + h.b) / 2] : [(h.a + h.b) / 2, h.c], M = mundo([...c, h.y + h.alto / 2]), cuantas = h.y - (h.arriba ? H.altos : H.piso) > .1 ? 4 : 3; for (let q = 0; q < cuantas; q++, k++) { const C = CARAS[k], m = [0, 1, 2].map(e => C.P.reduce((s, p) => s + p[e], 0) / 4); if (punto(C.N, resta(M, m)) < 0) { C.P.reverse(); C.N = C.N.map(v => -v); } } } }

// ---------- el lugar de cada cara en la imagen de la luz ----------
let den = +process.env.DEN || .026, pos, alto; const lados = C => [Math.max(largo(resta(C.P[1], C.P[0])), largo(resta(C.P[2], C.P[3]))), Math.max(largo(resta(C.P[3], C.P[0])), largo(resta(C.P[2], C.P[1])))];
for (; ; den *= 1.02) { const T = CARAS.map(C => { const [w, h] = lados(C), q = /azotea/.test(C.m) ? 4 : /fuera|patio/.test(C.m) ? 1.6 : 1; return [w, h].map(v => Math.min(LADO - 4, Math.max(2, Math.ceil(v / den / q)))); }), orden = T.map((_, i) => i).sort((a, b) => T[b][1] - T[a][1]); let x = 0, y = 0, fila = 0; pos = []; for (const i of orden) { const [w, h] = T[i]; if (x + w + 4 > LADO) { y += fila; x = fila = 0; } pos[i] = [x + 2, y + 2, w, h]; x += w + 4; fila = Math.max(fila, h + 4); } alto = y + fila; if (alto <= LADO) break; }
CARAS.forEach((C, i) => { C.r = pos[i]; });

// ---------- las mallas. En el borde de cada cara van tambien las esquinas de sus vecinas: sin eso, entre una y otra se ven puntitos de lo que hay atras ----------
const K = v => Math.round(v * 1000), LINEA = new Map(), clave = (e, p) => e + ':' + p.filter((_, i) => i !== e).map(K).join(); for (const C of CARAS) for (const p of C.P) for (let e = 0; e < 3; e++) { const k = clave(e, p); if (!LINEA.has(k)) LINEA.set(k, new Set()); LINEA.get(k).add(K(p[e])); }
const MALLAS = new Map(); let tri = 0; for (const [cara, C] of CARAS.entries()) { const [x, y, w, h] = C.r, B = []; // B: el contorno, [punto, s, t]
  const st = [[0, 0], [1, 0], [1, 1], [0, 1]]; C.P.forEach((a, i) => { const b = C.P[(i + 1) % 4], d = resta(b, a), e = d.findIndex(v => Math.abs(v) > 1e-6), s0 = st[i], s1 = st[(i + 1) % 4]; if (e < 0) return; B.push([a, ...s0]); if (d.some((v, k) => k !== e && Math.abs(v) > 1e-6)) return; const m = [...LINEA.get(clave(e, a))].map(v => (v / 1000 - a[e]) / d[e]).filter(t => t > 1e-4 && t < 1 - 1e-4).sort((p, q) => p - q); for (const t of m) { const p = [...a]; p[e] = a[e] + d[e] * t; B.push([p, s0[0] + (s1[0] - s0[0]) * t, s0[1] + (s1[1] - s0[1]) * t]); } });
  if (!MALLAS.has(C.m)) MALLAS.set(C.m, { V: [], I: [], C: [], D: [] }); const M = MALLAS.get(C.m), k0 = M.V.length / 8, q = C.arco, pone = (p, s, t) => M.C.push(cara) && M.D.push(...(q ? [C.corre > 1 ? -p[0] : -p[2], q[0] * (1 - s) * (1 - t) + q[1] * s * (1 - t) + q[2] * s * t + q[3] * (1 - s) * t, C.corre] : [0, 0, 0])) && M.V.push(...p, ...C.N, (x + .5 + s * (w - 1)) / LADO, (y + .5 + t * (h - 1)) / LADO); for (const [p, s, t] of B) pone(p, s, t);
  if (B.length === 3) { M.I.push(k0, k0 + 1, k0 + 2); tri++; continue; } if (B.length === 4) { M.I.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3); tri += 2; continue; }
  pone([0, 1, 2].map(e => C.P.reduce((s, p) => s + p[e], 0) / 4), .5, .5); const c = k0 + B.length; for (let i = 0; i < B.length; i++) { M.I.push(c, k0 + i, k0 + (i + 1) % B.length); tri++; } }
// en el archivo: la posicion en 16 bits adentro de la caja de todo (menos de 1 mm), la normal en 8, el lugar en la imagen en 16 y de que cara es cada punta (para su tope de luz: topes.bin)
const lo = [0, 1, 2].map(e => Math.min(...CARAS.map(C => Math.min(...C.P.map(p => p[e]))))), hi = [0, 1, 2].map(e => Math.max(...CARAS.map(C => Math.max(...C.P.map(p => p[e]))))), tam = hi.map((v, e) => v - lo[e]), partes = [], cab = []; let off = 0;
const mete = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), r = off; partes.push(b, Buffer.alloc(-b.length & 3)); off += b.length + (-b.length & 3); return r; };
for (const [m, { V, I, C, D }] of [...MALLAS].sort()) { const n = V.length / 8, p = new Uint16Array(n * 4), N8 = new Int8Array(n * 4), uv = new Uint16Array(n * 2); for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { p[i * 4 + e] = Math.round((V[i * 8 + e] - lo[e]) / tam[e] * 65535); N8[i * 4 + e] = Math.round(V[i * 8 + 3 + e] * 127); } uv[i * 2] = Math.round(V[i * 8 + 6] * 65535); uv[i * 2 + 1] = Math.round(V[i * 8 + 7] * 65535); } cab.push({ m, n, ni: I.length, p: mete(p), no: mete(N8), uv: mete(uv), c: mete(new Uint16Array(C)), ...(D.some(v => v) ? { d: mete(new Float32Array(D)) } : {}), i: mete(n > 65535 ? new Uint32Array(I) : new Uint16Array(I)) }); }
const hojas = HOJAS.map(h => ({ ...h, a: R3(h.a), b: R3(h.b), y: R3(h.y) })); fs.writeFileSync(new URL('muros.bin', AQUI), Buffer.concat(partes)); fs.writeFileSync(new URL('muros.json', AQUI), JSON.stringify({ lo: lo.map(R3), tam: tam.map(R3), mallas: cab, hojas }));
const HORNO = new URL('../../blender/cabildo/', AQUI); fs.mkdirSync(HORNO, { recursive: true }); fs.writeFileSync(new URL('planos.json', HORNO), JSON.stringify({ lado: LADO, color: COLOR, hojas, cuartos: [...CUARTOS, ...ARRIBA].map(c => c.slice(1, 5)), altos: CUARTOS.length, planos: CARAS.map(C => [C.m, C.P.map(p => p.map(R3)), C.N.map(R3), C.r]) }));
console.log(`${CARAS.length} caras, ${tri} triangulos, ${Object.entries(Object.fromEntries([...MALLAS].map(([m, v]) => [m, v.I.length / 3]))).map(q => q.join(' ')).join(', ')}. Luz a ${(den * 100).toFixed(1)} cm por punto, ${alto} de ${LADO}. ${(off / 1024).toFixed(0)} KB`);
