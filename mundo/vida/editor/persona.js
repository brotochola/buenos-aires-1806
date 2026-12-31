// Una persona entera, armada desde su receta (receta.js): el cuerpo y la ropa de un modelo, la cabeza en vivo de cualquiera, pelo, pañuelo, sombrero, tela con fisica y andar.
//   const p = await Persona.nace(receta, escena)   la arma y la suma a la escena
//   await p.usa(receta)                            la cambia; devuelve false si cambio el cuerpo: ahi hay que hacerla de nuevo
//   p.anda(dt, M); p.gesticula(dt, M); p.cae(dt, M)   un cuadro, en tres partes para poder medirlas por separado. M: lo que dice el panel (ver editor.js)
import * as THREE from '../../../src/lib/three.js';
import { GLTFLoader, clone } from '../../../src/lib/three.js';
import { traeCabeza, traeRasgosDeTodos, traePelos, ponCabeza, creaCara, foto, Animo } from '../cara.js';
import { deformaciones } from '../cara/rasgos.js';
import { MUJERES, CON_PANO } from './receta.js';
import { cualEs, tiñe, colorDe, conFisica, redesDe, rehace, completaMujer, cose, pasoDeTela, muestraRed } from './ropa.js';
const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), v = new THREE.Vector3(), w = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), Y = new THREE.Vector3(0, 1, 0);
export const ANDARES = { Walk_Formal_Loop: 'Paso de paseo', Walk_Loop: 'Paso de todos los días', Walk_Farol: 'Con el farol en alto', Jog_Fwd_Loop: 'Al trote', Sprint_Loop: 'Corriendo' };

// ---------- los modelos ----------
const DE_LA_CABEZA = /^(pelo|mota|ojo|panuelo|sombrero|cinta|hebilla|patillas)/, modelos = {}; // lo que va en la cabeza se saca del cuerpo: se vuelve a poner segun la receta
export const modelo = q => modelos[q] ??= new GLTFLoader().loadAsync(new URL('../' + q + '.glb', import.meta.url).href).then(g => prepara(g, q));
async function prepara(g, q) {
  const D = await traeCabeza(q), raiz = g.scene, fuera = [], T = { q, D, raiz, clips: Object.fromEntries(g.animations.map(a => [a.name, a])), mz: new THREE.AnimationMixer(raiz), sueltos: {}, velocidades: {} }; raiz.traverse(o => { if (o.isMesh && (/^(lejos|puntito)/.test(o.name) || /^lejos/.test(o.material.name))) fuera.push(o); }); fuera.forEach(o => o.removeFromParent());
  raiz.traverse(o => { if (!o.isMesh) return; const m = o.material, n = cualEs(m); m.side = THREE.DoubleSide; m.metalness = n === 'hebilla' || n.startsWith('botones') ? .8 : 0; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    if (n === 'piel') m.roughness = .68; if (/^(camisa|piel)/.test(n)) { m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 40; } if (n === 'abajo' && !MUJERES.has(q)) { m.polygonOffset = true; m.polygonOffsetFactor = 4; m.polygonOffsetUnits = 120; } // los hombres llevan la camisa por afuera del pantalon
    if (n === 'piel') T.piel = o; if (DE_LA_CABEZA.test(n)) (T.sueltos[n] ??= []).push(enMetros(o, D.escala)); });
  raiz.traverse(o => { if (o.isSkinnedMesh) rehace(o, D); }); if (MUJERES.has(q)) completaMujer(T, q === 'negra' ? '#4a2a1c' : '#b98a70');
  { // de la piel del modelo queda lo que no cubren la cara en vivo ni la ropa. Cerca de un puño o de un ruedo esta hundida unos milimetros, para que no asome
    const o = T.piel, G = T.pielSinCabeza = new THREE.BufferGeometry(), ix = o.geometry.index.array, queda = [], P = o.geometry.attributes.position, p = new Float32Array(P.count * 3); for (const k in o.geometry.attributes) G.setAttribute(k, o.geometry.attributes[k]); for (let i = 0; i < P.count; i++) p.set([P.getX(i), P.getY(i), P.getZ(i)], i * 3); D.hunde_i.forEach((i, j) => { for (let c = 0; c < 3; c++) p[i * 3 + c] += D.hunde_d[j * 3 + c] / D.escala; }); G.setAttribute('position', new THREE.BufferAttribute(p, 3));
    for (let t = 0; t < ix.length / 3; t++) if (!D.fuera[t]) queda.push(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]); G.setIndex(queda); }
  return T;
}
// lo que va en la cabeza pesa entero en ese hueso: alcanza con la malla quieta, en metros
function enMetros(o, e) { const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, n = P.count, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), m = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set([P.getX(i) * e, P.getY(i) * e, P.getZ(i) * e], i * 3); m.set([N.getX(i), N.getY(i), N.getZ(i)], i * 3); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); if (o.geometry.attributes.uv) g.setAttribute('uv', o.geometry.attributes.uv); g.setIndex(o.geometry.index); return { g, m: o.material }; }
// a que velocidad hay que llevarla para que el pie apoyado no patine: lo que retrocede ese pie en el paso
function velocidad(T, clip) { return T.velocidades[clip] ??= (() => { const c = T.clips[clip].duration, F = 48, V = [], h = ['ball_l', 'ball_r'].map(n => T.raiz.getObjectByName(n)); T.mz.stopAllAction(); T.mz.clipAction(T.clips[clip]).play(); const pies = Array.from({ length: F + 1 }, (_, i) => { T.mz.setTime(i / F * c * .9999); T.raiz.updateMatrixWorld(true); return h.map(b => b.getWorldPosition(new THREE.Vector3())); }); for (let i = 0; i < F; i++) { const q = pies[i][0].y < pies[i][1].y ? 0 : 1; V.push((pies[i][q].z - pies[i + 1][q].z) * F / c); } V.sort((a, b) => a - b); return Math.max(.3, V[Math.floor(F * (/Sprint|Jog/.test(clip) ? .8 : .5))]); })(); }

