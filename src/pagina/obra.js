// La depuracion, para los que hacen el juego: el plano del ingeniero, a la izquierda y con el juego andando al lado. Jugando no se ve (se abre con la T).
// O: { E, tactil, grupos, mide() -> los numeros de arriba, cambia(clave, valor), fino(), acciones, momento(id), fuentes, cosas, ir(vista), abre(si) }
//   cosas: [id, nombre, color de la fuente, de donde sale, desde que vista se ve]. grupos: [titulo, total(), [[nombre, lee(), es espera]]]. Los nombres se escriben una vez: despues cambian solo los numeros y las barras.
import { crea, ad } from './papel.js'; import { panelFino } from './panel.js'; import { MOMENTOS } from '../datos.js';
const LIMITE = 1000 / 60, SOL = { amanecer: 'sol-amanecer', manana: 'sol-manana', atardecer: 'sol-atardecer', noche: 'luna' }, n1 = (v, d) => v.toFixed(d).replace('.', ','), ms = v => n1(v, v < 10 ? 2 : 1);

export function obra(O) {
  const { E } = O, raiz = crea('aside', { id: 'obra', 'aria-label': 'Depuración' }); let abierto = false, cual = 0;
  const notaE = crea('em'), notaT = crea('span'), nota = crea('p', { clase: 'ob-nota' }, notaE, notaT), NOTA = ['Nota. ', 'pasá el mouse por cualquier cosa y acá se explica qué es.'];
  const conAyuda = (e, t) => { e.dataset.ayuda = t; return e; }; const explica = e => { const q = e.target.closest?.('[data-ayuda]'); notaE.textContent = q ? '' : NOTA[0]; notaT.textContent = q ? q.dataset.ayuda : NOTA[1]; }; raiz.addEventListener('pointerover', explica); raiz.addEventListener('focusin', explica);

  // ---------- A. los tiempos ----------
  const fps = crea('b'), cada = crea('p'), perfil = crea('canvas', { id: 'ob-perfil' }), filas = [], A = crea('div', { clase: 'lamina' });
  const fila = (n, lee, espera, total) => { const f = crea('div', { clase: 'ob-f' + (espera ? ' espera' : '') }, crea('span', { textContent: n }), crea('i'), crea('b')); filas.push({ f, v: f.lastChild, i: f.children[1], lee, antes: -1 }); return f; };
  const cuantos = conAyuda(crea('div', { clase: 'cuantos' }), ''); A.append(cuantos); cuantos.append(crea('div', {}, fps, crea('span', { innerHTML: 'cuadros<br>por segundo' })), conAyuda(perfil, 'Cuánto tardó cada cuadro. El que pasa la línea de puntos llegó tarde.'), cada);
  A.append(crea('div', { clase: 'escala' }, 'Escala de milisegundos', crea('i', {}, ...[0, 50, 100].map(p => crea('span', { style: `left:${p}%`, textContent: n1(p / 100 * LIMITE, p === 100 ? 1 : 0) }))), crea('span')));
  O.grupos.forEach(([t, total, L, ayuda], k) => { const v = crea('b'); filas.push({ v, lee: total, antes: -1 }); A.append(conAyuda(crea('section', { clase: 'ob-g' }, crea('h3', {}, crea('em', { textContent: 'abcdef'[k] }), t, v), ...L.map(([n, lee, e]) => fila(n, lee, e))), ayuda)); });

  // el perfil: una fila de numeros fija donde se pisa el mas viejo
  const N = 220, T = new Float32Array(N); let p = 0, g = null; const cuadro = v => { T[p] = v; p = (p + 1) % N; };
  function dibuja() {
    const W = perfil.clientWidth, H = perfil.clientHeight, q = Math.min(2, devicePixelRatio || 1); if (!W) return; if (perfil.width !== Math.round(W * q)) { perfil.width = Math.round(W * q); perfil.height = Math.round(H * q); g = perfil.getContext('2d'); } g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H);
    const y = v => H - 2 - Math.min(1, v / 34) * (H - 6), paso = W / (N - 1); g.beginPath(); g.moveTo(0, H); for (let i = 0; i < N; i++) g.lineTo(i * paso, y(T[(p + i) % N])); g.lineTo(W, H); g.closePath(); g.fillStyle = '#b4404a59'; g.fill(); g.save(); g.clip(); g.strokeStyle = '#7d243073'; g.lineWidth = 1; g.beginPath(); for (let x = -H; x < W; x += 7) { g.moveTo(x, H); g.lineTo(x + H, 0); } g.stroke(); g.restore();
    g.strokeStyle = '#1b1713'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < N; i++) g.lineTo(i * paso, y(T[(p + i) % N])); g.stroke(); g.setLineDash(RAYAS); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, y(LIMITE)); g.lineTo(W, y(LIMITE)); g.stroke(); g.setLineDash(NADA); g.fillStyle = '#1b1713'; g.font = `italic ${Math.round(H * .17)}px "IM Fell DW Pica", serif`; g.strokeStyle = '#efe6cf'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeText('- - -  60 por segundo', 2, H * .16); g.fillText('- - -  60 por segundo', 2, H * .16);
  } const RAYAS = [7, 5], NADA = [];

  // ---------- B. todos los parametros ----------
  const caja = crea('div', { id: 'perillas' }), B = crea('div', { clase: 'lamina' }, caja, crea('p', { id: 'diag', clase: 'pf-nota' })), fino = panelFino({ E, caja, tactil: O.tactil, cambio: () => O.fino?.() });
  conAyuda(caja.querySelector('.pf-ab'), 'Dos configuraciones para comparar: la A, de carmín, es lo hecho. La B, de amarillo, lo que se prueba.');

  // ---------- C. el mundo ----------
  const C = crea('div', { clase: 'lamina' }), vuelve = [], titulo = t => crea('p', { clase: 'ob-t', textContent: t }), pone = (k, v) => { O.cambia(k, v); pinta(); };
  const soles = MOMENTOS.map(m => conAyuda(crea('button', { type: 'button', onclick: () => O.momento(m.id) }, crea('i', { clase: 'ad', style: `--m:url(${new URL(`../../recursos/interfaz/${SOL[m.id]}.svg`, import.meta.url)})` }), m.n), `Pasa a ${m.n.toLowerCase()} con un fundido a negro. También con las teclas 1 a 4.`)); vuelve.push(() => MOMENTOS.forEach((m, i) => soles[i].setAttribute('aria-pressed', m.hora === E.hora)));
  const rango = (k, n, max, paso, u, ayuda) => { const r = crea('input', { type: 'range', min: 0, max, step: paso, 'aria-label': n }), v = crea('b'); r.oninput = () => pone(k, +r.value); vuelve.push(() => { r.value = E[k]; v.textContent = E[k] + u; }); return conAyuda(crea('label', { clase: 'ob-r' }, n, r, v), ayuda); };
  const tilde = (k, n, ayuda) => { const c = crea('input', { type: 'checkbox' }); c.onchange = () => pone(k, c.checked); vuelve.push(() => { c.checked = !!E[k]; }); return conAyuda(crea('label', { clase: 'ob-c' }, c, n), ayuda); };
  C.append(titulo('Momento del día'), crea('div', { clase: 'soles' }, ...soles), titulo('El tiempo y la gente'), rango('bruma', 'Bruma', 100, 1, '%', 'Cuánta niebla hay a lo lejos.'), rango('barro', 'Barro', 100, 1, '%', 'Cuán mojada está la tierra: más oscura y con más huellas.'), rango('luna', 'Luna', 100, 1, '%', 'Cuánta luz da la luna de noche.'), rango('gente', 'Gente', 400, 10, '', 'Cuántas personas hay en total.'), tilde('fiesta', 'Noche de luminarias en el Cabildo', 'Prende las velas de los balcones. Es de noche, así que cambia la hora.'),
    titulo('Qué es dato y qué es supuesto'), tilde('plano', 'El plano de 1867 sobre el piso', 'Dibuja el plano encima del suelo, para ver si las casas caen en su lugar.'), tilde('cierto', 'Pintar cada edificio según la fuente', 'Verde: hay plano o pintura. Amarillo: se dedujo. Rojo: supuesto.'), ...O.fuentes.map(([c, n]) => crea('p', { clase: 'ob-c', style: 'cursor:default;min-height:0;padding:.16em 0 .16em 1.7em' }, crea('i', { style: `background:${c}` }), n)),
    titulo('Edificio por edificio'), ...O.cosas.map(([, n, c, d, v]) => conAyuda(crea('button', { type: 'button', clase: 'ob-q', onclick: () => O.ir(v) }, crea('i', { style: `background:${O.fuentes[c][0]}` }), n), d + ' Un clic te lleva.')));

  // ---------- D. la camara ----------
  const Dd = crea('div', { clase: 'lamina' }, titulo('Moverse'), crea('div', { clase: 'ob-b' }, ...O.acciones.map(([t, f, ayuda, si]) => { const b = conAyuda(crea('button', { type: 'button', textContent: t, onclick: () => { f(); pinta(); } }), ayuda); if (si) vuelve.push(() => b.setAttribute('aria-pressed', !!si())); return b; })), titulo('El mapa'), tilde('aparece', 'Aparecer en cualquier lugar desde el mapa', 'Al tocar un lugar del mapa, la ficha suma el botón «Aparecer acá». Sin esto, el mapa solo marca a dónde ir caminando.'), titulo('A la vista'), tilde('fps', 'Cuadros por segundo, siempre', 'Deja el número arriba a la derecha aunque esto esté cerrado.'));

  const L = [A, B, C, Dd], letras = crea('div', { clase: 'letras', role: 'tablist' }, ...['Tiempos', 'Dibujo', 'Mundo', 'Cámara'].map((t, i) => crea('button', { type: 'button', role: 'tab', onclick: () => lamina(i) }, crea('b', { textContent: 'ABCD'[i] + '. ' }), t)));
  raiz.append(crea('header', {}, crea('h2', { textContent: 'Plano de la Obra' }), crea('p', { textContent: 'Depuración: para los que hacen el juego.' }), ad('estrella')), letras, ...L, nota); document.body.append(raiz);
  function lamina(i) { cual = i; L.forEach((l, j) => { l.hidden = j !== i; letras.children[j].setAttribute('aria-selected', j === i); }); pinta(); }
  function pinta() { for (const f of vuelve) f(); }
  function numeros() { // dos veces por segundo, y solo si se esta mirando
    if (!abierto || cual) return; const q = O.mide(); fps.textContent = n1(q.fps, 0); cada.textContent = `Uno cada ${n1(q.cada, 1)} ms, el peor ${n1(q.peor, 1)}. ${q.mas}`; cuantos.dataset.ayuda = q.ayuda; for (const x of filas) { const v = x.lee(); if (Math.abs(v - x.antes) < .005) continue; x.antes = v; x.v.textContent = v < 0 ? '–' : ms(v); x.i?.style.setProperty('--k', Math.min(1, v / LIMITE)); } dibuja();
  }
  function abre(si = !abierto) { abierto = si; document.body.classList.toggle('obra', si); O.abre?.(si); if (si) { pinta(); numeros(); } else if (raiz.contains(document.activeElement)) document.activeElement.blur(); }
  explica({ target: raiz }); lamina(0); return { abre, abierto: () => abierto, lamina, cuadro, numeros, pinta, fino };
}
