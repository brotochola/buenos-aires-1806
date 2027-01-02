// Lo que hace la gente de la calle: charlar, esperar, fumar, apoyarse, sentarse, dormir la mona, barrer, pedir, rezar, saludar, y caminar lento, apurado o borracho.
// Sale de capturas de personas reales: lo hornea blender/gente/paso/calle.py en calle.bin. Las que van contra una pared la tienen PARED metros atras del lugar donde esta la persona.
import { AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack } from '../../src/lib/three.js';
export const PARED = .32;
let archivo; export const bajaCalle = () => { trae().catch(() => { }); }; /* para pedirlo antes: mientras baja se arma lo demas */ const trae = () => archivo ??= fetch(new URL('calle.bin', import.meta.url)).then(r => r.arrayBuffer()).then(b => { const n = new Uint32Array(b, 0, 1)[0]; return { ...JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), D: new Int16Array(b, 4 + n) }; });
// las animaciones de siempre y, atras, las de este cuerpo. El que no tiene ninguna se queda como estaba
export async function conCalle(q, animaciones) {
  const { huesos, mueve: M, hace, D } = await trae(), L = [...animaciones]; if (!hace[q]) return L;
  for (const nombre in hace[q]) { const { n, o, fps, v = 0 } = hace[q][nombre], T = new Float32Array(n + 1), pistas = []; for (let i = 0; i <= n; i++) T[i] = i / fps;
    for (let b = 0; b < M; b++) { const V = new Float32Array((n + 1) * 4); let s = 0; for (let i = 0; i <= n; i++) for (let j = 0; j < 4; j++) V[i * 4 + j] = D[o + ((i % n) * M + b) * 4 + j] / 32767; // el ultimo cuadro es el primero
      for (let j = 0; j < 4; j++) s += V[n * 4 + j] * V[n * 4 - 4 + j]; if (s < 0) for (let j = 0; j < 4; j++) V[n * 4 + j] *= -1; pistas.push(new QuaternionKeyframeTrack(huesos[b] + '.quaternion', T, V)); }
    const dedos = o + n * M * 4, pelvis = dedos + (huesos.length - M) * 4, P = new Float32Array((n + 1) * 3); for (let b = M; b < huesos.length; b++) { const V = new Float32Array(4); for (let j = 0; j < 4; j++) V[j] = D[dedos + (b - M) * 4 + j] / 32767; pistas.push(new QuaternionKeyframeTrack(huesos[b] + '.quaternion', [0], V)); } // los dedos, quietos
    for (let i = 0; i <= n; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = D[pelvis + (i % n) * 3 + j] / 16384; pistas.push(new VectorKeyframeTrack('pelvis.position', T, P));
    L.push(Object.assign(new AnimationClip(nombre, n / fps, pistas), { v, cada: 24 / fps, dosManos: nombre === 'Barre' })); }
  return L;
}
