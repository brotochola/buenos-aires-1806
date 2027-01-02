// El candombe de los domingos, en el fondo de una casa del barrio del Tambor: tres tocan, dos parejas bailan y los demas miran, al lado de un fogon para templar los cueros.
// Donde, cuando y con que, y cuanto de eso es dato: docs/referencias/candombe.md
// La musica manda. La grabacion ya viene con la lista de sus golpes y sus pulsos (toque.json, que arma taller/toque.py): de cerca, cada mano cae cuando suena su golpe, y los que bailan pisan en el pulso.
// Con el juego andando no se crea nada: los golpes estan en listas de numeros, y las manos van entre posturas guardadas al cargar.
import * as THREE from '../../src/lib/three.js';
import { SITIO } from '../../src/rutas.js';
import { suelo } from '../../src/terreno.js';
import { materiaCosa, cargaTextura } from '../../src/dibujo/materia.js';
import { trae } from '../vida/partes.js';
import { clipsDe } from '../pulperia/posturas.js';
import { LUGAR, TOCAN, BAILAN, MIRAN } from './lugar.js';
import { ALTURAS, BRAZOS, alzar, lugarDe } from './gestos.js';
const { sin, cos, min, max, hypot, atan2, PI } = Math, LEJOS = 240, CERCA = 16, CUAL = ['macu', 'llamador', 'repicador'], GESTO = { macu: 'Tambor_Macu', llamador: 'Tambor_Llama', repicador: 'Tambor_Repica' }, corto = a => atan2(sin(a), cos(a));

