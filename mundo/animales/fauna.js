// Los animales del juego y los que montan. De cada tipo hay un solo dibujo por tamaño de malla, cualquiera sea la cantidad: la placa les mueve los huesos leyendo las posturas de una textura (posa.js).
// Un animal es un lugar en el mundo (b.caja, que se acomoda como cualquier objeto) y dos numeros por movimiento: cual, y por donde va. No tiene esqueleto.
//   const b = F.animal('vaca', 'pasta')   nace haciendo eso, y despues alterna solo (VIDAS). Con 'paso' anda: el andar y la velocidad de las patas salen de cuanto se movio de verdad, asi no patina
//   F.monta(b, 'mujer', 2)                lo ensilla y le pone alguien arriba; el numero cambia el color de la ropa. F.monta(b, 'nadie'): ensillado y solo
//   F.hace(b, 'ladra')                    cambia de movimiento sin cortes
//   F.cuelga(b, [cerca, lejos], mat)      algo que va prendido al lomo.  F.ata(b, [x, y, z]): devuelve una funcion que dice donde esta ahora ese punto del cuerpo
//   b.guiada = true; F.lleva(b, 'corre', 1.4)   lo lleva otro, que dice que hace y a cuantos metros por segundo va: las gallinas (gallinas.js)
//   b.fuera = true                        no existe por ahora: ni se dibuja ni se mueve.  b.fija = true: se queda en la postura que tiene
//   F.empieza(b, 'descansa', .37)         arranca de cero con otra cosa, sin mezclar: para los que se mudan de lugar. El numero elige pelaje y tamaño, siempre los mismos
//   F.gesto(b, 'lazo')                    el jinete hace otra cosa con el brazo al mismo compas del caballo, si ese andar la tiene grabada ('galopito_lazo'). F.gesto(b): vuelve a lo de siempre
//   F.mano(b, 'der', o)                   deja en o donde esta ahora el puño del jinete: 'der' o 'izq'
//   F.bulto(b)                            lo que ocupa, para la fisica
// Las palomas, los patos y las ratas que caminan solos estan en sueltos.js, y las gallinas en gallinas.js
// Los modelos salen de animaJS, de Max Liebscher (MIT). Los empaqueta prototipos/taller/animales_al_juego.mjs en fauna.bin.
import * as THREE from '../../src/lib/three.js';
import { GLTFLoader } from '../../src/lib/three.js';
import { A } from '../../src/ajustes.js';
import { entra, envia, SOLO_SOMBRA } from '../../src/dibujo/recorte.js';
import { cede } from '../../src/dibujo/detalle.js';
import { ESPECIES, VIDAS } from './especies.js';
import { enPlaca, sombraDe, conHuesos, huesoDe, prestada, texturaDe, fotosDePelaje, PELAJE, deAve, HASTA } from './posa.js';
import { armaJinete, TALLE } from './jinetes.js';
const NIVELES = ['cerca', 'medio', 'lejos'], CRUCE = .55, CON_CARA = 9, L = new GLTFLoader(), deMedio = THREE.DataUtils.fromHalfFloat; // CRUCE: segundos que tarda en pasar de un movimiento a otro. CON_CARA: hasta cuantos metros el jinete va con su modelo entero, de 50.000 triangulos

