# Devlog de La Reconquista: Buenos Aires 1806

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

## 8. La gente: del muñeco low poly a la tela simulada

**El primer intento se descartó.** Eran personajes de Quaternius con ropa hecha a mano, caballos y bueyes del mismo estilo. Funcionaban, pero no pegaban con la plaza: "esto está re low poly, este estilo no me gusta". De ahí quedaron solo las animaciones.

![El intento descartado](devlog/08-descartados-lowpoly.jpg)

**Los cuerpos** salen de MPFB, el generador de personas de MakeHuman, corriendo dentro de Blender sin interfaz. Se eligen edad, peso, músculo y rasgos, y después se toca la cara de a poco: nariz con caballete, pómulos, ojeras. La piel usa fotos reales más un relieve de poros y arrugas.

![Caras de prueba](devlog/08-caras.jpg)

**La ropa se simula como tela.** Es lo que más realismo agrega:
1. Se posa el cuerpo con los brazos bajos.
2. Pantalón y camisa se agrandan entre 7 y 8 % y se sueltan sobre el cuerpo. La tela de más es la que se arruga.
3. El poncho es un rectángulo de 1,46 × 1,75 m con un tajo de 36 cm. El tajo arranca abierto alrededor del cuello, y la tela cae sola durante 48 cuadros.
4. El rebozo es otro rectángulo, de 2,15 × 0,74 m, que cae desde la cabeza.
5. Las listas del poncho, los flecos y el chambergo se generan con código. Las tramas son telas escaneadas de Poly Haven.

![Hombre simulado](devlog/08-hombre-simulado.jpg)
![Mujer simulada](devlog/08-mujer-simulada.jpg)

**De la simulación al juego** (`blender/gente/exporta.py`):
- La tela quedó modelada en una pose, pero el esqueleto necesita la pose de reposo. Se le aplica la transformación inversa a cada vértice.
- Las animaciones de Quaternius se copian hueso por hueso, corrigiendo que unas parten de brazos en T y el otro esqueleto de brazos en A. Además se cierran las piernas: los clips paran a la gente como superhéroes.
- Cada persona tiene tres versiones: unos 50 mil triángulos hasta los 10 m, 7.500 hasta los 48 m y 1.500 más allá. Las dos últimas usan una sola textura horneada.

**Errores del camino**
- **La cara azul:** se cargó el mapa de relieve como si fuera la piel.
- **Todos pelados de cerca:** el formato glTF marca el pelo como transparente y no escribe profundidad, así que la piel se dibujaba encima.
- **La tela cruzada con el cuerpo:** al levantar la mano, el rebozo volaba con el antebrazo y dejaba la blusa al aire. Se arregló con brazos más quietos, tela colgante que sigue al torso y borrando la blusa que nunca se ve.
- **Manchas en la versión de lejos:** la textura se horneaba con los brazos en otra pose, atravesando la tela.

![La tela cruzada, antes](devlog/08-tela-cruzada.jpg)
![De cerca, arreglado](devlog/08-de-cerca.jpg)
![De lejos](devlog/08-de-lejos.jpg)
![En la plaza](devlog/08-en-la-plaza.jpg)

## 9. Trescientas personas: animación en la placa e instancing

**El problema.** Con 48 personas la escena usaba 588 dibujos, y la CPU movía los huesos de cada una por separado.

**La solución**, en `vida.js` y `materia.js`:
- **Las animaciones se guardan en una textura.** Una fila por cuadro y tres píxeles por hueso. El vertex shader lee el cuadro que le toca a cada persona y lo mezcla con el siguiente.
- **Todos los que están a más de 10 m van instanciados.** Hombre y mujer, por dos niveles de detalle: 4 dibujos, más las sombras. De cada persona se manda solo la posición, la animación, la fase, el color del manto y el de la pollera o el pantalón.
- **Una reserva de 14 cuerpos con esqueleto** se presta a quien esté cerca de la cámara. Entra en el mismo cuadro de la animación, para que no se note el cambio.
- **La oclusión ambiental** redibuja todo con un material propio que no sabe de huesos. Durante esa pasada, la multitud usa uno que sí sabe.

| Personas | Dibujos | Triángulos, con sombras y reflejos |
|---|---|---|
| 48, antes | 588 | 2,4 millones |
| 140 | 498 | 3,0 millones |
| 300 | 640 | 4,4 millones |

Las vistas no son la misma, así que sirve como orden de magnitud. El control **Gente** de Ajustes va de 0 a 400.

![Arriba con esqueleto, abajo animados por la placa](devlog/09-esqueleto-vs-placa.jpg)

**Error del camino: caminaban agachados.** El poncho seguía al muslo y subía con la rodilla, y el paso era de videojuego. Ahora sigue a la pierna solo a medias, las rodillas se doblan menos y el pie de apoyo toca siempre el piso.

![Agachados, antes](devlog/09-agachados.jpg)
![Derechos](devlog/09-caminata.jpg)
![300 personas en la plaza, con el grabado de Vidal](devlog/09-trescientos.jpg)

## 10. Que parezca de verdad, paso 1: el sol

**La referencia.** Facundo le pasó una captura a ChatGPT y le pidió una versión realista. La imagen no es un render de la escena, pero marca bien el rumbo: sol lateral, sombras largas y diferencia clara entre luz directa y luz de cielo.

![Antes](devlog/10-antes.jpg)
![La referencia, hecha con IA](devlog/10-referencia-ia.jpg)

**Qué pasaba.** Las sombras se calculaban bien y salían de los pies, pero no se veían:
- El horizonte era beige claro en todas las direcciones y rellenaba las sombras casi tanto como alumbraba el sol.
- A las 9:12 el sol quedaba alto y detrás de la cámara, y aplastaba las fachadas.
- El acabado final lavaba los colores: el cielo azul llegaba gris.

**Qué se cambió:**

| | Antes | Ahora |
|---|---|---|
| Hora de arranque | 9:12 | 8:18 |
| Intensidad del sol, según la altura | 2,4 a 5,4 | 3,6 a 7,4 |
| Luz que llega del cielo | 0,95 | 0,42 |
| Horizonte de día | beige `#d8d3c6` | celeste `#a9c0d6` |
| Saturación final | 1,12 | 1,30 |

Las nubes tienen ahora borde, cresta iluminada y panza gris. También se cambió el grano de la imagen final, que dibujaba rayas verticales en el cielo.

![Paso 1](devlog/10-paso-1-luz.jpg)
![Bajo el arco](devlog/10-bajo-el-arco.jpg)

**Lo que viene:** el suelo (piedritas con relieve, terrones y pasto que haga sombra), las paredes (revoque más grueso y sucio) y las telas de los puestos.

## 11. Que parezca de verdad, paso 2: suelo, paredes, toldos y estrellas

- **Suelo:** más relieve, pasto que hace sombra y 5.200 piedritas y terrones de verdad. No están en toda la plaza: son un cuadrado de 26 m que acompaña a la cámara y se repite sin que se note.
- **Paredes:** revoque más grueso, canto donde se cayó y blancos con manchas grandes de humedad y cal vieja.
- **Toldos:** `blender/toldo.py` simula un lienzo atado de las cuatro puntas. Esa forma se usa en los 14 puestos, a veces espejada. Los canastos tienen trama y la fruta va suelta, una por una.
- **Estrellas:** no es un skybox. Son las 5.044 estrellas visibles a simple vista, de un catálogo real, giradas según la hora para la latitud de Buenos Aires un 12 de agosto. La Vía Láctea se pinta con su contorno real (`cielo/armar.py`). A las 21, su centro queda casi arriba de la plaza.

![Suelo, paredes y toldos](devlog/11-suelo-paredes-toldos.jpg)
![La noche](devlog/12-noche.jpg)

## 12. Bueyes, caballos y cosas tiradas

**La búsqueda.** Sketchfab pide cuenta. Se probó Objaverse, la copia pública para investigación, pero limitó los pedidos. Apareció mint.gg: un catálogo CC0, sin cuenta, con un buey con yugo, un caballo ensillado, un burro y cientos de objetos.

![Animales y carros](devlog/12-animales-encontrados.jpg)
![Objetos](devlog/12-objetos-encontrados.jpg)

**El problema:** esos animales vienen quietos. Los de vinish.dev caminan, pero son más toscos. La solución está en `blender/fauna/animales.py`: se encaja un modelo sobre el otro, y cada punto del lindo copia los pesos de los puntos más cercanos del animado.

![Caminando](devlog/12-animales-caminando.jpg)

**Lo que hay ahora en la plaza:**
- Seis caballos en los palenques y sueltos, tres burros y tres galgos.
- Dos carretas desuncidas con tres bueyes pastando, una con la yunta esperando y otra que viaja, con su boyero a pie.
- En cada puesto, banco, tinaja, olla y canastos. En las pulperías, barriles. Junto a las carretas, la carga bajada.
- Fogones con caldero y asientos de tronco y de cráneo de vaca, como cuentan los viajeros.
- Basura: cráneos, troncos, sogas, bosta y paja pisada, más densa cerca de los animales.
- Gallinas y palomas que picotean.

![El palenque](devlog/12-palenque.jpg)
![La carreta en viaje](devlog/12-carreta-en-viaje.jpg)
![Un puesto de cerca](devlog/12-puesto.jpg)

**Un último arreglo:** de costado, a las mujeres les quedaba la blusa al aire por la espalda. No era tela atravesada: el rebozo medía 74 cm y no alcanzaba a cerrar. Se volvió a simular con 1,10 m.

![Rebozo ancho](devlog/12-rebozo-ancho.jpg)

## 13. Plantas, luces y paredes según las fuentes

**Se investigó antes de poner nada:**
- **Árboles:** Wilde recuerda la plaza sin "ni un solo árbol". El verde estaba en los patios (naranjos y limoneros), en la Alameda (una hilera de ombúes que nunca prosperó), en la barranca y en las quintas.
- **Suelo:** tierra suelta, polvo con viento y barro con lluvia. Yuyos contra los muros, césped no.
- **Luces:** velas de sebo en faroles malísimos, sin reflector, pagados por los vecinos.
- **Carteles de comercio:** aparecen recién en la primera mitad del siglo XIX. No se puso ninguno.
- **Papeles y pintadas:** los bandos se fijaban en las esquinas y los pasquines amanecían pegados. En 1806 hubo leyendas en las paredes contra el virrey Sobremonte.

**Qué se hizo:**
- **Patios:** los 599 árboles genéricos ahora son naranjos y limoneros con fruta. Los de hoja caduca están pelados: es agosto.
- **Alameda:** ombúes ralos, de copa despareja y tronco ancho con raíces a la vista.
- **Barranca:** tunas en matorral, pitas, cardos secos y sauces pelados. Al pie de los muros, malvas y ortigas.
- **Noche:** quedaron menos de dos tercios de los faroles, y más débiles. Cada carreta parada tiene el suyo y los tres fogones están prendidos.
- **Paredes:** bandos, una proclama de Beresford, pasquines con la copla "Al primer cañonazo de los valientes…", cuentas de pulpería, un barco y una cruz al carbón y al almagre. De los bandos se lee solo el encabezado: el texto no se inventó. **Qué paredes y qué dibujos es una suposición.**

**Descartado:** los árboles del catálogo gratuito parecían de juguete. Los que hay se generan con código.

![Fogón de noche](devlog/13-fogon-de-noche.jpg)
![La pintada contra Sobremonte](devlog/13-pintada.jpg)
![Un pasquín bajo la Recova](devlog/13-pasquin-recova.jpg)
![La Alameda](devlog/13-alameda.jpg)
![Cardos y tunas en la barranca](devlog/13-barranca.jpg)
![Árboles descartados](devlog/13-arboles-descartados.jpg)

## 14. Tres hilos: página, dibujo y física

**El problema:** todo corría en el hilo principal. Mientras three.js armaba un cuadro, la página no atendía ni el teclado ni el mouse. Y no había física: las paredes eran una grilla de casilleros prohibidos, y a la gente y a los barriles se los atravesaba.

**Cómo quedó:**

```
principal.js  ── mando ──►  fisica.js  ── posiciones ──►  visor.js
(teclas, mouse, panel)      (Rapier, WASM)                (three.js, OffscreenCanvas)
      └───────────── mando: la mirada va directo ─────────────►┘
```

- **`principal.js`** junta teclas y mouse y maneja el panel. No importa three.js.
- **`visor.js`** es el visor de siempre, ahora adentro de un worker. La página le regala el canvas con `transferControlToOffscreen()`. También dibuja el minimapa.
- **`fisica.js`** corre a 60 pasos fijos por segundo, tarde lo que tarde el dibujo.

