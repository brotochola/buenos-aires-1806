// Trae lo que dice 'ya' en lista.js: grabaciones CC0 de dos paquetes de npm.
//   node mundo/sonido/bajar.mjs <carpeta> [id ...]
// Deja <carpeta>/<id>/npm_<nombre>.mp3 y, al lado, un .json con autor, titulo, enlace, licencia y duracion. Todo lo que se baje tiene que dejar lo mismo: es lo que lee armar.mjs.
// Lo demas se baja con archivo.mjs (archive.org, casi todo radio aporee) e inat.mjs (iNaturalist, por especie). Solo entran CC0, dominio publico, CC BY y CC BY-SA: el repo es publico.
// Freesound no se recorre con un programa: su robots.txt no lo permite. Va por su API, con una clave.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { SONIDOS } from './lista.js';
const [SALE, ...SOLO] = process.argv.slice(2); if (!SALE) { console.log('falta la carpeta'); process.exit(1); }
const espera = ms => new Promise(r => setTimeout(r, ms)), limpia = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#x?\w+;|&quot;/g, "'").replace(/\s+/g, ' ').trim();
// curl y no fetch: respeta solo el proxy de la nube
const trae = (u, a) => { const o = ['-sSL', '--fail', '-m', '60', '--retry', '2', '-A', 'Mozilla/5.0 (X11; Linux x86_64) sonidos-de-juego/1.0']; return a ? execFileSync('curl', [...o, '-o', a, u]) : execFileSync('curl', [...o, u], { maxBuffer: 64e6 }).toString(); };
const licencia = t => { t = String(t || '').toLowerCase(); if (/nc|noncommercial|nd\b|noderiv|sampling/.test(t.replace(/licen[cs]e/g, ''))) return null; if (/publicdomain\/zero|cc0|creative commons 0/.test(t)) return 'CC0 1.0'; if (/public domain|publicdomain\/mark/.test(t)) return 'Dominio público'; const v = t.match(/\d\.\d/)?.[0] || '4.0'; if (/by-sa/.test(t)) return 'CC BY-SA ' + v; if (/licenses\/by\/|cc[ -]by\b|attribution/.test(t)) return 'CC BY ' + v; return null; };
const dura = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString() || 0;
const MAL = []; let n = 0;
function guarda(id, origen, num, url, ficha) {
  const c = path.join(SALE, id), ext = (url.match(/\.(ogg|oga|mp3|wav|flac|opus)(?:$|\?)/i)?.[1] || 'mp3').toLowerCase(), f = path.join(c, `${origen}_${num}.${ext}`); fs.mkdirSync(c, { recursive: true });
  if (!fs.existsSync(f)) trae(url, f); ficha.segundos = +dura(f).toFixed(2); if (!ficha.segundos) { fs.rmSync(f); throw new Error('no es audio'); } fs.writeFileSync(f.replace(/\.\w+$/, '.json'), JSON.stringify({ id, archivo: path.basename(f), ...ficha }, null, 1)); n++; console.log(id, origen, num, ficha.segundos + ' s', ficha.licencia, '·', ficha.titulo); return true;
}
// ---------- npm: paquetes de sonidos CC0 ya publicados ----------
const PAQ = { 'game-sound-effects': ['0.2.6', 'Kenney, OpenGameArt y Freesound (FSD50K)', 'https://www.npmjs.com/package/game-sound-effects'], '@nice2dev/assets-audio': ['1.1.0', 'Kenney y otros', 'https://www.npmjs.com/package/@nice2dev/assets-audio'] };
function npm(s) {
  for (const y of s.ya) { const p = Object.keys(PAQ).find(k => y.startsWith(k + '/')), [v, autor, enlace] = PAQ[p], c = path.join(SALE, '.npm', p.replace(/\W/g, '_')); if (!fs.existsSync(c)) { fs.mkdirSync(c, { recursive: true }); const t = path.join(c, 'p.tgz'); trae(`https://registry.npmjs.org/${p}/-/${p.split('/').pop()}-${v}.tgz`, t); execFileSync('tar', ['xzf', t, '-C', c]); }
    const de = path.join(c, 'package', y.slice(p.length + 1)), num = y.split('/').slice(-2).join('-').replace(/\.\w+$/, ''), a = path.join(SALE, s.id, `npm_${num}.mp3`); if (fs.existsSync(a)) continue; fs.mkdirSync(path.dirname(a), { recursive: true }); fs.copyFileSync(de, a); guarda(s.id, 'npm', num, a, { titulo: y.split('/').slice(-2).join('/'), autor, licencia: 'CC0 1.0', enlace, paquete: `${p}@${v}` }); }
}
for (const s of SONIDOS) if (s.ya.length && (!SOLO.length || SOLO.includes(s.id))) npm(s);
if (MAL.length) fs.writeFileSync(path.join(SALE, 'fallas.json'), JSON.stringify(MAL, null, 1)); console.log(n, 'archivos,', MAL.length, 'fallas');
