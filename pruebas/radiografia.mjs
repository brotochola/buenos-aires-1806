// En que se va el tiempo de la placa de video, cosa por cosa. Dibuja la escena muchas veces seguidas, con y sin cada cosa, y la diferencia es lo que cuesta de verdad.
//   node pruebas/radiografia.mjs [vista,vista...] [ajustes]        node pruebas/radiografia.mjs mercado,vado alta
// No sirve medir cada dibujo por separado con el reloj de la placa: obliga a terminar uno antes de empezar el que sigue, y los tiempos salen de 5 a 10 veces mas grandes.
// Tampoco sirve mirar los cuadros por segundo: la pantalla nunca pasa de 60, y con poco trabajo la placa baja sola la velocidad.
// Abre una ventana de Chrome: no hay que taparla ni minimizarla (VENTANA=0: sin ventana, pero ahi la placa trabaja distinto).
// Vistas: las de los botones, o x/z/hacia_x/hacia_z para cualquier lugar (930/-1900/960/-1870). VUELTAS=5. REPO=otra copia del juego
import { abre, espera, med } from './placa.mjs';
const [vistas = 'mercado,vado', aj = 'alta'] = process.argv.slice(2), VUELTAS = +process.env.VUELTAS || 5;
const DENTRO = `
;{ const dueño = new WeakMap(), punto = new Uint8Array(4), sin = new Set(), cuenta = new Map(); let anota = false, vacia = false;
const casa = (o, m) => { const L = []; for (let q = o; q; q = q.parent) L.push(q); const es = x => x && L.includes(x), g = OE.grupos;
  return o === domo || o.type === 'Points' && !es(OE.G) ? 'cielo y halos' : es(g.pasto) ? 'pasto' : es(g.matas) ? 'matas y sembrados' : es(g.piso) ? 'piso del campo' : es(g.agua) ? 'arroyos' : es(g.cosas) ? 'arboles, cercos y ranchos' : es(g.lejos) ? 'arboles de lejos' : es(g.casas) ? 'casas del campo' : es(OE.G) ? 'campo, lo demas'
    : o === suelito ? 'piso de la plaza' : /^multitud/.test(o.name) || o.isSkinnedMesh ? 'gente' : es(V.grupo) ? 'animales y jinetes' : es(CIUDAD.grupo) ? 'casas del centro' : es(PLA?.G) ? 'playa y rio' : es(scene_) ? 'la plaza (Cabildo, Recova, Fuerte)' : es(DEL_CAMPO) ? 'gente y carretas del campo' : 'puestos, plantas y cosas sueltas'; };
const directo = R.renderBufferDirect; R.renderBufferDirect = function (c, e, g, m, o, gr) { if (vacia && e) return; if (!anota && !sin.size) return directo.call(this, c, e, g, m, o, gr); let k = dueño.get(o); if (!k) dueño.set(o, k = casa(o, m)); if (sin.size && sin.has(k)) return; if (anota) { const a = cuenta.get(k) || [0, 0]; a[0]++; a[1] += (g.index ? Math.min(g.index.count, g.drawRange.count) : g.attributes.position?.count || 0) / 3 * (g.isInstancedBufferGeometry ? g.instanceCount : o.isInstancedMesh ? o.count : 1); cuenta.set(k, a); } directo.call(this, c, e, g, m, o, gr); };
// n veces la escena, y esperar a la placa: leer un punto la obliga a terminar. [milisegundos por cuadro, y cuanto de eso fue el procesador mandando ordenes]
const tanda = (n, f = () => IMG.escena()) => { const p = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; const h = performance.now(); for (let i = 0; i < n; i++) f(); const c = performance.now(); R.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punto); const t = performance.now(); R.shadowMap.needsUpdate = p; return [(t - h) / n, (c - h) / n]; };
const w = () => IMG.lienzo.width, h = () => IMG.lienzo.height, CASOS = {
  todo: f => f(), 'un solo punto': f => { const L = IMG.lienzo; L.scissorTest = true; L.scissor.set(0, 0, 1, 1); f(); L.scissorTest = false; L.scissor.set(0, 0, w(), h()); },
  'la mitad de los puntos': f => { const a = w(), b = h(); IMG.mide(Math.round(a * .7071), Math.round(b * .7071)); tanda(1); f(); IMG.mide(a, b); },
  'solo mandar las ordenes': f => { const P = {}, x = gl.getExtension('WEBGL_multi_draw'); for (const [o, k, g] of [[gl, 'drawElements', d => (m, c, t, i) => d.call(gl, m, 3, t, i)], [gl, 'drawArrays', d => (m, i) => d.call(gl, m, i, 3)], [gl, 'drawElementsInstanced', d => (m, c, t, i) => d.call(gl, m, 3, t, i, 1)], [gl, 'drawArraysInstanced', d => (m, i) => d.call(gl, m, i, 3, 1)]]) { P[k] = 1; o[k] = g(Object.getPrototypeOf(gl)[k]); } CASOS['un solo punto'](f); for (const k in P) delete gl[k]; },
  'sin suavizar bordes': f => { const a = IMG.lienzo.samples; IMG.muestras(0); tanda(1); f(); IMG.muestras(a); },
  'solo lo que se ve': null };
// las sombras se dibujan adentro de la escena: se saltea todo lo demas, y se resta lo que tarda la escena vacia. entero: rehacer tambien las de lo quieto
const solas = (n, entero) => { vacia = true; const a = tanda(n), b = tanda(n, () => { sucio = entero; R.shadowMap.needsUpdate = true; IMG.escena(); }); vacia = false; return [b[0] - a[0], b[1] - a[1]]; };
self.__radio = {
  quien() { cuenta.clear(); anota = true; IMG.escena(); anota = false; R.setRenderTarget(null); return [...cuenta]; },
  mide(caso, n = 10) { let r; if (caso[0] === '-') { sin.add(caso.slice(1)); tanda(2); r = tanda(n); sin.clear(); return r; }
    if (caso === 'solo lo que se ve') { tanda(1); const a = R.autoClear; IMG.escena(); R.autoClear = false; r = tanda(n); R.autoClear = a; return r; } // la profundidad ya esta puesta: lo tapado se descarta antes de pintarlo
    CASOS[caso](() => { tanda(1); r = tanda(n); }); return r; },
  sombras: n => solas(n, false), 'sombras enteras': n => solas(n, true),
  oclusion(n) { return tanda(n, () => { IMG.sombra(); }); }, final(n) { return tanda(n, () => { IMG.final(); }); }, talle: () => [w(), h(), IMG.lienzo.samples] }; }`;
