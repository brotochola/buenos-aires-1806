// El ojo que se acostumbra: que aclare las calles en sombra y no toque la plaza al sol, que al girar la luz cambie de a poco, y que al saltar de un lugar a otro se acomode enseguida.
//   node pruebas/ojo.mjs      medio minuto, mas la carga. SALE=carpeta guarda una foto de cada lugar
import { abre, espera } from './placa.mjs'; import { mkdirSync } from 'node:fs';
const SALE = process.env.SALE; if (SALE) mkdirSync(SALE, { recursive: true });
const J = await abre({ guardado: { gente: 60, tiempos: false }, tope: 150 }); let mal = 0; const dice = (si, t) => { if (!si) mal++; console.log((si ? 'bien  ' : 'MAL   ') + t); };
const PLAZA = '[15, 1.68, 47], .6, -.03', CALLE = '[-120, 1.68, -278], 1.57, -.03', NOMBRE = { manana: 'mañana', atardecer: 'atardecer', noche: 'noche' };
// graba cuanto se aclara la imagen (1: nada) en cada cuadro, mientras pasa algo
const graba = async (hace, ms) => { await J.dib(`self.REG = []; 1`); await hace(); await espera(ms); return J.dib(`(() => { const L = REG; REG = null; return L; })()`); };
try {
  await J.limpia(); await J.pg(`__plaza.ajusta('alta')`); await J.dib(`(() => { self.REG = null; const c = () => { requestAnimationFrame(c); if (self.REG) REG.push([performance.now(), __plaza.OJO.k]); }; c(); return 1; })()`);
  for (const [mo, plaza, calle] of [['manana', [1, 1.05], [1.25, 1.8]], ['atardecer', [1, 1.5], [1.5, 2.6]], ['noche', [1, 1.3], [1.15, 2]]]) { await J.pg(`__plaza.momento('${mo}')`);
    for (const [n, p, [a, b]] of [['la plaza', PLAZA, plaza], ['una calle en sombra', CALLE, calle]]) { const L = await graba(() => J.pg(`__plaza.mira(${p})`), 1500), k = L.at(-1)[1], t = L.find(l => Math.abs(Math.log2(l[1] / k)) < .06)[0] - L[0][0]; if (SALE) await J.foto(`${SALE}/${mo}-${n.split(' ').at(-1)}.jpg`); dice(k >= a && k <= b && t < 500, `${NOMBRE[mo]}, ${n}: se aclara ${k.toFixed(2)} veces, y queda listo en ${t.toFixed(0)} ms`); } }
  await J.pg(`__plaza.momento('manana')`); await J.pg(`__plaza.mira(${CALLE})`); await espera(1500); const G = await graba(async () => { for (let i = 0; i <= 40; i++) { await J.pg(`__plaza.gira(${1.57 + i / 40 * 6.283}, ${-.03 + .5 * Math.sin(i / 3)})`); await espera(80); } }, 300); let m = 0; for (let i = 1; i < G.length; i++) m = Math.max(m, Math.abs(G[i][1] / G[i - 1][1] - 1)); dice(m < .05, `mirando alrededor, arriba y abajo: entre ${Math.min(...G.map(g => g[1])).toFixed(2)} y ${Math.max(...G.map(g => g[1])).toFixed(2)} veces, y de un cuadro al otro cambia ${(m * 100).toFixed(1)} % como mucho`);
  dice(!J.errores.length, 'sin errores' + J.errores.slice(0, 3).join(' | ').slice(0, 500));
} catch (e) { mal++; console.log('MAL  ', e.message); }
await J.cierra(); console.log(mal ? `MAL: ${mal}` : 'El ojo se acostumbra.'); process.exit(mal ? 1 : 0);
