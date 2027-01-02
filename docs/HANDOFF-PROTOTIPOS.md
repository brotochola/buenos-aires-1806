# Handoff: animales y plantas nuevas

Para el que toque los animales, las plantas o el pasto. Escrito el 31/12/2026 y actualizado ese día a las 20. Leé antes [HANDOFF.md](HANDOFF.md): cómo trabaja Facundo, los límites y cómo se prueba.

## Cómo está
**Todo lo que eligió Facundo ya está en el juego.** Falta que él lo mire ahí (tareas 70 y 71 de [BACKLOG.md](BACKLOG.md)). Cómo se hizo y cuánto cuesta está en los capítulos 53, 56 y 58 del [DEVLOG.md](DEVLOG.md).

Las páginas de `/prototipos/` quedan para mirar cada cosa de cerca y para probar algo nuevo antes de llevarlo al juego.

## Qué eligió Facundo (31/12)
Lo que quedó afuera ya no está en las páginas.

**Animales.** Van los animados. Afuera:
- La gallina, el caballo y el toro sin animación, y el perro que solo camina.
- El pollito, la garza blanca, la paloma sin animación y la lisa. De las palomas queda la barrada, y de las garzas la gris.
- Del chancho rosado, las dos ovejas de más (esquilada y con cuernos) y el gato no dijo nada. Siguen en la página y **no van al juego** hasta que él lo diga.
- Vio tres cosas mal, y ya están arregladas: la nariz blanca del perro chico, el cuello de la oveja al bajar a comer, y el paso de quieta a pastando de la vaca.

| Planta | Qué decidió |
|---|---|
| Naranjo, limonero, duraznero | La nueva, con las ramas más gruesas |
| Sauce, pita, alfalfa, cebolla, habas | La nueva |
| Totora, junco, carrizo, cardo de Castilla, cardo negro | La nueva: "me encantan" |
| Rosa criolla y clavel | Van en **macetas que se puedan reusar** por la ciudad y las casas |
| Diente de león | Al costado de los arroyos y los zanjones |
| Ombú | El 31/12, el de hoy más grande. El 2/1/2027 vio tres y eligió el viejo y grande, uno solo para todo el juego |
| Parra | La más liviana: la de hoy, con 1.836 triángulos contra 34.316 |
| Madreselva, higuera, membrillo, tala, ceibo, tuna, lengua de vaca | Quedan como están |
| Llantén, malva, lechuga | Afuera |
| Repollo | Afuera, **también del juego** |
| Pasto, paja, trigo | Se hacen con el pasto nuevo (tarea 64). La paja es ese pasto, amarillo |

**De la rosa trepadora no dijo nada:** está solo en la página.

**Jinetes:** cualquiera puede montar. Todos a horcajadas, también las mujeres (él vio la versión de costado y la hizo sacar). Una postura para cada andar, recado criollo y rebenque en la mano derecha. Las fuentes están en [recado.md](referencias/recado.md). **Falta que mire** el rebozo de las mujeres a caballo, que se rehízo el 31/12.

**No se buscan más modelos** (él, 31/12): alcanza con los animales de animaJS y las plantas de WeedsJS.

