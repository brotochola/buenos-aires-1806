// Los animales que andan sueltos. Cada uno tiene su lugar y no se aleja mucho: camina unos pasos, se para a hacer lo suyo y vuelve a caminar.
// Si uno se le viene encima, se corre. La rata sale solo de noche.
// Los que andan en bandada van aparte: las gallinas en gallinas.js, y las palomas y las gaviotas en palomas.js
//   const s = S.pon('pato', escena, x, z, 3, 'picotea')   3: metros que se aleja de su lugar. 'picotea': lo que hace cuando no camina
//   S.muda(s, x, z)                                          le cambia el lugar (los del campo se reacomodan: ver mundo/oeste/habitantes.js)
const HASTA = 90, SUSTO = { pavo: 1.5, pato: 1.7, rata: 4 }, APURO = { rata: 2.6 }; // HASTA: mas lejos no se mueven. SUSTO: a cuantos metros se corre
export function ponerSueltos({ F, piso, libre }) { // libre(x, z): si ahi se puede pisar
  const L = [], al = (a, b) => a + Math.random() * (b - a), giro = (de, a) => Math.atan2(Math.sin(a - de), Math.cos(a - de)), pasa = (x0, z0, x1, z1) => { for (let k = .25; k <= 1; k += .25) if (!libre(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k)) return false; return true; };
  function pon(t, esc, x, z, r, clip = 'quieto') { const b = F.animal(t, clip); esc.add(b.caja); const s = { b, t, r, clip, x, z, que: 'esta', falta: al(0, 9), a: [x, z], v: 0, susto: 0, noche: t === 'rata' }; b.caja.position.set(x, piso(x, z), z); b.caja.rotation.y = al(0, 6.28); L.push(s); return s; }
  const muda = (s, x, z) => { s.x = x; s.z = z; s.que = 'esta'; s.falta = al(1, 9); F.empieza(s.b, s.clip); };
  function camina(s, x, z, apuro) { s.que = 'va'; s.a = [x, z]; s.v = s.b.s.clips[s.b.s.andar].v * s.b.talle * apuro; s.falta = 1 + 2 * Math.hypot(x - s.b.caja.position.x, z - s.b.caja.position.z) / s.v; F.anda(s.b, true); }
  function para(s) { s.que = 'esta'; s.falta = al(4, 16); F.anda(s.b, false, s.clip); }
  function mueve(s, dt, yo) {
    const o = s.b.caja, p = o.position, dx = p.x - yo.x, dz = p.z - yo.z, d = Math.hypot(dx, dz) || 1; s.falta -= dt; s.susto -= dt;
    if (d < SUSTO[s.t] && s.susto < 0) { s.susto = .9; for (const g of [0, .7, -.7, 1.4, -1.4]) { const a = Math.atan2(dx, dz) + g, l = al(1.2, 2.4), x = p.x + Math.sin(a) * l, z = p.z + Math.cos(a) * l; if (pasa(p.x, p.z, x, z)) { camina(s, x, z, 2.4); break; } } }
    if (s.que === 'esta') { if (s.falta < 0) { const a = al(0, 6.28), l = s.r * Math.sqrt(Math.random()), x = s.x + Math.cos(a) * l, z = s.z + Math.sin(a) * l; if (pasa(p.x, p.z, x, z)) camina(s, x, z, APURO[s.t] || 1); else s.falta = 1; } return; }
    const ax = s.a[0] - p.x, az = s.a[1] - p.z, l = Math.hypot(ax, az); if (l < .06 || s.falta < 0) return para(s); const g = giro(o.rotation.y, Math.atan2(ax, az)); o.rotation.y += Math.sign(g) * Math.min(Math.abs(g), dt * 5); const v = Math.min(l, s.v * dt * Math.max(0, Math.cos(g))); const nx = p.x + Math.sin(o.rotation.y) * v, nz = p.z + Math.cos(o.rotation.y) * v; if (d < .35 + s.b.s.largo * .5 && Math.hypot(nx - yo.x, nz - yo.z) < d) return para(s); /* lo tiene a uno adelante: se queda ahi */ p.x = nx; p.z = nz; p.y = piso(p.x, p.z);
  }
  function cuadro(dt, yo, noche) { // yo: donde estan los pies del que juega, o null si vuela
    const de = yo || { x: 1e9, z: 1e9 }; for (const s of L) { if (s.noche) s.b.fuera = !noche; if (!s.b.fuera && s.b.d < HASTA) mueve(s, dt, de); } }
  return { pon, muda, cuadro, L };
}
