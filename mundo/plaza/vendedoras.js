// Las que venden sentadas en el mercado, y como se enojan cuando les pisan la mercaderia. Hilo de dibujo. Son los cuerpos de la gente, con los gestos de vendedoras_gestos.js.
// La fisica (patadas.js) suma en una columna cuanto le desparramaron a cada una. Un roce la hace quejarse sentada; si le pasan por encima se para de golpe, levanta los brazos, grita, amenaza, se agarra la cabeza y al rato se vuelve a sentar.
// Lo que grita va escrito (src/pagina/gritos.js): todavia no hay voces. Los textos son inventados, en el tono de mundo/vida/personas.js: ver docs/referencias/mercaderia.md
import * as THREE from '../../src/lib/three.js';
import { semilla } from '../vida/vecinos.js';
import { DANO } from './patadas.js';
import { SUBE, BAJA } from './vendedoras_gestos.js';

export const GRITOS = {
  roce: ['¡Mire dónde pisa!', '¡Cuidado, señor!', '¡Con los pies no se compra!', '¡El camino está al lado!', '¡Eh! Que eso se come.', '¿Le estorba la manta?'],
  bronca: ['¡Bruto! ¿No tiene ojos?', '¡Me lo paga! ¡Todo me lo paga!', '¡Desde las cuatro de la mañana estoy acá!', '¡Atájenlo!', '¡Corra, corra! ¡Ya sé qué cara tiene!', '¡La plaza es ancha y viene a pasar por acá!', '¡Ni los bueyes me hacen esto!', '¡Así no se trata a la gente!', '¡Que lo vea el alcalde!', '¡Vuelva y junte!', '¿Quién le enseñó a caminar?'],
  otra: ['¿Otra vez usted?', '¡Y encima vuelve!', '¡Ya no me queda nada que pisar!', '¡Fuera de acá!', '¡Dos veces! ¡Dos veces!'],
  lamento: ['Ay, mi mercadería…', '¿Y ahora qué vendo?', 'Mire cómo quedó todo.', 'Una semana de trabajo.', 'Y la patrona que las cuenta.'],
  huevos: ['¡Mis huevos! ¡Todos rotos!', '¡Eran tres docenas! ¡Eran!', 'Tortilla. Me hizo una tortilla.', '¡Huevo roto también se cobra!'],
  aves: ['¡Las gallinas no le hicieron nada!', '¡A las aves no se las patea!', '¡Después no me ponen!'],
  perdices: ['¡Las perdices ya estaban muertas, bruto!', '¡Mis perdices, en el barro!', '¡Un día entero de caballo por esas perdices!'],
  naranjas: ['¡Mis naranjas!', '¡Agarren esas naranjas!', '¡Naranja que rueda, naranja que se paga!'],
  verdura: ['¡Las cebollas! ¡Después llora una!', '¡Mis papas, por toda la plaza!', '¡La verdura no es para jugar!'],
  zapallos: ['¡El zapallo no es una pelota!', '¡Mis zapallos!', '¿Sabe lo que pesa traer un zapallo?'],
};
const ESPERA = 0, QUEJA = 1, LEVANTA = 2, GRITA = 3, AMENAZA = 4, LAMENTA = 5, SIENTA = 6, CLIP = ['Vende_Espera', 'Vende_Queja', 'Vende_Levanta', 'Vende_Grita', 'Vende_Amenaza', 'Vende_Lamenta', 'Vende_Sienta'];
const BRONCA = [0, .7, 1, 1, 1, .75, .75]; // que cara pone en cada uno
const DURA = [0, 2.5, SUBE - .08, 2.6, 2.6, 3.0, BAJA], { hypot, atan2, sin, cos, max, min, exp, PI } = Math;
export const LUGARES = 3; // cuantos gritos se leen a la vez

