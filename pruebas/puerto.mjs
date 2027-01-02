// El puerto (mundo/playa/puerto.js), en la pagina del prototipo: que nadie quede trabado, que los bultos lleguen, que ningun numero se rompa y que mover todo no pida memoria.
//   node pruebas/puerto.mjs      menos de un minuto. MIN=25 minutos simulados. Otro navegador: CHROME=ruta
import { abre } from './placa.mjs';
const MIN = +process.env.MIN || 25, J = await abre({ consulta: 'prototipos/puerto.html?pelado&limpio', listo: '!!self.PROTO?.lista', enPagina: true, tope: 120, ancho: 640, alto: 400, banderas: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'] }); let mal = 0; const dice = (si, t) => { if (!si) mal++; console.log((si ? 'bien  ' : 'MAL   ') + t); };
try {
  const r = JSON.parse(await J.pg(`(() => { PROTO.suelto = false; const H = .1, N = ${MIN} * 600, sale = [];
    for (const S of PROTO.PUERTO.S) { const L = [...S.CARROS, ...S.BOTES, ...S.MANOS, ...S.HILERA], E = L.map(k => ({ est: k.est, n: 0, tt: 0, peor: 0 })); let roto = 0;
      for (let t = 0; t < N; t++) { S.pasa(H); for (let i = 0; i < L.length; i++) { const k = L[i], e = E[i]; e.tt += H; if (k.est !== e.est) { if (e.est || i < S.CARROS.length + S.BOTES.length) e.peor = Math.max(e.peor, e.tt); e.est = k.est; e.tt = 0; e.n++; } } for (const k of S.CARROS) if (!Number.isFinite(k.G.position.x + k.G.position.y + k.g)) roto++; for (const k of S.BOTES) if (!Number.isFinite(k.G.position.x + k.G.position.y + k.g)) roto++; }
      const a = S.CARROS.length, b = a + S.BOTES.length, c = b + S.MANOS.length, q = (i, j) => E.slice(i, j); sale.push({ roto, carros: q(0, a), botes: q(a, b), manos: q(b, c), hilera: q(c) }); }
    gc(); const C = new Float32Array(160), m0 = performance.memory.usedJSHeapSize; for (let t = 0; t < 4000; t++) { for (const S of PROTO.PUERTO.S) S.pasa(1 / 60); PROTO.PUERTO.choca(C); } const m1 = performance.memory.usedJSHeapSize, t0 = performance.now(); for (let t = 0; t < 2000; t++) for (const S of PROTO.PUERTO.S) S.pasa(1 / 60); const ms = (performance.now() - t0) / 2000;
    return JSON.stringify({ sale, pide: (m1 - m0) / 4000, ms }); })()`));
  r.sale.forEach((s, i) => { const n = ['Fuerte', 'Aduana'][i]; dice(!s.roto, `${n}: ningún número roto`);
    for (const k of ['carros', 'botes', 'manos', 'hilera']) if (s[k].length) { const peor = Math.max(...s[k].map(e => e.peor)), menos = Math.min(...s[k].map(e => e.n)); dice(peor < 130 && menos >= (k === 'manos' ? 2 : MIN / 2.5), `${n}, ${k}: el que menos hizo cambió ${menos} veces de tarea; la espera más larga, ${peor.toFixed(0)} s`); } });
  dice(r.pide < 2200 /* son numeros sueltos, de los que pasan de una funcion a otra. Un objeto por persona lo pasaria */, `memoria que pide cada cuadro: ${r.pide.toFixed(0)} bytes`); console.log(`      cada cuadro lleva ${(r.ms * 1000).toFixed(0)} microsegundos en los dos lugares`);
  const fijas = await J.pg(`(() => { const L = new Set(), ve = (o, m) => { m ||= !!o.userData.mueve; if (m && o.material?.userData?.fija) L.add(o.material.name || o.material.type); for (const h of o.children) ve(h, m); }; ve(PROTO.esc.getObjectByName('puerto'), false); for (const o of PROTO.PUERTO.CARROS) ve(o, true); return [...L].join(', '); })()`); dice(!fijas, 'nada que se mueve lleva una textura clavada en el mundo ' + fijas);
  dice(!J.errores.length, 'sin errores ' + J.errores.slice(0, 3).join(' | ').slice(0, 500));
} catch (e) { mal++; console.log('MAL  ', e.message); }
await J.cierra(); console.log(mal ? `MAL: ${mal}` : 'El puerto anda bien.'); process.exit(mal ? 1 : 0);
