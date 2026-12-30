# Plan

Acá queda anotado todo lo que se pidió, en orden, y en qué estado está. Lo que es solo una idea para algún día va en [IDEAS.md](IDEAS.md). Lo ya hecho se cuenta en [DEVLOG.md](DEVLOG.md).

Reglas que valen siempre: aspecto realista (nada de low poly), sin agua ni charcos en el piso (los arroyos sí llevan agua, pedido del 30/12/2026), sin SharedArrayBuffer ni cabeceras COOP/COEP, sin ingleses, voces ni movimiento de bocas por ahora.

## Hecho hace poco
- [x] Sacar del todo el cuadro de Vidal de la app
- [x] Tercera persona, con cambio a primera (V o la rueda)
- [x] Luz que rebota, calculada para los cuatro momentos
- [x] Río con olas, el *Justina* y la flota; playa con toscas, juncos, casitas, lavanderas y pescadores
- [x] Pulpería del centro: edificio, muebles, velas, abierta de noche y cerrada de día. Se puede entrar
- [x] Devolver al Cabildo las piezas que flotaban sobre la casa de al lado (reloj, pilares de la torre, escudo, puertas, vigas, patio)
- [x] Que el personaje camine y corra bien, sin que la ropa haga cosas raras. Falta: que los pies no deslicen al arrancar y frenar, y llevar estos pasos a la gente de la plaza
- [x] Que el personaje salte bien: impulso, vuelo y caída, parado y corriendo. Falta: que el ruedo del saco no se infle atrás en el aire

- [x] Que el centro sea el del mapa: calles, manzanas y casas de `mapa.json`, iglesias en su vereda y edificios con nombre
- [x] Edificios con nombre, según lo que describen las fuentes: Aduana Vieja, Coliseo Provisional, Casa de la Virreina, Consulado, Colegio, Ranchería
- [x] Acortar el camino: 1 km del fin de la ciudad a Miserere y 1,5 km de ahí a Flores. Pedido de Facundo: "se me hace muy largo"
- [x] Plaza y capilla de Flores, aunque en julio de 1806 no estaban
- [x] Arreglar cómo se veía el vado del zanjón
- [x] Que Miserere y el Camino Real se parezcan a las pinturas de época, con gente que vende y carretas paradas
- [ ] Compararlos con *South Matadero* y *Travelling Waggon in a Pantano*, de Vidal, cuando se puedan abrir
- [ ] Compararlos con las fotos de época, que desde la nube no se pudieron abrir ([`referencias/edificios.md`](referencias/edificios.md))
- [ ] Lo que queda del centro: la orilla del río (en el juego está de 25 a 55 m más cerca que en el mapa), y gente en las calles alejadas de la plaza

- [x] **Mapa a pantalla completa con la M, para marcar a dónde ir, y brújula arriba, en español.** Pedido de Facundo: "como en el gta"
- [ ] Que el mapa muestre por qué calles llegar a la marca (idea, no pedido)
- [x] **Carteles de calles y de puntos de interés**, aunque no hubiera en la época: tablillas de madera en las esquinas, carteles y muestras en los edificios, postes con flechas en el campo ([`referencias/carteles.md`](referencias/carteles.md))
- [ ] Confirmar los nombres dudosos de cinco calles con un plano de la época

**Regla nueva (Facundo): antes de modelar algo de cero, buscar si ya existe un modelo libre y adaptarlo.** Catálogos en `blender/pulperia/baja.py`.

- [x] **Camino Real hasta Flores, primer tramo**: se camina desde la plaza hasta el pago de Flores, con quintas, chacras, ranchos, cercos, corrales, arroyos y zanjones con agua, vados, puentes, vacas, carretas y jinetes. Sale del mapa (`mapa/mapa.json`). Pedido de Facundo: "arrancá también por el camino real hasta flores, y todo lo rural de los alrededores. y los arroyos"

