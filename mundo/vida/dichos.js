// Lo que saben, cuentan y conversan los vecinos. Lo usan dos hilos: la pagina (preguntas y memoria, src/pagina/temas.js) y el dibujo (las charlas que se leen sobre las cabezas, src/dibujo/dichos.js).
// Los textos estan en recursos/dichos/*.txt y se hornean en dichos.bin (dichos_hornear.mjs). Un texto recien se vuelve letras cuando alguien lo dice.
// Quien sabe que NO se guarda en ningun lado: se calcula cada vez, con el numero de la persona y el del hecho, y da siempre lo mismo.
import { revuelve } from './vecinos.js';
export const GRUPOS = { pueblo: 1, rico: 2, negro: 4, mujer: 8, hombre: 16, campo: 32, puerto: 64, venta: 128, tienda: 256, pulperia: 512, cabildo: 1024 };
export const FOCOS = ['todos', 'puerto', 'campo', 'cabildo', 'rico', 'pueblo', 'negro', 'venta'];
export const TABLAS = { hechos: 13, respuestas: 4, charlas: 11, renglones: 2, vidas: 7, pasos: 2 }; // cuantos numeros tiene cada fila
export const ANCHO = 34; // letras por renglon, encima de una cabeza
export const H = { DESDE: 0, HASTA: 1, FOCO: 2, LLEGA: 3, TUERCE: 4, ABRE: 5, PESA: 6, PREG: 7, OTRA: 8, NOTA: 9, DECIR: 10, R0: 11, NR: 12 }, C = { DESDE: 0, HASTA: 1, MOM: 2, ASI: 3, ANO: 4, BSI: 5, BNO: 6, HECHO: 7, COMO: 8, L0: 9, NL: 10 }, V = { SI: 0, NO: 1, PREG: 2, OTRA: 3, NOTA: 4, P0: 5, NP: 6 };
export const NADA = 0, TORCIDO = 1, CIERTO = 2;
// cuantos momentos del dia tarda en llegar una noticia desde donde se supo primero (fila) hasta cada clase de gente (columna, en el orden de GRUPOS)
//                        pueblo rico negro mujer hombre campo puerto venta tienda pulperia cabildo
const TARDA = Uint8Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, /* todos */
  4, 6, 3, 9, 9, 10, 0, 2, 4, 2, 5, /* puerto: del rio a la plaza, y de la plaza a las casas */   5, 7, 5, 9, 9, 0, 6, 3, 5, 3, 5, /* campo */
  5, 3, 5, 9, 9, 10, 7, 4, 3, 4, 0, /* cabildo */   5, 0, 3, 9, 9, 11, 7, 4, 2, 5, 2, /* rico: los que sirven la mesa oyen antes que el pueblo */
  0, 4, 2, 9, 9, 8, 3, 1, 2, 1, 4, /* pueblo */   3, 4, 0, 9, 9, 7, 1, 1, 3, 3, 5, /* negro */   1, 4, 1, 9, 9, 6, 2, 0, 1, 1, 4 /* venta */);
const SUYO = Uint16Array.of(0, 64, 32, 1024, 2, 1, 4, 128); // el grupo que es dueño de cada foco

export const mezcla = (a, b) => { let h = Math.imul(a ^ Math.imul(b + 1, 0x9E3779B1), 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); return (h ^ h >>> 16) & 0x3FFFFFFF; }; // 30 bits: un entero mas grande el navegador lo guarda en un objeto, y eso es basura
export const numero = id => (revuelve(id, 11) * 0x40000000) | 0; // el de cada persona
const COLOR = ['#ffd98a', '#ffb38f', '#b9e3a0', '#a8d8ef', '#f3b6c8', '#dcc8ff']; export const voz = id => COLOR[Math.floor(revuelve(id, 3) * COLOR.length)]; // cada uno habla siempre de su color
// a que grupos pertenece. p: lo que devuelve persona()
export function grupos(p) {
  const r = p.rol, q = p.que || ''; let g = p.clase === 'rico' ? 2 : p.clase === 'negro' ? 4 : 1; g |= p.s ? 8 : 16; if (r === 'campo') g |= 32; if (r === 'pesca' || q === 'lavandera' || /pescador|lavandera|marinero|barraca/.test(p.oficio || '')) g |= 64;
  if (/^(piso|puesto|carne|pesca|aves)$/.test(r) || /vende|mazamorrera|achuradora|velera|cigarrera|lechero|leñatero/.test(p.oficio || '')) g |= 128; if (r === 'tienda') g |= 256; if (r === 'pulperia' || /pulper/.test(p.oficio || '')) g |= 512; if (r === 'cabildo' || p.oficio === 'escribano') g |= 1024; return g;
}

