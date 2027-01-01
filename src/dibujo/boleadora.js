// Las boleadoras dibujadas: tres bolas forradas en cuero y tres sogas trenzadas que se doblan en cada cuadro. Donde estan las bolas lo dice la fisica (src/boleo.js) en la columna `bolas`; aca se completa la soga entre el nudo y cada una.
// Hay dos juegos iguales: el de la mano, medido desde los ojos, y el que vuela por el mundo. Nunca se ven los dos a la vez.
// PROVISORIO: la forma sigue las del Museo Historico Nacional (docs/referencias/armas.md). Cuando este el modelo de Blender se cambian las mallas; el movimiento queda.
import * as THREE from '../lib/three.js';
import { suave, clamp } from '../datos.js';
import { SOGAS, RB } from '../boleo.js';
import { E } from '../../mundo/armas/manejo.js';
const M = 56, LADOS = 9, GRUESO = .0058, PI2 = Math.PI * 2, CUELLO = .066, TAM = [.84, 1, 1.03]; // la manija es mas chica
const az = (i, s) => { const q = Math.sin(i * 127.1 + s * 311.7) * 43758.5; return q - Math.floor(q); };
function foto(w, h, pinta) { const D = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = pinta(i / w, j / h), o = (j * w + i) * 4; for (let e = 0; e < 3; e++) D[o + e] = clamp(c[e], 0, 1) * 255; D[o + 3] = 255; } const t = new THREE.DataTexture(D, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; }
const red = (x, y, s, n) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), v = (p, q) => az((((p % n) + n) % n) * 57 + (((q % n) + n) % n), s); return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b; };

