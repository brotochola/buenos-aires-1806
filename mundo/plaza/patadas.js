// La mercaderia que vuela: hilo de la fisica. Mientras nadie la toca, una pila es un dibujo y no cuesta nada. Cuando uno la pisa, cada zapallo, cada naranja y cada huevo pasa a ser un cuerpo de verdad.
// El cuerpo nace cuando la tocan y se borra cuando la pieza se queda quieta: Rapier repasa todos los que existen en cada paso, aunque esten dormidos o apagados, y dos mil le cuestan 0,7 ms. Lo que sale va en una sola columna (F), que el dibujo lee.
//   F[0]                    un numero que cambia cada vez que algo se movio
//   F[MON + monton]         1 si esa pila ya esta suelta
//   F[DANO + vendedora]     cuanto le desparramaron, sumado desde el principio: de ahi sale el enojo (vendedoras.js)
//   F[PZ + pieza * 7]       x y z y cuaternion. Un huevo roto lleva 9 en el ultimo lugar
import { TIPOS } from './puestos.js';
export const MAXM = 256, MAXV = 64, MAXP = 2200, MON = 1, DANO = MON + MAXM, PZ = DANO + MAXV, LARGO = PZ + MAXP * 7;
const { sqrt, cos, sin, min, max } = Math, PIE = 6.5, LEJOS = 75, ROTO = 9; // PIE: lo que pesa la pierna que patea, en kilos: de eso depende a que velocidad sale cada cosa. LEJOS: a esta distancia todo vuelve a su lugar
const ACOSTADA = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c); // la de Math pide memoria cada vez que se la llama
// Las piezas no frenan al que camina (se patean a mano, mas abajo) ni lo hacen tropezar, pero chocan con todo lo demas: entre ellas, con el suelo, las paredes y la gente
export const G_PIEZA = 0x0002 << 16 | 0xfffb, G_YO = 0x0004 << 16 | 0xfffd;

