// El salto a la carrera, las caidas y la trepada, en la pagina del prototipo: usa las mismas decisiones y las mismas animaciones que el juego, y carga en segundos.
//   node pruebas/trepar.mjs      medio minuto. Con nombres (salto,alta), solo esos. SALE=carpeta guarda una foto de la mitad de cada movimiento
import { abre } from './placa.mjs'; import { mkdirSync } from 'node:fs';
const SALE = process.env.SALE; if (SALE) mkdirSync(SALE, { recursive: true });
const J = await abre({ consulta: 'prototipos/trepar.html', listo: '!!self.__trepar', enPagina: true, tope: 120, ancho: 640, alto: 480 }); let mal = 0; const dice = (si, t) => { if (!si) mal++; console.log((si ? 'bien  ' : 'MAL   ') + t); };
// al golpear fuerte contra el piso, durante tres o cuatro cuadros el pie puede quedar hasta 5 cm adentro: es lo que tarda en pasar de una postura a la otra
// prueba: [cuantos segundos, a que alto termina, que movimiento tiene que hacer (QUE, en src/proezas.js; 0: ninguno), a cuanto mira la foto]
const SOLO = process.argv[2]?.split(','), CASOS = { salto: [3, 0, 0, 1.2], barril: [2.5, .96, 5, .6], baja: [2.5, .9, 5, .6], media: [3, 1.25, 6, .9], alta: [3.6, 2.1, 7, 1.1], altisima: [3.6, 2.55, 7, 1.1], corriendo: [3, 0, 5, 1.15], cae15: [3, 0, 2, 1.45], cae29: [5.5, 0, 4, 1.9], rueda: [4, 0, 3, 1.3], cae64: [6.5, 0, 4, 2.4] };
try {
  await J.pg(`__trepar.para(); for (const i of ['panel', 'aviso']) document.getElementById(i).style.display = 'none'`);
  for (const [k, [seg, alto, que, en]] of Object.entries(CASOS)) { if (SOLO && !SOLO.includes(k)) continue;
    const r = JSON.parse(await J.pg(`(() => { const T = __trepar, H = 1 / 60, q = new Set(); let sube = -9, hondo = 9, cual = '', salto = 0, px = 0, pz = 0, de = null, largo = 0; T.hace('${k}'); const y0 = T.P.y; for (let t = 0; t < ${seg}; t += H) { const a = T.P.x, b = T.P.z, c = T.P.y; T.simula(H); if (t > H * 2) salto = Math.max(salto, Math.hypot(T.P.x - a, T.P.y - c, T.P.z - b)); q.add(T.PR.que); sube = Math.max(sube, T.P.y - y0); if (!T.P.enPiso) { de ??= [T.P.x, T.P.z]; largo = Math.hypot(T.P.x - de[0], T.P.z - de[1]); } for (const n of ['ball_l', 'ball_r', 'hand_l', 'hand_r', 'head']) { const y = T.tronco(n)[1]; if (y < hondo) { hondo = y; cual = n + ' a los ' + t.toFixed(2); } } } return JSON.stringify({ q: [...q], sube, hondo, cual, salto, largo, y: T.P.y, piso: T.P.enPiso, fin: T.PR.que }); })()`));
    const bien = Math.abs(r.y - alto) < .04 && r.piso && !r.fin && (que ? r.q.includes(que) : r.q.every(v => !v)) && r.hondo > (r.q.some(v => v > 2 && v < 5) ? -.06 : -.03) && r.salto < .22 && (k !== 'salto' || r.sube > .55 && r.sube < .75 && r.largo > 3);
    dice(bien, `${k}: termina a ${r.y.toFixed(2)} m (va a ${alto}), hizo ${r.q.filter(v => v).join(',') || 'solo el salto'}; lo más que se corre en un paso, ${(r.salto * 100).toFixed(0)} cm; lo más abajo, ${(r.hondo * 100).toFixed(1)} cm (${r.cual})` + (k === 'salto' ? `; sube ${(r.sube * 100).toFixed(0)} cm y avanza ${r.largo.toFixed(1)} m` : ''));
    if (SALE) { await J.pg(`(() => { const T = __trepar; T.hace('${k}'); for (let t = 0; t < ${en}; t += 1 / 60) T.simula(1 / 60); T.foto(T.P.cara + 1.57, .08, 3.6); })()`); await J.foto(`${SALE}/${k}.jpg`); }
  }
  dice(!J.errores.length, 'sin errores ' + J.errores.slice(0, 3).join(' | ').slice(0, 500));
} catch (e) { mal++; console.log('MAL  ', e.message); }
await J.cierra(); console.log(mal ? `MAL: ${mal}` : 'Salta, cae y trepa bien.'); process.exit(mal ? 1 : 0);
