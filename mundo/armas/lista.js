// Las armas, en numeros. Sumar una es agregar un renglon a ARMAS: la fisica, el dibujo, la pantalla y el sonido leen de aca. No importa nada, asi lo usan los tres hilos y las pruebas.
//
// PROVISORIO: estas siete son piezas de prueba, una por comportamiento. No son armas de 1806 ni pretenden serlo: las de verdad las elige Facundo y se modelan en Blender (docs/ARMAS-MODELOS.md).
//
//   id, n        como se llama adentro y en la pantalla
//   tipo         'fuego' (un tiro y a recargar), 'filo' (hojas y astas) 'arroja' (se tira y hay que ir a buscarla) o 'bolea' (las boleadoras)
//   modelo       la ruta de un .glb desde la raiz del sitio, o null: entonces se dibuja la forma simple de `forma` (src/dibujo/formas.js)
//   mano         donde va el agarre de la mano derecha mirando desde los ojos [derecha, arriba, atras] en metros, y cuanto gira [x, y, z] en radianes
//   largo        metros desde los ojos hasta la punta: si hay una pared mas cerca que eso, el arma se recoge
//   saca, guarda segundos
// De las de fuego:
//   chispa       segundos entre que cae la llave y sale el tiro
//   retro        dura: hasta que se puede hacer otra cosa; atras (m), sube (rad) y vista (rad): cuanto patea
//   recarga      los pasos, en orden: [cual, segundos]. Cada uno se ve, se oye y se cuenta en la pantalla; si se corta, los terminados quedan hechos
//   balas        cuantas salen juntas. dispersion: radianes, quieto; caminando se suma hasta otro tanto
//   alcance      metros. Hasta la mitad pega entero; de ahi baja, y a esta distancia pega el 30 %. Pasado el doble, la bala no cuenta
//   dano, empuje por bala. empuje: kg m/s, lo que recibe un objeto suelto
//   humo         cuanto humo, 1 = el de la larga
// Los golpes (`golpe` el del clic derecho; `filo`, el del izquierdo en las que no disparan):
//   antes        segundos hasta que pega; dura: hasta que se puede hacer otra cosa; alcance: metros desde los ojos; ancho: radianes que barre; gesto: 'tajo', 'punta' o 'culata'
// De la que se arroja:
//   vuelo        antes: segundos hasta que sale de la mano; v: metros por segundo; gira: vueltas por segundo; dano, empuje
// De las boleadoras (tipo 'bolea'): se mantiene el clic para revolear y se suelta para tirar. Como vuelan esta en src/boleo.js
//   vuelo        minimo: segundos de revoleo antes de poder soltar; carga: hasta la fuerza entera; v0, v1: metros por segundo, flojas y a toda fuerza; giro0, giro1: vueltas por segundo del revoleo; giroAire: las que llevan volando;
//                alza: cuanto se las levanta al soltar (m/s); desvio: radianes que se van al costado si se sueltan a destiempo. Lo justo es cuando pasan por adelante
//   suena        que ruido hace (src/pagina/ruidos.js, todos provisorios): grave: 0 a 1

export const PASOS = { polvora: 'Pólvora', bala: 'Bala', perdigon: 'Perdigones', baqueta: 'Baqueta', cebado: 'Cebado' };

