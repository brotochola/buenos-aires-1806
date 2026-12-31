# Plan: panel de ajustes, sombras y orillas

**Hecho el 30/12/2026.** Lo que salió, con las medidas finales, está en el [capítulo 40 del devlog](../DEVLOG.md). Lo de abajo es el plan como se escribió antes de empezar.

Escrito el 30/12/2026. **Todavía no se tocó nada del juego:** esto es solo el plan. Son las tareas 31 a 36 del [backlog](../BACKLOG.md).

**Qué pidió Facundo**
1. Un panel para tocar todos los parámetros que importan, no solo "Calidad", y ver cómo cambia el trabajo de la placa.
2. Que la sombra no vaya a los saltos. Su idea: un mapa de sombras para lo quieto y otro para lo que se mueve.
3. Que los arroyos no tengan costados de triángulos, que se parezcan a fotos reales y que no sean lentos.

## Qué se midió

En su máquina (GTX 1650, 1920×950, calidad Máxima, 400 personas). Son milisegundos de la placa por cuadro. Para llegar a 60 cuadros por segundo, todo junto tiene que entrar en 16,7.

| Vista | Cuadros por segundo | Sombras, hoy | Sombras en todos los cuadros | Solo lo quieto | Solo lo que se mueve | Escena | Oclusión |
|---|---|---|---|---|---|---|---|
| El mercado | 28 a 30 | 1,3 | 2,8 | 1,6 | 1,4 | 25 | 8 |
| Santo Domingo | 60 | 0,3 | 1,1 | 1,1 | 0,3 | 10 | 4 |
| Vado del zanjón | 54 | 0,1 | 0,4 | 0,2 | 0,3 | 12 | 5 |

El hilo de dibujo también paga: en el mercado, sus sombras pasan de 0,8 a 2,1 ms.

**Qué dice la tabla**
- **La sombra va trabada porque se redibuja unas 15 veces por segundo.** Es una espera de 60 ms puesta a propósito, en el bucle de `visor.js`.
- **Redibujarla siempre es barato:** 1,5 ms más en la peor vista, y en las otras menos de 1.
- **Lo que pesa es la escena,** no las sombras. Si el mercado va a 28 cuadros por segundo, la solución está ahí, y el panel es la herramienta para encontrarla.

## Etapa 1. El panel (tarea 31)

Los números que hoy están sueltos en `visor.js`, `vida.js`, `oeste/oeste.js`, `ciudad/ciudad.js` y `materia.js` pasan a una sola tabla, `ajustes.js`. Cada renglón dice nombre, mínimo, máximo, valor de cada calidad y qué hay que rehacer al cambiarlo. El panel se arma solo a partir de esa tabla: agregar un control es agregar un renglón.

**Los controles**

| Grupo | Qué se puede tocar | Hoy |
|---|---|---|
| Sombras | Veces por segundo: 15, 30, 60 o todos los cuadros | 15 |
| | Puntos del mapa: 1024 a 8192 | 4096 |
| | Hasta dónde llegan | 95 m para cada lado |
| | Hasta dónde hace sombra la gente, y los animales | 90 m y 65 m |
| | Suavidad del borde. Prender y apagar | |
| Imagen | Resolución, de 50 a 200 % | según la calidad |
| | Suavizado de bordes: 0, 2, 4 u 8 muestras | 4 |
| | Tope de cuadros por segundo: 30, 60 o sin tope | sin tope |
| | Bajar la resolución sola si va lento | solo en Automática |
| Oclusión | Prender, radio, muestras, fuerza | solo en Máxima, 1,6 m, 10 |
| Gente | Cuánta | 0 a 400 |
| | Hasta dónde va el cuerpo entero, el simple y el de lejos | 9,5, 24 y 220 m |
| Campo | Hasta dónde van la planta entera, la simple y la foto | 34, 120 y 1100 m |
| | Pasto: hasta dónde y cuánto | 62 m |
| | Finura del piso junto a los arroyos (etapa 4) | 2 m |
| Ciudad | Hasta dónde van las casas completas y las cajas | 235 y 520 m |
| | Piedritas del suelo | 5.200 |
| Materiales | Finos o simples. Relieve del suelo de cerca | finos, hasta 20 m |

