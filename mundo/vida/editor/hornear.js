// La ropa con fisica, lista para el juego. El editor la arma en el momento y tarda medio segundo por persona; el juego no puede esperar tanto, asi que se hace una vez y se guarda en mundo/vida/ropa/.
// Corre en el hilo de dibujo del editor. El que la pide y la guarda es mundo/vida/ropa_hornear.mjs. El que la usa, mundo/vida/vestuario.js, que tambien explica que hay en cada archivo.
import * as THREE from '../../../src/lib/three.js'; import { GLTFLoader } from '../../../src/lib/three.js';
import { junta } from '../partes.js';
import { modelo } from './persona.js';
import { redesDe, chocaCon, opcionesDe, cuantoAdelanta, cualEs } from './ropa.js';
const RED = '36x13', v = new THREE.Vector3(), m3 = new THREE.Matrix3();

// ---------- guardar en pocos numeros ----------
const cortos = (X, tope) => Int16Array.from(X, x => Math.round(Math.max(-1, Math.min(1, x / tope)) * 32767)), lista = (a, n) => { const R = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) R[i * n + c] = a.getComponent(i, c); return R; };
// solo los puntos que algun triangulo usa
function compacta(G) {
  const ix = G.index.array, usados = [...new Set(ix)].sort((a, b) => a - b), de = new Map(usados.map((x, i) => [x, i])), toma = (X, n) => { const R = new X.constructor(usados.length * n); usados.forEach((x, i) => { for (let c = 0; c < n; c++) R[i * n + c] = X[x * n + c]; }); return R; };
  return { usados, t: Uint16Array.from(ix, x => de.get(x)), ...Object.fromEntries([['p', 'position', 3], ['n', 'normal', 3], ['uv', 'uv', 2], ['j', 'skinIndex', 4], ['w', 'skinWeight', 4], ['lugar', 'lugar', 3], ['aparta', 'aparta', 3], ['mira', 'mira', 3]].filter(([, a]) => G.attributes[a]).map(([k, a, n]) => [k, toma(lista(G.attributes[a], n), n)])) };
}
// la malla entera: lugar, normal, textura, huesos y triangulos
const malla = (k, c, alto) => ({ [k + '_p']: cortos(c.p, alto), [k + '_n']: cortos(c.n, 1), [k + '_uv']: c.uv, [k + '_j']: Uint8Array.from(c.j), [k + '_w']: Uint8Array.from(c.w, x => Math.round(x * 255)), [k + '_t']: c.t });
// lo que le agrega la fisica a cada punto: en que lugar de la red cae, cuanto se aparta de ella y para donde mira
const colgada = (k, c, red) => ({ [k + '_lugar']: Uint16Array.from(c.lugar, (x, i) => Math.round(Math.max(0, i % 3 === 0 ? x / red.K : i % 3 === 1 ? x / red.L : x) * 65535)), [k + '_aparta']: cortos(c.aparta, 1), [k + '_mira']: cortos(c.mira, 1) });

// ---------- lo que cuelga de un hueso, pasado a la malla de una prenda ----------
// El juego dibuja menos mallas si la pantorrilla va con la piel y la faja con la pollera
function alHueso(o, prenda) {
  const B = prenda.skeleton, h = B.bones.indexOf(o.parent), M = prenda.bindMatrix.clone().invert().multiply(B.boneInverses[h].clone().invert()).multiply(o.matrix), G = o.geometry, n = G.attributes.position.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), j = new Float32Array(n * 4), w = new Float32Array(n * 4); m3.getNormalMatrix(M);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(G.attributes.position, i).applyMatrix4(M).toArray(p, i * 3); v.fromBufferAttribute(G.attributes.normal, i).applyMatrix3(m3).normalize().toArray(q, i * 3); j[i * 4] = h; w[i * 4] = 1; } return { n, p, q, j, w, t: Array.from(G.index.array) };
}
const suma = L => { const R = { n: 0, p: [], q: [], j: [], w: [], t: [] }; for (const x of L) { R.t.push(...x.t.map(i => i + R.n)); for (const k of ['p', 'q', 'j', 'w']) R[k].push(...x[k]); R.n += x.n; } return R; };
// El color: el punto de la tela (o de la piel) que tenga mas cerca. baja: y de ahi para abajo sigue el dibujo, asi la faja no sale rayada
function pinta(X, o, e, baja) {
  const P = lista(o.geometry.attributes.position, 3), U = lista(o.geometry.attributes.uv, 2), cerca = (x, y, z) => { let d = 9, b = 0; for (let i = 0; i < P.length; i += 3) { const q = (P[i] * e - x) ** 2 + (P[i + 1] * e - y) ** 2 + (P[i + 2] * e - z) ** 2; if (q < d) { d = q; b = i / 3; } } return b; }, uv = new Float32Array(X.n * 2);
  let paso = [0, 0]; if (baja) { const L = []; for (let i = 0; i < X.n; i += 7) { const x = X.p[i * 3] * e, y = X.p[i * 3 + 1] * e - .05, z = X.p[i * 3 + 2] * e, a = cerca(x, y, z), b = cerca(P[a * 3] * e, P[a * 3 + 1] * e - .06, P[a * 3 + 2] * e), dy = (P[a * 3 + 1] - P[b * 3 + 1]) * e; if (dy > .03) L.push([(U[a * 2] - U[b * 2]) / dy, (U[a * 2 + 1] - U[b * 2 + 1]) / dy]); } const medio = c => L.map(x => x[c]).sort((a, b) => a - b)[L.length >> 1] ?? 0; paso = [medio(0), medio(1)]; }
  for (let i = 0; i < X.n; i++) { const a = cerca(X.p[i * 3] * e, X.p[i * 3 + 1] * e, X.p[i * 3 + 2] * e), sube = (X.p[i * 3 + 1] - P[a * 3 + 1]) * e; uv[i * 2] = U[a * 2] + paso[0] * sube; uv[i * 2 + 1] = U[a * 2 + 1] + paso[1] * sube; } return uv;
}
const extra = (k, X, uv, alto) => ({ [k + '_p']: cortos(X.p, alto), [k + '_n']: cortos(X.q, 1), [k + '_uv']: uv, [k + '_j']: Uint8Array.from(X.j), [k + '_w']: Uint8Array.from(X.w, x => Math.round(x * 255)), [k + '_t']: Uint16Array.from(X.t) });

