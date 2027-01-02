// Una bandada de gallinas: andan juntas, picotean, y se escapan de la gente. Solo cuentas: no dibuja nada, y andando no crea ni un objeto.
// La usan el juego (gallinas.js) y la pagina prototipos/gallinas.html. Se prueba sin navegador con pruebas/bandada.mjs.
//   const B = bandada({ max: 100, libre: (x, z, g) => si ahi puede pisar una del grupo g })
//   const g = B.grupo(x, z, cuantas)      un grupo, con su lugar. Las gallinas se reparten alrededor. B.suelta(g): se va, y sus lugares quedan para otro
//   B.gente.set([x, z, vx, vz], i * 4); B.cuantaGente = n      quienes andan cerca y a que velocidad van, en metros por segundo
//   B.cuadro(dt)                          deja en B.x, B.z, B.rumbo, B.v y B.que donde esta cada una y que hace. Mira a +z con rumbo 0
//   for (let k = 0; k < B.n; k++) { const i = B.lista[k]; ... }      las que hay ahora. Con un solo grupo son las primeras, en orden
//
// Cada gallina junta lo que quiere (alejarse de la gente, no encimarse, ir para donde van las de al lado, no quedarse sola) y despues prueba 16 rumbos: se queda con el que mas se parece y no esta tapado.
// Asi no se traba contra un cerco: corre pegada a el, y si la arrinconan, sale por el costado. Eso se piensa cada tanto (gustos.piensan) y de a unas pocas por cuadro; en todos los cuadros solo dan el paso, sin encimarse ni pisar donde no se puede.
export const PARADA = 0, PICOTEA = 1, CAMINA = 2, CORRE = 3, ALETEA = 4;
// asusta: a cuantos metros de alguien empieza a irse, caminando. corre: a cuantos metros sale corriendo. juntas: cuanto tiran a estar con las demas, 1 es lo normal. piensan: cuantas veces por segundo decide cada una para donde va. Se puede cambiar andando: B.gustos.piensan
export const GUSTOS = { asusta: 3.4, corre: 1.6, juntas: 1, piensan: 3 };
const NADIE = 255, PASEO = .24, APURADA = .62, CORRIDA = 1.05, MAXIMA = 2.7, LUGAR = .36, VECINAS = 1.7, RUMBOS = 16, CX = new Float32Array(RUMBOS), CZ = new Float32Array(RUMBOS); // velocidades en metros por segundo. LUGAR: lo que ocupa una gallina. VECINAS: hasta donde mira a las demas
for (let i = 0; i < RUMBOS; i++) { CX[i] = Math.sin(i / RUMBOS * 2 * Math.PI); CZ[i] = Math.cos(i / RUMBOS * 2 * Math.PI); }

