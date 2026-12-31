// Los tirones: corre de la plaza al campo y de vuelta a la gente, recien abierto el juego, y cuenta los cuadros largos. La primera vez que aparece algo es cuando se traba.
//   node pruebas/tirones.mjs [ajustes] [metros por segundo]
import { abre, espera } from './placa.mjs';
const [aj, v = 14] = process.argv.slice(2), J = await abre({ guardado: { gente: 400 }, cambia: (u, t) => { const a = 'lis.salto = m[M.TELE]; if (corte'; if (u !== '/visor.js') return t; if (!t.includes(a)) throw new Error('cambió visor.js: ' + a); return t.replace(a, 'self.__anda?.(cam, dt, suelo); ' + a); } }); // se mueve adentro del hilo de dibujo: con __plaza.vuela() cada paso es un salto de vista, y rehace las sombras
const CAMINO = [[8, 62], [-30, 34], [-58, 30], [-72, 12], [-79, -40], [-79, -150], [-79, -330], [-79, -620], [-40, -760]]; // [norte, este]: por el mercado, la calle del Cabildo y derecho al oeste
try {
  if (aj) await J.pg(`__plaza.ajusta(${JSON.stringify(aj)})`); await J.limpia(); await espera(+(process.env.ESPERA || 6000)); // ESPERA: cuanto se queda quieto antes de salir
  await J.dib(`(() => { const L = self.__tir = []; let a = performance.now(); const f = () => { const t = performance.now(); L.push([a, t - a]); a = t; if (!self.__basta) requestAnimationFrame(f); }; requestAnimationFrame(f); })()`);
  const r = JSON.parse(await J.dib(`new Promise(fin => { const C = ${JSON.stringify(CAMINO)}, D = [0]; for (let i = 1; i < C.length; i++) D.push(D[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1])); let g = null, s = 0; const t0 = performance.now();
    self.__anda = (cam, dt, suelo) => { s = Math.min(D.at(-1) - .01, s + ${+v} * dt); const i = D.findIndex(d => d > s), k = (s - D[i - 1]) / (D[i] - D[i - 1]), [a, b] = [C[i - 1], C[i]], x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k, q = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); g = g === null ? q : g + Math.atan2(Math.sin(q - g), Math.cos(q - g)) * .06;
      cam.position.set(x, suelo(x, z) + 1.7, z); cam.rotation.set(-.04, g, 0, 'YXZ'); if (s >= D.at(-1) - .02) { self.__anda = null; fin(JSON.stringify({ seg: (performance.now() - t0) / 1000 })); } }; })`));
  const L = JSON.parse(await J.dib(`(self.__basta = true, JSON.stringify(self.__tir))`)), t0 = L[0][0], ms = L.map(l => l[1]).sort((a, b) => a - b), largos = L.filter(l => l[1] > 40);
  console.log(`${r.seg.toFixed(0)} s, ${L.length} cuadros; mediana ${ms[ms.length >> 1].toFixed(1)} ms, 99 %: ${ms[Math.floor(ms.length * .99)].toFixed(1)}, el peor ${ms.at(-1).toFixed(0)}`);
  console.log(`${largos.length} cuadros de mas de 40 ms, suman ${largos.reduce((a, l) => a + l[1], 0).toFixed(0)} ms:`, largos.map(l => `${l[1].toFixed(0)} a los ${((l[0] - t0) / 1000 * v).toFixed(0)} m`).join(', '));
  console.log('errores', J.errores.length, [...new Set(J.errores)].slice(0, 3).join('\n'));
} catch (e) { console.log('ERROR', e.message, J.errores.slice(0, 3)); process.exitCode = 1; } await J.cierra(); process.exit();
