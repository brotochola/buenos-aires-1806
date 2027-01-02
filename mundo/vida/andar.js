// Como anda el que juega: quieto, paso, trote y corrida se mezclan segun la velocidad, todos en la misma parte del ciclo (0 a 1, arranca con el pie izquierdo adelante). Encima van el salto y las proezas: caer, reponerse y trepar.
// Lo usan el juego (vida.js) y el prototipo (prototipos/trepar.html)
import { NOMBRES } from '../../src/proezas.js';
// LARGO es cuantos metros avanza cada ciclo: con eso el pie apoyado no patina. Los numeros los da blender/gente/paso/paso.py
const LARGO = { Walk_Loop: 1.80, Jog_Fwd_Loop: 2.65, Sprint_Loop: 3.18 }, sube = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// El salto: impulso, vuelo y caida, en segundos (los mismos tramos que SALTO en blender/gente/paso/marcha.py)
const IMPULSO = 6 / 48, VUELO = 28 / 48, CAIDA = 20 / 48, PROEZAS = NOMBRES.slice(1), EN_PISO = { Aterriza: 1 };
const TODAS = ['Idle_Loop', ...Object.keys(LARGO), 'Jump_Loop', 'Jump_Run_Loop', ...PROEZAS], QUIETO = 0, PASO = 1, TROTE = 2, CORRE = 3, SALTA = 4, SALTA_CORRE = 5, PRIMERA = 6, N = TODAS.length; // PRIMERA: donde empiezan las proezas
export function creaAndar(g0) {
  const pesa = new Float64Array(N), quiere = new Float64Array(N), va = new Float64Array(N), w = {}; pesa[0] = 1; for (const n of TODAS) w[n] = n === 'Idle_Loop' ? 1 : 0; // va: por que segundo va cada proeza. La que se esta yendo queda donde estaba
  let ciclo = 0, g = g0, lado = 0, t = 0, cae = 9, corre = 0, salta = false, antes = 0;
  const A = { w, mayor: 'Idle_Loop', lado: 0, enAire: false, paso, pone, fase };
  // v: a cuanto va. brinco llega de la fisica: 0 en el piso, de 0 a -1 mientras toma impulso, de 1 a 2 en el aire. que, tq: cual de las proezas y por que segundo va
  function paso(dt, v, brinco, giro, que, tq) {
    if (que === 8) que = 1; /* de muñeco, el cuerpo lo pone muneco.js */ const aire = brinco > .5, trepo = que > 1; // trepando o en el piso despues de un golpe manda la proeza
    // en que cuadro del salto se esta: en el aire lo dice la velocidad vertical, asi el pie llega al piso justo cuando toca
    if (brinco && !trepo) { if (!salta) corre = sube(v, 1.2, 4.2); salta = true; t = aire ? IMPULSO + (brinco - 1) * VUELO : -brinco * IMPULSO; cae = 0; } else if (salta) { salta = false; if (corre > .5) ciclo = .5; } // cae sobre el pie derecho
    if (trepo) cae = 9; else if (!brinco && cae < 9) { cae += dt; t = IMPULSO + VUELO + cae; } const dura = CAIDA - .24 * sube(v, .4, 3), Z = que ? 1 : 0, J = (trepo ? 0 : brinco ? 1 : 1 - sube(cae, dura * .3, dura)) * (1 - Z), m = sube(v, .1, .9), tr = sube(v, 2.3, 3.3), c = sube(v, 3.7, 4.7), M = (1 - J) * (1 - Z);
    quiere.fill(0); quiere[QUIETO] = (1 - m) * M; quiere[PASO] = m * (1 - tr) * M; quiere[TROTE] = m * tr * (1 - c) * M; quiere[CORRE] = m * c * M; quiere[SALTA] = J * (1 - corre); quiere[SALTA_CORRE] = J * corre; if (que) { quiere[PRIMERA + que - 1] = 1; va[PRIMERA + que - 1] = tq; }
    const rapido = que === 1 ? 9 : que ? 24 : antes > 1 ? 11 : J > 0 ? 28 : 16, k = 1 - Math.exp(-dt * rapido); if (que) antes = que; else if (pesa[PRIMERA + antes - 1] < .05 || !antes) antes = 0; // salir de una proeza lleva mas: la postura es muy distinta
    let suma = 0, largo = 0, x = 0, max = 0; for (let i = 0; i < N; i++) { pesa[i] += (quiere[i] - pesa[i]) * k; if (pesa[i] < .002) pesa[i] = 0; suma += pesa[i]; const L = LARGO[TODAS[i]]; if (L) { largo += L * pesa[i]; x += pesa[i]; } if (pesa[i] > pesa[max]) max = i; } let alto = 0; for (let i = 0; i < N; i++) { w[TODAS[i]] = pesa[i] /= suma; if (i >= SALTA && !EN_PISO[TODAS[i]]) alto += pesa[i]; }
    if (w.Idle_Loop > .97) ciclo = .27; // arranca con el pie izquierdo apoyado donde ya lo tiene parado, y el derecho pasando
    if (!aire) ciclo = (ciclo + dt * v / (x > .001 ? largo / x : LARGO.Walk_Loop)) % 1;
    const d = Math.atan2(Math.sin(giro - g), Math.cos(giro - g)); g = giro; if (dt > 0) lado += (Math.max(-.11, Math.min(.11, -d / dt * v * .012)) - lado) * (1 - Math.exp(-dt * 7)); A.lado = aire || que ? 0 : lado; // al doblar corriendo, el cuerpo se inclina hacia adentro
    A.mayor = TODAS[max]; A.enAire = alto > .5;
  }
  const cuando = (i, dura, T) => i >= PRIMERA ? i === PRIMERA ? va[i] % dura : Math.min(va[i], dura - .001) : i >= SALTA ? Math.min(t, dura - .03) : i ? ciclo * dura : T % dura;
  function pone(ac, T) { for (let i = 0; i < N; i++) { const a = ac[TODAS[i]]; if (!a) continue; if (!pesa[i]) { a.stop(); continue; } a.enabled = true; a.play().setEffectiveWeight(pesa[i]); a.time = cuando(i, a.getClip().duration, T); } }
  // en que cuadro va la que mas pesa, para la sombra, que la dibuja la placa
  function fase(n, k, fps, T) { return Math.min(cuando(TODAS.indexOf(n), k.a.duration, T) * fps, k.n - 1.01); }
  return A;
}