const J = await abre({ ventana: process.env.VENTANA !== '0', tope: 280, guardado: { tiempos: false }, cambia: (u, t) => u === '/src/dibujo/visor.js' ? t + DENTRO : t }), n = (v, d = 1, a = 7) => v.toFixed(d).replace('.', ',').padStart(a);
try {
  await J.pg(`__plaza.ajusta(${JSON.stringify(aj)})`); await espera(1500);
  for (const v of vistas.split(',')) {
    if (v.includes('/')) { const [x, z, a, b] = v.split('/').map(Number), y = await J.dib(`__plaza.piso(${x}, ${z}) || 0`); await J.pg(`__plaza.vuela([${x}, ${y + 1.65}, ${z}], ${Math.atan2(x - a, z - b)}, -.03)`); } else await J.pg(`document.querySelector('button[data-v="${v}"]').click()`); await espera(3500);
    const Q = await J.dib('__radio.quien()'), G = ['todo', 'solo mandar las ordenes', 'un solo punto', 'la mitad de los puntos', 'sin suavizar bordes', 'solo lo que se ve', ...Q.map(q => '-' + q[0])], T = Object.fromEntries(G.map(k => [k, []])), P = { sombras: [], 'sombras enteras': [], oclusion: [], final: [] };
    for (let i = 0; i < VUELTAS; i++) { for (const k of i & 1 ? [...G].reverse() : G) { T[k].push(await J.dib(`__radio.mide(${JSON.stringify(k)}, 8)`)); if (k !== 'todo') T.todo.push(await J.dib("__radio.mide('todo', 5)")); } for (const k in P) P[k].push(await J.dib(`__radio[${JSON.stringify(k)}](24)`)); }
    const m = k => med(T[k].map(x => x[0])), base = m('todo'), [w, h, s] = await J.dib('__radio.talle()');
    console.log(`\n=== ${v}, ${aj}, ${w} x ${h}, ${s} muestras por punto\nLa escena: ${n(base, 2, 0)} ms (el procesador tarda ${n(med(T.todo.map(x => x[1])), 2, 0)} en mandarla). Sombras ${n(med(P.sombras.map(x => x[0])), 2, 0)} (${n(med(P['sombras enteras'].map(x => x[0])), 2, 0)} cuando hay que rehacer lo quieto), oclusión ${n(med(P.oclusion.map(x => x[0])), 2, 0)}, paso final ${n(med(P.final.map(x => x[0])), 2, 0)}`);
    for (const k of G.slice(1, 6)) console.log(`  ${k.padEnd(38)}${n(m(k), 2)} ms   ${n((m(k) / base - 1) * 100, 0, 4)} %`);
    console.log('  Lo que se ahorra sacando cada cosa          ms      %  dibujos   triángulos'); for (const [k, [d, t]] of Q.sort((a, b) => m('-' + a[0]) - m('-' + b[0]))) console.log(`  ${k.padEnd(38)}${n(base - m('-' + k), 2)} ${n((1 - m('-' + k) / base) * 100, 0, 6)} ${String(d).padStart(8)} ${Math.round(t).toLocaleString('es-AR').padStart(12)}`);
  }
} catch (e) { console.log('ERROR', e.message); process.exitCode = 1; } if (J.errores.length) console.log('errores', [...new Set(J.errores)].slice(0, 3)); await J.cierra(); process.exit();
