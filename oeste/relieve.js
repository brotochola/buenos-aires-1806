// El relieve fuera de la plaza: lomadas suaves, arroyos y zanjones cavados, la barranca y el bañado del sur.
// Son cuentas sin dibujo: las usan igual el hilo que dibuja y el de la fisica, asi se pisa lo mismo que se ve.
import { CAMINOS, CALLES, HUELLAS, ARROYOS, LAGUNAS, RIACHUELO, BARRANCA, COSTA, PASOS, PUENTES, LLANOS } from './trazos.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), suave = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;

// ---------- azar de cada lugar: el mismo punto da siempre lo mismo ----------
export const H2 = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function ruido(x, y, s = 0) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(H2(i, j, s), H2(i + 1, j, s), a), mix(H2(i, j + 1, s), H2(i + 1, j + 1, s), a), b); }

// ---------- lineas en casilleros de 64 m: para saber rapido cual es la mas cercana ----------
class Lineas {
  constructor(L, r, borde) { // borde: cuenta la distancia desde el borde de cada linea y no desde el eje, asi una huella pegada a un camino ancho no le gana
    this.w = borde ? 1 : 0; // L: [{ p: [x, z...], ...datos }]
    this.S = []; this.C = new Map(); this.r = r; L.forEach((l, id) => { let s0 = l.s0 || 0; for (let i = 0; i + 3 < l.p.length; i += 2) { const [ax, az, bx, bz] = l.p.slice(i, i + 4), l_ = Math.hypot(bx - ax, bz - az); if (!l_) continue; const s = { ax, az, dx: (bx - ax) / l_, dz: (bz - az) / l_, l: l_, s0, id: l.id ?? id, o: l }; s0 += l_; this.S.push(s);
      for (let a = Math.floor((Math.min(ax, bx) - r) / 64); a <= Math.floor((Math.max(ax, bx) + r) / 64); a++) for (let b = Math.floor((Math.min(az, bz) - r) / 64); b <= Math.floor((Math.max(az, bz) + r) / 64); b++) { const k = a * 4096 + b; if (!this.C.has(k)) this.C.set(k, []); this.C.get(k).push(s); } } });
  }
  // la mas cercana, y a que distancia esta la siguiente que no sea la misma. Deja el resultado en q
  busca(x, z, q) {
    q.d = 1e9; q.d2 = 1e9; q.s = null; let m = 1e9; const w = this.w, L = this.C.get(Math.floor(x / 64) * 4096 + Math.floor(z / 64)); if (!L) return q;
    for (const s of L) { const wx = x - s.ax, wz = z - s.az, t = clamp(wx * s.dx + wz * s.dz, 0, s.l), ex = wx - s.dx * t, ez = wz - s.dz * t, d = Math.sqrt(ex * ex + ez * ez), v = w ? d - s.o.a / 2 : d; if (v < m) { if (q.s && q.s.id !== s.id) q.d2 = m; m = v; q.d = d; q.s = s; q.t = t; q.lado = (s.dx * wz - s.dz * wx) < 0 ? -1 : 1; } else if (v < q.d2 && s.id !== q.s.id) q.d2 = v; }
    return q;
  }
}
const Q = { d: 0, d2: 0, s: null, t: 0, lado: 1 };
// distancias que no piden exactitud: se calculan cada tantos metros y se mezclan
class Lejos {
  constructor(p, paso, dentro) { this.p = p; this.k = paso; this.m = new Map(); this.dentro = dentro; }
  nudo(i, j) { const id = (i + 2048) * 4096 + j + 2048; let v = this.m.get(id); if (v === undefined) { v = lejania(this.p, i * this.k, j * this.k); if (this.dentro && this.dentro(i * this.k, j * this.k)) v = -v; this.m.set(id, v); } return v; }
  en(x, z) { x /= this.k; z /= this.k; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j; return mix(mix(this.nudo(i, j), this.nudo(i + 1, j), u), mix(this.nudo(i, j + 1), this.nudo(i + 1, j + 1), u), v); }
}
function lejania(p, x, z) { let d = 1e12; for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], az = p[i + 1], ex = p[i + 2] - ax, ez = p[i + 3] - az, wx = x - ax, wz = z - az, t = clamp((wx * ex + wz * ez) / (ex * ex + ez * ez || 1), 0, 1), a = wx - ex * t, b = wz - ez * t; d = Math.min(d, a * a + b * b); } return Math.sqrt(d); }
export const adentro = (p, x, z) => { let s = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) s = !s; return s; };

