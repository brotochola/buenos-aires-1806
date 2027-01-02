// Muchos animales en pocos dibujos: la placa les mueve los huesos leyendo las posturas de una textura (las graba prototipos/taller/animales.mjs).
// Un animal es un par de renglones en una lista; no tiene esqueleto ni AnimationMixer. Cada tamaño de malla (cerca, medio, lejos) es un solo dibujo para todos.
import * as THREE from '../src/lib/three.js';
import { GLTFLoader } from '../src/lib/three.js';
import { tG, HASTA, enPlaca, sombraDe, conHuesos, texturaDe, fotosDePelaje, PELAJE, deAve } from '../mundo/animales/posa.js';
import { armaJinete, TALLE } from '../mundo/animales/jinetes.js';
export const NIVELES = ['cerca', 'medio', 'lejos'], CON_CARA = 9; // metros: hasta donde el jinete va con su modelo entero, de 50.000 triangulos; despues, el de 7.500
const CRUCE = .55; // segundos que tarda en pasar de un movimiento al otro

const cargador = new GLTFLoader(), dir = f => new URL('animales/' + f, import.meta.url).href, posturas = async (f, ...cuanto) => texturaDe(new Uint16Array(await (await fetch(dir(f))).arrayBuffer()), ...cuanto); let pelos, datosJ, aperoJ;
// mallas: { cerca: [{ geo, mat, sombra }...], medio: ..., lejos: ... }

// viste(material): para cambiarle el material antes de sumarle el movimiento. palomas.html le pone el del juego
export async function traeAnimal(nombre, conOriginal, viste = null) { await (pelos ??= fotosDePelaje());
  const [g, o] = await Promise.all([cargador.loadAsync(dir(nombre + '.glb')), conOriginal ? cargador.loadAsync(dir(nombre + '_original.glb')) : null]), datos = g.scene.userData, tH = await posturas(nombre + '.bin', datos.huesos, datos.filas), mallas = {}; let piel;
  for (const s of [g, o]) s?.scene.traverse(m => { if (m.isMesh) { piel ??= m.material; mallas[m.name] = [{ geo: conHuesos(m.geometry) }]; } }); if (piel.map) piel.map.anisotropy = 8; if (viste) piel = viste(piel); piel.side = datos.ave ? THREE.DoubleSide : THREE.FrontSide; const pelaje = PELAJE[nombre] ?? (datos.ave ? deAve(datos) : null); enPlaca(piel, tH, true, 0, pelaje && { ...pelaje, ave: !!datos.ave }); const sombra = sombraDe(piel, tH, true); for (const [m] of Object.values(mallas)) Object.assign(m, { mat: piel, sombra });
  const escala = Math.min(1, Math.max(.24, datos.largo / 2.4)); return { nombre, ...datos, hasta: datos.hasta ?? HASTA.map(d => d * escala), tH, mallas, material: piel }; // un animal chico cambia de malla mas cerca: a 16 metros una gallina son veinte puntos de la pantalla
}
// el recado: va atado a los huesos del animal, asi que se mueve con sus mismas posturas
export async function traeRecado(animal) { const g = await cargador.loadAsync(dir('recado.glb')), mallas = {}; let mat; g.scene.traverse(m => { if (m.isMesh) { mat ??= m.material; mallas[m.name] = [{ geo: conHuesos(m.geometry) }]; } }); for (const t of [mat.map, mat.normalMap]) t.anisotropy = 8; mat.side = THREE.DoubleSide; enPlaca(mat, animal.tH); const sombra = sombraDe(mat, animal.tH); for (const [m] of Object.values(mallas)) Object.assign(m, { mat, sombra }); return { mallas, material: mat }; }
// Cualquiera que tenga sus posturas en jinetes.json
export async function traeJinete(quien, recado) { datosJ ??= fetch(dir('jinetes.json')).then(r => r.json()); aperoJ ??= cargador.loadAsync(dir('apero.glb')); const datos = (await datosJ)[quien], trae = f => fetch(dir(f)).then(r => r.arrayBuffer()), [cuerpo, ap, g, red] = await Promise.all([trae('jinete_' + quien + '.bin'), aperoJ, quien === 'nadie' ? null : cargador.loadAsync(new URL('../mundo/vida/' + quien + '.glb', import.meta.url).href), datos.telas && trae('telas_' + quien + '.bin')]);
  const { tH, partes } = armaJinete(quien, datos, new Uint16Array(cuerpo), red && new Int16Array(red), g?.scene, ap.scene), S = new Map(), viste = (m, hondo) => { const k = m.uuid + hondo; if (!S.has(k)) { const c = m.clone(); enPlaca(c, tH, false, hondo); if (c.map) c.map.anisotropy = 8; S.set(k, { mat: c, sombra: sombraDe(c, tH, false, hondo) }); } return S.get(k); };
  return { quien, ...datos, mallas: Object.fromEntries(Object.entries(partes).map(([n, L]) => [n, L.map(p => ({ geo: p.geo, ...viste(p.de ?? recado.material, p.hondo) }))])) }; }

