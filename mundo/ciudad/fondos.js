// El interior de las manzanas del centro: lo que hay detras de cada casa. Fuentes y certezas en docs/referencias/fondos.md.
// Cada casa tiene su fondo propio, angosto y largo, hasta cerca de la mitad de la manzana. Lo que lo separa del vecino es una mezcla: a fines del 1700 se mandaba cerrar los lotes con tapia, pared, cardones o tunas, y muchos seguian abiertos (separa). Adentro: el pozo, el horno de amasar, la ramada,
// la letrina al fondo, las gallinas, los frutales, el parral y un cantero de cebollas o habas. No habia pasillos con varias casas. Lejos de la Plaza los fondos son mas anchos y mas verdes.
// Solo cuentas: lo usan casas.js (las tapias y las letrinas, que son parte de la ciudad y de la fisica) y mundo/oeste/campo.js (el resto, que se dibuja cerca del que juega), y a los dos les tiene que dar lo mismo.
//   fondosDe({ manzanas: [[[x, z] x 4]], casas: [[x, z, mx, mz, frente 'O' 'E' 'N' 'S' o '']], lugares: [[x, z, mx, mz]], pozos: [[x, z]] }, sirve)
//   -> { tapias: [[ax, az, bx, bz, alto, 'teja' 'tapia' o 'rota']], tunas: [[ax, az, bx, bz]], letrinas: [[x, z, giro]], verdes: [[x0, x1, z0, z1, cuanto pasto]], pelados: [[ax, az, bx, bz, r]], cosas: [[modelo, x, z, giro, tamano]], arboles: [[x, z, especie, tamano, giro]], canteros: [[x0, x1, z0, z1, a lo largo de x?, semilla]], gallineros: [[x, z, r]], parrales: [[x, z, giro]] }
const azar = (x, z) => { let s = (Math.imul(Math.round(x), 374761393) ^ Math.imul(Math.round(z), 668265263) ^ 0x51ED27) | 0; return (a = 0, b = 1) => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a); }; };
const CERCA = 550; // metros desde la Plaza: mas alla, los fondos son mas verdes
// que hay entre dos vecinos, y de cada cien cuantos: al lado de la Plaza, y a siete cuadras. La mezcla la cuentan las fuentes; los numeros son supuestos
const SEPARA = [['teja', 30, 8], ['tapia', 35, 30], ['rota', 12, 14], ['tuna', 13, 30], ['', 10, 18]];
// cuanto pasto hay en un fondo, y de cada cien cuantos: al lado de la Plaza, y a siete cuadras. En 1772, entre las casas se veian "muchos verdores y arboles"; los numeros son supuestos
const VERDOR = [[0, 25, 8], [.5, 45, 42], [1, 30, 50]];
// las ocho manzanas pegadas a la Plaza vienen hechas en plaza.glb, con sus casas y sus patios, pero con el medio abierto: 60 x 60 m de descampado. Ese medio tambien se reparte
// [x0, x1, z0, z1, que costado hay que cerrar: 'a' x0, 'b' x1]. Medido sobre el modelo; donde el medio tiene forma de L o una punta, va en dos pedazos
const CENTROS = [[122.5, 161.5, -232, -192.5, ''], [143, 168, -108.5, -46.5, ''], [114.5, 143, -96, -46.5, 'b'], [126, 169, 27, 85, ''], [108, 126, 27, 62, 'b'], [-.5, 36, -238, -190, ''], [-39, -.5, -238, -205.5, 'b'], [-163.5, -124.5, -231.5, -192.5, ''], [-169.5, -105.5, -108.5, -50.2, ''], [-169, -126.5, 19, 79, ''], [-126.5, -102.5, 19, 55, 'a']];
// el pozo comun es de balde; el aljibe es cosa de casa rica (Wilde): uno de cada tres
export const esAljibe = (x, z) => azar(x * 10, z * 10 + 7)() < .33;

