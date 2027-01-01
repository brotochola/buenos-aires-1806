// Las boleadoras en el aire: tres bolas y el nudo que las une, cuatro puntos con peso y tres sogas que no se estiran. Corre en el hilo de fisica y lo usa punteria.js.
// Cada punto sigue de largo por inercia (Verlet) y las sogas lo traen de vuelta: de ahi sale solo que se abran en estrella y giren. Cuando una soga cruza algo finito y parado (las patas de un blanco, un poste), se enroscan:
// cada bola da vueltas alrededor con la soga cada vez mas corta, y por eso cada vez mas rapido, hasta que no queda soga.
// La columna `bolas`, que lee src/dibujo/boleadora.js: [0 como estan: 0 en la mano, 1 volando, 2 enroscadas, 3 en el piso | 1 en que blanco, -1 ninguno | 2 radio de lo enroscado | 3..5 su eje y su piso | 6 angulo del nudo | 7 para que lado
//   | 8..19 nudo y tres bolas: del mundo, o medidas desde el eje si estan enroscadas | 20..22 cuanto dio vuelta cada soga | 23 altura del nudo | 24 vueltas del revoleo | 25 su fuerza, de 0 a 1]
import { clamp } from './datos.js';
export const SOGAS = [.62, .90, .90], RB = .042; // metros. La primera es la manija, la que queda en la mano: mas chica y de soga mas corta
const G = 9.81, SUB = 4, PESO = [14, 4.6, 4.3, 4.3], FINO = .22, PI2 = Math.PI * 2, mod = (a, b) => ((a % b) + b) % b;
// cuanto se desvia al costado segun en que punto de la vuelta se suelta: nada al pasar por adelante, y lo mas a un cuarto de vuelta
export const desvio = (fase, tope) => -Math.sin(mod(fase + .5, 1) * PI2 - Math.PI) * tope;

