// Arma las plantas del prototipo a partir de WeedsJS (Max Liebscher, MIT, https://github.com/maxliebscher/WeedsJS).
// Su biblioteca hace la planta con cuentas, sin fotos: devuelve triangulos con el color en cada punto. Aca se la llama una vez y se guardan las mallas; el juego no lleva la biblioteca.
//   prototipos/plantas/<nombre>.glb  variantes 0, 1, 2... en tres tamaños (cerca, medio, lejos). _viento: cuanto se mueve cada punto. _fina: cuanta luz deja pasar
//   prototipos/plantas/nervios_<mapa>.webp  el dibujo de las nervaduras, que comparten varias plantas
// Uso: node prototipos/taller/plantas.mjs <carpeta de WeedsJS v0.24.1> [cardo totora ...]
import fs from 'fs'; import path from 'path'; import { registerHooks } from 'module'; import { pathToFileURL, fileURLToPath } from 'url';
import { Document, NodeIO } from '@gltf-transform/core'; import { KHRMeshQuantization } from '@gltf-transform/extensions'; import { guardaMapa } from './nervios.mjs';
const [, , CASA, ...pedidos] = process.argv, SALE = new URL('../plantas/', import.meta.url), TRES = new URL('../../src/lib/three.js', import.meta.url).href; fs.mkdirSync(SALE, { recursive: true });
registerHooks({ resolve: (s, c, sigue) => s === 'three' ? { url: TRES, shortCircuit: true } : sigue(s, c) });
const { getPlantData, getPlantMap } = await import(pathToFileURL(path.join(CASA, 'src/geometry.js')).href);
// de que especie de ellos sale cada una, y en que momento de su vida. crece: 0 a 1; madura: 0 verde, 1 seca
const PLANTAS = {
  cardo: { de: 'artichoke', con: { growth: 1, maturity: .35 }, roseta: true }, cardo_flor: { de: 'artichoke', con: { growth: 1, maturity: .6 } }, abrojo: { de: 'thistle', con: { maturity: .55 } },
  totora: { de: 'cattail', con: { maturity: .75 } }, junco: { de: 'rush', con: { maturity: .5 } }, cana: { de: 'reeds', con: { maturity: .7 } }, romaza: { de: 'dock', con: { maturity: .6 } }, diente: { de: 'dandelion', con: {} },
  rosa: { de: 'shrubRose', con: {} }, rosa_pared: { de: 'climbingRose', con: {} }, alfalfa: { de: 'alfalfa', con: {} },
  calendula: { de: 'calendula', con: {} }, salvia: { de: 'sage', con: {} }, cebolla: { de: 'onion', con: {} }, haba: { de: 'fieldBean', con: { growth: .6 } } };
const mapas = new Set();
// solo las hojas que nacen abajo (organo 1), repetidas tres veces en redondo y cada vez mas chicas y mas paradas, como la roseta de invierno
function roseta(d) { const a = d.attributes, n = a.organ.length, H = d.bounds.max[1], va = Array.from(d.index), T = []; for (let t = 0; t < va.length; t += 3) if ([0, 1, 2].every(e => a.organ[va[t + e]] === 1 && a.joint[va[t + e] * 3 + 1] < H * .45)) T.push(va[t], va[t + 1], va[t + 2]); const I = [...new Set(T)], de = new Map(I.map((i, k) => [i, k])), R = { position: [], normal: [], color: [], uv: [], joint: [], organ: [], transmission: [] }, ix = [];
  for (const [v, g, e] of [[0, 0, 1], [1, 1.3, .84], [2, 2.7, .62]]) { const c = Math.cos(g), s = Math.sin(g), b = R.organ.length; for (const i of I) { const p = a.position.subarray(i * 3, i * 3 + 3), j = a.joint.subarray(i * 3, i * 3 + 3), q = a.normal.subarray(i * 3, i * 3 + 3), y0 = j[1] * .82, gira = (x, y, z) => [(x * c + z * s), y, (z * c - x * s)]; R.position.push(...gira(p[0] * e, Math.max(.01, (p[1] - y0) * e + v * .03), p[2] * e)); R.joint.push(...gira(j[0] * e, (j[1] - y0) * e, j[2] * e)); R.normal.push(...gira(...q)); R.color.push(...a.color.subarray(i * 3, i * 3 + 3)); R.uv.push(a.uv[i * 2], a.uv[i * 2 + 1]); R.organ.push(1); R.transmission.push(a.transmission[i]); } for (const i of T) ix.push(de.get(i) + b); }
  let alto = 0; for (let i = 1; i < R.position.length; i += 3) alto = Math.max(alto, R.position[i]); return { ...d, index: ix, attributes: Object.fromEntries(Object.entries(R).map(([k, v]) => [k, Float32Array.from(v)])), bounds: { min: [0, 0, 0], max: [0, alto, 0] } }; }
