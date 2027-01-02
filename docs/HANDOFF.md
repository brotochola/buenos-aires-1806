# Handoff

Para retomar en un chat nuevo. Leé esto primero, después [CLAUDE.md](../CLAUDE.md) (las reglas de trabajo), [BACKLOG.md](BACKLOG.md) (lo que falta) y [PLAN.md](PLAN.md) (lo decidido sobre el juego). El [DEVLOG.md](DEVLOG.md) es largo: abrí solo el capítulo que haga falta.

- **Repo:** https://github.com/brotochola/buenos-aires-1806
- **Online:** https://buenos-aires-1806.vercel.app/ (Vercel, se publica solo con cada push a `main`). Las cabeceras que piden los hilos están en `vercel.json`. La dirección vieja de GitHub Pages ya no arranca: ahí no se pueden poner
- **Qué es:** la Plaza Mayor de Buenos Aires en julio de 1806, en three.js, que se camina en tercera o primera persona. Va camino a ser un juego.
- **Clonar liviano:** `git clone --single-branch --depth 1 <repo>`. La rama `fuentes-pesadas` tiene archivos de Blender y no hace falta casi nunca.

## Cómo quiere trabajar Facundo
- **Investigar antes de modelar:** pinturas, documentos, viajeros. Mostrarle las fuentes. Lo hecho de memoria le pareció "una falta de respeto".
- **Antes de modelar de cero, buscar un modelo libre** y adaptarlo.
- **Realista, nada de low poly.** Si algo se puede hacer fácil, hacerlo fácil.
- **Mostrar imágenes del avance** seguido, y contar qué se hace. No mandar renders grises ni sin textura.
- **Anotar todo lo que pide** en BACKLOG.md, con el número siguiente. Lo que se decide, en PLAN.md. Ideas lejanas, en IDEAS.md.
- **Commits chicos y explicados,** devlog completo con imágenes: va a hacer un video de YouTube.
- Habla en rioplatense. Es desarrollador web senior.

## Límites que puso
- Sin agua ni charcos en el piso. Los arroyos y zanjones sí llevan agua.
- Por ahora sin ingleses, sin voces y sin bocas que se mueven.
- Sin ciclo de día y noche: cuatro momentos fijos (teclas 1 a 4).

## Cómo está armado
Tres hilos: `principal.js` (teclado, mouse y menús) → `fisica.js` (Rapier, 60 Hz) → `visor.js` (three.js en un OffscreenCanvas). Se pasan columnas de datos definidas en `datos.js`, por memoria compartida (`src/lib/sab-polyfill`, transporte `shared`): el que escribe llama a `commit()` y el que lee a `pull()`. Nada llega solo. Sin build.

**Dónde está cada archivo.** Más abajo se los nombra sin la carpeta:
- `src/`: `principal.js`, `fisica.js`, `pinta.js` (los hilos), `datos.js`, `terreno.js`, `ajustes.js`, `rutas.js`, `calles.js` (la gente de las calles), `caminos.js` (por dónde se puede caminar).
- `src/dibujo/`: `visor.js`, `carga.js`, `materia.js`, `imagen.js`, `lente.js`, `aire.js`, `nubes.js`, `huellas.js`, `faroles.js`, `estreno.js`, `juntar.js`, `recorte.js`, `detalle.js`, `marca.js`, `arreglos.js`, `bandera.js`.
- `src/pagina/`: `carga.js`, `carga.css`, `postales.js`, `interfaz.css`, `marcador.js`, `pausa.js`, `opciones.js`, `obra.js`, `panel.js`, `papel.js`, `guia.js`, `lugares.js`, `charla.js`, `sonido.js`.
- `mundo/`: una carpeta por tema. En `plaza/` están `piezas.js`, `piso.js` y `mercado.js`; en `playa/`, `playa.js`, `rio.js` y `lavanderas.js`; en `vida/`, `vida.js`, `vecinos.js` y `personas.js`; en `pulperia/`, `pulperia.js`, `parroquianos.js` y `posturas.js`.
- **Para bajar un archivo** se escribe la ruta desde la raíz: `fetch(SITIO + 'recursos/tex/luz.json')`, con `SITIO` de `src/rutas.js`.

**Ejes:** x = norte, z = este (río), y = arriba, en metros. El centro es la Recova. En Blender, y = −z.

