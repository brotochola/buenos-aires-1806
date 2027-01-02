// La ropa con fisica, del lado de la fisica: mueve las polleras, los rebozos y los ponchos de los que estan cerca de la camara. El que los dibuja es mundo/vida/vestuario.js, y ahi esta contado que viaja de un hilo al otro.
// La cuenta la hace mundo/vida/tela_nucleo.c. Aca se decide de quien es cada tela y en que postura va a estar.
import { VE } from './datos.js';
import { Vestido } from '../mundo/vida/ropaviva.js';

const PASO = 1000 / 60, CADA = 2, VIEJA = 250, SALTA = .5; // CADA: la tela se calcula 30 veces por segundo, media gente en un paso y media en el siguiente. VIEJA: ms sin noticias del dibujo, y se deja de calcular. SALTA: metros; el que se corre mas que esto de un paso al otro no camino
const SIN_POLLERA = 10, QUIETA = 2, REPOSO = 10 / 24, ACOMODA = 12; // la animacion y el momento en que se hizo la ropa (POSE, en editor/ropa.js), y en cuantos calculos se pasa de ahi a como este cada uno. SIN_POLLERA: desde esa animacion (CLIPS, en vestuario.js) la pollera va con los huesos
export function ponVestidos(puerto) {
  let L = [], n = 0, seg = 0; const viento = [0, 0, 0], capas = new Float64Array(9), cabeza = [0, 0, 0];
  // una tela por prenda y por cuerpo de la reserva, todas de entrada: jugando no se crea nada
  function moldes({ cuerpos, moldes: M }) {
    L = cuerpos.map(q => { const v = new Vestido(M[q].tabla); v.usa(M[q].telas); return { v, turno: 0, hora: 0, vio: 0, x: 0, z: 0, g: 0, ox: 0, oz: 0 }; }); // x z g: donde estaba en el calculo anterior. ox oz: desde donde se cuenta
    puerto.postMessage({ t: 'telas', L: L.map(({ v }) => Object.fromEntries(v.telas.map(t => [t.cual, t.fis.en]))) });
  }
  const tuerce = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  // C: la columna `vestidos`. hora: la de este paso. G: la gente que mueve la fisica
  // Cada calculo es para la postura del paso que viene: cuando el dibujo llegue a esa hora ya va a tener uno de antes y uno de despues para mezclar
  function paso(C, hora, G) {
    n++; seg += PASO / 1000; const dibuja = C[VE.S] * 1000 + C[VE.MS], sigue = CADA - 1, meta = hora + PASO * sigue, va = Math.min(150, Math.max(0, meta - dibuja)) / 1000; if (!dibuja || hora - dibuja > VIEJA) return 0; // el dibujo cuenta como estaba cada uno a la hora que dibujo: de ahi a la meta se lo adelanta
    const sopla = .8 * (.7 + .3 * Math.sin(seg * 1.7) + .25 * Math.sin(seg * 4.1 + 1)); viento[0] = sopla * .8; viento[2] = sopla * .6; let estrena = true;
    for (let i = 0, o = VE.CAB; i < L.length; i++, o += VE.POR) {
      const q = L[i], turno = C[o + VE.TURNO]; if (!turno) { q.turno = q.vio = 0; continue; } let x = C[o + VE.X] + C[o + VE.VX] * va, z = C[o + VE.Z] + C[o + VE.VZ] * va, g = C[o + VE.GIRO] + C[o + VE.VG] * va;
      const de = G[C[o + VE.CUAL]]; if (de) { const ya = q.vio === turno, dx = de.x - q.px, dz = de.z - q.pz, anda = ya && Math.hypot(dx, dz) < SALTA ? sigue : 0; q.vx = anda ? dx / PASO * 1000 : 0; q.vz = anda ? dz / PASO * 1000 : 0; g = de.g + (anda ? tuerce(de.g, q.pg) * sigue : 0); q.px = de.x; q.pz = de.z; q.pg = de.g; x = de.x + dx * anda; z = de.z + dz * anda; } else { q.vx = C[o + VE.VX]; q.vz = C[o + VE.VZ]; } // a los de la plaza los mueve este hilo: se sabe justo donde estan
      if (q.vio !== turno) { q.vio = turno; continue; } // recien en el segundo paso se sabe a que velocidad va
      const sola = q.turno !== turno || meta - q.hora > VIEJA || Math.hypot(x - q.x, z - q.z) > SALTA; if (sola ? !estrena : (n + i) % CADA) continue; // empezar cuesta como doce calculos: de a uno por paso
      const e = C[o + VE.TALLE], vel = C[o + VE.VEL] * va, antes = C[o + VE.ANTES], m = antes < 0 ? 1 : Math.min(1, C[o + VE.MEZ] + va * 3); capas[0] = C[o + VE.CLIP]; capas[1] = C[o + VE.T] + vel; capas[3] = Math.max(0, antes); capas[4] = C[o + VE.T_ANTES] + vel; capas[6] = QUIETA; capas[7] = REPOSO; cabeza[0] = C[o + VE.CAB_GIRA]; cabeza[1] = C[o + VE.CAB_SUBE]; const dt = PASO * CADA / 1000, sin = capas[0] >= SIN_POLLERA ? 'abajo' : '';
      // La tela tiene que nacer con el cuerpo adentro. Si alguien esta a mitad de un paso, la pierna ya quedaria del lado de afuera de la pollera, y de ahi no vuelve. Asi que nace como se hizo, con la persona quieta, y de ahi se la lleva de a poco a la postura en que esta. No se ve: recien se la muestra con el ultimo de estos calculos
      if (sola) { estrena = false; q.ox = x; q.oz = z; for (const t of q.v.telas) t.fis.estrena(); for (let k = 0; k < ACOMODA; k++) { const u = k / ACOMODA, falta = (k - ACOMODA) * dt; capas[2] = m * u; capas[5] = (1 - m) * u; capas[8] = 1 - u; q.v.postura.pone(capas, q.vx * falta / e, q.vz * falta / e, g, cabeza); q.v.cae(dt, viento, meta + falta * 1000, sin); } for (const t of q.v.telas) t.fis.muestra(turno); q.turno = turno; }
      capas[2] = m; capas[5] = 1 - m; capas[8] = 0; q.v.postura.pone(capas, (x - q.ox) / e, (z - q.oz) / e, g, cabeza); q.v.cae(sola ? dt : Math.min(.05, (meta - q.hora) / 1000), viento, meta, sin); q.hora = meta; q.x = x; q.z = z;
    }
  }
  return { moldes, paso, get L() { return L; } };
}
