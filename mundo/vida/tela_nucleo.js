// La fisica de la ropa: una red gruesa de nudos e hilos. No usa three.js ni sabe de personas: corre en el hilo de la fisica, y tambien en Node.
//   compila(red)       deja la receta en listas planas, que se pueden mandar a otro hilo. Una sola vez por prenda: sirve para todos los que la llevan
//   creaTela(red)      una tela puesta: paso(huesos, capsulas, dt) la mueve, y en corre queda cuanto se aparto cada nudo de donde lo llevarian los huesos
//   lleva, normales    lo mismo que hace falta para dibujarla: a donde llevan los huesos a cada nudo, y para donde mira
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
const BOLA = .12; // el cuerpo, visto desde cada nudo, es una bola de este radio
export function compila({ K, L, cerrada, huesos, reposo, hueso, peso, fijo, hilos: clasesDeHilos, cuerpo, ancla, cuelga, mirada = null, aire = null, techo = null }) {
  const N = K * L;
  const libres = Int32Array.from([...Array(N).keys()].filter(i => !fijo[i])), cosidos = Int32Array.from([...Array(N).keys()].filter(i => fijo[i])), aA = Int32Array.from(ancla, i => i * 3);
  // Los hilos, por clase; y en cada clase, primero los que tienen una punta cosida: a esos se los corrige de un solo lado
  const A = [], R2 = [], C2 = [], T2 = [], clases = []; for (const { corto, tope, vuelve, pares } of clasesDeHilos) { const con = [], sin = []; for (const [a, b] of pares) if (fijo[a] && fijo[b]) continue; else if (fijo[b]) con.push([b, a]); else (fijo[a] ? con : sin).push([a, b]); const desde = R2.length;
    for (const [a, b] of [...con, ...sin]) { const r = Math.hypot(reposo[a * 3] - reposo[b * 3], reposo[a * 3 + 1] - reposo[b * 3 + 1], reposo[a * 3 + 2] - reposo[b * 3 + 2]), t = typeof tope === 'function' ? tope(a, b, r) : r * tope; A.push(a * 3, b * 3); R2.push(r * r); C2.push((r * corto) ** 2); T2.push(t * t); } clases.push({ desde, medio: desde + con.length, hasta: R2.length, vuelve: vuelve * .5 }); }
  return { K, L, cerrada, huesos, reposo, hueso, peso, cuerpo, cuelga, mirada, aire, techo, libres, cosidos, aA, hilo: Int32Array.from(A), largo2: Float32Array.from(R2), corto2: Float32Array.from(C2), tope2: Float32Array.from(T2), clases };
}
export function creaTela(red, capsulas = 0, opciones = {}) { // red: la receta, compilada o no
  const { K, L, cuerpo, cuelga, mirada, aire, techo, libres, cosidos, aA, hilo, largo2, corto2, tope2, clases } = red = red.hilo ? red : compila(red);
  const N = K * L, F = () => new Float32Array(N * 3), p = F(), antes = F(), vel = F(), normal = F(), quiere0 = F(), quiere1 = F(), corre = F(), ve = F(), mira = mirada && F(), caps0 = new Float32Array(capsulas * 8), caps = new Float32Array(capsulas * 8), cerca = Array.from({ length: capsulas }, () => new Int32Array(N)), cuantos = new Int32Array(capsulas);
  const O = { peso: 9.8, sopla: 2.6, roce: .05, apoyo: .06, frena: .9, viento: [0, 0, 0], margen: .016, brazos: Infinity, /* las primeras capsulas son brazos: ver porAfuera */ ...opciones }; let nueva = true;

  // huesos: una matriz de 16 numeros por hueso, como las de three.js: lo que se movio desde la postura de reposo. ahora: las capsulas de este cuadro
  function paso(huesos, ahora, dt) {
    lleva(red, huesos, quiere1, mira); if (nueva) { nueva = false; p.set(quiere1); vel.fill(0); quiere0.set(quiere1); caps0.set(ahora); corre.fill(0); ve.set(p); normales(red, ve, normal); } vecinos(ahora);
    // Muchos pasitos cortos salen mejor y mas baratos que uno largo con muchas vueltas. Siempre de 1/360 de segundo, asi la tela cae igual en una pantalla de 60 que en una de 144
    const n = Math.max(1, Math.round(Math.min(dt, 1 / 24) * 360)), h = Math.min(dt, 1 / 24) / n;
    for (let s = 1; s <= n; s++) { mueve(h, s / n); for (const c of clases) tira(c); sujeta(); if (mira) apoya(s / n, 1 / n); choca(ahora, (s - 1) / n, s / n); velocidad(1 / h); }
    quiere0.set(quiere1); caps0.set(ahora); asienta(); normales(red, ve, normal);
  }
  // Lo que se dibuja no es la cuenta cruda. Un nudo apoyado en una mano puede dudar entre dos lugares y temblar unos milimetros: lo chico entra de a poco, y de 3 cm para arriba pasa entero. Se mide contra el cuerpo, asi al caminar la tela no se atrasa
  function asienta() { for (let i = 0; i < N * 3; i += 3) { const x = p[i] - quiere1[i] - corre[i], y = p[i + 1] - quiere1[i + 1] - corre[i + 1], z = p[i + 2] - quiere1[i + 2] - corre[i + 2], k = Math.min(1, Math.max(.3, Math.sqrt(x * x + y * y + z * z) / .03)); corre[i] += x * k; corre[i + 1] += y * k; corre[i + 2] += z * k; ve[i] = quiere1[i] + corre[i]; ve[i + 1] = quiere1[i + 1] + corre[i + 1]; ve[i + 2] = quiere1[i + 2] + corre[i + 2]; } }
  function mueve(h, a) {
    const [wx, wy, wz] = O.viento, freno = Math.exp(-O.frena * h), empuje = O.sopla * h, cae = O.peso * h;
    for (let q = 0; q < cosidos.length; q++) for (let i = cosidos[q] * 3, j = 0; j < 3; j++, i++) antes[i] = p[i] = quiere0[i] + (quiere1[i] - quiere0[i]) * a;
    for (let q = 0; q < libres.length; q++) { const n = libres[q], i = n * 3, c = cuerpo[n] * h, nx = normal[i], ny = normal[i + 1], nz = normal[i + 2]; let vx = vel[i], vy = vel[i + 1], vz = vel[i + 2];
      const s = ((wx - vx) * nx + (wy - vy) * ny + (wz - vz) * nz) * empuje; // el aire empuja de frente a la tela, no de canto
      vx = (vx + nx * s + (quiere0[i] + (quiere1[i] - quiere0[i]) * a - p[i]) * c) * freno; vy = (vy + ny * s + (quiere0[i + 1] + (quiere1[i + 1] - quiere0[i + 1]) * a - p[i + 1]) * c - cae) * freno; vz = (vz + nz * s + (quiere0[i + 2] + (quiere1[i + 2] - quiere0[i + 2]) * a - p[i + 2]) * c) * freno;
      antes[i] = p[i]; antes[i + 1] = p[i + 1]; antes[i + 2] = p[i + 2]; p[i] += vx * h; p[i + 1] += vy * h; p[i + 2] += vz * h; }
  }
  // Sin raiz cuadrada: para un hilo que esta cerca de su largo, (d - meta) / 2d es casi (d2 - meta2) / 2(d2 + meta2). Es donde se va la mayor parte del tiempo
  function tira({ desde, medio, hasta, vuelve }) {
    for (let i = desde; i < medio; i++) {
      const a = hilo[i * 2], b = hilo[i * 2 + 1], dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d2 = dx * dx + dy * dy + dz * dz;
      let m2 = largo2[i], k = 1; if (d2 > tope2[i]) m2 = tope2[i]; else if (d2 < corto2[i]) m2 = corto2[i]; else k = vuelve * 2; const f = (d2 - m2) / (d2 + m2) * k; p[b] -= dx * f; p[b + 1] -= dy * f; p[b + 2] -= dz * f;
    }
    for (let i = medio; i < hasta; i++) {
      const a = hilo[i * 2], b = hilo[i * 2 + 1], ax = p[a], ay = p[a + 1], az = p[a + 2], bx = p[b], by = p[b + 1], bz = p[b + 2], dx = bx - ax, dy = by - ay, dz = bz - az, d2 = dx * dx + dy * dy + dz * dz;
      let m2 = largo2[i], k = .5; if (d2 > tope2[i]) m2 = tope2[i]; else if (d2 < corto2[i]) m2 = corto2[i]; else k = vuelve; // pasado de largo o muy corto se corrige entero; en el medio, apenas
      const f = (d2 - m2) / (d2 + m2) * k, x = dx * f, y = dy * f, z = dz * f; p[a] = ax + x; p[a + 1] = ay + y; p[a + 2] = az + z; p[b] = bx - x; p[b + 1] = by - y; p[b + 2] = bz - z;
    }
  }
  // Con esto no se estira aunque se den pocas vueltas: ningun nudo se aleja de su ancla mas que la tela que hay entre los dos
  function sujeta() { for (let q = 0; q < libres.length; q++) { const n = libres[q], a = n * 3, b = aA[n], dx = p[a] - p[b], dy = p[a + 1] - p[b + 1], dz = p[a + 2] - p[b + 2], d2 = dx * dx + dy * dy + dz * dz, t = cuelga[n]; if (d2 > t * t) { const f = t / Math.sqrt(d2); p[a] = p[b] + dx * f; p[a + 1] = p[b + 1] + dy * f; p[a + 2] = p[b + 2] + dz * f; } } }
  // El cuerpo de abajo, sin preguntarle a la malla: cada nudo lleva su propia bola, apoyada donde termina el aire que tenia debajo en reposo
  function apoya(a, parte) {
    const r2 = BOLA * BOLA; for (let q = 0; q < libres.length; q++) { const n = libres[q], i = n * 3, nx = mira[i], ny = mira[i + 1], nz = mira[i + 2], b = aire[n] + BOLA, mx = quiere1[i] - quiere0[i], my = quiere1[i + 1] - quiere0[i + 1], mz = quiere1[i + 2] - quiere0[i + 2], ox = p[i] - quiere0[i] - mx * a, oy = p[i + 1] - quiere0[i + 1] - my * a, oz = p[i + 2] - quiere0[i + 2] - mz * a, sube = ox * nx + oy * ny + oz * nz - techo[n]; if (sube > 0) { p[i] -= nx * sube; p[i + 1] -= ny * sube; p[i + 2] -= nz * sube; continue; }
      const dx = ox + nx * b, dy = oy + ny * b, dz = oz + nz * b, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= r2) continue;
      const f = BOLA / (Math.sqrt(d2) + 1e-9) - 1; p[i] += dx * f; p[i + 1] += dy * f; p[i + 2] += dz * f; roza(i, dx, dy, dz, d2, mx * parte, my * parte, mz * parte, O.apoyo); }
  }
  // el roce: la tela acompaña en parte a lo que toca. m: cuanto se movio eso en este pasito
  function roza(i, dx, dy, dz, d2, mx, my, mz, cuanto) { const tx = p[i] - antes[i] - mx, ty = p[i + 1] - antes[i + 1] - my, tz = p[i + 2] - antes[i + 2] - mz, u = (tx * dx + ty * dy + tz * dz) / (d2 + 1e-9); p[i] -= (tx - dx * u) * cuanto; p[i + 1] -= (ty - dy * u) * cuanto; p[i + 2] -= (tz - dz * u) * cuanto; }
  // una vez por cuadro: que nudos estan cerca de cada capsula. Los demas no la van a tocar hasta el cuadro que viene
  function vecinos(ahora) {
    for (let c = 0; c < capsulas; c++) { const o = c * 8, ax = ahora[o], ay = ahora[o + 1], az = ahora[o + 2], ex = ahora[o + 3] - ax, ey = ahora[o + 4] - ay, ez = ahora[o + 5] - az, q = 1 / (ex * ex + ey * ey + ez * ez + 1e-9), corre = Math.max(Math.hypot(ax - caps0[o], ay - caps0[o + 1], az - caps0[o + 2]), Math.hypot(ahora[o + 3] - caps0[o + 3], ahora[o + 4] - caps0[o + 4], ahora[o + 5] - caps0[o + 5])), r = Math.max(ahora[o + 6], ahora[o + 7]) + O.margen + .05 + corre, lista = cerca[c]; let m = 0;
      for (let j = 0; j < libres.length; j++) { const i = libres[j] * 3, x = p[i] - ax, y = p[i + 1] - ay, z = p[i + 2] - az; let s = (x * ex + y * ey + z * ez) * q; s = s < 0 ? 0 : s > 1 ? 1 : s; const dx = x - ex * s, dy = y - ey * s, dz = z - ez * s; if (dx * dx + dy * dy + dz * dz < r * r) lista[m++] = i; } cuantos[c] = m; }
  }
  function choca(ahora, a0, a1) {
    for (let k = 0; k < capsulas; k++) { const c = k * 8, lista = cerca[k], m = cuantos[k]; if (!m) continue;
      const en = (j, a) => caps0[c + j] + (ahora[c + j] - caps0[c + j]) * a; for (let j = 0; j < 8; j++) caps[c + j] = en(j, a1);
      const ax = caps[c], ay = caps[c + 1], az = caps[c + 2], ex = caps[c + 3] - ax, ey = caps[c + 4] - ay, ez = caps[c + 5] - az, ra = caps[c + 6] + O.margen, dr = caps[c + 7] - caps[c + 6], q = 1 / (ex * ex + ey * ey + ez * ez + 1e-9);
      const mx = (ax - en(0, a0) + caps[c + 3] - en(3, a0)) * .5, my = (ay - en(1, a0) + caps[c + 4] - en(4, a0)) * .5, mz = (az - en(2, a0) + caps[c + 5] - en(5, a0)) * .5;
      for (let j = 0; j < m; j++) { const i = lista[j], x = p[i] - ax, y = p[i + 1] - ay, z = p[i + 2] - az; let s = (x * ex + y * ey + z * ez) * q; s = s < 0 ? 0 : s > 1 ? 1 : s; const dx = x - ex * s, dy = y - ey * s, dz = z - ez * s, d2 = dx * dx + dy * dy + dz * dz, r = ra + dr * s; if (d2 >= r * r) continue;
        if (mira && k < O.brazos && dx * mira[i] + dy * mira[i + 1] + dz * mira[i + 2] < 0) { porAfuera(i, ex, ey, ez, q, dx, dy, dz, d2 - r * r); continue; }
        const f = r / (Math.sqrt(d2) + 1e-9) - 1; p[i] += dx * f; p[i + 1] += dy * f; p[i + 2] += dz * f; roza(i, dx, dy, dz, d2, mx, my, mz, O.roce); }
    }
  }
  // Un brazo que se hamaca puede alcanzar a la tela por el lado de adentro. El camino mas corto para salir seria hacia el torso, y ahi quedaria enganchada: se la saca para el lado que mira. Con las piernas no: una punta que cuelga suelta puede haber quedado mirando para cualquier lado
  function porAfuera(i, ex, ey, ez, q, dx, dy, dz, falta) { let x = mira[i], y = mira[i + 1], z = mira[i + 2]; const e = (x * ex + y * ey + z * ez) * q; x -= ex * e; y -= ey * e; z -= ez * e; const a = x * x + y * y + z * z + 1e-6, b = dx * x + dy * y + dz * z, t = Math.min(.012, (Math.sqrt(b * b - a * falta) - b) / a); x *= t; y *= t; z *= t; p[i] += x; p[i + 1] += y; p[i + 2] += z; antes[i] += x; antes[i + 1] += y; antes[i + 2] += z; } // antes tambien: se la corre de lugar, sin darle impulso
  function velocidad(q) { for (let j = 0; j < libres.length; j++) { const n = libres[j] * 3; if (p[n + 1] < .012) p[n + 1] = .012; /* el piso */ const x = (p[n] - antes[n]) * q, y = (p[n + 1] - antes[n + 1]) * q, z = (p[n + 2] - antes[n + 2]) * q, k = Math.min(1, 7 / (Math.sqrt(x * x + y * y + z * z) + 1e-9)) * (x * vel[n] + y * vel[n + 1] + z * vel[n + 2] < 0 ? .3 : 1); /* si de un pasito al otro dio la vuelta, no se hamaca: vibra entre dos cosas que la empujan */ vel[n] = x * k; vel[n + 1] = y * k; vel[n + 2] = z * k; } }
  return { K, L, N, p, ve, corre, opciones: O, paso, reinicia() { nueva = true; } };
}

