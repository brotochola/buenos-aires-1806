// Junta los datos con el mapa del juego y escribe index.html, una página que se abre sola, y negocios.json, la lista para hacer las fachadas.
import { readFileSync, writeFileSync } from 'node:fs';
import * as D from './datos.js';
import { estorbos, extranjeros, supuestos, vecinos1778 } from './ubicar.js';
import { FACHADAS, rubro } from './fachadas.js';
import { ESTE_OESTE, NORTE_SUR } from '../../mundo/carteles/nombres.js';
import * as M from '../../mundo/mapa/mapa.js';
const aca = new URL('.', import.meta.url), mapa = JSON.parse(readFileSync(new URL('../../mundo/mapa/mapa.json', aca)));
const r = v => Math.round(v * 10) / 10, caja = p => [Math.min(...p.map(a => a[0])), Math.max(...p.map(a => a[0])), Math.min(...p.map(a => a[1])), Math.max(...p.map(a => a[1]))].map(r);
const hoyEO = Object.fromEntries(M.ESTE_OESTE.map(([x, n]) => [x, n])), hoyNS = Object.fromEntries(M.NORTE_SUR.map(([z, s, n]) => [z, [s, n]]));
const eo = Object.entries(ESTE_OESTE).map(([x, n]) => ({ x: +x, v: n, h: hoyEO[x] })), ns = Object.entries(NORTE_SUR).map(([z, n]) => ({ z: +z, v: n, h: hoyNS[z] }));
const dentro = l => l.filter(([x, z]) => x > -1800 && x < 1400 && z > -1300 && z < 900).map(a => a.map(r));
const publicos = D.PUBLICOS.map(id => { const l = mapa.lugares.find(a => a.id === id); if (!l) throw Error('no está en el mapa: ' + id); return { id, n: l.n, t: 'publico', r: l.t === 'iglesia' ? 'Iglesia o convento' : l.t === 'casa' ? 'Casa' : 'Edificio público', p: l.p, m: l.m, prec: 'El lugar que tiene en el mapa del juego', a: '1806', c: l.c === 'seguro' ? 'dato' : 'cerca', d: l.nota || '', f: ['juego'] }; });
const cajas = mapa.manzanas.map(caja), est = estorbos(mapa), conocidos = [...D.SITIOS, ...extranjeros(cajas, est, mapa.abiertos.find(a => a.n === 'Plaza de Monserrat').p)], negocios = [...conocidos, ...supuestos(cajas, est, conocidos)], vecinos = vecinos1778(cajas);
for (const s of [...negocios, ...vecinos]) { const [, g, fa] = rubro(s.r === 'Casa' ? 'x' : s.r); s.g = g; if (fa) s.fa = fa; }
for (const s of [...negocios, ...vecinos]) for (const f of s.f) if (!D.FUENTES[f]) throw Error(s.id + ': falta la fuente ' + f);
const datos = { manzanas: cajas, plazas: mapa.abiertos.filter(a => a.p.some(([x, z]) => x > -1600 && x < 1100 && z > -1250)).map(a => ({ n: a.n, p: a.p })), eo, ns, costa: dentro(mapa.costa), barranca: dentro(mapa.barranca), sitios: [...publicos, ...negocios, ...vecinos], fachadas: FACHADAS, sin: D.SIN_LUGAR, pulperos: D.PULPEROS, fuentes: D.FUENTES };
const html = readFileSync(new URL('plantilla.html', aca), 'utf8').replace('/*DATOS*/null', () => JSON.stringify(datos).replace(/</g, '\\u003c'));
writeFileSync(new URL('index.html', aca), html);
// Lista para las fachadas: a qué calle da cada puerta sale de la vereda más cercana de su manzana
const lista = negocios.filter(s => s.t === 'comercio').map(s => {
  const [x, z] = s.p; let mira = s.mira || ''; if (!mira) for (const c of cajas) if (x > c[0] - 15 && x < c[1] + 15 && z > c[2] - 15 && z < c[3] + 15) {
    const ns = Math.abs(c[1] - x) < 15 ? 'n' : Math.abs(x - c[0]) < 15 ? 's' : '', eo = Math.abs(c[3] - z) < 15 ? 'e' : Math.abs(z - c[2]) < 15 ? 'o' : ''; mira = ns + eo; break;
  }
  const fa = FACHADAS[s.fa];
  return { id: s.id, nombre: s.n, rubro: s.r, grupo: s.g, dueno: s.q || null, x, z, mira: mira || null, esquina: mira.length === 2, veredaSupuesta: !!s.vs || s.c === 'supuesto', certeza: { dato: 'documentado', cerca: 'aproximado', supuesto: 'supuesto' }[s.c], lugar: s.prec, criterio: s.cr || null, cuando: s.a, detalle: s.d, fachada: fa ? { certeza: fa[0] === 'dato' ? 'documentado' : 'supuesto', texto: fa[1], ver: fa[2] || null } : null, cartel: null, fuentes: s.f.map(f => D.FUENTES[f][1]) };
});
writeFileSync(new URL('negocios.json', aca), '[\n' + lista.map(a => JSON.stringify(a)).join(',\n') + '\n]\n');
const cuenta = (l, k) => JSON.stringify(l.reduce((a, s) => (a[s[k]] = (a[s[k]] || 0) + 1, a), {}));
console.log(`${cajas.length} manzanas, ${publicos.length} edificios, ${lista.length} negocios ${cuenta(lista, 'certeza')}, ${vecinos.length} vecinos de 1778. ${Math.round(html.length / 1024)} KB`);
console.log(cuenta(lista, 'grupo'));
