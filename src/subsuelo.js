// El que camina bajo tierra. Lo usa fisica.js. Es otro mundo de Rapier, aparte: aca abajo no estan ni la plaza, ni la gente, ni el piso que tapa los tuneles, y no hace falta calcularlos.
// Se agacha solo: la capsula es siempre baja (88 cm: la boca del calabozo tiene 1,10 de alto y un escalon de 40 cm, y tiene que pasar con aire), y los ojos van a la altura que deja el techo. En una galeria alta se camina parado; en las del Cabildo, doblado.
import { leeParedes } from '../mundo/tuneles/lee.js';
import { RAMPAS, ESCALERAS, cab } from '../mundo/tuneles/trazado.js'; import { clamp } from './datos.js';
const PARADO = 1.62, BAJO = .92, ALTO = .25, RADIO = .19; // ojos parado y en cuclillas; la capsula mide 2 * (ALTO + RADIO)
export async function ponSubsuelo(RAPIER, H) {
  const { pos, ix } = await leeParedes(), w = new RAPIER.World({ x: 0, y: 0, z: 0 }); w.timestep = H; w.createCollider(RAPIER.ColliderDesc.trimesh(pos, ix));
  for (const [u0, y0, u1, y1, v, a] of RAMPAS) w.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array([-a / 2, a / 2].flatMap(d => [[u0, y0], [u1, y1], [u1, y0 - .05]].flatMap(([u, y]) => { const [x, z] = cab(u, v + d); return [x, y, z]; }))))); // los escalones
  for (const { pie: [x0, y0, z], punta: [x1, y1], ancho: a } of ESCALERAS) w.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array([-a / 2, a / 2].flatMap(d => [[x0, y0], [x1, y1], [x0 + .3, y0], [x1 + .3, y1]].flatMap(([x, y]) => [x, y, z + d]))))); // las escaleras de mano: no se suben con los pies, se sale con la E
  const cuerpo = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()), tubo = w.createCollider(RAPIER.ColliderDesc.capsule(ALTO, RADIO).setTranslation(0, ALTO + RADIO, 0), cuerpo), pies = w.createCharacterController(.012), rayo = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
  pies.enableAutostep(.43, .06, false); pies.enableSnapToGround(.3); pies.setMaxSlopeClimbAngle(1); pies.setMinSlopeSlideAngle(1.15); w.step();
  const A = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ey: 0, ojos: PARADO, piso: true, andado: 0, va: 0, mundo: w, tubo };
  const techo = (x, z, y) => { rayo.origin.x = x; rayo.origin.y = y + .5; rayo.origin.z = z; const t = w.castRay(rayo, 4, true, undefined, undefined, tubo); return t ? t.timeOfImpact + .5 : 4; };
  A.pon = (x, y, z) => { A.x = x; A.y = A.ey = y + .03; A.z = z; A.vx = A.vy = A.vz = A.va = 0; A.piso = true; cuerpo.setTranslation({ x, y: A.y, z }, true); w.step(); A.ojos = clamp(techo(x, z, A.y) - .16, BAJO, PARADO); };
  A.anda = (f, l, yaw, corre) => { // un paso de 1/60
    const s = Math.sin(yaw), c = Math.cos(yaw), n = Math.max(1, Math.hypot(f, l)), parado = clamp((A.ojos - 1.1) / .45, 0, 1), v = (corre ? 1.75 : 1.05) + (corre ? 1.9 : .65) * parado, k = 1 - Math.exp(-H * 9), dx = (-s * f + c * l) / n, dz = (-c * f - s * l) / n; // doblado se va mas despacio
    A.vx += (dx * v - A.vx) * k; A.vz += (dz * v - A.vz) * k; A.vy = A.piso ? -.6 : A.vy - 11 * H; let h = techo(A.x, A.z, A.y); for (const d of [.3, .6, .95]) h = Math.min(h, techo(A.x + dx * d, A.z + dz * d, A.y)); // mira el techo que viene, para no darse la cabeza
    const q = clamp(h - .16, BAJO, PARADO); A.ojos += (q - A.ojos) * (1 - Math.exp(-H * (q < A.ojos ? 9 : 4))); if (A.piso && Math.hypot(A.vx, A.vz) < .004) { A.vx = A.vz = A.va = 0; A.ey += (A.y - A.ey) * .2; return; }
    pies.computeColliderMovement(tubo, { x: A.vx * H, y: A.vy * H, z: A.vz * H }); let m = pies.computedMovement(), r = Math.hypot(m.x, m.z); const va = Math.hypot(A.vx, A.vz);
    if (A.piso && va > .3 && r < va * H * .5) { let sube = false; for (const paso of [.09, .15, .22]) { const q = paso / va; pies.computeColliderMovement(tubo, { x: A.vx * q, y: 0, z: A.vz * q }); const e = pies.computedMovement(); if (e.y > .05) { m = { x: e.x, y: e.y, z: e.z }; r = va * H; sube = true; break; } } if (!sube) { pies.computeColliderMovement(tubo, { x: A.vx * H, y: A.vy * H, z: A.vz * H }); m = pies.computedMovement(); } } // algo lo frena. Despacio, Rapier no intenta subir un escalon: se prueba con un paso de verdad, de 9 cm, y si no alcanza, uno mas largo
    A.piso = pies.computedGrounded(); A.x += m.x; A.y += m.y; A.z += m.z; if (A.piso) { A.vy = 0; A.andado += r; } A.va += (Math.min(r / H, Math.hypot(A.vx, A.vz)) - A.va) * .3;
    cuerpo.setTranslation({ x: A.x, y: A.y, z: A.z }, true); w.propagateModifiedBodyPositionsToColliders?.(); A.ey += (A.y - A.ey) * (A.piso ? 1 - Math.exp(-H * 14) : 1);
  };
  return A;
}
