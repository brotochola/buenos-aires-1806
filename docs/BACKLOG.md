# Backlog

Todo lo que falta hacer en el juego, en orden. Actualizado el 1/1/2027.

- **Cada tarea tiene un número fijo.** Para pedir una, alcanza con "hacé la 5". El número no indica el orden: lo que está más arriba va antes.
- **Acá va solo lo que falta.** Lo que se termina se borra de acá y se cuenta en [DEVLOG.md](DEVLOG.md).
- **Las ideas sueltas,** para algún día, están en [IDEAS.md](IDEAS.md). Pasan acá cuando Facundo decide hacerlas.

## Ahora mismo

| # | Tarea | Está lista cuando |
|---|---|---|
| 80 | **Las habas cambian de forma al alejarse un metro** (Facundo, en una quinta del vado). Arreglado, junto con las demás plantas bajas (capítulo 61 del devlog). Ya está publicado | Facundo lo mira y dice que sí |
| 122 | **La historia: llegar de Tucumán, alquilar un cuarto y juntar naranjas** (Facundo, 2/1/2027). Está jugable en [su página](../prototipos/historia.html) (capítulo 116 del devlog). Falta que Facundo la pruebe y después pasarla al juego, con el calendario y la memoria que arma la tarea de los vecinos que hablan | Se juega de punta a punta dentro del juego |
| 105 | **Medir cuánto cuestan los ranchos nuevos,** con placa de video (capítulo 93 del devlog). Ya están publicados y a Facundo le gustaron | Están los números de antes y de después, en el devlog |
| 107 | **Medir cuánto cuestan las quintas nuevas,** con placa de video. Son 1.345 casas de material contra 628, y 588 mil triángulos contra 157 mil (capítulo 94 del devlog). A Facundo le gustaron; de la fluidez no dijo nada | Están los números de antes y de después, en el devlog |
| 130 | **Medir cuánto cuestan los vecinos de la calle,** con placa de video (capítulo 121 del devlog): los milisegundos del dibujo en San José, con 140 personas | Están los números de antes y de después, en el devlog |
| 119 | **Medir cuánto cuestan las esquinas redondas,** con placa de video (capítulo 114 del devlog): en la plaza, en una calle del centro y en una quinta | Están los números de antes y de después, en el devlog |
| 117 | **Medir cuánto cuesta trepar, caer y chocarse** (capítulos 110 y 112 del devlog), con placa de video | Están los números de antes y de después, en el devlog |
| 118 | **Medir cuánto cuestan las gaviotas de la costa y los cuerpos de los animales,** con placa de video (capítulo 113 del devlog). Hay 706 gaviotas donde había 28 | Están los números de antes y de después, en el devlog |
| 120 | **Medir cuánto cuestan el puerto y la espuma** (capítulo 115 del devlog), con placa de video | Están los números de antes y de después, en el devlog |
| 121 | **Hablar con la gente del puerto y que se oigan los remos.** Los cargadores, los que manejan las carretillas y los pasajeros todavía no conversan. El sonido de los remos está en la lista (`bote`), sin usar | Se conversa con ellos, y los botes se oyen al acercarse |
| 123 | **Medir cuánto cuestan las charlas de los vecinos** (capítulo 119 del devlog), con placa de video | Están los números de antes y de después, en el devlog |
| 114 | **Que el ombú cueste menos de cerca** (Facundo: "por ahora dejalo así"). Parado a 28 metros, él solo le lleva a la placa 1 milisegundo de los 9,2 del cuadro. Son 28.900 triángulos, y a esa distancia se dibuja entero. Al sauce, al naranjo y a los duraznos ya se les hizo una versión de media distancia; el ombú no la tiene (capítulo 108 del devlog) | En el mismo lugar cuesta bastante menos, medido con `node pruebas/placa.mjs`, y no se nota el cambio |
| 113 | **La parra, el jazmín, la madreselva y el clavel se oscurecen al alejarse.** En su foto de hojas (`mundo/plantas/hojas.webp`) los huecos entre hoja y hoja son negros, y de lejos se mezclan con el verde. Es lo mismo que les pasaba a los árboles (capítulo 108 del devlog) | De lejos tienen el mismo color que de cerca |
| 57 | **Probar los controles de "Campo"** de la depuración (T, Dibujo) uno por uno |
| 13 | **La gente de cerca** | Está más abajo, en la lista |

## Le toca a Facundo

Nada de esto frena el resto, salvo donde se aclara.

