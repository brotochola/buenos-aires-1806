// La ropa con fisica, del lado de la fisica. Lo usa el editor de personajes, y mas adelante el juego (BACKLOG 45). No usa three.js.
//
// Para mover la tela hay que saber donde estan los huesos. three.js los mueve en el hilo de dibujo, y desde ahi llegarian tarde: la pierna se veria adelante de la pollera.
// Por eso las animaciones se graban una sola vez en una tabla, y con ella la fisica llega a la misma postura por su cuenta.
//
// Y al dibujo no se le pasa donde esta la tela, sino cuanto se aparto cada nudo de donde lo llevarian los huesos. El dibujo se lo suma a los huesos que esta dibujando en ese momento, y la tela nunca queda atras del cuerpo.
//
//   graba(raiz, mz, clips, huesos)   en el hilo de dibujo: la tabla de un modelo. Se manda por mensaje
//   Postura                          donde esta cada hueso, dadas las animaciones, el lugar y el giro
//   Vestido                          una persona con sus telas puestas: paso() las mueve
//   Tira                             por donde pasa una tela de un hilo al otro: memoria compartida, con los ultimos calculos y su hora
//   palos()                          las capsulas que chocan con una tela
import { creaTela } from './tela_nucleo.js';

// ---------- la tabla ----------
// raiz: el modelo de three.js; mz: su AnimationMixer; clips: las animaciones, en el orden en que despues se las nombra (puede faltar alguna); huesos: los nombres que hacen falta
export function graba(raiz, mz, clips, huesos, porSegundo = 60) {
  const nodos = [], suma = o => { if (o === raiz || nodos.includes(o)) return; suma(o.parent); nodos.push(o); }; for (const h of huesos) suma(raiz.getObjectByName(h)); // con todos los que lo sostienen, de la raiz para afuera
  const n = nodos.length, escala = Float32Array.from(nodos.flatMap(o => o.scale.toArray())), E = { nombres: nodos.map(o => o.name), padre: Int32Array.from(nodos, o => nodos.indexOf(o.parent)), escala, clips: [] };
  for (const c of clips) { if (!c) { E.clips.push(null); continue; } const f = Math.max(1, Math.round(c.duration * porSegundo)), D = new Float32Array((f + 1) * n * 7); mz.stopAllAction(); mz.clipAction(c).play();
    for (let i = 0; i <= f; i++) { mz.setTime(Math.min(i / f, .99999) * c.duration); nodos.forEach((o, j) => { o.quaternion.toArray(D, (i * n + j) * 7); o.position.toArray(D, (i * n + j) * 7 + 4); }); } E.clips.push({ dura: c.duration, f, D }); }
  mz.stopAllAction(); return E;
}
export class Postura {
  constructor(E) { this.E = E; const n = this.n = E.padre.length; this.q = new Float32Array(n * 4); this.p = new Float32Array(n * 3); this.M = new Float32Array(n * 16); this.cual = Object.fromEntries(E.nombres.map((h, i) => [h, i])); this.gira = ['neck_01', 'head'].map(h => this.cual[h]); }
  // capas: [animacion, segundos, cuanto pesa], de a tres; los pesos suman 1. cabeza: cuanto gira, sube y se ladea ademas de lo que diga la animacion: dos quintos los pone el cuello y el resto la cabeza
  pone(capas, x, z, g, cabeza = null) {
    const { E, n, q, p, M } = this; q.fill(0); p.fill(0);
    for (let c = 0; c < capas.length; c += 3) { const w = capas[c + 2], C = E.clips[capas[c]]; if (w < 1e-4 || !C) continue; const t = capas[c + 1] / C.dura, f = (t - Math.floor(t)) * C.f, a = Math.floor(f), D = C.D, wb = w * (f - a), wa = w - wb; let i = a * n * 7, j = i + n * 7;
      for (let k = 0; k < n; k++, i += 7, j += 7) { const e = k * 4, o = k * 3, sa = q[e] * D[i] + q[e + 1] * D[i + 1] + q[e + 2] * D[i + 2] + q[e + 3] * D[i + 3] < 0 ? -wa : wa, sb = (D[i] * D[j] + D[i + 1] * D[j + 1] + D[i + 2] * D[j + 2] + D[i + 3] * D[j + 3] < 0 ? -wb : wb) * (sa < 0 ? -1 : 1);
        for (let u = 0; u < 4; u++) q[e + u] += D[i + u] * sa + D[j + u] * sb; for (let u = 0; u < 3; u++) p[o + u] += D[i + 4 + u] * wa + D[j + 4 + u] * wb; } }
    for (let k = 0; k < n; k++) { // el lugar y el giro de cada uno, colgado del que lo sostiene
      const e = k * 4, o = k * 3, m = k * 16, l = 1 / Math.sqrt(q[e] * q[e] + q[e + 1] * q[e + 1] + q[e + 2] * q[e + 2] + q[e + 3] * q[e + 3]), X = q[e] * l, Y = q[e + 1] * l, Z = q[e + 2] * l, W = q[e + 3] * l, sx = E.escala[o], sy = E.escala[o + 1], sz = E.escala[o + 2];
      M[m] = (1 - 2 * (Y * Y + Z * Z)) * sx; M[m + 1] = 2 * (X * Y + W * Z) * sx; M[m + 2] = 2 * (X * Z - W * Y) * sx; M[m + 4] = 2 * (X * Y - W * Z) * sy; M[m + 5] = (1 - 2 * (X * X + Z * Z)) * sy; M[m + 6] = 2 * (Y * Z + W * X) * sy; M[m + 8] = 2 * (X * Z + W * Y) * sz; M[m + 9] = 2 * (Y * Z - W * X) * sz; M[m + 10] = (1 - 2 * (X * X + Y * Y)) * sz; M[m + 12] = p[o]; M[m + 13] = p[o + 1]; M[m + 14] = p[o + 2]; M[m + 15] = 1;
      const s = E.padre[k] * 16; if (s >= 0) for (let c = 0; c < 16; c += 4) { const a = M[m + c], b = M[m + c + 1], d = M[m + c + 2], w = c === 12 ? 1 : 0; for (let r = 0; r < 3; r++) M[m + c + r] = M[s + r] * a + M[s + 4 + r] * b + M[s + 8 + r] * d + M[s + 12 + r] * w; }
      if (cabeza && (k === this.gira[0] || k === this.gira[1])) tuerce(M, m, k === this.gira[0] ? .4 : .6, k === this.gira[0] ? .35 : .65, cabeza);
    }
    const s = Math.sin(g), c = Math.cos(g); for (let i = 0; i < n * 16; i += 4) { const a = M[i], b = M[i + 2]; M[i] = c * a + s * b; M[i + 2] = c * b - s * a; if (i % 16 === 12) { M[i] += x; M[i + 2] += z; } }
  }
}
function tuerce(M, m, k, ks, [gira, sube, ladea]) { // gira un hueso en su lugar, en los ejes de la persona: primero se ladea, despues sube y al final gira
  const a = gira * k, b = -sube * ks, d = ladea * k, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cd = Math.cos(d), sd = Math.sin(d);
  for (let i = m; i < m + 12; i += 4) { const x = M[i] * cd - M[i + 1] * sd, y0 = M[i] * sd + M[i + 1] * cd, z0 = M[i + 2], y = y0 * cb - z0 * sb, z = y0 * sb + z0 * cb; M[i] = x * ca + z * sa; M[i + 1] = y; M[i + 2] = z * ca - x * sa; }
}