| Tema | Dónde |
|---|---|
| Materiales y luz | `materia.js` (`materia`, `materiaGente`, `materiaCosa`, `mugre`) |
| El pie de las paredes | `zocalo()` en `materia.js` (la tierra pegada a la pared) y `junto` en `materiaSuelo` (la del piso). Salen de la altura sobre la calle y de la imagen de alturas: una pared nueva lo tiene sola |
| Edificios de la plaza, sus ocho manzanas y las iglesias | `blender/plaza.py` |
| Arreglos al modelo de la plaza | `arreglos.js`, al cargar y sin Blender: `separa()` corre dos o tres centímetros un material que está en el mismo plano que otro (la lista es `CORRE`), y `pasaje()` arma el piso de la puerta del Fuerte. Si se rehace `plaza.glb`, correr `node pruebas/encimadas.mjs plaza` |
| El resto de las casas del centro | `mundo/ciudad/casas.js` (qué forma tiene cada una) y `mundo/ciudad/ciudad.js` (qué se dibuja según la distancia). Salen de `mundo/mapa/mapa.json` al cargar, sin Blender |
| Que las casas no queden derechas | `mundo/ciudad/torcer.js`: una sola cuenta dice cuántos centímetros se corre cada lugar de la ciudad, y cuánto está en `MEDIDAS`, arriba. **Lo que se apoye en una pared tiene que correrse con ella:** `CIUDAD.corre(x, y, z)` para un punto y `CIUDAD.acomoda(...)` para una pieza con matriz. A menos de 60 m del que juega, la manzana se cambia por otra con más puntos, que se dobla de verdad y tiene los cantos redondos (`cantos.js`). Esa la arma otro hilo (`manzana.js`) en una memoria compartida con lugar para nueve manzanas, y `torcidas.js` las pide y las prende. Las iglesias, los edificios del rey y lo de la plaza van derechos (`rectos()`, en `casas.js`). La física choca con las paredes sin torcer: son pocos centímetros. Qué es dato y qué es supuesto: [ficha](referencias/paredes.md) |
| Los negocios | `mundo/tiendas/` ([ficha](referencias/tiendas.md)). Qué casa es un negocio: `lugares.json`, que sale de la lista de las manzanas con `node mundo/tiendas/repartir.mjs`. **Si cambian la lista o las casas del mapa, correrlo de nuevo, y después `npm run carteles`.** `casas.js` abre el hueco y `tiendas.js` pone el local: entero hasta 32 m, y más lejos una foto de frente (`tarjetas.mjs`). Los de la plaza y la Recova van aparte, en `lugares_plaza.json`, que sale del mismo programa: esas casas están en `plaza.glb`, y `locales.js` les recorta la pared al cargar, donde había una ventana o una puerta. **Si se rehace `plaza.glb`, correr también `repartir.mjs`.** Si cambia el aspecto de alguno, `npm run tiendas`. Se prueba con `node pruebas/tiendas.mjs` |
| Adentro de los negocios | `mundo/tiendas/adentro.js` tiene quién atiende, dónde se para y contra qué se choca: **si se corre un mueble en `armar.mjs`, hay que correrlo ahí también.** `encargados.js` mueve los 18 cuerpos al negocio más cercano y `gestos.js` tiene las posturas. `choques.js` recorta las paredes de la física y arma las mallas de día y de noche; las cambia `src/fisica.js`. Lo que dicen: `recursos/dialogos/tiendas.ink`, con los oficios en `mundo/vida/tenderos.js` y los dueños en `duenos.js`, que sale de `repartir.mjs`. Se prueba con `node pruebas/negocios.mjs` |
| El interior de las manzanas | `mundo/ciudad/fondos.js`: cuentas puras que reparten cada manzana en fondos y dicen qué hay en cada uno ([ficha](referencias/fondos.md)). Qué separa a cada vecino (tapia, tuna o nada) y cuántas de cada una está en `SEPARA`; cuánto pasto hay, en `VERDOR`. Ese pasto llega al piso por dos lados: en las manzanas de la Plaza, el azul de `piso.js`; en las demás, el verde y el azul juntos de `tUso` (`oeste.js`). Las tapias y las letrinas las levanta `casas.js`; pozos, hornos, árboles, canteros y gallinas los dibuja `mundo/oeste/` (`agrega()`, en `campo.js`). Solo el hilo del dibujo hace la cuenta: a la física le llegan los choques hechos |
| Luz horneada | `blender/hornear_luz.py` → `recursos/tex/luz_*` (imagen para paredes, imagen para piso, sondas en el aire) |
| El cielo | `nubes.js`: pinta las nubes de a cuadraditos en una imagen (el cielo visto desde abajo, con el cenit al medio) y funde cada una con la anterior. En la imagen va luz, no color: el color lo pone el domo, en `visor.js`. La forma de las nubes son las constantes de `PINTA`. El pedazo de cielo de la mañana es `ELEGIDO`. `reflejo()`, en `visor.js`, rehace el reflejo para el agua y los metales; el río lo devuelve entero con `uEspejo`. Ninguna nube puede tapar el sol (`claro()`), porque la ciudad tiene la luz horneada |
| Parámetros del dibujo y calidades | `ajustes.js`: la tabla con el valor de cada calidad. Un control nuevo es un renglón ahí y leer `A.clave` donde haga falta; si hay que rehacer algo cuando cambia, va en `REHACE`, en `visor.js`. `panel.js` arma los controles solo |
| Animales | `mundo/animales/`: `especies.js` (tamaño, pelajes y qué hace cada uno), `fauna.js` (cómo se dibujan), `sueltos.js` (los que andan solos), `gallinas.js` y `palomas.js` (los que andan en bandada). Para saber si uno se ve, `b.ve`: `b.caja.visible` solo sirve en los que llevan algo colgado. Los jinetes no tienen esqueleto: cada andar se graba en fase con el del caballo en `prototipos/taller/jinetes.mjs` y `animales_al_juego.mjs` lo mete en `fauna.bin`. `F.gesto(b, 'lazo')` cambia el gesto del jinete y `F.mano(b, 'der', o)` dice dónde tiene la mano |
| Gente | `vida.js`, `vecinos.js` (también a qué hora está cada uno: `sale()`), `personas.js`, `blender/gente/` |
| Mercado | `mercado.js`: quién vende, qué y dónde. Los puestos y el corral de la carne están en `blender/plaza.py` |
| Qué se manda a la placa | `recorte.js`: cada conjunto repetido guarda su lista entera para la sombra y dibuja solo lo que entra en la vista |
| Cambiar un modelo por otro sin que se note | `detalle.js`: cada copia lleva escrito desde y hasta qué distancia se ve, y la placa funde un modelo con el otro. También reparte entre cuadros el trabajo de armar las listas. Lo usan las quintas, las piezas de los edificios y el campo (`mundo/oeste/`); la ciudad, sus plantas y la gente todavía cambian de golpe |
| Pocos dibujos | `juntar.js`: al terminar de cargar pega las mallas quietas que comparten material. La malla original sale de la escena pero sigue mandando: se la prende y apaga con `visible`, como siempre |
| Pantalla de carga | Nada se ve hasta que está todo. `empezar()`, en `visor.js`, hace cada parte adentro de `parte('nombre', ...)`, de `src/dibujo/carga.js`, que avisa cuándo empieza y termina; `src/pagina/carga.js` tiene qué se lee y cuánto pesa en la línea. Atrás pasan trece fotos del juego ([`postales.js`](../src/pagina/postales.js)): si cambia mucho cómo se ve un lugar, se vuelven a sacar con `node pruebas/postales.mjs buenas <cuál>`, se elige la toma en `prototipos/taller/elegidas.mjs` y se achican con `prototipos/taller/postales.mjs`. Son las mismas del README. Al final `ensaya()` dibuja de verdad, tapado, hasta que sale parejo. **Lo que se agregue al juego se espera ahí:** si queda suelto, aparece con el juego empezado. Prueba: `pruebas/carga.mjs`, que también avisa si cambió lo que se baja (`BAJADA`) |
| Que no se trabe | `estreno.js`: ningún dibujo se hace hasta que la placa tiene listo su programa y sus fotos; mientras tanto se saltea. Lo que se agrega a la escena después de cargar se prepara antes de mostrarlo: `await estrena(grupo)`, en `visor.js`. Las tareas largas llaman a `await cede()`, de `detalle.js`, que suelta el hilo si ya pasaron 8 ms. **Para saltar a una vista,** la página avisa a dónde (`voy`), `OE.viaja()` arma lo de alrededor sin dejar de dibujar el lugar de siempre, y recién cuando está se salta (`llegue`). Lo que se arme por lugar va ahí, con `deAntemano()` |
| Del dibujo a la pantalla | `imagen.js`: la escena, la sombra de contacto y una sola pasada final con color, luz y grano. La sombra de contacto sale de la profundidad ya dibujada, no redibuja nada. Las hojas quedan afuera con `sinContacto()`, en `materia.js`: el alfa de la imagen dice dónde hay |
| Cuánto se aclara la imagen | `acostumbra()`, en `visor.js`. Mide de dos maneras y vale la que más aclara: las sondas de la luz horneada del centro, y el fotómetro de `imagen.js`, que resume lo que se ve en 24 × 14 cuadritos y lo lee sin frenar la placa. `NORMAL` es cuánta luz tiene una vista común a cada hora: lo que está por debajo se aclara |
| La lente | `lente.js`: el brillo alrededor de las luces y, mientras hay una charla, el fondo desenfocado. Lo prende `ponerImagen()`, y `visor.js` le dice a cuántos metros está la cara. El desenfoque necesita la profundidad, así que **se apaga con la oclusión en vivo.** Reparte cada punto a su alrededor: un solo número roto (NaN) en la escena se vuelve una mancha. Casi siempre sale de normalizar una dirección que mide cero; `lente.mjs` los cuenta. Cuánta luz entra en una charla lo decide `acostumbra()`, en `visor.js`. Ajustes: `contraste`, `brillo` y `desenfoque` |
| El aire | `aire.js`: el polvo que levantan pies, cascos y ruedas, y el humo de los fogones. Son cuadrados que miran a la cámara: el procesador escribe dónde y cuándo nace cada uno, y después los mueve la placa sola. Cuánto polvo levanta cada cosa está en `airea()`, en `visor.js`. Cuelga de `DEL_CAMPO`, porque si no en el campo no se dibuja. El sol en el polvo del aire es otra cosa: `rayos()`, en `imagen.js`, en el mismo paso que la sombra de contacto. **Si se apaga la oclusión en vivo, los haces se apagan también.** Ajustes: `solAire` y `polvo`; en Liviana y en los teléfonos van en 0 |
| Las huellas en vivo | `huellas.js`: una imagen de 31 m alrededor de la cámara donde cada pie, casco y rueda estampa su marca una sola vez. La lee `materiaSuelo()`, en `materia.js`, y se borra de a una franja por turno. Cuándo apoya cada pie lo sacan `vida.js` y `fauna.js` de la animación al cargar (`pies`, en cada clip que camina), y quién marca qué lo decide `marcan()`, en `visor.js`. Ajuste: `huellas`, en metros. **El piso de la plaza usa las 16 imágenes que permite una placa.** Para sumar otra hay que sacar una: por esto el pasto ralo de la plaza ya no sale de una foto sino de ruido (`VERDE`) |
| La gente de las calles | `src/calles.js`, en el hilo de la física. `DE_CALLE` (en `datos.js`) dice cuántos son: salen de los que el juego crea y no muestra, así que no suman cuerpos. Viven alrededor del que juega, y el que queda lejos reaparece en otra calle donde uno no lo vea. Las calles salen de `mapa.json` (`tramosDe()`), y las pasa `ciudad.js`. Más o menos gente: `CADA` y `MIA`, arriba del archivo. Los cuatro perros los mueve el dibujo: `cuzcos()`, en `visor.js` |
| Por dónde camina la gente | `src/caminos.js`, en el hilo de la física: un mapa de cuadritos de 25 cm hecho con las paredes, los objetos fijos y los troncos (`caminos()`, en `fisica.js`). Cada uno va derecho, y si hay algo en el medio `ruta()` le busca la vuelta. **Algo fijo nuevo tiene que llegar por `fijos` o `troncos`** para que lo esquiven; los puntos de un recorrido nuevo, caer en lugar libre (`CAM.tapa(x, z)`). Afuera del centro no hay mapa. Los que tienen `siempre` andan sin él |
| Sombra a la luz de los faroles | `faroles.js` arma el mapa (cuatro faroles, seis lados), `eligeFaroles()` y `alrededor()` en `visor.js` dicen con cuáles y con qué, y `tapa()`, en `materia.js`, lo lee. Solo lo que se mueve: las paredes ya vienen en la luz calculada, y ahí la sombra se resta (`LUZ`). La luz de los faroles de mano no viene calculada: `hastaPared()`, en `visor.js`, mide a qué distancia está la pared en cada rumbo, y `pared()`, en `materia.js`, la corta. El piso de la plaza usa las 16 texturas que admite la placa: no entra ninguna más |
| Rejas, puertas, balcones y remates | `piezas.js`: una lista por pieza para la plaza y para las casas. Las versiones de lejos se sacan solas de la de `plaza.glb` |
| Suelo | `materiaSuelo` en `materia.js`, y `piso.js`: por dónde pasan carretas y gente. De ahí salen los surcos, los senderos y dónde crece pasto. **Dónde se pinta verde y dónde nace una hoja son dos cuentas que tienen que ir iguales:** `materiaSuelo` en la placa, y `pintado()` en `visor.js` (ciudad) y en `pasto.js` (campo). Si se toca una, `pruebas/pasto.mjs` dice si la otra quedó atrás. **Adentro de un `if`, `fbm`, `fb3` y `texture2D` se calculan siempre, aunque la condición no se cumpla.** Para saltearlos de verdad van con la pendiente hecha: `ruidoCon()`, `FB` y `F3`, o `textureGrad` |
| Cómo camina la gente de la plaza | `blender/gente/paso/multitud.py` lleva cada captura al cuerpo que la usa y escribe `mundo/vida/pasos.bin` (dos segundos, solo pide numpy). Quién camina como quién está en la tabla `QUIEN`. `pasos.js` cambia esas animaciones al cargar: la velocidad que no patina viene en cada clip (`v`), y `marcha()`, en `vida.js`, frena las piernas si la persona frena. Cómo se esquivan: `choca()` y `distancia()`, en `src/fisica.js`. Lo que llevan encima sigue al hueso: `cargas()`, en `visor.js` |
| Cómo camina el jugador y su saco | `mundo/vida/andar.js` (mezcla los pasos; lo llama `anda()`, en `vida.js`), `blender/gente/paso/paso.py` (el uso está arriba del archivo). Si cambia un paso, copiar los metros por ciclo en `LARGO`. Después de mezclar los pasos, `pies.js` deja clavado el pie que apoya y `faldon.js` mueve el saco como tela |
| Saltar, caer y trepar | `src/proezas.js` decide: a qué se puede subir, qué trepada va según el alto y qué pasa según el golpe (`GOLPE`, `TREPA`). Lo usan `fisica.js` y [el prototipo](../prototipos/trepar.html). Los movimientos los hace `python blender/gente/paso/proezas.py` (`mundo/vida/proezas.bin` y `.json`, tres segundos). **Qué se puede trepar en el juego** lo dice `sirve()`, en `fisica.js`: no van la gente, los animales, las tunas, los postes ni las cosas livianas. A algo fijo nuevo que no se deba trepar se le pone un 1 en el lugar 11 de su caja, como hace `bulto()` en `fauna.js`. Al dibujo le llega por la columna `proeza` |
| Chocarse y caer como un muñeco | `src/muneco.js`: once piezas con peso y los topes de cada articulación. `chocado()`, en `fisica.js`, decide cuándo: corriendo, de frente y contra algo fijo o pesado. La postura del momento llega del dibujo por la columna `postura`, y las piezas vuelven por `muneco`. `mundo/vida/muneco.js` las pasa a los huesos y las mezcla con la animación de levantarse |
| Pulpería | `pulperia.js`, `mundo/pulperia/`, `blender/pulperia/` |
| Cabildo por dentro | `mundo/cabildo/`. Los cuartos, los huecos y las alturas están en `planta.js`; `npm run cabildo` rehace paredes, muebles y luz. Dónde está cada mueble lo dice `blender/cabildo/cosas.py`, y cada persona, `presentes.js`. `cabildo.js` lo baja cuando uno se acerca y dibuja solo los cuartos que se ven desde donde uno está (`ve`). Se mide con `u` (hacia el norte, desde el medio) y `v` (hacia adentro): `cab(u, v)`, de `mundo/tuneles/trazado.js`, lo pasa a metros del juego. **Si cambia el frente en `plaza.py`, va `npm run modelo` entero.** Prueba: `pruebas/cabildo.mjs`, que camina (`camina`) o saca fotos (`fotos`) |
| Gente de la pulpería | `parroquianos.js` (quién es, dónde y qué tiene en la mano), `posturas.js` (cómo se sientan y qué hacen), `mundo/pulperia/ropa.*` |
| Río y playa | `rio.js`, `playa.js`, `blender/barcos.py`, `blender/playa.py` |
| Meterse al río | El fondo sale de `suelo()`, como todo. `RIO` y `CINTURA` están en `terreno.js`, el borde lo pone `limite()` en `choques.js`, y los anillos, `enElAgua()` en `rio.js` |
| La bandera del Fuerte | `bandera.js`: el dibujo del paño y una tela de `tela_nucleo.js`, con sus ráfagas |
| Campo, del centro a Flores | `mundo/oeste/` (ver abajo) |
| Lo que se ve jugando | `marcador.js`: la hora, el lugar, el mapa chico, con quién se habla y los avisos (`mr.avisa(texto)`). Qué nombre tiene cada lugar lo dice `lugares.js`, que lee `mundo/mapa/nombres.js`. El mapa chico lo dibuja `mapita()`, en `visor.js`, con las hojas de `recursos/mapa/` |
| La pausa y la configuración | `pausa.js`. **Una opción nueva es un renglón en `opciones.js`**, y que alguien la lea de `E`; si hay que hacer algo cuando cambia, va en `cambia()`, en `principal.js`. El aspecto está en `interfaz.css`, y de dónde sale, en [interfaz.md](referencias/interfaz.md). Prueba: `pruebas/interfaz.mjs` |
| La depuración (T) | `obra.js`, y `panel.js` para los parámetros del dibujo. Los tiempos salen de `GRUPOS`, en `principal.js` |
| Brújula, mapa con la M y destino | `guia.js` (todo eso, en el hilo principal) y `marca.js` (la columna de chispas en el lugar). Lee `mundo/mapa/mapa.svg` y `OESTE` de `mundo/oeste/campo.js`: si cambian las distancias, no hay que tocar nada. Prueba: `pruebas/mapa.mjs` |
| Aparecer en un lugar del mapa | `aparece()`, en `principal.js`. En el medio de un edificio no se puede: `hallando()`, en `fisica.js`, busca afuera un lugar en seco, sin techo y sin nada que lo toque, del lado que tiene más aire |
| Plantas del centro | `mundo/plantas/plantas.js` (modelos, y dónde van en las manzanas de la plaza), `plantasDelPatio()` y `plantasDelFrente()` en `mundo/ciudad/casas.js` (dónde van en el resto). Las hojas y flores se dibujan con `node mundo/plantas/dibuja.mjs` |
| Carteles | `mundo/carteles/` (`nombres.js` dice qué dice cada uno y qué calle es cada eje; `ubicar.mjs` busca la pared; `carteles.js` los dibuja). Fuentes en `docs/referencias/carteles.md` |
| Mapa | `mundo/mapa/` (`mapa.js` se edita, `mapa.json` lo lee el juego). **Después de tocarlo, `npm run mapa`**, que también rehace el mapa chico y los nombres |
| Investigación | `docs/referencias/*.md` |