export function bandada({ max, libre, azar = Math.random, gustos = {}, maxGente = 16, maxGrupos = 16 }) { // maxGrupos: hasta 30
  const f = n => new Float32Array(n), x = f(max), z = f(max), rumbo = f(max), v = f(max), que = new Uint8Array(max), de = new Uint8Array(max); // de: a que grupo pertenece
  const quiere = f(max), dx = f(max), dz = f(max), susto = f(max), falta = f(max), piensa = f(max), corrida = f(max), aleteo = f(max), mx = f(max), mz = f(max), timida = f(max), tuerce = f(max); // quiere: a que velocidad. dx, dz: para donde. susto: 0 tranquila, 1 corre, mas es peor. mx, mz: adonde va cuando pasea. timida: a una la asustan de mas lejos que a otra. tuerce: cuanto se desvia al escaparse, asi no salen todas como rayos de una rueda
  const gx = f(maxGrupos), gz = f(maxGrupos), px = f(maxGrupos), pz = f(maxGrupos), cx = f(maxGrupos), cz = f(maxGrupos), gr = f(maxGrupos), gf = f(maxGrupos), ancho = f(maxGrupos); // g: su lugar. p: donde estan comiendo ahora. c: el medio del grupo. gr: cuanto ocupa. ancho: a cuanto del medio esta la mas lejana
  const lista = new Uint16Array(max), gi = new Uint16Array(maxGrupos), gn = new Uint16Array(maxGrupos), usado = new Uint8Array(maxGrupos), junto = new Int32Array(maxGrupos); // lista: las que hay, grupo por grupo; las de g van de gi[g] a gi[g] + gn[g]. junto: un bit por cada grupo que esta al lado. Asi cada una mira a las de su patio y no a todas las del barrio
  const gente = f(maxGente * 4), calma = f(maxGente), hasta = f(maxGente * 2), nota = f(RUMBOS), ritmo = f(1), G = { ...GUSTOS, ...gustos }, al = (a, b) => a + azar() * (b - a); // calma: cuantos segundos lleva quieto cada uno. Al que no se mueve se le van animando. hasta: a cuantos metros de cada uno se asustan, y a cuantos corren, si no se mueve. ritmo: cada cuantos segundos piensa una
  const B = { x, z, rumbo, v, que, de, susto, gente, calma, hasta, lista, usado, cx, cz, ancho, cuantaGente: 0, n: 0, gustos: G, grupo, suelta, cuadro, vacia }; vacia();

  function vacia() { de.fill(NADIE); usado.fill(0); ordena(); }
  function ordena() { let n = 0; for (let g = 0; g < maxGrupos; g++) { gi[g] = n; if (usado[g]) for (let i = 0; i < max; i++) if (de[i] === g) lista[n++] = i; gn[g] = n - gi[g]; } B.n = n; }
  function suelta(g) { for (let i = 0; i < max; i++) if (de[i] === g) de[i] = NADIE; usado[g] = 0; ordena(); }
  function grupo(a, b, cuantas, g = usado.indexOf(0)) { const r = .45 * Math.sqrt(cuantas) + .5; usado[g] = 1; gx[g] = px[g] = cx[g] = a; gz[g] = pz[g] = cz[g] = b; gr[g] = r; gf[g] = al(8, 25);
    for (let k = 0, i = 0; k < cuantas; k++) { while (i < max && de[i] !== NADIE) i++; if (i === max) break; let X = a, Z = b, va = false; for (let t = 0; t < 60 && !va; t++) { const s = al(0, 6.283), l = r * (1 + t * .03) * Math.sqrt(azar()); X = Math.fround(a + Math.sin(s) * l); Z = Math.fround(b + Math.cos(s) * l); va = libre(X, Z, g) && lugar(X, Z) && llega(a, b, X, Z, g); } if (!va) continue; // donde no entra, no va
      x[i] = X; z[i] = Z; rumbo[i] = al(-3.14, 3.14); v[i] = quiere[i] = susto[i] = corrida[i] = aleteo[i] = 0; que[i] = azar() < .7 ? PICOTEA : PARADA; falta[i] = al(0, 9); piensa[i] = al(0, 1 / G.piensan); timida[i] = al(.75, 1.25); tuerce[i] = 0; dx[i] = Math.sin(rumbo[i]); dz[i] = Math.cos(rumbo[i]); de[i] = g; } ordena(); return g; }
  function lugar(a, b) { for (let j = 0; j < max; j++) if (de[j] !== NADIE && (x[j] - a) ** 2 + (z[j] - b) ** 2 < LUGAR * LUGAR) return false; return true; }
  function llega(a, b, c, d, g) { const n = Math.ceil(Math.sqrt((c - a) * (c - a) + (d - b) * (d - b)) * 5); for (let k = 1; k < n; k++) if (!libre(a + (c - a) * k / n, b + (d - b) * k / n, g)) return false; return true; } // si se va derecho, sin una pared en el medio
  // cuanto lugar hay ahi: a cuanto queda la mas cercana, o la persona
  function hueco(a, b, i) { let m = 1; for (let s = junto[de[i]]; s; s &= s - 1) { const h = 31 - Math.clz32(s & -s); for (let k = gi[h], fin = k + gn[h]; k < fin; k++) { const j = lista[k]; if (j !== i) m = Math.min(m, (x[j] - a) ** 2 + (z[j] - b) ** 2); } } return m * solo(a, b); }
  function solo(a, b) { let m = 1; for (let p = 0; p < B.cuantaGente; p++) { const d = ((gente[p * 4] - a) ** 2 + (gente[p * 4 + 1] - b) ** 2) / (G.asusta * G.asusta); if (d < m) m = d; } return m; } // 1 si no hay nadie cerca; 0 si esta justo ahi

  // ---------- que va a hacer ----------
  function decide(i) {
    const X = x[i], Z = z[i], g = de[i]; let hx = 0, hz = 0, s = 0, encima = 0;
    for (let p = 0; p < B.cuantaGente; p++) { const o = p * 4, vx = gente[o + 2], vz = gente[o + 3], rx = X - gente[o] - vx * .25, rz = Z - gente[o + 1] - vz * .25, d = Math.sqrt(rx * rx + rz * rz) || .01; if (d > 12) continue;
      const viene = Math.max(0, (vx * rx + vz * rz) / d), T = timida[i], R = (hasta[p * 2] * (susto[i] > 0 ? 1.35 : 1) + viene * .42) * T, C = Math.min(R * .8, (hasta[p * 2 + 1] + viene * .3) * (.5 + .5 * T)); if (d > R) continue; // al que viene rapido se le escapan de mas lejos, y la que ya se iba no frena justo en la raya: sigue un poco
      const k = d < C ? 1 + (C - d) / C : (R - d) / (R - C), w = (k * k + .05) / d; hx += rx * w; hz += rz * w; const ux = cx[g] - gente[o], uz = cz[g] - gente[o + 1], u = Math.sqrt(ux * ux + uz * uz); if (u > .3) { const q = .75 * d * w * Math.min(1, u / 2) / u; hx += ux * q; hz += uz * q; } if (k > s) { s = k; encima = viene; } }
    // las de al lado: separarse, ir para el mismo lado, no quedarse sola, y contagiarse el susto
    let sx = 0, sz = 0, ax = 0, az = 0, jx = 0, jz = 0, n = 0, contagio = 0; for (let m = junto[g]; m; m &= m - 1) for (let h = 31 - Math.clz32(m & -m), k = gi[h], fin = k + gn[h]; k < fin; k++) { const j = lista[k]; if (j === i) continue; const rx = X - x[j], rz = Z - z[j], d2 = rx * rx + rz * rz; if (d2 > VECINAS * VECINAS) continue; const d = Math.sqrt(d2) || .01, lejos = susto[i] > .1 ? .55 : .48; n++; jx -= rx; jz -= rz;
      if (d < lejos) { const w = (1 - d / lejos) / d; sx += rx * w; sz += rz * w; } if (que[j] >= CAMINA) { ax += Math.sin(rumbo[j]) * v[j]; az += Math.cos(rumbo[j]) * v[j]; } if (d < 1.2 && susto[j] > 1 && susto[j] * .5 > contagio) contagio = susto[j] * .5; }
    if (n) { jx /= n; jz /= n; } const la = Math.sqrt(ax * ax + az * az); if (la > .01) { ax /= la; az /= la; }
    if (contagio > s) s = s > 0 ? contagio : Math.min(.4, contagio); /* la que no vio a nadie pero ve correr a la de al lado, se va caminando para el mismo lado */ susto[i] = s > susto[i] ? s : Math.max(s, susto[i] - .7 * ritmo[0]); const J = G.juntas; let wx, wz;
    if (susto[i] > .03) { // se escapa
      const h = Math.sqrt(hx * hx + hz * hz); if (h > .001) { hx /= h; hz /= h; } else if (la > .01) { hx = ax; hz = az; } else { hx = dx[i]; hz = dz[i]; } if (azar() < .6 * ritmo[0]) tuerce[i] = al(-.5, .5); const gs = tuerce[i], gc = 1 - gs * gs / 2, h0 = hx; hx = h0 * gc + hz * gs; hz = hz * gc - h0 * gs;
      if (s >= 1) { if (corrida[i] <= 0) corrida[i] = al(.5, 1.1); if (s > 1.5 || encima > 3.2) aleteo[i] = Math.max(aleteo[i], al(.5, 1)); } // muy cerca: corre un poco, y si la tienen encima, aleteando
      const corre = corrida[i] > 0; que[i] = corre ? aleteo[i] > 0 ? ALETEA : CORRE : CAMINA; quiere[i] = corre ? CORRIDA + (MAXIMA - CORRIDA) * Math.min(1, Math.max(0, susto[i] - 1) + encima * .14) : PASEO + (APURADA - PASEO) * Math.min(1, susto[i]); falta[i] = -99;
      const k = 1 + susto[i]; wx = hx * k + sx * 1.1 + (ax * .45 + jx * .22) * J; wz = hz * k + sz * 1.1 + (az * .45 + jz * .22) * J;
    } else { // tranquila: unos pasos, picotea, mira
      corrida[i] = aleteo[i] = 0; const ex = cx[g] - X, ez = cz[g] - Z, sola = Math.sqrt(ex * ex + ez * ez) > gr[g] * (1.9 - .5 * Math.min(1.4, J)) + .4;
      if (falta[i] < -50) { que[i] = PARADA; falta[i] = al(1, 3.5); } // recien paso el susto: se queda mirando
      else if (que[i] >= CAMINA && falta[i] <= 0) { que[i] = azar() < .7 ? PICOTEA : PARADA; falta[i] = que[i] === PICOTEA ? al(4, 14) : al(1.5, 4); }
      else if (falta[i] <= 0 || sola && que[i] < CAMINA && falta[i] > 2.5) { // elige adonde ir: cerca, y para el lado donde esta comiendo el grupo
        let mejor = 0; for (let t = 0; t < 4; t++) { const a = al(0, 6.283), l = gr[g] * Math.sqrt(azar()); let tx = (sola ? cx[g] : px[g]) + Math.sin(a) * l - X, tz = (sola ? cz[g] : pz[g]) + Math.cos(a) * l - Z; const d = Math.sqrt(tx * tx + tz * tz) || 1, tramo = Math.min(d, sola ? al(2, 4) : al(.5, 2.2)); tx = X + tx / d * tramo; tz = Z + tz / d * tramo; if (!libre(tx, tz, g)) continue;
          const hay = hueco(tx, tz, i) * (llega(X, Z, tx, tz, g) ? 1 : .02); if (hay > mejor) { mejor = hay; mx[i] = tx; mz[i] = tz; que[i] = CAMINA; quiere[i] = sola ? .42 : al(.2, .32); falta[i] = 1.5 + 1.6 * tramo / quiere[i]; } } // de cuatro lugares, el que tiene mas sitio libre
        if (!mejor) falta[i] = .4; }
      if (que[i] < CAMINA) { if (sx * sx + sz * sz > .16 && v[i] < .02) { que[i] = CAMINA; quiere[i] = .24; falta[i] = al(.7, 1.3); mx[i] = X + sx * 2; mz[i] = Z + sz * 2; } else { quiere[i] = 0; return; } } // si se le arriman mucho, se corre
      const tx = mx[i] - X, tz = mz[i] - Z, d = Math.sqrt(tx * tx + tz * tz); if (d < .1 + quiere[i] * ritmo[0] * .5) { falta[i] = 0; return; } /* llego, o esta mas cerca de lo que camina hasta que vuelva a pensar */ wx = tx / d + sx * .8 + ax * .25 * J; wz = tz / d + sz * .8 + az * .25 * J; }
    dx[i] = wx; dz[i] = wz; elige(i); // van por los arrays: un numero con coma que pasa de una funcion a otra pide memoria
  }
  // de 16 rumbos, el que mas se parece a lo que quiere y no esta tapado. Un poco prefiere seguir para donde ya iba: si no, entre dos parecidos duda y tiembla
  function elige(i) { let wx = dx[i], wz = dz[i]; const g = de[i], X = x[i], Z = z[i], l = Math.sqrt(wx * wx + wz * wz) || 1, hx = Math.sin(rumbo[i]), hz = Math.cos(rumbo[i]), corre = que[i] >= CORRE; wx /= l; wz /= l; let m = 0;
    for (let k = 0; k < RUMBOS; k++) { const a = CX[k], b = CZ[k]; let q = a * wx + b * wz + .3 * (a * hx + b * hz) * Math.min(1, v[i] * 2); if (!libre(X + a * .22, Z + b * .22, g)) q -= 9; else if (!libre(X + a * .6, Z + b * .6, g)) q -= 1.5; else if (corre && !libre(X + a * 1.3, Z + b * 1.3, g)) q -= .6; nota[k] = q; if (q > nota[m]) m = k; }
    if (nota[m] < -5) { quiere[i] = 0; dx[i] = hx; dz[i] = hz; return; } const p = nota[(m + RUMBOS - 1) % RUMBOS], s = nota[(m + 1) % RUMBOS], c = p - 2 * nota[m] + s, u = p < -5 || s < -5 || c > -1e-4 ? 0 : Math.max(-.5, Math.min(.5, .5 * (p - s) / c)), t = (m + u) / RUMBOS * 2 * Math.PI; dx[i] = Math.sin(t); dz[i] = Math.cos(t); }

  // ---------- moverse ----------
  function anda(i, dt) {
    const corre = que[i] >= CORRE, q = quiere[i], sube = corre ? 9 : 2.6, baja = corre ? 6 : 3; v[i] = q > v[i] ? Math.min(q, v[i] + sube * dt) : Math.max(q, v[i] - baja * dt); if (v[i] < .001 && q === 0) return;
    let g = Math.atan2(dx[i], dz[i]) - rumbo[i]; if (g > Math.PI) g -= 2 * Math.PI; else if (g < -Math.PI) g += 2 * Math.PI; const gira = (corre ? 10 : 2.2 + 4 * susto[i]) * dt; rumbo[i] += Math.max(-gira, Math.min(gira, g)); if (rumbo[i] > Math.PI) rumbo[i] -= 2 * Math.PI; else if (rumbo[i] < -Math.PI) rumbo[i] += 2 * Math.PI;
    const paso = v[i] * dt * Math.max(0, Math.cos(g)); let X = x[i] + Math.sin(rumbo[i]) * paso, Z = z[i] + Math.cos(rumbo[i]) * paso;
    for (let m = junto[de[i]]; m; m &= m - 1) for (let h = 31 - Math.clz32(m & -m), k = gi[h], fin = k + gn[h]; k < fin; k++) { const j = lista[k], rx = X - x[j], rz = Z - z[j], d2 = rx * rx + rz * rz; if (j === i || d2 > .0625 || d2 === 0) continue; const d = Math.sqrt(d2), e = Math.min(.25 - d, .5 * dt) / d; X += rx * e; Z += rz * e; } // si se encima con otra, se corre la que anda: la que esta quieta no patina
    for (let p = 0; p < B.cuantaGente; p++) { const rx = X - gente[p * 4], rz = Z - gente[p * 4 + 1], d2 = rx * rx + rz * rz; if (d2 > .1225 || d2 === 0) continue; const d = Math.sqrt(d2), vx = gente[p * 4 + 2], vz = gente[p * 4 + 3], e = Math.min(.35 - d, (3 + 1.5 * Math.sqrt(vx * vx + vz * vz)) * dt) / d; /* al que viene corriendo tambien le da paso */ X += rx * e; Z += rz * e; }
    X = Math.fround(X); Z = Math.fround(Z); /* se pregunta por el mismo numero que se guarda: si no, en el borde puede quedar adentro */ const s = de[i]; if (libre(X, Z, s)) { x[i] = X; z[i] = Z; } else if (libre(X, z[i], s)) x[i] = X; else if (libre(x[i], Z, s)) z[i] = Z; else { v[i] *= .5; piensa[i] = Math.min(piensa[i], .03); } }

  function cuadro(dt) {
    dt = Math.min(.05, dt); ritmo[0] = 1 / G.piensan; for (let p = 0; p < B.cuantaGente; p++) { const a = gente[p * 4 + 2], b = gente[p * 4 + 3]; calma[p] = a * a + b * b < .04 ? Math.min(7, calma[p] + dt) : Math.max(0, calma[p] - dt * 8); const manso = Math.min(1, calma[p] / 6); hasta[p * 2] = G.asusta * (1 - .5 * manso); hasta[p * 2 + 1] = G.corre * (1 - .3 * manso); }
    for (let g = 0; g < maxGrupos; g++) { if (!gn[g]) continue; let a = 0, b = 0, m = 0; const k0 = gi[g], k1 = k0 + gn[g]; for (let k = k0; k < k1; k++) { a += x[lista[k]]; b += z[lista[k]]; } a /= gn[g]; b /= gn[g]; for (let k = k0; k < k1; k++) { const rx = x[lista[k]] - a, rz = z[lista[k]] - b; m = Math.max(m, rx * rx + rz * rz); } cx[g] = a; cz[g] = b; ancho[g] = Math.sqrt(m); }
    for (let g = 0; g < maxGrupos; g++) { let s = 0; if (gn[g]) for (let h = 0; h < maxGrupos; h++) if (gn[h]) { const rx = cx[g] - cx[h], rz = cz[g] - cz[h], r = ancho[g] + ancho[h] + VECINAS + .5; if (rx * rx + rz * rz < r * r) s |= 1 << h; } junto[g] = s; }
    for (let g = 0; g < maxGrupos; g++) { if (!gn[g]) continue; if (solo(px[g], pz[g]) < 1 && gf[g] > 2) gf[g] = 2; if ((gf[g] -= dt) > 0) continue; gf[g] = al(15, 40); let mejor = -1;
      for (let t = 0; t < 6; t++) { const a = al(0, 6.283), l = al(.5, 5), X = gx[g] + Math.sin(a) * l, Z = gz[g] + Math.cos(a) * l, k = solo(X, Z) - .03 * l; if (libre(X, Z, g) && k > mejor && llega(gx[g], gz[g], X, Z, g)) { mejor = k; px[g] = X; pz[g] = Z; } } } // cada tanto el grupo se va a comer un poco mas alla, y si llega alguien, a los dos segundos, lejos de el
    // cada una piensa cuando le toca. La que tiene a alguien encima, diez veces por segundo: si no, al que viene corriendo lo esquiva tarde. Al reloj se le suma, no se lo pone de nuevo: asi siguen repartidas entre los cuadros
    for (let k = 0; k < B.n; k++) { const i = lista[k]; falta[i] -= dt; corrida[i] -= dt; aleteo[i] -= dt; if ((piensa[i] -= dt) <= 0) { decide(i); piensa[i] = Math.max(0, piensa[i] + (susto[i] >= 1 ? Math.min(.1, ritmo[0]) : ritmo[0])); } anda(i, dt); } }
  return B;
}
