// Los carteles: tablillas pintadas en las esquinas y al lado de las puertas, muestras colgadas de un hierro y postes de madera en el campo.
// Que dicen: nombres.js. Donde van los de la ciudad: ciudad.json, que lo hace ubicar.mjs. Todos comparten una sola imagen y un solo material.
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { cargaTextura, materiaGente, tablaRuido } from '../../src/dibujo/materia.js';
import { pedazo, LADO, MEMBRILLO } from '../oeste/campo.js';
import { cede } from '../../src/dibujo/detalle.js';
import { ESTE_OESTE, NORTE_SUR, LUGARES, CAMPO, CRUCES, TAM, calle } from './nombres.js';

const PX = 300, LETRA = "Alegreya, Georgia, serif"; // PX: puntos por metro
const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
let sem = 1806; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;

// ---------- la imagen: tablas de verdad (recursos/tex/tabla) con pintura gastada encima ----------
// carteles: { w, h, t: [chico, GRANDE, chico], campo }. Los de la ciudad, letra negra sobre blanco; los del campo, letra de cal sobre la madera
async function imagen(L, CW, CH, COLS) { // CW, CH: tamaño de cada casillero; COLS: cuantos por fila
  const [fc, fn] = (await Promise.all(['_c', '_n'].map(q => cargaTextura(`${SITIO}recursos/tex/tabla${q}.jpg`, 'color')))).map(t => t.image), n = L.length + 1, W = CW * COLS, H = CH * Math.ceil(n / COLS), hoja = () => new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
  const ma = hoja(), re = hoja(), pi = hoja(), le = hoja(), celda = i => [(i % COLS) * CW, Math.floor(i / COLS) * CH];
  for (let i = 0; i < n; i++) { const [x, y] = celda(i), a = CH * 1.75, b = CW * 1.75, u = Math.floor((1024 - a) * az()), v = Math.floor(az() * 14); // la veta va a lo largo del cartel: la foto se acuesta
    for (const [c, f] of [[ma, fc], [re, fn]]) { c.save(); c.beginPath(); c.rect(x, y, CW, CH); c.clip(); c.translate(x, y + CH); c.rotate(-Math.PI / 2); c.drawImage(f, u, v, a, b, 0, 0, CH, CW); c.restore(); } }
  L.forEach(({ w, h, t, campo, punta }, i) => { const [x, y] = celda(i), A = w * PX, B = h * PX; if (!campo) { pi.fillStyle = '#fff'; pi.fillRect(x, y, A, B); }
    const c = le, G = t.findIndex(q => q === q.toUpperCase()), al = t.length === 1 ? [.62] : t.length === 2 ? (G ? [.27, .56] : [.56, .25]) : [.21, .46, .19], libre = A * (punta ? .70 : campo ? .90 : .88), cx = x + A / 2 + (punta ? -punta * A * .025 : 0); let yy = y + B * (campo ? .5 : .5) - al.reduce((p, q) => p + q, 0) * B / 2; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
    t.forEach((s, k) => { const q = al[k] * B; c.font = `700 ${q * 1.02}px ${LETRA}`; let e = 1; const m = c.measureText(s).width; if (m > libre) e = libre / m; const sep = e === 1 ? Math.min(q * .06, (libre - m) / s.length) : 0, l = (m + sep * (s.length - 1)) * e; let u = cx - l / 2; yy += q;
      c.textAlign = 'left'; for (const o of s) { c.save(); c.translate(u, yy - q * .17 + (az() - .5) * q * .022); c.rotate((az() - .5) * .018); c.scale(e, Math.max(e, .82)); c.fillText(o, 0, 0); c.restore(); u += (c.measureText(o).width + sep) * e; } });
    if (!campo) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.2; c.strokeRect(x + 15, y + 15, A - 30, B - 30); } });
  await cede(); const M = ma.getImageData(0, 0, W, H), P = pi.getImageData(0, 0, W, H).data, T = le.getImageData(0, 0, W, H).data, N = re.getImageData(0, 0, W, H).data, D = M.data, Nn = new ImageData(W >> 1, H >> 1), ND = Nn.data, BL = [214, 205, 182], NE = [26, 20, 16], CA = [236, 230, 212];
  // donde cae cada punto en la tabla de ruido se calcula una vez por fila y por columna: son millones de puntos
  const { d: RU, donde, N: NR } = tablaRuido, col = f => Int32Array.from({ length: W }, (_, x) => donde(f(x)) * 4), X2 = col(x => x / 26), X3 = col(x => x / 60 + 9); let X1 = null, fila = -1;
  for (let y = 0; y < H; y++) { await cede(); const de = Math.floor(y / CH); if (de !== fila) { fila = de; X1 = col(x => x / 150 + (de * COLS + Math.floor(x / CW)) * 3.1); } const Y1 = donde(y / 34) * NR * 4, Y2 = donde(y / 9 + 7) * NR * 4, Y3 = donde(y / 420) * NR * 4;
   for (let x = 0; x < W; x++) { const k = (y * W + x) * 4, i = de * COLS + Math.floor(x / CW), l = L[i], alto = N[k + 2] / 255, r1 = RU[Y1 + X1[x]] / 255, r2 = RU[Y2 + X2[x]] / 255, g = l?.campo ? 1.25 : 1; let q = D[k] * g, w = D[k + 1] * g, e = D[k + 2] * g;
    if (l) { const ox = x % CW, oy = y % CH, bo = Math.min(ox, oy, l.w * PX - ox, l.h * PX - oy), gasta = r1 * .62 + r2 * .38 + (1 - alto) * .10 - suave(26, 0, bo) * -.10, a = P[k + 3] / 255 * (1 - suave(.665, .735, gasta) * .92), so = .86 + .24 * r1; // donde se salta la pintura asoma la tabla
      q += (BL[0] * so - q) * a; w += (BL[1] * so - w) * a; e += (BL[2] * so * (1 - .10 * r2) - e) * a; const b = T[k + 3] / 255 * (1 - suave(.70, .80, r2 * .55 + r1 * .45 + (1 - alto) * .12) * .85) * (l.campo ? .92 : .93), C = l.campo ? CA : NE; q += (C[0] - q) * b; w += (C[1] - w) * b; e += (C[2] - e) * b;
      if (!l.campo) { const m = 1 - .22 * suave(.5, .75, RU[Y3 + X3[x]] / 255) - .25 * suave(12, 0, bo); q *= m; w *= m * .985; e *= m * .95; } }
    D[k] = q; D[k + 1] = w; D[k + 2] = e; D[k + 3] = 255;
    if (!(x & 1) && !(y & 1)) { const o = ((y >> 1) * (W >> 1) + (x >> 1)) * 4; ND[o] = N[k + 1]; ND[o + 1] = 255 - N[k]; ND[o + 2] = 215; ND[o + 3] = 255; } } }
  // clavos con su mancha de oxido
  ma.putImageData(M, 0, 0); L.forEach(({ w, h, punta }, i) => { const [x, y] = celda(i), A = w * PX, B = h * PX; for (const [a, b] of punta ? [[A * (.5 - punta * .45), B * .2], [A * (.5 - punta * .435), B * .82]] : [[9, 9], [A - 9, 9], [9, B - 9], [A - 9, B - 9]]) { const g = ma.createLinearGradient(0, y + b, 0, y + b + 26); g.addColorStop(0, 'rgba(84,42,18,.55)'); g.addColorStop(1, 'rgba(84,42,18,0)'); ma.fillStyle = g; ma.fillRect(x + a - 1.8, y + b, 3.6, Math.min(26, B - b)); ma.fillStyle = '#1b1512'; ma.beginPath(); ma.arc(x + a, y + b, 3.4, 0, 7); ma.fill(); } });
  const cn = new OffscreenCanvas(W >> 1, H >> 1); cn.getContext('2d').putImageData(Nn, 0, 0); const t = new THREE.CanvasTexture(ma.canvas), u = new THREE.CanvasTexture(cn); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = u.anisotropy = 8;
  return { t, u, uv: (i, x, y) => { const [a, b] = celda(i); if (i === n - 1) { x = Math.min(x, (CW - 2) / PX); y = Math.min(y, (CH - 2) / PX); } return [(a + x * PX) / W, 1 - (b + y * PX) / H]; }, palo: n - 1 };
}

