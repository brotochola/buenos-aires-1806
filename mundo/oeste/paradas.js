// Donde se para la gente del camino: las tropas de carretas de Miserere, de Lorea y de Flores, los que venden y las pulperias volantes.
// Solo dice que hay y donde. Lo leen el que dibuja (habitantes.js) y la fisica (choques.js), y a los dos les da lo mismo.
// De donde sale: carretas con cueros, suelo pelado y corral de palo a pique, de "South Matadero" (Vidal, 1817). Los puestos de Lorea, de su mercado indio (1818).
// Las pulperias volantes vendian bebida y comida desde una carreta: el Cabildo ya se quejaba en 1775. Que estuvieran justo aca es supuesto. Ver docs/referencias/oeste.md
import { H2, aLaVia, cauce, enLaguna } from './relieve.js';
import { enCasa } from './campo.js';
import { LUGAR, FOGON, enSitio } from '../candombe/lugar.js';
const CARGA = ['barrica', 'cajon', 'trigo', 'soga', 'canasta', 'tinaja', 'barril', 'trigo'], PUESTO = [['canasta', 'tinaja', 'canasta', 'olla'], ['trigo', 'canasta', 'cajon', 'balde'], ['tinaja', 'tinaja', 'barrica', 'olla']];
export const MATADERO = { x: 240, z: -2160 };
// [id, x, z, giro, que hay]. Con giro 0 las carretas miran al este (z+)
const LISTA = [
  ['candombe', ...enSitio(...FOGON), LUGAR.g, { templa: 1 }],
  ['miserere', 104, -2150, -Math.PI / 2, { tropa: 5, cueros: 5, enlaza: 1 }], ['matadero', MATADERO.x, MATADERO.z, -Math.PI / 2, { mata: 1 }], ['pantano', -44, -2500, -1.9, { rota: 1 }], ['miserere-puestos', 74, -2112, -Math.PI / 2, { puestos: 3 }], ['miserere-volante', 68, -2222, -Math.PI / 2, { volante: 1 }],
  ['lorea', -6, -1428, Math.PI / 2, { tropa: 3 }], ['lorea-puestos', 40, -1478, Math.PI / 2, { puestos: 3 }],
  ['camino-volante', -152, -2850, Math.PI / 2 + .25, { volante: 1 }], ['flores', -585, -3858, Math.PI, { tropa: 3 }], ['flores-puestos', -612, -3822, -Math.PI / 2, { puestos: 2 }]];
