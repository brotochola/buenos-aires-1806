// Recorre todos los arroyos y zanjones, metro a metro: que siempre haya por donde salir, y que la barranca no sea mas ancha que lo que esperan los puentes y los vados. Tarda un segundo y no abre el navegador.
//   node pruebas/orillas.mjs         PERFIL=zanjon,metro dibuja el corte de un lugar
import { ARROYOS, cauce, hondura, AGUA } from '../mundo/oeste/relieve.js';
const SUBE = Math.tan(.92), CADA = 1; let mal = 0; // .92 radianes: lo mas empinado que sube el que camina (fisica.js)
const en = (a, s) => { for (let i = 0; i + 3 < a.p.length; i += 2) { const dx = a.p[i + 2] - a.p[i], dz = a.p[i + 3] - a.p[i + 1], l = Math.hypot(dx, dz); if (s <= l) return [a.p[i] + dx * s / l, a.p[i + 1] + dz * s / l, -dz / l, dx / l]; s -= l; } return null; };
for (const a of ARROYOS) {
  const w = a.a / 2, h = hondura(a), ancho = w * (a.z ? 1.5 : 1.75) * 1.2 + .4; let n = 0, corte = 0, playa = 0, sin = 0, peor = 0, donde = 0, pasa = 0; const P = [];
  for (let s = 2; en(a, s); s += CADA) {
    const [x, z, nx, nz] = en(a, s); n++; let sale = false; for (const e of [-1, 1]) { let m = 0, y = -cauce(x, z), D = .3; for (let d = D; d < ancho + 3; d += D) { const v = -cauce(x + nx * e * d, z + nz * e * d); m = Math.max(m, (v - y) / D); y = v; } if (m <= SUBE) sale = true; if (m > 2.2) corte++; if (m < 1) playa++; if (cauce(x + nx * e * ancho, z + nz * e * ancho) > h * .1) pasa++; P.push(m); }
    if (sale) sin = 0; else { sin += CADA; if (sin > peor) { peor = sin; donde = s; } }
  }
  const ok = peor <= 25; if (!ok) mal++; console.log(`${ok ? 'bien' : 'MAL '} ${a.id.padEnd(21)} ${String(n).padStart(5)} m | orillas a pique ${(corte / n * 50).toFixed(0).padStart(3)} %, tendidas ${(playa / n * 50).toFixed(0).padStart(3)} % | tramo mas largo sin salida ${peor} m${peor ? ' (metro ' + donde + ')' : ''} | mas ancha de lo que era: ${(pasa / n * 50).toFixed(1)} %`);
}
if (process.env.PERFIL) { const [id, m] = process.env.PERFIL.split(','), a = ARROYOS.find(a => a.id === id), [x, z, nx, nz] = en(a, +m), h = hondura(a), W = a.a * 1.1; for (let y = 0; y > -h - .2; y -= .2) { let r = ''; for (let d = -W; d <= W; d += W / 50) { const v = -cauce(x + nx * d, z + nz * d); r += v >= y - .1 ? '#' : y < -h + AGUA(a) ? '~' : ' '; } console.log(r); } }
process.exit(mal ? 1 : 0);