// ---------- la forma ----------
class Molde {
  constructor(im) { this.im = im; this.p = []; this.n = []; this.u = []; this.i = []; }
  // cara plana. q: puntos ya en el mundo; u: su lugar en la imagen
  cara(q, u) { const b = this.p.length / 3, [a, c, d] = q, e = c.map((v, k) => v - a[k]), f = d.map((v, k) => v - a[k]), N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...N) || 1; q.forEach((v, k) => { this.p.push(...v); this.n.push(N[0] / l, N[1] / l, N[2] / l); this.u.push(...u[k]); }); for (let k = 2; k < q.length; k++) this.i.push(b, b + k - 1, b + k); }
  // una tabla: contorno en el plano (a lo largo, alto), de grueso e. i: cartel de adelante; j: el de atras, o madera pelada. F(u, h, v): del cartel al mundo
  tabla(F, w, h, e, i, j = -1, borde = null) { const B = borde || [[0, 0], [w, 0], [w, h], [0, h]], pl = this.im.palo; // desde abajo a la izquierda, contra reloj visto de frente
    this.cara(B.map(([a, b]) => F(a - w / 2, b - h / 2, e)), B.map(([a, b]) => this.im.uv(i < 0 ? pl : i, a, h - b))); const R = B.slice().reverse(); this.cara(R.map(([a, b]) => F(a - w / 2, b - h / 2, 0)), R.map(([a, b]) => j < 0 ? this.im.uv(pl, a, h - b) : this.im.uv(j, w - a, h - b)));
    B.forEach(([a, b], k) => { const [c, d] = B[(k + 1) % B.length], l = Math.hypot(c - a, d - b); this.cara([F(a - w / 2, b - h / 2, 0), F(c - w / 2, d - h / 2, 0), F(c - w / 2, d - h / 2, e), F(a - w / 2, b - h / 2, e)], [[0, .1], [l, .1], [l, .1 + e], [0, .1 + e]].map(([x, y]) => this.im.uv(pl, x, y))); }); }
  liston(F, u0, u1, h0, h1, v0, v1) { const w = u1 - u0, h = h1 - h0, G = (a, b, v) => F(a + (u0 + u1) / 2, b + (h0 + h1) / 2, v + v0); w >= h ? this.tabla(G, w, h, v1 - v0, -1) : this.tabla((a, b, v) => G(-b, a, v), h, w, v1 - v0, -1); }
  // un palo a plomo mas o menos, labrado con hacha: diez caras desparejas
  palo(x, y0, z, alto, r) { const K = 10, S = Math.ceil(alto / .3), ia = (az() - .5) * .035, ib = (az() - .5) * .035, fa = Array.from({ length: K }, () => .86 + az() * .24), A = Array.from({ length: S + 1 }, (_, s) => { const h = Math.min(alto, s * .3), g = r * (1.10 - .22 * h / alto) * (s === S ? .82 : 1); return Array.from({ length: K + 1 }, (_, k) => { const a = k / K * Math.PI * 2, q = g * fa[k % K] * (.95 + az() * .07 * (k % K ? 1 : 0)); return [x + ia * h + Math.cos(a) * q, y0 + h, z + ib * h + Math.sin(a) * q]; }); });
    const b = this.p.length / 3; A.forEach((L, s) => L.forEach((q, k) => { const a = k / K * Math.PI * 2; this.p.push(...q); this.n.push(Math.cos(a), .04, Math.sin(a)); this.u.push(...this.im.uv(this.im.palo, .04 + (s % 8 < 4 ? s % 8 : 8 - s % 8) * .3, .04 + (k < 6 ? k : 10 - k) * .05)); })); for (let s = 0; s < S; s++) for (let k = 0; k < K; k++) { const a = b + s * (K + 1) + k; this.i.push(a, a + K + 1, a + 1, a + 1, a + K + 1, a + K + 2); }
    this.cara(A[S].slice(0, K).reverse(), A[S].slice(0, K).map((_, k) => this.im.uv(this.im.palo, .3 + .06 * Math.cos(k), .3 + .06 * Math.sin(k)))); }
  malla(m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; return o; }
}
// ejes de un cartel que mira hacia (nx, nz), con el centro en (x, y, z) y apenas torcido: u hacia la derecha del que lo lee, h hacia arriba, v hacia el que lo lee
function marco(x, y, z, nx, nz, tuerce = 0) { const c = Math.cos(tuerce), s = Math.sin(tuerce); return (u, h, v) => { const a = u * c - h * s, b = u * s + h * c; return [x + nz * a + nx * v, y + b, z - nx * a + nz * v]; }; }

