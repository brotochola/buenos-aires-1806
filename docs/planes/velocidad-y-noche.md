# Plaza Mayor 1806: 60 cuadros parejos, menos dibujos y luz de noche

## Context

Facundo pidió un plan que junte tres cosas: las optimizaciones charladas, la reducción de draw calls y las técnicas de luz de WeedJS que sirven acá. También pidió consultar a la sesión "Optimización y realismo visual", que es la que midió. Este plan sale de lo que ella encontró y de leer el código. Sigue a [planes/optimizar-y-realismo.md](optimizar-y-realismo.md), que ya está hecho en gran parte.

**Decidido por Facundo:** la otra sesión prueba, guarda lo suyo y se detiene; después sigo yo solo. La noche va cuando el día esté en 60.

**Metas en Alta** (GTX 1650, 1920×950, 400 personas, sin bajar calidad):
- Placa: 14,5 ms o menos en las cinco vistas antes de sumar mejoras visuales, y 16 como máximo después.
- Hilo de dibujo: 8 ms o menos (hoy, cerca de 10).
- Corriendo por la quinta: ningún cuadro de más de 40 ms.

### Dónde estamos (medido por la otra sesión, con el árbol de hoy)

| Vista | Placa | Dibujos | Triángulos |
|---|---|---|---|
| Mercado | 16,5 ms | 901 | 2,05 M |
| Arco | 13,9 | 833 | 1,46 M |
| Vado | 10,8 | 330 | 0,52 M |
| **Puente** | **16,6** | **1.108** | 1,90 M |
| Domingo | 10,2 | 397 | 0,56 M |
| **Quinta, corriendo** | **18,3 lo común; 36 el peor** | | |

Es una sola pasada de 2 segundos: puede errar en 1 ms. De noche no se midió nunca.

### Qué cambió respecto de lo que te había dicho

| Idea | Qué dicen las mediciones | Qué hago |
|---|---|---|
| Cielo al final | El cielo entero cuesta 0,22 ms | Queda como prueba de un renglón, junto con el piso |
| Cuerpo intermedio | Acortar las distancias bajó 3,3 ms en el mercado, antes del recorte y con ruido | Sigue, y entra fundido para no sumar un salto |
| Piso más barato | Cuesta 2,1 ms en el mercado, 2,8 en el puente y 3,7 en el vado | Sigue |
| No dibujar lo tapado | Sin datos | Primero se mide cuánto hay; si es poco, no se hace |
| Texturas comprimidas | No hay evidencia de que bajen los ms | Pasa al final: es memoria y carga |
| Pasto por celdas de 12 m | Ya está hecho y guardado | Fuera de la lista |
| Juntar dibujos | En el puente nada domina: son mil cosas chicas. Pero acortar las casas del campo a 1.000 m no movió la placa | Sigue para el hilo. Si además baja la placa, lo dice la etapa 1 |
| GTAO en Alta | A media resolución, 6,7 a 7,1 ms, porque redibuja la escena | Solo sin redibujar, y con lugar |
| Sombras en cascadas | Las sombras cuestan 0,5 a 1,7 ms en total | Es calidad, no ahorro: va al final |
| **Follaje** (no lo tenía) | En la quinta, 23 plantas cuestan 9,85 de 23,7 ms | **Va primero** |

## Cómo va

