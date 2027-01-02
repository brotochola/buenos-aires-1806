// Las plantas del centro que eligio Facundo: parra, jazmin del pais, madreselva, naranjo, limonero, duraznero, higuera, y macetas con clavel, rosa criolla, calendula y salvia.
// Donde va cada una: en las casas del mapa lo dice mundo/ciudad/casas.js (piezas que empiezan con pl_); en las manzanas de la plaza, enLaPlaza(), aca abajo.
// Parra, jazmin, madreselva y clavel son tarjetas con mundo/plantas/hojas.webp (las dibuja mundo/plantas/dibuja.mjs). La higuera es la de mundo/oeste/taller. Las demas tienen hojas de verdad: mallas.js.
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { porVista, SOLO_SOMBRA } from '../../src/dibujo/recorte.js';
import { reparte, sale } from '../../src/dibujo/detalle.js';
import { mergeGeometries } from '../../src/lib/three.js';
import { materiaPlanta, cargaTextura } from '../../src/dibujo/materia.js';
import { suelo } from '../../src/terreno.js';
import { pinta, geoMaceta, cabe, MACETAS } from './macetas.js';
import { malla, matPlanta, altoDe, TALLAS, ARBOL } from './mallas.js';
import { cargaLejos, matCopa, Fotos } from './lejos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, Y = V(0, 1, 0);
let sem = 1; const az = (a = 0, b = 1) => a + (sem = (sem * 16807) % 2147483647) / 2147483647 * (b - a);
const CEL = { naranjo: 0, limonero: 1, citrico: 2, parra: 3, rosal: 4, jazmin: 5, madreselva: 6, clavel: 7, rosal_v: 8, jazmin_v: 9, madreselva_v: 10, parra_v: 11 }, celda = n => [CEL[n] % 4 / 4, 1 - ((CEL[n] >> 2) + 1) / 3];