## Después, en este orden
1. **Piso**: huellas de carreta, senderos pisados, barro al pie de las paredes; yuyos escaneados en lugar del pasto pintado
2. **Gente de cerca**: arrugas, costuras y mugre en la ropa; más caras; jinetes sin aspecto de jean
3. **Cámara**: polvo a contraluz, brillo leve, más contraste y fondo desenfocado al conversar
4. **Pulpería.** El primer modelo se descartó: estaba hecho de memoria y era feo. Se rehizo a partir de fuentes (inventarios, planos y pinturas):
   - [x] **La del centro:** en una esquina, con puerta a las dos calles y poste esquinero. La reja en el mostrador casi no aparece en los inventarios
   - [x] **La de campo, por afuera:** hay tres en los caminos, con galería de tejas y un trapo de color en la punta de una caña. De noche tienen faroles en la galería.
   - [x] **La de campo, por adentro:** se entra de día y de noche. Mostrador de adobe sin reja, estantes con tinajas, barriles, mesa y el pulpero
   - [x] **De noche está abierta,** con las velas prendidas. **De día está cerrada.** (Antes la idea era verlo llegar y prender las velas de a una; se simplificó porque el juego no tiene ciclo de día y noche)
   - [x] El pulpero detrás del mostrador, en mangas de camisa
   - [x] Parroquianos: tres a los naipes, uno acodado que toma y uno que escucha
   - [ ] Que se pueda hablar con ellos, y que jueguen también a los dados o a la taba
   - [x] Un payador con guitarra. Todavía no canta: solo toca
   - [ ] Música de guitarra en loop, sin voz. O una grabación libre o una compuesta para el juego en el estilo de la época. Suena desde la guitarra: más fuerte al acercarse. Hay un primer loop en `sonido/guitarra.mp3`, sin conectar y sin opinión de Facundo; según Vidal se tocaban yaravíes, lentos y tristes, así que quizás haya que rehacerlo
   - [x] Adentro: mostrador, estantes con yerba, tabaco, aguardiente, telas y herramientas
   - Investigación: [`referencias/pulperia.md`](referencias/pulperia.md)
   - Ojo con las fechas: el acordeón se inventó en 1829, así que en 1806 no va. Guitarra sí. Revisar qué se tocaba de verdad en 1806 (el cielito y la vidalita podrían ser un poco posteriores)
   - Fuente que pasó Facundo: https://actosenlaescuela.com/vida-en-buenos-aires-en-1810/
5. **Tertulia** en una casa rica, con sala, velas y gente bailando minué (del mismo texto; para cuando se pueda entrar a las casas)
6. **Hacia el oeste**: todo lo que había al alejarse del centro, hasta San José de Flores con su plaza y su capilla
   - **Tiene que verse como [esta pintura](referencias/pueyrredon-un-alto-en-la-pulperia-c1860.jpg)** (Prilidiano Pueyrredón, *Un alto en la pulpería*, hacia 1860), que a Facundo le encanta: camino de tierra naranja en curva, lomadas verdes, nubes altas, una carreta con toldo de cuero y bueyes, la pulpería blanca con alero de tejas y revoque caído, cercos de cactus y vacas a lo lejos
   - **Gauchos de la época,** a pie y a caballo, como los de la pintura. Ojo: es de unos cincuenta años después, así que la ropa hay que ajustarla a 1806
   - Manzana por manzana según el [plano de la defensa](referencias/manzanas.json): edificadas, con huerta o chacra, y plazas
   - [x] Quintas con cercos de tuna, chacras de trigo, vacas y caballos, pampa, Miserere, el arroyo Maldonado y Flores
   - Mapa que pasó Facundo: https://juegosdehistoria.blogspot.com/2012/07/invasiones-inglesas-buenos-aires.html
   - **Falta en el campo:** hablar con los que van por el camino, perros que ladran, sembrados con más detalle, naipes o guitarra en la pulpería y entrar a los ranchos
7. **Plantas** en patios, puertas y balcones. Falta que Facundo elija de las 17 que se le mostraron
8. Muelle de piedra al norte del Fuerte, y la Alameda con sus ombúes chicos y bancos de ladrillo

## Más adelante
Bandera inglesa en el Fuerte (estaba en julio de 1806), soldados, sonido, voces, entrar a las casas, el *Justina* varado el 12 de agosto.