// las posturas y las telas vienen comprimidas: ver aprieta(), en animales_al_juego.mjs
async function suelta(trozo, filas) { const P = new Uint8Array(await new Response(new Blob([trozo]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), n = P.length / 2, W = n / filas, D = new Uint16Array(n); for (let c = 0, k = 0; c < W; c++) for (let i = 0, a = 0; i < filas; i++, k++) { const z = P[k] | P[n + k] << 8; a = a + (z >>> 1 ^ -(z & 1)) & 65535; D[i * W + c] = a; } return D; }

// Todos los que comparten malla y tamaño. sombra: la lista que solo se ve en los mapas de sombra
class Tanda {
  constructor(piezas, grupo, radio, sombra) { this.n = this.alFarol = 0; this.max = 6; this.datos = { iA: 4, iB: 4, iPelo: 4, iT: 2 }; this.I = piezas.map(({ geo, mat, oscura }) => { const I = new THREE.InstancedMesh(prestada(geo), mat, 1); I.customDepthMaterial = oscura; I.frustumCulled = false; I.count = 0; I.visible = false; I.matrixAutoUpdate = false; I.name = 'fauna'; I.castShadow = sombra; I.receiveShadow = !sombra; if (sombra) { I.layers.set(SOLO_SOMBRA); I.userData.mueve = radio; } grupo.add(I); return I; }); this.agranda(this.max); }
  agranda(max) { const antes = this.D, lugar = this.lugar, nuevo = (d, de) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * d), d).setUsage(THREE.DynamicDrawUsage); if (de) a.array.set(de.array); return a; }; this.max = max; this.lugar = nuevo(16, lugar); this.D = {}; for (const k in this.datos) this.D[k] = nuevo(this.datos[k], antes?.[k]); for (const I of this.I) { I.instanceMatrix = this.lugar; for (const k in this.D) I.geometry.setAttribute(k, this.D[k]); } }
  pon(M, e, A, a, B, b, pelo, ensillado, k) { if (this.n === this.max) this.agranda(this.max * 2); const i = this.n++, l = this.lugar.array, { iA, iB, iPelo, iT } = this.D, o = i * 16, p = i * 4; for (let c = 0; c < 16; c++) l[o + c] = c < 12 ? M[c] * e : M[c]; const x = iA.array, y = iB.array, q = iPelo.array; x[p] = A.ini; x[p + 1] = A.n; x[p + 2] = a; y[p] = B.ini; y[p + 1] = B.n; y[p + 2] = b; if (pelo) { q[p] = pelo[0]; q[p + 1] = pelo[1]; q[p + 2] = pelo[2]; q[p + 3] = pelo[3] + (ensillado ? 2 : 0); } iT.array[i * 2] = -k; iT.array[i * 2 + 1] = 1; } // con el reloj en cero, el sombreador toma -(-k)/1: cuanto lleva del cambio
  sube() { for (const I of this.I) { I.count = this.n; I.visible = this.n > 0; } if (this.n) { envia(this.lugar, this.n); for (const k in this.D) envia(this.D[k], this.n); } }
}