| Etapa | Estado |
|---|---|
| 2. Follaje | Hecha. En el peor punto de la quinta, la placa bajó de 24,4 a 11,6 ms; en el común, de 16,3 a 10,0. Corriendo no queda ningún cuadro de más de 25 ms (antes, unos 55) |
| 2b. Tirones | Hecha. De la plaza al campo, ningún cuadro de más de 40 ms después del primer segundo. Eran programas que Chrome terminaba al estrenarlos: ahora se estrenan durante la carga |
| 3. La ciudad | Hecha, distinta de lo escrito. En vez de `BatchedMesh`, [juntar.js](../../src/dibujo/juntar.js) pega lo que comparte material y le dice a la placa qué pedazos dibujar: no cambia ningún sombreador, así que no aparecen trabas nuevas. El cambio de manzana a 235 m no se notaba y quedó como estaba; lo que se notaba eran las ventanas ([piezas.js](../../mundo/plaza/piezas.js)). `repartir()` tampoco se partió: su peor caso son 3 ms |
| 5. Menos dibujos | Hecha en lo principal. Hilo: mercado 10,0 → 7,8 ms, puente 10,1 → 6,2, arco 8,8 → 6,3, calle 8,0 → 4,7. Dibujos: 402, 453, 308 y 271 (eran 820, 1.120, 736 y 915). La placa no cambió. Quedan las piedras de la playa, las urnas, los barcos (134 dibujos en el puente) y los animales |
| 4. Cuerpo intermedio | No va. Se midió antes de hacerlo: cambiar los cuerpos enteros desde los 5 m ahorra entre 0,1 y 0,3 ms de placa. Los 1 a 3 ms calculados salían de cronometrar cada dibujo por separado, que infla la cuenta |
| 5. Piedras de la playa | Se probó y se sacó: 98.000 triángulos menos y ningún cambio que se pueda medir |
| 8. Sombra de contacto | Hecha, distinta de lo escrito: [imagen.js](../../src/dibujo/imagen.js) reemplaza la cadena de pasadas de three. Cuesta entre 0,5 y 1 ms en la ciudad y hasta 2 en el campo. Juntar las dos pasadas finales ahorró otro tanto, así que Alta quedó igual de rápida que sin la sombra. En Máxima, el mercado bajó de 15,5 a 11,9 ms y el puente de 15,1 a 12,2 |
| 7. Lo que tapan los edificios | No hace falta: pedía 200 dibujos tapados, y una calle entera ahora son 273 |
| 9. La noche | Hecha, distinta de lo escrito. Las paredes ya estaban resueltas en la luz horneada, así que 9a no hizo falta para los faroles de la calle. La sombra de la gente y los animales, [faroles.js](../../src/dibujo/faroles.js), usa la misma maquinaria que la del sol: cuatro faroles, seis lados. Placa de noche: mercado 10,3 → 10,5 ms, puente 12,7 igual, arco 10,0 → 10,1, vado 10,5 → 10,6, calle 9,6 → 9,9; al lado de las carretas, 13,7 → 14,6. Queda la luz de los faroles de mano, que atraviesa paredes |
| 6. Piso y paredes más baratos | No hizo falta: la peor vista de siempre está en 12,7 ms y el tope era 16. Queda como reserva |
| 10. Sombra del sol en dos mapas | No va: de cerca ya es nítida, y el piso no tiene lugar para otra textura |
| 10. Texturas comprimidas | Sin hacer. Bajaría la memoria de unos 180 a unos 45 MB, no los tiempos. Interesa si se quiere para celulares |
| 1. La noche | Medida: mercado 10,3 ms de placa, puente 12,8, arco 9,9, vado 10,6, calle 9,6. Hay unos 3,5 ms para la etapa 9 |

## Etapas

Cada etapa es un grupo de commits chicos en la rama `optimizar`, con sus números. Si algo no rinde lo que pide su "queda si", se saca y se anota.

### 0. Arrancar con la carpeta libre
Hecho el 31/12. Las medidas de base salieron igual que las de la tabla, con menos de 0,5 ms de diferencia.

### 1. Las medidas que faltan, una sola vez
Con [pruebas/placa.mjs](../../pruebas/placa.mjs) y `D:\perf-tools\plaza\hondo.mjs`, que ya existen. A `hondo.mjs` le falta aceptar un lugar suelto, para la quinta. Cada corrida, de un minuto o poco más.

| Medida | Qué decide |
|---|---|
| Las cinco vistas y la quinta: placa e hilo | La base contra la que se compara todo |
| Puente, mercado y quinta: cada dibujo entero y recortado a 1 píxel | Si juntar dibujos también baja la placa (etapa 5) |
| Puente: el mismo cuadro con la mitad de los dibujos, midiendo el total y no uno por uno | Cuánto del costo es fijo por dibujo. Cronometrar mil dibujos chicos por separado infla la cuenta |
| Hojas: a 1 píxel, con `bordes:0`, y con la profundidad ya escrita | Si pesan las capas pisadas o el sombreador (etapa 2). Va antes de escribir nada |
| Dibujos por grupo: gente, animales, casas, manzanas, piso, fotos, piezas | El orden adentro de la etapa 5 |
| Consulta de oclusión por objeto, un cuadro por vista | Cuánto hay tapado, y si la etapa 7 se hace |
| Mercado y calle de noche | Cuánto lugar tiene la etapa 9 |

### 2. Follaje: pintar cada píxel una sola vez
**Por qué:** es lo único que hoy baja de 60. Lo más probable es que las hojas se pisen en muchas capas y cada una calcule la luz completa: 55.000 triángulos no explican 9,85 ms. Falta confirmarlo, y la etapa 1 lo hace. Si el costo resulta ser del sombreador, en vez de la pasada previa se simplifica la luz de la hoja de cerca.