export async function ponerCandombe({ esc, V, l = LUGAR, piso = suelo, cede = () => 0 }) {
  const aca = f => new URL(f, import.meta.url), [B, Q, fc, fn] = await Promise.all([trae(aca('tambores.bin')), fetch(aca('toque.json')).then(r => r.json()), cargaTextura(aca('tambores_c.webp')), cargaTextura(aca('tambores_n.webp'))]), G = new THREE.Group(); G.name = 'candombe'; G.visible = false; esc.add(G);
  const sl = sin(l.g), cl = cos(l.g), X = (a, b) => l.x + cl * a + sl * b, Z = (a, b) => l.z - sl * a + cl * b; // a: a lo largo del banco; b: hacia donde miran los que tocan
  // ---------- los tambores y el banco: una sola malla, en dos versiones ----------
  fc.colorSpace = THREE.SRGBColorSpace; fc.anisotropy = 8; fn.anisotropy = 4; const mat = materiaCosa(new THREE.MeshStandardMaterial({ name: 'tambor', map: fc, normalMap: fn, vertexColors: true, roughness: .78 }), { mugre: .12 }), m = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const pieza = (k, mt) => [k, mt], suelta = (a, b, g) => new THREE.Matrix4().makeRotationY(l.g + g).setPosition(X(a, b), piso(X(a, b), Z(a, b)), Z(a, b)), ALLI = TOCAN.map(([k, a, b, g]) => pieza(k, suelta(a, b, g).multiply(lugarDe(k)))); { const [, a, b] = TOCAN[1], c = TOCAN[2][1]; ALLI.push(pieza('banco', suelta((a + c) / 2, b - .06, 0))); }
  function una(v_) { // todas las piezas en una malla, con el cero en el lugar
    let np = 0, ni = 0; for (const [k] of ALLI) { np += B[k + v_ + '_p'].length / 3; ni += B[k + v_ + '_i'].length; } const P = new Float32Array(np * 3), N = new Float32Array(np * 3), U = new Float32Array(np * 2), C = new Float32Array(np * 3), I = new Uint32Array(ni); let p = 0, i = 0; const y0 = piso(l.x, l.z);
    for (const [k, mt] of ALLI) { const a = B[k + v_ + '_p'], b = B[k + v_ + '_n'], ix = B[k + v_ + '_i']; n3.getNormalMatrix(mt); U.set(B[k + v_ + '_u'], p * 2); C.set(B[k + v_ + '_c'], p * 3); for (let j = 0; j < ix.length; j++) I[i++] = ix[j] + p; for (let j = 0; j < a.length; j += 3, p++) { v.set(a[j], a[j + 1], a[j + 2]).applyMatrix4(mt); P[p * 3] = v.x - l.x; P[p * 3 + 1] = v.y - y0; P[p * 3 + 2] = v.z - l.z; v.set(b[j], b[j + 1], b[j + 2]).applyMatrix3(n3).normalize(); N[p * 3] = v.x; N[p * 3 + 1] = v.y; N[p * 3 + 2] = v.z; } }
    const g = new THREE.BufferGeometry(); for (const [k, x, d] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.BufferAttribute(x, d)); g.setIndex(new THREE.BufferAttribute(I, 1)); const o = new THREE.Mesh(g, mat); o.position.set(l.x, y0, l.z); o.castShadow = o.receiveShadow = true; G.add(o); return o;
  }
  const cerca = una(''), lejos = una('_lejos');

  // ---------- la musica: pulsos y golpes en listas de numeros ----------
  const dura = Q.dura, nP = Q.pulsos.length, pulsos = new Float32Array(nP + 1); pulsos.set(Q.pulsos); pulsos[nP] = dura + Q.pulsos[0]; let t = 0, kP = 0, pulso = 0; // pulso: en cual va, con decimales
  const golpes = CUAL.map(k => [0, 1].map(l => { const L = Q[k].filter(g => g[2] === l); return { t: Float32Array.from(L, g => g[0]), f: Float32Array.from(L, g => g[1]), n: L.length, i: 0 }; })); // de cada tambor, la mano izquierda y la derecha
  // a que altura va una mano: baja de golpe y cae justo cuando suena. Si falta mucho para el que sigue, espera apenas levantada
  function altura(H) {
    const T = H.t, n = H.n; if (H.i >= n || t < (H.i ? T[H.i - 1] : 0) - .001) H.i = 0; while (H.i < n && T[H.i] <= t) H.i++; const i = H.i, ant = i ? T[i - 1] : T[n - 1] - dura, sig = i < n ? T[i] : T[0] + dura, hueco = sig - ant, va = t - ant, falta = sig - t, f = H.f[i < n ? i : 0];
    if (hueco > .75) { const sube = min(1, va / .22), cae = max(0, 1 - falta / .34); return .22 * sube * sube * (3 - 2 * sube) * (falta < .09 ? falta / .09 : 1) + f * .75 * sin(PI * cae ** .8) * (cae > 0 ? 1 : 0); }
    return min(1, .22 + hueco * 1.15) * (.35 + .65 * f) * sin(PI * (va / hueco) ** .72);
  }

  // ---------- la gente ----------
  const nueva = (q, clip, a, b, g, mas) => { const s = V.extra(q, clip), x = X(a, b), z = Z(a, b); s.fuera = true; s.vel = 1; if (mas.i !== undefined) s.i = mas.i; if (mas.j !== undefined) s.j = mas.j; const p = { s, a, b, g: l.g + g, clip, corre: mas.corre || 0, sobre: null }; s.caja.position.set(x, piso(x, z), z); s.caja.rotation.y = p.g; return p; };
  const T = TOCAN.map(([k, a, b, g, i, j], n) => { const p = nueva('negro', GESTO[k], a, b, g, { i, j }); p.s.caja.scale.setScalar(1); p.k = k; p.manos = golpes[n]; return p; }), BA = BAILAN.map(([q, c, r, f, i, j]) => { const p = nueva(q, q === 'negra' ? 'Baila_Ella' : 'Baila_El', 0, 0, 0, { i, j, corre: f * 2 }); p.c = c; p.r = r; p.f = f; return p; }), MI = MIRAN.map(([q, c, a, b, i, j, corre]) => nueva(q, c, a, b, atan2(-a * .8, 2.6 - b), { i, j, corre })), TODOS = [...T, ...BA, ...MI];
  // las posturas de los brazos de los que tocan, de apoyadas a arriba: 3 huesos por brazo, 4 numeros por hueso
  const g = V.modelo('negro'); for (const p of T) { await cede(); const [c] = await clipsDe(g.scene, g.animations, ['Alza'], { lista: alzar(p.k), cede }), A = new Float32Array((ALTURAS + 1) * 6 * 4); ['_l', '_r'].forEach((l, s) => BRAZOS.forEach((h, b) => { const pista = c.tracks.find(t => t.name === `${h}${l}.quaternion`).values; for (let i = 0; i <= ALTURAS; i++) for (let e = 0; e < 4; e++) A[(i * 6 + s * 3 + b) * 4 + e] = pista[i * 4 + e]; })); p.A = A; p.h = new Float32Array(2); }
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), EX = new THREE.Vector3(1, 0, 0), deQuien = new WeakMap(), huesos = r => { let H = deQuien.get(r); if (!H) { H = ['_l', '_r'].flatMap(l => BRAZOS.map(b => r.getObjectByName(b + l))); H.push(r.getObjectByName('neck_01')); deQuien.set(r, H); } return H; };
  for (const p of T) p.s.posa = r => { // vida.js la llama despues de poner la animacion: aca las manos van a donde dicen los golpes
    const H = huesos(r), A = p.A; for (let s = 0; s < 2; s++) { const x = p.h[s] * ALTURAS, i = min(ALTURAS - 1, x | 0); for (let b = 0; b < 3; b++) { const o = (i * 6 + s * 3 + b) * 4; H[s * 3 + b].quaternion.fromArray(A, o).slerp(qb.fromArray(A, o + 24), x - i); } }
    const c = pulso - Math.floor(pulso); H[6].quaternion.multiply(qa.setFromAxisAngle(EX, .07 * cos(c * 2 * PI) * (p.k === 'llamador' ? 1 : .6))); };
  T.forEach((p, i) => { p.s.mira = null; p.con = { id: `c-tambor-negro_${i}_0`, n: -1, q: 'negro', rol: 'campo', b: p.s, w: { o: { visible: true } }, alto: i ? 1.22 : 1.02, cerca: 1.9, p: p.s.caja.position }; }); [...BA, ...MI].forEach((p, i) => { p.con = { id: `c-candombe${p.s.q === 'negra' ? 'ra' : ''}-${p.s.q}_${i}_0`, n: -1, q: p.s.q, rol: 'campo', s: p.s, w: { o: { visible: true }, p }, alto: 1.6, cerca: 1.55, p: p.s.caja.position }; });
  const hablan = TODOS.map(p => p.con), medio = new THREE.Vector3(X(0, 2.3), piso(l.x, l.z) + 1.2, Z(0, 2.3)), tambores = new THREE.Vector3(X(0, .3), piso(l.x, l.z) + .7, Z(0, .3)); let esta = false, hay = false;

  // en cada cuadro, antes de V.actualiza. yo: los pies del que juega
  function cuadro(dt, ojo, yo) {
    const d = hypot(ojo.x - l.x, ojo.z - l.z), si = esta && d < LEJOS; if (si !== hay) { hay = si; G.visible = si; for (const p of TODOS) p.s.fuera = !si; } t = V.tiempo % dura; if (!si) return false;
    cerca.visible = d < CERCA; lejos.visible = !cerca.visible;
    // en que pulso va. Entre uno y otro se avanza parejo: los que bailan siguen al que toca si se apura o se demora
    if (kP >= nP || t < pulsos[kP] - .5) kP = 0; while (kP < nP && t >= pulsos[kP + 1]) kP++; pulso = kP + (t - pulsos[kP]) / (pulsos[kP + 1] - pulsos[kP]); if (pulso < 0) pulso += nP;
    for (let i = 0; i < T.length; i++) { const p = T[i]; p.h[0] = altura(p.manos[0]); p.h[1] = altura(p.manos[1]); p.s.mira = p.s.habla ? null : (pulso / 8 + i * .7) % 3 < 1.2 ? medio : null; }
    // las parejas giran despacio, una frente a la otra, sin tocarse
    for (let i = 0; i < BA.length; i++) { const p = BA[i], s = p.s, [cx, cz] = p.c; if (s.habla) { mira(p, yo, dt); continue; } const a = p.f * PI + pulso / nP * 2 * PI * p.r[1] + .25 * sin(pulso / 8 * PI), r = p.r[0] + .12 * sin(pulso / 4 * PI), x = X(cx + sin(a) * r, cz + cos(a) * r), z = Z(cx + sin(a) * r, cz + cos(a) * r); p.g = l.g + a + PI; const k = 1 - Math.exp(-dt * 4); s.caja.position.x += (x - s.caja.position.x) * k; s.caja.position.z += (z - s.caja.position.z) * k; s.caja.position.y = piso(s.caja.position.x, s.caja.position.z); gira(p, p.g, dt); }
    for (let i = 0; i < MI.length; i++) { const p = MI[i]; if (p.s.habla) mira(p, yo, dt); else { gira(p, p.g, dt); p.s.mira = (pulso / 6 + i * .37) % 2 < 1 ? tambores : medio; } }
    for (let i = 0; i < TODOS.length; i++) { const p = TODOS[i], s = p.s; if (s.habla && !p.k) { s.vel = 1; continue; } if (s.clip !== p.clip) V.clip(s, p.clip); const N = p.k ? 4 : 8; V.va(s, (pulso + p.corre) / N % 1); }
    return true;
  }
  const gira = (p, g, dt) => { const o = p.s.caja.rotation, e = corto(g - o.y); o.y += max(-3 * dt, min(3 * dt, e)); }, mira = (p, yo, dt) => gira(p, atan2(yo.x - p.s.caja.position.x, yo.z - p.s.caja.position.z), dt);
  return { G, T, BA, MI, TODOS, cuadro, l, tambores, Q, golpes, altura, hablan: () => hay ? hablan : [], turno(si) { esta = si; }, get hay() { return hay; }, get suena() { return esta; }, get t() { return t; }, get pulso() { return pulso; }, set reloj(x) { t = x; } };
}