// ---------- calzar algo en otra cabeza ----------
// La deformacion pareja (girar, correr, estirar) que mejor lleva el craneo de uno al de otro. Los puntos son los mismos en todos: es una cuenta de minimos cuadrados
function calce(de, hacia, K) {
  const L = []; for (let i = 0; i < de.length / 3 && i * 3 < K.length; i++) if (K[i * 3 + 1] > .655 && Math.abs(K[i * 3]) < .085) L.push(i); const a = [0, 0, 0], b = [0, 0, 0], P = L.map(i => [de[i * 3], de[i * 3 + 1], de[i * 3 + 2]]), Q = L.map(hacia); for (let i = 0; i < L.length; i++) for (let c = 0; c < 3; c++) { a[c] += P[i][c] / L.length; b[c] += Q[i][c] / L.length; }
  const A = new THREE.Matrix3(), C = new THREE.Matrix3(), ea = A.elements.fill(0), ec = C.elements.fill(0); P.forEach((p, i) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { ea[c * 3 + r] += (p[r] - a[r]) * (p[c] - a[c]); ec[c * 3 + r] += (Q[i][r] - b[r]) * (p[c] - a[c]); } }); const m = C.multiply(A.invert()), M = new THREE.Matrix4().setFromMatrix3(m); w.fromArray(a).applyMatrix3(m); return M.setPosition(b[0] - w.x, b[1] - w.y, b[2] - w.z); }
