// Arma las mallas de los ranchos del campo con rancho.js y las deja como las pide el juego: una sola malla por rancho y por distancia, con un solo material (materiaRancho, en src/dibujo/materia.js).
// Se hace al cargar y no se baja nada: los doce, con sus tres versiones, llevan medio segundo repartido en pedazos. Lo unico que se baja son las fotos del adobe y la paja, y el techo alto, que es un escaneo.
//   color  el color de ese punto en promedio: lo que se ve con los materiales simples. El material fino lo usa de tinte de la foto
//   ext    [metros sobre el piso, cuanto cielo ve]
//   parte  [de que es (PARTES), cuanto falta de paja, cuanta cal le queda, cuan viejo es]
import * as THREE from '../../src/lib/three.js';
import { rancho } from './rancho.js';
export const PARTES = ['adobe', 'cal', 'madera', 'tabla', 'cuero', 'paja'], D_TOPE = 1.5;
const COLOR = { adobe: [.300, .200, .118], cal: [.300, .200, .118], madera: [.150, .112, .078], tabla: [.165, .122, .084], cuero: [.300, .205, .130], paja: [.285, .215, .125] };
const NADA = { adC: null, adN: null, paC: null, paN: null, cal: null, cuero: null, tabla: null, tierra: null }, MEDIO = { adobe: new THREE.Color(0xd4d1cf), paja: new THREE.Color(0xd0cab4) };
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, HONDO = .8; // cuanto siguen las paredes abajo del piso: el terreno no es llano
export function armaRancho(r, nivel) {
  const g = rancho(NADA, { ...r, nivel, hondo: HONDO }), a = r.largo / 2, b = r.ancho / 2, h = r.alto, th = r.grueso || .38, L = g.children, n = L.reduce((s, o) => s + o.geometry.attributes.position.count, 0), ni = L.reduce((s, o) => s + o.geometry.index.count, 0);
  const P = new Float32Array(n * 3), N = new Int8Array(n * 4), U = new Float32Array(n * 2), C = new Float32Array(n * 3), E = new Float32Array(n * 2), Q = new Uint8Array(n * 4), I = new (n > 65535 ? Uint32Array : Uint16Array)(ni), adentro = r.techo === 0 ? .55 : r.derrumbe ? .3 : .13; let k = 0, q = 0;
  for (const o of L) { const que = o.material.name, parte = PARTES.indexOf(que), { position: p, normal: m, uv: u, color: c, d } = o.geometry.attributes, t = new THREE.Color(...COLOR[que]), i0 = k; if (parte < 0) throw new Error('rancho: no se de que es ' + que);
    if (que === 'paja' && r.paja) { const v = new THREE.Color(r.paja); t.r *= v.r / MEDIO.paja.r; t.g *= v.g / MEDIO.paja.g; t.b *= v.b / MEDIO.paja.b; } if (parte < 2 && r.barro) { const v = new THREE.Color(r.barro); t.r *= v.r / MEDIO.adobe.r; t.g *= v.g / MEDIO.adobe.g; t.b *= v.b / MEDIO.adobe.b; }
    for (let i = 0; i < p.count; i++, k++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), dx = Math.abs(x) - a, dz = Math.abs(z) - b;
      P.set([x, y, z], k * 3); N.set([m.getX(i) * 127, m.getY(i) * 127, m.getZ(i) * 127, 0], k * 4); U.set([u.getX(i), u.getY(i)], k * 2); C.set(c ? [t.r * c.getX(i), t.g * c.getY(i), t.b * c.getZ(i)] : [t.r, t.g, t.b], k * 3);
      let v = 1; if (que !== 'paja') { if (dx < -th * .6 && dz < -th * .6) v = adentro; else if (r.techo !== 0) { v = .92 - (dz > dx ? .46 : .2) * suave(h - 1.1, h + .1, y); if (r.galeria && z > b - .1 && z < b + r.galeria + .1) v = Math.min(v, .5 + .25 * suave(b, b + r.galeria, z)); } }
      E[k * 2] = y; E[k * 2 + 1] = v; Q.set([parte * 32, d ? Math.min(255, d.getX(i) / D_TOPE * 255) : 0, que === 'cal' ? (r.cal || 0) * 255 : 0, r.estado * 255], k * 4); }
    for (const i of o.geometry.index.array) I[q++] = i0 + i; o.geometry.dispose(); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.setAttribute('ext', new THREE.BufferAttribute(E, 2)); G.setAttribute('parte', new THREE.BufferAttribute(Q, 4, true)); G.setIndex(new THREE.BufferAttribute(I, 1)); return G;
}
// una malla de un .glb, con lo que le falta para dibujarse en el campo. cielo: cuanto cielo ve cada punto, segun donde esta
export function deGlb(o, cielo = () => 1) {
  const g = o.geometry, p = g.attributes.position, n = p.count, P = new Float32Array(n * 3), E = new Float32Array(n * 2), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), m = g.attributes.normal, N = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); v.toArray(P, i * 3); E[i * 2] = v.y; E[i * 2 + 1] = cielo(v.x, v.y, v.z); v.fromBufferAttribute(m, i).applyMatrix3(nm).normalize(); N.set([v.x * 127, v.y * 127, v.z * 127, 0], i * 4); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); G.setAttribute('uv', g.attributes.uv); G.setAttribute('ext', new THREE.BufferAttribute(E, 2)); G.setIndex(g.index); return G;
}
