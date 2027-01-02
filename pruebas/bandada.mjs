// Prueba la bandada de gallinas sin navegador, en el patio de prototipos/gallinas.html:  node pruebas/bandada.mjs
// Una persona hace lo que haria cualquiera (se queda lejos, se acerca caminando, corre, se queda quieta en el medio, las arrincona) y se mira que ninguna gallina atraviese nada, ni se encime, ni tiemble, ni se quede perdida.
import { bandada, CAMINA, CORRE, ALETEA } from '../mundo/animales/bandada.js';
import { libre, entra, PERSONA, VUELTAS } from '../prototipos/patio.js';
const semilla = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const DT = 1 / 60, LUGAR = [1.5, 2.5], med = a => a.sort((p, q) => p - q)[a.length >> 1]; let mal = 0;
// cada escena: cuanto dura y por donde va la persona. Devuelve [x, z] para el segundo t
const recta = (a, b, vel) => t => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(1, t * vel / l); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
const ESCENAS = {
  'sola, sin nadie': [60, null], 'camina por el medio': [14, recta([1.5, 14], [1.5, -5], 2.1)], 'pasa corriendo': [8, recta([1.5, 14], [1.5, -5], 5.8)], 'se queda en el medio': [45, recta([1.5, 12], [1.5, 2.5], 1.4)], 'las arrincona': [25, recta([-6, -3], [8.4, 6], 1.2)] };
console.log('gallinas  escena                 dentro  encima  la mas cerca  corren(max)  lejos del grupo  tiembla  dejan de andar  ms por cuadro');
for (const n of [10, 50, 100]) for (const [nombre, [dura, ruta]] of Object.entries(ESCENAS)) {
  const B = bandada({ max: 100, libre, azar: semilla(7 + n) }); B.grupo(...LUGAR, n); for (let k = 0; k < 600; k++) B.cuadro(DT);
  const ante = new Float32Array(n), giro = new Float32Array(n); let dentro = 0, encima = 0, cerca = 99, corren = 0, tiembla = 0, mide = 0, ms = 0, P = ruta ? ruta(0) : null; const calmaEn = new Float32Array(n);
  for (let k = 0; k < dura * 60; k++) {
    if (ruta) { const Q = ruta(k * DT); B.gente[0] = Q[0]; B.gente[1] = Q[1]; B.gente[2] = (Q[0] - P[0]) / DT; B.gente[3] = (Q[1] - P[1]) / DT; B.cuantaGente = 1; P = Q; }
    for (let i = 0; i < n; i++) ante[i] = B.rumbo[i]; const t0 = performance.now(); B.cuadro(DT); ms += performance.now() - t0; let c = 0;
    for (let i = 0; i < n; i++) { if (!libre(B.x[i], B.z[i])) dentro++; if (B.que[i] >= CORRE) c++; if (P) cerca = Math.min(cerca, Math.hypot(B.x[i] - P[0], B.z[i] - P[1])); if (B.susto[i] > .03) calmaEn[i] = k * DT;
      let g = B.rumbo[i] - ante[i]; if (g > Math.PI) g -= 2 * Math.PI; if (g < -Math.PI) g += 2 * Math.PI; if (B.v[i] > .05) { mide++; if (g * giro[i] < -1e-4) tiembla++; } giro[i] = g; // tiembla: dobla para un lado y al cuadro siguiente para el otro
      for (let j = 0; j < i; j++) if ((B.x[i] - B.x[j]) ** 2 + (B.z[i] - B.z[j]) ** 2 < .15 * .15) encima++; }
    corren = Math.max(corren, c); }
  let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += B.x[i] / n; cz += B.z[i] / n; } const d = Array.from({ length: n }, (_, i) => Math.hypot(B.x[i] - cx, B.z[i] - cz)), lejos = Math.max(...d); med(d);
  const enc = encima / (dura * 60) / n, tem = tiembla / Math.max(1, mide), feo = [dentro && 'ADENTRO', enc > .02 && 'ENCIMADAS', tem > .05 && 'TIEMBLA', P && cerca < .3 && 'PISADA'].filter(Boolean); mal += feo.length;
  console.log(`${String(n).padStart(8)}  ${nombre.padEnd(21)} ${String(dentro).padStart(7)} ${(enc * 100).toFixed(1).padStart(6)}% ${(P ? cerca.toFixed(2) + ' m' : '-').padStart(12)} ${String(corren).padStart(12)} ${(d[n >> 1].toFixed(1) + ' / ' + lejos.toFixed(1)).padStart(16)} ${(tem * 100).toFixed(1).padStart(7)}% ${(Math.max(...calmaEn).toFixed(1) + ' s').padStart(15)} ${(ms / dura / 60).toFixed(3).padStart(14)}  ${feo.join(' ')}`); }
// la memoria: andando no tiene que pedir nada. Con node --expose-gc se ve exacto
{ const B = bandada({ max: 100, libre }); B.grupo(...LUGAR, 100); B.cuantaGente = 1; B.gente.set([1.5, 3, 0, 0]); for (let k = 0; k < 3000; k++) B.cuadro(DT); globalThis.gc?.(); const a = process.memoryUsage().heapUsed; for (let k = 0; k < 3000; k++) B.cuadro(DT); const b = process.memoryUsage().heapUsed; const pide = (b - a) / 3000; console.log(`memoria que pide con 100 gallinas: ${pide.toFixed(0)} bytes por cuadro`); if (pide > 1000) mal++; } // son numeros sueltos que guarda V8. Si aparece un objeto o un array por gallina, se va a miles
for (const [v, L] of VUELTAS.entries()) for (let k = 0; k < L.length; k++) for (let s = 0; s < 1; s += .02) { const a = L[k], b = L[(k + 1) % L.length], x = a[0] + (b[0] - a[0]) * s, z = a[1] + (b[1] - a[1]) * s; if (!entra(x, z, .28)) { console.log(`el vecino ${v} choca en ${x.toFixed(1)}, ${z.toFixed(1)}`); mal++; break; } }
if (!entra(0, 11, PERSONA)) { console.log('la persona arranca adentro de algo'); mal++; }
console.log(mal ? `MAL: ${mal}` : 'bien'); process.exit(mal ? 1 : 0);
