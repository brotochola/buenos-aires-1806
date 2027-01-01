# Backlog

Todo lo que falta hacer en el juego, en orden. Actualizado el 1/1/2027.

- **Cada tarea tiene un número fijo.** Para pedir una, alcanza con "hacé la 5". El número no indica el orden: lo que está más arriba va antes.
- **Acá va solo lo que falta.** Lo que se termina se borra de acá y se cuenta en [DEVLOG.md](DEVLOG.md).
- **Las ideas sueltas,** para algún día, están en [IDEAS.md](IDEAS.md). Pasan acá cuando Facundo decide hacerlas.

## Ahora mismo

| # | Tarea | Está lista cuando |
|---|---|---|
| 79 | **Los túneles, en un teléfono de verdad.** Están en el juego (capítulo 60 del devlog) y se probaron solo en computadora | Se baja, se camina y se sube en el teléfono de Facundo sin trabarse |
| 80 | **Armas en primera persona** (Facundo, 1/1/2027), en la rama `armas`. El sistema anda con piezas provisorias y las boleadoras se pueden probar (capítulo 61 del devlog). Falta poner los modelos de la chuza y las boleadoras, que ya están en `mundo/armas/modelos/`, bajar y adaptar los otros cuatro (85) y pasarlo a `main` | Las armas elegidas están en el juego con su modelo, y Facundo probó cómo se tira y se recarga |
| 62 | **Los árboles cambian de forma con la distancia** (Facundo, en Corrales de Miserere: "queda mal"). El de media distancia no es el de cerca simplificado: es otro, generado con menos ramas. El de lejos es una foto de un solo costado | Propuesto, espera el sí de Facundo: sacar el del medio del de cerca, con las mismas ramas y menos hojas, más grandes, cada una en su lugar; y de lejos, varias fotos alrededor del árbol |
| 53 | **La cara del parroquiano del pañuelo:** la patilla y el pelo salen negros, macizos, a la luz de las velas |
| 57 | **Probar los controles de "Campo"** del panel uno por uno |
| 41 | **El mercado como lo contó Vidal:** se vende en el suelo sobre cueros y desde las carretas, no en ocho mesas con toldo. Los que compran son criados, y a la tarde ya se fue casi todo | Lo que hay a cada hora coincide con Vidal (p. 23) y Gillespie (p. 118) |
| 12 y 13 | **El suelo, y la gente de cerca** | Están más abajo, en la lista |

## Le toca a Facundo

Nada de esto frena el resto, salvo donde se aclara.

