// El cuerpo como un muñeco: once piezas con peso, unidas en las articulaciones, que caen con la fisica. Lo usa quien se choca corriendo contra algo.
// pose: de cada pieza, donde esta su articulacion y como esta girada (x, y, z, qx, qy, qz, qw), en el mundo. Entra la del dibujo en el momento del golpe y sale la del muñeco en cada paso.
// Los topes de cada articulacion son resortes: se dobla libre hasta ahi, y mas alla empuja para volver. El cuerpo ademas se ataja un poco (TONO), si no cae como un trapo.
// pieza: hueso que la gira, hueso donde se articula, de cual cuelga, kilos, y los topes en grados [x, y, z]: x dobla hacia atras (+) o adelante (-), contados desde la postura de reposo, con los brazos a medio abrir y el codo doblado
export const PIEZAS = [
  ['pelvis', 'pelvis', -1, 13, null],
  ['spine_03', 'spine_01', 0, 26, [[-18, 48], [-22, 22], [-20, 20]]],
  ['head', 'neck_01', 1, 5, [[-28, 38], [-40, 40], [-24, 24]]],
  ['upperarm_l', 'upperarm_l', 1, 2.4, [[-115, 50], [-90, 35], [-46, 110]]], ['lowerarm_l', 'lowerarm_l', 3, 1.8, [[-75, 36], [-65, 31], [-20, 20]]],
  ['upperarm_r', 'upperarm_r', 1, 2.4, [[-115, 50], [-35, 90], [-110, 46]]], ['lowerarm_r', 'lowerarm_r', 5, 1.8, [[-75, 36], [-31, 65], [-20, 20]]],
  ['thigh_l', 'thigh_l', 0, 8, [[-112, 22], [-25, 25], [-14, 38]]], ['calf_l', 'calf_l', 7, 4.4, [[-1, 132], [-6, 6], [-5, 5]]],
  ['thigh_r', 'thigh_r', 0, 8, [[-112, 22], [-25, 25], [-38, 14]]], ['calf_r', 'calf_r', 9, 4.4, [[-1, 132], [-6, 6], [-5, 5]]],
];
const N = PIEZAS.length, G = Math.PI / 180, GRUPO = 0x4000bfff, TONO = [0, 14, 5, 2.2, 1.4, 2.2, 1.4, 9, 5, 9, 5], TOPE = [0, 260, 70, 34, 22, 34, 22, 150, 90, 150, 90], FRENA = [0, 9, 1.6, .5, .28, .5, .28, 3.2, 1.5, 3.2, 1.5], GIRO = [.1, .15, .04, .03, .025, .03, .025, .09, .05, .09, .05], NADA = { x: 0, y: 0, z: 0 }; // GIRO: inercia de mas. Un antebrazo casi no cuesta girarlo sobre su eje, y sin esto los resortes lo hacen temblar.  resortes en N·m por radian, y cuanto frenan
// reposo: de cada hueso [x, y, z, qx, qy, qz, qw] con el cuerpo de frente a +z (proezas.json)
export function creaMuneco(RAPIER, mundo, reposo) {
  const C = RAPIER.ColliderDesc, pose = new Float32Array(N * 7), L = [], Q0 = new Float64Array(N * 4), D = new Float64Array(N * 4), W = new Float64Array(N * 3), v = { x: 0, y: 0, z: 0 }, q4 = { x: 0, y: 0, z: 0, w: 1 }, o = new Float64Array(4), r3 = new Float64Array(3);
  const M = { pose, t: 0, activo: false, vel: 0, quieto: 0, listo: false, empieza, paso, termina, boca: 0, rumbo: 0, x: 0, y: 0, z: 0 }; // boca: 1 boca arriba, -1 boca abajo. rumbo: hacia donde apunta la cabeza
  const gira = (A, i, s, x, y, z) => { const ax = A[i] * s, ay = A[i + 1] * s, az = A[i + 2] * s, w = A[i + 3], tx = 2 * (ay * z - az * y), ty = 2 * (az * x - ax * z), tz = 2 * (ax * y - ay * x); r3[0] = x + w * tx + ay * tz - az * ty; r3[1] = y + w * ty + az * tx - ax * tz; r3[2] = z + w * tz + ax * ty - ay * tx; };
  const local = (i, x, y, z) => { const p = reposo[PIEZAS[i][1]]; gira(Q0, i * 4, -1, x - p[0], y - p[1], z - p[2]); return { x: r3[0], y: r3[1], z: r3[2] }; }; // un punto del cuerpo en reposo, visto desde la pieza
  PIEZAS.forEach((p, i) => { for (let k = 0; k < 4; k++) Q0[i * 4 + k] = reposo[p[0]][3 + k]; });
  const palo = (i, a, b, r, kg) => { const A = local(i, ...a), B = local(i, ...b), d = { x: B.x - A.x, y: B.y - A.y, z: B.z - A.z }, l = Math.hypot(d.x, d.y, d.z), h = Math.max(.01, l / 2 - r * .6); let x = d.z / l, z = -d.x / l, w = 1 + d.y / l; if (w < 1e-4) { x = 1; z = w = 0; } const n = Math.hypot(x, z, w); return C.capsule(h, r).setTranslation((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2).setRotation({ x: x / n, y: 0, z: z / n, w: w / n }).setMass(kg).setFriction(.9).setRestitution(.05).setCollisionGroups(GRUPO); };
  const en = (n, x = 0, y = 0, z = 0) => { const p = reposo[n]; return [p[0] + x, p[1] + y, p[2] + z]; }, cae = (a, b, u) => a.map((c, i) => c + (b[i] - c) * u);
  const FORMAS = [[[en('thigh_l'), en('thigh_r'), .115, 1]], [[en('spine_01', 0, .06), en('neck_01', 0, -.1), .135, .75], [en('upperarm_l', -.03), en('upperarm_r', .03), .075, .25]], [[en('head', 0, .04, .02), en('head', 0, .13, .02), .1, 1]],
    ...['l', 'r'].map(l => [[en('upperarm_' + l), en('lowerarm_' + l), .048, 1]]).flatMap((f, k) => { const l = 'lr'[k], a = en('lowerarm_' + l), b = en('hand_' + l); return [f, [[a, cae(a, b, 1.35), .04, 1]]]; }),
    ...['l', 'r'].flatMap(l => [[[en('thigh_' + l), en('calf_' + l), .07, 1]], [[en('calf_' + l), en('foot_' + l), .052, .8], [en('foot_' + l, 0, -.03), en('ball_' + l, 0, .01), .042, .2]]])];
  PIEZAS.forEach((p, i) => { const b = mundo.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(.15).setAngularDamping(.9).setCcdEnabled(i < 3).setAdditionalMassProperties(.1, NADA, { x: GIRO[i], y: GIRO[i], z: GIRO[i] }, { x: 0, y: 0, z: 0, w: 1 }).setEnabled(false)); for (const [a, c, r, k] of FORMAS[i]) mundo.createCollider(palo(i, a, c, r, p[3] * k), b); L.push(b);
    if (p[2] >= 0) { const c = reposo[p[1]]; mundo.createImpulseJoint(RAPIER.JointData.spherical(local(p[2], c[0], c[1], c[2]), { x: 0, y: 0, z: 0 }), L[p[2]], b, true); } });
  // arranca con la postura que hay en `pose`, a la velocidad que traia (vx, vy, vz). sube: la cabeza y el pecho siguen de largo y las piernas se frenan, o al reves
  function empieza(vx, vy, vz, nx, nz, al) {
    M.activo = true; M.t = M.quieto = 0; M.listo = false;
    for (let i = 0; i < N; i++) { const b = L[i], k = i * 7; b.setEnabled(true); v.x = pose[k]; v.y = pose[k + 1]; v.z = pose[k + 2]; b.setTranslation(v, true); q4.x = pose[k + 3]; q4.y = pose[k + 4]; q4.z = pose[k + 5]; q4.w = pose[k + 6]; b.setRotation(q4, true); const u = al * (i === 1 || i === 2 ? 1.5 : i > 6 ? -.25 : .8); v.x = vx * (1 - .9 * Math.abs(nx)) + nx * u; v.y = vy + .5; v.z = vz * (1 - .9 * Math.abs(nz)) + nz * u; b.setLinvel(v, true); v.x = v.y = v.z = 0; b.setAngvel(v, true); b.resetForces(false); }
  }
  function lee() { for (let i = 0; i < N; i++) { const k = i * 7, p = L[i].translation(), q = L[i].rotation(); pose[k] = p.x; pose[k + 1] = p.y; pose[k + 2] = p.z; pose[k + 3] = q.x; pose[k + 4] = q.y; pose[k + 5] = q.z; pose[k + 6] = q.w; } }
  // antes de mundo.step(): los resortes. Lo que gira cada pieza desde el reposo, comparado con la de la que cuelga
  function paso(dt) {
    if (!M.activo) return; M.t += dt; lee(); let vel = 0;
    for (let i = 0; i < N; i++) { const k = i * 4; for (let j = 0; j < 4; j++) o[j] = pose[i * 7 + 3 + j]; const a = o[0], b = o[1], c = o[2], d = o[3], x = -Q0[k], y = -Q0[k + 1], z = -Q0[k + 2], w = Q0[k + 3]; D[k] = d * x + a * w + b * z - c * y; D[k + 1] = d * y - a * z + b * w + c * x; D[k + 2] = d * z + a * y - b * x + c * w; D[k + 3] = d * w - a * x - b * y - c * z; const g = L[i].angvel(); W[i * 3] = g.x; W[i * 3 + 1] = g.y; W[i * 3 + 2] = g.z; const l = L[i].linvel(); vel = Math.max(vel, Math.hypot(l.x, l.y, l.z)); }
    const floja = Math.max(.25, 1 - M.t * .7);
    for (let i = 1; i < N; i++) { const p = PIEZAS[i][2], T = PIEZAS[i][4], k = i * 4; { const A = D, a = p * 4, ax = -A[a], ay = -A[a + 1], az = -A[a + 2], aw = A[a + 3], bx = A[k], by = A[k + 1], bz = A[k + 2], bw = A[k + 3]; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; }
      const s = o[3] < 0 ? -1 : 1, h = Math.hypot(o[0], o[1], o[2]), a = h < 1e-6 ? 0 : 2 * Math.atan2(h, o[3] * s) * s / h; let fx = 0, fy = 0, fz = 0;
      for (let e = 0; e < 3; e++) { const g = o[e] * a, lo = T[e][0] * G, hi = T[e][1] * G, f = (g < lo ? lo - g : g > hi ? hi - g : 0) * TOPE[i] + (ATAJA[i][e] - g) * TONO[i] * floja; if (e === 0) fx = f; else if (e === 1) fy = f; else fz = f; }
      gira(D, p * 4, 1, fx, fy, fz); const c = FRENA[i], tx = (r3[0] - c * (W[i * 3] - W[p * 3])) * dt, ty = (r3[1] - c * (W[i * 3 + 1] - W[p * 3 + 1])) * dt, tz = (r3[2] - c * (W[i * 3 + 2] - W[p * 3 + 2])) * dt;
      v.x = tx; v.y = ty; v.z = tz; L[i].applyTorqueImpulse(v, true); v.x = -tx; v.y = -ty; v.z = -tz; L[p].applyTorqueImpulse(v, true); }
    M.quieto = vel < 1 ? M.quieto + dt : 0; M.vel = vel; M.listo = M.t > .8 && M.quieto > .12 || M.t > 1.7; M.x = pose[0]; M.y = pose[1]; M.z = pose[2]; gira(D, 4, 1, 0, 0, 1); M.boca = r3[1] >= 0 ? 1 : -1; M.rumbo = Math.atan2(pose[14] - pose[0], pose[16] - pose[2]);
  }
  function termina() { if (!M.activo) return; lee(); M.activo = false; for (const b of L) b.setEnabled(false); }
  return M;
}
// hacia donde tira el cuerpo mientras cae: los brazos adelante y las piernas apenas dobladas, en radianes desde el reposo
const ATAJA = [null, [.25, 0, 0], [.3, 0, 0], [-.6, -.2, -.2], [-.25, -.2, 0], [-.6, .2, .2], [-.25, .2, 0], [-.45, 0, .1], [.6, 0, 0], [-.3, 0, -.1], [.5, 0, 0]];