// A donde llevarian los huesos a cada nudo, si la tela fuera piel. m: una matriz de 16 numeros por hueso, lo que se movio desde el reposo. En quiere queda el lugar, y en mira (si hace falta) para donde mira
export function lleva({ K, L, reposo, hueso, peso, mirada }, m, quiere, mira) {
  const N = K * L;
  for (let i = 0; i < N; i++) { const x = reposo[i * 3], y = reposo[i * 3 + 1], z = reposo[i * 3 + 2]; let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0;
    for (let j = i * 4; j < i * 4 + 4; j++) { const w = peso[j]; if (w === 0) break; const q = hueso[j] * 16; a += w * (m[q] * x + m[q + 4] * y + m[q + 8] * z + m[q + 12]); b += w * (m[q + 1] * x + m[q + 5] * y + m[q + 9] * z + m[q + 13]); c += w * (m[q + 2] * x + m[q + 6] * y + m[q + 10] * z + m[q + 14]);
      if (mira) { const u = mirada[i * 3], v = mirada[i * 3 + 1], o = mirada[i * 3 + 2]; d += w * (m[q] * u + m[q + 4] * v + m[q + 8] * o); e += w * (m[q + 1] * u + m[q + 5] * v + m[q + 9] * o); f += w * (m[q + 2] * u + m[q + 6] * v + m[q + 10] * o); } }
    quiere[i * 3] = a; quiere[i * 3 + 1] = b; quiere[i * 3 + 2] = c; if (mira) { const g = 1 / (Math.sqrt(d * d + e * e + f * f) + 1e-9); mira[i * 3] = d * g; mira[i * 3 + 1] = e * g; mira[i * 3 + 2] = f * g; } }
}
// Para donde mira cada nudo. Y si se le da una tabla, lo que lee la placa: por nudo, el lugar, hacia donde mira y para donde da la vuelta (3 texeles)
export function normales({ K, L, cerrada }, ve, normal, tabla = null) {
  for (let l = 0; l < L; l++) for (let k = 0; k < K; k++) {
    const i = (l * K + k) * 3, e = (l * K + (k + 1 < K ? k + 1 : cerrada ? 0 : k)) * 3, o = (l * K + (k > 0 ? k - 1 : cerrada ? K - 1 : k)) * 3, s = l > 0 ? i - K * 3 : i, b = l + 1 < L ? i + K * 3 : i;
    const ux = ve[e] - ve[o], uy = ve[e + 1] - ve[o + 1], uz = ve[e + 2] - ve[o + 2], vx = ve[b] - ve[s], vy = ve[b + 1] - ve[s + 1], vz = ve[b + 2] - ve[s + 2];
    let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const q = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12); nx *= q; ny *= q; nz *= q; normal[i] = nx; normal[i + 1] = ny; normal[i + 2] = nz;
    if (!tabla) continue; const g = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) + 1e-12), t = i * 4; tabla[t] = ve[i]; tabla[t + 1] = ve[i + 1]; tabla[t + 2] = ve[i + 2]; tabla[t + 4] = nx; tabla[t + 5] = ny; tabla[t + 6] = nz; tabla[t + 8] = ux * g; tabla[t + 9] = uy * g; tabla[t + 10] = uz * g; }
}
