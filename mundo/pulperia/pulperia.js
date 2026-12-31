// La pulperia de la esquina. De dia esta cerrada: se ven las hojas y los postigos. De noche esta abierta, con las velas prendidas.
// El modelo y su luz salen de blender/pulperia/. Lo de adentro se baja recien la primera vez que se hace de noche.
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { GLTFLoader } from '../../src/lib/three.js';
import { materia, materiaCosa, cargaTextura, U } from '../../src/dibujo/materia.js';
import { ESQUINA, CAJAS } from './cajas.js';
const FOTO = { madera: ['veta', 1.6, 1.9, .62], cana: ['cania', 1.5, 1., .9], arpillera: ['arpillera', .55, 1.6, .95], tela: ['arpillera', .30, 2.4, .95] }, LISO = { vidrio: [.10, 0], loza: [.26, 0], metal: [.34, .9], hierro: [.55, .55], cuero: [.42, 0], sebo: [.5, 0], teja: [.95, 0], barro: [.85, 0], naipe: [.8, 0], piedra: [.95, 0] };
const ES = { afuera: 0, cerrada: 1, abierta: 2, adentro: 2 };          // 0: siempre; 1: solo de dia; 2: solo de noche
const FUERZA = .3; // cuanto alumbran las velas. Va junto con CIERRA en visor.js: cuanto se cierra el ojo al entrar
export async function ponerPulperia({ esc, halo, falla }) {
  const J = await (await fetch(SITIO + 'mundo/pulperia/pulperia.json')).json(); J.top = J.top.map(t => t * FUERZA); const bin = await (await fetch(SITIO + 'mundo/pulperia/mallas.bin')).arrayBuffer(), G = [new THREE.Group(), new THREE.Group(), new THREE.Group()], fotos = {}, mats = {}; let noche = false, lista = 0;
  const foto = async n => { const f = async (q, s) => { const t = await cargaTextura(`${SITIO}mundo/pulperia/${n}_${q}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; }; return Promise.all([f('c', 1), f('n')]); };
  async function mate(m, vert) {
    if (mats[m + vert]) return mats[m + vert]; const F = FOTO[m], [rug, met] = F ? [F[3], 0] : LISO[m], o = new THREE.MeshStandardMaterial({ name: m, roughness: rug, metalness: met, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
    if (F) { const [c, n] = await (fotos[F[0]] ??= foto(F[0])); o.map = c; o.normalMap = n; o.color.setScalar(F[2]); } return mats[m + vert] = materiaCosa(o, { propia: true, vert, metros: F ? F[1] : 1, mugre: m === 'vidrio' || m === 'sebo' || m === 'naipe' ? 0 : m === 'teja' ? .8 : vert ? .3 : .6 });
  }
  async function arma(que) { for (const r of J.mallas) { const [nd, m] = r.n.split('__'), k = ES[nd]; if (!que.includes(k)) continue;
      const g = new THREE.BufferGeometry(), n = r.nv, q = new Uint16Array(bin, r.p, n * 4), P = new Float32Array(n * 3), w = new Uint16Array(bin, r.u, n * 2), T = new Float32Array(n * 2); for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) P[i * 3 + e] = r.min[e] + q[i * 4 + e] / 65535 * r.esc[e]; T[i * 2] = r.uv[0] + w[i * 2] / 65535 * r.uv[2]; T[i * 2 + 1] = r.uv[1] + w[i * 2 + 1] / 65535 * r.uv[2]; }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, r.no, n * 4), 4, true)); const C = new Uint8Array(bin, r.c, n * 4), c2 = new Uint16Array(n * 4); for (let i = 0; i < n * 4; i++) c2[i] = i % 4 === 3 ? 65535 : (C[i] / 255) ** 2 * r.ct * 65535; g.setAttribute('tinte', new THREE.BufferAttribute(c2, 4, true));
      if (r.l !== undefined) g.setAttribute('luzv', new THREE.BufferAttribute(new Uint8Array(bin, r.l, n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(bin, r.i, r.ni) : new Uint16Array(bin, r.i, r.ni), 1)); g.computeBoundingSphere();
      const o = new THREE.Mesh(g, await mate(m, r.l !== undefined)); o.receiveShadow = k < 2; o.castShadow = k < 2 && m !== 'teja' && m !== 'barro'; G[k].add(o); } }
  async function interior() { // lo de noche
    const [luz, aire, glb] = await Promise.all([cargaTextura(SITIO + 'mundo/pulperia/luz.webp', 'color'), fetch(SITIO + 'mundo/pulperia/aire.bin').then(r => r.arrayBuffer()), new GLTFLoader().loadAsync(SITIO + 'mundo/pulperia/cosas.glb'), arma([2])]), N = J.aire.n, nb = N[0] * N[1] * N[2] * 4;
    const vol = o => { const t = new THREE.Data3DTexture(new Uint8Array(aire, o, nb), ...N); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }; U.tAirA.value = vol(0); U.tAirD.value = vol(nb); U.airO.value.set(...J.aire.o); U.airT.value.set(...J.aire.t); U.airN.value.set(...N); U.uPul.value.set(0, J.top[1], J.top[2], 1); J.velas.forEach((v, i) => U.uLla.value[i]?.set(...v, FUERZA * .45));
    // paredes y piso: los mismos materiales de la plaza, con otra imagen de luz
    const horno = { tLuz: { value: luz }, kLuz: { value: 1 }, lTop: { value: new THREE.Vector2(J.top[0], 1) } }, B = {}; for (const p of J.planos) (B[p.m] ??= []).push(p); G[2].userData.top = horno.lTop.value; G[2].userData.t0 = J.top[0];
    for (const [m, L] of Object.entries(B)) { const P = [], Nn = [], T = [], I = []; for (const { o, u, v, r } of L) { const a = P.length / 3, n = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize(); for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(...o.map((c, e) => c + u[e] * s + v[e] * t)); Nn.push(n.x, n.y, n.z); T.push(r[0] + r[2] * s, r[1] + r[3] * t); } I.push(a, a + 1, a + 2, a, a + 2, a + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); G[2].add(new THREE.Mesh(g, materia(m === 'ladrillo_piso' ? 'vereda' : m, new THREE.Color(...(m === 'ladrillo_piso' ? [.24, .125, .08] : [.60, .54, .43])), '#888', null, horno))); }
    // los modelos bajados, repetidos con instancing
    const M = {}; for (const [n, m, t] of J.cosas) (M[n] ??= []).push([m, t]); glb.scene.updateMatrixWorld(true); const eje = new THREE.Matrix4().makeRotationX(-Math.PI / 2), m0 = new THREE.Matrix4(), co = new THREE.Color();
    glb.scene.traverse(o => { if (!o.isMesh) return; const k = (/^pz__/.test(o.name) ? o.name : o.parent.name).slice(4).replace(/_\d+$/, x => M[(/^pz__/.test(o.name) ? o.name : o.parent.name).slice(4)] ? x : ''), L = M[k]; if (!L) return void falla('pulpería: falta ' + o.name); const mt = materiaCosa(o.material, { mugre: .15 }); if (/glass/.test(o.material.name)) { mt.transparent = true; mt.opacity = .18; mt.depthWrite = false; }
      const I = new THREE.InstancedMesh(o.geometry, mt, L.length); L.forEach(([m, t], i) => { m0.fromArray(m).premultiply(eje).multiply(EJE_1).multiply(o.matrixWorld); I.setMatrixAt(i, m0); I.setColorAt(i, co.setRGB(...t)); }); I.computeBoundingSphere(); G[2].add(I); });
    G[2].add(halo(J.velas, 2.1, 1.05)); lista = 2; momento(noche);
  }
  function momento(si) { noche = si; G[1].visible = !si; if (si && !lista) { lista = 1; interior().catch(e => { console.error(e); falla('No se pudo cargar la pulpería: ' + e.message); }); } G[2].visible = si && lista === 2; U.uPul.value.x = G[2].visible ? 1 : 0; if (lista !== 2) G[1].visible = true; }
  G[2].visible = false; await arma([0, 1]); esc.add(...G);
  const adentro = p => { if (!G[2].visible || p.y > 5.5) return 0; const a = ESQUINA[1] - p.z, b = ESQUINA[0] - p.x, f = (v, m) => Math.max(0, Math.min(1, v / m)); return f(Math.min(a, 8.3 - a) + .5, .9) * f(Math.min(b, 7.4 - b) + .5, .9); };
  return { momento, adentro, G, cuadro(t) { if (!G[2].visible) return; const p = .95 + .05 * Math.sin(t * 7.3 + 2 * Math.sin(t * 3.1)) * Math.sin(t * 2.2 + 1) + .02 * Math.sin(t * 17); U.uPul.value.w = p; G[2].userData.top.x = G[2].userData.t0 * p; } };
}
const EJE_1 = new THREE.Matrix4().makeRotationX(Math.PI / 2);         // los modelos salen en ejes de three.js y las matrices estan en los de Blender
export { ESQUINA, CAJAS };
