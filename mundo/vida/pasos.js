// Los pasos de la gente: cada uno camina a su manera, copiado de una captura de una persona real (blender/gente/paso/multitud.py).
// El .glb de cada cuerpo trae los dos pasos de antes, iguales para todos. Aca se los cambia por los suyos, con el mismo nombre: la ropa, las sombras y las huellas salen de ellos.
// Cada paso nuevo lleva en `v` a cuantos metros por segundo hay que llevarlo para que el pie apoyado no patine
import { AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack } from '../../src/lib/three.js';
const FPS = 24, DEDOS = /^(thumb|index|middle|ring|pinky)_/;
let archivo; const trae = () => archivo ??= fetch(new URL('pasos.bin', import.meta.url)).then(r => r.arrayBuffer()).then(b => { const n = new Uint32Array(b, 0, 1)[0]; return { ...JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), D: new Int16Array(b, 4 + n) }; });
export async function conPasos(q, animaciones) {
  const { huesos, pasos, D } = await trae(); if (!pasos[q]) return animaciones; const H = huesos.length;
  return animaciones.map(a => {
    const p = pasos[q][a.name]; if (!p) return a; const { n, v, o } = p, T = Float32Array.from({ length: n + 1 }, (_, i) => i / FPS), pistas = [], toma = (de, c, k) => { const V = new Float32Array((n + 1) * c); for (let i = 0; i <= n; i++) for (let j = 0; j < c; j++) V[i * c + j] = de(i % n, j) / k; return V; }; // el ultimo cuadro es el primero
    huesos.forEach((h, b) => { const V = toma((i, j) => D[o + (i * H + b) * 4 + j], 4, 32767); for (let j = 0, s = 0; j < 4; j++) { s += V[j] * V[n * 4 - 4 + j]; if (j === 3 && s < 0) for (let i = 0; i < 4; i++) V[n * 4 + i] *= -1; } pistas.push(new QuaternionKeyframeTrack(h + '.quaternion', T, V)); });
    pistas.push(new VectorKeyframeTrack('pelvis.position', T, toma((i, j) => D[o + n * H * 4 + i * 3 + j], 3, 16384)));
    for (const t of a.tracks) if (DEDOS.test(t.name) && /quaternion$/.test(t.name)) pistas.push(new QuaternionKeyframeTrack(t.name, [0], t.values.slice(0, 4))); // los dedos, como venian
    return Object.assign(new AnimationClip(a.name, n / FPS, pistas), { v });
  });
}
