// La pantalla de carga. Tapa todo hasta que el juego esta listo, y cuenta que se esta haciendo.
// Los otros dos hilos avisan { k: que parte, n, de: cuanto va de cuanto, ya: si termino }: el dibujo desde src/dibujo/carga.js, y la fisica.
const mb = n => (n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace('.', ','), cuantos = (n, de) => `${n} de ${de}`;
const PARTES = [ // que parte, que se lee, cuanto ocupa en la barra, y como se escribe lo que va
  ['baja', 'Bajando los archivos', 3, (n, de) => `${mb(n)} de ${mb(de)} MB`],
  ['plaza', 'Levantando la plaza y las casas', 4],
  ['firme', 'Haciendo firmes el piso y las paredes', .5],
  ['campo', 'Armando el campo, de la plaza a Flores', 3],
  ['verde', 'Plantando árboles y yuyos', 1],
  ['materiales', 'Preparando los materiales en la placa de video', 7, cuantos],
  ['pulperia', 'Abriendo la pulpería', 1],
  ['gente', 'Vistiendo a la gente', 2, cuantos],
  ['armas', 'Poniendo los blancos de práctica', .3],
  ['carteles', 'Colgando los carteles', 1],
  ['ensayo', 'Probando que ande fluido', 2, n => `${n} cuadros por segundo`]];

export function pantallaDeCarga(raiz, tactil) { // en el telefono no hay armas
  const lista = raiz.querySelector('ol'), barra = raiz.querySelector('#barra i'), cien = raiz.querySelector('#cien'), total = PARTES.reduce((a, p) => a + (p[0] === 'armas' && tactil ? 0 : p[2]), 0); let va = 0;
  const P = new Map(PARTES.filter(([k]) => k !== 'armas' || !tactil).map(([k, txt, peso, escribe]) => { const li = document.createElement('li'), s = document.createElement('span'); li.append(txt, s); lista.append(li); return [k, { li, s, peso, escribe, parte: 0 }]; }));
  const tapados = [...document.body.children].filter(o => o !== raiz && !/^(SCRIPT|STYLE)$/.test(o.tagName) && !o.inert); for (const o of tapados) o.inert = true; // lo de atras no se toca, tampoco con el teclado
  return {
    avisa({ k, n, de, ya }) {
      const p = P.get(k); if (!p) return; p.li.className = ya ? 'ya' : 'anda'; if (de && p.escribe) p.s.textContent = p.escribe(n, de); p.parte = ya ? 1 : de ? Math.min(.98, n / de) : p.parte;
      va = Math.max(va, [...P.values()].reduce((a, q) => a + q.peso * q.parte, 0) / total); barra.style.width = va * 100 + '%'; cien.textContent = Math.floor(va * 100) + ' %'; // nunca para atras: los materiales se van sumando mientras se carga
    },
    fin() { for (const o of tapados) o.inert = false; raiz.classList.add('chau'); setTimeout(() => raiz.remove(), 700); },
  };
}