**Pulpería:** la esquina está en x = −75, z = −20. Adentro se mide con `a` (hacia −z) y `b` (hacia −x). Los choques están en `mundo/pulperia/cajas.js`. La fuerza de las velas es `FUERZA` en `pulperia.js`, y cuánto se cierra el ojo al entrar es `CIERRA` en `visor.js`.

**El campo (`mundo/oeste/`).** Nada está entero en memoria: se arma alrededor de donde se está, en pedazos de 128 m, y se suelta al alejarse.
- `preparar.mjs` pasa `mundo/mapa/mapa.json` a `trazos.js` (caminos, arroyos) y `datos.json` (parcelas, casas, árboles). **Correr `npm run oeste` cada vez que cambia el mapa.**
- **Los ombúes** no salen del mapa: la lista está en `ombues.js` y la hace `taller/ubicar_ombues.mjs`, que corre solo al final de `npm run oeste`. Cuántos hay lo dice `CADA`, ahí adentro (380 m entre uno y otro). `node mundo/oeste/taller/ubicar_ombues.mjs --revisa` avisa si alguno quedó encima de algo. Es un solo modelo y lo hace `taller/ombues.mjs`, sin navegador ([ficha](referencias/ombues.md))
- **Peso:** los animales cambian de malla a los 16 y a los 45 m (`mundo/animales/`, explicado en [HANDOFF-PROTOTIPOS.md](HANDOFF-PROTOTIPOS.md)). A más de 5 km de la plaza no se dibuja la ciudad.
- **Al correr el taller** (`mundo/oeste/taller/taller.mjs`), seguir con los otros cuatro pasos, en orden: `aire.mjs`, `ombues.mjs`, `prototipos/taller/al_juego.mjs` y `mundo/plantas/taller/copas.mjs`. El primero limpia los bordes de las hojas: sin él, los árboles se ponen amarillentos al alejarse. Los cambios de `recursos/tex/` se descartan.
- **Después de tocar un árbol de cerca,** rehacer los de lejos con `node mundo/plantas/taller/copas.mjs` (medio minuto, sin navegador). Si no, de lejos sigue el viejo. `node pruebas/arboles.mjs` avisa.
- `relieve.js`: lomadas, cauces, barranca y distancia al camino. La forma de las orillas sale de `barranca_()`: `B.filo` y `B.pie` son el borde y el pie del corte, y `dobla` dice de qué lado come el agua. `orilla()`, `alFilo()` y `bordes()` se la pasan al dibujo. Después de tocarla, `node pruebas/orillas.mjs`: camina los arroyos y avisa si hay un tramo largo de donde no se puede salir. `terreno.js` lo une con la plaza: `suelo(x, z)` sirve para cualquier lugar.
- `campo.js`: qué hay en cada pedazo. Lo leen el dibujo y la física, y a los dos les da lo mismo.
- `oeste.js`: piso, agua, plantas (enteras hasta unos 34 m, simples hasta 120, y después una foto; a cuántos metros cambia cada una está en `HASTA`, en `campo.js`) y casas. `pasto.js`: el pasto, la paja y el trigo, hoja por hoja. `matas.js`: totoras, juncos, cardos y alfalfa. `sembrados.js`: las hileras de cebollas y habas. `casas.js` arma las casas de material. Las calcadas del plano (`plano` en `campo.js`) se dibujan todas acá, también las del borde del casco; una casa en L o en U son varias alas con el mismo `grupo`, que comparten color, alto y techo. Si se toca cómo se pegan, `node pruebas/alas.mjs`.
- `ranchos.js`: los doce ranchos y cuál le toca a cada lugar. Ahí están las clases (cuidado, común, pobre, caído, tapera), cuántos hay de cada una (`CUANTOS`), cuánto se estiran y con qué se choca. Para sumar uno alcanza con un renglón: si es de techo de paja, no hace falta tocar nada más. `rancho.js` levanta paredes, techo y puerta con esos números, y `armar_ranchos.js` lo deja en una sola malla al cargar (menos de un segundo los doce, sin bajar modelos). Son tres mallas: hasta 28 m, hasta 80 y de ahí en más. El material es `materiaRancho`, en `materia.js`. Se miran de cerca en `/prototipos/casas/`.
- Lo que rodea a cada rancho (leña, tocones, lo tirado) se reparte en `campo.js`, al lado del horno y la ramada. Las mallas salen de `prototipos/taller/cosas_de_rancho.mjs`.
- `habitantes.js`: vacas, caballos, gente de los ranchos, carretas y jinetes. Las gallinas las mueve `mundo/animales/gallinas.js`; cuántas hay en cada casa lo dice `campo.js`. Son pocos cuerpos que cambian de lugar cuando no se ven. También las luces de noche. A la física le avisa dónde van las carretas (`viajan`).
- `choques.js`: piso y choques a 52 m a la redonda, y hasta dónde se puede andar.
- `taller/`: donde se hicieron los árboles, los pozos, los corrales y la pulpería (`mundo/oeste/modelos.bin`). Usa EZ-Tree (MIT), que se baja de npm. Después de correrlo va `node prototipos/taller/al_juego.mjs`, que pone las plantas nuevas y sus fotos de lejos. **La tuna** está aparte, en `taller/tunas.js`: `node mundo/oeste/taller/tunas.mjs` rehace solo esa, en un segundo y sin EZ-Tree.
- El casco denso lo hace otro archivo. `CASCO.aparte` en `campo.js` decide si estas casas se dibujan acá o allá.

