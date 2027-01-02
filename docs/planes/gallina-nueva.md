# La gallina

Está en el juego desde el 1/1/2027. Antes pasó por [la página de prototipos](../../prototipos/index.html) y por [un patio de prueba](../../prototipos/gallinas.html), y a Facundo le gustó. La historia, en los capítulos 88, 89 y 91 del [devlog](../DEVLOG.md).

**El modelo:** [Chicken, de MAXDESIGN-3D](https://sketchfab.com/3d-models/chicken-4ab19d3a675343959815ae770f8b178e), con licencia CC BY 4.0. El autor está en los créditos del README. Sketchfab pide cuenta para bajarlo. Facundo lo dejó en `D:\temp`: `chicken.glb`, y `chicken.zip` con el FBX original, que trae la misma tira única.

## Cómo está hecha

`node prototipos/taller/gallina.mjs D:\temp\chicken.glb` la graba en dos segundos, con el mismo formato que los demás animales: `prototipos/animales/gallina.glb` (0,40 MB) y `.bin` (0,54 MB). Para que lo use el juego, después va `node prototipos/taller/animales_al_juego.mjs`.

- **Tamaño:** 35 cm de alto y 40 de largo. Es lo que mide una gallina parada: 34,8 cm de media en nueve gallinas filmadas ([Mench y Blatchford, 2014](https://doi.org/10.3382/ps.2013-03549)). Son ponedoras de hoy: cuánto medían las de 1806 no lo busqué.
- **Movimientos:** `paso` (0,26 m/s), `corre` y `aletea` (1,40 m/s), `quieto` y `picotea`. Los dos últimos no vienen con el modelo: se hacen ahí, girando sus huesos.
- **Tres mallas:** 1.400, 500 y 200 triángulos; cambia a los 3,8 y a los 8 m. El modelo trae 3.844, pero uno mira desde 1,68 m de alto: lo más cerca que se tiene a una gallina, ocupa unos 180 puntos de la pantalla, y a ese tamaño con 1.400 se ve igual. Con 1.000 ya aparecen rayas en el lomo. En la de lejos hay seis puntas de la cola que no se tocan: sin eso, la cola queda como un alambre.
- **Cuatro colores.** La malla dice qué partes son plumas, así la cresta, el pico y las patas no cambian.
- **Un detalle:** al despegar el pie, las uñas se meten 1,2 cm en el piso durante un cuadro.

## Qué trae el modelo

3.844 triángulos, 41 huesos y dos fotos de 2048 (color y relieve). Mide 48 cm de alto y 55 de largo; las velocidades de abajo son a ese tamaño. El esqueleto y la malla están sanos.

Es una sola tira de 228 cuadros, a 30 por segundo:

| Cuadros | Qué hace | Cómo se repite |
|---|---|---|
| 0 | Parada, con los dos pies en el piso | Sirve para quieta y para empezar a picotear |
| 0 a 37 | Salta y cae muerta | No se repite |
| 39 a 69 | Camina, a 0,30 m/s | 30 cuadros, cierra justo |
| 72 a 95 | Salta y aterriza | No se repite |
| 110 a 123 | Corre aleteando, a 1,6 m/s | 13 cuadros, cierra justo |
| 152 a 165 | Corre con las alas plegadas, a 1,6 m/s | 13 cuadros, cierra justo |
| 180 a 211 | Camina, casi igual a la otra | 31 cuadros, cierra justo |

Las velocidades salen de medir cuánto retrocede el pie apoyado. En las corridas hay un cuadro repetido cada 14: si se usan los 14, se nota un tirón.

## Qué no trae

- **No picotea.** Se hizo girando huesos desde el cuadro 0. Con el pico en el piso: cuerpo 46° hacia adelante, muslos 46° hacia atrás, cuello 30°, 18° y 8°, cabeza 22° hacia arriba; después se corre el cuerpo para que los pies no se muevan. Alcanza con el 90% de esos giros: con el 100% el pico se entierra 3 cm.
- **No está quieta.** Se hizo con el cuadro 0, cambiando la cabeza de golpe, como hacen las gallinas.
- **No se echa tierra,** como la de antes.
- **No hay gallo.** Facundo decidió sacarlo.

## En el juego

Lo lleva [`mundo/animales/gallinas.js`](../../mundo/animales/gallinas.js). Se prueba con `node pruebas/gallinas.mjs`.

- **Dónde hay:** tres grupos en la plaza; en el campo, casi la mitad de los ranchos, una de cada siete quintas y las pulperías (342 casas y 3.471 gallinas); y 369 fondos de casas del centro, con 3 a 7 cada uno (1.861). En la mayoría de las casas del campo hay de 4 a 10; en 74, de 16 a 34. Las cantidades son un supuesto ([animales.md](../referencias/animales.md)) y se cambian en un solo renglón: `gallinas`, en `mundo/oeste/campo.js`. Las de los fondos, en `agrega`, en el mismo archivo.
- **La tierra pelada:** donde andan no crece pasto, porque lo escarban y se lo comen. Sin eso, en los ranchos el pasto alto las tapaba.
- **Cuerpos hay 160,** en hasta 30 grupos, y se mudan: aparecen en una casa cuando uno llega a 122 m, y recién se dibujan a los 115. Donde más casas hay juntas entran 169; ahí las más lejanas esperan.
- **De quién se escapan:** del jugador, de las personas, de los animales más grandes que un gato y de las carretas que andan.
- **Qué no atraviesan:** cada grupo tiene su grilla de 40 m de lado, en cuadraditos de 25 cm. De esa grilla no salen. La llena `estorbos`, en `src/dibujo/visor.js`, con las mismas listas que usa la física: cosas, troncos, postes de parral y lo que hay en el campo (`recorre`, en `mundo/oeste/choques.js`). Las paredes, en la plaza, salen del mapa de la plaza; afuera, de `CIUDAD.muros`, que son las paredes de la ciudad cortadas a 25 cm del piso al cargar. **Si se agrega algo que frena al jugador, hay que agregarlo también ahí.**

## La bandada

Está en [`mundo/animales/bandada.js`](../../mundo/animales/bandada.js). Son cuentas solas, sin nada de dibujo: el juego y la página usan el mismo archivo. Arriba de todo explica cómo se usa. Hay que darle tres cosas: una función que diga si se puede pisar en un lugar, quiénes andan cerca y a qué velocidad van.

- **Cada cuánto deciden.** Tres veces por segundo, cada una con su propio reloj, así se reparten entre los cuadros. La que tiene a alguien encima, diez veces. Se cambia en el panel, en «Animales», o con `gustos.piensan`. Moverse, se mueven en todos los cuadros.
- **El susto.** A 3,4 m de alguien empiezan a irse caminando, más rápido cuanto más cerca. A 1,6 m corren un ratito, y si uno se les viene encima corriendo, aletean. Al que viene rápido se le escapan de más lejos. Si uno se queda quieto seis segundos, lo dejan acercarse a la mitad.
- **El grupo.** No se enciman, van para el lado de las demás y se contagian el susto. Cada una es más o menos miedosa.
- **Las cosas.** Cada gallina prueba 16 rumbos y elige el que más se parece a lo que quiere y no está tapado. Por eso corren pegadas a un cerco en vez de trabarse, y salen del rincón por el costado.
- **Las patas.** El paso va a la velocidad que lleva cada una, así no patinan. Al pasar de caminar a correr sigue con la misma pata.

**Son supuestos:** las distancias y las velocidades. De gallinas sueltas en un patio no encontré medidas. Lo más parecido son gallinas de jaula de hoy, en Australia: se retiraban a 1 m en promedio, entre 0,46 y 1,70 ([Edwards y otros, 2019](https://doi.org/10.3390/ani9050211); leído por extractor automático, verificar). Las nuestras se van de más lejos para que se note en el juego.
