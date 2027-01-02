// La pantalla de carga: que el juego no empiece hasta que este todo, que cuente lo que hace, y que ande parejo desde el primer cuadro. Primera visita y segunda.
//   node pruebas/carga.mjs [ajustes guardados en JSON]     SALE=carpeta guarda una foto cada dos segundos
import path from 'node:path'; import { abre, espera } from './placa.mjs';
const guardado = JSON.parse(process.argv[2] || '{}'), HITOS = new Map(); let visita = 1, ulF = -9, atras = 0, ulB = 0, mal = 0; const FOTOS = new Set(); const fallo = t => { mal = 1; console.log('MAL:', t); };
const mientras = async ({ pg, foto, seg }) => {
  const r = JSON.parse(await pg(`(() => { const c = document.getElementById('carga'); if (!c || c.classList.contains('chau')) return 'null'; return JSON.stringify({ L: self.__pasos?.() || [], b: +c.querySelector('.linea')?.ariaValueNow || 0, f: [...c.querySelectorAll('.postal.va')].filter(e => e.naturalWidth).map(e => e.src.split('/').pop()), ct: document.getElementById('ct').textContent }); })()`).catch(() => 'null')); if (!r) return;
  for (const [t, c] of r.L) { const h = HITOS.get(t) || HITOS.set(t, []).get(t); if (c && h[0] === undefined) h[0] = seg; if (c === 'ya' && h[1] === undefined) h[1] = seg; } if (r.b < ulB) atras++; ulB = r.b; if (r.ct) fallo('la pantalla dice: ' + r.ct); for (const f of r.f) FOTOS.add(f);
  if (process.env.SALE && visita === 1 && seg - ulF > 2) { ulF = seg; await foto(path.join(process.env.SALE, `carga-${seg.toFixed(0).padStart(2, '0')}.jpg`)); }
};
const J = await abre({ guardado, mientras, cambia: (u, t) => { const a = "entero = true; ritmo(8); dice('lista');"; if (u === '/src/pagina/carga.js') { const b = 'let lleno = 0;'; if (!t.includes(b)) throw new Error('cambió carga.js: ' + b); return t.replace(b, b + " self.__pasos = () => [...P.values()].map(p => [p.t, p.anda ? 'anda' : p.parte === 1 ? 'ya' : '', p.dice]);"); } if (u !== '/src/dibujo/visor.js') return t; if (!t.includes(a)) throw new Error('cambió visor.js: ' + a); return t.replace(a, a + ' { const L = self.__cu = []; let q = performance.now(); const f = () => { const t = performance.now(); L.push(t - q); q = t; if (L.length < 300) requestAnimationFrame(f); }; requestAnimationFrame(f); }'); } });
try {
  for (let seg = J.segundos; visita < 3; visita++) {
    if (visita === 2) { HITOS.clear(); FOTOS.clear(); ulB = 0; seg = await J.carga(); }
    console.log(`\n${visita === 1 ? 'Primera' : 'Segunda'} visita: empieza a los ${seg.toFixed(1)} s`); for (const [t, [a, b]] of HITOS) console.log('  ' + t.padEnd(48), a === undefined ? 'nunca empezó' : `${a.toFixed(1).padStart(5)} a ${b === undefined ? '  fin' : b.toFixed(1).padStart(5)}`);
    for (let i = 0; i < 40 && await J.dib('__cu.length') < 300; i++) await espera(300); const L = JSON.parse(await J.dib('JSON.stringify(__cu)')), largos = L.filter(d => d > 40), [n, de] = JSON.parse(await J.dib('JSON.stringify(__plaza.bajados())'));
    console.log(`  Los primeros ${L.length} cuadros: el peor ${Math.max(...L).toFixed(0)} ms, de más de 40: ${largos.length}. Bajó ${(n / 1e6).toFixed(1)} MB. Fotos: ${[...FOTOS].join(' ')}`); if (!FOTOS.size) fallo('no se vio ninguna foto'); if (largos.length > 2) fallo(`${largos.length} cuadros largos al empezar: ${largos.map(d => d.toFixed(0)).join(' ')}`);
    if (Math.abs(n / de - 1) > .06) fallo(`se bajan ${(n / 1e6).toFixed(1)} MB y carga.js dice ${de / 1e6}`); if (atras) fallo('la barra fue para atrás'); if (await J.pg("!!document.getElementById('carga')")) fallo('la pantalla de carga sigue puesta');
  }
  if (J.errores.length) fallo([...new Set(J.errores)].slice(0, 4).join('\n'));
} catch (e) { fallo(e.message + ' ' + J.errores.slice(0, 3)); } if (!mal) console.log('\nBien.'); await J.cierra(); process.exit(mal);