const [W, H] = TAM.calle, [LW, LH] = TAM.lugar, [CUW, CUH] = TAM.cuelga;
const material = im => materiaGente(new THREE.MeshStandardMaterial({ name: 'papel', map: im.t, normalMap: im.u, roughness: .9 }));
export async function ponerCarteles({ esc, suelo, corre }) { // corre(x, y, z): a donde va a parar ese lugar de una pared, que esta torcida (mundo/ciudad/torcer.js)
  const J = await (await fetch(SITIO + 'mundo/carteles/ciudad.json')).json(), L = [], donde = {}; for (const [eje, N] of [['x', ESTE_OESTE], ['z', NORTE_SUR]]) for (const k in N) donde[eje + k] = L.push({ w: W, h: H, t: calle(N[k]) }) - 1;
  const lug = LUGARES.map(l => L.push({ w: l.cuelga ? CUW : LW, h: l.cuelga ? CUH : LH, t: l.t }) - 1), im = await imagen(L, 576, 212, 4), palos = [], M = new Molde(im), HI = new Molde(im);
  const pega = (F, w, h, i) => { M.tabla((a, b, v) => F(a, b, v - .008), w, h, .034, i); for (const s of [-1, 1]) { M.liston(F, -w / 2 - .026, w / 2 + .026, s * h / 2 - .026, s * h / 2 + .026, -.008, .05); M.liston(F, s * w / 2 - .026, s * w / 2 + .026, -h / 2 + .026, h / 2 - .026, -.008, .048); } };
  for (const [x, y, z, nx, nz, eje, k] of J.calles) pega(marco(...corre(x, y, z), nx, nz, (az() - .5) * .022), W, H, donde[eje + k]);
  for (const [x0, y0, z0, nx, nz, i] of J.lugares) { const l = LUGARES[i], [x, y, z] = l.poste ? [x0, y0, z0] : corre(x0, y0, z0);
    if (!l.cuelga) { if (l.poste) { palos.push([x, suelo(x, z), z, .1, 2.2]); M.palo(x, suelo(x, z) - .5, z, y + LH / 2 + .62 - suelo(x, z), .085); pega(marco(x + nx * .085, y, z + nz * .085, nx, nz, (az() - .5) * .03), LW, LH, lug[i]); } else pega(marco(x, y, z, nx, nz, (az() - .5) * .016), LW, LH, lug[i]); continue; }
    // la muestra cuelga de un brazo de hierro que sale de la pared, y se lee de los dos lados
    const sale = .16 + CUW / 2, F = marco(x + nx * sale + nz * .017, y - .1, z + nz * sale - nx * .017, nz, -nx), B = marco(x, y + .28, z, nx, nz), P = (a, b, c, d, e, f) => HI.liston((u, h, v) => B(u, h, v), a, b, c, d, e, f);
    M.tabla(F, CUW, CUH, .034, lug[i], lug[i]); P(-.014, .014, -.014, .014, 0, sale + CUW / 2 + .06); P(-.02, .02, -.22, .16, 0, .012); for (const q of [-.42, .42]) P(-.006, .006, -.12, 0, sale + q - .006, sale + q + .006); for (let k = 0; k < 6; k++) { const a = k / 6, b = (k + 1) / 6; HI.cara([B(-.008, -.2 + .19 * a, .5 * a), B(.008, -.2 + .19 * a, .5 * a), B(.008, -.2 + .19 * b, .5 * b), B(-.008, -.2 + .19 * b, .5 * b)], [[0, 0], [1, 0], [1, 1], [0, 1]]); } }
  const hierro = materiaGente(new THREE.MeshStandardMaterial({ name: 'papel', color: '#17130f', roughness: .6 })), G = new THREE.Group(); G.add(M.malla(material(im))); if (HI.p.length) G.add(HI.malla(hierro)); esc.add(G);
  const campo = await ponerCampo({ suelo, palos }).catch(e => { console.error('carteles del campo', e); return null; }); if (campo) G.add(campo.malla);
  return { G, cartel: im.t.image, campo, palos };
}

