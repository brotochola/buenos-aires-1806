// La fisica de la ropa: una red gruesa de nudos e hilos. La cuenta esta en C (tela_nucleo.c); aca se arma la receta y se la pone en la memoria. No usa three.js ni sabe de personas: corre en el hilo de la fisica, y tambien en Node.
//   nuevaMemoria(), usaMemoria()   la memoria, que es compartida: la crea uno solo y la usan todos los hilos. Quien no la pide tiene la suya
//   compila(red)                   deja la receta en la memoria. Una sola vez por prenda: sirve para todos los que la llevan, y para los dos hilos
//   creaTela(red)                  una tela puesta: paso(huesos, capsulas, dt) la mueve
//   creaColgado(red)               del lado del dibujo: cuelga(tela, hora) deja en `tabla` lo que lee la placa
//
// Una red es una grilla de K columnas y L filas. La fila 0 es la de arriba. Si es cerrada, las columnas dan la vuelta.
//   reposo         x y z de cada nudo en la postura quieta en que se simulo la tela en Blender
//   huesos         sus nombres
//   hueso, peso    cuales llevan a cada nudo, hasta 4: a donde iria si la tela fuera piel, como hoy
//   fijo           los nudos cosidos al cuerpo
//   hilos          clases de { corto, tope, vuelve, pares }: cuanto se acorta y se estira cada hilo, y con que fuerza vuelve a su largo
//   cuerpo         cuanto tira cada nudo hacia su lugar
//   ancla, cuelga  cada nudo no puede estar mas lejos de su ancla que la tela que hay entre los dos
//   mirada, aire   (si la prenda se apoya en el cuerpo) para donde mira cada nudo, y cuanto puede hundirse antes de tocar lo que tiene abajo
//   techo          y cuanto puede levantarse antes de tocar otra capa del mismo paño: asi los dobleces no se cruzan, sin calcular el choque de la tela contra si misma
// capsulas: cuantas la chocan. Cada una son 8 numeros: punta a, punta b, radio en a, radio en b.
import WASM from './tela_wasm.js';

// ---------- la memoria ----------
// Hasta donde esta ocupada lo dice el entero HASTA. El que pide lugar lo adelanta con Atomics, asi dos hilos nunca reciben el mismo. Los pedazos que un hilo suelta los vuelve a usar el mismo
const DESDE = 1024, HASTA = 4; let memoria = null, nucleo = null, modulo = null, numero = 0; const sueltos = new Map();
export const nuevaMemoria = () => new WebAssembly.Memory({ initial: 64, maximum: 4096, shared: true }); // empieza en 4 MB, y crece hasta 256
export function usaMemoria(m) {
  if (memoria === m) return; if (memoria) throw new Error('la tela ya tiene otra memoria'); memoria = m; modulo ??= new WebAssembly.Module(Uint8Array.from(atob(WASM), c => c.charCodeAt(0)));
  nucleo = new WebAssembly.Instance(modulo, { env: { memory: m } }).exports; nucleo.__stack_pointer.value = pide(16384) + 16384; // cada hilo, con su propia pila
}
function pide(bytes) {
  const L = sueltos.get(bytes); if (L?.length) { const d = L.pop(); new Uint8Array(memoria.buffer, d, bytes).fill(0); return d; }
  const d = DESDE + Atomics.add(new Int32Array(memoria.buffer, 0, 8), HASTA, bytes), falta = d + bytes - memoria.buffer.byteLength; if (falta > 0) memoria.grow(Math.ceil(falta / 65536) + 16); return d;
}
// un pedazo de memoria con varias listas adentro. partes: { nombre: [tipo, cuantos] }. Devuelve cada lista, y en `en` donde empieza cada una
function bloque(partes) {
  if (!nucleo) usaMemoria(nuevaMemoria()); let n = 0; const en = {}, v = {}; for (const k in partes) { en[k] = n; n += partes[k][0].BYTES_PER_ELEMENT * partes[k][1] + 15 & ~15; } n = n + 63 & ~63; const d = pide(n);
  for (const k in partes) { en[k] += d; v[k] = new partes[k][0](memoria.buffer, en[k], partes[k][1]); } return { d, en, v, suelta() { if (!sueltos.has(n)) sueltos.set(n, []); sueltos.get(n).push(d); } };
}
const F = Float32Array, E = Int32Array, lugares = N => N + 11 & ~3, enFila = K => (K + 9 & ~3) * 3; // los dos, como en tela_nucleo.c

