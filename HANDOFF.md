# Handoff

Para retomar en un chat nuevo. Leé esto primero, después [PLAN.md](PLAN.md). El [DEVLOG.md](DEVLOG.md) es largo: abrí solo el capítulo que haga falta.

- **Repo:** https://github.com/brotochola/buenos-aires-1806
- **Online:** https://brotochola.github.io/buenos-aires-1806/ (GitHub Pages, se publica solo con cada push a `main`)
- **Qué es:** la Plaza Mayor de Buenos Aires en julio de 1806, en three.js, que se camina en tercera o primera persona. Va camino a ser un juego.
- **Clonar liviano:** `git clone --single-branch --depth 1 <repo>`. La rama `fuentes-pesadas` tiene archivos de Blender y no hace falta casi nunca.

## Cómo quiere trabajar Facundo
- **Investigar antes de modelar:** pinturas, documentos, viajeros. Mostrarle las fuentes. Lo hecho de memoria le pareció "una falta de respeto".
- **Antes de modelar de cero, buscar un modelo libre** y adaptarlo.
- **Realista, nada de low poly.** Si algo se puede hacer fácil, hacerlo fácil.
- **Mostrar imágenes del avance** seguido, y contar qué se hace. No mandar renders grises ni sin textura.
- **Anotar todo lo que pide** en PLAN.md. Ideas lejanas, en IDEAS.md.
- **Commits chicos y explicados,** devlog completo con imágenes: va a hacer un video de YouTube.
- Habla en rioplatense. Es desarrollador web senior.

## Límites que puso
- Sin SharedArrayBuffer ni cabeceras COOP/COEP.
- Sin agua ni charcos en el piso. Los arroyos y zanjones sí llevan agua.
- Por ahora sin ingleses, sin voces y sin bocas que se mueven.
- Sin ciclo de día y noche: cuatro momentos fijos (teclas 1 a 4).

## Cómo está armado
Tres hilos: `principal.js` (teclado, panel) → `fisica.js` (Rapier, 60 Hz) → `visor.js` (three.js en un OffscreenCanvas). Se pasan columnas de datos definidas en `datos.js`. Sin build.

**Ejes:** x = norte, z = este (río), y = arriba, en metros. El centro es la Recova. En Blender, y = −z.

| Tema | Dónde |
|---|---|
| Materiales y luz | `materia.js` (`materia`, `materiaGente`, `materiaCosa`, `mugre`) |
| Edificios | `blender/plaza.py` |
| Luz horneada | `blender/hornear_luz.py` → `tex/luz_*` (imagen para paredes, imagen para piso, sondas en el aire) |
| Gente y animales | `vida.js`, `vecinos.js`, `personas.js`, `blender/gente/` |
| Pulpería | `pulperia.js`, `pulperia/`, `blender/pulperia/` |
| Río y playa | `rio.js`, `playa.js`, `blender/barcos.py`, `blender/playa.py` |
| Campo, del centro a Flores | `oeste/` (ver abajo) |
| Mapa | `mapa/` (`mapa.js` se edita, `mapa.json` lo lee el juego) |
| Investigación | `referencias/*.md` |

**Pulpería:** la esquina está en x = −75, z = −20. Adentro se mide con `a` (hacia −z) y `b` (hacia −x). Los choques están en `pulperia/cajas.js`. La fuerza de las velas es `FUERZA` en `pulperia.js`, y cuánto se cierra el ojo al entrar es `CIERRA` en `visor.js`.

**El campo (`oeste/`).** Nada está entero en memoria: se arma alrededor de donde se está, en pedazos de 128 m, y se suelta al alejarse.
- `preparar.mjs` pasa `mapa/mapa.json` a `trazos.js` (caminos, arroyos) y `datos.json` (parcelas, casas, árboles). **Correr `npm run oeste` cada vez que cambia el mapa.**
- `relieve.js`: lomadas, cauces, barranca y distancia al camino. `terreno.js` lo une con la plaza: `suelo(x, z)` sirve para cualquier lugar.
- `campo.js`: qué hay en cada pedazo. Lo leen el dibujo y la física, y a los dos les da lo mismo.
- `oeste.js`: piso, agua, plantas (enteras hasta 34 m, simples hasta 120, y después una foto), casas, pasto y minimapa. `casas.js` arma las casas de material.
- `habitantes.js`: vacas, caballos, gente de los ranchos, gallinas, carretas y jinetes. Son pocos cuerpos que cambian de lugar cuando no se ven.
- `choques.js`: piso y choques a 52 m a la redonda, y hasta dónde se puede andar.
- `taller/`: donde se hicieron los árboles y ranchos (`oeste/modelos.bin`). Usa EZ-Tree (MIT), que se baja de npm.
- El casco denso lo hace otro archivo. `CASCO.aparte` en `campo.js` decide si estas casas se dibujan acá o allá.