| # | Qué | Para qué |
|---|---|---|
| 81 | **Probar las armas provisorias** en "Tiro al blanco" y decir si van los tiempos, el retroceso, el humo y las decisiones que tomé yo ([lista](PLAN.md#cómo-tiene-que-ser-cada-cosa)) | Frena terminar la 80. Cambiar un tiempo o un alcance es tocar un número en `mundo/armas/lista.js` |
| 84 | **Probar las boleadoras** en "Tiro al blanco" (F y después 8) y decir si va la idea: revolear, soltar a tiempo, enredar y salir a buscarlas | Los números están en `vuelo`, en `mundo/armas/lista.js` |
| 85 | **Aprobar y bajar los cuatro modelos libres.** Sketchfab pide cuenta. Todos son CC BY 4.0: [fusil](https://sketchfab.com/3d-models/charleville-model-1777-musket-5fe8c3aa1a454d559e768f1556950082) de Nitropunch (16,5 MB), [pistola](https://sketchfab.com/3d-models/m1772-flintlock-fd86a36f5b8748eb98da1f3df7dda85f) de Tidvis (65,6 MB), [trabuco](https://sketchfab.com/3d-models/blunderbuss-dabef1eda0e845efbbe3216cc07376f9) de Dak Attack (44,5 MB) y [cuchillo](https://sketchfab.com/3d-models/the-spanish-knife-belduk-1e397659bb944a7db05129655be7af08) de stasbelyk13 (27,2 MB) | Frena la 80. Se adaptan con `blender/armas/adaptar.py` |
| 70 | **Mirar en el juego los animales, las plantas y el pasto,** y decir qué no va. Hay cosas que decidí yo: qué flores van en las macetas además del clavel y la rosa (caléndula y salvia), y que las quintas tengan solo cebolla y habas, porque sacamos el repollo y la lechuga | Ya está publicado: lo que no te guste se corrige |
| 71 | **Decir qué hacemos con los que no nombraste:** chancho rosado, oveja esquilada, oveja con cuernos, gato, y la rosa trepadora | Están solo en [las páginas de prototipos](../prototipos/index.html). Si no van, se borran |
| 72 | **Apagar GitHub Pages** en el repo (Settings → Pages), o dejar ahí un cartel que mande a la dirección nueva | El juego ya no arranca en la dirección vieja: los hilos piden cabeceras que ahí no se pueden poner |
| 37 | **Mirar las sombras y las orillas nuevas,** y decir si van. Si con el panel encontrás valores que te gustan más, tocá "Copiar" y pasá el texto | Ya está publicado: lo que no te guste se corrige |
| 45 | **Decidir si la ropa con física pasa al juego.** Se mira en [el editor de personajes](../mundo/vida/personajes.html), con las tres mujeres y los dos de poncho caminando, y la solapa Ropa. Cuesta 0,19 ms de CPU por mujer y 0,16 por poncho: cuatro veces menos que cuando la viste (capítulo 55 del devlog) | Si va, se hace para los de cerca, en el hilo de física, y con las camisas, los chalecos y el rebozo atado del editor, que ahí están arreglados. El saco (22) todavía no tiene física |
| 5 | **Escuchar [la guitarra](../recursos/sonido/guitarra.mp3)** y decir si va | Frena la 9. Vidal cuenta que se tocaban yaravíes, lentos y tristes, así que quizás haya que rehacerla |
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
| 77 | **Entrar al Cabildo** ([ficha con fuentes](referencias/cabildo.md)): la planta baja, cuarto por cuarto, y la Sala Capitular | Se recorre por dentro, y al túnel se baja por el calabozo y no desde la puerta |
| 78 | **La mina de julio de 1806,** la de Sentenach, sin ingleses a la vista. Va después de la 77 | Se baja desde la casa alquilada y se ve a medio cavar |
| 82 | **Manos y brazos en primera persona.** Hoy el arma se ve sola, y en la recarga la pólvora y la bala flotan. Va después de la 80 | Las dos manos sostienen cada arma y hacen los pasos de la recarga |
| 83 | **Sonidos definitivos de las armas.** Los de hoy están hechos por código y son provisorios | Facundo los escuchó y dijo que van |

## Para arreglar

| # | Qué se ve mal | Está listo cuando |
|---|---|---|
| 21 | **Los pies del personaje se deslizan** al arrancar y al frenar | Cada pie queda clavado mientras pisa |
| 22 | **El saco se infla atrás** al saltar | Cae como tela también en el aire |
| 23 | **La gente de la plaza camina con los pasos viejos** | Usa las mismas capturas de movimiento que el personaje |
| 24 | **Aduana, Coliseo, Consulado y Casa de la Virreina,** sin comparar con imágenes | Se corrigieron mirando las imágenes de la tarea 7 |
| 25 | **Pueden quedar franjas finas que vibran** en paredes de la plaza | Facundo recorre la plaza y no ve ninguna. Si ve una, sirve una captura |
| 30 | **Ningún jinete revolea el lazo** en Miserere, como en la lámina de Vidal | Uno tiene el brazo en alto y el lazo girando |
| 31 | **Las paredes de la pulpería de campo,** por dentro, tienen manchas cuadradas de revoque caído | Las manchas tienen bordes irregulares, como en la plaza |

## Para confirmar con fuentes

| # | Duda | Qué hay hoy en el juego |
|---|---|---|
| 26 | **Cinco nombres de calles:** Del Rosario, San Miguel, San Juan, San Cosme y Monserrat | Están en los carteles, sin una fuente firme de 1806 ([detalle](referencias/carteles.md)) |
| 27 | **San Ignacio:** si ya tenía la segunda torre | La del sur es de 1686. La fecha de la otra no apareció |
| 28 | **La orilla del río:** dónde estaba | El agua está de 25 a 55 m más cerca que en el mapa. Moverla obliga a rehacer la playa ([detalle](../mundo/mapa/DIFERENCIAS.md)) |

## Propuestas sin respuesta

Las propuso Claude. No se hacen hasta que Facundo diga que sí.

| # | Propuesta |
|---|---|
| 73 | **Que no se note dónde termina el pasto.** Llega a 58 metros, y más allá el piso se ve más marrón. Propongo pintar el piso de lejos con el color del pasto que le toca, que no cuesta casi nada, en vez de llevar el pasto más lejos |
| 75 | **Que los rebozos y los ponchos no se atraviesen a sí mismos.** Al caminar la tela se cruza en los pliegues y se ven manchas oscuras chiquitas. Ahora que la cuenta es barata, hay lugar para calcular el choque de la tela contra sí misma |
| 74 | **Borrar los animales de la versión anterior** de `mundo/vida/` (buey, caballo, burro, perro, jinete y `lejos.bin`). El juego ya no los usa |
| 29 | **Que el mapa dibuje el recorrido** por las calles hasta la marca, como en el GTA |
| 48 | **Mucha gente con caras distintas,** hechas en el editor: una sola malla para todos, y los rasgos de cada uno guardados en una textura. Se prueba primero en el editor, con 50 o 100 personas. Antes, Facundo elige qué caras van y hasta qué distancia sirve cada nivel de la solapa Medir |
| 49 | **Viejos y barbas en el editor:** pieles con arrugas y barba. Los cuerpos, las pieles y los pelos de hombre ya están, pero la edad todavía cambia solo la forma de la cara |

## Cómo se mantiene

1. **Un pedido nuevo** entra acá apenas Facundo lo dice, con el número siguiente. El próximo es el **84**. Los números no se reciclan.
2. **Al empezar una tarea,** pasa a "Ahora mismo".
3. **Al terminarla y estar en `main`,** se borra de acá y se cuenta en el devlog. Si queda algo a medias, eso es una tarea nueva.
4. **Las reglas y las decisiones ya tomadas** están en [PLAN.md](PLAN.md).
