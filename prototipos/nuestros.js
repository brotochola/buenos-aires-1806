// Las plantas que ya tiene el juego y que quedan, sin sus materiales (niebla, luz de la plaza): solo la malla y la foto de las hojas.
import * as THREE from '../src/lib/three.js';
import * as PATIO from '../mundo/plantas/plantas.js';
import { geoMaceta } from '../mundo/plantas/macetas.js';
const DE = u => new URL('../' + u, import.meta.url).href, fotos = {}, foto = (u, repite) => fotos[u] ??= new THREE.TextureLoader().loadAsync(DE(u)).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repite) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }), baja = {}, trae = (u, como) => baja[u] ??= fetch(DE(u)).then(r => r[como]());
const arma = (m, i) => { const g = new THREE.BufferGeometry(); for (const [k, a, d] of m) g.setAttribute(k, new THREE.Float32BufferAttribute(a, d)); g.setIndex(i); return g; };
// en el juego la luz no distingue el lado de atras de una hoja; three.js si, y se veian negras
const deUnLado = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; m.customProgramCacheKey = () => 'hojaDeHoy'; return m; };
const pieza = (geo, map, hoja, carne) => { const mat = new THREE.MeshStandardMaterial({ map, vertexColors: !!geo.attributes.color, roughness: .85, side: hoja || carne ? THREE.DoubleSide : THREE.FrontSide, alphaTest: hoja && map ? .42 : 0 }), m = new THREE.Mesh(geo, hoja ? deUnLado(mat) : mat); m.castShadow = m.receiveShadow = true; return m; };
const junta = L => { const g = new THREE.Group(); g.add(...L); g.userData.triangulos = L.reduce((a, m) => a + (m.geometry.index ?? m.geometry.attributes.position).count / 3, 0); return g; };

// arbol: un modelo de mundo/oeste/modelos. talle: cuanto se agranda
async function arbol({ arbol, talle = 1 }, t) { const [J, bin, tH, tC] = await Promise.all([trae('mundo/oeste/modelos.json', 'json'), trae('mundo/oeste/modelos.bin', 'arrayBuffer'), foto('mundo/oeste/tex/hojas.webp'), foto('mundo/oeste/tex/corteza.jpg', true)]), L = [];
  for (const parte of ['rama', 'hoja', 'carne']) { const de = v => J.mallas.find(m => m.n === `${arbol}.${v}.${parte}`), r = t === 'cerca' ? de('z') || de('a') : de(t); if (!r) continue; const n = r.nv, p = new Uint16Array(bin, r.p, n * 4), c = new Uint8Array(bin, r.c, n * 4), no = new Int8Array(bin, r.no, n * 4), u = new Uint16Array(bin, r.u, n * 2), P = [], N = [], C = [], U = [], hoja = parte === 'hoja';
    for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { P.push((r.min[e] + p[i * 4 + e] / 65535 * r.esc[e]) * talle); N.push(no[i * 4 + e] / 127); C.push((c[i * 4 + e] / 255) ** 2 * r.cm); } const a = u[i * 2] / 65535, b = u[i * 2 + 1] / 65535; U.push(r.uv[0] + a * r.uv[1], r.uv[2] + b * r.uv[3]); }
    L.push(pieza(arma([['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]], [...new Uint16Array(bin, r.i, r.ni)]), parte === 'carne' ? null : hoja ? tH : tC, hoja, parte === 'carne')); } return junta(L); }
// patio: las que arma mundo/plantas/plantas.js con cuentas. [funcion, lo que se le pasa...]; el detalle (1 de cerca, 0 de lejos) va donde dice F
async function patio({ patio: [que, ...con] }, t) { const tH = await foto('mundo/plantas/hojas.webp'), r = PATIO[que](...con.map(x => x === 'F' ? +(t === 'cerca') : x)); return junta(Object.entries(r).filter(([, g]) => g?.attributes).map(([k, g]) => pieza(g, k === 'hoja' ? tH : null, k === 'hoja'))); }
export const nuestro = (q, t = 'cerca') => (q.arbol ? arbol : patio)(q, t); // t: cerca, o b, la de lejos. De los arboles hay uno solo, el de cerca: los de lejos llevan el material del juego (mundo/plantas/lejos.js)
export const maceta = m => junta([pieza(geoMaceta(m), null, false)]);
