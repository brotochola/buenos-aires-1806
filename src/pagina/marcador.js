// Lo que se ve jugando: la hora con el sol o la luna, el mapa chico, con quien se puede hablar y los avisos. La brujula la dibuja guia.js.
// Los nombres aparecen cuando algo cambia y se van solos: queda el dibujo. No hace nada por cuadro.
const $ = id => document.getElementById(id), SOL = { amanecer: 'sol-amanecer', manana: 'sol-manana', atardecer: 'sol-atardecer', noche: 'luna' }, DURA = 7000;
export function marcador({ E }) {
  const raiz = $('marcador'), sol = $('mr-hora').firstElementChild, [hora, lugar] = $('mr-hora').lastElementChild.children; let tq = 0, ta = 0;
  const muestra = () => { raiz.classList.remove('quieto'); clearTimeout(tq); if (E.reloj !== 'siempre') tq = setTimeout(() => raiz.classList.add('quieto'), DURA); };
  return {
    momento({ id, t }) { sol.style.setProperty('--m', `url(${new URL(`../../recursos/interfaz/${SOL[id]}-2.svg`, import.meta.url)})`); hora.textContent = t; document.body.classList.toggle('noche', id === 'noche'); muestra(); },
    lugar(t) { if (lugar.textContent !== t) { lugar.textContent = t; muestra(); } },
    habla(t) { const b = $('hablar'); b.classList.toggle('on', !!t); if (t) b.lastElementChild.textContent = t; },
    avisa(t) { const a = $('mr-aviso'); a.lastElementChild.textContent = t; a.classList.add('on'); clearTimeout(ta); ta = setTimeout(() => a.classList.remove('on'), 4000); },
    ajusta() { $('guia').hidden = !E.brujula; $('mr-mapa').hidden = !E.mapa; $('mr-hora').hidden = E.reloj === 'nunca'; $('mr-teclas').hidden = !E.recuerda; $('mr-fps').hidden = !E.fps; muestra(); }, muestra,
  };
}