| # | Qué | Para qué |
|---|---|---|
| 70 | **Mirar en el juego los animales, las plantas y el pasto,** y decir qué no va. Hay cosas que decidí yo: qué flores van en las macetas además del clavel y la rosa (caléndula y salvia), y que las quintas tengan solo cebolla y habas, porque sacamos el repollo y la lechuga | Ya está publicado: lo que no te guste se corrige |
| 71 | **Decir qué hacemos con los que no nombraste:** chancho rosado, oveja esquilada, oveja con cuernos, gato, y la rosa trepadora | Están solo en [las páginas de prototipos](../prototipos/index.html). Si no van, se borran |
| 72 | **Apagar GitHub Pages** en el repo (Settings → Pages), o dejar ahí un cartel que mande a la dirección nueva | El juego ya no arranca en la dirección vieja: los hilos piden cabeceras que ahí no se pueden poner |
| 37 | **Mirar las sombras y las orillas nuevas,** y decir si van. Si en la depuración encontrás valores que te gustan más, tocá "Copiar" y pasá el texto | Ya está publicado: lo que no te guste se corrige |
| 5 | **Escuchar [los sonidos](../prototipos/sonidos.html)** y decir cuáles no van. Los primeros 45 ya te gustaron; los otros 81 no los escuchó nadie | Ya están en el juego: lo que no te guste se saca |
| 7 | **Subir imágenes de época** de la Aduana Vieja, el Coliseo, el Consulado y la Casa de la Virreina | Frena la 24. Se hicieron con descripciones escritas, porque desde la nube no se abren las fotos |

## Lo próximo, en este orden

| # | Tarea | Está lista cuando |
|---|---|---|
| 112 | **Los sonidos que faltan** (Facundo): la carreta en el vado, la llama de la antorcha y el cuarto cerrado, sin grabación que sirva en la [lista entera](referencias/sonidos.md). Y el aguatero y los centinelas, que tienen sonido pero no están en el juego (capítulo 105 del devlog) | Están las tres grabaciones, y está medido lo que cuesta todo en la computadora de Facundo |
| 125 | **Ponerles voz a las charlas de los vecinos** (Facundo: "después les ponemos audio, por ahora no"). Son 124 charlas, en `recursos/dichos/charlas.txt` | Se los oye hablar mientras se lee el texto |
| 126 | **La bandera del Fuerte según el día.** Hoy es siempre la española, pero del 28 de junio al 12 de agosto flameó la inglesa | Cambia con la fecha, sin que se note |
| 127 | **Que los vecinos se acuerden de lo que uno les hizo,** además de lo que hablaron: si les pateó la fruta o los llevó por delante. El lugar para guardarlo ya está en `src/pagina/memoria.js` | Al hablarles después, lo mencionan |
| 11 | **Entrar a los ranchos** donde vive gente. Hoy se entra solo a las taperas, que están vacías (capítulo 93 del devlog) | Se entra al menos a uno, con sus cosas adentro |
| 13 | **Gente mejor de cerca** | La ropa tiene arrugas, costuras y mugre, y hay más caras |
| 14 | **Gauchos de la época** | Los hay a pie y a caballo, como en la [pintura de Pueyrredón](referencias/pueyrredon-un-alto-en-la-pulperia-c1860.jpg), con ropa de 1806 |
| 17 | **Tertulia en una casa rica** ([cómo era la sala](referencias/plaza-y-comercio.md)) | Se entra a una sala con velas y gente que baila minué |
| 19 | **Muelle de piedra y Alameda** ([la Alameda en los cuadros](referencias/plaza-y-comercio.md)) | El muelle está al norte del Fuerte, y la Alameda tiene ombúes chicos y bancos de ladrillo |
| 78 | **La mina de julio de 1806,** la de Sentenach, sin ingleses a la vista | Se baja desde la casa alquilada y se ve a medio cavar |
| 83 | **Jugar a la taba uno mismo:** tirar y apostar. Lo propuso Claude; hoy se mira jugar a otros | Uno se para en la raya, tira, y gana o pierde la apuesta |
| 44 | **La sombra del sol en varios mapas,** de cerca a lejos. Hoy es uno solo de 4096 puntos que cubre 190 m, y con lo quieto guardado cuesta 1,5 ms de placa en el mercado | Medido contra el mapa único: queda si baja la placa, o si cuesta lo mismo y la sombra de cerca se ve más nítida |

## La ciudad, según los cuadros y los libros

Anotado el 1/1/2027 a pedido de Facundo. **No se empieza ninguna hasta que él lo diga.** El orden es el que propone Claude. De dónde sale cada cosa, con la lámina del empedrado, está en [plaza-y-comercio.md](referencias/plaza-y-comercio.md).

