// De las grabaciones crudas al banco del juego: elige, corta, empareja el volumen y pega todo en recursos/sonido/banco.bin.
//   node mundo/sonido/armar.mjs <crudos> [id ...]      crudos: la carpeta que dejo bajar.mjs. Con ids, solo cuenta que elegiria
// No agrega nada que no este en la grabacion: saca el retumbe de abajo de 40 Hz, corta, empareja el volumen y funde los bordes.
//   golpe    busca cada golpe suelto adentro de la toma y se queda con los mas limpios, de grabaciones distintas si puede
//   vuelta   busca el pedazo mas parejo y funde la punta con el principio, para que de la vuelta sin corte
// Lo que elige de mas o de menos se corrige en elegidos.json: { "gallo": { "no": ["freesound_123"], "solo": ["freesound_45"], "desde": { "freesound_45": 12.5 } } }   (desde: la vuelta empieza ahi; los golpes se buscan de ahi en adelante). Y "hasta" corta el final: las cintas viejas terminan con un pitido
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { SONIDOS } from './lista.js'; import { nivel } from './niveles.js';
const [CRUDOS, ...SOLO] = process.argv.slice(2), RAIZ = path.resolve(import.meta.dirname, '../..'), SALE = path.join(RAIZ, 'recursos/sonido'), HZ = 48000, BANCO = 32000, BORDE = 3200; // BORDE: 100 ms de mas en cada punta (en muestras del banco), porque Opus ensucia los bordes y una vuelta se notaria
const MANO = fs.existsSync(path.join(import.meta.dirname, 'elegidos.json')) ? JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'elegidos.json'), 'utf8')) : {};
const abre = (f, canales, corte) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-t', '400', '-i', f, '-af', `highpass=f=${corte}`, '-ac', canales, '-ar', HZ, '-f', 'f32le', '-'], { maxBuffer: 2e9 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))); };
const fuerza = (x, paso) => { const n = Math.floor(x.length / paso), e = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = i * paso; k < (i + 1) * paso; k++) s += x[k] * x[k]; e[i] = Math.sqrt(s / paso); } return e; }, db = v => 20 * Math.log10(v + 1e-9), medio = (L, p) => { const a = Float32Array.from(L).sort(); return a[Math.min(a.length - 1, Math.floor(a.length * p))] || 0; };
// los golpes sueltos de una toma: [desde, hasta, cuanto sobresale del fondo]
function golpes(x, seg) {
  const paso = 240, e = fuerza(x, paso), pico = Math.max(...e.length ? [medio(e, .995), medio(e, 1)] : [0]), fondo = Math.max(medio(e, .12), 1e-5), sube = Math.max(fondo * 4, pico * .16), baja = Math.max(fondo * 1.7, pico * .012), L = []; if (pico < 1e-4) return L;
  for (let i = 0; i < e.length; i++) { if (e[i] < sube) continue; let a = i; while (a > 0 && e[a - 1] > baja && i - a < 24) a--; let b = i, q = 0, m = e[i]; const tope = Math.min(e.length, a + Math.round(seg * HZ / paso)); while (b < tope && q < 24) { if (e[b] > m) m = e[b]; q = e[b] < baja ? q + 1 : 0; b++; } if (seg < 1) for (let k = i + 16; k < b; k++) if (e[k] > e[k - 6] * 3.2 && e[k] > m * .5) { b = k - 2; break; } // en los pasos, donde empieza el siguiente
    L.push([Math.max(0, a - 1) * paso, b * paso, db(m / fondo), m]); i = b; } return L;
}
const suaviza = (x, a, b) => { for (let i = 0; i < a && i < x.length; i++) x[i] *= i / a; for (let i = 0; i < b && i < x.length; i++) x[x.length - 1 - i] *= i / b; return x; };
const pareja = (x, quiere) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); const e = fuerza(x, Math.min(x.length, 2400)), r = medio(e, .9) || p, g = Math.min(quiere / r, .94 / (p || 1)); for (let i = 0; i < x.length; i++) x[i] *= g; return x; }; // a la misma fuerza, sin pasarse del tope
// el pedazo mas parejo: el que tiene menos diferencia entre lo mas fuerte y lo normal
function tramo(x, n, quiere) { if (x.length <= n) return 0; if (quiere !== undefined) return Math.min(x.length - n, Math.round(quiere * HZ)); const paso = 4800, e = fuerza(x, paso), w = Math.floor(n / paso); let mejor = 1e9, de = 0; for (let i = 0; i + w <= e.length; i += 5) { const v = e.subarray(i, i + w), m = medio(v, .5), q = db(medio(v, .98) / (m + 1e-7)) + db((m + 1e-7) / (medio(v, .05) + 1e-7)) * .6; if (q < mejor && m > 1e-4) { mejor = q; de = i * paso; } } return de; }
function vuelta(cs, n, quiere) { // cs: un canal o dos
  const largo = cs[0].length, junta = Math.min(HZ * 1.5, largo * .2) | 0; n = Math.min(n, largo - junta); n -= n % 3; /* que de justo a 32 kHz */ const mezcla = cs.length > 1 ? cs[0].map((v, i) => (v + cs[1][i]) * .5) : cs[0], de = tramo(mezcla, n + junta, quiere);
  return cs.map(x => { const y = new Float32Array(n); for (let i = 0; i < n; i++) { const a = x[de + i]; if (i < junta) { const t = i / junta; y[i] = a * Math.sin(t * Math.PI / 2) + x[de + n + i] * Math.cos(t * Math.PI / 2); } else y[i] = a; } return y; });
}
function arma(s) {
  const c = path.join(CRUDOS, s.id); if (!fs.existsSync(c)) return []; const mano = MANO[s.id] || {}, hasta = n => Math.round((mano.hasta?.[n] ?? 400) * HZ), L = fs.readdirSync(c).filter(f => f.endsWith('.json')).map(f => ({ n: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(c, f), 'utf8')) })).filter(f => !(mano.no || []).includes(f.n) && (!mano.solo || mano.solo.includes(f.n)));
  const propias = L.filter(f => !f.n.startsWith('npm_')), corte = /^(viento|rio|campana|toro|ca)/.test(s.id) ? 35 : 60, H = [];
  if (s.forma === 'golpe') {
    for (const f of L) { const x = abre(path.join(c, f.archivo), 1, corte).subarray(0, hasta(f.n)); let k = 0; for (const [a, b, sobre, m] of golpes(x, s.seg).filter(g => g[0] >= (mano.desde?.[f.n] || 0) * HZ).sort((p, q) => q[2] - p[2])) { const d = (b - a) / HZ; if (d < .03) continue; H.push({ f, a, b, x, sobre, nota: Math.min(sobre, 45) - 9 * k++ + (f.n.startsWith('npm_') ? -6 : 0) + Math.min(6, 6 * d / Math.min(s.seg, 3)) }); if (k > s.tomas) break; } }
    return H.sort((p, q) => q.nota - p.nota).slice(0, s.tomas).map(h => { const y = h.x.slice(h.a, h.b); return { f: h.f, de: h.a / HZ, sobre: h.sobre, canales: [pareja(suaviza(y, 96, Math.min(4800, y.length * .3 | 0)), .22)] }; });
  }
  const dos = s.forma === 'cama'; for (const f of propias.length ? propias : L) { const x = abre(path.join(c, f.archivo), dos ? 2 : 1, corte).slice(0, hasta(f.n) * (dos ? 2 : 1)), cs = dos ? [x.filter((_, i) => !(i & 1)), x.filter((_, i) => i & 1)] : [x]; if (cs[0].length < HZ * 1.5) continue; const y = vuelta(cs, s.seg * HZ, mano.desde?.[f.n]), e = fuerza(y[0], 4800); H.push({ f, y, parejo: db(medio(e, .98) / (medio(e, .5) + 1e-7)), largo: y[0].length / HZ }); }
  return H.sort((p, q) => (Math.min(1, q.largo / s.seg) * 20 - q.parejo) - (Math.min(1, p.largo / s.seg) * 20 - p.parejo)).slice(0, s.tomas).map(h => { const g = h.y; const r = medio(fuerza(g[0], 2400), .7) || 1e-3; let p = 0; for (const x of g) for (const v of x) p = Math.max(p, Math.abs(v)); const k = Math.min(.1 / r, .94 / p); return { f: h.f, sobre: h.parejo, canales: g.map(x => x.map(v => v * k)) }; });
}
const TMP = fs.mkdtempSync('/tmp/banco-'), pedazos = [], tomas = [], sonidos = []; let byte = 0, muestras = 0;
let corte = null; // los que dejan oir gente van al final y en otro archivo (voces.bin): el juego no los baja
for (const s of [...SONIDOS].sort((a, b) => (a.voz || 0) - (b.voz || 0))) {
  if (s.voz) corte ??= [tomas.length, byte];
  if (SOLO.length && !SOLO.includes(s.id)) continue; if (s.id.startsWith('eco_')) continue; const A = arma(s), vuelta_ = s.forma !== 'golpe', primera = tomas.length, creditos = [];
  for (const t of A) {
    const n = t.canales[0].length, b = BORDE * 1.5, w = new Float32Array((n + 2 * b) * t.canales.length); t.canales.forEach((x, c) => { for (let i = -b; i < n + b; i++) w[(i + b) * t.canales.length + c] = i >= 0 && i < n ? x[i] : vuelta_ ? x[((i % n) + n) % n] : 0; });
    const a = path.join(TMP, 'a.f32'), o = path.join(TMP, 'a.opus'); fs.writeFileSync(a, Buffer.from(w.buffer)); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', HZ, '-ac', t.canales.length, '-i', a, '-c:a', 'libopus', '-b:a', t.canales.length > 1 ? '72k' : '48k', '-map_metadata', '-1', o]); const d = fs.readFileSync(o), largo = Math.round(n * BANCO / HZ);
    tomas.push([byte, d.length, largo, t.canales.length, BORDE]); pedazos.push(d); byte += d.length; muestras += largo * t.canales.length; creditos.push({ toma: t.f.n, titulo: t.f.titulo, autor: t.f.autor, licencia: t.f.licencia, enlace: t.f.enlace, desde: +(t.de || 0).toFixed(2), seg: +(n / HZ).toFixed(2) });
  }
  const [vol, cerca, lejos, varia] = nivel(s); sonidos.push({ id: s.id, voz: s.voz || 0, primera, tomas: A.length, vuelta: vuelta_ ? 1 : 0, vol, cerca, lejos, varia, creditos }); console.log(`${A.length}/${s.tomas}`.padEnd(6), s.id.padEnd(16), A.map(t => `${t.f.n} en ${(t.de ?? 0).toFixed(1)}, ${(t.canales[0].length / HZ).toFixed(1)}s (${t.sobre.toFixed(0)} dB)`).join(', '));
}
console.log(tomas.length, 'tomas,', (byte / 1e6).toFixed(1), 'MB para bajar,', (muestras * 2 / 1e6).toFixed(1), 'MB en memoria,', sonidos.filter(s => s.tomas).length, 'de', sonidos.length, 'sonidos'); fs.rmSync(TMP, { recursive: true });
if (!SOLO.length) { fs.mkdirSync(SALE, { recursive: true }); const [n, b] = corte || [tomas.length, byte], todo = Buffer.concat(pedazos); fs.writeFileSync(path.join(SALE, 'banco.bin'), todo.subarray(0, b)); fs.writeFileSync(path.join(SALE, 'voces.bin'), todo.subarray(b)); fs.writeFileSync(path.join(SALE, 'banco.json'), JSON.stringify({ hz: BANCO, sinVoces: n, tomas, sonidos })); }
