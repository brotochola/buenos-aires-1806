// node archivo.mjs <carpeta> <seleccion.txt>   cada linea: id elemento elemento ...  (numero de aporee, o identificador de archive.org, o identificador/archivo)
import fs from 'node:fs'; import path from 'node:path'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
const ex = promisify(execFile), [SALE, SEL] = process.argv.slice(2), UA = 'sonidos-de-juego/1.0', T0 = Date.now();
const trae = async (u, a) => (await ex('curl', ['-sSL', '--fail', '--proto', '=https', '-m', '55', '-A', UA, ...(a ? ['-o', a] : []), u], { maxBuffer: 3e7 })).stdout;
const limpia = s => String([].concat(s || '').join(' ')).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const licencia = u => { const m = String(u || '').match(/creativecommons\.org\/+(licenses\/(by|by-sa)|publicdomain\/(zero|mark))\/(\d\.\d)(\/|$)/i); return !m ? null : m[2] ? `CC ${m[2].toUpperCase()} ${m[4]}` : m[3] === 'zero' ? 'CC0 1.0' : 'Dominio público'; };
const metas = {}, bajados = {}, fallas = []; let n = 0;
async function uno(id, e) {
  const [it0, ...arch] = e.split('/'), it = /^\d+_\d+$/.test(it0) ? 'aporee_' + it0 : it0, nombre = decodeURIComponent(arch.join('/'));
  const m = JSON.parse(await (metas[it] ??= trae(`https://archive.org/metadata/${it}`))), lic = licencia(m.metadata?.licenseurl); if (!lic) throw new Error('licencia no sirve: ' + m.metadata?.licenseurl);
  const q0 = nombre && m.files.find(f => f.name === nombre); const au = q0 ? [{ ...q0, source: "original" }] : m.files.filter(f => /\.(mp3|ogg|wav|flac|m4a)$/i.test(f.name) && (!nombre || f.name === nombre)), f = au.find(x => x.source === 'original' && +x.size < 4e7) || au.find(x => /\.mp3$/i.test(x.name) && +x.size < 4e7); if (!f) throw new Error('sin audio de menos de 40 MB: ' + au.map(x => x.size));
  const base = (it + (nombre ? '_' + nombre.replace(/\.\w+$/, '') : '')).replace(/[^\w-]+/g, '-').slice(0, 90), ext = f.name.match(/\w+$/)[0].toLowerCase(), c = path.join(SALE, id), d = path.join(c, `${base}.${ext}`); fs.mkdirSync(c, { recursive: true });
  if (!fs.existsSync(path.join(c, base + '.json'))) { const t = `${d}.parte`; const k = it + '/' + f.name; if (bajados[k]) fs.copyFileSync(await bajados[k], t); else { await (bajados[k] = trae(`https://archive.org/download/${it}/${f.name.split('/').map(encodeURIComponent).join('/')}`, t).then(() => d)); } fs.renameSync(t, d); }
  const seg = +(await ex('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', d])).stdout || 0; if (!seg) throw new Error('no es audio');
  const q = m.metadata; fs.writeFileSync(path.join(c, base + '.json'), JSON.stringify({ id, archivo: path.basename(d), titulo: limpia(nombre ? `${limpia(q.title)} · ${f.title || nombre}` : q.title), autor: limpia(q.creator || q.artist), licencia: lic, enlace_licencia: q.licenseurl, enlace: `https://archive.org/details/${it}`, descripcion: limpia(q.description).slice(0, 500), fecha: q.date, segundos: +seg.toFixed(2) }, null, 1)); n++;
  console.log(id, base, seg.toFixed(0) + 's', lic, '·', limpia(q.creator), '·', limpia(q.title).slice(0, 70));
}
const cola = fs.readFileSync(SEL, 'utf8').split('\n').filter(l => l.trim()).flatMap(l => { const [id, ...r] = l.trim().split(/\s+/); return r.map(x => [id, x]); }).filter(([id, x]) => !fs.existsSync(path.join(SALE, id, (/^\d+_\d+$/.test(x) ? 'aporee_' + x : x) + '.json')));
await Promise.all(Array.from({ length: 5 }, async () => { while (cola.length) { const [id, e] = cola.shift(); try { await uno(id, e); } catch (x) { fallas.push([id, e, String(x.message).slice(-110)]); } } }));
console.log(n, 'archivos', Math.round((Date.now() - T0) / 1000) + 's'); for (const f of fallas) console.log('FALLA', f.join(' · '));