## Regenerar y probar
```
pip install bpy numpy scipy trimesh embreex pillow
npm install
npm run modelo      # plaza y su luz, unos 15 minutos
npm run pulperia    # pulpería, unos 5 minutos
npm run mapa        # el mapa, el mapa chico y los nombres de los lugares, medio minuto
npm run oeste       # del mapa al campo, un segundo
npm run carteles    # busca pared para cada cartel de la ciudad, 5 segundos
npm run aves        # dónde se posan las palomas y qué tan alto es todo, medio minuto
npm run ver
```
`npm run dev` y `npm start` hacen lo mismo que `ver`: http://localhost:8000. Es `pruebas/servidor.mjs`, que manda las cabeceras de `vercel.json`. **Con otro servidor (`python -m http.server`) el juego no arranca.** Desde otro aparato de la red tampoco: el navegador solo comparte memoria en `localhost` o por https. Para eso está la dirección de Vercel.

Cuánto trabaja la placa de esta computadora con cada configuración, sin instalar nada (un minuto y medio; los ajustes se escriben como los copia el panel). **La velocidad se mide siempre acá, no en el sitio publicado, y con la ventana de Chrome a la vista:** sin ventana la placa trabaja distinto y los números mienten (devlog, capítulo 59). Las dos primeras ya la abren solas:
```
node pruebas/placa.mjs mercado,vado "alta" "alta sombraHz:30" "maxima"
node pruebas/pasto.mjs                # si el pasto crece donde el piso está pintado de verde, si las hojas salen del piso que se ve, y que al caminar no se vea un aro alrededor
node pruebas/radiografia.mjs mercado alta # en qué se va el tiempo de la placa: el piso, la gente, las paredes, el pasto, el suavizado... (un minuto y medio por lugar)
node pruebas/saltos.mjs quinta "alta"     # cuánto se nota un cambio de modelo, y cuántos cuadros largos hay corriendo
node pruebas/carga.mjs                    # la pantalla de carga: cuánto lleva cada parte, y que el juego arranque parejo
node pruebas/interfaz.mjs menus           # la interfaz con teclas y mouse de verdad: la pausa, cada opción, la depuración. Con `mapa`, aparecer en doce lugares; con `tamanos`, seis tamaños de pantalla. SALE=carpeta guarda fotos
node pruebas/tirones.mjs "alta"           # de la plaza al campo recién abierto: qué se traba la primera vez que aparece
node pruebas/noche.mjs                    # las sombras de los faroles y el color de las llamas
node pruebas/lazo.mjs                     # el que enlaza en Miserere: que tire, agarre y se zafe, que la soga salga de la mano, que nadie atraviese nada y que esquive a uno. MINUTOS=12 para una corrida larga
node pruebas/taba.mjs                     # la taba: que se juegue sin trabarse, que el hueso salga de la mano y quede apoyado, que nadie atraviese a nadie, que esperen al que se para en el medio y que de noche no haya nadie
node pruebas/aire.mjs                     # el polvo al pasar, el humo de los fogones y los haces de sol bajo la Recova. Con SALE=carpeta, fotos de los cuatro momentos
node pruebas/lente.mjs                    # sin números rotos en la imagen, el brillo solo al lado de las luces, y en una charla el fondo borroso y la cara nítida. Con SALE=carpeta, fotos de la entrada y de los cuatro momentos
node pruebas/cielo.mjs                    # las nubes: que haya en cada hora, que ninguna tape el sol, que al cambiar la hora el cielo nuevo llegue rápido y que no se note el reemplazo. Con SALE=carpeta, una foto por hora
node pruebas/ojo.mjs                      # que las calles en sombra se aclaren y la plaza al sol no, sin saltos de luz al girar. Con SALE=carpeta, una foto de cada lugar
node pruebas/huellas.mjs                  # cada marca cae abajo del pie que la hace, la carreta deja sus dos surcos, se borran de a poco y el piso no pasa de 16 imágenes. Con SALE=carpeta, fotos de los cuatro momentos
node pruebas/pasos.mjs                    # cuánto patina el pie de cada uno al caminar. Con SALE=carpeta, fotos de costado y de atrás
node pruebas/historia.mjs viuda           # juega la historia entera en su página, alquilando en esa casa (o parda, o tonelero): un minuto cada una. Con una carpeta atrás, diez fotos
node pruebas/trepar.mjs                   # el salto a la carrera, las caídas y la trepada, en la página del prototipo: a qué alto termina, que no pegue saltos y que nada se hunda. Medio minuto
node pruebas/pies.mjs                     # cuánto se corre cada pisada del jugador al arrancar, frenar, girar y correr
node pruebas/faldon.mjs                   # el saco del jugador: si las piernas lo atraviesan, si se dobla de más, si se queda quieto y cuánto cuesta
node pruebas/calles.mjs                   # que en cada calle del centro se vea gente, que nadie aparezca ni desaparezca a la vista al caminar y correr, y que se pueda hablar con ellos
node pruebas/gente.mjs 60 plaza,arco    # que nadie atraviese una pared: un rayo entre cada paso y el siguiente, en los lugares que se le digan (plaza, arco, sur, oeste, norte, retiro)
node pruebas/viaje.mjs                    # cuánto se traba al saltar de una vista a otra, y quién la frena
node pruebas/ropa.mjs                    # el editor de personajes: la tela, la piel que asoma, el uso con clics y cuánto cuesta. Con el nombre de una parte, solo esa
node pruebas/vestidos.mjs                 # la ropa con física en el juego: veinte personas caminando pegadas a la cámara. Que todas la tengan, que las piernas queden adentro y cuánto cuesta (un minuto y medio)
node pruebas/gallinas.mjs                 # las gallinas del juego: que no atraviesen nada, que se escapen y que no pidan memoria
node pruebas/palomas.mjs                  # palomas y gaviotas del juego: lo mismo, y que de noche suban a dormir
node pruebas/aves.mjs                     # las cuentas de las que vuelan, sin navegador: que ninguna pase por adentro de una casa y que todas bajen. SEMILLA=7 para repetir la misma corrida
node pruebas/bandada.mjs                  # las cuentas de las gallinas, sin navegador
node pruebas/arboles.mjs                 # lo mismo con los árboles: la silueta de lejos contra la de cerca, hoja por hoja. Cinco segundos, sin navegador
node pruebas/siluetas.mjs                # que los cercos de tuna y de pita tengan la misma forma y la misma luz de cerca y de lejos. Cuatro segundos, sin navegador
node pruebas/memoria.mjs                  # que ningún hilo lea un paso a medio escribir. Cuatro segundos, sin navegador
```
Fotos automáticas, con Playwright instalado. Cada vista tarda unos 2 minutos sin placa de video y la hora va de 0 a 24:
```
cd pruebas && FINO=1 LS='{"tercera":false,"mapa":false}' SALE=/tmp sh vistas.sh 8700 '["nombre",[x,y,z],[mirax,y,z],20.5]'
```