**Cómo se ve el efecto**
- Al mover un control, el panel compara los 2 segundos de antes con los 2 de después y lo escribe al lado: `Sombras: +1,5 ms`. Si la diferencia es menor a medio milisegundo dice "igual", porque eso ya es ruido.
- Se muestran milisegundos además de cuadros por segundo: con la pantalla clavada en 60, un ahorro no se nota en los cuadros.
- **Comparar A y B:** se guardan dos configuraciones y una tecla salta de una a la otra sin moverse del lugar.
- **Copiar ajustes:** deja todo en un texto corto, para pegarlo en el chat o en la dirección de la página.
- Las calidades de siempre siguen, como configuraciones ya hechas. Al tocar algo, dice "Personalizada" y se apaga la resolución automática, que si no falsea la medida.

**Está lista cuando** cada control cambia lo que dice sin recargar la página, el efecto aparece al lado, y sin tocar nada el juego se ve y pesa igual que hoy.

## Etapa 2. La sombra pareja (tarea 32)

Con el control de la etapa 1, probar 15, 30, 60 y todos los cuadros. Propongo dejar **todos los cuadros** en Media, Alta y Máxima, y 30 en Liviana y en el celular. En las vistas desde el aire sigue como hoy.

**Está lista cuando** al caminar y al correr la sombra acompaña al cuerpo sin saltos, y Facundo eligió el valor.

## Etapa 3. Un mapa para lo quieto y otro para lo que se mueve (tarea 33)

La idea es buena, y acá van las dos cosas que hay que saber antes:

- **No se puede traer hecho de antemano.** A la precisión de hoy, 5 cm por punto, el mapa de todo el campo tendría más de veinte mil millones de puntos. Lo que sí se puede es **guardarlo**: se dibuja una vez alrededor de uno y se vuelve a hacer al avanzar unos metros o al cambiar el momento del día.
- **Ahorra poco.** Como mucho 1,5 ms de los 36 que tarda el mercado, y parte se pierde porque cada punto de la pantalla tiene que mirar dos mapas en vez de uno. Eso todavía no está medido.

**La ventaja más grande es otra: más nitidez.** El mapa de lo que se mueve puede cubrir solo 20 metros a la redonda. Con 2048 puntos queda a 2 cm por punto, más del doble de detalle que hoy, justo en la sombra propia y en la de la gente cercana. La gente que está más lejos sigue en el mapa grande.

**Cómo se hace.** Una segunda luz con intensidad cero, que solo aporta su mapa. `visor.js` ya envuelve `R.shadowMap.render`, así que se lo llama dos veces, cada una con su luz y su lista de cosas. El sol se multiplica por las dos sombras en `lights_fragment_begin`. No hace falta modificar three.js.

**El cuidado:** cada cosa tiene que estar en un mapa y solo en uno. Puertas, canastas que se patean, carretas, gallinas, lazos y la bandera van con lo que se mueve.

**Queda si** en el mercado ahorra 1 ms o más contra la etapa 2, o si cuesta lo mismo y a Facundo le gusta más cómo se ve. Si no, se saca y se anota por qué.

## Etapa 4. Sacar los triángulos (tarea 34)

Ya está probado, sin guardar nada en el juego. Mismo lugar del zanjón del sur, hoy y con el arreglo:

| Hoy | Con el arreglo |
|---|---|
| ![El zanjón hoy](zanjon-hoy.jpg) | ![El zanjón con el piso más fino](zanjon-prueba.jpg) |

