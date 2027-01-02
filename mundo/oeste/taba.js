// La taba, al lado de las pulperias de campo: dos que tiran por turno, el que junta las apuestas y los que miran y apuestan.
// Se juega asi (docs/referencias/taba.md): el "queso" es un cuadro de tierra mojada con una raya al medio. Cada uno tira desde su punta y el hueso tiene que pasar la raya. Si queda con la cara hundida para arriba es suerte, y gana;
// del otro lado es culo, y pierde; de costado no vale. El que sabe la tira de vuelta y media, girando para atras, y la clava. El otro camina hasta el hueso, lo junta, vuelve a su lugar y tira el.
// Los gestos se arman al cargar (taba_gestos.js) y son animaciones como las demas. El hueso va en la mano, despues por el aire, y al caer se clava o da unos tumbos.
import * as THREE from '../../src/lib/three.js';
import { suelo } from '../../src/terreno.js';
import { materiaCosa, tex } from '../../src/dibujo/materia.js';
import { datos, enCasa, delCasco } from './campo.js';
import { SUELTA, JUNTA } from './taba_gestos.js';
const { sin, cos, min, max, abs, hypot, atan2, PI, random } = Math, corto = a => atan2(sin(a), cos(a)), az = (a, b) => a + random() * (b - a);
const MITAD = 4.9, ANCHO = 1.5, LARGO = 2.7, VE = 215; // de la raya a cada tirador; el queso; y de ahi para afuera no se dibuja
// quien es, donde se para (a lo largo y al costado, desde la raya) y que hace mientras espera. Los dos primeros tiran, el tercero es el canchero
const GENTE = [['paisano', -MITAD, 0, 'Idle_Loop', 0], ['negro', MITAD, 0, 'Idle_Loop', 1], ['hombre', .5, -1.5, 'Taba_Rodilla', 2], ['paisano', -1.35, 1.95, 'Idle_Talking_Loop', 2], ['hombre', -.35, 2.45, 'Idle_Talking_Loop', 1], ['paisano', 1.5, 2.05, 'Idle_Loop', 3], ['negro', -1.7, -2.15, 'Idle_Loop', 0], ['hombre', 2.35, -2.0, 'Idle_Talking_Loop', 3]];
let L = null; // las canchas: al costado de cada pulperia, a lo largo de la pared
export const canchas = () => L ??= datos().lugares.filter(l => l.t === 'pulperia' && l.m[0] < 20 && !delCasco(...l.p)).map(l => { const c = enCasa(l.p[0], l.p[1], 0), s = sin(c.g), k = cos(c.g), d = c.f / 2 + 2.6, w = c.l / 2 + 6.4; return { x: c.x + s * d + k * w, z: c.z + k * d - s * w, g: c.g }; });
export const enCancha = (x, z, mas = 0) => canchas().some(l => { const s = sin(l.g), k = cos(l.g), a = (x - l.x) * s + (z - l.z) * k, b = (x - l.x) * k - (z - l.z) * s; return abs(a) < MITAD + 1 + mas && abs(b) < 2.9 + mas; }); // ahi no crece pasto

