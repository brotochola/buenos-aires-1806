// Prende el audio desde la pagina: baja el banco, lo abre una sola vez y arranca el motor. Hay que llamarla cuando la persona ya toco algo: antes, el navegador no deja sonar.
import { SITIO } from '../rutas.js';
import { T, S } from './columnas.js';
// banco.bin son todas las grabaciones en Opus, pegadas. banco.json dice donde empieza cada una. Se abren todas al cargar y quedan en memoria compartida, sin comprimir: con el juego andando no se abre nada
export async function abreBanco(avisa = () => { }, donde = SITIO + 'recursos/sonido/') {
  const [j, b] = await Promise.all([fetch(donde + 'banco.json').then(r => { if (!r.ok) throw new Error('banco.json: ' + r.status); return r.json(); }), fetch(donde + 'banco.bin').then(r => { if (!r.ok) throw new Error('banco.bin: ' + r.status); return r.arrayBuffer(); })]);
  const N = j.sonidos.length, tomas = new Int32Array(new SharedArrayBuffer(j.tomas.length * T.POR * 4)), sonidos = new Float32Array(new SharedArrayBuffer(N * S.POR * 4)), numero = {}; let total = 0, hechas = 0;
  j.tomas.forEach(([, , largo, canales], i) => { tomas.set([total, largo, canales], i * T.POR); total += largo * canales; }); j.sonidos.forEach((s, i) => { numero[s.id] = i; sonidos.set([s.primera, s.tomas, s.vuelta, s.vol, s.cerca, s.lejos, s.varia], i * S.POR); });
  const banco = new Int16Array(new SharedArrayBuffer(total * 2)), abre = new OfflineAudioContext(1, 1, j.hz);
  const una = async i => { const [de, bytes, largo, canales, borde] = j.tomas[i], a = await abre.decodeAudioData(b.slice(de, de + bytes)), o = tomas[i * T.POR]; for (let c = 0; c < canales; c++) { const x = a.getChannelData(c), n = Math.min(largo, x.length - borde); for (let k = 0, d = o + c * largo; k < n; k++) { const v = x[k + borde] * 32767; banco[d + k] = v > 32767 ? 32767 : v < -32767 ? -32767 : v; } } avisa(++hechas / j.tomas.length); };
  let q = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (q < j.tomas.length) await una(q++); })); return { banco, tomas, sonidos, hz: j.hz, numero, fichas: j.sonidos, bytes: total * 2 };
}
export async function prende(ctx, sync, B) {
  await ctx.audioWorklet.addModule(new URL('./motor.js', import.meta.url)); const cuenta = new SharedArrayBuffer(8), nodo = new AudioWorkletNode(ctx, 'sonido', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { sync: sync.setup('sonido'), banco: { banco: B.banco, tomas: B.tomas, sonidos: B.sonidos, hz: B.hz }, cuenta } }); nodo.onprocessorerror = e => console.error('sonido', e); nodo.connect(ctx.destination);
  return { nodo, ve: new Int32Array(cuenta) }; // ve[0]: cuantas voces suenan
}
