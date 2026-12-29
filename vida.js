// Gente y carretas. Las personas salen de blender/gente/ (MPFB + tela simulada); las animaciones son de Quaternius (CC0).
// Cada persona trae tres versiones: de cerca (50 mil triangulos), de lejos (7.500, una sola textura) y muy lejos (1.500).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
const al = L => L[Math.floor(Math.random() * L.length)], C = (...c) => new THREE.Color(...c);
// el color de fabrica del poncho, el rebozo, la pollera... se multiplica por uno de estos
const MANTO = { hombre: [C(1, 1, 1), C(1.5, 1.35, 1.2), C(.55, .6, .8), C(1.25, .8, .65), C(.6, .55, .5)], mujer: [C(1, 1, 1), C(2.2, 1.25, .7), C(.5, .48, .45), C(3.8, 3.0, 1.9), C(1.7, .5, .4)] };
const ABAJO = { hombre: [C(1, 1, 1), C(1.7, 1.5, 1.2), C(.9, 1.1, 1.6)], mujer: [C(1, 1, 1), C(.3, 1.4, 3.0), C(.6, 1.8, 1.1), C(1.25, 2.6, 1.3), C(.35, .95, .9)] };
const L = new GLTFLoader(), trae = u => L.loadAsync(new URL('vida/' + u + '.glb', import.meta.url).href);
export async function cargarVida(materiaGente, materiaMadera) {
  const n = ['hombre', 'mujer', 'carreta', 'rueda'], g = Object.fromEntries((await Promise.all(n.map(trae))).map((x, i) => [n[i], x])), S = [], mats = {};
  const clips = Object.fromEntries(['hombre', 'mujer'].map(q => [q, Object.fromEntries(g[q].animations.map(a => [a.name, a]))]));
  // los materiales se comparten: uno por prenda y por color, no uno por persona
  const mat = (q, m, o, k) => mats[q + m.name + (o.lejos ? 'L' : '') + k] ??= materiaGente(m, o);
  function persona(q, clip, escala = 1) {
    const r = clone(g[q].scene), i = Math.floor(Math.random() * MANTO[q].length), j = Math.floor(Math.random() * ABAJO[q].length), niveles = [[], [], []];
    r.traverse(o => { if (!o.isMesh) return; const m = o.material, lejos = /^lejos/.test(m.name), N = /puntito/.test(o.name) || /puntito/.test(o.parent.name) ? 2 : lejos ? 1 : 0; niveles[N].push(o); o.frustumCulled = false; o.castShadow = N > 0 || /^(piel|manto|abajo|botas|sombrero|camisa)/.test(m.name); o.receiveShadow = true; o.visible = false;
      o.material = lejos ? mat(q, m, { manto: MANTO[q][i], lejos }, i) : m.name === 'manto' ? mat(q, m, { manto: MANTO[q][i] }, i) : m.name === 'abajo' ? mat(q, m, { tinte: ABAJO[q][j] }, j) : mat(q, m, {}, ''); });
    const caja = new THREE.Group(); caja.add(r); caja.scale.setScalar(escala * (.96 + Math.random() * .08)); const mx = new THREE.AnimationMixer(r), c = clips[q][clip] || clips[q].Idle_Loop, a = mx.clipAction(c); a.timeScale = .92 + Math.random() * .16; a.play(); mx.setTime(Math.random() * c.duration);
    const s = { caja, mx, a, x: 0, niveles, nivel: -1, ver(k) { if (k === s.nivel) return; s.nivel = k; niveles.forEach((L, i) => L.forEach(o => { o.visible = i === k; })); } }; S.push(s); return s;
  }
  function carreta() { // sin bueyes por ahora: desuncida, descansando en el pertigo
    const G = new THREE.Group(), viste = o => { o.traverse(x => { if (x.isMesh) { x.material = mats['c' + x.material.name] ??= materiaMadera(x.material); x.castShadow = x.receiveShadow = true; } }); return o; }, c = viste(g.carreta.scene.clone()); c.rotation.y = -Math.PI / 2; G.add(c);
    const ruedas = [-1.02, 1.02].map(x => { const w = viste(g.rueda.scene.clone()), e = new THREE.Group(), q = new THREE.Group(); w.position.y = -1.15; q.add(w); q.rotation.y = -Math.PI / 2; e.add(q); e.position.set(x, 1.15, 0); e.rotation.x = Math.random() * 6; G.add(e); return e; }); return { caja: G, ruedas };
  }
  return { persona, carreta, S, clips };
}
