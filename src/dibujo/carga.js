// Por donde va la carga. Nada se ve hasta que este todo listo: la pagina lo tapa y va contando que se hace (src/pagina/carga.js).
// visor.js lo importa primero, asi cuenta todo lo que baja este hilo, lo pida quien lo pida.
const BAJADA = 96.1e6; // bytes que se bajan antes de empezar. pruebas/carga.mjs avisa si quedo viejo
const dice = (k, d) => postMessage({ t: 'carga', k, ...d }), pide = self.fetch, CUENTAN = new Map(), YA = new Set(); let bajado = 0;
self.fetch = async (...q) => { const r = await pide(...q), u = r.url, otra = YA.has(u); YA.add(u); /* lo que piden dos se baja una vez */ if (!r.ok) throw new Error(`no se pudo bajar ${u.split('/').pop()} (HTTP ${r.status})`); return r.body && !otra ? new Response(r.body.pipeThrough(new TransformStream({ transform(p, c) { bajado += p.length; c.enqueue(p); } })), r) : r; };
const avisa = () => { dice('baja', { n: bajado, de: Math.max(bajado, BAJADA) }); for (const [k, f] of CUENTAN) { const [n, de] = f(); if (de) dice(k, { n, de }); } }, reloj = setInterval(avisa, 150);

// Hace una parte de la carga y avisa cuando empieza y cuando termina. cuenta: devuelve [cuanto va, de cuanto]. que: como se llama, si el juego puede empezar sin eso
export async function parte(k, hace, { cuenta, que } = {}) {
  dice(k, {}); if (cuenta) CUENTAN.set(k, cuenta);
  try { return await hace(); } catch (e) { if (!que) throw e; console.error(e); postMessage({ t: 'falla', txt: `No se pudo cargar ${que}: ${e?.message || e}` }); return null; } finally { if (cuenta) avisa(); CUENTAN.delete(k); dice(k, { ya: true }); }
}
export function termina() { clearInterval(reloj); self.fetch = pide; dice('baja', { n: bajado, de: bajado, ya: true }); }
export const bajados = () => [bajado, BAJADA];
