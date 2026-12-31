// Un personaje es una receta: que cuerpo, que cabeza, que lleva puesto, los rasgos y los colores. Es chica: entera viaja en la direccion, despues del #
//   { n: nombre, q: de quien son el cuerpo y la ropa, cab: de quien es la cabeza, pelo, pan: pañuelo, som: sombrero, man: con el rebozo o el poncho puesto, r: rasgos, c: colores }
// Un color que no esta es el que trae el modelo.
import { RASGOS } from '../cara/rasgos.js';
export const QUIENES = { senora: 'La de mantilla', mujer: 'La del rebozo', negra: 'La del pañuelo', hombre: 'El del sombrero', paisano: 'El del poncho', negro: 'El de la chaqueta', senor: 'El señor de levita', forastero: 'El forastero' };
export const MUJERES = new Set(['senora', 'mujer', 'negra']), CON_PANO = new Set([...MUJERES, 'hombre', 'paisano']); // con rebozo, mantilla, chal o poncho: se lo puede sacar
export const PEINADOS = { rodete: 'Rodete con rulos', trenza: 'Trenza recogida', braid01: 'Trenza larga', ponytail01: 'Coleta', short01: 'Hasta la oreja', short02: 'Corto peinado', short03: 'Muy corto', short04: 'Corto revuelto', mota: 'Mota', nada: 'Sin pelo' };
export const PANUELOS = { '': 'Sin pañuelo', hombre: 'A rayas', paisano: 'Colorado', negra: 'Atado' }, SOMBREROS = { '': 'Sin sombrero', hombre: 'De ala ancha', senor: 'Galera' };
// lo que se tiñe en cada cuerpo, y como se llama
const M_ = { camisa: 'Blusa', abajo: 'Pollera' }, H_ = { camisa: 'Camisa', abajo: 'Pantalón' };
export const PRENDAS = {
  senora: { ...M_, manto: 'Mantilla', botas: 'Zapatos' }, mujer: { ...M_, manto: 'Rebozo', botas: 'Zapatos' }, negra: { ...M_, manto: 'Chal' }, hombre: { ...H_, manto: 'Poncho', botas: 'Botas' }, paisano: { ...H_, manto: 'Poncho' },
  negro: { ...H_, manto: 'Chaqueta' }, senor: { ...H_, manto: 'Levita', chaleco: 'Chaleco', corbatin: 'Corbatín', botas: 'Botas' }, forastero: { ...H_, manto: 'Saco', chaleco: 'Chaleco', corbatin: 'Corbatín', botas: 'Botas' } };
// como es cada cabeza de fabrica
const CABEZAS = {
  senora: { pelo: 'rodete', c: { pelo: '#2b1a10', ojos: '#5c3822' } }, mujer: { pelo: 'trenza', c: { pelo: '#32251b', ojos: '#5c3822' } }, negra: { pelo: 'mota', pan: 'negra', c: { pelo: '#272220', ojos: '#3a2114' } },
  hombre: { pelo: 'short04', pan: 'hombre', som: 'hombre', c: { pelo: '#3f342f', ojos: '#5c3822' } }, paisano: { pelo: 'short04', pan: 'paisano', c: { pelo: '#3f342f', ojos: '#3a2114' } }, negro: { pelo: 'mota', c: { pelo: '#272220', ojos: '#3a2114' } },
  senor: { pelo: 'short02', som: 'senor', c: { pelo: '#655f59', ojos: '#5d7080' } }, forastero: { pelo: 'ponytail01', c: { pelo: '#42352b', ojos: '#6f5a34' } } };
const ROPAS = { senora: { camisa: '#5f7892', abajo: '#5f7892', manto: '#7a4a35' }, mujer: { manto: '#6b5f45' } }; // las mismas telas que en el juego, menos la señora: ahi va toda de negro, y el negro no deja ver los pliegues
export const deCabeza = q => ({ cab: q, pelo: CABEZAS[q].pelo, pan: CABEZAS[q].pan ?? '', som: CABEZAS[q].som ?? '', c: { ...CABEZAS[q].c } });
export const deFabrica = q => { const h = deCabeza(q); return { n: QUIENES[q], q, ...h, man: true, r: {}, c: { piel: 0, brillo: .35, ...h.c, ...ROPAS[q] } }; };
export const COLORES_ROPA = ['camisa', 'abajo', 'manto', 'chaleco', 'corbatin', 'botas', 'pan', 'som'];

// Lo que llega de afuera (un enlace, lo guardado) se revisa: solo lo que existe, numeros entre -1 y 1 y colores bien escritos
const COLOR = /^#[0-9a-f]{6}$/i, entre = (x, a, b) => Math.max(a, Math.min(b, Number(x) || 0));
export function revisa(x) {
  const q = Object.hasOwn(QUIENES, x?.q) ? x.q : 'senora', R = deFabrica(q), de = (k, L) => { if (typeof x?.[k] === 'string' && Object.hasOwn(L, x[k])) R[k] = x[k]; };
  if (typeof x?.n === 'string' && x.n.trim()) R.n = x.n.trim().slice(0, 40); de('cab', QUIENES); de('pelo', PEINADOS); de('pan', PANUELOS); de('som', SOMBREROS); if (x?.man === false && CON_PANO.has(q)) R.man = false;
  for (const { id, menos } of RASGOS) { const v = entre(x?.r?.[id], menos ? -1 : 0, 1); if (v) R.r[id] = v; }
  const c = x?.c ?? {}; R.c.piel = entre(c.piel, 0, 1); if (c.brillo !== undefined) R.c.brillo = entre(c.brillo, 0, 1); for (const k of ['pelo', 'ojos', ...COLORES_ROPA]) if (COLOR.test(c[k])) R.c[k] = c[k]; else if (x?.q && c[k] === null) R.c[k] = null;
  if (!x?.q && x) { if (COLOR.test(c.vestido)) R.c.camisa = R.c.abajo = c.vestido; if (COLOR.test(c.rebozo)) R.c.manto = delRebozoViejo(c.rebozo); } // las que se guardaron en cara.html, cuando la señora era la unica
  return R;
}
// antes el color del rebozo se multiplicaba por cinco sobre el encaje negro. Ahora es, directamente, el color que se ve
function delRebozoViejo(h) { const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, ida = v => Math.round(255 * Math.min(1, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); return '#' + [[1, 0x2b], [3, 0x2a], [5, 0x2d]].map(([i, m]) => ida(lin(parseInt(h.slice(i, i + 2), 16)) * 5 * lin(m)).toString(16).padStart(2, '0')).join(''); }

// ---------- guardar ----------
const CAJON = 'plaza-personajes'; export const guardados = () => { try { return JSON.parse(localStorage.getItem(CAJON)) ?? {}; } catch { return {}; } };
export const guarda = G => { try { localStorage.setItem(CAJON, JSON.stringify(G)); return true; } catch { return false; } };
export const direccion = R => location.origin + location.pathname + '#' + encodeURIComponent(JSON.stringify(R));
export const deLaDireccion = () => { try { return location.hash.length > 1 ? JSON.parse(decodeURIComponent(location.hash.slice(1))) : null; } catch { return null; } };
