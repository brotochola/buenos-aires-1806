// Ropa con fisica en vivo: la pollera, el rebozo y el poncho. La usan el editor (personajes.html), que ademas saca las redes de los modelos, y el juego (vestuario.js), que las trae ya hechas.
//
// La idea: la tela que se ve tiene miles de puntos, demasiados para calcular en cada cuadro. Se simula una red gruesa, de unos cientos de nudos,
// y la placa le cuelga encima la tela fina, con sus pliegues. El procesador hace la fisica; la placa, la deformacion.
//
//   creaTela()                       la fisica de una red cualquiera. Esta en tela_nucleo.js, sin three.js, porque corre en otro hilo
//   redPollera(), redManto()         las dos recetas (el poncho es un manto con un tajo): de donde se agarra cada una, cuanto cede y que la frena
//   ajustaPollera(), ajustaManto()   sacan la red de la prenda del modelo, y anotan donde queda cada punto de la tela fina respecto de ella
//   tinteFisico()                    le enseña a un material a leer la red desde una textura
import * as THREE from '../../src/lib/three.js';
import { creaColgado } from './tela_nucleo.js';
export { creaTela } from './tela_nucleo.js';

// ---------- las recetas ----------
// de a pares: todos los nudos que estan a dk columnas y dl filas uno del otro
const parejas = (K, L, cerrada) => (dk, dl) => { const P = []; for (let l = 0; l + dl < L; l++) for (let k = 0; k < K; k++) { const j = k + dk; if (cerrada || j >= 0 && j < K) P.push([l * K + k, (l + dl) * K + (j + K) % K]); } return P; };
const separa = (M, a, b) => Math.hypot(M[a * 3] - M[b * 3], M[a * 3 + 1] - M[b * 3 + 1], M[a * 3 + 2] - M[b * 3 + 2]);
// La pollera: un tubo cosido a la cadera por las dos primeras filas. La chocan muslos y pantorrillas.
// Los pies no: el de atras sale por abajo del ruedo, y al volver lo empujaria desde afuera. La pantorrilla siempre esta adentro.
export function redPollera(K, L, reposo) {
  const N = K * L, pares = parejas(K, L, true), ruedo = P => P.filter(([a]) => a >= (L - 2) * K), cuelga = new Float32Array(N); for (let i = K; i < N; i++) cuelga[i] = cuelga[i - K] + separa(reposo, i, i - K); // cuanta tela hay de la cintura hasta aca
  return { K, L, cerrada: true, reposo, huesos: ['pelvis'], hueso: new Uint8Array(N * 4), peso: Float32Array.from({ length: N * 4 }, (_, i) => i % 4 ? 0 : 1), fijo: Uint8Array.from({ length: N }, (_, i) => i < K * 2 ? 1 : 0), ancla: Int32Array.from({ length: N }, (_, i) => i % K), cuelga: cuelga.map(x => x * 1.01),
    cuerpo: Float32Array.from({ length: N }, (_, i) => 20 + 260 * Math.max(0, 1 - Math.floor(i / K) / (L * .42)) ** 2), // las enaguas de abajo le dan cuerpo: mucho en la cadera y casi nada en el ruedo
    hilos: [ // cada clase aguanta distinto: a lo largo la tela no cede; a lo ancho los pliegues se abren y se cierran
      { corto: .90, tope: 1.005, vuelve: .30, pares: pares(0, 1) }, { corto: .80, tope: 1.10, vuelve: .10, pares: pares(1, 0) },
      { corto: .80, tope: 1.12, vuelve: .04, pares: [...pares(1, 1), ...pares(-1, 1)] },                                                                    // en diagonal: que no se tuerza
      { corto: .86, tope: 1.50, vuelve: .10, pares: pares(0, 2) }, { corto: .78, tope: 1.50, vuelve: .08, pares: pares(2, 0) },                              // de a dos: que no se doble como un papel
      { corto: .93, tope: 1.08, vuelve: .15, pares: ruedo(pares(1, 0)) }, { corto: .92, tope: 1.10, vuelve: .15, pares: ruedo(pares(2, 0)) }] };             // el dobladillo es doble: mas tieso
}
// El rebozo o la mantilla: un paño suelto, agarrado de un pedacito (la coronilla, o la nuca si es un chal). Lo demas se apoya en el cuerpo y lo empujan los brazos.
//   ancho, alto   del paño estirado, en metros: en reposo la red es mas chica, porque parte de la tela esta en los pliegues
//   agarre        los pedazos que van fijos, cada uno [u0, u1, f0, f1]: de 0 a 1 a lo ancho y de arriba hacia abajo. Uno mas angosto que la red (un nudo) toma al menos el nudo de la red que tiene mas cerca
//   cabeza        cuanto pertenece cada nudo a la cabeza: ahi el pelo lo sostiene
//   juego         hasta cuanto se puede alargar un hilo que en reposo estaba arrugado
export function redManto(K, L, reposo, { ancho, alto, agarre, cabeza, juego = 1.15, ...lleva }) {
  const N = K * L, pares = parejas(K, L, false), du = ancho / (K - 1), dv = alto / (L - 1), entra = (x, a, b, n) => x >= Math.min(a, (a + b) / 2 - .5 / n) && x <= Math.max(b, (a + b) / 2 + .5 / n), fijo = Uint8Array.from({ length: N }, (_, i) => agarre.some(([u0, u1, f0, f1]) => entra(i % K / (K - 1), u0, u1, K - 1) && entra(Math.floor(i / K) / (L - 1), f0, f1, L - 1)) ? 1 : 0);
  const plano = (a, b) => Math.hypot((a % K - b % K) * du, (Math.floor(a / K) - Math.floor(b / K)) * dv), cede = (a, b, r) => Math.max(r * 1.02, Math.min(plano(a, b), r * juego)), orilla = P => P.filter(([a, b]) => [a, b].every(i => i % K === 0 || i % K === K - 1) || [a, b].every(i => i >= N - K));
  // el ancla de cada nudo es el cosido mas cercano, midiendo por encima de la tela
  const ancla = new Int32Array(N), cuelga = new Float32Array(N).fill(9), cos = [...fijo.keys()].filter(i => fijo[i]); for (let i = 0; i < N; i++) for (const c of cos) { const d = plano(i, c); if (d < cuelga[i]) { cuelga[i] = d; ancla[i] = c; } }
  return { K, L, cerrada: false, reposo, ...lleva, con: { ancho, alto, agarre, cabeza, juego }, fijo, ancla, cuelga, cuerpo: Float32Array.from({ length: N }, (_, i) => 14 + 700 * cabeza[i] ** 2),
    hilos: [{ corto: .88, tope: cede, vuelve: .12, pares: pares(0, 1) }, { corto: .84, tope: cede, vuelve: .10, pares: pares(1, 0) }, { corto: .78, tope: 1.15, vuelve: .03, pares: [...pares(1, 1), ...pares(-1, 1)] },
      { corto: .74, tope: 1.40, vuelve: .05, pares: pares(0, 2) }, { corto: .74, tope: 1.40, vuelve: .05, pares: pares(2, 0) }, { corto: .92, tope: 1.06, vuelve: .15, pares: orilla([...pares(1, 0), ...pares(0, 1)]) }] };
}