// ---------- que piel queda ----------
// En el editor la cara en vivo reemplaza a la del modelo; en el juego la cara sigue siendo la del modelo, y solo sobra la piel que quedo abajo de las camisas nuevas.
// Los puntos son los mismos en las dos, y se reconocen por su lugar en la foto. Al lado del escote, los de la cara en vivo ya vienen hundidos unos milimetros para no asomar: se usa ese lugar
function pielDelJuego(T) {
  const { D, piel } = T, G = piel.geometry, U = lista(G.attributes.uv, 2), P = lista(G.attributes.position, 3), n = G.attributes.position.count, ix = G.index.array, e = D.escala, m = piel.material.map, por = new Map(), clave = (a, b) => Math.round(a * 1024) * 4096 + Math.round(b * 1024);
  for (let c = 0; c < D.caras.length; c++) { const a = D.uvs[c * 2], b = D.uvs[c * 2 + 1]; for (const da of [-.5, .5]) for (const db of [-.5, .5]) { const k = clave(a + da / 2048, b + db / 2048); if (!por.has(k)) por.set(k, []); por.get(k).push([a, b, D.caras[c]]); } }
  const suyo = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) { const a = U[i * 2] * (m?.repeat.x ?? 1) + (m?.offset.x ?? 0), b = U[i * 2 + 1] * (m?.repeat.y ?? 1) + (m?.offset.y ?? 0); let d = 4e-4; for (const [x, y, q] of por.get(clave(a, b)) ?? []) { const r = Math.hypot(a - x, b - y); if (r < d && Math.hypot(P[i * 3] * e - D.puntos[q * 3], P[i * 3 + 1] * e - D.puntos[q * 3 + 1], P[i * 3 + 2] * e - D.puntos[q * 3 + 2]) < .03) { d = r; suyo[i] = q; } } }
  const queda = new Uint8Array(Math.ceil(ix.length / 24)), usa = new Uint8Array(n); let hay = 0; for (let t = 0; t < ix.length / 3; t++) { const L = [ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]], deCara = L.every(i => suyo[i] >= 0); if (D.fuera[t] && !(deCara && !L.some(i => D.falta[suyo[i]]))) continue; queda[t >> 3] |= 1 << (t & 7); hay++; L.forEach(i => { usa[i] = 1; }); }
  const i_ = [], d_ = [], pon = (i, x, y, z) => { if (usa[i] && Math.hypot(x, y, z) > 2e-4) { i_.push(i); d_.push(x, y, z); } }; for (let i = 0; i < n; i++) if (suyo[i] >= 0) pon(i, ...[0, 1, 2].map(c => D.puntos[suyo[i] * 3 + c] - P[i * 3 + c] * e)); D.hunde_i.forEach((i, j) => { if (suyo[i] < 0) pon(i, ...D.hunde_d.subarray(j * 3, j * 3 + 3)); });
  return { queda, hunde_i: Uint16Array.from(i_), hunde_d: cortos(d_, .05), cuenta: { triangulos: ix.length / 3, quedan: hay, reconocidos: suyo.reduce((a, x) => a + (x >= 0), 0), puntos: n, hundidos: i_.length, lo_mas: +Math.max(0, ...d_.map(Math.abs)).toFixed(4) } };
}