1. **Un punto cada 50 cm en vez de cada 2 m,** solo en los cuadros por donde pasa agua y cerca de la cámara. En los lugares más difíciles, uno de cada veinte, lo dibujado se aparta 4 cm o más de la forma calculada. Hoy son 43.
2. **La luz se suaviza entre punto y punto.** Hoy cada triángulo tiene una sola luz pareja, y de ahí salen los que parecen pegados.
3. **El piso que se pisa, igual de fino.** La física usa un punto cada 2,4 m: si no se toca, los pies flotan o se hunden. Va en pedazos de 24 m, solo junto al agua.

**Cuánto cuesta:** la placa pasó de 20,8 a 22,2 ms en ese lugar, con una sola corrida de cada uno, así que parte es ruido. Armar un cuadro fino lleva unos 3 ms, una sola vez. Como hoy se arman hasta tres por cuadro, los finos van de a uno, para que no se sienta un tirón al caminar.

**Está lista cuando** se recorre el zanjón del sur de punta a punta sin ver un triángulo, los pies apoyan en la orilla y no hay tirones.

## Etapa 5. Orillas de verdad (tarea 35)

El arreglo anterior deja una zanja demasiado prolija. Las fotos y lo que se ve en cada una están en [referencias/zanjones.md](../referencias/zanjones.md). La que manda es esta:

![Corte de un lado, playita del otro](../referencias/arroyo-corte-y-playita-beaver-run.jpg)

| En las fotos | En el juego |
|---|---|
| Afuera de la curva, corte casi a pique. Adentro, playita | El perfil sale de cuánto dobla el arroyo. La curva se calcula una vez, en `oeste/preparar.mjs` |
| Borde irregular, con mordiscos | Ruido en el borde de arriba y en el ancho, a dos tamaños |
| El pasto llega al borde y cuelga | Matas inclinadas hacia el agua, justo en el filo |
| Tierra pelada, después húmeda, después barro | Color y brillo según la altura sobre el agua |
| Tierra caída al pie del corte | Terrones repetidos, solo del lado del corte. Primero se busca un modelo libre |
| Plantas altas en manchones, cerca del agua | Hoy hay juncos repartidos parejo y hasta a media barranca. Pasan a manchones, al nivel del agua |

**Dos caracteres.** Los zanjones de la ciudad van gastados y pisoteados, con más tierra y casi sin junco. Los arroyos del campo, con corte, playita y pajonal.

**Tres cuidados**
- **La textura del suelo se proyecta desde arriba,** así que en un corte a pique se estira en rayas. Ahí se proyecta de costado.
- **Siempre se puede salir.** El jugador sube hasta unos 53 grados. En cada lugar, al menos una de las dos orillas queda caminable. Se comprueba con un script que recorre todos los arroyos.
- **El ancho total no crece,** porque los puentes y los vados están hechos a la medida de hoy.

De paso, en las dos imágenes de arriba el pasto del fondo a la izquierda sale casi blanco con el sol de frente. Está así hoy, y se corrige en esta etapa.

**Está lista cuando** Facundo ve cuatro capturas al lado de las fotos (zanjón de la ciudad, curva en el campo, vado y puente) y le cierran, y ninguna suma más de 1 ms de placa sobre la etapa 4.

## Etapa 6. Elegir los valores (tarea 36)

Facundo juega con el panel en su máquina y pasa el texto de "Copiar ajustes". Esos números quedan como las nuevas calidades. Acá se cierra también la tarea 4, que pedía saber cuántos cuadros por segundo da.

## Orden y reglas

- **El orden es 1, 2, 3, 4, 5 y 6.** Las orillas (4 y 5) no dependen de las sombras: si las querés ver antes, se pueden adelantar.
- **Todo va en la rama `ajustes-sombras-orillas`,** con un commit por etapa. A `main` pasa cuando Facundo lo aprueba, porque `main` se publica solo.
- **Se mide antes y después de cada etapa,** en las tres vistas de la tabla y en el punto del zanjón. La prueba queda en `pruebas/`, y tarda alrededor de un minuto.
- **Si algo empeora una vista más de 1 ms de placa,** se avisa con el número antes de seguir. La sombra en todos los cuadros ya se sabe que cuesta 1,5 en el mercado.