Los ponchos de la pulpería se regeneran solo si cambia una postura o alguien se suma (un minuto y medio cada uno; hace falta la rama `fuentes-pesadas`):
```
cd blender/gente && node posturas.mjs /tmp/pos.json hombre:Naipes paisano:Naipes paisano:Acodado hombre:Escucha negro:Naipes
python ropa_pulperia.py /tmp/pos.json /tmp/r1.npz hombre:Naipes     # uno por persona, se pueden correr de a cuatro
python ropa_junta.py ../../mundo/pulperia/ropa /tmp/r*.npz
```

## Trampas conocidas
- **En las pruebas sin placa de video hay un cuadro por segundo:** esperar 10 segundos o más después de caminar, o se lee la posición vieja. Para cambiar la hora con todo (puertas, gente), usar las teclas 1 a 4 y no `__plaza.cambia`.
- **No hornear y abrir el navegador a la vez:** con 8 GB se queda sin memoria.
- `hornear_luz.py` guarda cada pase en `/tmp/luz_pases`. **Borrar esa carpeta si cambió el modelo.**
- **Mientras corre un horneado no tocar `hornear.py` ni `hornear_luz.py`:** en Windows cada proceso los vuelve a leer del disco.
- **Los modelos de gente y animales llevan retoques después de exportarlos.** Si se rehace uno: `python blender/gente/pelo.py`, `python blender/gente/costuras.py` (pide bpy), `python blender/gente/hombros.py` (los de saco), `python blender/gente/nacimiento.py` (el borde del pelo), `python blender/gente/cuellos.py` (el cuello del saco) y, para el buey, `python blender/fauna/criollo.py` y después `python blender/fauna/cuello.py buey`. Al cuello del buey le quedan agujeritos sin cerrar.
- **Si cambian los objetos del mercado** (`mundo/vida/objetos.glb`), rehacer la versión de lejos: `node blender/objetos_lejos.mjs`. Los dos toneles, el cajón y el leño los pone `blender/mercado.mjs`. Los demás salieron de `blender/fauna/objetos.py`, que al sacar triángulos abre las costuras: si alguno se ve rajado de cerca, es eso.
- **El editor de personajes** (`mundo/vida/personajes.html`) no es parte del juego, pero está armado igual, en tres hilos: `editor/editor.js` (el panel, sin three.js), `editor/dibujo.js` y `editor/fisica.js` (Rapier y la tela). Lo que viaja por memoria compartida está en `editor/datos.js`. La tela se arma en `tela.js` y se calcula en C: `tela_nucleo.c`, que se maneja desde `tela_nucleo.js`. `ropaviva.js` viste a cada persona del lado de la física. Los dos hilos trabajan sobre la misma memoria de WebAssembly. **Si se toca `tela_nucleo.c`, hay que correr `node mundo/vida/tela_armar.mjs`,** que rehace `tela_wasm.js`; y para saber si quedó bien, `node pruebas/ropa.mjs tela`. Con `?prueba=1`, los tres hilos dejan una puerta `__p` para las pruebas. Usa además `cara.js`, `cara/` y los datos de `gente/`, que se rehacen con `python blender/gente/caras_vivas.py <carpeta>`: arriba de ese archivo dice qué bajar. Las camisas salen de `camisas.py` y el rebozo atado, de `rebozo.py`.
- **La ropa con física en el juego:** la calcula `src/vestidos.js`, en el hilo de física, y la dibuja `mundo/vida/vestuario.js`. La llevan solo los cuerpos de cerca (`RESERVA`, en `vida.js`), hasta la distancia del ajuste `ropaFisica`. Lo que cuesta armar viene hecho en `mundo/vida/ropa/*.bin`. **Si cambian los modelos de la gente (`*.glb`), las camisas (`gente/*.bin`), `tela.js` o `editor/ropa.js`, hay que correr `node mundo/vida/ropa_hornear.mjs`** (abre el editor solo, un minuto) y después `node pruebas/vestidos.mjs`.
- La luz del Cabildo por dentro se guarda distinta a la de la plaza: cada cara contra su propio máximo (`topes.bin`) y en escala de logaritmo. La cuenta de ida está en `blender/cabildo/hornear.py` y la de vuelta en `src/dibujo/materia.js` (`TOPES`): si se cambia una, hay que cambiar la otra y volver a hornear.
- En `plaza.py` todas las variables son globales, y el Cabildo se arma en dos partes separadas por la pulpería. Antes de usar un nombre corto (`c0`, `y0`, `half`), buscar si ya existe: así se corrió medio Cabildo.
- **Mover una casa o una calle de afuera de la plaza:** se toca `mundo/mapa/mapa.js`, se corre `npm run mapa` y listo. Si el cambio está a menos de unos 100 m de la plaza, correr también `npm run modelo`, porque esas casas le hacen sombra (`blender/ciudad.mjs` se las pasa al horneado).
- **Después de tocar la forma de las casas,** correr `node pruebas/huecos.mjs` (busca huecos entre paredes: tiene que dar 0), `node pruebas/encimadas.mjs` (busca caras en el mismo plano, que son las que titilan) y `node pruebas/torcidas.mjs` (que al torcerlas nada se despegue de lo que tiene al lado, y que cada manzana entre en su lugar de la memoria). Tardan segundos y no abren el navegador. `pruebas/vibra.mjs` lo comprueba con fotos.
- **Edificios con nombre** (Aduana, Consulado y otros): cómo es cada uno está en `COMO`, en `mundo/ciudad/casas.js`; dónde está, en `mundo/mapa/mapa.js`; de dónde sale, en `docs/referencias/edificios.md`.
- **Carteles:** los de la ciudad tienen su lugar guardado en `mundo/carteles/ciudad.json`. Si cambian las casas del mapa, `mundo/ciudad/casas.js` o `plaza.glb`, correr `npm run carteles`, o quedan en el aire, y `npm run aves`, o las palomas se paran donde ya no hay techo. Los del campo se ubican solos al cargar, por el `id` del lugar en el mapa.
- **Mover una iglesia es en dos lugares:** `mundo/mapa/mapa.js` y la llamada a `iglesia()` en `plaza.py`.
- Después de tocar `plaza.py` hay que correr toda la cadena, o el modelo y su luz no coinciden.
- Lo chico y curvo toma la luz de las sondas y no de la imagen: lo decide la expresión `MENUDO`, que está repetida en `visor.js` y `hornear.py`.
- Si se cambia un material, cambiar también su `customProgramCacheKey`.
- Una normal al revés se ve gris o negra: revisar el sentido de las caras.
- Los scripts de `blender/gente/` tienen rutas fijas a `/home/claude/gente/`: ahí van los archivos de la rama `fuentes-pesadas`.
- Wikimedia bloquea si se le piden varios archivos juntos.