// A que distancia del medio de la cabeza esta lo que se puso encima, para cada lado. Con eso el pelo se aplasta debajo, en vez de atravesarlo
const AN = 72, AL = 36; function mapaDe(mallas, C) { const Z = new Float32Array(AN * AL).fill(9), pon = p => { v.copy(p).sub(C); const r = v.length(), i = Math.min(AN - 1, Math.floor((Math.atan2(v.x, v.z) / PI + 1) / 2 * AN)), j = Math.min(AL - 1, Math.floor((Math.asin(clamp(v.y / r, -1, 1)) / PI + .5) * AL)); Z[j * AN + i] = Math.min(Z[j * AN + i], r); }, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3();
  for (const m of mallas) { const P = m.geometry.attributes.position, I = m.geometry.index.array; for (let t = 0; t < I.length; t += 3) { a.fromBufferAttribute(P, I[t]); b.fromBufferAttribute(P, I[t + 1]); c.fromBufferAttribute(P, I[t + 2]); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [.5, 0], [0, .5], [.5, .5], [.33, .33]]) pon(p.copy(a).multiplyScalar(1 - x - y).addScaledVector(b, x).addScaledVector(c, y)); } } return Z; }
function aplasta(malla, Z, C) { const P = malla.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(C); const r = v.length(), a = (Math.atan2(v.x, v.z) / PI + 1) / 2 * AN - .5, b = (Math.asin(clamp(v.y / r, -1, 1)) / PI + .5) * AL - .5; let tope = 9; for (const x of [0, 1]) for (const y of [0, 1]) tope = Math.min(tope, Z[clamp(Math.floor(b) + y, 0, AL - 1) * AN + (Math.floor(a) + x + AN) % AN]); if (r > tope - .004) { v.multiplyScalar((tope - .004) / r).add(C); P.setXYZ(i, v.x, v.y, v.z); } } P.needsUpdate = true; malla.userData.movido = true; } // movido: la proxima vez que se lo peine, que lo rehaga desde cero

