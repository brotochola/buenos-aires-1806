// A que se le pega. Corre en el hilo de fisica y lo usa fisica.js: los tiros, los golpes, lo que se arroja y los blancos de practica. El dibujo y el sonido solo cuentan lo que aca se decide.
// Cada hecho sale una sola vez, por mensaje y en orden (los mensajes no se pisan, a diferencia de las columnas): al dibujo por el puerto directo, y a la pagina para el sonido y la pantalla.
// A la gente y a los animales no se los puede herir, por decision de Facundo: sus cuerpos llevan `vivo`, y ahi el tiro, el golpe o lo arrojado se terminan sin marca, sin polvo y sin ruido. Nadie reacciona.
import { manejo } from '../mundo/armas/manejo.js';
import { ARMAS } from '../mundo/armas/lista.js';
import { BLANCOS, TABLA, BOTELLA, BOLSA, BICHO, MESA, LINEA } from '../mundo/armas/blancos.js';
import { ponBoleo, desvio } from './boleo.js';
import { M, PIE, MAXG, clamp } from './datos.js';
import { suelo } from './terreno.js';
import { nivelAgua } from '../mundo/oeste/relieve.js';

export const DE = { nada: 0, tierra: 1, pared: 2, madera: 3, agua: 4, loza: 5, tela: 6, tosca: 7, hierro: 8 }; // de que es lo que se toco
const RIO = -8.25, G = 9.81; // el nivel del rio (mundo/playa/rio.js, que no se puede importar aca: trae three.js)

