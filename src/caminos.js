// Por donde puede caminar la gente del centro: un mapa de cuadritos de 25 cm hecho con las mismas paredes contra las que choca el que juega.
// Cada pared se dibuja gorda (GROSOR): el que camina por un cuadrito libre nunca queda con el cuerpo adentro. Lo que no se puede alcanzar desde la calle (las casas, los patios cerrados) queda tapado entero.
// La gente camina derecho a donde va, como siempre; recien cuando hay algo en el medio se le busca una vuelta (A* sobre cuadros de medio metro, y despues se estira el hilo). Asi casi nunca se busca nada:
// un campo de direcciones por destino (flowfield) conviene con cientos que van al mismo lugar, y aca cada uno va a otra esquina.
//   const C = creaCaminos({ x0, x1, z0, z1 }); C.paredes(pos, ix); C.caja(...); C.disco(...); C.cierra([[x, z]...]);   C.tapa(x, z)   C.linea(ax, az, bx, bz)   C.cerca(x, z)   C.ruta(ax, az, bx, bz)
import { piso } from './terreno.js';

const P = .25, GROSOR = .42, CORTES = [.55, 1.25]; // a que alturas se miran las paredes, desde el piso: abajo de eso es un escalon, y arriba un alero
const LADO = 420, VENTANA = 24; // la busqueda: hasta 210 metros de lado, y cuanto se abre para los costados

