// La mezcla: junta todas las grabaciones que suenan en dos canales. Aca no se fabrica ningun sonido: cada voz lee una grabacion del banco, mas fuerte o mas bajo, de un lado o del otro, y lo lejano pierde agudos.
// No sabe nada del navegador, asi que se prueba y se mide con node (pruebas/sonido.mjs). Despues del constructor no crea nada: ni objetos ni arrays.
import { MAXF, MAXT, O, F, T, S } from './columnas.js';
export const VOCES = 64, SIGUEN = 28, CADA = 4; // voces a la vez; cuantas se guardan para lo que suena sin parar; cada cuantas tandas de 128 muestras se vuelve a mirar quien se oye
const LIBRE = 0, SUENA = 1, SEVA = 2, HONDO = .0004;
export class Mezcla {
  // banco: Int16Array con todas las grabaciones, una atras de otra. tomas y sonidos: las tablas (columnas.js). hz: a cuanto esta grabado el banco. sale: a cuanto sale el audio
  constructor({ banco, tomas, sonidos, hz, sale }) {
    this.banco = banco; this.tomas = tomas; this.sonidos = sonidos; this.paso = hz / sale; this.sale = sale; this.hz = hz;
    const i32 = () => new Int32Array(VOCES), f32 = () => new Float32Array(VOCES);
    this.est = new Uint8Array(VOCES); this.fue = new Int16Array(VOCES).fill(-1); this.son = i32(); this.desde = i32(); this.largo = i32(); this.dos = new Uint8Array(VOCES); this.vuelta = new Uint8Array(VOCES);
    this.pos = new Float64Array(VOCES); this.vel = new Float64Array(VOCES); this.gi = f32(); this.gd = f32(); this.mi = f32(); this.md = f32(); this.ab = f32(); this.mab = f32(); this.zi = f32(); this.zd = f32(); this.x = f32(); this.y = f32(); this.z = f32(); this.vol = f32(); this.tapa = f32(); this.fijo = new Uint8Array(VOCES); this.en = f32(); // en: el ultimo EN que se leyo
    this.deQuien = new Int16Array(MAXF).fill(-1); this.oye = new Float32Array(MAXF); this.mejor = new Int16Array(SIGUEN); this.ultima = new Int16Array(sonidos.length / S.POR).fill(-1);
    this.visto = -1; this.tanda = 0; this.lim = 1; this.azar = new Int32Array([1806]); this.fuerza = 0; this.suenan = 0; this.ij = new Float32Array(2); this.corto = 1 - Math.exp(-128 / sale / .012); this.largoS = 1 - Math.exp(-128 / sale / .7); // cuanto tarda en llegar a su volumen: 12 ms, y 0,7 s las camas
  }
  tira() { this.azar[0] = Math.imul(this.azar[0], 48271); } // el numero queda en azar y cada uno lo lee de ahi: devolverlo con coma pedia memoria en cada golpe
  // cuanto se oye algo que esta a d metros
  llega(s, d) { const G = this.sonidos, k = s * S.POR, lejos = G[k + S.LEJOS]; if (d >= lejos) return 0; const c = G[k + S.CERCA], f = d / lejos; return (d <= c ? 1 : c / d) * (1 - f * f); }
  // a donde va una voz: volumen de cada oido y cuanto agudo le queda
  ubica(v, oido) {
    const G = this.sonidos, s = this.son[v], vol = this.vol[v] * G[s * S.POR + S.VOL]; if (this.fijo[v]) { const a = oido[O.TAPA]; this.mi[v] = this.md[v] = vol * (1 - .75 * a); this.mab[v] = (1 - .88 * a) * (1 - .9 * this.tapa[v]); return; }
    const dx = this.x[v] - oido[O.X], dy = this.y[v] - oido[O.Y], dz = this.z[v] - oido[O.Z], d = Math.sqrt(dx * dx + dy * dy + dz * dz), sn = Math.sin(oido[O.YAW]), cs = Math.cos(oido[O.YAW]), e = 1 / Math.max(d, .5);
    const lado = (dx * cs - dz * sn) * e, frente = -(dx * sn + dz * cs) * e, tapa = this.tapa[v], g = vol * this.llega(s, d) * (1 - .7 * tapa) * (frente < 0 ? 1 + .18 * frente : 1), p = lado * .82; // ni pegado a un oido se pierde del todo en el otro
    this.mi[v] = g * Math.sqrt((1 - p) * .5) * 1.4142; this.md[v] = g * Math.sqrt((1 + p) * .5) * 1.4142;
    const hz = 15000 / (1 + d / 45) * (1 - .9 * tapa) * (frente < 0 ? 1 + .35 * frente : 1); this.mab[v] = Math.min(1, 1 - Math.exp(-6.2832 * hz / this.sale)); // el aire se come los agudos, y la oreja tapa lo de atras
  }
  arranca(v, s, A, a, fuente) { // A y a: la columna y el renglon de donde salen los datos. Pasarlos de a uno, como numeros con coma, hacia pedir memoria en cada golpe
    const G = this.sonidos, k = s * S.POR, n = G[k + S.TOMAS]; const Z = this.azar; this.tira(); let t = ((Z[0] >>> 8) % n) | 0; if (n > 1 && t === this.ultima[s]) t = (t + 1) % n; this.ultima[s] = t; t += G[k + S.PRIMERA]; t *= T.POR; // nunca la misma toma dos veces seguidas
    const vuelta = G[k + S.VUELTA]; this.son[v] = s; this.desde[v] = this.tomas[t + T.DESDE]; this.largo[v] = this.tomas[t + T.LARGO]; this.dos[v] = this.tomas[t + T.CANALES] === 2 ? 1 : 0; this.vuelta[v] = vuelta; this.tira(); const en = A[a + F.EN]; this.en[v] = en; this.pos[v] = vuelta ? en >= 0 ? en * this.hz % this.largo[v] : (Z[0] >>> 8) / 16777216 * (this.largo[v] - 1) : 0; /* dos carretas no chirrian juntas */
    this.tira(); this.vel[v] = this.paso * A[a + F.TONO] * (1 + ((Z[0] >>> 8) / 8388608 - 1) * G[k + S.VARIA]); this.x[v] = A[a + F.X]; this.y[v] = A[a + F.Y]; this.z[v] = A[a + F.Z]; this.vol[v] = A[a + F.VOL]; this.tapa[v] = A[a + F.TAPA]; this.fijo[v] = A[a + F.FIJO]; this.fue[v] = fuente; this.zi[v] = this.zd[v] = 0; this.est[v] = SUENA; this.gi[v] = this.gd[v] = 0;
  }
  // una voz para un golpe: la primera libre, o la que menos se oye si es mas baja que la nueva
  lugar() { let m = -1, f = this.ij[0]; for (let v = SIGUEN; v < VOCES; v++) { if (this.est[v] === LIBRE) return v; const q = this.mi[v] + this.md[v]; if (q < f) { f = q; m = v; } } return m; }
  golpes(G, oido) {
    const n = G[0]; if (this.visto < 0 || n < this.visto) { this.visto = n; return; } let i = Math.max(this.visto, n - MAXT); this.visto = n;
    for (; i < n; i++) { const k = 1 + (i % MAXT) * F.POR, s = G[k + F.CUAL] - 1; if (s < 0 || !this.sonidos[s * S.POR + S.TOMAS]) continue; const dx = G[k + F.X] - oido[O.X], dy = G[k + F.Y] - oido[O.Y], dz = G[k + F.Z] - oido[O.Z], a = G[k + F.VOL] * this.sonidos[s * S.POR + S.VOL] * (G[k + F.FIJO] ? 1 : this.llega(s, Math.sqrt(dx * dx + dy * dy + dz * dz))); if (a < HONDO) continue; this.ij[0] = a * 2;
      const v = this.lugar(); if (v < 0) continue; this.arranca(v, s, G, k, -1); this.ubica(v, oido); this.gi[v] = this.mi[v]; this.gd[v] = this.md[v]; this.ab[v] = this.mab[v]; } // un golpe empieza de una: si entrara de a poco perderia el ataque
  }
  // de todo lo que suena sin parar, a cuales les toca una voz: las que mas se oyen. La que ya suena tiene ventaja, para que dos parecidas no se turnen
  reparte(Q, oido) {
    const oye = this.oye, mejor = this.mejor, deQuien = this.deQuien; let n = 0;
    for (let i = 0; i < MAXF; i++) {
      const k = i * F.POR, s = Q[k + F.CUAL] - 1, v = deQuien[i]; let a = 0; if (s >= 0 && this.sonidos[s * S.POR + S.TOMAS]) { if (Q[k + F.FIJO]) a = Q[k + F.VOL] > 0 ? 9 + Q[k + F.VOL] : 0; else { const dx = Q[k + F.X] - oido[O.X], dy = Q[k + F.Y] - oido[O.Y], dz = Q[k + F.Z] - oido[O.Z]; a = Q[k + F.VOL] * this.sonidos[s * S.POR + S.VOL] * this.llega(s, Math.sqrt(dx * dx + dy * dy + dz * dz)); } if (a < HONDO) a = 0; }
      if (v >= 0 && this.son[v] !== s) { this.est[v] = SEVA; this.fue[v] = -1; deQuien[i] = -1; } else if (v >= 0) a *= 1.25; oye[i] = a; if (!a) continue;
      let j = n < SIGUEN ? n++ : a > oye[mejor[n - 1]] ? n - 1 : -1; if (j < 0) continue; while (j > 0 && oye[mejor[j - 1]] < a) { mejor[j] = mejor[j - 1]; j--; } mejor[j] = i;
    }
    for (let v = 0; v < SIGUEN; v++) { const i = this.fue[v]; if (i < 0) continue; let esta = false; for (let j = 0; j < n; j++) if (mejor[j] === i) { esta = true; break; } if (!esta) { this.est[v] = SEVA; this.fue[v] = -1; deQuien[i] = -1; } }
    for (let j = 0; j < n; j++) { const i = mejor[j], k = i * F.POR; let v = deQuien[i]; if (v < 0) { for (let w = 0; w < SIGUEN; w++) if (this.est[w] === LIBRE) { v = w; break; } if (v < 0) continue; /* se esta yendo una: le toca en la proxima */ this.arranca(v, Q[k + F.CUAL] - 1, Q, k, i); this.ab[v] = .5; deQuien[i] = v; }
      this.x[v] = Q[k + F.X]; this.y[v] = Q[k + F.Y]; this.z[v] = Q[k + F.Z]; this.vol[v] = Q[k + F.VOL]; this.tapa[v] = Q[k + F.TAPA]; this.fijo[v] = Q[k + F.FIJO]; this.vel[v] = this.paso * Q[k + F.TONO]; const en = Q[k + F.EN]; if (en >= 0 && en !== this.en[v]) this.acompasa(v, i, en); }
  }
  // lo que se ve al compas: la grabacion sigue al reloj del juego. Si esta cerca lo alcanza apurandose o demorandose hasta un 1 %, que no se nota; si no, se corta y entra de nuevo donde va
  acompasa(v, i, en) { this.en[v] = en; const L = this.largo[v]; let e = (en * this.hz - this.pos[v]) % L; if (e > L / 2) e -= L; else if (e < -L / 2) e += L; e /= this.hz; if (e > .15 || e < -.15) { this.est[v] = SEVA; this.fue[v] = -1; this.deQuien[i] = -1; } else this.vel[v] *= 1 + (e > .02 ? .01 : e < -.02 ? -.01 : e * .5); }
  // una tanda: n muestras en I y D. Devuelve cuantas voces sonaron
  tandaDe(I, D, n, oido, Q, G) {
    I.fill(0); D.fill(0); this.golpes(G, oido); if (this.tanda++ % CADA === 0) { this.reparte(Q, oido); for (let v = 0; v < VOCES; v++) if (this.est[v] === SUENA) this.ubica(v, oido); }
    let c = 0; for (let v = 0; v < VOCES; v++) { const e = this.est[v]; if (e === LIBRE) continue; if (e === SEVA) { this.mi[v] = this.md[v] = 0; if (this.gi[v] + this.gd[v] < HONDO) { this.est[v] = LIBRE; continue; } } this.voz(v, I, D, n); c++; } this.suenan = c;
    // si entre todas se pasan, baja todo junto y vuelve de a poco: nunca satura
    let pico = 0; for (let i = 0; i < n; i++) { const a = Math.abs(I[i]), b = Math.abs(D[i]); if (a > pico) pico = a; if (b > pico) pico = b; } const vol = oido[O.VOL], quiere = pico * vol > .92 ? .92 / pico : vol, a = this.lim, b = quiere < a ? quiere : a + (quiere - a) * .02, p = (b - a) / n; if (quiere < a) { for (let i = 0; i < n; i++) { I[i] *= b; D[i] *= b; } } else for (let i = 0, g = a; i < n; i++) { I[i] *= g; D[i] *= g; g += p; } this.lim = b; this.fuerza = pico; return c;
  }
  voz(v, I, D, n) {
    const B = this.banco, L = this.largo[v], o = this.desde[v], vuelta = this.vuelta[v], vel = this.vel[v], r = this.fijo[v] || this.dos[v] ? this.largoS : this.corto; let p = this.pos[v], gi = this.gi[v], gd = this.gd[v], zi = this.zi[v], zd = this.zd[v], ab = this.ab[v];
    const fi = gi + (this.mi[v] - gi) * r, fd = gd + (this.md[v] - gd) * r, fa = ab + (this.mab[v] - ab) * r, pi = (fi - gi) / n, pd = (fd - gd) / n, pa = (fa - ab) / n, dos = this.dos[v], E = 1 / 32768; let fin = false;
    for (let i = 0; i < n; i++) { // curva por cuatro puntos entre muestra y muestra: con una recta los agudos suenan sucios
      let k = p | 0; const t = p - k; let a = k - 1, c = k + 1, d = k + 2; if (vuelta) { if (a < 0) a += L; if (c >= L) c -= L; if (d >= L) d -= L; } else { if (a < 0) a = 0; if (c >= L) c = L - 1; if (d >= L) d = L - 1; }
      let y0 = B[o + a], y1 = B[o + k], y2 = B[o + c], y3 = B[o + d], c1 = .5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - .5 * y3, c3 = .5 * (y3 - y0) + 1.5 * (y1 - y2); zi += ab * ((((c3 * t + c2) * t + c1) * t + y1) * E - zi);
      if (dos) { const q = o + L; y0 = B[q + a]; y1 = B[q + k]; y2 = B[q + c]; y3 = B[q + d]; c1 = .5 * (y2 - y0); c2 = y0 - 2.5 * y1 + 2 * y2 - .5 * y3; c3 = .5 * (y3 - y0) + 1.5 * (y1 - y2); zd += ab * ((((c3 * t + c2) * t + c1) * t + y1) * E - zd); D[i] += zd * gd; } else D[i] += zi * gd;
      I[i] += zi * gi; gi += pi; gd += pd; ab += pa; p += vel; if (p >= L) { if (vuelta) p -= L; else { fin = true; break; } }
    }
    this.pos[v] = p; this.gi[v] = fi; this.gd[v] = fd; this.ab[v] = fa; this.zi[v] = zi; this.zd[v] = zd; if (fin) this.est[v] = LIBRE;
  }
}
