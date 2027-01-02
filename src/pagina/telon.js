// La pantalla de carga nueva: fotos del juego que van pasando, el nombre, lo que se esta haciendo ahora y una linea que se llena. Habla el mismo idioma que carga.js, y cuando se apruebe la reemplaza.
//   const T = telon(raiz)    T.avisa({ k, n, de, ya })    T.fin()
import { PARTES } from './carga.js'; import { pasa } from './postales.js';
const crea = (t, o = {}, ...h) => { const e = Object.assign(document.createElement(t), o); e.append(...h); return e; };
export function telon(raiz, { base = './' } = {}) {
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
