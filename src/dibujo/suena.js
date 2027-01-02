// Lo que suena en el juego: mira lo que pasa en la ciudad y en el campo y se lo cuenta al motor (src/sonido/). Corre en el hilo de dibujo, que es el que sabe donde esta cada cosa.
// Aca no se crea nada con el juego andando: las tablas se arman una vez, al cargar. Que es cada sonido y que lo respalda esta en mundo/sonido/lista.js.
//   const N = await ponerSonidos({ S, suelo, ... })   N.cuadro(...) una vez por cuadro; N.paso, N.pata y N.ladra, cuando pasa algo
import { SITIO } from '../rutas.js';
import { emisor } from '../sonido/emite.js';
import { MAXF, F as FU } from '../sonido/columnas.js';
import { suelo, piso, RIO, enElRio } from '../terreno.js';
import { cauce, aLaVia } from '../../mundo/oeste/relieve.js';
import { LAVAN } from '../../mundo/playa/playa.js';
const PLAZA = 1, CIUDAD = 2, PLAYA = 4, CAMPO = 8, TUNEL = 16, AMANECE = 1, MANANA = 2, TARDE = 4, NOCHE = 8, DIA = 7, SIEMPRE = 15;
// lo suelto que no tiene un cuerpo en pantalla: [sonido, donde, cuando, cada cuantos segundos mas o menos, de cuantos metros a cuantos, a que altura]
const AMBIENTE = [
  ['hornero', CAMPO | CIUDAD, DIA, 38, 18, 70, 4], ['benteveo', CAMPO | CIUDAD, DIA, 34, 18, 80, 6], ['chingolo', CAMPO | CIUDAD, DIA, 24, 10, 45, 1.5], ['zorzal', CAMPO, AMANECE | TARDE, 50, 20, 60, 4], ['cotorra', CAMPO, DIA, 46, 25, 80, 8], ['tero', CAMPO, SIEMPRE, 42, 35, 130, 1], ['chimango', CAMPO, DIA, 70, 40, 110, 14],
  ['lechucita', CAMPO, TARDE | NOCHE, 48, 25, 80, .5], ['lechuza', CAMPO | CIUDAD, NOCHE, 75, 20, 70, 9], ['gaviota', PLAYA, DIA, 9, 15, 90, 9], ['garza', PLAYA, DIA, 90, 30, 70, 2], ['paloma', PLAZA | CIUDAD, DIA, 16, 5, 22, 5],
  ['gallo', CIUDAD | CAMPO, AMANECE, 9, 40, 220, 1], ['gallo', CIUDAD | CAMPO, MANANA | TARDE | NOCHE, 80, 60, 260, 1], ['perro', CIUDAD | CAMPO, NOCHE, 22, 70, 200, .5], ['perro', CIUDAD | CAMPO, DIA, 60, 70, 200, .5], ['rata', CIUDAD, NOCHE, 40, 4, 10, 0], ['ranita', CAMPO, NOCHE, 60, 20, 45, 0],
  ['rafaga', CAMPO | PLAYA, SIEMPRE, 30, 15, 60, 8], ['leña', CIUDAD | CAMPO, DIA, 45, 45, 150, 0], ['bisagra', CIUDAD, SIEMPRE, 50, 12, 30, 1.5], ['porton', CIUDAD, SIEMPRE, 75, 20, 60, 1.5], ['cerrojo', CIUDAD, NOCHE, 70, 10, 22, 1.2], ['escoba', CIUDAD, AMANECE | MANANA, 20, 9, 26, 0], ['toldo', PLAZA, DIA, 14, 5, 26, 2],
  ['monedas', PLAZA, DIA, 7, 2, 11, 1], ['cajon', PLAZA, DIA, 11, 5, 32, .3], ['cuchilla', PLAZA, DIA, 6, 4, 24, .9], ['agua_cae', PLAZA | PLAYA, DIA, 24, 4, 18, .6], ['soga_barco', PLAYA, SIEMPRE, 15, 15, 45, 1], ['gota', TUNEL, SIEMPRE, 2.6, 2, 18, 1], ['rata', TUNEL, SIEMPRE, 32, 4, 11, 0], ['cadena', TUNEL, SIEMPRE, 90, 12, 32, 0] ];