// ---------- la receta ----------
export function compila(red) {
  const { K, L, cerrada, huesos, reposo, fijo, hilos, ancla } = red, N = K * L, libres = E.from([...Array(N).keys()].filter(i => !fijo[i]));
  const A = [], R2 = [], T2 = [], clases = []; for (const { corto, tope, vuelve, pares } of hilos) { const desde = R2.length; for (const [a, b] of pares) { if (fijo[a] && fijo[b]) continue; const r = Math.hypot(reposo[a * 3] - reposo[b * 3], reposo[a * 3 + 1] - reposo[b * 3 + 1], reposo[a * 3 + 2] - reposo[b * 3 + 2]), t = typeof tope === 'function' ? tope(a, b, r) : r * tope; A.push(a * 3, b * 3); R2.push(r * r); T2.push(t * t); } clases.push({ desde, hasta: R2.length, corto, vuelve }); }
  const { T, largo, tope } = tandas(K, fijo, A, R2, T2, clases), d = sube(red, { T, largo, tope, suelto: Array.from(fijo, x => x ? 0 : -1), ancla });
  return { K, L, cerrada, huesos, en: d.d, libres, hilo: E.from(A), tope2: F.from(T2), clases }; // las listas de aca son solo para las pruebas: la cuenta usa lo que quedo en la memoria
}
// La red en la memoria. Sin hilos alcanza para colgarla de los huesos
function sube({ K, L, cerrada, huesos, reposo, hueso, peso, cuerpo, cuelga, mirada, aire, techo }, { T = [], largo = [], tope = [], suelto = [], ancla = [] } = {}) {
  const N = K * L, S = lugares(N), b = bloque({ yo: [E, 19], tandas: [E, T.length * 6], largo: [F, largo.length], tope: [F, tope.length], suelto: [E, S], ancla: [E, S], cuerpo: [F, S], cuelga: [F, S], aire: [F, S], techo: [F, S], reposo: [F, N * 4], mirada: [F, N * 4], peso: [F, N * 4], hueso: [E, N * 4] }), { v, en } = b;
  const cortos = new F(v.tandas.buffer, en.tandas, T.length * 6); T.forEach((t, i) => { v.tandas.set([t.tipo, t.n, t.a, t.b, t.clase], i * 6); cortos[i * 6 + 5] = t.corto; }); for (const [k, x] of Object.entries({ largo, tope, suelto, ancla, cuerpo, cuelga, aire, techo, peso, hueso })) if (x) v[k].set(x);
  for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) { v.reposo[i * 4 + c] = reposo[i * 3 + c]; if (mirada) v.mirada[i * 4 + c] = mirada[i * 3 + c]; }
  v.yo.set([N, K, L, cerrada ? 1 : 0, huesos.length, T.length, en.tandas, en.largo, en.tope, en.suelto, en.ancla, en.cuerpo, en.cuelga, mirada ? en.aire : 0, en.techo, en.reposo, en.mirada, en.peso, en.hueso]); return b; // el orden de Red, en tela_nucleo.c
}
// Los hilos, de a cuatro que no comparten ningun nudo. Los que bajan o van en diagonal ya vienen asi: salen de cuatro nudos seguidos y llegan a otros cuatro seguidos. Los que van de un nudo al de al lado, uno si y uno no.
// Donde falta alguno (el borde, o la vuelta de una pollera) el grupo va igual, con ese lugar vacio
const LUGAR = [[0, 1, 2, 3], [0, 2, 4, 6], [0, 1, 4, 5]];
function tandas(K, fijo, A, R2, T2, clases) {
  const T = [], largo = [], tope = [], [aLoLargo, aLoAncho] = [0, 1]; [...clases.keys(), aLoAncho, aLoLargo, aLoAncho].forEach(clase => { const { desde, hasta, corto } = clases[clase]; // las dos primeras clases son las que aguantan la tela: se repasan al final, y asi se estira la mitad
    const porSalto = new Map(); for (let i = desde; i < hasta; i++) { const x = A[i * 2] / 3, y = A[i * 2 + 1] / 3, a = Math.min(x, y), d = Math.abs(x - y); if (!porSalto.has(d)) porSalto.set(d, new Map()); porSalto.get(d).set(a, i); }
    for (const [d, H] of porSalto) { if (d === 3) throw new Error('una red de menos de 5 columnas'); const tipo = d > 3 ? 0 : d, anda = tipo ? 8 : 4, vueltas = tipo ? [0, 1] : [0], cual = a => tipo === 0 ? 0 : tipo === 1 ? a % K % 2 : a % K >> 1 & 1;
      for (const vuelta of vueltas) { const quedan = new Set([...H.keys()].filter(a => cual(a) === vuelta).sort((x, y) => x - y)); for (const a of quedan) {
        const g = LUGAR[tipo].map(o => quedan.delete(a + o) ? a + o : -1), todos = g.every(x => x >= 0 && !fijo[x] && !fijo[x + d]), t = tipo + (todos ? 4 : 0), u = T.at(-1); for (const x of g) { largo.push(x < 0 ? 0 : R2[H.get(x)]); tope.push(x < 0 ? 0 : T2[H.get(x)]); }
        if (u && u.tipo === t && u.clase === clase && u.b - u.a === d && u.a + u.n * anda === a) u.n++; else T.push({ tipo: t, n: 1, a, b: a + d, clase, corto: corto * corto }); } } } });
  return { T, largo, tope };
}