const CORTOS = /^(short|mota)/, OSCURA = new THREE.Color(.27, .165, .115), CUERO = new THREE.Color(.028, .017, .011);
export class Persona {
  static async nace(R, escena, opciones = {}) { const [T, rasgos] = await Promise.all([modelo(R.q), traeRasgosDeTodos()]), p = new Persona(T, rasgos, escena, opciones); await p.usa(R); return p; }
  constructor(T, rasgos, escena, { detalle, red = '36x13' }) {
    Object.assign(this, { T, rasgos, escena, red, detalle, R: null, telas: [], tocado: [], x: 0, z: 0, ox: 0, oz: 0, g: 0, v: 0, t: 0, manual: 0, cabeza: { gira: 0, sube: 0, ladea: 0 }, ojo: new THREE.Vector3(), charlando: 0, telaViva: false, tri: null });
    const r = this.raiz = clone(T.raiz), H = this.H = {}, P = this.prendas = {}, fuera = []; let esqueleto = null; r.traverse(o => { if (o.isBone) H[o.name] = o; if (!o.isMesh) return; const n = cualEs(o.material); if (DE_LA_CABEZA.test(n)) return fuera.push(o); o.userData.original = o.material; o.material = o.material.clone(); if (o.isSkinnedMesh) { if (esqueleto) o.skeleton = esqueleto; else esqueleto = o.skeleton; } /* todas las prendas usan los mismos huesos: se calculan una sola vez */ (P[n] ??= []).push(o); }); fuera.forEach(o => o.removeFromParent()); this.esqueleto = esqueleto;
    const piel = this.piel = P.piel[0]; this.colorBlusa = { value: new THREE.Color() }; piel.geometry = T.pielSinCabeza; this.pielDeFabrica = piel.material.color.clone();
    const mz = this.mz = new THREE.AnimationMixer(r); this.ac = Object.fromEntries(Object.entries(T.clips).map(([n, c]) => [n, mz.clipAction(c)])); this.quieta = this.ac.Idle_Loop.play(); this.habla = this.ac.Idle_Talking_Loop.play(); this.habla.setEffectiveWeight(0); this.paso('Walk_Formal_Loop'); r.visible = false; escena.add(r); // se muestra cuando ya tiene cabeza
  }
  // ---------- ponerle la receta ----------
  async usa(R) {
    if (R.q !== this.T.q) return false; const A = this.R, otra = !A || A.cab !== R.cab, turno = this.turno = (this.turno ?? 0) + 1; const [Tc, Tp, Ts, pelos, fotoPelo, Tm] = await Promise.all([modelo(R.cab), R.pan && modelo(R.pan), R.som && modelo(R.som), traePelos(), /^(short|pony|braid)/.test(R.pelo) && foto('pelo_' + R.pelo), modelo(R.pelo === 'trenza' ? 'senora' : 'negro')]); if (turno !== this.turno) return true; // mientras bajaba, pidieron otra cosa
    this.R = structuredClone(R); if (otra) this.ponCabeza(Tc); const rasgosNuevos = otra || JSON.stringify(A.r) !== JSON.stringify(R.r), tocado = otra || ['pelo', 'pan', 'som'].some(k => A[k] !== R[k]);
    if (rasgosNuevos) this.cara.moldea(this.rasgos, deformaciones(R.r)); if (otra || A.pelo !== R.pelo) this.peina(R.pelo, { pelos, fotoPelo, Tm }); if (tocado || rasgosNuevos) this.cubre({ Tc, Tp, Ts }); this.pinta(); if (otra || tocado) this.conDetalle(this.detalle); this.viste(); return true;
  }
  ponCabeza(Tc) {
    const gesto = this.animo?.gesto; if (this.cara) { this.cara.piel.removeFromParent(); this.cara.cabeza.removeFromParent(); this.cara.piel.geometry.dispose(); for (const c of this.cara.cosas) c.m.geometry.dispose(); this.tocado = []; }
    const c = this.cara = creaCara(ponCabeza(Tc.D, this.T.D), { esqueleto: this.esqueleto, cabezaHueso: this.H.head, opciones: { sinPelo: true, tela: this.colorBlusa.value } }); c.vestida(MUJERES.has(this.T.q)); c.ata(this.raiz); this.animo = new Animo(c.orden); if (gesto) this.animo.gesto = gesto;
    // las manos y las piernas, con la piel de la misma persona que la cara: todas las pieles tienen el mismo dibujo
    const a = this.T.piel.material.map, m = this.piel.material; if (Tc === this.T) m.map = a; else { m.map = Tc.piel.material.map.clone(); m.map.offset.copy(a.offset); m.map.repeat.copy(a.repeat); m.map.needsUpdate = true; } m.normalMap = this.T.piel.material.normalMap; m.needsUpdate = true; c.pielDelCuerpo(Tc.piel.material.map);
  }
  peina(cual, { pelos, fotoPelo, Tm }) {
    const c = this.cara; if (cual === 'nada') return c.ponPelo(null); if (cual === 'rodete') return c.ponPelo(c.rodete());
    if (fotoPelo) { const m = new THREE.MeshStandardMaterial({ map: fotoPelo, roughness: .62, side: THREE.DoubleSide, alphaTest: .35, alphaToCoverage: true, envMapIntensity: .6 }); return c.ponPelo(c.atado(Object.fromEntries('uv t i w o'.split(' ').map(k => [k, pelos[cual + '_' + k]])), m)); }
    const s = (Tm.sueltos.mota ?? Tm.sueltos.pelo)[0], g = s.g.clone(), m = s.m.clone(); if (cual === 'trenza') { m.transparent = false; m.depthWrite = true; m.alphaTest = .42; } const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.name = 'pelo'; o.userData.medio = colorDe(s.m); c.ponPelo(c.colgado(o, Tm.D.puntos)); // hecho en la cabeza de otro: se corre con el cuero cabelludo
  }
  cubre({ Tc, Tp, Ts }) { // pañuelo, sombrero y patillas; y el pelo, aplastado abajo
    const c = this.cara; for (const o of this.tocado) { o.removeFromParent(); o.geometry.dispose(); } this.tocado = []; const calza = (T, nombre, clase, holgura = 1) => { const M = calce(T.D.puntos, c.forma, T.D.canon), N = new THREE.Matrix3().getNormalMatrix(M), C = this.centro(); for (const s of T.sueltos[nombre] ?? []) { const g = s.g.clone().applyMatrix4(M); if (holgura !== 1) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(C).multiplyScalar(holgura).add(C); P.setXYZ(i, v.x, v.y, v.z); } } const o = new THREE.Mesh(g, s.m.clone()); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.clase = clase; o.name = nombre; c.cabeza.add(o); this.tocado.push(o); } };
    if (Tp) calza(Tp, 'panuelo', 'pan'); if (Ts) for (const n of ['sombrero', 'cinta', 'hebilla']) calza(Ts, n, 'som', this.R.pan && !Ts.sueltos.panuelo ? 1.045 : 1); if (Tc.sueltos.patillas) calza(Tc, 'patillas', 'pelo'); // la galera se hizo para una cabeza sin pañuelo
    if (c.pelo) { this.aplastado && c.moldea(this.rasgos, deformaciones(this.R.r)); const L = this.tocado.filter(o => o.userData.clase !== 'pelo' && o.name !== 'cinta' && o.name !== 'hebilla'); this.aplastado = L.length > 0; if (L.length) aplasta(c.pelo, mapaDe(L, this.centro()), this.centro()); }
  }
  centro() { const o = this.cara.ojos; return new THREE.Vector3(0, (o[0].y + o[1].y) / 2 + .012, o[0].z - .075); } // el medio de la cabeza
  // ---------- colores ----------
  pinta() {
    const { c, pelo } = this.R, u = this.cara, tono = new THREE.Color(1, 1, 1).lerp(OSCURA, c.piel), cabello = new THREE.Color(c.pelo); this.piel.material.color.copy(this.pielDeFabrica).multiply(tono); this.piel.material.roughness = .80 - .34 * c.brillo;
    const m = u.pelo?.material, ceja = '#' + cabello.clone().multiplyScalar(.8).getHexString(); u.pinta({ piel: tono, pelo: cabello, cejas: ceja, ojos: c.ojos, brillo: c.brillo, cuero: pelo === 'rodete' ? { color: CUERO, cubre: .93, raya: 1 } : { color: cabello.clone().multiplyScalar(.45), cubre: pelo === 'nada' ? .30 : CORTOS.test(pelo) ? .55 : .85, raya: 0 } });
    if (m && pelo !== 'rodete') if (m.map && /^(short|pony|braid)/.test(pelo)) m.color.copy(cabello).multiplyScalar(2.6); /* la foto es gris, a media luz */ else { const medio = new THREE.Color(u.pelo.userData.medio); m.color.setRGB(cabello.r / medio.r, cabello.g / medio.g, cabello.b / medio.b); }
    const CLASES = { manto: ['manto', 'cuello'], chaleco: ['chaleco'], corbatin: ['corbatin', 'chorrera'], camisa: ['camisa'], abajo: ['abajo'], botas: ['botas'] }; for (const [k, L] of Object.entries(CLASES)) for (const n of L) for (const o of this.prendas[n] ?? []) tiñe(o.material, c[k] ?? null);
    for (const o of this.tocado) if (o.userData.clase === 'pelo') tiñe(o.material, c.pelo); else if (o.name === 'sombrero' || o.name === 'panuelo') tiñe(o.material, c[o.userData.clase] ?? null);
    this.colorBlusa.value.set(this.colorDe('camisa')); if (this.prendas.faja) this.prendas.faja[0].material.color.set(this.colorDe('abajo')).multiplyScalar(.6);
  }
  // el color que se ve ahora: el elegido, o el de la tela tal como viene
  colorDe(k) { if (this.R.c[k]) return this.R.c[k]; const o = k === 'pan' || k === 'som' ? this.tocado.find(o => o.userData.clase === k && o.name !== 'cinta') : this.prendas[k]?.[0]; return o ? colorDe(o.userData.original ?? o.material) : '#888888'; }
  // ---------- la fisica de la ropa ----------
  viste() { if (CON_PANO.has(this.T.q)) for (const o of this.prendas.manto) o.visible = this.R.man; }
  conTela(si, red = this.red) { // la primera vez que se la pide, hay que armar la red: tarda
    if (!conFisica(this.T.q)) return; if (red !== this.red || !si) { for (const t of this.telas) t.descose(); this.telas = []; this.red = red; } this.telaViva = si; if (si && !this.telas.length) { const L = redesDe(this.T, red); this.telas = Object.keys(L).map(k => cose(L[k], this.prendas[k], k)); } this.pinta(); this.viste(); }
  // ---------- cuantos triangulos ----------
  conDetalle(d) { this.detalle = d; if (!d) return null; this.tri = this.cara.detalle(d); this.cara.actualiza(); return this.tri; } // y se rehace en el momento: los puntos que antes no se usaban quedaron donde estaban
  triangulos() { const de = o => { const g = o.geometry, n = g.index ? g.index.count : g.attributes.position.count; return Math.min(n, g.drawRange.count) / 3; }; let ropa = 0, tocado = 0; for (const L of Object.values(this.prendas)) for (const o of L) if (o.visible) ropa += de(o); for (const o of this.tocado) tocado += de(o); return { ...this.tri, ropa, tocado }; }

  // ---------- cada cuadro ----------
  paso(clip) { if (!this.ac[clip]) clip = 'Walk_Formal_Loop' in this.ac ? 'Walk_Formal_Loop' : 'Walk_Loop'; if (clip === this.clip) return; this.camina?.stop(); this.clip = clip; this.camina = this.ac[clip].reset().play(); this.camina.setEffectiveWeight(0); this.ritmo = velocidad(this.T, clip); }
  // M.modo: 'quieta', 'lugar' (camina sin moverse), 'pasea'. M.eje: [adelante, costado] de las teclas, o null. M.ritmo: que tan rapido
  anda(dt, M) {
    this.t += dt; if (M.eje && (M.eje[0] || M.eje[1])) this.manual = 8; else this.manual = Math.max(0, this.manual - dt); const max = this.ritmo * M.ritmo; let quiere = 0, dobla = 0;
    if (this.manual > 0 && M.eje) { quiere = M.eje[0] > 0 || M.eje[1] && !M.eje[0] ? max : 0; dobla = M.eje[1] * 2.2; } else if (M.modo === 'lugar') quiere = max;
    else if (M.modo === 'pasea') { const c = this.t % 16; quiere = c > 13.6 ? 0 : max; dobla = c < 4 ? 0 : c < 5.6 ? 1.1 : c < 9 ? .28 : c < 10.4 ? -1.6 : 0; if (Math.hypot(this.x - this.ox, this.z - this.oz) > 5) { const a = Math.atan2(this.ox - this.x, this.oz - this.z) - this.g; dobla = clamp(Math.atan2(Math.sin(a), Math.cos(a)) * 2, -1.2, 1.2); } } // pasea sola: derecho, dobla, se para y vuelve
    this.v += clamp(quiere - this.v, -3 * dt, 2.2 * dt); if (this.v > .05 || this.manual > 0) this.g += dobla * dt; const enElLugar = M.modo === 'lugar' && !this.manual; if (!enElLugar) { this.x += Math.sin(this.g) * this.v * dt; this.z += Math.cos(this.g) * this.v * dt; } else this.g -= Math.atan2(Math.sin(this.g), Math.cos(this.g)) * Math.min(1, dt * 3);
    this.charlando += ((this.animo.plan ? 1 : 0) - this.charlando) * (1 - Math.exp(-dt * 3)); const k = clamp(this.v / (this.ritmo * .55), 0, 1); this.camina.setEffectiveWeight(k); this.camina.timeScale = Math.max(.35, this.v / this.ritmo); this.quieta.setEffectiveWeight((1 - k) * (1 - this.charlando)); this.habla.setEffectiveWeight((1 - k) * this.charlando); // cuando habla, habla con las manos
    this.raiz.position.set(this.x, 0, this.z); this.raiz.rotation.y = this.g; this.mz.update(dt); this.raiz.updateMatrixWorld(true);
  }
  tuerce(h, gira, sube, ladea) { q1.setFromAxisAngle(Y, -this.g).multiply(h.parent.getWorldQuaternion(new THREE.Quaternion())); q2.setFromEuler(eu.set(-sube, gira, ladea)); h.quaternion.premultiply(q1).premultiply(q2).premultiply(q1.invert()); h.updateMatrixWorld(true); }
  // primero van los ojos; la cabeza los sigue mas despacio, y nunca del todo. M.mira: el punto que mira, o null
  gesticula(dt, M) {
    const { cara, cabeza, animo, H, ojo, t } = this, o = cara.ojos; ojo.set((o[0].x + o[1].x) / 2, o[0].y, o[0].z).applyMatrix4(cara.cabeza.matrixWorld);
    const F = v.setFromMatrixColumn(cara.cabeza.matrixWorld, 2).normalize().applyAxisAngle(Y, -this.g), traeG = Math.atan2(F.x, F.z) * .85, traeS = Math.asin(clamp(F.y, -1, 1)) * .85; let gy = 0, gx = 0, mira = false; if (M.mira) { v.copy(M.mira).sub(ojo).applyAxisAngle(Y, -this.g); const a = Math.atan2(v.x, v.z); mira = Math.abs(a) < (this.mirando ? 2.1 : 1.8); if (mira) { gy = clamp(a, -1, 1) * .72; gx = clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -.5, .5) * .6; } } this.mirando = mira; // si la camara esta atras, mira para adelante
    const k = 1 - Math.exp(-dt * 3.2), triste = animo.gesto === 'tristeza' ? -.12 : 0, ladea = { desconfianza: -.07, sonrisa: .05, tristeza: .06 }[animo.gesto] ?? 0; cabeza.gira += (gy + Math.sin(t * .43) * .025 + Math.sin(t * .97 + 2) * .012 - cabeza.gira) * k; cabeza.sube += (gx + triste + Math.sin(t * .61 + 1) * .014 - cabeza.sube) * k; cabeza.ladea += (ladea + Math.sin(t * .37 + 4) * .012 - cabeza.ladea) * k;
    const G = cabeza.gira - traeG, S = cabeza.sube - traeS - (animo.golpe || 0) * .022; this.tuerce(H.neck_01, G * .4, S * .35, cabeza.ladea * .4); this.tuerce(H.head, G * .6, S * .65, cabeza.ladea * .6); // la animacion trae la cabeza gacha: se descuenta. Y acompaña los acentos con un cabeceo chiquito
    if (mira) w.copy(M.mira); else w.set(0, 0, 2).applyQuaternion(H.head.getWorldQuaternion(q1)).add(ojo).setY(ojo.y); const mirada = cara.mira(w, animo.corrido); animo.paso(dt, cara.pesos, mirada); cara.actualiza();
  }
  cae(dt, M) { for (const t of this.telas) { const va = this.telaViva && t.malla.visible; t.U.uFisica.value = va ? 1 : 0; if (!va) t.fis.reinicia(); else pasoDeTela(t, this.H, dt, M.viento); muestraRed(t, va && !!M.red, this.escena); } }
  cuadro(dt, M) { this.anda(dt, M); this.gesticula(dt, M); this.cae(dt, M); }
  vuelve(x = 0, z = 0) { this.x = this.ox = x; this.z = this.oz = z; this.g = this.v = this.manual = 0; for (const t of this.telas) t.fis.reinicia(); }
  suelta() { for (const t of this.telas) t.suelta(); this.mz.stopAllAction(); this.raiz.removeFromParent(); this.cara.piel.geometry.dispose(); for (const o of this.tocado) o.geometry.dispose(); for (const L of Object.values(this.prendas)) for (const o of L) o.material.dispose(); this.esqueleto.dispose(); }
}
