// Los que viven y pasan por el campo: vacas y caballos pastando, los de cada rancho, las gallinas, y las carretas y jinetes del Camino Real.
// Son pocos cuerpos que se reacomodan: a los lugares cercanos les toca uno, y al alejarse ese cuerpo pasa a otro lugar que todavia no se ve.
import * as THREE from '../lib/three.js';
import { suelo } from '../terreno.js';
import { H2, CAMINOS, aLaVia, cruceDe, cauce, banado, llano, PASOS } from './relieve.js';
import { pedazo, LADO, RANCHO, parcelaEn, enCasa, hechoEnPlaza, delCasco } from './campo.js';
const VE = 215; // de ahi para afuera nadie se dibuja
export function ponerHabitantes({ esc, V }) {
  const COLOR = [[1, 1, 1], [2.6, 1.5, .7], [.55, .8, 1.3], [3.4, 2.9, 2.1]].map(c => new THREE.Color(...c));
  // ---------- quietos: cada pedazo de 128 m dice que hay en el, siempre lo mismo ----------
  const sitios = new Map(); function sitiosDe(i, j) {
    const k = i + ',' + j; let L = sitios.get(k); if (L) return L; L = { vaca: [], caballo: [], gente: [], gallina: [], perro: [] }; sitios.set(k, L); if (sitios.size > 400) sitios.delete(sitios.keys().next().value);
    const q = pedazo(i, j), x0 = i * LADO, z0 = j * LADO, h = n => H2(i, j, 900 + n), sirve = (x, z, r = 2) => !hechoEnPlaza(x, z) && aLaVia(x, z) > r && cauce(x, z) < .2 && suelo(x, z) > -6 && !enCasa(x, z, 2);
    const pasta = (x, z) => { const p = parcelaEn(x, z); return !p || p.cul === 'pasto' || p.cul === 'rastrojo' || p.cul === 'alfalfa'; };
    if (z0 < -1500 && h(0) < (z0 < -3000 ? .55 : .3)) { const cx = x0 + h(1) * LADO, cz = z0 + h(2) * LADO, n = 3 + Math.floor(h(3) * 7), t = h(4) < .74 ? 'vaca' : 'caballo'; for (let e = 0; e < n; e++) { const a = H2(e, i, j) * 6.28, d = 3 + H2(e, j, i) * 26, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (sirve(x, z, 4) && pasta(x, z) && !banado(x, z)) L[t].push([x, z, H2(e, i, 7) * 6.28, H2(e, j, 8)]); } }
    q.casas.forEach((c, n) => { if (delCasco(c.x, c.z)) return; const s = Math.sin(c.g), k = Math.cos(c.g), P = (d, l) => [c.x + s * d + k * l, c.z + k * d - s * l], f = e => H2(c.x, c.z, 40 + e), pul = c.que === 'pulperia', ran = c.t === RANCHO, hay = (d, l, que, g, e = f(9)) => { const [x, z] = P(d, l); if (aLaVia(x, z) > -1) L[que].push([x, z, c.g + g, e, pul ? 1 : 0]); };
      if (pul) { hay(c.f * .5 + 1.9, -2.2, 'gente', 1.3, .1); hay(c.f * .5 + 2.2, -.9, 'gente', -1.7, .3); hay(c.f * .5 + 3.6, 2.6, 'gente', 2.8, .5); hay(c.f * .5 + 4.8, 3.3, 'gente', -2.2, .7); hay(c.f * .5 + 7.5, -6.5, 'caballo', 1.7, .95); hay(c.f * .5 + 7.7, -4.5, 'caballo', 1.5, .97); hay(c.f * .5 + 7.4, 7.5, 'caballo', -1.4, .96); hay(c.f * .5 + 5, 5.6, 'perro', .6); }
      else if (ran) { if (f(0) < .6) hay(c.f * .5 + 1.6 + f(1) * 2.5, (f(2) - .5) * c.l * .7, 'gente', (f(3) - .5) * 1.6, f(4)); if (f(0) < .22) hay(c.f * .5 + 3.4 + f(1), (f(2) - .5) * c.l * .7 + 1, 'gente', Math.PI + (f(5) - .5), f(6)); if (f(7) < .6) for (let e = 0; e < 5; e++) hay(c.f * .5 + 2 + H2(e, n, 3) * 6, (H2(e, n, 4) - .5) * 11, 'gallina', H2(e, n, 5) * 6.28, H2(e, i, 6)); if (f(8) < .4) hay(c.f * .5 + 2.4, -c.l * .42, 'perro', f(5)); if (f(10) < .3) hay(-c.f * .5 - 4, 3, 'caballo', 1.2, .96); }
      else if (c.z < -1000 && f(0) < .3) hay(c.f * .5 + 4 + f(1) * 3, (f(2) - .5) * c.l * .5, 'gente', (f(3) - .5) * 2, f(4)); });
    return L; }
  const cuerpos = { vaca: [], caballo: [], gente: [], perro: [] }; // cada uno: { o: donde va, sitio }
  for (let i = 0; i < 16; i++) cuerpos.vaca.push(fiera('buey', i % 5 === 4 ? 'Idle' : 'Graze', .82 + (i % 4) * .05)); for (let i = 0; i < 9; i++) cuerpos.caballo.push(fiera('caballo', i % 3 === 2 ? 'Idle' : 'Graze', .92)); for (let i = 0; i < 3; i++) cuerpos.perro.push(fiera('perro', 'Idle', 1));
  function fiera(t, clip, e) { const b = V.animal(t, clip, e); esc.add(b.caja); b.fuera = true; return { o: b.caja, b, s: null }; }
  const QUIEN = ['paisano', 'mujer', 'negra', 'paisano', 'negro', 'mujer', 'hombre', 'paisano', 'negra', 'negro', 'mujer', 'paisano']; QUIEN.forEach((q, i) => { const s = V.extra(q, i % 3 === 1 ? 'Idle_Talking_Loop' : 'Idle_Loop'); s.fuera = true; cuerpos.gente.push({ o: s.caja, b: s, s: null }); });
  const oG = V.objetos.gallina, gal = new THREE.InstancedMesh(oG.geometry, oG.material, 40), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), e3 = new THREE.Vector3(), eu = new THREE.Euler(); gal.count = 0; gal.frustumCulled = false; gal.castShadow = gal.receiveShadow = true; esc.add(gal); let gs = [];
  const uL = new THREE.Vector3(1e9, 0, 0); function reparte(c, salto) {
    const T = { vaca: [], caballo: [], gente: [], gallina: [], perro: [] }; for (let i = Math.floor((c.x - VE) / LADO); i <= Math.floor((c.x + VE) / LADO); i++) for (let j = Math.floor((c.z - VE) / LADO); j <= Math.floor((c.z + VE) / LADO); j++) { const L = sitiosDe(i, j); for (const k in T) for (const s of L[k]) { const d = Math.hypot(s[0] - c.x, s[1] - c.z); if (d < VE) T[k].push([d, s]); } }
    for (const k in cuerpos) { const N = T[k].sort((a, b) => a[0] - b[0]).slice(0, cuerpos[k].length).map(a => a[1]), quiere = new Set(N); for (const q of cuerpos[k]) if (q.s) { if (quiere.has(q.s)) quiere.delete(q.s); else { q.s = null; q.b.fuera = true; } } for (const s of quiere) { const q = cuerpos[k].find(q => !q.s); if (!q) break; q.s = s; q.b.fuera = false; q.o.position.set(s[0], suelo(s[0], s[1]), s[1]); q.o.rotation.y = s[2]; } }
    gs = T.gallina.filter(a => a[0] < 90).slice(0, 40).map(a => a[1]);
  }
  // ---------- en viaje por el Camino Real: carretas con su boyero, jinetes y algun caminante ----------
  const R = CAMINOS.find(c => c.id === 'real-oeste').p, S = [0]; for (let i = 2; i < R.length; i += 2) S.push(S.at(-1) + Math.hypot(R[i] - R[i - 2], R[i + 1] - R[i - 1])); const LARGO = S.at(-1);
  const enCamino = (s, o) => { s = Math.min(LARGO - .1, Math.max(0, s)); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const k = (s - S[a]) / (S[b] - S[a]), dx = R[b * 2] - R[a * 2], dz = R[b * 2 + 1] - R[a * 2 + 1], l = Math.hypot(dx, dz); o.x = R[a * 2] + dx * k; o.z = R[a * 2 + 1] + dz * k; o.tx = dx / l; o.tz = dz / l; return o; };
  const cercano = c => { let m = 1e9, s = 0; for (let i = 0; i < S.length - 1; i++) { const ax = R[i * 2], az = R[i * 2 + 1], dx = R[i * 2 + 2] - ax, dz = R[i * 2 + 3] - az, l = dx * dx + dz * dz, t = Math.min(1, Math.max(0, ((c.x - ax) * dx + (c.z - az) * dz) / l)), d = Math.hypot(ax + dx * t - c.x, az + dz * t - c.z); if (d < m) { m = d; s = S[i] + Math.sqrt(l) * t; } } return [s, m]; };
  const VIAJAN = [], AM = 560; // se reparten en una ventana de 560 m alrededor de uno: el que sale por una punta entra por la otra, ya fuera de la vista
  for (const [i, v] of [[0, .72], [1, -.70], [2, .74]]) { const c = V.carreta('Walk'), h = V.extra(i === 1 ? 'negro' : 'paisano', 'Walk_Loop'); h.vel = .74; esc.add(c.caja); VIAJAN.push({ t: 'carreta', o: c.caja, ruedas: c.ruedas, h, v, s: 60 + i * 187, lado: 2.3 }); }
  for (let i = 0; i < 5; i++) { const b = V.monta(V.animal('caballo', 'Walk'), COLOR[i % 4]); b.caja.scale.setScalar(.93); esc.add(b.caja); VIAJAN.push({ t: 'jinete', o: b.caja, b, v: (i % 2 ? -1 : 1) * (1.28 + i * .05), s: 20 + i * 107, lado: 3.6 + (i % 3) * .9 }); }
  for (let i = 0; i < 4; i++) { const s = V.extra(['negra', 'paisano', 'mujer', 'negro'][i], 'Walk_Loop'); s.vel = .95; VIAJAN.push({ t: 'pie', o: s.caja, b: s, v: (i % 2 ? 1 : -1) * 1.2, s: 90 + i * 131, lado: 5.4 }); }
  const D0 = 330, p = {}, q = {}; let hora = 0; // antes de los 330 m el camino es de la ciudad, y ahi ya anda la gente de la plaza
  // un puente o el fondo de un vado: la altura sale del medio de los dos ejes, para que la carreta se incline
  function viaja(c, dt) { hora += dt; const [s0, d] = cercano(c), lejos = d > VE + 20 || s0 < D0 - VE; for (const w of VIAJAN) {
      w.s += w.v * dt; let s = s0 + ((w.s - s0) % AM + AM * 1.5) % AM - AM / 2; const ver = !lejos && s > D0 && s < LARGO - 4 && Math.abs(s - s0) < VE + 40; if (w.b) w.b.fuera = !ver; if (w.h) w.h.fuera = !ver; w.o.visible = ver; if (!ver) continue;
      const g = Math.sign(w.v), l = w.lado; enCamino(s, p); const x = p.x - p.tz * g * l, z = p.z + p.tx * g * l, gx = p.tx * g, gz = p.tz * g, y0 = suelo(x - gx * 1, z - gz * 1), y1 = suelo(x + gx * 5, z + gz * 5), a = Math.atan2(gx, gz); w.gi = w.gi === undefined || Math.abs(w.sx - s) > 20 ? a : w.gi + Math.atan2(Math.sin(a - w.gi), Math.cos(a - w.gi)) * Math.min(1, dt * .8); w.sx = s;
      if (w.t === 'carreta') { w.o.position.set(x, y0 + (y1 - y0) / 6, z); w.o.rotation.set(-Math.atan2(y1 - y0, 6), w.gi, 0, 'YXZ'); for (const r of w.ruedas) r.rotation.x += Math.abs(w.v) * dt / 1.15; const hx = x + gx * 5.4 + gz * 1.75, hz = z + gz * 5.4 - gx * 1.75; w.h.caja.position.set(hx, suelo(hx, hz), hz); w.h.caja.rotation.y = w.gi; }
      else { w.o.position.set(x, suelo(x, z), z); w.o.rotation.y = w.gi; } } }
  return { cuerpos, VIAJAN, cuadro(c, dt) {
    if (Math.hypot(c.x - uL.x, c.z - uL.z) > 14) { reparte(c); uL.copy(c); } viaja(c, dt); let n = 0; for (const [i, s] of gs.entries()) { const t = hora * (.5 + (i % 5) * .09) + i * 2.4, k = Math.sin(t) > .25 ? Math.max(0, Math.sin(hora * 7 + i)) * .55 : 0; q4.setFromEuler(eu.set(k, s[2] + Math.sin(hora * .21 + i * 3) * .7, 0, 'YXZ')); m4.compose(v3.set(s[0], suelo(s[0], s[1]), s[1]), q4, e3.setScalar(.9 + s[3] * .25)).multiply(oG.matrixWorld); gal.setMatrixAt(n++, m4); } gal.count = n; gal.visible = n > 0; gal.instanceMatrix.needsUpdate = true;
  } };
}