export function fondosDe({ manzanas, casas, lugares, pozos, plantados = [] }, sirve = () => true) { // plantados: los arboles que ya estan, [x, z]
  const S = { tapias: [], tunas: [], letrinas: [], verdes: [], pelados: [], cosas: [], arboles: [], canteros: [], gallineros: [], parrales: [] };
  for (const m of [...manzanas, ...CENTROS]) {
    const centro = typeof m[4] === 'string' ? m : null; if (!centro && m.length !== 4) continue; const X = centro ? m.slice(0, 2) : m.map(p => p[0]), Z = centro ? m.slice(2, 4) : m.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (!centro && (x1 - x0 < 70 || z1 - z0 < 70 || !sirve(cx, cz))) continue;
    const adentro = (x, z) => x > x0 && x < x1 && z > z0 && z < z1, r = azar(cx, cz), PO = pozos.filter(p => adentro(...p)), YA = plantados.filter(p => adentro(p[0], p[1])), lejos = Math.hypot(cx, cz + 35) > CERCA, C = casas.filter(c => adentro(c[0], c[1])), O = (centro ? [] : [...C, ...lugares.filter(l => adentro(l[0], l[1]))]).map(([x, z, a, b]) => [x - a / 2, x + a / 2, z - b / 2, z + b / 2]); if (C.length < 3 && !centro) continue;
    const de = f => C.filter(c => c[4] === f), cubre = (x, z, e = .3) => O.some(o => x > o[0] - e && x < o[1] + e && z > o[2] - e && z < o[3] + e);
    const afuera = Math.min(1, Math.hypot(cx, cz + 35) / 700), sortea = (L, r) => { let e = r(0, 100); for (const [n, a, b] of L) if ((e -= a + (b - a) * afuera) < 0) return n; return L.at(-1)[0]; }, separa = () => sortea(SEPARA, r);
    // un cerco derecho entre dos puntos, sin lo que cae adentro de una casa
    const cerco = (ax, az, bx, bz, n = separa()) => { if (n) tramo(ax, az, bx, bz, n); }, tramo = (ax, az, bx, bz, que) => { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / .5); if (l < 1) return; let a = -1; for (let k = 0; k <= n + 1; k++) { const t = (k + .5) / n, si = k < n && !cubre(ax + (bx - ax) * t, az + (bz - az) * t, .05); if (si && a < 0) a = k; if (!si && a >= 0) { if (k - a > 2) { const p = a / n, q = Math.min(1, k / n), L = [ax + (bx - ax) * p, az + (bz - az) * p, ax + (bx - ax) * q, az + (bz - az) * q]; const m = Math.hypot(L[2] - L[0], L[3] - L[1]), e = .6 / m; if (que === 'tuna') { if (m > 2.5) S.tunas.push([L[0] + (L[2] - L[0]) * e, L[1] + (L[3] - L[1]) * e, L[2] - (L[2] - L[0]) * e, L[3] - (L[3] - L[1]) * e]); } else S.tapias.push([...L, que === 'teja' ? r(1.95, 2.35) : r(1.55, 2.15), que === 'rota' && m < 7 ? 'tapia' : que]); } a = -1; } } };
    // un cerco que pasa por atras de varios vecinos: cada uno hizo su pedazo como pudo
    const porPedazos = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az); for (let a = 0; a < l;) { let b = a + r(11, 18); if (l - b < 7) b = l; cerco(ax + (bx - ax) * a / l, az + (bz - az) * a / l, ax + (bx - ax) * b / l, az + (bz - az) * b / l); a = b; } };
    // hasta donde llegan los fondos que dan al norte y al sur: los del este y el oeste se reparten el medio
    const hondo = f => de(f).some(c => c[1] > z0 + 30 && c[1] < z1 - 30) ? r(31, 37) : 0, xa = x0 + hondo('S'), xb = x1 - hondo('N'), zm = cz + r(-6, 6), lotes = [];
    // una hilera de casas: a, lo que corre a lo largo de la calle; fondo(a): donde termina la casa; tope: hasta donde llega el lote
    const hilera = (f, de0, de1, tope) => {
      const largo = f === 'O' || f === 'E', s = f === 'O' || f === 'S' ? 1 : -1, H = de(f).map(c => largo ? [c[0] - c[2] / 2, c[0] + c[2] / 2, c[1] + s * c[3] / 2] : [c[1] - c[3] / 2, c[1] + c[3] / 2, c[0] + s * c[2] / 2]).sort((a, b) => a[0] - b[0]), calle = (largo ? (s > 0 ? z0 : z1) : (s > 0 ? x0 : x1)) + s * .25; if (!H.length) return;
      const raya = (a, desde) => { if (a <= de0 + 1.5 || a >= de1 - 1.5) return; largo ? cerco(a, desde, a, tope) : cerco(desde, a, tope, a); }, mas = (a, b) => s > 0 ? Math.max(a, b) : Math.min(a, b);
      let va = null; for (let i = 0; i <= H.length; i++) { const h = H[i], ant = H[i - 1]; // entre dos casas, un solo cerco; algunos lotes son de dos casas
        if (!h) { if (va) { raya(ant[1], ant[2]); lotes.push({ ...va, b: Math.min(de1, ant[1]) }); } break; }
        if (ant && h[0] - ant[1] < 2.6 && r() < (lejos ? .30 : .12) && va) { va.casa = mas(va.casa, h[2]); continue; }
        if (ant) { const a = h[0] - ant[1] < 2.6 ? (h[0] + ant[1]) / 2 : ant[1]; raya(a, h[0] - ant[1] < 2.6 ? mas(ant[2], h[2]) : calle); if (h[0] - ant[1] >= 2.6) raya(h[0], calle); lotes.push({ ...va, b: Math.min(de1, a) }); } else raya(h[0], h[2]);
        va = { f, largo, s, a: Math.max(de0, h[0]), casa: h[2], tope }; }
    };
    if (centro) { // dos tiras de lotes de 11 a 17 metros, espalda con espalda; la tapia se corre si hay un arbol
      const corre = (v, de) => { for (let k = 0; k < 6 && YA.some(p => Math.abs(p[de] - v) < .9); k++) v += .6; return v; }, medio = corre(cz + r(-3, 3), 1), doble = z1 - z0 > 36; if (doble) porPedazos(x0, medio, x1, medio); if (m[4]) { const x = m[4] === 'a' ? x0 : x1; cerco(x, z0, x, z1, 'tapia'); }
      for (const [casa, tope] of doble ? [[z0, medio], [z1, medio]] : [[z0, z1]]) for (let a = x0; x1 - a > 7;) { let b = corre(a + r(11, 17), 0); if (x1 - b < 8) b = x1; else cerco(b, casa, b, tope); lotes.push({ largo: true, s: tope > casa ? 1 : -1, a, b, casa, tope }); a = b; }
    } else {
    hilera('O', xa, xb, zm); hilera('E', xa, xb, zm); if (xa > x0) hilera('S', z0 + 2, z1 - 2, xa); if (xb < x1) hilera('N', z0 + 2, z1 - 2, xb);
    porPedazos(xa, zm, xb, zm); if (xa > x0) porPedazos(xa, z0 + 4, xa, z1 - 4); if (xb < x1) porPedazos(xb, z0 + 4, xb, z1 - 4);
    // las casas de las esquinas tienen su fondo para el costado: lo que queda entre ellas y las de la otra calle
    for (const [a, b, c, d] of [[x0, xa, z0, cz], [x0, xa, cz, z1], [xb, x1, z0, cz], [xb, x1, cz, z1]]) if (b - a > 8) lotes.push({ largo: true, s: 1, a: a + 1.5, b: b - 1.5, casa: c + 2, tope: d - 2, suelto: true }); }
    const pincha = (x, z, e) => S.tunas.some(t => x > Math.min(t[0], t[2]) - e && x < Math.max(t[0], t[2]) + e && z > Math.min(t[1], t[3]) - e && z < Math.max(t[1], t[3]) + e);
    // lo que hay en cada fondo. u: a lo ancho; v: desde la espalda de la casa hacia el fondo
    for (const q of lotes) {
      const w = q.b - q.a, d = Math.abs(q.tope - q.casa); if (w < 4.5 || d < 7) continue; const P = (u, v) => q.largo ? [q.a + u, q.casa + q.s * v] : [q.casa + q.s * v, q.a + u], g = q.largo ? (q.s > 0 ? 0 : Math.PI) : (q.s > 0 ? Math.PI / 2 : -Math.PI / 2), hecho = [...PO, ...YA].map(([x, z]) => [x, z, 1.6]);
      const entra = (u, v, e) => { if (u < e || u > w - e || v < e || v > d - e) return null; const [x, z] = P(u, v); if (cubre(x, z, e) || hecho.some(h => Math.hypot(h[0] - x, h[1] - z) < h[2] + e)) return null; return [x, z]; }, busca = (e, v0, v1, n = 9) => { for (let k = 0; k < n; k++) { const p = entra(r(e, w - e), r(v0, Math.min(d, v1)), e); if (p) return p; } return null; }, ocupa = (p, e) => { hecho.push([p[0], p[1], e]); return p; };
      // el pasto: nunca contra la casa, que es donde se cocina, se lava y juegan los chicos. Su azar va aparte, para no cambiar lo demas
      const rv = azar(q.a * 10 + cx, q.casa * 10 + cz), verde = sortea(VERDOR, rv) * rv(.8, 1), v0 = q.suelto ? 1 : Math.min(d * .45, rv(3.5, 8)), van = [S.cosas.length, S.letrinas.length, S.canteros.length, S.gallineros.length]; if (verde) { const A = P(.2, v0), B = P(w - .2, d - .2); S.verdes.push([Math.min(A[0], B[0]), Math.max(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[1], B[1]), verde]); }
      if (q.suelto) { for (let k = 0, n = r(1, 4); k < n; k++) { const p = busca(2.2, 0, d, 5); if (p && !S.tapias.some(t => Math.min(Math.abs(p[0] - t[0]) + (p[1] > Math.min(t[1], t[3]) - 2 && p[1] < Math.max(t[1], t[3]) + 2 && t[0] === t[2] ? 0 : 9), Math.abs(p[1] - t[1]) + (p[0] > Math.min(t[0], t[2]) - 2 && p[0] < Math.max(t[0], t[2]) + 2 && t[1] === t[3] ? 0 : 9)) < 1.5)) { ocupa(p, 2); S.arboles.push([...p, r() < .5 ? 'naranjo' : 'higuera', r(.7, 1), r(0, 6.28)]); } } continue; }
      if (r() < .62) { const i = r() < .5, L = [[1.1, 1], [1.9, 1], [1.1, 1.8], [1.9, 1.8]]; for (const [u, v] of L) { const p = entra(i ? u : w - u, d - v, .9); if (!p || pincha(...p, 1.45)) continue; ocupa(p, 1.2); S.letrinas.push([...p, g + Math.PI]); break; } } // la letrina, en un rincon del fondo
      if (!PO.some(([x, z]) => { const u = q.largo ? x - q.a : z - q.a, v = (q.largo ? z - q.casa : x - q.casa) * q.s; return u > 0 && u < w && v > -24 && v < d; }) && r() < .72) { const p = busca(1.3, 2.5, d * .55); if (p) { ocupa(p, 1.5); S.cosas.push(['pozo', ...p, r(0, 6.28), .85]); } }
      if (w > 6 && r() < .34) { const p = busca(2.5, 2.6, 9); if (p) { ocupa(p, 2.7); S.cosas.push(['ramada', ...p, g, r(.8, .95)]); } }
      if (r() < .34) { const p = busca(1.5, 2, d * .7); if (p) { ocupa(p, 1.9); S.cosas.push(['horno', ...p, r(0, 6.28), r(.72, .9)]); } }
      if (w > 7 && r() < .26) { const p = busca(2.2, 2.4, 7); if (p) { ocupa(p, 2.5); S.parrales.push([...p, g]); } }
      if (w > 6 && d > 15 && r() < (lejos ? .6 : .42)) { const an = Math.min(w - 2.4, r(3.5, 7)), la = Math.min(d * .4, r(4, 9)), u = r(1.1, w - an - 1.1), v = d - la - r(2.4, 4), A = P(u, v), B = P(u + an, v + la), L = [Math.min(A[0], B[0]), Math.max(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[1], B[1])]; if (v > d * .35 && !O.some(o => o[0] < L[1] && o[1] > L[0] && o[2] < L[3] && o[3] > L[2])) { const x = (L[0] + L[1]) / 2, z = (L[2] + L[3]) / 2; S.canteros.push([...L, r() < .5, Math.round(r(1, 1e6))]); for (const [a, b] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3], [0, 0]]) hecho.push([x + a * (L[1] - L[0]), z + b * (L[3] - L[2]), Math.min(an, la) * .28]); } }
      for (let k = 0, n = Math.round(Math.min(lejos ? 10 : 8, w * d / (lejos ? 55 : 75)) * r(.5, 1.2)); k < n; k++) { const p = busca(1.5, d * .2, d); if (p) { ocupa(p, 1.7); const e = r(); S.arboles.push([...p, e < .42 ? 'naranjo' : e < .68 ? 'higuera' : 'durazno' + Math.floor(r(0, 2.99)), r(.68, 1), r(0, 6.28)]); } }
      if (r() < .5) { const p = busca(1.2, 2, d * .8); if (p) S.gallineros.push([...p, Math.min(3, w * .3)]); }
      // lo que se pisa todos los dias queda pelado: el pie del pozo, del horno, de la ramada y de la letrina, el caminito que va de la casa a cada uno, el cantero, y donde escarban las gallinas
      if (verde) { const B = P(w / 2, 0), pela = (x, z, e) => S.pelados.push([x, z, x, z, e], [...B, x, z, .55]), C = P(w / 2, d / 2), [mx, mz] = q.largo ? [w / 2, d / 2] : [d / 2, w / 2]; for (const [n, x, z] of S.cosas.slice(van[0])) pela(x, z, n === 'ramada' ? 2.6 : 1.9); for (const [x, z] of PO) if (Math.abs(x - C[0]) < mx && Math.abs(z - C[1]) < mz) pela(x, z, 1.9);
        for (const [x, z] of S.letrinas.slice(van[1])) pela(x, z, 1.3); for (const [x, z, e] of S.gallineros.slice(van[3])) S.pelados.push([x, z, x, z, e]); for (const [a, b, c, e] of S.canteros.slice(van[2])) { const m = Math.min(b - a, e - c) / 2; S.pelados.push([a + m, c + m, b - m, e - m, m + .3]); } }
    }
  }
  return S;
}
