// Lo que grita la gente, escrito al lado de su cabeza: por ahora no hay voces. El texto llega una vez; donde va, en cada cuadro, desde el hilo de dibujo.
//   const g = gritos(3); g.dice(0, '¡Mire donde pisa!', id); g.lugar(0, x, y, talle, borde); g.dice(0)
// x, y: de 0 a 1 en la pantalla. borde: -1 o 1 si el que grita quedo fuera de cuadro; el texto se queda contra ese costado
import { crea } from './papel.js';
import { revuelve } from '../../mundo/vida/vecinos.js';
const COLOR = ['#ffd98a', '#ffb38f', '#b9e3a0', '#a8d8ef', '#f3b6c8', '#dcc8ff']; // los mismos de las conversaciones (charla.js)
export function gritos(n) {
  const L = Array.from({ length: n }, () => crea('p', {})), raiz = crea('div', { id: 'gritos', 'aria-live': 'polite' }, ...L), va = new Float32Array(n * 2), caja = new Float32Array(n * 4); let hay = 0; document.body.append(raiz);
  return { get hay() { return hay; },
    dice(i, t, id) { const e = L[i], si = t ? 1 : 0; hay = hay & ~(1 << i) | si << i; if (!t) { e.className = ''; return; } e.textContent = t; e.style.setProperty('--voz', COLOR[Math.floor(revuelve(id, 3) * COLOR.length)]); e.className = ''; void e.offsetWidth; e.className = t.includes('¡') ? 'on fuerte' : 'on'; va[i * 2] = 0; },
    lugar(i, x, y, k, borde) { const e = L[i]; if (!(hay >> i & 1)) return; if (!va[i * 2]) { va[i * 2] = e.offsetWidth; va[i * 2 + 1] = e.offsetHeight; } const a = va[i * 2] * k / 2 + 12, b = va[i * 2 + 1] * k, W = innerWidth, H = innerHeight, px = Math.min(W - a, Math.max(a, x * W)), arriba = b + 90 * H / 1080; let py = Math.min(H - 24, Math.max(arriba, y * H));
      for (let o = 0; o < i; o++) if (hay >> o & 1 && Math.abs(caja[o * 4] - px) < caja[o * 4 + 2] + a && py > caja[o * 4 + 1] - caja[o * 4 + 3] && py - b < caja[o * 4 + 1]) py = caja[o * 4 + 1] - caja[o * 4 + 3] - 6 > arriba ? caja[o * 4 + 1] - caja[o * 4 + 3] - 6 : caja[o * 4 + 1] + b + 6; // dos que gritan juntas no se tapan
      caja[i * 4] = px; caja[i * 4 + 1] = py; caja[i * 4 + 2] = a; caja[i * 4 + 3] = b; e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`; e.style.opacity = borde ? .8 : 1; } };
}
// donde cae en la pantalla un punto del mundo. o recibe cuatro numeros desde k: x, y, talle y borde. cam: la camara de three.js, con sus matrices al dia
export function enPantalla(o, k, p, cam) {
  const V = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements, x = V[0] * p.x + V[4] * p.y + V[8] * p.z + V[12], y = V[1] * p.x + V[5] * p.y + V[9] * p.z + V[13], z = V[2] * p.x + V[6] * p.y + V[10] * p.z + V[14], d = Math.hypot(x, y, z), w = Math.max(.05, -z), sx = .5 + P[0] * x / w / 2, sy = .5 - P[5] * y / w / 2, atras = z > -.1 || sx < .02 || sx > .98;
  o[k] = atras ? x < 0 ? 0 : 1 : sx; o[k + 1] = atras ? .40 : Math.max(0, Math.min(1, sy)); o[k + 2] = Math.max(.62, Math.min(1.15, 1.25 - d * .035)); o[k + 3] = atras ? x < 0 ? -1 : 1 : 0;
}
