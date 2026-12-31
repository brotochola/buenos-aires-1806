// De noche, la sombra que hacen la gente, los animales y las cosas sueltas a la luz de un farol.
// Las paredes no entran: su sombra ya viene en la luz calculada en Blender (blender/hornear_luz.py). Al piso, en la sombra de alguien, se le resta lo que ese farol le habia sumado (LUZ y velas(), en materia.js).
// Cada farol mira para los seis lados, y cada lado es un cuadrado de un mismo mapa: una columna por lado, una fila por farol. Se dibujan solo los lados donde hay alguien.
//   elige(C, ojo, dt)      una vez por cuadro: con que faroles quedarse. C: [cuan cerca esta, x, y, z, quien es, si lo lleva alguien en la mano]
//   dibuja(g, SU, cam)     g: el dibujo de sombras de three.js; SU(p): lo que hay alrededor de un farol, de a uno: [x, y, z, radio, ...las mallas en que esta]
import * as THREE from '../lib/three.js';
import { SOLO_SOMBRA } from './recorte.js';
import { U, FAROLES } from './materia.js';

const { N, LADO, CERCA, LEJOS, BORDE } = FAROLES, HASTA = 45; // HASTA: a cuantos metros del que mira dejan de tener sombra
const LADOS = [[1, 0, 0, 0, 0, 1], [-1, 0, 0, 0, 0, -1], [0, 1, 0, 1, 0, 0], [0, -1, 0, -1, 0, 0], [0, 0, 1, -1, 0, 0], [0, 0, -1, 1, 0, 0]].map(([x, y, z, a, b, c]) => ({ mira: new THREE.Vector3(x, y, z), der: new THREE.Vector3(a, b, c), arr: y ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0) })); // el mismo orden y los mismos ejes que tapa(), en materia.js

export function sombraDeFaroles(R) {
  const T = new THREE.DepthTexture(LADO * 6, LADO * N, THREE.UnsignedShortType); T.compareFunction = THREE.LessEqualCompare; T.minFilter = T.magFilter = THREE.LinearFilter; const mapa = new THREE.WebGLRenderTarget(LADO * 6, LADO * N, { format: THREE.RedFormat, depthTexture: T }); R.initRenderTarget(mapa); U.tFar.value = T;
  const PV = new THREE.Matrix4(), PUESTOS = Array.from({ length: N }, () => ({ id: null, k: 0, x: 0, y: 0, z: 0, mano: false, lejos: 0, lados: -1 })), caras = PUESTOS.flatMap((_, j) => LADOS.map((l, i) => { const cam = new THREE.PerspectiveCamera(Math.atan(BORDE) * 360 / Math.PI, 1, CERCA, LEJOS); cam.matrixAutoUpdate = false; cam.layers.enable(SOLO_SOMBRA); return { j, l, cam, ve: new THREE.Frustum(), mallas: new Set(), en: new THREE.Vector4(i / 6, j / N, 1 / 6, 1 / N) }; }));
  let van = []; const todo = new THREE.Vector2(LADO * 6, LADO * N), uno = new THREE.Vector2(1, 1), ESC = { visible: true, layers: { test: () => false }, children: [] };
  const luz = { name: 'faroles', shadow: { map: mapa, camera: caras[0].cam, mapSize: todo, autoUpdate: true, needsUpdate: true, getFrameExtents: () => uno, updateMatrices() { }, getViewportCount: () => van.length, getCamera: i => { ESC.children = [...van[i].mallas]; return van[i].cam; }, /* three.js la pide justo antes de dibujar cada lado: ahi se le cambia lo que hay */ getViewport: i => van[i].en, getFrustum: i => van[i].ve } };

  function elige(C, ojo, dt) {
    for (const c of C) if (PUESTOS.some(p => p.id === c[4])) c[0] -= 4; C.sort((a, b) => a[0] - b[0]); const van = C.slice(0, N); // el que ya esta tiene ventaja, para que no se turnen
    for (const p of PUESTOS) { const c = van.find(c => c[4] === p.id); p.k = c ? Math.min(1, p.k + dt * 4) : Math.max(0, p.k - dt * 4); if (c) { [, p.x, p.y, p.z] = c; p.mano = c[5]; } else if (!p.k) p.id = null; }
    for (const c of van) { if (PUESTOS.some(p => p.id === c[4])) continue; const p = PUESTOS.find(p => p.id === null); if (p) { [, p.x, p.y, p.z, p.id, p.mano] = c; p.k = 0; p.lados = -1; } }
    PUESTOS.forEach((p, j) => { const d = p.lejos = Math.hypot(p.x - ojo.x, p.y - ojo.y, p.z - ojo.z), k = p.k * Math.min(1, Math.max(0, (HASTA - d) / 10)); U.uFar.value[j].w = k > 0 && p.lados > 0 ? k + (p.mano ? 2 : 0) : 0; }); return PUESTOS;
  }
  function apaga() { for (const p of PUESTOS) { p.id = null; p.k = 0; } for (const u of U.uFar.value) u.w = 0; }
  let turno = 0; const limpia = () => { const e = R.state, gl = R.getContext(); e.setScissorTest(true); e.buffers.depth.setMask(true); for (const j of filas) { e.scissor(todo2.set(0, j * LADO, LADO * 6, LADO)); gl.clear(gl.DEPTH_BUFFER_BIT); } e.setScissorTest(false); }, filas = [], todo2 = new THREE.Vector4();
  // el farol mas cercano se rehace en todos los cuadros. Los otros se turnan, uno por cuadro: de lejos no se nota, y es la mitad del trabajo
  function dibuja(g, SU, cam) {
    const P = PUESTOS.filter(p => p.k > 0), uno = P.reduce((a, p) => !a || p.lejos < a.lejos ? p : a, null), otros = P.filter(p => p !== uno && p.lados >= 0), toca = otros[turno++ % (otros.length || 1)];
    van = []; filas.length = 0; for (let j = 0; j < N; j++) { const p = PUESTOS[j]; if (!p.k || p !== uno && p !== toca && p.lados >= 0) continue; const B = SU(p), antes = van.length; filas.push(j); U.uFar.value[j].set(p.x, p.y, p.z, U.uFar.value[j].w);
      for (let i = 0; i < 6; i++) { const q = caras[j * 6 + i], { mira: m, der: d, arr: a } = q.l; q.mallas.clear();
        for (const [bx, by, bz, br, ...L] of B) { const x = bx - p.x, y = by - p.y, z = bz - p.z, h = x * m.x + y * m.y + z * m.z + br * 1.42; if (Math.abs(x * d.x + y * d.y + z * d.z) < h && Math.abs(x * a.x + y * a.y + z * a.z) < h) for (const o of L) q.mallas.add(o); } if (!q.mallas.size) continue;
        q.cam.matrixWorld.set(d.x, a.x, -m.x, p.x, d.y, a.y, -m.y, p.y, d.z, a.z, -m.z, p.z, 0, 0, 0, 1); q.cam.matrixWorldInverse.copy(q.cam.matrixWorld).invert(); q.ve.setFromProjectionMatrix(PV.multiplyMatrices(q.cam.projectionMatrix, q.cam.matrixWorldInverse)); van.push(q); }
      p.lados = van.length - antes; if (!p.lados) U.uFar.value[j].w = 0; }
    if (!van.length) return; const c = R.clear; R.clear = limpia; g([luz], ESC, cam); R.clear = c;
  }
  return { elige, apaga, dibuja, PUESTOS, mapa, HASTA };
}