// el hueso del garron de un buey: dos rodillos, uno en cada punta, una cara hundida (suerte) y otra lisa (culo). En metros; z = a lo largo, y = para arriba cuando sale suerte
function hazHueso() {
  const g = new THREE.BoxGeometry(2, 2, 2, 20, 16, 28), p = g.attributes.position, C = new Float32Array(p.count * 3), v = new THREE.Vector3(), b = (x, a) => Math.exp(-((x / a) ** 2));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = (abs(v.x) ** 4 + abs(v.y) ** 4 + abs(v.z) ** 4) ** .25, x = v.x / q, y = v.y / q, z = v.z / q, punta = abs(z) ** 1.6, polea = b(x, .32) * punta, arriba = max(0, y), abajo = max(0, -y), pozo = arriba * b(x, .55) * b(z, .46), oreja = b(x - .62, .3) * b(z + .6, .35) * arriba;
    v.set(x * (.0200 + .0045 * punta) * (1 - .15 * b(z, .36)) + .0022 * sin(z * 2.6), y * (.0158 + .0050 * punta) - .0085 * pozo - y * .0062 * polea + .0030 * oreja + .0036 * abajo * b(z, .55), z * (.0345 - .0055 * b(x, .30) * (1 - y * y * .5)) + .0012 * x);
    // hueso viejo y manoseado: amarillento, gastado en lo que sobresale, y oscuro en los huecos, donde se le junta el barro
    const veta = .5 + .5 * sin(x * 7 + 3 * sin(z * 5 + y * 4)) * sin(z * 9 + 2 * sin(y * 6 + x * 3)), m = min(1, pozo * .95 + polea * .8 + .5 * b(z, .28) * abs(x) ** 3 + .35 * abajo * b(z, .4) + .26 * veta * veta); C.set([.56 - .44 * m, .41 - .335 * m, .205 - .170 * m], i * 3); p.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
// los poros y las rayitas del hueso
function hazPoros() {
  const c = new OffscreenCanvas(128, 128), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(60,38,18,${az(.10, .55)})`; x.beginPath(); x.ellipse(random() * 128, random() * 128, az(.3, 1.1), az(.5, 2.6), az(-.3, .3), 0, 7); x.fill(); }
  for (let i = 0; i < 40; i++) { x.strokeStyle = random() < .5 ? 'rgba(70,44,20,.25)' : 'rgba(255,246,220,.5)'; x.lineWidth = az(.4, 1.1); const X = random() * 128, Y = random() * 128; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + az(-4, 4), Y + az(6, 14), X + az(-6, 6), Y + az(14, 34)); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// el queso: tierra mojada, con la raya, los pozos de los tiros que se clavaron y los bordes comidos
function hazBarro() {
  const w = 512, h = 922, c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }), m = w / ANCHO, mancha = (X, Y, r, col) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); };
  x.fillStyle = '#463218'; x.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) mancha(random() * w, random() * h, az(10, 70), random() < .55 ? 'rgba(38,26,18,.16)' : 'rgba(112,86,48,.14)');
  for (let i = 0; i < 70; i++) { const X = az(.12, .88) * w, Y = h / 2 + (random() < .5 ? -1 : 1) * az(.12, 1.05) * m, a = random() * 7, r = az(7, 13); x.save(); x.translate(X, Y); x.rotate(a); x.scale(1, 1.7); mancha(0, 0, r, 'rgba(24,15,10,.62)'); x.strokeStyle = 'rgba(128,100,62,.13)'; x.lineWidth = 2; x.beginPath(); x.arc(-1, -2, r * .8, 2.4, 5.2); x.stroke(); x.restore(); }
  for (const [o, col, an] of [[3, 'rgba(136,106,64,.42)', 4], [0, 'rgba(22,14,9,.80)', 6]]) { x.strokeStyle = col; x.lineWidth = an; x.beginPath(); for (let X = 0; X <= w; X += 8) x.lineTo(X, h / 2 + o + sin(X * .05) * 1.5 + az(-1, 1)); x.stroke(); }
  const D = x.getImageData(0, 0, w, h), d = D.data, on = Array.from({ length: 9 }, () => [random() * 7, az(3, 17)]), come = a => on.reduce((s, [f, k]) => s + sin(a * k + f) / k, 0); // los bordes no son derechos
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = (i + .5) / w * 2 - 1, v = (j + .5) / h * 2 - 1, r = (abs(u) ** 5 + abs(v) ** 7) ** (1 / 6) + .10 * come(atan2(v, u) * 2); d[(j * w + i) * 4 + 3] = 255 * max(0, min(1, (1 - r) * 9)) * .96; }
  x.putImageData(D, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function ponerTaba({ esc, V }) {
  const G = new THREE.Group(); G.visible = false; G.name = 'taba'; esc.add(G);
  const hueso = new THREE.Mesh(hazHueso(), materiaCosa(new THREE.MeshStandardMaterial({ name: 'hueso', map: hazPoros(), vertexColors: true, roughness: .55 }), { mugre: .35 })); hueso.castShadow = hueso.receiveShadow = true; hueso.userData.mueve = .4; hueso.rotation.order = 'YXZ'; hueso.scale.setScalar(1.12); G.add(hueso);
  const gb = new THREE.PlaneGeometry(ANCHO, LARGO, 8, 14).rotateX(-PI / 2), mb = new THREE.MeshStandardMaterial({ name: 'barro', map: hazBarro(), roughness: .88, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), barro = new THREE.Mesh(gb, materiaCosa(mb, { mugre: 0 })); barro.receiveShadow = true; barro.renderOrder = 1; G.add(barro);
  const T = GENTE.map(([q, a, b, reposo], i) => { const s = V.extra(q, reposo); s.fuera = true; s.solido = false; /* su cuerpo va con los que viajan (habitantes.js) */ s.i = GENTE[i][4]; const p = { s, a, b, reposo, quiere: reposo, hace: 0, cola: null, apuesta: 0, g: 0, g0: 0, o: { visible: true } }; p.con = { id: `c-taba-${q}_${i}_0`, n: -1, q, rol: 'campo', s, w: p, alto: 1.6, cerca: 1.55, p: s.caja.position }; return p; });
  let l = null, estado = 'prepara', t = 0, dura = 2, reloj = 0, tira = 0, mano = null, tiros = 0; const S = { suerte: 0, culo: 0, nada: 0 }, de = new THREE.Vector3(), cae = new THREE.Vector3(), fin = new THREE.Vector3(), w = new THREE.Vector3(); let TV = 1, vy = 0, f0 = 0, tumbos = 0, ladea = 0, sale = ''; const ojo = { x: 1e9, z: 0 };
  const P = (a, b) => [l.x + sin(l.g) * a + cos(l.g) * b, l.z + cos(l.g) * a - sin(l.g) * b], pasa = e => { estado = e; t = 0; }, pon = (p, x, z) => p.s.caja.position.set(x, suelo(x, z), z), gira = (p, g, dt, v = 3.2) => { const e = corto(g - p.g); p.g += max(-v * dt, min(v * dt, e)); return abs(e) < .03; };
  const gesto = (p, n, dura) => { V.gesto(p.s, n); p.hace = dura; p.cola = null; }, luego = (p, n, dura, falta) => { p.cola = { n, dura, a: reloj + falta }; }, enLaMano = p => { V.donde(p.s, 'puño', w).multiplyScalar(p.s.caja.scale.x).applyAxisAngle(THREE.Object3D.DEFAULT_UP, p.g).add(p.s.caja.position); return w; };
  function muda(c) { // a cada pulperia se mudan los mismos: de una no se ve la otra
    l = c; G.visible = !!c; for (const p of T) { p.s.fuera = !c; p.hace = 0; p.cola = null; p.quiere = p.reposo; } if (!c) return; for (const [i, p] of T.entries()) { const [x, z] = P(p.a, p.b); pon(p, x, z); p.g0 = p.g = l.g + (i < 2 ? i * PI : atan2(-p.b, -p.a * .6)); p.s.caja.rotation.y = p.g; }
    const y = suelo(c.x, c.z), a = gb.attributes.position; barro.position.set(c.x, y, c.z); barro.rotation.y = c.g; for (let i = 0; i < a.count; i++) a.setY(i, suelo(...P(a.getZ(i), a.getX(i))) - y + .012); a.needsUpdate = true; gb.computeVertexNormals(); gb.computeBoundingSphere(); mano = T[tira]; pasa('prepara'); dura = 1.5;
  }
  // camina hasta un punto, doblando como dobla uno, y espera si el que juega se le para adelante. Devuelve si llego
  function camina(p, x, z, dt) { const o = p.s.caja.position, dx = x - o.x, dz = z - o.z, d = hypot(dx, dz), v = V.paso(p.s, 'Walk_Loop'); if (d < .04) { p.anda = false; return true; } const ex = ojo.x - o.x, ez = ojo.z - o.z; if (hypot(ex, ez) < .95 && ex * dx + ez * dz > 0) { p.anda = false; return false; } const g = atan2(dx, dz), e = corto(g - p.g); p.anda = true; if (abs(e) > 1.2 && d > .3) { p.anda = abs(e) < 2; gira(p, g, dt, 4.2); return false; } gira(p, g, dt, 5); const m = min(d, v * dt * (d < .35 ? max(.35, d / .35) : 1)); pon(p, o.x + dx / d * m, o.z + dz / d * m); return false; }
  const reaccionan = () => { const gana = sale === 'suerte' ? tira : sale === 'culo' ? 1 - tira : -1; if (gana < 0) return; for (const [i, p] of T.entries()) { const bien = i < 2 ? i === gana : p.apuesta === gana; if (i === 2 || i > 2 && random() < .22) continue; bien ? luego(p, 'Taba_Festeja', 2.5, az(.02, .35)) : luego(p, 'Taba_Lamenta', 2.9, az(.15, .6)); } };
  const miran = si => { for (const [i, p] of T.entries()) if (i > 2) p.quiere = si && (i * 7 + tiros) % 4 ? 'Taba_Mira' : p.reposo; };

  function cuadro(dt, yo, volando, cam, noche) {
    let c = null; if (!noche) for (const q of canchas()) if (hypot(q.x - cam.x, q.z - cam.z) < VE) c = q; if (c !== l) muda(c); if (!l) return; dt = min(dt, .05); t += dt; reloj += dt; ojo.x = volando ? 1e9 : yo.x; ojo.z = yo.z;
    const Q = T[tira], O = T[1 - tira], sg = tira ? -1 : 1, charla = T.some(p => p.s.habla), a = (yo.x - l.x) * sin(l.g) + (yo.z - l.z) * cos(l.g), b = (yo.x - l.x) * cos(l.g) - (yo.z - l.z) * sin(l.g), estorba = !volando && abs(b) < .9 && abs(a) < MITAD + .6, h = hueso.position; O.anda = false;
    if (estado === 'prepara') { if (charla || estorba) t = min(t, dura - .6); if (t > dura - .5) miran(true); if (t > dura) { for (const p of T) p.apuesta = random() < .5 ? 0 : 1; gesto(Q, 'Taba_Tira', 4.0); pasa('tira'); } } // si uno se para en el medio, espera a que se corra
    else if (estado === 'tira') { if (Q.s.habla) { Q.hace = 0; pasa('prepara'); } else if (V.momento(Q.s) >= SUELTA) { // de vuelta y media, para atras
      de.copy(enLaMano(Q)); const r = random(); sale = r < .44 ? 'suerte' : r < .80 ? 'culo' : 'nada'; tumbos = random() < .55 ? 0 : 1 + (random() < .4); const lejos = az(.25, .95), [x, z] = P(sg * lejos, az(-.38, .38)), va = tumbos * az(.13, .19), g = l.g + tira * PI; cae.set(x, suelo(x, z) + .024, z); fin.set(x + sin(g) * va, 0, z + cos(g) * va); fin.y = suelo(fin.x, fin.z) + .022;
      TV = az(.90, 1.04); vy = (cae.y - de.y + 4.905 * TV * TV) / TV; ladea = sale === 'nada' ? (random() < .5 ? -1 : 1) * 1.45 : az(-.12, .12); f0 = (sale === 'culo' ? PI : 0) - tumbos * PI + az(-.14, .14); hueso.rotation.set(f0 + 3 * PI, g, 0); mano = null; tiros++; S[sale]++; pasa('vuela'); } }
    else if (estado === 'vuela') { const k = min(1, t / TV), s = k * TV; h.lerpVectors(de, cae, k); h.y = de.y + vy * s - 4.905 * s * s; hueso.rotation.x = f0 + 3 * PI * (1 - k); hueso.rotation.z = ladea * max(0, k - .6) * (tumbos ? .6 : 2.5); if (k === 1) pasa('rueda'); }
    else if (estado === 'rueda') { const d = .30 * tumbos, k = d ? min(1, t / d) : 1, e = 1 - (1 - k) ** 1.6; h.lerpVectors(cae, fin, e); if (tumbos) h.y += .075 * abs(sin(k * PI * tumbos)) * (1 - .6 * k); hueso.rotation.x = f0 + tumbos * PI * e; hueso.rotation.z = ladea * (tumbos ? .6 * .4 + (1 - .6 * .4) * e : 1); if (k === 1) { pasa('queda'); reaccionan(); } }
    else if (estado === 'queda') { if (t > (sale === 'nada' ? 1.3 : 3.1) && !O.hace && !O.cola && !O.s.habla) { miran(false); pasa('va'); } }
    else if (estado === 'va') { if (!O.s.habla) { const g = l.g + (1 - tira) * PI, e = O.s.caja.scale.x; if (camina(O, h.x - (sin(g) * .408 - cos(g) * .055) * e, h.z - (cos(g) * .408 + sin(g) * .055) * e, dt) && gira(O, g, dt)) { gesto(O, 'Taba_Junta', 2.25); pasa('junta'); } } } // se para donde la mano le llega justo
    else if (estado === 'junta') { if (O.s.habla) { O.hace = 0; if (!mano) pasa('va'); } const m = V.momento(O.s); if (!mano && m >= JUNTA) mano = O; if (!O.hace && !O.s.habla) pasa('vuelve'); }
    else if (estado === 'vuelve') { if (!O.s.habla) { const [x, z] = P(O.a, O.b); if (camina(O, x, z, dt) && gira(O, O.g0, dt)) { tira = 1 - tira; dura = az(1.6, 3.2); pasa('prepara'); } } }
    for (const p of T) { const s = p.s; if (s.habla) { p.hace = 0; p.cola = null; gira(p, atan2(yo.x - s.caja.position.x, yo.z - s.caja.position.z), dt, 3); }
      else { if (p.cola && reloj >= p.cola.a) gesto(p, p.cola.n, p.cola.dura); if (p.hace && V.momento(s) >= p.hace) p.hace = 0; if (!p.hace) { s.para = null; V.clip(s, p.anda ? 'Walk_Loop' : p.quiere); } if (p !== O || !/va|vuelve|junta/.test(estado)) gira(p, p.g0, dt, 2); }
      s.caja.rotation.y = p.g; s.mira = /vuela|rueda/.test(estado) || estado === 'queda' && t < 1.4 || estado === 'tira' && p !== Q ? h : null; }
    if (mano) { h.copy(enLaMano(mano)); hueso.rotation.set(-.4, mano.g, .2); } hueso.visible = hypot(h.x - cam.x, h.z - cam.z) < 45;
  }
  return { cuadro, T, hueso, G, S, hablan: () => l ? T.map(p => p.con) : [], get estado() { return estado; }, get lugar() { return l; }, get mano() { return mano; }, get tiros() { return tiros; }, get tira() { return tira; } };
}
