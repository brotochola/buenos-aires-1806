// Busca en las paredes donde va cada cartel de la ciudad y lo guarda en mundo/carteles/ciudad.json.   npm run carteles   (cada vez que cambia el mapa o plaza.glb)
// Tira rayos contra los mismos triangulos que se ven: plaza.glb y las casas que arma mundo/ciudad/casas.js. Un cartel va donde la pared es lisa en todo su ancho.
import fs from 'fs'; import path from 'path'; import { suelo } from '../../src/terreno.js'; import { R, mapa, apoya } from './paredes.mjs';
import { ESTE_OESTE, NORTE_SUR, LUGARES, TAM } from './nombres.js';
const r3 = v => Math.round(v * 1000) / 1000, SALE = { calles: [], lugares: [], sin: [] };

// ---------- calles: en cada cruce, dos esquinas enfrentadas en diagonal, con el nombre de las dos calles ----------
const [W, H] = TAM.calle, hay = (x, z) => mapa.calles.some(({ p }) => p.some((a, i) => { if (!i) return false; const b = p[i - 1], ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(a[0] + ex * t - x, a[1] + ez * t - z) < 6; })) || mapa.caminos.some(({ p }) => p.some((a, i) => i && Math.abs(a[0] - x) < 8 && Math.min(a[1], p[i - 1][1]) < z && Math.max(a[1], p[i - 1][1]) > z)) || (Math.abs(x) < 215 && z > -160 && z < 116);
for (const X of Object.keys(ESTE_OESTE).map(Number)) for (const Z of Object.keys(NORTE_SUR).map(Number)) {
  const E = {}; for (const sx of [1, -1]) for (const sz of [1, -1]) { const L = [];
    for (const [eje, n] of [['x', String(X)], ['z', String(Z)]]) { const x_ = eje === 'x', a = x_ ? hay(X, Z + sz * 40) : hay(X + sx * 40, Z); if (!a) continue; let q = null;
      for (let d = 4.6; d < 11 && !q; d += .1) { const x = x_ ? X : X + sx * d, z = x_ ? Z + sz * d : Z, y0 = suelo(x_ ? X + sx * 4 : x, x_ ? z : Z + sz * 4); for (const y of [3.5, 3.35, 3.7, 3.25, 1.95]) if (q = apoya(x, y0 + y, z, x_ ? sx : 0, x_ ? 0 : sz, W, H, 9)) break; } if (q) L.push([...q, eje, n]); }
    E[sx + ',' + sz] = L; }
  const D = [['1,1', '-1,-1'], ['1,-1', '-1,1']].map(p => p.flatMap(k => E[k])).sort((a, b) => b.length - a.length)[0]; if (D.length) SALE.calles.push(...D.map(q => [...q.slice(0, 5).map(r3), ...q.slice(5)])); else SALE.sin.push(['cruce', X, Z]);
}
// ---------- lugares: al lado de la puerta ----------
const HACIA = { O: [0, -1], E: [0, 1], N: [1, 0], S: [-1, 0] };
LUGARES.forEach((l, i) => { if (l.poste) { const [ox, oz] = HACIA[l.hacia]; return SALE.lugares.push([l.poste[0], r3(suelo(...l.poste) + 1.95), l.poste[1], ox, oz, i]); }
  const m = l.en ? { p: l.en, m: [0, 0] } : mapa.lugares.find(q => q.id === l.id); if (!m) return SALE.sin.push([l.id, 'no esta en el mapa']); const w = l.cuelga ? .3 : TAM.lugar[0], h = l.cuelga ? .5 : TAM.lugar[1]; let q = null;
  const lados = l.hacia ? [l.hacia] : (m.m[0] > m.m[1] ? ['N', 'S'] : ['O', 'E']); let mejor = null;
  for (const f of lados) { const [ox, oz] = HACIA[f], fx = m.p[0] + ox * m.m[0] / 2, fz = m.p[1] + oz * m.m[1] / 2, ancho = (ox ? m.m[1] : m.m[0]) / 2; q = null;
    for (let d = 1.5; d < ancho + 6 && !q; d += .1) for (const s of [1, -1]) { const x = fx + ox * 8 + Math.abs(oz) * d * s, z = fz + oz * 8 + Math.abs(ox) * d * s; for (const y of l.cuelga ? [3.3, 3.55, 3.8, 3.1] : [2.5, 2.7, 2.35, 2.9, 3.2]) if (q = apoya(x, suelo(fx + ox * 2, fz + oz * 2) + y, z, -ox, -oz, w, h, 15)) break; if (q) { q.push(d); break; } }
    if (q && (!mejor || Math.abs((q[0] - fx) * ox + (q[2] - fz) * oz) < Math.abs((mejor[0] - fx) * ox + (mejor[2] - fz) * oz))) mejor = q; }
  if (mejor) { SALE.lugares.push([...mejor.slice(0, 5).map(r3), i]); console.log(l.id.padEnd(18), mejor.map(v => v.toFixed(2)).join(' ')); } else SALE.sin.push([l.id, 'sin pared lisa']); });
const TODOS = [...SALE.calles, ...SALE.lugares]; for (const a of SALE.lugares) for (const b of TODOS) if (a !== b && Math.hypot(a[0] - b[0], a[2] - b[2]) < 1.5 && Math.abs(a[1] - b[1]) < .7) console.log('OJO, encimados:', LUGARES[a[5]].id, b.join(' '));
console.log(SALE.calles.length, 'de calles,', SALE.lugares.length, 'de lugares. Sin lugar:', JSON.stringify(SALE.sin)); fs.writeFileSync(path.join(R, 'mundo/carteles/ciudad.json'), JSON.stringify({ calles: SALE.calles, lugares: SALE.lugares }).replace(/\],\[/g, '],\n['));