export function ponerBoleadoras(materia) {
  // la soga: cabos retorcidos, con la sombra en la juntura. El cuero: manchado, y oscuro en los pliegues del cuello
  const tSoga = foto(48, 64, (u, v) => { const k = (((u * 3 + v) % 1) + 1) % 1, c = Math.pow(Math.sin(k * Math.PI), .6), h = .86 + .14 * az(Math.floor((u * 3 + v) * 40), 4); return [(.20 + .80 * c) * h, (.17 + .80 * c) * h, (.12 + .76 * c) * h]; });
  const tBola = foto(256, 256, (u, v) => { const n = red(u * 6, v * 6, 1, 6) * .6 + red(u * 17, v * 17, 2, 17) * .4, p = suave(.66, .86, v) * (1 - suave(.97, 1, v)), g = 1 - p * .55 * Math.pow(Math.abs(Math.sin(u * PI2 * 9 + n * 2)), 2), k = (.55 + .45 * n) * g * (red(u * 9 + 3, v * 9, 7, 9) > .86 ? .7 : 1); return [k, k * .95, k * .84]; });
  const mSoga = materia('culata', new THREE.Color(.33, .21, .09), '#b8452a', { suelto: 1, alto: 1, roughness: .8, map: tSoga }), mBola = materia('culata', new THREE.Color(.40, .225, .075), '#b8452a', { suelto: 1, alto: 1, roughness: .5, map: tBola });
  const perfil = new THREE.SplineCurve([[.0005, -RB], [.022, -RB * .86], [.037, -RB * .48], [RB, 0], [.039, .017], [.029, .032], [.0165, .044], [.0115, .051], [.0125, .056], [.0108, .061], [.0072, .067]].map(p => new THREE.Vector2(...p))), gBola = new THREE.LatheGeometry(perfil.getPoints(40), 44);
  { const p = gBola.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .05 * Math.cos(a * 11) * suave(.012, .036, y) * (1 - suave(.046, .052, y)) + .012 * Math.sin(a * 3 + y * 60); p.setXYZ(i, x * k, y, z * k); } gBola.computeVertexNormals(); }
  const gNudo = new THREE.TorusKnotGeometry(.0105, .0056, 60, 8, 2, 3), idx = []; for (let j = 0; j < M; j++) for (let i = 0; i < LADOS; i++) { const a = j * (LADOS + 1) + i, b = a + LADOS + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);

  function juego(deCerca) {
    const o = new THREE.Group(), pon = (g, m) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.receiveShadow = true; x.castShadow = !deCerca; if (deCerca) deCerca(x); o.add(x); return x; };
    const bolas = TAM.map(k => { const x = pon(gBola, mBola); x.scale.setScalar(k); return x; }), nudo = pon(gNudo, mSoga), sogas = SOGAS.map((largo, k) => {
      const g = new THREE.BufferGeometry(), cant = (M + 1) * (LADOS + 1), uv = new Float32Array(cant * 2); for (let j = 0; j <= M; j++) for (let i = 0; i <= LADOS; i++) { const a = (j * (LADOS + 1) + i) * 2; uv[a] = i / LADOS; uv[a + 1] = j / M * largo / .038; }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cant * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(cant * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); return { o: pon(g, mSoga), L: new Float32Array((M + 1) * 3) }; });
    const J = { o, bolas, nudo, sogas,
      soga(k) { // del camino, L, al tubo. Las caras se van girando con la curva, sin saltos
        const { o: x, L } = sogas[k], P = x.geometry.attributes.position.array, N = x.geometry.attributes.normal.array; n.set(.31, .2, .93); for (let j = 0, v = 0; j <= M; j++) { const a = Math.max(0, j - 1) * 3, e = Math.min(M, j + 1) * 3, i0 = j * 3; t.set(L[e] - L[a], L[e + 1] - L[a + 1], L[e + 2] - L[a + 2]); if (t.lengthSq() < 1e-12) t.copy(Y); t.normalize(); n.addScaledVector(t, -n.dot(t)); if (n.lengthSq() < 1e-6) n.set(t.y, t.z, t.x).addScaledVector(t, -(t.x * t.y + t.y * t.z + t.z * t.x)); n.normalize(); b.crossVectors(t, n);
          for (let i = 0; i <= LADOS; i++, v += 3) { const g = i / LADOS * PI2, s = Math.sin(g), h = Math.cos(g); for (let w = 0; w < 3; w++) { const d = n.getComponent(w) * h + b.getComponent(w) * s; N[v + w] = d; P[v + w] = L[i0 + w] + d * GRUESO; } } }
        x.geometry.attributes.position.needsUpdate = x.geometry.attributes.normal.needsUpdate = true;
      },
      bola(k, x, y, z) { // la bola mira a su soga
        const L = sogas[k].L, e = (M - 6) * 3; bolas[k].position.set(x, y, z); t.set(L[e] - x, L[e + 1] - y, L[e + 2] - z); if (t.lengthSq() > 1e-8) bolas[k].quaternion.setFromUnitVectors(Y, t.normalize()); },
      tramo(k, nx, ny, nz, x, y, z, piso) { // del nudo a la bola. Lo que sobra de soga hace panza: hacia abajo en el aire, y de costado en el piso
        const L = sogas[k].L; c.set(nx - x, ny - y, nz - z); const d = c.length() || 1e-4; c.multiplyScalar(CUELLO * TAM[k] / d); x += c.x; y += c.y; z += c.z; const sobra = Math.sqrt(Math.max(0, SOGAS[k] ** 2 - d * d)) * .42, lx = -(z - nz) / d, lz = (x - nx) / d;
        for (let j = 0; j <= M; j++) { const f = j / M, p = 4 * f * (1 - f) * sobra, s = Math.sin(f * PI2) * sobra * .8, a = j * 3; L[a] = nx + (x - nx) * f + (piso ? lx * s : 0); L[a + 1] = ny + (y - ny) * f - (piso ? 0 : p); L[a + 2] = nz + (z - nz) * f + (piso ? lz * s : 0); } } };
    return J;
  }
  // ---------- volando, en el piso o enroscadas ----------
  const V = new Float32Array(26); function enElMundo(J, ANT, ACT, mez, O, dentro) { // dentro: bajo tierra no hay blancos
    const e = ACT[0] | 0; if (!e) { if (J.o.visible) J.o.visible = false; return; } J.o.visible = true; const igual = ANT[0] === ACT[0] || ANT[0] === 1 && ACT[0] === 3, m = igual ? Math.min(1, mez) : 1; for (let k = 0; k < 24; k++) V[k] = ANT[k] + (ACT[k] - ANT[k]) * m;
    if (e !== 2) { J.o.position.set(0, 0, 0); J.o.quaternion.identity(); J.o.position.set(V[8], V[9], V[10]); for (let k = 0; k < 3; k++) { const o = 11 + k * 3, x = V[o] - V[8], y = V[o + 1] - V[9], z = V[o + 2] - V[10]; J.tramo(k, 0, 0, 0, x, y, z, e === 3); J.soga(k); J.bola(k, x, y, z); } J.nudo.position.set(0, 0, 0); return; }
    const q = ACT[1] >= 0 && !dentro ? O[ACT[1]] : null; if (q) { J.o.position.copy(q.position); J.o.quaternion.copy(q.quaternion); } else { J.o.position.set(ACT[3], ACT[4], ACT[5]); J.o.quaternion.identity(); }
    const r = ACT[2] + GRUESO, s = ACT[7], f0 = ACT[6], hy = ACT[23]; J.nudo.position.set(V[8], V[9], V[10]); for (let k = 0; k < 3; k++) { // primero lo que da la vuelta, bajando de a un grueso de soga por vuelta, y despues el tramo que queda suelto
      const L = J.sogas[k].L, gira = V[20 + k], o = 11 + k * 3, x = V[o], y = V[o + 1], z = V[o + 2], arco = gira * r, libre = Math.hypot(x - Math.cos(f0 + s * gira) * r, z - Math.sin(f0 + s * gira) * r), jc = Math.round(M * clamp(arco / (arco + libre + 1e-4), 0, .9)), fin = hy + (k - 1) * .035 - gira / PI2 * .012;
      for (let j = 0; j <= M; j++) { const a = j * 3; if (j <= jc) { const f = jc ? j / jc : 1, g = f0 + s * gira * f, rr = r + .004 * k; L[a] = Math.cos(g) * rr; L[a + 1] = V[9] + (fin - V[9]) * f; L[a + 2] = Math.sin(g) * rr; } else { const f = (j - jc) / (M - jc), i = jc * 3; c.set(L[i] - x, L[i + 1] - y, L[i + 2] - z); const d = c.length() || 1e-4; c.multiplyScalar(Math.min(.5, CUELLO * TAM[k] / d)); L[a] = L[i] + (x + c.x - L[i]) * f; L[a + 1] = L[i + 1] + (y + c.y - L[i + 1]) * f; L[a + 2] = L[i + 2] + (z + c.z - L[i + 2]) * f; } }
      J.soga(k); J.bola(k, x, y, z); }
  }
  // ---------- en la mano. El origen es el puño; x derecha, y arriba, -z adelante ----------
  const H = { k: 0, hx: 0, hz: 0, vx: 0, vz: 0 }; function enMano(J, dt, est, t, dura, antes, fase, mueve, caja) { // caja: el grupo del arma; mueve: [cuanto se adelanta la mirada, el paso]
    const rev = est === E.REVOLEA; H.k += ((rev ? 1 : 0) - H.k) * (1 - Math.exp(-dt * (rev ? 9 : 12))); if (!rev && H.k < .01) H.k = 0; const k = H.k, p = caja.position; p.x += (.20 - p.x) * k; p.y += (.34 - p.y) * k; p.z += (-.40 - p.z) * k;
    H.vx += (-H.hx * 60 - H.vx * 5 + mueve[0] * 9) * dt; H.vz += (-H.hz * 60 - H.vz * 5 + mueve[1]) * dt; H.hx = clamp(H.hx + H.vx * dt, -.14, .14); H.hz = clamp(H.hz + H.vz * dt, -.14, .14); // cuelgan y se hamacan
    const a = fase * PI2, pega = est === E.GOLPE ? suave(0, 1, t / antes) * (1 - suave(antes, dura * .9, t)) : 0, sube = est === E.GOLPE ? Math.sin(Math.min(1, t / antes) * Math.PI) * .22 : 0;
    // el nudo y las dos bolas que giran. Pasan por adelante cuando la fase es entera; el plano baja adelante para que se las vea pasar
    const gira = (r, o, e) => { const g = a + o, f = Math.cos(g); B3[e] = -Math.sin(g) * r; B3[e + 1] = -.16 * f * r + .05; B3[e + 2] = -f * r; }; gira(.42, 0, 0); gira(1.22, -.16, 3); gira(1.18, .14, 6); J.nudo.position.set((.012) * (1 - k) + B3[0] * k, -.30 * (1 - k) + B3[1] * k, .03 * (1 - k) + B3[2] * k);
    const C = [[0, -.01, .005], [-.052 + H.hx, -.150, H.hz], [.050 + H.hx * .9, -.190, .03 + H.hz]]; for (let i = 0; i < 3; i++) { const q0 = C[i]; let x = q0[0], y = q0[1], z = q0[2]; if (i) { const o = i * 3; x += (B3[o] - x) * k; y += (B3[o + 1] - y) * k; z += (B3[o + 2] - z) * k; } if (i === 1 && pega + sube > 0) { x += (-.16 - x) * pega + sube * .4; y += (.10 - y) * pega + sube; z += (-.80 - z) * pega; }
      if (k > .5 || i === 1 && pega > .05) { const n0 = J.nudo.position, ox = i === 1 && pega > .05 && k < .5 ? 0 : n0.x, oy = ox || k > .5 ? n0.y : 0, oz = ox || k > .5 ? n0.z : 0; J.tramo(i, ox, oy, oz, x, y, z, false); if (k > .5) recta(J.sogas[i].L, ox, oy, oz); } else { // en reposo la soga va doblada: del nudo, que cuelga, sube al puño y baja hasta la bola
        const L = J.sogas[i].L, n0 = J.nudo.position, dx = x, dy = y + CUELLO * TAM[i], dz = z; for (let j = 0; j <= M; j++) { const f = j / M, u = f < .5 ? 1 - f * 2 : f * 2 - 1, w = Math.pow(u, 1.25), s = (i - 1) * .011, lado = f < .5 ? 0 : 1, h = Math.sqrt(1 - (1 - Math.min(1, u * 5)) ** 2), A = j * 3; /* el lomo sobre el puño es redondo */ L[A] = (lado ? dx : n0.x) * w + s + (lado ? -.012 : .012) * h; L[A + 1] = (lado ? dy : n0.y) * u + .018 * (1 - h); L[A + 2] = (lado ? dz : n0.z) * w; } }
      J.soga(i); J.bola(i, x, y, z); }
  } const B3 = new Float32Array(9);
  const recta = (L, x, y, z) => { const e = M * 3, X = L[e], Y_ = L[e + 1], Z = L[e + 2]; for (let j = 0; j <= M; j++) { const f = j / M, a = j * 3; L[a] = x + (X - x) * f; L[a + 1] = y + (Y_ - y) * f - .02 * Math.sin(f * Math.PI); L[a + 2] = z + (Z - z) * f; } }; // girando van tirantes
  return { juego, enElMundo, enMano };
}