## Regenerar y probar
```
pip install bpy numpy scipy trimesh embreex pillow
npm install
npm run modelo      # plaza y su luz, unos 15 minutos
npm run pulperia    # pulpería, unos 5 minutos
npm run oeste       # del mapa al campo, un segundo
npm run ver
```
Fotos automáticas, con Playwright instalado. Cada vista tarda unos 2 minutos sin placa de video y la hora va de 0 a 24:
```
cd pruebas && FINO=1 LS='{"tercera":false,"mapa":false}' SALE=/tmp sh vistas.sh 8700 '["nombre",[x,y,z],[mirax,y,z],20.5]'
```

## Trampas conocidas
- **En las pruebas sin placa de video hay un cuadro por segundo:** esperar 10 segundos o más después de caminar, o se lee la posición vieja. Para cambiar la hora con todo (puertas, gente), usar las teclas 1 a 4 y no `__plaza.cambia`.
- **No hornear y abrir el navegador a la vez:** con 8 GB se queda sin memoria.
- `hornear_luz.py` guarda cada pase en `/tmp/luz_pases`. **Borrar esa carpeta si cambió el modelo.**
- Después de tocar `plaza.py` hay que correr toda la cadena, o el modelo y su luz no coinciden.
- Lo chico y curvo toma la luz de las sondas y no de la imagen: lo decide la expresión `MENUDO`, que está repetida en `visor.js` y `hornear.py`.
- Si se cambia un material, cambiar también su `customProgramCacheKey`.
- Una normal al revés se ve gris o negra: revisar el sentido de las caras.
- Los scripts de `blender/gente/` tienen rutas fijas a `/home/claude/gente/`: ahí van los archivos de la rama `fuentes-pesadas`.
- Wikimedia bloquea si se le piden varios archivos juntos.

## Lo que sigue
1. **Gente en la pulpería, de noche:** el pulpero detrás del mostrador, dos o tres jugando a los naipes, alguno acodado y un payador que toca sin cantar. Las personas no tienen animación de estar sentadas. Camino propuesto: girar muslos y rodillas sobre `Idle_Loop` en `vida.js`, o traer los clips `Sitting` de Quaternius.
   - Payador: banco en a = 3.75, b = 1.02, mirando hacia +b. Naipes: mesa en a = 7.0, b = 2.05. Pulpero: a = 3.9, b = 5.9.
2. **La guitarra:** falta el modelo y conectar `sonido/guitarra.mp3` para que suene desde ahí. Todavía no opinó sobre la música.
3. **Campo, segundo tramo:** entrar a la pulpería de campo, luces de noche, hablar con la gente de los ranchos, choque con las carretas del camino. La lista está en PLAN.md, punto 6.
4. **Flores.** Se llega caminando. La referencia sigue siendo la pintura de Pueyrredón (`referencias/pueyrredon-un-alto-en-la-pulperia-c1860.jpg`).
   - **Falta contarle:** en julio de 1806 Flores todavía no tenía capilla ni plaza. La capilla empezó en noviembre y los lotes se vendieron desde 1808. Mostrarlos es adelantar unos meses. Hoy no están: hay ranchos y la casa de la chacra.
5. Piso con huellas y senderos, gente de cerca, cámara, tertulia. El orden completo está en PLAN.md.

## Probado
- Entrar caminando de noche, chocar con la puerta cerrada de día, y que lo saque a la vereda si amanece con él adentro (`pruebas/entra.mjs`).
- El sitio online es igual al repo.

## Sin verificar
- Cuántos cuadros por segundo da el campo en su notebook. Se dibuja entre 0,5 y 2,5 millones de triángulos, menos que la plaza (4 millones).
- Cuántos cuadros por segundo da la pulpería en su notebook (GTX 1650). De noche suma unos 200 mil triángulos.
- `plaza.py` ya tiene corregida una arista del techo interno de la pulpería. El modelo publicado es anterior, pero no se nota porque esa pieza no se dibuja.

## Para gastar menos
- Un chat por tema (por ejemplo, "gente de la pulpería"), con este archivo cargado en el proyecto.
- Al terminar cada tema, pedir que se actualicen HANDOFF.md y PLAN.md, y abrir otro chat.
- Para ajustes de luz, colores o posiciones, decir el archivo y el valor: evita que se relea todo.
