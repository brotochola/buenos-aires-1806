// Cuanto cuesta un personaje, en cada hilo. En el de fisica: andar y mover la tela (lo mide fisica.js). En el de dibujo: los huesos, la cara, colgar la tela y mandarlo a la placa. En la placa: el cuadro con el personaje menos el mismo cuadro sin el.
const cuadro = () => new Promise(r => requestAnimationFrame(r)), respira = () => new Promise(r => setTimeout(r, 0));
export const med = L => { const q = [...L].sort((a, b) => a - b); return q[q.length >> 1] ?? 0; };
// lo que interrumpe a una medicion siempre suma tiempo, nunca resta: vale la muestra del primer cuarto
const firme = L => [...L].sort((a, b) => a - b)[L.length >> 2] ?? 0;
// La placa contesta tarde: se le deja la pregunta y se la va a buscar en los cuadros que siguen
export function cronometro(R) {
  const gl = R.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), L = [];
  return { hay: !!ext, get faltan() { return L.length; }, mide(hace, anota) { const q = ext && L.length < 8 ? gl.createQuery() : null; if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q); hace(); if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); L.push([q, anota]); } }, junta() { for (let i = L.length - 1; i >= 0; i--) { const [q, anota] = L[i]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) continue; if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) anota(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); L.splice(i, 1); } } }; }

// La parte del dibujo. p: la persona, sola en la escena. E: la escena. e: como esta parada (ver Persona.pone). conversa(): la hace hablar, si se callo. hora(): la del ultimo paso de la fisica, que sigue moviendo su tela mientras tanto
export async function mide(p, E, e, conversa, hora, { tandas = 16, pasos = 40, cuadros = 32 } = {}) {
  const { R } = E, C = { huesos: [], cara: [], cuelga: [] }, dt = 1 / 60, ahora = () => performance.now(), ojos = E.cam.position; Object.assign(e, { x: 0, z: 0, giro: 0, anda: 1, charla: 1 }); const avanza = () => { conversa(); e.t += dt; e.tPaso += dt; };
  for (let i = 0; i < 90; i++) { avanza(); p.pone(e); p.gesticula(dt, ojos); p.cuelga(hora()); } // que el navegador la compile
  // Cada parte se suma a lo largo de muchos cuadros seguidos, y los redondeos del reloj se compensan
  for (let t = 0; t < tandas; t++) { let a = 0, b = 0, c = 0; for (let i = 0; i < pasos; i++) { avanza(); const h = hora(), t0 = ahora(); p.pone(e); const t1 = ahora(); p.gesticula(dt, ojos); const t2 = ahora(); p.cuelga(h); const t3 = ahora(); a += t1 - t0; b += t2 - t1; c += t3 - t2; } C.huesos.push(a / pasos); C.cara.push(b / pasos); C.cuelga.push(c / pasos); await respira(); }
  // Dibujar: varias veces por cuadro, para que la placa no baje de velocidad, y con y sin la persona de a ratos, asi el calor no favorece a ninguna
  E.acomoda(dt, [p], p); const cron = cronometro(R), G = { si: [], no: [] }, D = { si: [], no: [] }, cuenta = {}; let veces = 4, prueba = 0; const tanda = (si, anota) => { p.raiz.visible = si; if (si) { avanza(); p.pone(e); p.gesticula(dt, ojos); p.cuelga(hora()); E.acomoda(dt, [p], p); } const t = ahora(); cron.mide(() => { for (let i = 0; i < veces; i++) E.dibuja(); }, anota ? x => G[si ? 'si' : 'no'].push(x / veces) : x => { prueba = x / veces; }); if (anota) D[si ? 'si' : 'no'].push((ahora() - t) / veces); cuenta[si] = { llamadas: R.info.render.calls, tri: R.info.render.triangles }; };
  for (let i = 0; i < 45; i++) { await cuadro(); cron.junta(); if (i > 8 && prueba) veces = Math.max(2, Math.min(40, Math.round(11 / prueba))); tanda(true, false); } for (let i = 0; i < 60 && cron.faltan; i++) { await cuadro(); cron.junta(); } // hasta que la placa agarre velocidad, y con cuantas pasadas llena 11 ms
  for (let i = 0; i < cuadros * 2; i++) { await cuadro(); cron.junta(); tanda(i % 4 === 0 || i % 4 === 3, true); } for (let i = 0; i < 120 && cron.faltan; i++) { await cuadro(); cron.junta(); } p.raiz.visible = true;
  const tri = p.triangulos(); return { huesos: firme(C.huesos), cara: firme(C.cara), cuelga: firme(C.cuelga), dibuja: Math.max(0, firme(D.si) - firme(D.no)), placa: cron.hay && G.si.length > 8 && G.no.length > 8 ? firme(G.si) - firme(G.no) : null, llamadas: cuenta.true.llamadas - cuenta.false.llamadas, tri, triangulos: ['cara', 'pelo', 'ojos', 'dientes', 'ropa', 'tocado'].reduce((s, k) => s + (tri[k] ?? 0), 0), muestras: G.si.length, veces };
}
