// El panel con todos los parametros del dibujo. Se arma solo con la tabla de ajustes.js. Vive en el hilo principal.
// Al mover un control compara lo que trabajaban la placa y el hilo de dibujo en los dos segundos de antes con los dos de despues, y lo escribe al lado.
// Hay dos configuraciones, A y B: se toca la que esta activa, y la X salta de una a la otra sin moverse del lugar.
import { GRUPOS, AJUSTES, calcula, aTexto, deTexto } from '../ajustes.js';

const MUESTRAS = 4, ASIENTA = 900, RUIDO = .5; // medio segundo cada muestra; milisegundos hasta que se nota el cambio; por debajo de esto es ruido
const med = L => { const q = [...L].sort((a, b) => a - b), i = q.length >> 1; return q.length % 2 ? q[i] : (q[i - 1] + q[i]) / 2; }, con = (v, d) => v.toFixed(d).replace('.', ',');
const crea = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h); return e; };

export function panelFino({ E, caja, tactil, cambio }) {
  // E.ab: las dos configuraciones. E.calidad y E.toques son siempre los de la activa
  E.toques ??= {}; const copia = () => ({ calidad: E.calidad, toques: { ...E.toques } }), ab = E.ab?.a && E.ab?.b ? E.ab : (E.ab = { activa: 'a', a: copia(), b: copia() }); ab[ab.activa] = copia();
  const costo = { a: null, b: null }, filas = {}; let hist = [], espera = null, sucio = 0;
  const valor = () => calcula(E.calidad, E.toques, tactil);

  // ---------- los botones de arriba ----------
  const boton = (t, f, m = {}) => crea('button', { type: 'button', textContent: t, onclick: f, ...m }), bA = boton('A', () => salta('a')), bB = boton('B', () => salta('b')), nota = crea('p', { className: 'pf-nota' });
  const avisa = t => { nota.textContent = t; clearTimeout(avisa.t); avisa.t = setTimeout(pinta, 3500); };
  const copiar = boton('Copiar', async () => { const t = aTexto(E.calidad, E.toques); try { await navigator.clipboard.writeText(t); avisa('Copiado: ' + t); } catch { nota.textContent = t; } }), pegar = boton('Pegar', async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch { t = prompt('Pegá los ajustes') || ''; } const r = deTexto(t); if (!r) return avisa('Eso no parece un texto de ajustes.'); pon(r.calidad || E.calidad, r.toques); });
  const vuelve = boton('Volver a la calidad', () => pon(E.calidad, {}));
  caja.append(crea('div', { className: 'pf-ab' }, bA, bB), nota, crea('div', { className: 'pf-bot' }, copiar, pegar, vuelve));

  // ---------- un renglon por ajuste ----------
  for (const [t, L] of GRUPOS) {
    const g = crea('details', { className: 'pf-g' }, crea('summary', { textContent: t })); caja.append(g);
    for (const q of L) {
      const v = crea('b'), efecto = crea('small'), atras = boton('Volver', () => { const { [q.k]: _, ...resto } = E.toques; antesDe(q.k); E.toques = resto; aplica(); }, { className: 'pf-atras', title: 'Volver al valor de la calidad' }); let c;
      if (q.op) { c = crea('select'); for (const [x, n] of q.op) c.append(crea('option', { value: x, textContent: n })); } else if (q.de === 'si') c = crea('input', { type: 'checkbox' }); else c = crea('input', { type: 'range', min: q.de[0], max: q.de[1], step: q.de[2] });
      c.setAttribute('aria-label', q.n); c.addEventListener(c.type === 'range' ? 'input' : 'change', () => { antesDe(q.k); E.toques = { ...E.toques, [q.k]: q.de === 'si' ? +c.checked : +c.value }; aplica(); });
      const lb = crea('label', {}, crea('span', { textContent: q.n }), ...(c.type === 'range' ? [v, c] : [c])); g.append(crea('div', { className: 'pf-r' + (c.type === 'range' ? ' ran' : '') }, lb, crea('div', { className: 'pf-e' }, efecto, atras))); filas[q.k] = { q, c, v, efecto, atras };
    }
  }

  // ---------- lo que cambia ----------
  function aplica(todo) { ab[ab.activa] = copia(); sucio = performance.now(); pinta(); cambio(todo); }
  function pon(calidad, toques) { E.calidad = calidad; E.toques = { ...toques }; espera = null; hist = []; costo[ab.activa] = null; for (const f of Object.values(filas)) f.efecto.textContent = ''; aplica(true); }
  function salta(a = ab.activa === 'a' ? 'b' : 'a') { if (a === ab.activa) return; ab[ab.activa] = copia(); ab.activa = a; E.calidad = ab[a].calidad; E.toques = { ...ab[a].toques }; espera = null; hist = []; for (const f of Object.values(filas)) f.efecto.textContent = ''; aplica(true); }
  function pinta() {
    const o = valor(), base = calcula(E.calidad, {}, tactil); bA.setAttribute('aria-pressed', ab.activa === 'a'); bB.setAttribute('aria-pressed', ab.activa === 'b'); for (const [b, a] of [[bA, 'a'], [bB, 'b']]) b.textContent = a.toUpperCase() + (costo[a] ? `: ${con(costo[a].placa, 1)} ms` : '');
    nota.textContent = 'Tocás la ' + ab.activa.toUpperCase() + '. Con la X saltás a la otra. El número es lo que tarda la placa en un cuadro.'; vuelve.disabled = !Object.keys(E.toques).length;
    for (const { q, c, v, atras } of Object.values(filas)) { const x = o[q.k]; if (q.de === 'si') c.checked = !!x; else c.value = x; v.textContent = con(x, Number.isInteger(x) ? 0 : x * 10 % 1 ? 2 : 1) + (q.u ? (q.u === '%' ? '%' : ' ' + q.u) : ''); atras.hidden = E.toques[q.k] === undefined || base[q.k] === x; }
  }

  // ---------- cuanto cuesta cada cambio ----------
  function antesDe(k) { if (espera?.k === k) { espera.t = performance.now(); espera.n = []; return; } if (espera) filas[espera.k].efecto.textContent = ''; // dos cambios encimados no se pueden separar
    espera = { k, t: performance.now(), n: [], antes: hist.length >= 2 ? { placa: med(hist.map(h => h.placa)), hilo: med(hist.map(h => h.hilo)) } : null }; hist = []; filas[k].efecto.textContent = espera.antes ? 'Midiendo…' : ''; }
  function muestra({ placa, hilo }) { // dos veces por segundo
    const n = performance.now(); if (n - sucio < ASIENTA) return; hist.push({ placa, hilo }); if (hist.length > MUESTRAS) hist.shift(); if (hist.length === MUESTRAS && placa >= 0) { costo[ab.activa] = { placa: med(hist.map(h => h.placa)) }; for (const [b, a] of [[bA, 'a'], [bB, 'b']]) b.textContent = a.toUpperCase() + (costo[a] ? `: ${con(costo[a].placa, 1)} ms` : ''); }
    if (!espera || !espera.antes) return; espera.n.push({ placa, hilo }); if (espera.n.length < MUESTRAS) return;
    const d = q => med(espera.n.map(h => h[q])) - espera.antes[q], dice = (n, v) => Math.abs(v) < RUIDO ? `${n} igual` : `${n} ${v > 0 ? '+' : '−'}${con(Math.abs(v), 1)} ms`; filas[espera.k].efecto.textContent = placa < 0 ? dice('Hilo', d('hilo')) : `${dice('Placa', d('placa'))}, ${dice('hilo', d('hilo'))}`; espera = null; }
  pinta();
  return { muestra, salta, pinta, pon, calidad: c => pon(c, {}), toca: (k, v) => { antesDe(k); E.toques = { ...E.toques, [k]: v }; aplica(); }, efecto: k => filas[k].efecto.textContent };
}