let hechas = null;
export function paradas() { // despues de cargaCampo()
  if (hechas) return hechas; return hechas = LISTA.map(([id, X, Z, G, que], n) => {
    const r = { id, x: X, z: Z, g: G, cosas: [], gente: [], carretas: [], toldos: [], cueros: [], bichos: [], jinetes: [], fogones: [], enlace: [], reses: [] }, s = Math.sin(G), c = Math.cos(G), h = (a, b) => H2(a + 11, b + 7, 300 + n), en = (a, b) => [X + a * c + b * s, Z - a * s + b * c];
    const va = (x, z, m) => aLaVia(x, z) > m && cauce(x, z) < .1 && !enLaguna(x, z) && !enCasa(x, z, 1.2), pon = (L, a, b, g, m = 0, ...mas) => { const [x, z] = en(a, b); if (va(x, z, m)) L.push([x, z, G + g, ...mas]); }, cosa = (t, a, b, k, y = 0, v = 0) => pon(r.cosas, a, b, h(k, 1) * 6.28, 0, t, .9 + h(k, 2) * .22, y, v);
    if (que.tropa) { // carretas desuncidas en fila, la carga en el suelo, el fogon adelante y los bueyes sueltos
      for (let i = 0; i < que.tropa; i++) { const a = (i - (que.tropa - 1) / 2) * 7.4, b = (h(i, 3) - .5) * 3; pon(r.carretas, a, b, (h(i, 4) - .5) * .5, 2.5); for (let k = 0, q = 3 + Math.floor(h(i, 5) * 3); k < q; k++) { const t = CARGA[Math.floor(h(i * 9 + k, 6) * CARGA.length)], tira = t === 'trigo'; cosa(t, a - 1.7 + h(i * 9 + k, 7) * 3.4, b - 3.1 - h(i * 9 + k, 8) * 1.7, i * 9 + k, tira ? .08 : 0, tira ? 1.4 : 0); }
        for (let k = 0; k < 2; k++) pon(r.bichos, a + (h(i, 20 + k) - .5) * 9, 15 + h(i, 24 + k) * 15, h(i, 28 + k) * 6.28, 1, 'buey'); }
      for (const f of que.tropa > 3 ? [-7.5, 8] : [1]) { const [x, z] = en(f, 9.5); if (!va(x, z, 1)) continue; r.fogones.push([x, z]); cosa('fogon', f, 9.5, 90); cosa('caldero', f + .1, 9.5, 91, .22); cosa('olla', f + 1.0, 8.7, 92); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 3.5 + f, l = 1.9; cosa(i ? 'tronco' : 'craneo', f + Math.sin(a) * 1.45, 9.5 + Math.cos(a) * 1.45, 94 + i); if (i < 2 + (f > 0)) pon(r.gente, f + Math.sin(a) * l, 9.5 + Math.cos(a) * l, a + Math.PI, 0, ['paisano', 'negro', 'paisano'][i], 'boyero'); } }
      pon(r.bichos, (que.tropa / 2) * 7.4 + 3, 4, 2.2, 1, 'caballo'); pon(r.bichos, -3, 5.6, 1, 1, 'perro'); }
    for (let i = 0; i < (que.puestos || 0); i++) { // un toldo de cuero o de lona, la vendedora detras y lo que trajo en el suelo
      const a = (i - (que.puestos - 1) / 2) * 6.6, b = (h(i, 40) - .5) * 2.4, [x, z] = en(a, b); if (!va(x, z, 2)) continue; pon(r.toldos, a, b, (h(i, 41) - .5) * .3, 2, Math.floor(h(i, 42) * 3)); pon(r.gente, a + .3, b - .55, 0, 0, i % 2 ? 'mujer' : 'negra', 'vende'); cosa('banco', a - .5, b - .7, 100 + i); PUESTO[i % 3].forEach((t, k) => cosa(t, a - 1.15 + k * .76, b + .75 + h(i, 50 + k) * .4, 110 + i * 5 + k));
      if (h(i, 43) < .8) pon(r.gente, a - .3, b + 2.3, Math.PI + (h(i, 44) - .5) * .6, 0, i % 2 ? 'negro' : 'paisano', ''); if (i === 1) pon(r.bichos, a + 3.2, b + 1.6, .6, 1, 'perro'); }
    if (que.volante) { // la carreta parada al borde, con los barriles atras: se despacha por la culata
      pon(r.carretas, 0, 0, Math.PI, 2); [['barril', -1.2, 3.4], ['barrica', -.2, 3.7], ['barril', .8, 3.3], ['tinaja', 1.7, 3.5], ['cajon', 2.3, 2.6], ['canasta', -2.1, 3.1]].forEach(([t, a, b], k) => cosa(t, a, b, 130 + k)); pon(r.gente, .2, 2.6, 0, 0, 'negro', 'volante'); pon(r.gente, -.6, 5.2, Math.PI, 0, 'paisano', ''); pon(r.gente, .9, 5.4, Math.PI - .5, 0, 'paisano', ''); pon(r.bichos, 3.6, 6.6, 2.4, 1, 'caballo'); pon(r.bichos, -3.4, 6.2, -2.2, 1, 'perro'); }
    if (que.templa) { const [x, z] = en(0, 0); r.fogones.push([x, z]); cosa('fogon', 0, 0, 190); cosa('tronco', 1.5, .5, 191); cosa('tronco', .6, -1.5, 192); cosa('tinaja', 2.4, -.9, 193); cosa('canasta', 2.0, -1.7, 194); } // el fogon donde se templan los cueros de los tambores. La gente la pone mundo/candombe/
    for (let i = 0; i < (que.cueros || 0); i++) pon(r.cueros, 24 + (i % 3) * 3.1 + h(i, 60) * .6, -5 + Math.floor(i / 3) * 3.6, h(i, 61) * 6.28, 1, .85 + h(i, 62) * .3, i); if (que.cueros) for (let i = 0; i < 9; i++) cosa('craneo', 14 + h(i, 63) * 22, 6 + h(i, 64) * 16, 140 + i);
    if (que.mata) { // la lamina del matadero: un toro enlazado por dos jinetes, las reses, los que carnean y las carretas de los cueros. Las gaviotas van en bandada: mundo/animales/donde.js
      pon(r.enlace, 0, 0, 0, 1); pon(r.jinetes, .5, 7.6, 0, 1); pon(r.jinetes, -.6, -5.2, .1, 1); pon(r.gente, -7.5, 13, -2.4, 0, 'mujer', '');
      [[13, 1.5], [15.5, 6], [11, 9]].forEach(([a, b], i) => { pon(r.reses, a, b, h(i, 80) * 6.28, 1, .95 + h(i, 81) * .12); if (i < 2) { pon(r.gente, a - .4, b - 1.7, .2, 0, 'paisano', 'carnea'); if (!i) pon(r.gente, a + .9, b + 1.8, Math.PI, 0, 'negro', 'carnea'); } });
      pon(r.carretas, 20, 3, 1.9, 1); pon(r.carretas, 17, 13, 1.2, 1); for (let i = 0; i < 9; i += 3) cosa('craneo', 3 + h(i, 82) * 13, -6 + h(i, 83) * 17, 150 + i); for (let i = 0; i < 5; i++) pon(r.bichos, 9 + h(i, 88) * 9, -1 + h(i, 89) * 14, h(i, 90) * 6.28, 1, 'chancho_lanudo'); // los limpiaban las gaviotas y las piaras (Vidal, pp. 36 y 38)
      pon(r.bichos, 14, -2, 1, 1, 'perro'); for (let i = 0; i < 4; i++) pon(r.bichos, 22 + h(i, 84) * 12, 6 + h(i, 85) * 18, h(i, 86) * 6.28, 1, i % 2 ? 'buey' : 'vaca'); }
    if (que.rota) { // la del pantano: una carreta que se rompio en el barro, ya seco, y el buey que no salio
      for (const l of [0, 3, -3]) { const [x, z] = en(l, 0); if (!r.carretas.length && va(x, z, 3)) { r.carretas.push([x, z, G + .35, 1]); pon(r.reses, l + 1.2, 6.2, 1.7, 1, 1); cosa('craneo', l - 3, 3, 170); cosa('barril', l + 2.6, -1.5, 171, .3, 1.5); cosa('cajon', l - 2.4, -3, 172); } } }
    for (let i = 0; i < (que.enlaza || 0); i++) pon(r.jinetes, 26 + i * 9, 19 + i * 5, h(i, 70) * 6.28, 1);
    return r; });
}
