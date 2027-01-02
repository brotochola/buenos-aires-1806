// De quien se escapan las aves: el que juega, la demas gente, las carretas que andan y cualquier animal mas grande que un gato. Se mira una sola vez para las gallinas (gallinas.js) y las palomas (palomas.js), y cada una se queda con los que tiene cerca.
//   const Q = losQueAsustan({ F, personas })      personas: listas de gente de vida.js
//   Q.otros.push(o)                   algo que no es ni persona ni animal y tambien asusta
//   Q.cuadro(dt, yo, pie, veces)      yo: el que juega, o null si vuela. pie: a que altura pisa. Al que juega lo mira en todos los cuadros; a los demas, `veces` por segundo
//   Q.vez                             cambia cada vez que miro a todos
//   Q.n, Q.x, Q.y, Q.z, Q.vx, Q.vz    los que estan a menos de CERCA metros de la camara, y a que velocidad van. El primero es siempre el que juega.  Q.quieto: cuantos segundos lleva sin moverse cada uno
const MAX = 2048, CERCA = 160;
export function losQueAsustan({ F, personas }) {
  const f = () => new Float32Array(MAX), x = f(), y = f(), z = f(), vx = f(), vz = f(), quieto = f(), ax = f(), az = f(), para = f(), Q = { x, y, z, vx, vz, quieto, n: 1, vez: 0, otros: [], cuadro }; let n = 1, k = 0, t = 0, lleva = 0; // a: donde estaba la vez pasada. para: hace cuanto que no se mueve
  function anota(X, Y, Z) { const i = k++; if (i >= MAX) return; let a = (X - ax[i]) / lleva, b = (Z - az[i]) / lleva; const v = a * a + b * b; ax[i] = X; az[i] = Z; if (v > 200) { a = b = 0; para[i] = 9; } /* recien aparece: hasta que camine, cuenta como quieto hace rato */ else para[i] = v < .04 ? Math.min(9, para[i] + lleva) : Math.max(0, para[i] - lleva * 8); if (n >= MAX) return; x[n] = X; y[n] = Y; z[n] = Z; vx[n] = a; vz[n] = b; quieto[n++] = para[i]; }
  function cuadro(dt, yo, pie, veces) {
    if (!(dt > 0)) return; if (yo) { const a = (yo.x - x[0]) / dt, b = (yo.z - z[0]) / dt, s = Math.min(1, dt * 10), salta = a * a + b * b > 400; vx[0] = salta ? 0 : vx[0] + (a - vx[0]) * s; vz[0] = salta ? 0 : vz[0] + (b - vz[0]) * s; x[0] = yo.x; y[0] = pie; z[0] = yo.z; quieto[0] = vx[0] * vx[0] + vz[0] * vz[0] < .04 ? Math.min(9, quieto[0] + dt) : Math.max(0, quieto[0] - dt * 8); } else { x[0] = z[0] = 1e6; vx[0] = vz[0] = 0; }
    if ((t += dt) * veces < 1) return; lleva = t; t = 0; n = 1; k = 0;
    for (let l = 0; l < personas.length; l++) { const L = personas[l]; for (let i = 0; i < L.length; i++) { const s = L[i]; if (s.d < CERCA) { const p = s.caja.position; anota(p.x, p.y, p.z); } else k++; } } // d: lo pone vida.js. El que no esta tiene mil millones
    for (let i = 0; i < F.TODOS.length; i++) { const b = F.TODOS[i]; if (b.guiada || b.fuera || b.d > CERCA || b.s.largo * b.talle < .6) { k++; continue; } const M = b.caja.matrixWorld.elements; anota(M[12], M[13], M[14]); }
    for (let i = 0; i < Q.otros.length; i++) { const o = Q.otros[i]; if (o.visible) { const p = o.position; anota(p.x, p.y, p.z); } else k++; } Q.n = n; Q.vez++; }
  return Q;
}
