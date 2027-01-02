// La gente de las calles. El centro mide un kilometro y medio y nadie se ve a mas de 220 metros: alcanza con unos pocos (DE_CALLE) que viven alrededor del que juega.
// Unos caminan de esquina en esquina y otros estan parados en la vereda. El que queda lejos se guarda, y reaparece en otra calle donde uno no lo vea aparecer: detras de una pared, a la espalda o muy al fondo.
// Tres de los jinetes de la plaza hacen lo mismo cuando uno se aleja de ella, y vuelven a lo suyo cuando uno vuelve. Corre en el hilo de la fisica, que es el que los mueve.
import { ESPERA, FUMA, ESPALDA, HOMBRO, SENTADO, DUERME, BARRE, PIDE, REZA, SALUDA, LENTO, RAPIDO, MONA, HABLA, OYE, DURA_REZA, DURA_SALUDA, contraPared, enElPiso, sabe } from './haceres.js';
const RADIO = 212, LEJOS = 228, FONDO = 185, ATRAS = 120, CADA = 48, MIA = 5, MUCHOS = 140; // CADA: una persona cada tantos metros de calle. MIA: cuanta mas gente hay en la calle donde uno esta. MUCHOS: con el control "Gente" en este numero salen todos
const PLAZA = { x0: -81, x1: 78, z0: -150, z1: 117, x: 0, z: -35 }, IDA = 330, VUELTA = 270; // a cuantos metros de la plaza se vienen los jinetes, y a cuantos se vuelven
export const GUARDADO = 1e6; // donde esta el que no esta
const al = (a, b) => a + Math.random() * (b - a), entre = (v, a, b) => Math.max(a, Math.min(b, v)), enPlaza = (x, z) => x > PLAZA.x0 && x < PLAZA.x1 && z > PLAZA.z0 && z < PLAZA.z1;

// las calles de mundo/mapa/mapa.json que tienen casas a los costados. peso: 1 si esta toda edificada y cerca de la plaza; las de las orillas son mas tranquilas
export function tramosDe({ calles, caminos, casas }) {
  const L = [], C = new Map(), esquinas = new Map(calles.flatMap(c => c.p).map(p => [p.join(), p])), estan = new Set(calles.map(c => c.p.join('|'))), faltan = [];
  // la calle de las Torres, hoy Rivadavia, es el Camino Real y en el mapa figura como camino: se la parte en las esquinas que toca
  for (const { p } of caminos) { const Q = []; let s = 0; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, l = Math.hypot(dx, dz); for (const [x, z] of esquinas.values()) { const k = ((x - ax) * dx + (z - az) * dz) / l; if (k >= 0 && k < l && Math.abs((z - az) * dx - (x - ax) * dz) / l < 6) Q.push([s + k, x, z]); } s += l; }
    Q.sort((a, b) => a[0] - b[0]); for (let i = 1; i < Q.length; i++) { const [a, ...A] = Q[i - 1], [b, ...B] = Q[i]; if (b - a > 40 && b - a < 170 && !estan.has(A + '|' + B) && !estan.has(B + '|' + A)) faltan.push({ p: [A, B], t: 'calle' }); } }
  for (const { p } of casas) { const k = Math.floor(p[0] / 100) + ',' + Math.floor(p[1] / 100); C.has(k) ? C.get(k).push(p) : C.set(k, [p]); } // en cuadros de cien metros: mirar todas las casas por cada calle son 160 ms
  for (const { p: [[ax, az], [bx, bz]], t } of [...calles, ...faltan]) {
    if (t !== 'calle' || enPlaza(ax, az) && enPlaza(bx, bz)) continue; const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l; let n = 0;
    for (let i = Math.floor((Math.min(ax, bx) - 24) / 100); i <= Math.floor((Math.max(ax, bx) + 24) / 100); i++) for (let j = Math.floor((Math.min(az, bz) - 24) / 100); j <= Math.floor((Math.max(az, bz) + 24) / 100); j++) for (const [x, z] of C.get(i + ',' + j) || []) { const k = (x - ax) * ux + (z - az) * uz; if (k > 0 && k < l && Math.abs((z - az) * ux - (x - ax) * uz) < 24) n++; } if (n > 5) L.push([ax, az, bx, bz, Math.min(1, n / 12) * entre(1.25 - Math.hypot((ax + bx) / 2 - PLAZA.x, (az + bz) / 2 - PLAZA.z) / 1000, .4, 1)]); }
  return L;
}

