// Las tres casas donde se alquila un cuarto. El modelo y su luz salen de blender/cuartos/cuartos.py; aca se arman y se ponen en su lugar.
// Todas miran al norte, al camino. Ejes del generador: a, a lo largo del frente; b, para adentro. En el mundo: x = X - b, z = Z - a.
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js'; import { GLTFLoader } from '../../src/lib/three.js';
import { materia, U } from '../../src/dibujo/materia.js'; import { mate, copias } from '../../src/dibujo/muebles.js';
import { suelo } from '../../src/terreno.js'; import { reserva } from '../oeste/campo.js';
export const DONDE = { viuda: [63, -1690], tonelero: [63, -1752], parda: [63, -1812] }; // el frente de cada una: x, y el medio en z
const MEDIDA = { viuda: [5.5, 5.6, 1.15], tonelero: [5.2, 5.4, 0], parda: [4.3, 4.7, 0] }; export const reservaLugar = () => { for (const k in DONDE) { const [x, z] = DONDE[k], [l, f, v] = MEDIDA[k]; reserva({ x0: x - f, x1: x + v, z0: z - l, z1: z + l }); } }; // medio frente, fondo y vereda. Antes de ponerOeste
export const MOMENTOS = ['manana', 'atardecer', 'noche'];
const COSAS = ['mundo/cabildo/cosas.glb', 'mundo/pulperia/cosas.glb', 'mundo/vida/objetos.glb'], FUERA = 1.2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export async function ponerCuartos({ esc, falla }) {
  const base = SITIO + 'mundo/historia/cuartos.', [J, bin, glbs] = await Promise.all([fetch(base + 'json').then(r => r.json()), fetch(base + 'bin').then(r => r.arrayBuffer()), Promise.all(COSAS.map(u => new GLTFLoader().loadAsync(SITIO + u)))]);
  // los de vida/objetos.glb no llevan el prefijo de los otros
  glbs[2].scene.traverse(o => { if (o.isMesh) o.name = 'pz__' + o.name; });
  const casas = [], obra = {}, mats = new Map();
  const deObra = n => obra[n] ??= (() => { const m = materia(n, new THREE.Color(1, 1, 1), '#888', { campo: 1, gira: 1, vertexColors: true }); delete m.defines.HORNO_PISO; m.defines.LUZ_V = ''; const k = m.customProgramCacheKey; m.customProgramCacheKey = () => 'historia' + k(); return m; })(); // pared con la luz guardada en cada punto
  for (const [nombre, c] of Object.entries(J.casas)) {
    const [X, Z] = DONDE[nombre], [a0, a1, , b1] = c.caja; let Y = -1e9; for (let a = a0; a <= a1; a += .5) for (let b = -1; b <= b1; b += .5) Y = Math.max(Y, suelo(X - b, Z - a)); Y += .03;
    const G = new THREE.Group(), HO = new THREE.Group(); G.name = nombre; G.position.set(X, Y, Z); G.rotation.y = Math.PI / 2; HO.position.set(c.hoja.a, 0, -c.hoja.b); G.add(HO); esc.add(G); const luces = [];
    for (const r of c.mallas) {
      const g = new THREE.BufferGeometry(), n = r.nv, q = new Uint16Array(bin, r.p, n * 4), P = new Float32Array(n * 3), w = new Uint16Array(bin, r.u, n * 2), T = new Float32Array(n * 2), C = new Uint8Array(bin, r.c, n * 4), c2 = new Uint16Array(n * 4);
      for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { P[i * 3 + e] = r.min[e] + q[i * 4 + e] / 65535 * r.esc[e]; c2[i * 4 + e] = Math.min(1, (C[i * 4 + e] / 255) ** 2 * r.ct) * 65535; } c2[i * 4 + 3] = 65535; T[i * 2] = r.uv[0] + w[i * 2] / 65535 * r.uv[2]; T[i * 2 + 1] = r.uv[1] + w[i * 2 + 1] / 65535 * r.uv[3]; }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, r.no, n * 4), 4, true)); g.setAttribute(r.obra ? 'color' : 'tinte', new THREE.BufferAttribute(c2, 4, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(bin, r.i, r.ni) : new Uint16Array(bin, r.i, r.ni), 1));
      if (r.obra) { g.setAttribute('giro', g.attributes.normal); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, r.cara, n * 4), 4, true)); const E = new Float32Array(n * 2); for (let i = 0; i < n; i++) { E[i * 2] = P[i * 3 + 1]; E[i * 2 + 1] = 1; } g.setAttribute('ext', new THREE.BufferAttribute(E, 2)); }
      if (r.l) { const L = r.l.map(o => new THREE.BufferAttribute(new Uint16Array(bin, o, n * 4), 4, true)); g.setAttribute('luzv', L[0]); luces.push([g, L]); }
      g.computeBoundingSphere(); const o = new THREE.Mesh(g, r.obra ? deObra(r.n) : await mate(r.n, !!r.l)); o.receiveShadow = true; o.castShadow = !/^(loza|metal|sebo|barro|paja)$/.test(r.n); (r.de === 'hoja' ? HO : G).add(o);
    }
    const M = {}; for (const [n, m, t] of c.cosas) (M[n] ??= []).push([m, t]); const hechas = new Set(); for (const g of glbs) for (const I of copias(g, M)) { I.receiveShadow = true; I.castShadow = false; G.add(I); hechas.add(I.name); mats.set(I.material.uuid, 1); } for (const n in M) if (!hechas.has(n)) falla('falta el mueble ' + n);
    // el aire de adentro: cuanta luz hay en cada lugar, para la gente y los muebles
    const A = c.aire, N = [A.n[1], A.n[2], A.n[0]], nb = N[0] * N[1] * N[2] * 4, vol = o => { const t = new THREE.Data3DTexture(new Uint8Array(bin, o, nb), ...N); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    const aire = { A: A.A.map(vol), D: A.D.map(vol), top: A.top, O: new THREE.Vector3(X - A.hi[1], Y + A.lo[2], Z - A.hi[0]), T: new THREE.Vector3(A.hi[1] - A.lo[1], A.hi[2] - A.lo[2], A.hi[0] - A.lo[0]), N: new THREE.Vector3(...N) };
    // lo que no se atraviesa, en metros del mundo: x0, x1, z0, z1, y si es pared (1) o mueble (0). La ultima caja es la puerta: cerrada, tapa
    const L = [...c.muros.map(t => [t, 1]), ...c.topes.map(t => [t, 0]), [[c.hoja.a - .05, c.hoja.a + c.hoja.w + .7 * (nombre === 'tonelero'), c.hoja.b - .1, c.hoja.b + .1], 1]], topes = new Float32Array(L.length * 5); L.forEach(([[p, q, r, s], k], i) => topes.set([X - s, X - r, Z - q, Z - p, k], i * 5));
    const punto = ([a, b], g = 0) => ({ x: X - b, z: Z - a, g }); casas.push({ nombre, c, G, hoja: HO, luces, aire, topes, Y, X, Z, abre: 0, quiere: 0, puerta: punto([(c.puerta[0]), -1.15]), timbre: punto([c.puerta[0], .1]), dueno: punto(c.dueno), adentro: punto(c.adentro), cama: punto(c.cama), cuarto: punto(c.cuarto), velas: c.velas.map(([a, b, z]) => new THREE.Vector3(X - b, Y + z, Z - a)) });
  }
  // las llamas: un papelito que siempre mira a la camara. Las del fogon de Rosa son mas grandes
  const todas = casas.flatMap(k => k.velas.map((v, i) => [v, k.nombre === 'parda' && i < 2 ? .30 : .052, i])), LL = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: U.t }, vertexShader: 'varying vec2 u;varying float f;void main(){u=uv;vec3 c=instanceMatrix[3].xyz;float e=instanceMatrix[0].x;f=fract(c.x*3.7+c.z*7.3);vec3 a=normalize(cross(vec3(0.,1.,0.),cameraPosition-c));gl_Position=projectionMatrix*viewMatrix*vec4(c+a*position.x*e*.9+vec3(0.,position.y*e*1.5,0.),1.);}',
    fragmentShader: 'uniform float t;varying vec2 u;varying float f;void main(){float y=u.y,w=sin(t*9.+f*40.+y*5.)*.05*y+sin(t*3.7+f*9.)*.03*y,x=(u.x-.5+w)*2.,a=.52*sqrt(max(y,0.))*pow(max(1.-y*(1.03+.1*sin(t*11.+f*30.)),0.),.72)*1.55;float k=smoothstep(a,a*.25,abs(x))*step(0.,a);vec3 c=mix(vec3(1.,.34,.05),vec3(1.,.80,.42),smoothstep(.9,.15,y)*k);gl_FragColor=vec4(c*k*(.55+.9*smoothstep(.02,.25,y)),1.);}' }), todas.length); const M4 = new THREE.Matrix4(); LL.frustumCulled = false; LL.castShadow = false; LL.userData.mueve = 1; esc.add(LL);
  let momento = 0, puesta = null; const pul = U.uPul.value;
  function enciende(k) { puesta = k; const a = k.aire; U.tAirA.value = a.A[momento]; U.tAirD.value = a.D[momento]; U.airO.value.copy(a.O); U.airT.value.copy(a.T); U.airN.value.copy(a.N); pul.set(1, a.top[momento], J.top[momento], 1); for (let i = 0; i < 9; i++) { const v = (momento || k.nombre === 'parda' && i < 2) && k.velas[i]; if (v) U.uLla.value[i].set(v.x, v.y, v.z, .12); else U.uLla.value[i].w = 0; } }
  const api = { casas, de: n => casas.find(k => k.nombre === n), get momento() { return momento; },
    ponMomento(m) { momento = m; LL.count = m ? todas.length : 0; if (!m) { let n = 0; todas.forEach(([v, e]) => { if (e > .2) { M4.makeScale(e * .8, e * .8, e * .8).setPosition(v.x, v.y, v.z); LL.setMatrixAt(n++, M4); } }); LL.count = n; } else todas.forEach(([v, e], i) => { M4.makeScale(e, e, e).setPosition(v.x, v.y + (e > .2 ? .02 : 0), v.z); LL.setMatrixAt(i, M4); }); LL.instanceMatrix.needsUpdate = true; for (const k of casas) for (const [g, L] of k.luces) g.setAttribute('luzv', L[m]); if (puesta) enciende(puesta); },
    // en que casa esta un punto (con un margen), o null
    donde(x, z, r = 0) { for (const k of casas) { const c = k.c.caja, a = k.Z - z, b = k.X - x; if (a > c[0] - r && a < c[1] + r && b > c[2] - r && b < c[3] + r) return k; } return null; },
    // cuanta luz hay en el aire en un punto, para saber cuanto abrir el ojo. -1: esta afuera
    luzEn(x, y, z) { const k = api.donde(x, z); if (!k) return -1; const a = k.aire, N = a.N, i = clamp(Math.round((x - a.O.x) / a.T.x * (N.x - 1)), 0, N.x - 1), j = clamp(Math.round((y - a.O.y) / a.T.y * (N.y - 1)), 0, N.y - 1), l = clamp(Math.round((z - a.O.z) / a.T.z * (N.z - 1)), 0, N.z - 1), D = a.A[momento].image.data, o = ((l * N.y + j) * N.x + i) * 4; return (D[o] ** 2 * .3 + D[o + 1] ** 2 * .59 + D[o + 2] ** 2 * .11) / 65025 * a.top[momento]; },
    suelo(x, z) { const k = api.donde(x, z, FUERA * 0 + .0); if (k) return k.Y; for (const q of casas) if (q.nombre === 'viuda') { const a = q.Z - z, b = q.X - x; if (a > -5.6 && a < 5.6 && b > -1.15 && b <= 0) return q.Y + .1; } return -1e9; }, // la vereda de la viuda es un escalon
    // devuelve si alguna puerta se movio: hay que rehacer la sombra
    cuadro(dt, t, ojo) {
      let cerca = null, d = 1e9, mueve = false; for (let i = 0; i < casas.length; i++) { const k = casas[i], l = Math.hypot(k.X - 2.7 - ojo.x, k.Z - ojo.z); if (l < d) { d = l; cerca = k; } if (k.abre !== k.quiere) { const p = dt * 1.3; k.abre += clamp(k.quiere - k.abre, -p, p); k.hoja.rotation.y = k.c.hoja.abre * k.abre * k.abre * (3 - 2 * k.abre); k.topes[k.topes.length - 1] = k.abre > .6 ? -1 : 1; mueve = true; } }
      if (cerca !== puesta) enciende(cerca); pul.w = momento ? .96 + .05 * Math.sin(t * 7.3 + 2 * Math.sin(t * 3.1)) * Math.sin(t * 2.2 + 1) + .02 * Math.sin(t * 17) : 1; return mueve;
    } }; return api;
}
