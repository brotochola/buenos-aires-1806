// El hilo del audio (AudioWorklet). Cada tanda son 128 muestras: unas 375 veces por segundo mira lo que escribio el juego y mezcla.
import './reloj.js';
import { joinSync } from '../lib/sab-polyfill/sync.js';
import { Mezcla } from './mezcla.js';
registerProcessor('sonido', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o }) { super(); this.s = joinSync(o.sync); this.m = new Mezcla({ ...o.banco, sale: sampleRate }); this.ve = new Int32Array(o.cuenta); }
  process(_, salidas) {
    const I = salidas[0][0], D = salidas[0][1], c = this.s.cols; this.s.pull(); this.m.tandaDe(I, D, I.length, c.oido, c.fuentes, c.golpes); this.ve[0] = this.m.suenan; this.ve[1] = this.m.fuerza * 1000; return true;
  }
});
