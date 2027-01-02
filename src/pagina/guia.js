// Para saber donde se esta y para donde se va: la brujula de arriba, el mapa a pantalla completa (M) y el destino marcado.
// Corre en el hilo principal. El dibujo del mapa es mundo/mapa/mapa.svg tal cual sale de `node mundo/mapa/generar.mjs`: medidas, lugares y nombres se leen de ahi,
// asi que si el mapa cambia no hay nada que tocar aca. En el svg, 1 unidad = 1 metro, X = z del juego (este), Y = -x del juego (norte arriba).
import { SITIO } from '../rutas.js';
import { clamp } from '../datos.js';
const $ = id => document.getElementById(id), TAU = Math.PI * 2, GR = 180 / Math.PI;
const PUNTOS = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' };
export const rumbo = yaw => Math.atan2(-Math.cos(yaw), -Math.sin(yaw)); // desde el norte y hacia el este, como en una brujula
const vuelta = a => a - TAU * Math.round(a / TAU); // entre -180 y 180 grados
export const metros = d => d < 995 ? `${d < 100 ? Math.round(d) : Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.0', '').replace('.', ',')} km`;

const HTML = `<div id="mp-hoja" tabindex="0" aria-label="Mapa. Clic para elegir un lugar, flechas para moverlo"><div id="mp-capa"></div><div id="mp-yo"><svg viewBox="-19 -19 38 38"><path d="M0-17L12 13 0 6-12 13Z" fill="#b4404a" stroke="#1d140d" stroke-width="2.5" stroke-linejoin="round"/></svg></div></div>
<button id="mp-pin" type="button" aria-label="Quitar la marca" hidden><svg viewBox="0 0 36 48"><path d="M18 46C16 34 4 28 4 16a14 14 0 0 1 28 0c0 12-12 18-14 30Z" fill="#b4404a" stroke="#1d140d" stroke-width="2.5"/><circle cx="18" cy="16" r="5" fill="#ede2c8"/></svg></button>
<p id="mp-espera"></p><div class="marco"></div>
<div id="mp-arriba" class="mp"><h2>BUENOS AIRES, 1806</h2><button id="mp-aca" type="button">Dónde estoy</button><button id="mp-todo" type="button">Ver todo</button></div>
<button id="mp-cierra" class="mp" type="button"><kbd class="tecla">M</kbd>Volver al juego</button>
<div id="mp-ficha" class="mp" aria-live="polite" hidden><b id="mp-n"></b><p id="mp-d"></p><p id="mp-nota"></p><div id="mp-que"><button id="mp-aparece" type="button"><i class="ad manecilla"></i>Aparecer acá<kbd class="tecla">Enter</kbd></button><button id="mp-camina" type="button"><i class="ad manecilla"></i>Ir caminando</button><button id="mp-quita" type="button"><i class="ad manecilla"></i>Quitar la marca</button></div></div>
<div id="mp-pie" class="mp"><div id="mp-escala"></div><p>Clic en un lugar para elegirlo. Arrastrá para moverte, rueda para acercar.</p></div>
<div id="mp-zoom" class="mp"><button id="mp-mas" type="button" aria-label="Acercar">+</button><button id="mp-menos" type="button" aria-label="Alejar">−</button></div>`;

