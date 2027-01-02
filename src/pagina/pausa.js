// La pausa: una portada impresa con lo que se puede hacer, y el cuaderno de la configuracion. Lo impreso es fijo, lo escrito a pluma es lo elegido.
// O: { lee(clave) -> valor, pone(clave, valor), menu: [[texto, que hacer]], lugar() y fecha() -> texto, abre(), cierra(sigue) }. sigue: si vuelve al juego, y no a otra pantalla. Corre en el hilo principal y no hace nada mientras esta cerrada.
import { SECCIONES, FABRICA } from './opciones.js'; import { crea, ad, orla, trazo } from './papel.js';
const RUEDO = 'M58 5C30 1 6 8 4 22 2 37 30 42 55 41 82 40 99 32 97 20 95 8 70 2 40 7', CRUZ = 'M3 4C10 11 18 19 27 27M26 2C18 11 10 19 2 28'; // los trazos de pluma

export function pausa(O) {
  const raiz = crea('div', { id: 'pausa', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pausa' }); let abierto = false, hoja = 'portada', actual = 0;

  // ---------- la portada ----------
  const pie = crea('span'), sitio = crea('em'), nav = crea('nav', {}, ...[...O.menu.slice(0, -1), ['Configuración', () => ve('cuaderno')], ...O.menu.slice(-1)].map(([t, f]) => crea('button', { type: 'button', onclick: f }, crea('span', {}, ad('manecilla'), t))));
  const portada = crea('section', { clase: 'hoja portada' }, orla('rombo'), orla('broche'), orla('cruceta'), crea('div', { clase: 'caja' }, crea('h1', { textContent: 'LA RECONQUISTA' }), crea('p', { clase: 'en', textContent: 'Buenos Aires' }), crea('p', { clase: 'anio', textContent: '1806.' }), crea('div', { clase: 'filete' }), nav, crea('div', { clase: 'filete abajo' }), crea('p', { clase: 'pie' }, sitio, pie)));

  // ---------- el cuaderno: a la izquierda el indice y la explicacion, a la derecha las opciones ----------
  const indice = crea('div', { clase: 'indice', role: 'tablist' }, ...SECCIONES.map((s, i) => crea('button', { type: 'button', role: 'tab', onclick: () => abreSeccion(i) }, ad('manecilla'), s.n, crea('span', { clase: 'puntos' }), `${i + 1}`)));
  const notaT = crea('b'), notaP = crea('p'), cabN = crea('p', { clase: 'num' }), cabT = crea('h2'), cabS = crea('p', { clase: 'sub' }), cuerpo = crea('div', { clase: 'renglones' });
  const cuaderno = crea('section', { clase: 'hoja cuaderno' },
    crea('div', { clase: 'pagina izq' }, crea('h2', { textContent: 'CONFIGURACIÓN' }), crea('p', { clase: 'que', textContent: 'que comprende la imagen, el sonido, la cámara, la pantalla y las teclas.' }), crea('div', { clase: 'filete' }), indice, crea('div', { clase: 'nota', 'aria-live': 'polite' }, notaT, notaP), crea('div', { clase: 'pie-hoja' }, crea('button', { type: 'button', onclick: () => ve('portada') }, crea('kbd', { clase: 'tecla', textContent: 'Esc' }), 'Volver'))),
    crea('div', { clase: 'pagina der' }, crea('header', { clase: 'cabeza' }, orla('rombo'), cabN, ad('llave'), cabT, cabS), cuerpo, crea('div', { clase: 'pie-hoja', style: 'margin-top:auto' }, crea('span'), crea('button', { type: 'button', onclick: fabrica }, 'Dejar esta página como venía'))));
  raiz.append(portada, cuaderno); document.body.append(raiz);

  const escribe = (q, v) => q.op ? (q.op.find(o => o[0] === v) || q.op[0])[1] : String(+(+v).toFixed(2)).replace('.', ',') + (q.u || '');
  const { lee, pone } = O;
  function renglon(q) { // un renglon: lo impreso, y el lugar donde se escribe
    const f = crea('div', { clase: 'op', tabIndex: 0 }, ad('manecilla'), crea('span', { textContent: q.n })); let pinta, mueve; f.onfocus = () => explica(q.n, q.ayuda); f.onmouseenter = () => { if (!cuerpo.contains(document.activeElement)) explica(q.n, q.ayuda); };
    if (q.op) { const d = crea('output', { clase: 'dijo' }), a = crea('button', { type: 'button', tabIndex: -1, 'aria-label': 'Anterior' }), b = crea('button', { type: 'button', tabIndex: -1, 'aria-label': 'Siguiente' }), cual = () => Math.max(0, q.op.findIndex(o => o[0] === lee(q.k))); mueve = s => { const i = cual() + s; if (q.op[i]) { pone(q.k, q.op[i][0]); pinta(); } }; a.onclick = () => mueve(-1); b.onclick = () => mueve(1); pinta = () => { const i = cual(); d.textContent = escribe(q, lee(q.k)); a.disabled = !i; b.disabled = i === q.op.length - 1; f.setAttribute('aria-valuetext', d.textContent); }; f.setAttribute('role', 'spinbutton'); f.append(crea('div', { clase: 'elige' }, a, d, b)); }
    else if (q.si) { const s = ['Sí', 'No'].map(t => crea('b', {}, t, trazo(RUEDO, '0 0 100 44'))); s.forEach((b, i) => b.onclick = () => { pone(q.k, !i); pinta(); }); mueve = d => { pone(q.k, d ? d < 0 : !lee(q.k)); pinta(); }; pinta = () => { s.forEach((b, i) => b.classList.toggle('si', !!lee(q.k) === !i)); f.setAttribute('aria-checked', !!lee(q.k)); }; f.setAttribute('role', 'switch'); f.append(crea('div', { clase: 'sino' }, ...s)); }
    else { const [a, b, p] = q.de, d = crea('output', { clase: 'dijo' }), r = crea('input', { type: 'range', min: a, max: b, step: p, tabIndex: -1, 'aria-label': q.n }), caja = crea('div', { clase: 'regla' }, r, trazo(CRUZ, '0 0 30 30')); mueve = s => { pone(q.k, Math.min(b, Math.max(a, +(lee(q.k) + s * p * Math.max(1, Math.round((b - a) / p / 40))).toFixed(3)))); pinta(); }; r.oninput = () => { pone(q.k, +r.value); pinta(); }; pinta = () => { const v = lee(q.k); r.value = v; caja.style.setProperty('--p', (v - a) / (b - a)); d.textContent = escribe(q, v); f.setAttribute('aria-valuenow', v); }; f.setAttribute('role', 'slider'); f.append(crea('div', { clase: 'mide' }, caja, d)); }
    f.setAttribute('aria-label', q.n); f.mueve = mueve; f.pinta = pinta; pinta(); return f;
  }
  const explica = (t, p) => { notaT.textContent = t; notaP.textContent = p; };
  function abreSeccion(i, foco) { actual = i; const s = SECCIONES[i]; [...indice.children].forEach((b, j) => b.setAttribute('aria-selected', j === i)); cabN.textContent = `Núm. ${i + 1}.`; cabT.textContent = s.n.toUpperCase(); cabS.textContent = s.sub; cuerpo.replaceChildren(...(s.L ? s.L.map(renglon) : [crea('div', { clase: 'almanaque' }, ...s.teclas.map(([t, q]) => crea('div', {}, crea('span', { textContent: q }), ...t.split(' ').map(x => crea('kbd', { clase: 'tecla', textContent: x })))))])); cuaderno.querySelector('.der .pie-hoja').style.visibility = s.L ? '' : 'hidden'; explica(s.L ? s.L[0].n : s.n, s.L ? s.L[0].ayuda : s.ayuda); if (foco) (cuerpo.querySelector('.op') || indice.children[i]).focus(); }
  function fabrica() { for (const q of SECCIONES[actual].L || []) pone(q.k, FABRICA[q.k]); pinta(); }
  function pinta() { for (const f of cuerpo.children) f.pinta?.(); } // cuando algo cambio por otro lado

  // ---------- abrir, cerrar y las teclas ----------
  function ve(h) { hoja = h; raiz.dataset.hoja = h; if (h === 'cuaderno') abreSeccion(actual, true); else { sitio.textContent = O.lugar().toUpperCase(); pie.textContent = O.fecha(); nav.children[abierto === 'volvio' ? O.menu.length - 1 : 0].focus(); } abierto = h === 'cuaderno' ? 'volvio' : true; }
  function abre(h = 'portada') { abierto = true; document.body.classList.add('menu'); atras(true); O.abre?.(); ve(h); }
  function cierra(sigue = true) { abierto = false; document.body.classList.remove('menu'); atras(false); document.activeElement?.blur(); O.cierra?.(sigue); }
  const atras = si => { const m = document.getElementById('marcador'); if (m) m.inert = si; }; // lo de atras no se toca con el menu abierto
  function tecla(e) { // devuelve si la uso
    const c = e.code, d = c === 'ArrowDown' || c === 'KeyS' ? 1 : c === 'ArrowUp' || c === 'KeyW' ? -1 : 0, l = c === 'ArrowRight' || c === 'KeyD' ? 1 : c === 'ArrowLeft' || c === 'KeyA' ? -1 : 0;
    if (c === 'Escape') { if (!e.repeat) hoja === 'cuaderno' ? ve('portada') : cierra(); return true; } const foco = document.activeElement, corre = L => { const i = L.indexOf(foco); L[(i + d + L.length) % L.length]?.focus(); };
    if (hoja === 'portada') { if (d) { corre([...nav.children]); return true; } return false; }
    if (d && cuerpo.contains(foco)) { corre([...cuerpo.children]); return true; } if (d && indice.contains(foco)) { const i = (actual + d + SECCIONES.length) % SECCIONES.length; abreSeccion(i); indice.children[i].focus(); return true; }
    if (foco?.mueve && (l || c === 'Space' || c === 'Enter')) { foco.mueve(l); return true; } if (c === 'KeyQ' || c === 'Tab' && e.shiftKey || c === 'Tab') { abreSeccion((actual + (c === 'KeyQ' || e.shiftKey ? -1 : 1) + SECCIONES.length) % SECCIONES.length, true); return true; } return false;
  }
  abreSeccion(0); raiz.dataset.hoja = 'portada'; return { abre, cierra, tecla, ve, pinta, seccion: i => abreSeccion(i, true), abierto: () => !!abierto };
}
