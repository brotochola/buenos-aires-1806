// Los papeles de las paredes (mundo/papeles/), sin navegador: que esten todos, cada uno en sus dias, que dos no se pisen nunca y que ninguno quede metido en la pared.   node pruebas/papeles.mjs
import fs from 'node:fs'; import { PAPELES, RESTOS } from '../mundo/papeles/textos.js';
const lee = f => JSON.parse(fs.readFileSync(new URL('../mundo/papeles/' + f, import.meta.url))), { filas, dicho } = lee('sitios.json'), { dib } = lee('lamina.json'); let mal = 0; const dice = (si, t) => { if (!si) mal++; console.log((si ? 'bien  ' : 'MAL   ') + t); };
const de = Object.fromEntries(PAPELES.map(p => [p.id, p]));
dice(PAPELES.every(p => filas.some(f => f[0] === p.id)), `los ${PAPELES.length} papeles tienen alguna pared`);
dice(PAPELES.every(p => p.dato && p.fuente && p.t.length && p.hoy), 'cada uno dice qué es dato, de dónde sale y qué decía');
dice(PAPELES.every(p => fs.existsSync(new URL(`../mundo/papeles/leer/${p.id}.webp`, import.meta.url))), 'cada uno tiene su hoja grande para leer');
dice(filas.every(f => dib[f[0]] && dicho[f[1]]), 'todos tienen dibujo y lugar');
dice(filas.every(f => { const p = de[f[0]] || RESTOS; return f[8] >= p.desde && f[9] <= p.hasta && f[8] < f[9]; }), 'ninguno está pegado antes de publicarse ni después de arrancado');
dice(filas.every(f => f[10]?.length === 9 && f[10].every(v => Math.abs(v) < 160)), 'a todos se les midió la pared de abajo');
const chueca = filas.filter(f => { const V = f[10] || [0]; return Math.max(...V) - Math.min(...V) > 25; }); dice(!chueca.length, 'ninguno cruza un escalón de la pared' + chueca.map(f => ` ${f[0]}@${f.slice(2, 5)}`).join(''));
let pisan = 0; for (let i = 0; i < filas.length; i++) for (let j = 0; j < i; j++) { const a = filas[i], b = filas[j]; if (a[8] >= b[9] || b[8] >= a[9] || a[5] !== b[5] || a[6] !== b[6] || Math.abs(a[3] - b[3]) > 1) continue; const du = Math.abs(a[5] ? a[4] - b[4] : a[2] - b[2]), dn = Math.abs(a[5] ? a[2] - b[2] : a[4] - b[4]), A = dib[a[0]], B = dib[b[0]]; if (dn < .5 && du < (A[4] + B[4]) / 2 - .03 && Math.abs(a[3] - b[3]) < (A[5] + B[5]) / 2 - .03) { pisan++; console.log('      se pisan', a.slice(0, 5).join(' '), '/', b.slice(0, 5).join(' ')); } }
dice(!pisan, 'no hay dos en el mismo lugar el mismo día'); for (const d of [0, 7, 17, 34, 50, 68, 74]) { const n = filas.filter(f => d >= f[8] && d < f[9]).length; if (!n) dice(false, `el día ${d} no hay ninguno`); }
process.exit(mal ? 1 : 0);