const LEJOS = 20000, BARR = [-5200, -14500, ...BARRANCA, 9200, -14500], MESETA = [BARR[0], -LEJOS, ...BARR, BARR.at(-2), -LEJOS], TIERRA = [-LEJOS, COSTA[1], ...COSTA, LEJOS, COSTA.at(-1), LEJOS, -LEJOS, -LEJOS, -LEJOS];
// lo mismo para muchas lineas juntas: a que distancia esta el arroyo mas cercano
class LejosDeTodos extends Lejos { nudo(i, j) { const id = (i + 2048) * 4096 + j + 2048; let v = this.m.get(id); if (v === undefined) { v = 1e9; for (const p of this.p) v = Math.min(v, lejania(p, i * this.k, j * this.k)); this.m.set(id, v); } return v; } }
const barranca = new Lejos(BARR, 32, (x, z) => adentro(MESETA, x, z)), costa = new Lejos(COSTA, 32, (x, z) => adentro(TIERRA, x, z)), maldonado = new Lejos(ARROYOS.find(a => a.id === 'maldonado').p, 128), arroyos = new LejosDeTodos(ARROYOS.map(a => a.p), 96);
export const aLaBarranca = (x, z) => barranca.en(x, z), alaCosta = (x, z) => costa.en(x, z); // negativas arriba de la meseta y en tierra

// ---------- arroyos ----------
export const HONDO = { maldonado: 4.4, manso: 2.0, cildanez: 1.8 }, hondura = a => HONDO[a.id] ?? 2.3, AGUA = a => a.z ? .28 : .55; // cuanto baja el fondo, y cuanta agua lleva
const cauces = new Lineas(ARROYOS, 34), rio = new Lineas([{ p: RIACHUELO }], 60);
const pasos = new Map(); for (const [x, z, g, largo, ancho, tablon] of PASOS) { const k = Math.floor(x / 64) * 4096 + Math.floor(z / 64); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const q = k + a * 4096 + b; if (!pasos.has(q)) pasos.set(q, []); pasos.get(q).push([x, z, tablon ? 2.2 : ancho / 2 + 1.5, Math.max(largo, 14), tablon]); } }
// cuanto se mete el arroyo en el terreno: 0 = nada, 1 = en el fondo. Donde lo cruza un camino, las barrancas estan gastadas por las ruedas
export function cauce(x, z) {
  cauces.busca(x, z, Q); if (!Q.s || Q.d > 30) return 0; const o = Q.s.o, w = o.a * .5, n = (ruido(x * .11, z * .11, 5) - .5) * w * .7, d = Q.d + n; let pl = o.z ? 1.5 : 1.75, h = hondura(o), vado = 0;
  const P = pasos.get(Math.floor(x / 64) * 4096 + Math.floor(z / 64)); if (P) for (const [px, pz, an, la, ta] of P) { if (ta) continue; const lejos = Math.hypot(px - x, pz - z); if (lejos < 26) vado = Math.max(vado, 1 - suave(an + 1, an + 9, Math.abs((x - px) * Q.s.dx + (z - pz) * Q.s.dz))); }
  const k = 1 - suave(w * .45, w * mix(pl, o.z ? 4.2 : 3.2, vado), d); return k * h * mix(1, .62, vado);
}
// si en un cuadro de L metros de lado hay orilla: ahi el piso se dibuja, y se pisa, con mas detalle
export function hayOrilla(x0, z0, L) { const m = L / 4; for (const a of [m, 3 * m]) for (const b of [m, 3 * m]) { cauces.busca(x0 + a, z0 + b, Q); if (Q.s && Q.d < m * 1.42 + Q.s.o.a * .9 + 1) return true; } return false; }
export const cruceDe = (x, z, r = 3) => { cauces.busca(x, z, Q); return Q.s && Q.d < Q.s.o.a * .5 * 1.7 + r; };
const LAG = LAGUNAS.map(([x, z, a, b]) => [x, z, a, b]);
export const laguna = (x, z) => { let k = 0; for (const [a, b, r, s] of LAG) { const d = Math.hypot((x - a) / r, (z - b) / s); if (d < 1.5) k = Math.max(k, 1 - suave(.55, 1.15, d + (ruido(x * .06, z * .06, 9) - .5) * .4)); } return k * .62; };
export const LAGOS = LAG, enLaguna = (x, z) => LAG.some(q => Math.hypot((x - q[0]) / q[2], (z - q[1]) / q[3]) < 1.12);

