// Los adornos de la interfaz, dibujados a partir de impresos de Buenos Aires (docs/referencias/interfaz.md). Escribe recursos/interfaz/*.svg.
//   node prototipos/taller/adornos.mjs
// Son de un solo color: se usan de mascara (mask-image) y toman el color de la tinta. El temblor del borde es el del plomo gastado.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const SALE = fileURLToPath(new URL('../../recursos/interfaz/', import.meta.url)); fs.mkdirSync(SALE, { recursive: true });
const n = v => +v.toFixed(2), TAU = Math.PI * 2;
function graba(nombre, w, h, dentro, { tiembla = 1.5, grano = .09, pie = '' } = {}) {
  const f = tiembla ? `<filter id="t" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="${grano}" numOctaves="2" seed="${nombre.length * 7}"/><feDisplacementMap in="SourceGraphic" scale="${tiembla}" xChannelSelector="R" yChannelSelector="G"/></filter>` : '';
  fs.writeFileSync(SALE + nombre + '.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${pie}><defs>${f}</defs><g fill="#000" stroke="none"${tiembla ? ' filter="url(#t)"' : ''}>${dentro}</g></svg>\n`);
}
const gira = (a, x, y, d) => `<g transform="rotate(${a} ${x} ${y})">${d}</g>`, raya = (d, g = 2, mas = '') => `<path d="${d}" fill="none" stroke="#000" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" ${mas}/>`;
const doble = (nombre, w, h, d, o) => { graba(nombre + '-h', w, h, d, o); graba(nombre + '-v', h, w, `<g transform="rotate(90) translate(0 ${-h})">${d}</g>`, o); }; // acostado y parado

// ---------- las tres guardas de la Arithmetica Practica (1792). La de afuera es tambien la del Telegrafo Mercantil (1801) ----------
doble('rombo', 60, 42, `<path fill-rule="evenodd" d="M7 21C14 15 19 6.5 30 6.5S46 15 53 21C46 27 41 36 30 36S14 27 7 21ZM14 20.5C20 24 23 29.5 31 29.5S42 25 47 20.5C41 17 38 11.5 30 11.5S20 16 14 20.5Z"/>${raya('M19 21.5C25 25 35 25 41 20.5', 2.2)}<circle cx="30" cy="4.6" r="3.9"/><circle cx="30" cy="38" r="3.3"/><circle cx="3.2" cy="21" r="2.5"/><circle cx="56.8" cy="21" r="2.5"/>`);
doble('broche', 104, 42, raya('M25 6H80L95 21 80 36H25L10 21Z', 3.2) + raya('M31 14H73L82 21 73 28H31L22 21Z', 2) + raya('M38 21H66', 2) + raya('M1 5 15 16M1 37 15 26M103 5 90 16M103 37 90 26', 2.8));
const gota = '<path d="M20.9 20 23.9 8.6A4 4 0 1 0 16.1 8.6L19.1 20Z"/>'; graba('cruceta', 40, 40, [0, 90, 180, 270].map(a => gira(a, 20, 20, gota)).join('') + raya('M24 24 30 30M16 24 10 30M24 16 30 10M16 16 10 10', 2.5));
const hojita = 'M0 0C4-9 14-12 23-8 19 1 9 5 0 0Z'; graba('hoja', 48, 48, [[4, 4, 45, 1.25], [7, 10, 92, .95], [10, 7, -2, .95], [21, 21, 45, .9]].map(([x, y, a, s]) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s}) translate(0 3)" d="${hojita}"/>`).join('') + raya('M3 3 30 30', 2.4));
graba('llave', 160, 16, raya('M3 3C8 12 20 12 34 11 56 9 70 7 80 13 90 7 104 9 126 11 140 12 152 12 157 3', 2)); // la llave acostada de abajo del "Núm. 14."
graba('filete', 400, 10, '<rect x="0" y="1" width="400" height="4.6"/><rect x="2" y="8" width="396" height="1.3"/>', { tiembla: 1.1, grano: .05, pie: ' preserveAspectRatio="none"' });

// ---------- la manecilla ----------
graba('manecilla', 132, 64, `<path fill-rule="evenodd" d="M8 12C13 8 24 8 35 11L36 53C24 56 13 55 7 51 12 47 12 43 7 40 12 36 12 32 7 29 12 25 12 21 7 18ZM12 14.5C16 18 15.5 21.5 12.5 25 17 28.500 16.500 33 12.500 36 17 39 17 43.500 13.500 48.500 19 50.500 26 50.300 31.500 49.300L31 14.800C24 13 17 12.800 12 14.500Z"/>${raya('M21 19V45M26 18V46', 1.7)}`
  + raya('M36 15C44 14 50 7 59 6.5 68 6 76 9.500 80 13.500 83 17 79 20 74 18.500 69 17 65 17 61 18.500', 3.1) // el pulgar
  + raya('M74 18.500C88 17.500 104 17.500 119 18.500 126 19 126.500 27.500 119 28.500 106 30 92 30 80 29.500', 3.1) // el indice
  + raya('M80 29.500C88 30.500 88.500 38 80.500 38.800 87 40.500 86 47.500 78.500 47.800 83.500 50 81.500 56 74 56 60 57.500 48 55 36 49', 3.1) + raya('M80 29.500C74 29.500 69 28.500 66 26.500M80.500 38.800C74 39 69.500 38 66 36M78.500 47.800C73 48 69 47 66 45.500', 2.4)
  + raya('M114 21.500C117 22 118.500 23 118.500 25M44 42C49 46 55 48.500 62 49.500M45 47C49 49.500 53 51 58 52', 1.6), { tiembla: 1.3 });

// ---------- sol y luna, como las tallas de Pedro Carmona para el Almanak de 1781 ----------
const C = 100, arco = (r, a, b, cx = C, cy = C) => `M${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}A${r} ${r} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${b > a ? 1 : 0} ${n(cx + r * Math.cos(b))} ${n(cy + r * Math.sin(b))}`;
function rayos(cy, r0, r1, cuantos, hasta = 1e9) { // uno recto y uno ondulado, como llamas
  let d = ''; for (let i = 0; i < cuantos; i++) { const a = i / cuantos * 360, w = r0 * Math.PI / cuantos * .86; d += `<g transform="translate(${C} ${cy}) rotate(${n(a)})">` + (i % 2 ? `<path d="M${n(-w)} ${-r0}C${n(-w * 1.1)} ${-r0 - 11} ${n(w * .5)} ${-r0 - 13} ${n(-w * .15)} ${-r1 + 5}C${n(w * 1.5)} ${-r0 - 15} ${n(w * .35)} ${-r0 - 9} ${n(w)} ${-r0}Z"/>` : `<path fill-rule="evenodd" d="M${n(-w)} ${-r0}L0 ${-r1}L${n(w)} ${-r0}ZM${n(w * .1)} ${-r0 - 3}L${n(w * .62)} ${-r0 - 3}L${n(w * .1)} ${-r1 + 14}Z"/>`) + '</g>'; } return d;
}
const cara = (cy, s = 1) => `<g transform="translate(${C} ${cy}) scale(${s})">` + raya('M-27-13C-22-21-11-21-6-14M6-14C11-21 22-21 27-13', 3) + raya('M-24-5C-19-11-11-11-7-5-12-1-19-1-24-5ZM7-5C11-11 19-11 24-5 19-1 12-1 7-5Z', 2) + '<circle cx="-15" cy="-5.500" r="2.900"/><circle cx="15" cy="-5.500" r="2.900"/>' + raya('M-5-13C-3-5-4 2-8 8-6 12-2 11 0 12 3 11 6 11 7 8', 2.3) + raya('M-12 21C-6 18-3 19 0 20 3 19 6 18 12 21M-10 21.500C-4 26 4 26 10 21.500', 2.3) + raya('M-5 30C-2 32 2 32 5 30', 1.8)
  + raya('M25 6 33 3M23 11 33 8M20 16 31 13M17 21 28 18M13 27 23 24M-26 6-31 5M-24 11-30 10M-21 16-27 15', 1.6) + '</g>';
graba('sol-manana', 200, 200, rayos(100, 50, 92, 24) + raya(arco(47, 0, TAU - .001), 3.4) + raya(arco(42.500, -.7, 1.5), 1.8) + cara(100));
const recorte = (y, d) => `<clipPath id="r"><rect x="0" y="0" width="200" height="${y}"/></clipPath><g clip-path="url(#r)">${d}</g>`, sol = y => rayos(y, 50, 92, 24) + raya(arco(47, 0, TAU - .001, C, y), 3.4) + cara(y - 6, .94);
// sale por el rio
let olas = ''; for (let f = 0; f < 6; f++) { const y = 138 + f * 10, m = 8 + f * 7; let d = `M${m} ${y}`; for (let x = m; x < 200 - m - 8; x += 18) d += `q4.500-5 9 0t9 0`; olas += raya(d, 2.9 - f * .22, `stroke-dasharray="${[200, 62, 40, 84, 30, 46][f]} ${[0.001, 9, 12, 10, 16, 14][f]}"`); }
graba('sol-amanecer', 200, 200, recorte(131, sol(118)) + olas);
// se pone en la pampa: el horizonte, pasto y un ombu
let pasto = raya('M4 133H196', 3.2); for (let i = 0; i < 26; i++) { const x = 12 + (i * 47 % 178), y = 143 + (i * 29 % 42), s = 3 + (y - 140) * .09; if (Math.abs(x - 100) < 92 - (y - 140) * .9) pasto += raya(`M${x - s} ${y}l${n(-s * .5)} ${n(-s * 1.300)}M${x} ${y}v${n(-s * 1.900)}M${x + s} ${y}l${n(s * .5)} ${n(-s * 1.300)}`, 1.9); }
const OMBU = `<path d="M139 134C147 130 151 126 152 117L146 112C134 114 126 108 131 101 126 95 134 89 141 91 145 83 157 82 162 87 171 82 184 87 184 95 193 98 192 107 184 109 180 115 171 114 166 112L163 118C164 126 168 130 177 134Z"/><g stroke="#fff" fill="none" stroke-width="2" stroke-linecap="round" style="mix-blend-mode:normal"></g>`;
graba('sol-atardecer', 200, 200, recorte(131, sol(122)) + pasto + OMBU);
// la luna de perfil, con la parte oscura rayada
const perfil = 'M108 42C97 50 92 62 92 74 91 82 84 90 78 98 77 102 82 103 86 104 82 107 80 110 84 112 81 115 81 118 86 120 84 126 86 132 93 135 99 141 104 149 110 158'; let sombra = ''; for (let i = 0; i < 27; i++) { const y = 42 + i * 4.400; sombra += `M30 ${n(y + 6)}C60 ${n(y - 1)} 90 ${n(y - 2)} 120 ${n(y - 5)}`; }
graba('luna', 200, 200, rayos(100, 66, 92, 28) + `<clipPath id="c"><path d="${perfil}A59 59 0 0 1 108 42Z"/></clipPath><g clip-path="url(#c)">${raya(sombra, 3.1)}</g>` + raya(arco(62, 0, TAU - .001), 3.600) + raya(perfil, 3) + raya(arco(56, -1.2, 1.25), 1.9) + raya(arco(51.500, -.85, .95), 1.5) + raya('M97 72C103 66 112 66 118 71M99 82C104 77 112 78 116 83 111 87 104 87 99 82Z', 2.3) + '<circle cx="106.500" cy="82" r="3"/>' + raya('M88 112C94 113 98 112 101 109M90 128C94 130 98 130 101 128M121 92 132 88M121 98 134 93M120 104 133 99M118 110 131 105M115 116 127 111M111 122 122 117', 1.700));

// ---------- la estrella de ocho puntas del plano de Giannini (1805) ----------
const punta = (a, l, w) => gira(a, 50, 50, `<path fill-rule="evenodd" d="M50 ${50 - l}L${50 + w} ${50 - w}L50 50L${50 - w} ${50 - w}ZM${51.200} ${50 - l + 9}L${50 + w - 2} ${50 - w - .5}L51.200 47Z"/>`); graba('estrella', 100, 100, [45, 135, 225, 315].map(a => punta(a, 34, 8)).join('') + [0, 90, 180, 270].map(a => punta(a, 47, 9)).join(''), { tiembla: .8 });
// ---------- los mismos, a dos tintas, para encima del juego: la claridad abajo y la tinta arriba ----------
const LUZ = '#f6ecd6', TINTA = '#1a110a'; function dosTintas(nombre, luz) { const t = fs.readFileSync(SALE + nombre + '.svg', 'utf8'), g = t.match(/<g fill="#000"[^>]*>([\s\S]*)<\/g><\/svg>/)[1], f = t.match(/<defs>([\s\S]*?)<\/defs>/)[1];
  const quita = g.replace(/<g transform="translate\(100 \d+\) rotate[\s\S]*?<\/g>/g, ''), R = [...g.matchAll(/<g transform="translate\(100 \d+\) rotate[\s\S]*?<\/g>/g)].map(m => m[0]).join(''), tapa = /clip-path="url\(#r\)"/.test(g);
  fs.writeFileSync(SALE + nombre + '-2.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><defs>${f}<clipPath id="k"><rect width="200" height="${tapa ? 131 : 200}"/></clipPath></defs><g filter="url(#t)"><g clip-path="url(#k)"><g fill="${LUZ}" stroke="${TINTA}" stroke-width="2.4" paint-order="stroke">${R}</g></g>${luz}<g fill="${TINTA}">${quita.replaceAll('#000', TINTA)}</g></g></svg>\n`); }
const suelo = `<path fill="${LUZ}" d="M4 131H196C186 160 158 186 122 196H78C42 186 14 160 4 131Z"/>`, disco = (y, r, h = 200) => `<clipPath id="q"><rect width="200" height="${h}"/></clipPath><circle clip-path="url(#q)" cx="100" cy="${y}" r="${r}" fill="${LUZ}"/>`;
dosTintas('sol-manana', disco(100, 48)); dosTintas('luna', disco(100, 63)); dosTintas('sol-amanecer', disco(118, 48, 131) + suelo); dosTintas('sol-atardecer', disco(122, 48, 131) + suelo);
{ const t = fs.readFileSync(SALE + 'manecilla.svg', 'utf8'), piel = 'M8 12C13 8 24 8 35 11L36 15C44 14 50 7 59 6.5 68 6 76 9.5 80 13.5L82 18C95 17.5 104 17.5 119 18.5 126 19 126.5 27.5 119 28.5L86 30C88.5 34 87 38 84 39 87 42 85 47 80 48 82 53 79 56 74 56 60 57.5 48 55 36 50 24 56 13 55 7 51 12 47 12 43 7 40 12 36 12 32 7 29 12 25 12 21 7 18Z'; fs.writeFileSync(SALE + 'manecilla-2.svg', t.replace('<g fill="#000"', `<path d="${piel}" fill="${LUZ}" stroke="${LUZ}" stroke-width="5" stroke-linejoin="round"/><g fill="#000"`).replaceAll('#000', TINTA)); }
console.log(fs.readdirSync(SALE).join(' '));