export function abre(sab) { // sab: el archivo entero, en memoria compartida
  const nT = Object.keys(TABLAS).length, cab = new Uint32Array(sab, 0, 2 + nT), D = new Uint32Array(sab, cab.byteLength, cab[0] + 1); let p = D.byteOffset + D.byteLength; const B = { n: {} }; Object.entries(TABLAS).forEach(([k, a], i) => { const n = cab[2 + i]; B[k] = new Int16Array(sab, p, n * a); B.n[k] = n; p += n * a * 2; });
  const letras = new Uint8Array(sab, p, cab[1]), paso = new Uint8Array(1024), lee = new TextDecoder(); // TextDecoder no lee memoria compartida: las letras de un texto pasan por aca
  const { hechos: HE, respuestas: RE, charlas: CH, renglones: RG, vidas: VI, pasos: PA } = B, nH = B.n.hechos, nC = B.n.charlas, HA = TABLAS.hechos, CA = TABLAS.charlas;
  B.texto = i => { if (i < 0) return ''; const a = D[i], n = D[i + 1] - a; for (let k = 0; k < n; k++) paso[k] = letras[a + k]; return lee.decode(paso.subarray(0, n)); };
  B.h = (i, c) => HE[i * HA + c]; B.c = (i, c) => CH[i * CA + c]; B.r = (i, c) => RG[i * 2 + c]; B.v = (i, c) => VI[i * 7 + c];
  // que sabe alguien de un hecho en un momento. t: dia * 4 + momento. No reserva memoria
  B.sabe = (num, g, i, t) => {
    const o = i * HA, desde = HE[o], foco = HE[o + 2]; if (t < desde) return NADA; if (!foco) return CIERTO; const z = mezcla(num, i), suyo = (g & SUYO[foco]) !== 0; let d = 15; for (let k = 0; k < 11; k++) if (g >> k & 1 && TARDA[foco * 11 + k] < d) d = TARDA[foco * 11 + k];
    if ((z & 127) * 100 >> 7 >= (suyo ? 50 + (HE[o + 3] >> 1) : HE[o + 3])) return NADA; // nunca se entera: cuando se lo preguntan, es la primera vez que lo oye
    const llega = desde + d + (suyo ? 0 : (z >>> 7 & 3)); if (t < llega) return NADA; return (z >>> 9 & 127) * 100 >> 7 < (suyo ? HE[o + 4] >> 2 : HE[o + 4]) && t < llega + 12 ? TORCIDO : CIERTO; // a los tres dias la version torcida ya se corrigio
  };
  // la respuesta: entre las de ese grupo, la mas parecida a el. como: NADA, TORCIDO o CIERTO
  B.responde = (num, g, i, como) => { const a = HE[i * HA + 11], n = HE[i * HA + 12]; let m = -1, mv = -1; for (let k = a; k < a + n; k++) { const si = RE[k * 4 + 1]; if (RE[k * 4] !== como || (si & g) !== si || RE[k * 4 + 2] & g) continue; const v = (si ? 1024 : 0) + (mezcla(num, i * 31 + k) & 1023) + (si ? 0 : 300); if (v > mv) { mv = v; m = RE[k * 4 + 3]; } } return m; };
  // la vida que le toca a cada uno, y por que paso va
  B.vida = (num, g) => { let m = -1, mv = -1; for (let i = 0; i < B.n.vidas; i++) { const si = VI[i * 7]; if ((si & g) !== si || VI[i * 7 + 1] & g) continue; const v = mezcla(num, 900 + i); if (v > mv) { mv = v; m = i; } } return m; };
  B.paso = (v, d) => { let k = -1; const a = VI[v * 7 + 5], n = VI[v * 7 + 6]; while (k + 1 < n && PA[(a + k + 1) * 2] <= d) k++; return k; }; B.dice = (v, k) => PA[(VI[v * 7 + 5] + k) * 2 + 1];
  // las charlas que pueden darse hoy a esta hora. Se arma cuando cambia el momento, no en cada cuadro
  const hoy = new Uint16Array(nC), usada = new Uint8Array(nC); let nHoy = 0, ahora = -1; B.momento = t => { if (t === ahora) return; if (t >> 2 !== ahora >> 2) for (let i = 0; i < nC; i++) usada[i] >>= 1; ahora = t; nHoy = 0; for (let i = 0; i < nC; i++) { const o = i * CA; if (t >= CH[o] && t <= CH[o + 1] && CH[o + 2] >> (t & 3) & 1) hoy[nHoy++] = i; } };
  // que conversan dos. Devuelve la charla, o -1. B.vuelta queda en 1 si el que empieza es el segundo
  const cabe = (o, na, ga, gb) => (CH[o + 3] & ga) === CH[o + 3] && !(CH[o + 4] & ga) && (CH[o + 5] & gb) === CH[o + 5] && !(CH[o + 6] & gb) && (CH[o + 7] < 0 || B.sabe(na, ga, CH[o + 7], ahora) === CH[o + 8]);
  B.vuelta = 0; B.elige = (na, ga, nb, gb, suerte) => { let m = -1, mv = -1, w = 0; for (let k = 0; k < nHoy; k++) { const i = hoy[k], o = i * CA, a = cabe(o, na, ga, gb), b = cabe(o, nb, gb, ga); if (!a && !b) continue;
      const v = (mezcla(suerte, i) & 255) + - usada[i] * 160 + (CH[o + 1] - CH[o] < 60 ? 300 : 0) + (CH[o + 7] >= 0 ? 60 : 0) + (CH[o + 3] || CH[o + 5] ? 40 : 0); if (m < 0 || v > mv) { mv = v; m = i; w = a && b ? suerte & 1 : a ? 0 : 1; } } // primero lo de estos dias, despues lo de siempre; cuanto mas se oyo, mas atras
    if (m >= 0 && usada[m] < 200) usada[m]++; B.vuelta = w; return m; };
  B.hoy = () => nHoy; return B;
}
export async function trae(url) { const r = await fetch(url); if (!r.ok) throw new Error('No se pudo bajar dichos.bin'); const b = await r.arrayBuffer(), M = typeof SharedArrayBuffer === 'undefined' ? ArrayBuffer : SharedArrayBuffer, s = new M(b.byteLength); new Uint8Array(s).set(new Uint8Array(b)); return s; }
