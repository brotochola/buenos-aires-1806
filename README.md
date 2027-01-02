# La Reconquista: Buenos Aires 1806

![El Cabildo de noche, iluminado para una fiesta](docs/postales/cabildo.jpg)

Buenos Aires en julio de 1806, en tiempos de las Invasiones Inglesas: la plaza, la ciudad, el río y el campo hasta Flores. Se camina en el navegador, está hecha con three.js y los modelos se generan con Python en Blender.

**Jugarlo:** https://buenos-aires-1806.vercel.app/

| ![Una laguna en el campo, al atardecer](docs/postales/laguna.jpg)<br>Una laguna en el campo, al atardecer | ![Bajo el arco de la Recova, a la tarde](docs/postales/arco.jpg)<br>Bajo el arco de la Recova, a la tarde |
|---|---|
| ![Gallinas en la plaza, a la mañana](docs/postales/gallinas.jpg)<br>Gallinas en la plaza, a la mañana | ![La pulpería de la plaza, de noche](docs/postales/pulperia.jpg)<br>La pulpería de la plaza, de noche |
| ![La pulpería de campo, al atardecer](docs/postales/campo.jpg)<br>La pulpería de campo, al atardecer | ![La galería del Cabildo, al amanecer](docs/postales/galeria.jpg)<br>La galería del Cabildo, al amanecer |
| ![El río y los barcos, al amanecer](docs/postales/rio.jpg)<br>El río y los barcos, al amanecer | ![El payador, en la pulpería](docs/postales/payador.jpg)<br>El payador, en la pulpería |
| ![La bandera del Fuerte y la ciudad, al amanecer](docs/postales/bandera.jpg)<br>La bandera del Fuerte y la ciudad, al amanecer | ![Enlazando en los corrales de Miserere](docs/postales/lazo.jpg)<br>Enlazando en los corrales de Miserere |
| ![La Sala Capitular, a la luz de las velas](docs/postales/sala.jpg)<br>La Sala Capitular, a la luz de las velas | ![La Recova y el mercado, a la mañana](docs/postales/mercado.jpg)<br>La Recova y el mercado, a la mañana |

Son fotos del juego, sin retocar: a lo sumo, recortadas. Se sacan con `pruebas/postales.mjs`, a más calidad que jugando. Son las mismas que pasan mientras carga.

## Cómo se maneja

Clic para mirar con el mouse. WASD camina, Shift corre, Espacio salta y E habla. **V** (o la rueda del mouse) cambia entre tercera y primera persona. L abre la libreta y R deja pasar el tiempo.

**Esc** abre la pausa, y ahí está la configuración. **M** abre el mapa: se toca un lugar y se aparece ahí.

Para los que hacen el juego, **T** abre la depuración: cuánto tarda cada proceso, todos los parámetros del dibujo y de dónde sale cada edificio. De 1 a 4 se cambia el momento del día. G es el modo Dios: vuelo libre, Espacio sube y C baja.

## Qué hay en cada carpeta

En la raíz están la página (`index.html`) y seis carpetas. No hay build: lo que está en el repo es lo que corre.

| Carpeta | Qué tiene |
|---|---|
| `src/` | El programa: los tres hilos y lo que comparten |
| `mundo/` | Lo que hay en el juego. Una carpeta por tema, cada una con su código, sus modelos y sus datos |
| `recursos/` | Lo que usan varios temas: texturas, tipografías, sonidos y diálogos |
| `blender/` | Con qué se hacen los modelos y la luz |
| `pruebas/` | Las comprobaciones: velocidad, sombras, noche, fotos de cualquier lugar y hora, las postales de la pantalla de carga y las tomas del tráiler |
| `docs/` | El devlog, lo que falta, los planes y la investigación |

### `src/`

