// Baja candidatos para cada sonido de lista.js, con su licencia. No elige: deja varios por sonido para que armar.mjs tome los mejores.
//   node mundo/sonido/bajar.mjs <carpeta> [id ...]
// Deja <carpeta>/<id>/<origen>_<numero>.<ext> y, al lado, un .json con autor, titulo, enlace, licencia y duracion.
// Solo entran CC0, CC BY y CC BY-SA (y dominio publico): el repo es publico y el juego se puede vender. Nada "no comercial" ni "sin obra derivada".
// Lo que dice 'ya' en la lista sale de dos paquetes de npm, CC0. De Freesound se baja la version de escucha en alta calidad (ogg): el original pide una cuenta.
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
// ---------- Freesound: la ficha de cada sonido esta en la pagina ----------
function freesound(id, num) {
  const h = trae(`https://freesound.org/s/${num}/`), lic = licencia((h.match(/https?:\/\/creativecommons\.org\/(?:licenses|publicdomain)\/[a-z+-]+\/[\d.]*/gi) || [])[0]); if (!lic) return console.log(id, 'freesound', num, 'licencia que no sirve'), false;
  const at = k => h.match(new RegExp(`data-${k}="([^"]*)"`))?.[1], og = k => h.match(new RegExp(`property="og:${k}"[^>]*content="([^"]*)"`))?.[1], audio = (at('ogg') || at('mp3') || og('audio') || '').replace(/-lq\./, '-hq.'); if (!audio) throw new Error('sin audio en la pagina'); const u = h.match(/\/people\/([^/"]+)\/sounds\/\d+/)?.[1];
  return guarda(id, 'freesound', num, audio, { titulo: limpia(at('title') || og('title')), autor: decodeURIComponent(u || ''), licencia: lic, enlace: `https://freesound.org/people/${u}/sounds/${num}/`, descripcion: limpia(og('description')).slice(0, 400) });
}
const busca = (q, seg) => [...new Set([...trae(`https://freesound.org/search/?q=${encodeURIComponent(q)}&f=${encodeURIComponent(`license:("Creative Commons 0" OR "Attribution") duration:[0.1 TO ${seg}]`)}&s=${encodeURIComponent('Rating (highest first)')}`).matchAll(/\/people\/[^/"]+\/sounds\/(\d+)\//g)].map(m => m[1]))];
// ---------- Xeno-canto: la pagina de la especie, y de cada grabacion su licencia. La mayoria es "no comercial" y no entra ----------
function xeno(s, faltan) {
  const L = new Map(); for (const l of ['by-sa', 'by', 'cc0']) for (const p of ['Argentina', 'Uruguay', 'Brazil', '']) { try { const h = trae(`https://xeno-canto.org/explore?query=${encodeURIComponent(`${s.especie} lic:${l}${p ? ` cnt:${p}` : ''} q:">C"`)}`); for (const m of h.matchAll(/href=['"](?:https?:\/\/xeno-canto\.org)?\/(\d{3,8})['"]/g)) L.set(m[1], 1); } catch (e) { MAL.push([s.id, 'xeno-canto', String(e.message).slice(0, 120)]); } if (L.size > 20) break; }
  for (const num of L.keys()) { if (faltan <= 0) break; try { const h = trae(`https://xeno-canto.org/${num}`), lic = licencia((h.match(/creativecommons\.org\/(?:licenses|publicdomain)\/[a-z-]+\/[\d.]*/i) || [])[0]); if (!lic) continue; const t = limpia(h.match(/<title>([^<]*)/)?.[1]); if (guarda(s.id, 'xenocanto', num, `https://xeno-canto.org/${num}/download`, { titulo: t, autor: limpia(h.match(/Recordist<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/)?.[1]), lugar: limpia(h.match(/Location<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/)?.[1]), licencia: lic, enlace: `https://xeno-canto.org/${num}` })) faltan--; } catch (e) { MAL.push([s.id, 'xeno-canto ' + num, String(e.message).slice(0, 120)]); } }
  return faltan;
}
function commons(s, faltan) {
  const r = JSON.parse(trae(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch=${encodeURIComponent(`${s.especie || s.busca[0]} filetype:audio`)}&prop=imageinfo&iiprop=url|extmetadata`));
  for (const p of Object.values(r.query?.pages || {})) { if (faltan <= 0) break; const i = p.imageinfo?.[0], m = i?.extmetadata || {}, lic = licencia((m.LicenseUrl?.value || '') + ' ' + (m.LicenseShortName?.value || '')); if (!lic) continue; try { if (guarda(s.id, 'commons', p.pageid, i.url, { titulo: limpia(p.title), autor: limpia(m.Artist?.value), licencia: lic, enlace: i.descriptionurl, descripcion: limpia(m.ImageDescription?.value).slice(0, 400) })) faltan--; } catch (e) { MAL.push([s.id, 'commons ' + p.pageid, String(e.message).slice(0, 120)]); } }
  return faltan;
}
// ---------- npm: paquetes de sonidos CC0 ya publicados ----------
const PAQ = { 'game-sound-effects': ['0.2.6', 'Kenney, OpenGameArt y Freesound (FSD50K)', 'https://www.npmjs.com/package/game-sound-effects'], '@nice2dev/assets-audio': ['1.1.0', 'Kenney y otros', 'https://www.npmjs.com/package/@nice2dev/assets-audio'] };
function npm(s) {
  for (const y of s.ya) { const p = Object.keys(PAQ).find(k => y.startsWith(k + '/')), [v, autor, enlace] = PAQ[p], c = path.join(SALE, '.npm', p.replace(/\W/g, '_')); if (!fs.existsSync(c)) { fs.mkdirSync(c, { recursive: true }); const t = path.join(c, 'p.tgz'); trae(`https://registry.npmjs.org/${p}/-/${p.split('/').pop()}-${v}.tgz`, t); execFileSync('tar', ['xzf', t, '-C', c]); }
    const de = path.join(c, 'package', y.slice(p.length + 1)), num = y.split('/').slice(-2).join('-').replace(/\.\w+$/, ''), a = path.join(SALE, s.id, `npm_${num}.mp3`); if (fs.existsSync(a)) continue; fs.mkdirSync(path.dirname(a), { recursive: true }); fs.copyFileSync(de, a); guarda(s.id, 'npm', num, a, { titulo: y.split('/').slice(-2).join('/'), autor, licencia: 'CC0 1.0', enlace, paquete: `${p}@${v}` }); }
}
for (const s of SONIDOS) {
  if (SOLO.length && !SOLO.includes(s.id)) continue; if (s.ya.length) npm(s); if (process.env.SOLO_NPM) continue;
  if (SOLO.length && !SOLO.includes(s.id)) continue; if (!s.busca.length && !s.vistos.length && !s.especie) continue;
  const c = path.join(SALE, s.id); let faltan = s.tomas + 3 - (fs.existsSync(c) ? fs.readdirSync(c).filter(f => f.endsWith('.json')).length : 0); if (faltan <= 0) continue; const vistos = new Set(), prueba = async num => { if (vistos.has(num) || faltan <= 0 || fs.existsSync(path.join(c, `freesound_${num}.json`))) return; vistos.add(num); try { if (freesound(s.id, num)) faltan--; } catch (e) { MAL.push([s.id, 'freesound ' + num, String(e.message).slice(0, 120)]); } await espera(700); };
  if (s.especie) for (const f of [xeno, commons]) try { faltan = f(s, faltan); } catch (e) { MAL.push([s.id, f.name, String(e.message).slice(0, 120)]); }
  for (const v of s.vistos) await prueba(String(v)); // los cortos sirven mas: de una toma larga igual se puede sacar un pedazo
  for (const q of s.busca) { if (faltan <= 0) break; try { for (const num of busca(q, s.forma === 'golpe' ? Math.max(12, s.seg * 6) : 600).slice(0, s.tomas + 4)) await prueba(num); } catch (e) { MAL.push([s.id, 'busqueda ' + q, String(e.message).slice(0, 120)]); } await espera(700); }
  if (faltan === s.tomas + 3) console.log('!!', s.id, 'sin nada');
}
if (MAL.length) fs.writeFileSync(path.join(SALE, 'fallas.json'), JSON.stringify(MAL, null, 1)); console.log(n, 'archivos,', MAL.length, 'fallas');
