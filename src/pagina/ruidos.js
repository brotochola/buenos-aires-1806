// Los ruidos de las armas. PROVISORIOS: no son grabaciones, se hacen aca con ruido blanco y osciladores, para no bajar archivos. Cuando haya sonidos de verdad se cambian en este archivo solo.
// Salen por la misma salida que los perros (sonido.js), asi respetan el ajuste "Sonido". Si esta apagado no se calcula nada.
import { conSalida } from './sonido.js';
let blanco = null; const ruido = c => { if (blanco?.sampleRate === c.sampleRate) return blanco; blanco = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = blanco.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return blanco; };
// un soplo de ruido filtrado: f0 a f1 Hz, v de volumen, dura segundos, t: cuando empieza
function soplo(c, a, { t = 0, f0, f1 = f0, q = .8, v, dura, ataca = .002, tipo = 'bandpass' }) {
  const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), T = c.currentTime + t; n.buffer = ruido(c); f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + dura);
  g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + ataca); g.gain.exponentialRampToValueAtTime(.0005, T + dura); n.connect(f).connect(g).connect(a); n.start(T, Math.random()); n.stop(T + dura + .05);
}
function tono(c, a, { t = 0, f0, f1 = f0, v, dura, tipo = 'sine' }) { const o = c.createOscillator(), g = c.createGain(), T = c.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + dura); g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(.0005, T + dura); o.connect(g).connect(a); o.start(T); o.stop(T + dura + .05); }
const clic = (c, a, t, v = .2, f = 2600) => { soplo(c, a, { t, f0: f, f1: f * .6, q: 3, v, dura: .05 }); tono(c, a, { t, f0: f * .5, f1: f * .35, v: v * .3, dura: .04, tipo: 'triangle' }); };
// contra que pego, y a cuantos metros: llega mas tarde, mas bajo y mas apagado
function golpe(c, a, mat, lejos, v = 1) {
  const t = lejos / 340, k = v / (1 + lejos / 9); if (k < .01) return;
  if (mat === 1) soplo(c, a, { t, f0: 420, f1: 120, v: .5 * k, dura: .16 }); else if (mat === 2 || mat === 7) { soplo(c, a, { t, f0: 1700, f1: 500, v: .5 * k, dura: .12 }); soplo(c, a, { t: t + .05, f0: 3000, f1: 1500, v: .12 * k, dura: .35 }); }
  else if (mat === 3) { tono(c, a, { t, f0: 260, f1: 140, v: .5 * k, dura: .13, tipo: 'triangle' }); soplo(c, a, { t, f0: 1100, f1: 500, v: .4 * k, dura: .09 }); } else if (mat === 4) soplo(c, a, { t, f0: 900, f1: 2600, v: .35 * k, dura: .4, ataca: .03 });
  else if (mat === 5) vidrio(c, a, t, k); else if (mat === 6) soplo(c, a, { t, f0: 260, f1: 90, v: .8 * k, dura: .2 });
}
const vidrio = (c, a, t, k) => { for (let i = 0; i < 7; i++) tono(c, a, { t: t + i * .018 + Math.random() * .03, f0: 2100 + Math.random() * 3600, v: .13 * k, dura: .1 + Math.random() * .2, tipo: 'triangle' }); soplo(c, a, { t, f0: 5200, f1: 3400, v: .4 * k, dura: .16 }); };
const PASO = { polvora: (c, a) => { clic(c, a, .1, .07, 1500); soplo(c, a, { t: .5, f0: 4200, f1: 3000, v: .05, dura: .9, ataca: .2 }); }, bala: (c, a) => { clic(c, a, .35, .09, 1900); tono(c, a, { t: .6, f0: 700, f1: 380, v: .05, dura: .18, tipo: 'triangle' }); }, perdigon: (c, a) => { for (let i = 0; i < 9; i++) clic(c, a, .35 + i * .06 + Math.random() * .03, .05, 2400); }, baqueta: (c, a) => { for (const t of [.15, .75, 1.15]) { soplo(c, a, { t, f0: 1500, f1: 2600, q: 2.5, v: .09, dura: .28, ataca: .05 }); tono(c, a, { t: t + .3, f0: 210, f1: 150, v: .12, dura: .08, tipo: 'triangle' }); } }, cebado: (c, a) => { clic(c, a, .2, .08, 2100); soplo(c, a, { t: .5, f0: 5000, v: .03, dura: .4, ataca: .1 }); clic(c, a, 1.05, .12, 1800); clic(c, a, 1.35, .18, 1300); } };

