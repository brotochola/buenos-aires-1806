// Por donde va la historia: que dia es, cuanta plata queda, que se lleva encima y que falta hacer. No dibuja nada, y se guarda sola.
const LLAVE = 'historia1806-llegada';
export const PASOS = ['viaje', 'carretero', 'rueda', 'cuarto', 'dormir', 'noche', 'patron', 'cosecha', 'entrega', 'fin'], FALTAN = 20, ALQUILER = 8, PAGA = 3, REGALO = 10;
const nuevo = () => ({ paso: 'viaje', dia: 1, plata: 8, naranjas: 0, cuarto: '', memoria: '' });
export const QUE = { // lo que se lee arriba a la izquierda
  viaje: '', carretero: 'Despedite del carretero', rueda: 'Hablá con la gente al costado del camino', cuarto: 'Alquilá un cuarto en una de las tres casas', dormir: 'Recorré lo que quieras. Para terminar el día, acostate en tu cuarto', noche: '', patron: 'Buscá a don Cipriano en la tranquera del naranjal', cosecha: 'Juntá 20 naranjas', entrega: 'Llevale las naranjas a don Cipriano', fin: 'Hasta acá llega la historia, por ahora. Seguí recorriendo' };
export function creaGuion(cambia) {
  let E = nuevo(); try { E = { ...E, ...JSON.parse(localStorage.getItem(LLAVE) || '{}') }; } catch { } if (!PASOS.includes(E.paso) || E.paso === 'noche') E.paso = E.paso === 'noche' ? 'dormir' : 'viaje';
  const listo = () => { try { localStorage.setItem(LLAVE, JSON.stringify(E)); } catch { } cambia(E); };
  return { get E() { return E; }, listo, va(p) { E.paso = p; listo(); }, es: p => E.paso === p, ya: p => PASOS.indexOf(E.paso) >= PASOS.indexOf(p),
    alquila(casa) { if (E.cuarto || E.plata < ALQUILER) return false; E.plata -= ALQUILER; E.cuarto = casa; E.paso = 'dormir'; listo(); return true; },
    junta() { E.naranjas++; if (E.paso === 'cosecha' && E.naranjas >= FALTAN) E.paso = 'entrega'; listo(); },
    cobra() { if (E.paso !== 'entrega') return false; E.naranjas += REGALO - FALTAN; E.plata += PAGA; E.paso = 'fin'; listo(); return true; },
    come() { if (!E.naranjas || E.paso === 'cosecha' || E.paso === 'entrega') return false; E.naranjas--; listo(); return true; }, // las de la cosecha son del patron
    deCero() { E = nuevo(); listo(); }, salta(mas) { E = { ...nuevo(), ...mas }; listo(); } };
}