// ---------- el rebozo atado, en las versiones de lejos ----------
// El de la negra se rehizo (rebozo.py), pero a mas de 10 metros se la dibuja con otras dos mallas, que traian el viejo: al acercarse cambiaba de golpe. Los dos son un paño de la misma forma, asi que cada punto se corre al mismo lugar de la tela, en el nuevo. Va un centimetro mas afuera, y lo que queda tapado (la blusa, los brazos) no se dibuja: asomaba
// que triangulos de abajo se dejan: desde cada punto se mira para afuera, y si enseguida esta el rebozo no se lo ve. X N: los puntos y para donde miran. cual, R: los del rebozo y donde quedaron
function tapados(geo, X, N, cual, R, e) {
  const suyo = new Map(cual.map((i, t) => [i, R[t].p])), ix = geo.index.array, T = [], tapa = new Uint8Array(X.length / 3); for (let t = 0; t < ix.length; t += 3) { const p = [0, 1, 2].map(k => suyo.get(ix[t + k])); if (p.every(Boolean)) T.push(p); } const AFUERA = .22 / e, ADENTRO = .05 / e;
  for (let i = 0; i < tapa.length; i++) { if (suyo.has(i)) continue; const d = [0, 1, 2].map(c => N[i * 3 + c]), o = [0, 1, 2].map(c => X[i * 3 + c] - d[c] * ADENTRO);
    for (const [a, b, c] of T) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], h = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]], det = u[0] * h[0] + u[1] * h[1] + u[2] * h[2]; if (Math.abs(det) < 1e-12) continue; const s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], m = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (m < 0 || m > 1) continue; const q = [s[1] * u[2] - s[2] * u[1], s[2] * u[0] - s[0] * u[2], s[0] * u[1] - s[1] * u[0]], w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (w < 0 || m + w > 1) continue; const l = (v[0] * q[0] + v[1] * q[1] + v[2] * q[2]) / det; if (l > 0 && l < AFUERA + ADENTRO) { tapa[i] = 1; break; } } }
  const queda = new Uint8Array(Math.ceil(ix.length / 24)); let saca = 0; for (let t = 0; t < ix.length / 3; t++) if (tapa[ix[t * 3]] && tapa[ix[t * 3 + 1]] && tapa[ix[t * 3 + 2]]) saca++; else queda[t >> 3] |= 1 << (t & 7); return { queda, saca };
}
async function deLejos(q, nuevo, e, alto) {
  const { scene } = await new GLTFLoader().loadAsync(new URL('../' + q + '.glb', import.meta.url).href), M = {}, S = {}, cuenta = {}; scene.traverse(o => { if (o.isMesh) M[o.name] = o; }); const A = M.sim.geometry.attributes, P = lista(A.position, 3), U = lista(A.uv, 2), B = nuevo.geometry.attributes, [np, nn, nu, nj, nw] = [[B.position, 3], [B.normal, 3], [B.plano, 2], [B.skinIndex, 4], [B.skinWeight, 4]].map(([a, n]) => lista(a, n)), del = [...Array(B.position.count).keys()].filter(i => nu[i * 2] >= 0);
  for (const o of Object.values(M)) { if (!/^lejos/.test(o.material.name)) continue; const G = o.geometry.attributes, X = lista(G.position, 3), cual = [...Array(G.position.count).keys()].filter(i => G._manto.getX(i) > .5); let mejor = null;
    for (const espejo of [false, true]) { let corre = 0; const R = cual.map(i => { let d = 9, c = 0; for (let k = 0; k < P.length; k += 3) { const r = (P[k] - X[i * 3]) ** 2 + (P[k + 1] - X[i * 3 + 1]) ** 2 + (P[k + 2] - X[i * 3 + 2]) ** 2; if (r < d) { d = r; c = k / 3; } } const u = espejo ? 1 - U[c * 2] : U[c * 2], v_ = U[c * 2 + 1], L = del.map(k => [((nu[k * 2] - u) * 1.6) ** 2 + (nu[k * 2 + 1] - v_) ** 2, k]).sort((a, b) => a[0] - b[0]).slice(0, 4), p = [0, 0, 0], n = [0, 0, 0]; let s = 0;
        for (const [r, k] of L) { const w = 1 / (r + 1e-5); s += w; for (let c = 0; c < 3; c++) { p[c] += np[k * 3 + c] * w; n[c] += nn[k * 3 + c] * w; } } const l = Math.hypot(...n) || 1, k = L[0][1]; for (let c = 0; c < 3; c++) { p[c] /= s; n[c] /= l; corre += Math.abs(p[c] - X[i * 3 + c]) * e / cual.length; p[c] += n[c] * .01 / e; } return { p, n, j: nj.subarray(k * 4, k * 4 + 4), w: nw.subarray(k * 4, k * 4 + 4) }; }); if (!mejor || corre < mejor.corre) mejor = { corre, R, espejo }; }
    const k = 'lejos_' + o.name, j = x => mejor.R.flatMap(r => [...r[x]]); Object.assign(S, { [k + '_i']: Uint16Array.from(cual), [k + '_p']: cortos(j('p'), alto), [k + '_n']: cortos(j('n'), 1), [k + '_j']: Uint8Array.from(j('j')), [k + '_w']: Uint8Array.from(j('w'), x => Math.round(x * 255)) }); const q_ = tapados(o.geometry, X, lista(G.normal, 3), cual, mejor.R, e); S[k + '_queda'] = q_.queda; cuenta[o.name] = { puntos: cual.length, de: G.position.count, tapados: q_.saca, triangulos: o.geometry.index.count / 3, corre: +mejor.corre.toFixed(3), espejo: mejor.espejo }; }
  return { S, cuenta };
}

