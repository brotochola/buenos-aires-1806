# Buenos Aires 1806

La Plaza Mayor y la Plaza del Fuerte de Buenos Aires en tiempos de las Invasiones Inglesas, en three.js. El modelo se genera con Python en Blender y se camina en el navegador.

**Verla:** https://brotochola.github.io/buenos-aires-1806/

**V** (o la rueda del mouse) cambia entre tercera y primera persona. Clic para mirar con el mouse (Esc lo suelta). WASD camina, Shift corre, Espacio salta, E habla, L abre la libreta. De 1 a 4 cambia el momento del día y R deja pasar el tiempo. G es el modo Dios: vuelo libre, Espacio sube y C baja. T muestra cuánto tarda cada proceso y M el minimapa.

## Qué hay en cada carpeta

| Dónde | Qué |
|---|---|
| `index.html`, `principal.js` | La página y el hilo principal: teclado, mouse y panel. Sin build. |
| `ajustes.js`, `panel.js` | Todos los parámetros del dibujo en una tabla, y el panel que se arma con ella. |
| `pinta.js`, `visor.js`, `materia.js` | El hilo de dibujo: three.js sobre un OffscreenCanvas, y los materiales. |
| `estreno.js`, `juntar.js`, `recorte.js`, `detalle.js` | Que ande rápido: no dibujar lo que la placa todavía no preparó, juntar dibujos, mandar solo lo que se ve y fundir un modelo con otro. |
| `imagen.js`, `faroles.js` | La sombra de los rincones y el color final, y las sombras a la luz de los faroles. |
| `rio.js`, `playa.js` | El agua, las olas, los barcos, y todo lo que hay en la costa. |
| `pulperia.js`, `pulperia/` | La pulpería de la esquina: modelo, luz de las velas, puertas de día y de noche, y contra qué se choca. |
| `fisica.js` | El hilo de física: Rapier (WASM). |
| `datos.js`, `terreno.js` | Lo que comparten los tres: medidas, vistas, columnas y la forma del piso. |
| `lib/` | three.js, Rapier y sab-polyfill, listos para importar desde un worker. `armar.mjs` los vuelve a generar. |
| `fuentes/` | Tipografías de los papeles pegados en las paredes. |
| `plaza.glb` | El modelo que baja la página. |
| `piezas.json`, `arboles.json`, `faroles.json` | Dónde va cada reja, puerta, balcón, árbol y farol. |
| `tex/` | Texturas listas: `_c` es color, `_n` es normal (rojo y verde) más relieve (azul). `ao` y `ao_piso` son las sombritas horneadas. |
| `texturas-originales/` | Las fotos de Poly Haven y el script que las empaqueta. |
| `blender/` | `plaza.py` genera todo, `recova.py` tiene la Recova, `plaza.blend` es el resultado para abrir en Blender. |
| `vida.js`, `vida/` | Gente y carretas. `vida/muestra.html` los muestra juntos. |
| `charla.js`, `dialogos/` | Las conversaciones. Los `.ink` son texto: se editan y se recarga la página. |
| `vecinos.js`, `personas.js` | Quién es cada uno, sus horarios, oficios y chismes. |
| `blender/fauna/` | Animales y objetos: cómo se les pasa el esqueleto y se achican. |
| `cielo/` | Estrellas reales y Vía Láctea, y el código que las arma. |
| `blender/pulperia/` | Cómo se arma y se ilumina la pulpería, y de dónde se bajan los muebles. |
| `pruebas/` | Fotos automáticas de cualquier lugar y hora. |
| `sonido/` | Loop de guitarra, todavía sin conectar. |
| `blender/gente/` | Cómo se arma cada persona: cuerpo, tela simulada, esqueleto y versiones. |
| `mapa/` | El mapa de 1806 en código, del río a Flores. |
| `ciudad/` | Las casas del centro, fuera de las manzanas de la plaza. Salen del mapa al cargar. |
| `oeste/` | El campo: relieve, arroyos, quintas, chacras, ranchos y quién vive ahí. Sale del mapa. |
| `plantas/` | Parrales, macetas, enredaderas y frutales del centro, y el dibujo de sus hojas. |
| `referencias/` | Investigación con fuentes: el río, la naturaleza, el camino al oeste, la pulpería, planos y grabados. |
| `HANDOFF.md` | Para retomar el proyecto en otro chat: estado, reglas y trampas conocidas. |
| `BACKLOG.md` | Todo lo que falta hacer, en orden y con número. |
| `PLAN.md` | Las reglas del juego y las decisiones ya tomadas. |

## Cambiar algo y regenerar

```
pip install bpy numpy scipy trimesh embreex pillow   # Blender como módulo de Python, versión 5
npm install
npm run modelo         # arma la plaza, calcula la luz de los cuatro momentos (unos 15 min) y achica
npm run pulperia       # baja los muebles, arma la pulpería y calcula la luz de las velas (unos 5 min)
npm run oeste          # pasa el mapa (mapa/mapa.json) al campo del juego
npm run ver            # http://localhost:8000
```

## Qué es dato y qué es supuesto

