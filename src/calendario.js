// Que dia es. Todo el juego cuenta los dias igual: un numero entero, y el 0 es el dia que llega el forastero, una semana antes que los ingleses.
// Para mover la llegada alcanza con cambiar LLEGADA: los textos tienen fecha escrita (recursos/dichos/*.txt) y se vuelven a hornear con node mundo/vida/dichos_hornear.mjs
export const LLEGADA = 18; // de junio de 1806. Cayo miercoles
const SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], MESES = [['junio', 30], ['julio', 31], ['agosto', 31], ['septiembre', 30], ['octubre', 31], ['noviembre', 30], ['diciembre', 31]], MES = { jun: 0, jul: 30, ago: 61, sep: 92 };
// el numero de un dia escrito asi: '25jun', '12ago'
export const dia = t => { const [, n, m] = /^(\d+)(jun|jul|ago|sep)$/.exec(t) || []; if (!m) throw new Error(`no entiendo la fecha "${t}"`); return MES[m] + +n - LLEGADA; };
export const fecha = d => { let n = LLEGADA + d, m = 0; const s = SEMANA[(n + 6) % 7]; while (n > MESES[m][1] && m < MESES.length - 1) n -= MESES[m++][1]; return `${s} ${n} de ${MESES[m][0]}`; };
export const DESEMBARCO = dia('25jun'), OCUPADA = dia('27jun'), BANDERA = dia('28jun'), RECONQUISTA = dia('12ago'); // dias
export const ANTES = 0, TOMADA = 1, LIBRE = 2; // como esta la ciudad. Entran el 27 a la tarde (momento 2) y se rinden el 12 de agosto, tambien a la tarde
export const ciudad = (d, k = 0) => { const t = d * 4 + k; return t < OCUPADA * 4 + 2 ? ANTES : t < RECONQUISTA * 4 + 2 ? TOMADA : LIBRE; };
// los textos de personas.js y tenderos.js pueden traer hasta tres versiones separadas por ¦: antes de los ingleses ¦ con ellos ¦ despues. Si falta la ultima vale la primera
export const version = (t, c) => { if (!t || t.indexOf('¦') < 0) return t; const v = t.split('¦'); return v[c] ?? v[0]; };