// ---------- alturas ----------
const PLANO = { x: 480, z: -545 }; // hasta aca llega lo que se hizo en Blender: ahi el piso es plano
export function lomas(x, z) { // alrededor de las pulperias y de la plaza de Flores el piso esta emparejado
  for (const p of LLANOS) { const a = x - p[0], b = z - p[1], d = a * a + b * b; if (d < p[3] * p[3]) return mix(lomada(x, z), p[4] ??= lomada(p[0], p[1]), 1 - suave(p[2], p[3], Math.sqrt(d))); } return lomada(x, z);
}
function lomada(x, z) {
  const d = Math.hypot(Math.max(0, Math.abs(x) - PLANO.x), Math.max(0, PLANO.z - z)), f = suave(0, 420, d); if (!f) return 0; const campo = mix(.22, 1.5, suave(-1000, -2200, z));
  let y = (ruido(x / 620, z / 760, 1) - .5) * 8.4 + (ruido(x / 230 + 3, z / 260, 2) - .5) * 1.7 + (ruido(x / 60, z / 60 + 7, 3) - .5) * .38; y *= campo;
  const l = suave(-1150, -2350, z); if (l) y += l * suave(35, 300, arroyos.en(x, z)) * (ruido(x / 290 + 5, z / 330, 12) * 17 + ruido(x / 120, z / 140 + 3, 13) * 2.4); // las lomadas de la pintura de Pueyrredon: el agua corre por los bajos que quedan entre ellas
  y += (ruido(x / 13, z / 13, 4) - .5) * .12;
  const m = maldonado.en(x, z); return f * (y + 1.2 * suave(-1300, -2900, z) - 3.0 * Math.exp(-((m / 420) ** 2)) * suave(-1300, -2200, z)); // el camino va por lo alto, entre las dos cuencas
}
// sin los arroyos: sirve tambien para saber a que altura corre el agua
export function llano(x, z) { // el piso de una laguna y sus orillas es parejo: el agua no puede ir en pendiente
  for (const q of LAG) { const d = Math.hypot((x - q[0]) / q[2], (z - q[1]) / q[3]); if (d < 2.2) return mix(q[4] ??= base(q[0], q[1]), base(x, z), suave(1.25, 2.2, d)); } return base(x, z);
}
export const aguaLaguna = q => llano(q[0], q[1]) - .26;
// a que altura esta el agua en un lugar, o muy abajo si no hay
export function nivelAgua(x, z) {
  for (const q of LAG) if (Math.hypot((x - q[0]) / q[2], (z - q[1]) / q[3]) < 1.1) return aguaLaguna(q);
  cauces.busca(x, z, Q); if (!Q.s || Q.d > Q.s.o.a * .8) return -99; const o = Q.s.o; return llano(x, z) - hondura(o) + AGUA(o);
}
function base(x, z) {
  const s = barranca.en(x, z) + (ruido(x * .013, z * .013, 6) - .5) * 26 + (ruido(x * .06, z * .06, 7) - .5) * 5, k = suave(-22, 24, s), c = costa.en(x, z); let y = lomas(x, z) * (1 - k) - 7.6 * k;
  if (k > 0) y += k * (ruido(x / 40, z / 40, 8) - .5) * .5 * suave(-40, -160, c) - 1.2 * suave(-58, 46, c + (ruido(x * .05, z * .05, 10) - .5) * 9); return y;
}
export function sueloCampo(x, z) {
  let l = 1; for (const q of LAG) { const d = Math.hypot((x - q[0]) / q[2], (z - q[1]) / q[3]); if (d < 1.5) l = Math.min(l, suave(1.1, 1.5, d)); } // el arroyo que entra a una laguna se pierde en ella: si no, queda un pozo
  let y = llano(x, z) - (l && cauce(x, z) * l) - laguna(x, z); if (x < -2700) { rio.busca(x, z, Q); if (Q.s && Q.d < 60) y -= 2.6 * (1 - suave(14, 44, Q.d + (ruido(x * .04, z * .04, 11) - .5) * 10)); } return y;
}
export const banado = (x, z) => suave(-6, 20, barranca.en(x, z)) * suave(-60, -190, costa.en(x, z)); // tierra baja y mojada, lejos de la playa

// ---------- caminos: por donde pasa el centro, a que distancia, y cuanto miden de ancho ----------
const eje = p => p.length === 4 && (p[0] === p[2] ? 'x' + p[0] : Math.abs(p[1] - p[3]) < 2 ? 'z' + p[1] : null); // los tramos de una misma calle cuentan como una sola
const vias = new Lineas([...CAMINOS.map(c => ({ ...c })), ...CALLES.map((p, i) => { const e = eje(p); return { id: e || 'c' + i, a: 9.5, p, s0: e ? (e[0] === 'x' ? p[1] : p[0]) : 0 }; }), ...HUELLAS.map((p, i) => ({ id: 'h' + i, a: 4.5, p }))], 30, true);
// [distancia con signo al eje, metros recorridos, medio ancho, cuanto falta para otro camino]
export function via(x, z, o, k) { vias.busca(x, z, Q); if (!Q.s || Q.d > 30) { o[k] = 30; o[k + 1] = 0; o[k + 2] = 0; o[k + 3] = 1; return; } o[k] = Q.d * Q.lado; o[k + 1] = Q.s.s0 + Q.t; o[k + 2] = Q.s.o.a / 2; o[k + 3] = suave(0, 11, Q.d2); }
const V4 = [0, 0, 0, 0]; export const aLaVia = (x, z) => { via(x, z, V4, 0); return Math.abs(V4[0]) - V4[2]; }; // metros hasta el borde del camino mas cercano (negativo encima)
export { CAMINOS, CALLES, HUELLAS, ARROYOS, RIACHUELO, PASOS, PUENTES };
