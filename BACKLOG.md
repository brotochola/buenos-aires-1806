# Backlog

Todo lo que falta hacer en el juego, en orden. Actualizado el 30/12/2026.

- **Cada tarea tiene un número fijo.** Para pedir una, alcanza con "hacé la 5". El número no indica el orden: lo que está más arriba va antes.
- **Acá va solo lo que falta.** Lo que se termina se borra de acá y se cuenta en [DEVLOG.md](DEVLOG.md).
- **Las ideas sueltas,** para algún día, están en [IDEAS.md](IDEAS.md). Pasan acá cuando Facundo decide hacerlas.

## Ahora mismo

**En la rama `optimizar`:** más velocidad y más realismo, siguiendo [este plan](planes/optimizar-y-realismo.md).

| # | Tarea | Está lista cuando |
|---|---|---|
| 40 | **Alta a 60 cuadros en todos lados,** con 400 personas en la GTX 1650, sin perder calidad. Incluye la 38 y la 39 | Las cinco vistas que se miden dan 60 y la placa usa menos de 16 ms |
| 50 | **Menos dibujos por cuadro.** Hoy el puente pide 1.108 y el mercado 901. Las manzanas, los edificios, las casas del campo y las piedras se juntan en lotes, y los cambios de modelo se funden. El plan está en [velocidad y noche](planes/velocidad-y-noche.md) | Puente y mercado en 500 o menos, y el hilo de dibujo en 8 ms |
| 51 | **Faroles que respetan las paredes.** Hoy un farol ilumina el patio de atrás de una casa, y nadie hace sombra con esa luz. Va cuando el día esté en 60. Mismo plan que la 50 | De noche, un farol no pasa una pared, y la peor vista sigue en 60 |
| 52 | **Que la pantalla no se congele al cargar.** Unos 10 segundos quieta mientras la placa prepara los materiales. Una idea: no mostrar la gente hasta que estén listos |
| 53 | **La cara del parroquiano del pañuelo:** la patilla y el pelo salen negros, macizos, a la luz de las velas |
| 54 | **El cuello del buey se abre** cuando baja la cabeza. Con eso arreglado, los animales pueden ir en pocos dibujos |
| 55 | **El cuello del burro, y recado en vez de montura** de vaquero |
| 56 | **La lechuga se ve más oscura de cerca que de lejos** |
| 57 | **Probar los controles de "Campo"** del panel uno por uno |
| 58 | **Que la luz de los faroles de mano no atraviese las paredes.** Los de la calle ya no lo hacen |
| 41 | **El mercado como lo contó Vidal:** se vende en el suelo sobre cueros y desde las carretas, no en ocho mesas con toldo. Los que compran son criados, y a la tarde ya se fue casi todo | Lo que hay a cada hora coincide con Vidal (p. 23) y Gillespie (p. 118) |
| 12 y 13 | **El suelo, y la gente de cerca** | Están más abajo, en la lista |

## Le toca a Facundo

Nada de esto frena el resto, salvo donde se aclara.

| # | Qué | Para qué |
|---|---|---|
| 37 | **Mirar las sombras y las orillas nuevas,** y decir si van. Si con el panel encontrás valores que te gustan más, tocá "Copiar" y pasá el texto | Frena pasar la rama a `main` |
| 5 | **Escuchar [la guitarra](sonido/guitarra.mp3)** y decir si va | Frena la 9. Vidal cuenta que se tocaban yaravíes, lentos y tristes, así que quizás haya que rehacerla |
| 7 | **Subir imágenes de época** de la Aduana Vieja, el Coliseo, el Consulado y la Casa de la Virreina | Frena la 24. Se hicieron con descripciones escritas, porque desde la nube no se abren las fotos |

## Lo próximo, en este orden

| # | Tarea | Está lista cuando |
|---|---|---|
| 9 | **Que suene la guitarra** | Sale del payador, en loop y sin voz, y se oye más fuerte al acercarse |
| 11 | **Entrar a los ranchos** | Se entra al menos a uno, con sus cosas adentro |
| 12 | **Piso con huellas** | Hay huellas de carreta, senderos pisados y barro al pie de las paredes, y yuyos escaneados en lugar del pasto pintado |
| 13 | **Gente mejor de cerca** | La ropa tiene arrugas, costuras y mugre, hay más caras, y los jinetes no parecen de jean |
| 14 | **Gauchos de la época** | Los hay a pie y a caballo, como en la [pintura de Pueyrredón](referencias/pueyrredon-un-alto-en-la-pulperia-c1860.jpg), con ropa de 1806 |
| 15 | **Cámara** | Hay polvo a contraluz, brillo leve y más contraste, y el fondo se desenfoca al conversar |
| 16 | **Gente en las calles alejadas de la plaza** | Al caminar por el centro no se siente vacío |
| 17 | **Tertulia en una casa rica** | Se entra a una sala con velas y gente que baila minué |
| 19 | **Muelle de piedra y Alameda** | El muelle está al norte del Fuerte, y la Alameda tiene ombúes chicos y bancos de ladrillo |
| 20 | **Dados o taba en la pulpería** | Hay parroquianos que juegan a algo más que los naipes |

## Para arreglar

| # | Qué se ve mal | Está listo cuando |
|---|---|---|
| 21 | **Los pies del personaje se deslizan** al arrancar y al frenar | Cada pie queda clavado mientras pisa |
| 22 | **El saco se infla atrás** al saltar | Cae como tela también en el aire |
| 23 | **La gente de la plaza camina con los pasos viejos** | Usa las mismas capturas de movimiento que el personaje |
| 38 | **El mercado y el arco van a 40 o 48 cuadros** en Alta y Media, en una GTX 1650. Pesan los materiales finos y la gente de cerca | Media da 60 en las dos vistas |
| 39 | **Un tirón de un décimo de segundo** la primera vez que aparece algo nuevo en el campo | Corriendo un minuto no hay ningún cuadro de más de 40 ms |
| 24 | **Aduana, Coliseo, Consulado y Casa de la Virreina,** sin comparar con imágenes | Se corrigieron mirando las imágenes de la tarea 7 |
| 25 | **Pueden quedar franjas finas que vibran** en paredes de la plaza | Facundo recorre la plaza y no ve ninguna. Si ve una, sirve una captura |
| 30 | **Ningún jinete revolea el lazo** en Miserere, como en la lámina de Vidal | Uno tiene el brazo en alto y el lazo girando |
| 31 | **Las paredes de la pulpería de campo,** por dentro, tienen manchas cuadradas de revoque caído | Las manchas tienen bordes irregulares, como en la plaza |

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

1. **Un pedido nuevo** entra acá apenas Facundo lo dice, con el número siguiente. El próximo es el **59**. Los números no se reciclan.
2. **Al empezar una tarea,** pasa a "Ahora mismo".
3. **Al terminarla y estar en `main`,** se borra de acá y se cuenta en el devlog. Si queda algo a medias, eso es una tarea nueva.
4. **Las reglas y las decisiones ya tomadas** están en [PLAN.md](PLAN.md).