export function creaCaminos({ x0, x1, z0, z1 }) {
  const nx = Math.ceil((x1 - x0) / P / 2) * 2, nz = Math.ceil((z1 - z0) / P / 2) * 2, B = new Uint32Array(Math.ceil(nx * nz / 32)), pon = (i, j) => { const k = i * nz + j; B[k >> 5] |= 1 << (k & 31); }, hay = (i, j) => { const k = i * nz + j; return B[k >> 5] >>> (k & 31) & 1; };
  const tapa = (x, z) => { const i = Math.floor((x - x0) / P), j = Math.floor((z - z0) / P); return i >= 0 && j >= 0 && i < nx && j < nz && hay(i, j) === 1; }; // afuera del mapa es campo: se pasa
  // una raya de r metros de gordo para cada lado: se recorre por su lado mas largo, y en cada paso solo se miran los cuadritos que estan cerca
  function raya(ax, az, bx, bz, r = GROSOR) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9, deX = Math.abs(dx) >= Math.abs(dz), [a, b, c, d, O, Q, NO, NQ] = deX ? [ax, az, bx, bz, x0, z0, nx, nz] : [az, ax, bz, bx, z0, x0, nz, nx], m = Math.abs(c - a) < 1e-6 ? 0 : (d - b) / (c - a), ancho = r * Math.sqrt(1 + m * m) + P;
    for (let i = Math.max(0, Math.floor((Math.min(a, c) - r - O) / P)), fin = Math.min(NO - 1, Math.floor((Math.max(a, c) + r - O) / P)); i <= fin; i++) { const p = O + (i + .5) * P, q = b + (Math.min(Math.max(p, Math.min(a, c)), Math.max(a, c)) - a) * m;
      for (let j = Math.max(0, Math.floor((q - ancho - Q) / P)), hasta = Math.min(NQ - 1, Math.floor((q + ancho - Q) / P)); j <= hasta; j++) { const s = Q + (j + .5) * P, X = deX ? p : s, Z = deX ? s : p, t = Math.min(1, Math.max(0, ((X - ax) * dx + (Z - az) * dz) / l2)); if ((ax + dx * t - X) ** 2 + (az + dz * t - Z) ** 2 <= r * r) deX ? pon(i, j) : pon(j, i); } }
  }
  // el piso cada cuatro metros: preguntarlo por cada triangulo es lo mas caro de todo
  const F = 4, fx = Math.ceil((x1 - x0) / F) + 1, alto = new Float32Array(fx * (Math.ceil((z1 - z0) / F) + 1)).fill(NaN), bajo = (x, z) => { const i = Math.round((x - x0) / F), j = Math.round((z - z0) / F), k = j * fx + i; return Number.isNaN(alto[k]) ? alto[k] = piso(x0 + i * F, z0 + j * F) : alto[k]; };
  function paredes(pos, ix) {
    const W = [0, 0, 0, 0], corta = (ax, ay, az, bx, by, bz, cx, cy, cz, v) => {
      const x = (ax + bx + cx) / 3, z = (az + bz + cz) / 3, h = bajo(x, z), y0 = Math.min(ay, by, cy), y1 = Math.max(ay, by, cy); if (y1 < h + CORTES[0] - v || y0 > h + CORTES[1] + v) return;
      if (v) { const px = (ax + bx) / 2, py = (ay + by) / 2, pz = (az + bz) / 2, qx = (bx + cx) / 2, qy = (by + cy) / 2, qz = (bz + cz) / 2, rx = (cx + ax) / 2, ry = (cy + ay) / 2, rz = (cz + az) / 2; v = largo(ax - bx, az - bz, bx - cx, bz - cz, cx - ax, cz - az) > 16 ? v : 0; // un muro largo va de a pedazos: cada uno mira el piso que tiene al pie
        corta(ax, ay, az, px, py, pz, rx, ry, rz, v); corta(px, py, pz, bx, by, bz, qx, qy, qz, v); corta(rx, ry, rz, qx, qy, qz, cx, cy, cz, v); corta(px, py, pz, qx, qy, qz, rx, ry, rz, v); return; }
      let toca = false; for (const s of CORTES) { const y = h + s; let k = 0; if (ay < y !== by < y) { const e = (y - ay) / (by - ay); W[k++] = ax + (bx - ax) * e; W[k++] = az + (bz - az) * e; } if (by < y !== cy < y) { const e = (y - by) / (cy - by); W[k++] = bx + (cx - bx) * e; W[k++] = bz + (cz - bz) * e; } if (cy < y !== ay < y) { const e = (y - cy) / (ay - cy); W[k++] = cx + (ax - cx) * e; W[k++] = cz + (az - cz) * e; } if (k === 4) { toca = true; raya(W[0], W[1], W[2], W[3]); } }
      if (!toca && y0 > h + CORTES[0] && y1 < h + CORTES[1]) { raya(ax, az, bx, bz); raya(bx, bz, cx, cz); raya(cx, cz, ax, az); } // la tabla de una mesa pasa justo entre los dos cortes
    }, largo = (a, b, c, d, e, f) => Math.max(a * a + b * b, c * c + d * d, e * e + f * f) ** .5;
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, x = (pos[a] + pos[b] + pos[c]) / 3, z = (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3; if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      corta(pos[a], pos[a + 1], pos[a + 2], pos[b], pos[b + 1], pos[b + 2], pos[c], pos[c + 1], pos[c + 2], largo(pos[a] - pos[b], pos[a + 2] - pos[b + 2], pos[b] - pos[c], pos[b + 2] - pos[c + 2], pos[c] - pos[a], pos[c + 2] - pos[a + 2]) > 8 ? 4 : 0); }
  }
  const disco = (x, z, r) => raya(x, z, x, z, r + GROSOR * .7), caja = (x, z, g, hx, hz) => { const c = Math.cos(g), s = Math.sin(g), flaco = Math.min(hx, hz), lx = hx - flaco, lz = hz - flaco; raya(x + c * lx + s * lz, z - s * lx + c * lz, x - c * lx - s * lz, z + s * lx - c * lz, flaco + GROSOR * .7); if (flaco > .3) { const E = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [x + c * hx * i + s * hz * j, z - s * hx * i + c * hz * j]); E.forEach((p, k) => raya(...p, ...E[(k + 1) % 4], GROSOR * .7)); } }; // una caja es una raya gorda, con las cuatro puntas

  // cuadros de medio metro: libres si lo estan sus cuatro cuadritos
  const mx = nx / 2, mz = nz / 2, M = P * 2, libre = (I, J) => I >= 0 && J >= 0 && I < mx && J < mz && !(hay(I * 2, J * 2) | hay(I * 2 + 1, J * 2) | hay(I * 2, J * 2 + 1) | hay(I * 2 + 1, J * 2 + 1)), cua = (x, z) => [Math.floor((x - x0) / M), Math.floor((z - z0) / M)], medio = (I, J) => [x0 + (I + .5) * M, z0 + (J + .5) * M];
  function cerca(x, z, max = 8) { const [I, J] = cua(x, z); let mejor = null, d = 1e9; for (let r = 0; r <= max / M && (!mejor || r * M < d + M); r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j += Math.abs(i) === r ? 1 : 2 * r || 1) if (libre(I + i, J + j)) { const p = medio(I + i, J + j), e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; mejor = p; } } return mejor; }
  // se inunda desde la calle, de a tiras; lo que queda seco no es lugar para nadie
  function cierra(semillas) {
    const V = new Uint8Array(mx * mz); let pila = new Int32Array(1 << 16), n = 0, moja = 0; const echa = (I, J) => { if (n + 2 > pila.length) { const o = pila; pila = new Int32Array(o.length * 2); pila.set(o); } pila[n++] = I; pila[n++] = J; };
    for (const [x, z] of semillas) { const p = cerca(x, z); if (p) echa(...cua(...p)); }
    while (n) { const J = pila[--n], I = pila[--n]; if (V[I * mz + J] || !libre(I, J)) continue; let a = J, b = J; while (a > 0 && !V[I * mz + a - 1] && libre(I, a - 1)) a--; while (b < mz - 1 && !V[I * mz + b + 1] && libre(I, b + 1)) b++; V.fill(1, I * mz + a, I * mz + b + 1); moja += b - a + 1;
      for (const K of [I - 1, I + 1]) { if (K < 0 || K >= mx) continue; for (let j = a, viene = false; j <= b; j++) { const si = !V[K * mz + j] && libre(K, j); if (si && !viene) echa(K, j); viene = si; } } }
    let seco = 0; for (let I = 0; I < mx; I++) for (let J = 0; J < mz; J++) if (!V[I * mz + J] && libre(I, J)) { seco++; pon(I * 2, J * 2); pon(I * 2 + 1, J * 2); pon(I * 2, J * 2 + 1); pon(I * 2 + 1, J * 2 + 1); } return { moja, seco };
  }
  const linea = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / (P * .6)); for (let k = 1; k <= n; k++) if (tapa(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false; return true; };

  // A* en una ventana alrededor de los dos puntos. Devuelve las esquinas por donde doblar, la ultima es el destino; o null si no hay paso
  const G = new Float32Array(LADO * LADO), DE = new Int32Array(LADO * LADO), SE = new Uint32Array(LADO * LADO), MK = new Int32Array(LADO * LADO * 2), MF = new Float32Array(LADO * LADO * 2); let vez = 0;
  function ruta(ax, az, bx, bz) {
    const p = tapa(ax, az) ? cerca(ax, az) : [ax, az], q = tapa(bx, bz) ? cerca(bx, bz) : [bx, bz]; if (!p || !q) return null; const A = cua(...libreCerca(p)), D = cua(...libreCerca(q)), I0 = Math.min(A[0], D[0]) - VENTANA / M, J0 = Math.min(A[1], D[1]) - VENTANA / M, w = Math.abs(A[0] - D[0]) + 2 * VENTANA / M + 1, h = Math.abs(A[1] - D[1]) + 2 * VENTANA / M + 1; if (w > LADO || h > LADO) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = l > 30 && cerca((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 20), R = m && ruta(...p, ...m), N = R && ruta(...m, ...q); return N ? [...R, ...N] : null; } // muy largo: se parte por la mitad
    const ti = D[0] - I0, tj = D[1] - J0, falta = (i, j) => { const a = Math.abs(i - ti), b = Math.abs(j - tj); return a > b ? a + .4142 * b : b + .4142 * a; }; let n = 0; vez++;
    const sube = (k, f) => { let c = n++; while (c > 0) { const s = (c - 1) >> 1; if (MF[s] <= f) break; MF[c] = MF[s]; MK[c] = MK[s]; c = s; } MF[c] = f; MK[c] = k; }, baja = () => { const k = MK[0], f = MF[--n], u = MK[n]; let c = 0; for (;;) { let s = 2 * c + 1; if (s >= n) break; if (s + 1 < n && MF[s + 1] < MF[s]) s++; if (MF[s] >= f) break; MF[c] = MF[s]; MK[c] = MK[s]; c = s; } MF[c] = f; MK[c] = u; return k; };
    const ini = (A[0] - I0) * h + A[1] - J0, fin = ti * h + tj; G[ini] = 0; DE[ini] = -1; SE[ini] = vez; sube(ini, falta(A[0] - I0, A[1] - J0)); let llega = ini === fin;
    while (n && !llega) { const f = MF[0], k = baja(), i = Math.floor(k / h), j = k % h, g = G[k]; if (f > g + falta(i, j) + .01) continue; if (k === fin) { llega = true; break; }
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const a = i + di, b = j + dj; if (!di && !dj || a < 0 || b < 0 || a >= w || b >= h || !libre(I0 + a, J0 + b) || di && dj && !(libre(I0 + i, J0 + b) && libre(I0 + a, J0 + j))) continue; const c = a * h + b, e = g + (di && dj ? 1.4142 : 1); if (SE[c] === vez && G[c] <= e || n >= MK.length - 1) continue; SE[c] = vez; G[c] = e; DE[c] = k; sube(c, e + falta(a, b)); } }
    if (!llega) return null; const C = []; for (let k = fin; k >= 0; k = DE[k]) C.push(medio(I0 + Math.floor(k / h), J0 + k % h)); C.reverse(); if (!tapa(...q)) C.push(q);
    const R = []; let [cx, cz] = p; for (let k = 0; k < C.length;) { let s = k; while (s + 1 < C.length && linea(cx, cz, ...C[s + 1])) s++; [cx, cz] = C[s]; R.push(C[s]); k = s + 1; } return R; // se estira el hilo: de cada esquina, derecho hasta lo ultimo que se ve
  }
  const libreCerca = ([x, z]) => libre(...cua(x, z)) ? [x, z] : cerca(x, z, 3) || [x, z];
  return { paredes, caja, disco, raya, cierra, tapa, linea, cerca, ruta, x0, x1, z0, z1, P, nx, nz, hay };
}
