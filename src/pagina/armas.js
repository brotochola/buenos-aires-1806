// El arma, del lado de la pagina: que tecla hace que, lo que se lee en la pantalla y los ruidos. Que se puede hacer y a que se le pega lo decide la fisica (src/punteria.js); aca se cuenta cuantas veces se apreto cada cosa.
// Solo en la computadora: en el telefono principal.js no llama a nada de esto.
import { ARMAS, PASOS } from '../../mundo/armas/lista.js';
import { LINEA, RADIO } from '../../mundo/armas/blancos.js';
import { E } from '../../mundo/armas/manejo.js';
import { M } from '../datos.js';
import * as ruidos from './ruidos.js';

// m: la columna de mandos; envia(): la manda; puede(): si ahora se puede usar; cambio(): se saco o se guardo; donde(): [x, y, z]
export function ponArmas({ m, envia, puede, cambio, donde }) {
  const caja = document.getElementById('arma'), nom = caja.querySelector('b'), dice = caja.querySelector('p'), lista = caja.querySelector('ol'), nums = caja.querySelector('div'), cuenta = document.getElementById('aciertos'), cruz = document.getElementById('mira');
  let i = 0, ult = 1, v = 0, rueda = 0, mano = { i: 0, e: 0, cargada: true, paso: 0, tengo: true, dura: 0 }, total = 0, hasta = 0, anda = -1;
  for (let k = 1; k <= ARMAS.length; k++) { const s = document.createElement('span'); s.textContent = k; nums.append(s); }
  const sube = k => { if (!i || !puede()) return false; m[k] = (m[k] + 1) % 1e6; envia(); return true; };
  function pon(n) { if (n === i) return; i = n; if (n) ult = n; m[M.APRIETA] = 0; m[M.ARMA] = n; envia(); cambio(); pinta(); }
  function pinta() {
    const a = ARMAS[i - 1]; caja.classList.toggle('on', !!a); if (!a) return; nom.textContent = a.n; [...nums.children].forEach((s, k) => s.classList.toggle('si', k + 1 === i));
    const suya = mano.i === i, L = a.recarga || []; if (lista.dataset.de !== a.id) { lista.dataset.de = a.id; anda = -1; lista.replaceChildren(...L.map(([q]) => { const li = document.createElement('li'); li.append(document.createElement('i'), PASOS[q]); return li; })); }
    const carga = suya && mano.e === E.RECARGA, k = carga ? mano.paso : -1; lista.classList.toggle('on', a.tipo === 'fuego' && suya && !mano.cargada);
    [...lista.children].forEach((li, j) => { const hecho = suya && j < mano.paso; li.className = hecho ? 'ya' : j === k ? 'anda' : ''; if (j === k && anda !== k) { const b = li.firstElementChild; b.style.transition = 'none'; b.style.transform = 'scaleX(0)'; b.offsetWidth; b.style.transition = `transform ${mano.dura}s linear`; b.style.transform = ''; } else if (j !== k) { const b = li.firstElementChild; b.style.transition = 'none'; b.style.transform = ''; } }); anda = k;
    dice.textContent = !suya ? '' : a.tipo === 'fuego' ? mano.cargada ? 'Cargada' : carga ? 'Cargando' : mano.paso ? 'A medio cargar. R para seguir' : 'Descargada. R para cargar' : a.tipo === 'bolea' && mano.tengo ? mano.e === E.REVOLEA ? 'Soltá cuando pasan por adelante' : 'Mantené el clic para revolear' : a.tipo === 'arroja' || a.tipo === 'bolea' ? mano.tengo ? 'En la mano' : mano.e === E.BUSCA ? a.tipo === 'bolea' ? 'Buscándolas' : 'Buscándola' : a.tipo === 'bolea' ? 'Tiradas. Pasá a buscarlas, o R para traerlas' : 'Arrojada. Pasá a buscarla, o R para traerla' : ''; caja.classList.toggle('vacia', suya && (a.tipo === 'fuego' && !mano.cargada || !mano.tengo));
  }
  // el aro alrededor de la cruz: se llena con la fuerza y late cada vez que las bolas pasan por adelante
  function fuerza(carga) { const t0 = performance.now(), va = () => { if (mano.e !== E.REVOLEA) return; cruz.style.setProperty('--k', Math.min(1, (performance.now() - t0) / 1000 / carga)); requestAnimationFrame(va); }; va(); }
  const vuelta = () => { const q = cruz.lastElementChild; q.style.animation = 'none'; q.offsetWidth; q.style.animation = ''; }; cruz.append(document.createElement('i'));
  function late() { cruz.classList.remove('dio'); cruz.offsetWidth; cruz.classList.add('dio'); }
  return {
    get i() { return i; }, get mano() { return mano; }, get total() { return total; }, get rueda() { return rueda; },
    alterna() { if (i) pon(0); else if (puede()) pon(ult); }, guarda() { pon(0); }, saca(n) { if (puede() && n >= 1 && n <= ARMAS.length) pon(n); },
    corre(d) { const t = performance.now(); if (!i || t - rueda < 130) return; rueda = t; pon((i - 1 + d + ARMAS.length) % ARMAS.length + 1); }, // una muesca de la rueda manda varios avisos seguidos: cuenta uno
    solto(como = 0) { if (m[M.APRIETA] === 1) { m[M.APRIETA] = como; envia(); } }, // 2: dejar sin tirar
    boton(b) { if (b === 0 && i && puede()) m[M.APRIETA] = 1; return b === 0 ? sube(M.GATILLO) : b === 2 ? sube(M.GOLPE) : false; }, recarga: () => sube(M.RECARGA),
    mano_(d) { const r = mano.e === E.REVOLEA; mano = d; pinta(); if (d.e === E.REVOLEA && !r) fuerza(ARMAS[d.i - 1].vuelo.carga); cruz.classList.toggle('revolea', d.e === E.REVOLEA); },
    cerca() { const p = donde(), si = total > 0 && Math.hypot(p[0] - LINEA[0], p[2] - LINEA[1]) < RADIO || performance.now() < hasta; cuenta.classList.toggle('on', si); }, // dos veces por segundo
    evento(d) { // lo que paso, contado por la fisica
      if (d.n <= v) return; v = d.n; ruidos.suena(d, ARMAS[(d.i || i) - 1] || ARMAS[0]);
      if (d.t === 'vuelta') vuelta(); if (d.t === 'acierto') { total = d.total; cuenta.textContent = `${total} ${total === 1 ? 'acierto' : 'aciertos'}`; cuenta.classList.add('on'); hasta = performance.now() + 5000; late(); }
    },
  };
}
