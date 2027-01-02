// Cuanto pesa lo que se empuja, y con que fuerza lo empuja el que camina. Lo usan la fisica del juego, la del campo (mundo/oeste/tirados.js) y el prototipo del mercado. No usa three.js.
// Los pesos salen del tamaño que tiene cada cosa en el juego y de que esta hecha. El tronco: 86 cm por 36 de grueso son 87 litros; de madera estacionada, a 650 gramos el litro, unos 55 kilos. Un barril vacio de roble de ese tamaño ronda los 45.
// El craneo, la soga y el balde son livianos de verdad: salen rodando. Una tinaja de barro con algo adentro, no
export const MASA = { barril: 46, barrica: 34, cajon: 22, balde: 3.5, canasta: 2, tinaja: 13, olla: 7, banco: 7, tronco: 56, craneo: 5, soga: 6, trigo: 34 };
const { max, min, sqrt } = Math;
const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c); // la de Math pide memoria cada vez que se la llama
// Una persona empuja parada, a la altura de la mano, unos 50 kilos (500 N). Algo que no le llega a la rodilla lo empuja con el pie o agachado: la mitad. Por eso un tronco apenas rueda, y hay que rodearlo o saltarlo
export const FUERZA_ALTO = 500, FUERZA_BAJO = 270, BAJO = .5;
const NADA = { x: 0, y: 0, z: 0 }, J = { ...NADA }, P = { ...NADA }, T = { ...NADA }, V = { ...NADA }; let CHOQUE = null;
// ponPeso(cuerpo, tipo, alto): el alto va en userData, y de ahi sale con cuanta fuerza se lo puede empujar
export const RUEDA = { tronco: 10 }; // cuanto cuesta que siga girando: en la tierra pisada un tronco no rueda solo
export function ponPeso(b, tipo, alto) { b.userData = alto; if (RUEDA[tipo]) b.setAngularDamping(RUEDA[tipo]); return b; }
// El controlador de Rapier solo frena contra las cosas. Aca se las empuja, nunca mas rapido de lo que uno camina. Lo liviano, si se viene corriendo, salta
export function empuja(pies, vx, vz, y, H) {
  const v = hypot(vx, vz); if (v < .2) return;
  for (let i = 0, c = pies.numComputedCollisions(); i < c; i++) {
    const q = pies.computedCollision(i, CHOQUE); if (!q) continue; CHOQUE = q; const b = q.collider?.parent(); if (!b?.isDynamic()) continue;
    const nx = -q.normal1.x, nz = -q.normal1.z, l = hypot(nx, nz); if (l < .3) continue; const dx = nx / l, dz = nz / l, a = max(0, vx * dx + vz * dz), u = b.linvel(V), p = b.translation(T), w = q.witness1, kg = b.mass(), bajo = (b.userData ?? 1) < BAJO, falta = kg * max(0, a - u.x * dx - u.z * dz), f = min(falta, (bajo ? FUERZA_BAJO : FUERZA_ALTO) * H + (kg < 9 ? kg * a * .5 : 0)); if (f <= 0) continue;
    J.x = dx * f; J.z = dz * f; J.y = kg < 9 && v > 3 && u.y < .5 ? kg * .5 : 0; P.x = w.x; P.y = min(y + .75, w.y + .1, p.y + .6); P.z = w.z; b.applyImpulseAtPoint(J, P, true);
  }
}
