// Lo que suena. Por ahora, los perros del campo. El navegador solo deja sonar despues de que uno toca algo: hasta entonces, no se baja nada.
// Los ladridos son grabaciones CC0 de OpenGameArt (ver README). La distancia baja el volumen y apaga los agudos, y el lado sale del giro de la cabeza.
import { SITIO } from '../rutas.js';
let ctx = null, sale = null, prendido = true; const LADRIDOS = ['perro1', 'perro2', 'perro3'], hechos = new Map();
const trae = n => { if (!hechos.has(n)) hechos.set(n, fetch(`${SITIO}recursos/sonido/${n}.mp3`).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { console.error('sonido', n, e); return null; })); return hechos.get(n); };
function despierta() { if (!prendido) return; try { if (!ctx) { ctx = new AudioContext(); sale = ctx.createGain(); sale.gain.value = .7; sale.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); } catch (e) { console.warn('sin sonido', e); } }
for (const t of ['pointerdown', 'keydown']) addEventListener(t, despierta, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else if (prendido) ctx?.resume(); });
export const cuenta = { n: 0 };
export function prende(si) { prendido = si; if (!si) ctx?.suspend(); else if (ctx) ctx.resume(); }
export function conSalida(f) { if (prendido && ctx?.state === 'running') f(ctx, sale); } // para los ruidos que se hacen en el momento (ruidos.js)
export async function ladra({ d, lado, i, h }) { // cada perro ladra siempre con la misma voz: h elige la grabacion y el tamaño
  cuenta.n++; if (!prendido || !ctx || ctx.state !== 'running') return; const b = await trae(LADRIDOS[Math.floor(h * 97) % LADRIDOS.length]); if (!b) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = b; s.playbackRate.value = (.82 + (h * 31 % 1) * .3) * (.96 + Math.random() * .08); f.type = 'lowpass'; f.frequency.value = 9000 / (1 + d / 12); g.gain.value = Math.min(1, 5 / (4 + d)) * (.8 + Math.random() * .2); p.pan.value = Math.max(-1, Math.min(1, lado)) * .75 * Math.min(1, d / 3);
  s.connect(f).connect(g).connect(p).connect(sale); s.start();
}
