// Junta datos.js con el mapa del juego y escribe index.html, una sola página que se abre sola.
import { readFileSync, writeFileSync } from 'node:fs';
import * as D from './datos.js';
import { ESTE_OESTE, NORTE_SUR } from '../../mundo/carteles/nombres.js';
import * as M from '../../mundo/mapa/mapa.js';
const aca = new URL('.', import.meta.url), mapa = JSON.parse(readFileSync(new URL('../../mundo/mapa/mapa.json', aca)));
const r = v => Math.round(v * 10) / 10, caja = p => [Math.min(...p.map(a => a[0])), Math.max(...p.map(a => a[0])), Math.min(...p.map(a => a[1])), Math.max(...p.map(a => a[1]))].map(r);
const hoyEO = Object.fromEntries(M.ESTE_OESTE.map(([x, n]) => [x, n])), hoyNS = Object.fromEntries(M.NORTE_SUR.map(([z, s, n]) => [z, [s, n]]));
const eo = Object.entries(ESTE_OESTE).map(([x, n]) => ({ x: +x, v: n, h: hoyEO[x] })), ns = Object.entries(NORTE_SUR).map(([z, n]) => ({ z: +z, v: n, h: hoyNS[z] }));
const dentro = l => l.filter(([x, z]) => x > -1800 && x < 1400 && z > -1300 && z < 900).map(a => a.map(r));
const publicos = D.PUBLICOS.map(id => { const l = mapa.lugares.find(a => a.id === id); if (!l) throw Error('no está en el mapa: ' + id); return { id, n: l.n, t: 'publico', r: l.t === 'iglesia' ? 'Iglesia o convento' : l.t === 'casa' ? 'Casa' : 'Edificio público', p: l.p, m: l.m, prec: 'El lugar que tiene en el mapa del juego', a: '1806', c: l.c === 'seguro' ? 'dato' : 'cerca', d: l.nota || '', f: ['juego'] }; });
for (const s of D.SITIOS) for (const f of s.f) if (!D.FUENTES[f]) throw Error(s.id + ': falta la fuente ' + f);
const datos = { manzanas: mapa.manzanas.map(caja), plazas: mapa.abiertos.filter(a => a.p.some(([x, z]) => x > -1600 && x < 1100 && z > -1250)).map(a => ({ n: a.n, p: a.p })), eo, ns, costa: dentro(mapa.costa), barranca: dentro(mapa.barranca), sitios: [...publicos, ...D.SITIOS], padron: D.PADRON, sin: D.SIN_LUGAR, pulperos: D.PULPEROS, fuentes: D.FUENTES };
const html = readFileSync(new URL('plantilla.html', aca), 'utf8').replace('/*DATOS*/null', () => JSON.stringify(datos).replace(/</g, '\\u003c'));
writeFileSync(new URL('index.html', aca), html);
console.log(`${datos.manzanas.length} manzanas, ${D.SITIOS.length} lugares investigados, ${publicos.length} edificios, ${D.PADRON.reduce((s, c) => s + c.l.length, 0)} vecinos de 1778, ${D.SIN_LUGAR.length} sin lugar. ${Math.round(html.length / 1024)} KB`);
