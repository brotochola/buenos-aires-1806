// Los animales que andan sueltos. Cada uno tiene su lugar y no se aleja mucho: camina unos pasos, se para a hacer lo suyo y vuelve a caminar.
// Si uno se le viene encima, se corre. La paloma y la gaviota levantan vuelo y bajan en otro lado. La rata sale solo de noche.
// Las gallinas no: andan en bandada (gallinas.js)
//   const s = S.pon('pato', escena, x, z, 3, 'picotea')   3: metros que se aleja de su lugar. 'picotea': lo que hace cuando no camina
//   S.muda(s, x, z)                                          le cambia el lugar (los del campo se reacomodan: ver mundo/oeste/habitantes.js)
//   S.ronda('gaviota', escena, x, z, 14, 9)                  vuela en circulo, de 14 metros de radio y a 9 de alto
const HASTA = 90, SUSTO = { pavo: 1.5, pato: 1.7, paloma_barrada: 2.4, gaviota: 4.5, rata: 4 }, VUELA = { paloma_barrada: 9, gaviota: 16 }, APURO = { rata: 2.6 }; // HASTA: mas lejos no se mueven. SUSTO: a cuantos metros se corre. VUELA: hasta cuantos metros se va volando
export function ponerSueltos({ F, piso, libre }) { // libre(x, z): si ahi se puede pisar
  const L = [], CIRCULOS = [], al = (a, b) => a + Math.random() * (b - a), giro = (de, a) => Math.atan2(Math.sin(a - de), Math.cos(a - de)), pasa = (x0, z0, x1, z1) => { for (let k = .25; k <= 1; k += .25) if (!libre(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k)) return false; return true; };
  function pon(t, esc, x, z, r, clip = 'quieto') { const b = F.animal(t, clip); esc.add(b.caja); const s = { b, t, r, clip, x, z, que: 'esta', falta: al(0, 9), a: [x, z], v: 0, susto: 0, noche: t === 'rata' }; b.caja.position.set(x, piso(x, z), z); b.caja.rotation.y = al(0, 6.28); L.push(s); return s; }
  const muda = (s, x, z) => { s.x = x; s.z = z; s.que = 'esta'; s.falta = al(1, 9); s.b.caja.rotation.set(0, s.b.caja.rotation.y, 0); F.empieza(s.b, s.clip); };
  function ronda(t, esc, x, z, r, alto) { const b = F.animal(t, 'vuela'); esc.add(b.caja); CIRCULOS.push({ b, x, z, r: r * al(.8, 1.2), alto: alto * al(.8, 1.25), a: al(0, 6.28), s: Math.random() < .5 ? -1 : 1, v: b.s.clips.vuela.v * .8 }); return b; }
  function camina(s, x, z, apuro) { s.que = 'va'; s.a = [x, z]; s.v = s.b.s.clips[s.b.s.andar].v * s.b.talle * apuro; s.falta = 1 + 2 * Math.hypot(x - s.b.caja.position.x, z - s.b.caja.position.z) / s.v; F.anda(s.b, true); }
  function para(s) { s.que = 'esta'; s.falta = al(4, 16); F.anda(s.b, false, s.clip); }
  function levanta(s) { const p = s.b.caja.position; for (let i = 0; i < 8; i++) { const a = al(0, 6.28), d = VUELA[s.t] * al(.5, 1), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, l = Math.hypot(x - p.x, z - p.z); if (l < 4 || !libre(x, z)) continue; s.que = 'vuela'; s.de = p.clone(); s.a = [x, z]; s.y = piso(x, z); s.k = 0; s.dura = Math.max(1.6, l / 5.5); s.sube = al(1.6, 3) + l * .08; F.anda(s.b, false, 'vuela'); return true; } return false; }
  function mueve(s, dt, yo) {
    const o = s.b.caja, p = o.position, dx = p.x - yo.x, dz = p.z - yo.z, d = Math.hypot(dx, dz) || 1; s.falta -= dt; s.susto -= dt;
    if (s.que === 'vuela') { s.k = Math.min(1, s.k + dt / s.dura); const k = s.k, e = k * k * (3 - 2 * k), x = s.de.x + (s.a[0] - s.de.x) * e, z = s.de.z + (s.a[1] - s.de.z) * e, y = s.de.y + (s.y - s.de.y) * e + s.sube * Math.sin(Math.PI * k) ** .8; o.rotation.set(-Math.max(-.5, Math.min(.5, (y - p.y) / (Math.hypot(x - p.x, z - p.z) || 1) * .6)), o.rotation.y + giro(o.rotation.y, Math.atan2(s.a[0] - s.de.x, s.a[1] - s.de.z)) * Math.min(1, dt * 6), 0, 'YXZ'); p.set(x, y, z); if (k === 1) { o.rotation.set(0, o.rotation.y, 0); para(s); } return; }
    if (d < SUSTO[s.t] && s.susto < 0) { s.susto = .9; if (VUELA[s.t] && levanta(s)) return; for (const g of [0, .7, -.7, 1.4, -1.4]) { const a = Math.atan2(dx, dz) + g, l = al(1.2, 2.4), x = p.x + Math.sin(a) * l, z = p.z + Math.cos(a) * l; if (pasa(p.x, p.z, x, z)) { camina(s, x, z, 2.4); break; } } }
    if (s.que === 'esta') { if (s.falta < 0) { const a = al(0, 6.28), l = s.r * Math.sqrt(Math.random()), x = s.x + Math.cos(a) * l, z = s.z + Math.sin(a) * l; if (pasa(p.x, p.z, x, z)) camina(s, x, z, APURO[s.t] || 1); else s.falta = 1; } return; }
    const ax = s.a[0] - p.x, az = s.a[1] - p.z, l = Math.hypot(ax, az); if (l < .06 || s.falta < 0) return para(s); const g = giro(o.rotation.y, Math.atan2(ax, az)); o.rotation.y += Math.sign(g) * Math.min(Math.abs(g), dt * 5); const v = Math.min(l, s.v * dt * Math.max(0, Math.cos(g))); p.x += Math.sin(o.rotation.y) * v; p.z += Math.cos(o.rotation.y) * v; p.y = piso(p.x, p.z);
  }
  function cuadro(dt, yo, noche) { // yo: donde estan los pies del que juega, o null si vuela
    const de = yo || { x: 1e9, z: 1e9 }; for (const s of L) { if (s.noche) s.b.fuera = !noche; if (!s.b.fuera && s.b.d < HASTA) mueve(s, dt, de); }
    for (const c of CIRCULOS) { c.b.fuera = noche; if (noche) continue; c.a += c.s * c.v / c.r * dt; const o = c.b.caja; o.position.set(c.x + Math.sin(c.a) * c.r, piso(c.x, c.z) + c.alto + Math.sin(c.a * 2.3) * 1.2, c.z + Math.cos(c.a) * c.r); o.rotation.set(0, c.a + c.s * Math.PI / 2, -c.s * .35, 'YXZ'); } } // al doblar se inclina para adentro
  return { pon, muda, ronda, cuadro, L };
}