| # | Tarea | Está lista cuando |
|---|---|---|
| 91 | **El empedrado, donde estaba** (Facundo). Hoy la piedra rodea la Recova y pasa por abajo del arco. Del lado del Fuerte va en una faja bajo el mercado, separada de la Recova; abajo del arco va barro con huellas. Del lado del Cabildo queda como está | Desde el lugar de Vidal, las vendedoras están sobre piedra y el borde se ve neto, como en su lámina |
| 131 | **Más cosas de la calle de 1806** ([ficha](referencias/vecinos.md)): pedir fuego del cigarro, sacarse el sombrero al saludar y al pasar por una iglesia, los changadores en la esquina, el pulpero parado en la puerta, las calles vacías de la siesta | Se ven en la calle, cada una con su fuente |
| 111 | **Los negocios que faltan.** Hay 227: 186 en la ciudad y 41 alrededor de la plaza y en la Recova ([ficha](referencias/tiendas.md)). Quedan afuera 24 de las orillas, donde el centro no tiene casas, y dos que no encontraron una ventana libre cerca. Además: medir con placa, también con los encargados adentro, y que los peatones esquiven los barriles de la vereda | Las orillas tienen sus negocios, y los cuadros por segundo no bajan en la computadora de Facundo |
| 115 | **Comprar en los negocios.** Ya se entra y se habla con el que atiende. Falta inventar la plata, los precios y dónde se guardan las cosas. En la Recova vendían ropa barata, sobre todo a marineros | Se le compra algo al que atiende y queda guardado |
| 92 | **Piedras redondas.** Las de hoy son cuadradas y en hileras, de fines del siglo XIX. Va junto con la 91: es el mismo piso | Son cantos redondos y desparejos, de 15 a 30 cm, tirando a gris, como en las láminas de Bacle |
| 95 | **El aguatero:** tonel entre dos ruedas enormes, dos bueyes y una campanita. Él va sentado sobre el yugo | Carga en el río, sube a la ciudad y reparte por las calles. La campanita se oye al acercarse |
| 93 | **Calles empedradas.** Vidal cuenta que las dos calles a los costados del Cabildo tenían unos 800 metros de empedrado, y en el juego todas son de tierra. Antes, medir cuánto le cuesta a la placa | Las dos calles tienen piedra, gastada y a tramos, y el juego sigue a 60 cuadros por segundo |
| 96 | **Lavanderas en camino al río,** con la batea y el atado en la cabeza, la pipa y la pava. Hoy están solo en la orilla | Se las cruza por las calles que bajan al río |
| 97 | **El farolero, el vendedor de escobas y el panadero a caballo** | Andan por el centro. El farolero, con su escalera, sale al atardecer |
| 98 | **Miradores** sobre algunas azoteas | Desde el río la ciudad se ve baja y despareja, como en la acuarela de Pellegrini |
| 100 | **Postes y zócalo de la Recova:** postes de madera cerca de los arcos. El zócalo negro es dudoso, porque sale de un cuadro de 1829 | Los postes están, y Facundo decidió si va el zócalo |
| 129 | **Los periódicos.** Hay que averiguar dónde los vendían y qué hacía la gente después de leerlos: si los guardaban, los prestaban, los leían en voz alta o los usaban para envolver. Recién después se decide si van en la ciudad. El único de esos meses es el *Semanario de Agricultura*. Lo que ya se sabe está en la [cronología de impresos](../investigacion%20comercial%20y%20social%20de%201806/cronologia_impresos_papeles_buenos_aires_1806.md) | Las dos preguntas tienen respuesta con fuentes, y Facundo decidió si van |

## Para arreglar

| # | Qué se ve mal | Está listo cuando |
|---|---|---|
| 24 | **Aduana, Coliseo, Consulado y Casa de la Virreina,** sin comparar con imágenes | Se corrigieron mirando las imágenes de la tarea 7 |
| 31 | **Las paredes de la pulpería de campo,** por dentro, tienen manchas cuadradas de revoque caído | Las manchas tienen bordes irregulares, como en la plaza |
| 128 | **Las charlas se leen a través de una pared** si uno está del otro lado a menos de siete metros | No se ve el texto de alguien que no se ve |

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
| 103 | **Seguir con las casas menos perfectas** (viene de un pedido de Facundo). Las paredes torcidas y los cantos redondos ya están en el juego (capítulo 90 del devlog), y las esquinas también (capítulo 114). Quedan por probar en [la cuadra](../prototipos/cuadra.html): los cantos rotos, con el ladrillo a la vista; que las ventanas de una casa no sean todas iguales; y el piso con relieve. También torcer las casas del campo, que siguen derechas. Paralaje, sombra del relieve y mugre en los rincones **no van:** se probaron y no le gustaron |
| 29 | **Que el mapa dibuje el recorrido** por las calles hasta la marca, como en el GTA |
| 48 | **Mucha gente con caras distintas,** hechas en el editor: una sola malla para todos, y los rasgos de cada uno guardados en una textura. Se prueba primero en el editor, con 50 o 100 personas. Antes, Facundo elige qué caras van y hasta qué distancia sirve cada nivel de la solapa Medir |
| 49 | **Viejos y barbas en el editor:** pieles con arrugas y barba. Los cuerpos, las pieles y los pelos de hombre ya están, pero la edad todavía cambia solo la forma de la cara |

## Cómo se mantiene

1. **Un pedido nuevo** entra acá apenas Facundo lo dice, con el número siguiente. El próximo es el **132**: los del 91 al 110 que no están acá los usan otras ramas. Los números no se reciclan.
2. **Al empezar una tarea,** pasa a "Ahora mismo".
3. **Al terminarla y estar en `main`,** se borra de acá y se cuenta en el devlog. Si queda algo a medias, eso es una tarea nueva.
4. **Las reglas y las decisiones ya tomadas** están en [PLAN.md](PLAN.md).