// ---------- de la prenda del modelo a la red ----------
// En todo lo que sigue la persona ya tiene que estar en la postura de reposo: aquella en que se simulo la tela en Blender
const vuelta = Math.PI * 2, v3 = new THREE.Vector3(), n3 = new THREE.Vector3(), m4 = new THREE.Matrix4();
// cada punto y su normal, en metros y en el mundo, como los pondria la placa
export function hornea(malla) {
  const g = malla.geometry, n = g.attributes.position.count, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), aW = g.attributes.skinWeight, aJ = g.attributes.skinIndex, hueso = new THREE.Matrix4(), suma = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    malla.getVertexPosition(i, v3).applyMatrix4(malla.matrixWorld).toArray(P, i * 3); if (!malla.isSkinnedMesh) continue;
    suma.elements.fill(0); for (let c = 0; c < 4; c++) { const w = aW.getComponent(i, c); if (!w) continue; const j = aJ.getComponent(i, c); hueso.multiplyMatrices(malla.skeleton.bones[j].matrixWorld, malla.skeleton.boneInverses[j]); for (let e = 0; e < 16; e++) suma.elements[e] += hueso.elements[e] * w; }
    n3.fromBufferAttribute(g.attributes.normal, i).transformDirection(m4.multiplyMatrices(suma, malla.bindMatrix)).toArray(Q, i * 3);
  }
  return { P, Q };
}
export function ajustaPollera(malla, K, L) {
  const { P, Q } = hornea(malla), n = P.length / 3; plancha(malla.geometry, P, Q, .003);
  let alto = -9, bajo = 9; for (let i = 1; i < n * 3; i += 3) { alto = Math.max(alto, P[i]); bajo = Math.min(bajo, P[i]); } const paso = (alto - bajo) / (L - 1);
  // el eje: el medio de la pollera a cada altura
  const eje = Array.from({ length: L }, (_, l) => { const y = alto - l * paso; let a = 9, b = -9, c = 9, d = -9; for (let i = 0; i < n * 3; i += 3) if (Math.abs(P[i + 1] - y) < paso) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); c = Math.min(c, P[i + 2]); d = Math.max(d, P[i + 2]); } return [(a + b) / 2, (c + d) / 2]; });
  const enEje = f => { const l = Math.min(L - 2, Math.max(0, Math.floor(f))), t = Math.min(1, Math.max(0, f - l)); return [eje[l][0] + (eje[l + 1][0] - eje[l][0]) * t, eje[l][1] + (eje[l + 1][1] - eje[l][1]) * t]; };
  const uv = new Float32Array(n * 2), R = new Float32Array(n); for (let i = 0; i < n; i++) { const f = (alto - P[i * 3 + 1]) / paso, [cx, cz] = enEje(f), x = P[i * 3] - cx, z = P[i * 3 + 2] - cz; uv[i * 2] = ((Math.atan2(x, z) / vuelta + 1) % 1) * K; uv[i * 2 + 1] = f; R[i] = Math.hypot(x, z); }
  // cada nudo, al radio promedio de la tela que tiene cerca: los pliegues quedan afuera y los pone despues la placa
  const mundo = new Float32Array(K * L * 3); for (let l = 0; l < L; l++) for (let k = 0; k < K; k++) { let s = 0, w = 0; for (const ancho of [.7, 1.6, 4]) { for (let i = 0; i < n; i++) { let du = Math.abs(uv[i * 2] - k); du = Math.min(du, K - du); const dv = uv[i * 2 + 1] - l; if (du > 3 * ancho || Math.abs(dv) > 3 * ancho) continue; const e = Math.exp(-(du * du + dv * dv) / (2 * ancho * ancho)); s += R[i] * e; w += e; } if (w > .5) break; } const r = s / w, a = k / K * vuelta, i = (l * K + k) * 3; mundo[i] = eje[l][0] + Math.sin(a) * r; mundo[i + 1] = alto - l * paso; mundo[i + 2] = eje[l][1] + Math.cos(a) * r; }
  return encaja(redPollera(K, L, mundo), malla, uv, P, Q, f => Math.min(1, Math.max(0, (f - .3) / 1.4)), .006); // la cintura sigue siendo piel: ahi no se despega
}
// agarre: ver redManto. debajo: las mallas que quedan abajo del paño, para saber cuanto aire hay
// tajo: [f0, f1], si el paño tiene un tajo al medio por donde pasa la cabeza. Los dos bordes del tajo caen en el mismo lugar de la red, uno a cada lado del cuello: ahi la red no sirve, y a la tela la siguen llevando los huesos
// flecos: la malla de los hilos que cuelgan de los orillos. Van con la misma red
// atado: [[u, f], [u, f]], los dos lugares del borde de arriba que se atan entre si. De uno a otro tambien lo llevan los huesos, igual que al nudo
// Una prenda rehecha (ver rehace, en editor/ropa.js) trae en 'plano' el lugar de cada punto en la tela plana, porque su dibujo va acomodado de otra forma. Los que tienen -1 no son del paño: son el nudo
export function ajustaManto(malla, K, L, agarre, debajo, { tajo = null, flecos = null, atado = null } = {}) { if (!Array.isArray(agarre[0])) agarre = [agarre];
  const g = malla.geometry, { P, Q } = hornea(malla), n = P.length / 3, N = K * L, plano = g.attributes.plano, UV = plano ?? g.attributes.uv, delPaño = i => !plano || plano.getX(i) >= 0, aW = g.attributes.skinWeight, aJ = g.attributes.skinIndex, B = malla.skeleton.bones; plancha(g, P, Q, plano ? 9 : .008, true);
  // La textura del paño va derecho de punta a punta: cada punto ya trae su lugar en la tela plana. De ahi salen la red y las medidas
  const ix = g.index.array, su = [], sv = []; for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]]; if (!delPaño(a)) continue; const a1 = UV.getX(b) - UV.getX(a), a2 = UV.getX(c) - UV.getX(a), b1 = UV.getY(b) - UV.getY(a), b2 = UV.getY(c) - UV.getY(a), det = a1 * b2 - a2 * b1; if (Math.abs(det) < 1e-9) continue; const d = [0, 1, 2].map(e => [P[b * 3 + e] - P[a * 3 + e], P[c * 3 + e] - P[a * 3 + e]]); su.push(Math.hypot(...d.map(([x, y]) => (x * b2 - y * b1) / det))); sv.push(Math.hypot(...d.map(([x, y]) => (y * a1 - x * a2) / det))); } const medio = X => X.sort((a, b) => a - b)[X.length >> 1];
  const uv = new Float32Array(n * 2), mundo = new Float32Array(N * 3), hueso = new Uint8Array(N * 4), peso = new Float32Array(N * 4), cabeza = new Float32Array(N), nombres = B.map(b => b.name); let mirada;
  // las columnas tienen que ir para el lado en que la normal da hacia afuera: se prueba uno, y si no, el otro
  for (const alReves of [false, true]) {
    for (let i = 0; i < n; i++) { const u = Math.min(1, Math.max(0, UV.getX(i))), v = Math.min(1, Math.max(0, UV.getY(i))); uv[i * 2] = (alReves ? 1 - u : u) * (K - 1); uv[i * 2 + 1] = (1 - v) * (L - 1); }
    for (let l = 0; l < L; l++) for (let k = 0; k < K; k++) { const j = l * K + k, W = new Float32Array(B.length); let S; for (const ancho of [.5, .8, 1.4]) { S = new Float64Array(15); W.fill(0); // el plano que mejor pasa por la tela de alrededor. Con un promedio solo, los nudos del borde quedarian corridos hacia adentro
        for (let i = 0; i < n; i++) { const du = uv[i * 2] - k, dv = uv[i * 2 + 1] - l; if (Math.abs(du) > 3 * ancho || Math.abs(dv) > 3 * ancho || !delPaño(i)) continue; const e = Math.exp(-(du * du + dv * dv) / (2 * ancho * ancho)); S[0] += e; S[1] += e * du; S[2] += e * dv; S[3] += e * du * du; S[4] += e * du * dv; S[5] += e * dv * dv; for (let c = 0; c < 3; c++) { const x = P[i * 3 + c] * e; S[6 + c] += x; S[9 + c] += x * du; S[12 + c] += x * dv; } for (let c = 0; c < 4; c++) W[aJ.getComponent(i, c)] += aW.getComponent(i, c) * e; } if (S[0] > 2.5) break; }
      const [a, b, c, d, e, f] = S, det = a * (d * f - e * e) - b * (b * f - e * c) + c * (b * e - d * c); for (let q = 0; q < 3; q++) mundo[j * 3 + q] = (S[6 + q] * (d * f - e * e) - b * (S[9 + q] * f - e * S[12 + q]) + c * (S[9 + q] * e - d * S[12 + q])) / det;
      const mejores = [...W.keys()].sort((x, y) => W[y] - W[x]).slice(0, 4).filter(x => W[x] > .02 * S[0]), total = mejores.reduce((s, x) => s + W[x], 0); hueso.fill(0, j * 4, j * 4 + 4); peso.fill(0, j * 4, j * 4 + 4); mejores.forEach((x, q) => { hueso[j * 4 + q] = x; peso[j * 4 + q] = W[x] / total; }); cabeza[j] = W[nombres.indexOf('head')] / S[0]; }
    mirada = miraRed(K, L, ablanda(K, L, mundo)); const c = B[nombres.indexOf('pelvis')].matrixWorld.elements; let afuera = 0; for (let j = 0; j < N; j++) afuera += mirada[j * 3] * (mundo[j * 3] - c[12]) + mirada[j * 3 + 2] * (mundo[j * 3 + 2] - c[14]); if (afuera > 0) break;
  }
  // cuanto aire tiene debajo cada nudo: lo primero que encuentra de pelo, piel o ropa yendo hacia adentro
  const D = debajo.map(m => hornea(m).P), aire = new Float32Array(N).fill(.10); for (let j = 0; j < N; j++) { const [x, y, z, a, b, c] = [...mundo.subarray(j * 3, j * 3 + 3), ...mirada.subarray(j * 3, j * 3 + 3)]; for (const X of D) for (let i = 0; i < X.length; i += 3) { const dx = x - X[i], dy = y - X[i + 1], dz = z - X[i + 2], h = dx * a + dy * b + dz * c; if (h > -.03 && h < aire[j] + .014 && dx * dx + dy * dy + dz * dz - h * h < .0009) aire[j] = Math.max(0, h - .014); } }
  // y donde el paño esta doblado, quien va arriba de quien: la mitad del lugar para cada capa
  const techo = new Float32Array(N).fill(9), media = X => X.length < 3 ? 0 : X.sort((a, b) => a - b)[X.length >> 1]; for (let j = 0; j < N; j++) { const sobre = [], bajo = []; for (let i = 0; i < n; i++) { if (Math.hypot(uv[i * 2] - j % K, uv[i * 2 + 1] - Math.floor(j / K)) < 2.5 || !delPaño(i)) continue; const dx = P[i * 3] - mundo[j * 3], dy = P[i * 3 + 1] - mundo[j * 3 + 1], dz = P[i * 3 + 2] - mundo[j * 3 + 2], h = dx * mirada[j * 3] + dy * mirada[j * 3 + 1] + dz * mirada[j * 3 + 2]; if (Math.abs(h) > .06 || dx * dx + dy * dy + dz * dz - h * h > .0006) continue; (h > 0 ? sobre : bajo).push(Math.abs(h)); }
    const a = media(sobre), b = media(bajo); if (a > .008) techo[j] = a * .45; if (b > .008) aire[j] = Math.min(aire[j], b * .45); } // solo donde hay una capa clara: en un doblez muy apretado, cual esta arriba es puro ruido
  // de todos los huesos, solo los que hacen falta
  const usados = [...new Set([...hueso].filter((_, i) => peso[i] > 0))], corto = hueso.map((h, i) => peso[i] > 0 ? usados.indexOf(h) : 0);
  const alTajo = tajo && ((u, f) => Math.max(Math.abs(u - (K - 1) / 2), tajo[0] * (L - 1) - f, f - tajo[1] * (L - 1))), suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; if (tajo) for (let j = 0; j < N; j++) cabeza[j] = .6 * (1 - suave(1, 3.5, alTajo(j % K, Math.floor(j / K)))); // a cuantos cuadritos del tajo. Sobre los hombros el paño se apoya, y casi no se mueve
  // un paño atado: entre los dos nudos el borde da la vuelta al cuello. Ahi, y sobre los hombros, la lana se apoya: ni resbala ni se hunde. alCuello: a cuantos metros de ese borde, por encima de la tela
  const ancho = medio(su), alto = medio(sv), alCuello = atado && ((u, f) => Math.hypot(Math.max(0, atado[0][0] - u / (K - 1), u / (K - 1) - atado[1][0]) * ancho, f / (L - 1) * alto));
  if (atado) for (let j = 0; j < N; j++) { const suelto = suave(.18, .36, alCuello(j % K, Math.floor(j / K))); cabeza[j] = 1.8 * (1 - suelto); aire[j] *= suelto; }
  const red = encaja(redManto(K, L, mundo, { ancho, alto, agarre, juego: atado ? 1.04 : 1.15, cabeza, huesos: usados.map(i => nombres[i]), hueso: corto, peso, mirada, aire, techo }), malla, uv, P, Q, tajo ? (f, u) => suave(1, 2.4, alTajo(u, f)) : atado ? (f, u, i) => delPaño(i) ? suave(.17, .32, alCuello(u, f)) : 0 : () => 1, ...plano ? [.03] : [.010, .014]); if (!flecos) return red;
  { // cada hilo, del punto del orillo que tiene mas cerca
    const { P: F, Q: G } = hornea(flecos), m = F.length / 3, uvF = new Float32Array(m * 2), borde = []; for (let i = 0; i < n; i++) if (uv[i * 2 + 1] < .02 || uv[i * 2 + 1] > L - 1.02) borde.push(i); for (let i = 0; i < m; i++) { let d = 9, b = 0; for (const j of borde) { const e = (F[i * 3] - P[j * 3]) ** 2 + (F[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (F[i * 3 + 2] - P[j * 3 + 2]) ** 2; if (e < d) { d = e; b = j; } } uvF[i * 2] = uv[b * 2]; uvF[i * 2 + 1] = uv[b * 2 + 1]; } return { ...red, geoFlecos: encaja(red, flecos, uvF, F, G, () => 1, 1).geo }; }
}
// La caida general del paño, sin los dobleces: donde la tela esta doblada en tres, las tres capas tienen que estar de acuerdo en para que lado es afuera
function ablanda(K, L, M) { const R = new Float32Array(M.length), s = 2.2; for (let l = 0; l < L; l++) for (let k = 0; k < K; k++) { let w = 0; const q = [0, 0, 0]; for (let b = Math.max(0, l - 6); b <= Math.min(L - 1, l + 6); b++) for (let a = Math.max(0, k - 6); a <= Math.min(K - 1, k + 6); a++) { const e = Math.exp(-((a - k) ** 2 + (b - l) ** 2) / (2 * s * s)); w += e; for (let c = 0; c < 3; c++) q[c] += M[(b * K + a) * 3 + c] * e; } for (let c = 0; c < 3; c++) R[(l * K + k) * 3 + c] = q[c] / w; } return R; }
// para donde mira cada nudo de una red abierta
function miraRed(K, L, M) { const R = new Float32Array(K * L * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3(), en = (k, l, x) => x.fromArray(M, (Math.min(L - 1, Math.max(0, l)) * K + Math.min(K - 1, Math.max(0, k))) * 3); for (let l = 0; l < L; l++) for (let k = 0; k < K; k++) { en(k + 1, l, a).sub(en(k - 1, l, o)); en(k, l + 1, b).sub(en(k, l - 1, o)); b.cross(a).normalize().toArray(R, (l * K + k) * 3); } return R; }
// Donde cae cada punto de la tela fina: en que cuadrito de la red, y cuanto se aparta de el. hundido: los pliegues que van mas adentro que esto se achican, asi no tocan el cuerpo
// arruga: lo que se aparta mas que esto se achica: los dobleces grandes son cosa de la red, y a la placa le quedan las arrugas
function encaja(red, malla, uv, P, Q, suelta, hundido, arruga = 1) {
  const { K, L, cerrada, huesos } = red, n = P.length / 3, I = new Float32Array(huesos.length * 16); for (let i = 0; i < I.length; i += 5) { I[i] = 1; if (i % 16 === 15) i -= 4; } const quieta = creaColgado(red); quieta.huesos.set(I); quieta.cuelga(); const T = quieta.tabla.slice(); quieta.suelta(); const lugar = new Float32Array(n * 3), aparta = new Float32Array(n * 3), mira = new Float32Array(n * 3), M = new Float32Array(9);
  for (let i = 0; i < n; i++) {
    const u = cerrada ? uv[i * 2] : Math.min(K - 1.0001, uv[i * 2]), f = Math.min(L - 1.0001, Math.max(0, uv[i * 2 + 1])), k = Math.floor(u) % K, l = Math.floor(f), a = u - Math.floor(u), b = f - l; M.fill(0);
    for (const [kk, ll, w] of [[k, l, (1 - a) * (1 - b)], [(k + 1) % K, l, a * (1 - b)], [k, l + 1, (1 - a) * b], [(k + 1) % K, l + 1, a * b]]) { const t = (ll * K + kk) * 12; for (let c = 0; c < 3; c++) { M[c] += T[t + c] * w; M[3 + c] += T[t + 4 + c] * w; M[6 + c] += T[t + 8 + c] * w; } }
    const [no, tu, tv] = base(M), d = v3.fromArray(P, i * 3).sub(n3.fromArray(M)), lejos = d.length(); if (lejos > arruga) d.multiplyScalar((arruga + (lejos - arruga) * .3) / lejos); const h = d.dot(no); aparta.set([d.dot(tu), d.dot(tv), h < -hundido ? -hundido + (h + hundido) * .3 : h], i * 3); n3.fromArray(Q, i * 3); mira.set([n3.dot(tu), n3.dot(tv), n3.dot(no)], i * 3); lugar.set([u, f, suelta(uv[i * 2 + 1], u, i)], i * 3);
  }
  const geo = malla.geometry.clone(); for (const [k, x] of Object.entries({ lugar, aparta, mira })) geo.setAttribute(k, new THREE.BufferAttribute(x, 3));
  return { ...red, geo, inversas: huesos.map(h => malla.skeleton.bones.find(b => b.name === h).matrixWorld.clone().invert()) };
}
// Las matrices que pide paso(): lo que se movio cada hueso desde el reposo. H: los huesos de esta persona, por nombre
export function leeHuesos(red, H, M) { for (let i = 0; i < red.huesos.length; i++) m4.multiplyMatrices(H[red.huesos[i]].matrixWorld, red.inversas[i]).toArray(M, i * 16); return M; }
// La tela simulada en Blender trae picos donde la rozaba la mano. Se alisa solo el punto que se aparta de sus vecinos mas que el tope: los pliegues quedan
function plancha(g, P, Q, tope, quieta = false) {
  const n = P.length / 3, ix = g.index.array, igual = new Int32Array(n), ya = new Map(), vecinos = Array.from({ length: n }, () => new Set()); for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(c => Math.round(P[i * 3 + c] * 5000)).join(); if (!ya.has(k)) ya.set(k, i); igual[i] = ya.get(k); }
  for (let t = 0; t < ix.length; t += 3) for (let c = 0; c < 3; c++) { const a = igual[ix[t + c]], b = igual[ix[t + (c + 1) % 3]]; if (a !== b) { vecinos[a].add(b); vecinos[b].add(a); } }
  const lados = new Map(), orilla = new Set(); for (let t = 0; t < ix.length; t += 3) for (let c = 0; c < 3; c++) { const a = igual[ix[t + c]], b = igual[ix[t + (c + 1) % 3]], k = Math.min(a, b) * n + Math.max(a, b); lados.set(k, (lados.get(k) || 0) + 1); } for (const [k, x] of lados) if (x === 1) orilla.add(Math.floor(k / n)).add(k % n); // quieta: la orilla queda como esta. Tiene todos los vecinos de un lado, y se meteria para adentro
  for (let v = 0; v < 14; v++) { const R = P.slice(); for (let i = 0; i < n; i++) { if (igual[i] !== i || vecinos[i].size < 4 || quieta && orilla.has(i)) continue; const m = [0, 0, 0]; for (const j of vecinos[i]) for (let c = 0; c < 3; c++) m[c] += R[j * 3 + c] / vecinos[i].size; const d = Math.hypot(m[0] - R[i * 3], m[1] - R[i * 3 + 1], m[2] - R[i * 3 + 2]); if (d > tope) for (let c = 0; c < 3; c++) P[i * 3 + c] += (m[c] - R[i * 3 + c]) * .7; } }
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) P[i * 3 + c] = P[igual[i] * 3 + c];
  const N = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3(); for (let t = 0; t < ix.length; t += 3) { const [i, j, k] = [ix[t], ix[t + 1], ix[t + 2]]; o.fromArray(P, i * 3); a.fromArray(P, j * 3).sub(o); b.fromArray(P, k * 3).sub(o); a.cross(b); for (const q of [i, j, k]) { const s = igual[q] * 3; N[s] += a.x; N[s + 1] += a.y; N[s + 2] += a.z; } }
  for (let i = 0; i < n; i++) { const s = igual[i] * 3, x = N[s], y = N[s + 1], z = N[s + 2], l = Math.hypot(x, y, z); if (l > 1e-12) { const f = (x * Q[i * 3] + y * Q[i * 3 + 1] + z * Q[i * 3 + 2] < 0 ? -1 : 1) / l; Q[i * 3] = x * f; Q[i * 3 + 1] = y * f; Q[i * 3 + 2] = z * f; } }
}
// los tres ejes de un lugar de la red: hacia afuera, a lo ancho y para abajo. La misma cuenta que hace la placa
function base(M) { const no = new THREE.Vector3(M[3], M[4], M[5]).normalize(), tu = new THREE.Vector3(M[6], M[7], M[8]); tu.addScaledVector(no, -tu.dot(no)).normalize(); return [no, tu, new THREE.Vector3().crossVectors(tu, no)]; }

