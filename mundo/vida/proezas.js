// Las animaciones del que juega cuando salta a la carrera, cae de lo alto, se repone y trepa (blender/gente/paso/proezas.py). Vienen aparte del .glb, igual que los pasos de la gente (pasos.js).
// Las que tienen raiz (rodar, trepar) traen el cuerpo contado desde ahi: por donde va la raiz lo dice la fisica (src/proezas.js).
import { AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack } from '../../src/lib/three.js';
const DEDOS = /^(thumb|index|middle|ring|pinky)_.*quaternion$/, baja = (n, como) => fetch(new URL(n, import.meta.url)).then(r => r[como]());
export let REPOSO = null; // el cuerpo parado, hueso por hueso: lo usa el muñeco
export async function conProezas(animaciones) {
  const [{ fps, huesos, hace, reposo }, b] = await Promise.all([baja('proezas.json', 'json'), baja('proezas.bin', 'arrayBuffer')]), D = new Int16Array(b), H = huesos.length, quieto = animaciones.find(a => a.name === 'Idle_Loop');
  REPOSO = reposo; const nuevas = Object.entries(hace).map(([nombre, { n, o }]) => {
    const T = Float32Array.from({ length: n }, (_, i) => i / fps), pistas = huesos.map((h, k) => { const V = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) V[i * 4 + j] = D[o + (i * H + k) * 4 + j] / 32767; return new QuaternionKeyframeTrack(h + '.quaternion', T, V); });
    pistas.push(new VectorKeyframeTrack('pelvis.position', T, Float32Array.from({ length: n * 3 }, (_, i) => D[o + n * H * 4 + i] / 16384)));
    for (const t of quieto.tracks) if (DEDOS.test(t.name)) pistas.push(new QuaternionKeyframeTrack(t.name, [0], t.values.slice(0, 4)));
    return new AnimationClip(nombre, (n - 1) / fps, pistas);
  });
  return [...animaciones.filter(a => !hace[a.name]), ...nuevas];
}
