// Las naranjas que se pueden juntar. Cada naranjo de cerca trae 90 frutas en su malla: aca se sacan de ahi y se dibujan aparte, en el mismo lugar, asi cada una se puede agarrar y no vuelve a aparecer.
// Solo los arboles que estan a menos de VER metros tienen las suyas; mas lejos las dibuja el arbol simple, con las de siempre.
import * as THREE from '../../src/lib/three.js';
import { malla } from '../plantas/mallas.js';
import { pedazo, LADO } from '../oeste/campo.js';
import { suelo } from '../../src/terreno.js';
import { materia } from '../../src/dibujo/materia.js';
const VER = 13, ARBOLES = 14, LUCES = 24, NARANJO = 3;
export const ALCANCE = 1.02; // metros desde el hombro: lo que da el brazo (64 cm), mas un paso corto
// separa de la malla las frutas: pedazos sueltos de 17 puntos, naranjas
function separa() {
  const g = malla('naranjo0', 'cerca'), P = g.attributes.position, C = g.attributes.color, I = g.index.array, n = P.count, padre = Int32Array.from({ length: n }, (_, i) => i), raiz = i => { while (padre[i] !== i) i = padre[i] = padre[padre[i]]; return i; };
  for (let i = 0; i < I.length; i += 3) { const a = raiz(I[i]), b = raiz(I[i + 1]), c = raiz(I[i + 2]); padre[b] = a; padre[raiz(c)] = a; } const grupo = new Map(); for (let i = 0; i < n; i++) { const r = raiz(i); let q = grupo.get(r); if (!q) grupo.set(r, q = []); q.push(i); }
  const L = [], fuera = new Uint8Array(n); let molde = null; for (const q of grupo.values()) { if (q.length !== 17) continue; let r = 0, v = 0, x = 0, y = 0, z = 0; for (const i of q) { r += C.getX(i); v += C.getY(i); x += P.getX(i); y += P.getY(i); z += P.getZ(i); } if (r < v * 1.25) continue; x /= 17; y /= 17; z /= 17; let R = 0; for (const i of q) R += Math.hypot(P.getX(i) - x, P.getY(i) - y, P.getZ(i) - z) / 17; L.push([x, y, z, R]); for (const i of q) fuera[i] = 1; molde ??= [r / 17, v / 17]; }
  if (L.length < 20) throw new Error('el naranjo no trae naranjas sueltas'); g.setIndex(new THREE.BufferAttribute(I.filter((_, k) => !fuera[I[k - k % 3]]), 1)); return Float32Array.from(L.flat());
}
export function ponerNaranjas({ esc }) {
  const F = separa(), nF = F.length / 4, geo = new THREE.SphereGeometry(1, 18, 13); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - .10 * Math.max(0, y) ** 8 - .05 * Math.max(0, -y) ** 10; p.setXYZ(i, p.getX(i), y * .95 * k, p.getZ(i)); } geo.computeVertexNormals(); }
  const mat = materia('naranja', new THREE.Color(.80, .235, .018), '#d39a2c', { suelto: 1, alto: 1 }); mat.roughness = .55;
  const I = new THREE.InstancedMesh(geo, mat, ARBOLES * nF); I.frustumCulled = false; I.castShadow = false; I.receiveShadow = true; I.count = 0; I.userData.mueve = 1; esc.add(I);
  // el brillo de las que estan al alcance: una cascara apenas mas grande, encendida en el borde
  const fu = new Float32Array(LUCES), luz = new THREE.InstancedBufferAttribute(fu, 1), gH = geo.clone(); gH.setAttribute('fu', luz); const uT = { value: 0 }, H = new THREE.InstancedMesh(gH, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: uT }, vertexShader: 'attribute float fu;varying float vF;varying vec3 vN,vV;void main(){vF=fu;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float t;varying float vF;varying vec3 vN,vV;void main(){float b=1.-max(dot(normalize(vN),normalize(vV)),0.),p=.82+.18*sin(t*4.5);gl_FragColor=vec4(vec3(1.,.72,.25)*(pow(b,1.3)*1.5+.34)*vF*p,1.);}' }), LUCES); H.frustumCulled = false; H.count = 0; H.userData.mueve = 1; esc.add(H);
  // arboles cerca: x, y, z, escala, giro. lejos: cuales ya no tienen cada fruta
  const A = new Float32Array(ARBOLES * 5), clave = new Int32Array(ARBOLES), quien = new Int32Array(ARBOLES * nF), sacadas = new Set(), pos = new Float32Array(ARBOLES * nF * 3), rad = new Float32Array(ARBOLES * nF), M = new THREE.Matrix4(), va = new THREE.Vector3(); let nA = 0, n = 0, ux = 1e9, uz = 1e9;
  const idDe = (x, z) => (Math.round(x * 4) + 20000) * 7 + Math.round(z * 4) * 90001 | 0;
  function junta(x, z) { // que arboles hay cerca: se hace cada metro caminado
    nA = 0; for (let i = Math.floor((x - VER) / LADO); i <= Math.floor((x + VER) / LADO); i++) for (let j = Math.floor((z - VER) / LADO); j <= Math.floor((z + VER) / LADO); j++) { const Q = pedazo(i, j).plantas; for (let k = 0; k < Q.length && nA < ARBOLES; k += 6) if (Q[k + 3] === NARANJO && (Q[k] - x) ** 2 + (Q[k + 2] - z) ** 2 < VER * VER) { const o = nA * 5; A[o] = Q[k]; A[o + 1] = Q[k + 1]; A[o + 2] = Q[k + 2]; A[o + 3] = Q[k + 4]; A[o + 4] = Q[k + 5]; clave[nA++] = idDe(Q[k], Q[k + 2]); } }
    llena(); }
  function llena() { n = 0; for (let a = 0; a < nA; a++) { const o = a * 5, e = A[o + 3], c = Math.cos(A[o + 4]) * e, s = Math.sin(A[o + 4]) * e; for (let f = 0; f < nF; f++) { const id = clave[a] * 128 + f; if (sacadas.has(id)) continue; const q = f * 4, x = F[q], z = F[q + 2], p = n * 3; pos[p] = A[o] + x * c + z * s; pos[p + 1] = A[o + 1] + F[q + 1] * e; pos[p + 2] = A[o + 2] - x * s + z * c; rad[n] = F[q + 3] * e * 1.02; quien[n] = a * 128 + f; M.makeScale(rad[n], rad[n], rad[n]); M.setPosition(pos[p], pos[p + 1], pos[p + 2]); I.setMatrixAt(n++, M); } } I.count = n; I.instanceMatrix.needsUpdate = true; }
  const api = { I, H, sacadas, pos, cuales: new Int32Array(LUCES), cuantas: 0, mejor: -1, get total() { return n; },
    // S: el hombro; fx, fz: para donde mira la camara. Deja en `mejor` la que se agarraria
    cuadro(t, x, z, S, fx, fz, activo) {
      uT.value = t; if ((x - ux) ** 2 + (z - uz) ** 2 > 1) { ux = x; uz = z; junta(x, z); } let m = -1, nota = 1e9, c = 0;
      if (activo) for (let i = 0; i < n && c < LUCES; i++) { const p = i * 3, dx = pos[p] - S.x, dy = pos[p + 1] - S.y, dz = pos[p + 2] - S.z, h = dx * dx + dz * dz, d = Math.sqrt(h + dy * dy); if (d > ALCANCE || pos[p + 1] < suelo(x, z) + .55) continue; const l = Math.sqrt(h), frente = (dx * fx + dz * fz) / (l + 1e-3); if (frente < .15) continue; api.cuales[c] = i; const q = d * .6 + (1 - frente) * .9; if (q < nota) { nota = q; m = c; } c++; }
      api.cuantas = c; api.mejor = m < 0 ? -1 : api.cuales[m]; for (let k = 0; k < c; k++) { const i = api.cuales[k], r = rad[i] * (i === api.mejor ? 1.24 : 1.12), p = i * 3; M.makeScale(r, r, r); M.setPosition(pos[p], pos[p + 1], pos[p + 2]); H.setMatrixAt(k, M); fu[k] = i === api.mejor ? 1.5 : .75; } H.count = c; if (c) { H.instanceMatrix.needsUpdate = true; luz.needsUpdate = true; } },
    radio: i => rad[i], toma(i) { const q = quien[i], a = q >> 7, f = q & 127; sacadas.add(clave[a] * 128 + f); ux = 1e9; llena(); api.mejor = -1; } };
  return api;
}
export const unaSuelta = (esc, N) => { const o = new THREE.Mesh(N.I.geometry, N.I.material); o.castShadow = true; o.visible = false; o.userData.mueve = 1; o.frustumCulled = false; esc.add(o); return o; }; // la que se lleva la mano
