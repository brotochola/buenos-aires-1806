// Prende el audio. Lo que suena lo decide el hilo de dibujo (src/dibujo/suena.js) y lo mezcla el hilo del audio (src/sonido/): aca solo se abren las grabaciones y se corta cuando no se esta mirando.
// El navegador solo deja sonar despues de que uno toca algo. Las grabaciones se bajan cuando el juego ya empezo, para no demorar la carga.
import { abreBanco, prende as prendeMotor } from '../sonido/salida.js';
let ctx = null, sync = null, motor = null, listo = false, prendido = true, toco = false, abriendo = null, sale = null, fuerte = 1; // sale: el volumen que se elige en la configuracion
const vale = () => { if (!ctx) return; if (prendido && !document.hidden) ctx.resume(); else ctx.suspend(); };
function arranca() { if (!listo || !toco || !prendido) return; if (ctx) return vale(); ctx = new AudioContext({ latencyHint: 'interactive' }); sale = ctx.createGain(); sale.gain.value = fuerte; sale.connect(ctx.destination); abriendo = abreBanco().then(B => prendeMotor(ctx, sync, B, sale)).then(m => { motor = m; vale(); }).catch(e => { console.error('sonido', e); ctx.close(); ctx = null; prendido = false; }); }
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { toco = true; if (!ctx || ctx.state !== 'running') arranca(); }, { passive: true });
document.addEventListener('visibilitychange', vale);
export const prende = si => { prendido = si; if (si) arranca(); else vale(); };
export const volumen = v => { fuerte = v / 100; if (sale) sale.gain.value = fuerte; };
export const empieza = s => { sync = s; listo = true; arranca(); }; // cuando termina la carga
export const estado = () => ({ prendido, abriendo, ctx: ctx?.state, voces: motor?.ve[0] ?? 0, motor });