## Lo que sigue
**Está todo en [BACKLOG.md](BACKLOG.md), en orden y con número.** Acá va solo dónde se toca cada cosa:
- **Los de la pulpería de la plaza:** lo que dicen está en `recursos/dialogos/pulperia.ink`, un nudo por persona, y sus nombres y saludos en `PULPERIA`, en `personas.js`. Los une el siete de oros (`falta_carta`, `pista_vaso`, `tiene_carta`, `carta_devuelta`).
- **Lo que se mueve y hace sombra lleva `userData.mueve`** en su raíz, con los metros que ocupa a la redonda. Las sombras de lo quieto se guardan y no se vuelven a dibujar en cada cuadro (`dibujaSombras` en `visor.js`): sin esa marca, la sombra queda clavada donde estaba. Y si algo quieto cambia de lugar, hay que llamar a `cambiaQuieto()`. `node pruebas/quietos.mjs` compara el mapa punto por punto y avisa qué falta (un minuto).
- **Lo que se mueve y usa `materia()` lleva `{ suelto: 1 }`.** Sin eso la foto, la mugre y el relieve se miden desde el mundo: sirve para una pared, pero en una carreta la madera queda quieta mientras ella anda. Una rueda lleva además `eje`, y lo que no toca el piso, `alto`. También lo avisa `pruebas/quietos.mjs`.
- **Desde el campo no se dibuja lo menudo del centro** (`alcance` en `visor.js`): a más de 1100 m de la plaza se apartan de capa. Lo que se agregue en el campo va en `DEL_CAMPO` o en el grupo de `oeste.js`; si va suelto en la escena, puede desaparecer.
- **El campo** (11): lo que dice la gente de los ranchos está en `CAMPO` y `DEL_CAMPO`, en `personas.js`. La pulpería de campo por dentro está en `mundo/oeste/pulperia.js`, y sus paredes y mostrador en `mundo/oeste/taller/construye.js`.
- **Flores:** `JUEGO.flores`, al final de `mundo/mapa/mapa.js`; la capilla está en `mundo/oeste/casas.js`.
- **El largo del camino:** la cuenta la hace `mundo/mapa/acortar.mjs`; en `mapa.js` van las medidas de verdad.
- **Los que van por el camino** están en `VIAJAN`, en `mundo/oeste/habitantes.js`. Lo que dicen va en `PARADA`, en `personas.js` (`viaja`, `tropero`, `jinete`). Los naipes y la guitarra de la pulpería de campo son `LARGOS`, en `parroquianos.js`.
- **La historia** (113) vive por ahora en su página. En `mundo/historia/`: `guion.js` (por qué parte va, la plata, lo que lleva), `habla.js` (el ink), `naranjas.js` (saca las frutas de la malla del naranjo para poder agarrarlas), `brazo.js` (el gesto) y `cuartos.js` (las tres casas). `reserva`, en `mundo/oeste/campo.js`, deja un lugar sin plantas: el juego todavía no la usa.
- **Las lavanderas** (111) están en `mundo/playa/lavanderas.js`, y sus gestos en `lavanderas_gestos.js`. La pollera, el corpiño y las telas vienen calculados: los hacen los scripts de `mundo/playa/taller/`, sin navegador. **Si se cambia un gesto hay que volver a correr `fregar.mjs`** (un minuto), porque la tela sigue a las manos punto por punto. Dónde están se cambia en `LAVAN`, en `playa.js`: la piedra tiene que caer en el agua. Se prueban con `pruebas/lavanderas.mjs`.
- **El sonido** son tres partes. `src/dibujo/suena.js`, en el hilo de dibujo, decide qué suena y dónde. `src/sonido/` es el motor: `emite.js` es lo que se llama (`golpe`, `fuente`, `cama`, `oido`), `columnas.js` la memoria compartida, `mezcla.js` la cuenta y `motor.js` el AudioWorklet. `src/pagina/sonido.js` lo prende y lo apaga. Las tablas que se tocan están arriba de `suena.js`: `AMBIENTE` (pájaros, perros lejos, puertas), `TALLER` (herreros, carpinteros), `DICEN` y `CADA` (los animales).
- **Sumar o cambiar un sonido:** un renglón en `mundo/sonido/lista.js`, las grabaciones crudas en `crudos/<id>/` con su `.json` de autor y licencia, y `npm run sonidos`. Las crudas de hoy están en la carpeta del proyecto, no en el repo. Si una toma no sirve se saca en `mundo/sonido/elegidos.json`, y el volumen está en `niveles.js`. Se prueba con `node --expose-gc pruebas/sonido.mjs` y se escucha en [la página](../prototipos/sonidos.html). Los que llevan `voz: 1` van a `voces.bin`, que el juego no baja.
- **Las paradas** (carretas, vendedoras, pulperías volantes, cueros): qué hay y dónde está en `mundo/oeste/paradas.js`, y el dibujo en `mundo/oeste/tropas.js`. Para sumar una alcanza con una línea en `LISTA`. Siguen las pinturas de `docs/referencias/oeste.md`, parte 5.
- **El que enlaza,** al lado del corral de Miserere: `mundo/oeste/enlazada.js`. Corre en una pista ovalada que dice `lejos(a)`, y las vacas sueltas no entran ahí (`enLaCorrida`). Si se agrega una parada cerca, `pruebas/lazo.mjs` avisa si quedó en el medio.
- **Los que juegan a la taba,** al costado de las pulperías de campo: `mundo/oeste/taba.js` (la partida, el hueso y quién es cada uno) y `taba_gestos.js` (los gestos, que se arman al cargar). Un gesto que se hace una sola vez se pide con `V.gesto(s, 'Taba_Tira')`, y `V.momento(s)` dice por qué segundo va; para que alguien mire un punto, `s.mira`. Si un gesto lo usa gente con poncho, el nombre va también en `CLIPS`, en `vestuario.js`. Las reglas y qué es supuesto: [la ficha](referencias/taba.md).
   - **Árboles:** la higuera, el tala, el ceibo y el membrillo se arman con `mundo/oeste/taller/taller.mjs` (necesita el paquete ez-tree); el ombú, con `ombues.mjs`; el naranjo, el limonero, los duraznos y el sauce, con `prototipos/taller/`. Ahí se hace solo el de cerca. Los de lejos los saca `mundo/plantas/taller/copas.mjs` de ese mismo árbol, con sus ramas y sus hojas, y los dibujan `mundo/plantas/lejos.js` y `materiaCopa()` y `materiaLejos()`, en `materia.js`. A cuántos metros cambia cada uno está en `HASTA`, en `campo.js`. Van con hojas aunque sea invierno: lo pidió Facundo.

