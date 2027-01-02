// De que se puede hablar hoy. A las preguntas que trae cada libreto (recursos/dialogos/*.ink) les suma las del dia: lo que se sabe a voces, lo que uno oyo por ahi y la vida del que esta enfrente.
// Cada uno contesta lo que sabe (mundo/vida/dichos.js) y se acuerda de lo que ya dijo (memoria.js). Todo corre al abrir una charla o al elegir, nunca en cada cuadro.
import { abre, trae, grupos, numero, H, V, NADA, TORCIDO, CIERTO } from '../../mundo/vida/dichos.js'; import { revuelve } from '../../mundo/vida/vecinos.js'; import * as M from './memoria.js'; import { SITIO } from '../rutas.js';
let B = null; export const listo = async () => { if (B) return null; const s = await trae(`${SITIO}recursos/dichos/dichos.bin`); B = abre(s); return s; }; // devuelve la memoria compartida, para el hilo de dibujo
export const VIDA = 1000, CONTAR = 2000, TOPE = 3;
const yo = { num: 0, g: 0, m: -1, t: 0, vida: -1, puede: 0, cuento: -1, id: '' }, L = new Int16Array(TOPE), P = new Int32Array(TOPE); // el que esta enfrente, y los temas que se le ofrecen
const UNO = (A, k) => A[Math.floor(revuelve(yo.id, k) * A.length)];
export function enfrente(p, t, sinVida) { if (!B) return; yo.id = p.id; yo.num = numero(p.id); yo.g = grupos(p); yo.m = M.abre(yo.num); yo.t = t; yo.cuento = -1; yo.vida = sinVida ? -1 : B.vida(yo.num, yo.g); yo.hablado = new Uint8Array(B.n.hechos); return yo.m; }
// los tres temas que mas pesan hoy, en L. Devuelve cuantos
export function temas() {
  let n = 0; if (!B || yo.m < 0) return 0; const t = yo.t; const mete = (q, v) => { let k = n < TOPE ? n++ : P[TOPE - 1] < v ? TOPE - 1 : -1; if (k < 0) return; while (k > 0 && P[k - 1] < v) { P[k] = P[k - 1]; L[k] = L[k - 1]; k--; } P[k] = v; L[k] = q; };
  if (yo.cuento >= 0) mete(CONTAR + yo.cuento, 1e6);
  if (yo.vida >= 0) { const k = B.paso(yo.vida, t >> 2); if (k >= M.lee(yo.m, M.R.VIDA)) mete(VIDA, M.lee(yo.m, M.R.VIDA) ? 900 : 120); }
  for (let i = 0; i < B.n.hechos; i++) { if (yo.hablado[i] || t < B.h(i, H.DESDE) || t > B.h(i, H.HASTA) || !B.h(i, H.ABRE) && !M.sabe(i)) continue; const d = M.dijo(yo.m, i); if (d === 3) continue; if (d && M.lee(yo.m, M.R.DIA) === (t >> 2) + 1) continue; mete(i, B.h(i, H.PESA) * 200 + Math.max(0, 200 - (t - B.h(i, H.DESDE)) * 6) + (d ? 30 : 0)); }
  return n;
}
export const tema = k => L[k];
export const pregunta = q => q >= CONTAR ? B.texto(B.h(q - CONTAR, H.DECIR)) : q === VIDA ? B.texto(B.v(yo.vida, M.lee(yo.m, M.R.VIDA) ? V.OTRA : V.PREG)) : B.texto(B.h(q, M.dijo(yo.m, q) && B.h(q, H.OTRA) >= 0 ? H.OTRA : H.PREG));
const SABIA = ['Ahora sí supe.', 'Esa se la debía. Ya averigüé.', 'Me quedé con la pregunta y salí a preguntar yo.'], MAL = ['Lo que le dije la otra vez estaba mal.', 'Borre lo que le dije.', 'Me habían mentido. O entendí mal, que es más barato.'], IGUAL = ['Sigo igual que la otra vez.', 'Nada nuevo. Y eso que presté atención.', 'Todavía no supe. Me preguntan y miro para arriba.'], GRACIAS = ['¿Así? No sabía nada. Gracias.', 'Mire usted. Y yo acá, tan tranquilo.|Mire usted. Y yo acá, tan tranquila.', 'Eso lo cambia todo. O nada. Lo voy a pensar.', 'Ahora yo también sé algo. Qué incomodidad.'], DESCONFIA = ['¿Y a usted quién se lo dijo? No, no me diga.', 'Ajá. Y usted me lo cuenta gratis.'];
// lo que contesta. Devuelve los renglones, separados por |
export function contesta(q, p) {
  if (q >= CONTAR) { const i = q - CONTAR; yo.cuento = -1; M.dice(yo.m, i, 3); const t = UNO(p.g?.desconfia ? DESCONFIA : GRACIAS, 400 + i).split('|'); return t[p.s] ?? t[0]; }
  if (q === VIDA) { const k = B.paso(yo.vida, yo.t >> 2); M.pone(yo.m, M.R.VIDA, k + 1); return B.texto(B.dice(yo.vida, k)); }
  const s = B.sabe(yo.num, yo.g, q, yo.t), d = M.dijo(yo.m, q); yo.hablado[q] = 1; if (d === s + 1) return d === 1 ? UNO(IGUAL, 300 + q) : B.texto(B.responde(yo.num, yo.g, q, s)); M.dice(yo.m, q, s + 1); if (s) M.oye(q, s);
  if (s === NADA && M.sabe(q) === 2 && B.h(q, H.DECIR) >= 0) yo.cuento = q; return (d === 1 ? UNO(SABIA, 300 + q) + '|' : d === 2 && s === CIERTO ? UNO(MAL, 300 + q) + '|' : '') + B.texto(B.responde(yo.num, yo.g, q, s));
}
// al saludar: si la otra vez no supo, o lo conto mal, y ahora sabe, lo dice solo. Uno por vez
export function recuerdo() { if (!B || yo.m < 0) return ''; for (let i = 0; i < B.n.hechos; i++) { const d = M.dijo(yo.m, i); if ((d === 1 || d === 2) && yo.t <= B.h(i, H.HASTA) && M.lee(yo.m, M.R.DIA) !== (yo.t >> 2) + 1 && B.sabe(yo.num, yo.g, i, yo.t) === CIERTO) return contesta(i, null); } return ''; }
// la noticia que cuenta el que se pone a hablar: una que sabe y que uno todavia no oyo. -1 si no tiene
export function noticia(van) { if (!B || yo.m < 0) return -1; let m = -1, mv = -1; for (let i = 0; i < B.n.hechos; i++) { if (M.sabe(i) || B.h(i, H.DECIR) < 0 || yo.t < B.h(i, H.DESDE) || yo.t > B.h(i, H.HASTA) || B.sabe(yo.num, yo.g, i, yo.t) !== CIERTO) continue; const v = B.h(i, H.PESA) * 300 + revuelve(yo.id, 70 + i + van) * 500; if (v > mv) { mv = v; m = i; } } return m; }
export const cuenta = i => B.texto(B.h(i, H.DECIR));
export const termina = () => { if (yo.m < 0) return; M.pone(yo.m, M.R.VECES, M.lee(yo.m, M.R.VECES) + 1); M.pone(yo.m, M.R.DIA, (yo.t >> 2) + 1); M.guarda(); };
export const ya = n => !!(M.lee(yo.m, M.R.PREG) >> n & 1), marca = n => { if (yo.m >= 0) M.pone(yo.m, M.R.PREG, M.lee(yo.m, M.R.PREG) | 1 << n); }, confianza = v => { if (v !== undefined && yo.m >= 0) M.pone(yo.m, M.R.CONF, v); return M.lee(yo.m, M.R.CONF); };
export const oye = (i, como) => { const si = M.oye(i, como); if (si) M.guarda(); return si; };
// para la libreta
export const notas = (p, t) => { const m = B ? M.busca(numero(p.id)) : -1, S = []; if (m < 0) return S; const v = p.clave || p.libro && p.libro !== 'tiendas' ? -1 : B.vida(numero(p.id), grupos(p)); if (v >= 0 && M.lee(m, M.R.VIDA)) S.push(B.texto(B.v(v, V.NOTA))); for (let i = 0; i < B.n.hechos; i++) if (M.dijo(m, i) === 3 && B.sabe(numero(p.id), grupos(p), i, t) === CIERTO) S.push(B.texto(B.h(i, H.NOTA))); return S; };
export const seCuenta = () => { const S = []; if (B) for (let i = B.n.hechos - 1; i >= 0; i--) if (M.sabe(i)) S.push(M.sabe(i) === 2 ? B.texto(B.h(i, H.NOTA)) : `Me lo contaron confuso: ${B.texto(B.h(i, H.PREG))}`); return S; };