export const bajaFauna = () => Promise.all([fetch(new URL('fauna.bin', import.meta.url)).then(r => r.arrayBuffer()), fotosDePelaje()]).then(q => q[0]);
export async function cargaFauna({ datos: b, materiaGente, ropaDe, tintesDe, gente, daSombra, grupo }) { // datos: lo que devuelve bajaFauna(). ropaDe(quien, pieza, material, color, lejos): el material de una prenda. tintesDe(quien, color): [poncho o rebozo, pantalon o pollera]. gente(quien): la escena de su modelo
  const n = new Uint32Array(b, 0, 1)[0], J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), trozo = q => { const [o, l] = J.archivos[q]; return b.slice(4 + n + o, 4 + n + o + l); }, escena = async q => (await L.parseAsync(trozo(q), '')).scene;
  // un material de los de siempre, con su luz, su bruma y sus faroles, y el movimiento encima
  const comun = (m, tH, pelo, pelaje, lado) => { m = materiaGente(m, { cosa: true }); m.side = lado; if (m.map) m.map.anisotropy = 8; return { mat: enPlaca(m, tH, pelo, 0, pelaje), oscura: sombraDe(m, tH, pelo) }; };
  const especies = {}; for (const q in J.animales) { const d = J.animales[q], P = await suelta(trozo(q + '.pos'), d.filas), tH = texturaDe(P, d.huesos, d.filas), s = await escena(q + '.glb'), mallas = {}; let mat; const pelaje = PELAJE[q] ?? (d.ave ? deAve(d) : null);
    s.traverse(m => { if (!m.isMesh) return; m.material.name = 'fauna'; mat ??= comun(m.material, tH, true, pelaje && { ...pelaje, ave: !!d.ave }, d.ave ? THREE.DoubleSide : THREE.FrontSide); mallas[m.name] = [{ geo: conHuesos(m.geometry), ...mat }]; });
    const escala = Math.min(1, Math.max(.24, d.largo / 2.4)); especies[q] = { q, ...d, andar: d.clips.paso ? 'paso' : 'galope', corre: ['galopito', 'galope'].find(c => d.clips[c]), P, tH, mallas, hasta: d.hasta ?? HASTA.map(x => x * escala), tandas: {}, radio: Math.max(.5, d.largo * .8) }; await cede(); } // un animal chico cambia de malla mas cerca: a 16 metros una gallina son veinte puntos de la pantalla
  // el recado va atado a los huesos del caballo, asi que se mueve con sus mismas posturas
  const caballo = especies.caballo, recado = { mallas: {}, tandas: {}, radio: 2.4 }; let cuero, telaRecado; { const s = await escena('recado.glb'); s.traverse(m => { if (!m.isMesh) return; telaRecado = m.material; cuero ??= comun(m.material, caballo.tH, false, null, THREE.DoubleSide); recado.mallas[m.name] = [{ geo: conHuesos(m.geometry), ...cuero }]; }); }
  const apero = await escena('apero.glb'), cuerpos = {}, montados = {};
  async function trae(quien) { const d = J.jinetes[quien], red = d.telas && [await suelta(trozo(quien + '.pollera'), filasTela(d)), await suelta(trozo(quien + '.manto'), filasTela(d))], C = await suelta(trozo(quien + '.pos'), d.filas); let R = null; if (red) { R = new Int16Array(red[0].length + red[1].length); R.set(red[0]); R.set(red[1], red[0].length); } cuerpos[quien] = { ...d, ...armaJinete(quien, d, C, R, quien === 'nadie' ? null : gente(quien), apero) }; await cede(); }
  const filasTela = d => Object.values(d.clips).reduce((s, c) => s + Math.ceil(c.n / (c.quieto ? d.telas.cada : 1)), 1); for (const q in J.jinetes) await trae(q);
  // la misma persona con otra ropa es otro dibujo, pero usa los mismos puntos y las mismas posturas
  function vestido(quien, color) { const k = quien + color; if (montados[k]) return montados[k]; const c = cuerpos[quien], hechos = new Map(), viste = p => { const id = (p.de?.uuid ?? 'recado') + p.hondo; if (!hechos.has(id)) { const lejos = /^(lejos|puntito)$/.test(p.nombre), m = p.de ? ropaDe(quien, p.nombre, p.de, color, lejos) : materiaGente(telaRecado, { cosa: true }); if (m.map) m.map.anisotropy = 8; hechos.set(id, { oscura: sombraDe(m, c.tH, false, p.hondo), mat: enPlaca(m, c.tH, false, p.hondo, null, lejos ? tintesDe(quien, color) : null) }); } return hechos.get(id); }; return montados[k] = { quien, clips: c.clips, P: c.tH.image.data, huesos: c.tH.image.width / 3, gente: c.gente, tandas: {}, radio: 2.4, mallas: Object.fromEntries(NIVELES.map(n => [n, c.partes[n].map(p => ({ geo: p.geo, ...viste(p) }))])) }; }
  const TANDAS = []; function tanda(que, nivel, sombra) { const k = nivel + (sombra ? 'S' : ''); let t = que.tandas[k]; if (!t) { const m = que.mallas[nivel]; if (!m?.length) return null; /* el caballo ensillado sin nadie, de lejos, no lleva riendas */ TANDAS.push(t = que.tandas[k] = new Tanda(m, grupo, que.radio, sombra)); } return t; }
  const prepara = que => { for (const n of NIVELES) tanda(que, n, false); for (const n of ['medio', 'lejos']) tanda(que, n, true); }; for (const q in especies) prepara(especies[q]); prepara(recado); // todas desde el principio, aunque esten vacias: asi sus programas se arman con la pantalla de carga puesta

  // ---------- la vida de cada uno ----------
  const TODOS = [], p0 = new THREE.Vector3(), rueda = V => { let s = 0; for (const [, , , w] of V) s += w; let r = Math.random() * s; for (const v of V) if ((r -= v[3]) <= 0) return v; return V[0]; };
  function animal(t, clip = 'quieto', e = 1) {
    const E = ESPECIES[t], s = especies[E.usa || t], C = s.clips, talle = E.talle * e * (.94 + Math.random() * .1), caja = new THREE.Group(); caja.scale.setScalar(talle); caja.visible = false;
    const b = { t, s, caja, talle, ritmo: 1 / Math.sqrt(talle / E.talle), pelo: E.pelos[Math.floor(Math.random() * E.pelos.length)], vida: VIDAS[clip] ?? null, anda: clip === 'paso', clip, A: C[clip], a: Math.random() * C[clip].n, B: C[clip], b: 0, k: 1, puente: false, quiere: null, falta: 0, vel: 0, guiada: false, cruce: .2, ult: new THREE.Vector3(NaN, 0, 0), fuera: false, fija: false, jinete: null, gA: '', gB: '', cosas: [], d: 1e9, ve: false, som: false, pisa: s.largo * talle > .6 ? .16 + s.largo * talle * .11 : 0 }; b.b = b.a; b.falta = 2 + Math.random() * 14; TODOS.push(b); return b; }
  function empieza(b, clip, h) { const E = ESPECIES[b.t], C = b.s.clips; if (h !== undefined) { b.pelo = E.pelos[Math.floor(h * 97 % 1 * E.pelos.length)]; b.talle = E.talle * (.93 + h * 31 % 1 * .12); b.caja.scale.setScalar(b.talle); } b.vida = VIDAS[clip] ?? null; b.anda = false; b.clip = clip; b.A = b.B = C[clip]; b.a = b.b = Math.random() * b.B.n; b.k = 1; b.puente = false; b.quiere = null; b.falta = 2 + Math.random() * 14; return b; }
  function anda(b, si, clip) { b.anda = si; if (si) { b.vida = null; b.ult.copy(b.caja.position); return; } b.vida = VIDAS[clip] ?? null; b.falta = 3 + Math.random() * 6; hace(b, clip); } // el que camina de a ratos: ver sueltos.js
  // Las patas apoyan en la misma parte del paso cualquiera sea el andar (pata: en que parte del movimiento apoya la primera). Un cambio no empieza hasta que termina el anterior: si no, pega un salto
  function lleva(b, clip, v) { b.vel = v; if (b.clip === clip || b.k < 1) return; const de = b.B, c = b.s.clips[clip]; b.A = de; b.a = b.b; b.B = c; b.b = ((c.v ? de.v ? b.a / de.n - de.pata + c.pata : c.pata + .25 : clip === 'picotea' ? 0 : Math.random()) + 1) % 1 * c.n; b.clip = clip; b.k = 0; b.cruce = c.v > 1 ? .14 : clip === 'picotea' ? .35 : .22; }
  const marcha = (c, b, dt) => dt * (c.v ? c.fps * Math.min(3, Math.max(.35, b.vel / b.talle / c.v)) : c.fps * b.ritmo);
  const bulto = b => { const [x, y, z] = ESPECIES[b.t].choca, k = b.talle / ESPECIES[b.t].talle, p = b.caja.position, h = b.jinete ? 1.1 : y * k; return [p.x, p.y, p.z, b.caja.rotation.y, x * k, h, z * k, 0, h, 0]; };
  const monta = (b, quien, color = 0) => { b.jinete = vestido(quien, color); prepara(b.jinete); return b; };
  // Pasa a otro movimiento mezclando el de antes. Entre paso y trote sigue con la misma pata. Para bajar la cabeza a comer, y para subirla, hay un movimiento puente: b.quiere es lo que va a hacer despues
  function hace(b, clip) { const C = b.s.clips; if (!C[clip]) return; if (b.puente) { b.quiere = clip; return; } if (b.clip === clip) return; const p = C[clip].entra ?? C[b.clip].sale; if (p && C[p]) { b.puente = true; b.quiere = clip; b.sigue = C[clip].entra ? clip : 'quieto'; pasa(b, p); } else pasa(b, clip); }
  const gesto = (b, g = '') => { if (b.gB === g) return; pasa(b, b.clip); b.gB = g; };
  function pasa(b, clip) { const antes = b.s.clips[b.clip], c = b.s.clips[clip]; b.gA = b.gB; b.A = b.B; b.a = b.b; b.B = c; b.b = antes.v && c.v ? b.a / b.A.n * c.n : 0; b.clip = clip; b.k = 0; }
  function avanza(b, dt) {
    if (b.fija) return; if (b.guiada) { b.a = (b.a + marcha(b.A, b, dt)) % b.A.n; b.b = (b.b + marcha(b.B, b, dt)) % b.B.n; b.k = Math.min(1, b.k + dt / b.cruce); return; }
    if (b.anda) { const m = p0.distanceTo(b.ult); if (m < 1.5 && dt > 0) b.vel += (m / dt - b.vel) * Math.min(1, dt * 5); b.ult.copy(p0); const C = b.s.clips, v = b.vel / b.talle, { andar, corre } = b.s; hace(b, v < C[andar].v * .15 ? b.parado ?? 'quieto' : C.trote && v > (C.paso.v + C.trote.v) * .5 ? corre && v > (C.trote.v + C[corre].v) * .5 ? corre : 'trote' : andar); }
    else if (b.vida && (b.falta -= dt) < 0) { const [clip, de, a] = rueda(b.vida); b.falta = de + Math.random() * (a - de); hace(b, clip); }
    const fps = c => c.v && b.anda ? c.fps * Math.min(1.7, Math.max(.35, b.vel / b.talle / c.v)) * (b.recula ? -1 : 1) : c.fps * b.ritmo; b.a = (b.a + dt * fps(b.A) + b.A.n) % b.A.n; b.b += dt * fps(b.B); b.k = Math.min(1, b.k + dt / CRUCE);
    if (b.puente && b.b >= b.B.n - 1) { const q = b.quiere; b.clip = b.sigue; b.A = b.B = b.s.clips[b.clip]; b.a = b.b = 0; b.k = 1; b.puente = false; b.quiere = null; hace(b, q); } else if (!b.puente) b.b = (b.b + b.B.n) % b.B.n; } // el puente termina justo en la postura con la que empieza lo que sigue

  // ---------- donde esta un hueso ahora: para lo que cuelga y para los lazos ----------
  const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), suma = (E, s, c, f, h, w) => { if (w <= 0) return; const x = Math.floor(f) % c.n, k = f - Math.floor(f); for (const [i, q] of [[x, 1 - k], [(x + 1) % c.n, k]]) { const o = ((c.ini + i) * s.huesos + h) * 12; for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) E[j * 4 + r] += deMedio(s.P[o + r * 4 + j]) * q * w; } };
  const hueso = (b, h, m) => { const E = m.elements, k = b.k * b.k * (3 - 2 * b.k); E.fill(0); E[15] = 1; suma(E, b.s, b.A, b.a, h, 1 - k); suma(E, b.s, b.B, b.b, h, k); return m; }, parado = (s, h, m) => { const E = m.elements; E.fill(0); E[15] = 1; suma(E, s, s.clips.quieto, 0, h, 1); return m; };
  // El puño de la mano que lleva el lazo, o el de las riendas: los dos estan grabados con el apero, detras de los huesos de la persona (prototipos/taller/jinetes.mjs)
  const PUNO = { der: 19, izq: 16 }, suyo = (j, s, X, g) => { for (const n in s.clips) if (s.clips[n] === X) return j.clips[n + '_' + g] ?? j.clips[n] ?? j.clips.quieto; return j.clips.quieto; };
  function mano(b, cual, o) { const { s, jinete: j } = b, E = m2.elements, k = b.k * b.k * (3 - 2 * b.k), A = suyo(j, s, b.A, b.gA), B = suyo(j, s, b.B, b.gB), h = j.gente + PUNO[cual]; E.fill(0); E[15] = 1; suma(E, j, A, b.a / b.A.n * A.n, h, 1 - k); suma(E, j, B, b.b / b.B.n * B.n, h, k); return o.set(E[12], E[13], E[14]).divideScalar(TALLE).applyMatrix4(b.caja.matrixWorld); }
  const lomo = (() => { const { skinIndex: H, skinWeight: W } = recado.mallas.lejos[0].geo.attributes, n = {}; for (let i = 0; i < H.count; i++) for (let c = 0; c < 4; c++) { const h = huesoDe(H, i, c); n[h] = (n[h] || 0) + huesoDe(W, i, c); } return +Object.keys(n).reduce((a, h) => n[h] > n[a] ? h : a); })(); // el que mas mueve al recado
  function cuelga(b, [cerca, lejos], mat) { const m = new THREE.Mesh(cerca, mat); m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; b.caja.add(m); b.caja.userData.mueve = 2.4; b.cosas.push({ m, cerca, lejos, desde: parado(b.s, lomo, new THREE.Matrix4()).invert() }); return b; }
  function ata(b, [x, y, z]) { const s = b.s, g = s.mallas.medio[0].geo.attributes, v = new THREE.Vector3(), t = new THREE.Vector3(), pos = (i, m) => { t.set(0, 0, 0); for (let c = 0; c < 4; c++) { const w = huesoDe(g.skinWeight, i, c); if (w > 0) t.addScaledVector(v.fromBufferAttribute(g.position, i).applyMatrix4(m(huesoDe(g.skinIndex, i, c))), w); } return t; }; let mejor = 1e9, cual = 0; for (let i = 0; i < g.position.count; i++) { const p = pos(i, h => parado(s, h, m2)), d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < mejor) { mejor = d; cual = i; } } return o => o.copy(pos(cual, h => hueso(b, h, m2))).applyMatrix4(b.caja.matrixWorld); }

  // ---------- donde pisa ----------
  // pies: en que cuadro del paso apoya cada pata (cuando llega mas adelante) y donde. De cada pata se sigue el punto mas bajo
  for (const s of Object.values(especies)) { if (s.ave || s.largo < .5) continue; const g = s.mallas.medio[0].geo.attributes, w = new THREE.Vector3(), lugar = (i, m, o) => { o.set(0, 0, 0); for (let c = 0; c < 4; c++) { const k = huesoDe(g.skinWeight, i, c); if (k > 0) o.addScaledVector(w.fromBufferAttribute(g.position, i).applyMatrix4(m(huesoDe(g.skinIndex, i, c))), k); } return o; };
    const P = []; for (let i = 0; i < g.position.count; i++) P.push(lugar(i, h => parado(s, h, m2), new THREE.Vector3())); const abajo = P.map((p, i) => [p, i]).filter(([p]) => p.y < s.alto * .06), zs = abajo.map(([p]) => p.z), medio = (Math.min(...zs) + Math.max(...zs)) / 2, patas = [0, 1, 2, 3].map(q => abajo.filter(([p]) => p.x > 0 === !!(q & 1) && p.z > medio === !!(q & 2)).sort((a, b) => a[0].y - b[0].y)[0]?.[1]).filter(i => i !== undefined);
    for (const c of Object.values(s.clips)) if (c.v) c.pies = patas.map(i => { const q = { f: 0, x: 0, z: -9 }, o = new THREE.Vector3(); for (let f = 0; f < c.n; f++) { lugar(i, h => { const E = m2.elements; E.fill(0); E[15] = 1; suma(E, s, c, f, h, 1); return m2; }, o); if (o.z > q.z) Object.assign(q, { f: (f + 1) % c.n, x: o.x, z: o.z }); } return q; }); }
  // le avisa a f(animal, x, z, rumbo) cada vez que uno apoya una pata, a menos de `hasta` metros
  function pisadas(hasta, f) { for (const b of TODOS) { const P = b.B.pies; if (!P || !b.anda || b.fuera || b.d > hasta || b.vel < .1) { b.iba = -1; continue; } const a = b.iba, z = b.b, M = b.caja.matrixWorld.elements; b.iba = z; if (a < 0 || b.pisaba !== b.B) { b.pisaba = b.B; continue; }
    for (const q of P) if (a <= z ? q.f > a && q.f <= z : q.f > a || q.f <= z) f(b, M[0] * q.x + M[8] * q.z + M[12], M[2] * q.x + M[10] * q.z + M[14], Math.atan2(M[8], M[10])); } }

  // ---------- en cada cuadro ----------
  const colgadoDeAlgoApagado = o => { for (o = o.parent; o; o = o.parent) if (!o.visible) return true; return false; }; let faroles = [];
  function actualiza(dt, ojo) {
    for (const t of TANDAS) t.n = t.alFarol = 0; const van = [];
    for (const b of TODOS) { if (b.fuera || !b.caja.parent || colgadoDeAlgoApagado(b.caja)) { b.caja.visible = b.ve = b.som = false; b.d = 1e9; continue; }
      b.caja.updateWorldMatrix(true, false); p0.setFromMatrixPosition(b.caja.matrixWorld); const d = b.d = p0.distanceTo(ojo), alto = b.s.alto * b.talle + (b.jinete ? .9 : 0), r = b.s.radio * b.talle + (b.jinete ? .4 : 0); if (d > A.genteNada * Math.min(1, .3 + b.s.largo * .5)) { /* una gallina a mas de 130 metros no llega a dos puntos de la pantalla */ b.caja.visible = b.ve = b.som = false; if (b.anda) b.ult.copy(p0); continue; }
      avanza(b, dt); b.ve = entra(p0.x, p0.y + alto * .5, p0.z, Math.max(r, alto * .6)); b.som = d < A.sombraAnimales * Math.min(1, .35 + b.s.largo * .3) && (b.ve || daSombra(p0, alto)); b.caja.visible = b.cosas.length > 0 && (b.ve || b.som); if (!b.ve && !b.som) continue;
      b.alFarol = b.som && faroles.some(f => f.id !== null && (p0.x - f.x) ** 2 + (p0.z - f.z) ** 2 < 100); van.push(b);
      for (const c of b.cosas) { c.m.geometry = d > 16 ? c.lejos : c.cerca; hueso(b, lomo, c.m.matrix).multiply(c.desde); c.m.matrixWorldNeedsUpdate = true; } }
    // los que estan al lado de un farol que hace sombra van primeros en la lista de sombras: esa sombra se dibuja aparte, con esos solos (sombraFaroles, en visor.js)
    for (const cerca of [true, false]) { for (const b of van) if (b.alFarol === cerca) pinta(b); if (cerca) for (const t of TANDAS) t.alFarol = t.n; } for (const t of TANDAS) { t.sube(); for (const I of t.I) I.userData.alFarol = t.alFarol; }
  }
  function pinta(b) { const M = b.caja.matrixWorld.elements, { s, d, jinete: j } = b, i = d < s.hasta[0] ? 0 : d < s.hasta[1] ? 1 : 2, pon = (que, nivel, sombra, e) => { const t = tanda(que, nivel, sombra); if (!t) return; if (que === j) { const a = suyo(j, s, b.A, b.gA), z = suyo(j, s, b.B, b.gB); t.pon(M, e, a, b.a / b.A.n * a.n, z, b.b / b.B.n * z.n, null, false, b.k); } else t.pon(M, 1, b.A, b.a, b.B, b.b, b.pelo, !!j, b.k); };
    if (b.ve) { pon(s, NIVELES[i], false); if (j) { pon(recado, NIVELES[i], false); pon(j, i === 0 && d > CON_CARA && j.quien !== 'nadie' ? 'medio' : NIVELES[i], false, 1 / TALLE); } }
    if (b.som) { const n = d < 14 ? 'medio' : 'lejos'; pon(s, n, true); if (j) { pon(recado, n, true); pon(j, n, true, 1 / TALLE); } } }
  // en que listas de sombra esta un animal, para la luz de los faroles (alrededor, en visor.js)
  const enSombra = b => { const n = b.d < 14 ? 'medio' : 'lejos'; return (b.jinete ? [b.s, recado, b.jinete] : [b.s]).flatMap(q => tanda(q, n, true)?.I ?? []); };
  return { animal, monta, hace, lleva, gesto, mano, empieza, anda, bulto, cuelga, ata, actualiza, pisadas, enSombra, TODOS, grupo, conFaroles(l) { faroles = l; }, sombras: () => TANDAS.filter(t => t.I[0].castShadow).flatMap(t => t.I),
    // lo que se ve ahora de los animales, para el panel y las pruebas
    cuenta() { let animales = 0, triangulos = 0, dibujos = 0; for (const b of TODOS) animales += b.ve; for (const t of TANDAS) if (t.n && !t.I[0].castShadow) { dibujos += t.I.length; triangulos += t.n * t.I.reduce((a, I) => a + I.geometry.index.count / 3, 0); } return { hay: TODOS.length, animales, triangulos, dibujos }; } };
}