export function ponBoleo({ RAPIER, H, tira, toca, avisa, suelo, col, recoge, enreda }) {
  const P = new Float64Array(12), Q = new Float64Array(12), B = { e: 0, i: 0, t: 0, quieto: 0, q: null, abajo: false, golpeo: 0, P, W: null, vueltas: 0 }, h = H / SUB, L = [0, ...SOGAS];
  // lo que se puede enroscar: un cilindro finito, parado y fijo
  const fino = c => { if (!c || c.vivo) return false; if (c.pata) return true; const s = c.shape; if (s.type !== RAPIER.ShapeType.Cylinder || s.radius > FINO || s.halfHeight < .3 || c.parent()?.isDynamic()) return false; const r = c.rotation(); return Math.hypot(r.x, r.z) < .15; };
  B.suelta = (i, d, v, yaw, dx, dy, dz) => { // v: { rapidez, giro (vueltas por segundo), alza }
    const c = Math.cos(yaw), s = Math.sin(yaw), x = d.x + dx * .45 + c * .1, y = d.y + .22 + dy * .45, z = d.z + dz * .45 - s * .1, w = v.giro * PI2; B.e = 1; B.i = i; B.t = 0; B.quieto = 0; B.q = null; B.W = null; B.abajo = d.abajo; B.golpeo = 0;
    const choca = tira(d, d.x, d.y, d.z, x - d.x, y - d.y, z - d.z, 1), ox = choca ? d.x : x, oy = choca ? d.y : y, oz = choca ? d.z : z;
    for (let k = 0; k < 4; k++) { // el plano en que giran va apenas inclinado: cae hacia adelante
      const a = k * PI2 / 3, r = k ? L[k] * (choca ? .1 : .55) : 0, f = Math.cos(a) * r, l = Math.sin(a) * r, px = -s * f + c * l, pz = -c * f - s * l, py = -.16 * f, vf = -Math.sin(a) * r * w * 1.6, vl = Math.cos(a) * r * w * 1.6, o = k * 3;
      P[o] = ox + px; P[o + 1] = oy + py; P[o + 2] = oz + pz; Q[o] = P[o] - (dx * v.rapidez - s * vf + c * vl) * h; Q[o + 1] = P[o + 1] - (dy * v.rapidez + v.alza - .16 * vf) * h; Q[o + 2] = P[o + 2] - (dz * v.rapidez - c * vf - s * vl) * h; }
  };
  B.vuelve = () => { B.e = 0; const q = B.q; B.q = null; if (q) q.atado = false; };
  const rapidez = o => Math.hypot(P[o] - Q[o], P[o + 1] - Q[o + 1], P[o + 2] - Q[o + 2]) / h;

  function enrosca(c, y) {
    const q = c.blanco || null; if (q) c = q.c; const t = c.translation(), r = c.shape.radius, ax = q ? q.px : t.x, az = q ? q.pz : t.z, piso = q ? q.y : t.y - c.shape.halfHeight, alto = c.shape.halfHeight * 2;
    let s = 0; for (let k = 1; k < 4; k++) { const o = k * 3, x = P[o] - P[0], z = P[o + 2] - P[2]; s += x * (P[o + 2] - Q[o + 2] - P[2] + Q[2]) - z * (P[o] - Q[o] - P[0] + Q[0]); } s = s < 0 ? -1 : 1;
    const hy = clamp(y - piso, .1, alto - .06), f0 = Math.atan2(P[2] - az, P[0] - ax), W = B.W = { ax, az, piso, r, s, hy, f0, t: 0, K: [], n: [P[0] - ax - Math.cos(f0) * r, P[1] - piso - hy, P[2] - az - Math.sin(f0) * r] };
    for (let k = 1; k < 4; k++) { const o = k * 3, th = Math.atan2(P[o + 2] - az, P[o] - ax); let f = L[k], ya = 0; for (let j = 0; j < 3; j++) { ya = mod(s * (th - f0) - Math.atan2(f, r), PI2); if (ya * r > L[k] * .6) ya = 0; f = Math.max(.2, L[k] - ya * r); } // ya: lo que la soga ya rodea al nacer
      const K = { ya, w: 0, f, u: clamp(rapidez(o), 6, 15), y0: P[o + 1] - piso, c: 0, e: null }; W.K.push(K); const [x, yy, z] = donde_(W, K, k); K.e = [P[o] - ax - x, P[o + 1] - piso - yy, P[o + 2] - az - z]; }
    B.e = 2; B.q = q; B.t = 0; B.vueltas++; if (q) q.atado = true; avisa({ t: 'enreda', i: q ? q.i : -1, h: [ax, piso + hy, az] }); enreda(q, s);
  }
  const R3 = [0, 0, 0]; function donde_(W, K, k) { const a = W.f0 + W.s * (K.ya + K.w), c = Math.cos(a), s = Math.sin(a), baja = K.c * (.05 + .10 * (1 - Math.min(1, K.f))); R3[0] = c * (W.r + RB * .5) - s * W.s * K.f; R3[1] = Math.max(RB, W.hy + (k - 2) * .035 + (K.y0 - W.hy) * Math.exp(-7 * W.t) - baja); R3[2] = s * (W.r + RB * .5) + c * W.s * K.f; return R3; }
  function aprieta() {
    const W = B.W; W.t += H; let falta = false; W.K.forEach((K, j) => { if (K.f > .09) { const dw = Math.min(1.1, K.u / Math.max(.12, K.f) * H); K.w += dw; K.f = Math.max(.085, K.f - W.r * dw - .004); K.u *= .985; if (K.f > .09) falta = true; } else K.c = Math.min(1, K.c + H * 4);
      const [x, y, z] = donde_(W, K, j + 1), e = Math.exp(-16 * W.t), o = 11 + j * 3; col[o] = x + K.e[0] * e; col[o + 1] = y + K.e[1] * e; col[o + 2] = z + K.e[2] * e; col[20 + j] = K.ya + K.w; }); const e = Math.exp(-16 * W.t); col[8] = Math.cos(W.f0) * W.r + W.n[0] * e; col[9] = W.hy + W.n[1] * e; col[10] = Math.sin(W.f0) * W.r + W.n[2] * e;
    col[1] = B.q ? B.q.i : -1; col[2] = W.r; col[3] = W.ax; col[4] = W.piso; col[5] = W.az; col[6] = W.f0; col[7] = W.s; col[23] = W.hy; if (!falta && !W.listo) { W.listo = true; avisa({ t: 'apreto', i: B.q ? B.q.i : -1, h: [W.ax, W.piso + W.hy, W.az] }); }
  }
  function choca(d, o) { // un punto contra el mundo, por el tramo que hizo. Devuelve true si se enrosco
    const dx = P[o] - Q[o], dy = P[o + 1] - Q[o + 1], dz = P[o + 2] - Q[o + 2], l = Math.hypot(dx, dy, dz); if (l < 1e-5) return false; const ux = dx / l, uy = dy / l, uz = dz / l, r = o ? RB : .01, q = tira(d, Q[o], Q[o + 1], Q[o + 2], ux, uy, uz, l + r); if (!q) return false;
    if (fino(q.c) && Math.hypot(P[0] - q.x, P[2] - q.z) < 1 && l / h > 4) { enrosca(q.c, q.y); return true; }
    const v = l / h, b = q.c?.blanco; if (b?.que === 'botella') { toca(q, ux, uy, uz, 60, 1, q.t); return false; }
    if (v > 3.5 && o && B.t - B.golpeo > .05) { B.golpeo = B.t; const g = toca(q, ux, uy, uz, v > 7 ? 30 : 0, v * .23, q.t); if (g) avisa({ t: 'bolazo', h: g, v }); }
    const e = q.nx * ux + q.ny * uy + q.nz * uz, blando = q.mat === 1 || q.mat === 4, reb = blando ? .12 : .32, roce = blando ? .55 : .75, t = Math.max(0, q.t - r); // rebota poco y pierde lo que iba de costado
    P[o] = Q[o] + ux * t + q.nx * .002; P[o + 1] = Q[o + 1] + uy * t + q.ny * .002; P[o + 2] = Q[o + 2] + uz * t + q.nz * .002; const vx = (ux - e * q.nx) * roce - e * q.nx * reb, vy = (uy - e * q.ny) * roce - e * q.ny * reb, vz = (uz - e * q.nz) * roce - e * q.nz * reb; Q[o] = P[o] - vx * l; Q[o + 1] = P[o + 1] - vy * l; Q[o + 2] = P[o + 2] - vz * l; return false;
  }
  B.paso = d => {
    col[0] = B.e; if (!B.e) return; B.t += H; if (B.e === 2) { aprieta(); return cerca(d); } if (B.e === 1) {
      for (let n = 0; n < SUB; n++) {
        for (let k = 0; k < 4; k++) { const o = k * 3; for (let e = 0; e < 3; e++) { const p = P[o + e], v = (p - Q[o + e]) * .9992; Q[o + e] = p; P[o + e] = p + v - (e === 1 ? G * h * h : 0); } }
        for (let it = 0; it < 7; it++) for (let k = 1; k < 4; k++) { const o = k * 3, x = P[o] - P[0], y = P[o + 1] - P[1], z = P[o + 2] - P[2], l = Math.hypot(x, y, z); if (l <= L[k]) continue; const f = (l - L[k]) / l / (PESO[0] + PESO[k]), a = f * PESO[0], b = f * PESO[k]; P[0] += x * a; P[1] += y * a; P[2] += z * a; P[o] -= x * b; P[o + 1] -= y * b; P[o + 2] -= z * b; }
        for (let k = 0; k < 4; k++) if (choca(d, k * 3)) { aprieta(); col[0] = 2; return; }
        if (rapidez(0) > 4) for (let k = 1; k < 4; k++) { const o = k * 3, x = P[o] - P[0], y = P[o + 1] - P[1], z = P[o + 2] - P[2], l = Math.hypot(x, y, z); if (l < .08) continue; const q = tira(d, P[0], P[1], P[2], x / l, y / l, z / l, l); if (q && fino(q.c)) { enrosca(q.c, q.y); aprieta(); col[0] = 2; return; } } // las sogas
      }
      let v = 0; for (let k = 0; k < 4; k++) v = Math.max(v, rapidez(k * 3)); B.quieto = v < .55 ? B.quieto + H : 0; if (B.quieto > .2 || B.t > 9) { B.e = 3; col[0] = 3; } if (!d.abajo && P[1] < suelo(P[0], P[2]) - 2) return recoge(B.i);
    }
    for (let k = 0; k < 12; k++) col[8 + k] = P[k]; col[1] = -1; cerca(d);
  };
  function cerca(d) { if (B.e === 1) return; /* en el aire no: si rebotan en una pared y vuelven, primero caen */ const x = B.e === 2 ? B.q ? B.q.px : B.W.ax : P[0], z = B.e === 2 ? B.q ? B.q.pz : B.W.az : P[2], y = B.e === 2 ? B.W.piso : P[1]; if (B.t > .7 && Math.hypot(x - d.x, z - d.z) < 1.6 && Math.abs(y - d.pie) < 2.3) recoge(B.i); }
  return B;
}