| Dónde | Qué |
|---|---|
| `principal.js` | El hilo de la página: teclado, mouse y menús. Arranca los otros dos |
| `pinta.js` | El hilo de dibujo: three.js sobre un OffscreenCanvas. Lo que hace está en `dibujo/` |
| `fisica.js`, `calles.js` | El hilo de física: Rapier (WASM). Y la gente que anda por las calles cerca de uno |
| `datos.js`, `terreno.js`, `ajustes.js`, `rutas.js` | Lo que comparten: medidas, vistas, columnas, la forma del piso, los parámetros del dibujo y de dónde se baja todo |
| `pagina/` | Lo que se ve jugando, la pausa, la configuración, la depuración, el mapa, las conversaciones y el sonido |
| `dibujo/visor.js`, `materia.js` | La escena, y los materiales con su luz |
| `dibujo/imagen.js`, `lente.js`, `aire.js`, `huellas.js`, `faroles.js`, `marca.js` | La sombra de los rincones, el sol en el polvo del aire y el color final, el brillo de las luces y el fondo desenfocado de las charlas, el polvo al pasar y el humo de los fogones, las huellas que quedan en la tierra, las sombras a la luz de los faroles, y la marca del destino |
| `dibujo/estreno.js`, `juntar.js`, `recorte.js`, `detalle.js` | Que ande rápido: no dibujar lo que la placa todavía no preparó, juntar dibujos, mandar solo lo que se ve y fundir un modelo con otro |
| `lib/` | three.js, Rapier, ink y sab-polyfill, listos para importar desde un worker. `armar.mjs` los vuelve a generar |

### `mundo/`

| Dónde | Qué |
|---|---|
| `plaza/` | `plaza.glb`, dónde va cada reja, puerta, balcón, árbol, farol y papel pegado, el piso y el mercado |
| `playa/` | El agua, las olas, los barcos y todo lo que hay en la costa |
| `pulperia/` | La de la esquina: modelo, luz de las velas, puertas, contra qué se choca, y su gente |
| `ciudad/` | Las casas del centro, fuera de las manzanas de la plaza. Salen del mapa al cargar |
| `oeste/` | El campo: relieve, arroyos, quintas, chacras, ranchos y quién vive ahí. Sale del mapa |
| `plantas/` | Parrales, macetas, enredaderas y frutales del centro, y las plantas de hojas de verdad que usan la ciudad y el campo |
| `animales/` | Todos los animales, los que montan, y qué hace cada uno |
| `vida/` | Gente y carretas: los modelos, quién es cada uno (`vecinos.js`), qué dice (`personas.js`). `muestra.html` los muestra juntos. `vestuario.js` y `ropa/` son la ropa con física de los que están cerca. `personajes.html` es el editor de personajes: caras, gestos, ropa con física y cuánto cuesta cada uno |
| `carteles/` | Los nombres de calles y negocios, y en qué pared va cada uno |
| `mapa/` | El mapa de 1806 en código, del río a Flores |
| `tuneles/` | Los túneles: bajo el Cabildo, la Manzana de las Luces y la plaza. `trazado.js` tiene la red en números, y `cavar.mjs` saca de ahí las mallas con su luz, en piezas |
| `cabildo/` | El Cabildo por dentro. `planta.js` tiene los cuartos en números, `levantar.mjs` saca de ahí las paredes, y `presentes.js` dice quién está en cada lugar |
| `cielo/` | Estrellas reales y Vía Láctea, y el código que las arma |

### `recursos/`, `blender/` y `docs/`

| Dónde | Qué |
|---|---|
| `recursos/tex/` | Texturas listas: `_c` es color, `_n` es normal (rojo y verde) más relieve (azul). `luz_*` es la luz calculada |
| `recursos/dialogos/` | Las conversaciones. Los `.ink` son texto: se editan y se recarga la página |
| `blender/plaza.py` | Genera la plaza. `recova.py` tiene la Recova, y `plaza.blend` es el resultado para abrir en Blender |
| `blender/gente/`, `blender/fauna/` | Cómo se arma cada persona (cuerpo, tela simulada, esqueleto) y cada animal |
| `blender/pulperia/` | Cómo se arma y se ilumina la pulpería, y de dónde se bajan los muebles |
| `blender/texturas-originales/` | Las fotos de Poly Haven y el script que las empaqueta |
| `docs/HANDOFF.md` | Para retomar el proyecto en otro chat: estado, reglas y trampas conocidas |
| `docs/BACKLOG.md`, `docs/PLAN.md` | Lo que falta, en orden y con número, y las decisiones ya tomadas |
| `docs/DEVLOG.md` | Cómo se hizo, capítulo por capítulo y con imágenes |
| `docs/referencias/` | Investigación con fuentes: el río, la naturaleza, el camino al oeste, la pulpería, planos y grabados |