| Edificio | Dato | Supuesto |
|---|---|---|
| Recova | Largo, fondo (plano de 1867) y frente (Vidal) | Alturas |
| Fuerte | Planta (plano de c. 1800) | Alturas, garitas, frentes interiores |
| Cabildo | Once arcos y torre (Vidal) | Medidas |
| Catedral | Sin fachada, en ladrillo, con cúpula (Vidal) | Medidas |
| Casas | Línea de las calles (plano de 1867) | Cada casa |
| Iglesias | Lugar aproximado | Forma |
| Caminos, calles y arroyos | Recorrido, según planos de 1800 a 1867 | Ancho, hondura, vados y puentes |
| Quintas y chacras | Hasta dónde llegaban (plano de c. 1809) | Cada quinta, cerco, rancho y corral |
| Mercado | Toldos y ranchos (Vidal, unos diez años después) | Ubicación exacta |
| Gente | Ropa (Vidal), un tercio de población negra y mulata (censos de 1778 y 1810) | Caras, colores y cuántos hay de cada uno |

La luz sale de documentos: faroles a vela que se sacaban de noche y se guardaban de mañana (bando de 1777), farol obligatorio en la puerta de tiendas y pulperías (bando de 1770) y 600 candilejas para iluminar el Cabildo en fiestas (1791).

## Fuentes y licencias

- Texturas: [Poly Haven](https://polyhaven.com), CC0.
- Grabados: Emeric Essex Vidal, *Picturesque Illustrations of Buenos Ayres and Monte Video*, 1820. Digitalización de [Old Book Illustrations](https://www.oldbookillustrations.com/illustrations/market-place/).
- Planos del Fuerte (c. 1800) y de la plaza (1867): reproducidos en [Arqueología de rescate en la Casa Rosada](https://cau.iaa.fadu.uba.ar/wp-content/uploads/2024/02/Arqueologia_rescate_Casa_Rosada.pdf), Schávelzon y otros.
- Bandos de 1770 y 1777: [Gutenberg 53421](https://www.gutenberg.org/files/53421/53421-h/53421-h.htm).
- Candilejas del Cabildo: [CORE 159293815](https://core.ac.uk/download/159293815.pdf). Calles y veredas: José Antonio Wilde, [Buenos Aires desde setenta años atrás](https://biblioteca.org.ar/libros/13067.pdf).
- Muebles y cacharros de la pulpería: [Poly Haven](https://polyhaven.com/models) y [mint.gg](https://mint.gg/free-3d-models), CC0.
- Animales y objetos: [mint.gg](https://mint.gg/free-3d-models), CC0.
- Ladridos (`sonido/perro*.mp3`): grabaciones de [OpenGameArt](https://opengameart.org), CC0, tomadas del paquete [game-sound-effects](https://www.npmjs.com/package/game-sound-effects).
- Esqueleto y animaciones de buey, caballo, burro y perro: [Vinish.Dev](https://vinish.dev/free-3d-models), **CC BY 4.0** (pasados a otros modelos).
- Estrellas y Vía Láctea: [d3-celestial](https://github.com/ofrohn/d3-celestial), de Olaf Frohn, BSD-3.
- Animaciones de la gente: [Quaternius](https://quaternius.com), CC0.
- Caminata, trote, corrida y saltos del forastero: capturas 08_08, 35_20, 16_46, 13_41 y 49_05 de la [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu), uso libre, en la versión BVH de Bruce Hahne. *The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.*
- Cuerpos, pieles, ojos y pelo corto: [MakeHuman / MPFB](https://static.makehumancommunity.org), CC0. Pieles de jartur69 y Mindfront (CC0).
- Prendas base CC0: pantalón, pollera y zapatos de Margaret Toigo; botas de culturalibre.
- Prendas base **CC-BY** (modificadas: simuladas y con otra tela): camisa "Boho top" y peinado "Braid bun" de Elvaerwyn; blusa "Lace-up blouse" de punkduck; camisa "Male shirt untucked" y blusa "Ruffle sleeve peasant blouse" de Elvaerwyn; pantalón "Male trousers 1" y saco "Cardigan long open front" de Mindfront.
- Población: censos de 1778 y 1810 en [CORE 20124038](https://core.ac.uk/download/20124038.pdf). Faroles de mano y vendedoras: Wilde, citado arriba.
- Telas escaneadas: Poly Haven, CC0. Poncho, rebozo, mantilla, pañuelos, sombreros, chaleco, chorrera, recado del jinete y carreta son de este proyecto.
- [three.js](https://threejs.org), MIT. [Rapier](https://rapier.rs), Apache 2.0. [sab-polyfill](https://github.com/brotochola/sab-polyfill), MIT.
- Diálogos: [ink](https://github.com/inkle/ink) de inkle, con [inkjs](https://github.com/y-lohse/inkjs), MIT.
- Los personajes son inventados. El contexto sale de: [esclavos y Defensores de Pobres](https://www.redalyc.org/journal/3801/380162083002/380162083002.pdf) (Rebagliati), [esclavitud a jornal](https://dialnet.unirioja.es/descarga/articulo/5104075.pdf), [aporte documental sobre las invasiones](https://static.buenosaires.gob.ar/sites/default/files/media/document/2015/02/09/548df33596147536c14d28a2b8c351437ca96cf3.pdf) (Instituto Histórico) y Wilde.
- Tipografías: Homemade Apple (Apache 2.0), Nothing You Could Do y Alegreya (OFL).
