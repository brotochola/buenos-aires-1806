// Todo lo que se puede tocar del dibujo, en una sola tabla. El panel (panel.js) se arma solo a partir de esto, y el hilo de dibujo lee los valores de `A`.
// Para sumar un control alcanza con un renglon aca y con leer A.clave donde haga falta.
//   valores: uno por calidad, en el orden de NIVELES. Uno solo = igual en todas. Se eligieron midiendo cada control por separado: ver devlog, capitulo 40
//   tactil:  el maximo en un celular o una tablet
//   rehace:  que hay que volver a armar cuando cambia (REHACE, en visor.js). Sin esto, se lee en cada cuadro
export const NIVELES = ['baja', 'media', 'alta', 'maxima'];
const SI = 'si';
export const GRUPOS = [
  ['Sombras', [
    { k: 'sombraHz', n: 'Se redibujan', op: [[15, '15 por segundo'], [30, '30 por segundo'], [60, '60 por segundo'], [240, 'En todos los cuadros']], valores: [30, 240, 240, 240], tactil: 30 },
    { k: 'sombraGuarda', n: 'Guardar las de lo quieto', de: SI, valores: [1], rehace: 'sombra' }, // en cada cuadro se dibuja solo lo que se mueve, encima de lo guardado
    { k: 'sombraMapa', n: 'Puntos del mapa', op: [[1024, '1024'], [2048, '2048'], [4096, '4096'], [8192, '8192']], valores: [2048, 2048, 4096, 4096], tactil: 2048, rehace: 'sombra' },
    { k: 'sombraLejos', n: 'Hasta dónde llegan', de: [40, 200, 5], u: 'm', valores: [95], rehace: 'sombra' },
    { k: 'sombraGente', n: 'La gente hace sombra hasta', de: [0, 150, 5], u: 'm', valores: [60, 90, 90, 90] },
    { k: 'sombraAnimales', n: 'Los animales, hasta', de: [0, 150, 5], u: 'm', valores: [45, 65, 65, 65] },
    { k: 'sombraBorde', n: 'Suavidad del borde', de: [0, 5, .25], valores: [1], rehace: 'sombra' },
    { k: 'sombraFuerza', n: 'Fuerza (en 0 no se dibujan)', de: [0, 100, 5], u: '%', valores: [100], rehace: 'sombra' },
    { k: 'farolSombra', n: 'De noche, la de los faroles', de: SI, valores: [0, 0, 1, 1], tactil: 0 }, // la que hacen la gente y los animales a la luz de los cuatro mas cercanos (faroles.js)
  ]],
  ['Imagen', [
    { k: 'resolucion', n: 'Resolución', de: [50, 200, 5], u: '%', valores: [100], rehace: 'imagen' },
    { k: 'puntos', n: 'Puntos por pixel, como mucho', de: [.5, 3, .25], valores: [1, 1, 1.5, 1.5], tactil: 1.25, rehace: 'imagen' },
    { k: 'bordes', n: 'Suavizado de bordes', op: [[0, 'No'], [2, '2 muestras'], [4, '4 muestras'], [8, '8 muestras']], valores: [2, 2, 4, 4], rehace: 'imagen' },
    { k: 'contraste', n: 'Contraste', de: [0, 200, 10], u: '%', valores: [100] },
    { k: 'brillo', n: 'Brillo alrededor de las luces', de: [0, 200, 10], u: '%', valores: [0, 0, 100, 100], tactil: 0, rehace: 'oclusion' }, // lente.js
    { k: 'desenfoque', n: 'Fondo desenfocado al conversar (pide la oclusión en vivo)', de: SI, valores: [0, 0, 1, 1], tactil: 0, rehace: 'oclusion' },
    { k: 'tope', n: 'Tope de cuadros', op: [[0, 'Sin tope'], [30, '30 por segundo'], [60, '60 por segundo']], valores: [0] },
    { k: 'solo', n: 'Bajar la resolución si va lento', de: SI, valores: [0] }, // prendido solo en Automatica: ver calcula()
  ]],
  ['Oclusión: lo oscuro de los rincones', [
    { k: 'ocl', n: 'Calcularla en vivo', de: SI, valores: [0, 0, 1, 1], tactil: 0, rehace: 'oclusion' },
    { k: 'oclRadio', n: 'Radio', de: [.2, 4, .1], u: 'm', valores: [1], rehace: 'oclusion' },
    { k: 'oclMuestras', n: 'Muestras', de: [4, 32, 2], valores: [10, 10, 10, 16], rehace: 'oclusion' },
    { k: 'oclFuerza', n: 'Fuerza', de: [0, 100, 5], u: '%', valores: [90], rehace: 'oclusion' },
  ]],
  ['Aire y huellas', [
    { k: 'nubes', n: 'Nubes, puntos de la imagen', op: [[1024, '1024'], [2048, '2048'], [3072, '3072'], [4096, '4096']], valores: [1024, 2048, 2048, 3072], tactil: 1024, rehace: 'nubes' }, // nubes.js
    { k: 'solAire', n: 'Sol en el polvo del aire (pide la oclusión en vivo)', de: [0, 200, 10], u: '%', valores: [0, 0, 100, 100], tactil: 0 }, // imagen.js
    { k: 'huellas', n: 'Huellas en la tierra, hasta', de: [0, 20, 1], u: 'm', valores: [0, 8, 14, 14], tactil: 0 }, // huellas.js
    { k: 'polvo', n: 'Polvo al pasar y humo de los fogones', de: [0, 200, 10], u: '%', valores: [0, 100, 100, 100], tactil: 0 }, // aire.js
  ]],
  ['Gente: con cuánto detalle', [
    { k: 'genteEntera', n: 'Cuerpo entero, hasta', de: [0, 30, .5], u: 'm', valores: [5, 6.5, 9.5, 9.5] },
    { k: 'ropaFisica', n: 'Ropa con física, hasta', de: [0, 30, .5], u: 'm', valores: [0, 6.5, 9.5, 9.5], tactil: 0 }, // solo los de cuerpo entero
    { k: 'genteSimple', n: 'Cuerpo simple, hasta', de: [0, 100, 1], u: 'm', valores: [14, 17, 24, 24] },
    { k: 'genteNada', n: 'Se ve hasta', de: [40, 400, 10], u: 'm', valores: [220] },
  ]],
  ['Animales', [
    { k: 'palomas', n: 'Palomas y gaviotas', op: [[0, 'Ninguna'], [.5, 'La mitad'], [1, 'Las de siempre'], [2, 'El doble']], valores: [.5, 1, 1, 1] }, // cuantas son: SON, en mundo/animales/palomas.js
    { k: 'avesPiensan', n: 'Gallinas, palomas y gaviotas deciden adónde ir', op: [[2, '2 veces por segundo'], [3, '3 veces por segundo'], [5, '5 veces por segundo'], [10, '10 veces por segundo']], valores: [2, 3, 3, 3] }, // huir, juntarse y elegir el rumbo. El paso, o el vuelo, va en todos los cuadros: mundo/animales/bandada.js y aves.js
  ]],
  ['Campo', [
    { k: 'pisoAgua', n: 'Suelo junto al agua, un punto cada', op: [[2, '2 metros'], [1, '1 metro'], [.5, '50 cm'], [.25, '25 cm']], valores: [1, .5, .5, .5], rehace: 'campo' },
    { k: 'plantaEntera', n: 'Plantas enteras, hasta', de: [0, 70, 1], u: 'm', valores: [20, 26, 34, 34], rehace: 'campo' },
    { k: 'plantaSimple', n: 'Plantas simples, hasta', de: [40, 180, 5], u: 'm', valores: [90, 120, 120, 120], rehace: 'campo' },
    { k: 'plantaFoto', n: 'Plantas en foto, hasta', de: [200, 2000, 50], u: 'm', valores: [1100], rehace: 'campo' },
    { k: 'casasCampo', n: 'Casas, hasta', de: [300, 3000, 100], u: 'm', valores: [1700], rehace: 'campo' },
    { k: 'pastoLejos', n: 'Pasto, hasta', de: [0, 58, 2], u: 'm', valores: [40, 58, 58, 58], rehace: 'campo' },
    { k: 'pastoCuanto', n: 'Cuánto pasto', de: [0, 100, 5], u: '%', valores: [60, 100, 100, 100], rehace: 'campo' },
  ]],
  ['Ciudad y suelo', [
    { k: 'ciudadCerca', n: 'Casas completas, hasta', de: [60, 500, 5], u: 'm', valores: [235], rehace: 'ciudad' },
    { k: 'ciudadCajas', n: 'Manzanas sueltas, hasta', de: [200, 1500, 20], u: 'm', valores: [520], rehace: 'ciudad' },
    { k: 'piedritas', n: 'Terrones sueltos', de: [0, 8000, 100], valores: [300, 700, 700, 700], rehace: 'piedritas' },
    { k: 'finos', n: 'Materiales finos', de: SI, valores: [0, 1, 1, 1], rehace: 'materiales' },
    { k: 'relieve', n: 'Relieve del suelo, hasta', de: [0, 40, 1], u: 'm', valores: [0, 12, 20, 20], rehace: 'relieve' },
  ]],
];
export const AJUSTES = GRUPOS.flatMap(g => g[1]);