// ---------- lo que choca con una tela ----------
// choca: [de que hueso, a que hueso, [radio en cada punta], desde que parte del hueso]. lugar(nombre, sale, i): deja en sale, desde i, donde esta ese hueso
export function palos(choca, lugar, caps) {
  for (let i = 0; i < choca.length; i++) { const [a, b, r, desde = 0] = choca[i], o = i * 8; lugar(a, caps, o); lugar(b, caps, o + 3); if (desde) for (let c = o; c < o + 3; c++) caps[c] += (caps[c + 3] - caps[c]) * desde; caps[o + 6] = r[0]; caps[o + 7] = r[1]; }
}

// ---------- de un hilo al otro ----------
// Los ultimos calculos de una tela, en ronda, cada uno con su hora. El que lee nunca toca el lugar que sigue, que es donde se puede estar escribiendo
const RONDA = 4;
export class Tira {
  constructor(N, memoria = new SharedArrayBuffer(8 + RONDA * (8 + N * 12))) { this.N = N; this.memoria = memoria; this.cuantos = new Int32Array(memoria, 0, 1); this.horas = new Float64Array(memoria, 8, RONDA); this.datos = Array.from({ length: RONDA }, (_, i) => new Float32Array(memoria, 8 + RONDA * 8 + i * N * 12, N * 3)); }
  pone(corre, hora) { const n = this.cuantos[0], i = n % RONDA; this.datos[i].set(corre); this.horas[i] = hora; Atomics.store(this.cuantos, 0, n + 1); }
  // lo que habia a esa hora: la mezcla del calculo de antes y el de despues. false: todavia no hay ninguno
  lee(hora, sale) {
    const n = Atomics.load(this.cuantos, 0); if (!n) return false; let a = n - 1; const ultima = Math.max(0, n - RONDA + 1); while (a > ultima && this.horas[a % RONDA] > hora) a--; const b = Math.min(n - 1, a + 1), A = this.datos[a % RONDA], B = this.datos[b % RONDA], ta = this.horas[a % RONDA], tb = this.horas[b % RONDA];
    const k = tb > ta ? Math.max(0, Math.min(1, (hora - ta) / (tb - ta))) : 0; for (let i = 0; i < sale.length; i++) sale[i] = A[i] + (B[i] - A[i]) * k; return true;
  }
}