// ---------- el material: la placa cuelga la tela fina de la red ----------
// tRed: la tabla en una textura, 3 texeles por nudo. uFisica: 0 la mueven los huesos, y la tabla no se mira: si nunca se calculo esta en cero, y de ahi salen numeros rotos; 1 la mueve la red. Tampoco la mira lo que no cuelga (lugar.z en cero, como la faja): un numero roto por cero sigue roto. uLugar: desde donde se cuenta la red, y en la cuarta cuanto mide la persona contra el modelo
const LEE = `
uniform sampler2D tRed;uniform vec2 uRed;uniform float uFisica;uniform vec4 uLugar;attribute vec3 lugar,aparta,mira;vec3 telaP,telaN;
void cuelgaTela(){ivec2 K=ivec2(uRed);vec2 f=fract(lugar.xy);ivec2 a=ivec2(floor(lugar.xy));a.x%=K.x;ivec2 b=ivec2((a.x+1)%K.x,min(a.y+1,K.y-1));vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);
#define NUDO(c) (texelFetch(tRed,ivec2(a.x*3+c,a.y),0).xyz*w.x+texelFetch(tRed,ivec2(b.x*3+c,a.y),0).xyz*w.y+texelFetch(tRed,ivec2(a.x*3+c,b.y),0).xyz*w.z+texelFetch(tRed,ivec2(b.x*3+c,b.y),0).xyz*w.w)
vec3 n=normalize(NUDO(1)),u=NUDO(2);u=normalize(u-n*dot(u,n));vec3 v=cross(u,n);telaP=(NUDO(0)+u*aparta.x+v*aparta.y+n*aparta.z)*uLugar.w+uLugar.xyz;telaN=u*mira.x+v*mira.y+n*mira.z;}`;
// adelanta: cuantos metros mas cerca de la camara se la cuenta al decidir que tapa a que. Es para que no asome por un pelo la ropa de abajo; el dibujo no se mueve
export function tinteFisico(material, uniformes, adelanta = 0) {
  const otro = material.onBeforeCompile, clave = material.customProgramCacheKey?.call(material) ?? ''; material.onBeforeCompile = (s, r) => {
    otro?.call(material, s, r); Object.assign(s.uniforms, { uLugar: { value: new THREE.Vector4(0, 0, 0, 1) } }, uniformes);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LEE)
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n#ifdef USE_SKINNING\nif(uFisica*lugar.z>0.){cuelgaTela();objectNormal=mix(normalize(objectNormal),normalize(mat3(bindMatrixInverse)*telaN),uFisica*lugar.z);}\n#endif')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>\n#ifdef USE_SKINNING\nif(uFisica*lugar.z>0.){${/skinnormal_vertex/.test(s.vertexShader) && !/USE_DISPLACEMENTMAP/.test(s.vertexShader) ? '' : 'cuelgaTela();'}transformed=mix(transformed,(bindMatrixInverse*vec4(telaP,1.)).xyz,uFisica*lugar.z);}\n#endif`);
    if (adelanta) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.-${adelanta.toFixed(4)}/length(mvPosition.xyz)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`);
  }; material.customProgramCacheKey = () => clave + 'tela' + adelanta; return material;
}