## Qué hay hecho
| Página | Qué muestra | Código |
|---|---|---|
| [/prototipos/](http://localhost:8000/prototipos/) | Los animales, juntos o de a uno. El caballo, además, con recado y ocho jinetes | `index.html`, `ver.js`, `manada.js`, `fichas.js` |
| [/prototipos/plantas.html](http://localhost:8000/prototipos/plantas.html) | Las plantas que quedaron, y las macetas con cada flor | `plantas.html`, `ver_plantas.js`, `plantel.js`, `fichas_plantas.js` |
| [/prototipos/casas/](http://localhost:8000/prototipos/casas/) | Siete casas de campo, del rancho cuidado a la tapera, con sus tres versiones por distancia, y leña, piedras, tocones y pozos | `casas/` |
| [/prototipos/arboles.html](http://localhost:8000/prototipos/arboles.html) | Cada árbol dos veces, como era antes y como es ahora. La cámara se aleja sola y vuelve, para ver si cambia | `arboles.html`, `ver_arboles.js`. Los materiales, la luz y las distancias son las del juego. Los modelos y las fotos de antes están en `arboles/` (1,9 MB) y no los usa nadie más |
| [/prototipos/cercos.html](http://localhost:8000/prototipos/cercos.html) | Dos cercos de tuna (el cactus) o de pita, como era antes y como es ahora. La cámara se aleja sola y vuelve, para ver si cambian de forma | `cercos.html`, `ver_cercos.js`. Las mallas y las distancias de ahora son las del juego. Las de antes: la tuna se arma en la página y la pita está en `pita_antes.bin` (61 KB) |
| [/prototipos/gallinas.html](http://localhost:8000/prototipos/gallinas.html) | Un patio de rancho, en primera persona, con 10 a 100 gallinas que andan en bandada y se escapan de uno y de los vecinos | `gallinas.html`, `ver_gallinas.js`, `patio.js` (qué hay en el patio) y [`mundo/animales/bandada.js`](../mundo/animales/bandada.js) (lo que hacen las gallinas: el juego usa el mismo archivo). Se prueba sin navegador con `node pruebas/bandada.mjs` |
| [/prototipos/palomas.html](http://localhost:8000/prototipos/palomas.html) | Palomas y gaviotas en la plaza, los techos, la playa y el palomar de una quinta, en primera persona. Los edificios, el piso, el río y la luz son los del juego; faltan la gente, el mercado y las plantas de la plaza | `palomas.html`, `ver_palomas.js`, `vecinos.js` (los que pasan caminando: también los usan las gallinas) y, en `mundo/`, los mismos archivos que usa el juego: `animales/aves.js`, `lugares.js`, `donde.js` y `oeste/palomar.js`. Se prueba sin navegador con `node pruebas/aves.mjs` |
| [/prototipos/cuadra.html](http://localhost:8000/prototipos/cuadra.html) | Una cuadra del centro, con las paredes torcidas y los cantos redondos. Un botón muestra cómo era derecha. Usa las casas del juego, no una copia: lo que se cambie en `mundo/ciudad/` se ve acá | `cuadra.html`, `ver_cuadra.js` |
| [/prototipos/manzanas/](http://localhost:8000/prototipos/manzanas/) | Mapa de qué había en cada manzana hacia 1806, con fuentes | Se edita `datos.js`, `padrones.js`, `supuestos.js`, `fachadas.js` o `plantilla.html`, y `node prototipos/manzanas/armar.mjs` rehace `index.html` y `negocios.json` |
| [/prototipos/quintas.html](http://localhost:8000/prototipos/quintas.html) | Las quintas con las casas calcadas de nuevo del plano, y un botón para ver cómo eran antes. Usa el campo del juego | `quintas.html`, `ver_quintas.js`, `antes/quintas.json` (las de antes; cuando Facundo las apruebe se puede borrar) |
| [/prototipos/ombues.html](http://localhost:8000/prototipos/ombues.html) | El ombú, de cerca y de lejos, con una persona al pie. Cómo se ve al alejarse está en la página de los árboles | `ombues.html`, `ver_ombues.js`. El modelo es el del juego |
| [/prototipos/lugares.html](http://localhost:8000/prototipos/lugares.html) | Quince iglesias, conventos, plazas y huecos en su lugar, con cada uno en los planos de c. 1800, 1805 y 1814. Usa el campo y el centro del juego | `lugares.html`, `ver_quintas.js` (el mismo), `centro.js` (las casas del centro con sus rejas y puertas), `planos/` |
| [/prototipos/bajo.html](http://localhost:8000/prototipos/bajo.html) | El bajo entre el Retiro y los Recoletos, con los planos de c. 1800, 1805 y 1814. Usa el campo del juego | `bajo.html`, `ver_quintas.js` (el mismo), `planos/bajo.webp` |
| [/prototipos/arboledas.html](http://localhost:8000/prototipos/arboledas.html) | Cinco calles de árboles, cada una con su plano. Usa el campo del juego | `arboledas.html`, `ver_quintas.js` (el mismo), `planos/` |
| [/prototipos/tiendas.html](http://localhost:8000/prototipos/tiendas.html) | Un negocio de cada rubro en dos cuadras del centro, con letreros o sin ellos. Usa las casas del juego | `tiendas.html`, `ver_tiendas.js` (en qué casa va cada uno: `NEGOCIOS`). Los negocios están en `mundo/tiendas/`: los textos y las medidas en `rubros.js`, las formas en `armar.mjs`, los dibujos en `pinta.js`. Al cambiar algo, `npm run tiendas` |
| [/prototipos/carga.html](http://localhost:8000/prototipos/carga.html) | La pantalla de carga del juego, sola: trece fotos que van pasando, con el nombre. La carga es simulada y dura 30 segundos. Con las flechas se pasa de foto | `carga.html` y `ver_carga.js`. Lo demás es del juego, en [`src/pagina/`](../src/pagina/): `carga.js` (la pantalla), `postales.js` (qué foto es cada una) y `carga.css`. Las fotos se sacan con `node pruebas/postales.mjs buenas` y se achican con `node prototipos/taller/postales.mjs` (cuál toma va, y cómo se recorta, en `elegidas.mjs`) |
| [/prototipos/papeles.html](http://localhost:8000/prototipos/papeles.html) | Los papeles que se pegaban en las paredes, del 18 de junio al 31 de agosto de 1806. Se elige el día y el lugar, se camina y se leen con la E. Usa las casas, la plaza y la luz del juego | `papeles.html`, `ver_papeles.js`. Los papeles son los del juego: `mundo/papeles/`. Al cambiar un texto o una fecha, `npm run papeles` |
| [/prototipos/sonidos.html](http://localhost:8000/prototipos/sonidos.html) | Cada sonido suelto, con su autor y su licencia, los que faltan, y seis lugares para caminar escuchando | `sonidos.html`, `ver_sonidos.js`. La lista, en `mundo/sonido/lista.js`; el motor, en `src/sonido/`. Se prueba sin navegador con `node --expose-gc pruebas/sonido.mjs` |
| [/prototipos/lavanderas.html](http://localhost:8000/prototipos/lavanderas.html) | Las seis lavanderas en la orilla, de cerca y en cámara lenta: lavando, contestando o escuchando | `lavanderas.html`, `ver_lavanderas.js`. Ellas son las del juego: `mundo/playa/lavanderas.js` |
| [/prototipos/calle.html](http://localhost:8000/prototipos/calle.html) | Lo que hacen los vecinos en la calle, contra una pared: todos juntos, un cuerpo solo o una cosa sola, a las cuatro horas del día y en cámara lenta | `calle.html`, `ver_calle.js`. La gente y las animaciones son las del juego: `mundo/vida/calle.js` |
| [/prototipos/charlas.html](http://localhost:8000/prototipos/charlas.html) | Doce vecinos que conversan según el día: se cambia la fecha con una barra, se los oye al acercarse, se les pregunta, y un panel dice quién sabe qué | `charlas.html`, `ver_charlas.js`. Los textos (`recursos/dichos/`), la memoria y el dibujo son los del juego |
| [/prototipos/candombe.html](http://localhost:8000/prototipos/candombe.html) | El candombe, de cerca y en cámara lenta, con el sonido: la rueda entera, cada tambor, las manos, los que bailan y los que miran | `candombe.html`, `ver_candombe.js`. Ellos son los del juego: `mundo/candombe/candombe.js` |
| [/prototipos/interfaz.html](http://localhost:8000/prototipos/interfaz.html) | La interfaz del juego, sin cargar el juego: lo que se ve jugando, la pausa, la configuración, la depuración y el mapa para aparecer en otro lado. Sirve para tocar el aspecto sin esperar la carga. Atrás hay fotos, y los tiempos son inventados. Teclas: Esc, T, M, y 1 a 4 para la hora | `interfaz.html` y `ver_interfaz.js`. Lo demás es del juego, en [`src/pagina/`](../src/pagina/), `interfaz.css`, `pausa.js`, `obra.js` (la depuración), `marcador.js` (lo que se ve jugando), `opciones.js` (la tabla de opciones), `papel.js` y `guia.js` (el mapa). Los adornos y el papel se rehacen con `node prototipos/taller/adornos.mjs` y `papel.mjs` |
| [/prototipos/historia.html](http://localhost:8000/prototipos/historia.html) | La historia entera: la carreta, la gente del camino, las tres casas por dentro, la noche y las naranjas. El panel (H) salta a cualquier parte | `historia.html`, `historia.css` y `ver_historia.js`. Lo demás está en `mundo/historia/` y el libreto en `recursos/dialogos/llegada.ink`. Las casas las hace `npm run cuartos`. Se prueba con `node pruebas/historia.mjs viuda` (o `parda`, o `tonelero`) |
| [/prototipos/trepar.html](http://localhost:8000/prototipos/trepar.html) | Un patio con tapias de distinto alto, barriles y techos de donde caerse, para saltar, caer y trepar sin cargar el juego. Cada movimiento se puede ver solo, de costado y en cámara lenta | `trepar.html` y `ver_trepar.js`. Lo demás es del juego: `src/proezas.js` (las decisiones) y `mundo/vida/andar.js` (la mezcla de animaciones). Se prueba con `node pruebas/trepar.mjs` |
| [/prototipos/mercado.html](http://localhost:8000/prototipos/mercado.html) | El mercado del suelo, para correrle por encima: cada zapallo, fruta y huevo sale volando, y las que venden se enojan y gritan. También hay cosas pesadas para empujar | `mercado.html` y `ver_mercado.js`. Lo demás es del juego: `mundo/plaza/` (`puestos.js`, `patadas.js`, `mercaderia.js`, `vendedoras.js`, `vendedoras_gestos.js`, `pesados.js`) y `src/pagina/gritos.js` |
| [/prototipos/puerto.html](http://localhost:8000/prototipos/puerto.html) | El movimiento del puerto: el desembarco al lado del Fuerte y la carga frente a la Aduana, con la espuma del agua. Se puede acelerar hasta 8 veces y cambiar la hora | `puerto.html` y `ver_puerto.js`. Lo demás es del juego: `mundo/playa/puerto.js` y `espuma.js`. En la dirección: `v=aduana` elige el lugar, `seg=60` arranca un minuto adelantado, `pelado` saca la ciudad y el campo, y carga en la mitad |

Lo que después va a usar el juego conviene escribirlo desde el principio en `mundo/`, y que la página lo tome de ahí, como hacen el pasto y las gallinas: así lo que se prueba es lo mismo que entra.

`escena.js` es el campo, el sol y la cámara de las tres (en la de las gallinas, la cámara es uno caminando). `carteles.js` pone los nombres en las fotos de conjunto. `nuestros.js` trae las plantas del juego para comparar. Para eso `mundo/plantas/plantas.js` exporta cinco funciones en su último renglón. Las matas que el juego dibuja solo están copiadas en `plantas/hoy_campo.webp` y `hoy_plaza.webp`. Los controles también se ponen en la dirección, y sirve para sacar fotos iguales: `?que=caballo&clip=trote&monta=mujer&nuestro=0&t=3.5&yaw=1.2&pit=.15&d=6`. `t` congela el tiempo.

**Cómo funciona.** Las bibliotecas de Max Liebscher calculan animales y plantas con cuentas, en JavaScript. Acá se las llama una sola vez, en Node, y se guarda el resultado. El juego no lleva nada de ellas.
- **Animal:** la malla en tres tamaños (7.000, 2.200 y 500 triángulos; cambia a los 16 y a los 45 m; los chicos, más cerca, y la gallina tiene sus propias distancias) y un `.bin` con las posturas, que la placa lee como textura. Muchos animales iguales son un solo dibujo por tamaño. Las aves no tienen huesos sino piezas sueltas: cada pieza se trata como un hueso. El relieve del pelo, las plumas o la lana es una foto que se repite (`PELAJE`, en `mundo/animales/posa.js`).
- **Jinete:** es la persona del juego (`mundo/vida/<quien>.glb`) con posturas grabadas al compás del caballo. Desde los 9 m usa una malla liviana. La pollera, el rebozo y el faldón vienen simulados de antes.
- **Planta:** variantes en tres tamaños, con el color en cada punto. El viento se hace en la placa.

### Rehacer los archivos
Las dos bibliotecas son MIT y no están en el repo. Bajalas a una carpeta tuya, vacía y fuera del proyecto. animaJS completa pesa más de 300 MB; así baja solo lo que hace falta, en segundos (probado el 31/12 en Git Bash; con una barra adelante de cada archivo no baja nada):
```
# WeedsJS 0.24.1. Ese repo no tiene etiquetas de versión: va por commit
git init weedsjs && cd weedsjs && git remote add origin https://github.com/maxliebscher/WeedsJS
git sparse-checkout set --no-cone 'src/*' LICENSE package.json
git fetch --depth 1 --filter=blob:none origin ffd691e7a6c3a971dd07d5c565cfee4055730a9a && git checkout FETCH_HEAD && cd ..

# animaJS 0.7.1
git clone --depth 1 --branch v0.7.1 --filter=blob:none --sparse https://github.com/maxliebscher/animaJS animajs
cd animajs && git sparse-checkout set --no-cone 'src/*' LICENSE THIRD_PARTY.md assets/animals.json $(printf 'extras/sculpts/%s.glb ' horse cow domestic-cat) $(printf 'assets/animals-%s.glb ' cattle equines flock pasture farmyard smallholding workingDogs poultry farmBirds farmWater streets riverside paddock farmSmall)
```
Desde la raíz del proyecto:
```
node prototipos/taller/animales.mjs <animajs> caballo toro     # la lista entera está en especies.mjs
node prototipos/taller/gallina.mjs <chicken.glb>     # la gallina, de Sketchfab: no sale de animaJS (planes/gallina-nueva.md)
node prototipos/taller/pelo.mjs; node prototipos/taller/plumas_y_lana.mjs     # las fotos de pelo, plumas y lana
node prototipos/taller/revisa.mjs caballo toro     # que nada se hunda ni patine
node prototipos/taller/montura.mjs                 # el recado: después del caballo
node prototipos/taller/jinetes.mjs mujer negro     # los que montan: después de la montura. 18 s por mujer
node prototipos/taller/plantas.mjs <weedsjs> cardo totora
node prototipos/taller/arboles.mjs <weedsjs> parral pita     # también naranjo, limonero, durazno y sauce
```
Si se rehace el caballo, hay que rehacer la montura y los jinetes, en ese orden.

Para sumar un animal alcanza con un renglón en `taller/especies.mjs` y otro en `fichas.js`. Una planta, en `taller/plantas.mjs` (o `arboles.mjs`) y en `fichas_plantas.js`.

## Los animales
Qué se sabe de cada uno en 1806, con página: [animales.md](referencias/animales.md). Para tener en cuenta al elegir:
- **Buey:** animaJS no tiene. Es el toro con otro pelaje.
- **Gaviota:** es una europea, repintada y agrandada para que sea la que cuenta Vidal (la cocinera).
- **Razas europeas:** la vaca es una Holstein; la oveja con cuernos, alemana; el chancho peludo, húngaro; el perro chico, un terrier inglés posterior a 1806.
- **Están solo para comparar:** el chancho rosado (parece de criadero) y la oveja esquilada (en julio no se esquila).
- **Suposiciones:** el gato, el pollito y la garza gris.

## Las plantas, en el juego
De las plantas de la página salen las del juego, con un comando que tarda 15 segundos. Va después de `plantas.mjs` o `arboles.mjs`, y se puede repetir:
```
node prototipos/taller/al_juego.mjs
```
Escribe `mundo/plantas/mallas.bin` (7,6 MB) y `mallas.json`, y las fotos de lejos de la pita, las cebollas y las habas en `cercos.webp` y `huerta.webp`. De los árboles guarda solo el de cerca: después hay que correr `node mundo/plantas/taller/copas.mjs`, que hace los de lejos. Ahí también se corrigen los colores (`PINTA`): la espiga de la totora salía naranja al sol, y el cardo, celeste.

| Archivo | Qué hace |
|---|---|
| `mundo/plantas/mallas.js` | Lee las mallas: `malla('totora1', 'medio')`. Todas usan un solo material, `matPlanta()` |
| `mundo/plantas/lejos.js` | Los árboles de lejos: `malla('sauce0', 'copa')` con `matCopa()`, y más allá `Fotos`, una foto del lado desde el que se lo mira |
| `mundo/plantas/taller/copas.mjs` | Hace los árboles de lejos a partir del de cerca. La tabla `ARBOLES`, arriba, dice cuánto detalle lleva cada uno |
| `mundo/plantas/macetas.js` | Cuatro macetas de barro y un cajón. `cabe(flor, maceta)` dice dónde va cada planta y de qué tamaño |
| `mundo/plantas/plantas.js` | La ciudad: macetas (`ARREGLOS` dice qué se combina en cada lugar), frutales de los patios y cardos de la barranca |
| `mundo/oeste/matas.js` | El campo: totora, junco, carrizo, cardos, lengua de vaca, diente de león y alfalfa. Se siembran alrededor del jugador, en casilleros de 12 m |
| `mundo/oeste/oeste.js` | Los árboles y los cercos del campo |
| `mundo/oeste/sembrados.js` | Las hileras de cebollas y habas. El trigo es pasto: está en `pasto.js` |

**Para tener en cuenta:**
- El material sabe qué es cada punto por el cuarto valor del color: 1 hoja, 0,67 pétalo, 0,33 tallo o fruta, 0 tronco. El tronco lleva corteza dibujada en la placa.
- Donde la tierra cae a más de 45 grados no se siembra nada (`aPique`, en `matas.js`).
- De cada planta hay tres tamaños: cerca, medio y lejos. Los dos últimos de las plantas bajas los hace `adelgaza()`, en `al_juego.mjs`: quedan todas las hojas, cada una con menos triángulos. La biblioteca los aligera tirando hojas, y se notaba al alejarse. `BAJAS` dice cuántos triángulos lleva cada una. La pita pasa por lo mismo desde el 2/1/2027, con dos arreglos antes: `suelda()` junta los puntos repetidos y `deAbajo()` le deja una sola cara a cada hoja de lejos. Después de tocarla, `node pruebas/siluetas.mjs`.
- `node prototipos/taller/al_juego.mjs mallas` rehace solo las mallas, sin volver a guardar las fotos de lejos, que pierden un poco de calidad cada vez.
- De lejos, todos los árboles son el mismo de cerca (capítulo 108 del devlog). Después de tocar uno, `copas.mjs` y `node pruebas/arboles.mjs`.
- Si se corre el taller viejo (`mundo/oeste/taller/`), después van `aire.mjs`, `ombues.mjs`, `al_juego.mjs` y `copas.mjs`, en ese orden.
- Los cardos en flor son de primavera y verano, y el juego pasa en julio. Facundo los vio y los quiere.
- La parra va con hojas aunque sea invierno. Es regla de Facundo ([PLAN.md](PLAN.md)).

## Los animales, en el juego
Salen de las posturas de la página, con un comando que tarda unos segundos. Va después de `animales.mjs`, `montura.mjs` y `jinetes.mjs`:
```
node prototipos/taller/animales_al_juego.mjs
```
Escribe `mundo/animales/fauna.bin` (8,8 MB): solo los animales y los movimientos que el juego usa, comprimidos.

| Archivo de `mundo/animales/` | Qué hace |
|---|---|
| `especies.js` | Tamaño, pelajes, cuánto ocupa y qué hace cada uno cuando nadie lo mueve. **Es lo primero que hay que mirar** |
| `fauna.js` | Los dibuja. `F.animal('vaca', 'pasta')`, `F.monta(b, 'mujer', 2)`, `F.hace(b, 'ladra')`: está explicado arriba de todo |
| `posa.js` | El programa de la placa que lee las posturas. Lo usan el juego y la página |
| `jinetes.js` | La gente a caballo y el recado |
| `sueltos.js` | Los que andan solos: pavos, patos, ratas y perros |
| `gallinas.js` | Las gallinas: dónde están, de quién se escapan y qué no atraviesan. Son 160 en total y se mudan a las casas que uno tiene cerca |
| `bandada.js` | Lo que hace cada gallina: las cuentas solas, sin nada de dibujo |
| `palomas.js` | Las palomas y las gaviotas del juego: cuántas hay, de quién se escapan y qué no atraviesan. Las que están lejos de uno no se calculan |
| `aves.js` | Lo que hace cada paloma y cada gaviota: las cuentas solas, sin nada de dibujo |
| `asustan.js` | De quién se escapan todas las aves: el que juega, la gente, las carretas y los animales grandes. Se mira una sola vez para gallinas, palomas y gaviotas |
| `lugares.js`, `lugares.bin` | Qué tan alto es todo en la plaza, la costa, la quinta del palomar y el matadero, y en qué cornisas entra una bandada. El archivo lo arma `npm run aves` (`ubicar.mjs`), en medio minuto. Los puestos, los barriles y las carretas los agrega el juego al cargar (`tapa`) |
| `donde.js` | Dónde anda cada bandada al empezar, y los lugares del piso, puestos a mano |

El resto del juego los pide por `V.animal()` y `V.monta()`, de `mundo/vida/vida.js`. Dónde va cada uno: `mundo/oeste/habitantes.js` (campo y ranchos), `tropas.js` y `paradas.js` (carretas y matadero), `mundo/playa/playa.js`, `mundo/plaza/mercado.js` y `src/dibujo/visor.js` (la plaza).

**Para tener en cuenta:**
- Un animal no tiene esqueleto. Si algo cuelga de él, va con `F.cuelga()`; para saber dónde está un punto del cuerpo, `F.ata()`.
- La velocidad de las patas sale de cuánto se movió: alcanza con mover `b.caja`.
- `pisa` dice qué tan ancha es la senda que deja en el pasto. En los chicos es cero.
- Con la luz del juego los colorados salían anaranjados: por eso cada pelaje le saca un poco de color al modelo.
- Si cambia lo que se baja, actualizá `BAJADA` en `src/dibujo/carga.js`. `node pruebas/carga.mjs` avisa. Hoy son 90,6 MB.
- Los animales de la versión anterior siguen en `mundo/vida/` y nadie los usa (tarea 74).

**Licencias:** las dos bibliotecas son MIT. Los avisos están en [LICENCIAS.md](LICENCIAS.md) y los créditos en el README. El caballo y la vaca salieron de Tripo Studio. Del gato, que está solo en la página, no se sabe el origen: averiguarlo antes de llevarlo al juego.

## Con quién te podés pisar
Hay otras sesiones en la misma carpeta, con cambios sin guardar en git. Mirá `git status` antes de empezar y no incluyas archivos ajenos en un commit.
- **La ropa y las caras:** `mundo/vida/tela.js`, `cara.js`, `editor/`, `gente/`, `personajes.html`, `blender/gente/`. Los jinetes usan `tela.js`: se importa, no se toca. Esa sesión avisó que Facundo ya aprobó las camisas, los chalecos y el rebozo rehechos, y que están en `main`. **Falta pasarlos a los jinetes.**
- **Los saltos de un lugar a otro** (tarea 65) los hace la sesión de la ropa: toca `oeste.js` y `sembrados.js`.

## Los árboles, al alejarse
De lejos cada árbol es el mismo de cerca, con las mismas ramas y las hojas juntadas de a grupos en tarjetas. Más allá es una foto, sacada desde ocho costados. Está contado en el capítulo 108 del devlog.

- **No hagas a mano un árbol de lejos.** Los hace `node mundo/plantas/taller/copas.mjs`, en medio minuto.
- **Mirá el cambio en [la página](http://localhost:8000/prototipos/arboles.html)** antes de tocar las distancias de `HASTA`, en `campo.js`.

## Lo que quedó flojo o sin mirar
- Señora al trote: un pliegue chico en la espalda. Mujer quieta: el cabo del rebenque atraviesa apenas el rebozo.
- Negro y forastero al galope: el pecho del saco se infla. Es la camisa rota de abajo, y se arregla con las camisas rehechas.
- Sin mirar: las mujeres a caballo a media distancia y de lejos, después del cambio del rebozo.
- El rebozo lo revisé en fotos seguidas, no en movimiento.
- Chancho: al revolcarse queda entre 4 cm hundido y 3 cm en el aire.
- Las pezuñas de lejos de ovejas y chanchos: les di más triángulos y no las volví a mirar.

## El pasto
Está en `mundo/oeste/pasto.js`, explicado arriba de todo. [La página](http://localhost:8000/prototipos/pasto.html) usa ese mismo archivo, así que lo que se prueba ahí es lo del juego. La idea salió de mirar la demo de Grassworks; el código es todo nuestro, porque ese es un producto pago.

**Lo que eligió Facundo el 31/12:** los valores de `CONFIG`. Después, al sacar el aro que se veía alrededor del jugador, los tres triángulos por hoja pasaron de llegar a 7 metros a llegar a 10. En el panel de la página se cambian los triángulos por hoja y a qué distancia, el largo, el grosor y la cantidad.

- **Qué crece en cada lugar** lo dice `queCrece`: pasto corto, paja, trigo en surcos o nada. En la barranca, el foso y al pie de los muros lo dice `VERDE`, en `visor.js`.
- **Una hoja es siempre la misma,** de cerca y de lejos. Los anillos (`LADOS`) son para la velocidad: un cuadrado de 4 m son dieciséis de 1 m, con las mismas hojas. Mover `cambia`, en `CONFIG`, no tiene que cambiar la imagen.
- **Se aplasta** con `pisa(x, z, radio)`. Lo llama `pisan()`, en `visor.js`: el jugador, la gente y los animales grandes. Se levanta en 45 segundos. Faltan las ruedas de las carretas.
- **De noche** le llega la luz de los faroles, calculada en la punta de cada hoja (`FAROL_EN_PUNTA`, en `materia.js`).
- **Termina a los 58 metros,** y en campo abierto se nota (tarea 73).

**Para medir,** no sirven los cuadros por segundo ni el reloj de la placa: los dos incluyen la espera de la pantalla. `tanda()`, en `ver_pasto.js`, dibuja varios cuadros seguidos y espera a la placa. En la consola, `PROTO.mide(['nada', 'nuevo'])` lo compara con el campo sin pasto.

## Las casas

`prototipos/casas/` es una escena suelta, con su propio cielo y su propio piso. Los ranchos no son modelos guardados: los arma `mundo/oeste/rancho.js` con unos números (largo, ancho, cuánto está gastado, si tiene galería, si se cayó una punta), y **es el mismo archivo que usa el juego**. Los números de los siete están en `casas/disposicion.js`.

De los escaneos quedaron la foto de la paja y la del adobe (`mundo/oeste/tex/rancho/`), un techo, la leña, las piedras, los tocones y una calavera de vaca. Los autores están en el README y en la página. Son todos CC BY: se pueden subir, pero hay que nombrar al autor y decir qué se cambió.

`lib/` trae dos piezas de afuera, las dos MIT: `OrbitControls.js` de three.js y el lector de mallas de meshoptimizer.

`node prototipos/taller/techo_alto.mjs` vuelve a armar `mundo/oeste/techo_alto.glb` a partir de los tres techos del prototipo. `node prototipos/taller/cosas_de_rancho.mjs` hace lo mismo con la leña, los tocones y lo que queda tirado (`mundo/oeste/cosas_de_rancho.glb`).