// O: { E, donde() -> [x, z], yaw(), aPie(), cambia(clave, valor), pausa(si), aparece(destino) }. aparece: saltar al lugar tocado en el mapa, si E.aparece. La brujula se dibuja en #brujula, que pone marcador.js
export function guia(O) {
  const { E } = O, destino = () => E.destino || null, lejosDe = () => { const d = destino(), [x, z] = O.donde(); return d ? Math.hypot(d.x - x, d.z - z) : 0; };
  if (E.destino && !(Number.isFinite(E.destino.x) && Number.isFinite(E.destino.z))) E.destino = null;

  // ---------- la brujula ----------
  const LETRA = '"IM Fell DW Pica", Georgia, serif', cv = $('brujula'), g = cv.getContext('2d'), rotulo = $('br-destino'), ABRE = 80 / GR, GRANDE = '400 23px ' + LETRA, CHICA = '400 18px ' + LETRA, GRADOS = '400 14px ' + LETRA; const ul = new Float64Array(6); let sucia = true, aCuanto = -1, texto = '', aviso = '', hastaCuando = 0; // se ven 80 grados para cada lado
  document.fonts?.ready.then(() => { sucia = true; }); const estrella = document.createElement('canvas'); estrella.width = estrella.height = 80; // la del norte, de un solo color
  { const im = new Image(); im.onload = () => { const g = estrella.getContext('2d'); g.drawImage(im, 0, 0, 80, 80); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f6ecd6'; g.fillRect(0, 0, 80, 80); sucia = true; }; im.src = SITIO + 'recursos/interfaz/estrella.svg'; }
  function brujula() {
    requestAnimationFrame(brujula); if (!cv.offsetWidth) return; const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(3, devicePixelRatio || 1), a = rumbo(O.yaw()), d = destino(), q = O.donde(), x = q[0], z = q[1], b = d ? Math.atan2(d.z - z, d.x - x) : 9;
    if (sucia || Math.abs(a - ul[0]) > 1e-4 || Math.abs(b - ul[1]) > 1e-3 || W !== ul[2] || H !== ul[3] || dpr !== ul[4]) { sucia = false; ul[0] = a; ul[1] = b; ul[2] = W; ul[3] = H; ul[4] = dpr; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } dibuja(W, H, dpr, a, d, b); cv.setAttribute('aria-label', 'Brújula: mirás al ' + PUNTOS[Math.round(((a * GR + 360) % 360) / 45) % 8 * 45]); }
    const l = performance.now() < hastaCuando ? -2 : d ? Math.round(lejosDe()) : -3; const n = l === -2 ? aviso : d?.n; if (l === aCuanto && n === texto) return; aCuanto = l; texto = n; rotulo.textContent = l === -2 ? aviso : d ? `${d.n || 'Tu marca'} · ${metros(l)}` : ''; // el texto se arma recien cuando cambia
  }
  function dibuja(W, H, dpr, a, d, b) {
    const U = H / 54; W /= U; H = 54; dpr *= U; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); // los numeros de abajo son para una tira de 54 de alto
    const px = W / 2 / ABRE, borde = u => clamp((1 - Math.abs(u) / (W / 2)) * 4, 0, 1); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = '#140b06'; g.shadowBlur = 5 * dpr;
    for (let q = Math.ceil((a - ABRE) * GR / 5) * 5; q <= (a + ABRE) * GR; q += 5) {
      const u = (q / GR - a) * px, n = (q % 360 + 360) % 360, P = PUNTOS[n], medio = n % 15 === 0; g.globalAlpha = borde(u); g.fillStyle = '#fff8ea'; const X = W / 2 + u; if (n === 0) g.drawImage(estrella, X - 10, -2, 20, 20); else g.fillRect(X - (P ? 1 : .5), 3, P ? 2 : 1, P ? 10 : medio ? 7 : 4);
      if (P) { g.font = P.length > 1 ? CHICA : GRANDE; g.fillText(P, X, 33); } else if (medio && W > 330) { g.globalAlpha *= .82; g.font = GRADOS; g.fillText(n, X, 29); }
    }
    g.globalAlpha = 1; g.fillStyle = '#ffd98a'; g.beginPath(); g.moveTo(W / 2 - 5, 0); g.lineTo(W / 2 + 5, 0); g.lineTo(W / 2, 7); g.fill();
    if (d) { const u = vuelta(b - a), fuera = Math.abs(u) > ABRE * .93, X = W / 2 + clamp(u, -ABRE * .93, ABRE * .93) * px; g.fillStyle = '#d4555f'; g.strokeStyle = '#fff8ea'; g.lineWidth = 1.5; g.beginPath(); // un rombo donde queda; si esta atras, una flecha en la punta
      if (fuera) { const s = Math.sign(u); g.moveTo(X + s * 8, 44); g.lineTo(X - s * 4, 37); g.lineTo(X - s * 4, 51); } else { g.moveTo(X, 37); g.lineTo(X + 7, 44); g.lineTo(X, 51); g.lineTo(X - 7, 44); } g.closePath(); g.fill(); g.shadowBlur = 0; g.stroke(); }
  }
  const avisa = t => { aviso = t; hastaCuando = performance.now() + 6000; };

  // ---------- el destino ----------
  function marca(d) { O.cambia('destino', d); sucia = true; ficha(); pone(); }
  setInterval(() => { const d = destino(); if (!d || abierto || !O.aPie()) return; const l = lejosDe(), r = d.r || 12; if (l > r + 5) d.fue = 1; else if (d.fue && l < r) { avisa(d.n ? `Llegaste: ${d.n}` : 'Llegaste a tu marca'); marca(null); } }, 300);

  // ---------- el mapa ----------
  const D = document.createElement('dialog'); D.id = 'mapon'; D.setAttribute('aria-label', 'Mapa de Buenos Aires en 1806'); D.innerHTML = HTML; document.body.append(D); const caja = $('mp-hoja'), capa = $('mp-capa'), yo = $('mp-yo'), pin = $('mp-pin'), MAS = 1.5; // el dibujo sobra media pantalla: al arrastrar se corre, y se vuelve a dibujar recien al soltar
  let abierto = false, svg = null, F = null, sombra = null, textos = [], limite = null, cx = 0, cy = 0, k = 1.6, base = null, kTexto = 0, tQuieto = 0, elegido = null, pidiendo = null;
  const ANCHO = () => caja.clientWidth, ALTO = () => caja.clientHeight, aPantalla = (x, z) => [ANCHO() / 2 + (z - cx) / k, ALTO() / 2 + (-x - cy) / k], aJuego = (px, py) => [-(cy + (py - ALTO() / 2) * k), cx + (px - ANCHO() / 2) * k];
  const trae = () => pidiendo ??= (async () => {
    const [t, ch, ca] = await Promise.all([fetch(SITIO + 'mundo/mapa/mapa.svg').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }), import('../../mundo/oeste/choques.js'), import('../../mundo/oeste/campo.js')]);
    sombra = capa.attachShadow({ mode: 'open' }); sombra.innerHTML = '<style>:host{display:block}svg{display:block;width:100%;height:100%}</style>' + t; // aparte del resto de la pagina: sus id y estilos no se mezclan
    svg = sombra.querySelector('svg'); const v = svg.viewBox.baseVal; F = { x: v.x, y: v.y, w: v.width, h: v.height }; svg.removeAttribute('width'); svg.removeAttribute('height'); svg.querySelector('#escala')?.remove(); limite = ch.limite;
    textos = [...svg.querySelectorAll('text')].map(t => [t, +t.getAttribute('font-size'), t.classList.contains('t1') ? 1 : t.classList.contains('m') ? 5 : t.classList.contains('t2') ? 2 : t.classList.contains('calle') ? 4 : 3, !!t.querySelector('textPath')]);
    const o = ca.OESTE, r = document.createElementNS('http://www.w3.org/2000/svg', 'path'); r.setAttribute('d', `M${F.x} ${F.y}H${F.x + F.w}V${-o.x1}H${F.x}ZM${F.x} ${-o.x0}H${F.x + F.w}V${F.y + F.h}H${F.x}ZM${F.x} ${-o.x1}H${o.z0}V${-o.x0}H${F.x}Z`); r.setAttribute('fill', '#38281a'); r.setAttribute('fill-opacity', '.34'); r.setAttribute('pointer-events', 'none'); svg.querySelector('#rotulos-calles, #rotulos')?.before(r); // hasta donde se puede caminar
    $('mp-espera').hidden = true;
  })().catch(e => { pidiendo = null; $('mp-espera').textContent = 'No se pudo abrir el mapa: ' + e.message + '. Cerralo y probá de nuevo.'; throw e; });

  function acota() { const W = ANCHO(), H = ALTO(); k = clamp(k, .12, Math.max(F.w / W, F.h / H)); const mx = Math.max(0, F.w / 2 - W * k * .3), my = Math.max(0, F.h / 2 - H * k * .3), X = F.x + F.w / 2, Y = F.y + F.h / 2; cx = clamp(cx, X - mx, X + mx); cy = clamp(cy, Y - my, Y + my); }
  function dibujaMapa() { // el dibujo de verdad: cuesta, por eso no va en cada movimiento
    clearTimeout(tQuieto); const w = ANCHO() * MAS * k, h = ALTO() * MAS * k; svg.setAttribute('viewBox', `${cx - w / 2} ${cy - h / 2} ${w} ${h}`); base = { x: cx, y: cy, k }; capa.style.transform = '';
    if (Math.abs(kTexto / k - 1) > .02) { kTexto = k; for (const [t, m, n, enLinea] of textos) { const px = m / k, lo = [0, 13, 14, 14, 12, 13][n], hi = [0, 60, 24, 22, 16, 22][n], ver = n === 1 ? k > 1.3 && px > 9 : n === 2 ? k < (enLinea ? 16 : 60) : n === 5 ? k < 6 : n === 3 ? k < 1.7 : k < .8; t.style.display = ver ? '' : 'none'; if (ver) t.setAttribute('font-size', clamp(px, lo, hi) * k); } } // los nombres quedan legibles a cualquier distancia
  }
  function pone(ya) {
    if (!abierto || !svg) return; acota(); const W = ANCHO(), H = ALTO(), tapa = base && Math.abs(cx - base.x) / k + W / 2 < W * MAS / 2 * base.k / k + 1 && Math.abs(cy - base.y) / k + H / 2 < H * MAS / 2 * base.k / k + 1 && base.k / k < 3;
    if (ya || !tapa) dibujaMapa(); else if (cx !== base.x || cy !== base.y || k !== base.k) { capa.style.transform = `translate(${(base.x - cx) / k}px,${(base.y - cy) / k}px) scale(${base.k / k})`; clearTimeout(tQuieto); tQuieto = setTimeout(dibujaMapa, 160); }
    const [x, z] = O.donde(), p = aPantalla(x, z); yo.style.transform = `translate(${p[0]}px,${p[1]}px) rotate(${rumbo(O.yaw())}rad)`;
    const d = destino(); pin.hidden = !d; if (d) { const q = aPantalla(d.x, d.z); pin.style.transform = `translate(${q[0]}px,${q[1]}px)`; }
    const L = [1, 2, 5].flatMap(a => [10, 100, 1000].map(b => a * b)).sort((a, b) => a - b), m = L.findLast(v => v / k < 150) || 10; $('mp-escala').style.width = m / k + 'px'; $('mp-escala').textContent = metros(m);
  }
  const zoom = (f, px = ANCHO() / 2, py = ALTO() / 2) => { if (!svg) return; const [x, z] = aJuego(px, py); k *= f; acota(); cx = z - (px - ANCHO() / 2) * k; cy = -x - (py - ALTO() / 2) * k; pone(); };
  const centra = (x, z, m) => { cx = z; cy = -x; if (m) k = m / ANCHO(); pone(true); };
  const lugarDe = o => { const r = o.getBoundingClientRect(), c = caja.getBoundingClientRect(), [x, z] = aJuego(r.left + r.width / 2 - c.left, r.top + r.height / 2 - c.top); return { x, z, r: Math.max(r.width, r.height) / 2 * k + 20 }; };
  // si el mapa cambio desde que se marco, la marca va adonde esta ahora ese lugar
  const acomoda = () => { const d = destino(); if (!d?.lugar) return; const o = sombra.getElementById(d.lugar); if (!o) return; const q = lugarDe(o); lleva(q); if (Math.hypot(q.x - d.x, q.z - d.z) > 3) marca({ ...d, x: q.x, z: q.z, r: q.r }); };
  function lleva(q) { const p = limite([0, 0], q.x, q.z, .05), lejos = Math.hypot(p[0] - q.x, p[1] - q.z); q.x = p[0]; q.z = p[1]; return lejos > 3; }
  function toca(e) {
    const c = caja.getBoundingClientRect(), [x, z] = aJuego(e.clientX - c.left, e.clientY - c.top), d = { x, z }, cae = (q, m) => { const r = q.getBoundingClientRect(); return r.width && e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m; };
    const cartel = textos.find(([t, , n, enLinea]) => !enLinea && n !== 1 && n !== 4 && t.style.display !== 'none' && cae(t, 0))?.[0].textContent, conNombre = cartel && [...svg.querySelectorAll('.lugar, #abiertos [data-n], #cruces [data-n]')].find(q => q.dataset.n === cartel || q.dataset.n.endsWith(' ' + cartel)); // vale tocar el nombre
    const o = conNombre || [...svg.querySelectorAll('.lugar')].find(q => cae(q, 8)) || sombra.elementsFromPoint(e.clientX, e.clientY).map(q => q.closest?.('[data-n]')).find(q => q?.dataset.n), lugar = conNombre || o?.closest('.lugar, #cruces'); // en un edificio o un puente la marca va al medio; en una plaza o un camino, donde se toco
    if (lugar) { Object.assign(d, lugarDe(o)); if (o.id) d.lugar = o.id; } const siembra = o?.classList.contains('cultivo'); if (o && !siembra) d.n = o.dataset.n; elegido = { nota: (siembra ? o.dataset.n + '.' : o?.dataset.nota) || '', corrido: lleva(d) }; if (elegido.corrido) { delete d.lugar; delete d.n; delete d.r; } marca(d);
  }
  function ficha() {
    const d = destino(), b = $('mp-ficha'); b.hidden = !d; if (!d) { elegido = null; return; } $('mp-n').textContent = d.n || 'Tu marca'; $('mp-d').textContent = `A ${metros(lejosDe())} en línea recta.` + (elegido?.corrido ? ' Hasta ahí no se puede llegar: la marca quedó en lo más cerca.' : ''); const t = elegido?.nota || ''; $('mp-nota').textContent = t; $('mp-nota').hidden = !t; $('mp-aparece').hidden = !E.aparece;
  }
  async function abre() {
    if (abierto) return; abierto = true; O.pausa(true); D.showModal(); caja.focus({ preventScroll: true }); ficha(); if (!svg) { $('mp-espera').hidden = false; $('mp-espera').textContent = 'Abriendo el mapa…'; }
    try { await trae(); } catch { return; } if (!abierto) return; const [x, z] = O.donde(); centra(x, z, Math.min(1500, ANCHO() * 1.6)); acomoda(); ficha();
  }
  function cierra() { if (!abierto) return; abierto = false; clearTimeout(tQuieto); dedos.clear(); base = null; D.close(); O.pausa(false); }
  function tecla(e) {
    if (e.code === 'KeyM' || e.code === 'Escape') { e.preventDefault(); if (!e.repeat) cierra(); return; } if (!svg) return; const c = e.code, paso = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }[c];
    if (paso) { cx += paso[0] * 90 * k; cy += paso[1] * 90 * k; pone(); } else if (e.key === '+' || e.key === '=') zoom(.7); else if (e.key === '-') zoom(1.43); else if (c === 'Delete' || c === 'Backspace') marca(null); else if (c === 'Enter' && !e.target.closest?.('button')) aparece(); else return; e.preventDefault();
  }
  function aparece() { const d = destino(); if (!d || !E.aparece) return; marca(null); cierra(); O.aparece(d); }
  const dedos = new Map(); let movio = 0, sep = 0;
  caja.addEventListener('wheel', e => { e.preventDefault(); const c = caja.getBoundingClientRect(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -90, 90) * .0035), e.clientX - c.left, e.clientY - c.top); }, { passive: false });
  caja.addEventListener('pointerdown', e => { if (e.button) return; caja.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) movio = 0; sep = 0; });
  caja.addEventListener('pointermove', e => {
    const a = dedos.get(e.pointerId); if (!a || !svg) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; movio += Math.abs(dx) + Math.abs(dy); a[0] = e.clientX; a[1] = e.clientY; if (movio < 6) return;
    cx -= dx * k / dedos.size; cy -= dy * k / dedos.size; if (dedos.size > 1) { const [p, q] = [...dedos.values()], l = Math.hypot(p[0] - q[0], p[1] - q[1]), c = caja.getBoundingClientRect(); if (sep && l) zoom(sep / l, (p[0] + q[0]) / 2 - c.left, (p[1] + q[1]) / 2 - c.top); sep = l; } pone();
  });
  for (const t of ['pointerup', 'pointercancel']) caja.addEventListener(t, e => { const era = dedos.delete(e.pointerId); sep = 0; if (era && t === 'pointerup' && !dedos.size && movio < 6 && svg) toca(e); });
  pin.onclick = $('mp-quita').onclick = () => { marca(null); caja.focus({ preventScroll: true }); }; $('mp-aparece').onclick = aparece; $('mp-camina').onclick = cierra; $('mp-mas').onclick = () => zoom(.6); $('mp-menos').onclick = () => zoom(1.67); $('mp-cierra').onclick = cierra;
  $('mp-aca').onclick = () => { if (svg) centra(...O.donde(), Math.min(1500, ANCHO() * 1.6)); }; $('mp-todo').onclick = () => { if (svg) centra(-(F.y + F.h / 2), F.x + F.w / 2, Math.max(F.w, F.h * ANCHO() / ALTO())); };
  D.addEventListener('cancel', e => { e.preventDefault(); cierra(); }); addEventListener('resize', () => { base = null; sucia = true; pone(); });
  brujula(); return { abre, cierra, tecla, abierto: () => abierto, marca, centra };
}