// lo que es gusto del que juega y no cambia lo que se esta midiendo: con esto tocado, Automatica sigue siendo automatica
const GUSTO = new Set(['tope', 'contraste', 'desenfoque']);
// los valores que resultan de una calidad y de lo que se toco a mano
export function calcula(calidad, toques = {}, tactil = false) {
  const auto = !NIVELES.includes(calidad), i = auto ? (tactil ? 1 : 2) : NIVELES.indexOf(calidad), o = {}, toco = Object.keys(toques).some(k => !GUSTO.has(k));
  for (const q of AJUSTES) { let v = q.valores[i] ?? q.valores[0]; if (tactil && q.tactil !== undefined) v = Math.min(v, q.tactil); if (q.k === 'solo') v = auto && !toco ? 1 : 0; /* si no, falsea lo que se esta midiendo */ o[q.k] = toques[q.k] ?? v; }
  return o;
}
// lo que esta en uso en este hilo. Lo escribe visor.js, y lo leen los que dibujan
export const A = calcula('alta');

// ---------- los ajustes como texto corto: "alta sombraHz:30 pastoLejos:40". Sirve para pasarlo por chat o en la direccion (?ajustes=...) ----------
export const aTexto = (calidad, toques) => [calidad, ...Object.entries(toques).map(([k, v]) => `${k}:${v}`)].join(' ');
export function deTexto(t) {
  const L = String(t).replace(/^.*[?&]ajustes=/, '').split(/[\s,+&]+/).filter(Boolean), r = { calidad: null, toques: {} }; for (const x of L) { const [k, v] = x.split(':'); if (v === undefined) { if (k === 'auto' || NIVELES.includes(k)) r.calidad = k; continue; } const q = AJUSTES.find(q => q.k === k), n = Number(v); if (!q || v === '' || !Number.isFinite(n)) continue;
    r.toques[k] = q.op ? q.op.reduce((a, b) => Math.abs(b[0] - n) < Math.abs(a - n) ? b[0] : a, q.op[0][0]) : q.de === SI ? (n ? 1 : 0) : Math.min(q.de[1], Math.max(q.de[0], n)); }
  return r.calidad || Object.keys(r.toques).length ? r : null;
}