// los que trabajan siempre en el mismo lugar: [sonido, x, z, cuando, cada cuantos segundos, golpes seguidos]. Las lavanderas, en la orilla; los talleres, en las casas que les dio mundo/tiendas/lugares.json
const OFICIOS = LAVAN.map(([x, z], i) => ['lavandera', x, z, MANANA | TARDE, 1.35 + i * .13, 9 + i]), TALLER = { herreria: ['yunque', 1.1, 9], hojalateria: ['yunque', .8, 7], carpinteria: ['carpintero', 2, 6] };
const talleres = L => L.filter(l => l[2] in TALLER).map(([x, z, r], i) => { const [que, cada, van] = TALLER[r]; return [que, x, z, MANANA | TARDE, cada + i % 4 * .07, van + i % 5]; });
// torres: [sonido, x, y, z]
const CABILDO = [-31, 27, -152], REPICAN = [['campana_grande', 95, 20, -114], ['campana_chica', -236, 22, 2], ['campana_chica', -491, 22, 6], ['campana_chica', -690, 12, -3829]], DESCALZOS = new Set(['negro', 'negra', 'mujer']), CASCO = new Set(['caballo', 'burro', 'mula']);
// que dice cada animal y cada cuantos segundos habla alguno de los que estan cerca
const DICEN = { caballo: ['resoplido', 'relincho', .12], burro: ['rebuzno', null, 0], vaca: ['vaca', null, 0], buey: ['vaca', 'cencerro', .6], toro: ['toro', null, 0], ternero: ['ternero', null, 0], oveja: ['oveja', null, 0], chancho_lanudo: ['chancho', null, 0], pavo: ['pavo', null, 0], pato: ['pato', null, 0], gaviota: ['gaviota', null, 0], paloma_barrada: ['paloma', null, 0], garza_mora: ['garza', null, 0], rata: ['rata', null, 0] };
const CADA = { caballo: 11, burro: 55, vaca: 12, buey: 9, toro: 16, ternero: 18, oveja: 9, chancho_lanudo: 5, pavo: 10, pato: 8, gaviota: 6, paloma_barrada: 9, garza_mora: 40, rata: 14 }, OYE = 90;
// lugares de la tabla de fuentes
const L_BANDERA = 0, L_RIO = 1, L_ARROYO = 4, L_HOJAS = 5, L_PASTO = 8, L_RUEDAS = 9, L_GUITARRA = 15, L_BRASERO = 16, L_RELOJ = 17, L_FIJOS = 20, BAJO = -4000; // BAJO: a los tuneles se los corre para abajo, y asi lo de la ciudad no se oye
const al = (a, b) => a + Math.random() * (b - a);

