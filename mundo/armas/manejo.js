// Que se esta haciendo con el arma: una maquina de estados que corre en el hilo de fisica, un paso cada 1/60. Es solo cuentas: se puede probar con Node, sin navegador (pruebas/armas.mjs).
//   const A = manejo(ARMAS, avisa);  A.paso(dt, orden)
//   orden: { arma: cual se quiere tener (0 = ninguna, 1 = la primera), gatillo, golpe, recarga: cuantas veces se apreto cada uno desde que empezo el juego, aprieta: si se mantiene el clic (2: dejar sin tirar), fuera: no se puede usar (volando, saltando de lugar) }
// Los clics viajan como cuentas y no como avisos: la memoria compartida guarda solo lo ultimo, y un "apretado" que dura un cuadro se puede pisar antes de que la fisica lo lea. La cuenta no se pierde, y cada numero se atiende una vez.
//   avisa({ t, ... }): 'saca', 'guarda', 'chispa', 'fuego', 'seco', 'amaga' (empieza un golpe), 'pega' (el momento en que toca), 'paso' (empieza un paso de la recarga), 'hecho', 'lista', 'corta', 'arroja', 'busca', 'revolea', 'vuelta' (las bolas pasan por adelante: es el momento justo de soltar), 'suelta', 'baja'
export const E = { GUARDADA: 0, SACA: 1, LISTA: 2, CHISPA: 3, PATEA: 4, GOLPE: 5, RECARGA: 6, GUARDA: 7, ARROJA: 8, SECO: 9, BUSCA: 10, REVOLEA: 11 };
const ESPERA = .22; // un clic hecho un instante antes de tiempo se guarda esto, en segundos, y sale apenas se puede