// ---------- una tela puesta ----------
const RONDA = 4;
export function creaTela(receta, capsulas = 0, opciones = {}) { // receta: compilada o no
  const red = receta.en ? receta : compila(receta), { K, L } = red, N = K * L, S = lugares(N), V = [F, S * 3], id = ++numero; let espera = 0;
  const b = bloque({ yo: [E, 40], huesos: [F, red.huesos.length * 16], ahora: [F, capsulas * 8], antesCaps: [F, capsulas * 8], cerca: [E, capsulas * S / 4], cuantos: [E, capsulas], p: V, antes: V, vel: V, normal: V, q0: V, dq: V, mira: V, ve: V, renglon: [F, enFila(K)], ronda: [E, 1], horas: [Float64Array, RONDA], datos: [F, S * 3 * RONDA] }), { v, en } = b, yo = new F(v.yo.buffer, en.yo, 40);
  // Muchos pasitos cortos salen mejor y mas baratos que uno largo con muchas vueltas. Siempre del mismo largo, asi la tela cae igual en una pantalla de 60 que en una de 144
  const O = { peso: 9.8, sopla: 2.6, roce: .05, apoyo: .06, frena: .9, viento: [0, 0, 0], margen: .016, brazos: Infinity, /* las primeras capsulas son brazos: se empuja a la tela para afuera */ pasito: 1 / 360, ...opciones };
  v.yo.set([red.en, id, capsulas, Math.min(O.brazos, 1e9), 1]); v.yo.set([en.huesos, en.ahora, en.antesCaps, en.cerca, en.cuantos, en.p, en.antes, en.vel, en.normal, en.q0, en.dq, en.mira, en.ve, en.renglon, en.ronda, en.horas, en.datos], 23); // el orden de Tela, en tela_nucleo.c
  // Lo mismo que hay en la memoria, para mirarlo o tocarlo desde afuera: x y z de cada nudo. Se arma recien cuando alguien lo pide. p es donde esta la tela; ve, donde se la ve; corre, cuanto se aparto de donde la llevarian los huesos
  const afuera = {}, de = { p: () => v.p, ve: () => v.ve, corre: () => v.datos.subarray((v.ronda[0] + RONDA - 1) % RONDA * S * 3) }, trae = k => { const X = de[k](), Y = afuera[k] ??= new F(N * 3); for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) Y[i * 3 + c] = X[c * S + i]; return Y; };

  // huesos: una matriz de 16 numeros por hueso, como las de three.js: lo que se movio desde la postura de reposo. ahora: las capsulas de este momento. Tambien se los puede escribir derecho en t.huesos y t.capsulas. hora: la de este calculo, para cuelga()
  function paso(huesos, ahora, dt, hora = 0) {
    if (huesos !== v.huesos) v.huesos.set(huesos); if (ahora !== v.ahora) v.ahora.set(ahora); if (afuera.p && !v.yo[4]) for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) v.p[c * S + i] = afuera.p[i * 3 + c];
    // los numeros de la receta estan pensados para pasitos de 1/360. Con pasitos mas largos cada uno tiene que hacer mas, para que en un segundo den lo mismo
    const t = Math.min(dt, 1 / 24), n = Math.max(1, Math.round(t / O.pasito)), h = t / n, largo = O.pasito * 360, enUno = k => 1 - (1 - k) ** largo;
    yo[5] = O.peso; yo[6] = O.sopla; yo[7] = enUno(O.roce); yo[8] = enUno(O.apoyo); yo[9] = Math.exp(-O.frena * h); yo[10] = O.margen; yo[11] = 1 - .7 ** (t * 60); yo.set(O.viento, 12); red.clases.forEach((c, i) => { yo[15 + i] = enUno(c.vuelve); });
    nucleo.paso(en.yo, n, h, hora); if (espera) { Atomics.store(v.yo, 1, espera); espera = 0; } for (const k in afuera) trae(k);
  }
  return { K, L, N, en: en.yo, id, huesos: v.huesos, capsulas: v.ahora, vel: v.vel, normal: v.normal, /* las x juntas, las y juntas y las z juntas: para empujarla desde afuera */ opciones: O, paso, reinicia() { v.yo[4] = 1; },
    estrena() { Atomics.store(v.yo, 1, 0); Atomics.store(v.ronda, 0, 0); v.yo[4] = 1; espera = 0; }, muestra(id) { espera = id; }, // la misma tela, para otra persona: empieza de cero, y el otro hilo no la ve hasta que termina el calculo que sigue a muestra()
    suelta() { v.yo[1] = 0; b.suelta(); }, get p() { return afuera.p ?? trae('p'); }, get ve() { return afuera.ve ?? trae('ve'); }, get corre() { return afuera.corre ?? trae('corre'); } };
}