## Cambiar algo y regenerar

```
pip install bpy numpy scipy trimesh embreex pillow   # Blender como módulo de Python, versión 5
npm install
npm run modelo         # arma la plaza, calcula la luz de los cuatro momentos (unos 15 min) y achica
npm run pulperia       # baja los muebles, arma la pulpería y calcula la luz de las velas (unos 5 min)
npm run mapa           # dibuja el mapa, y saca de ahí el mapa chico y los nombres que se ven jugando (medio minuto)
npm run oeste          # pasa el mapa (mundo/mapa/mapa.json) al campo del juego
npm run cabildo        # levanta el Cabildo por dentro, lo amuebla y calcula su luz (la luz sola, unos 5 min)
npm run tuneles        # cava los túneles y dibuja los dos planos (un minuto y medio)
npm run ver            # http://localhost:8000 (otro servidor no sirve: hacen falta las cabeceras de vercel.json)
```

## Qué es dato y qué es supuesto

| Edificio | Dato | Supuesto |
|---|---|---|
| Recova | Largo, fondo (plano de 1867) y frente (Vidal) | Alturas |
| Fuerte | Planta (plano de c. 1800) | Alturas, garitas, frentes interiores |
| Cabildo | Once arcos y torre (Vidal) | Medidas |
| Cabildo por dentro | La planta baja (1879) y los cinco calabozos (1784) | Alturas, puertas, escaleras, muebles, dónde queda la Sala Capitular y toda la gente ([ficha](docs/referencias/cabildo.md)) |
| Túneles del Cabildo | Recorrido y anchos (planta de 1936 y excavación de 1991) | Altos, hondura de la cisterna y dónde estaba el calabozo |
| Túneles bajo la plaza | Que hay galerías en la Manzana de las Luces | Todo lo demás: el que une el Cabildo con San Ignacio, la Catedral y el Fuerte es una licencia |
| Catedral | Sin fachada, en ladrillo, con cúpula (Vidal) | Medidas |
| Casas | Línea de las calles (plano de 1867) | Cada casa |
| Iglesias | Lugar aproximado | Forma |
| Caminos, calles y arroyos | Recorrido, según planos de 1800 a 1867 | Ancho, hondura, vados y puentes |
| Quintas y chacras | Hasta dónde llegaban (plano de c. 1809) | Cada quinta, cerco, rancho y corral |
| Mercado | Toldos y ranchos (Vidal, unos diez años después) | Ubicación exacta |
| Gente | Ropa (Vidal), un tercio de población negra y mulata (censos de 1778 y 1810) | Caras, colores y cuántos hay de cada uno |

La luz sale de documentos: faroles a vela que se sacaban de noche y se guardaban de mañana (bando de 1777), farol obligatorio en la puerta de tiendas y pulperías (bando de 1770) y 600 candilejas para iluminar el Cabildo en fiestas (1791).

## Fuentes y licencias