const CULATA = { gesto: 'culata', antes: .22, dura: .75, alcance: 1.55, ancho: .35, dano: 35, empuje: 14 };
export const ARMAS = [
  { id: 'larga', n: 'Larga de un tiro', provisoria: true, tipo: 'fuego', modelo: null, forma: 'larga', mano: { p: [.155, -.185, -.33], r: [.012, .016, 0] }, largo: 1.45, saca: .75, guarda: .5,
    chispa: .085, retro: { dura: .55, atras: .11, sube: .10, vista: .030 }, recarga: [['polvora', 1.9], ['bala', 1.2], ['baqueta', 2.4], ['cebado', 1.8]], balas: 1, dispersion: .0055, alcance: 110, dano: 100, empuje: 11, humo: 1, golpe: CULATA, suena: { grave: .55 } },
  { id: 'corta', n: 'Corta de un tiro', provisoria: true, tipo: 'fuego', modelo: null, forma: 'corta', mano: { p: [.145, -.17, -.50], r: [.010, .012, 0] }, largo: .85, saca: .45, guarda: .35,
    chispa: .065, retro: { dura: .42, atras: .07, sube: .24, vista: .022 }, recarga: [['polvora', 1.7], ['bala', 1.1], ['baqueta', 1.8], ['cebado', 1.5]], balas: 1, dispersion: .016, alcance: 34, dano: 60, empuje: 6, humo: .6, golpe: { ...CULATA, antes: .15, dura: .55, alcance: 1.35, dano: 20, empuje: 8 }, suena: { grave: .2 } },
  { id: 'perdigones', n: 'De perdigones', provisoria: true, tipo: 'fuego', modelo: null, forma: 'perdigones', mano: { p: [.155, -.19, -.34], r: [.012, .016, 0] }, largo: 1.15, saca: .65, guarda: .45,
    chispa: .085, retro: { dura: .65, atras: .14, sube: .15, vista: .042 }, recarga: [['polvora', 1.9], ['perdigon', 1.5], ['baqueta', 2.3], ['cebado', 1.8]], balas: 12, dispersion: .032, alcance: 30, dano: 16, empuje: 1.6, humo: 1.25, golpe: CULATA, suena: { grave: .85 } },
  { id: 'hoja-corta', n: 'Hoja corta', provisoria: true, tipo: 'filo', modelo: null, forma: 'hojaCorta', mano: { p: [.19, -.20, -.44], r: [.35, .16, -.12] }, largo: .85, saca: .3, guarda: .25,
    filo: { gesto: 'tajo', antes: .11, dura: .36, alcance: 1.35, ancho: .8, dano: 30, empuje: 4 }, golpe: { gesto: 'punta', antes: .17, dura: .55, alcance: 1.55, ancho: .12, dano: 55, empuje: 7 } },
  { id: 'hoja-larga', n: 'Hoja larga', provisoria: true, tipo: 'filo', modelo: null, forma: 'hojaLarga', mano: { p: [.22, -.24, -.46], r: [.55, .20, -.10] }, largo: 1.25, saca: .45, guarda: .35,
    filo: { gesto: 'tajo', antes: .18, dura: .55, alcance: 1.9, ancho: 1.3, dano: 50, empuje: 8 }, golpe: { gesto: 'punta', antes: .24, dura: .75, alcance: 2.15, ancho: .12, dano: 70, empuje: 9 } },
  { id: 'asta', n: 'Asta', provisoria: true, tipo: 'filo', modelo: null, forma: 'asta', mano: { p: [.20, -.24, -.30], r: [.05, .05, 0] }, largo: 2.0, saca: .7, guarda: .5,
    filo: { gesto: 'punta', antes: .26, dura: .8, alcance: 2.9, ancho: .10, dano: 75, empuje: 12 }, golpe: { gesto: 'tajo', antes: .34, dura: 1, alcance: 2.5, ancho: 1.5, dano: 30, empuje: 14 } },
  { id: 'arrojadiza', n: 'Arrojadiza', provisoria: true, tipo: 'arroja', modelo: null, forma: 'arrojadiza', mano: { p: [.20, -.19, -.46], r: [.25, .12, -.08] }, largo: .85, saca: .35, guarda: .3,
    vuelo: { antes: .24, dura: .55, v: 17, gira: 2.6, dano: 60, empuje: 6, busca: 1.1 }, golpe: { gesto: 'tajo', antes: .15, dura: .48, alcance: 1.45, ancho: .7, dano: 35, empuje: 6 } },
  { id: 'boleadoras', n: 'Boleadoras', provisoria: true, tipo: 'bolea', modelo: null, forma: 'nada', mano: { p: [.17, -.065, -.54], r: [0, 0, 0] }, largo: .7, saca: .4, guarda: .3,
    vuelo: { minimo: .38, carga: 1.5, v0: 12, v1: 25, giro0: 1.3, giro1: 2.5, giroAire: 2.3, alza: .9, desvio: .062, dura: .45, busca: 1.1 }, golpe: { gesto: 'bola', antes: .2, dura: .6, alcance: 1.75, ancho: .5, dano: 40, empuje: 9 } },
];