// Para el otro hilo: una tela de la que solo se sabe en que lugar de la memoria esta. yo[1] es el id de quien la lleva ahora
export const apunta = en => ({ en, id: 0, yo: new E(memoria.buffer, en, 2) });

// ---------- lo que lee la placa ----------
// tabla: por nudo, el lugar, hacia donde mira y para donde da la vuelta (3 texeles). Es la misma memoria: se la sube a la placa derecho de ahi.
export function creaColgado(receta) { // receta: compilada o no
  const { K, L } = receta, N = K * L, S = lugares(N), propia = receta.en ? null : sube(receta), b = bloque({ huesos: [F, receta.huesos.length * 16], lugar: [F, S * 3], renglon: [F, enFila(K)], tabla: [F, (N + 4) * 12] }), { v, en } = b, red = receta.en ?? propia.d;
  // tela: { en, id } de la que se cuelga, o nada para verla como la llevan los huesos. Los huesos se escriben antes, en `huesos`. Devuelve si habia algo calculado
  return { tabla: v.tabla.subarray(0, N * 12), huesos: v.huesos, cuelga: (tela = null, hora = 0) => !!nucleo.cuelga(red, en.huesos, tela?.en ?? 0, tela?.id ?? 0, hora, en.lugar, en.tabla, en.renglon), suelta() { b.suelta(); propia?.suelta(); } };
}