- Texturas, y los toneles, el cajón y la corteza del leño del mercado: [Poly Haven](https://polyhaven.com), CC0.
- Grabados: Emeric Essex Vidal, *Picturesque Illustrations of Buenos Ayres and Monte Video*, 1820. Digitalización de [Old Book Illustrations](https://www.oldbookillustrations.com/illustrations/market-place/).
- Planos del Fuerte (c. 1800) y de la plaza (1867): reproducidos en [Arqueología de rescate en la Casa Rosada](https://cau.iaa.fadu.uba.ar/wp-content/uploads/2024/02/Arqueologia_rescate_Casa_Rosada.pdf), Schávelzon y otros.
- Bandos de 1770 y 1777: [Gutenberg 53421](https://www.gutenberg.org/files/53421/53421-h/53421-h.htm).
- Candilejas del Cabildo: [CORE 159293815](https://core.ac.uk/download/159293815.pdf). Calles y veredas: José Antonio Wilde, [Buenos Aires desde setenta años atrás](https://biblioteca.org.ar/libros/13067.pdf).
- Muebles y cacharros de la pulpería: [Poly Haven](https://polyhaven.com/models) y [mint.gg](https://mint.gg/free-3d-models), CC0.
- Muebles del Cabildo (sillones, armarios, arcones, candelabros, el marco, la rueca) y el damasco: [Poly Haven](https://polyhaven.com), CC0. Los cuadros son de dominio público, los dos en el Prado: *Carlos IV de rojo*, de Goya (1789), y *Cristo crucificado*, de Velázquez (1632).
- Animales: [animaJS](https://github.com/maxliebscher/animaJS) 0.7.1, de Max Liebscher, MIT. El caballo y la vaca parten de modelos hechos con [Tripo Studio](https://www.tripo3d.ai/). Cambiamos colores, tamaños y posturas. De dónde sale cada movimiento está en su [THIRD_PARTY.md](https://github.com/maxliebscher/animaJS/blob/v0.7.1/THIRD_PARTY.md).
- La gallina: [Chicken](https://sketchfab.com/3d-models/chicken-4ab19d3a675343959815ae770f8b178e), de [MAXDESIGN-3D](https://sketchfab.com/MAXDESIGN), **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)**. La achicamos, le sumamos el picoteo y los colores, y le hicimos versiones más livianas.
- Naranjo, limonero, duraznero, sauce, pita, totora, junco, carrizo, cardos, rosa, caléndula, salvia, alfalfa, cebolla, habas y diente de león: [WeedsJS](https://github.com/maxliebscher/WeedsJS) 0.24.1, de Max Liebscher, MIT. Los avisos de las dos licencias están en [LICENCIAS.md](docs/LICENCIAS.md).
- Casas de campo y lo que las rodea (`mundo/oeste/tex/rancho/`, `mundo/oeste/techo_alto.glb`, `mundo/oeste/cosas_de_rancho.glb`, `prototipos/casas/`): escaneos y modelos de Sketchfab, todos [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) y **modificados** (con menos triángulos, recortados o usados solo como textura). De [House 17](https://sketchfab.com/3d-models/museum-village-duppel-house-17-891577ea5c894fe3879c808af699079a), del City Museum Berlin, la paja de los techos. De [Haus 13](https://sketchfab.com/3d-models/museum-village-duppel-haus-13-88cefd7c4ca94eeea3d1f7686e2651e5), del City Museum Berlin, el techo alto. De [Adobe Small House](https://sketchfab.com/3d-models/adobe-small-house-8dfb4ed9b35d4cafb897a83787f4bcc2), de RubaQewar, el adobe. Enteros o en piezas: [Pile of Stones](https://sketchfab.com/3d-models/pile-of-stones-61fe51decdcd4d77990dd89ccde35ea4), de vincurek.f; [Firewood 3](https://sketchfab.com/3d-models/firewood-3-4ce601cf47374acf87695fedf2482db8), de orphanrtg; [Tree Stump 1](https://sketchfab.com/3d-models/tree-stump-1-60b03030191a443eacf691b6e9dce7a7), de Alexandre González Rivas; [Cut beech tree stump](https://sketchfab.com/3d-models/cut-beech-tree-stump-1b827163f5cf4b4abf4457b59f2501f6), de matousekfoto, y [Cow Skull](https://sketchfab.com/3d-models/cow-skull-0b35b10c8a2e43ca8d1dd61bf0fefdd4), de ForevereQ.
- Objetos y animales de la versión anterior: [mint.gg](https://mint.gg/free-3d-models), CC0.
- Los tambores del candombe: [toma 41 de la colección de Luis Jure y Martín Rocamora](https://doi.org/10.5281/zenodo.6533068), **CC BY 4.0**, recortada para que se repita. La madera y el cuero de los modelos: Poly Haven, CC0.
- Sonidos: grabaciones CC0, CC BY, CC BY-SA y de dominio público. El autor, el enlace y la licencia de cada una están en [docs/referencias/sonidos.md](docs/referencias/sonidos.md).
- Los demás sonidos (`recursos/sonido/banco.bin`): cada grabación, con su autor, su enlace y su licencia, en [sonidos.md](docs/referencias/sonidos.md).
- Esqueleto y animaciones de los animales de la versión anterior: [Vinish.Dev](https://vinish.dev/free-3d-models), **CC BY 4.0** (pasados a otros modelos).
- Estrellas y Vía Láctea: [d3-celestial](https://github.com/ofrohn/d3-celestial), de Olaf Frohn, BSD-3.
- Animaciones de la gente: [Quaternius](https://quaternius.com), CC0.
- Caminata, trote, corrida y saltos del forastero: capturas 08_08, 35_20, 16_46, 13_41 y 49_05 de la [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu), uso libre, en la versión BVH de Bruce Hahne. *The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.*
- Salto a la carrera, caídas y trepadas del forastero: capturas 127_21, 127_24, 127_25, 81_14, 82_02, 140_01, 140_08 y 13_12 de la misma base de datos.
- Caminatas de la gente de la plaza: capturas 02_01, 05_01, 06_01, 07_04, 07_06, 08_04, 10_04, 12_01, 16_15, 32_01, 49_01, 69_01, 69_02 y 82_08 de la misma base de datos.
- Cuerpos, pieles, ojos y pelo corto, y en el editor de personajes también los gestos, las cejas, las pestañas, los dientes y los peinados: [MakeHuman / MPFB](https://static.makehumancommunity.org), CC0. Pieles de jartur69 y Mindfront (CC0).
- Prendas base CC0: pantalón, pollera y zapatos de Margaret Toigo; botas de culturalibre.
- Prendas base **CC-BY** (modificadas: simuladas y con otra tela): camisa "Boho top" y peinado "Braid bun" de Elvaerwyn; blusa "Lace-up blouse" de punkduck; camisa "Male shirt untucked" y blusa "Ruffle sleeve peasant blouse" de Elvaerwyn; pantalón "Male trousers 1" y saco "Cardigan long open front" de Mindfront.
- Población: censos de 1778 y 1810 en [CORE 20124038](https://core.ac.uk/download/20124038.pdf). Faroles de mano y vendedoras: Wilde, citado arriba.
- Telas escaneadas: Poly Haven, CC0. Poncho, rebozo, mantilla, pañuelos, sombreros, chaleco, chorrera, recado del jinete y carreta son de este proyecto.
- [three.js](https://threejs.org), MIT. [Rapier](https://rapier.rs), Apache 2.0. [sab-polyfill](https://github.com/brotochola/sab-polyfill), MIT.
- Diálogos: [ink](https://github.com/inkle/ink) de inkle, con [inkjs](https://github.com/y-lohse/inkjs), MIT.
- Los personajes son inventados. El contexto sale de: [esclavos y Defensores de Pobres](https://www.redalyc.org/journal/3801/380162083002/380162083002.pdf) (Rebagliati), [esclavitud a jornal](https://dialnet.unirioja.es/descarga/articulo/5104075.pdf), [aporte documental sobre las invasiones](https://static.buenosaires.gob.ar/sites/default/files/media/document/2015/02/09/548df33596147536c14d28a2b8c351437ca96cf3.pdf) (Instituto Histórico) y Wilde.
- Tipografías: Homemade Apple (Apache 2.0), Nothing You Could Do, Alegreya e IM Fell DW Pica, la del título (OFL).
