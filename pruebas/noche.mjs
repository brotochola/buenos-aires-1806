// De noche, la gente, los animales y las cosas hacen sombra a la luz de los faroles (faroles.js). Se mira desde arriba cada carreta con su farol, sin y con sombras: del otro lado de la carreta
// tiene que oscurecerse, del lado del farol no, y en ningun lugar puede aclararse. Ademas, cerca de la llama el piso tiene que ser anaranjado, no verdoso.
//   node pruebas/noche.mjs      SALE=carpeta guarda las fotos
import { abre, espera } from './placa.mjs'; import { mkdirSync } from 'node:fs';
const SALE = process.env.SALE; if (SALE) mkdirSync(SALE, { recursive: true });
const CARRETAS = [[-50, 60, .5], [-41, 66, 1.1]].map(([x, z, g]) => ({ x, z, l: [x + Math.cos(g) * 1.45 - Math.sin(g) * 1.6, z - Math.sin(g) * 1.45 - Math.cos(g) * 1.6] })); // las que estan quietas: lugares y farol, como en luces() de visor.js
const J = await abre({ guardado: { hora: 20.5, gente: 0, tiempos: false }, tope: 90 }); let mal = 0; const dice = (si, t) => { if (!si) mal++; console.log((si ? 'bien  ' : 'MAL   ') + t); };
const saca = async f => { if (SALE && f) await J.foto(`${SALE}/${f}.jpg`); return (await J.cmd('Page.captureScreenshot', { format: 'png' }, J.S)).data; };
const mira = (a, b, P) => J.pg(`(async () => { const [A, B] = await Promise.all([${JSON.stringify(a)}, ${JSON.stringify(b)}].map(async d => { const m = await createImageBitmap(await (await fetch('data:image/png;base64,' + d)).blob()), c = new OffscreenCanvas(m.width, m.height), x = c.getContext('2d'); x.drawImage(m, 0, 0); return x.getImageData(0, 0, m.width, m.height); }));
  const W = A.width, n = W * A.height, luz = (D, i) => D.data[i] + D.data[i + 1] + D.data[i + 2]; let mas = 0, menos = 0; for (let i = 0; i < n * 4; i += 4) { const d = luz(B, i) - luz(A, i); if (d > 45) mas++; if (d < -45) menos++; }
  const cuadro = (D, [x, y]) => { const s = [0, 0, 0]; let k = 0; for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const q = ((Math.round(y) + j) * W + Math.round(x) + i) * 4; if (!(q >= 0 && q < n * 4)) continue; for (let c = 0; c < 3; c++) s[c] += D.data[q + c]; k++; } return s.map(v => v / (k || 1)); };
  return { mas: mas / n * 100, menos: menos / n * 100, P: ${JSON.stringify(P)}.map(p => [cuadro(A, p), cuadro(B, p)]) }; })()`);
try {
  await J.limpia(); for (const [i, { x, z, l }] of CARRETAS.entries()) {
    const dx = x - l[0], dz = z - l[1], d = Math.hypot(dx, dz), u = [dx / d, dz / d]; await J.pg(`__plaza.vuela([${x - .01}, 13, ${z}], 0, -1.5)`); await espera(2500);
    const donde = [[l[0] - u[0] * 1, l[1] - u[1] * 1], [l[0] - u[0] * 3, l[1] - u[1] * 3]]; // a un metro y a tres del farol, del lado de afuera
    const P = JSON.parse(await J.dib(`JSON.stringify(${JSON.stringify(donde)}.map(([x, z]) => { const v = __plaza.cam.position.clone().set(x, __plaza.piso(x, z), z).project(__plaza.cam); return [(v.x + 1) / 2 * innerW, (1 - v.y) / 2 * innerH]; }))`.replaceAll('innerW', await J.pg('innerWidth')).replaceAll('innerH', await J.pg('innerHeight'))));
    await J.pg('__plaza.ajusta("alta farolSombra:0")'); await espera(700); const a = await saca(`${i}-sin`); await J.pg('__plaza.ajusta("alta")'); await espera(900); const b = await saca(`${i}-con`), r = await mira(a, b, P), [[a1, b1], [a3, b3]] = r.P, s = q => q[0] + q[1] + q[2];
    dice(r.menos > .8 && r.menos < 40, `carreta ${i + 1}: con sombras se oscurece el ${r.menos.toFixed(1)} % de la imagen`); dice(r.mas < .15, `carreta ${i + 1}: se aclara el ${r.mas.toFixed(2)} %`);
    dice(Math.abs(s(b3) / s(a3) - 1) < .06, `carreta ${i + 1}: del lado del farol queda igual (${s(a3).toFixed(0)} y ${s(b3).toFixed(0)})`); dice(b1[0] > b1[1] * 1.12 && b1[1] > b1[2], `carreta ${i + 1}: al lado de la llama es anaranjado (${b1.map(v => v.toFixed(0))})`);
  }
  for (const c of ['baja', 'media', 'maxima']) { await J.pg(`__plaza.ajusta("${c}")`); await espera(1500); } dice(!J.errores.length, 'sin errores en las otras calidades' + (J.errores.length ? ': ' + [...new Set(J.errores)].slice(0, 2).join(' | ').slice(0, 400) : ''));
} catch (e) { mal++; console.log('ERROR', e.message); } await J.cierra(); console.log(mal ? 'HAY ALGO MAL' : 'La noche está bien.'); process.exit(mal ? 1 : 0);