const lejosDe = h => Math.hypot(h[0] - ruidosDe.x, h[1] - ruidosDe.y, h[2] - ruidosDe.z), clamp01 = v => Math.min(1, Math.max(0, v));
export const cuenta = { n: 0, de: {} }; // para las pruebas: que se pidio, suene o no
export function suena(d, arma) {
  cuenta.n++; cuenta.de[d.t] = (cuenta.de[d.t] || 0) + 1; conSalida((c, a) => {
    switch (d.t) {
      case 'saca': soplo(c, a, { f0: 700, f1: 1300, v: .07, dura: .22, ataca: .06 }); clic(c, a, .2, .05, 1700); break;
      case 'guarda': if (!d.ya) soplo(c, a, { f0: 1200, f1: 600, v: .06, dura: .22, ataca: .05 }); break;
      case 'chispa': clic(c, a, 0, .32, 2300); soplo(c, a, { t: .02, f0: 4500, v: .16, dura: .1 }); break;
      case 'seco': clic(c, a, 0, .25, 2300); break;
      case 'fuego': { const g = arma.suena?.grave ?? .5, v = .75 + g * .35; soplo(c, a, { f0: 3200 - g * 1400, f1: 260, q: .4, v: v * 1.1, dura: .22, tipo: 'lowpass' }); tono(c, a, { f0: 150 - g * 60, f1: 34, v: v * .9, dura: .28 + g * .2 }); soplo(c, a, { t: .03, f0: 700, f1: 90, q: .3, v: v * .35, dura: d.abajo ? 2 : 1.1, tipo: 'lowpass' }); if (!d.abajo) soplo(c, a, { t: .38, f0: 420, f1: 110, q: .4, v: .10, dura: 1.5, ataca: .25, tipo: 'lowpass' }); /* vuelve de la barranca y de las paredes */
        let k = 0; for (const h of d.L) { if (k++ > 3) break; golpe(c, a, h[6], Math.hypot(h[0] - ruidosDe.x, h[1] - ruidosDe.y, h[2] - ruidosDe.z), .6 / Math.sqrt(d.L.length)); } break; }
      case 'amaga': soplo(c, a, { t: .04, f0: 500, f1: 1500, q: 1.6, v: .13, dura: .2, ataca: .07 }); break;
      case 'toca': case 'clava': if (d.h) golpe(c, a, d.h[6], Math.hypot(d.h[0] - ruidosDe.x, d.h[1] - ruidosDe.y, d.h[2] - ruidosDe.z), .9); break;
      case 'cae': if (d.v > .8) golpe(c, a, 3, 20, .8); break;
      case 'rompe': vidrio(c, a, (d.lejos || 0) / 340, .9 / (1 + (d.lejos || 0) / 14)); break;
      case 'vuelta': { const f = d.fuerza; soplo(c, a, { f0: 260 + f * 260, f1: 620 + f * 620, q: 1.3, v: .10 + f * .13, dura: .30 - f * .08, ataca: .09 }); break; } // un zumbido por vuelta, mas agudo cuanto mas fuerte
      case 'suelta': soplo(c, a, { f0: 420, f1: 1500, q: 1.2, v: .2, dura: .26, ataca: .05 }); for (let i = 1; i < 7; i++) soplo(c, a, { t: i * .145, f0: 760 - i * 40, f1: 480, q: 2.2, v: .11 / (1 + i * .55), dura: .13, ataca: .05 }); break;
      case 'bolazo': golpe(c, a, d.h[6], lejosDe(d.h), clamp01(d.v / 14)); break;
      case 'enreda': { const l = lejosDe(d.h), k = 1.1 / (1 + l / 12); for (let i = 0; i < 6; i++) { const t = l / 340 + .26 * (1 - Math.pow(1 - i / 6, 1.7)); soplo(c, a, { t, f0: 900 + i * 190, f1: 1500 + i * 220, q: 2, v: .22 * k, dura: .07, ataca: .02 }); tono(c, a, { t: t + .02, f0: 300 + i * 22, f1: 170, v: .20 * k, dura: .06, tipo: 'triangle' }); } break; } // cada vuelta suena mas pegada a la anterior
      case 'acierto': tono(c, a, { t: .06, f0: 880, v: .05, dura: .12 }); break;
      case 'paso': PASO[d.que]?.(c, a); break;
      case 'recoge': clic(c, a, 0, .1, 1500); break;
    }
  });
}
export const ruidosDe = { x: 0, y: 0, z: 0 }; // donde esta el que oye