export async function ponerSonidos({ S, E, V, HAB, arboles, fogones, moscas, bandera, barcos }) {
  const lee = u => fetch(SITIO + u).then(r => { if (!r.ok) throw new Error(u + ': ' + r.status); return r.json(); }), [j, lugares] = await Promise.all([lee('recursos/sonido/banco.json'), lee('mundo/tiendas/lugares.json')]), n = {}; j.sonidos.forEach((s, i) => { if (s.tomas && !s.voz) n[s.id] = i; }); const lejos = Float32Array.from(j.sonidos, s => s.lejos), K = emisor(S, n);
  // ---------- tablas ----------
  const A = AMBIENTE.filter(a => a[0] in n), nA = A.length, aQue = Int16Array.from(A, a => n[a[0]]), aZona = Uint8Array.from(A, a => a[1]), aHora = Uint8Array.from(A, a => a[2]), aCada = Float32Array.from(A, a => a[3]), aDe = Float32Array.from(A, a => a[4]), aA = Float32Array.from(A, a => a[5]), aY = Float32Array.from(A, a => a[6]), aFalta = Float32Array.from(A, a => Math.random() * a[3]);
  const W = [...OFICIOS, ...talleres(lugares)].filter(a => a[0] in n), nW = W.length, wQue = Int16Array.from(W, a => n[a[0]]), wX = Float32Array.from(W, a => a[1]), wZ = Float32Array.from(W, a => a[2]), wY = Float32Array.from(W, a => piso(a[1], a[2]) + .8), wHora = Uint8Array.from(W, a => a[3]), wCada = Float32Array.from(W, a => a[4]), wVan = Float32Array.from(W, a => a[5]), wFalta = Float32Array.from(W, () => al(0, 9)), wLleva = new Uint8Array(nW);
  const T = Object.keys(DICEN), nT = T.length, tipo = new Map(T.map((t, i) => [t, i])), dice = Int16Array.from(T, t => n[DICEN[t][0]] ?? -1), otra = Int16Array.from(T, t => n[DICEN[t][1]] ?? -1), cuanto = Float32Array.from(T, t => DICEN[t][2]), cada = Float32Array.from(T, t => CADA[t]), falta = Float32Array.from(T, t => Math.random() * CADA[t]), hay = new Uint16Array(nT), cual = new Int32Array(nT);
  // la orilla del rio, cada 10 metros: donde el suelo queda a la altura del agua
  const nR = 241, orilla = new Float32Array(nR); for (let i = 0; i < nR; i++) { const x = (i - 120) * 10; let a = 205, b = 420; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (suelo(x, m) > RIO) a = m; else b = m; } orilla[i] = a; }
  const nH = arboles.length / 2, FIJO = []; for (const [x, y, z] of fogones) FIJO.push(['fogon', x, y, z, 1]); for (const [x, z] of moscas) FIJO.push(['mosca', x, piso(x, z) + .8, z, DIA]); for (const [x, z] of barcos) FIJO.push(['bote', x, RIO, z, SIEMPRE]); FIJO.length = Math.min(FIJO.length, MAXF - 8 - L_FIJOS);
  const nF = FIJO.length, fQue = Int16Array.from(FIJO, f => n[f[0]] ?? -1), fHora = Uint8Array.from(FIJO, f => f[0] === 'fogon' ? SIEMPRE : f[4]), fP = Float32Array.from(FIJO.flatMap(f => [f[1], f[2], f[3]])); let puestaHora = -1;
  const hx = new Float32Array(3), hz = new Float32Array(3), hd = new Float32Array(3), rx = new Float32Array(6).fill(1e9), rz = new Float32Array(6), rv = new Float32Array(6), ruedas = []; let cx = 0, cy = 0, cz = 0, zona = 0, hora = 0, lento = 0, abajo = false, yoX = 1e9, yoZ = 0, yoD = 0, golpesReloj = 0, tReloj = 0, tReza = 0, taba = '', lazo = 0, estado = '', antes = -1;
  const num = { piedra: n.paso_piedra, tierra: n.paso_tierra, barro: n.paso_barro, pasto: n.paso_pasto, agua: n.agua_paso, descalzo: n.descalzo, casco: n.casco_tierra, cascoP: n.casco_piedra, pezuna: n['pezuña'] };

  const piedra = (x, z) => Math.abs(z) < 12 && Math.abs(x) < 70; // la Recova y sus veredas
  function pisa(x, z, alto) { if (enElRio(x, z) > .05) return num.agua; const p = piso(x, z); if (Math.abs(alto - p) > .4 || piedra(x, z)) return num.piedra; if (x * x + z * z > 810000 && aLaVia(x, z) > 1) return num.pasto; return E.barro > 65 ? num.barro : num.tierra; }
  // ---------- lo que avisan los demas ----------
  function paso(s, x, z) { if (s === V.propio) return; const y = s.caja.position.y, q = pisa(x, z, y); K.golpe(q === num.tierra && DESCALZOS.has(s.q) ? num.descalzo : q, x, y, z, .8); }
  function pata(b, x, z) { const r = b.s.radio, y = b.caja.matrixWorld.elements[13]; if (CASCO.has(b.t)) { K.golpe(piedra(x, z) ? num.cascoP : num.casco, x, y, z, b.vel > 3 ? 1 : .7); if (b.jinete && Math.random() < .12) K.golpe(n.apero, x, y + 1, z, .8); } else if (r > 1.2) K.golpe(num.pezuna, x, y, z, .8); }
  function ladra(x, z, i, h) { K.golpe(n.perro, x, piso(x, z) + .4, z, 1, .85 + (h * 31 % 1) * .3); } // cada perro, con su tono
  function pagina(id) { if (id in n) { K.plano(n[id]); S.commit('golpes'); } }

  function ambiente(dt) { const y0 = abajo ? cy : 0; for (let i = 0; i < nA; i++) { if (!(aZona[i] & zona) || !(aHora[i] & hora)) continue; if ((aFalta[i] -= dt) > 0) continue; aFalta[i] = aCada[i] * al(.45, 1.6); const a = Math.random() * 6.2832, d = al(aDe[i], aA[i]), x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; K.golpe(aQue[i], x, abajo ? y0 + aY[i] - 1 : piso(x, z) + aY[i], z, al(.7, 1)); } }
  function trabajan(dt) { for (let i = 0; i < nW; i++) { if (!(wHora[i] & hora)) continue; if ((wFalta[i] -= dt) > 0) continue; const dx = wX[i] - cx, dz = wZ[i] - cz; if (dx * dx + dz * dz > lejos[wQue[i]] ** 2) { wFalta[i] = 1; continue; } if (++wLleva[i] > wVan[i]) { wLleva[i] = 0; wFalta[i] = al(6, 22); } else wFalta[i] = wCada[i] * al(.93, 1.07); K.golpe(wQue[i], wX[i], wY[i], wZ[i], al(.8, 1)); } }
  // de cada clase de animal, habla uno al azar entre los que estan cerca
  function hablan(dt) { const L = V.fauna.TODOS; hay.fill(0); for (let i = 0; i < L.length; i++) { const b = L[i]; if (b.fuera || !(b.d < OYE)) continue; const t = tipo.get(b.t); if (t === undefined) continue; hay[t]++; if (Math.random() * hay[t] < 1) cual[t] = i; }
    for (let t = 0; t < nT; t++) { if (!hay[t] || dice[t] < 0 || (falta[t] -= dt * Math.min(2, .6 + hay[t] * .2)) > 0) continue; falta[t] = cada[t] * al(.5, 1.6); const M = L[cual[t]].caja.matrixWorld.elements; K.golpe(otra[t] >= 0 && Math.random() < cuanto[t] ? otra[t] : dice[t], M[12], M[13] + .8, M[14], al(.75, 1)); }
    const G = V.gallinas.B; if (G.n && (gallina -= dt) < 0) { gallina = al(1, 4); const i = G.lista[(Math.random() * G.n) | 0], x = G.x[i], z = G.z[i]; if ((x - cx) ** 2 + (z - cz) ** 2 < 2000) K.golpe(n.gallina, x, piso(x, z) + .3, z, G.susto[i] > .5 ? 1 : .7); } } let gallina = 1;

  // lo que no para pero cambia de lugar con uno: cuatro veces por segundo
  function cerca() {
    for (let k = 0; k < 3; k++) { const i = Math.round(cx / 10) + 120 + (k - 1) * 4; if (i >= 0 && i < nR) K.fuente(L_RIO + k, n.rio_orilla, (i - 120) * 10, RIO, orilla[i], k === 1 ? 1 : .7); else K.calla(L_RIO + k); }
    let ax = 0, az = 0, ad = 1e9; if (zona & CAMPO || cz < -700) { for (let r = 0; r <= 40 && ad > 1e8; r += r < 10 ? 5 : 10) for (let k = 0; k < 10; k++) { const a = k * .6283, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (cauce(x, z) > .5) { ax = x; az = z; ad = r; break; } } } if (ad < 1e8) K.fuente(L_ARROYO, n.arroyo, ax, suelo(ax, az), az); else K.calla(L_ARROYO);
    hd.fill(2500); for (let i = 0; i < nH; i++) { const x = arboles[i * 2], z = arboles[i * 2 + 1], d = (x - cx) ** 2 + (z - cz) ** 2; if (d >= hd[2]) continue; let k = 2; while (k > 0 && hd[k - 1] > d) { hd[k] = hd[k - 1]; hx[k] = hx[k - 1]; hz[k] = hz[k - 1]; k--; } hd[k] = d; hx[k] = x; hz[k] = z; } for (let k = 0; k < 3; k++) if (hd[k] < 2500) K.fuente(L_HOJAS + k, n.hojas, hx[k], piso(hx[k], hz[k]) + 5, hz[k], .8); else K.calla(L_HOJAS + k);
  }
  function rueda(o, dt) { let i = ruedas.indexOf(o); if (i < 0) { if (ruedas.length > 5) return; i = ruedas.push(o) - 1; } const M = o.matrixWorld.elements, x = M[12], z = M[14], v = Math.hypot(x - rx[i], z - rz[i]) / Math.max(dt, .004); rx[i] = x; rz[i] = z; rv[i] += ((v < 6 ? v : 0) - rv[i]) * Math.min(1, dt * 3); if (rv[i] > .12 && o.visible) K.fuente(L_RUEDAS + i, piedra(x, z) ? n.rueda_piedra : n.rueda_tierra, x, M[13] + .5, z, Math.min(1, rv[i] / .7), .95 + i * .02); else K.calla(L_RUEDAS + i); }
  function camas(alto, campo, dentro) { const a = Math.max(0, Math.min(1, (alto - 25) / 70)); K.cama(0, n.viento_campo, campo * (1 - a) * (1 - .6 * dentro)); K.cama(1, n.viento_ciudad, (1 - campo) * (1 - a) * (1 - .6 * dentro)); K.cama(2, n.viento_altura, a); K.cama(3, undefined); }

  // ---------- en cada cuadro ----------
  // c: la camara. yo: los pies del que juega, o null si vuela. momento: 0 a 3. mas: los carros, la guitarra que se oiga y si se esta bajo techo
  function cuadro(dt, c, yaw, yo, alto, momento, carros, toca, adentro) {
    cx = c.x; cy = c.y; cz = c.z; if (abajo) { abajo = false; } hora = 1 << momento; const d = Math.sqrt(cx * cx + cz * cz), campo = Math.max(0, Math.min(1, (d - 500) / 600)), sube = cy - suelo(cx, cz); zona = (d > 800 ? CAMPO : cz > 222 ? PLAYA : CIUDAD) | (Math.abs(cx) < 60 && cz > 8 && cz < 75 ? PLAZA : 0); if (sube > 60) zona = 0;
    K.oido(cx, cy, cz, yaw, adentro); K.fuente(L_BANDERA, n.bandera, bandera[0], bandera[1], bandera[2]); K.fuente(L_RELOJ, n.reloj, CABILDO[0], CABILDO[1], CABILDO[2], .8); camas(sube, campo, adentro);
    if (puestaHora !== hora) { puestaHora = hora; for (let i = 0; i < nF; i++) if (fQue[i] >= 0 && fHora[i] & hora) K.fuente(L_FIJOS + i, fQue[i], fP[i * 3], fP[i * 3 + 1], fP[i * 3 + 2], 1, .94 + i * .037 % .12); else K.calla(L_FIJOS + i); if (antes >= 0) { golpesReloj = 1; tReloj = 3; tReza = 9; } antes = momento; }
    if ((lento -= dt) < 0) { lento = .25; cerca(); } for (let i = 0; i < carros.length; i++) rueda(carros[i], dt);
    if (toca) { K.fuente(L_GUITARRA, n.guitarra, toca.x, toca.y, toca.z, 1, 1, adentro ? 0 : .35); K.fuente(L_BRASERO, n.brasero, toca.x + 1, toca.y, toca.z + 1, 1, 1, adentro ? 0 : .6); } else { K.calla(L_GUITARRA); K.calla(L_BRASERO); }
    if (golpesReloj && (tReloj -= dt) < 0) { golpesReloj = 0; K.golpe(n.campana_cabildo, CABILDO[0], CABILDO[1], CABILDO[2]); } if (tReza > 0 && (tReza -= dt) <= 0) { const r = (Math.random() * 3) | 0, q = REPICAN[d > 2000 ? 3 : r]; if (hora & (AMANECE | TARDE)) K.golpe(n.repique, 300, 15, -620, 1); K.golpe(n[q[0]], q[1], q[2], q[3]); }
    ambiente(dt); trabajan(dt); hablan(dt); bandadas(); juegan(dt);
    if (yo) { const dx = yo.x - yoX, dz = yo.z - yoZ, l = Math.sqrt(dx * dx + dz * dz); yoX = yo.x; yoZ = yo.z; if (l < 2) { yoD += l; const v = l / Math.max(dt, .004), largo = v > 2.5 ? 1.15 : .72; if (yoD > largo) { yoD = 0; const q = pisa(yo.x, yo.z, alto); K.golpe(q, yo.x, alto, yo.z, v > 2.5 ? 1 : .75); if (v > 2.5) K.golpe(n.ropa, yo.x, alto + 1, yo.z); } } }
    S.commit('golpes');
  }
  // un bando que levanta vuelo (mundo/animales/palomas.js): modo 1 es volando
  const volaba = new Uint8Array(64); function bandadas() { const B = V.palomas?.B; if (!B) return; const m = B.bandos < 64 ? B.bandos : 64; for (let b = 0; b < m; b++) { const va = B.modo[b] === 1 ? 1 : 0; if (va === volaba[b]) continue; volaba[b] = va; if (!va || B.duerme[b] || B.esp[b] !== 0) continue; const i = B.i0[b]; K.golpe(n.paloma_vuela, B.x[i], B.y[i], B.z[i]); } }
  // la taba que cae y el que enlaza
  function juegan(dt) { const t = HAB?.taba, l = HAB?.corrida; if (t && t.estado !== taba) { taba = t.estado; if (taba === 'rueda' && t.hueso) K.golpe(n.taba_cae, t.hueso.position.x, t.hueso.position.y, t.hueso.position.z); } if (!l || l.jinete.b.fuera) return; if (l.estado !== estado) { estado = l.estado; if (estado === 'tironea') K.golpe(n.toro, l.novillo.x, l.novillo.y + 1, l.novillo.z); if (estado === 'corre') K.golpe(n.rebenque, l.jinete.x, l.jinete.y + 1.5, l.jinete.z); } if (estado === 'corre' && (lazo -= dt) < 0) { lazo = .8; K.golpe(n.lazo_gira, l.jinete.x, l.jinete.y + 2.6, l.jinete.z); } }
  // bajo tierra: solo lo del tunel, con el que escucha corrido lejos de la ciudad
  function tunel(dt, c, yaw, momento) { abajo = true; cx = c.x; cy = c.y + BAJO; cz = c.z; zona = TUNEL; hora = 1 << momento; K.oido(cx, cy, cz, yaw, 0); K.cama(0, undefined); K.cama(1, undefined); K.cama(2, undefined); K.cama(3, n.tunel, 1); ambiente(dt); const dx = cx - yoX, dz = cz - yoZ, l = Math.sqrt(dx * dx + dz * dz); yoX = cx; yoZ = cz; if (l < 2 && (yoD += l) > .7) { yoD = 0; K.golpe(num.piedra, cx, cy - 1.6, cz, .8); } S.commit('golpes'); }
  return { cuadro, tunel, paso, pata, ladra, pagina, n };
}