// ---------- una persona vestida ----------
// telas: { cual: { red, inversas, choca, opciones } }. red: compilada (tela_nucleo.js). inversas: 16 numeros por hueso de la red, su lugar en el reposo, al reves
export class Vestido {
  constructor(E) { this.postura = new Postura(E); this.telas = []; this.lugar = (n, V, o) => { const { M, cual } = this.postura, a = cual[n], i = (a ?? cual[n + '_l']) * 16, j = (a ?? cual[n + '_r']) * 16; for (let c = 0; c < 3; c++) V[o + c] = (M[i + 12 + c] + M[j + 12 + c]) / 2; }; } // un hueso sin lado es el medio entre el izquierdo y el derecho
  usa(telas) { // las que ya tenia puestas siguen como estaban
    this.telas = Object.entries(telas).map(([cual, d]) => { const ya = this.telas.find(t => t.d === d); if (ya) return ya; const { red, choca, opciones } = d; return { cual, d, fis: creaTela(red, choca.length, opciones), tira: new Tira(red.K * red.L), huesos: new Float32Array(red.huesos.length * 16), caps: new Float32Array(choca.length * 8), cuales: Int32Array.from(red.huesos, h => this.postura.cual[h] * 16) }; });
  }
  cae(dt, viento, hora) {
    for (const t of this.telas) { const { d, fis, huesos: H, cuales } = t, { M } = this.postura, I = d.inversas;
      for (let k = 0; k < cuales.length; k++) for (let c = 0, o = k * 16, s = cuales[k]; c < 16; c += 4) for (let r = 0; r < 4; r++) H[o + c + r] = M[s + r] * I[o + c] + M[s + 4 + r] * I[o + c + 1] + M[s + 8 + r] * I[o + c + 2] + M[s + 12 + r] * I[o + c + 3];
      palos(d.choca, this.lugar, t.caps); fis.opciones.viento = viento; fis.paso(H, t.caps, dt); t.tira.pone(fis.corre, hora); }
  }
}
