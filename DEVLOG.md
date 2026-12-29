# Devlog: Buenos Aires 1806

Bitácora del proyecto, pensada también como guion para un video. Cada etapa dice qué se hizo, por qué, qué salió mal y qué se aprendió. Las imágenes están en `devlog/`.

El repo empieza en la etapa 6. Las anteriores se reconstruyen acá porque se trabajaron antes de tener git.

## 0. La idea (28/12/2026)

Tener la Plaza de Mayo en three.js como era entre 1806 y 1810, en tiempos de las Invasiones Inglesas. Preguntas iniciales: ¿hay mapas? ¿fotos? ¿modelos gratis? ¿se puede modelar en Blender?

- **Fotos no hay:** la fotografía no existía. La mejor fuente visual es Emeric Essex Vidal, marino inglés que dibujó la plaza hacia 1816-1820.
- **Modelos gratis útiles, tampoco:** los Cabildos de Sketchfab copian el actual, de 5 arcos. El de 1806 tenía 11.
- **Conclusión:** modelar todo, con código.

## 1. La Recova

Primera prueba, sacada a ojo del grabado de Vidal. No se modela a mano: `blender/recova.py` genera la geometría con `bpy`, que es Blender como módulo de Python. Cambiar un número y regenerar es más rápido que mover vértices, y queda versionado.

![Vidal y Blender](devlog/01-recova-vs-vidal.jpg)

## 2. La plaza entera y el visor

- **Tropiezo:** los cinco planos de la FADU que parecían ideales eran miniaturas.
- **Hallazgo:** un trabajo arqueológico de Schávelzon trae el plano del Fuerte de c. 1800 y uno de 1867 con las dos plazas. El palacio en L aparece en los dos y permitió encimarlos: 1,1 grados de diferencia.
- **Escala:** una manzana más su calle son 151 varas (130,8 m). La Recova da unos 131 m de largo; a ojo le habíamos puesto 112.
- **Error:** todas las urnas de la Recova quedaron amontonadas en el origen, porque Blender no había actualizado las matrices.
- **Error:** la cal salía blanca pura, porque glTF no exporta materiales procedurales.
- Se agregó un mercado con carretas y se sacaron las carretas.

## 3. Texturas, barro y luz de vela

- Fotos de Poly Haven (CC0), proyectadas en metros reales sin UV: el shader calcula dónde cae cada pixel en el mundo.
- El suelo mezcla tierra, barro y empedrado según su altura. Los charcos llenan los bajos y reflejan la plaza.
- Un mapa de alturas visto desde arriba dice cuánto cielo ve cada punto, y oscurece galerías y calles.

![Mercado](devlog/04-mercado-texturas.jpg)

**Investigación de la luz.** Un bando de 1777 dice que los faroles eran a vela, se sacaban al anochecer y se retiraban a la mañana: por eso de día no están. Otro de 1770 obligaba a tiendas y pulperías a tener farol en la puerta. En 1791 se usaron 600 candilejas para iluminar el Cabildo. La luna del 12 de agosto de 1806 estaba casi nueva.

**Truco:** 210 velas serían demasiadas luces. Cada celda del piso guarda cuáles son sus dos velas más cercanas y el shader calcula solo esas.

## 4. Detalle de edificios

- Vanos con 36 cm de profundidad real, rejas voladas, balcones, molduras.
- Cada reja o puerta se exporta una vez y se instancia cientos de veces. Lejos se cambia por una versión simple.
- Garitas y cañones en el Fuerte, ladrillo a la espera de fachada en la Catedral, iglesias en el horizonte, árboles, pasto y costa.
- **Falso error:** de noche algunas pilastras salían negras. Se pintaron las normales de colores para revisar y estaban bien: faltaba la luz que rebota.

![Normales](devlog/05-debug-normales.jpg)

## 5. "No veo nada"

En la máquina real la página quedaba vacía. Se había probado siempre sin placa de video.

- **Sospecha:** se compilaban 54 programas de shader juntos antes de la primera imagen, algo muy lento en Windows. No está confirmado.
- **Además:** claude.ai no entrega archivos `.glb` a quien entra por un link público.
- **Causa del exceso:** cal blanca, rosa y ocre eran el mismo código compilado tres veces, por escribir valores dentro del texto del shader en lugar de pasarlos como uniformes.

## 6. Carga por partes y este repo (29/12/2026)

- Ruido precalculado en una textura en vez de calcularlo en cada pixel.
- Un programa por tipo de material: de 54 a 28 en total.
- La plaza aparece con materiales simples y los finos entran de a poco. En la prueba, de 4,8 a 2,0 segundos hasta la primera imagen.
- Los errores se muestran en pantalla, y hay selector de calidad.
- **Error:** una constante usada antes de declararse dejaba todo en blanco. Lo encontró la prueba automática.

![Vereda norte](devlog/06-vereda-noche.jpg)

## 7. Controles de juego, modo Dios y minimapa

- El mouse se captura con un clic, como en cualquier juego en primera persona. Si el navegador no lo permite, se mira arrastrando.
- **Modo Dios (G):** vuelo libre sin choques. Al volver a caminar busca el lugar libre más cercano, para no quedar adentro de una pared.
- **Minimapa (M):** los techos se dibujan una sola vez desde arriba, así no cuesta nada por cuadro. El norte va arriba.
- El grabado de Vidal se puede esconder (F).

![Modo Dios](devlog/07-modo-dios.jpg)
