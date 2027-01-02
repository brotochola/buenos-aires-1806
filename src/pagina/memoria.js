// Lo que cada vecino se acuerda del que juega. 24 bytes por persona, en arrays de numeros que se reservan una sola vez; se guardan en localStorage al terminar una charla, y nada mas que entonces.
// Lo que los vecinos saben del mundo no esta aca: se calcula (mundo/vida/dichos.js). Aca esta lo que ya le dijeron a uno, para no repetirlo y para poder corregirse.
const TOPE = 640, ANCHO = 24, LLAVE = (self.PARTIDA || 'plaza1806') + '-memoria', HECHOS = 64;
export const R = { VECES: 0, PREG: 1, CONF: 2, VIDA: 3, SUCESO: 4, DIA: 5, HECHO: 6 }; // VIDA: cuantos pasos de su vida ya conto. SUCESO: lo ultimo que uno le hizo. DIA: el ultimo dia que hablaron, mas uno. Desde HECHO, dos bits por hecho: 0 no hablaron, 1 dijo que no sabia, 2 lo conto mal, 3 lo conto bien
const num = new Int32Array(TOPE), dat = new Uint8Array(TOPE * ANCHO), oido = new Uint8Array(HECHOS); let n = 0; // oido: que sabe el que juega de cada hecho. 0 nada, 1 oyo algo, 2 lo sabe
const lugar = q => { for (let i = 0; i < n; i++) if (num[i] === q) return i; return -1; };
export const busca = lugar;
export function abre(q) { let i = lugar(q); if (i >= 0) return i; if (n < TOPE) i = n++; else { i = 0; for (let k = 1; k < n; k++) if (dat[k * ANCHO + R.DIA] < dat[i * ANCHO + R.DIA]) i = k; dat.fill(0, i * ANCHO, (i + 1) * ANCHO); } /* lleno: se olvida el que hace mas que no se ve */ num[i] = q; return i; }
export const lee = (i, c) => i < 0 ? 0 : dat[i * ANCHO + c], pone = (i, c, v) => { dat[i * ANCHO + c] = Math.min(255, v); };
export const dijo = (i, h) => i < 0 ? 0 : dat[i * ANCHO + R.HECHO + (h >> 2)] >> (h & 3) * 2 & 3, dice = (i, h, v) => { const o = i * ANCHO + R.HECHO + (h >> 2), s = (h & 3) * 2; dat[o] = dat[o] & ~(3 << s) | v << s; };
export const sabe = h => oido[h], oye = (h, v) => { if (v <= oido[h]) return false; oido[h] = v; return true; };
export const cuantos = () => n;
const aTexto = u => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }, deTexto = (t, u) => { const s = atob(t); for (let i = 0; i < s.length && i < u.length; i++) u[i] = s.charCodeAt(i); return s.length; };
export const guarda = () => { try { localStorage.setItem(LLAVE, [aTexto(oido), aTexto(new Uint8Array(num.buffer, 0, n * 4)), aTexto(dat.subarray(0, n * ANCHO))].join('.')); } catch { } };
export const olvida = () => { n = 0; num.fill(0); dat.fill(0); oido.fill(0); guarda(); };
try { const t = localStorage.getItem(LLAVE); if (t) { const [a, b, c] = t.split('.'); deTexto(a, oido); n = deTexto(b, new Uint8Array(num.buffer)) >> 2; deTexto(c, dat); } } catch { n = 0; }