export async function hornea(q) {
  const T = await modelo(q), { D, raiz } = T, e = D.escala, alto = 2.4 / e, mallas = {}, sobran = {}; raiz.traverse(o => { if (!o.isMesh) return; if (o.isSkinnedMesh) mallas[o.name] = o; else (sobran[cualEs(o.material)] ??= []).push(o); }); // lo que no se dobla con los huesos es lo que agrego completaMujer()
  const S = {}, C = { q, escala: e, alto, mallas: [], telas: {}, cuenta: {} }, hayTela = /^(senora|mujer|negra|hombre|paisano)$/.test(q), L = hayTela ? redesDe(T, RED) : {}, colgadas = new Map(); // colgadas: que mallas cuelgan de una red
  for (const [cual, red] of Object.entries(L)) {
    const tela = mallas[cual === 'manto' ? 'sim' : 'abajo'], J = C.telas[cual] = { K: red.K, L: red.L, huesos: red.huesos, choca: chocaCon(cual, red), opciones: opcionesDe(cual), adelanta: cuantoAdelanta(cual, red), malla: tela.name }, k = 'red_' + cual; colgadas.set(tela.name, [red.geo, red]); if (red.geoFlecos) { J.flecos = 'flecos'; colgadas.set('flecos', [red.geoFlecos, red]); }
    S[k + '_reposo'] = red.reposo; S[k + '_inversas'] = Float32Array.from(red.inversas.flatMap(M => M.elements)); if (!red.con) continue; const { cabeza, ...con } = red.con; J.con = con; Object.assign(S, { [k + '_cabeza']: cabeza, [k + '_hueso']: red.hueso, [k + '_peso']: red.peso, [k + '_mirada']: red.mirada, [k + '_aire']: red.aire, [k + '_techo']: red.techo });
  }
  for (const [n, o] of Object.entries(mallas)) { const nueva = !!D['ropa_' + n + '_p'], [G, red] = colgadas.get(n) ?? [o.geometry]; if (!nueva && !red || n === 'piel') continue;
    const c = nueva ? compacta(G) : { lugar: lista(G.attributes.lugar, 3), aparta: lista(G.attributes.aparta, 3), mira: lista(G.attributes.mira, 3) }; if (nueva) Object.assign(S, malla(n, c, alto)); if (red) Object.assign(S, colgada(n, c, red)); C.mallas.push({ n, nueva, tela: !!red }); C.cuenta[n] = (c.p ?? c.lugar).length / 3; }
  if (sobran.faja) { const X = suma(sobran.faja.map(o => alHueso(o, mallas.abajo))); Object.assign(S, extra('faja', X, pinta(X, mallas.abajo, e, true), alto)); }
  const p = pielDelJuego(T); Object.assign(S, { piel_queda: p.queda, piel_hunde_i: p.hunde_i, piel_hunde_d: p.hunde_d }); C.cuenta.piel = p.cuenta;
  if (sobran.pantorrilla) { const X = suma(sobran.pantorrilla.map(o => alHueso(o, T.piel))); Object.assign(S, extra('pantorrilla', X, pinta(X, T.piel, e, false), alto)); }
  if (q === 'negra') { const l = await deLejos(q, mallas.sim, e, alto); Object.assign(S, l.S); C.lejos = Object.keys(l.cuenta); C.cuenta.lejos = l.cuenta; }
  const R = junta(S, C); return { b: R, cuenta: C.cuenta };
}