// un monton de tarjetas con hojas. Cada una nace en p, crece hacia d y mira hacia n; va doblada por el medio
class Hojas {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.e = []; this.i = []; }
  pon(cel, p, d, n, k, { luz = 1, cae = .12, ancho = 1, dobla = .16, viento = .6, giraN = null } = {}) {
    const [u0, v0] = celda(cel), b = this.p.length / 3, dd = d.clone().normalize(), l = dd.clone().cross(n).normalize(), nn = l.clone().cross(dd).normalize(), t = az(.84, 1.14), col = [t * az(.95, 1.08), t, t * az(.92, 1.04)], esp = az() < .5, no = giraN || nn;
    for (const f of [0, .55, 1]) for (const s of [-1, 0, 1]) { const q = p.clone().addScaledVector(dd, k * f).addScaledVector(l, k / 2 * s * ancho).addScaledVector(nn, (Math.abs(s) * -dobla - f * f * cae) * k); this.p.push(q.x, q.y, q.z); const m = no.clone().addScaledVector(l, s * .35).normalize(); this.n.push(m.x, m.y, m.z); this.u.push(u0 + (.5 + (esp ? -s : s) * .49) / 4, v0 + (.01 + f * .98) / 3); this.c.push(...col); this.e.push(viento * (.4 + .6 * f), luz); }
    for (const j of [0, 1]) for (const i of [0, 1]) { const a = b + j * 3 + i; this.i.push(a, a + 1, a + 4, a, a + 4, a + 3); }
  }
  geo() { return arma(this); }
}
const arma = m => { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', m.p, 3], ['normal', m.n, 3], ['uv', m.u, 2], ['color', m.c, 3], ['ext', m.e, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(m.i); return g; };
const cano = (P, r0, r1, n = 5, col = [.115, .085, .06]) => { const c = new THREE.CatmullRomCurve3(P), k = Math.max(3, P.length * 2), g = new THREE.TubeGeometry(c, k, 1, n, false), p = g.attributes.position, q = V(); for (let i = 0; i <= k; i++) { c.getPointAt(i / k, q); const r = r0 + (r1 - r0) * i / k; for (let j = 0; j <= n; j++) { const a = i * (n + 1) + j; p.setXYZ(a, q.x + (p.getX(a) - q.x) * r, q.y + (p.getY(a) - q.y) * r, q.z + (p.getZ(a) - q.z) * r); } } return pinta(g, col); };
const viga = (a, b, w, h, col) => { const d = b.clone().sub(a), g = new THREE.BoxGeometry(w, d.length(), h); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return pinta(g, col); };
const corre = (g, x, y, z) => (g.translate(x, y, z), g), PALO = [.15, .11, .075];

// el clavel y las otras flores nacen en el piso: la maceta va aparte (mundo/plantas/macetas.js)
function clavel(n, fino) { sem = 31 + n; const H = new Hojas(), k = fino ? 9 : 4; for (let i = 0; i < k; i++) { const a = i / k * TAU + az(-.2, .2), d = V(Math.cos(a) * .42, 1, Math.sin(a) * .42); H.pon('clavel', V(Math.cos(a) * .05, 0, Math.sin(a) * .05), d, V(Math.cos(a), -.3, Math.sin(a)), az(.40, .50) * (fino ? 1 : 1.12), { cae: az(.1, .42), viento: .4, giraN: V(Math.cos(a) * .6, .8, Math.sin(a) * .6) }); } return { hoja: H.geo() }; }
const verdes = (cel, i) => (i * .7549 + .21) % 1 < .70 ? cel + '_v' : cel; // siete de cada diez ramitas van sin flor
// sobre una pared en z = 0, creciendo hacia +z. Alto 3 m
function pared(cel, fino, se) { sem = se; const H = new Hojas(), P = []; for (let i = 0; i < 4; i++) { const u = (i - 1.5) * .12; P.push(cano([V(u * .3, -.1, .10), V(u * 2.2, .8, .06), V(u * 4.5 + az(-.1, .1), 1.7, .06), V(u * 6.5 + az(-.2, .2), 2.7, .05)], .019, .007, 4)); } const n = fino ? 118 : 42;
  for (let i = 0; i < n; i++) { const y = .35 + ((i + .5) / n) ** .85 * 2.55, w = .55 + .75 * Math.sin(Math.PI * Math.min(1, y / 3.6)), u = (((i * .618) % 1) * 2 - 1) * w + az(-.12, .12), cuelga = az() < .32, d = cuelga ? V(az(-.7, .7), -.8, .35) : V(u * .5 + az(-.7, .7), 1, az(.05, .5)); H.pon(verdes(cel, i), V(u, y, az(.04, .13)), d, V(az(-.35, .35), .25, 1), az(.42, .66) * (fino ? 1 : 1.5), { cae: az(-.05, .2), luz: .55 + .45 * y / 3, viento: .5, giraN: V(az(-.5, .5), .45, 1).normalize() }); } return { hoja: H.geo(), palo: mergeGeometries(P) }; }
// se asoma por arriba de una tapia de 2,58 m y cuelga hacia la calle
function tapia(cel, fino, se) { sem = se; const H = new Hojas(), n = fino ? 104 : 38; for (let i = 0; i < n; i++) { const u = (((i * .618) % 1) * 2 - 1) * 1.7, borde = 1 - (Math.abs(u) / 1.95) ** 2, t = (i + .5) / n; if (t < .45) { H.pon(verdes(cel, i), V(u, 2.55 + az(0, .16) * borde, az(-.42, .02)), V(az(-.8, .8), az(.35, 1.1), az(-.4, .9)), V(az(-.3, .3), .9, .5), az(.44, .66) * (fino ? 1 : 1.45), { luz: .95, viento: .8, giraN: V(az(-.4, .4), 1, .35).normalize() }); continue; }
    const cae = (t - .45) / .55 * 1.05 * borde; H.pon(verdes(cel, i), V(u, 2.62 - cae, az(.09, .17)), V(az(-.45, .45), -1, az(.05, .35)), V(az(-.3, .3), .2, 1), az(.42, .60) * (fino ? 1 : 1.45), { luz: .8, cae: az(-.1, .1), viento: .8, giraN: V(az(-.4, .4), .5, 1).normalize() }); } return { hoja: H.geo() }; }
// parral de palo a pique, 3,4 x 3,4 m
function parral(fino) { sem = 5; const H = new Hojas(), P = [], w = 1.6, h = 2.35; for (const a of [-1, 1]) for (const b of [-1, 1]) P.push(viga(V(a * w, -.3, b * w), V(a * w + az(-.04, .04), h, b * w), .12, .12, PALO)); for (const a of [-1, 1]) P.push(viga(V(a * w, h + .05, -w - .2), V(a * w, h + .05, w + .2), .10, .11, PALO)); for (let i = 0; i < 6; i++) { const z = -w + i * w * .4; P.push(viga(V(-w - .2, h + .14 + az(-.01, .01), z), V(w + .2, h + .14, z + az(-.08, .08)), .07, .07, PALO)); }
  P.push(cano([V(-w + .16, -.1, -w + .14), V(-w + .02, .7, -w + .2), V(-w + .2, 1.5, -w + .06), V(-w + .1, 2.2, -w + .2), V(-w + .7, h + .24, -w + .8), V(.1, h + .24, .1), V(1, h + .24, 1.1)], .055, .018, 7)); P.push(cano([V(-w + .7, h + .24, -w + .8), V(.2, h + .25, -.9), V(1.4, h + .24, -1)], .028, .012, 5), cano([V(-.9, h + .24, -.7), V(-.8, h + .25, .4), V(-1.1, h + .24, 1.4)], .028, .012, 5));
  const n = fino ? 172 : 56; for (let i = 0; i < n; i++) { const x = (((i * .7549) % 1) * 2 - 1) * (w + .15), z = (((i * .5698) % 1) * 2 - 1) * (w + .15), an = az(0, TAU), ca = i % 7 === 0; if (ca) { const lado = i % 2 ? V(Math.sign(x), 0, 0) : V(0, 0, Math.sign(z)); H.pon('parra', V(lado.x ? lado.x * (w + .12) : x, h + .16, lado.z ? lado.z * (w + .12) : z), lado.clone().multiplyScalar(.35).add(V(az(-.3, .3), -1, az(-.3, .3))), lado.clone().add(V(0, .3, 0)), az(.62, .86), { luz: .8, viento: 1.2, giraN: lado.clone().add(V(0, .6, 0)).normalize() }); continue; }
    H.pon(i % 9 ? 'parra' : 'parra_v', V(x, h + az(.18, .32), z), V(Math.cos(an), az(-.05, .22), Math.sin(an)), V(az(-.2, .2), 1, az(-.2, .2)), az(.66, .92) * (fino ? 1 : 1.5), { luz: 1, viento: .7, cae: az(.05, .25), giraN: V(az(-.4, .4), 1, az(-.4, .4)).normalize() }); } return { hoja: H.geo(), palo: mergeGeometries(P) }; }

// ---------- las manzanas de la plaza: balcones y puertas de piezas.json ----------
const dado = (x, z) => { let s = (Math.imul(Math.round(x * 10), 374761393) ^ Math.imul(Math.round(z * 10), 668265263)) | 0; return (a = 0, b = 1) => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a); }; };
function enLaPlaza(INS, PL, choca, arboles) {
  const fuera = (x, z) => z > 100 || Math.abs(x) > 230 || Math.hypot(x + 75, z + 20) < 10, local = (l, u, y, v) => [l[0] + Math.cos(l[3]) * u + Math.sin(l[3]) * v, l[1] + y, l[2] - Math.sin(l[3]) * u + Math.cos(l[3]) * v], pone = (n, p, g, k = 1) => (PL[n] ??= []).push([...p, g, k, k]);
  for (const l of INS.balcon) { if (fuera(l[0], l[2])) continue; const casa = dado(Math.round(l[0] / 14) * 14 + 3, Math.round(l[2] / 14) * 14 + 7)(), r = dado(l[0], l[2]); if (casa > .5) continue; const k = 1 + (r() * 2.6 | 0); for (let i = 0; i < k; i++) pone('pl_clavel' + (r() * 2 | 0), local(l, [-.72, .70, .06][i] + r(-.07, .07), -.04, .60), r(0, 6.28), r(.92, 1.12)); }
  const cerca = (x, z, d) => arboles.some(a => Math.hypot(a[0] - x, a[1] - z) < d) || INS.aljibe.some(a => Math.hypot(a[0] - x, a[2] - z) < d);
  for (const n of ['puerta', 'puerta_v', 'puerta_a']) for (const l of INS[n]) { if (fuera(l[0], l[2]) || l[1] > .3) continue; const r = dado(l[0], l[2] + 5), patio = l[5] < .85;
    if (patio) { const [px, , pz] = local(l, 0, 0, 2.3); if (r() < .30 && !cerca(px, pz, 3.6) && ![[-1.8, .5], [1.8, .5], [-1.8, 4.2], [1.8, 4.2], [0, 2.3], [0, 4.2]].some(([u, v]) => { const p = local(l, u, 0, v); return choca(p[0], p[2]); }) && !(PL.pl_parral || []).some(q => Math.hypot(q[0] - px, q[2] - pz) < 9)) pone('pl_parral', [px, l[1], pz], l[3]); if (r() < .4) pone(r() < .5 ? 'pl_rosal' : 'pl_clavel' + (r() * 2 | 0), local(l, r() < .5 ? -1.02 : 1.02, 0, .42), r(0, 6.28), 1); continue; }
    if (r() > .20) continue; const y = l[1] > .05 ? 0 : .1, rosa = r() < .35; for (const s of r() < .5 ? [-1, 1] : [1]) pone(rosa ? 'pl_rosal' : 'pl_clavel' + (r() * 2 | 0), local(l, s * 1.42, y, rosa ? .36 : .28), r(0, 6.28), rosa ? .95 : 1.2); }
}