// ---------- el campo: postes con flechas ----------
// Todo sale de mapa.json al cargar. Un poste nunca cae adentro de una casa, del agua, de un cerco ni del camino
async function ponerCampo({ suelo, palos }) {
  const m = await (await fetch(SITIO + 'mundo/mapa/mapa.json')).json(), [FW, FH] = TAM.flecha, VIAS = [...m.caminos.map(c => ({ id: c.id, p: c.p, a: c.ancho })), ...m.calles.map(c => ({ p: c.p, a: 9.5 })), ...m.sendas.map(p => ({ p, a: 9.5 }))];
  const sitio = id => { const l = m.lugares.find(q => q.id === id); if (l) return l.p; const a = m.abiertos.find(q => q.id === id); return a && [0, 1].map(k => a.p.reduce((s, q) => s + q[k], 0) / a.p.length); };
  const cerca = (p, x, z) => { let d = 1e9, q; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], ex = p[i][0] - a, ez = p[i][1] - b, l = ex * ex + ez * ez; if (!l) continue; const t = Math.min(1, Math.max(0, ((x - a) * ex + (z - b) * ez) / l)), e = Math.hypot(a + ex * t - x, b + ez * t - z); if (e < d) { d = e; q = [a + ex * t, b + ez * t, ex / Math.sqrt(l), ez / Math.sqrt(l), e]; } } return q; };
  const cruzan = (p, q) => { for (let i = 1; i < p.length; i++) for (let j = 1; j < q.length; j++) { const [a, b] = p[i - 1], [c, d] = q[j - 1], ux = p[i][0] - a, uz = p[i][1] - b, vx = q[j][0] - c, vz = q[j][1] - d, D = ux * vz - uz * vx; if (!D) continue; const t = ((c - a) * vz - (d - b) * vx) / D, s = ((c - a) * uz - (d - b) * ux) / D; if (t >= 0 && t <= 1 && s >= 0 && s <= 1) return [a + ux * t, b + uz * t, ux / Math.hypot(ux, uz), uz / Math.hypot(ux, uz)]; } };
  const CAJAS = [...m.casas, ...m.lugares.filter(l => l.m)], libre = (x, z) => !CAJAS.some(c => { const r = c.g ? Math.max(...c.m) / 2 : 0; return Math.abs(c.p[0] - x) < (r || c.m[0] / 2) + 1 && Math.abs(c.p[1] - z) < (r || c.m[1] / 2) + 1; }) && !m.arroyos.some(a => cerca(a.p, x, z)[4] < a.ancho / 2 + 3) && !VIAS.some(v => cerca(v.p, x, z)[4] < v.a / 2 + .5) && !tapan(x, z) && !palos.some(p => Math.hypot(p[0] - x, p[2] - z) < 5);
  const tapan = (x, z) => { for (const i of [-3, 3]) for (const j of [-3, 3]) { const q = pedazo(Math.floor((x + i) / LADO), Math.floor((z + j) / LADO)); for (let k = 0; k < q.plantas.length; k += 6) if (Math.hypot(q.plantas[k] - x, q.plantas[k + 2] - z) < (q.plantas[k + 3] >= MEMBRILLO ? 1 : q.plantas[k + 3] ? 1.8 : 9)) return true; if (q.cosas.some(([, a, b]) => Math.hypot(a - x, b - z) < 2.5)) return true; } return false; };
  // que no haya un cerco (modelos de MEMBRILLO para arriba) entre el poste y la via, porque no se leeria
  const cercado = (x, z, a, b) => { for (let t = 0; t <= 1; t += .2) { const c = x + (a - x) * t, d = z + (b - z) * t; for (const i of [-3, 3]) for (const j of [-3, 3]) { const { plantas: P } = pedazo(Math.floor((c + i) / LADO), Math.floor((d + j) / LADO)); for (let k = 0; k < P.length; k += 6) if (P[k + 3] >= MEMBRILLO && Math.hypot(P[k] - c, P[k + 2] - d) < 1.8 && t > .3) return true; } } return false; };
  // al borde de la via que pasa por (x, z) con rumbo (tx, tz): primero del lado del lugar, y si esta ocupado, un poco antes o despues o enfrente
  const orilla = (x, z, tx, tz, a, lado) => { for (const ve of [1, 0]) for (const k of [0, 4, -4, 8, -8, 13, -13, 20, -20, 30, -30, 42, -42, 56, -56, 72, -72]) for (const s of [lado, -lado]) for (const f of [.9, 1.4, 2.6, 5]) { const px = x + tx * k - tz * s * (a / 2 + f), pz = z + tz * k + tx * s * (a / 2 + f); if (libre(px, pz) && !(ve && cercado(px, pz, x + tx * k - tz * s * a / 2, z + tz * k + tx * s * a / 2))) return [px, pz]; } };
  const L = [], POSTES = [], celdas = t => { const i = L.push({ w: FW, h: FH, t, campo: 1, punta: 1 }) - 1; L.push({ w: FW, h: FH, t, campo: 1, punta: -1 }); return i; }, faltan = [];
  for (const { a, b, van } of CRUCES) { const A = m.caminos.find(c => c.id === a), B = m.caminos.find(c => c.id === b), q = A && B && cruzan(A.p, B.p); if (!q) { faltan.push(a + ' y ' + b); continue; }
    const o = orilla(...q, A.ancho, 1); if (!o) { faltan.push(a + ' y ' + b); continue; } palos.push([o[0], suelo(...o), o[1], .1, 2.4]);
    // cada flecha sigue el camino que lleva a su lugar, no la linea recta
    POSTES.push({ x: o[0], z: o[1], F: van.map(([id, ...t]) => { const s = sitio(id); if (!s) return null; let r = null; for (const c of [A, B]) { const n = cerca(c.p, q[0], q[1]); for (const g of [1, -1]) { const e = Math.hypot(n[0] + n[2] * g * 150 - s[0], n[1] + n[3] * g * 150 - s[1]); if (!r || e < r[2] - 1) r = [n[2] * g, n[3] * g, e]; } } return { i: celdas(t), d: r }; }).filter(Boolean) }); }
  for (const [id, ...t] of CAMPO) { const s = sitio(id); if (!s) { faltan.push(id); continue; } let v = null; for (const V of VIAS) { const q = cerca(V.p, ...s); if (q && (!v || q[4] - (V.id ? 60 : 0) < v[1])) v = [q, q[4] - (V.id ? 60 : 0), V.a]; } // mejor un camino con nombre, si pasa cerca
    const [x, z, tx, tz] = v[0], lado = (s[0] - x) * -tz + (s[1] - z) * tx >= 0 ? 1 : -1, o = orilla(x, z, tx, tz, v[2], lado); if (!o) { faltan.push(id); continue; } palos.push([o[0], suelo(...o), o[1], .1, 2.2]); const dx = s[0] - o[0], dz = s[1] - o[1], l = Math.hypot(dx, dz) || 1; POSTES.push({ id, x: o[0], z: o[1], F: [{ i: celdas(t), d: [dx / l, dz / l] }], tx, tz }); }
  if (faltan.length) console.warn('carteles sin lugar:', faltan.join(', '));
  const im = await imagen(L, 490, 128, 4), M = new Molde(im), PU = [[0, .02], [FW * .88, 0], [FW, FH / 2], [FW * .88, FH], [0, FH - .015]], UP = PU.map(([a, b]) => [FW - a, b]).reverse();
  for (const { x, z, F, tx, tz } of POSTES) { const y = suelo(x, z), alto = 1.95 + F.length * .5; M.palo(x, y - .6, z, alto + .6, .088);
    F.forEach(({ i, d }, k) => { let [a, b] = d; if (tx !== undefined) { const p = a * tx + b * tz; if (Math.abs(p) > .8) { const s = (a * -tz + b * tx) >= 0 ? 1 : -1; a = tx * p * .7 - tz * s * .7; b = tz * p * .7 + tx * s * .7; } } else { const c = Math.cos(.5), s = Math.sin(.5); [a, b] = [a * c - b * s, a * s + b * c]; } const l = Math.hypot(a, b); a /= l; b /= l; // un poco cruzada, para que se lea al venir por el camino
      const h = y + alto - .32 - k * .49, tu = (az() - .5) * .05, co = FW / 2 - .09, G = marco(x - b * .08, h, z + a * .08, -b, a, tu), E = marco(x + b * .08, h, z - a * .08, b, -a, -tu); // la punta va hacia (a, b). Una tabla de cada lado del palo, clavadas por la cola: asi se lee entera de las dos manos
      M.tabla((u, q, v) => G(u + co, q, v), FW, FH, .036, i, -1, PU); M.tabla((u, q, v) => E(u - co, q, v), FW, FH, .036, i + 1, -1, UP); }); }
  return { malla: M.malla(material(im)), postes: POSTES, faltan, cartel: im.t.image };
}