// L: [{ x, y, z, g, que, id, q }]. grita({ i, texto, id }): aparece uno; sin texto, se va
export function ponVendedoras({ V, L, grita = () => { } }) {
  const al = semilla(1822), uno = l => l[Math.floor(al() * l.length)], tt = new THREE.Vector3(), LETRA = Array.from({ length: LUGARES }, () => ({ de: null, t: 0, p: new THREE.Vector3() }));
  const T = L.map((v, n) => { const s = V.extra(v.q, 'Vende_Espera'); s.sinManto = true; s.enojo = 0; /* cuanto se le nota en la cara, de 0 a 1 (vestuario.js) */ s.i = n; s.j = v.abajo ?? (n * 2 + 1) % 5; s.caja.position.set(v.x, v.y, v.z); s.caja.rotation.y = v.g; s.px = v.x; s.pz = v.z; s.id = v.id; return { v, s, n, e: ESPERA, t: al() * 9, dano: -1, furia: 0, veces: 0, ofrece: 0, gira: v.g, mira: null, tMira: 0, ult: '' }; });
  const PASO = new THREE.Vector3(); // la cabeza del que juega, para mirarlo
  function pasa(w, e) { w.e = e; w.t = 0; V.gesto(w.s, CLIP[e]); }
  function dice(w, lista, dura = 2.6) { let x = null; for (const l of LETRA) if (l.de === w) x = l; for (const l of LETRA) if (!x && !l.de) x = l; if (!x) return; let t = uno(lista); if (t === w.ult) t = uno(lista); w.ult = t; x.de = w; x.t = dura; grita({ i: LETRA.indexOf(x), texto: t, id: w.v.id }); }
  function golpe(w, d) { const antes = w.furia; w.furia = min(3, w.furia + d); w.mira = PASO; w.tMira = 6; const parada = w.e >= GRITA && w.e <= LAMENTA;
    if (w.furia > .55 && (w.e === ESPERA || w.e === QUEJA || w.e === SIENTA && w.t > BAJA * .8)) { w.veces++; pasa(w, LEVANTA); dice(w, al() < .6 ? GRITOS[w.v.que] : GRITOS.bronca, 2.4); testigos(w); } else if (w.e === ESPERA && w.furia > .05) { pasa(w, QUEJA); dice(w, GRITOS.roce); } else if (parada && antes < 1.2 && d > .1 && w.e !== GRITA) { pasa(w, GRITA); dice(w, w.veces ? GRITOS.otra : GRITOS.bronca); } }
  function testigos(w) { for (const o of T) if (o !== w && !o.s.fuera && !o.mira && hypot(o.v.x - w.v.x, o.v.z - w.v.z) < 9 && al() < .8) { o.mira = al() < .5 ? PASO : w.s.cara ??= new THREE.Vector3(w.v.x, w.v.y + 1.5, w.v.z); o.tMira = 2.5 + al() * 3; } } // las de al lado dan vuelta la cabeza
  // F: la columna de patadas.js. yo: los pies del que juega, o null si no esta. Devuelve si hay algo escrito
  function cuadro(dt, F, yo) {
    if (yo) PASO.set(yo.x, yo.y + 1.5, yo.z); let hay = false;
    for (const w of T) { const s = w.s, d0 = F[DANO + w.n]; if (w.dano < 0 || s.fuera) { w.dano = d0; continue; } const d = d0 - w.dano; if (d > 0) golpe(w, d); w.dano = d0; w.furia = max(0, w.furia - dt * .16); w.t += dt; const lejos = yo ? hypot(yo.x - w.v.x, yo.z - w.v.z) : 99;
      if (w.tMira > 0) { w.tMira -= dt; if (w.tMira <= 0) w.mira = null; } s.mira = s.habla ? null : w.mira;
      if (w.e === ESPERA) { if (s.habla) { w.t = 0; continue; } if (w.t > 9 + w.n % 5) { w.t = 0; if (s.clip !== 'Vende_Espera') V.clip(s, 'Vende_Espera'); else if (lejos < 7 && lejos > 1) { V.gesto(s, 'Vende_Ofrece'); w.t = 2.3 + w.n % 5; w.mira = PASO; w.tMira = 5; } } }
      else if (w.t > DURA[w.e]) { const cerca = lejos < 16; // al terminar cada gesto decide que hace
        if (w.e === QUEJA || w.e === SIENTA) { w.e = ESPERA; w.t = 0; V.clip(s, 'Vende_Espera'); } else if (w.e === LEVANTA) pasa(w, GRITA); else if (w.e === LAMENTA) pasa(w, SIENTA);
        else if (w.furia > .5 && cerca) { pasa(w, w.e === GRITA && al() < .65 ? AMENAZA : GRITA); dice(w, al() < .35 ? GRITOS[w.v.que] : w.veces > 1 && al() < .5 ? GRITOS.otra : GRITOS.bronca); } else { pasa(w, LAMENTA); dice(w, GRITOS.lamento, 3); w.mira = null; } }
      // parada se da vuelta hacia el que le hizo eso; para sentarse vuelve a mirar su manta
      const quiere = (w.e === GRITA || w.e === AMENAZA) && yo && lejos < 30 ? atan2(yo.x - w.v.x, yo.z - w.v.z) : w.v.g, g = w.gira, a = atan2(sin(quiere - g), cos(quiere - g)); if (Math.abs(a) > .002) { w.gira = g + max(-2.6 * dt, min(2.6 * dt, a * (1 - exp(-dt * 5)))); s.caja.rotation.y = w.gira; } }
    for (const { s, e } of T) { const a = BRONCA[e], d = a - s.enojo; s.enojo += d > 0 ? d * (1 - exp(-dt * 9)) : max(d, -dt * .05); } // la cara se pone de golpe y se va despacio: ya sentada, sigue con el ceño fruncido un rato
    for (let i = 0; i < LUGARES; i++) { const l = LETRA[i]; if (!l.de) continue; l.t -= dt; if (l.t <= 0 || l.de.s.fuera) { l.de = null; grita({ i }); continue; } const s = l.de.s; V.donde(s, 'head', tt); const c = cos(l.de.gira), n = sin(l.de.gira), k = s.caja.scale.x; l.p.set(l.de.v.x + (tt.x * c + tt.z * n) * k, l.de.v.y + tt.y * k + .34, l.de.v.z + (tt.z * c - tt.x * n) * k); hay = true; }
    return hay;
  }
  return { T, LETRA, cuadro, presentes(esta) { for (const w of T) { w.s.fuera = !esta(w.v.id); w.dano = -1; w.furia = w.s.enojo = 0; if (w.e !== ESPERA) { w.e = ESPERA; w.t = 0; w.gira = w.v.g; w.s.caja.rotation.y = w.v.g; V.clip(w.s, 'Vende_Espera'); } } for (let i = 0; i < LUGARES; i++) if (LETRA[i].de) { LETRA[i].de = null; grita({ i }); } } };
}
