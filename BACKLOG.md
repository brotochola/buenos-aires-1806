# Backlog

Todo lo que falta hacer en el juego, en orden. Actualizado el 30/12/2026.

- **Cada tarea tiene un número fijo.** Para pedir una, alcanza con "hacé la 5". El número no indica el orden: lo que está más arriba va antes.
- **Acá va solo lo que falta.** Lo que se termina se borra de acá y se cuenta en [DEVLOG.md](DEVLOG.md).
- **Las ideas sueltas,** para algún día, están en [IDEAS.md](IDEAS.md). Pasan acá cuando Facundo decide hacerlas.

## Ahora mismo

Nada en curso.

## Le toca a Facundo

Nada de esto frena el resto, salvo donde se aclara.

| # | Qué | Para qué |
|---|---|---|
| 4 | **Decir cuántos cuadros por segundo da en tu notebook.** Se prende en Ajustes, o con la T. Vistas: "El mercado", "San Francisco", "Camino Real", "Pulpería de campo", y adentro de la pulpería de la plaza, de noche | Saber si hay que aligerar antes de sumar cosas. Desde la nube no se puede medir |
| 5 | **Escuchar [la guitarra](sonido/guitarra.mp3)** y decir si va | Frena la 9. Vidal cuenta que se tocaban yaravíes, lentos y tristes, así que quizás haya que rehacerla |
| 6 | **Elegir entre las 17 plantas** para patios, puertas y balcones | Frena la 18. Las opciones no están en el repo: hay que volver a mostrarlas |
| 7 | **Subir imágenes de época** de la Aduana Vieja, el Coliseo, el Consulado y la Casa de la Virreina | Frena la 24. Se hicieron con descripciones escritas, porque desde la nube no se abren las fotos |

## Lo próximo, en este orden

| # | Tarea | Está lista cuando |
|---|---|---|
| 9 | **Que suene la guitarra** | Sale del payador, en loop y sin voz, y se oye más fuerte al acercarse |
| 10 | **Campo más vivo** | Se puede hablar con los que van por el camino, los perros ladran, los sembrados tienen más detalle, y en la pulpería de campo hay naipes o guitarra |
| 11 | **Entrar a los ranchos** | Se entra al menos a uno, con sus cosas adentro |
| 12 | **Piso con huellas** | Hay huellas de carreta, senderos pisados y barro al pie de las paredes, y yuyos escaneados en lugar del pasto pintado |
| 13 | **Gente mejor de cerca** | La ropa tiene arrugas, costuras y mugre, hay más caras, y los jinetes no parecen de jean |
| 14 | **Gauchos de la época** | Los hay a pie y a caballo, como en la [pintura de Pueyrredón](referencias/pueyrredon-un-alto-en-la-pulperia-c1860.jpg), con ropa de 1806 |
| 15 | **Cámara** | Hay polvo a contraluz, brillo leve y más contraste, y el fondo se desenfoca al conversar |
| 16 | **Gente en las calles alejadas de la plaza** | Al caminar por el centro no se siente vacío |
| 17 | **Tertulia en una casa rica** | Se entra a una sala con velas y gente que baila minué |
| 18 | **Plantas** en patios, puertas y balcones | Están puestas las que eligió Facundo (tarea 6) |
| 19 | **Muelle de piedra y Alameda** | El muelle está al norte del Fuerte, y la Alameda tiene ombúes chicos y bancos de ladrillo |
| 20 | **Dados o taba en la pulpería** | Hay parroquianos que juegan a algo más que los naipes |

## Panel, sombras y orillas

Pedido de Facundo del 30/12/2026. El plan completo, con lo que se midió, está en [planes/ajustes-sombras-orillas.md](planes/ajustes-sombras-orillas.md). Va en la rama `ajustes-sombras-orillas` y espera su visto bueno.

| # | Tarea | Está lista cuando |
|---|---|---|
| 31 | **Panel con todos los parámetros** de sombras, imagen, gente y campo | Cada control cambia lo que dice sin recargar, y al lado se ve cuánto suma o resta en la placa |
| 32 | **Que la sombra no vaya a los saltos** | Acompaña al cuerpo al caminar y al correr, y Facundo eligió cada cuánto se redibuja |
| 33 | **Un mapa de sombras para lo quieto y otro para lo que se mueve** | Se probó contra la 32, y queda solo si ahorra 1 ms o se ve mejor al mismo costo |
| 34 | **Sacar los triángulos de las orillas** | Se recorre el zanjón del sur sin ver uno, y los pies apoyan bien |
| 35 | **Orillas como en las [fotos](referencias/zanjones.md)** | Facundo compara cuatro capturas con las fotos y le cierran, sin sumar más de 1 ms |
| 36 | **Elegir los valores de cada calidad** con el panel | Los números que pasó Facundo son las calidades del juego |

## Para arreglar

| # | Qué se ve mal | Está listo cuando |
|---|---|---|
| 21 | **Los pies del personaje se deslizan** al arrancar y al frenar | Cada pie queda clavado mientras pisa |
| 22 | **El saco se infla atrás** al saltar | Cae como tela también en el aire |
| 23 | **La gente de la plaza camina con los pasos viejos** | Usa las mismas capturas de movimiento que el personaje |
| 24 | **Aduana, Coliseo, Consulado y Casa de la Virreina,** sin comparar con imágenes | Se corrigieron mirando las imágenes de la tarea 7 |
| 25 | **Pueden quedar franjas finas que vibran** en paredes de la plaza | Facundo recorre la plaza y no ve ninguna. Si ve una, sirve una captura |
| 30 | **Ningún jinete revolea el lazo** en Miserere, como en la lámina de Vidal | Uno tiene el brazo en alto y el lazo girando |

## Para confirmar con fuentes

| # | Duda | Qué hay hoy en el juego |
|---|---|---|
| 26 | **Cinco nombres de calles:** Del Rosario, San Miguel, San Juan, San Cosme y Monserrat | Están en los carteles, sin una fuente firme de 1806 ([detalle](referencias/carteles.md)) |
| 27 | **San Ignacio:** si ya tenía la segunda torre | La del sur es de 1686. La fecha de la otra no apareció |
| 28 | **La orilla del río:** dónde estaba | El agua está de 25 a 55 m más cerca que en el mapa. Moverla obliga a rehacer la playa ([detalle](mapa/DIFERENCIAS.md)) |

## Propuestas sin respuesta

Las propuso Claude. No se hacen hasta que Facundo diga que sí.

| # | Propuesta |
|---|---|
| 29 | **Que el mapa dibuje el recorrido** por las calles hasta la marca, como en el GTA |

## Cómo se mantiene

1. **Un pedido nuevo** entra acá apenas Facundo lo dice, con el número siguiente. El próximo es el **37**. Los números no se reciclan.
2. **Al empezar una tarea,** pasa a "Ahora mismo".
3. **Al terminarla y estar en `main`,** se borra de acá y se cuenta en el devlog. Si queda algo a medias, eso es una tarea nueva.
4. **Las reglas y las decisiones ya tomadas** están en [PLAN.md](PLAN.md).