// un punto cualquiera de una calle, a entre `desde` y `hasta` metros de x, z y a `lado` metros del medio
export function enUnaCalle(L, x, z, desde, hasta, lado = 2.6) {
  for (let k = 0; k < 90; k++) { const [ax, az, bx, bz] = L[Math.floor(Math.random() * L.length)], u = al(.1, .9), s = Math.random() < .5 ? lado : -lado, l = Math.hypot(bx - ax, bz - az), px = ax + (bx - ax) * u - (bz - az) / l * s, pz = az + (bz - az) * u + (bx - ax) / l * s, d = Math.hypot(px - x, pz - z); if (d > desde && d < hasta) return [px, pz]; } return null;
}

// G: los de la calle y los jinetes que se prestan. libre(x, z): ese lugar si se puede estar ahi, o el mas cercano, o null. ve(x, z): si se ve ese lugar. pone(g, alto) y saca(g): prenden y apagan a alguien. pared(x, z, dx, dz): a cuantos metros hay una pared para ese lado. pisa(x, z): la altura de lo que se pisa, vereda incluida
// RIN: los rincones de mundo/vida/rincones.bin. Sin ellos, los parados se ubican a ojo. momento(): que hora del dia es
export function ponCalles(L, G, { ve, pone, saca, pared, pisa, libre, RIN = null, momento = () => 1 }) {
  let monas = 2; const modoDe = (g, i) => { if (g.farol || !g.q) return 0; if (sabe(g.q, MONA) && !g.parado && monas-- > 0) return MONA; const u = i * .618 % 1; return u < .24 || g.carga ? LENTO : u < .44 ? RAPIDO : 0; }; // como camina cada uno, siempre igual. Los borrachos que andan son dos
  const nodos = new Map(), nodo = (x, z) => { const k = x + ',' + z; let n = nodos.get(k); if (!n) nodos.set(k, n = { x, z, t: [] }); return n; }, T = L.map(([ax, az, bx, bz, peso]) => { const t = { a: nodo(ax, az), b: nodo(bx, bz), l: Math.hypot(bx - ax, bz - az), peso, va: 0 }; t.a.t.push(t); t.b.t.push(t); return t; });
  const GENTE = G.filter(g => !g.jinete), MONTADOS = G.filter(g => g.jinete); let cerca = [], suma = 0, ux = 1e9, uz = 1e9, n = 0, corte = true;
  GENTE.forEach((g, i) => { g.orden = i; g.ox = al(1, 3.1) * (i & 1 ? 1 : -1); g.oz = al(1, 3.1) * (i & 2 ? 1 : -1); g.parado = i % 8 === 3 || i % 8 === 5 || i % 8 === 7; g.hace = 0; g.rincon = -1; g.turno = 0; g.cambia = 0; g.modo = modoDe(g, i); g.v = g.vs?.[g.modo] || g.v; }); for (const g of MONTADOS) { g.ox = al(-1, 1); g.oz = al(-1, 1); g.suyo = g.pts; g.orden = 0; g.puesto = false; } // ox, oz: por que lado de la calle va. Tres de cada ocho estan parados en la vereda
  // ---------- que hace el que no camina ----------
  // N: cuantos rincones hay. R: seis numeros de cada uno (x, z, hacia donde mira, que es, en que calle, cuanto sobresale el zocalo). DE: donde empiezan los de cada calle. PULPE: los de al lado de una pulperia
  const sirve = !!RIN && RIN[0] === L.length, N = sirve ? RIN[1] : 0, R = sirve ? RIN.subarray(2) : new Float32Array(0), DE = new Uint32Array(L.length + 1), OCUPA = new Uint8Array(N); let nP = 0; for (let k = 0; k < N; k++) { DE[R[k * 6 + 4] + 1]++; if (R[k * 6 + 3] === 1) nP++; } for (let t = 0; t < L.length; t++) DE[t + 1] += DE[t]; const PULPE = new Uint32Array(nP); for (let k = 0, j = 0; k < N; k++) if (R[k * 6 + 3] === 1) PULPE[j++] = k; if (RIN && !sirve) console.warn('rincones.bin es de otro mapa: npm run rincones');
  T.forEach((t, i) => { t.n = i; }); const HAY = new Uint8Array(16), cuenta = h => { let c = 0; for (const g of GENTE) if (g.puesto && g.hace === h) c++; return c; }, puede = (g, h) => sabe(g.q, h) && !(g.carga && (h === BARRE || contraPared(h))); // el que lleva un canasto en la cabeza no se recuesta
  // que puede hacer g en un rincon: que es ese lugar, y cuantos hay ya de cada cosa, para que no barran diez a la vez
  function papel(g, que) {
    const k = momento(), u = Math.random(); if (que === 1 && puede(g, DUERME) && cuenta(DUERME) < 3 && (k > 1 || u < .75)) return DUERME; if (que === 2 && puede(g, PIDE) && cuenta(PIDE) < 2) return PIDE;
    HAY.fill(0); let suma = 0; const pon = (h, p) => { if (puede(g, h)) suma += HAY[h] = p; }; pon(SENTADO, 7); pon(ESPALDA, 6); pon(HOMBRO, 5); pon(ESPERA, que === 1 ? 1 : 3); pon(FUMA, 3); if (k < 2 && cuenta(BARRE) < 4) pon(BARRE, k ? 4 : 9); if (cuenta(PIDE) < 2) pon(PIDE, 2);
    let r = u * suma; for (let h = 1; h < 16; h++) if (HAY[h] && (r -= HAY[h]) <= 0) return h; return ESPERA;
  }
  const suelta = g => { if (g.rincon >= 0) OCUPA[g.rincon] = 0; g.rincon = -1; };
  // le busca un rincon libre en la calle t, o al lado de una pulperia. Devuelve si lo encontro; queda en g
  function arrima(g, t, x, z) {
    const borracho = puede(g, DUERME) && nP && cuenta(DUERME) < 3 && Math.random() < .6, d0 = borracho ? nP : 0, al0 = Math.floor(Math.random() * nP); /* el borracho prueba primero todas las pulperias */ for (let v = 0; v < d0 + 12; v++) { const k = v < d0 ? PULPE[(al0 + v) % nP] : DE[t.n] + Math.floor(Math.random() * (DE[t.n + 1] - DE[t.n])); if (!(v < d0 || k < DE[t.n + 1]) || OCUPA[k]) continue;
      const o = k * 6, a = R[o], b = R[o + 1], s = Math.sin(R[o + 2]), c = Math.cos(R[o + 2]), d = Math.hypot(a - x, b - z); if (d > RADIO || d < (corte ? 4 : 40)) continue; const h = papel(g, R[o + 3]), q = contraPared(h) ? .32 + R[o + 5] * (enElPiso(h) ? 1 : .4) : h === BARRE ? 1.15 : al(.6, .85), px = a + s * q, pz = b + c * q;
      const w = pared(px + s * 1.8, pz + c * 1.8, -s, -c); if (!(Math.abs(w - 1.8 - q) < .16) || visto(px, pz, d)) continue; /* hay algo en el medio, o la pared no es la que era */ let solo = true; for (const e of GENTE) if (e.puesto && (e.x - px) ** 2 + (e.z - pz) ** 2 < 2.2) { solo = false; break; } if (!solo) continue;
      suelta(g); OCUPA[k] = 1; g.rincon = k; g.hace = h; const u = T[R[o + 4]]; rumbo(g, u.a, u.b); g.x = px; g.z = pz; g.g = contraPared(h) ? R[o + 2] : R[o + 2] + (h === BARRE ? al(-1.2, 1.2) : al(-.6, .6)); g.para = Infinity; g.ritmo = 1; g.puesto = true; pone(g, pisa(px, pz)); return true; } return false;
  }
  function alrededor(x, z) { // las calles que quedan cerca. va: cuanta gente le toca a cada una
    if ((x - ux) ** 2 + (z - uz) ** 2 < 100) return; ux = x; uz = z; suma = 0; cerca = T.filter(t => { const { a, b, l, peso } = t, k = entre(((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / l / l, 0, 1), d = Math.hypot(a.x + (b.x - a.x) * k - x, a.z + (b.z - a.z) * k - z), recta = Math.abs((z - a.z) * (b.x - a.x) - (x - a.x) * (b.z - a.z)) / l; if (d > RADIO) return false; t.va = l * peso * (recta < 9 ? MIA : 1); suma += t.va; return true; });
  }
  const rumbo = (g, a, b) => { g.de = a; g.nodo = b; g.pts = [[b.x + g.ox, b.z + g.oz]]; g.i = 0; g.viaja = 0; };
  // en la esquina: casi siempre sigue derecho, a veces dobla, y vuelve solo si no hay otra
  function sigue(g, tarde) { // tarde: no llega hace rato, algo lo frena. Pega la vuelta
    if (tarde) return rumbo(g, g.nodo, g.de); const { nodo: e, de } = g, O = e.t.map(t => { const o = t.a === e ? t.b : t.a, c = ((o.x - e.x) * (e.x - de.x) + (o.z - e.z) * (e.z - de.z)) / t.l / (Math.hypot(e.x - de.x, e.z - de.z) || 1); return [o, o === de ? .01 : (c > .8 ? 2.2 : 1) * t.peso]; }); let r = Math.random() * O.reduce((a, [, p]) => a + p, 0), q = de; for (const [o, p] of O) { q = o; if ((r -= p) <= 0) break; }
    rumbo(g, e, q);
  }
  const visto = (x, z, d) => !corte && d < FONDO && ve(x, z);
  // le busca lugar: elige una calle y de ahi, entre tres lugares que sirvan, el que tiene a los demas mas lejos. Tras un salto de vista no importa si se lo ve aparecer
  function acomoda(g, x, z) {
    let va = null, solo = 0, t = null; for (let k = 0, hay = 0; k < 12 && hay < 3 && suma; k++) { if (!va && k % 3 === 0) { let r = Math.random() * suma; for (t of cerca) if ((r -= t.va) <= 0) break; }
      if (g.parado && N && arrima(g, t, x, z)) return true;
      const u = al(.06, .94), [a, b] = Math.random() < .5 ? [t.a, t.b] : [t.b, t.a], sx = (b.x - a.x) / t.l, sz = (b.z - a.z) / t.l; let px = a.x + sx * t.l * u, pz = a.z + sz * t.l * u, gira = Math.atan2(sx, sz), alto; const d = Math.hypot(px - x, pz - z); if (d > RADIO || d < (corte ? 5 : 40)) continue;
      if (g.parado) { const w = pared(px, pz, -sz, sx); if (!(w > 3.5 && w < 8)) continue; const q = w - al(.7, .9); px -= sz * q; pz += sx * q; gira = Math.atan2(sz, -sx) + al(-.7, .7); } else { px += g.ox; pz += g.oz; } const s = libre(px, pz); if (!s) continue; [px, pz] = s; if (g.parado) alto = pisa(px, pz); if (visto(px, pz, d)) continue;
      let cual = 900; for (const o of GENTE) if (o.puesto) cual = Math.min(cual, (o.x - px) ** 2 + (o.z - pz) ** 2); if (cual < 4) continue; hay++; if (cual > solo) { solo = cual; va = [a, b, px, pz, gira, alto]; } }
    if (!va) return false; const [a, b, px, pz, gira, alto] = va; suelta(g); g.hace = g.parado ? ESPERA : 0; rumbo(g, a, b); g.x = px; g.z = pz; g.g = gira; g.para = g.parado ? Infinity : 0; g.ritmo = 1; g.puesto = true; pone(g, alto); return true;
  }
  // pone a g al lado de o, conversando
  function junto(g, o) { const s = o.parado ? 1 : 0, a = s ? Math.atan2(o.nodo.x - o.de.x, o.nodo.z - o.de.z) : al(0, 6.28), l = al(1, 1.3), [x, z] = libre(o.x + Math.sin(a) * l, o.z + Math.cos(a) * l) || [o.x + Math.sin(a) * l, o.z + Math.cos(a) * l]; if (Math.hypot(x - o.x, z - o.z) < .8) return false; /* lo mas cerca que se puede estar es encima del otro */ suelta(g); g.hace = s ? ESPERA : 0; g.x = x; g.z = z; rumbo(g, o.nodo, o.de); g.g = a + Math.PI; o.g = a; g.puesto = true; pone(g, s ? pisa(g.x, g.z) : undefined); charlan(o, g); g.para = o.para = s ? Infinity : al(8, 45); return true; }
  const guarda = g => { g.puesto = false; suelta(g); if (g.con) { g.con.para = Math.min(g.con.para, 1); g.con.con = null; } g.con = null; g.x = g.z = GUARDADO; saca(g); };
  // dos que se cruzan: a veces siguen, a veces se saludan y a veces se quedan a conversar un rato
  const mellizos = (a, b) => a.q === b.q && a.manto === b.manto; // dos con el mismo cuerpo y el mismo poncho no se paran a charlar: parecen un espejo
  function cruza(g) {
    for (const o of GENTE) { if (o === g || !o.puesto || o.para > 0 || n < o.libre || mellizos(g, o) || Math.cos(o.g - g.g) > -.3) continue; const d = (o.x - g.x) ** 2 + (o.z - g.z) ** 2; if (d > 3.6 || d < .5) continue; const r = Math.random(); if (r < .3) g.libre = o.libre = n + 600; else { charlan(g, o); if (r < .6) { g.saluda = o.saluda = true; g.para = o.para = DURA_SALUDA; } else g.para = o.para = al(14, 45); } return; }
  }
  function charlan(g, o) { g.con = o; o.con = g; g.libre = o.libre = n + 60 * 75; g.saluda = o.saluda = g.juntos = o.juntos = false; g.turno = 1; o.turno = 0; g.cambia = o.cambia = n + 60 * al(4, 9); }
  // de quien es la palabra. Se sortea cada cuatro a nueve segundos, o la da el que arma los dialogos: quien habla, por su numero en la lista, y cuantos segundos tarda
  const habla = (g, seg) => { const o = g.con; if (!o) return; g.turno = 1; o.turno = 0; g.cambia = o.cambia = n + 60 * seg; };
  // cada renglon de una charla escrita (src/dibujo/dichos.js) le da la palabra al que lo dice. Dos que estaban parados cada uno por su lado quedan charlando hasta que se termina (seg en 0). El que esta contra la pared no se despega
  const turno = (i, j, seg) => { let g = null, o = null; for (const q of GENTE) { if (q.n === i) g = q; else if (q.n === j) o = q; } if (!g?.puesto || !o?.puesto) return;
    if (!seg) { if (g.con === o && g.juntos) { g.con = o.con = null; g.juntos = o.juntos = false; } return; }
    if (g.con !== o) { if (g.con || o.con || !(g.para > 0 && o.para > 0) || contraPared(g.hace) || contraPared(o.hace)) return; charlan(g, o); g.juntos = o.juntos = true; }
    habla(g, seg + .6); g.para = Math.max(g.para, seg + 1.5); o.para = Math.max(o.para, seg + 1.5); };
  // lo que se ve que hace, para la columna `hace`. Lo primero es la oracion: al toque de la campana de la tarde se para todo el mundo (docs/referencias/vecinos.md)
  const haceAhora = g => n >= g.rezaDe && n < g.rezaA ? REZA : g.para > 0 ? g.con ? g.saluda ? SALUDA : g.turno ? HABLA : OYE : g.hace : g.modo;
  const oracion = (L, falta) => { for (const g of L) { if (g.jinete || g.boyero || enElPiso(g.hace)) continue; g.rezaDe = n + falta * 60 + Math.floor(Math.random() * 70); g.rezaA = g.rezaDe + DURA_REZA * 60; } };
  // de a uno por paso: a cada uno le toca una vez por segundo
  function paso(x, z, tope) {
    n++; alrededor(x, z); { const g = GENTE[n % GENTE.length]; if (g.con && g.turno && n > g.cambia) habla(g.con, al(4, 9)); } const pidio = Math.round(GENTE.length * Math.min(1, tope / MUCHOS)), van = Math.min(pidio, Math.round(suma / CADA)); // pidio: cuantos deja el control "Gente"; van: los que entran en estas calles
    if (corte) { for (const g of GENTE) if (g.puesto) guarda(g); let solo = null; for (const g of GENTE) if (g.orden < van && !g.casa) { if (solo?.parado === g.parado && !mellizos(solo, g) && !contraPared(g.hace) && junto(g, solo)) solo = null; else if (acomoda(g, x, z) && Math.random() < .3 && !contraPared(g.hace) && g.hace !== BARRE) solo = g; } } // varios ya estan conversando
    else { const g = GENTE[n % GENTE.length], d = Math.hypot(g.x - x, g.z - z); if (g.puesto) { if (d > LEJOS || g.orden >= pidio || (g.casa || g.orden >= van || d > ATRAS && Math.random() < .1) && !ve(g.x, g.z)) guarda(g); else if (!(g.para > 0) && !(n < g.libre)) cruza(g); } else if (!g.casa && g.orden < van) acomoda(g, x, z); } // los de atras se van pasando para adelante
    const g = corte ? null : MONTADOS[n % (MONTADOS.length * 20)], f = Math.hypot(x - PLAZA.x, z - PLAZA.z); for (const q of corte ? MONTADOS : g ? [g] : []) { const lejos = Math.hypot(q.x - x, q.z - z) > LEJOS;
      if (!lejos && !corte) continue; if (q.puesto && (corte || f < VUELTA)) { q.puesto = false; q.pts = q.suyo; q.i = 0; [q.x, q.z] = q.suyo.find(p => !ve(...p)) || q.suyo[0]; pone(q); } if (f > (q.puesto ? VUELTA : IDA)) acomoda(q, x, z); } corte = false;
  }
  return { paso, sigue, turno, haceAhora, oracion, reza: g => n >= g.rezaDe && n < g.rezaA, get n() { return n; }, rincones: () => N, corta() { corte = true; }, GENTE, MONTADOS, get cerca() { return cerca; }, get suma() { return suma; } };
}