for (const nombre of pedidos.length ? pedidos : Object.keys(PLANTAS)) {
  const q = PLANTAS[nombre], doc = new Document(), buf = doc.createBuffer(), esc = doc.createScene(nombre), mat = doc.createMaterial(nombre).setRoughnessFactor(.75).setMetallicFactor(0).setDoubleSided(true), cuenta = []; doc.createExtension(KHRMeshQuantization).setRequired(true); let mapa = null, alto = 0, variantes = 0;
  for (let v = 0; v < 6; v++) for (const [k, nivel] of ['cerca', 'medio', 'lejos'].entries()) {
    let d; try { d = getPlantData(q.de, { ...q.con, lod: ['near', 'mid', 'far'][k], variant: v }); } catch (e) { if (/variant/.test(e.message)) break; throw e; }
    if (q.roseta) d = roseta(d); const a = d.attributes, n = a.organ.length, b8 = (A, s = 255) => Uint8Array.from(A, x => Math.round(Math.max(0, Math.min(1, x)) * s)), acc = (t, arr, nor) => doc.createAccessor().setType(t).setArray(arr).setNormalized(!!nor).setBuffer(buf); if (!n) continue; variantes = v + 1; mapa ??= d.material.map; alto = Math.max(alto, d.bounds.max[1]);
    const mueve = new Float32Array(n), H = d.bounds.max[1] || 1; for (let i = 0; i < n; i++) mueve[i] = (Math.max(0, a.position[i * 3 + 1]) / H) ** 1.6 * .8 + Math.hypot(a.position[i * 3] - a.joint[i * 3], a.position[i * 3 + 1] - a.joint[i * 3 + 1], a.position[i * 3 + 2] - a.joint[i * 3 + 2]) / H * .2;
    esc.addChild(doc.createNode(`${nivel}_${v}`).setMesh(doc.createMesh(`${nivel}_${v}`).addPrimitive(doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', Uint16Array.from(d.index))).setAttribute('POSITION', acc('VEC3', a.position)).setAttribute('NORMAL', acc('VEC3', Int8Array.from(a.normal, x => Math.round(x * 127)), true)).setAttribute('COLOR_0', acc('VEC3', Uint16Array.from(a.color, x => Math.round(Math.min(1, x) * 65535)), true)).setAttribute('TEXCOORD_0', acc('VEC2', Float32Array.from(a.uv))).setAttribute('_VIENTO', acc('SCALAR', b8(mueve), true)).setAttribute('_FINA', acc('SCALAR', b8(a.transmission), true)).setAttribute('_PARTE', acc('SCALAR', Uint8Array.from(a.organ))))));
    (cuenta[k] ??= []).push(d.index.length / 3); }
  esc.setExtras({ variantes, alto, mapa, de: q.de }); await new NodeIO().registerExtensions([KHRMeshQuantization]).write(fileURLToPath(new URL(nombre + '.glb', SALE)), doc); if (mapa) mapas.add(mapa);
  console.log(nombre.padEnd(11), q.de.padEnd(10), variantes, 'variantes,', alto.toFixed(2), 'm, triangulos', cuenta.map(c => c.join('/')).join('  '), 'mapa', mapa, (fs.statSync(new URL(nombre + '.glb', SALE)).size / 1e3).toFixed(0), 'KB');
}
for (const m of mapas) await guardaMapa(getPlantMap, m);
