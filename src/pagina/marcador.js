// Lo que se ve jugando: la brujula (la dibuja guia.js), la hora con el sol o la luna, el mapa chico, con quien se puede hablar y los avisos.
// Los nombres aparecen cuando algo cambia y se van solos: queda el dibujo. No hace nada por cuadro.
import { crea, ad } from './papel.js';
const $ = id => document.getElementById(id), SOL = { amanecer: 'sol-amanecer', manana: 'sol-manana', atardecer: 'sol-atardecer', noche: 'luna' }, DURA = 7000, TECLAS = [['W A S D', 'Caminar'], ['M', 'Mapa'], ['L', 'Libreta'], ['Esc', 'Pausa']];
const tecla = t => crea('kbd', { clase: 'tecla', textContent: t });

export function marcador({ E }) {
  const sol = crea('i'), hora = crea('b'), lugar = crea('span'), aviso = crea('span'), fps = crea('span'), dice = crea('span'), clic = crea('p', { id: 'mr-clic' }, tecla('Clic'), 'Mirar con el mouse'); let tq = 0, ta = 0, tt = 0;
  const raiz = crea('div', { id: 'marcador' }, crea('div', { id: 'guia' }, crea('canvas', { id: 'brujula', role: 'img', 'aria-label': 'Brújula' }), crea('p', { id: 'br-destino' })), crea('output', { id: 'mr-fps' }, fps, ' ', crea('small', { textContent: 'por segundo' })),
    clic, crea('button', { id: 'hablar', type: 'button' }, tecla('E'), dice), crea('p', { id: 'mr-aviso', role: 'status' }, crea('i'), aviso), crea('div', { id: 'mr-hora' }, sol, crea('div', {}, hora, lugar)),
    crea('div', { id: 'mr-teclas' }, ...TECLAS.map(([t, q]) => crea('span', {}, ...t.split(' ').map(tecla), q))), crea('div', { id: 'mr-mapa' }, crea('canvas', { id: 'mapa', width: 340, height: 340, 'aria-label': 'Mapa chico' }), ad('estrella'))); document.body.append(raiz);
  const muestra = () => { raiz.classList.remove('quieto'); clearTimeout(tq); if (E.reloj !== 'siempre') tq = setTimeout(() => raiz.classList.add('quieto'), DURA); };
  return {
    momento({ id, t }) { sol.style.setProperty('--m', `url(${new URL(`../../recursos/interfaz/${SOL[id]}-2.svg`, import.meta.url)})`); hora.textContent = t; document.body.classList.toggle('noche', id === 'noche'); muestra(); },
    lugar(t) { if (lugar.textContent !== t) { lugar.textContent = t; if (t) muestra(); } },
    habla(t) { $('hablar').classList.toggle('on', !!t); if (t) dice.textContent = t; },
    avisa(t, queda) { const a = $('mr-aviso'); clearTimeout(ta); a.classList.toggle('on', !!t); if (t) aviso.textContent = t; if (t && !queda) ta = setTimeout(() => a.classList.remove('on'), 4000); }, // queda: hasta el proximo aviso
    clic(si) { clic.classList.toggle('on', si); }, fps(v) { fps.textContent = v; },
    teclas() { const a = $('mr-teclas'); if (!E.recuerda) return; a.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => a.classList.remove('on'), 12000); }, // al empezar
    ajusta() { $('guia').hidden = !E.brujula; $('mr-mapa').hidden = !E.mapa; $('mr-hora').hidden = E.reloj === 'nunca'; $('mr-fps').hidden = !E.fps; if (!E.recuerda) $('mr-teclas').classList.remove('on'); muestra(); }, muestra,
  };
}
