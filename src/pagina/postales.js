// Las fotos de la pantalla de carga: que muestra cada una. Las saca pruebas/postales.mjs con el juego de verdad y las achica prototipos/taller/postales.mjs.
// Cada visita sigue donde quedo la anterior, asi el que vuelve ve otras. Se baja solo la que se va a ver y la siguiente
export const POSTALES = [
  { id: 'cabildo', pie: 'El Cabildo, iluminado para una fiesta' },
  { id: 'laguna', pie: 'Una laguna en el campo, al atardecer' },
  { id: 'arco', pie: 'Bajo el arco de la Recova, a la tarde' },
  { id: 'gallinas', pie: 'Gallinas en la plaza, a la mañana' },
  { id: 'rio', pie: 'El río y los barcos, al amanecer' },
  { id: 'payador', pie: 'El payador, en la pulpería' },
  { id: 'galeria', pie: 'La galería del Cabildo, al amanecer' },
  { id: 'huerta', pie: 'Un rancho con su huerta, al atardecer' },
  { id: 'pulperia', pie: 'La pulpería de la plaza, de noche' },
  { id: 'bandera', pie: 'La bandera del Fuerte y la ciudad, al amanecer' },
  { id: 'fogon', pie: 'Un fogón entre las carretas, en Miserere' },
  { id: 'mercado', pie: 'La Recova y el mercado, a la mañana' },
  { id: 'sala', pie: 'La Sala Capitular, a la luz de las velas' },
  { id: 'lazo', pie: 'Enlazando en los corrales de Miserere' },
  { id: 'vereda', pie: 'La vereda norte de la plaza, de noche' },
  { id: 'campo', pie: 'La pulpería de campo, al atardecer' },
]; // en este orden: se alternan ciudad y campo, dia y noche, lugar y detalle
const DURA = 6500, CLAVE = 'postal1806';
// capa: donde van las fotos. pie: donde se escribe que se ve. ancho: cuantos puntos tiene la pantalla de ancho. -> { sigue(d), para(), cual() }
export function pasa({ capa, pie, lista = POSTALES, base = './', ancho = innerWidth * devicePixelRatio }) {
  const L = [0, 1].map(() => { const e = new Image(); e.className = 'postal'; e.alt = ''; e.decoding = 'async'; capa.prepend(e); return e; }), dir = i => `${base}recursos/postales/${lista[i].id}${ancho > 1930 ? '' : '-1920'}.webp`; let i = 0, arriba = 0, reloj = 0, vivo = true, turno = 0;
  try { i = (+localStorage.getItem(CLAVE) || 0) % lista.length; } catch { }
  const guarda = () => { try { localStorage.setItem(CLAVE, (i + 1) % lista.length); } catch { } };
  async function muestra(n, primera) {
    const mio = ++turno, e = L[1 - arriba], va = L[arriba]; clearTimeout(reloj); e.fetchPriority = primera ? 'high' : 'low'; e.style.transition = e.style.animation = 'none'; e.classList.remove('va', 'anda'); e.src = dir(n);
    try { await e.decode(); } catch { if (mio === turno && vivo && lista.length > 1) reloj = setTimeout(muestra, 1500, (n + 1) % lista.length); return; } if (mio !== turno || !vivo) return;
    i = n; arriba = 1 - arriba; guarda(); e.style.setProperty('--dx', n % 2 ? '1%' : '-1%'); e.style.setProperty('--dy', n % 3 ? '-.7%' : '.7%'); void e.offsetWidth; e.style.transition = e.style.animation = ''; e.style.zIndex = 0; va.style.zIndex = -1; e.classList.add('va', 'anda'); // la de abajo queda entera hasta que la nueva la tapa: si las dos se funden a la vez, en el medio se oscurece
    pie.classList.add('cambia'); setTimeout(() => { if (mio === turno) { pie.textContent = lista[n].pie; pie.classList.remove('cambia'); } }, primera ? 0 : 500);
    const q = (n + 1) % lista.length; reloj = setTimeout(muestra, DURA, q); if (lista.length > 1) { const s = new Image(); s.fetchPriority = 'low'; setTimeout(() => { if (vivo) s.src = dir(q); }, 1200); } // la siguiente va bajando mientras se mira esta
  }
  muestra(i, true); return { sigue: (d = 1) => muestra((i + d + lista.length) % lista.length), para() { vivo = false; turno++; clearTimeout(reloj); }, cual: () => lista[i] };
}