// Que se pone en cada lugar que las casas dejan para una maceta: [recipiente, flor, de cada cien cuantas]. balcon: en alto; piso: al lado de una puerta o en un patio; tina: donde entra algo grande
const ARREGLOS = { balcon: [['cajon', 'clavel', 22], ['cajon', 'calendula', 16], ['chica', 'clavel', 28], ['chica', 'calendula', 14], ['chica', 'rosa', 10], ['chica', 'salvia', 10]], piso: [['chica', 'clavel', 26], ['grande', 'clavel', 16], ['tinaja', 'clavel', 8], ['grande', 'calendula', 16], ['tinaja', 'calendula', 6], ['chica', 'salvia', 8], ['grande', 'salvia', 8], ['grande', 'rosa', 12]], tina: [['tina', 'rosa', 50], ['tinaja', 'rosa', 20], ['grande', 'rosa', 12], ['tina', 'calendula', 10], ['tina', 'salvia', 8]] };
// Reparte los lugares (pl_clavel0, pl_clavel1 y pl_rosal; en el septimo numero, si lo hay, hacia donde mira el balcon) en una lista por recipiente y una por flor. Sale del lugar: siempre da lo mismo
function llenaMacetas(PL) {
  const potes = {}, flores = {}; for (const k of ['pl_clavel0', 'pl_clavel1', 'pl_rosal']) for (const [x, y, z, g, s, , recto] of PL[k] || []) { const r = dado(x + 3, z - 5), alto = y - suelo(x, z) > 2, L = ARREGLOS[k === 'pl_rosal' ? 'tina' : alto ? 'balcon' : 'piso'].filter(a => a[0] !== 'cajon' || recto !== undefined); let n = r() * L.reduce((a, q) => a + q[2], 0); const [m, f] = L.find(q => (n -= q[2]) < 0) || L[0], gira = m === 'cajon' ? recto : g, c = Math.cos(gira), q = Math.sin(gira);
    (potes[m] ??= []).push([x, y, z, gira, s, s]); for (const [a, h, b, e] of cabe(f, m)) (flores[f] ??= []).push([x + (a * c + b * q) * s, y + h * s, z + (b * c - a * q) * s, r(0, 6.28), e * s * r(.92, 1.06), e * s * r(.92, 1.08)]); }
  return { potes, flores };
}

