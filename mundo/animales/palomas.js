// Las palomas y las gaviotas del juego: las de la plaza, las del puerto, las de la costa, las del palomar de la quinta y las gaviotas del matadero. Que hace cada una lo dice la bandada (aves.js), y por donde andan, donde.js y lugares.js. Aca se buscan los cuerpos, la gente de la que se escapan y las cosas del juego que no atraviesan.
//   const P = await ponerPalomas({ F, esc, asustan, piso, estorbos, datos: bajaLugares() })
//   P.cuadro(dt, ojo, noche)      ojo: desde donde se mira. Cuantas hay lo dice el panel (A.palomas)
// Las de una zona a mas de VE metros ni se calculan: quedan como estan hasta que uno vuelve.
// Se prueban con pruebas/palomas.mjs, y la bandada sola, con pruebas/aves.mjs
import { A } from '../../src/ajustes.js';
import { aves, PARADA, PICOTEA, CAMINA, ALETEA, PALOMA, GAVIOTA } from './aves.js';
import { lugares } from './lugares.js';
import { enElPiso, reparte, DE_COSTA } from './donde.js';
const SON = [110, 54, 0, 36, 8, 1], MAX = (110 + 54 + 36 + 8 + DE_COSTA) * 2 + 99, HECHOS = [210, 170], GENTE = 160, VE = 200, OYE = 26; // SON: cuantas hay con el panel en 1, en el orden de donde.js: palomas de la plaza y del puerto, las gaviotas de la pagina de prototipos, palomas del palomar y gaviotas del matadero; el ultimo es cuantas veces las de toda la costa (costa.js). HECHOS: los cuerpos de cada especie que se arman al cargar. Alcanzan para las que estan cerca; si hacen falta mas, se suman. VE: una gaviota se dibuja hasta los 175 metros. OYE: a cuantos metros de un bando se tiene en cuenta a alguien
const CLIPS = ['quieto', 'picotea', 'paso', 'aletea', 'planea'], QUIEN = []; QUIEN[PALOMA] = 'paloma_barrada'; QUIEN[GAVIOTA] = 'gaviota';
export const bajaLugares = () => Promise.all(['lugares.bin', 'costa.bin'].map(f => fetch(new URL(f, import.meta.url)).then(r => r.arrayBuffer())));
export async function ponerPalomas({ F, esc, asustan: Q, piso, estorbos, datos }) { // asustan: de quien se escapan (asustan.js). estorbos(x, z, R, caja, tronco): lo que no se atraviesa y no estaba cuando se hizo lugares.bin
  const L = await lugares(...await datos), sitios = [...L.sitios, ...enElPiso(piso)], tronco = (x, y, z, r) => L.tapa(x, y, z, 0, [r, 1, r, 0, 1, 0]); for (const s of sitios) if (!s.puestos) estorbos(s.x, s.z, s.r + 3, L.tapa, tronco);
  const B = aves({ max: MAX, sitios, mapa: L.mapa, piso, maxGente: GENTE, maxBandos: 128 }), { duerme, modo, sitio, gente } = B, cuerpos = [], libres = [[], []], abajo = new Float32Array(duerme.length), P = { B, L, sitios, cuerpos, cuadro }; // cuerpos: el de cada ave; las de un bando lejano no tienen. libres: los que no usa nadie, de cada especie. abajo: el piso mas bajo de la zona de cada bando, para buscar las sombras de las que vuelan
  const nuevo = e => { const b = F.animal(QUIEN[e], 'quieto'); b.vida = null; b.guiada = b.fuera = true; b.especie = e; esc.add(b.caja); return b; };
  for (let e = 0; e < 2; e++) for (let k = 0; k < HECHOS[e]; k++) libres[e].push(nuevo(e));
  let hay = -1; function suelta() { hay = A.palomas; B.vacia(); reparte(B, sitios, SON.map((n, i) => i < 5 ? Math.round(n * hay) : n * hay)); for (let i = 0; i < cuerpos.length; i++) { const b = cuerpos[i]; if (b) { b.fuera = true; libres[b.especie].push(b); } } cuerpos.length = B.n; cuerpos.fill(null);
    for (let b = 0; b < B.bandos; b++) { duerme[b] = 1; abajo[b] = 1e9; for (const s of sitios) if (!s.puestos && Math.hypot(s.x - B.zx[b], s.z - B.zz[b]) < B.zr[b]) abajo[b] = Math.min(abajo[b], s.y); } }
  function despierta(ojo) { let n = 0; for (let b = 0; b < B.bandos; b++) { const x = B.zx[b] - ojo.x, z = B.zz[b] - ojo.z, r = B.zr[b] + VE, lejos = x * x + z * z > r * r ? 1 : 0; if (lejos !== duerme[b]) { duerme[b] = lejos; const L_ = libres[B.esp[b]]; for (let i = B.i0[b], m = i + B.nb[b]; i < m; i++) if (lejos) { const c = cuerpos[i]; if (c) { c.fuera = true; L_.push(c); cuerpos[i] = null; } } else { const c = cuerpos[i] = L_.length ? L_.pop() : nuevo(B.esp[b]); c.fuera = false; } } n += 1 - lejos; } return n; }

  // los que estan cerca de algun bando, o del lugar donde va a bajar
  let n = 1, vez = 0; function cerca(x, z) { for (let b = 0; b < B.bandos; b++) { if (duerme[b]) continue; const s = sitios[sitio[b]], va = modo[b] === 1, a = x - (va ? B.lx[b] : s.x), c = z - (va ? B.lz[b] : s.z), r = OYE + (va ? 0 : s.r); if (a * a + c * c < r * r) return true; } return false; }
  function miraGente(dt) { const G = gente; G[0] = Q.x[0]; G[1] = Q.y[0]; G[2] = Q.z[0]; G[3] = Q.vx[0]; G[4] = Q.vz[0]; if (vez === Q.vez) { for (let i = 1; i < n; i++) { G[i * 5] += G[i * 5 + 3] * dt; G[i * 5 + 2] += G[i * 5 + 4] * dt; } return; } // hasta que se vuelva a mirar, se los supone siguiendo derecho
    vez = Q.vez; n = 1; for (let i = 1; i < Q.n && n < GENTE; i++) if (cerca(Q.x[i], Q.z[i])) { const o = n * 5; G[o] = Q.x[i]; G[o + 1] = Q.y[i]; G[o + 2] = Q.z[i]; G[o + 3] = Q.vx[i]; G[o + 4] = Q.vz[i]; B.calma[n++] = Q.quieto[i]; } B.cuantaGente = n; }

  // ---------- en cada cuadro ----------
  function cuadro(dt, ojo, noche) {
    if (!(dt > 0)) return; if (hay !== A.palomas) suelta(); if (!despierta(ojo)) return; miraGente(dt); B.noche = noche; B.gustos.piensan = A.avesPiensan; B.cuadro(dt);
    for (let i = 0; i < B.n; i++) { const d = B.de[i]; if (duerme[d]) continue; const b = cuerpos[i], o = b.caja, v = B.v[i], vuela = B.est[i] >= 2, que = vuela ? Math.max(ALETEA, B.que[i]) : v > .03 ? CAMINA : B.que[i] === PICOTEA ? PICOTEA : PARADA;
      o.position.set(B.x[i], B.y[i], B.z[i]); o.rotation.set(-B.cabeceo[i], B.rumbo[i], -B.ladeo[i], 'YXZ'); b.aire = vuela ? B.y[i] - abajo[d] : 0;
      F.lleva(b, CLIPS[que], que < ALETEA ? v : b.s.clips[CLIPS[que]].v * b.talle * (que === ALETEA ? B.bate[i] : 1)); } } // volando, las alas van a su ritmo, no al de lo que avanza
  return P;
}
