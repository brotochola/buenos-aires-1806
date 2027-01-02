// Las gallinas del juego: las de la plaza, las de los ranchos y las de las quintas. Cada gallinero es un grupo de la bandada (bandada.js), que dice donde esta cada una; aca se buscan los cuerpos, la gente de la que se escapan y las cosas que no atraviesan.
// Hay CUERPOS gallinas en total. Como los demas animales del campo, se mudan: al acercarse uno a una casa aparecen ahi, todavia demasiado lejos para verlas, y al irse quedan libres para otra.
//   const G = ponerGallinas({ F, esc, personas, alto, choca, estorbos })
//   G.plaza, G.campo = [[x, z, radio, cuantas], ...]    los gallineros. Los del campo los cambia habitantes.js cada vez que uno camina 14 metros
//   G.cuadro(dt, yo, ojo)                        yo: el que juega, o null si vuela. ojo: desde donde se mira
// Se prueban con pruebas/gallinas.mjs
import { bandada, PICOTEA, CAMINA, CORRE, ALETEA } from './bandada.js';
export const CUERPOS = 160, GRUPOS = 30; const GENTE = 64, TODOS = 2048, ENTRA = 122, SALE = 136; // ENTRA y SALE: a cuantos metros aparece un gallinero y a cuantos se va. Una gallina se dibuja hasta los 115
const CABE = 160, MEDIO = CABE / 8, ALTOS = MEDIO * 2 + 1, CUERPO = .15; // de cada gallinero se guarda que lugares estan ocupados, en cuadraditos de 25 cm y hasta 20 metros para cada lado, y la altura del piso cada metro. CUERPO: lo que ocupa una gallina
const CLIPS = ['quieto', 'picotea', 'paso', 'corre', 'aletea'];
export function ponerGallinas({ F, esc, personas, alto, choca, estorbos }) { // personas: listas de gente de vida.js. alto(x, z): el piso. choca(x, z): si hay una pared de la ciudad. estorbos(x, z, R, caja, tronco): lo demas que no se atraviesa
  const ocupado = new Uint8Array(GRUPOS * CABE * CABE), altos = new Float32Array(GRUPOS * ALTOS * ALTOS), ox = new Float32Array(GRUPOS), oz = new Float32Array(GRUPOS), sx = new Float32Array(GRUPOS), sz = new Float32Array(GRUPOS); // o: la esquina de la grilla. s: de que gallinero es
  const libre = (x, z, g) => { const a = (x - ox[g]) * 4, b = (z - oz[g]) * 4; return a >= 0 && b >= 0 && a < CABE && b < CABE && ocupado[(g * CABE + (b | 0)) * CABE + (a | 0)] === 0; };
  const B = bandada({ max: CUERPOS, maxGrupos: GRUPOS, maxGente: GENTE, libre }), { usado, lista } = B, G = { plaza: [], campo: [], otros: [], B, cuadro, libre, cuerpos: null, piden: 0 }; // otros: lo que no es ni persona ni animal y tambien asusta (las carretas que andan)
  const cuerpos = G.cuerpos = Array.from({ length: CUERPOS }, () => { const b = F.animal('gallina', 'quieto'); b.vida = null; b.guiada = true; b.fuera = true; esc.add(b.caja); return b; });

  // ---------- que lugares estan ocupados ----------
  let en = 0; // el grupo que se esta armando
  function caja(x, y, z, g, [hx, hy, hz, cx, cy, cz], e = 1) { if ((cy - hy) * e > .4 || (cy + hy) * e < .08) return; const s = Math.sin(g), c = Math.cos(g); x += (cx * c + cz * s) * e; z += (cz * c - cx * s) * e; const a = hx * e + CUERPO, b = hz * e + CUERPO, A = Math.abs(a * c) + Math.abs(b * s), C = Math.abs(a * s) + Math.abs(b * c); // por encima de una gallina o al ras del piso no molesta
    for (let j = Math.max(0, Math.floor((z - C - oz[en]) * 4)), J = Math.min(CABE - 1, (z + C - oz[en]) * 4); j <= J; j++) for (let i = Math.max(0, Math.floor((x - A - ox[en]) * 4)), I = Math.min(CABE - 1, (x + A - ox[en]) * 4); i <= I; i++) { const dx = ox[en] + (i + .5) / 4 - x, dz = oz[en] + (j + .5) / 4 - z; if (Math.abs(dx * c - dz * s) < a && Math.abs(dx * s + dz * c) < b) ocupado[(en * CABE + j) * CABE + i] = 1; } }
  const tronco = (x, y, z, r) => caja(x, y, z, 0, [r, 1, r, 0, 1, 0]);
  function mide(g, x, z) { en = g; sx[g] = x; sz[g] = z; ox[g] = x - MEDIO; oz[g] = z - MEDIO; altos.fill(NaN, g * ALTOS * ALTOS, (g + 1) * ALTOS * ALTOS); const k0 = g * CABE * CABE; for (let j = 0; j < CABE; j++) for (let i = 0; i < CABE; i++) ocupado[k0 + j * CABE + i] = choca(ox[g] + (i + .5) / 4, oz[g] + (j + .5) / 4) ? 1 : 0; estorbos(x, z, MEDIO * 1.5, caja, tronco); }
  // la altura del piso se pregunta una vez por metro, cuando alguna llega hasta ahi
  const Y = new Float32Array(1); function nudo(k, x, z) { if (altos[k] !== altos[k]) altos[k] = alto(x, z); } // NaN: todavia no se pregunto
  function piso(g, x, z) { const X = ox[g], Z = oz[g], a = x - X, b = z - Z, i = Math.min(ALTOS - 2, Math.floor(a)), j = Math.min(ALTOS - 2, Math.floor(b)), u = a - i, v = b - j, k = (g * ALTOS + j) * ALTOS + i, l = k + ALTOS; nudo(k, X + i, Z + j); nudo(k + 1, X + i + 1, Z + j); nudo(l, X + i, Z + j + 1); nudo(l + 1, X + i + 1, Z + j + 1); Y[0] = (altos[k] + (altos[k + 1] - altos[k]) * u) * (1 - v) + (altos[l] + (altos[l + 1] - altos[l]) * u) * v; } // queda en Y: un numero con coma que se devuelve pide memoria
  // el claro mas cercano: el lugar que dice el gallinero puede caer encima de un arbol o de un pozo
  const claro = [0, 0]; function busca(g, x, z, r) { let mejor = -1; for (let t = 0; t < 60; t++) { const d = .18 * t, X = x + Math.cos(t * 2.4) * d, Z = z + Math.sin(t * 2.4) * d; if (!libre(X, Z, g)) continue; let n = 0; for (let k = 0; k < 24; k++) { const l = r * (k + 1) / 24; if (libre(X + Math.cos(k * 2.4) * l, Z + Math.sin(k * 2.4) * l, g)) n++; } const p = n / 24 - d * .03; if (p > mejor) { mejor = p; claro[0] = X; claro[1] = Z; } } return mejor > .3; }

  // ---------- los que llegan y los que se van: uno por cuadro ----------
  function llega(s, g) { const [x, z, , n] = s; mide(g, x, z); if (!busca(g, x, z, .45 * Math.sqrt(n) + .5)) claro[0] = claro[1] = 1e6; B.grupo(claro[0], claro[1], n, g); for (let i = 0; i < CUERPOS; i++) if (B.de[i] === g) { const b = cuerpos[i]; F.empieza(b, 'quieto', Math.abs(x * .137 + z * .071 + i * .618) % 1); b.vida = null; b.fuera = false; ubica(b, i, g); } }
  function seVa(g) { for (let i = 0; i < CUERPOS; i++) if (B.de[i] === g) cuerpos[i].fuera = true; B.suelta(g); }
  function esta(x, z) { for (let g = 0; g < GRUPOS; g++) if (usado[g] && Math.abs(sx[g] - x) < .01 && Math.abs(sz[g] - z) < .01) return true; return false; }
  function reparte(ojo) {
    let lejos = -1, D = 0, hay = -1; for (let g = 0; g < GRUPOS; g++) { if (!usado[g]) { hay = g; continue; } const a = sx[g] - ojo.x, b = sz[g] - ojo.z, d = a * a + b * b; if (d > SALE * SALE) { seVa(g); return; } if (d > D) { D = d; lejos = g; } }
    let m = ENTRA * ENTRA, s = null; for (let k = 0; k < 2; k++) { const L = k ? G.campo : G.plaza; for (let i = 0; i < L.length; i++) { const q = L[i], a = q[0] - ojo.x, b = q[1] - ojo.z, d = a * a + b * b; if (d < m && !esta(q[0], q[1])) { m = d; s = q; } } }
    G.piden = s ? 1 : 0; if (!s) return; if (hay >= 0 && B.n + s[3] <= CUERPOS) llega(s, hay); else if (lejos >= 0 && D > m + 2000) seVa(lejos); } // si no alcanzan, las mas lejanas dejan el lugar

  // ---------- de quien se escapan: de las personas, y de cualquier animal mas grande que un gato ----------
  const ax = new Float32Array(TODOS), az = new Float32Array(TODOS), quieto = new Float32Array(TODOS); let n = 1, k = 0, tG = 0, lleva = 0; // de cada uno, donde estaba la vez pasada y hace cuanto que no se mueve
  function cerca(x, z) { for (let g = 0; g < GRUPOS; g++) if (usado[g]) { const a = x - B.cx[g], b = z - B.cz[g], r = B.ancho[g] + 8; if (a * a + b * b < r * r) return true; } return false; }
  function anota(x, z) { const i = k++; if (i >= TODOS) return; let vx = (x - ax[i]) / lleva, vz = (z - az[i]) / lleva; const v = vx * vx + vz * vz; ax[i] = x; az[i] = z; if (v > 200) vx = vz = quieto[i] = 0; /* se mudo de lugar */ else quieto[i] = v < .04 ? quieto[i] + lleva : Math.max(0, quieto[i] - lleva * 8); if (n >= GENTE || !cerca(x, z)) return; const o = n * 4, P = B.gente; P[o] = x; P[o + 1] = z; P[o + 2] = vx; P[o + 3] = vz; B.calma[n] = quieto[i]; n++; }
  function gente(dt, yo) { // el que juega, en todos los cuadros. Los demas, tantas veces por segundo como piensan las gallinas (gustos.piensan); en el medio se los supone siguiendo derecho
    const P = B.gente; if (yo) { const a = (yo.x - P[0]) / dt, b = (yo.z - P[1]) / dt, s = Math.min(1, dt * 10), salta = a * a + b * b > 400; P[2] = salta ? 0 : P[2] + (a - P[2]) * s; P[3] = salta ? 0 : P[3] + (b - P[3]) * s; P[0] = yo.x; P[1] = yo.z; } else { P[0] = P[1] = 1e6; P[2] = P[3] = 0; }
    for (let i = 1; i < n; i++) { P[i * 4] += P[i * 4 + 2] * dt; P[i * 4 + 1] += P[i * 4 + 3] * dt; }
    if ((tG += dt) * B.gustos.piensan < 1) return; lleva = tG; tG = 0; n = 1; k = 0;
    for (let l = 0; l < personas.length; l++) { const L = personas[l]; for (let i = 0; i < L.length; i++) { const s = L[i]; if (s.d < 160) anota(s.caja.position.x, s.caja.position.z); else k++; } } // d: lo pone vida.js. El que no esta tiene mil millones
    for (let i = 0; i < F.TODOS.length; i++) { const b = F.TODOS[i]; if (b.guiada || b.fuera || b.d > 160 || b.s.largo * b.talle < .6) { k++; continue; } const M = b.caja.matrixWorld.elements; anota(M[12], M[14]); }
    for (let i = 0; i < G.otros.length; i++) { const o = G.otros[i]; if (o.visible) anota(o.position.x, o.position.z); else k++; } B.cuantaGente = n; }

  // ---------- en cada cuadro ----------
  function ubica(b, i, g) { const o = b.caja, x = B.x[i], z = B.z[i]; piso(g, x, z); o.position.set(x, Y[0], z); o.rotation.y = B.rumbo[i]; }
  function cuadro(dt, yo, ojo) {
    if (!(dt > 0)) return; reparte(ojo); gente(dt, yo); if (!B.n) return; B.cuadro(dt);
    for (let k = 0; k < B.n; k++) { const i = lista[k], b = cuerpos[i], v = B.v[i], que = B.que[i], va = b.clip; if (v > 0) ubica(b, i, B.de[i]); // primero termina el cambio que esta haciendo, y corre recien cuando va a una velocidad de correr
      F.lleva(b, CLIPS[v < .03 ? que === PICOTEA ? PICOTEA : 0 : v > (va === 'corre' || va === 'aletea' ? .62 : .85) ? que === ALETEA ? ALETEA : CORRE : CAMINA], v); } }
  return G;
}