const LEJOS = { clavel: [20, 62], pared: [30, 110], tapia: [32, 130], parral: [34, 130] }; // hasta donde va entera, y hasta donde se dibuja la simple
const CASA = .87; // las casas piden los frutales para un arbol de 3,70 m, y el nuevo mide 4,24
const FRUTAL = 75, SOMBRA = 150; // hasta FRUTAL los arboles van con ramas de verdad; mas lejos, una foto (lejos.js). El mapa de sombras llega hasta 150 m
export async function ponerPlantas({ esc, INS, CIU, frutales, cardos, pitas, ombues, choca, troncos }) {
  const [J, bin, CA, tH, tC, tO] = await Promise.all([fetch(SITIO + 'mundo/oeste/modelos.json').then(r => r.json()), fetch(SITIO + 'mundo/oeste/modelos.bin').then(r => r.arrayBuffer()), fetch(SITIO + 'mundo/carteles/ciudad.json').then(r => r.json()).then(c => Object.values(c).flat().filter(Array.isArray)), cargaTextura(SITIO + 'mundo/plantas/hojas.webp'), cargaTextura(SITIO + 'mundo/oeste/tex/corteza.jpg'), cargaTextura(SITIO + 'mundo/oeste/tex/hojas.webp'), cargaLejos()]);
  for (const t of [tH, tC, tO]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; } tC.wrapS = tC.wrapT = THREE.RepeatWrapping;
  const conFina = (o, f) => { const m = new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, vertexColors: true, ...o }); m.userData.hacer = f; return m; };
  const MAT = { hoja: conFina({ map: tH, alphaTest: .42 }, () => materiaPlanta(tH, { viento: .02 })), malla: matPlanta(), copa: matCopa(), otra: conFina({ map: tO, alphaTest: .42 }, () => materiaPlanta(tO, { viento: .0035 })), palo: conFina({}, () => materiaPlanta(null, { hoja: false, viento: 0 })), corteza: conFina({ map: tC }, () => materiaPlanta(tC, { hoja: false, viento: 0 })) };
  const saca = n => { const r = J.mallas.find(m => m.n === n), k = r.nv, p = new Uint16Array(bin, r.p, k * 4), c = new Uint8Array(bin, r.c, k * 4), no = new Int8Array(bin, r.no, k * 4), u = new Uint16Array(bin, r.u, k * 2), m = { p: [], n: [], u: [], c: [], e: [], i: [...new Uint16Array(bin, r.i, r.ni)] }; for (let i = 0; i < k; i++) { for (let e = 0; e < 3; e++) { m.p.push(r.min[e] + p[i * 4 + e] / 65535 * r.esc[e]); m.n.push(no[i * 4 + e] / 127); m.c.push((c[i * 4 + e] / 255) ** 2 * r.cm); } m.e.push(p[i * 4 + 3] / 65535 * 16, c[i * 4 + 3] / 255); m.u.push(r.uv[0] + u[i * 2] / 65535 * r.uv[1], r.uv[2] + u[i * 2 + 1] / 65535 * r.uv[3]); } return arma(m); };
  const PL = {}; for (const k in CIU) if (k.startsWith('pl_')) PL[k] = CIU[k].filter(p => !/tapia/.test(k) || !CA.some(c => Math.hypot(p[0] - c[0], p[2] - c[2]) < 2.4)) /* no tapan los carteles de las calles */; 
  // los frutales de los patios y de los fondos: la misma matriz que los de lejos (alto de 1 m), pasada a lo que mide cada arbol
  const FR = [['naranjo', altoDe('naranjo'), .84], ['limonero', altoDe('limonero'), .84], ['higuera', 4.97, .70], ['durazno', altoDe('durazno'), .88]], frutal = [[], [], [], []]; frutales.forEach((M, k) => { for (let i = 0; i < M.length; i += 16) { const y = Math.hypot(M[i + 4], M[i + 5], M[i + 6]), j = k < 2 ? k : 2 + (i / 16) % 2, e = y / FR[j][1]; frutal[j].push([M[i + 12], M[i + 13], M[i + 14], Math.atan2(-M[i + 2], M[i]), e * FR[j][2], e]); } }); const arboles = frutal.flat().map(a => [a[0], a[2]]);
  enLaPlaza(INS, PL, choca, arboles); const nuevos = {}; for (const [i, k] of ['pl_naranjo', 'pl_limonero'].entries()) { const deCasa = (PL[k] || []).map(([x, y, z, g, a, h]) => [x, y, z, g, a * CASA, h * CASA]); nuevos[k] = deCasa.length; PL[k] = [...deCasa, ...frutal[i]]; }
  const G = new THREE.Group(), T = []; esc.add(G);
  // niveles: [mallas, hasta donde van, si dan sombra]. La sombra la da siempre el mismo modelo, deSombra, a cualquier distancia: antes la daba el que se estuviera viendo, y al acercarse a un naranjo la sombra cambiaba de forma a los 26 m y otra vez a los 9
  const tipo = (L, niveles, deSombra = 0, hastaSombra = 0) => { if (!L?.length) return; const n = L.length, M = new Float32Array(n * 16), m = new THREE.Matrix4(), q = new THREE.Quaternion(); L.forEach((l, i) => m.compose(V(l[0], l[1], l[2]), q.setFromAxisAngle(Y, l[3]), V(l[4], l[5], l[4])).toArray(M, i * 16));
    const arma = ([f], r, sombra) => { let tope = 1; for (const a of L) { let c = 0; for (const b of L) if ((a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2 < (2.3 * r + 10) ** 2) c++; tope = Math.max(tope, c); } return { hasta: r, L: Object.entries(f).map(([k, g]) => { const o = new THREE.InstancedMesh(g, MAT[k], Math.min(n, tope)); o.frustumCulled = false; o.castShadow = sombra; o.receiveShadow = !sombra; o.count = 0; G.add(o); if (sombra) o.layers.set(SOLO_SOMBRA); return sombra ? o : porVista(o); }) }; }, lejos = Math.max(hastaSombra, ...niveles.map(q => q[2] ? q[1] : 0));
    T.push({ M, n, niveles: niveles.map(q => arma(q, q[1], false)) }); if (lejos) T.push({ M, n, niveles: [arma(niveles[deSombra], lejos, true)] }); };
  const talla = (q, H) => TALLAS.map((t, i) => [{ malla: malla(q, t) }, H[i], H[i] < 50]);
  // un arbol: entero, a media distancia, de lejos con la foto de sus hojas (esa da tambien la sombra), y muy lejos una foto sola. Todos tienen las mismas ramas y las mismas hojas
  const lejanos = [], arbol = (L, q, niveles) => { if (!L?.length) return; tipo(L, [...niveles, [{ copa: malla(q, 'copa') }, FRUTAL, true]], niveles.length, SOMBRA); lejanos.push([q, L]); }, frutalDe = q => [9, 20].map((h, i) => [{ malla: malla(q, ARBOL[i]) }, h, true]);
  for (const [k, q] of [['pl_naranjo', 'naranjo0'], ['pl_limonero', 'limonero0']]) arbol(PL[k], q, frutalDe(q)); for (const v of [0, 1]) arbol(frutal[3].filter((_, i) => i % 2 === v), 'durazno' + v, frutalDe('durazno' + v));
  arbol(frutal[2], 'higuera0', [[{ otra: saca('higuera0.a.hoja'), corteza: saca('higuera0.a.rama') }, 30, true]]);
  { const F = new Fotos(lejanos.reduce((a, [, L]) => a + L.length, 0)); let r = 0; for (const [q, L] of lejanos) for (const [x, y, z, g, e, h] of L) { F.pon(q, x, y, z, g, e, h, -FRUTAL, sale(x, z)); r = Math.max(r, Math.hypot(x, z)); } if (F.n) G.add(F.malla(0, 0, r)); }
  // las macetas: un dibujo por recipiente y otro por flor, asi cualquiera va con cualquiera
  const { potes, flores } = llenaMacetas(PL); for (const m in potes) tipo(potes[m], [[{ palo: geoMaceta(m) }, 75, true]]); for (const v of [0, 1]) tipo((flores.clavel || []).filter((_, i) => i % 2 === v), [[clavel(v, 1), LEJOS.clavel[0], true], [clavel(v, 0), LEJOS.clavel[1], false]]);
  for (const v of [0, 1]) tipo((flores.rosa || []).filter((_, i) => i % 2 === v), talla('rosa' + v, [5, 15, 65]), 1); for (const q of ['calendula', 'salvia']) tipo(flores[q], talla(q + '0', [4, 12, 55]), 1);
  // los ombues: los chicos de la Alameda van enteros hasta mas cerca, y la sombra la da siempre el de lejos
  for (const chico of [true, false]) tipo(ombues.filter(o => o[3] < 10 === chico).map(([x, y, z, h], i) => [x, y - .05, z, i * 2.4, h / J.meta.ombu0.h, h / J.meta.ombu0.h]), [[{ otra: saca('ombu0.a.hoja'), corteza: saca('ombu0.a.rama') }, chico ? 22 : 60, true], [{ copa: malla('ombu0', 'copa') }, 700, true]], 1);
  for (const v of [0, 1]) tipo(pitas.filter((_, i) => i % 2 === v).map(([x, y, z, e], i) => [x, y - .05, z, i * 2.4, e, e]), talla('pita' + v, [7, 24, 95]), 1);
  // en la barranca y el foso, cardos: de cada cuatro, tres son cardo negro y uno de Castilla
  for (const [q, si] of [['abrojo0', i => i % 4 < 2], ['abrojo1', i => i % 4 === 2], ['cardo0', i => i % 4 === 3]]) tipo(cardos.filter((_, i) => si(i)).map(([x, y, z, e], i) => [x, y - .03, z, i * 2.4, e * .72, e * .72]), talla(q, [4, 12, 60]), 1);
  tipo(PL.pl_parral, [[parral(1), LEJOS.parral[0], true], [parral(0), LEJOS.parral[1], true]]);
  for (const [i, c] of ['jazmin', 'madreselva'].entries()) { tipo(PL['pl_pared_' + c], [[pared(c, 1, 11 + i), LEJOS.pared[0], true], [pared(c, 0, 11 + i), LEJOS.pared[1], true]], 1); tipo(PL['pl_tapia_' + c], [[tapia(c, 1, 21 + i), LEJOS.tapia[0], true], [tapia(c, 0, 21 + i), LEJOS.tapia[1], true]], 1); }
  // contra que se choca: macetas del suelo, troncos y postes del parral
  for (const m in potes) for (const l of potes[m]) if (Math.abs(l[1] - suelo(l[0], l[2])) < 1) troncos.push([l[0], l[1], l[2], MACETAS[m].radio * l[4], .6]);
  for (const k in PL) for (const l of PL[k]) { const s = l[4]; if (/naranjo|limonero/.test(k) && PL[k].indexOf(l) >= nuevos[k]) continue; if (k === 'pl_parral') for (const a of [-1.6, 1.6]) for (const b of [-1.6, 1.6]) troncos.push([l[0] + Math.cos(l[3]) * a + Math.sin(l[3]) * b, l[1], l[2] - Math.sin(l[3]) * a + Math.cos(l[3]) * b, .08, 2.3]); else if (/naranjo|limonero/.test(k)) troncos.push([l[0], l[1], l[2], .13 * s, 2.2]); }
  return { G, cuantas: Object.fromEntries(Object.entries(PL).map(([k, l]) => [k, l.length])), PL, reparte(c, lejos) { G.visible = !lejos; if (lejos) return; for (const t of T) reparte(t.M, t.n, c, t.niveles, 5); } };
}
export { clavel, pared, parral }; // para la pagina de prototipos
