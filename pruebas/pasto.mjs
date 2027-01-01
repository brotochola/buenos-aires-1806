// El pasto nace donde el piso esta pintado de verde. Son dos cuentas: una en la placa (materiaSuelo, en materia.js) y otra para plantar las hojas (pintado(), en visor.js y en pasto.js), y tienen que ir siempre iguales.
// Mira cada lugar desde arriba, sin hojas, y compara el color de cada medio metro de piso con cuanto pasto dice el mapa de las hojas. Ademas: que las hojas salgan del piso que se ve, y que en el mercado no crezca nada.
//   node pruebas/pasto.mjs      medio minuto, mas la carga. SALE=carpeta guarda una foto de cada lugar
import { abre, espera } from './placa.mjs'; import { mkdirSync } from 'node:fs';
const SALE = process.env.SALE; if (SALE) mkdirSync(SALE, { recursive: true });
const J = await abre({ guardado: { gente: 0, tiempos: false }, tope: 150 }); let mal = 0; const dice = (si, t) => { if (!si) mal++; console.log((si ? 'bien  ' : 'MAL   ') + t); };
const H = 13, MX = 9, MZ = 5; // desde que altura se mira, y cuantos metros para cada lado
// el parecido va de -1 a 1. Entre el piso y el mapa hay diferencias finas que no importan (un terron, una sombra): de .45 para arriba los manchones son los mismos
const LUGARES = process.env.LUGARES ? JSON.parse(process.env.LUGARES) : [['la playa, al pie del Fuerte', 40, 246, .7], ['la plaza de Flores', -630, -3806, .7], ['una esquina del sur', -338, -141, .4], ['un camino entre quintas', 340, -1740, .55], ['una huella y un rancho', 730, -1120, .7]]; // LUGARES='[["nombre", x, z, cuanto pide]]' prueba otros
try {
  await J.limpia(); await J.pg(`__plaza.momento('manana')`);
  const mapa = (x, z) => J.dib(`import('/src/terreno.js').then(t => { const d = __plaza.OE.pasto.mat.uniforms.tLugar.value.image.data, L = []; for (let b = -${MZ}; b <= ${MZ}; b += .5) for (let a = -${MX}; a <= ${MX}; a += .5) { const X = ${x} + a + .25, Z = ${z} + b + .25, k = ((Math.floor(Z * 2) & 255) * 256 + (Math.floor(X * 2) & 255)) * 4; L.push([X, Z, d[k], d[k + 1], t.suelo(X, Z)]); } return L; })`);
  for (const [n, x, z, pide] of LUGARES) {
    await J.pg(`__plaza.ajusta('alta')`); const y = await J.dib(`import('/src/terreno.js').then(t => t.suelo(${x}, ${z}) + ${H})`); await J.pg(`__plaza.vuela([${x}, ${y}, ${z}], 0, -1.5707)`); await espera(2600); const M = await mapa(x, z);
    await J.pg(`__plaza.ajusta('alta pastoLejos:0')`); await espera(1100); if (SALE) await J.foto(`${SALE}/${n.replaceAll(' ', '-').replace(',', '')}.jpg`);
    const c = await J.dib(`(() => { const c = __plaza.cam; if (!isFinite(c.position.y)) throw new Error('camara rota'); return [c.position.x, c.position.y, c.position.z, c.fov]; })()`), { data } = await J.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 92 }, J.S);
    const P = await J.pg(`(async () => { const b = await createImageBitmap(await (await fetch('data:image/jpeg;base64,${data}')).blob()), W = b.width, A = b.height, l = new OffscreenCanvas(W, A), x = l.getContext('2d'); x.drawImage(b, 0, 0); const D = x.getImageData(0, 0, W, A).data, f = A / 2 / Math.tan(${c[3]} * Math.PI / 360), lin = v => (v / 255) ** 2.2;
      return ${JSON.stringify(M.map(m => [m[0] - c[0], m[1] - c[2], c[1] - m[4]]))}.map(([a, b, h]) => { const r = Math.round(.2 / h * f), u = Math.round(W / 2 + a / h * f), v = Math.round(A / 2 + b / h * f); let R = 0, G = 0; for (let j = v - r; j <= v + r; j += 2) for (let i = u - r; i <= u + r; i += 2) { if (i < 0 || j < 0 || i >= W || j >= A) continue; const k = (j * W + i) * 4; R += lin(D[k]); G += lin(D[k + 1]); } return R ? G / R : null; }); })()`); // el pasto, verde o pajizo, es menos rojo que la tierra
    const L = M.map((m, i) => [Math.min(1, m[3]), P[i]]).filter(l => l[1] != null), me = i => L.reduce((s, l) => s + l[i], 0) / L.length, a = me(0), b = me(1); let ab = 0, aa = 0, bb = 0; for (const [p, q] of L) { ab += (p - a) * (q - b); aa += (p - a) ** 2; bb += (q - b) ** 2; } const r = ab / Math.sqrt(aa * bb) || 0;
    dice(r > pide, `${n}: hay pasto en el ${(a * 100).toFixed(0)} %, y el piso y las hojas se parecen ${r.toFixed(2)} (pide ${pide})`);
  }
  await J.pg(`__plaza.ajusta('alta')`); await J.pg(`__plaza.mira([20, -4.6, 224], .5, 0)`); await espera(2600);
  const D = await J.dib(`(() => { const d = __plaza.OE.pasto.mat.uniforms.tLugar.value.image.data, P = __plaza.esc.getObjectByName('piso de la plaza').geometry.attributes.position, L = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (Math.abs(x - 20) > 30 || Math.abs(z - 224) > 30) continue; const a = x * 2 - .5, b = z * 2 - .5, i0 = Math.floor(a), j0 = Math.floor(b), u = a - i0, v = b - j0, e = (i, j) => d[((j & 255) * 256 + (i & 255)) * 4]; L.push(Math.abs((e(i0, j0) * (1 - u) + e(i0 + 1, j0) * u) * (1 - v) + (e(i0, j0 + 1) * (1 - u) + e(i0 + 1, j0 + 1) * u) * v - y)); } return [L.length, Math.max(...L), L.reduce((s, v) => s + v, 0) / L.length]; })()`);
  dice(D[0] > 200 && D[1] < .35 && D[2] < .05, `en la loma del Fuerte las hojas salen del piso que se ve: se apartan ${(D[2] * 100).toFixed(1)} cm, y como mucho ${(D[1] * 100).toFixed(0)} (${D[0]} puntos)`);
  await J.pg(`__plaza.mira([0, 1.68, 40], 0, 0)`); await espera(2600); const K = (await mapa(0, 42)).filter(m => m[3] > .05).length; dice(!K, `en el mercado no crece nada${K ? `: hay pasto en ${K} lugares` : ''}`);
  dice(!J.errores.length, 'sin errores' + J.errores.slice(0, 3).join(' | ').slice(0, 500));
} catch (e) { mal++; console.log('MAL  ', e.message); }
await J.cierra(); console.log(mal ? `MAL: ${mal}` : 'El pasto crece donde el piso es verde.'); process.exit(mal ? 1 : 0);