// un ave en el aire: levanta o baja el pico (cabeceo) y se recuesta para doblar (ladeo). Primero se recuesta, despues levanta el pico y al final gira
function recuesta(L, o, b, t) { const s = Math.sin(b.rumbo), c = Math.cos(b.rumbo), u = Math.sin(-b.cabeceo), v = Math.cos(b.cabeceo), p = Math.sin(-b.ladeo), q = Math.cos(b.ladeo); L[o] = (c * q + s * u * p) * t; L[o + 1] = v * p * t; L[o + 2] = (c * u * p - s * q) * t; L[o + 4] = (s * u * q - c * p) * t; L[o + 5] = v * q * t; L[o + 6] = (s * p + c * u * q) * t; L[o + 8] = s * v * t; L[o + 9] = -u * t; L[o + 10] = c * v * t; }
// Todos los que comparten malla y tamaño: un dibujo por material, cualquiera sea la cantidad
class Tanda {
  constructor(L, max, grupo) { const nuevo = d => new THREE.InstancedBufferAttribute(new Float32Array(max * d), d).setUsage(THREE.DynamicDrawUsage); this.D = { iA: nuevo(4), iB: nuevo(4), iPelo: nuevo(4), iT: nuevo(2) }; this.lugar = nuevo(16); this.todos = [this.lugar, ...Object.values(this.D)]; this.n = 0;
    this.I = L.map(({ geo, mat, sombra }) => { const G = geo.clone(); for (const k in this.D) G.setAttribute(k, this.D[k]); const I = new THREE.InstancedMesh(G, mat, 1); I.instanceMatrix = this.lugar; I.customDepthMaterial = sombra; I.castShadow = I.receiveShadow = true; I.frustumCulled = false; I.count = 0; grupo.add(I); return I; }); }
  pon(b, talle, A, B, t0 = b.t0, cruce = CRUCE) { const i = this.n++, s = Math.sin(b.rumbo) * talle, c = Math.cos(b.rumbo) * talle, L = this.lugar.array, o = i * 16, T = this.D.iT.array; L[o] = L[o + 10] = c; L[o + 2] = -s; L[o + 8] = s; L[o + 5] = talle; L[o + 1] = L[o + 3] = L[o + 4] = L[o + 6] = L[o + 7] = L[o + 9] = L[o + 11] = 0; L[o + 12] = b.x; L[o + 13] = b.y; L[o + 14] = b.z; L[o + 15] = 1; if (b.cabeceo || b.ladeo) recuesta(L, o, b, talle); this.D.iA.array.set(A, i * 4); this.D.iB.array.set(B, i * 4); this.D.iPelo.array.set(b.pelo, i * 4); if (b.recado) this.D.iPelo.array[i * 4 + 3] += 2; T[i * 2] = t0; T[i * 2 + 1] = cruce; }
  sube() { for (const I of this.I) { I.count = this.n; I.visible = this.n > 0; } if (this.n) for (const a of this.todos) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
  get triangulos() { return this.n * this.I.reduce((a, I) => a + I.geometry.index.count / 3, 0); }
  suelta() { for (const I of this.I) { I.geometry.dispose(); I.dispose(); } }
}
export class Manada {
  constructor(animal, max, recado = null) { this.animal = animal; this.recado = recado; this.max = max; this.lista = []; this.grupo = new THREE.Group(); this.fijo = null; this.tandas = new Map(); }
  tanda(que, nivel) { let t = this.tandas.get(que); if (!t) this.tandas.set(que, t = {}); return t[nivel] ??= new Tanda(que.mallas[nivel] ?? que.mallas.cerca, this.max, this.grupo); }
  // un animal nuevo. talle: 1 es el tamaño del modelo. recado: ensillado o no. jinete: lo que devuelve traeJinete, o nada
  suma({ x = 0, y = 0, z = 0, rumbo = 0, clip = 'quieto', talle = 1, pelo = [1, 1, 1, 0], fase = Math.random(), recado = false, jinete = null } = {}) { const c = this.animal.clips[clip], ritmo = 1 / Math.sqrt(talle), a = [c.ini, c.n, fase * c.n, c.fps * ritmo], b = { x, y, z, rumbo, clip, antes: clip, talle, ritmo, pelo, recado, jinete, a: [...a], b: a, t0: -9, v: c.v * talle * ritmo, v0: 0 }; b.v0 = b.v; this.lista.push(b); return b; }
  // pasa a otro movimiento sin cortes. Entre pasos (paso, trote, galope) sigue con la misma pata; los demas arrancan desde su principio, o desde donde se pida
  // Para bajar la cabeza a comer, y para subirla, pasa antes por un movimiento puente: baja o sube. Mientras tanto, b.quiere es lo que va a hacer despues
  hace(b, clip, desde = 0) { const C = this.animal.clips; if (b.puente) { b.quiere = clip; return; } if (b.clip === clip) return; const puente = C[clip].entra ?? C[b.clip].sale; if (!puente) return this.pasa(b, clip, desde);
    const T = C[puente].puente / b.ritmo, c = C[C[clip].entra ? clip : 'quieto'], fps = c.fps * b.ritmo, t = tG.value; this.pasa(b, puente); b.quiere = clip; b.puente = { hasta: t + T, T, clip: C[clip].entra ? clip : 'quieto', b: [c.ini, c.n, ((-(t + T) * fps) % c.n + c.n) % c.n, fps] }; }
  llega(b) { const { clip, b: sigue } = b.puente, q = b.quiere; b.a = b.b = sigue; b.antes = b.clip = clip; b.t0 = -9; b.puente = b.quiere = null; this.hace(b, q); } // el puente termina justo en la postura con la que empieza lo que sigue: no hace falta mezclar
  pasa(b, clip, desde = 0) { const antes = this.animal.clips[b.clip], c = this.animal.clips[clip], t = tG.value, [, n, f, w] = b.b; b.v0 = this.velocidad(b); b.a = b.b; b.antes = b.clip; const zancada = antes.v && c.v ? ((t * w + f) % n) / n : desde, fps = c.fps * b.ritmo; b.b = [c.ini, c.n, (((zancada * c.n - t * fps) % c.n) + c.n) % c.n, fps]; b.clip = clip; b.v = c.v * b.talle * b.ritmo; b.t0 = t; }
  velocidad(b) { const k = Math.min(1, Math.max(0, (tG.value - b.t0) / CRUCE)); return b.v0 + (b.v - b.v0) * k * k * (3 - 2 * k); }
  llevaHecho(b) { return ((tG.value * b.b[3] + b.b[2]) % b.b[1]) / b.b[1]; } // por donde va del movimiento, de 0 a 1
  mueve(dt) { for (const b of this.lista) { if (b.puente && tG.value >= b.puente.hasta) this.llega(b); const v = this.velocidad(b) * dt, gira = this.animal.clips[b.clip].gira; if (gira) b.rumbo += gira * dt; b.x += Math.sin(b.rumbo) * v; b.z += Math.cos(b.rumbo) * v; } }
  dibuja(cam) { // reparte los animales que entran en la vista entre los tres tamaños, cada uno con lo que lleva encima
    M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.setFromProjectionMatrix(M); for (const t of this.tandas.values()) for (const n in t) t[n].n = 0;
    for (const b of this.lista) { const d = Math.hypot(b.x - cam.position.x, cam.position.y - b.y - Math.min(1, this.animal.alto * .6), b.z - cam.position.z); S.center.set(b.x, b.y + 1, b.z); S.radius = 3.5; if (!F.intersectsSphere(S) && !(this.sol && b.vuela > 1 && sombraEnVista(b, this.sol))) continue; // con la sombra incluida, a ojo
      const nivel = this.fijo ?? NIVELES[d < this.animal.hasta[0] ? 0 : d < this.animal.hasta[1] ? 1 : 2]; this.tanda(this.animal, nivel).pon(b, b.talle, b.a, b.b, b.t0, b.cruce); if (b.recado && this.recado) this.tanda(this.recado, nivel === 'original' ? 'cerca' : nivel).pon(b, b.talle, b.a, b.b);
      // el jinete tiene otros numeros de cuadro, pero va por la misma parte del movimiento que el caballo
      const j = b.jinete, c = j?.clips, P = b.puente; if (c && c[P?.clip ?? b.clip]) { const ahora = P?.clip ?? b.clip, pasa = (de, [, n, f, w]) => { const q = c[de] ?? c[ahora], k = q.n / n; return [q.ini, q.n, f * k, w * k]; }; this.tanda(j, nivel === 'original' ? 'cerca' : nivel === 'cerca' && !this.fijo && j.gente && d > CON_CARA ? 'medio' : nivel).pon(b, b.talle / TALLE, pasa(b.antes, b.a), pasa(ahora, P?.b ?? b.b), b.t0, P?.T ?? CRUCE); } }
    for (const t of this.tandas.values()) for (const n in t) t[n].sube();
  }
  get cuenta() { let triangulos = 0, dibujos = 0, animales = 0; for (const [q, t] of this.tandas) for (const n in t) if (t[n].n) { triangulos += t[n].triangulos; dibujos += t[n].I.length; if (q === this.animal) animales += t[n].n; } return { triangulos, dibujos, animales }; }
  suelta() { this.grupo.removeFromParent(); for (const t of this.tandas.values()) for (const n in t) t[n].suelta(); }
}
const M = new THREE.Matrix4(), F = new THREE.Frustum(), S = new THREE.Sphere();
// la sombra de un ave que va alto cae lejos de ella: puede verse la sombra y no el ave. sol: para donde esta. b.vuela: a cuantos metros del piso va
function sombraEnVista(b, sol) { const k = b.vuela / Math.max(.15, sol.y); S.center.set(b.x - sol.x * k, b.y - b.vuela, b.z - sol.z * k); S.radius = 1; return F.intersectsSphere(S); }
export const reloj = tG;
