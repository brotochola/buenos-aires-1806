// Los pies del que juega quedan clavados donde pisan. Las animaciones se mezclan segun la velocidad, y en esa mezcla (al arrancar, al frenar, al girar parado) el pie apoyado se corria por el piso.
// Despues de poner la postura se mira cada pie: si esta apoyado, no se mueve mas de donde piso y se acomoda la pierna (cadera, rodilla, tobillo). Cuando la animacion lo levanta, vuelve de a poco a lo que ella dice.
// Si uno ya se quedo quieto y un pie quedo lejos de su lugar, da un pasito hasta ahi, de a un pie por vez.
import * as THREE from '../../src/lib/three.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), suave = t => t * t * (3 - 2 * t);
const ALTO = .016, LEJOS = .34, CERCA = .045, GIRO = .38, PIVOT = .8, PASITO = .30, BAJA = .07, HUNDE = .024; // en metros, radianes y segundos: hasta que altura cuenta como apoyado, cuanto se estira antes de soltarse, desde cuanto da el pasito (en distancia y en giro), cuanto se tuerce el pie, cuanto dura, cuanto puede bajar la cadera, y cuanto se hundia en el piso la postura de parado, que es de otro calzado
export function creaPies(r) {
  const h = n => r.getObjectByName(n), P = ['l', 'r'].map(l => ({ muslo: h('thigh_' + l), canilla: h('calf_' + l), pie: h('foot_' + l), bola: h('ball_' + l), fijo: false, donde: V(), mira: 0, off: V(), giro: 0, t: 1, A: V(), B: V(), q: Q(), sube: 0 }));
  const H = V(), K = V(), T = V(), u = V(), f = V(), a = V(), b = V(), d = Q(), e = Q(), antes = V(); let piso = null, baja = 0, primera = true;
  const rumbo = q => { f.set(0, 0, 1).applyQuaternion(q); return Math.atan2(f.x, f.z); }, vuelta = x => Math.atan2(Math.sin(x), Math.cos(x));
  const gira = (o, de, a_) => { d.setFromUnitVectors(de.normalize(), a_.normalize()); o.getWorldQuaternion(e); d.multiply(e); o.parent.getWorldQuaternion(e).invert(); o.quaternion.copy(e.multiply(d)); o.updateMatrixWorld(true); }; // gira un hueso para que apunte a otro lado
  // dt: segundos; quieto: cuanto pesa la postura de parado (0 a 1); aire: saltando
  return function clava(dt, quieto, aire) {
    const suelo = r.position.y; r.position.y += HUNDE * quieto; r.updateMatrixWorld(true); if (primera || Math.hypot(antes.x - r.position.x, antes.z - r.position.z) > .6) { for (const p of P) { p.fijo = false; p.off.set(0, 0, 0); p.giro = 0; p.t = 1; } primera = false; } antes.copy(r.position);
    for (const p of P) { p.pie.getWorldPosition(p.A); p.bola.getWorldPosition(p.B); p.pie.getWorldQuaternion(p.q); } if (piso === null || quieto > .97) piso = Math.min(P[0].B.y, P[1].B.y) - suelo;
    P.forEach((p, i) => { const otro = P[1 - i], apoya = !aire && p.B.y - suelo < piso + ALTO, mira = rumbo(p.q);
      if (p.t < 1) { p.t = Math.min(1, p.t + dt / PASITO); const k = 1 - suave(p.t); p.off.copy(p.donde).sub(p.B); p.off.y = p.donde.y - suelo; p.sube = Math.sin(Math.PI * p.t) * Math.min(.05, .02 + p.off.length() * .15); p.off.multiplyScalar(k); p.giro = vuelta(p.mira - mira) * k; /* sale de donde estaba en el piso y llega a donde lo quiere la animacion */ if (p.t === 1) p.fijo = false; }
      else if (apoya) { p.sube = 0;
        if (!p.fijo) { p.fijo = true; p.donde.copy(p.B).add(p.off); p.donde.y = suelo + p.off.y; p.mira = mira + p.giro; } // recien piso: se queda aca
        p.off.copy(p.donde).sub(p.B); p.off.y = p.donde.y - suelo; /* la altura es la del piso que toco: el pie termina de bajar solo */ p.giro = vuelta(p.mira - mira); if (Math.abs(p.giro) > PIVOT) { p.giro = Math.sign(p.giro) * PIVOT; p.mira = mira + p.giro; } /* no se retuerce mas que eso: gira sobre la punta */ const l = Math.hypot(p.off.x, p.off.z);
        if (l > LEJOS || Math.abs(p.off.y) > .25 || quieto > .6 && otro.t === 1 && (l > CERCA || Math.abs(p.giro) > GIRO)) p.t = 0; }
      else { p.fijo = false; const k = Math.exp(-dt * 24 * (aire ? 1 : Math.min(1, (p.B.y - suelo - piso - ALTO) / .04))); /* vuelve a su lugar en el aire, no arrastrandose */ p.off.multiplyScalar(k); p.giro *= k; p.sube = aire ? 0 : Math.max(0, suelo + piso - p.B.y - p.off.y); } }); // y nunca por debajo del piso
    // si una pierna no llega, baja un poco la cadera
    let falta = 0; for (const p of P) { p.muslo.getWorldPosition(H); p.canilla.getWorldPosition(K); p.L1 = H.distanceTo(K); p.L2 = K.distanceTo(p.A); T.copy(p.B).add(p.off).sub(a.copy(p.B).sub(p.A).applyAxisAngle(Y, p.giro)); const l = Math.hypot(T.x - H.x, T.z - H.z), m = (p.L1 + p.L2) * .995; if (p.fijo) falta = Math.max(falta, H.y - T.y - Math.sqrt(Math.max(.01, m * m - l * l))); }
    baja += (Math.min(BAJA, falta) - baja) * (1 - Math.exp(-dt * 14)); if (baja > .0005) { r.position.y -= baja; r.updateMatrixWorld(true); }
    for (const p of P) { if (baja < .0005 && !p.sube && p.off.lengthSq() < 1e-7 && Math.abs(p.giro) < 1e-3) continue;
      p.muslo.getWorldPosition(H); p.canilla.getWorldPosition(K); T.copy(p.B).add(p.off).sub(a.copy(p.B).sub(p.A).applyAxisAngle(Y, p.giro)); T.y += p.sube; u.copy(T).sub(H); const l = Math.min(u.length(), (p.L1 + p.L2) * .999); u.normalize(); f.copy(K).sub(H); f.addScaledVector(u, -f.dot(u)); if (f.lengthSq() < 1e-6) f.set(0, 0, 1).applyQuaternion(r.quaternion); f.applyAxisAngle(Y, p.giro * .5).addScaledVector(u, -f.dot(u)).normalize();
      const c = Math.max(-1, Math.min(1, (p.L1 * p.L1 + l * l - p.L2 * p.L2) / (2 * p.L1 * l))); a.copy(u).multiplyScalar(p.L1 * c).addScaledVector(f, p.L1 * Math.sqrt(1 - c * c)).add(H); // donde va la rodilla
      gira(p.muslo, b.copy(K).sub(H), T.clone().copy(a).sub(H)); p.canilla.getWorldPosition(K); p.pie.getWorldPosition(b); const meta = H.addScaledVector(u, l); gira(p.canilla, b.sub(K), T.copy(meta).sub(K)); d.setFromAxisAngle(Y, p.giro).multiply(p.q); p.pie.parent.getWorldQuaternion(e).invert(); p.pie.quaternion.copy(e.multiply(d)); p.pie.updateMatrixWorld(true); }
  };
}