## Probado
- Caminar por la vereda contra una maceta: se la esquiva sin trabarse.
- Entrar caminando de noche, chocar con la puerta cerrada de día, y que lo saque a la vereda si amanece con él adentro (`pruebas/entra.mjs`).
- El sitio online es igual al repo.

## Sin verificar
- Cuántos cuadros por segundo da el centro nuevo en su notebook: entre 600 y 1.100 llamadas de dibujo y entre 1,3 y 2 millones de triángulos por vista. Si anda lento, bajar `LEJOS` y `LEJISIMO` en `mundo/ciudad/ciudad.js`.
- Si en 1806 San Ignacio ya tenía la segunda torre. La del sur es de 1686; la fecha de la otra no apareció.
- Cuántos cuadros por segundo da el campo en su notebook. Se dibuja entre 0,5 y 2,5 millones de triángulos, menos que la plaza (4 millones).
- Cuántos cuadros por segundo da la pulpería en su notebook (GTX 1650). De noche suma unos 200 mil triángulos, y la gente de adentro unos 390 mil más cuando está a menos de 32 metros.
- `plaza.py` ya tiene corregida una arista del techo interno de la pulpería. El modelo publicado es anterior, pero no se nota porque esa pieza no se dibuja.

## Para gastar menos
- Un chat por tema (por ejemplo, "gente de la pulpería"), con este archivo cargado en el proyecto.
- Al terminar cada tema, pedir que se actualicen BACKLOG.md y HANDOFF.md, y abrir otro chat.
- Para ajustes de luz, colores o posiciones, decir el archivo y el valor: evita que se relea todo.