export function manejo(ARMAS, avisa) {
  const mem = ARMAS.map(() => ({ cargada: true, paso: 0, tengo: true })); // cada una recuerda como quedo
  const A = { i: 0, e: E.GUARDADA, t: 0, dura: 0, k: 0, golpe: null, fase: 0, fuerza: 0, mem, get def() { return ARMAS[A.i - 1] || null; }, get m() { return mem[A.i - 1] || null; } }, vi = { gatillo: null, golpe: 0, recarga: 0 }, pide = { que: null, t: 0 };
  const va = (e, dura = 0) => { A.e = e; A.t = 0; A.dura = dura; A.k = 0; };
  const quieta = () => { va(E.LISTA); };
  function pega(g, mano) { A.golpe = g; A.toco = false; va(E.GOLPE, g.dura); avisa({ t: 'amaga', g, mano }); }
  function empieza(k) { const p = A.def.recarga[k]; A.m.paso = k; va(E.RECARGA, p[1]); avisa({ t: 'paso', k, que: p[0], dura: p[1] }); }
  function hace(que) { // desde LISTA. Devuelve si hizo algo
    const d = A.def, m = A.m;
    if (que === 'golpe') { if (!m.tengo) return; pega(d.golpe, 1); } else if (que === 'recarga') { if (d.tipo === 'fuego' && !m.cargada) empieza(m.paso); else if ((d.tipo === 'arroja' || d.tipo === 'bolea') && !m.tengo) { va(E.BUSCA, d.vuelo.busca); avisa({ t: 'busca' }); } }
    else if (d.tipo === 'fuego') { if (m.cargada) { va(E.CHISPA, d.chispa); avisa({ t: 'chispa' }); } else { va(E.SECO, .25); avisa({ t: 'seco' }); } }
    else if (d.tipo === 'arroja') { if (m.tengo) { A.toco = false; va(E.ARROJA, d.vuelo.dura); avisa({ t: 'amaga', g: d.vuelo, mano: 0 }); } } else if (d.tipo === 'bolea') { if (m.tengo) { A.fase = -.55; A.fuerza = 0; va(E.REVOLEA); avisa({ t: 'revolea' }); } } else pega(d.filo, 0);
  }
  A.recoge = i => { const m = mem[i - 1]; if (m.tengo) return; m.tengo = true; if (A.i === i && A.e === E.BUSCA) quieta(); avisa({ t: 'recoge', i }); };
  A.ya = () => { if (A.e === E.RECARGA) avisa({ t: 'corta' }); A.i = 0; va(E.GUARDADA); pide.que = null; avisa({ t: 'guarda', ya: true }); }; // de golpe, sin gesto: al volar o al saltar a otro lugar. La que estaba cargada sigue cargada
  A.paso = (dt, o) => {
    if (vi.gatillo === null) { vi.gatillo = o.gatillo; vi.golpe = o.golpe; vi.recarga = o.recarga; } // lo que se apreto antes de empezar no cuenta
    let que = null; for (const k of ['recarga', 'golpe', 'gatillo']) if (o[k] !== vi[k]) { vi[k] = o[k]; que = k; } // si llegan dos juntos, manda el gatillo
    if (o.fuera) { if (A.i) A.ya(); return; } if (!A.i && !o.arma) return; // guardada no cuesta nada
    if (que) { pide.que = que; pide.t = ESPERA; } else if (pide.que && (pide.t -= dt) <= 0) pide.que = null;
    A.t += dt;
    // cambiar o guardar. Lo que ya se largo (la chispa, el golpe que todavia no pego) termina antes
    if (o.arma !== A.i && A.e !== E.GUARDA && A.e !== E.CHISPA && !((A.e === E.GOLPE || A.e === E.ARROJA) && !A.toco)) {
      if (!A.i) { A.i = o.arma; va(E.SACA, A.def.saca); avisa({ t: 'saca', i: A.i }); } else { if (A.e === E.RECARGA) avisa({ t: 'corta' }); const ya = A.e === E.SACA ? 1 - Math.min(1, A.t / A.dura) : 0; va(E.GUARDA, A.def.guarda); A.t = ya * A.dura; avisa({ t: 'guarda' }); }
      pide.que = null;
    }
    switch (A.e) {
      case E.SACA: if (A.t >= A.dura) { quieta(); avisa({ t: 'lista' }); } break;
      case E.GUARDA: if (A.t < A.dura) break; A.i = o.arma; if (!A.i) { va(E.GUARDADA); return; } va(E.SACA, A.def.saca); avisa({ t: 'saca', i: A.i }); break;
      case E.CHISPA: if (A.t >= A.dura) { A.m.cargada = false; A.m.paso = 0; va(E.PATEA, A.def.retro.dura); avisa({ t: 'fuego' }); } break;
      case E.GOLPE: if (!A.toco && A.t >= A.golpe.antes) { A.toco = true; avisa({ t: 'pega', g: A.golpe }); } if (A.t >= A.dura) quieta(); break;
      case E.ARROJA: if (!A.toco && A.t >= A.def.vuelo.antes) { A.toco = true; A.m.tengo = false; avisa({ t: 'arroja', i: A.i }); } if (A.t >= A.dura) quieta(); break;
      case E.REVOLEA: { // no termina sola: se sigue revoleando hasta soltar el clic
        const v = A.def.vuelo; A.fuerza = Math.min(1, A.t / v.carga); const f = A.fase; A.fase += (v.giro0 + (v.giro1 - v.giro0) * A.fuerza) * dt; if (Math.floor(A.fase) > Math.floor(f)) avisa({ t: 'vuelta', fuerza: A.fuerza });
        if (pide.que === 'golpe' || o.aprieta === 2) { pide.que = null; A.fuerza = 0; quieta(); avisa({ t: 'baja' }); break; } if (!o.aprieta && A.t >= v.minimo) { A.toco = true; A.m.tengo = false; pide.que = null; const q = { t: 'suelta', i: A.i, fuerza: A.fuerza, fase: A.fase }; va(E.ARROJA, v.dura); avisa(q); } break; }
      case E.PATEA: case E.SECO: if (A.t >= A.dura) quieta(); break;
      case E.BUSCA: if (A.t >= A.dura) A.recoge(A.i); break;
      case E.RECARGA: {
        if (pide.que === 'golpe' || pide.que === 'gatillo') { avisa({ t: 'corta' }); quieta(); if (pide.que === 'gatillo') pide.que = null; break; } // el clic la corta; el que empuja, ademas empuja
        if (A.t < A.dura) break; const k = A.m.paso + 1; avisa({ t: 'hecho', k: k - 1 }); if (k < A.def.recarga.length) empieza(k); else { A.m.cargada = true; A.m.paso = 0; quieta(); avisa({ t: 'cargada' }); }
      }
    }
    if (A.e === E.LISTA && pide.que) { const q = pide.que; pide.que = null; hace(q); }
  };
  return A;
}
