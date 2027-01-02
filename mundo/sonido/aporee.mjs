// Busca en archive.org (coleccion radio aporee: grabaciones de campo con licencia puesta por quien grabo).  node aporee.mjs <salida.tsv> "<palabras>" ...
import fs from 'node:fs'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util'; const ex = promisify(execFile);
const [SALE, ...Q] = process.argv.slice(2), cola = Q.map((q, i) => [i, q]), R = [];
await Promise.all(Array.from({ length: 4 }, async () => { while (cola.length) { const [i, q] = cola.shift(); try {
  const u = 'https://archive.org/advancedsearch.php?' + new URLSearchParams({ q: `collection:radio-aporee-maps AND licenseurl:(*licenses\\/by\\/* OR *licenses\\/by-sa\\/* OR *publicdomain*) AND (title:(${q}) OR description:(${q}))`, rows: "18", output: 'json' }) + '&fl[]=identifier&fl[]=title&fl[]=licenseurl&fl[]=description';
  const r = JSON.parse((await ex('curl', ['-s', '-m', '45', '-A', 'sonidos-de-juego/1.0', '-g', u], { maxBuffer: 2e7 })).stdout).response;
  R[i] = `== ${q} (${r.numFound})\n` + r.docs.map(x => `${x.identifier}\t${x.title}\t${String(x.licenseurl).replace(/.*org\/+/, '')}\t${String(x.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 110)}`).join('\n'); } catch (e) { R[i] = '== ' + q + ' FALLA ' + e.message.slice(0, 100); } } }));
fs.writeFileSync(SALE, R.join('\n')); console.log(R.join('\n'));