**Cómo**, en `materiaPlanta` ([materia.js:510](../../src/dibujo/materia.js#L510)) y `porVista` ([recorte.js](../../src/dibujo/recorte.js)):
- Primero, una pasada que solo escribe profundidad. Calcula el recorte de la hoja y la trama, sin luz ni color.
- Después, la pasada de color con profundidad "igual", sin recorte ni trama. Cada píxel se ilumina una vez.
- La posición tiene que salir idéntica en las dos: mismo código de vértices, viento incluido, con `invariant gl_Position`.
- El alfa pasa a muestras (`alphaToCoverage`) solo en la primera pasada.
- Va para las plantas de cerca y el pasto. Las de lejos y las fotos siguen igual.
- El pasto se ordena por celda, de cerca a lejos.

**Espero:** menos de 10 ms en el peor punto y 2 a 3 en la quinta común (calculado por la otra sesión, sin probar).
**Queda si** la quinta baja de 16 ms y las hojas se ven igual en foto y con viento.
**Pendiente:** las pausas de 100 a 137 ms entre los metros 40 y 43 no tienen causa conocida. Si siguen después de esto, se busca con una traza del proceso de la placa.

### 2b. Los tirones de la primera vez (tarea 39)
**Medido** con `tirones.mjs`, una sola corrida de la plaza al campo a 14 m/s: diez cuadros de más de 40 ms. 475 ms al arrancar; hasta 258 entre los 311 y 324 m; hasta 261 entre los 593 y 612 m. No se sabe la causa.

- **Primero la causa:** en cada cuadro largo, qué programa se estrena, qué textura o malla se sube y qué hacía el proceso de la placa. `saltos.mjs` ya anota las dos primeras cosas; se lleva eso a `tirones.mjs`.
- **Si son programas o texturas que se estrenan:** prepararlos durante la carga. `calienta()` en `visor.js` y `probador()` en `vida.js` están escritas para eso, pero nadie las llama y no están probadas.
- **Si es trabajo del hilo:** repartirlo con `encarga()`.
- `tirones` y `saltos` tienen que mover la cámara adentro del hilo de dibujo. Con `__plaza.vuela()` cada paso rehace las sombras y el dato es falso.

**Queda si** la misma corrida, repetida tres veces, no tiene ningún cuadro de más de 40 ms después del primer segundo, y la carga no tarda más de 2 segundos extra.

### 3. La ciudad: que no salte, y en pocos dibujos
Las dos cosas tocan el mismo código, así que se hacen juntas. **Los saltos son lo que más te molesta.**

- **Un lote por material** (`BatchedMesh`) en [ciudad/ciudad.js](../../mundo/ciudad/ciudad.js), para las manzanas de cerca, las de lejos y las de 4×4. Cada manzana sigue descartándose sola.
- **Cambio con trama** entre cerca y lejos. `tramo()` y `fundido()` de [detalle.js](../../src/dibujo/detalle.js) guardan las distancias en la cuarta fila de la matriz, que en `BatchedMesh` también está libre. Se unifica la variable `iM` para los dos casos en `detalle.js` y en `VERT` ([materia.js:109](../../src/dibujo/materia.js#L109)). La geometría pasa a medirse desde el centro de la manzana.
- **Rejas, puertas y balcones** (`lod()` en `visor.js`) y [plantas/plantas.js](../../mundo/plantas/plantas.js), también con trama.
- **`repartir()`** ([visor.js](../../src/dibujo/visor.js)) deja de hacer todo junto cada 5 metros. Se reparte con `encarga()` y llena una copia que después se cambia, igual que `llena()` en [oeste/oeste.js](../../mundo/oeste/oeste.js).
- **`afinar()`** tiene que compilar también la versión por lotes, o aparece una traba nueva.

**Queda si** en `saltos.mjs`, por una calle, hay 2 saltos o menos y ninguna parte del hilo pasa de 2,5 ms. Hay que hacer antes un recorrido bueno por la ciudad: los que había atravesaban una casa y una planta, y se sacaron.

### 4. La gente: un cuerpo intermedio, y sin saltos
- **Cuerpo de unos 15.000 triángulos** con una sola textura de 2048, hecho por el mismo camino que `lejos` en `blender/gente/exporta.py` (líneas 145 a 188). Los ocho tipos.
- Entra en `prepara()` de [vida.js](../../mundo/vida/vida.js) como un nivel más de la multitud: un dibujo por tipo, en vez de 9 a 20 por persona.
- **Distancias:** entero hasta 5 m, intermedio hasta 14, 7.500 hasta 24, y de ahí como ahora.
- **Fundido** entre todos los niveles. En los cuerpos con esqueleto, la distancia viaja en la cuarta fila de `bindMatrix`: es el mismo truco.
- Con quien se conversa sigue siempre entero.

**Espero:** 1 a 3 ms de placa y cerca de 1 de hilo en el mercado, y hasta unos 200 dibujos menos (calculado).
**Queda si** a 5 metros no se distingue el cambio, mirando en movimiento.

### 5. Menos dibujos en todo lo demás
En el orden que marque el inventario de la etapa 1. **Meta: puente y mercado en 500 o menos.**

| Qué | Hoy | Cómo |
|---|---|---|
| **Mallas enteras que siempre se dibujan** | Las piedras de la playa (`toscas()` en [playa.js](../../mundo/playa/playa.js)), 98.000 triángulos: 0,5 ms en el mercado y en el puente. Las urnas de la Recova, 33.000. El río, 93.000 | Va primero, es lo más fácil. Las piedras se cortan en pedazos de unos 40 m con versión liviana de lejos; las urnas, versión liviana. El río se mira después |
| Edificios de la plaza | 199 mallas | Un lote por material. El color de "qué es dato" (`tono`) y la ruina pasan de uniforme a 4 bytes por vértice en `materia()`. Se arma al final de `empezar()`, después de `cortar()` y `paredes()`, que usan las mallas sueltas |
| Casas del campo | Una malla por material cada 256 m, hasta 1.700 m | Un lote por material, en `casasDe()` |
| Fotos de plantas lejanas | Un dibujo cada 128 m | Pedazos de 512 m, armados con `encarga()`. Quedan unas 20 |
| Piso del campo | Un dibujo por cuadro | Un lote con lugares iguales. Es el más riesgoso: subir un cuadro a una memoria en uso puede trabar. Se mide con `saltos.mjs` |
| Animales | Uno o dos por animal, más la sombra | Al sistema de la multitud, con su animación en textura. Los jinetes y las yuntas quedan como están. Espera a que esté el cuello del buey |
| Cejas, pestañas, botones, cinta, hebilla | Un dibujo cada una | Un solo material. Solo si después de la etapa 4 siguen pesando |

**Queda si** baja el hilo. Es posible que también baje la placa: en el puente, 10,8 de los 16 ms están repartidos en unas 1.100 cosas de menos de 0,22 ms, y en la ciudad casi todo resultó ser vértices o costo fijo por dibujo. Cuál de los dos, lo dice la etapa 1.

### 6. Piso y paredes: leer solo lo que se ve
- **Prueba de un renglón:** piso y cielo al final (`renderOrder`). Queda si ahorra 0,3 ms o más.
- **Piso** (`materiaSuelo`): el empedrado, los terrones y el pasto se leen solo donde aparecen. Las lecturas ya llevan su gradiente (`leer`, `leerG`), así que se pueden poner adentro de una condición sin romper los bordes.
- **Manchas grandes del campo:** cada `fbm` son varias lecturas. Se guardan ya sumadas en una textura que se repite, y queda una lectura.
- **Paredes** (`materia()`, clase `cal`): el ladrillo a la vista y la cal vieja se leen solo donde hay. El interior de la Recova cuesta 1,40 ms en el arco.
- **Ropa muy cerca:** la camisa costaba 3,46 ms en el mercado, casi todo por píxel (medido antes de la rama). Si la etapa 1 muestra que sigue así, la trama y la mugre se calculan solo donde se notan.

**Queda si** ahorra 1 ms o más en el vado o en el puente, con fotos iguales.

### 7. No dibujar lo que tapan los edificios (solo si la etapa 1 lo justifica)
- **Condición:** que haya tapados al menos 1,5 ms o 200 dibujos en alguna vista.
- Se hornea una tabla: para cada celda de 12 m a la altura de los ojos, qué manzanas y edificios se llegan a ver. Prende y apaga objetos adentro de los lotes.
- Las sombras no se recortan. Volando o en órbita, no se usa.

### 8. Sombra de contacto en Alta
- GTAO a media resolución con `setGBuffer()`, usando la profundidad que ya se dibujó. Así no se redibuja la escena, que es lo que la hacía cara.
- Al ampliarla, cada píxel toma solo los vecinos que están a su misma profundidad. Es la idea de `lightEdges.js` de WeedJS, y evita los halos en los bordes.
- **Condición para empezar:** mercado y puente en 14,5 ms o menos. **Queda si** cuesta 2 ms o menos.

### 9. La noche: faroles que respetan las paredes
Hoy `velas()` ([materia.js:84](../../src/dibujo/materia.js#L84)) no mira qué hay en el medio: un farol ilumina el patio de atrás de una casa.

**9a. Paredes** (de `lampWallRow.js` de WeedJS, adaptado a 3D)
- Una textura con una fila por farol y 256 direcciones. Cada punto guarda a qué distancia está la pared y qué altura tiene.
- Los rayos se trazan en la grilla de 25 cm que ya existe (`cortar()`, `G.d`). La grilla pasa a guardar la altura de la pared en vez de un 1; `choca()` sigue andando igual.
- **WeedJS supone paredes infinitas; acá no.** Con la altura guardada, la luz pasa por arriba de una tapia baja.
- Los faroles fijos se calculan una vez, al cargar. Los 6 de mano, en el hilo de dibujo y solo si se movieron más de 5 cm. Son unos 58.000 pasos en el peor caso: calculo 0,2 ms.
- El sombreador compara con las dos direcciones vecinas y mezcla: borde suave, dos lecturas por farol que alcanza el píxel. El número de farol viaja en la parte entera de `l.w`, que hoy solo lleva el parpadeo.
- **Límite:** conoce una sola pared por dirección. Los arcos salen aproximados. Afuera de la grilla, en el campo, queda como hoy.

**9b. Sombra de la gente y los animales** (de `lampShadowMap.js` de WeedJS, simplificado)
- Para los dos faroles más cercanos, un mapa de 512×128 cada uno: ángulo a lo ancho, altura a lo alto, distancia adentro. Usa el mismo ángulo que las filas de paredes.
- Se dibujan solo los cuerpos simples que ya hacen la sombra del sol y que están a menos de 9,5 m. Son hasta 16 dibujos.
- El que lleva el farol no se hace sombra a sí mismo. Las paredes ya las resuelve 9a.
- **De referencia:** en esta placa, todas las lámparas de la escena Buenos Aires de WeedJS cuestan 1,19 ms.

**Quedan si** 9a cuesta 0,5 ms o menos y 9b 1 ms o menos, y la peor vista de noche sigue en 60. De día no cuestan nada.

### 10. Con lo que sobre
- **Sombra del sol en dos mapas** (tarea 44): uno fino cerca y el de ahora lejos. Queda si cuesta lo mismo y se ve más nítida.
- **Texturas comprimidas:** de unos 180 MB a unos 45 (calculado). Es para memoria y carga, no para cuadros.

## Lo que no se repite
La otra sesión ya lo probó y no rindió:
- La pasada previa de profundidad para toda la escena (3 %). La de la etapa 2 es solo de follaje.
- Bajar resolución, bordes, relieve o mapa de sombras.
- Acortar las distancias de plantas y casas en el vado y el puente.

Tampoco van la migración a WebGPU, tocar la física (0,9 a 1,5 ms) ni el resto de la luz de WeedJS, que es para sprites.

## Reglas
- Un solo Chrome midiendo por vez, sin sonido y con la notebook enchufada. Las pruebas que no abren el navegador sí corren juntas.
- Un material que cambia lleva una `customProgramCacheKey` nueva.
- Lo que mueva menos de 0,1 ms no se persigue.
- `main` publica sola: no se sube nada ahí sin el visto bueno de Facundo. WeedJS no se toca.

## Verificación

| Qué | Cómo | Cuándo |
|---|---|---|
| Velocidad | `node pruebas/placa.mjs mercado,arco,vado,domingo,puente "alta"`, antes y después, intercalado con `REPO=` en la copia anterior | Cada etapa |
| Trabas y saltos | `node pruebas/saltos.mjs quinta,campo` más el recorrido nuevo de ciudad, y `tirones.mjs` | Etapas 2 a 5 |
| Que se vea igual | Fotos de las vistas en los cuatro momentos, comparadas píxel a píxel. Lo que se mueve se mira en movimiento | Etapas 2, 5, 6 y 7 |
| Sombras y recorte | `quietos.mjs`, `recorte.mjs`, `orillas.mjs`, `huecos.mjs`, `encimadas.mjs` | Etapas 3 a 7 |
| Noche | Prueba nueva, `pruebas/noche.mjs`: un farol a un lado de una casa no ilumina el otro lado, y sí pasa por arriba de una tapia. Fotos de antes y después en cuatro lugares | Etapa 9 |
| A ojo | Facundo mira la calle y la gente al caminar (3 y 4), y la noche (9) | Al cerrar cada una |

Al cerrar cada etapa: capítulo en `DEVLOG.md` con fotos, y `BACKLOG.md` y `HANDOFF.md` al día.
