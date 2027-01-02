// Prende el audio desde la pagina: baja el banco, lo abre una sola vez y arranca el motor. Hay que llamarla cuando la persona ya toco algo: antes, el navegador no deja sonar.
import { SITIO } from '../rutas.js';
import { T, S } from './columnas.js';
// banco.bin son todas las grabaciones en Opus, pegadas. banco.json dice donde empieza cada una. Se abren todas al cargar y quedan en memoria compartida, sin comprimir: con el juego andando no se abre nada
// voces: 1 trae tambien los que dejan oir gente (voces.bin). El juego no los usa: Facundo pidio "por ahora sin voces"
export async function abreBanco(avisa = () => { }, voces = 0, donde = SITIO + 'recursos/sonido/') {
  const trae = (f, k) => fetch(donde + f).then(r => { if (!r.ok) throw new Error(f + ': ' + r.status); return r[k](); }), [j, b0, b1] = await Promise.all([trae('banco.json', 'json'), trae('banco.bin', 'arrayBuffer'), voces ? trae('voces.bin', 'arrayBuffer') : null]);
  if (!voces) { j.tomas.length = j.sinVoces; for (const s of j.sonidos) if (s.voz) s.tomas = 0; }
  const N = j.sonidos.length, tomas = new Int32Array(new SharedArrayBuffer(j.tomas.length * T.POR * 4)), sonidos = new Float32Array(new SharedArrayBuffer(N * S.POR * 4)), numero = {}; let total = 0, hechas = 0;
  j.tomas.forEach(([, , largo, canales], i) => { tomas.set([total, largo, canales], i * T.POR); total += largo * canales; }); j.sonidos.forEach((s, i) => { numero[s.id] = i; sonidos.set([s.primera, s.tomas, s.vuelta, s.vol, s.cerca, s.lejos, s.varia], i * S.POR); });
  const banco = new Int16Array(new SharedArrayBuffer(total * 2)), abre = new OfflineAudioContext(1, 1, j.hz);
  const una = async i => { const [de, bytes, largo, canales, borde] = j.tomas[i], a = await abre.decodeAudioData(de < b0.byteLength ? b0.slice(de, de + bytes) : b1.slice(de - b0.byteLength, de - b0.byteLength + bytes)), o = tomas[i * T.POR]; for (let c = 0; c < canales; c++) { const x = a.getChannelData(c), n = Math.min(largo, x.length - borde); for (let k = 0, d = o + c * largo; k < n; k++) { const v = x[k + borde] * 32767; banco[d + k] = v > 32767 ? 32767 : v < -32767 ? -32767 : v; } } avisa(++hechas / j.tomas.length); };
  let q = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (q < j.tomas.length) await una(q++); })); return { banco, tomas, sonidos, hz: j.hz, numero, fichas: j.sonidos, bytes: total * 2 };
}
export async function prende(ctx, sync, B, sale = ctx.destination) {
  await ctx.audioWorklet.addModule(new URL('./motor.js', import.meta.url)); const cuenta = new SharedArrayBuffer(8), nodo = new AudioWorkletNode(ctx, 'sonido', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { sync: sync.setup('sonido'), banco: { banco: B.banco, tomas: B.tomas, sonidos: B.sonidos, hz: B.hz }, cuenta } }); nodo.onprocessorerror = e => console.error('sonido', e); nodo.connect(sale);
  return { nodo, ve: new Int32Array(cuenta) }; // ve[0]: cuantas voces suenan
}