export function ponMercaderia(RAPIER, mundo, A, { piso, F = new Float32Array(LARGO) }) {
  const { n, rep, e, de, mon, M } = A, NM = M.length, C = RAPIER.ColliderDesc, B = RAPIER.RigidBodyDesc; if (n > MAXP || NM > MAXM || A.V.length > MAXV) throw new Error(`No entra la mercadería: ${n} piezas, ${NM} montones`);
  if (F.length !== LARGO) throw new Error('La columna de la mercadería tiene que medir ' + LARGO); const cuerpos = new Array(n).fill(null), kg = new Float32Array(n), radio = new Float32Array(n), huevo = new Uint8Array(n), dura = new Uint8Array(NM), suelto = new Uint8Array(NM), hay = new Uint8Array(NM).fill(1), vel = new Float32Array(n * 3), calma = new Uint16Array(n), v = { x: 0, y: 0, z: 0 }, w = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0, w: 1 }; let sueltas = 0, vivas = 0, turno = 0, s = 7919;
  const azar = () => (s = s * 16807 % 2147483647) / 2147483647; F.set(rep, PZ);
  const MOLDE = {}; for (const c in TIPOS) { const t = TIPOS[c]; MOLDE[c] = B.dynamic().setLinearDamping(.12).setAngularDamping(t.rueda); } // el pedido de cada cuerpo se reusa
  for (let i = 0; i < n; i++) { const t = TIPOS[M[de[i]].q]; radio[i] = t.caja ? t.r * e[i] : e[i]; kg[i] = t.kg * (e[i] / (t.caja ? 1 : t.r)) ** 3; huevo[i] = M[de[i]].q === 'huevo' ? 1 : 0; if (t.dura) dura[de[i]] = 1; } // una pila mas chica tiene cosas mas chicas, que pesan menos
  function nace(i) { const c = M[de[i]].q, t = TIPOS[c], k = PZ + i * 7, r = radio[i], d = MOLDE[c]; q.x = F[k + 3]; q.y = F[k + 4]; q.z = F[k + 5]; q.w = F[k + 6]; const b = cuerpos[i] = mundo.createRigidBody(d.setTranslation(F[k], F[k + 1], F[k + 2]).setRotation(q)), f = t.caja ? C.cuboid(t.caja[0] * e[i], t.caja[1] * e[i], t.caja[2] * e[i]).setTranslation(0, t.sube * e[i], 0) : t.disco ? C.cylinder(r * t.disco, r * .92) : t.largo ? C.capsule(r * .5, r * .55).setRotation(ACOSTADA) : C.ball(r * .94);
    f.setMass(kg[i]).setFriction(.8).setRestitution(t.rebota); if (!t.dura) f.setCollisionGroups(G_PIEZA); mundo.createCollider(f, b); calma[i] = 0; vivas++; vel[i * 3] = vel[i * 3 + 1] = vel[i * 3 + 2] = 0; return b; }
  const muere = i => { if (!cuerpos[i]) return; mundo.removeRigidBody(cuerpos[i]); cuerpos[i] = null; vivas--; };
  for (let j = 0; j < NM; j++) if (dura[j]) { suelto[j] = 1; F[MON + j] = 1; sueltas++; nace(M[j].i0).sleep(); }
  // los que estan en el mismo lugar van juntos: los huevos y la canasta donde estan
  const junto = new Int16Array(NM).fill(-1); for (let a = 0; a < NM; a++) for (let b = 0; b < NM; b++) if (a !== b && hypot(mon[a * 4] - mon[b * 4], mon[a * 4 + 2] - mon[b * 4 + 2]) < .06) junto[a] = b;

  const toca = () => { F[0] = F[0] % 1e6 + 1; };
  function suelta(j, mas = true) { if (suelto[j] || !hay[j]) return; suelto[j] = 1; F[MON + j] = 1; sueltas++; const m = M[j]; for (let i = m.i0, h = i + m.n; i < h; i++) nace(i); if (mas && junto[j] >= 0) suelta(junto[j], false); toca(); }
  function junta(j) { if (!suelto[j]) return; const m = M[j]; for (let i = m.i0, h = i + m.n; i < h; i++) { muere(i); for (let c = 0, k = i * 7; c < 7; c++) F[PZ + k + c] = rep[k + c]; } if (dura[j] && hay[j]) nace(m.i0).sleep(); else { suelto[j] = 0; F[MON + j] = 0; sueltas--; } toca(); }
  const enoja = (j, cuanto) => { const k = DANO + M[j].v; F[k] = F[k] % 1e4 + cuanto; toca(); };

  // antes de cada paso de Rapier. x, y, z: los pies del que juega; vx, vz: a que velocidad va; anda: si esta a pie. Devuelve que parte de la velocidad le queda despues de llevarse por delante lo que pateo
  function paso(x, y, z, vx, vz, anda) {
    turno++; const sp = hypot(vx, vz), corre = min(1, sp / 5.8); let freno = 0;
    for (let j = turno & 7; j < NM; j += 8) if (suelto[j]) { const d = hypot(mon[j * 4] - x, mon[j * 4 + 2] - z); if (d > LEJOS && (!dura[j] || movida(j))) junta(j); }
    if (anda) for (let j = 0, k = 0; j < NM; j++, k += 4) { if (suelto[j] || !hay[j]) continue; const a = mon[k] - x, b = mon[k + 2] - z, r = mon[k + 3] + .25; if (a * a + b * b < r * r && y - mon[k + 1] < .25 && y - mon[k + 1] > -.6) { suelta(j); enoja(j, .06 + .22 * corre); } }
    if (!sueltas) return 1;
    for (let j = 0; j < NM; j++) { if (!suelto[j] || dura[j]) continue; const m = M[j], ronda = (turno + j & 3) === 0;
      for (let i = m.i0, h = i + m.n, k = PZ + i * 7; i < h; i++, k += 7) { if (F[k + 6] === ROTO) continue; const px = F[k], py = F[k + 1], pz = F[k + 2];
        if (ronda && cuerpos[i] && radio[i] > .03) for (let o = 0, c = 0; o < NM; o++, c += 4) { if (suelto[o] || !hay[o]) continue; const a = mon[c] - px, b = mon[c + 2] - pz, r = mon[c + 3] + radio[i] * .6; if (a * a + b * b < r * r && py - mon[c + 1] < .28) { suelta(o); enoja(o, .15); } } // lo que vuela tambien desarma la pila de al lado
        if (!anda || sp < .25) continue; const a = px - x, b = pz - z, r = .29 + radio[i], d2 = a * a + b * b; if (d2 > r * r || py < y - .2 || py > y + .8) continue;
        const d = sqrt(d2), ux = vx / sp, uz = vz / sp, ox = d > .02 ? a / d : ux, oz = d > .02 ? b / d : uz, ade = ux * ox + uz * oz; if (ade < -.35) continue; /* ya quedo atras */
        const t = i * 3, va = vel[t] * ux + vel[t + 2] * uz; if (va > sp * .75) continue; // ya va adelante
        const f = PIE / (PIE + kg[i]), az = azar(), fuerza = sp * (.80 + .45 * azar()) * (.55 + .45 * corre), lado = sp * (.18 + .40 * azar()) * corre, alza = sp > 3 ? sp * (.16 + .50 * az * az) : sp * .12 * az; // corriendo salen para arriba; caminando apenas se corren
        v.x = vel[t] + (ux * fuerza + ox * lado - vel[t]) * f; v.z = vel[t + 2] + (uz * fuerza + oz * lado - vel[t + 2]) * f; v.y = max(vel[t + 1], alza * sqrt(f)); const C = cuerpos[i] || nace(i), g = (2 + 9 * azar()) * corre * f; C.setLinvel(v, true); w.x = v.z / radio[i] * .5 + (azar() - .5) * g; w.y = (azar() - .5) * g * 2; w.z = -v.x / radio[i] * .5 + (azar() - .5) * g; const gi = hypot(w.x, w.z); if (gi > 22) { w.x *= 22 / gi; w.z *= 22 / gi; } C.setAngvel(w, true);
        vel[t] = v.x; vel[t + 1] = v.y; vel[t + 2] = v.z; calma[i] = 0; freno += kg[i] * f * sp * .8; enoja(j, .012 + .05 * corre); } }
    return sp > .1 ? max(.45, 1 - freno / 75 / sp) : 1; // lo que se lleva cada cosa, se lo saca a uno (75 kilos)
  }
  const movida = j => { const k = M[j].i0 * 7; return hypot(F[PZ + k] - rep[k], F[PZ + k + 2] - rep[k + 2]) > .05 || Math.abs(F[PZ + k + 1] - rep[k + 1]) > .05; };
  // despues de cada paso: donde quedo cada una. Las que ya se durmieron no se vuelven a leer
  function lee() {
    if (!vivas) return; let hubo = false; for (let j = 0; j < NM; j++) { if (!suelto[j]) continue; const m = M[j];
      for (let i = m.i0, h = i + m.n, k = PZ + i * 7; i < h; i++, k += 7) { const b = cuerpos[i]; if (!b || b.isSleeping()) continue; hubo = true; const p = b.translation(v), t = i * 3; F[k] = p.x; F[k + 1] = p.y; F[k + 2] = p.z; const g = b.rotation(q); F[k + 3] = g.x; F[k + 4] = g.y; F[k + 5] = g.z; F[k + 6] = g.w; const l = b.linvel(w), dv = hypot(l.x - vel[t], l.y - vel[t + 1], l.z - vel[t + 2]);
        vel[t] = l.x; vel[t + 1] = l.y; vel[t + 2] = l.z; const ve = l.x * l.x + l.y * l.y + l.z * l.z; if (huevo[i] && dv > 2.1) { muere(i); F[k + 1] = piso(F[k], F[k + 2]); F[k + 3] = azar() * 6.28; F[k + 4] = .8 + azar() * .7; F[k + 6] = ROTO; }
        else if (!dura[j]) { if (ve > .02) calma[i] = ve > .3 ? 0 : max(0, calma[i] - 1); else if (++calma[i] > 24) muere(i); } } } // un huevo que pega fuerte se rompe donde cayo
    if (hubo) toca();
  }
  return { F, paso, lee, suelta, junta, cuerpos, get sueltas() { return sueltas; }, get vivas() { return vivas; },
    // quienes estan a esta hora: los que se fueron se llevaron lo suyo, y lo desparramado vuelve a su lugar
    presentes(esta) { for (let j = 0; j < NM; j++) { hay[j] = esta(M[j].id) ? 1 : 0; junta(j); if (dura[j] && hay[j] && !suelto[j]) { suelto[j] = 1; F[MON + j] = 1; sueltas++; nace(M[j].i0).sleep(); } } } };
}