export function ponPunteria({ RAPIER, mundo, H, puerto, donde, S }) { // donde(): { x, y, z: los ojos; pie; m: el mundo en que se esta, tubo: el cuerpo propio, abajo, anda: a que velocidad va }
  const C = RAPIER.ColliderDesc, B = RAPIER.RigidBodyDesc, rayo = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }), dir = [0, 0, 0]; let n = 0, ult = 0, aciertos = 0, tiros = 0, m = null;
  const avisa = d => { d.n = ++n; postMessage({ t: 'arma', d }); puerto.postMessage({ t: 'arma', d }); };

  // ---------- los blancos ----------
  const T = BLANCOS.map(b => {
    const q = { ...b, a: 0, va: 0, t: 0, roto: false, px: b.x, pz: b.z, va_: 1, lado: 1, atado: false, cayo: false };
    if (b.que === 'tabla') { q.b = mundo.createRigidBody(B.kinematicPositionBased().setTranslation(b.x, b.y, b.z)); q.c = mundo.createCollider(C.cuboid(TABLA.grueso / 2, TABLA.alto / 2, TABLA.ancho / 2).setTranslation(0, TABLA.alto / 2, 0), q.b); q.c.mat = DE.madera; }
    else if (b.que === 'botella') { q.c = mundo.createCollider(C.cylinder(BOTELLA.alto / 2, BOTELLA.r).setTranslation(b.x, b.y + BOTELLA.alto / 2, b.z)); q.c.mat = DE.loza; }
    else if (b.que === 'bicho') { q.b = mundo.createRigidBody(B.kinematicPositionBased().setTranslation(b.x, b.y, b.z)); q.c = mundo.createCollider(C.cylinder(BICHO.alto / 2, BICHO.pata).setTranslation(0, BICHO.alto / 2, 0), q.b); q.c.mat = DE.madera; q.c.pata = true; // las dos patas son un solo cilindro: ahi se enroscan las boleadoras
      q.lomo = mundo.createCollider(C.capsule(.24, .2).setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }).setTranslation(0, BICHO.lomo, 0), q.b); q.lomo.mat = DE.tela; q.lomo.blanco = q; q.lomo.pata = true; } // si la soga le cruza el lomo resbala hasta las patas: pedirle al que tira que acierte justo a dos palitos era demasiado
    else { // cuelga de un punto fijo, con la soga como parte del cuerpo
      const clavo = mundo.createRigidBody(B.fixed().setTranslation(b.x, b.y, b.z)); q.b = mundo.createRigidBody(B.dynamic().setTranslation(b.x, b.y, b.z).setLinearDamping(.12).setAngularDamping(.7).setSleeping(true));
      q.c = mundo.createCollider(C.capsule(BOLSA.alto - BOLSA.r, BOLSA.r).setTranslation(0, -BOLSA.soga - BOLSA.alto, 0).setMass(BOLSA.masa), q.b); q.c.mat = DE.tela; mundo.createImpulseJoint(RAPIER.JointData.spherical({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), clavo, q.b, false);
      for (const dz of [-.55, .55]) mundo.createCollider(C.cylinder(1.05, .05).setTranslation(b.x, b.y - .95, b.z + dz)).mat = DE.madera; } // la horca
    q.c.blanco = q; return q; });
  mundo.createCollider(C.cuboid(MESA.hondo / 2, .03, MESA.largo / 2).setTranslation(MESA.x, MESA.y + MESA.alto - .03, MESA.z)).mat = DE.madera; for (const d of [-1, 1]) mundo.createCollider(C.cuboid(MESA.hondo / 2, MESA.alto / 2, .05).setTranslation(MESA.x, MESA.y + MESA.alto / 2, MESA.z + d * (MESA.largo / 2 - .2))).mat = DE.madera;
  const col = S.cols.blancos, anota = q => { const k = q.i * 8; if (q.que === 'bolsa') { const p = q.b.rotation(); col[k] = p.x; col[k + 1] = p.y; col[k + 2] = p.z; col[k + 3] = p.w; } else if (q.que === 'bicho') { col[k] = Math.sin(q.a * q.lado / 2); col[k + 3] = Math.cos(q.a / 2); col[k + 6] = q.pz - q.z; } else { col[k + 2] = Math.sin(-q.a / 2); col[k + 3] = Math.cos(q.a / 2); } col[k + 7] = q.roto ? 1 : 0; }; T.forEach(anota);
  function acierta(q, dano, lejos) { // devuelve si conto
    if (q.que === 'tabla') { if (q.a > .05 || dano < 12 && (q.suma = (q.suma || 0) + dano) < 12) return false; q.suma = 0; q.va = .6; q.a = .051; q.t = TABLA.cae; } else if (q.que === 'botella') { if (q.roto) return false; q.roto = true; q.t = BOTELLA.vuelve; q.c.setEnabled(false); anota(q); avisa({ t: 'rompe', i: q.i, lejos }); } else if (q.que === 'bicho') { if (q.cayo || dano < 12 && (q.suma = (q.suma || 0) + dano) < 12) return false; tumba(q); } else if (q.cuando === ult) return false;
    q.cuando = ult; aciertos++; avisa({ t: 'acierto', i: q.i, que: q.que, total: aciertos, lejos }); return true;
  }
  const tumba = q => { q.cayo = true; q.suma = 0; q.lado = q.va_; q.va = .9; q.a = Math.max(q.a, .03); q.t = BICHO.cae; };
  const rb = { x: 0, y: 0, z: 0, w: 1 }, pb = { x: 0, y: 0, z: 0 }; function bicho(q) { // corre, se cae para el lado al que iba, y se levanta solo si no tiene las patas atadas
    if (q.cayo) { if (q.atado) q.t = Math.max(q.t, BICHO.libre); if (q.t > 0) { if (q.a < 1.42) { q.va += Math.sin(q.a + .2) * 8 * H; q.a = Math.min(1.42, q.a + q.va * H); q.pz += q.va_ * (q.corre ? q.v * .35 : 0) * H; if (q.a >= 1.42) avisa({ t: 'cae', i: q.i, v: q.va }); } else q.t -= H; } else { q.a = Math.max(0, q.a - 1.6 * H); if (!q.a) q.cayo = false; } }
    else if (q.corre) { q.pz += q.va_ * q.v * H; if (q.pz > q.z + q.corre) q.va_ = -1; else if (q.pz < q.z) q.va_ = 1; } else return;
    rb.x = Math.sin(q.a * q.lado / 2); rb.w = Math.cos(q.a / 2); pb.x = q.x; pb.y = q.y; pb.z = q.pz; q.b.setNextKinematicRotation(rb); q.b.setNextKinematicTranslation(pb); anota(q); }
  const r = { x: 0, y: 0, z: 0, w: 1 }; function mueveBlancos() { // parados no cuestan nada
    for (let i = 0; i < T.length; i++) { const q = T[i]; if (q.que === 'bicho') { bicho(q); continue; } if (q.que === 'bolsa') { if (!q.b.isSleeping()) anota(q); continue; } if (q.que === 'botella') { if (q.roto && (q.t -= H) <= 0) { q.roto = false; q.c.setEnabled(true); anota(q); avisa({ t: 'vuelve', i }); } continue; }
      if (!q.a) continue; if (q.t > 0) { if (q.a < 1.5) { q.va += Math.sin(q.a + .15) * 9 * H; q.a += q.va * H; if (q.a >= 1.5) { q.a = 1.5; if (q.va > 1.2) q.va *= -.22; else q.va = 0; if (q.va) q.a = 1.499; avisa({ t: 'cae', i, v: Math.abs(q.va) }); } } else q.t -= H; } else q.a = Math.max(0, q.a - 1.7 * H);
      r.z = Math.sin(-q.a / 2); r.w = Math.cos(q.a / 2); q.b.setNextKinematicRotation(r); anota(q); }
  }

  // ---------- el rayo ----------
  const cual = c => c.mat ?? (c.shape.type === RAPIER.ShapeType.HeightField ? DE.tierra : c.shape.type === RAPIER.ShapeType.TriMesh ? DE.pared : DE.madera);
  // devuelve { t, x, y, z, nx, ny, nz, mat, c } o null. Si pasa por encima del borde de lo que tiene fisica, el piso se busca con la cuenta del terreno; y si antes habia agua, toca el agua
  function tira(d, ox, oy, oz, dx, dy, dz, max) {
    rayo.origin.x = ox; rayo.origin.y = oy; rayo.origin.z = oz; rayo.dir.x = dx; rayo.dir.y = dy; rayo.dir.z = dz; const q = d.m.castRayAndGetNormal(rayo, max, true, undefined, undefined, d.tubo); let h = null;
    if (q) { const t = q.timeOfImpact, w = q.normal; h = { t, x: ox + dx * t, y: oy + dy * t, z: oz + dz * t, nx: w.x, ny: w.y, nz: w.z, mat: d.abajo ? DE.tosca : cual(q.collider), c: q.collider }; if (h.nx * dx + h.ny * dy + h.nz * dz > 0) { h.nx *= -1; h.ny *= -1; h.nz *= -1; } }
    if (d.abajo) return h; if (!h && max > 20) for (let t = 20, a = 0; t < max; a = t, t += 4) { if (oy + dy * t > suelo(ox + dx * t, oz + dz * t)) continue; let b = t; for (let i = 0; i < 7; i++) { const c = (a + b) / 2; if (oy + dy * c > suelo(ox + dx * c, oz + dz * c)) a = c; else b = c; } h = { t: b, x: ox + dx * b, y: oy + dy * b, z: oz + dz * b, nx: 0, ny: 1, nz: 0, mat: DE.tierra, c: null }; break; }
    if (h && h.mat === DE.tierra && dy < 0) { const a = Math.max(h.z > 200 ? RIO : -99, nivelAgua(h.x, h.z)); if (h.y < a && oy > a) { const t = (a - oy) / dy; h = { t, x: ox + dx * t, y: a, z: oz + dz * t, nx: 0, ny: 1, nz: 0, mat: DE.agua, c: null }; } } return h;
  }
  const mirada = (yaw, pit) => { const h = Math.cos(pit); dir[0] = -Math.sin(yaw) * h; dir[1] = Math.sin(pit); dir[2] = -Math.cos(yaw) * h; return dir; };
  // lo que le pasa a lo que se toco. Devuelve lo que necesita el dibujo: [x, y, z, normal, de que es, el numero de blanco o -1, si se mueve]
  function toca(h, dx, dy, dz, dano, empuje, lejos) {
    const c = h.c; if (c?.vivo) return null; const b = c?.parent(), suelto = !!b?.isDynamic(); if (suelto && empuje) b.applyImpulseAtPoint({ x: dx * empuje, y: dy * empuje, z: dz * empuje }, { x: h.x, y: h.y, z: h.z }, true);
    const q = c?.blanco; if (q) acierta(q, dano, lejos); return [h.x, h.y, h.z, h.nx, h.ny, h.nz, h.mat, q ? q.i : -1, suelto ? 1 : 0];
  }
  function fuego() {
    const d = donde(), a = A.def, L = [], [dx, dy, dz] = mirada(m[M.YAW], m[M.PIT]), s = Math.sin(m[M.YAW]), c = Math.cos(m[M.YAW]), ab = a.dispersion * (1 + Math.min(1, d.anda / 5.8)); tiros++; ult++;
    for (let i = 0; i < a.balas; i++) { // en un circulo, mas juntas hacia el centro
      const g = Math.random() * 6.2832, k = Math.pow(Math.random(), a.balas > 1 ? .7 : 1.2) * ab, u = Math.cos(g) * k, v = Math.sin(g) * k, sp = Math.sin(m[M.PIT]), cp = Math.cos(m[M.PIT]); let x = dx + c * u + s * sp * v, y = dy + cp * v, z = dz - s * u + c * sp * v; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
      const h = tira(d, d.x, d.y, d.z, x, y, z, a.alcance * 2); if (!h) continue; const f = 1 - .7 * clamp((h.t - a.alcance / 2) / (a.alcance / 2), 0, 1), q = toca(h, x, y, z, a.dano * f, a.empuje * f, h.t); if (q) L.push(q); }
    avisa({ t: 'fuego', i: A.i, d: [dx, dy, dz], L, abajo: d.abajo });
  }
  function golpe(g) { // un abanico de rayos. Gana un blanco, y si no lo que este mas al medio
    const d = donde(), yaw = m[M.YAW], pit = m[M.PIT]; ult++; let mejor = null, pun = 1e9, rx = 0, ry = 0, rz = 0; const k = Math.max(1, Math.ceil(g.ancho / .13));
    for (let i = -k; i <= k; i++) for (let j = -1; j <= 1; j++) { const u = i / k * g.ancho / 2, v = j * .11, [x, y, z] = mirada(yaw + u, clamp(pit + v, -1.5, 1.5)), h = tira(d, d.x, d.y, d.z, x, y, z, g.alcance); if (!h) continue; const p = h.t + Math.abs(u) * 1.5 + Math.abs(v) + (h.c?.blanco ? -10 : h.mat === DE.tierra ? 1 : 0); if (p < pun) { pun = p; mejor = h; rx = x; ry = y; rz = z; } }
    const q = mejor && toca(mejor, rx, ry, rz, g.dano, g.empuje, mejor.t); avisa({ t: 'toca', gesto: g.gesto, h: q });
  }

  // ---------- la que se arroja: vuela con su propia cuenta, un rayo por paso, asi no atraviesa nada aunque vaya rapido ----------
  const V = { i: 0, e: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, g: 0, t: 0, de: null, l: [0, 0, 0, 0] }; // e: 0 en la mano, 1 en el aire, 2 clavada, 3 tirada. a: cuanto giro; g: hacia donde se tiro
  function arroja(i) {
    const d = donde(), v = ARMAS[i - 1].vuelo, [dx, dy, dz] = mirada(m[M.YAW], m[M.PIT]), s = Math.sin(m[M.YAW]), c = Math.cos(m[M.YAW]); ult++; Object.assign(V, { i, e: 1, x: d.x + c * .12 + dx * .25, y: d.y - .06 + dy * .25, z: d.z - s * .12 + dz * .25, vx: dx * v.v, vy: dy * v.v + .9, vz: dz * v.v, a: 0, g: m[M.YAW], t: 0, de: null, conto: false });
    const h = tira(d, d.x, d.y, d.z, V.x - d.x, V.y - d.y, V.z - d.z, 1); if (h) { V.x = d.x; V.y = d.y; V.z = d.z; } // pegado a una pared no nace del otro lado
  }
  function vuela() {
    if (!V.e) return; V.t += H; const d = donde(), v = ARMAS[V.i - 1].vuelo;
    if (V.e === 1) {
      V.vy -= G * H; const l = Math.hypot(V.vx, V.vy, V.vz) || 1e-6, p = l * H, dx = V.vx / l, dy = V.vy / l, dz = V.vz / l, h = tira(d, V.x, V.y, V.z, dx, dy, dz, p + .04); V.a += v.gira * 6.2832 * H * (V.conto ? .5 : 1);
      if (!h) { V.x += V.vx * H; V.y += V.vy * H; V.z += V.vz * H; if (!d.abajo && V.y < suelo(V.x, V.z) - 1 || V.t > 8) vuelve(); return; }
      const suave = h.mat === DE.madera || h.mat === DE.tierra || h.mat === DE.tela, fuerte = l > 6 && !V.conto, q = fuerte || !h.c?.vivo ? toca(h, dx, dy, dz, l > 4 ? v.dano : 0, l > 4 ? v.empuje : .2, h.t) : null; if (q && l > 2) avisa({ t: 'clava', h: q, v: l });
      if (h.c?.blanco?.que === 'botella') { V.vx *= .6; V.vy *= .6; V.vz *= .6; return; } // la botella se rompe y sigue de largo
      if (h.mat === DE.agua) { V.x = h.x; V.y = h.y; V.z = h.z; V.e = 3; return; }
      if (fuerte && suave && !q?.[8] && !h.c?.vivo) { V.x = h.x; V.y = h.y; V.z = h.z; V.e = 2; V.a = Math.round(V.a / 6.2832) * 6.2832; const b = h.c?.blanco; if (b) { V.de = b; const s = Math.sin(b.a), c = Math.cos(b.a), u = h.x - b.x, w = h.y - b.y; V.l[0] = u * c - w * s; V.l[1] = w * c + u * s; V.l[2] = h.z - b.z; } return; }
      const e = h.nx * V.vx + h.ny * V.vy + h.nz * V.vz; V.conto = true; V.vx = (V.vx - 1.28 * e * h.nx) * .45; V.vy = (V.vy - 1.28 * e * h.ny) * .45; V.vz = (V.vz - 1.28 * e * h.nz) * .45; V.x = h.x + h.nx * .05; V.y = h.y + h.ny * .05; V.z = h.z + h.nz * .05; if (h.ny > .6 && Math.hypot(V.vx, V.vy, V.vz) < 1.3) { V.e = 3; V.a = 0; } return;
    }
    if (V.de) { const a = V.de.a, s = Math.sin(a), c = Math.cos(a); V.x = V.de.x + V.l[0] * c + V.l[1] * s; V.y = V.de.y + V.l[1] * c - V.l[0] * s; } // la tabla se cae con el arma clavada
    if (V.t > .5 && Math.hypot(V.x - d.x, V.z - d.z) < 1.7 && Math.abs(V.y - d.pie) < 2.3) { const i = V.i; vuelve(); A.recoge(i); } // alcanza con pasarle al lado
  }
  const vuelve = () => { const i = V.i; V.e = 0; V.i = 0; if (i) A.recoge(i); };

  // ---------- las boleadoras (boleo.js) ----------
  const BO = ponBoleo({ RAPIER, H, tira, toca, avisa, suelo, col: S.cols.bolas, recoge: i => A.recoge(i), enreda: (q, s) => { if (!q || q.cayo) return; ult++; if (!q.corre) q.va_ = s; acierta(q, 99, Math.hypot(q.px - donde().x, q.pz - donde().z)); } });
  function bolea(q) { const v = ARMAS[q.i - 1].vuelo, d = donde(), yaw = m[M.YAW] + desvio(q.fase, v.desvio), [dx, dy, dz] = mirada(yaw, m[M.PIT]); ult++; BO.suelta(q.i, d, { rapidez: v.v0 + (v.v1 - v.v0) * q.fuerza, giro: v.giroAire, alza: v.alza }, yaw, dx, dy, dz); }

  // ---------- el arma en la mano ----------
  const A = manejo(ARMAS, q => {
    if (q.t === 'fuego') return fuego(); if (q.t === 'pega') return golpe(q.g); if (q.t === 'arroja') { arroja(q.i); return avisa({ t: 'arroja', i: q.i }); } if (q.t === 'suelta') bolea(q); if (q.t === 'recoge' && BO.e && BO.i === q.i) BO.vuelve(); if (q.t === 'recoge' && V.e && V.i === q.i) { V.e = 0; V.i = 0; } avisa(q.g ? { t: q.t, gesto: q.g.gesto || 'arroja', mano: q.mano } : { ...q }); }), orden = { arma: 0, gatillo: 0, golpe: 0, recarga: 0, aprieta: 0, fuera: false };
  let salto = 0, pared = 9, ant = ''; const ca = S.cols.arma;
  return { T, A, V, BO, tira: (...a) => tira(donde(), ...a), get aciertos() { return aciertos; }, get tiros() { return tiros; }, DE,
    paso(mando, modo) { // una vez por paso, arriba y abajo
      m = mando; mueveBlancos(); orden.arma = clamp(m[M.ARMA] | 0, 0, ARMAS.length); orden.gatillo = m[M.GATILLO]; orden.golpe = m[M.GOLPE]; orden.recarga = m[M.RECARGA]; orden.aprieta = m[M.APRIETA]; orden.fuera = modo !== PIE;
      if (m[M.TELE] !== salto) { salto = m[M.TELE]; if (V.e) vuelve(); if (BO.e) A.recoge(BO.i); if (A.i) A.ya(); } // al saltar de lugar lo arrojado vuelve, y el arma se saca de nuevo en el lugar nuevo
      A.paso(H, orden); vuela(); BO.paso(donde()); S.cols.bolas[24] = A.fase; S.cols.bolas[25] = A.fuerza;
      if (A.i) { const d = donde(), [x, y, z] = mirada(m[M.YAW], m[M.PIT]); rayo.origin.x = d.x; rayo.origin.y = d.y; rayo.origin.z = d.z; rayo.dir.x = x; rayo.dir.y = y; rayo.dir.z = z; const t = d.m.castRay(rayo, 2.2, true, undefined, undefined, d.tubo); pared += ((t ? t.timeOfImpact : 2.2) - pared) * .3; }
      ca[0] = A.i; ca[1] = A.e; ca[2] = A.t; ca[3] = A.dura; ca[4] = A.m ? A.m.paso : 0; ca[5] = A.m?.cargada ? 1 : 0; ca[6] = A.m?.tengo ? 1 : 0; ca[7] = pared; ca[8] = V.e; ca[9] = V.x; ca[10] = V.y; ca[11] = V.z; ca[12] = V.a; ca[13] = V.g; ca[14] = V.de ? V.de.i : -1; ca[15] = V.i;
      const k = A.i + ',' + A.e + ',' + (A.m ? +A.m.cargada + ',' + A.m.paso + ',' + +A.m.tengo : ''); if (k !== ant) { ant = k; postMessage({ t: 'mano', i: A.i, e: A.e, cargada: !!A.m?.cargada, paso: A.m?.paso || 0, tengo: !!A.m?.tengo, dura: A.dura }); } // para la pantalla: solo cuando cambia algo
    } };
}