**Cómo se hablan sin SharedArrayBuffer** (así fue hasta el [capítulo 57](#57-los-hilos-comparten-memoria)). Compartir memoria obliga a servir la página con las cabeceras COOP y COEP, que en GitHub Pages no se pueden poner. Se usa [`sab-polyfill`](https://github.com/brotochola/sab-polyfill): cada dato es una columna con un escritor y sus lectores (`COLUMNAS`, en `datos.js`). Las columnas que van de un hilo a otro viajan juntas en un `ArrayBuffer` que se **transfiere**: cambia de dueño, no se copia. El que lee lo devuelve y se vuelve a usar.
- **Triple buffer:** hay tres por canal. Uno se llena, otro viaja y otro se lee. Nadie espera a nadie: si el dibujo se atrasa, los pasos viejos se pisan y se queda con el último.
- **Tamaño:** cada paso de física pesa 14 KB, con 420 personas y 256 objetos.
- **Suavidad:** el dibujo guarda los dos últimos pasos y ubica todo en el medio. Así 60 pasos se ven parejos a 40, 60 o 144 cuadros.
- **La mirada** no pasa por la física, para que girar la cabeza no tenga demora.

**Por qué Rapier y no Jolt:** los dos son WASM y andan en un worker. Rapier trae resuelto el que camina (sube escalones, resbala en las pendientes) y un controlador de vehículos para más adelante. Jolt conviene si algún día se simula tela o cuerpos blandos.

**Qué hace la física:**
- **Paredes:** choca contra los mismos triángulos que se ven, y contra el mismo piso.
- **El que camina:** sube veredas, cruza el puente, baja la barranca. Si se apaga el modo Dios arriba de un techo, queda parado en la azotea.
- **Objetos:** 148 sueltos. El barril se voltea, el balde se desliza, el tronco rueda. Nacen dormidos y no cuestan nada hasta que alguien los toca.
- **La gente** mira metro y medio adelante y dobla para el lado libre. La carreta frena si uno se para delante de los bueyes.

![Antes y después de empujar](devlog/14-empujar.jpg)

**Medidas.** Con la T se abre un cuadro con los milisegundos de cada etapa (ver el punto 15). En Ajustes hay una casilla para dejar solo los cuadros por segundo.

La prueba se hizo en una máquina **sin placa de video**, donde cada cuadro tarda segundos. Sirve para ver quién traba a quién, no para saber los cuadros por segundo reales:

| | Antes | Ahora |
|---|---|---|
| Demora típica del hilo principal, caminando | 4.182 ms | 0 ms |
| Peor demora en toda la carga | 4.946 ms | 31 ms |
| Física | no había | 0,9 a 1,5 ms por paso (hay 16,6) |

**Lo que hubo que cambiar para entrar en un worker:**
- **three.js:** los workers no entienden el `importmap`. Se armó `lib/three.js`, un solo archivo con three y los agregados que se usan. De paso, la página ya no depende de un CDN.
- **Texturas:** `TextureLoader` usa `<img>`, que ahí no existe. Se cargan con `fetch` y `createImageBitmap`, que además decodifica aparte.
- **Letras de los pasquines:** el worker no ve las tipografías de la página. Están en `fuentes/`.
- **Rapier** traía la WASM en base64 adentro del `.js`. Se separó en `rapier.wasm`, así el navegador la compila mientras baja.

**Un error que apareció al sacar las fotos:** los barriles empujados seguían dibujados en su lugar. Si había un salto de vista, los dos pasos guardados quedaban iguales y el visor creía que nada se había movido. Ahora, después de un salto, ubica todo de nuevo.

## 15. Cuánto tarda cada cosa

**La T abre un cuadro con el tiempo de cada proceso, en milisegundos.** Una barra llena son 16,7 ms, lo que dura un cuadro a 60 por segundo.

- **Placa de video:** sombras, reflejo de los charcos, escena, oclusión ambiental y color final. Lo mide la placa misma (`EXT_disjoint_timer_query_webgl2`) y el resultado llega unos cuadros después. Solo se mide con el cuadro abierto.
- **Hilo de dibujo:** once etapas, desde recibir los pasos de física hasta el minimapa. Es lo que cuesta preparar las órdenes, no dibujarlas.
- **Hilo de física:** el que camina, la gente, la carreta, Rapier y escribir las columnas.
- **Envío de buffers:** copiar y transferir es trabajo. El viaje y la vuelta son espera, y van con barra clara: si el dibujo está ocupado, el buffer espera en la cola. Estos números ya los llevaba `sab-polyfill`.
- **Hilo principal:** atender una tecla, actualizar el cuadro y la mayor demora.

**Un detalle:** los tiempos no se suman entre sí. Los hilos y la placa trabajan a la vez, así que los cuadros por segundo los marca el más lento, que aparece arriba.

![Los tiempos, en una máquina sin placa de video](devlog/15-tiempos.jpg)

## 16. Más liviano: sombritas horneadas, sin charcos y cuatro momentos del día

**El problema:** en calidad Alta, una GTX 1650 daba 25 cuadros por segundo en la plaza. El cuadro de tiempos decía por qué: de 44 ms por cuadro, 12 eran el reflejo de los charcos y 8 la oclusión ambiental, esas sombritas en los rincones.

**Las sombritas ahora se hornean.** Cuánto lugar libre hay alrededor de una pared no cambia con la hora, así que alcanza con calcularlo una vez. Lo hace `blender/hornear.py`:
- **Despliega** 225 mil caras en 77 mil paños planos y los acomoda en una sola imagen de 4096 × 4096. En la plaza cada píxel son 16 cm; lejos, más.
- **Tira 48 rayos** desde cada punto con Embree: 17 millones de puntos en cinco minutos, sin placa de video.
- **Lo menudo** (frutas, toldos, rejas) no se despliega: lleva un valor por vértice, que apunta a una rampa de grises en el borde de la imagen.
- **El piso** va aparte, visto desde arriba. De ahí sale la sombra donde la pared toca el suelo.

![Paredes desplegadas y piso](devlog/16-horno.jpg)
![Sin y con sombritas](devlog/16-sombritas.jpg)

**Lo que se mueve** (gente, animales, barriles) lleva una mancha suave en los pies.

La oclusión calculada en vivo sigue en la calidad **Máxima**, para fotos y videos.

**Los charcos se fueron.** No convencían, y el espejo obligaba a dibujar la escena dos veces. Quedó el barro, sin agua.

**Triángulos que no se veían:**
- Cada piedrita de 2 cm tenía 80 y hacía sombra. Ahora tiene 20 y no hace.
- La gente se dibujaba entera en el mapa de sombras. Ahora la reemplaza un doble de 1.500 triángulos.
- El piso plano gastaba 181 mil. Ahora, 87 mil.
- Los objetos y los árboles pelados lejanos se dibujaban siempre completos.

**Cuatro momentos en vez de un reloj:** amanecer, mañana, atardecer y noche (teclas 1 a 4). El cambio es un fundido a negro con un cartel. `momento('noche')` lo puede llamar cualquier evento de la historia. Con horas fijas, más adelante se puede hornear también la luz.

![Los cuatro momentos](devlog/16-momentos.jpg)

**Probado y descartado:** dibujar primero solo la profundidad, para no calcular materiales de paredes tapadas. Ganaba un 3%, dentro del ruido de la medición.

## 17. La ciudad completa: siete personas distintas, vendedoras en el piso, faroles de mano y jinetes

**El problema:** había un solo hombre y una sola mujer, y el sombrero de él parecía de cowboy. En 1806 esta plaza no se veía así: según los censos de 1778 y 1810, cerca de un tercio de la ciudad era gente negra y mulata, en su mayoría esclavizada.

![Los siete que caminan](devlog/17-fila.jpg)

**Quiénes son, de izquierda a derecha:**

| Quién | Qué lleva | De dónde sale |
|---|---|---|
| Paisano mestizo | Poncho blanco con listas rojas, pañuelo atado a la cabeza, descalzo | Vidal |
| Hombre de poncho | Sombrero "panza de burra": copa alta de fieltro, ala muy corta, sobre un pañuelo | Trabajos sobre el traje del gaucho |
| Hombre negro | Chaqueta abierta, camisa sin cuello, descalzo | Vidal, el vendedor de gallinas |
| Señor | Levita azul, chaleco de seda a rayas, camisa cerrada con chorrera, galera con hebilla, botas | Vidal, moda de 1800 |
| Mujer de rebozo | Rebozo de lana sobre la cabeza, pollera | Vidal |
| Mujer negra | Pañuelo a cuadros anudado, chal, descalza | Vidal, Wilde |
| Señora | Vestido negro de iglesia y mantilla de encaje | Vidal |

**Cómo se hace cada uno.** `blender/gente/tipos.py` tiene una receta por persona: cuerpo, cara, piel, prendas y colores. El resto es común. La ropa cae con simulación de tela sobre el cuerpo. Lo que no existía se modela en `tocados.py`: pañuelos, los dos sombreros, el pelo mota, el chaleco, el corbatín, la chorrera, los botones y las patillas. En la página, cada tipo cambia de color por persona, así que casi no hay dos iguales.

**El señor salió mal la primera vez.** Tenía la camisa abierta y un moño corrido que parecía barba. Un hombre rico no salía así: ahora lleva el cuello cerrado y levantado.

**Vendedoras sin puesto.** Diez mujeres arrodilladas con la mercadería sobre una manta: huevos, pan, naranjas, zapallos. Vidal las dibujó así en esta misma plaza. Tienen una sola postura, con la ropa simulada de rodillas, y todos sus materiales van en una sola imagen.

![Vendedoras en el piso](devlog/17-vendedoras.jpg)

**De noche, faroles de mano.** Wilde cuenta que el que salía de noche llevaba un criado adelante con el farol. Hay hombres con farol: cambian de caminata, levantan el brazo, y la luz va con ellos. Los seis más cercanos iluminan de verdad el piso y las paredes; los demás son solo un brillo.

![Farol de mano](devlog/17-farol.jpg)

**De día, canastas en la cabeza.** Algunas mujeres llevan frutas o pan en equilibrio.

**A caballo.** Cinco jinetes cruzan la plaza y uno está parado. El jinete va atado al lomo, así que sube y baja con el paso. En la física, el caballo es una caja larga que dobla más despacio que una persona.

![A caballo](devlog/17-a-caballo.jpg)

**Un error para el video:** las vendedoras aparecieron convertidas en postes. El modelo guarda las posiciones como números enteros para pesar menos, y hay que multiplicarlas para devolverlas a metros. Con enteros no entraban los decimales. Lo arreglé y quedaron más chicas y dos metros atrás de su manta, porque la cuenta se hacía dos veces.

**¿Y los Patricios?** No están, a propósito. El regimiento se creó a mediados de septiembre de 1806, un mes después de la Reconquista. Los soldados de línea eran del regimiento Fijo; falta confirmar el uniforme antes de ponerlos.

**Qué es supuesto:** cuánta gente hay de cada tipo, los colores, y las caras. Los grabados de Vidal son de unos diez años después.

**Cuánto pesa:** los modelos nuevos suman unos 15 MB, que bajan cuando la plaza ya se puede recorrer.

## 18. Hablar con cualquiera

**La idea:** acercarse a cualquiera de la plaza, apretar E y conversar, como en las aventuras de LucasArts. Y que cada uno tenga nombre, oficio, horarios y memoria, como en Stardew Valley.

![Juana, la vendedora de tortas](devlog/18-juana.jpg)

**Cómo se siente:** el otro frena, se da vuelta y te mira. Vos te arrimás a metro y medio, la cámara se acerca y la plaza sigue viva atrás. Lo que dice aparece sobre su cabeza, con un color propio, y abajo están tus opciones. "Me tengo que ir" termina la charla. Se maneja con el mouse, con los números o con las flechas.

**Quiénes hablan:** todos, unos cuatrocientos.
- **Cuatro vecinos con historia escrita.** Juana vende tortas y junta plata para comprar su libertad. Tomasa, la vieja de la manta, ya la compró. Don Anselmo, comerciante, es el amo de Juana y tiene un secreto. Ramón, el carretero, habla poco. Sus historias se cruzan: lo que te cuenta uno sirve para hablar con otro, y se puede cambiar cómo termina.
- **El resto se arma solo,** pero no al azar. Del número de cada persona salen su nombre, su oficio, su genio (amable, desconfiado, charlatán o apurado) y de dónde viene. Siempre es la misma.

**La época:** en las paredes de esta plaza ya había una proclama de Beresford y coplas contra Sobremonte. Entonces es julio de 1806 y los ingleses están adentro del Fuerte. El juego empieza el martes 22.

**Memoria:** cada conversación guarda qué se habló, y nadie repite lo que ya te contó. También hay cosas que se saben en toda la plaza: si don Anselmo cambia de idea sobre algo, al otro día es chisme. Queda guardado en el navegador, y la **libreta** (L) anota a quién conociste, qué te contó y dónde encontrarlo.

**Rutinas:** los cuatro vecinos tienen un lugar para cada momento del día. De noche se levantan los puestos y queda poca gente en la calle. La R deja pasar el tiempo, y después de la noche empieza otro día.

**Cómo está hecho:**
- **`dialogos/*.ink`:** los diálogos, en [ink](https://github.com/inkle/ink), un lenguaje libre para historias con opciones. Son archivos de texto: se cambia una línea, se recarga la página y listo.
- **`personas.js`:** oficios, frases, nombres y chismes de los que no tienen archivo propio.
- **`vecinos.js`:** quién está dónde y a qué hora. Lo leen los tres hilos.
- **`charla.js`:** el hilo principal lleva la conversación. Al de física le pide que frene a la persona, y al de dibujo que acerque la cámara. Son tres mensajes por charla.

**Los ojos negros.** De cerca, todos tenían los ojos como dos agujeros. La córnea del modelo es una capa transparente delante del iris, y se dibujaba opaca. A diez metros no se notaba; a metro y medio era lo único que se veía. De paso, la cara lleva ahora un recorte de piel con más detalle (`blender/gente/caras_hd.py`).

![De noche, uno levanta el farol](devlog/18-noche.jpg)

**Qué es dato:** el reclamo ante el Defensor de Pobres para tasar un precio justo, la esclavitud "a jornal", y que los ingleses no liberaron a nadie aunque muchos lo esperaban. **Qué es inventado:** los personajes, sus nombres y lo que dicen.

**Falta:** voces, bocas que se muevan y más caras. Hoy todos los de un mismo tipo comparten la misma.

## 19. Tercera persona

**La idea:** ver al personaje de atrás, con la opción de volver a los ojos.

![Caminando por el mercado](devlog/19-tercera-persona.jpg)

- **El forastero.** El que juega es un extranjero recién desembarcado: levitón, chaleco, corbatín, botas y coleta. Está hecho con las mismas piezas que el resto de la gente (`blender/gente/tipos.py`) y suma tres movimientos: trotar, correr y saltar.
- **La cámara.** Cuelga detrás del hombro derecho. La física tira cinco rayos por cuadro desde la cabeza hacia la cámara, y si hay una pared en el medio la acerca de golpe. Al salir se aleja despacio, porque si vuelve rápido marea.
- **Los pies.** El paso se elige por la velocidad, y la animación va más rápido o más lento para que los pies no patinen.
- **Primera persona:** con **V**, con el botón o acercando la rueda. El cuerpo no se dibuja, pero la sombra sí.
- **Al conversar** la cámara vuelve a los ojos, como antes.

**Un cambio de escala.** Antes se caminaba a 3,2 m/s y se corría a 9, más que un atleta. Sin ver el cuerpo no se notaba. Al ver las piernas, sí: ahora son 2,1 y 5,8.

**Los bordes de la ropa.** Salían dentados porque el recorte borraba vértices enteros. Ahora corta cada arista justo en el límite, como una tijera.

**Se fue el cuadro de Vidal** que estaba en la esquina. Sigue como fuente, en `referencias/`.

## 20. La luz que rebota

**El problema:** la sombra era gris y pareja. En la realidad, el sol pega en el ladrillo del piso y ese color sube y tiñe la pared de al lado.

![La Recova antes y después](devlog/20-luz-antes-despues.jpg)

**Por qué no en vivo:** calcularlo en cada cuadro es caro hasta para una placa buena. Pero la plaza no se mueve y los momentos del día son cuatro. Entonces se calcula una sola vez y se guarda.

**Cómo** (`blender/hornear_luz.py`):
1. Las paredes y los techos ya estaban desplegados en una imagen de 4096 × 4096. Son 9,6 millones de puntos.
2. De cada punto salen rayos en todas direcciones. El que se escapa trae el color del cielo. El que choca trae el color de lo que tocó, según cuánta luz le llega a eso.
3. Se repite tres veces, y así la luz va dando vueltas.
4. De noche entran además los 127 faroles, con sus sombras, y las ventanas prendidas.

Tarda unos diez minutos para los cuatro momentos, sin placa de video. El sol directo queda afuera a propósito: lo sigue haciendo la placa, con sombras nítidas.

**¿Y la gente, que se mueve?** Para eso hay 230.000 sondas: puntos en el aire, cada 1,25 m y a cuatro alturas, que guardan cuánta luz llega y de qué lado. Cada persona, toldo o canasta toma la luz de las que tiene cerca.

**El ojo se acostumbra.** Con luz de verdad, la galería al atardecer quedaba casi negra. Es correcto, y a la vez nadie la ve así: el ojo se adapta. Ahora la imagen se aclara de a poco según las sondas del lugar donde está la cámara.

**Lo que salió mal**
- **Las puertas, negras.** Leían la sonda de adentro del cuarto cerrado. Ahora preguntan 75 cm más adelante, hacia donde mira la cara.
- **Los toldos, naranjas.** Lo chico no tiene lugar en la imagen grande y estaba leyendo un pedazo vacío.
- **La memoria.** Horneado y navegador juntos no entraban en 8 GB. Ahora cada pase queda guardado y, si se corta, sigue desde ahí.

**Mugre para todos.** Una pregunta buena: ¿no conviene una sola textura de ruido para que todo se vea viejo? Sí, y ya existía, pero solo la usaban paredes y pisos. Ahora hay una función, `mugre()`, que con esa única textura da manchas, madera descolorida, chorreaduras, polvo y barro a maderas, telas, barcos y ropa. Cada material dice cuánto le toca.

**Cuánto pesa:** unos 3 MB por momento, y solo baja el que se está viendo.

## 21. El río y la playa

**Antes de modelar, investigar.** Los informes completos, con fuentes y grado de certeza, están en [`referencias/rio.md`](referencias/rio.md), [`referencias/naturaleza.md`](referencias/naturaleza.md) y [`referencias/oeste.md`](referencias/oeste.md). Sirvieron sobre todo dos vistas de Fernando Brambila de 1794, las láminas de Vidal y un daguerrotipo de la ribera de 1852.

![El atardecer en la orilla](devlog/21-rio.jpg)

**El agua**
- Setenta y dos olas que suman. Cada una viaja a la velocidad que le corresponde en dos metros de agua. La placa las calcula una vez por cuadro en dos texturas de 256 × 256 que se repiten sin costura.
- Cerca de la orilla la ola se frena, sigue las curvas del fondo y rompe. La fase no está dibujada: sale del tiempo que tarda en llegar según la profundidad.
- Es agua con barro: a los treinta centímetros ya no se ve el fondo.
- Los barcos leen las mismas olas. Los chicos cabecean, los grandes apenas rolan.

**Los barcos** (`blender/barcos.py`)

![La flota](devlog/21-barcos.jpg)

- **El *Justina*.** Era un mercante inglés armado con 26 cañones. El 12 de agosto de 1806, en plena Reconquista, una bajante lo dejó varado y lo tomó gente de caballería. La historia dice que fue Güemes. Eso es tradición: la fuente inglesa habla de caballería sin nombrarlo.
- **Balandras,** la embarcación más común del río; una goleta, lanchones cargados de cueros y un bote inglés copiado de la lámina de Vidal, con su franja verde.
- **Supuesto:** las medidas y los colores del *Justina*. No apareció ninguna fuente directa, así que salen de mercantes del mismo tamaño.

**La playa**

![Casitas al pie de la barranca](devlog/21-playa.jpg)

- **¿Había chozas?** Casitas, sí: en 1783 el virrey mandó desalojar la ribera, y en la vista de 1794 están otra vez, al pie de la barranca y al sur del Fuerte. **¿Carpas?** No apareció ninguna prueba, y no están.
- **La única piedra natural es la tosca:** planchas pardas y bajas, con pozos. Ahí se arrodillaban a lavar las lavanderas, y tendían la ropa sobre el pasto.
- **El desembarco** era en carretillas de ruedas de 2,4 m que entraban al agua, porque ningún bote llegaba a la orilla.
- **Los pescadores** no usaban botes: dos jinetes se metían al río y abrían la red.
- **Plantas:** juncos y totoras. Había sauces y se fueron: no hay registro de sauces frente al Fuerte.

## 22. La pulpería: del papelón a la esquina

**El primer intento fue de memoria, y se notó.** Facundo lo vio y dijo: "¡es horrible! Buscá pinturas de la época, documentos". Tenía razón. Se tiró entero y se empezó por leer.

![Las fuentes](devlog/22-fuentes.jpg)

**Lo que enseñaron los documentos** (completo, en [`referencias/pulperia.md`](referencias/pulperia.md))
- En el centro estaban en las esquinas, tanto que se las llamaba "esquinas". Un poste de madera dura sostiene dos dinteles en ángulo, con una puerta a cada calle.
- Hay un caso medido de 1816, a pocas cuadras de la plaza: esquina de unos 58 m², techo de teja y caña, altillo de tablas sobre cuatro palmas, vereda de ladrillo y postes de ñandubay.
- **La reja del mostrador casi no aparece en 38 inventarios.** Es más de la literatura gauchesca que de los papeles. No está.

**Segunda lección: antes de modelar, buscar.** "Fijate si no hay modelos que existan ya hechos". Había: Poly Haven tiene más de quinientos, libres (CC0). De ahí salen barriles, estanterías, banquetas, cajones, canastos, baldes, ollas y el farol de madera; de mint.gg, los botijos de gres, los ajos y el pan. El edificio es propio, porque no existe ninguna pulpería: solo tabernas medievales y saloons.

![De noche, abierta](devlog/22-noche.jpg)
![Adentro](devlog/22-adentro.jpg)
![De día, cerrada](devlog/22-dia.jpg)

**Hecho a medida** (`blender/pulperia/`)
- Tejas puestas una por una, con cinco tonos y alguna torcida. Tablas con los cantos vencidos: no hay dos iguales.
- Mostrador con la tapa que se levanta y el cajón de la plata, balanza de cruz, araña de hierro, velas de sebo colgadas de una varilla, altillo con escalera, una Virgen en su repisa.

**La luz.** Son ocho velas adentro y el farol de la esquina. Cada una se calculó con sus sombras y sus rebotes, y se guarda de tres formas: una imagen para paredes y piso, un color por vértice para las maderas, y una grilla de puntos en el aire, cada 25 cm, para los objetos y la gente que entre.

**De día está cerrada y de noche abierta.** La primera idea era ver llegar al dueño y prender las velas una por una. Como el juego no tiene ciclo de día y noche, se simplificó.

**Lo que salió mal**
- **Demasiada luz.** De noche la imagen se aclara para que se vea la plaza, y adentro quedaba quemada: "¿no es mucha luz para lo que dan las velas?". Ahora las velas alumbran menos y el ojo se cierra al entrar.
- **Los troncos, grises.** Tenían la cara mirando para adentro y recibían la luz del lado equivocado.
- **El poste de afuera, negro.** Tomaba la luz de adentro.
- **Un Cabildo repartido en dos.** "¿Qué demonios es esto flotando encima del techo?", preguntó Facundo. Eran los pilares de la torre, las horas del reloj y el escudo del propio Cabildo, 35 metros corridos al norte, junto con sus puertas, sus vigas y el patio del fondo. En `plaza.py`, `c0` es el centro del Cabildo, y el techo de la pulpería usó el mismo nombre para otra medida. Se le cambió el nombre y se recalculó la luz.

![El Cabildo, otra vez entero](devlog/22-cabildo.jpg)

**Falta:** la gente, el payador (los dos llegan en el capítulo 23) y la música. Hay un loop de guitarra propio en `sonido/guitarra.mp3`, sin conectar.

## 23. La gente de la pulpería

![Adentro, de noche](devlog/23-adentro.jpg)

**Siete personas.** El pulpero con las manos en el mostrador, tres jugando a los naipes, uno acodado que cada tanto toma un trago, uno que escucha y el payador, que toca sin cantar. De día no están, porque la pulpería cierra.

**De dónde sale cada uno**
- **El pulpero en mangas de camisa:** así lo describe Wilde, y así lo pintaron Morel y Pallière.
- **Acodados y con naipes:** en la litografía de Pallière los clientes están "apoyados al mostrador o sentados en el piso jugando naipes" ([Virgili, 2005](https://cdsa.aacademica.org/000-006/743.pdf), que también remarca el papel de los naipes adentro del local). Acá juegan en la mesa que ya estaba.
- **El guitarrista:** según Parchappe, "los guitarristas y los cantores" eran "personajes principales e indispensables de estas reuniones". La postura, sentado y con la guitarra cruzada, es la del cuadro de Morel.
- **Supuesto:** que sean tres con tres cartas cada uno, como en el truco. No apareció una fuente que diga a qué jugaban en 1806.

![El payador](devlog/23-payador.jpg)

**La guitarra** tiene las medidas de una de [José Pagés, Cádiz, 1798](https://collections.vam.ac.uk/item/O372398/guitar-pages-jose), del Victoria & Albert: 98 cm de largo, 45 de caja, cintura angosta, seis órdenes de cuerdas dobles y doce clavijas de palo. La de verdad tiene nácar; esta es la de una pulpería. Se buscó un modelo libre, pero los que aparecieron eran guitarras modernas o de pago.

**Cómo se sientan.** Ninguna animación traía gente sentada. Se toma la de estar parado, que aporta la respiración, y a cada cuadro se le pone la cadera en el banco y se calcula dónde van rodillas, codos y manos. Se arma al cargar, sin pasar por Blender: mover una mano es cambiar un número en `posturas.js`.

![Los naipes](devlog/23-naipes.jpg)

**Lo que salió mal**
- **Los ponchos.** Se habían simulado con la gente de pie: al sentarse dejaban los hombros al aire y atravesaban las piernas. Se simularon de nuevo, con cada uno sentándose de a poco con el poncho puesto.
- **El que escuchaba, desplomado en la mesa.** Los giros de un cuadro se sumaban a los del anterior.
- **Las caras, lilas.** La piel reflejaba el cielo de la noche a través del techo.

**Falta:** hablar con ellos, y que la guitarra suene.

## 24. Aprender a caminar

"Mi personaje, en tercera persona, camina horrible", dijo Facundo, y que la ropa le hacía cosas raras. Mirándolo cuadro por cuadro aparecieron cinco problemas:

1. **El paso era un clip de videojuego enderezado a mano.** Iba encorvado, con las piernas duras, y corría agachado.
2. **El levitón tenía panza** y un vuelo torcido, porque la tela se había simulado en una sola postura.
3. **La camisa, el chaleco y el forro del cuello atravesaban el saco** en la espalda y las axilas.
4. **El faldón seguía al muslo como si fuera goma.**
5. **Un error en la mezcla:** al pasar rápido de quieto a correr, la postura de estar parado nunca se apagaba del todo y quedaba mezclada con la corrida.

![Caminando: arriba antes, abajo ahora](devlog/24-camina.jpg)
![Corriendo: arriba antes, abajo ahora](devlog/24-corre.jpg)

**Los pasos son de personas reales.** Salen de la base de capturas de movimiento de la universidad Carnegie Mellon, de uso libre: una caminata rápida, un trote y una corrida. `blender/gente/paso/paso.py` corta un ciclo, lo lleva al esqueleto y recalcula las piernas para que el pie apoyado quede clavado al piso.

**El saco cae como tela.** Se ciñó al cuerpo, se emparejó el ruedo y se sacó lo de adentro que nunca se ve. El faldón tiene 33 huesos nuevos: once hileras que cuelgan de la cintura. Se simulan con peso, viento y choque contra las piernas, y el resultado queda guardado en cada paso. En el juego no cuesta nada.

**En el juego,** `anda()` en `vida.js` mezcla quieto, paso, trote y corrida según la velocidad, siempre en la misma parte del ciclo. Al doblar corriendo, el cuerpo se inclina. Contra una pared, deja de caminar.

**Error del camino: el ruedo serruchado.** Al correr, cada hilera chocaba sola con la pierna y el borde se rompía en picos. Ahora, cuando la pierna empuja una hilera, las vecinas y lo que cuelga abajo acompañan.

![En la plaza](devlog/24-plaza.jpg)

**Falta:** al arrancar y al frenar, los pies todavía se deslizan un poco. La gente de la plaza sigue con los pasos de antes.

## 25. Del centro a Flores: el camino, las quintas y los arroyos

Hasta acá el mundo terminaba a 330 metros de la Recova. Facundo pidió un mapa, y con el mapa hecho pidió lo que seguía: "arrancá también por el camino real hasta flores, y todo lo rural de los alrededores. y los arroyos".

![El Camino Real](devlog/25-camino.jpg)

**El mapa manda.** El mapa de 1806 está en código (`mapa/mapa.json`): calles, caminos, arroyos, quintas, chacras, ranchos y corrales. Un script lo pasa a lo que lee el juego. Si mañana se corre un arroyo en el mapa, se corre en el juego.

**El problema: son 66 km².** No se puede modelar a mano ni tener entero en la memoria.
- El piso son cuadros que se parten en cuatro cerca de la cámara: 64 metros al lado de uno, 2 kilómetros en el horizonte.
- Todo lo demás se arma en pedazos de 128 metros. Cada pedazo sale siempre igual, porque el azar depende del lugar. Así el hilo que dibuja y el de la física no se tienen que mandar nada: hacen la misma cuenta.
- Son 147 mil plantas. De cerca están enteras, a 34 metros pasan a una versión simple, y a 120 a una foto. En el campo se dibujan menos triángulos que en la plaza.

![La pulpería de campo](devlog/25-pulperia.jpg)

**Lo que es de julio.** Durazneros, higueras, sauces y ceibos están pelados; los naranjos, con fruta. El trigo recién nace. Los cercos son de tuna, pita, membrillo o tapia, y los corrales, de palo a pique.

**Los arroyos.** Los zanjones bajaban al río cortando las calles. Se cruzan por vados, donde el camino baja hasta el agua, o por puentes de tablas sin baranda.

![Un puente de tablas](devlog/25-puente.jpg)
![Un zanjón junto al camino](devlog/25-arroyo.jpg)

**El movimiento.** Por el camino van carretas con su boyero, jinetes y gente a pie. Hay vacas y caballos pastando, y en los ranchos, gente, gallinas y algún perro. Son pocos cuerpos: cuando uno queda atrás, pasa a otro lugar que todavía no se ve.

![Las quintas desde el aire](devlog/25-aire.jpg)

**De dónde salen los modelos.** Los árboles se armaron con EZ-Tree, un generador libre (MIT), y se achicaron. Ranchos, pulpería, pozos, hornos, parvas y corrales son propios: no se buscó en Poly Haven porque el entorno de trabajo no dejaba entrar.

**Lo que salió mal**
- **Puntitos negros en el camino.** Las huellas de rueda se calculaban comparando cada punto de la pantalla con el de al lado. Donde había un salto, quedaba un punto negro. Ahora la pendiente sale de la fórmula.
- **Calles verdes.** Al exportar el mapa se salteaban las calles cercanas a la plaza, y ahí crecía pasto.
- **Naranjos blancos al atardecer.** La luz que pasa a través de la hoja estaba tres veces más fuerte de lo debido.

**Lo inventado.** El recorrido de calles, caminos y arroyos sale de planos. Cada quinta, rancho y cerco es supuesto. En julio de 1806 Flores no tenía capilla ni plaza: hay unos ranchos y la casa de la chacra.

![La pulpería de campo, de noche](devlog/25-noche.jpg)

**De noche** las pulperías tienen dos faroles en la galería, y en algunas puertas hay una vela que se ve desde lejos. Alumbran de verdad las seis luces más cercanas.

**Las carretas no se atraviesan.** Si uno se para adelante, frenan.

![Hablar con un tambero](devlog/25-charla.jpg)

**Se habla con todos los del campo.** Quinteros, labradores, tamberos, horneros y tejedoras cuentan lo suyo, y tienen chismes que en la plaza no se oyen. Los ingleses, para ellos, son un ruido lejano. En cada lugar está siempre la misma persona.

**El campo pesa la mitad.** Medí qué se dibujaba en cada vista. Los bueyes que quedaban detrás de la cámara se dibujaban enteros, un cerco de tunas gastaba más que una casa, y desde Flores, a ocho kilómetros, se seguía dibujando la plaza. El Camino Real pasó de 1,66 a 0,93 millones de triángulos, y Flores de 1,20 a 0,70. También había tejidos y ojos repetidos en cada persona: ahora se cargan una sola vez.

**Lomadas de verdad.** La primera versión seguía pareciendo una mesa. Ahora el camino sube y baja hasta diez metros, y los arroyos corren por los bajos. En la realidad Flores era más chato: esto se acerca a la pintura de Pueyrredón.

![Una carreta en la cresta](devlog/25-lomada.jpg)

**Se entra a la pulpería.** El mostrador es de adobe, como en un inventario de Quilmes de 1805, y no tiene reja: en los inventarios de la época casi no aparece. Los barriles, las tinajas y los estantes son los de la pulpería de la esquina.

![Adentro, de día](devlog/25-pulperia-dia.jpg)

![Adentro, de noche](devlog/25-pulperia-noche.jpg)

**Falta:** hablar con los que van por el camino y medir cuántos cuadros por segundo da en la notebook.

**El zanjón estaba mal.** Facundo mandó dos capturas: en una el agua le llegaba a la cintura y en la otra flotaban unas paletas marrones gigantes. Eran tres errores juntos. La laguna era un plano horizontal sobre un terreno en pendiente y tapaba todo; el arroyo que entraba en ella dejaba un pozo de 2,6 metros; y las totoras tenían la espiga separada del tallo. Ahora el piso de la laguna es parejo, el agua llega a la rodilla, la cámara no se mete abajo y las matas pegadas a la cámara no se dibujan.

![La laguna del zanjón](devlog/25-laguna.jpg)

## 26. El centro, según el mapa

![El centro desde el sur: San Francisco adelante, la plaza y el Fuerte atrás](devlog/26-aire.jpg)

El mapa de 1806 ya estaba en código, pero el centro del juego se había dibujado antes y no coincidía. "Hasta que quede increíble el juego con el mapa", pidió Facundo.

**Las iglesias estaban en la vereda equivocada.** El juego tenía San Francisco, Santo Domingo y La Merced del lado que no era.
- **San Francisco:** en el plano de 1867 que ya estaba en el repo, el número 44 cae al este de Defensa y al sur de Alsina, con el atrio en la esquina. La [página de la Ciudad](https://buenosaires.gob.ar/cultura/casco-historico/iglesia-y-convento-de-san-francisco) da esa misma manzana.
- **San Roque:** es el número 43, al lado, sobre el mismo atrio. No estaba en el juego.
- **Santo Domingo:** pasó al este de Defensa y perdió una torre. La segunda es posterior a 1806: de 1849 o de 1859, según [quién lo cuente](https://cau.iaa.fadu.uba.ar/wp-content/uploads/2022/03/Informe_rescate_arqueologico_Santo_Domingo.pdf).
- **La Merced:** pasó al este de Reconquista, por la numeración de la calle.

![San Francisco y San Roque](devlog/26-san-francisco.jpg)
![Santo Domingo, con una sola torre](devlog/26-santo-domingo.jpg)

**Las casas salen del mapa.** Son 1.967, en 131 manzanas. `ciudad/casas.js` lee cada una de `mapa.json` al cargar y le arma frente, rejas, cornisa, vereda, patio, tapias y aljibe. No pasan por Blender: si se mueve una casa en el mapa, se mueve en el juego. El Consulado, la Aduana, el Real Colegio, la Ranchería y otros edificios con nombre están en su lugar, con forma supuesta. Las ocho manzanas que rodean la plaza siguen hechas a mano, con más detalle.

![Una calle del centro](devlog/26-calle.jpg)

**Para que no pese,** cada manzana tiene dos versiones: la completa de cerca, y cajas a partir de los 235 metros. A más de 520 metros se dibujan de a dieciséis manzanas juntas. Como las casas lindantes le hacen sombra a la plaza, también entran en el cálculo de la luz.

**Lo que salió mal**
- **Casas de costado.** El mapa tenía cambiados el este y el sur al decir para dónde mira cada casa, y las tapias les tapaban la puerta. En el dibujo del mapa no se notaba.
- **Mover una iglesia cambió el campo.** Los números al azar del mapa salen en fila: al sacar una casa de la ciudad, 79 quintas de las afueras cambiaban de forma. Ahora el campo arranca su propia fila.
- **Frentes negros.** Cada pared tomaba la luz del piso que tiene justo abajo, que es el de adentro de la casa. Ahora la toma de la vereda.

![Alsina, de noche](devlog/26-noche.jpg)

**Lo que quedó igual:** la orilla del río, que en el juego está de 25 a 55 metros más cerca que en el mapa. El plano de donde sale no es tan preciso, y el río subía y bajaba.

**Falta:** medir cuántos cuadros por segundo da en la notebook, dibujar mejor los edificios con nombre (capítulo 27) y poner gente en las calles alejadas de la plaza.

## 27. Los edificios con nombre

![La Aduana Vieja, con su galería hacia el río](devlog/27-aduana.jpg)

El Consulado, la Aduana o el teatro estaban en su lugar, pero eran una casa más. Se buscó qué dice de cada uno quien los vio o los estudió. Las citas y los enlaces están en [`referencias/edificios.md`](referencias/edificios.md).

- **La Aduana Vieja** medía 65 metros de frente por 84 de fondo. Tenía columnas en la puerta, un frontón curvo con tres jarrones y una galería de arcos con techo de tejas mirando al río.
- **El Coliseo Provisional,** el teatro de 1804, es lo contrario: "Su frente, que durante muchos años ni revocado fue siquiera", con "un simple portón de pino, más propio para una cochera que para un teatro".
- **La Casa de la Virreina Vieja** tenía un pretil calado con ojos redondos, pináculos y un escudo sobre la puerta.
- **El Consulado** tenía "balconada" y "un importante portal de acceso".

![El Coliseo Provisional](devlog/27-coliseo.jpg)
![La Casa de la Virreina Vieja](devlog/27-virreina.jpg)
![El Consulado](devlog/27-consulado.jpg)

**Cinco estaban corridos en el mapa.** El Consulado iba en la vereda de enfrente de San Martín, y la Casa de la Virreina, del otro lado de Perú. La Aduana era de un cuarto de su tamaño. También se movieron la Imprenta y el Coliseo.

**Ojo con esto:** no se copiaron de fotos. Existen, pero desde la máquina donde trabaja Claude no se podían abrir esos sitios. Están hechos con lo que se describe por escrito; las alturas, la cantidad de ventanas y el dibujo fino son supuestos.

**Lo que salió mal**
- **Las molduras, negras de costado.** El canto de una columna mira a lo largo de la pared, y ahí tomaba la luz de adentro de la casa. Ahora mira a los dos lados y se queda con la de la calle.
- **El Colegio, atrás de una tapia.** Estaba siete metros adentro de la línea de la calle, y el juego cierra los huecos con un muro.
- **Mover un edificio cambiaba todas las casas.** Cada cuadra tiene ahora su propio azar.

**Cuánto pesa:** casi lo mismo que antes. Desde el atrio de San Francisco se dibujan 1,63 millones de triángulos en 648 llamadas; antes eran 1,75 en 629. Todo el detalle se apaga a los 235 metros.

## 28. Saltar como una persona

"Mi personaje salta muy raro", dijo Facundo. Tenía razón: era una sola postura congelada que subía 77 centímetros, sin tomar impulso ni amortiguar la caída. Con la barra apretada rebotaba como una pelota.

![Saltar parado: flexiona, sube con los brazos, cae y se endereza](devlog/28-parado.jpg)
![Saltar corriendo: es una zancada larga, y al caer sigue corriendo](devlog/28-corriendo.jpg)

**Son dos saltos de personas reales,** de la misma base que los pasos (Carnegie Mellon): uno en el lugar y uno a la carrera. El juego elige o mezcla según a qué velocidad se despega. Cada uno tiene tres partes: impulso, vuelo y caída.

**La física marca el tiempo.** El dibujo no corre por su cuenta: en el aire, el cuadro sale de la velocidad vertical. Así los pies llegan al suelo justo cuando el cuerpo toca, aunque se salte desde un escalón.

**Los números:** sube 47 centímetros y está medio segundo en el aire. Parado, flexiona un octavo de segundo antes de despegar; corriendo, casi nada. Cada apretón de la barra es un salto solo. Bajar un cordón ya no cuenta como salto.

**El saco también salta:** el faldón se simuló con el aire que empuja desde arriba al subir y desde abajo al caer.

![En la plaza, posado en dos momentos del salto](devlog/28-plaza.jpg)

**Falta:** en el aire, el ruedo del saco se infla un poco de más atrás.

## 29. El mapa con la M y la brújula

![El mapa a pantalla completa, con San Francisco marcado](devlog/29-mapa.jpg)

Facundo caminó hasta el borde oeste y no encontró Flores. Pidió un mapa "como en el gta" y una brújula arriba, en español.

- **La M abre el mapa** a pantalla completa y el juego espera. Se arrastra, se acerca con la rueda y se ve hacia dónde mira uno. Lo oscuro es adonde todavía no se puede caminar.
- **Un clic marca a dónde ir.** Vale tocar el edificio o su nombre, y ahí mismo cuenta qué es. La marca se ve en la brújula con la distancia, en el minimapa y en el lugar, como una columna de chispas que asoma por encima de los techos. Al llegar se borra sola.
- **La brújula** muestra 80 grados para cada lado. El oeste es O y el sudoeste, SO.

![La brújula, mirando al oeste: la flecha roja dice que San Francisco queda a la izquierda](devlog/29-brujula.jpg)

**Es el mismo mapa que usa el juego.** Se abre `mapa/mapa.svg` tal cual, así que si se acortan las distancias no hay que volver a dibujar nada: la marca de un lugar con nombre va adonde haya quedado ese lugar.

**Lo que salió mal**
- **Mover el mapa era pesado.** Son 770 KB de dibujo. Ahora, mientras se arrastra, se corre una imagen media pantalla más grande, y se dibuja de nuevo recién al frenar.
- **La columna de chispas parecía un garabato.** Las chispas subían en orden y dibujaban un resorte. Se les mezcló el lugar.

## 30. Un camino más corto, y un pueblo al final

"Se me hace muy largo, y de hecho llegué hasta el límite occidental del mapa y no vi la plaza Flores", dijo Facundo. Eran más de siete kilómetros desde las últimas casas: una hora y media a pie. Y al final no había plaza, porque en julio de 1806 no existía.

Se decidió esto: **la ciudad queda de tamaño real y el campo se acorta.** De las últimas cuadras a Miserere hay ahora 1 kilómetro, y de Miserere a Flores, 1,5.

![El mapa nuevo, de la ciudad a Flores](devlog/30-mapa.jpg)

**No se achicó nada.** Una casa sigue midiendo lo que medía. Entre la ciudad y Miserere se sacaron seis cuadras de quintas enteras, y lo de más allá se corrió. De ahí a Flores se juntaron los lugares: la quinta que fue de Liniers, la de Dos Santos Valente, dos pulperías y las lomadas.

**El mapa guarda las dos medidas.** Se sigue escribiendo con las distancias de verdad, y un programa las pasa a las del juego (`mapa/acortar.mjs`). Un cartel puede decir las leguas reales aunque se camine menos.

**Flores tiene pueblo.** Una plaza de tierra pelada con su pozo, una docena de casas y ranchos, y la capilla. La capilla salió dos veces: la primera, de azotea y con espadaña, seguía la fuente menos confiable. La que quedó sigue a las otras tres: un rancho de barro y paja de doce varas, con una sacristía pegada. La campana cuelga de unos palos, y eso es un supuesto.

![La plaza de Flores](devlog/30-flores.jpg)

**Es una licencia, y está anotada como tal:** la capilla se empezó en noviembre de 1806, cuatro meses después de lo que muestra el juego.

## 31. Carteles

![La esquina de San Martín y San Carlos, hoy Defensa y Alsina](devlog/31-esquina.jpg)

Facundo pidió carteles de calles y de lugares, "aunque no hubiera en la época de verdad". ¿Qué habría sido creíble?

**La respuesta estaba a dos años.** En 1808 Liniers les cambió el nombre a las calles, y los nuevos "se escribieron en tablillas de madera". Así que en la ciudad son tablas pintadas de blanco con letra negra. Los azulejos se usaban en España, pero no apareció ninguno en Buenos Aires. Las chapas azules son de 1867.

**Las calles llevan el nombre de 1806.** Defensa es San Martín, por el santo de Tours. Rivadavia es de las Torres, y Alsina, San Carlos. La lista, con las dudas, está en [`referencias/carteles.md`](referencias/carteles.md).

**Más de 400 tablillas, ninguna puesta a mano.** Un programa va a cada cruce del mapa y tira rayos contra las paredes hasta encontrar un pedazo liso, sin rejas, portales ni faroles. Elige dos esquinas enfrentadas, para que desde cualquier calle se vea una.

![El café de Marco](devlog/31-marco.jpg)

**En los edificios** la tabla va al lado de la puerta: Cabildo, Catedral, Consulado, Aduana. El café de Marco, la fonda de los Tres Reyes y la pulpería tienen una muestra colgada de un hierro.

![El poste de San José de Flores, con la carreta llegando por el Camino Real](devlog/31-flores.jpg)

**En el campo** son postes con flechas de madera, escritas a la cal. Se ubican solos al borde del camino más cercano a cada quinta, capilla o pulpería, y esquivan casas, cercos y arroyos. Si el mapa cambia, se corren.

**Lo que salió mal**
- **"Calle de AN CARLOS".** En algunas esquinas hay un pilar que sobresale medio metro y tapaba la primera letra. Ahora el cartel se aleja de lo que lo tape de costado.
- **Un poste adentro de un membrillo.** El de la pulpería de Miserere no se veía. Ahora también esquiva las plantas.
- **Flechas que no se leían de atrás.** El palo pasaba por delante de las letras. Ahora cada flecha son dos tablas, una de cada lado del palo.

**Cuánto pesa:** dos imágenes y tres mallas, sin importar cuántos carteles haya.

## 32. Paredes que vibran y casas con huecos

Los dos errores los encontró Facundo jugando: "hay paredes que vibran" y "hay casas que sus paredes no encajan bien y dejan gaps".

**Las que vibraban.** Cuando dos caras están exactamente en el mismo plano, la placa de video no sabe cuál va adelante y elige distinto en cada cuadro. La tapia del patio pasaba justo por encima de la pared de la casa, y eran casi todas las casas: 58.591 metros cuadrados encimados. Quedan 112, en tiras finas. En las manzanas de la plaza era otra cosa: en cada esquina había dos casas ocupando el mismo lugar. Ahora hay una sola, con ventanas a las dos calles.

![Arriba, antes: en celeste, lo que titila al mover la cámara un centímetro. Abajo, ahora](devlog/32-vibra.jpg)

**Los huecos.** El frente se arma aparte, con 36 centímetros de profundidad para las ventanas, y la pared del costado arrancaba recién después. Pegada a otra casa no se notaba; suelta, se veía el campo a través. Lo tenían las 1.919 casas.

![Una casa suelta, antes y ahora](devlog/32-hueco.jpg)

**Las sombras** también temblaban un poco al caminar: el mapa de sombras se corría de a fracciones de punto. Ahora se corre de a puntos enteros.

**Para que no vuelva a pasar** hay dos pruebas nuevas que revisan todas las casas en segundos, sin abrir el juego: una tira casi dos millones de rayos buscando huecos y la otra busca caras encimadas.

## 33. Miserere y el camino, como los pintaron

"Buscá pinturas de cómo lucía Miserere, cómo lucía el Camino Real, y tratá de hacer que luzca parecido", pidió Facundo. Antes había preguntado si no tenía árboles, piedras y gente vendiendo.

**De Miserere no apareció ninguna pintura de la época.** Lo más parecido es *South Matadero*, de Emeric Essex Vidal (1817), que muestra el matadero del sur: suelo pelado, corrales de palos, jinetes con lazo y carretas cargadas de cueros. Las fuentes escritas y los enlaces están en [`referencias/oeste.md`](referencias/oeste.md).

**Árboles, no; piedras, tampoco; vendedores, sí.** A los costados había cercos de pita y de tuna con frutales atrás. Piedra no hay en toda la zona: se traía de una isla. Pero las *pulperías volantes*, unas carretas que vendían de todo, ya molestaban al Cabildo en 1775.

![Las carretas paradas en Miserere](devlog/33-miserere.jpg)

- **Tropas de carretas** en Miserere, en Lorea y en la plaza de Flores: desuncidas, con la carga en el suelo, el fogón prendido de noche y los bueyes sueltos.
- **Vendedoras** abajo de un toldo, y dos pulperías volantes que despachan por la culata.
- **Cueros estaqueados** al sol y huesos por el suelo, al lado de los corrales.
- **Cercos y frutales** de los dos lados del camino, donde antes había campo abierto.
- **Se les puede hablar.** El carretero viene de Mendoza: "Tres meses. El vino llegó mejor que yo".

![De noche, los carreteros alrededor del fogón](devlog/33-noche.jpg)

![Una pulpería volante al borde del camino](devlog/33-volante.jpg)

**Lo supuesto:** en qué lugar exacto se paraba cada uno. Y falta la comparación fina: las láminas de Vidal no se podían abrir desde donde trabaja Claude, así que se siguió lo que ya se había anotado de ellas.

**Un error en el camino:** los cueros, apoyados en el suelo, de lejos parecían charcos. Ahora están levantados sobre las estacas, con un lado más alto.

## 34. Los árboles con hojas

"Cuando me acerco a los árboles se quedan sin hojas, ¿por qué?", preguntó Facundo, con una captura.

**No las perdían: nunca las tuvieron.** El juego pasa en invierno, y los durazneros, higueras, sauces y ceibos estaban hechos pelados. De lejos cada árbol es una foto chica, y ahí las ramitas finas se empastaban y parecían una copa llena. Al acercarse aparecía el árbol de verdad.

"Quiero que tengan hojas, no me importa que en invierno las pierdan. O algunos sí y otros no". Así que:

- **Hojas nuevas** de duraznero y de sauce, y una ramita rala con pocas hojas amarillas. Hay tres durazneros: tupido, medio y casi pelado.
- **La misma silueta en las tres distancias,** y un tono propio para cada árbol que sale del lugar donde está. Por eso no cambia al acercarse.
- **De lejos la hoja chica se borraba,** porque se promediaba con el aire de alrededor. Ahora se le devuelve el cuerpo.

![Un monte de durazneros, de cerca y de lejos](devlog/34-monte.jpg)

**El suelo dejó de ser todo igual.** Hay manchones de pasto tierno, seco, rojizo y de trébol, tierra clara y tierra oscura, y hojas caídas abajo de los frutales.

![El cerco de una quinta y el pasto](devlog/34-suelo.jpg)

Que en julio tengan tantas hojas es una licencia: Facundo lo prefirió así.

## 35. Miserere y el camino, mirando las láminas

Facundo consiguió las dos láminas de Emeric Essex Vidal que faltaban. Están en `referencias/`.

![South Matadero, Vidal, publicada en 1820](referencias/vidal-1820-matadero-del-sur.jpg)

De la primera salió la escena del corral: un toro con un lazo en las guampas y otro en una pata, un jinete de cada lado, los que carnean, las reses en el suelo, las carretas atrás y los pájaros. También el suelo casi sin pasto, el corral más alto y desparejo, y las vacas manchadas.

![El juego, con el mismo encuadre](devlog/35-matadero.jpg)

![Travelling Waggon in a Pantano, Vidal, 1820](referencias/vidal-1820-carreta-en-un-pantano.jpg)

De la segunda, las carretas: tres yuntas en lugar de una, la picana larga colgada del techo, leña atada arriba, y una carreta rota al borde del camino con su buey. El barro está seco, porque en el juego no hay agua en el piso.

![Una carreta con tres yuntas](devlog/35-yuntas.jpg)

**Lo que no es igual:** en la lámina un jinete revolea el lazo, y en el juego los dos lo tienen tirante, porque el modelo del jinete no levanta el brazo. Y la lámina es del matadero del sur, no de Miserere: que acá se trabajara igual es supuesto.

## 36. Se habla en la pulpería

De noche, los siete de la pulpería de la plaza contestan. Cada uno sigue en lo suyo: el que toca no suelta la guitarra y los de la mesa no sueltan las cartas. Lo único que hacen es levantar la cabeza y mirar al que les habla.

![El de la guitarra](devlog/36-guitarrero.jpg)

**Cada uno tiene su vida.** Baltasar fía y guarda prendas. Pascual es esclavo, sale a jornal y junta para comprar su libertad. Cipriano sabe la copla de Sobremonte y jura que no la escribió. Mucho sale de los estudios que ya estaban en [`referencias/pulperia.md`](referencias/pulperia.md): la guitarra que el pulpero hacía circular al anochecer, la jarra que era ofensa rechazar, las patrullas de noche. De las prendas y los clientes esclavos cuentan [Cabrejas, Mayo y Miranda](https://aportesdelahistoria.com.ar/anatomia-de-la-pulperia-portena-por-laura-cabrejas-carlos-a-mayo-y-julieta-miranda/).

![Pascual, el que está de espaldas a la puerta](devlog/36-naipes.jpg)

**Hay algo para resolver.** Al mazo le falta el siete de oros. Uno pierde por eso, otro gana por eso, y alguien sabe dónde está pero nadie le preguntó.

**A qué juegan, no se dice.** No se encontró una fuente que nombre un juego en una pulpería porteña de esos años, así que el que pierde contesta otra cosa.

**El mercado que se dibujaba desde Miserere.** La vista "Enlazando en Miserere" pesaba 1,9 millones de triángulos, y un tercio no era de ahí: eran la fruta, los toldos y los animales de la plaza, a dos kilómetros. Ahora, desde el campo, del centro se dibujan solo las paredes, los techos y las torres. Quedó en 1,26 millones y se ve igual.

La primera versión también borró a los jinetes y a la carreta. Se notó porque la foto con el arreglo y la foto sin el arreglo se sacaron con el mismo encuadre.

## 37. El camino contesta

Hasta ahora, los que iban por el Camino Real pasaban de largo. Ahora se paran si uno se les pone adelante, y contestan: los que van a pie, los jinetes y los que llevan las carretas. Uno va a cobrar la deuda de un muerto a otro muerto. Otro tiene un buey que se llama Virrey.

![Uno que va por el camino](devlog/37-camino.jpg)

**Cuando paran, paran de verdad.** Antes, si uno se cruzaba, seguían caminando en el lugar. Ahora las patas van con el paso.

**A los jinetes se les habla de costado.** De frente, la cabeza del caballo les tapaba la cara, así que la cámara se corre sola.

**Los perros ladran.** Es el primer sonido del juego. Se dan vuelta hacia uno, ladran de a dos o tres, y al rato se cansan. De noche ladran desde más lejos. Se apaga en Ajustes. Los ladridos son grabaciones libres: se buscaron antes de fabricarlos.

**En la pulpería de campo hay naipes y guitarra.** Son las posturas y la ropa que ya estaban hechas para la pulpería de la plaza. Los mismos tres se mudan a la pulpería que uno tenga cerca, porque de una no se ve la otra.

![La guitarra en la pulpería de campo](devlog/37-guitarra-campo.jpg)

## 38. Plantas en patios, puertas y balcones

![Claveles en un balcón](devlog/38-balcon-claveles.jpg)

Facundo eligió siete entre 18, mirando fotos: parra, naranjo, limonero, clavel, rosa criolla, jazmín del país y madreselva. Todas salen de fuentes (Vidal, Wilde y Concolorcorvo, en [`referencias/naturaleza.md`](referencias/naturaleza.md)).

- **Claveles** en macetas de barro, en balcones y puertas. **Rosales** en medios toneles.
- **Jazmín y madreselva** en las paredes de los patios, y asomados por arriba de las tapias hacia la calle.
- **Parrales** de palo a pique en los patios, con naranjos y limoneros.

![Rosales en una puerta](devlog/38-puerta-rosales.jpg)
![Madreselva sobre una tapia](devlog/38-tapia-madreselva.jpg)
![Un parral](devlog/38-patio-parra.jpg)

**Las hojas están dibujadas con código,** una por una: `plantas/dibuja.mjs` pinta doce ramitas con sus nervaduras y sus flores, y la sombra de cada hoja cae sobre la de abajo. Los sitios de texturas libres no se abren desde la máquina donde trabaja Claude.

**Los frutales pelados del centro** ahora tienen hojas, como los del campo.

**Lo que salió mal**
- **Demasiadas flores.** La primera madreselva parecía una pared de flores. Ahora siete de cada diez ramitas van sin flor.
- **Naranjas de 15 centímetros,** con hojas igual de grandes. Se achicaron en el dibujo.
- **Hojas negras.** Un arreglo para que las dos caras de la hoja recibieran la misma luz hizo lo contrario: three.js ya las daba vuelta solo.

**Es supuesto:** qué casa tiene cada planta y que hubiera macetas en los balcones. Las fuentes las ponen en patios, sobre bancos. Y en julio varias no tendrían flores ni hojas: es una licencia de Facundo.

## 39. Qué hay plantado

De cerca, las quintas eran surcos con la misma planta plana repetida, y los trigales, tierra casi pelada. Ahora se ve qué crece: repollo, lechuga, cebolla y habas en canteros de seis surcos, con uno libre para pasar, y trigo recién nacido en los trigales.

![Repollos en una quinta](devlog/39-repollos-cerca.jpg)

**Las hojas están pintadas punto por punto,** con sus nervios, lo abollado entre nervio y nervio y el borde ondulado. Se buscó un modelo libre antes de hacerlas, pero los sitios que los tienen no se abren desde la nube.

![Habas, con la cebolla al lado](devlog/39-habas.jpg)

**Cada planta tiene tres versiones.** A los pies va entera, a unos pasos una más simple, y más lejos una foto de un metro veinte de hilera. Así una quinta entera cuesta poco.

![Cebollas](devlog/39-cebollas.jpg)

**El trigo tiene fuente, las verduras no.** Se sembraba en mayo y junio, así que en julio recién asomaba. De las verduras no apareció nada escrito para esa fecha: se eligieron por la estación, y así está anotado en [`referencias/oeste.md`](referencias/oeste.md).

![Trigo recién nacido](devlog/39-trigo.jpg)

**El caminito que no existía.** Entre los surcos aparecía una raya de tierra anaranjada, siempre a 30 metros de alguna calle. A esa distancia el cálculo del camino más cercano podía saltar de un lado al otro, y en el salto el piso dibujaba un camino finito. Ya no.

![Lechugas a la tarde](devlog/39-lechugas-tarde.jpg)

## 40. El panel, las sombras y las orillas

"La sombra va trabada, ¿por qué? Y los arroyos tienen sus costados como triángulos feos", dijo Facundo, con una captura. Pidió además poder tocar todos los parámetros y ver cuánto cuesta cada uno.

**El panel.** En Ajustes, "Todos los parámetros" tiene 31 controles. Al mover uno, al lado aparece cuánto suma o resta en la placa. Se arman dos configuraciones, A y B, y con la X se salta de una a otra. "Copiar" da un texto corto, como `alta sombraHz:30`, que también se puede poner en la dirección.

![El panel, en el mercado](devlog/40-panel.jpg)

**La sombra iba a los saltos porque se dibujaba 15 veces por segundo,** y el cuerpo se mueve 60. Dibujarla en todos los cuadros costaba el doble. La idea de Facundo fue la que sirvió: un mapa para lo quieto y otro para lo que se mueve. Lo quieto se guarda, y en cada cuadro se restaura solo el pedazo donde hay gente. En el mercado, por cuadro, la placa tarda:

| | Placa |
|---|---|
| Antes, 15 por segundo | 1,24 ms |
| En todos los cuadros, sin guardar | 2,35 ms |
| En todos los cuadros, guardando lo quieto | 1,48 ms |

Ahorra 0,87 ms. El plan pedía 1 ms: no llega, pero al procesador también le ahorra otro, así que quedó.

**Los triángulos eran el propio terreno.** Tenía un punto cada 2 metros, y una zanja mide 5 de ancho. Ahora cerca del agua hay uno cada 50 cm, y la luz se suaviza entre punto y punto.

**Después, la forma.** En las [fotos](referencias/zanjones.md) las dos orillas nunca son iguales. Del lado de afuera de la curva el agua come y queda un corte. Del de adentro deja barro y queda una bajada suave. Ahora los nueve arroyos son así, con tierra negra arriba, tosca en capas, barro al pie, pasto que cae del borde y juncos solo en manchones.

![A la izquierda, un arroyo real (U.S. Fish and Wildlife Service, dominio público). A la derecha, el zanjón del medio](devlog/40-corte-y-foto.jpg)

![El mismo lugar del campo, antes y ahora](devlog/40-antes-y-ahora.jpg)

**Lo que apareció en el camino:**

- **Un tirón de un décimo de segundo al correr por el campo.** Se volvía a calcular lo que ya se había calculado. En el vado, los cuadros de más de 40 ms pasaron de 7 a 0.
- **Donde se juntan dos arroyos había un escalón** de más de un metro. Ahora vale el que baja más.
- **El pasto y la tierra seca brillaban blancos** con el sol de frente, como si estuvieran mojados.
- **Los pies.** El suelo que se pisa no es el mismo que se dibuja. En los puntos peores, uno de cada veinte, se apartaban 44 cm. Ahora son 7. Justo en el borde de un corte puede ser más.

**Las calidades se eligieron midiendo** cada control por separado, en una GTX 1650. Media era igual a Alta en una pantalla común: ahora es un nivel propio. Cuadros por segundo a 1920 × 950:

| | Mercado | Bajo el arco | Vado | Domingo | Puente |
|---|---|---|---|---|---|
| Liviana | 60 | 59 | 60 | 60 | 60 |
| Media | 48 | 46 | 60 | 60 | 60 |
| Alta | 40 | 43 | 60 | 60 | 60 |
| Máxima | 33 | 27 | 60 | 60 | 58 |

San Francisco, Camino Real y la pulpería de campo dan entre 58 y 60 en Alta. Adentro de la pulpería de la plaza, de noche, Alta da entre 49 y 60 según para dónde se mire, y Media entre 56 y 60.

**Lo que no quedó bien:** en el mercado y bajo el arco, Media y Alta no llegan a 60. Lo caro son los materiales finos y la gente de cerca, y eso no se arregla con el panel. Y la primera vez que aparece algo nuevo en el campo todavía puede haber un tirón de un décimo de segundo.

## 41. Dibujar solo lo que se ve

"Hacé un plan para optimizar el juego, sin perder calidad. Y al mismo tiempo, cómo podemos hacer que luzca todo más realista", pidió Facundo. La meta: Alta a 60 cuadros en todos lados, en una GTX 1650 y con 400 personas. [El plan está acá](planes/optimizar-y-realismo.md). Primero se ahorra, y cada mejora entra solo si cabe en lo ahorrado.

**Antes de tocar nada, medir.** Con el perfil de los tres hilos, los registros de V8 y un cronómetro por cada dibujo de la placa salió que casi la mitad del trabajo del mercado era para cosas que no se veían:

- Gente, objetos y plantas que estaban fuera de cuadro.
- Personas de 20 píxeles de alto con 1.500 triángulos cada una.
- La postura de cada persona, calculada dos veces.

**Qué cambió.** Cada conjunto repetido manda a la placa solo lo que entra en la vista. Desde 45 metros, una persona es una "mota" de 350 triángulos. Y las sombras no se recortan igual: alguien que está atrás tuyo puede dar una sombra que sí ves.

| | Placa | Hilo de dibujo | Cuadros |
|---|---|---|---|
| Mercado | 26,6 → 16,6 ms | 13,3 → 9,8 ms | 39 → 60 |
| Arco | 22,5 → 14,9 ms | 12,1 → 8,9 ms | 46 → 60 |
| Vado | 15,9 → 13,7 ms | 7,5 → 5,9 ms | 60 → 60 |

**La foto sale igual.** En el mismo instante, con recorte y sin recorte, cambia el 0,001 % de los puntos. [Una prueba nueva](../pruebas/recorte.mjs) lo repite girando en 12 direcciones. Encontró un error que en las fotos no se veía: con el sol bajo una sombra mide 25 metros, y se estaba probando hasta 14.

## 42. El suelo

El suelo era lo que más le molestaba. Tenía razón, y el motivo era una cuenta: la foto de tierra mide 1,30 m de lado y se estiraba a 2,60 y a 7. Los terrones salían del tamaño de un pan. Además tenía marcas de suela de goma y de rueda de camión.

![El suelo de la plaza, antes y ahora](devlog/42-suelo.jpg)

- **Tierra pisada nueva,** en su tamaño de verdad, sin las suelas.
- **Huellas de la época,** dibujadas para el juego: pies descalzos, pezuñas y cascos.
- **Surcos largos de carreta,** como en las láminas de Vidal. Salen de por dónde pasan de verdad las carretas y la gente, y de ahí mismo sale dónde aguanta el pasto.
- **Ninguna piedra.** Vidal cuenta que no había una sola en leguas a la redonda. Se fueron 5.200 piedritas y quedaron cascotes de ladrillo al pie de las paredes.

Y es más barato que el anterior: el vado pasó de 13,7 a 11,7 ms.

## 43. La ropa, las caras y una muralla al revés

**La ropa parecía piel de jirafa.** A la gente se le aplicaba la misma mugre que a las paredes. Ahora la tela tiene su cuenta: polvo que sube desde el ruedo y hombros gastados por el sol. Los rebozos eran todos negros, y Vidal los describe de colores claros: ahora hay siete.

![Antes y ahora, a un metro](devlog/43-caras.jpg)

**Las cejas parecían pintadas con marcador.** Cada pelito es medio transparente, y se dibujaba macizo o nada. La mujer, además, tenía unas trencitas que de lejos eran un gorro tejido: ahora lleva el pelo hacia atrás y un rodete.

**La muralla del Fuerte se veía negra** porque la mitad de sus caras miraba para adentro. Se corrigió en el modelo, con una prueba simple: si de un lado se ve cielo y del otro no, ese es el lado de afuera.

![La muralla, antes y ahora](devlog/43-fuerte.jpg)

**El buey era un bisonte.** El modelo libre es un toro cebado, con joroba y un collar tallado. El ganado criollo era flaco, de lomo recto y cuernos largos. Se corrió la malla sin tocar los huesos, así sirven las mismas animaciones.

![El buey, antes y ahora](devlog/43-buey.jpg)

Le quedó algo mal: cuando baja la cabeza a pastar, se le abre el cuello.

## 44. El mercado que pintó Vidal

Emeric Essex Vidal era marino inglés. Estuvo en Buenos Aires entre 1816 y 1818 y pintó el mercado, y además escribió qué se vendía y quién lo vendía. Al comparar su lámina con el juego faltaba lo principal.

![La lámina de Vidal (1820) y el juego](devlog/44-vidal.jpg)

- **No había puestos: se vendía en el suelo.** Ahora hay 46 vendedoras sentadas en dos filas enfrentadas, con la mercadería sobre un cuero: naranjas, zapallos, repollos, huevos y perdices.
- **La carne va aparte,** en un corral con pared y portón, con las medias reses colgadas. El pescado se vende arriba de los carros.
- **Los toldos son de baratijas y géneros,** no de fruta.
- **Es un mercado de madrugada.** Alexander Gillespie, prisionero inglés de 1806, cuenta que a las nueve ya terminaba. A la mañana queda el 76 % y a la tarde, casi nadie.

**El Fuerte medio caído.** Gillespie también cuenta que la muralla era baja y estaba en parte demolida, con basura en el foso. El parapeto que da a la plaza ahora está gastado y tiene derrumbes.

**El reloj del Cabildo da la hora del juego.**

**Las cúpulas, encaladas.** Eran celestes, de azulejos. Pero los azulejos franceses llegaron hacia 1860, y del siglo XVIII solo se conocen restos en el Pilar. Que en 1806 estuvieran blancas es una deducción: no apareció quien lo diga.

## 45. La mitad de los dibujos

Quedaban tres molestias: correr por las quintas bajaba de 60, la primera vez que aparecía algo se trababa, y las cosas cambiaban de golpe al acercarse. [El plan está acá](planes/velocidad-y-noche.md).

**Las hojas se pintaban muchas veces.** En una planta tupida cada punto de la pantalla tiene varias hojas, una detrás de otra, y a todas se les calculaba la luz. Ahora una primera pasada, barata, solo anota cuál está adelante, y la luz se calcula una vez. En el peor punto de la quinta, la placa pasó de 24,4 a 11,6 ms.

**Las trabas eran programas que se estrenaban.** Chrome terminaba de preparar cada material la primera vez que se dibujaba, y tardaba hasta un cuarto de segundo. Ahora se estrena todo durante la carga. Corriendo de la plaza al campo, después del primer segundo no queda ningún cuadro de más de 40 ms.

**Menos dibujos.** Cada pared, cada casa y cada planta lejana era un pedido aparte a la placa. Ahora lo que no se mueve y usa el mismo material va junto, y en un solo pedido se le dice qué pedazos se ven.

| | Dibujos | Hilo de dibujo |
|---|---|---|
| Mercado | 820 → 402 | 10,0 → 7,8 ms |
| Puente | 1.120 → 453 | 10,1 → 6,2 ms |
| Arco | 736 → 308 | 8,8 → 6,3 ms |
| Una calle | 915 → 271 | 8,0 → 4,7 ms |

La placa quedó igual: entre 8,3 y 12,3 ms, sobre los 16,7 que da un cuadro. De noche, el peor lugar da 12,8.

**Las ventanas no estaban.** A más de 75 metros, una ventana de la plaza pasaba a ser una tabla marrón. En las casas ni eso: quedaba el agujero negro. Ahora la versión de lejos sale sola de la de cerca, con el marco, los postigos y la reja.

![Una calle desde arriba, antes y ahora](devlog/45-ventanas.jpg)

**Lo que apareció en el camino:**

- **La pulpería se quedó sin gente.** Uno de los cambios de velocidad hacía que se leyera mal a qué hueso va cada punto, y los parroquianos no cargaban. No llegó a publicarse. Lo encontró una prueba que comparaba fotos de otra cosa.
- **Los techos tenían triángulos de dos colores** vistos desde muy alto. Son dos superficies a 4 cm una de otra, y a 400 metros la placa no las distinguía.

**Lo que no quedó bien:** al cargar, la pantalla se queda quieta unos diez segundos mientras se prepara todo.

## 46. La sombra de los rincones

Donde una pared toca el piso, atrás de una reja o debajo de una cornisa, entra menos luz. Eso estaba calculado de antes para los edificios, pero no para la gente, los muebles ni las rejas. Había una versión en vivo, tan cara que solo la usaba la calidad Máxima: dibujaba toda la escena dos veces.

**Ahora sale de lo que ya se dibujó.** La placa guarda a qué distancia está cada punto de la pantalla, y con eso alcanza para saber cuáles están metidos en un rincón. Cuesta entre 0,5 y 1 ms en la ciudad, y hasta 2 en el campo.

![Sin la sombra y con ella](devlog/46-contacto.jpg)

**Salió gratis.** Al hacerla hubo que rehacer los últimos pasos de cada cuadro, y dos que iban separados quedaron en uno. Lo que se ahorró ahí paga la sombra. En Máxima, el mercado bajó de 15,5 a 11,9 ms.

**Dos ideas que no fueron.** Un cuerpo más simple para la gente que está a media distancia, y cortar las piedras de la playa en pedazos. Las dos parecían ahorrar de 1 a 3 ms. Medidas de verdad, 0,1 y nada.

## 47. La gente hace sombra a la luz de los faroles

De noche, las paredes ya tapaban la luz de los faroles, pero la gente no: la atravesaba. Ahora cada uno arrastra su sombra, también los bueyes, los barriles y las carretas. El que lleva un farol en la mano tapa la luz con su propio cuerpo.

![Sin sombras y con ellas; abajo, el halo verdoso de antes y el de ahora](devlog/47-noche.jpg)

**Cómo.** Desde cada farol se mira para los seis lados y se anota qué hay más cerca. Son cuatro faroles a la vez, los más cercanos que tengan a alguien al lado. El primero se rehace en cada cuadro y los otros tres se turnan. La luz de los faroles ya venía sumada en el piso, calculada en Blender, así que en la sombra se le resta exactamente lo que ese farol había puesto. En las vistas de siempre cuesta entre 0 y 0,3 ms. Al lado de las carretas, el peor lugar, 0,9: la placa llega a 14,6.

**Los halos eran verdosos.** Al restar, la sombra salía verde, y ahí se vio por qué: cerca de cada farol, la luz guardada tenía topeado el rojo y el verde no. Como una llama tiene siempre la misma proporción de los dos, el rojo que falta se puede reponer.

**Había faroles sin nadie.** Cuando alguien con farol salía de la vista, su luz quedaba prendida en el último lugar donde se lo había visto. Se encontró comparando la misma foto dibujada de dos maneras, y nunca se había hecho de noche.

**Lo que falta:** la luz de un farol de mano todavía atraviesa las paredes. Los de la calle, no.

## 48. Cargar sin congelarse

Al abrir el juego por primera vez, la plaza aparecía a los dos segundos y medio y después la imagen se quedaba quieta: 27 segundos en total, y seis seguidos en el peor momento.

**Por qué.** Cada material es un programa que corre en la placa, y Chrome lo prepara en otro hilo. Eso no molesta. Lo que molesta es usarlo antes de que esté: ahí el dibujo se frena hasta que termina. Son unos ciento treinta.

**Ahora nada se dibuja hasta estar listo.** Antes de cada dibujo se pregunta si su programa ya está. Si no está, se saltea en ese cuadro y se pide por atrás; aparece un instante después. Se preparan doce a la vez, y lo que se está mirando va primero.

**Lo otro eran tareas largas del propio hilo:** el piso del campo, los carteles, ubicar a la gente. Ahora se hacen de a pedacitos, y entre uno y otro se dibuja.

| Primera visita | Antes | Ahora |
|---|---|---|
| Tiempo con la imagen trabada | 27,3 s | 5,9 s |
| La pausa más larga | 6,1 s | 0,8 s |
| Aparece la gente | 25 s | 18 s |
| Termina de cargar | 32 s | 28 s |

La plaza aparece un segundo y medio más tarde que antes, pero ya se puede caminar. La gente llega toda junta y vestida, en vez de aparecer por partes. En la segunda visita Chrome ya tiene los programas guardados, y ninguna pausa pasa de dos décimas.

**La luz de los faroles de mano ya no atraviesa las paredes.** Desde cada farol se tiran 128 rayos sobre un plano de la ciudad y se anota a qué distancia está la primera pared. La placa lo compara con cada punto que ilumina.

![La misma luz al lado de una tapia, antes y ahora](devlog/48-tapia.jpg)

**Lo que casi se escapa.** La primera versión hacía todo un 20 % más lento, y no se notaba porque seguía en 60 cuadros. Para preparar un material se creaba un objeto que heredaba de la malla (`Object.create`), y a Chrome le alcanza con eso para guardar cada malla de una forma distinta. Desde ahí, todo lo que recorre mallas anda peor. Apareció al medir la versión nueva y la vieja una detrás de otra.

## 49. Cada cosa en su lugar

En la raíz del repo había 47 archivos sueltos y 24 carpetas. Quedaron la página, el README, el `package.json` y seis carpetas: `src/` (el programa), `mundo/` (lo que hay en el juego, un tema por carpeta), `recursos/`, `blender/`, `pruebas/` y `docs/`.

La mudanza la hizo un script: toma cada ruta, mira a qué archivo apuntaba y la escribe de nuevo desde el lugar nuevo. Para comprobarla se hizo el mismo recorrido con las dos versiones, de la plaza al campo, y se comparó qué archivos pedía cada una: los mismos 107, byte por byte.

## 50. Primero carga, después empieza

El capítulo 48 hizo que se pudiera caminar a los cinco segundos, mientras el resto iba llegando. Pero esos primeros veinte segundos eran feos: la gente aparecía de golpe y la imagen daba saltos. Ahora hay una pantalla de carga que tapa todo y cuenta qué está haciendo.

![La pantalla de carga](devlog/50-carga.jpg)

**Qué se espera:** los archivos, la plaza, el campo, las plantas, la gente, los carteles, los que toman en la pulpería aunque sea de día, y los programas y las fotos de cada material adentro de la placa.

**Con todo cargado, todavía no andaba parejo.** Los primeros tres segundos salían a 34, 41 y 53 cuadros. No faltaba nada: la placa venía de estar quieta, con el reloj bajo, y el navegador todavía no había optimizado el código que dibuja. Por eso el último paso es un ensayo. Con la pantalla puesta se dibuja el juego de verdad, dando una vuelta entera, hasta que sale a 60. En una máquina más lenta se corta cuando deja de mejorar.

| | Antes | Ahora |
|---|---|---|
| Primera visita: se empieza a jugar | 5 s, y todo está a los 28 | 24 s, con todo |
| Segunda visita: se empieza a jugar | 3,5 s, y todo está a los 16 | 14 s, con todo |
| Cuadros de más de 40 ms en los primeros cinco segundos | 14 y 12 | 1 y 0 |
| El peor de esos cuadros | 744 y 712 ms | 58 y 28 ms |

Son tiempos con los archivos en esta computadora: por internet se suma bajar 77 MB.

**Dónde se iba el tiempo.** El hilo de dibujo trabajaba al cien por ciento y la placa esperaba. Los programas de la ropa, que son la mitad, se pedían al final; ahora se piden apenas llegan los cuerpos, y la placa los arma mientras el hilo hace lo demás. Los materiales de la calidad baja ya no se preparan si no se usan.

**Si algo falla, se dice qué.** Si es la pulpería, el juego empieza sin ella y lo avisa. Si es la plaza, se queda en la pantalla con el nombre del archivo que no bajó.

## 51. La madera va con la carreta

Lo vio Facundo: la carreta andaba y la madera se quedaba quieta en el lugar, como si la carreta fuera un agujero por el que se mira un tablón. Las ruedas giraban y sus tablas seguían verticales.

![La rueda girada, antes y ahora](devlog/51-carreta.jpg)

**Por qué pasaba.** Los modelos no traen dicho qué pedazo de foto va en cada punto. Eso se calcula en la placa según el lugar del mundo, que para las paredes es cómodo: dos pedazos vecinos continúan el mismo dibujo. En algo que se mueve, cada punto pasa por lugares distintos y va cambiando de foto.

**Qué se hizo.** En lo que se mueve, el dibujo se mide desde el propio objeto y gira con él. La luz y la bruma siguen saliendo del lugar del mundo. Tenían lo mismo las ruedas, los yugos, la leña y los cueros que van arriba, los barcos y los faroles de mano.

`pruebas/quietos.mjs` ahora avisa si algo que se mueve quedó con la textura fija.

## 52. El editor de personajes

En [el editor](../mundo/vida/personajes.html) se mira a cada persona de cerca: cómo camina, qué gestos hace, cómo mueve la boca y cómo se le mueve la ropa. Se le cambian la cabeza, el sombrero, el pelo, los rasgos y las telas, y se mide cuánto cuesta. Es un banco de pruebas: el juego todavía no usa nada de esto.

**Una sola cabeza para todos.** Toda la gente salió de la misma malla, y su piel conserva el orden original. Así, el mismo punto es la punta de la nariz en los ocho. Los gestos, los peinados y los rasgos se guardan una vez y le quedan a cualquiera.

**La tela.** Las polleras, los rebozos y los ponchos se mueven con el cuerpo y el viento. Se calcula una red gruesa y la placa cuelga de ella la tela fina: 0,8 ms de procesador por mujer y 0,7 por poncho.

**La piel parecía de plástico.** Brillaba pareja, como si estuviera barnizada. Ahora el brillo es más ancho y más débil, y cambia según la zona de la cara.

**La piel que asomaba por las camisas.** Los modelos traían las camisas rotas debajo del saco: como no se veían, nadie las había mirado. Se rehicieron con una regla simple: donde hay tela, va siempre por afuera del cuerpo.

**El rebozo no se agarraba de nada.** Lo vio Facundo: colgaba de los hombros sin nudo ni alfiler. Se simuló de nuevo desde el paño estirado, llevando las dos puntas por encima de los hombros hasta atarlas sobre el esternón.

![El rebozo, antes y ahora](devlog/52-rebozo.jpg)

**Lo que no se entendía.** El tejido del rebozo nuevo salía ondulado, como visto a través del agua. Cada punto reparte su peso entre cuatro huesos, en partes de 255. Al redondear, algunos sumaban 254 o 256, y con eso alcanza para correrlos unos milímetros. Ahora siempre suman 255.

## 53. Todos los animales y todas las plantas, a la vista

Facundo pidió verlos todos juntos antes de que algo entre al juego. Ya están, en dos páginas: [los animales](../prototipos/index.html) y [las plantas](../prototipos/plantas.html). Al lado de cada uno se ve el que tiene hoy el juego. **El juego todavía no usa nada de esto.**

![Los animales, con los de hoy al lado](devlog/53-animales.jpg)

**Los animales son 26,** contando las variantes. Caminan, comen, descansan, y cinco vuelan. De cada uno se dice qué se sabe de él en Buenos Aires: si está contado por alguien de la época, o si es una suposición. Las citas están en [animales.md](referencias/animales.md).

**La gaviota se repintó con un libro.** La biblioteca trae una europea, con la cabeza oscura. Vidal cuenta la que limpiaba los mataderos: pico y patas amarillos, lomo azulado y el resto blanco. Se le cambiaron los colores y el tamaño para que sea esa.

**Las aves no tenían alas.** Paradas, les faltaba el costado del cuerpo. Las alas estaban, pero cada pluma es una lámina que se dibujaba de un solo lado, y plegada mostraba el otro. Ahora se dibujan los dos.

**Parecían de plástico.** La malla es lisa y los colores, parejos. Se dibujaron dos superficies más, una de plumas y otra de lana, que se suman a la del pelo. La primera lana parecía manchas de aceite, y se rehízo con mechones enrulados.

**La parra sobre el parral.** La biblioteca las hace crecer contra una pared. También acepta que uno le diga por dónde va cada rama, así que se le dieron los cuatro postes y los travesaños.

![Las plantas, con las de hoy al lado](devlog/53-plantas.jpg)

**No todo lo nuevo es mejor.** La parra, la rosa, la pita y el cardo ganan. En los frutales, la madreselva y la huerta conviene lo que ya había: la higuera nueva es una planta joven, y el repollo de hoy se ve igual con diez veces menos triángulos.

## 54. Saltar de un lugar a otro sin que se trabe

Con los botones de vistas se pasa de la plaza al campo en un instante, y la pantalla se quedaba quieta. Se midió con una prueba nueva, [viaje.mjs](../pruebas/viaje.mjs), que aprieta los botones y anota el cuadro más largo:

| Salto, en el juego | Quieta |
|---|---|
| A la plaza | 0,28 a 0,36 s |
| A Corrales de Miserere | 0,85 a 0,94 s |
| Al vado del zanjón | 0,45 a 0,68 s |

**Quién la frena.** Al llegar se calcula todo en un solo cuadro: el piso hasta el horizonte, las plantas, el pasto y los cultivos. El piso es más de la mitad. Caminando pasa lo mismo, pero de a poquito, y no se nota.

**La idea: primero lo de cerca.** Lo que uno tiene al lado se hace en el momento, y lo demás se reparte en los cuadros siguientes. Está en `primeroCerca()`, en [detalle.js](../src/dibujo/detalle.js). Caminando se usan 1,5 ms por cuadro para estas cosas; después de un salto, 6, hasta que termina.

**Se probó primero en el pasto nuevo,** que todavía está en [su prototipo](../prototipos/pasto.html). Al llegar calcula 16 metros alrededor y sigue de adentro hacia afuera. Nunca se dibuja pasto donde todavía no se sabe a qué altura está el piso. Su parte del cuadro bajó de unos 150 ms a unos 10, y en un segundo está completo. La imagen final es igual a la de antes, punto por punto.

![El pasto a la décima de segundo de llegar, a las tres décimas, y completo](devlog/54-salto.jpg)

**La página del prototipo esperaba a la placa de video.** La primera vez que se veía algo nuevo, había que armarle el programa y todo esperaba. El juego ya lo resolvía con [estreno.js](../src/dibujo/estreno.js), y ahora la página también: el primer salto a la quinta bajó de 2,5 s a 0,35, y la carga, de 11,3 a 7,4.

**En el juego se dio vuelta el orden: primero se arma el lugar y después se salta.** Hacer en el momento "lo de cerca" no alcanzaba: solo el piso de alrededor eran más de 100 ms. Ahora, al apretar el botón, el juego sigue mostrando el lugar donde uno está mientras arma el otro de a poquito, 9 ms por cuadro. Cuando lo de cerca está listo, salta. Son una o dos décimas de segundo, y todo se sigue moviendo.

| Salto, la segunda vez | Quieta, antes | Quieta, ahora | Llega a los | Completo a los |
|---|---|---|---|---|
| Corrales de Miserere | 683 ms | 31 ms | 0,18 s | 0,84 s |
| Vado del zanjón | 499 ms | 33 ms | 0,21 s | 0,65 s |
| Pulpería de campo | 474 ms | 31 ms | 0,11 s | 0,50 s |
| Desde la playa | 382 ms | 26 ms | 0,13 s | 0,47 s |
| Santo Domingo | 272 ms | 31 ms | 0,09 s | 0,30 s |

La primera vez que se va a cada lugar, el peor cuadro queda entre 26 y 50 ms. Al llegar ya están el piso, las plantas y los cultivos hasta los 60 metros, planta por planta como antes. Falta el pasto de más allá de unos 16 metros, que crece en el medio segundo que sigue. En ese rato el piso lejano también se ve más grueso. La imagen final es la misma de antes.

![Tres saltos: el cuadro en que se llega, cuatro décimas después y completo. Solo crece el pasto](devlog/54-juego.jpg)

Lo que se aprendió:

- **Un tercio de armar el piso era preguntar por las lagunas.** Cada punto del piso se comparaba con las nueve lagunas del campo, cinco veces. Ahora cada zona de 128 metros sabe cuáles tiene cerca, y casi siempre no hay ninguna. También se recuerda la última zona preguntada. Las cuentas del piso tardan entre la mitad y un tercio, y dan exactamente lo mismo en 380.000 puntos.
- **Las listas ya se armaban en una copia que no se ve,** para caminar sin tirones. Alcanzó con frenar justo antes de cambiar una copia por la otra: `yield LISTA`, en [detalle.js](../src/dibujo/detalle.js).
- **La primera visita trababa por otra cosa:** programas de la placa que nadie había usado todavía. Los muebles de la pulpería de campo se bajaban recién al llegar: cuatro cuadros de hasta 93 ms. Ahora se bajan con la pantalla de carga.
- **Que el programa esté listo no alcanza.** La placa lo termina de armar la primera vez que *dibuja* con él, y eso depende también de la forma de la malla. En la playa, un solo animal visto de lejos dejaba la pantalla quieta 130 ms, y la sombra de unas mantas, otros 150. Ahora `dibujaTodo()`, en [visor.js](../src/dibujo/visor.js), dibuja todo una vez con la pantalla de carga puesta, se vea o no. La primera visita al sitio tarda 2,6 segundos más en cargar (de 29 a 32); las siguientes, lo mismo que antes (15).

## 55. La ropa con física, y el editor armado como el juego

Facundo quiere la ropa con física en el juego, y ahí hay lugar para poco: con 20 personas de cerca, la tela sola se llevaba 15 de los 16,7 ms de cada cuadro. Este capítulo es cómo se la prepara para que entre. Todavía no entró: primero él la mira en el editor.

**¿Por qué no la hace Rapier?** La versión 0.21 trae tela, y Facundo preguntó con razón. Se probó la misma pollera, con las mismas piernas caminando, en tres motores:

| | Por cuadro | Cuánto se estira |
|---|---|---|
| La nuestra, en JavaScript | 0,25 ms | 8 a 11 % |
| Rapier 0.21, la más barata de 72 combinaciones que anduvo bien | 10,5 ms | |
| [rapier-cloth](https://github.com/botrail/rapier-cloth), compilado para Windows | 5,4 ms | 18 % |

Rapier resuelve cualquier tela contra cualquier cosa. La nuestra sabe que es una pollera: que las dos primeras filas van cosidas a la cadera, que lo que hay adentro son dos piernas, y cuánto aire tiene abajo cada nudo. Por eso cuesta tanto menos. Y después bajó a 0,09 ms, en C: está al final del capítulo.

**El editor, en tres hilos.** Corría entero en la página. Ahora es como el juego:

| Hilo | Qué hace |
|---|---|
| La página ([editor.js](../mundo/vida/editor/editor.js)) | El panel, las teclas y las recetas. Ya no carga three.js |
| El dibujo ([dibujo.js](../mundo/vida/editor/dibujo.js)) | three.js: las personas, las caras y colgar la tela fina de la red |
| La física ([fisica.js](../mundo/vida/editor/fisica.js)) | Rapier para el que camina, y la tela, a 60 pasos por segundo |

**La física tiene que saber dónde está cada pierna.** Los huesos los mueve three.js en el hilo de dibujo, y pedírselos llegaría tarde. Entonces cada animación se graba una vez en una tabla, y con ella la física llega sola a la misma postura: en las cinco personas con tela, la diferencia más grande fue de 0,9 mm. Al dibujo tampoco se le manda dónde está la tela, sino cuánto se apartó de donde la llevarían los huesos. Se lo suma a los huesos que está dibujando, y así la ropa nunca queda atrás del cuerpo. Es [ropaviva.js](../mundo/vida/ropaviva.js), y no sabe nada del editor: es lo que usaría el juego.

**La tela es caótica.** Las fotos de antes y de ahora no daban iguales, y parecía un error. La cuenta es exactamente la misma: con los mismos huesos, 0 mm de diferencia. Pero si a la tela se la corre una millonésima de metro, en medio segundo un rebozo está 5 a 11 centímetros en otro lado: cayó con otros pliegues, igual de buenos. Desde ahora la ropa no se compara por foto, sino por cuánto se estira, cuánto se mete en las piernas y si tiembla al frenar. Lo mide [ropa.mjs](../pruebas/ropa.mjs).

**De paso.** Al pasear, si dos se cruzan se esquivan: antes se atravesaban. Y al hablar, la cabeza acompaña los acentos con un cabeceo chiquito. Tenía que hacerlo desde el principio, pero esa línea había quedado adentro de un comentario.

**Cuánto rinde.** Con 16 personas de rebozo y pollera caminando, el editor pasó de 27 a 48 cuadros por segundo.

**Después, la cuenta en C.** Facundo eligió hacerla propia y no con Rapier: en C, con SIMD (el procesador hace cuatro cuentas a la vez) y sobre memoria compartida. Es [tela_nucleo.c](../mundo/vida/tela_nucleo.c). La versión en JavaScript se borró.

| Lo que se calcula por cuadro, en una tela | En JavaScript | En C |
|---|---|---|
| Pollera | 0,26 ms | 0,09 ms |
| Rebozo | 0,40 ms | 0,11 ms |
| Poncho | 0,64 ms | 0,18 ms |

En el editor, una mujer con pollera y rebozo pasó de 0,80 a 0,19 ms, y un hombre de poncho, de 0,72 a 0,16. Con 16 personas, mover toda la tela bajó de 12,7 a 3,6 ms por paso, y colgarla, en el hilo de dibujo, de 1,05 a 0,33. Va a 55 cuadros por segundo: lo que lo frena ya no es la tela, sino las 16 caras y mandar todo a la placa.

Lo que se aprendió:

- **Calcular 30 veces por segundo en lugar de 60 casi no ahorra:** un 6 %. Lo que cuesta es la cantidad de pasitos, y son los mismos. Los pasitos del doble de largo sí cuestan la mitad, pero la tela se estira más: en los peores momentos, 34 % en lugar de 16. Quedó a 30 con pasitos cortos, y se mueve igual de suave que a 60. Los largos sirven para la gente de lejos. El que quiera comparar tiene los dos en la solapa Ropa.
- **El orden de los hilos importa.** De a cuatro, los hilos se corrigen en otro orden, y la pollera se estiraba más que antes: 13 % en lugar de 8. Repasar al final los que van a lo largo y a lo ancho lo arregló, y cuesta un 10 %. Hoy la pollera se estira igual que antes en lo común, y menos en lo peor; el poncho, igual.
- **Nada se copia.** La física calcula en la memoria compartida, el dibujo lee ahí mismo, y la placa recibe la tabla desde esa misma memoria: WebGL la acepta, probado en Chrome.
- **Los rebozos y los ponchos se cruzan solos.** Se empezó a contar ahora: en la forma quieta que viene de Blender, nunca; caminando, la tela se atraviesa a sí misma en 40 a 120 lugares de la red. De ahí salen unas manchas oscuras chiquitas en los pliegues. Ya pasaba antes, y no empeoró.

## 56. Los animales y las plantas, en el juego

Facundo miró las dos páginas y eligió. Este capítulo es cómo pasó lo elegido al juego. La lista completa está en [HANDOFF-PROTOTIPOS.md](HANDOFF-PROTOTIPOS.md).

![Caballos sueltos y una yunta: antes a la izquierda, ahora a la derecha. Abajo, la plaza de ahora, con un jinete y las palomas](devlog/56-animales.jpg)

**Los animales ya no tienen esqueleto.** Antes, a cada uno el procesador le movía los huesos en cada cuadro. Ahora las posturas están guardadas en una imagen, y la placa de video la lee. De cada animal se le dicen dos cosas: qué está haciendo y por dónde va. Así hay un dibujo por tipo de animal, aunque sean cien.

**Las patas van con el paso.** La velocidad de las patas sale de cuánto se movió el animal de verdad, y entonces no patina. Para que la vaca y la oveja no bajen la cabeza de golpe, hay un movimiento puente entre estar quietas y comer.

**Se mueven solos.** Las gallinas, los patos y los pavos dan unos pasos, picotean y vuelven a caminar. Si uno se les viene encima, se corren. Las palomas y las gaviotas se van volando y bajan en otro lado.

**Quién está dónde sale de los libros:** las gaviotas y los chanchos en el matadero (Vidal, pp. 36 y 38), las ovejas pocas y lejos de la ciudad (Vidal, p. 72), y las ratas, de noche, en la calle (Gillespie, p. 120).

**Cualquiera monta.** Los que andan a caballo son la misma gente del juego, con recado criollo y rebenque. También hay mujeres. Van a horcajadas porque así lo quiso Facundo.

![La huerta: antes con repollo y lechuga, ahora con habas y cebollas. En el medio, totoras y un duraznero. Abajo, las macetas y la alfalfa](devlog/56-plantas.jpg)

**Macetas para armar.** La maceta y la flor son dos cosas aparte: hay dos macetas de barro, medio tonel, una tinaja y un cajón, y en cualquiera entra cualquier flor. Una cuenta dice a qué altura va y de qué tamaño. Están en los balcones, los patios y la Recova. Que usaran medio tonel o una tinaja rajada de maceta es una suposición.

**El color mentía.** La biblioteca trae las plantas pintadas para otra luz. Con el sol del juego, la espiga de la totora salía naranja y el cardo, celeste. Se corrigen al pasarlas.

**Una planta en la pared.** Al revisar las fotos apareció una lengua de vaca creciendo de costado en la barranca de un zanjón. Ahora, donde la tierra cae a más de 45 grados, no se siembra nada.

**Cuánto cuesta.** Se bajan 90,6 MB en vez de 76,6. La primera visita empieza a los 27,9 segundos y antes a los 24,7. La segunda, a los 14,4 y antes a los 14,1. El cuadro tarda menos que antes: los números están en el capítulo 58.

## 57. Los hilos comparten memoria

El juego usa tres hilos: la página, la física y el dibujo. Hasta ahora se pasaban los datos en sobres: uno llena el sobre, lo entrega y espera que vuelva vacío. Facundo decidió usar memoria compartida (SharedArrayBuffer) y mudar el sitio a Vercel, porque el navegador pide dos cabeceras que GitHub Pages no deja poner.

**El problema de compartir.** Si uno escribe mientras otro lee, el que lee puede llevarse la mitad de un paso y la mitad del siguiente. Por eso hay tres lugares: en uno se escribe, en otro se lee y el tercero espera en el medio. Al terminar, cada uno cambia el suyo por el del medio en una sola operación. Nadie espera a nadie. `pruebas/memoria.mjs` pone a dos hilos a escribir y leer a toda velocidad: en 428.000 lecturas, ninguna salió partida. Sin los tres lugares, casi todas.

**Cuánto mejoró.** En el juego, poco, y se sabía: cada paso pesa 14 KB y ya viajaba sin copiarse. Leerlo bajó de 0,043 a 0,028 ms. Sirve para lo que viene: la ropa con física se va a calcular en un hilo y a dibujar en otro, sin copiar nada.

**Lo que apareció midiendo.** El dibujo muestra todo con un pequeño atraso, para poder mezclar dos pasos de la física y que el movimiento salga parejo. El atraso era de 25 ms, y en 4 de cada 10 cuadros eso caía antes de los dos pasos guardados: la gente quedaba clavada un par de milisegundos. Con 22 ms no pasa en ninguno.

**Un servidor propio.** `npm run ver` ahora manda las mismas cabeceras que Vercel. También distingue mayúsculas, como Vercel: en Windows, un archivo mal escrito andaba acá y no publicado.

## 58. El pasto, hoja por hoja

El pasto del juego eran tarjetas: el dibujo de una mata, parado en el piso. De cerca se notaba. Ahora cada hoja es una hoja.

![Lo de antes a la izquierda y lo de ahora a la derecha: el campo, un rancho y el trigo](devlog/58-pasto.jpg)

**La placa las inventa.** Nadie guarda dónde está cada hoja. Hay una imagen de 128 metros de lado alrededor del jugador, que dice en cada medio metro a qué altura está el piso, cuánto pasto hay, de qué tipo es y qué tan seco está. Con eso, la placa de video calcula cada hoja en el momento.

**Paja y trigo son el mismo pasto.** La paja es pasto alto y amarillo, como dijo Facundo. El trigo recién nacido es pasto verde en surcos, cada setenta centímetros.

**En el patio de los ranchos se comía a las gallinas.** La paja llegaba hasta la puerta y tapaba a los patos y las gallinas. Ahora alrededor de las casas es corto y ralo, que además es lo que pasa donde hay aves picoteando.

**Se aplasta.** Donde pasa alguien, la gente, los caballos o las vacas, queda la senda, y en 45 segundos se levanta.

![Una senda abierta en el pasto](devlog/58-senda.jpg)

**Más pasto y menos trabajo.** Es raro, pero se entiende: las hojas se dibujan primero y tapan el piso, y pintar el piso es más caro que pintar pasto. Son milisegundos de placa por cuadro, en Alta, con una GTX 1650, y dos medidas de cada uno:

| Lugar | Antes | Ahora |
|---|---|---|
| El mercado | 12,2 y 12,2 | 12,0 y 12,3 |
| El vado del zanjón | 12,8 y 12,3 | 10,4 y 11,0 |
| El campo | 13,7 y 13,3 | 8,9 y 9,7 |

Ahí están sumados los animales, las plantas y el pasto. En el mercado no hay pasto, y por eso da igual.

**Corrección, del mismo día.** Esa tabla se midió sin ventana, y así la placa de video no se comporta igual. Medido con una ventana de Chrome de verdad, la mejora es más chica: el mercado queda igual (13,3 y 13,4), el vado también (13,0 y 12,9), y el campo baja de 12,5 a 10,6. El capítulo 59 cuenta lo que se hizo después.

**Lo que falta.** El pasto llega a 58 metros. Más allá se ve la tierra, más marrón, y en campo abierto se nota dónde termina.

## 59. En qué se le va el tiempo a la placa

Facundo pidió ver qué es lo que más le cuesta dibujar a la placa de video, y si hay algo que trabaje de más. Lo había. Casi todo era el piso.

**Primero, medir bien.** Yo medía sin ventana, y él dijo que así la placa no responde igual. Tenía razón: la mejora del pasto que anoté en el capítulo 58 era en buena parte falsa. Desde ahora la velocidad se mide en esta computadora y con la ventana de Chrome a la vista.

**La radiografía.** `pruebas/radiografia.mjs` dibuja la misma escena muchas veces, con y sin cada cosa. La diferencia es lo que cuesta esa cosa. Medir los dibujos uno por uno con el reloj de la placa no sirve: la obliga a terminar uno antes de empezar el otro, y da de 5 a 10 veces más.

**Lo que mostró.** En el vado, el piso solo se llevaba 5,8 de los 8,7 milisegundos de la escena. En el mercado, 3 de 9,6. La gente, los animales y las casas juntos costaban menos. Los triángulos no cuestan casi nada.

**El atajo que no era atajo.** El piso está lleno de frases como "si acá no pasan carretas, no calcules las huellas". Pero para leer una foto, la placa necesita comparar cada punto con el de al lado, y eso no lo puede hacer adentro de un "si". Entonces calculaba todo, siempre, y después lo tiraba. Cada punto de pasto pagaba las huellas, las hojas caídas, la tierra arada, la playa y la barranca. La solución es darle esa comparación ya hecha. Ahí sí lo saltea.

![El vado y el mercado: a la izquierda el piso de antes, a la derecha el de ahora](devlog/59-piso.jpg)

Lo que tarda la placa en dibujar la escena, en milisegundos, en Alta y con una GTX 1650. El piso viejo y el nuevo se midieron en la misma ventana, uno detrás del otro:

| Lugar | Antes | Ahora | Baja |
|---|---|---|---|
| Campo cerrado de pasto | 10,6 | 7,4 | 30 % |
| El vado del zanjón | 8,5 | 5,8 | 31 % |
| El mercado, de noche y con barro | 10,4 | 7,5 | 27 % |
| Tierra arada | 8,2 | 5,8 | 29 % |
| La huerta | 7,8 | 5,8 | 26 % |
| Orilla de un zanjón | 7,1 | 5,7 | 19 % |
| Un monte de frutales | 9,6 | 7,9 | 17 % |
| Bajo el arco de la Recova | 7,5 | 6,3 | 15 % |
| El mercado, a la mañana | 9,0 | 7,8 | 14 % |
| La playa | 8,4 | 7,5 | 11 % |

Con el juego andando normal, contando todo el cuadro (sombras, gente, rincones y color), dos medidas de cada uno:

| Lugar | Publicado | Ahora |
|---|---|---|
| El mercado | 12,5 y 12,0 | 11,8 y 11,5 |
| El vado del zanjón | 12,3 y 12,1 | 8,1 y 8,2 |
| El campo | 12,1 y 11,9 | 8,0 y 8,1 |

**La imagen es la misma.** Se comparó punto por punto en once lugares, de día, de noche y con barro. Entre el piso viejo y el nuevo hay la misma diferencia que entre dos fotos del nuevo, porque la gente y el pasto se mueven. Armar los programas tarda lo mismo que antes, así que la primera visita no empeora.

**Dos errores viejos que aparecieron al restar las fotos.** En la tierra de la plaza asomaban puntas de adoquines donde no hay empedrado, y cada huella de carreta tenía un hilo claro de un píxel. Se fueron solos.

**Las rayas del agua.** En el agua quieta había rayas oscuras de lado a lado. Venían de la sombra de los rincones: se calcula a la mitad del tamaño, y medía la profundidad justo entre dos píxeles. En algunas filas el redondeo elegía el equivocado, y la cuenta creía ver un escalón.

![El agua de un zanjón, antes y ahora](devlog/59-rayas.jpg)

**Lo que se probó y no quedó.** El mismo arreglo en las paredes ahorra 0,04 milisegundos en el mercado. Pintar el cielo al final, 0,08. Filtrar más grueso el ruido, nada. Suavizar los bordes con 2 muestras en vez de 4 ahorra medio milisegundo, y las rejas de la Recova se ven dentadas. Ninguno valía la pena.

**Un susto.** La herramienta se colgaba en el campo y parecía que el juego se trababa ahí. Era la foto: pesaba más de 4 MB, y Node corta la conexión con Chrome cuando un mensaje pasa de ese tamaño. Ahora avisa.

## 60. Los túneles

La leyenda dice que los túneles de la plaza unían el Cabildo, San Ignacio, la Catedral y el Fuerte. Facundo los quiso enteros, como licencia declarada: tiene que quedar dicho qué es cierto y qué no.

**Lo que se sabe.** Las galerías del Cabildo existen: se excavaron en 1991 y 1992, y hay medidas. Las de la Manzana de las Luces también, aunque casi todo lo que se cuenta de ellas es posterior. Que cruzaran la plaza no lo probó nadie. De los 992 metros del plano, 64 son seguros, 290 probables, 76 supuestos y 562 licencia. Cada tramo lleva su rótulo en [la ficha](referencias/tuneles.md) y en [el plano](referencias/tuneles-plano.svg).

![El calabozo, la bajada del Colegio, la bodega, la galería de la Catedral, un derrumbe y el silo del Fuerte](devlog/60-tuneles.jpg)

**Cómo se hacen.** La red está escrita en números en `trazado.js`: por dónde va cada galería, qué ancho tiene y con qué forma se cavó. `cavar.mjs` la convierte en paredes con los golpes del pico, calcula la luz de los pozos y la parte en 23 piezas que pesan 5,9 MB. Las piezas se bajan al caminar, de a una. Abajo la única luz es el candil que se lleva en la mano y el día que entra por los pozos.

**Cuatro bocas,** con la E: la puerta del Cabildo, la del Colegio, una tapa en el pórtico de la Catedral y otra en el patio del Fuerte. Del Cabildo al Colegio hay 3 minutos caminando.

**El escalón que trababa.** Para que la física pesara menos, simplifiqué las paredes a 2 centímetros de error. En un escalón del Cabildo, 5 de 96 maneras de entrar torcido quedaban frenadas. Con 5 milímetros en esa pieza sola, ninguna.

**Sin agujeros.** Se tiraron 322.200 rayos desde adentro contra las paredes que frenan y otros tantos contra las que se ven. No se escapó ninguno.

**Lo que cuesta.** Abajo la placa trabaja entre 4,3 y 5,4 milisegundos, contra 7,9 a 9,6 en la plaza (Alta, GTX 1650, con ventana). Cuando llegaba una pieza el juego se trababa 41 milisegundos. Desempacándola en pasos, el peor cuadro corriendo es de 22.

**El tráiler.** `pruebas/trailer.mjs` filma tomas dentro del juego. Mientras graba, el reloj de los tres hilos anda más lento, así la placa llega a cada cuadro con la calidad al máximo.

**Lo que falta.** Probarlos en un teléfono de verdad (79), entrar al Cabildo (77) y la mina de julio de 1806 (78).

## 61. Las plantas que se pelaban al alejarse

Facundo estaba en una quinta al lado del vado: "las plantas de habas cambian cuando me alejo 1m, ¿por qué?".

**Por qué.** De cada planta hay tres versiones: la entera a los pies, una simple a unos pasos y una foto de lejos. La simple venía hecha de WeedsJS, que aligera la planta tirando hojas. La haba pasaba de 70 hojas a 16 apenas quedaba a 5 metros de la cámara, y a los 15 se volvía a llenar, porque la foto se sacó de la entera. Al ponerlas no se compararon las versiones entre sí.

![Arriba, las habas de antes, miradas desde 4, 5, 6 y 7 metros. Abajo, las de ahora](devlog/61-habas.jpg)

**El arreglo.** La versión simple se hace ahora en el taller, a partir de la entera (`adelgaza`, en `al_juego.mjs`). Quedan todas las hojas, cada una con menos triángulos, y se ensancha un poco para tapar lo mismo. Cuánto tapa la versión simple, sobre la de cerca:

| | Antes | Ahora |
|---|---|---|
| Haba | 35 % | 99 % |
| Alfalfa | 64 % | 96 % |
| Diente de león | 69 % | 100 % |
| Junco | 71 % | 81 % |
| Totora | 80 % | 99 % |
| Cebolla | 86 % | 96 % |

Lo mismo se hizo con la caña, los cardos y la lengua de vaca, que perdían entre un 10 y un 20 %.

**El primer intento cortaba los tallos.** Un tallo redondo con pocos triángulos se aplasta hasta desaparecer, y el diente de león quedaba con la flor en el aire. Ahora ninguna pieza puede acortarse ni afinarse de más.

**Lo que cuesta.** Más hojas son más puntos para pintar. La escena, en milisegundos de placa (GTX 1650, Alta, con ventana): en la quinta pasa de 7,5 a 8,0; en el alfalfar, de 9,9 a 10,3; en el vado, de 5,8 a 6,1; en el cardal queda igual.

## 62. La ropa con física, en el juego

Facundo la miró en el editor y dijo que sí. Ahora la llevan en el juego todas las polleras, los rebozos y los ponchos que están cerca: hasta 9,5 metros en Alta y Máxima, y hasta 6,5 en Media. En Liviana y en los teléfonos queda apagada. Se cambia en el panel, en "Ropa con física, hasta".

![Arriba, veinte personas caminando pegadas a la cámara. Abajo, un poncho en cinco momentos del mismo paso](devlog/62-ropa.jpg)

**Cómo está armado.** En el juego hay hasta veinte cuerpos enteros, los de cerca, y se van turnando entre la gente. Cada uno tiene su tela hecha desde la carga, así que jugando no se crea nada. Dos hilos se reparten el trabajo:

| Hilo | Qué hace |
|---|---|
| La física ([vestidos.js](../src/vestidos.js)) | Calcula la tela 30 veces por segundo, media gente en un paso y media en el siguiente. Apunta siempre a la postura del paso que viene, para que el dibujo nunca tenga que esperarla |
| El dibujo ([vestuario.js](../mundo/vida/vestuario.js)) | Dice quién está en cada cuerpo y en qué momento del paso va. Lee la tela de la memoria compartida y le cuelga la ropa fina |

**La ropa viene cosida.** El editor tarda un rato en armar cada prenda: le saca la piel que queda tapada, rehace las camisas y busca en qué lugar de la red cae cada punto. Hacer eso en la carga del juego era mucho. Ahora se hace una sola vez, con [ropa_hornear.mjs](../mundo/vida/ropa_hornear.mjs), y el juego baja el resultado: 1,9 MB para los ocho tipos de persona. De paso llegan al juego las camisas y los chalecos que no dejan asomar la piel, y el rebozo atado de la negra. Ese también se puso en las versiones de lejos, porque si no cambiaba de golpe al acercarse.

**La tela tiene que nacer con el cuerpo adentro.** Cuando alguien se acerca, casi siempre está a mitad de un paso. Si la pollera arranca ahí, una pierna puede quedar del lado de afuera, y no vuelve a entrar nunca. Por eso arranca como se cosió, con la persona quieta, y en doce cálculos seguidos se la lleva a la postura en que está. Se muestra recién cuando terminó.

**La sombra la hace la red.** Las sombras de la gente se dibujan con una versión simple del cuerpo, y esa tenía la ropa dura: aparecían manchas oscuras en la pollera, que eran la sombra de una pollera que no estaba ahí. Ahora el cuerpo hace sombra sin la ropa, y la de la ropa la hace la red de la tela.

**Un error que solo se veía en Liviana.** Con la física apagada, la ropa desaparecía: quedaban la camisa, la cabeza y los pies. La tabla de la tela estaba vacía, de ahí salía un número roto, y mezclarlo al 0 % alcanza para arruinar la cuenta. En Alta no se notaba, porque la tabla ya estaba llena. Lo mismo con las piernas: la pantorrilla que le agregué a las mujeres atraviesa la pollera dura, así que aparece solo cuando la tela está viva. Las dos cosas las mira ahora la prueba.

**Cuánto cuesta.** Con veinte personas caminando a menos de seis metros, todas con tela (Alta, GTX 1650, con ventana):

| | Sin ropa viva | Con ropa viva |
|---|---|---|
| Cuadros por segundo | 60 | 60 |
| Hilo de física, por paso | 2,3 ms | 5,9 ms |
| Hilo de dibujo | 11,0 ms | 11,8 ms |
| Placa | 15,9 ms | 16,1 ms |

En el mercado, con la gente como viene, la placa pasa de 11,8 a 12,4 ms.

**Cómo se comprueba.** [vestidos.mjs](../pruebas/vestidos.mjs) junta a esos veinte y mira cuatro segundos, dos veces. En más de 20 mil miradas ninguna pierna quedó afuera de la pollera y ningún nudo se escapó. La física y el dibujo tienen a cada uno en la misma postura, con 2 centímetros de diferencia en el peor momento.

**Lo que falta.** El saco no tiene física todavía (llegó en el capítulo 73). Los que andan a caballo y los que están sentados llevan la ropa dura.

## 63. Aire con cuerpo

Hasta ahora el aire de la plaza era transparente: las carretas pasaban sin levantar nada, los fogones ardían sin humo y el sol entraba en la Recova sin que se notara. Ahora se ven las tres cosas.

![A la izquierda sin aire, a la derecha con aire. De arriba abajo: la Recova a la mañana, una carreta a contraluz, un fogón al amanecer y otro de noche](devlog/63-aire.jpg)

**El polvo y el humo** ([aire.js](../src/dibujo/aire.js)). Cada bocanada es un cuadrado que mira a la cámara, con los bordes comidos por ruido. Las levantan la gente, los caballos, los perros y las ruedas, cada uno a su medida, y menos cuando el piso tiene barro. Sobre el empedrado de la Recova no hay. El procesador solo anota dónde nace cada una: de ahí en más la mueve la placa, con el mismo viento que mueve la ropa. Le preguntan al mapa de sombras si les da el sol, así que brillan a contraluz y se apagan en la sombra.

**El sol en el aire** (`rayos()`, en [imagen.js](../src/dibujo/imagen.js)). Por cada punto de la imagen se camina desde la cámara hasta lo que se ve, en doce trancos, y en cada uno se pregunta si ahí da el sol. Va a mitad de resolución, en el mismo paso que la sombra de contacto.

**Lo que no salió a la primera:**

- **Bajo la Recova no se veía ningún haz.** La cuenta estaba bien, pero los arcos son tan anchos que casi todo el aire de la galería queda iluminado. Sin partes oscuras no hay haces, y subir la fuerza solo lavaba la plaza del fondo. Ahora bajo techo el polvo va en vetas que siguen la dirección del sol, y al aire libre hay muchísimo menos.
- **El techo del Cabildo quedaba a rayas.** La luz se alisaba con la misma regla que la sombra de contacto, que no mezcla puntos de distinta profundidad, y entre tirante y tirante la profundidad salta todo el tiempo. Ahora la luz tiene su regla, más permisiva.
- **De noche los fogones parecían un incendio.** El humo se alumbraba hasta varios metros de altura. Ahora se alumbra el primer metro.
- **El campo amaneció con bruma.** Lo que está bajo techo se reconoce comparando alturas, y el campo y la playa están más abajo que la plaza: la cuenta los daba por techados y les ponía el polvo de una galería. Ahora hace falta que ahí haya algo construido, y la prueba mira también Miserere y el río.
- **En la sombra, el polvo salía celeste.** Solo le llegaba la luz del cielo, y a la tierra también le rebota luz del piso.

**Cuánto cuesta.** En Alta, con ventana, en una GTX 1650. Los dos lugares siguen en 60 cuadros por segundo:

| Placa, por cuadro | Sin aire | Con aire |
|---|---|---|
| Mercado | 11,8 ms | 12,3 ms |
| Entre la gente | 12,3 ms | 13,0 ms |

Se maneja desde el panel, en "Aire". En Media hay polvo y humo, pero no haces. En Liviana y en los teléfonos está todo apagado.

**Cómo se comprueba.** [aire.mjs](../pruebas/aire.mjs) cuenta las bocanadas atrás de una carreta y arriba de un fogón, compara la Recova sin y con sol en el aire, y se fija que al apagarlo quede todo como antes.

## 64. Huellas en la tierra

El piso ya tenía surcos y pisadas, pero eran siempre los mismos: pasaba una carreta y la tierra quedaba igual. Ahora todo lo que pasa deja su marca. Los descalzos dejan los dedos, los calzados la suela y el taco, el caballo la herradura, el buey la pezuña partida y las carretas sus dos surcos. También las deja uno, caminando o a caballo.

![La carreta con los bueyes, un jinete, las pisadas de uno y los surcos a la luz de un farol](devlog/64-huellas.jpg)

**Cómo se hace** ([huellas.js](../src/dibujo/huellas.js)). Hay una imagen de 31 metros de lado alrededor de la cámara, vista desde arriba. Cuando un pie apoya, se estampa ahí su marca, una sola vez: hacia dónde se inclina la tierra y cuánto se hunde. El piso lee esa imagen y con eso se ilumina, así que de mañana, con el sol bajo, cada pisada tiene su borde claro y su sombra. Al caminar no se mueve nada: la imagen da la vuelta sobre sí misma y solo se limpia la franja por donde entra tierra nueva.

**Se borran de a poco.** Cada medio segundo se aclara una franja distinta. Al minuto y medio queda un tercio de la marca, y a los cuatro minutos nada. Con más barro marcan más.

**Dónde cae cada pie** lo dice la animación. Al cargar se recorre cada paso, de la gente y de los animales, y se anota en qué cuadro llega cada pie más adelante y en qué lugar. Después alcanza con ver cuándo pasa cada uno por ese cuadro.

**Lo que no salió a la primera:**

- **No había lugar para una imagen más.** Una placa permite 16 por material y el piso de la plaza ya usaba las 16. Salió la foto del pasto, que en la plaza solo pintaba unos manchones ralos: ahora ese color sale de una cuenta. En el campo la foto sigue.
- **Las pisadas de uno no se veían.** Estaban, y en su lugar, pero perdidas entre las huellas fijas. La tierra recién pisada ahora es más oscura.
- **A la sombra, los surcos parecían rayas pintadas.** Ese mismo oscuro, a lo largo de una rueda y sin sol que marque el relieve, quedaba plano. La rueda oscurece la mitad que un pie.
- **Los surcos salían perfectos,** como hechos con regla. Ahora se marcan más en los terrones y menos en lo duro.

**Cuánto cuesta.** Casi nada, porque cada marca se dibuja una vez y no en todos los cuadros. En Alta, con ventana, en una GTX 1650, el mercado queda en 12,4 ms de placa con y sin huellas, y entre la gente pasa de 13,1 a 13,2. Siempre a 60 cuadros por segundo. En Liviana y en los teléfonos están apagadas.

**Cómo se comprueba.** [huellas.mjs](../pruebas/huellas.mjs) compara cada marca con el pie del esqueleto en ese instante: las de la gente caen justo, y las de uno a 6 cm. También mira los dos surcos de la carreta, que se borren, que al saltar a otro lugar no quede nada y que el piso no pase de 16 imágenes.

## 65. Los barriles hechos pedazos

Mirando las huellas de cerca apareció otra cosa: el leño que está a un metro de donde arranca el juego tenía agujeros. Y no era el único.

![Arriba, como estaban: el leño, los dos toneles y el cajón, con rajaduras negras. Abajo, los de ahora](devlog/65-mercado.jpg)

**Qué pasaba.** Estos modelos venían con cientos de miles de triángulos y se achicaron a unos dos mil. Pero los triángulos de al lado no estaban soldados entre sí, así que al sacar algunos cada uno se corrió por su cuenta. De lejos no se nota. De cerca se veía el piso a través de las tablas.

**Qué hay ahora** ([mercado.mjs](../blender/mercado.mjs)). Los dos toneles y el cajón son escaneos libres de Poly Haven, de la misma serie que el balde y la canasta: uno con aros de madera, otro con aros de hierro, y un cajón con manijas de soga. Se les sacan triángulos sin abrir las costuras, y se les apagó un poco el color, porque la madera a la intemperie pierde el naranja. El leño está hecho acá: la corteza es una foto de sauce, que es la leña que bajaba del Delta, y los anillos de las puntas están pintados con una cuenta.

**Cuánto cuesta.** Medio mega más de bajada, y la placa trabaja lo mismo: 12,3 ms en el mercado, a 60 cuadros por segundo.

Al cráneo de vaca le quedan rajitas del mismo problema, pero en un hueso viejo parecen grietas.

## 66. La charla es un retrato

Al conversar, el fondo ahora se desenfoca, como en una foto hecha con una buena cámara. También hay un brillo leve alrededor de las luces fuertes, y de día un poco más de contraste.

![Una charla a la mañana y otra a la noche: a la izquierda como era, a la derecha con el fondo desenfocado](devlog/66-camara.jpg)

**El desenfoque** ([lente.js](../src/dibujo/lente.js)). Cada punto de la imagen sabe a qué distancia está. Lo que queda hasta 40 cm detrás de la cara se ve nítido, y de ahí para atrás cada punto se abre en un disco, más grande cuanto más lejos. La cara no mancha el fondo ni el fondo la cara, porque un punto nítido no se mezcla en los discos de los demás. Entra y sale junto con el acercamiento de la cámara.

**El brillo.** Se aparta solo lo que es mucho más claro de lo que entra en la pantalla, se achica cinco veces y se vuelve a sumar. Así un farol brilla de cerca y un poco de lejos. De noche se nota en los faroles y los fogones; de día, las paredes al sol no se lavan. La primera versión hacía brillar hasta el pañuelo de la vendedora al lado de un farol: ahora solo brillan las llamas.

**El contraste** sube solo de día. De noche, el mismo cambio se comía la calle.

Las tres cosas tienen su perilla en los ajustes, en «Imagen». En Liviana, en Media y en los teléfonos el brillo y el desenfoque están apagados.

**Mirar tan de cerca destapó tres defectos viejos:**

- **Puntos rotos.** Apareció una mancha blanca con el centro negro sobre una mujer. Había puntos de la imagen cuya cuenta daba «no es un número», por dividir por cero. Sueltos no se ven, pero la lente los reparte. Salían de tres lados: las plumas que las aves esconden, que miden cero; 16 puntos de la montura de los caballos; y la faja de las mujeres con pollera de tela viva. Ahora no queda ninguno: eran 3.770 en cuatro lugares.
- **Un cuadradito rojo en la barbilla del señor.** Era el interior de la boca, que asomaba al inclinar la cabeza. En el juego nadie abre la boca, así que ahora ese interior es más chico.
- **Pilares de colores.** De noche, bajo los arcos, había franjas amarillas, azules y rojas. La luz rebotada viene guardada en una imagen, y en lo muy oscuro la compresión cambiaba el color de a saltos. Donde hay tan poca luz, el color ahora es el del cielo; de día, el tibio de la tierra.

**Cuánto cuesta.** En Alta, con ventana, en una GTX 1650: 0,3 ms de placa siempre, y 0,5 más durante una charla. Sigue a 60 cuadros por segundo.

**Cómo se comprueba.** [lente.mjs](../pruebas/lente.mjs) cuenta los puntos rotos de mañana y de noche, y dibuja el mismo cuadro con y sin lente: la cara tiene que conservar todo su detalle, el fondo perderlo, y el brillo aclarar solo al lado de las luces.

## 67. Caras a la sombra y a la luz del farol

Con la cámara tan cerca, las caras pasaron a ser lo más importante de la pantalla, y tenían tres problemas.

![Arriba como eran, abajo como quedaron: el hombre y la vendedora al atardecer, el paisano a la mañana, y el señor y la mujer de noche](devlog/67-caras.jpg)

- **Una franja roja pintada en la cara.** La piel deja pasar un poco de luz, y en el borde entre el sol y la sombra se ve rojiza. Esa cuenta sumaba el rojo aunque a la cara no le diera nada de sol. Ahora el rojo nunca es más que una parte de la luz que de verdad llega.
- **Ojos como agujeros.** A la sombra no reflejaban nada, y el marrón del iris quedaba negro. Ahora reflejan el cielo que les toca y el iris es más claro.
- **De noche, quemadas.** El ojo del juego se abre para la oscuridad, once veces más que de día, y no se enteraba del farol que uno levanta para verle la cara al otro: salía blanca. Ahora también cuenta los faroles de mano, y se cierra hasta cuatro veces según cuánta luz devuelve cada piel. La piel conserva el color cálido de la vela.

**La luz se mide en la cara,** como haría un fotógrafo. Al empezar una charla, la imagen se aclara de a poco si el sol queda atrás del que habla o está en el horizonte, y se oscurece apenas si le da de frente. Al despedirse vuelve a lo normal.

**Nadie se cruza en el medio.** El que camina esquivaba a uno y al otro, pero el hueco entre los dos le parecía camino libre. En cinco charlas en los lugares con más paso, había alguien en el medio en 41 de 873 cuadros. Ahora rodean la charla entera: ninguno en 872, y el que más se acercó pasó a 1,8 m.

## 68. Cada uno camina a su manera

La gente de la plaza usaba dos pasos de biblioteca para todos: encorvados, con las piernas abiertas, y el pie apoyado se corría por la tierra entre 16 y 47 cm por segundo. Con las huellas nuevas se notaba más, porque el pie resbalaba sobre su propia marca.

![Arriba los pasos viejos, abajo los nuevos](devlog/68-pasos.jpg)

- **Catorce caminatas de personas reales.** Salen de la misma base de capturas que el paso del forastero. Cada personaje tiene dos propias: la señora va corta y derecha, el paisano suelto, el señor con el pecho afuera. El que lleva farol tiene la suya.
- **El largo del paso sale de la pierna de cada uno.** Con piernas más cortas el paso es más corto y más seguido, como un péndulo. De ahí sale la velocidad, y por eso el pie no patina: quedó en menos de 1 cm por segundo. Si alguien frena o esquiva, las piernas frenan con él.
- **Se esquivan con más calma.** Antes giraban de golpe aunque el otro estuviera lejos. Ahora doblan más cuanto más cerca está, siguen al que va para el mismo lado y guardan 75 cm. Los giros bruscos bajaron de 14 a 11 de cada 100, y los que quedaban casi trabados, a menos de la mitad. Se pisan lo mismo que antes: un par entre 400 personas.
- **El canasto apoya en la cabeza.** Estaba quieto a una altura fija y flotaba 5 cm. Ahora acompaña el paso, con un rodete de trapo retorcido en el medio, como se llevaba.

**Caminar derecho destapó tres fallas de la ropa.** Al no ir encorvados, la panza atravesaba el poncho: la tela no sabía que ahí había un cuerpo. El cuello del saco es una pieza aparte que bajaba hasta los hombros, y asomaba por la espalda al adelantar el brazo. Y todos los modelos se cosieron con los hombros echados para atrás: con los hombros en la postura de descanso del esqueleto, el saco se arrugaba.

**Lo que costó.** Una captura es de otra persona: otro largo de piernas, otra dirección y los marcadores pegados distinto. Copiar los ángulos tal cual daba gente inclinada, con los brazos abiertos o los pies hundidos. Se copia el movimiento, se corrige la postura promedio, y las rodillas se calculan al final para que el pie caiga donde tiene que caer.

## 69. El pie queda donde pisa

Caminando derecho, el personaje del jugador ya no patinaba. Pero al arrancar cada pisada se corría 7 cm, al darse vuelta 23 y al frenar de una corrida 35. En esos momentos se mezclan dos animaciones, la de parado y la de caminar, y la mezcla no sabe dónde está el piso.

![Arranca, camina y frena. El último pasito junta los pies](devlog/69-pies.jpg)

Ahora, después de mezclar, se mira cada pie. Si está apoyado queda clavado donde pisó, y la cadera, la rodilla y el tobillo se acomodan para llegar hasta ahí. Cuando la animación lo levanta, vuelve a su lugar en el aire. Si uno frenó con un pie lejos, da un pasito corto y lo junta, de a uno por vez. Al girar, el pie pivotea sobre la punta.

Lo común ahora es que no se corra nada: 0,0 cm caminando y 0,5 corriendo. La peor pisada de tres corridas se corrió 2,5 cm; antes, 47. Parado, además, tenía las botas enterradas 3 cm: la postura era para otro calzado.

## 70. Donde nace el pelo, y el cuello del saco

En una charla la cara ocupa media pantalla, y ahí el pelo era lo más flojo. Abajo del pañuelo había parches negros como de papel, las patillas del señor eran dos rectángulos, y el pelo de las mujeres y del negro terminaba en la frente como una gorra de baño.

![Arriba, antes. Abajo, ahora](devlog/70-pelo.jpg)

Eran tres cosas distintas:

- **El color.** La foto del pelo traía los mechones dibujados, pero casi apagados: 13 de 255. Ahora cada uno tiene su castaño.
- **El borde.** Se cortaba de golpe donde el pelo se hacía transparente. Ahora se funde con la piel, pelito por pelito. Las patillas están dibujadas de nuevo: 10.000 trazos, cada uno con su largo y su tono.
- **La raíz.** Desde cada punto de la cabeza se tira una línea hacia afuera: si choca con el pelo, está tapado. Así sale por dónde pasa exactamente el nacimiento. Ahí el pelo baja hasta tocar la piel, y en la piel se pintan las raíces.

Al hombre, además, le faltaba un pedazo de pelo entre la oreja y la nuca. El paisano lleva el mismo peinado y lo tenía: se copió, ajustado a su cabeza.

El cuello del saco era otro problema viejo. La solapa venía recortada de una camisa, con más de 2.000 triángulos de trapo rasgado que asomaban por el hombro. Ahora queda la solapa sola, y el saco tiene una pieza nueva, de unos 300, que llega hasta abajo de ella.

## 71. Las piedras, sin fetas

Con la cámara detrás del hombro el empedrado ocupa media pantalla, y las piedras salían cortadas en fetas, como un salame.

![A la izquierda, antes. A la derecha, ahora](devlog/71-empedrado.jpg)

El piso es plano. Lo que parece relieve es un truco: para cada punto se sigue la mirada por adentro de la piedra hasta chocar con ella. Eran 7 pasos siempre, de hasta 7 cm, y se quedaba en el paso donde chocaba. Cada paso era una feta.

Ahora los pasos dependen de cuán de costado se mira, de 7 a 20, y entre los dos últimos se calcula el punto justo. Cuesta lo mismo que antes, un cuarto de milisegundo, porque la altura se lee de una foto más chica. Y al caminar titila entre 11 y 19 % menos.

## 72. Gente en las calles

La plaza estaba llena y el resto del centro, vacío. Parado en siete esquinas distintas, de mañana, se veía una sola persona en total. Y era una ciudad de unos cuarenta mil habitantes.

![Arriba, antes. Abajo, ahora](devlog/72-calles.jpg)

El centro mide un kilómetro y medio. Llenarlo de verdad pedía miles de personas, pero nadie se ve a más de 220 metros. Alcanza con ochenta que anden siempre cerca de uno. Ni siquiera son nuevas: el juego crea 400 y muestra 140, y estas salen de las que estaban guardadas.

- **Van de esquina en esquina.** Casi siempre siguen derecho y a veces doblan. Una de cada cuatro está parada en la vereda, de espaldas a la pared.
- **Charlan.** Cuando dos se cruzan, la mitad de las veces se paran un rato. Y el que se frena ahora baja el pie: antes quedaba congelado a mitad del paso.
- **Tres jinetes de la plaza se mudan** cuando uno se aleja de ella, entre ellos los dos lecheros. También hay cuatro perros callejeros.
- **De noche salen pocos**, y varios llevan farol.

El truco es que nadie lo note. El que queda lejos reaparece en otra calle, pero solo si hay una pared en el medio, si queda a la espalda o si está a más de 185 metros, donde una persona mide ocho puntos en la pantalla. En 34 segundos caminando, corriendo y pegando la vuelta, nadie apareció ni desapareció a la vista.

La calle más importante casi queda afuera. La de las Torres, hoy Rivadavia, es también el Camino Real, y en el mapa figuraba como camino y no como calle.

Una calle con gente le cuesta a la placa hasta 1,5 milisegundos más que vacía, y sigue siendo más liviana que la plaza. En la plaza no cambia nada.

## 73. El saco, en vivo

El saco del que juega ya se movía, pero de memoria. Cada animación traía grabado su vaivén, calculado una sola vez. Al mezclar dos, la tela hacía el promedio de las dos. Saltando se inflaba como una campana, con el ruedo metido para adentro, y en el salto quieto se iba para adelante sola.

![Arriba, antes. Abajo, ahora. Las cuatro primeras, al caer de un salto corriendo; las otras, al frenar de golpe](devlog/73-faldon.jpg)

Ahora se calcula en el momento. Son once hileras de tres huesos que cuelgan de la cintura, con peso, aire y choque contra las piernas. Si uno frena, el saco sigue de largo, vuelve y se acomoda.

Salió en siete intentos, y cada uno enseñó algo sobre cómo cae un paño grueso:

- **No se dobla como un pañuelo.** Sin resistencia a lo largo, se plegaba como un acordeón.
- **Cuelga a plomo.** Al correr la cadera se inclina, pero el saco no la sigue del todo.
- **Se arruga.** La pantorrilla que sube empuja el ruedo. Si la tela no puede acortarse ni un poco, se quiebra arriba y hace un bulto en la cadera.
- **Está cosido firme.** Arriba casi no se mueve; abajo, mucho.

De paso se arregló algo que no se había visto: corriendo, la pierna atravesaba el saco hasta 6 cm. Ahora, nada. Cuesta 0,13 milisegundos por cuadro, y es para una sola persona.

**Falta:** la sombra del jugador en el piso todavía usa el vaivén grabado.

## 74. Las calles en sombra dejaron de ser negras

Con gente en las calles se empezó a mirar las calles, y se veía poco: al amanecer y al atardecer el suelo era una mancha casi negra.

![A la izquierda, antes. A la derecha, ahora. De arriba abajo: atardecer, amanecer y mañana](devlog/74-sombra.jpg)

La luz estaba bien calculada. Una calle en sombra manda de verdad siete veces menos luz que la plaza al sol. Lo que faltaba era el ojo, que en la sombra se abre. El juego ya lo hacía, pero leyendo la luz guardada alrededor de la plaza: en el resto de la ciudad no hay, y el ojo quedaba fijo.

- **Ahora mide lo que se ve,** como un teléfono al sacar una foto. Resume la imagen en 336 cuadritos, descarta los más claros y los más oscuros, y compara con una vista normal de esa hora. Aclara poco más de la mitad de lo que falta: del todo, el atardecer parecería mediodía.
- **El contraste afloja junto con el ojo.** El último paso de la imagen hundía justo lo más oscuro.
- **La pared de enfrente devuelve luz.** A la mañana, la fachada que le da la espalda al sol tiene otra enfrente que lo recibe de lleno. Esa luz rebotada, tibia, no estaba, y las paredes en sombra salían azules.

En una charla sigue mandando la cara. Si no, al que tiene un farol en la mano se le quemaba.

Al girar la cabeza la imagen cambia menos de un 2 % de un cuadro al otro, y al saltar a otro lugar queda lista en menos de dos décimas de segundo.

## 75. Donde el piso es verde, hay pasto

El pasto de hojas de verdad crecía en el campo, pero en varios lugares el piso estaba pintado de verde y no salía ni una hoja: la playa, la plaza de Flores, las esquinas del sur. Y al pie del Fuerte, del lado del río, el verde era una foto borrosa y estirada.

![A la izquierda, antes. A la derecha, ahora. De arriba abajo: la loma del Fuerte, la ribera sur, el foso y la plaza de Flores](devlog/75-pasto.jpg)

El motivo era siempre el mismo. Dónde se pinta verde lo decide una cuenta en la placa de video, y dónde se planta una hoja lo decidía otra, más simple. Ahora son la misma.

- **La loma del Fuerte se queda, y es verde.** No la había puesto nadie a propósito: la muralla baja hasta la playa, y la tierra le pasa por delante. Pero Vidal pintó el Fuerte apoyado en una loma verde, así que lo que faltaba era el pasto. Tiene más hojas por metro que el llano, porque una cuesta se mira de frente y se le ve el suelo.
- **Las hojas salen del piso que se ve.** En la loma nacían de la fórmula del terreno, y el piso dibujado, que va derecho entre punto y punto, se aparta de ella 26 centímetros en promedio, y hasta dos metros en una punta.
- **Donde se pisa mucho, es corto.** En una plaza donde paran carretas quedan manchones ralos de un palmo, no pastizal.
- **Una raya menos.** El piso de la plaza termina a 330 metros y sigue el del campo. Eran dos tonos de la misma tierra, y el borde se veía como una línea recta en medio de la calle. Ahora uno pasa al otro de a poco.

Hubo que copiar hasta una manía de la placa. Para saber si un lugar está en medio de una plaza de tierra, el piso lee el mapa muy achicado. La placa lo achica de a mitades, y el resultado no es un promedio común: daba 0,73 donde yo calculaba 0,63, y con esa diferencia Flores se llenaba de pasto en lugares pelados.

Como son dos cuentas que tienen que ir siempre iguales, hay una prueba nueva. Mira el piso desde arriba, sin hojas, y compara lo que está verde con el mapa de las hojas: en Flores coinciden 0,91 de 1.

En la playa hay treinta veces más hojas que antes, y el juego sigue a 60 cuadros por segundo.

## 76. El lazo

Vidal pintó en 1817 el matadero del sur: un novillo que dispara y un jinete atrás, con el brazo en alto y el lazo girando. En Miserere estaban el corral, las carretas y los cueros, pero nadie enlazaba.

![Revolea, tira, lo agarra de las guampas y el caballo se planta](devlog/76-lazo.jpg)

Ahora al lado del corral pasa eso todo el tiempo. El novillo da vueltas al galope, el jinete lo corre, revolea, tira, lo agarra de las guampas y frena. Forcejean, el novillo se zafa y vuelve a disparar. Se ve con el botón del matadero, y llegando a pie.

- **El brazo va con el caballo.** El jinete no es un muñeco articulado: cada movimiento se graba antes, en fase con el galope. Se grabaron dos nuevos, revolear y tirar, y el lazo da una vuelta por cada tranco.
- **La soga sale del puño.** Son 59 puntos que pasan por la mano, a 3 centímetros. El resto va enrollado en la otra, y se acorta cuando el lazo sale.
- **El que frena es el caballo.** La soga va atada a la cincha, no a la mano. Por eso se pone de costado y se planta, como en la lámina.
- **No atropella a nadie.** Si uno se para en el medio, los dos abren la curva. Y las vacas que pastaban ahí se corrieron.

Mirando la polvareda apareció un error viejo. El capítulo 63 dice que los caballos y los perros levantan polvo, y no era cierto: el juego preguntaba si el animal se ve mirando una marca que solo tienen los que llevan algo colgado. De 25 a la vista, ninguno levantaba nada. Y en el campo no se dibujaba polvo ni humo de nadie, porque lejos de la ciudad se apaga lo que es de la ciudad, y el aire estaba anotado ahí. Las dos cosas andan, y la prueba del aire ahora las mira.

De paso, los jinetes de poncho dejaron de usar un pantalón que parecía de jean.

## 77. El cielo

En esta ciudad chata el cielo es la mitad de la pantalla, mire uno donde mire. Y era lo más pobre del juego: un degradé con unas manchas blancas borrosas.

![A la izquierda, antes. A la derecha, ahora. De arriba abajo: la mañana, el amanecer, el atardecer en el río y la noche](devlog/77-cielo.jpg)

Ahora las nubes tienen volumen. Cada punto del cielo manda un rayo que camina adentro de la nube, y en cada paso pregunta cuánto sol llega hasta ahí. De eso salen solas las panzas grises, los bordes encendidos a contraluz y las nubes que se achican hasta el horizonte.

Hacer esa cuenta entera en cada cuadro costaría varios milisegundos, y no hacen falta: una nube tarda minutos en cambiar.

- **El cielo se pinta de a cuadraditos, en una imagen aparte.** Uno por cuadro. Completarla lleva tres segundos y medio; después se funde con la anterior y empieza otra. Mientras tanto, el viento corre la que se ve. En la pantalla cambia lo mismo por cuadro cuando se funden que cuando solo sopla el viento.
- **La imagen guarda luz, no color.** Cuánto sol y cuánto cielo devuelve cada nube. El color lo pone la hora, así que al pasar de la mañana a la tarde cambia en el momento, y en un segundo está pintado el cielo nuevo.
- **Cada hora tiene el suyo.** El de la mañana está elegido: es lo primero que se ve.
- **Ninguna nube tapa el sol.** La luz de la ciudad está calculada de antemano, con el sol a pleno. Una nube delante del sol y la plaza iluminada igual se notaría enseguida. Alrededor del sol las nubes se deshacen.
- **Las estrellas se esconden atrás de las nubes,** y el río refleja el cielo entero. Antes lo devolvía a medias.

Las primeras parecían algodón. Una nube de verdad es lisa por abajo y un coliflor por arriba, y eso fue lo que más costó: el ruido que le come el borde tiene que darse vuelta con la altura.

Cuesta alrededor de medio milisegundo de placa por cuadro, y el juego sigue a 60.

## 78. El círculo en el pasto

Caminando por el campo, Facundo vio un círculo de unos dos metros alrededor de su personaje. El pasto cambiaba justo ahí, y el círculo avanzaba con él.

![A la izquierda, antes: a la altura del personaje el pasto cambia de golpe, de hojas largas a otras más finas. A la derecha, ahora](devlog/78-circulo.jpg)

El pasto se dibuja en tres anillos, para que cueste poco: cerca de la cámara están todas las hojas, y más lejos cada vez menos. Pero cada anillo tenía sus propias hojas, repartidas de otra manera. Al cruzar de uno a otro no quedaban menos: se iban todas y salían otras. Eso pasaba a cinco metros de la cámara, que en tercera persona son dos metros adelante del personaje.

- **Ahora los tres anillos tienen las mismas hojas,** cada una en su lugar. Lejos hay menos, y las que quedan no se mueven.
- **Las hojas se enderezan de a poco.** Las de lejos son un solo triángulo, recto. Antes pasaban de curvas a rectas de golpe, a los siete metros. Ahora lo hacen a lo largo de ocho.

Para medirlo hubo que separar dos cosas que pasan juntas: al caminar cambia todo, porque uno se mueve. Entonces la prueba deja la cámara quieta y le hace creer al pasto que uno avanzó 30 centímetros. Lo que cambia en la foto es lo que salta. Antes era el 15 % de la imagen, todo junto en un aro. Ahora es un 6 % como mucho, repartido.

Cuesta lo mismo que antes.

## 79. La taba

Al costado de las pulperías de campo ahora se juega a la taba. Dos tiran por turno, otro junta las apuestas, y cinco miran y apuestan.

![El que tira, el hueso en el aire y los que miran](devlog/79-taba.jpg)

La taba es un hueso de la pata del buey. Tiene una cara hundida y otra lisa: si cae con la hundida para arriba es *suerte*, y si no, es *culo*. Se tira a un cuadro de tierra mojada, el *queso*, y tiene que pasar la raya del medio. No encontré ningún papel de 1806 que lo cuente: las reglas salen de textos más nuevos, y va anotado como supuesto en [la ficha](referencias/taba.md).

- **El hueso no es un dado.** Está hecho con la forma del de verdad: dos rodillos, una cara hundida y otra lisa.
- **Sale de la mano.** Vuela de vuelta y media, girando para atrás, y al caer se clava o da unos tumbos. El otro camina hasta ahí, se agacha, lo junta, vuelve a su lugar y tira.
- **Los demás reaccionan según lo que apostaron.** El que ganó festeja y el que perdió se agarra la cabeza.
- **Esperan.** Si uno se para en el medio, nadie tira. Si le habla al que está por tirar, la partida se frena hasta que termina la charla.
- **De noche no juega nadie,** porque no se ve cómo cayó.

Lo más difícil fue juntar el hueso del piso. Los gestos se arman sobre el esqueleto al cargar el juego, y al agacharse la mano pasaba a 28 centímetros. Hubo que doblar más las rodillas y correr al que junta medio paso para atrás. Ahora la mano llega a 7 centímetros.

También se notaba la ropa: agachados, el poncho se metía en la espalda. La tela choca contra unas cápsulas que siguen a los huesos, y faltaban las de atrás. Se sumaron seis, y calcular cada poncho pasó de 0,18 a 0,19 milisegundos.

La gente del juego se atraviesa caminando, menos en la plaza. Estos ocho no: se les choca, y el que va a buscar el hueso espera a que uno se corra.

## 80. El Fuerte tiene piso, y las esquinas dejaron de vibrar

Facundo jugó un rato y volvió con seis capturas. Los capítulos que siguen salen de ahí. En la primera estaba parado en la puerta del Fuerte, en el aire.

![Arriba, la entrada del Fuerte: antes no había nada abajo de los pies, ahora hay un pasaje de ladrillo. Abajo, una esquina de la Recova: antes dos paredes se peleaban por el mismo lugar](devlog/80-fuerte.jpg)

El puente que se ve terminaba cinco metros antes que el que se pisa. Ahora hay un pasaje de ladrillo que cruza la muralla, y una bajada corta hasta el patio.

La segunda era de esquinas que vibran. Pasa cuando dos paredes están exactamente en el mismo plano: la placa no sabe cuál va adelante, y en cada cuadro elige distinto. El modelo de la plaza tenía 1.700 metros cuadrados así, casi todo en lugares que no se miran.

- **Se corrige al cargar, sin tocar el modelo.** Una lista dice qué material manda sobre cuál, y el otro se corre dos o tres centímetros. Quedan 35 metros cuadrados, en rincones. Las esquinas se corren enteras: la primera versión movía cada cara por su lado y dejaba una rendija de tres centímetros.
- **La prueba ahora mira también la plaza.** Antes solo revisaba las casas que arma el juego, y por eso nadie lo había visto.

## 81. La sombra que cambiaba de forma

Caminando hacia un naranjo, su sombra pegaba un salto: de golpe cambiaba de largo y de dibujo.

![La sombra del mismo naranjo a 26, 19 y 9 metros. Arriba, antes: de lejos es más corta y más maciza. Abajo, ahora: es la misma en las tres](devlog/81-sombra.jpg)

Cada árbol tiene tres modelos, del más fino al más simple, y se cambia uno por otro según la distancia. El cambio del árbol se funde de a poco y no se nota. Pero la sombra la daba el modelo que se estuviera viendo, y una sombra no se puede fundir.

Ahora la da siempre el mismo modelo, el del medio, a cualquier distancia. Lo que se ve puede cambiar; la sombra no se entera.

## 82. La bandera es tela

La bandera del Fuerte era una lámina que se ondulaba con una fórmula, siempre igual. Facundo pidió que usáramos la misma cuenta que mueve las polleras.

![Arriba, la bandera de antes y la de ahora. Abajo, dos momentos de la misma ráfaga](devlog/82-bandera.jpg)

- **Es un paño de verdad,** atado al palo por un costado. Pesa, se dobla, y se cae cuando afloja el viento.
- **El viento va y viene.** Hay ráfagas que recorren la tela desde el palo hasta la punta, que es la que más se sacude.
- **Ahora sopla para el mismo lado que todo.** La bandera vieja flameaba en contra del humo y de las polleras.
- **El escudo se dibujó de nuevo:** castillo, león y corona, sobre rojo, amarillo y rojo, que es la que mandó usar el rey en 1785 para los barcos y después para los fuertes. Tiene el borde gastado por el viento.

La cuenta de la tela lleva un cuarto de milisegundo por cuadro.

## 83. Al río, hasta la cintura

Antes uno caminaba por la playa y chocaba con una pared invisible en la orilla.

![Entrando al río: los anillos en el agua, los caballos de la carretilla con el agua por la panza, y el Fuerte visto desde adentro](devlog/83-rio.jpg)

El Río de la Plata es playísimo. Los barcos fondeaban lejos y a los pasajeros los bajaban en carretas de ruedas enormes, que entraban al agua. Ahora uno también puede entrar.

- **El fondo baja de a poco.** Se camina cada vez más despacio, hasta que el agua llega a la cintura. Más allá no se pasa: no hace falta nadar.
- **El agua se entera.** Cada paso abre un anillo, y andando queda una estela.

Probándolo apareció otro error. El juego sabe cuánto cielo ve cada lugar, y por eso bajo la Recova hay sombra. Pero la cuenta estaba hecha para la altura de la plaza, y la playa está ocho metros más abajo: la tomaba como si tuviera techo. Toda la gente de la playa estaba a oscuras desde hacía semanas. Ahora le da el sol.

## 84. El pie de las paredes

En la ciudad, las paredes blancas bajaban derecho hasta la tierra y terminaban en una línea perfecta. Parecían apoyadas arriba del piso.

![Arriba, antes: el corte entre la pared y la calle es una línea. Abajo, ahora: hay tierra amontonada, salpicaduras, y el piso cambia al lado del muro](devlog/84-zocalo.jpg)

Una calle de tierra no termina así. El viento y las ruedas juntan tierra contra el muro, y la lluvia la salpica para arriba.

- **En la pared,** un borde de tierra pegada que sube entre diez centímetros y medio metro, distinto en cada lugar, y más arriba salpicaduras sueltas. Si hay más barro, sube más.
- **En el piso,** media vara de tierra floja que nadie pisa, con cascaritas de cal que se cayeron.

No es una imagen ni un objeto: lo dibuja la placa a partir de la altura sobre el piso, así que aparece en todas las paredes de la ciudad sin que nadie lo ponga.

## 85. La gente da la vuelta

Había gente que entraba caminando en las casas. Facundo preguntó si teníamos una grilla de por dónde se puede caminar. No: cada uno miraba metro y medio adelante, y si había algo se corría, pero nada lo frenaba.

![El mapa de la Plaza que usa la gente. Lo oscuro no se pisa. En verde, los que pueden ir derecho; en rojo, los que tienen que dar una vuelta](devlog/85-caminos.png)

- **Ahora hay un mapa de cuadritos de 25 centímetros,** hecho con las mismas paredes contra las que choca el que juega. Incluye los puestos, los pozos, los árboles y los postes. Ocupa 8 megas y se arma en menos de un segundo, mientras carga.
- **Lo que no se alcanza desde la calle queda tapado.** El mapa se inunda desde las veredas, como con agua. Lo que queda seco, adentro de una casa o de un patio, no es lugar para nadie.
- **Casi todos siguen yendo derecho.** Recién cuando hay algo en el medio se busca una vuelta. Son 399 tramos de 1.113, y cada búsqueda lleva un milisegundo, una sola vez.
- **Nadie da un paso adentro de una pared.** El que la tiene a un paso afloja y dobla más cerrado. La primera versión se enteraba recién al tocarla, y andaba a los tirones: lo descubrió la prueba de la ropa, que ya no podía seguirle el cuerpo. La segunda fallaba una vez cada varias: el que rozaba un puesto de costado quedaba casi clavado medio segundo, y el juego lo daba por parado. Ahora, al rozar, sigue a paso lento para el lado que puede.

No usamos campos de direcciones (*flowfields*), que es lo que hacen los juegos con multitudes. Sirven cuando cientos van al mismo lugar. Acá cada uno va a una esquina distinta.

La prueba nueva no le cree al mapa: tira un rayo entre cada paso y el siguiente, contra las paredes de verdad.

## 86. Atrás de las casas

La última captura era de un interior de manzana: un descampado con pasto. ¿Qué había ahí en 1806? ¿Más casas, como un PH? ¿Huertas? ¿Gallinas?

![A la izquierda, antes. A la derecha, ahora. Abajo, dos fondos desde adentro](devlog/86-fondos.jpg)

Hubo que investigarlo. Está todo, con las fuentes, en [la ficha](referencias/fondos.md). En resumen: cada casa tenía su propio fondo, angosto y largo. El pasillo con varias casas es de mucho después.

- **Ahora cada casa tiene el suyo.** El juego reparte cada manzana como se repartía de verdad. Las ocho manzanas pegadas a la Plaza tienen el frente modelado a mano, y se les repartió el medio, que era un baldío de 60 metros de lado.
- **Adentro hay lo que dicen los papeles:** el pozo, el horno de pan, la ramada para la sombra, la letrina lo más lejos posible, gallinas, naranjos, higueras y durazneros, un parral, un cantero de cebollas.
- **Lejos de la Plaza hay más verde.** Los fondos son más anchos, con más frutales y más tunas.
- **Había demasiados aljibes.** El aljibe, con su brocal de mármol, era de casa rica. El resto tenía un pozo con balde. Ahora hay uno de cada tres.

La primera versión tenía una tapia prolija, con tejas, entre todas las casas. Facundo miró las fotos y preguntó: ¿de verdad había paredes dividiendo los terrenos? Volvimos a las fuentes, y no en todos. A fines del 1700 se mandaba una y otra vez cerrar los lotes con tapia, con pared o aunque fuera con tunas, señal de que muchos seguían abiertos. Entonces ahora hay de todo: tapias con tejas, otras con el filo comido por la lluvia, algunas desmoronadas, cercos de tuna, y fondos que se juntan con el del vecino. Cuánto había de cada cosa no lo dice nadie: eso lo elegimos nosotros.

Después preguntó otra cosa: ¿no habría pasto en esos patios? Todo tierra parecía un desierto. Tenía razón. En 1772, un marino que miró la ciudad contó que entre las casas se veían "muchos verdores y árboles". Ahora hay fondos verdes, otros a medias y otros pelados. La tierra queda donde se pisa todos los días: atrás de la casa, al pie del pozo y del horno, en los caminitos que van de uno a otro y donde escarban las gallinas.

El pasto destapó un error viejo. En el medio de las manzanas apareció una senda finita, en escalera, que no llevaba a ningún lado. El piso guarda en cada punto la distancia a la calle más cercana, con signo: de un lado más, del otro menos. Justo entre dos calles el signo cambia, la cuenta pasa por cero, y el juego creía que ahí había una calle. Estaba desde siempre; sobre la tierra no se notaba.

No hubo que modelar nada: el horno, el pozo, las plantas y las gallinas ya estaban en el campo. Lo único nuevo es la letrina.

Hubo un tropiezo. Son más de 6.000 troncos, pozos, hornos y cercos contra los que uno puede chocar, y la física los repasaba a todos en cada paso, aunque estuvieran a diez cuadras: costaba la mitad más que antes. Ahora solo existen los que están a 45 metros, y se van cambiando al caminar.

Medido en la GTX 1650, en Alta, con la ventana a la vista, dos vueltas intercaladas de cada versión. Es todo lo de los capítulos 80 a 86 junto:

| Milisegundos de placa | Antes | Ahora | Cuadros ahora |
|---|---|---|---|
| Adentro de un fondo con pasto | 11,3 y 12,1 | 11,2 y 10,5 | 60 |
| Una calle | 13,5 y 22,2 | 12,7 y 12,2 | 60 |
| Desde el aire | 15,5 y 15,6 | 16,1 y 16,0 | 60 |

El 22,2 no cuenta: algo más usó la placa en ese momento. La física pasó de 1,9 y 2,0 ms por paso a 2,3 y 2,1.

## 87. El Cabildo por dentro

Hasta ahora el Cabildo era una fachada con un bloque macizo atrás. Facundo pidió poder entrar, cuarto por cuarto. Ahora se entra caminando, sin pantalla de carga: desde el zaguán se ve la plaza, desde el patio se ve la torre, y desde el balcón de la Sala Capitular se ve todo.

![La Sala Capitular, la capilla, la guardia, el dosel con el retrato del rey, las presas cocinando y un calabozo](devlog/87-cabildo.jpg)

**Lo que se sabe.** No hay ninguna descripción del interior en 1806. Hay una planta de 1879, anterior a la reforma que le cambió la cara al edificio, y de ahí salen los cuartos y sus medidas. Las actas y los juicios cuentan cómo era la cárcel: un pedazo de carne por día, las presas cocinando para todos a la intemperie, los cuartos de mujeres sin más luz que la de las puertas. El alto de los techos, las escaleras, los muebles y la gente los pusimos nosotros. Está separado en [la ficha](referencias/cabildo.md).

**Cómo se hace.** Los cuartos están escritos en números en `planta.js`: bordes, puertas, ventanas y alturas. Un programa levanta de ahí las paredes, los pisos, los techos de vigas y las bóvedas. Otro pone los muebles, y un tercero calcula la luz. Se corrige un número y se vuelve a correr.

**La luz costó más que todo lo demás.** En un calabozo hay mil veces menos luz que en el patio de al lado.

![A la izquierda, el primer intento. A la derecha, ahora](devlog/87-luz.jpg)

- **No entran los dos en la misma imagen.** Una imagen común guarda 256 niveles, y el calabozo quedaba con tres o cuatro. Ahora cada pared se guarda medida contra su propio máximo.
- **Los puntos blancos.** La luz de un cuarto entra por una puerta que ocupa una parte muy chica de lo que ve cada punto de la pared. Con 32 rayos por punto, unos le pegaban y otros no. Ahora son 384, y después cada punto se promedia con sus vecinos.
- **Los cortes arriba de las puertas.** Ese promedio se hacía pedazo por pedazo, y una pared con una puerta son tres pedazos. Ahora se busca a los vecinos por el lugar donde están, así que cruza de uno a otro sin que se note.
- **Las franjas de colores.** De noche, el candil de la sala de presos está pegado a la pared. Ese punto brillante ocupaba casi toda la escala, y el resto de la pared quedaba en 15 sobre 255: al redondear, una franja salía verde y la siguiente roja. Ahora el brillo se guarda en escala de logaritmo, que le da a lo oscuro tantos pasos como a lo claro.
- **Las bóvedas a gajos.** La luz estaba bien, pero el dibujo de la cal empezaba de nuevo en cada gajo del techo. Ahora sigue de largo por la curva.
- **Los muebles negros.** La cuenta que ilumina lo que no es pared exageraba la diferencia entre el lado de la ventana y el otro. Se cambió por otra, que le da a la sombra la luz que de verdad rebota en las paredes blancas.
- **El ojo se acostumbra.** En los cuartos más oscuros la imagen se aclara hasta 54 veces, y lo de afuera se ve quemado por la puerta, como en una foto.
- **Velas de día** en la capilla, la escalera y los cuartos del alcaide, que casi no tienen ventanas.

**La gente.** Son veintiuna personas, y cada una está donde corresponde a esa hora: la guardia juega a los naipes, los escribanos copian, el alcaide cuenta las llaves, dos presos miran por la reja. De noche los escribanos no están. Para no hablarle a alguien a través de una pared, el juego mira en el plano si hay una en el medio.

**Al túnel se baja por adentro.** Antes se entraba desde la puerta de la plaza. Ahora hay una escalera en el patio chico, y hubo que abrirle un pozo al terreno.

**Entrar sin que se trabe.** Los muebles y la gente bajan cuando uno se acerca. La primera vez, al cruzar la plaza corriendo había unos quince cuadros largos, el peor de 171 milisegundos. Había cuatro causas:

- **Los gestos.** Estar sentado escribiendo son 170 cuadros con todos los huesos, y cada gesto se calculaba entero de una vez. Ahora se reparten. Salen idénticos.
- **Las fotos de los modelos.** Se abrían 101 juntas. Ahora van de a dos, y los modelos que el Cabildo no usa quedan afuera.
- **El ritmo.** Lo que se arma con el juego andando frenaba cada 8 milisegundos, y a veces entraban dos pedazos en un cuadro. Ahora son 4 y espera al cuadro siguiente (`cedeCuadro`, en `detalle.js`).
- **La primera vez que se dibuja algo**, la placa termina de armar su programa en ese momento. Ahora cada clase de objeto se dibuja una vez mientras lo tapan las paredes, de a una por cuadro (`deAUna`, en `visor.js`).

El peor cuadro quedó en 48 milisegundos, sobre 2.809. Ninguno pasa de 50.

**Los errores que aparecieron probando.** A un calabozo no se podía llegar: una biblioteca tapaba la puerta. Lo encontró una cuenta nueva, que recorre el plano con el ancho de una persona y dice en un segundo a qué cuartos no se llega. Otra cuenta mira, puerta por puerta, cuánto paso dejan los muebles: la tarima de los presos tapaba media puerta, y la rueca de las mujeres, otra. Otra vez desaparecieron todos los muebles, porque un comentario en el medio de una línea anulaba el resto.

**Lo que cuesta.** Con ventana, en 1920 × 950, calidad Alta. Milisegundos por cuadro, promedio de dos pasadas:

| | Placa, antes | Placa, ahora | Hilo de dibujo, antes | Hilo de dibujo, ahora |
|---|---|---|---|---|
| En el medio de la plaza | 9,5 | 10,2 | 7,4 | 8,1 |
| Frente al Cabildo | 8,8 | 9,3 | 7,0 | 8,7 |

O sea que desde afuera cuesta algo: hasta 0,7 en la placa y 1,7 en el hilo, por los muebles y la gente que ahora hay atrás de la fachada.

| Adentro | Placa | Hilo de dibujo |
|---|---|---|
| Zaguán | 9,2 | 8,6 |
| Guardia | 12,5 | 10,8 |
| Patio | 9,9 | 12,4 |
| Sala Capitular | 12,5 | 10,0 |
| Balcón | 11,2 | 10,5 |

Todo va a 60 cuadros por segundo. El patio dio 54 en una pasada, y 60 en la anterior y en la siguiente.

La visita baja unos 6,5 MB más, y otros 3,2 de los muebles de la pulpería, que se comparten. Calcular la luz de los cuatro momentos lleva unos cinco minutos.

## 88. Una gallina que corre

Facundo eligió en Sketchfab una gallina que camina, corre y aletea, para cambiar la de siempre. Por ahora está solo en [la página de prototipos](../prototipos/index.html), para que la mire.

![Un grupo en la página: las hay marrones, negras, blancas y coloradas](devlog/88-gallina.jpg)

- **Tamaño.** El modelo mide 48 cm de alto. Lo llevamos a 35, lo que mide una gallina parada.
- **No picoteaba.** El archivo trae una sola tira de 7,6 segundos: salta, se cae muerta, camina, corre aleteando y corre con las alas plegadas. El picoteo lo hicimos girando sus huesos: se inclina el cuerpo, se dobla el cuello y los pies quedan clavados. También le hicimos la pose quieta. Cambia la cabeza de golpe y la deja fija, como las de verdad.
- **Cuatro colores con un solo modelo.** La malla dice qué partes son plumas, así la cresta, el pico y las patas no cambian.
- **El gallo se va.** No había uno que le hiciera juego.

**Lo que salió mal.** Facundo vio que al caminar pegaba un salto. La caminata se repite cada 30 cuadros, y yo había controlado que la última pose coincidiera con la primera: la diferencia era de 0,16 mm. Pero lo que se cortaba era el envión. El cuerpo venía bajando y en un cuadro pasaba a subir. En mitad del paso ese mismo cambio se reparte en varios cuadros, y por eso ahí no se nota. Corriendo, además, la cabeza saltaba 2 cm.

El arreglo suaviza los cuadros de alrededor de esa costura. En la caminata, el cambio brusco del cuerpo bajó de 7,1 a 1,9 mm.

**Lo aprendido:** para que un movimiento se repita bien no alcanza con que cierre la pose, tiene que cerrar la velocidad. Ahora `prototipos/taller/revisa.mjs` lo controla en todos los animales: compara el cambio en la costura con el peor de los demás cuadros. Las versiones con el salto daban entre 2,3 y 2,9, y las arregladas dan menos de 1.

## 89. Las gallinas en bandada

Facundo quería ver, antes de llevarlo al juego, un grupo de gallinas que anda junto y se escapa cuando uno se acerca. Hicimos [un patio de rancho](../prototipos/gallinas.html) para caminarlo en primera persona, con 10, 20, 50 o 100 gallinas y hasta tres vecinos que pasan caminando. Lo probó y le gustó.

![Un paisano cruza el patio y las gallinas se abren; después vuelven a juntarse](devlog/89-bandada.jpg)

**Cómo es.** Cada gallina junta cuatro ganas: alejarse de la gente, no encimarse, ir para donde van las demás y no quedarse sola. Después prueba 16 rumbos y elige el que más se parece y no está tapado. Piensa diez veces por segundo, y se mueve en todos los cuadros. El paso va a la velocidad que lleva cada una, así las patas no patinan.

**Lo que salió mal.** La prueba sin navegador (`node pruebas/bandada.mjs`) dio todo bien de entrada: ninguna atravesaba nada ni se encimaba. Pero al dibujarlas desde arriba se veía raro: se abrían en un círculo perfecto alrededor de la persona, y si uno se quedaba quieto, volvían y lo rodeaban. Lo arreglamos así:
- cada una es más o menos miedosa, así no frenan todas en la misma raya;
- tiran para el lado donde está el grupo, y por eso se van juntas;
- si hay alguien donde estaban comiendo, se van a comer a otro lado.

![Desde arriba: la persona, en azul, entra al patio y dobla hacia el rincón. En verde las que caminan, en rojo las que corren](devlog/89-desde-arriba.png)

**Menos triángulos.** Con la página andando, Facundo vio que las gallinas llevaban demasiados. Dibujamos once versiones al tamaño exacto en que se ven a cada distancia, y nos quedamos con la más liviana que no se distingue de la entera:

| | Antes | Ahora |
|---|---|---|
| De cerca, hasta 3,8 m | 3.844 triángulos | 1.400 |
| A media distancia | 1.300, hasta 10,8 m | 500, hasta 8 m |
| De lejos | 500 | 200 |
| **100 gallinas en el patio** | 155.000 triángulos | 53.000 |
| **Lo que tarda la placa en dibujarlas** | 0,97 ms | **0,51 ms** |

Medido con la GTX 1650, en una ventana de 1982 × 1132 y con la misma vista, dos veces cada una e intercaladas (0,95 y 1,00 contra 0,56 y 0,46). Es la diferencia entre dibujar el patio con gallinas y sin ellas, e incluye sus sombras. El resto del patio tarda unos 3,2 ms.

Con 200 triángulos la cola quedaba como un alambre. Lo resolvimos diciéndole al programa que no toque seis puntas de la cola. La primera vez clavamos la cresta: en este esqueleto, el hueso que se llama «cola de caballo» es la cresta.

**Cuánto cuesta la cuenta.** Con 100 gallinas, menos de 0,1 ms por cuadro, y casi no pide memoria: unos 100 bytes por cuadro, que son números sueltos.

**Lo aprendido:** en un movimiento de grupo, los números dicen si algo está roto, pero no si parece de verdad. Hay que dibujarlo desde arriba y mirarlo.

## 90. Casas menos derechas

Facundo notó que las casas, el piso y las paredes estaban demasiado perfectos. La textura ya estaba gastada, con revoque caído y humedad. Lo que delataba era la forma: cada pared era un rectángulo exacto. Se probó en [una cuadra aparte](../prototipos/cuadra.html), de a una técnica por vez y con fotos, y él fue diciendo cuál sí y cuál no. Dos pasaron al juego.

![A la izquierda, antes. A la derecha, ahora. Abajo, una tapia](devlog/90-antes-y-despues.jpg)

**1. Paredes y techos torcidos** ([torcer.js](../mundo/ciudad/torcer.js)). Una sola cuenta dice cuántos centímetros se corre cada lugar de la ciudad. La usan la pared, la cornisa, la reja, el cartel y la casa de al lado, así que nada se despega de nada. Las tapias, que son de tierra, se tuercen más. Las iglesias y los edificios del rey quedan derechos. Cuánto se torcían de verdad no lo mide ninguna fuente: los centímetros son un supuesto ([ficha](referencias/paredes.md)).

**2. Cantos redondos** ([cantos.js](../mundo/ciudad/cantos.js)). No cambian la forma. A cada punto se le anota a qué distancia están los cantos de su cara, y cerca de uno la placa dobla la luz. La silueta sigue filosa, pero en un canto de 4 centímetros eso es 1 centímetro.

**Lo que no pasó.** Para sumar detalle sin triángulos se probaron el revoque caído hundido de verdad (paralaje), la sombra que hace ese relieve con el sol y la mugre en los rincones. A Facundo no le gustó ninguna de las tres, y se sacaron.

### Cómo entró en el juego

Una pared necesita puntos en el medio para poder doblarse, y partir toda la ciudad eran 2,7 millones de puntos: más que el resto del juego. Guardarlos hechos en un archivo tampoco servía, por lo mismo.

- **Lejos,** las casas son las de siempre, con cada punto corrido unos centímetros al cargar. No cuestan nada por cuadro. A más de 60 metros, lo que se pierde por no doblarlas mide más o menos un punto de la pantalla.
- **Cerca,** la manzana se cambia por una partida, que se dobla de verdad y tiene los cantos redondos. Hay como mucho cuatro a la vista.
- **Las arma otro hilo** ([manzana.js](../mundo/ciudad/manzana.js)), unos 50 milisegundos cada una. Empieza cuando uno está a 95 metros, así que llega antes de que haga falta. Escribe en una memoria que comparte con el hilo de dibujo, de 24 megas, que se reserva una vez y tiene lugar para nueve manzanas.
- **Se dibujan todas juntas,** un solo dibujo por material.

### Lo que salió mal

- **Cortar todo parejo era demasiado.** En el prototipo, cada medio metro, un triángulo se convertía en 59. Facundo pidió optimizar. Se contó en qué se iban, y nueve de cada diez eran de patios y medianeras que desde la calle no se ven. Ahora se cortan los frentes, y solo donde la pared se aparta más de 8 milímetros de una recta.
- **Las rejas salieron aplastadas.** El archivo trae los puntos en números enteros, y al moverlos ahí mismo se cortaban.
- **Los pedazos en que se dibuja la ciudad no eran manzanas.** El borde de cada pedazo pasaba por el medio de una manzana, así que dos casas pegadas podían quedar una en cada lado: una doblada y la otra no. Ahora el borde va por el medio de la calle, y ninguna casa toca a otra de otro pedazo.
- **La sombra se dibujaba entera en cada cuadro.** Las manzanas nuevas estaban marcadas como algo que se mueve. Ahora solo se rehace cuando aparece una.
- **Las tejas y las veredas tenían su propio programa en la placa** para torcerles la luz, y no se notaba. Usan el de siempre, y la carga se acorta.

### Lo que cuesta

Con ventana, en 1920 × 950, calidad Alta. Milisegundos por cuadro, promedio de dos vueltas de cada versión, intercaladas: main, nueva, nueva, main.

| | Placa, antes | Placa, ahora | Hilo de dibujo, antes | Hilo de dibujo, ahora | Triángulos, antes | Triángulos, ahora |
|---|---|---|---|---|---|---|
| En una calle | 11,6 | 12,5 | 7,7 | 8,9 | 949 mil | 1.022 mil |
| Pegado a una pared | 11,4 | 11,5 | 7,2 | 7,8 | 973 mil | 1.030 mil |
| En una esquina | 10,7 | 10,9 | 7,3 | 7,4 | 976 mil | 1.033 mil |
| La plaza | 11,8 | 11,7 | 9,3 | 9,2 | 1.412 mil | 1.417 mil |

Todo va a 60 cuadros por segundo. Una medición anterior, contra el main de un rato antes, había dado en la calle 0,5 más de placa y 0,4 más de hilo: la diferencia real está entre medio milisegundo y uno. Sale de los puntos nuevos y de la cuenta de los cantos. En la plaza no cambia nada, porque ahí no hay manzanas torcidas cerca.

- **Los triángulos.** De las cuatro manzanas de alrededor pasan de 26 a 73 mil, un 5 % de lo que se dibuja. El resto de la diferencia de la tabla es la gente, que no está siempre en el mismo lugar.
- **La carga** pasó de 40,9 a 42,6 segundos de promedio. Medio segundo es la cuenta de correr las casas y las rejas. Lo demás no se puede separar del ruido: entre dos vueltas del mismo main hubo 4,6 segundos de diferencia.
- **Al caminar no se traba.** Corriendo por una calle, los cuadros en que llega o se prende una manzana tardan 16,7 milisegundos, igual que los demás. El peor, 18,6.
- **El cambio a 60 metros no se nota.** Caminando de a 2 centímetros hacia una manzana que se prende adelante, el cuadro que más cambia es igual que antes: 8,4 % de la imagen contra 8,5 %. Es la gente que pasa (`saltos.mjs manzana`).

**Lo que queda sin explicar.** La prueba de sombras (`quietos.mjs`) falló una vez, en el Arco y corriendo: 1.438 puntos distintos sobre 4 millones. Se repitió la misma secuencia y no volvió a pasar: en total coincidieron 41 de 42 comparaciones, y en main 18 de 18. El juego rehace esa sombra cada cinco segundos, así que si pasa dura poco.

**Lo que no se hizo.** La física choca con las paredes derechas: son pocos centímetros. Las casas del campo también siguen derechas.

## 91. Las gallinas, en el juego

Facundo probó el patio, le gustó y pidió pasarlas al juego. La gallina nueva reemplaza a la de antes en todos lados, también a las que esperan atadas en el mercado. Ya no hay gallos.

![Una casa del campo con 34 gallinas: una se aparta y las demás picotean en la tierra pelada](devlog/91-casa-con-muchas.jpg)

**Dónde hay:**

| Lugar | Grupos | Gallinas |
|---|---|---|
| La plaza | 3 | 24 |
| El campo: casi la mitad de los ranchos, una de cada siete quintas y las pulperías | 342 | 3.471 |
| Los fondos de las casas del centro | 369 | 1.861 |

En la mayoría de las casas hay de 4 a 10, y en 74 del campo, de 16 a 34. Cuántas había por casa en 1806 no lo sabemos: es un supuesto, y se cambia en un solo renglón.

**De quién se escapan.** Del jugador, de la gente, de los animales más grandes que un gato y de las carretas que andan. Caminan más rápido cuanto más cerca está uno, y si está muy cerca corren un poco.

![En la plaza, un grupo suelto junto a la gente](devlog/91-plaza.jpg)

**Cómo entran tantas.** El juego tiene 160 cuerpos de gallina, que se mudan. Cuando uno llega a 122 m de una casa, un grupo se acomoda ahí, y recién a los 115 m se empieza a dibujar: por eso nunca se las ve aparecer. Cada grupo lleva un mapita de su patio, en cuadraditos de 25 cm, con lo que se puede pisar. Sale de la misma lista de cercos, postes y troncos que frena al jugador.

![Un rancho: donde andan las gallinas no crece el pasto](devlog/91-rancho.jpg)

**Cada cuánto deciden.** Facundo preguntó por qué tenían que pensar en todos los cuadros. Ya no lo hacían: decidían diez veces por segundo. Probamos con menos, y con tres se portan igual y la cuenta cuesta la mitad. Ahora es una perilla, en el panel, en «Animales». Cada una tiene su propio reloj, así que no piensan todas a la vez: con 100 gallinas, en cada cuadro deciden unas 5. La única excepción es la que tiene a alguien encima, que decide diez veces por segundo. Con tres, al que las corría lo dejaban llegar a 28 cm.

| 100 gallinas, milisegundos por cuadro | Diez veces por segundo | Tres |
|---|---|---|
| Las cuentas de la bandada | 0,069 a 0,109 | 0,035 a 0,052 |

**Lo que salió mal:**
- **El pasto las tapaba.** En los ranchos llega a la cintura, y de las gallinas no se veía nada. Ahora donde andan hay tierra pelada, que además es lo que pasa en un gallinero de verdad.
- **Las casas del centro no tenían paredes para ellas.** El mapa de lo que se puede pisar llega hasta el borde de la plaza, y casi todos los fondos quedan afuera. Ahora, al cargar, se cortan las paredes de la ciudad a 25 cm del piso y se guardan las líneas: tarda 83 ms una sola vez.
- **Atravesaban los postes de los parrales.** La física los recibe en una lista aparte, que las gallinas no miraban. Lo encontró la prueba que compara los lugares que pisaron con las paredes de la física.
- **Dos posiciones adentro de una pared,** en medio millón. La cuenta se hacía con muchos decimales, decía «se puede» y al guardarla se redondeaba para el otro lado. Ahora se redondea antes de preguntar.
- **La cresta quedaba rosa fuerte** con la luz del juego. La volvimos roja en la foto del modelo.
- **Las fotos de la plaza salían negras.** El juego andaba bien: el error era de la prueba. Ahí la altura del piso da «menos cero», y el navegador no devuelve ese número. La cámara quedaba en ningún lado.

**Cómo se probó.** `node pruebas/gallinas.mjs` visita la plaza, 38 casas del campo y 30 fondos del centro, y en cada lugar persigue a las gallinas durante 45 segundos. Ninguna se metió en una pared, un cerco ni un poste, todas corrieron, y ninguna salió de su patio. En nueve lugares se comparó además con las paredes de la física: de unas mil posiciones, ninguna adentro de algo.

**Velocidad.** Cada lugar se midió dos veces antes y dos después, intercaladas: el mismo `main`, sin esto y con esto. Ventana de 1920 × 950, a la mañana y en calidad alta. El juego va igual.

| Cuadros por segundo | Antes | Ahora |
|---|---|---|
| El mercado | 71,3 y 72,1 | 74,6 y 73,6 |
| La casa con 34 gallinas | 127,1 y 131,9 | 129,8 y 127,5 |
| Donde más casas hay juntas: 159 gallinas cerca | 109,2 y 107,7 | 109,9 y 107,3 |
| El fondo de una casa del centro | 101,8 y 107,1 | 108,1 y 109,7 |

En el hilo de dibujo, mover animales y gente tarda 0,15 ms más donde hay 159 gallinas (de 0,81 a 0,96), y en los demás lugares, lo mismo o menos. La cuenta de la bandada, con 76 gallinas, es de 0,02 ms.

## 92. Las reglas, en un solo lugar

Las reglas de trabajo estaban repartidas entre el handoff, el plan y la costumbre. Facundo las dictó todas juntas y ahora están en [CLAUDE.md](../CLAUDE.md), que se lee solo al empezar cada sesión.

- **El código** no le da trabajo al recolector de basura, usa typed arrays, comparte memoria entre hilos en vez de copiar, y trae precalculado todo lo que se pueda.
- **La velocidad se mide.** Nada es más rápido hasta tener los números de antes y de después.
- **La historia se investiga,** y queda escrito de dónde sale cada decisión. Si solo hay descripciones, se le piden imágenes de referencia a Gemini, que ayudan con el aspecto pero no prueban nada.
- **El juego no va a andar en celulares.** Pedía demasiada optimización. Por eso salió del backlog la prueba de los túneles en un teléfono. La interfaz sí se adapta a distintas pantallas.

## 93. Los ranchos del campo

En el campo había 585 ranchos y eran dos: uno de barro y uno encalado, estirados para llenar cada lugar. Facundo pidió un prototipo suelto con casas de campo bajadas de Sketchfab, realistas, y que mostraran también la desigualdad: gente en casas semidestruidas, con basura, leña y piedras alrededor. Le gustó, y pidió llevarlo al campo.

![Un rancho de palos y barro, uno de techo alto con su leña y una tapera, en el bajo](devlog/93-ranchos.jpg)

**De los escaneos quedó la piel.** Los modelos enteros no servían: pesaban demasiado, traían pegado el piso del lugar donde los escanearon y parecían puestos ahí, no que estuvieran hace décadas. De uno salió la foto de la paja, de otro la del adobe, y de un tercero un techo. Las paredes, los palos, las puertas y los techos los arma un programa con unos números: largo, cuánto está gastado, si tiene galería, si se le cayó una punta. El mismo archivo arma el prototipo y el juego.

**Son doce, en cinco clases.** De cada cien, 13 están cuidados, con cal y galería; 44 son comunes; 30 son pobres, con un cuero de puerta y un palo que sostiene la pared; 6 se están cayendo y 7 son taperas, que ya no tienen techo. Cuántos hay de cada clase es un supuesto: no encontramos un censo que lo diga. Ninguno tiene vidrio. Se estiran como mucho un 12 %, así la puerta siempre tiene el tamaño de una puerta, y cada uno tiene su tono de barro y de paja.

**Lo que los rodea.** La leña apilada contra el costado, los tocones de lo que se taló y, en los más pobres, una calavera de vaca, piedras y leños tirados. En las taperas se puede entrar, y ahí no vive nadie: no hay gente, ni horno, ni vela de noche.

![De noche](devlog/93-noche.jpg)

**Lo que cuesta.** Cada rancho tiene tres mallas: la de cerca, hasta 28 metros, tiene entre 8.000 y 24.000 triángulos; la del medio, hasta 80, unos 3.500; la de lejos, unos 1.000. Un rancho entero es un solo dibujo, con un solo material: antes eran cuatro. Las mallas no se bajan: se arman al cargar, en menos de un segundo. Se bajan 3,8 MB de fotos, el techo y la leña, y se fueron 0,4 de los ranchos viejos. Falta medir los cuadros por segundo en una computadora con placa de video.

**Lo que salió mal.** La galería sale dos metros para adelante, y en siete casas el cerco de tunas o la tapia le pasaba por adentro: el campo contaba la casa sin la galería. Ahora la cuenta. Se encontró revisando las 585 casas con un script, no mirando fotos. Con el mismo método se probaron las puertas: se entra en las 34 taperas, y los otros 551 ranchos cierran el paso. Las gallinas (capítulo 91) tampoco van a las taperas, y donde hay galería andan delante de ella.

## 94. Las quintas, casa por casa

Facundo encontró una copia mucho mejor del plano del que salió nuestro mapa: en color, de 2400 puntos de ancho en vez de 1024. En la copia vieja una casa era un punto borroso. Se sabía dónde estaba, más o menos, y la medida se sorteaba. En la nueva se ve la forma de cada una, y muchas son en L, sobre la esquina.

![El plano, el mapa de antes y el de ahora, en las quintas del sudoeste. En rojo, las casas calcadas](devlog/94-plano.jpg)

**Un programa las busca en el plano.** `mundo/mapa/calcar_casas.py` borra los surcos y los cercos, que son líneas finas, y deja las manchas gruesas. A cada mancha le prueba tres formas, una caja, una L y una U, y se queda con la que mejor la tapa. Encontró 1.561. De esas entran al juego 1.208, contra 570 de antes: las demás caían en el bañado del sur, en la orilla, en la barranca, en una plaza, encima de un camino o en partes que se hicieron a mano. Hay 194 en L, en U o con patio.

![El mismo lugar, antes y después](devlog/94-antes-y-despues.jpg)

**Una casa de varias alas es una sola casa.** Las alas comparten el color, el alto y el techo. Donde se juntan no hay pared, y en los techos de tejas la cumbrera de una entra en la otra, como en una limahoya de verdad. El corredor mira al patio, hay ventanas a los dos lados y el patio es de tierra pisada, sin sembrar. La que el plano dibuja sobre la vereda va justo en la línea de la calle.

![Una casa en U, y el patio de una en L](devlog/94-casas.jpg)

**Qué es dato y qué no** está en [quintas.md](referencias/quintas.md). El lugar y la forma salen del plano. Las medidas son un supuesto, porque el trazo agranda el dibujo, y también cuáles eran ranchos. Donde el plano no dibuja casas, el juego ya no inventa una.

**Lo que salió mal.**
- En el informe dije que sobraban entre 40 y 60 tramos de calle entre quintas, porque este plano no los dibuja. Cuando Facundo subió el de Giannini, de 1805, resultó que casi todos estaban ahí, y también en el de Cerviño. No se sacó ninguna. Que falte algo en un solo plano no prueba nada.
- El giro de las casas inclinadas estaba al revés: el mapa gira para un lado y three.js para el otro. En las calcadas quedó bien; en las inventadas del campo sigue como estaba, para no moverlas.
- Las primeras casas en U tenían la huerta sembrada en el medio del patio, y la pared que da al patio era un paredón de 60 metros con una sola puerta.
- Cambiar una casa movía el azar de todo lo demás, y se resembraba el campo entero. Ahora cada manzana tiene su propio azar, y lo de afuera de la ciudad arranca siempre del mismo. Los cultivos de las manzanas de quintas sí cambiaron, esta única vez.

**Lo que cuesta,** contado sin placa de video:

| | Antes | Ahora |
|---|---|---|
| Casas de material en el campo | 628 | 1.345 (cada ala cuenta como una) |
| Ranchos | 550 | 701 |
| Triángulos de todas las casas de material | 157.302 | 587.590 |
| Armarlas al cargar (Node, dos veces cada una) | 97 y 94 ms | 337 y 343 ms |
| Triángulos de la vista de la foto de arriba | 373.340 | 503.724 |
| Dibujos de esa vista | 150 | 156 |

Son más casas y con más ventanas. En memoria serían unos 40 MB más de puntos, por cuenta y no por medida. **Faltan los cuadros por segundo en una computadora con placa de video** (tarea 107). Si pesa mucho, lo primero es una versión sin rejas ni tableros para las casas lejanas.

A Facundo le gustaron: "están geniales las quintas nuevas". Se mira en [/prototipos/quintas.html](../prototipos/quintas.html), con un botón para ver cómo era antes. `pruebas/alas.mjs` tira 204.206 rayos contra las casas de varias alas: no hay huecos ni alas sueltas.

## 95. Qué había en cada manzana

Facundo pidió cruzar censos, registros y diarios para saber qué había en cada casa de la ciudad, y un mapa propio que lo diga. Está en [`prototipos/manzanas/`](../prototipos/manzanas/), con las mismas manzanas y coordenadas del juego. Nada de esto entró en el juego.

![El mapa con los padrones cargados](devlog/95-manzanas.jpg)

**Primera vuelta.** Desde la nube no se podía bajar el padrón entero: 22 comercios y casas, y 12 manzanas de 111 con algo. Facundo subió los dos textos completos.

**Segunda vuelta.**

| | Cantidad |
|---|---|
| Negocios y talleres con la manzana documentada | 104 |
| Aproximados | 52 |
| Supuestos: existieron, el lugar lo elegimos | 100 |
| Manzanas con al menos uno que no es supuesto | 49 de 114 |
| Oficios de 1778, con la cuadra estimada | 152 |

- **Lo mejor que apareció:** los padrones de extranjeros de 1804, 1807 y 1809 anotan la manzana, y a veces la vereda y el dueño de casa. Dos relojeros en la misma manzana, tres plateros en los cuartos de los Niños Expósitos, dos figones frente al río.
- **Lo que no dicen:** los negocios de españoles y criollos. El mapa exagera lo extranjero.
- **Lo que costó:** cada alcalde numeraba sus manzanas a su manera. Se ordenaron con los edificios que nombran adentro. Hay tres números que no cierran.
- **El de 1778:** el lector mezcló las columnas y separó nombres de oficios. Se estimó la cuadra por el orden de la lista. Tres lugares conocidos cayeron en la cuadra correcta.
- **Los supuestos:** Facundo pidió que les eligiéramos lugar a los que se sabe que existían. Van con línea de puntos y cada uno dice el criterio. 59 son pulperías sin nombre.
- **Para las fachadas:** `negocios.json` trae rubro, dueño, posición, a qué lado mira la puerta y cómo mostraban la mercadería. Sigue sin aparecer el texto de un cartel de 1806.

- **Después del capítulo 96:** al mover las Capuchinas, Santa Catalina y otros lugares, algunos negocios quedaron encima de un atrio o de un edificio. Ahora los que caen ahí se corren solos por la misma vereda. El herrero Egans pasó a la manzana de al lado y a aproximado.

Las fuentes, las deducciones y las dudas están en [comercios-por-manzana.md](referencias/comercios-por-manzana.md).

## 96. Iglesias y plazas, en su manzana

Las iglesias y los huecos de afuera del centro estaban puestos por la esquina donde hoy están o estuvieron, de memoria. Al ponerlos encima de los planos de época, muchos caían enfrente, o a una cuadra. Se movieron trece y se sumaron tres que faltaban: el hospital de los Betlemitas, la plaza de la Concepción y la Plaza Nueva.

![San Telmo y la plaza de Monserrat, en tres planos y en el mapa. En rojo, las iglesias y los conventos](devlog/96-plano.jpg)

**El plano bueno llegó a mitad de camino.** El trabajo se hizo con un dibujo del plano de Giannini publicado en un diario, que alcanzaba para saber la manzana y nada más. Facundo encontró después la copia manuscrita, a color, de 1805: 5.161 puntos de ancho y 52 lugares numerados. Confirmó todos los cambios de manzana, y agregó el contorno de los mataderos del sur con sus tres casillas.

![San Telmo, Monserrat, San Miguel, Santa Catalina, la Casa de Ejercicios y la Plaza Nueva](devlog/96-lugares.jpg)

**Qué cambió, además del lugar:**
- **Cada iglesia mira a su calle.** Las del campo miraban siempre al este o al sur. Ahora el mapa lo dice (`hacia`).
- **Seis tienen atrio.** En los planos es una muesca en la manzana. Ahí no va ninguna casa, tapia ni fondo.
- **Los conventos y hospitales tienen patio.** Antes eran un bloque macizo, o una iglesia de 60 metros de ancho. Son cuatro alas alrededor de un patio, con las casas de las quintas.
- **Una plaza puede ocupar media manzana,** y la otra mitad tiene casas que dan a la plaza.

Las fuentes, y qué es supuesto, en [lugares.md](referencias/lugares.md). Se mira en [/prototipos/lugares.html](../prototipos/lugares.html): quince lugares, cada uno con sus planos.

**Lo que salió mal.** La primera vez, el centro de la plaza de Monserrat caía justo dentro de la plaza, y el mapa dejaba la manzana entera sin casas. Y en la esquina del atrio de las Capuchinas quedaba un poste blanco de 3,6 metros: era el relleno que tapa las rendijas entre dos casas. Apareció otro igual en San Miguel al abrir el juego entero: al lado de un atrio ya no va relleno.

**Lo que cuesta,** contado sin placa de video: las casas de material del campo pasan de 1.345 a 1.349, los ranchos de 701 a 714 y los triángulos de 587.590 a 606.652 (3 % más). `pruebas/huecos.mjs` (1.942 casas) y `pruebas/alas.mjs` (196 casas de varias alas) no encuentran huecos. Los cuadros por segundo siguen sin medir (tarea 107).

## 97. El ombú

Facundo preguntó si no había árboles altos, de 50 metros, como los que ve hoy en el campo. No había: esas cortinas de eucaliptos se plantaron después. Lo que se veía de lejos en 1806 era el ombú, y "el faro de las pampas" le decían. Hudson recuerda una fila que se veía a diez millas. Las fuentes están en [ombues.md](referencias/ombues.md).

El juego ya tenía ombúes, pero no se notaban: eran dos modelos parecidos a un árbol cualquiera, de 11 a 16 metros, y en algunos lugares había uno cada 20 metros.

**Uno solo, y lo eligió él.** Vio los dos que había y uno nuevo, al lado de una persona, y se quedó con el nuevo.

![Los dos de antes, el nuevo, y el pie del nuevo](devlog/97-tres.jpg)

**Cómo está hecho.** `mundo/oeste/taller/ombues.mjs` lo arma en menos de diez segundos, sin navegador:
1. Se reparten 1.700 puntos en la forma de la copa y las ramas crecen hacia ellos, cada punto tirando de la rama que tiene más cerca. El grosor de cada rama sale de las que lleva.
2. La base, las raíces y los troncos se funden en una sola superficie, sin juntas entre uno y otro.
3. Las hojas son las mismas ramitas que usaban los otros ombúes.

**Uno cada varios cientos de metros,** como pidió. Son 151, a más de 380 metros uno del otro. Los elige un programa, que los prefiere al borde de un camino, cerca de una casa o en una loma, y que revisa que la copa no se meta en un techo ni en otro árbol. Corre solo con `npm run oeste`. La Alameda conserva su hilera de ombúes chicos, porque está contada.

![El mismo lugar, al lado de los corrales de Miserere, antes y ahora](devlog/97-antes-y-ahora.jpg)

**Lo que salió mal.**
- El primer árbol salió sin tronco ni raíces: una cuenta daba un número roto en la punta de cada raíz y borraba todo lo grueso.
- Con la luz del juego las hojas quedaban casi amarillas, y a los 120 metros, donde el árbol pasa a ser una foto, se volvía verde de golpe. Se corrigieron los dos colores mirándolos en el mismo lugar.
- Entre que se hizo y que se publicó, las iglesias cambiaron de manzana y un ombú quedó encima de un tocón. Se volvieron a elegir los lugares: cambiaron diez, y quedaron 151. Cada vez que cambie el mapa hay que correr `node mundo/oeste/taller/ubicar_ombues.mjs --revisa`.
- La primera vez el programa no prefería los caminos: la distancia al camino deja de contar a los 30 metros, y todo lo lejano le parecía "al borde".

**Lo que cuesta,** contado sin placa de video:

| | Antes | Ahora |
|---|---|---|
| Triángulos de un ombú, de cerca | 11.528 | 28.900 |
| A media distancia | 1.734 | 5.676 |
| Una vista con el ombú a 38 m (Miserere) | 548.191 | 586.911 |
| Una vista con uno a 120 m | 722.927 | 722.945 |
| `modelos.bin` | 2,40 MB | 2,62 MB |

**Faltan los milisegundos en una computadora con placa de video** (tarea 110).

![Un rancho al atardecer](devlog/97-rancho.jpg)

## 98. El bajo, del Retiro a la Recoleta

Entre la barranca y el río, al norte, había un camino junto al agua y nada más. Los planos muestran otra cosa: una fila de quintas al pie de la barranca, un camino que las bordea y calles que bajan hasta él. Facundo aprobó la propuesta ("sí, hacé todas").

![La misma zona en los planos de c. 1800, 1805 y 1814, y en el mapa del juego. En rojo, lo nuevo](devlog/98-plano.jpg)

**Qué se puso:** el camino al pie, siete bajadas, siete quintas con su cerco, dos montes en la barranca y tres casas del plano que se habían quedado afuera: una en el pajonal y dos en el filo. Las fuentes y lo supuesto, en [bajo.md](referencias/bajo.md). Se mira en [/prototipos/bajo.html](../prototipos/bajo.html).

![El camino del pie, una quinta, el pajonal y la barranca con los Recoletos](devlog/98-bajo.jpg)

**Lo que salió mal:**
- **El camino no se veía.** Primero iba por el medio de la franja vacía del plano de c. 1800, a 45 metros de las quintas, y se perdía en el campo. El plano de 1805 lo dibuja pegado a los cercos. Ahí quedó, y los cercos lo marcan.
- **Crecían totoras adentro de las quintas.** El juego las ponía en toda la tierra baja. Ahora, en lo sembrado, no. También cambia en las quintas de Barracas.
- **Las dos casas del filo caían en la pendiente,** porque el borde del juego pasa más al oeste que el del plano. Se corrieron 24 y 44 metros tierra adentro.

**Lo que cuesta,** contado sin placa de video: los triángulos de las casas del campo pasan de 606.652 a 611.764 (0,8 % más) y las plantas, de 205.293 a 206.455. `pruebas/huecos.mjs` y `pruebas/alas.mjs` (197 casas de varias alas) no encuentran huecos. En el juego entero se camina por el camino, una bajada y el filo sin errores. Falta medir los cuadros por segundo con placa de video.

## 99. Los negocios, desde la calle

Facundo pidió las fachadas de las tiendas de la ciudad, "si tenían carteles o letreros", y que primero fueran un prototipo. Hay once, en una cuadra del centro, en [/prototipos/tiendas.html](../prototipos/tiendas.html). (Ya están en el juego: [capítulo 103](#103-los-negocios-en-la-ciudad). El número salta al 99 para dejarles lugar a los pedidos de cambio que estaban abiertos.)

![Nueve de los once](devlog/99-nueve.jpg)

**¿Tenían letreros?** No apareció el texto de ninguno de 1806. Un negocio se reconocía por lo que colgaba o dejaba a la vista. Los primeros letreros escritos que aparecen son de los artesanos ingleses de la década de 1820. Qué es dato y qué es supuesto está en [tiendas.md](referencias/tiendas.md): en cinco de los once, todo lo que se ve afuera es supuesto. Facundo vio las dos versiones y eligió **con letreros**, para que cada negocio se reconozca. La página arranca así y un botón los saca.

![La misma tienda, sin letrero y con letrero](devlog/99-letreros.jpg)

**Cómo está hecho.**
- Un negocio es un solo dato, `tienda: 'telas'`, en una casa del mapa. `casas.js` le abre un hueco en la pared al lado de la puerta de la casa, sin ventana ni zócalo, y deja anotado dónde va el local. La página escribe ese dato en su copia del mapa; en `mapa.json` no hay ninguno.
- La pulpería y la botica van en la punta de la casa, con una puerta a cada calle. La pulpería, con el poste de madera que sostiene los dos dinteles.
- Los locales vienen horneados: `armar.mjs` hace las formas y calcula cuánto cielo ve cada punto, así el cuarto se oscurece hacia el fondo sin ninguna luz nueva. `pinta.mjs` dibuja todas las telas, cueros, lomos de libro y letreros en una sola imagen. Los barriles, cajones, botijas y bancos son los escaneados de la pulpería.
- Los letreros son una malla aparte: si no van, no se dibujan.

![La pulpería, sin letrero y con letrero](devlog/99-pulperia.jpg)

**Lo que salió mal.**
- Las puertas abrían hacia la vereda y tapaban la mercadería: el giro tenía el signo al revés.
- En la esquina aparecía un pilar blanco delante del poste. No era del local: es el relleno que cierra la manzana donde a las casas les falta un pedazo para llegar a la punta. Ahora no va donde hay un negocio de esquina.
- Por la puerta del costado se veía una pared blanca: al cuarto de esquina le faltaba el segundo hueco.
- Los ajos escaneados, de cerca, eran un bollo de papel. Se hicieron de nuevo, trenzados de a tres.
- La primera versión de la pulpería pesaba 99.000 triángulos, por las botijas escaneadas de los estantes. Las del fondo ahora son torneadas.

**Lo que cuesta,** contado sin placa de video:

| | |
|---|---|
| Triángulos de cada local | de 5.040 (librería) a 31.464 (zapatería) |
| Dibujos de cada clase de negocio | 3 o 4 con el letrero, más las sombras, sin importar cuántos haya de esa clase |
| Archivos | 5,8 MB las formas y 1,2 MB las imágenes |
| Hornear todo | 17 segundos con cuatro hilos |
| La ciudad del juego, sin negocios | Idéntica: las 1.918 casas dan la misma suma antes y después del cambio |

**Falta medir los cuadros por segundo en una computadora con placa de video.** Con los 256 negocios de la lista, sin una versión para lejos, serían casi 5 millones de triángulos: antes de pasarlo al juego hay que hacerla. También falta la puerta cerrada de noche, que la gente choque contra los mostradores, y seis rubros (tarea 111).

## 100. Los cactus, iguales de cerca y de lejos

Facundo: "los cactus, cuando me alejo cambian de forma. está bien que se reemplacen por modelos de menos triángulos, pero tienen que lucir igual". Tenía razón, y no era un detalle: a los 19 metros el cerco de tuna se cambiaba por **otra planta**.

![El mismo cerco de tuna, antes y ahora, a 16, 25 y 50 metros](devlog/100-tuna.jpg)

**Qué pasaba.** Eran tres cosas distintas:

- **La tuna.** La versión simple se había sorteado aparte: 61 pencas contra 231, y 27 cm más baja. Tapaba el 63 % de lo que tapa la entera, y su luz era un tercio más baja.
- **La pita.** Para aligerarla se le sacaban hojas: 117 de cerca, 84 a media distancia y 48 de lejos. Además, las de lejos quedaban casi blancas.
- **La foto,** que reemplaza a los dos pasando los 120 metros. Estaba iluminada como si fuera la copa redonda de un árbol, así que cada tramo de tres metros tenía una mitad clara y otra oscura. Tampoco respetaba que unos tramos son más altos que otros, y a la tuna le cambiaba el color de tramo en tramo.

**Qué se hizo.** La regla nueva es que de lejos está la planta entera, con cada parte más simple:

- **La tuna** tiene siempre las mismas 231 pencas, en el mismo lugar. Cambia cuántos triángulos lleva cada una: 42 de cerca, 12 a media distancia y 4 de lejos. Las hace `mundo/oeste/taller/tunas.js`.
- **La pita** conserva todas las hojas, como ya se hacía con las plantas bajas. La hoja de lejos tiene una sola cara, la de abajo, que es la que se ve.
- **La foto** de un cerco ya no lleva la luz redonda, y tiene el alto y el tono de su tramo.
- **A cuántos metros cambia cada planta** está ahora en una sola tabla, `HASTA`, en `campo.js`. Antes estaba repartido en `oeste.js`.

![Lo mismo con la pita, a 11, 20 y 35 metros](devlog/100-pita.jpg)

**Los números,** cada versión comparada con la planta entera, vista de costado (`pruebas/siluetas.mjs`):

| Cerco | Versión | Triángulos | Tapa | Luz |
|---|---|---|---|---|
| Tuna | Entera | 9.702 | 100 % | 100 % |
| | Lejos, antes (desde 19 m) | 732 | 63 % | 67 % |
| | Medio, ahora (desde 13 m) | 2.772 | 100 % | 96 % |
| | Lejos, ahora (desde 40 m) | 924 | 100 % | 92 % |
| Pita | Medio, antes | 2.835 | 96 % | 95 % |
| | Lejos, antes | 273 | 78 % | 241 % |
| | Medio, ahora (desde 7 m) | 3.507 | 98 % | 106 % |
| | Lejos, ahora (desde 24 m) | 755 | 97 % | 98 % |

**Lo que cuesta en la placa** (ventana a la vista, 1920 × 922, calidad alta, los dos peores lugares del campo, tres vueltas de cada versión, intercaladas):

| | Antes | Ahora |
|---|---|---|
| Donde hay más tuna: cercos y árboles | 2,42 a 2,84 ms | 2,47 a 2,59 ms |
| Ahí mismo, la escena entera | 7,68 a 8,34 ms | 7,69 a 7,85 ms |
| Ahí mismo, triángulos de cercos y árboles | 503.155 | 547.723 |
| Donde hay más pita: cercos y árboles | 3,23 a 3,49 ms | 3,52 a 3,65 ms |
| Ahí mismo, la escena entera | 9,28 a 9,59 ms | 9,24 a 9,86 ms |
| Ahí mismo, triángulos de cercos y árboles | 407.760 | 491.698 |
| Lo que baja el juego | 105,49 MB | 104,95 MB |

Con la tuna no se nota diferencia. Con la pita, en el peor lugar, es un cuarto de milisegundo más, y se repitió en todas las vueltas. Hubo una cuarta vuelta de "antes", la primera de todas, que se descartó: dio más lento todo, también las sombras, que no cambiaron (4,56 ms contra 2,25 a 3,34 en las otras).

**Lo que salió mal.**
- La primera pita de lejos quedó blanquecina. Había dejado la cara de arriba de las hojas, y mi programa para comparar no lo vio, porque daba vuelta la luz en una planta que en el juego no la da vuelta. Se corrigió el programa y se dejó la cara de abajo.
- La primera explicación de por qué el cerco se veía marrón desde lejos, que era el color de cada tramo, estaba incompleta. Lo que más pesaba era la luz redonda.
- El taller completo (`taller.js`) se cambió para usar la tuna nueva, pero no se volvió a correr entero: necesita EZ-Tree. `tunas.mjs` rehace solo la tuna, y las otras 59 mallas de `modelos.bin` quedaron iguales byte por byte.

**Los árboles tienen el mismo problema** (tarea 62) y no se tocaron. Se mira en [/prototipos/cercos.html](../prototipos/cercos.html): dos cercos, como era antes y como es ahora, y la cámara se aleja sola y vuelve.

La primera versión de esa página no se entendía. Tenía tres cercos, una casilla que decía "catalejo" y ninguna pista de qué mirar. Facundo: "no me doy cuenta qué mirar". Una página de prueba tiene que decir arriba de todo qué hay que mirar y qué tendría que pasar.

A Facundo le gustó: "está perfecto, metelo". Entró al juego el 2/1/2027.

## 101. Calles de árboles

Los planos de 1805 y de 1814 dibujan hileras de árboles en la calle Larga de Barracas, en una calle que va de ahí al Riachuelo y en tres quintas grandes. En el juego no había ninguna. Ahora están las cinco: 467 árboles.

![Cada una en el plano y en el mapa del juego. En rojo, lo nuevo](devlog/101-plano.jpg)

![La calle Larga, la quinta de la doble hilera, la de las cuatro calles y la del Riachuelo](devlog/101-arboledas.jpg)

**Cómo está hecho.** Cada una es una línea en `ARBOLEDAS`, en `mundo/mapa/mapa.js`, con la especie y cada cuántos metros va un árbol. No hay modelos nuevos: son el naranjo y el sauce que ya estaban. Los árboles no van donde hay una casa, un camino o agua. Las fuentes y lo supuesto, sobre todo qué árboles eran, en [arboledas.md](referencias/arboledas.md). Se mira en [/prototipos/arboledas.html](../prototipos/arboledas.html).

**Lo que salió mal:**
- **Con las hileras solas no parecía una calle.** Era un pastizal con árboles a los lados. Se agregó la huella por el medio, y se partieron los sembrados que la cruzaban.
- **En la calle Larga los sauces caían sobre el cerco de tuna.** Se acercaron un metro y medio al camino.

**Lo que cuesta,** contado sin placa de video y comparado con el capítulo 98: las plantas pasan de 206.455 a 207.816 y los triángulos de las casas, de 611.764 a 612.410. Las pruebas de paredes no encuentran huecos. En el juego entero se camina por tres de ellas sin errores. Falta medir los cuadros por segundo con placa de video.

## 102. El nombre, y las fotos mientras carga

Facundo: "el juego quiero q se llame La Reconquista: Buenos Aires 1806. y que durante el loading pasen varias imagenes que tengamos prerenderizadas con super buena calidad: del cabildo de noche. del campo al atardecer, gallinas, etc". Las mismas fotos van en el README.

**El nombre** cambió en la pestaña, en la pantalla de carga, arriba a la izquierda al jugar, en el README y en los documentos. La dirección de la página y la del repo siguen igual.

![La pantalla de carga, en el juego](devlog/102-pantalla.jpg)

**Cómo quedó la pantalla.** Una foto a pantalla completa, que se acerca muy despacio y cada seis segundos y medio se funde con la que sigue. Abajo, el nombre, qué se está haciendo ahora, qué muestra la foto, y una línea que se llena. Se fue la lista de once pasos, que tapaba media foto: se lee solo el que va. Cada visita empieza por la foto que sigue a la última que se vio.

**El título es un dibujo de 22 KB** (`prototipos/taller/titulo.mjs`), hecho con IM Fell DW Pica, una letra de imprenta antigua. Así se ve desde el primer instante, sin esperar a que baje la letra.

![Las trece](devlog/102-trece.jpg)

**De dónde salen las fotos.** Del juego, en serio: `pruebas/postales.mjs` lo abre en Chrome, pone la cámara en el lugar y a la hora, sube todos los ajustes por encima de lo que se usa jugando y guarda cada foto a 3840 × 2160. De cada lugar saca varias tomas, porque la gente y los animales se mueven, y se elige una. No se retocan. A cuatro se les recortó un borde.

Para llegar a trece se probaron más de cien encuadres en chico. La mejor fue suerte: en la segunda toma del Cabildo pasó un vecino con el farol por delante de la cámara. Esa es la tapa del README. En la pantalla de carga el título le caía justo encima, así que ahí va otra toma, sin nadie.

**Lo que salió mal.**
- Muchos lugares que andan bien caminando no aguantan una foto quieta: la pata de una vaca carneada en primer plano, una totora que de tan cerca parecía un ladrillo, un terrón como un papel doblado. Esas tres se arreglaron recortando.
- El fogón de Miserere quedó afuera: hay una calavera de vaca apoyada en la olla. Está así en el juego.
- También quedaron afuera el rancho con huerta (salía de espaldas) y la vereda norte de noche (demasiado oscura).
- Las tomas grandes pesan 16 MB cada una y no pasaban de una vez de Chrome a Node, que corta los mensajes de más de 4 MB. Van en pedazos de 2 MB.
- La prueba de la carga leía la lista de pasos de la pantalla. Como ya no está, ahora se los pide al programa. Esa prueba no se volvió a correr.

**Lo que pesa.** Cada foto va en dos tamaños: 2560 de ancho para pantallas grandes (de 110 a 465 KB) y 1920 para el resto (de 75 a 271 KB). Se baja solo la que se está por ver. Las del README son otras, de 1600.

**No se midió** si la carga tarda más que antes: Facundo pidió meterlo sin medir.

## 103. Los negocios, en la ciudad

Facundo vio las fachadas del capítulo 99 ("espectacular! me encanta!") y eligió que llevaran letrero. Ahora hay **186 negocios en la ciudad del juego**, de la lista de 256 del capítulo 95.

![Una tienda de telas, en el juego](devlog/103-telas.jpg)

**Dónde está cada uno.** `repartir.mjs` toma la lista y le busca a cada negocio la casa libre más cercana. Eligen primero los documentados y al final los supuestos, y las pulperías prefieren la esquina. La mitad quedó a menos de 4,5 m de su punto y nueve de cada diez, a menos de 15,5. El resultado es `lugares.json`, una línea por negocio: lugar, rubro, letrero y número en la lista. Si cambia el mapa o la lista se corre de nuevo, y después `npm run carteles`.

**Los que no están:**
- 37 en las manzanas de la plaza y la Recova. Esas casas no salen de `casas.js`: están en `plaza.glb`, y hay que abrirles el hueco en Blender.
- 24 en las orillas, donde el centro no tiene casas.
- 9 que no tenían un local propio a la calle o no se sabe cómo era: el médico, el arquitecto, el que vendía verdura.

**Seis rubros nuevos:** café, herrería, carpintería, hojalatería, panadería y una pulpería de una sola puerta para la mitad de la cuadra. Qué es dato y qué es supuesto en cada uno está en [tiendas.md](referencias/tiendas.md).

![Un café](devlog/103-cafe.jpg)

**De noche cierran:** la puerta queda cerrada y no hay nada colgado. Queda el letrero.

![Una tienda de telas cerrada, de noche](devlog/103-noche.jpg)

**De lejos son una foto.** Hasta 32 m se ve el local entero. De ahí a 430 m, una tarjeta: la foto de frente de ese negocio, en dos triángulos. Todas las tarjetas son un solo dibujo, y los letreros, otro. Las fotos se hornean con `tarjetas.mjs`.

![Una tienda a 36 metros: ya es la tarjeta](devlog/103-cuadra.jpg)

**Lo que salió mal.**
- Las tarjetas tenían la puerta beige. A la tarjeta le da el sol de lleno y al cuarto no, así que el interior se hornea a oscuras. Aun negro, de costado se veía gris, porque el plano reflejaba el cielo: se le sacó el reflejo.
- Las imágenes no cargaban en el juego y sí en el prototipo. El juego dibuja en un worker, donde no hay `document`, y el cargador de three.js lo necesita.
- Las puertas cerradas, de noche, eran un agujero negro. Se hornearon más claras.
- En una casa angosta la mercadería se metía en la del vecino. Ahora el local se corre hacia adentro.
- Al juntar lo último de `main`, la lista de negocios había movido varios. Se volvió a repartir y quedaron 186, uno menos.

**Lo que cuesta,** contado sin placa de video:

| | |
|---|---|
| Triángulos de los locales, parado en la puerta de uno | la mitad de las veces 31.318; lo más, 112.364 |
| Lo mismo, si no hubiera tarjetas | 3.312.022 |
| Casas con el hueco mal hecho (`pruebas/tiendas.mjs`) | 0 de 186 |
| Archivos | 7,3 MB las formas y 1,5 MB las imágenes |

**Falta medir los cuadros por segundo en una computadora con placa de video.** Lo demás que falta está en la tarea 111.

Facundo dijo que sí. Entró al juego el 2/1/2027.

## 104. Palomas y gaviotas en bandada

Facundo pidió llevar lo de las gallinas a las aves que vuelan: muchas palomas por la plaza y el puerto, gaviotas cerca del río, y un palomar en una quinta. Está en [una página aparte](../prototipos/palomas.html), con la plaza, los techos y la playa del juego. La probó, dijo «está excelente, metelo al juego», y reemplazan a las palomas y gaviotas que había. Primero va el prototipo; cómo pasaron al juego, al final.

![Una bandada en la plaza, cuando se levanta, en el aire y posada en la cornisa de la Recova](devlog/104-palomas.jpg)

**Cómo se portan.** Si uno camina, las palomas se corren. Si corre, se va toda la bandada, da unas vueltas y baja en otro lado: en el piso, en una cornisa o en un techo. Las gaviotas andan más separadas y no dejan llegar tan cerca. Cada tanto se levantan solas. De 12 bandadas que se cruzaron caminando, se fue una o ninguna; corriendo, las 12.

**Cómo saben dónde posarse.** Un programa (`npm run aves`) mira la plaza desde arriba, cada medio metro, y guarda qué tan alto es todo y 283 cornisas y techos donde entra una bandada. Tarda 17 segundos, una sola vez, y el archivo pesa 114 KB. Con ese mapa esquivan los edificios sin que el juego tenga que calcular choques.

![Un rato de vuelos, desde arriba. Cada color es una bandada](devlog/104-desde-arriba.png)

**El palomar.** Es una torre redonda, blanqueada, de dos cuerpos y con puerta de arco bajo. Está en una quinta del oeste, lejos de la casa, y tiene su bandada. De dónde sale cada cosa, y qué es supuesto, está en [la ficha](referencias/animales.md).

![El palomar, con las palomas en el borde](devlog/104-palomar.jpg)

**El picoteo.** El modelo de la paloma no traía ese movimiento, y el de la gaviota tampoco. Los hicimos nosotros: inclinan el cuerpo sobre las patas, que quedan quietas, bajan el cuello y dan picotazos de a dos o tres.

**Menos triángulos.**

| | Paloma, antes | Paloma, ahora | Gaviota, antes | Gaviota, ahora |
|---|---|---|---|---|
| De cerca | 3.500 | 1.800 | 4.500 | 2.200 |
| A media distancia | 1.000 | 700 | 1.300 | 800 |
| De lejos | 220 | 190 | 280 | 210 |

Las patas y la cola se achican aparte. Mezcladas con el resto, desaparecían.

### Lo que salió mal

- **Bajaban como en un ascensor.** Las pruebas daban todo bien, y lo vimos recién al mirar una bajada cuadro por cuadro. La cuenta que busca paredes adelante nunca las dejaba perder altura, así que llegaban altas y caían derecho. Ahora bajan en diagonal, y si están muy arriba dan una vuelta planeando. La prueba lo mide: antes, el 90 % de la bajada era casi vertical; ahora, el 0,3 %.
- **Atravesaban la baranda.** Las que venían del lado del techo cruzaban la reja y los jarrones para llegar a la cornisa. Ahora salen por arriba y entran de frente, desde la calle.
- **Una no bajaba nunca.** Quería llegar a una cornisa del Fuerte y daba la vuelta por encima del techo de al lado, que es más alto. Apareció en una de cada tres pruebas. Ahora la vuelta la dan del lado de la calle, y si en 12 segundos no pudieron, bajan derecho. Con siete pruebas distintas, cuatro de ellas de diez minutos, bajan todas.
- **Puntitos blancos en los bordes.** Al lado de una pluma negra, la placa calculaba un color por debajo de cero, y eso terminaba en blanco. Los de la cabeza venían de otro lado: a los animales les estábamos poniendo la luz rojiza que pasa por la piel de la gente. En seis fotos había 168 puntitos, y ahora no hay ninguno. El arreglo vale para todos los animales del juego.
- **Palomas verdes.** El verde brillante es del cuello, pero el modelo lo llevaba hasta la panza. Además sorteábamos el rojo, el verde y el azul de cada una por separado, y algunas salían verdosas enteras. Ahora se sortea qué tan clara es.
- **La página dibujaba 4 millones de triángulos,** porque mostraba enteras todas las rejas y puertas de la ciudad. Usa las mismas reglas que el juego, y son 1,2 millones.

### Lo que cuesta

Medido en la página, con ventana, la GTX 1650 y 1920 × 950. Milisegundos por cuadro, dos vueltas de cada una, ida y vuelta. Siempre a 60 cuadros por segundo:

| | Sin aves | 200 palomas y 28 gaviotas | 500 y 60 |
|---|---|---|---|
| La placa, en la plaza | 10,1 y 9,0 | 7,9 y 10,4 | 9,5 y 9,6 |
| La placa, frente a una cornisa con palomas | 9,3 y 8,6 | 9,0 y 8,8 | 9,0 y 8,9 |
| El hilo de dibujo, en la plaza | 4,8 y 4,8 | 4,6 y 4,7 | 4,7 y 4,6 |
| El hilo de dibujo, frente a la cornisa | 4,7 y 4,8 | 4,8 y 5,2 | 4,9 y 5,0 |
| La cuenta de todas las aves | 0,10 a 0,15 | 0,18 a 0,27 | 0,26 a 0,30 |

En la placa no se distingue: dos vueltas iguales varían más que eso. Lo que sí se ve es la cuenta, 0,1 ms con 228 aves y 0,15 con 560. La fila «sin aves» no da cero porque incluye a los vecinos que pasan.

La memoria es un solo bloque de 276 KB para 600 aves, que se pide al cargar. Con el juego andando, la cuenta pide entre 70 y 290 bytes por cuadro. Cuando un ave hace algo por primera vez, el navegador rehace esa función y por unos segundos pide hasta 1.300.

**Lo aprendido:** una prueba solo encuentra lo que uno le pregunta. «Que todas bajen» daba bien, y bajaban en ascensor. Hay que mirar el movimiento cuadro por cuadro, y después convertir lo que se vio en un número.

### En el juego

![Una bandada en el mercado, entre los puestos](devlog/104-mercado.jpg)

| Dónde | Cuántas |
|---|---|
| La plaza | 110 palomas |
| El puerto, abajo del Fuerte | 54 palomas |
| La costa | 28 gaviotas |
| El palomar de la quinta | 36 palomas |
| El matadero | 8 gaviotas |

![La cornisa de la Recova](devlog/104-cornisa.jpg)

**Lo que se agregó al pasarlas:**
- **Esquivan lo que en la página no estaba:** puestos, barriles, carretas y canastos. El juego los marca en el mapa de las aves al cargar.
- **De noche duermen.** Las palomas suben a las cornisas, cada bandada a su hora, y se quedan quietas. A la mañana bajan.
- **Las gaviotas del matadero también van en bandada.** Antes eran cuerpos sueltos que caminaban.
- **Las que están lejos no se calculan.** Estando en la plaza, las del palomar cuestan cero.
- **De quién se escapan se mira una sola vez** para gallinas, palomas y gaviotas. Antes lo hacían las gallinas solas.
- **En el panel, en «Animales»,** se elige cuántas hay, y cada cuánto deciden todas las aves.

**Lo que salió mal:**
- **Al rato casi todas terminaban en los techos.** Hay 120 cornisas y 15 lugares en el piso, y elegían al azar. Ahora, si nadie las corrió, tres de cada cuatro veces bajan a comer. En la plaza pasan el 69 % del tiempo en el piso.
- **Las lejanas gastaban de más.** El cuerpo de cada una nacía «presente», y el juego las revisaba en todos los cuadros aunque estuvieran a 2 km. Lo encontró la prueba.
- **Las gaviotas del matadero volaban siempre que uno llegaba.** Dos motivos. El juego creía que los que carnean recién aparecían, y se asustaban: ahora, al que se ve por primera vez se lo cuenta como quieto. Y uno de los lugares donde bajaban quedaba en el medio de la corrida del novillo enlazado, que pasa al galope: ahora bajan a quince metros o más de ahí.
- **Si uno estaba quieto un rato y arrancaba a caminar, no se corrían, y se iban todas.** Las aves cuentan cuántos segundos lleva quieto cada uno, y al que está tranquilo lo dejan acercarse más. Esa cuenta no tenía tope: después de cinco minutos quieto, casi un minuto más lo seguían creyendo quieto. Uno las casi pisaba y se levantaba toda la bandada. En 165 cruces caminando se fueron 80; en 165 ratos sin nadie, 16. Con un tope de siete segundos, caminando se va el 19 % y sin nadie el 14 %. Las gallinas tenían el mismo error. La prueba sin navegador no lo veía porque miraba bandadas recién puestas: ahora incluye a uno que estuvo cinco minutos quieto.
- **Parecía que no daban sombra.** Sí daban: con el sol a la espalda, cada paloma tapa la suya.

**Cómo se probó.** `node pruebas/palomas.mjs` mira la plaza veinte segundos con toda la gente, camina y corre por el medio de cada bandada, y hace pasar una noche y una mañana. Ninguna quedó parada adentro de algo. Caminando se fue 1 bandada de 8; corriendo, las 8. De noche, las 164 de la plaza y el puerto estaban en los techos.

**Velocidad.** Las aves cuestan unos 0,3 ms por cuadro, entre un 3 y un 4 %. Se midió en una sola carga, con aves y sin aves seis veces cada una, intercaladas. Ventana de 1920 × 950, a la mañana y en calidad alta. Va el valor del medio:

| | Sin aves | Con 236 |
|---|---|---|
| Frente al Cabildo, cuadros por segundo | 110,6 | 106,3 |
| El mercado, cuadros por segundo | 66,0 | 63,5 |
| Frente al Cabildo, mover animales y gente | 0,98 ms | 1,24 ms |
| El mercado, mover animales y gente | 1,52 ms | 1,90 ms |

También se comparó con el `main` de antes, dos vueltas de cada uno:

| Cuadros por segundo | Antes | Ahora |
|---|---|---|
| El mercado | 63,8 y 67,2 | 75,6 y 71,6 |
| Frente al Cabildo | 109,1 y 100,0 | 76,0 y 98,5 |
| La playa | 134,7 y 120,0 | 142,8 y 130,6 |

El 76 del Cabildo fue una vuelta mala entera, también en lo que no tiene que ver con las aves: por eso se hizo la otra medición. Dos vueltas iguales varían más que lo que cuestan las aves. El juego tarda lo mismo en cargar: 49,6 y 52,8 segundos antes, 54,1 y 47,6 ahora.

La cuenta de las aves, con 236, tarda 0,07 ms por cuadro y pide unos 170 bytes. `fauna.bin` pesa 0,2 MB menos, porque ya no lleva el vuelo viejo, y el mapa de techos suma 0,1.

## 105. Los sonidos

Facundo pidió "una lista detalladísima de todos los sonidos", buscar de dónde sacarlos y un sistema "súper óptimo, en un audio worklet". Y puso una condición: nada de osciladores, filtros ni síntesis, sino grabaciones realistas. Primero fue una página, [/prototipos/sonidos.html](../prototipos/sonidos.html), con los primeros 45. Los escuchó y dijo: "los sonidos estan todos geniales! segui adelante y hace un pr y despues metelo en el juego".

![La página: la lista a la izquierda y la plaza para caminarla](devlog/105-pagina.jpg)

**La lista.** Son 129 sonidos, en [sonidos.md](referencias/sonidos.md): cuándo suena cada uno, qué lo respalda, cuántas tomas distintas lleva y de dónde salió. Hay grabación para 126 (375 tomas), con el autor y la licencia de cada una: 100 de la primera tanda y 26 de una segunda, bajada de Freesound por su API. El juego baja 120. Los otros seis tienen voces de gente y van en otro archivo.

**Las voces.** Facundo eligió "solo los murmullos": el del mercado y el de la pulpería. Suenan tapados, casi sin agudos, para que no se entienda una palabra. Los chicos, el pregón, el candombe, la gente en la calle, la tos y el silbido quedan afuera.

**El motor.** Un solo AudioWorklet mezcla todo en el hilo del audio.
- El juego escribe en memoria compartida dónde está el que escucha, qué suena sin parar y qué golpe acaba de sonar. No se crea un nodo de audio por sonido, como hacían los ladridos.
- Hay 64 voces: 28 para lo que no para y 36 para los golpes. Si sobran candidatos, suenan los que más se oyen.
- Cada voz lee su grabación con el volumen de cada oído. Lo lejano, lo de atrás y lo tapado por una pared pierden agudos. Eso sí es un filtro, pero acomoda una grabación, no la fabrica.
- Las grabaciones viajan comprimidas (9,3 MB), se abren una vez al cargar y quedan en memoria (96,5 MB).

**En el juego.** `src/dibujo/suena.js` mira dónde está cada cosa y avisa qué suena.
- Los pasos y los cascos salen de la misma pisada que deja la huella, y cambian con el piso: tierra, barro, pasto, piedra o agua.
- El yunque y el serrucho suenan en las 22 herrerías y hojalaterías y en las 11 carpinterías de los capítulos 103 y 107, de mañana y de tarde.
- Las campanas repican cuando cambia el momento del día, el reloj es el del Cabildo y las lavanderas golpean en la orilla.
- El aleteo suena cuando un bando de palomas (capítulo 104) levanta vuelo, y desde donde estaba.
- La guitarra sale del payador. Los fogones, las moscas, las carretas, los botes y la bandera, de donde están.
- La carreta chirría: es un carro de bueyes brasileño. Arriba de un puente de tablas suena a madera, y cada tanto se le sacude la carga.
- En la mesa de la pulpería se oyen naipes, vasos, el vino que se sirve, un banco que se corre y el mate. Los paisanos llevan espuelas.
- De noche ladran perros lejos. Caer de un salto suena según la altura.
- En los túneles no se oye la ciudad.

**Lo que cuesta,** medido con node en la computadora de la nube, no en la de Facundo (`node --expose-gc pruebas/sonido.mjs`). Cada tanda de 128 muestras tiene 2,667 ms para hacerse:

| Suenan | Promedio | De lo que hay | Peor de cada cien | Memoria pedida |
|---|---|---|---|---|
| Nada | 0,0011 ms | 0,0 % | 0,0020 ms | 1 byte |
| 10 | 0,0207 ms | 0,8 % | 0,0386 ms | 1 byte |
| 28 | 0,0518 ms | 1,9 % | 0,0725 ms | 1 byte |
| 63, casi el máximo | 0,1137 ms | 4,3 % | 0,1468 ms | 109 bytes |

Con esto no hace falta WebAssembly. Avisar qué suena le lleva al hilo de dibujo 0,10 ms por cuadro (el peor, 0,23), con el juego entero en la misma máquina. Son pocos cuadros, porque ahí no hay placa de video. **Falta medirlo en la computadora de Facundo.**

**Lo que salió mal.**
- Un paquete de sonidos "libres" traía los ambientes sintetizados: fuego, viento, lluvia, mar y grillos. Ya estaban en el banco cuando se descubrió, y se sacaron. Otro paquete entero estaba rehecho por síntesis.
- La guitarra que esperaba en `recursos/sonido/` también es sintetizada: la había hecho un programa nuestro. Se cambió por dos grabaciones y se borró.
- Desde la nube no se llegaba a Freesound, Wikimedia ni Xeno-canto. Hubo que armar otro entorno que los deje pasar.
- Se bajaron 22 tomas de Freesound antes de leer que su página no deja bajar así. Se sacaron del banco. Se puede seguir con su API, que pide una clave.
- Tres grabaciones que prometían ser el eje de una carreta y el agua contra un casco eran, en el espectrograma, zumbido de motor y tránsito. También quedaron afuera.
- Las cintas viejas de una colección de Freesound terminan con un pitido, y el programa lo elegía como el mejor golpe: era el más limpio. Ahora `elegidos.json` puede decir hasta dónde se busca.
- Los yunques iban a sonar donde el mapa de manzanas ponía a los herreros. Mientras tanto entraron los negocios, con herrerías que se ven: ahora salen de esa lista.
- Cada golpe pedía memoria, por pasar números con coma entre funciones. Se bajó, pero no a cero: quedan unos 330 bytes por golpe.
- [naturaleza.md](referencias/naturaleza.md) proponía serenos cantando la hora. En 1806 no había: empezaron en la década de 1830.

**Ojo:** Claude no escucha. Eligió las tomas por lo que dicen ser y midiéndolas (volumen, ruido de fondo, qué tan parejas son). Facundo escuchó los primeros 45 sonidos. Los demás entraron sin que los escuchara nadie, así que alguno puede estar mal.

**Falta:** la carreta en el vado, la llama de la antorcha y el cuarto cerrado. Lo que se encontró era un charco pisado por un auto, zumbido, o una heladera. La campanita del aguatero tiene grabación, pero en el juego todavía no hay aguatero. Lo mismo el fusil: no hay centinelas.

## 106. La interfaz, con el papel de la época

Facundo pidió (2/1/2027) un menú de configuración lindo y con la onda del juego, uno de depuración también lindo, pensar qué se ve jugando, y que para teletransportarse se use el mapa en vez de botones. Todo estaba junto en un panel a la izquierda, y abajo había una fila de botones. Primero fue [una página aparte](../prototipos/interfaz.html). La vio y dijo «pasalo dale». **Ya está en el juego**, y el panel de antes no existe más.

![Cómo era](devlog/106-antes.jpg)

**La idea: papeles que existían en Buenos Aires en 1806.** Había una sola imprenta, la de los Niños Expósitos, y se sabe qué adornos tenía. Las fuentes y los supuestos están en [interfaz.md](referencias/interfaz.md).

| Qué | Cómo es |
|---|---|
| Pausa (Esc) | La portada de un libro de 1792, con sus tres guardas |
| Configuración | Un cuaderno impreso. **Lo impreso es fijo y lo escrito a pluma es lo que se elige,** como en una invitación del Cabildo que se llenaba a mano |
| El cursor | La manecilla, la mano que señala: un tipo que esa imprenta tenía |
| La hora | Un sol o una luna tallados en madera. Aparece unos segundos cuando cambia la hora o se llega a un lugar, y se va |
| Depuración (T) | La columna de un plano de ingeniero, con su escala, pero de milisegundos. De carmín, el trabajo; de verde, la espera |
| Libreta (L) | El mismo papel. No estaba en el pedido, pero quedaba distinta de todo lo demás |

Las imágenes que siguen son del juego andando.

![Jugando](devlog/106-jugando.jpg)

![La pausa](devlog/106-pausa.jpg)

![La configuración](devlog/106-configuracion.jpg)

![La depuración](devlog/106-depuracion.jpg)

**Teletransportarse, desde el mapa.** Se toca un lugar y se elige "Aparecer acá", o Enter. "Ir caminando" deja la marca, como hasta ahora. Se apaga en la depuración, en Cámara; viene prendido.

![El mapa](devlog/106-mapa.jpg)

**Qué hubo que hacer para pasarlo al juego.**
- **El mapa chico es el mapa grande.** Antes eran dos dibujos distintos, y el chico se pintaba con el juego andando. Ahora `npm run mapa` corta el grande en 168 hojas de 512 m, que pesan 5,6 MB. El juego baja solo las que se ven.
- **Los nombres de los lugares salen del mapa.** Así abajo a la izquierda dice «Plaza del Fuerte» o «Café de Marco». Son 79 lugares y 9 caminos.
- **Aparecer en un lugar tocado.** En el medio de un edificio no se puede, entonces la física busca un lugar afuera: seco, sin techo, sin nada que lo toque, del lado que tiene más aire, y de donde se pueda salir caminando. Se llega mirando a lo que se tocó.
- **La pausa frena el juego.** La física y el dibujo no trabajan mientras está abierta. Si se cambia una opción de la imagen, se dibuja un solo cuadro para verla.
- **Las opciones que faltaban:** volumen, sensibilidad del mouse, invertir arriba y abajo, ángulo de visión, tamaño de la letra, brújula y mapa chico, recordar las teclas y pantalla completa.
- **La depuración tiene todo lo que tenía el panel:** los tiempos de cada hilo, las perillas del dibujo con la comparación A y B, la hora, el clima, las fuentes de cada edificio y las cámaras. Suma el perfil de los últimos cuadros.

**Cómo está hecho.**
- Las opciones están en una tabla, en `opciones.js`. El cuaderno se arma solo: una opción nueva es un renglón.
- Todo se mide con una sola unidad, que sale del tamaño de la ventana y del tamaño de letra elegido.
- El papel y los adornos se hacen de antemano con dos programas. Son 173 KB en total.
- El prototipo y el juego usan los mismos archivos de `src/pagina/`. No hay copias.

**Lo que salió mal.**
- **Chrome se come el Esc** que suelta el mouse: la página nunca se entera de esa tecla. Por eso la pausa se abre cuando se pierde el mouse, no cuando se aprieta Esc. De paso, también se abre al pasar a otro programa.
- **En el Consulado se aparecía adentro de un patio tapiado,** sin salida. El patio tenía más aire que la calle, y por eso ganaba. Ahora se exige que desde ahí uno se pueda alejar 150 metros caminando. Con 60 no alcanzaba: una manzana grande los tiene por adentro.
- Tocar el contraste apagaba la calidad automática, porque cualquier perilla tocada a mano la apagaba. Ahora las que son de gusto no cuentan.
- Los números de la letra de época suben y bajan del renglón, y un 60 se leía "6o". En la depuración los datos van con una letra de hoy.
- El círculo a pluma dejaba una rayita en la respuesta no elegida, pero solo en pantallas grandes. El trazo se medía en píxeles de la pantalla y no del dibujo.
- En las reglas, el clic caía un paso más allá: el navegador le deja 8 píxeles de margen a cada punta, y el dibujo no los tenía.
- "Hablar con el paisano" no se leía encima de un poncho claro. Ahora lleva una sombra atrás.

**Cómo se probó.** En el juego, con teclas y mouse de verdad (`pruebas/interfaz.mjs`, en tres partes):
- **Los menús:** 27 comprobaciones. Que el clic capture el mouse, que al perderlo se abra la pausa, que en la pausa nadie camine, que cada opción llegue a donde tiene que llegar, que la depuración muestre números de verdad, y que de noche y en la libreta se vea bien.
- **El mapa:** aparecer en once lugares con nombre, en un punto cualquiera, en el medio de cinco manzanas y desde adentro de un túnel. En todos se sale caminando.
- **Los tamaños:** de 1280×720 a 3440×1440, seis en total, en la página del prototipo. En el juego falta correrlo: `node pruebas/interfaz.mjs tamanos`.

**Lo que no se hizo.** No se midió la velocidad antes y después. Lo esperable es que dé igual o un poco mejor, porque el mapa chico ya no se pinta con el juego andando. Es lo esperable, no un número.

## 107. Los negocios de la plaza y la Recova

Faltaban los de las manzanas de la plaza (capítulo 103): esas casas no se arman en el juego, vienen hechas en `plaza.glb`. Ahora hay 41 más, 10 de ellos en la Recova, y en total son 227.

![Un cuarto de la Recova con ropa hecha](devlog/107-recova.jpg)

**No hizo falta Blender.** Rehacer `plaza.glb` obligaba a hornear de nuevo la luz de toda la plaza. En cambio, `locales.js` recorta la pared al cargar: donde había una ventana o una puerta saca un rectángulo de 1,72 × 2,87 m, le hace los cantos y pone ahí el mismo local que en el resto de la ciudad. La luz horneada de lo que queda de pared no cambia.

**Dónde va cada uno.** `repartir.mjs` busca para cada negocio la ventana más cercana, a menos de 30 m, que dé a la calle, tenga pared a los dos lados y donde el cuarto entre sin chocar con otra pared. Lo prueba con rayos. Queda en `lugares_plaza.json`.

![La vereda de las tiendas](devlog/107-vereda.jpg)

**Los que no van:** las bandolas, que eran puestos en la vereda y no locales, y dos que no encontraron una ventana libre cerca.

**Lo que salió mal.** En la Recova, detrás de cada puerta había una tabla oscura que quedó tapando el local. También se recorta. Y tres letreros quedaban medio tapados por el marco salido de la puerta o por su arco: ahora cada uno sube hasta donde la pared es lisa.

**Lo que se probó.** `pruebas/tiendas.mjs` ahora mira también estos: ninguno de los 41 tiene el hueco mal, y la pared que falta es exactamente la que se recortó. Los carteles de calles se volvieron a ubicar, y uno de la calle de San Martín que quedaba tapado salió. No se entra a los locales, igual que en el resto de la ciudad.

**El aviso falso al cargar.** A Facundo, en la versión de prueba, le apareció "No se pudo bajar un archivo del visor", con los 114 MB ya bajados. El aviso salía si fallaba cualquier script de la página, también uno que no es del juego. Lo más probable es que fuera el de la barra de comentarios que Vercel agrega solo en las versiones de prueba: un bloqueador de anuncios lo frena. Bloqueando ese script a mano sale el mismo cartel. Ahora solo cuentan los scripts del propio juego.

**Falta medir los cuadros por segundo en una computadora con placa de video.**

## 108. Los árboles, iguales de cerca y de lejos

Después de los cactus (capítulo 100), Facundo pidió lo mismo para los árboles: que se cambien por uno más simple está bien, pero que se vean igual. Ya lo había visto en Corrales de Miserere: "queda mal".

Entraron los diez: ombú, higuera, tala, ceibo, membrillo, sauce, naranjo, limonero y los duraznos. **Se ven dos veces, como eran y como son, en [una página](../prototipos/arboles.html)** donde la cámara se aleja sola.

![El sauce a 30 y 65 metros, el ceibo a 30 y 50, y el ombú a 110 y 200. En cada par, a la izquierda el de antes](devlog/108-arboles.jpg)

**Qué pasaba.**
- **El de media distancia era otro árbol,** generado aparte con menos ramas. Al cambiar, se movían las ramas y cambiaba la forma de la copa.
- **El de lejos era una foto de un solo costado.** Si uno daba la vuelta, el árbol giraba con uno.
- **Se ponían más oscuros o más claros.** El ceibo pasaba de golpe al 64 % de su luz; el membrillo, al 67 %.
- **Y se ponían amarillentos de a poco.** En la foto de las hojas, el aire entre hoja y hoja estaba guardado en gris. De lejos la placa usa la foto achicada, y ahí el gris se mezcla con el verde.

**Qué se hizo.** La forma del árbol de cerca no se tocó. Los otros ahora salen de él, con un programa (`mundo/plantas/taller/copas.mjs`, medio minuto, sin navegador):
1. **A media distancia** (frutales y sauce), están todas las hojas, cada una en su lugar, con un triángulo en vez de dos.
2. **De lejos,** quedan las mismas ramas gruesas con menos triángulos. La copa se parte en gajos, de 46 a 130 según el árbol, y cada gajo son dos tarjetas cruzadas con la foto de **sus propias hojas**. La luz se calcula con la dirección de cada hoja, que va en otra imagen, y por eso el sol le pega del mismo lado.
3. **De muy lejos,** una foto, pero sacada desde ocho costados. Al dar la vuelta se pasa de una a otra de a puntitos, sin salto.
4. **El aire entre las hojas** lleva el color de las hojas (`mundo/oeste/taller/aire.mjs`). Por eso el ombú, la higuera, el tala, el ceibo y el membrillo quedaron **más verdes y menos amarillentos**. También el modelo de cerca: a 30 metros ya se nota.

**Cuánto cambia cada árbol al pasar de uno a otro,** medido en el juego, en el mismo lugar y con la misma luz. 100 es que no cambia nada. El primer número es cuánto tapa y el segundo, cuánta luz tiene:

| Árbol | De cerca a lejos, antes | Ahora | De lejos a foto, antes | Ahora |
|---|---|---|---|---|
| Ombú | | 96 / 105 | | 100 / 103 |
| Higuera | 92 / 83 | 91 / 100 | 106 / 97 | 101 / 99 |
| Tala | 78 / 100 | 93 / 105 | 114 / 109 | 95 / 105 |
| Ceibo | 79 / 64 | 90 / 102 | 133 / 112 | 100 / 104 |
| Membrillo | 87 / 67 | 95 / 95 | 100 / 99 | 100 / 100 |
| Sauce | 100 / 101 | 95 / 103 | 104 / 114 | 97 / 105 |
| Naranjo | 101 / 96 | 98 / 100 | 94 / 109 | 92 / 103 |
| Durazno | 99 / 99 | 99 / 100 | 95 / 96 | sin medir bien |

- Del ombú no hay "antes": cuando se midió la versión anterior, en ese lugar no había ninguno.
- El último número del durazno dio 129 / 101, pero en ese lugar hay otros árboles adelante y la cuenta se mezcla. Mirado en la página, no salta.
- El sauce y el naranjo ya tapaban lo mismo antes. Lo que mejoró en ellos es la forma y la luz de lejos.

**Los triángulos de cada uno:**

| Árbol | De cerca | Medio, antes | Medio, ahora | Lejos, antes | Lejos, ahora |
|---|---|---|---|---|---|
| Ombú | 28.900 | | | 5.676 | 2.012 |
| Higuera | 6.172 | | | 1.188 | 459 |
| Tala | 6.164 | | | 1.404 | 494 |
| Ceibo | 6.596 | | | 1.188 | 530 |
| Membrillo | 4.680 | | | 540 | 417 |
| Sauce | 24.842 | 7.929 | 13.404 | 1.996 | 1.849 |
| Naranjo | 16.070 | 4.883 | 6.969 | 1.372 | 859 |
| Durazno | 13.536 | 4.389 | 6.412 | 1.073 | 970 |

**La velocidad no cambió.** Milisegundos de la placa, con la ventana a la vista, 1920 × 922, calidad alta. Cada número es una carga distinta del juego, intercaladas:

| Lugar | Antes | Ahora | Triángulos, antes | Ahora |
|---|---|---|---|---|
| Frutales de una quinta | 7,6 · 6,8 | 7,2 · 6,8 · 6,4 | 952.917 | 954.686 |
| Sauces | 12,0 · 12,0 | 12,7 · 12,4 · 10,7 | 863.514 | 893.971 |
| Al pie del ombú | 10,4 · 9,4 | 10,2 · 9,5 · 10,2 | 1.182.151 | 1.176.071 |
| El campo, desde 40 m de alto | 11,3 · 12,4 | 13,3 · 11,4 · 12,4 | 515.844 | 525.684 |
| La ciudad, desde 32 m de alto | 14,3 · 14,4 | 17,0 · 14,1 · 13,9 | 1.810.386 | 1.740.411 |
| Patios | 13,3 · 13,9 | 14,6 · 13,0 · 12,5 | 1.617.543 | 1.655.412 |

- El primer número de "ahora" es casi siempre el más alto: en esa carga yo estaba usando la computadora para otra cosa. Igual está anotado.
- El hilo de dibujo tampoco cambió: entre 4 y 8 ms en el campo y los patios, y entre 10 y 11 en la ciudad, en las dos versiones.
- Hubo una carga más de "antes" que no cuenta, porque la ventana se abrió con otro tamaño.

**Lo que cuesta el ombú de cerca** (era la tarea 110). Parado a 28 metros, prendiéndolo y apagándolo tres veces en el mismo lugar: 9,2 ms de placa con él y 8,2 sin él. **Un milisegundo, él solo.** Facundo dijo que por ahora quede así; bajarlo es la tarea 114.

**Lo que baja el juego:** 2,6 MB más, de 13,2 a 15,8 MB entre los archivos que cambiaron. Son las fotos de los gajos.

**Lo que salió mal.**
- **El tronco del ceibo se aclaraba de lejos.** Le había puesto el color promedio de la corteza, pero esa foto tiene un costado gris y el otro anaranjado. Ahora cada lado lleva el suyo.
- **El durazno perdía las ramas de abajo.** Simplificaba todo el tronco junto y el programa se comía las ramas enteras. Ahora va rama por rama.
- **El membrillo parecía hecho de manchones,** con pocos gajos. Se le pusieron más, y la foto más grande.
- **En la página, la foto del ombú salía mal.** Dos materiales con distinta cantidad de fotos compartían el mismo programa de la placa.
- **El programa viejo de los ombúes no andaba en Windows,** por cómo armaba la ruta de los archivos.

**Cómo se prueba.** `node pruebas/arboles.mjs` compara la silueta de cada árbol de lejos con la del de cerca, sin navegador y en cinco segundos. Hoy tapan entre el 94 y el 106 %. Si alguien toca un árbol de cerca y se olvida de rehacer los de lejos, avisa. Además se miraron en el juego en los cuatro momentos del día y en calidad liviana, media y alta. De noche, el color de cerca y el de lejos se llevan como mucho 5 puntos de 255. Al atardecer la diferencia es un poco mayor que de día: el ombú y el tala se aclaran un 14 % al pasar a la versión de lejos.

**Lo que queda.** La parra, el jazmín, la madreselva y el clavel tienen el mismo problema del aire entre las hojas, pero en negro: de lejos se oscurecen (tarea 113).

## 109. Se entra a los negocios

Facundo vio los negocios y pidió poder entrar, que adentro haya un encargado con quien hablar, como el de la pulpería, y que de noche cierren. Ahora se entra a los 227.

![Adentro de la tienda de telas](devlog/109-adentro.jpg)

**Quién atiende.** Hay 26 oficios, uno por letrero: el tendero, el pulpero, la que despacha el pan, el zapatero, el herrero, el platero, el boticario, y así. Cada uno tiene su saludo, lo suyo para contar y una seña para la libreta. Cuando el padrón de 1806 dice de quién era el negocio, el que atiende lo nombra como dueño. El que atiende es siempre inventado, así no se le hace decir nada a alguien que existió. Lo que es dato y lo que es supuesto: [tiendas.md](referencias/tiendas.md#quién-atendía).

![La charla](devlog/109-charla.jpg)

**De noche cierran.** Con las hojas cerradas no se pasa. Si a uno lo agarra la hora adentro, aparece en la vereda. La pulpería vieja de la plaza sigue abriendo de noche, como antes.

![De noche](devlog/109-noche.jpg)

**Cómo está hecho.**
- **Dieciocho cuerpos para 227 negocios.** Cada cuerpo se muda al negocio más cercano de su oficio, y se ve desde 24 m. Quién es cada uno sale del negocio y no del cuerpo: el mismo zapatero está siempre en la misma zapatería. El reparto se hace cada 2,5 m caminados y no crea nada.
- **Las paredes.** La física tenía las casas macizas. Al cargar se recortan la puerta y el cuarto: se miran 482.452 triángulos y se tocan 3.022, en 127 ms. Las mallas de los negocios tardan 23 ms más: 44.460 triángulos de día y 16.344 de noche. Son dos mallas, y a la hora de cerrar se cambia una por otra. Números de la máquina de la nube, en el hilo de la física.
- **Los muebles.** Algunos se corrieron para que se pueda llegar hasta el que atiende. `tiendas.bin` pasó de 7,35 a 8,76 MB, porque ahora lo del fondo se ve de cerca y lleva más detalle.
- **La luz.** Las paredes de cal se veían azules: lo de adentro solo recibía la luz del cielo. Ahora suma, ya horneada, la que rebota en la calle y en las baldosas. Cuánta, está puesto a ojo.

![La panadería, la armería, una pulpería y la tienda de telas desde la vereda](devlog/109-cuatro.jpg)

**Lo que salió mal.**
- **Manchas negras entre las telas.** Ya estaban en el juego. Donde una superficie se junta en un punto, la dirección de la cara daba cero, y la placa la pinta negra. Eran 2.388 puntos solo en la tienda de telas. Ahora no queda ninguno en los 17.
- **Los zunchos de los barriles** se mezclaban con la madera. También estaba de antes. Salen 4 mm más.
- **El señor sin levita tenía las mangas rotas:** su camisa solo existía donde la levita no la tapaba. Ahora lleva la camisa entera del hombre, pasada a su esqueleto. Los escribanos del Cabildo usan el mismo cuerpo, así que también cambian; falta mirarlos.
- **El rebozo de la panadera** se abría al apoyar las manos. Lleva el que ya estaba rehecho para la calle.
- **Cinco negocios de la plaza se podían atravesar de noche:** al recortar se había sacado la pared de al lado. De noche se cierra también el cuarto.

**Lo que se probó.** `pruebas/negocios.mjs` camina con la física de verdad: se entra a los 227 de día y se llega a menos de 1,2 m del que atiende, y de noche no se entra a ninguno. Las charlas se recorrieron enteras, en los 227 negocios y en tres momentos del día: 8.289 renglones, y todas terminan.

**Dónde verlo suelto:** en `prototipos/tiendas.html`, con el botón "Entrar o salir". Ahí no hablan: la charla anda en el juego.

**Falta medir los cuadros por segundo con placa de video.**

## 110. Saltar corriendo, caer y trepar

Facundo pidió (2/1/2027) que el personaje salte bien cuando corre con Shift, que una caída de un lugar alto tenga su animación y la de reponerse, y que con la barra espaciadora se pueda trepar a cosas.

![De arriba abajo: saltar corriendo, treparse a una tapia de 2,10 m, caer de 2,90 m y levantarse, y caer corriendo y rodar](devlog/110-trepar.jpg)

**Los movimientos son de personas reales,** de la misma base que los pasos (Carnegie Mellon). `blender/gente/paso/proezas.py` corta pedazos de siete capturas, los une y los pasa al cuerpo del forastero. Lo que no viene de la captura es la unión entre dos pedazos y el ajuste de manos y pies, para que apoyen en el borde y en el piso.

| Movimiento | Captura |
|---|---|
| Salto a la carrera | 127_21 |
| Caer | 82_02, con los brazos movidos por cuenta |
| Rodar | 127_24 |
| Levantarse del piso | 140_01 |
| Trepar | 81_14 (bajar de una cornisa, pasada al revés), 127_25 y 13_12 |

**Qué hace la barra.** Si adelante hay un borde de entre 42 cm y 2,60 m, se trepa; si no, salta. Hasta 1 m sube de un envión, hasta 1,65 m apoya las manos, y más arriba se cuelga y se levanta con los brazos. Si salta corriendo contra algo que no alcanza a pasar, se agarra del borde. Parado, prueba primero hacia donde mira el cuerpo y después hacia donde mira la cámara. No se sube a la gente, a los animales, a las tunas, a los postes ni a las cosas livianas.

**Qué pasa al caer.** Depende de la velocidad con que llega al piso.

| Desde | Qué hace |
|---|---|
| Hasta 1,1 m | Sigue caminando |
| De 1,1 a 2,5 m | Amortigua con las piernas |
| Más de 2,5 m, parado | Cae de bruces y se levanta |
| De 1,6 a 6 m, corriendo | Rueda y sigue |

**El salto a la carrera** sube 60 cm y avanza 3,6 m. En el aire se conserva el envión, y la barra vale aunque se apriete un instante antes de tocar el piso o apenas después de dejar un borde.

**Lo que salió mal.**
- **Al subirse a un barril, lo volteaba.** El cuerpo lo empujaba mientras subía. Ahora, mientras trepa, no choca con nada.
- **Corriendo hacia una tapia saltaba antes de tiempo y se la daba de frente.** Por eso ahora se agarra en el aire.
- **La tapia de 90 cm no se trepaba desde un paso de distancia.** Lo encontró la prueba: miraba 75 cm adelante, y ahora 95.
- **En la Recova se trepó a un burro.** Los animales quietos chocan igual que una tapia. Ahora llevan una marca, y las tunas también.
- **Recién aparecido en un lugar, el primer salto no salía.** Parado y quieto no se anotaba que estaba en el piso.
- **El juego entero dejó de saltar** por un comentario puesto en el medio de una línea, que se comió el resto.

**Números.** La cuenta de cada paso lleva 12 nanosegundos y no pide memoria (medido en la nube, dos millones de pasos en Node). Los movimientos pesan 63 KB. **Falta medir en la computadora de Facundo** cuánto cambia el hilo de dibujo.

**Cómo se prueba.** `node pruebas/trepar.mjs` corre once casos en [el prototipo](../prototipos/trepar.html), en medio minuto. Mira a qué alto termina, que no pegue saltos y que nada se hunda en el piso. Con un golpe fuerte, el pie entra hasta 5 cm durante tres o cuatro cuadros.

## 111. Las lavanderas lavan

Facundo: "las mujeres q estan cerca del rio, q les pasa? estan feas, no animadas.. no entiendo".

Eran las lavanderas, pero usaban la misma estatua que las vendedoras del mercado: una mujer arrodillada que ofrece algo con la mano, sin huesos. Además estaban a unos 12 metros del agua.

![Antes: dos estatuas lejos del agua](devlog/111-antes.jpg)

Ahora tienen cuerpo. Friegan la ropa en una piedra, le pegan con una paleta, la levantan, la retuercen y vuelven a empezar. La vuelta dura 27 segundos y cada una va a su tiempo. Si uno les habla dejan todo, se sientan en los talones y miran a la cara. Quiénes eran y cómo lavaban, con las fuentes y lo que es supuesto: [referencias/lavanderas.md](referencias/lavanderas.md).

![Una vuelta: friega, pega, levanta, retuerce y vuelve a la piedra](devlog/111-vuelta.jpg)

**La tela.** La idea fue de Facundo: "hacer animacion de tela para cuando lavan ropa, pero una vez q la generamos bakeamos esa tela animada fisicamente". `taller/fregar.mjs` calcula una prenda de 1.024 puntos que choca con la piedra, las manos, la paleta y con ella misma. Guarda 12 cuadros por segundo, y el final empalma con el principio. Tarda 71 segundos, una sola vez. El juego lee el cuadro que toca y nada más. De la misma manera están hechas la ropa de la canasta (`ropa.mjs`) y la pollera de rodillas (`polleras.mjs`).

**La orilla.** Facundo: "ahi donde estan esas chicas no hay agua, deberian estar mas cerca de la orilla". Un script buscó tosca pareja apenas arriba del río y con agua un metro más adelante. Quedaron de rodillas entre 8 y 14 cm arriba del nivel, con la piedra adentro. No pisan el desembarco ni la Aduana, que arma otro hilo.

![En el juego, con calidad baja](devlog/111-juego.jpg)

**Lo que salió mal.**
- **La espalda.** El modelo de la mujer tiene borrado todo lo que tapa el rebozo. Al sacárselo para lavar quedaban agujeros, y de lejos peores. Ahora llevan un corpiño que se ajusta solo sobre el cuerpo (`cuerpos.mjs`), y las versiones de lejos salen de ese cuerpo ya cerrado.
- **La ropa parecía crema.** Los primeros bollos eran bolas deformadas con ruido. Por eso se pasó a calcular telas.
- **La tela flotaba a 6 cm de la mano derecha.** La calculé con los gestos puros, pero el juego los guarda a 12 posturas por segundo y arriba de la animación de estar parado. Ahora el taller usa el mismo clip que el juego, y al retorcer se aparta 1,6 cm como mucho.
- **La paleta quedaba en el aire en algunos golpes**, hasta a 32 cm: caían entre dos posturas guardadas. Se corrieron para que caigan justo en una. Lo encontró la prueba.
- **La página de prueba no terminaba de cargar.** Dibujaba un cuadro antes de preparar los materiales, y eso pone a `estreno.js` a trabajar de a dos por cuadro dibujado. Como no se dibujaba más, esperaba para siempre.

**El sonido.** El golpe sonaba por su cuenta, con un reloj. Ahora suena cuando la paleta toca la ropa.

**Números.**

| Qué | Cuánto |
|---|---|
| Mover a las seis, con una de cerca | 0,17 ms por cuadro; el peor, 0,96 |
| Triángulos del cuerpo de cada una: hasta 15 m, hasta 42 y más lejos | entre 45.000 y 70.000; entre 7.700 y 9.300; unos 2.000 |
| Archivos nuevos | 3,0 MB, de los que 2,3 son la tela |

Los milisegundos son de la máquina de la nube, que no tiene placa de video. Las estatuas no costaban nada de mover. **Falta medir los cuadros por segundo con placa.**

**Lo que se probó.** `pruebas/lavanderas.mjs`, en el juego: que estén al borde del agua y sean sólidas, que pegue siete veces por vuelta y la paleta llegue a la ropa, que la tela siga a las manos, que contesten y después sigan, y que de noche no estén.

**Dónde verlo suelto:** en `prototipos/lavanderas.html`, también en cámara lenta. [Un video de la vuelta](devlog/111-lavando.mp4).

## 112. Chocarse contra un árbol

Facundo preguntó (2/1/2027) qué tan difícil era que, al chocarse corriendo contra un árbol, el personaje se volviera un muñeco con física por un segundo y después recobrara la compostura.

![El choque contra un tronco: cae de espaldas, queda en el piso y se levanta](devlog/112-choque.jpg)

**Cómo funciona.**
1. Si corre con Shift y se da de frente contra algo fijo o pesado, el cuerpo pasa a ser once piezas con peso, unidas en las articulaciones. Arrancan en la postura en que estaba, con la velocidad que traía.
2. Cada articulación se dobla libre hasta su tope. Más allá, un resorte la trae de vuelta: las rodillas no van para adelante. Además se ataja un poco con los brazos.
3. Cuando queda quieto, más o menos en un segundo, se fija si cayó boca arriba o boca abajo y usa la animación que corresponde. La postura del muñeco se funde con ella.

Contra la gente no pasa. En primera persona tampoco: la caída arranca con la postura que se está dibujando, y ahí el cuerpo no se dibuja.

**Levantarse de espaldas** sale de la captura 140_08 de Carnegie Mellon. Boca abajo, de la 140_01, que ya se usaba.

**Lo que salió mal.**
- **El muñeco no se quedaba quieto.** Un antebrazo casi no cuesta girarlo sobre su eje, y los resortes lo hacían temblar. Con más inercia se calma en un segundo.
- **Al levantarse, una pierna pegaba un salto de hasta 80 cm.** El mezclador de three.js no vuelve a escribir un hueso si su animación no cambió, así que la postura del muñeco se sumaba una y otra vez. Ahora se guarda lo que decía la animación.
- **En el paso de una postura a la otra, un pie se hundía hasta 40 cm.** Ahora se lo sube y se dobla la rodilla.

**Cómo se probó.** Veinticuatro corridas en el prototipo, desde distintos lugares y ángulos, contra un tronco y contra una pared. Chocó en 22; en las otras dos pasó por al lado. En ninguna una mano, un pie o la cabeza se movió más de 12 cm en un paso. `node pruebas/trepar.mjs` tiene ahora tres choques y una tapia con tapa.

**Falta medir en la computadora de Facundo.** Mientras no cae, las once piezas están apagadas. Mientras cae, leer las piezas de Rapier crea objetos: son unos pocos por paso, durante un segundo.

### Las manos, en el filo

Facundo mandó una captura trepando una tapia del campo: las manos asomaban por el medio de la tapia y los antebrazos la atravesaban.

![Cinco momentos de la trepada de una tapia con tapa, de los dos lados: la cabeza y el pecho pasan por afuera y las manos se apoyan arriba](devlog/112-manos.jpg)

- **La tapia se ve con una tapa que sobresale 8 cm, y para la física era una caja lisa.** El borde que encontraba quedaba 6 cm más adentro que el que se ve. Ahora son dos cajas, la pared y la tapa.
- **El borde se busca arriba de todo.** Un rayo a 5 cm de la cima mide hasta dónde sobresale una tapa o una cornisa, y las manos van ahí.
- **En una tapia de menos de dos metros los pies se hundían en el piso al colgarse.** Lo encontró la prueba. Ahora ahí se cuelga con las piernas encogidas.
- **Los dedos se cierran sobre el filo.** Antes quedaban como cuando está parado. La muñeca va por afuera, contra la pared, y los dedos pasan por arriba.

**La primera corrección estaba mal.** Miré solo las manos. Facundo marcó en la captura que la cabeza se metía en la piedra y que los brazos estaban rotos. Era cierto: entre colgarse y asomar, el cuerpo iba derecho de una postura a la otra, y esa línea pasaba por adentro de la pared. Los hombros también quedaban adentro, y los codos se doblaban para atrás para llegar a la mano.

- **El cuerpo sube por afuera.** Al hornear, la cabeza, el cuello, el pecho, los hombros y la cadera son bolas que no pueden entrar en la pared. Donde alguna entra, el cuerpo entero se corre para atrás, con la curva alisada. Con el juego andando no se calcula nada.
- **Va centrado entre las dos manos.** La captura trepaba 20 cm corrida a un costado.
- **Las manos pasan de a una.** Antes se quedaban en el filo mientras el cuerpo ya estaba arriba, y el brazo no llegaba. Ahora primero una y después la otra se apoyan más adelante, con la cadera más baja.
- **La prueba mira esto.** `pruebas/trepar.mjs` mide en cada paso a cuánto de la pared están la cabeza, el pecho y los brazos, y cuánto se estira el codo. En las cuatro paredes lo más cerca que pasa el centro de la cabeza es 11 cm; el pecho, 27, y los brazos, 2 (la muñeca, apoyada en el filo). El codo no pasa de 169 grados.

**En el juego** (en la nube, sin placa de video) trepé dos tapias de la quinta de Flores. Como dibuja un cuadro por segundo, clavé la animación en tres momentos para mirarla. Ahí también apareció que **contra una tapia con tapa no se caía al chocar**: la tapa da en la cabeza, el golpe viene en diagonal para abajo y se descartaba como si fuera techo. Después choqué contra un árbol y contra una tapia: cae y se levanta en los dos.

![En el juego: colgado del filo de una tapia del campo, y asomándose por arriba](devlog/112-tapia-juego.jpg)

**Las puntas sueltas de las tapias** (después del capítulo 114). Las tapias pasaron a terminar en media vuelta, y las cajas de la física quedaban 22 a 25 cm más cortas: esa punta se atravesaba. Ahora llegan hasta el final. Como son cajas y la punta es redonda, en la diagonal sobran unos 10 cm que no se ven.

## 113. Animales que no se atraviesan y gaviotas en toda la costa

Facundo avisó que había animales que se podían atravesar, y pidió más gaviotas por toda la costa.

### Los animales

**Qué pasaba.** Tenían cuerpo algunos: casi todos los jinetes y parte de los bueyes, los perros, los burros y los toros. El resto era solo dibujo. Se contó en seis lugares, a menos de 45 metros: de 54 animales, 32 no tenían cuerpo. Entre ellos, todas las vacas, los terneros, los chanchos, los pavos y los patos. La cuenta puede exagerar con los jinetes: sin placa de video el dibujo va unos metros atrás de la física, y alguno figura sin cuerpo aunque lo tenga.

**Cómo está hecho.** El dibujo, que es el que sabe dónde está cada animal, anota en la memoria compartida el centro, el rumbo y las medidas de los que están a menos de 26 metros, hasta 64. La física le pone una caja a cada uno y la mueve con él. No se crea nada en cada cuadro. El que se echa tiene la caja más baja. Con cuáles se choca lo dice `choca`, en `especies.js`.

**Los que no tienen caja:** gallinas, palomas, gaviotas y ratas, que se escapan solas. Ahora las gallinas se corren antes si uno viene corriendo. Y los sueltos frenan si uno está adelante, así no lo empujan.

**Cómo se probó.** `pruebas/animales.mjs` corre derecho contra uno de cada especie. Perro, caballo, toro, vaca, ternero, buey, chancho, pavo, pato y oveja: no se entró en ninguno. Si uno aparece adentro de una vaca, puede salir caminando. **Falta la garza:** tiene caja, pero no apareció ninguna en la prueba.

### La gente del campo

Al revisar los animales apareció lo mismo con la gente. Los vecinos de la ciudad tienen cuerpo, porque los mueve la física. En el campo solo lo tenían los que juegan a la taba. Se atravesaba a los 12 que están parados, a los 4 que van a pie por el camino y a los 3 que guían los bueyes.

Ahora van en la misma memoria que los animales, con sus propios 24 lugares, así muchos animales juntos no los dejan afuera. La caja es de 44 cm de ancho y 1,66 m de alto.

### Las gaviotas

Había 28, todas enfrente de la plaza. Ahora son 706, en 83 bandos, a lo largo de toda la orilla. Están más juntas frente a la ciudad. Hudson cuenta que en invierno había muchas en la región; el número es un supuesto nuestro ([animales.md](referencias/animales.md)).

![Una bandada levantando vuelo abajo del Fuerte](devlog/113-gaviotas.jpg)

![Gaviotas en la orilla, al sur de la ciudad](devlog/113-sur.jpg)

**Solo se calculan las que están cerca.** Cada bando se queda en su tramo de 90 metros. Parado en la playa, trabajan unas cien. Los cuerpos también se comparten: al alejarse de un bando, los suyos pasan al siguiente.

**La altura de la costa va horneada.** Las gaviotas necesitan saber qué hay debajo para no volar por adentro de un árbol o de un rancho. `costa.mjs` lo calcula una vez y lo guarda en `costa.bin`, de 19 KB. Con `npm run aves` se rehace.

**Lo que salió mal:**
- **Pedían unos 20 KB de memoria por cuadro.** Afuera de la plaza, cada gaviota preguntaba la altura del piso a la función del terreno, que crea objetos. Por eso se horneó.
- **Una quedaba parada donde no se puede,** por un redondeo en el borde de un cuadrado.
- **Dos bandos de la punta sur no bajaban nunca.** Buscaban un lugar distinto del que habían dejado, y en su tramo no hay otro. Ahora vuelven al suyo. Las pruebas cortas, de 40 segundos, no lo mostraban: apareció en la de cuatro minutos.

**Velocidad.** Son números de la máquina de la nube, sin placa de video. Sirven para la cuenta del procesador, no para los cuadros por segundo. **Falta medir en la computadora de Facundo.**

| | ms por cuadro |
|---|---|
| Calcular las aves, parado en la playa | 0,04 |
| Calcular las aves, parado en la plaza | 0,05 |
| La física con 18 cajas de animales | 1,2 a 1,6 |
| La física sin ellas | 1,1 a 1,8 |

La física varía más entre una vuelta y otra que lo que cuestan las cajas.

`pruebas/aves.mjs` marca mal la memoria: unos 1.000 a 1.400 bytes por cuadro, contra un tope de 400. En esta máquina el `main` de antes da lo mismo (1.035 a 1.374), así que no viene de este cambio. Dentro del juego, `pruebas/palomas.mjs` mide entre 300 y 900 bytes y pasa. Falta ver por qué dan distinto.

## 114. Las esquinas, redondas de verdad

Facundo, mirando la ciudad: "las aristas de las casas en las esquinas siguen súper rectas y filosas, pensé que lo habíamos resuelto". Y al trepar una tapia del campo: "esa pared además debería no tener aristas tan filosas".

Tenía razón. **Lo del capítulo 90 doblaba la luz, no la pared:** en los últimos 4 cm de cada canto el sombreador hacía de cuenta que la cara giraba, pero el contorno contra el cielo seguía siendo un ángulo recto. Las casas de la plaza, que vienen del modelo de Blender, no tenían ni eso. Ahora cambia la forma.

![Antes y después](devlog/114-antes-despues.jpg)

**Qué se redondeó.**

| Qué | Radio | Dónde está |
|---|---|---|
| Las casas de la ciudad | 26 a 42 cm en la cal, 16 a 26 en el ladrillo, 20 a 32 en los ranchos | `mundo/ciudad/esquinas.js` |
| Las tapias de la ciudad, en la esquina | 34 a 50 cm | el mismo |
| Las 285 puntas de las casas de la plaza | 10 a 42 cm | `src/dibujo/redondas.js`, al cargar y sin Blender |
| Las casas de campo | 24 a 38 cm | `puntasDe()`, en `mundo/oeste/casas.js` |
| Las tapias de las quintas | El borde de arriba entero y cada punta, en media vuelta | `mundo/oeste/tapia.js` |

Los centímetros son un supuesto: [paredes.md](referencias/paredes.md).

![Una esquina de la plaza, de cerca](devlog/114-plaza.jpg)

**Cómo funciona.** Hay una sola cuenta por esquina, que depende del lugar y no de la cara. La pared, el zócalo, la cornisa y el borde de la vereda se cortan en los mismos planos y se doblan alrededor del mismo eje, así que nada se despega de nada. A la altura en que roza la gente, el canto está un poco más comido. Si la casa de al lado es más baja, se redondea desde donde termina para arriba.

**Las tapias del campo** eran cajas de tres metros puestas en fila, y se veía el corte entre una y otra. Ahora cada tramo termina en media vuelta: en una tapia seguida queda escondida adentro del siguiente, y en una esquina o donde se corta es la punta redonda. El dibujo de la tierra pasa de un tramo al otro.

![Una tapia de las quintas](devlog/114-tapia.jpg)

**Lo que salió mal.**
- **La cornisa quedaba con una muesca en la punta.** En el modelo de la plaza cada lado termina por su cuenta. Ahora se alargan hasta tocarse en diagonal.
- **El revoque se cortaba en el filo.** El dibujo de cada pared empezaba en cualquier lado. Ahora el de una sigue al de la otra. Una casa da la vuelta entera y no cierra justo: en la plaza quedan 23 puntas con el corte, todas arriba del techo del vecino.
- **El sol se cortaba de golpe en la mitad de la curva,** como si siguiera filosa. Para saber si un punto está a la sombra, three.js lo separa un poco de la pared, hacia donde mira la cara. La cara seguía diciendo que miraba para el lado de antes, y medio arco se separaba para adentro. Costó encontrarlo, porque parecía un problema de la luz horneada.
- **La luz horneada también saltaba:** cada pared tiene la suya. En la curva se mezclan las dos.
- **Un pilar blanco suelto en algunas esquinas.** Ya estaba de antes: era un relleno entre la casa y la punta de la manzana. Se sacó.

**Los números.** Contados sin placa de video, en la máquina de la nube:

| Qué | Antes | Ahora |
|---|---|---|
| Triángulos de las 120 manzanas vistas de cerca | 1.555.312 | 1.924.438 |
| Armar una manzana, en el hilo aparte | 44 ms | 69 ms |
| Memoria de las nueve manzanas de cerca | 23,8 MB | 27,9 MB |
| Una casa de campo, en promedio | 323 triángulos | 546 |
| Un tramo de tapia del campo | 20 triángulos | 420 a menos de 22 m, 92 más lejos |

De las manzanas, solo las nueve de alrededor están en la versión de cerca: a más de 60 m se ve la de antes, con la punta recta, y ahí la diferencia es de un punto de la pantalla. **Falta medir los milisegundos con placa de video** (tarea 119).

**Lo que se probó.** `huecos.mjs` da 0. `encimadas.mjs` da lo mismo que antes. `torcidas.mjs`: lo apoyado en un frente se separa 1,54 cm como mucho, igual que antes. Los 227 negocios siguen con su hueco bien. Se rehicieron los lugares de los carteles y de los pájaros.

**Lo que queda derecho:** el Cabildo, la Recova, el Fuerte y las iglesias, que levantaron maestros de obra. La física también sigue con la punta recta: son pocos centímetros.

## 115. El puerto

Facundo pidió (2/1/2027) averiguar cómo era el movimiento del puerto y llevarlo al juego: los botes que iban y venían de los barcos, los caballos con el agua a media panza y la gente con cajas y bolsas. Lo que se encontró, con sus fuentes, está en [referencias/puerto.md](referencias/puerto.md).

**Cómo era.** No había muelle que sirviera. El río es tan playo que los barcos grandes quedaban a varias leguas. De ahí se pasaba a un bote, y del bote a una carretilla de ruedas de 2,4 metros que se metía en el agua, con dos caballos y el que manejaba montado en uno. Todo eso lo dibujó y lo contó Emeric Essex Vidal, que vivió acá entre 1816 y 1818.

![Al lado del Fuerte: los pasajeros pasan del bote a la carretilla](devlog/115-desembarco.jpg)

**Qué se ve ahora.**
- **Al lado del Fuerte, los pasajeros.** Dos carretillas entran al río y esperan. El bote llega a remo, levanta los remos, gira y arrima la punta a la cola. La gente cruza, la carretilla vuelve a tierra y baja por una escalerita. Cerca, una lancha varada se descarga a mano.
- **Frente a la Aduana, la carga.** Entran cajones, barriles, tercios de yerba y bolsas; salen cueros. Los cargadores los llevan al hombro entre la pila y un portón.
- **Gente a caballo** por el agua, y tres barcos más fondeados cerca.
- **De noche no trabaja nadie.** Es un supuesto.

![Frente a la Aduana: la pila de bultos y los cargadores](devlog/115-aduana.jpg)

**La espuma.** Facundo vio las primeras fotos y pidió "un toque blanco" alrededor de lo que toca el agua. Una imagen de 64 × 64 metros acompaña a la cámara, y veinte veces por segundo cada cosa estampa ahí su forma. Lo que ya estaba se apaga de a poco, y así el que anda deja una estela sin que haya que guardar por dónde pasó. El agua lee esa imagen una vez por punto y la rompe en burbujas: cuesta casi lo mismo con diez cosas que con cien.

![La espuma en la rueda y al lado de los caballos](devlog/115-espuma.jpg)

**Lo que salió mal.**
- **El palo cruzado de la punta** les atravesaba el pecho a los caballos. Según Vidal iban atados al pértigo con lonjas de cuero, así que se sacó.
- **La bolsa que ya estaba en el juego era un atado de trigo.** Las de arpillera, los tercios y los fardos se hicieron de nuevo.
- **La espuma, primero, era una mancha blanca pareja,** y después casi no se veía. Ahora es pareja solo pegada a la cosa.
- **El pasto tapaba la pila de la Aduana** y el camino. Ahí el piso quedó pisado.
- **Se veía el río adentro del bote.** El piso quedaba abajo del agua. Ahora tiene tablas, apenas más altas.
- **El dibujo de los listones se corría** al andar la carretilla: estaba medido desde el mundo y no desde ella. Lo encontró `pruebas/quietos.mjs`.
- **Preguntar la altura del piso era lo más caro.** Se hace unas cuarenta veces por cuadro, y cada vez se sumaban varios ruidos. Ahora se hornea al cargar.

**Números,** en la máquina de la nube: mover los dos lugares llevaba 56 microsegundos por cuadro con la altura calculada, y lleva 34 con la altura horneada. La memoria que pide cada cuadro bajó de 2.659 a 1.461 bytes: son números sueltos, sin objetos ni listas. Si uno está a más de 300 metros, no se mueve nada.

**Cómo se prueba.** `node pruebas/puerto.mjs` corre 25 minutos de trabajo en [el prototipo](../prototipos/puerto.html) y mira que nadie quede esperando más de la cuenta.

**Lo que falta.** Medirlo con placa de video, conversar con la gente del puerto y que se oigan los remos. Tampoco está el camino hondo de la Aduana, con el jinete que frenaba los carros con el lazo: hay que tocar el terreno.

## 116. La llegada: un cuarto y veinte naranjas

Facundo pidió (2/1/2027) la historia del juego. Uno llega de Tucumán en carreta por el Camino Real, sin conocer a nadie. Le agradece al carretero, habla con la gente del camino, alquila un cuarto con la última plata y al día siguiente junta naranjas.

Por ahora está en [su página](../prototipos/historia.html), para probarla antes de pasarla al juego. De punta a punta lleva unos diez minutos.

![Arriba, la sala de doña Petrona Arce y el rancho de Rosa Cabral, de tarde. Abajo, el taller de Jaime Puig y el cuarto que alquila Petrona, a la mañana](devlog/116-casas.jpg)

**Cómo funciona.**
1. **La carreta** hace el último tramo, 39 segundos. Uno va sentado atrás de los bueyes. Con Espacio se saltea.
2. **La gente.** Son ocho, con el mismo sistema de charla del juego. El libreto es `recursos/dialogos/llegada.ink`.
3. **Las tres casas.** Se golpea y contestan de adentro. Una es de una viuda, otra de una parda libre que hace empanadas y la tercera de un tonelero catalán. Todas piden un peso por semana, ocho reales, que es lo que uno trae. Los dueños cuentan dónde comer y qué negocios hay.
4. **Las naranjas.** Las que se alcanzan se encienden. Con E, el personaje se acomoda, estira el brazo y la agarra. Con veinte, don Cipriano paga tres reales y regala diez.
5. **Lo que se lleva** se abre con la I. Las naranjas se pueden comer.

![La mano llega a la naranja](devlog/116-naranja.jpg)

![El inventario](devlog/116-bolsa.jpg)

**Las casas se hacen con un script,** `npm run cuartos`, y vienen con la luz calculada para la mañana, la tarde y la noche. Tarda un minuto. Son 83 mil, 72 mil y 110 mil triángulos, y las tres pesan 13,1 MB. Los cantos de las paredes, las aberturas y las cornisas son redondos en la forma: el radio va de 3 cm en las cornisas a 7,5 en el adobe.

![Las tres casas por afuera, y el viaje](devlog/116-afuera.jpg)

**Qué es dato y qué no** está en [referencias/historia.md](referencias/historia.md). Alquilar cuartos de la propia casa era común, y muchas viudas vivían de eso. El precio y la paga son supuestos: no aparecieron los de 1806.

**La fecha.** La había puesto en julio, con los ingleses adentro. Facundo aclaró que se llega una semana antes que ellos, así que el día 0 es el miércoles 18 de junio. Es el mismo calendario que usan los hilos de los vecinos y de los periódicos.

**Lo que salió mal.**
- **El pasto crecía adentro de las casas.** Ahora `reserva`, en `campo.js`, deja un lugar sin plantas.
- **Los cuartos eran una cueva a la mañana.** La luz estaba bien calculada, pero el ojo se acostumbra a un cuarto con una ventanita y la pantalla no. Ahora la luz del día se sube adentro, sin tocar la de afuera.
- **Manchas en las paredes.** Con 384 rayos por punto, unos le pegaban a la ventana y otros no. Con 1.200 quedaron lisas.
- **Una raya de luz en un rincón** de lo de Petrona. Faltaba un pedazo de pared en la punta, y los costados de las puertas miraban para adentro del muro.
- **Una charla que no terminaba nunca:** el libreto no se enteraba de que uno ya había alquilado. Ahora lo anota él mismo.

**Los árboles blancos, también en el juego.** Mirando para el lado del sol, las copas a más de unos metros salían blancas, como florecidas. La foto de las hojas guarda el promedio de para dónde miran, y visto de costado ese promedio brillaba como un espejo. Se corrigió en `materia.js`.

![Antes y después, desde el mismo lugar](devlog/116-naranjos.jpg)

**Cómo se probó.** `node pruebas/historia.mjs` juega la historia entera, una vez con cada casa: las tres llegan al final con tres reales y diez naranjas. Los textos entran en 1024 × 768, 1280 × 720, 1920 × 1080, 2560 × 1440 y 2560 × 1080.

**Falta medir en la computadora de Facundo.** Todo se hizo en la nube, sin placa de video: no se sabe a cuántos cuadros va, ni cuánto cuesta el cambio en los árboles.

## 117. El mercado se patea, y las vendedoras se enojan

Facundo pidió (2/1/2027) que al pasar corriendo por encima de lo que se vende en el suelo, cada zapallo y cada fruta salga volando, con física recién desde que uno los toca. Que los que venden se enojen, levanten los brazos y griten, sin audio por ahora. Y que los troncos y las piedras tirados se sientan pesados.

![El mercado después de una corrida](devlog/117-desparramo.jpg)

**Cómo anda.** En el mercado hay 2.072 piezas. Mientras nadie las toca son un dibujo y no cuestan nada en la física. Cuando uno pisa una pila, cada pieza pasa a ser un cuerpo de verdad, y deja de serlo cuando se queda quieta. Lo que vuela desarma la pila de al lado, los huevos se rompen y lo pateado lo frena un poco a uno. Si uno se aleja 75 metros, todo vuelve a su lugar.

**Las que venden.** Un roce las hace quejarse sentadas. Si les pasan por encima se paran de golpe, levantan los brazos, gritan, amenazan, se agarran la cabeza y al rato se sientan. Las de al lado dan vuelta la cabeza. El grito va escrito arriba de cada una, tres a la vez como mucho.

![A la izquierda tranquilas, a la derecha enojadas](devlog/117-enojadas.jpg)

**La cara de enojo** ya estaba hecha para el editor de personajes, que la calcula en cada cuadro sobre una cabeza de 20.000 puntos. `mundo/vida/enojo_hornear.py` la pasa una sola vez a la cabeza del juego: 82 KB para las dos mujeres. Jugando la aplica la placa.

**Sin rebozo.** El rebozo se cruzaba con el cuerpo al levantar los brazos. Primero lo hice chocar contra el torso, y quedó bastante bien. Facundo propuso algo mejor: que las que venden no lo lleven. Es un supuesto, porque en julio hace frío: está en [referencias/mercaderia.md](referencias/mercaderia.md).

**Qué más tiene física ahora.**

| Cosa | Qué hace |
|---|---|
| Troncos, barriles, barricas, cajones y bolsas de trigo | Pesan de 22 a 56 kilos. Se corren apenas y frenan al que los empuja |
| Leños, piedras y huesos de al lado de los ranchos | Se pueden patear, y van cerca: una piedra, de 50 a 80 cm |
| Baldes, canastas, ollas y cráneos | Salen rodando |
| Las petacas de cuero del mercado | Se corren |

Quedan fijos la leña apilada, los tocones, los fogones, los puestos y las carretas: están clavados, apilados o pesan demasiado para moverlos con el cuerpo. En el campo son 2.750 cosas, y solo tienen cuerpo las que uno tiene al lado: 34 a la vez como mucho.

**Lo que salió mal.**
- **Dos mil cuerpos dormidos también cuestan:** 0,7 ms por paso. Por eso nacen al tocarlos.
- **Las perdices no se dormían nunca.** La forma redondeada que tenían temblaba para siempre. Con una cápsula se quedan quietas.
- **`Math.hypot` pide memoria** cada vez que se la llama. La reemplacé por una cuenta propia.
- **Al pararse, la pollera se hundía en la tierra y dejaba las rodillas al aire.** Estaba cosida a la cadera. Ahora tiene treinta huesos propios (`falda.js`).
- **A la mujer le faltaba la piel de los antebrazos,** que antes tapaba el rebozo. Su cuerpo y el de la negra tienen los mismos puntos, así que copié los triángulos que faltaban.
- **La primera cara de enojo daba miedo:** las cejas se metían en los ojos. Quedó a la mitad.
- **En el prototipo las cejas salían blancas.** El pelo fino dejaba ver el fondo claro de la página. En el juego no pasaba.

- **De lejos, a las que venden les faltaba medio torso.** Los modelos de lejos no traían lo que tapaba el rebozo. Ahora tienen los suyos, sacados de las mallas de cerca (`blender/gente/sin_rebozo.mjs`, 279 KB). Lo encontré mirando una foto del prototipo, no con una prueba.

**Números.** El juego completo, en la nube, sin placa de video, con la misma corrida por el mercado antes y después. Cada valor es la mediana de 18 muestras en seis segundos.

| Hilo de la física, ms por paso | Antes | Después |
|---|---|---|
| Mirando el mercado quieto | 3,70 | 3,38 |
| Corriendo por encima de la mercadería | 3,97 | 4,05 |

La diferencia está adentro de lo que varía una corrida a otra: no se nota. En Node, sin el resto del juego, patear cuesta 0,10 ms por paso, Rapier 0,50 y leer 0,07, con 141 cuerpos a la vez como mucho. Una vez caliente pide 16 bytes por paso, menos de 1 KB por segundo.

**Falta medir en la computadora de Facundo** el hilo de dibujo y la placa: acá no hay placa de video.

**Cómo se prueba.** `node pruebas/mercaderia.mjs`, sin navegador y en unos segundos. Para verlo sin cargar el juego, [el prototipo](../prototipos/mercado.html).

## 118. Candombe en el barrio del Tambor

Facundo pidió gente tocando tambores de candombe en el barrio donde se hacía, con una grabación de tambores sin voces y tambores de la época. Lo investigado, con sus fuentes y lo que es supuesto, está en [candombe.md](referencias/candombe.md).

**Qué hay.** Al atardecer y a la noche, en el fondo de una casa de Salta entre Chile y México: tres que tocan, dos parejas que bailan, seis que miran y un fogón para templar los cueros. Con los trece se puede hablar. A la mañana no están.

![Al atardecer, en el juego, con calidad media](devlog/118-media.jpg)

![La misma vista con calidad baja, que dibuja el suelo sin fotos](devlog/118-atardecer.jpg)

![De noche](devlog/118-noche.jpg)

![Los dos tambores parados, en el prototipo](devlog/118-manos.jpg)

[El video, con el sonido](devlog/118-candombe.mp4).

**Cómo está hecho.**
- **La música manda.** La grabación venía con la lista de golpes de cada tambor, anotada por los investigadores que la hicieron. `taller/toque.py` recorta 16 compases, los hace repetirse sin corte y guarda el segundo, la fuerza y la mano de cada golpe. En el juego las manos bajan para caer justo ahí, y los que bailan pisan en el pulso.
- **El sonido va con el reloj del juego.** El motor de sonido ahora puede seguir un reloj: si la grabación se adelanta o se atrasa, corrige hasta un 1 % la velocidad, que no se nota. Si la diferencia pasa de 0,15 segundos, corta y entra de nuevo.
- **Los tambores** los hace un script (`taller/tambores.py`): tronco ahuecado a mano, torcido, con las marcas de la azuela, y el cuero clavado al borde. Las fotos de madera y cuero son de Poly Haven.
- **Los brazos** no se calculan jugando. Cada uno tiene una tabla de posturas, de apoyado a levantado, y en cada cuadro se elige entre dos.

**Lo que salió mal.**
- **Busqué tambores ya hechos.** Los libres que encontré tenían pintura, sogas o formas de ahora. Por eso son propios.
- **Las manos parecían garras.** La animación de base trae los dedos cerrados. Se abrieron a mano.
- **Algunos golpes estaban anotados dos veces,** a menos de 90 milésimas: con una sola mano no se puede. Se juntaron.
- **La prueba decía que con nadie se podía hablar.** Miraba la lista de la ciudad, y los del campo tienen otra.
- **Abajo decía "Hablar con undefined".** La página saca del nombre interno de cada uno si es hombre o mujer, y no conocía los nombres nuevos. Lo mostró una foto. Ahora lo mira la prueba.

**Números**, en la máquina de la nube, que no tiene placa de video:

| Qué | Cuánto |
|---|---|
| Decidir qué hace cada uno de los trece | 0,01 a 0,02 ms por cuadro |
| Mover a toda la gente cerca del patio, antes y después | 0,20 ms por cuadro sin el candombe y 0,28 con él. En otra corrida, con la máquina ocupada, 0,30 y 0,57 |
| Mezclar 28 sonidos a la vez, con el reloj puesto | 0,05 ms cada 2,7 |
| Diferencia entre el sonido y las manos | 5 ms; 17 si el juego va 0,5 % más rápido |
| Triángulos de los tres tambores y el banco | unos 11.700 de cerca y 350 desde 16 m |
| Archivos nuevos | 2,2 MB. El banco de sonidos pasó de 9,27 a 9,51 MB |

**Falta medir los cuadros por segundo con placa,** y que Facundo escuche la grabación.

**Lo que se probó.** `pruebas/candombe.mjs`, en el juego: cuándo están, que la mano esté en el cuero en cada golpe, que sean sólidos, que contesten y que en el patio no haya árboles. `pruebas/sonido.mjs`: que el sonido entre donde va el reloj, que lo siga y que vuelva si el juego salta.

**Dónde verlo suelto:** en `prototipos/candombe.html`, también en cámara lenta y con sonido.

## 119. Los vecinos hablan de lo que pasa ese día

Facundo pidió (2/1/2027) que los vecinos conversen entre ellos y que el texto se lea encima al acercarse; que hablen de lo que pasaba de verdad ese día; que las preguntas que uno les hace y las respuestas vayan con eso; que no todos sepan todo; y que se acuerden de lo que hablaron con uno y de lo que pasó en sus vidas. Todo sin darle trabajo al recolector de basura y sin pesar.

![Dos vecinos conversan en la plaza](devlog/119-plaza.jpg)

**El juego ahora empieza el 18 de junio de 1806,** una semana antes del desembarco. Antes empezaba con los ingleses adentro, así que hubo que revisar todo lo que ya decían las personas del juego. Lo que nombra a los ingleses ahora mira la fecha. Las partidas guardadas empiezan de nuevo desde ese día; la vieja queda guardada aparte.

**Qué hay escrito.**
- **40 hechos,** del rumor de velas a la rendición, con el día y el momento en que pasó cada uno. Qué es dato y qué es supuesto, con las fuentes, está en [dia-a-dia.md](referencias/dia-a-dia.md).
- **124 conversaciones** de dos o tres renglones. Cada una dice entre qué días vale, quiénes la pueden tener y qué tienen que saber.
- **16 vidas** que avanzan con los días: el hijo en la milicia, la vaca que aparece en el corral inglés. Son inventadas.

**Quién sabe qué.** Cada hecho sale de un lugar: el río, el Cabildo, el campo. El que está ahí se entera primero, y a los demás les llega horas o días después, o nunca. Algunos lo saben mal ("son cien velas") y otros lo contestan con lo que creen. No se guarda nada de eso: sale de una cuenta con el número de la persona y el del hecho, que siempre da lo mismo.

**Qué puede preguntar uno.** Hasta tres preguntas por persona, de lo que se habla ese día y de lo que uno alcanzó a oír en la calle. Si uno sabe algo que el otro no, se lo puede contar, y queda enterado.

**La memoria.** Cada vecino guarda 24 bytes: cuántas veces hablaron, qué le preguntaron, qué dijo sin estar seguro, hasta dónde contó su vida y qué día fue la última vez. Si contó mal una noticia y después se enteró, se corrige.

**El prototipo** es [charlas.html](../prototipos/charlas.html): doce vecinos y una barra para cambiar el día.

![El prototipo, con el panel de quién sabe qué](devlog/119-prototipo.jpg)

**Números,** en la máquina de la nube, sin placa de video:

| Qué | Cuánto |
|---|---|
| Todos los textos, horneados | 55,4 KB |
| Elegir de qué habla un par | entre 1,1 y 1,9 µs, y 0,4 bytes de memoria por vez |
| Buscar quién conversa cerca, entre 458 personas, cinco veces por segundo | entre 11 y 16 µs |
| Dibujar el texto, por cuadro | entre 0,016 y 0,027 ms |
| Lo guardado de 640 vecinos, como máximo | 15 KB |

Las letras se dibujan una sola vez, cuando empieza cada renglón. Es lo único que crea algo, cada dos o tres segundos. Falta medirlo con placa de video.

**Lo que salió mal.**
- **El calendario iba un día corrido.** El 18 de junio de 1806 fue miércoles.
- **Elegir una charla pedía memoria.** Los números de más de 30 bits no entran en un entero chico de V8 y cada uno se guardaba como un objeto. Ahora se recortan.
- **Las charlas se repetían.** Había una sola marca de "ya la dijeron", y cuando estaban todas marcadas volvían las mismas. Ahora se cuenta cuántas veces salió cada una, y la cuenta baja a la mitad cada día.
- **Un comentario con `//` se comió el final de una línea** y las conversaciones con uno no se cerraban más.
- **En las fotos de la prueba se veía el texto sobre un fondo liso.** No era el juego: la prueba dibujaba por afuera del cuadro, cuando el navegador ya había vaciado el lienzo.
- **Al principio casi nadie conversaba en la plaza:** la gente se para a más de dos metros y medio. Ahora vale hasta 3,1.
- **Hablaban los de atrás.** Entran dos charlas a la vez, y a veces se las llevaban dos pares que no se veían. Ahora solo empiezan los que uno tiene enfrente, y gana el que uno mira.

**Cómo se prueba.** `node --expose-gc pruebas/dichos.mjs` recorre los 70 días sin navegador: que en cada momento haya al menos 26 charlas posibles y que nadie sepa algo antes de que pase. `node pruebas/charlas.mjs` lo prueba adentro del juego. El tamaño de la letra se miró en pantallas de 1024 × 600, 1280 × 720, 1600 × 900 y 2560 × 1440.

**Lo que falta.** Las voces, los gestos del que habla, que se acuerden de lo que uno les hizo, y la bandera inglesa en el Fuerte desde el 28 de junio. Está en el [backlog](BACKLOG.md), del 123 al 128.

## 120. Los papeles de la calle, día por día

Facundo pidió "carteles de verdad de lo que había en las calles día a día". Los periódicos quedaron para después (tarea 129): falta saber dónde los vendían y qué hacía la gente con ellos una vez leídos.

![El pilar del Cabildo y la puerta del Fuerte con los papeles de Beresford, el pasquín contra Sobre Monte y un pedazo que quedó después de la Reconquista](devlog/120-calles.jpg)

**Son trece, y cada uno está en sus días.** Del 18 al 24 de junio hay un bando viejo de Sobre Monte, la proclama de la guerra y el arancel de las pulperías. El 25 aparece el bando para alistarse. Desde el 28 son de Beresford. El 12 de agosto se arrancan y quedan pedazos pegados. Después salen un pasquín contra Sobre Monte y el pedido de donaciones del Cabildo.

**Qué se sabe y qué no.** Está papel por papel en [papeles.md](referencias/papeles.md), y el juego lo muestra al leerlos.

- **Las paredes:** en diciembre de 1805 un escribano anotó dónde dejaba las copias: las puertas del Fuerte y del Cabildo, una esquina de la Merced y la Plaza Chica. "Y demás parajes acostumbrados": cuáles eran no lo dice, así que las otras esquinas son un supuesto.
- **Los textos:** están completos y salen de copias publicadas. Dos papeles son la foto del original.
- **Lo que no se usó:** la cronología del repo traía cinco textos que no son los verdaderos o no tienen fuente. Uno, las reglas de comercio, estaba un mes antes de lo que fue. Quedó corregido ahí mismo.

![La hoja para leer un papel, con el texto, qué es dato y qué es supuesto](devlog/120-leer.jpg)

**Se leen con la E.** Se abre la hoja grande, con el texto en letra clara al lado. Las hojas grandes pesan 2 MB entre todas y cada una se baja recién al abrirla. Al cargar el juego se suman 0,7 MB.

### Cómo está hecho

- **Una sola malla y una sola imagen.** Las formas se arman al cargar. Cuando cambia el día se reescribe la lista de cuáles se dibujan. Por cuadro no se calcula nada; diez veces por segundo se mira si hay uno adelante, sin crear objetos.
- **La pared se mide antes.** Las paredes del juego están torcidas y un papel no tiene grueso que lo disimule: al principio el del Fuerte y los de las pulperías quedaban metidos adentro. Ahora `apoyar.mjs` abre el prototipo, mira la pared debajo de cada papel y guarda nueve alturas en milímetros. Van de 5 cm para adentro a 5 cm para afuera.

### Qué salió mal

- **La primera medición estaba mal en la mitad de los papeles.** La cámara que medía no avisaba qué casas tenía delante y el juego no se las dibujaba. Se notó porque decía que no había pared.
- **En la plaza ya había papeles, inventados y siempre iguales:** un bando con renglones de mentira, una proclama y una copla. Se sacaron. Quedaron las pintadas con carbón, y las que se burlan de Sobre Monte aparecen recién cuando huyó.
- **Dos papeles se pisaban** en una esquina que también es pulpería. Lo encontró `pruebas/papeles.mjs`.

**Falta medir en la computadora de Facundo** cuánto cuestan. Acá no hay placa de video.

## 121. Los vecinos hacen algo

Facundo pidió (2/1/2027) usar las capturas de movimiento para los vecinos: gente sentada contra una pared, otra apoyada, caminando lento y rápido, algún borracho durmiendo en la puerta de una pulpería, y vecinos que charlen parados de distintas formas y sin exagerar los gestos. Y sumar lo que haga falta para que la ciudad se sienta viva y de 1806.

![Arriba, en el juego: dos sentados en la vereda, uno apoyado y dos que charlan. Abajo, el prototipo](devlog/121-vecinos.jpg)

Antes, tres de cada ocho estaban parados en la vereda, todos con la misma postura, y el resto caminaba igual.

**Qué hacen ahora.** Cada movimiento es de una persona real (Carnegie Mellon).

| Qué | Quiénes | De dónde sale |
|---|---|---|
| Charlar, hablando y escuchando | Todos | Lo pidió Facundo |
| Apoyarse de espalda o de hombro, sentarse contra la pared | Hombres del pueblo, esclavos y mujeres (de hombro) | Lo pidió Facundo |
| Dormir la mona al lado de una pulpería, y caminar borracho | Hombres | Gillespie, que estuvo en 1806: pulperías en casi cada esquina, siempre llenas |
| Caminar lento y apurado | Todos | Lo pidió Facundo |
| Barrer la vereda | Esclavos, de mañana | Wilde |
| Fumar | Hombres | Gillespie: todos llevan cigarros de papel |
| Pedir limosna, sobre todo al lado de una iglesia | Hombres | Vidal |
| Rezar cuando tocan la oración, al caer la tarde. Se para toda la calle | Todos, menos los que están en el piso | Wilde |
| Saludarse al cruzarse | Todos | Wilde |

Qué es dato y qué es supuesto está en [la ficha](referencias/vecinos.md). Los señores y las señoras no se sientan ni se apoyan en la calle: es un supuesto.

**Cómo está armado.**
- `blender/gente/paso/calle.py` pasa las capturas a los siete cuerpos, apoya los pies, las manos y la espalda donde van, y escribe `calle.bin`. Son 1,2 MB y tarda cinco segundos.
- `mundo/vida/rincones.mjs` busca con rayos dónde hay un pedazo de pared lisa, sin puertas, rejas ni pilares: 6778 lugares en 221 calles. 55 están al lado de una pulpería y 49, al lado de una iglesia.
- La física elige qué hace cada uno según el lugar, la hora y cuántos hay ya de cada cosa: cuatro barriendo, tres durmiendo y dos pidiendo como mucho. El dibujo pone la animación.
- En una charla habla uno y el otro escucha, y se turnan cada cuatro a nueve segundos. Cuando la charla lleva texto (capítulo 119), habla el que dice cada renglón.

**Lo que salió mal.**
- **Los apoyados no se veían.** Una cuenta empezaba sin uno de sus dos números y los mandaba a ningún lado. Sin una foto en el juego no se notaba.
- **Las escobas crecían solas.** En cada cuadro se multiplicaban por el tamaño de la persona, y llegaron a medir el doble que ella.
- **Uno sentado aparecía parado y se sentaba al acercarse uno.** La mezcla entre dos animaciones quedaba en pausa para los de lejos. Ahora, de lejos, cambia de golpe.
- **Charlaban dos mellizos,** con el mismo cuerpo y el mismo poncho. Ya no se juntan.
- **Los cuerpos sentados quedaban adentro de la pared, los pies flotaban hasta 9 cm y los dedos se abrían al revés.** Se corrigió en el prototipo.

**Números.** Medido en la nube, sin placa de video, antes y después en las mismas condiciones.

| Qué | Antes | Ahora |
|---|---|---|
| Mover todo lo vivo en un cuadro, en San José | 0,27 ms | 0,33 ms |
| Lo mismo, en la calle de las Torres | 0,29 ms | 0,38 ms |
| Elegir qué hace la gente, por paso de la física | 0,0030 y 0,0016 ms | 0,0020 y 0,0012 ms |
| Preparar los cuerpos al cargar | 0,30 s | 0,48 s |
| Memoria de la placa para las animaciones | 12,3 MB | 16,8 MB |

Las animaciones de los que se ven de lejos ahora se guardan con decimales de 16 bits, que ocupan la mitad. Los gestos lentos guardan un cuadro de cada dos. **Falta medir los milisegundos con placa de video** (tarea 130).

**Lo que se probó.** `pruebas/vecinos.mjs`, nueva: que haya de todo sin pasarse, que el apoyado tenga la pared atrás, que en cada charla hable uno solo, que a la oración recen y después sigan. `gente.mjs`: en 13 km andados nadie atravesó una pared. `calles.mjs`: en cinco corridas, tres sin nada que marcar, una con un cambio de lugar a la vista, a 165 m, y otra con uno trabado más de dos segundos. Las dos fueron con otra prueba corriendo al lado, y repetidas solas no volvieron a salir. `pasos.mjs` no anda sin placa; los pasos nuevos patinan hasta 1,1 cm por segundo, según la cuenta que los hornea.

**Dónde verlo suelto:** en `prototipos/calle.html`. [Un video](devlog/121-vecinos.mp4).
