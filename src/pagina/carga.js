// La pantalla de carga. Tapa todo hasta que el juego esta listo: fotos del juego que van pasando (postales.js), el nombre, lo que se esta haciendo ahora y una linea que se llena. Como se ve, en carga.css.
// Los otros dos hilos avisan { k: que parte, n, de: cuanto va de cuanto, ya: si termino }: el dibujo desde src/dibujo/carga.js, y la fisica.
import { pasa } from './postales.js';
const mb = n => (n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace('.', ','), cuantos = (n, de) => `${n} de ${de}`;
export const PARTES = [ // que parte, que se lee, cuanto ocupa en la linea, y como se escribe lo que va
  ['baja', 'Bajando los archivos', 3, (n, de) => `${mb(n)} de ${mb(de)} MB`],
  ['plaza', 'Levantando la plaza y las casas', 4],
  ['firme', 'Haciendo firmes el piso y las paredes', .5],
  ['campo', 'Armando el campo, de la plaza a Flores', 3],
  ['verde', 'Plantando árboles y yuyos', 1],
  ['cielo', 'Pintando el cielo', .5],
  ['materiales', 'Preparando los materiales en la placa de video', 7, cuantos],
  ['pulperia', 'Abriendo la pulpería', 1],
  ['gente', 'Vistiendo a la gente', 2, cuantos],
  ['carteles', 'Colgando los carteles', 1],
  ['ensayo', 'Probando que ande fluido', 2, n => `${n} cuadros por segundo`]];

const crea = (t, o = {}, ...h) => { const e = Object.assign(document.createElement(t), o); e.append(...h); return e; };
export function pantallaDeCarga(raiz, { base = './' } = {}) {
  const hace = crea('p', { className: 'hace' }), txt = document.createTextNode('Abriendo'), va = crea('span'), pie = crea('p', { className: 'pie' }), barra = crea('i'), linea = crea('div', { className: 'linea', role: 'progressbar', ariaLabel: 'Carga' }, barra); hace.append(txt, va);
  for (const p of [hace, pie]) p.style.margin = 0; raiz.prepend(crea('div', { className: 'abajo' }, crea('h1', {}, crea('img', { src: base + 'recursos/interfaz/titulo.webp', alt: 'La Reconquista: Buenos Aires 1806', width: 1600, height: 280, fetchPriority: 'high' })), crea('div', { className: 'renglon' }, hace, pie), linea));
  const fotos = pasa({ capa: raiz, pie, base }), total = PARTES.reduce((a, p) => a + p[2], 0), P = new Map(PARTES.map(([k, t, peso, escribe]) => [k, { t, peso, escribe, parte: 0, dice: '', anda: false }])); let lleno = 0;
  const tapados = [...document.body.children].filter(o => o !== raiz && !/^(SCRIPT|STYLE)$/.test(o.tagName) && !o.inert); for (const o of tapados) o.inert = true; // lo de atras no se toca, tampoco con el teclado
  return {
    fotos,
    avisa({ k, n, de, ya }) {
      const p = P.get(k); if (!p) return; p.anda = !ya; if (de && p.escribe) p.dice = p.escribe(n, de); p.parte = ya ? 1 : de ? Math.min(.98, n / de) : p.parte;
      let s = 0, q = null; for (const o of P.values()) { s += o.peso * o.parte; if (o.anda && !q) q = o; } lleno = Math.max(lleno, s / total); // nunca para atras: los materiales se van sumando mientras se carga
      barra.style.transform = `scaleX(${lleno.toFixed(3)})`; linea.ariaValueNow = Math.round(lleno * 100); if (q) { txt.data = q.t; va.textContent = q.dice; } // hay partes que van a la vez: se lee una sola, la primera de la lista que no termino
    },
    fin() { for (const o of tapados) o.inert = false; fotos.para(); raiz.classList.add('chau'); setTimeout(() => raiz.remove(), 1000); },
  };
}
