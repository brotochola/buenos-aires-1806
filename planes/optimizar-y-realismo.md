# Plaza Mayor 1806: más rápido y más realista

## Context

Facundo pidió optimizar el juego sin perder calidad y, a la vez, que se vea más realista sin perder velocidad. Eligió:

- **Meta:** calidad Alta a 60 en todos lados, en la GTX 1650, con 400 personas. Primero se ahorra; cada mejora visual entra solo si cabe en lo ahorrado.
- **Lo que más molesta a la vista:** el suelo, y la gente y la ropa.
- **Método:** como en WeedJS, con trazas hondas de la CPU (perfil, basura, deopts, ensamblador) y también de la placa.

**Dónde estamos** (medido ayer: Alta, 1920×950, 400 personas; para 60 hay que bajar de 16,6 ms):

| Vista | Placa | Hilo de dibujo | Cuadros |
|---|---|---|---|
| Mercado | 25,7 a 27,8 ms | 12 a 13 ms | 40 |
| Arco | 23,1 a 23,6 ms | | 43 |
| Vado | 15,4 a 16 ms | 7 ms | 60 |
| Puente | 16,1 ms | | 60 |
| Domingo | 12,3 ms | | 60 |

**Por qué el mercado es lento** (deducido de esas medidas y de contar triángulos; la etapa 1 lo confirma):

1. **Es la geometría, no los píxeles.** Bajar la resolución casi no ayuda: unos 17 de los 25 ms del mercado no dependen de ella.
2. **Se dibuja lo que no se ve.** De 1,37 millones de triángulos de gente, 0,58 caen dentro de la vista. Con los objetos repetidos es peor: 51.700 contra 11.200. Hay 24 lugares con `frustumCulled = false`.
3. **La gente lejana es demasiado fina.** Alguien de 20 píxeles de alto lleva 1.500 triángulos, y cada vértice calcula su pose dos veces (hasta 48 lecturas de textura).
4. **En el campo pesa el suelo:** unos 8 de los 14 ms.
5. **La oclusión redibuja la escena entera** para sacar las normales. Por eso cuesta 5 a 10 ms y solo está en Máxima.

**Presupuesto en Alta:** la peor vista hasta 14 ms de placa después de ahorrar, y hasta 16 con todas las mejoras. Hilo de dibujo, hasta 8 ms.

## Etapas

### 0. Cerrar lo de ayer
La unión con `origin/main` quedó por la mitad: los conflictos están resueltos, pero falta guardarla.
- Correr `pruebas/quietos.mjs`, `pruebas/orillas.mjs` y todas las vistas sin errores; guardar y subir a `main` (ya lo pidió).
- Rama nueva `optimizar`. Este plan va a `planes/optimizar-y-realismo.md`. En BACKLOG, la **40** es "Optimizar"; el suelo sigue siendo la 12, la gente la 13, las trabas la 39 y el mercado lento la 38.

### 1. Trazas hondas, antes de tocar nada
Vistas: mercado, arco, vado y una corrida por el campo. Se arma sobre `abre()` de `pruebas/placa.mjs`, que ya llega a los tres hilos; solo gana una opción para pasarle banderas a Chrome. WeedJS no se toca: las copias adaptadas van en `D:\perf-tools\plaza\`, fuera del repo.

| Qué se mira | Con qué |
|---|---|
| Tiempo por función, en los tres hilos | `Profiler` de Chrome por hilo |
| Basura por cuadro y quién la hace | Muestreo de memoria, como `heapSampleWorkers.mjs` |
| Deopts, recompilaciones, funciones que no llegan a TurboFan | Registros de V8 con `summarizeV8Deopt.mjs` y `summarizeV8Code.mjs` (copia: solo reconocen los hilos de WeedJS) |
| Llamadas a WebGL, repetidas, y bytes subidos por cuadro | `glFrameRecorder.mjs` (copia: busca el contexto de Pixi) |
| Tiempo de placa de cada dibujo; vértices contra píxeles | El mismo, con `--gpu-draws` y recorte a 1 píxel |
| Costo real de cada sombreador (instrucciones, lecturas) | HLSL de ANGLE + `d3dShaderStats.ps1`, que sirve tal cual |
| Trabajo del proceso de la placa | `summariseTrace()` de `gpuProcessTrace.mjs` |

- Antes de creerle a cada herramienta, se prueba con algo conocido (por ejemplo, 0 contra 400 personas).
- **Sale:** una tabla de los gastos ordenados. Si contradice el diagnóstico, cambia el orden de las etapas 2 a 6 y lo aviso.

### 2. No dibujar lo que no se ve
Es el ahorro más grande: estimo 8 a 9 ms en el mercado, a confirmar.
- **Recorte por vista** de cada instancia, con margen, en gente, cuerpos de cerca, objetos, piedritas y plantas: `actualiza()` en `vida.js`; `repartir()` y piedritas en `visor.js`; lo mismo en `oeste/`, `ciudad/` y `plantas/plantas.js`. Un solo ayudante compartido.
- **Las sombras no se recortan con la cámara:** el que está fuera de cuadro sigue dando sombra. La gente ya tiene dobles de sombra (`dobles()`); los objetos necesitan la lista completa cuando se rehace la sombra quieta (`cambiaQuieto()`).
- **Cuarto nivel de gente,** de unos 300 triángulos desde unos 45 m, con el método de `blender/fauna/lejos.mjs`.
- **Mercancía del mercado** (146.000 triángulos siempre enteros): versión liviana de lejos.
- **La pose, una vez por vértice** en vez de dos: `posa()` en `materia.js`.
- **Subir solo las instancias usadas,** no las 500 en cada cuadro.

### 3. Oclusión y orden de dibujo
- **Oclusión sin redibujar la escena:** `GTAOPass.setGBuffer()` con la profundidad que ya existe, a media resolución. Si queda cerca de 2 ms, pasa a Alta: apoya a la gente y a las paredes en el piso.
- **Suelo y cielo al final** (`renderOrder`), para no pintar lo que después se tapa. La pasada previa de profundidad ya se probó y dio 3 %: no se repite.

### 4. El suelo: ahorro y realismo en la misma obra
Se rehace una sola vez `materiaSuelo` (`materia.js`).
- **Ahorro:** lo que cambia despacio (tintes, humedad, senderos, huellas) se calcula una vez en un mapa alrededor de la cámara; por cuadro queda solo el detalle de cerca. El campo deja de leer el empedrado, que ahí nunca aparece.
- **Realismo:**
  - Fuera los puntitos negros: vienen de la sombra propia, demasiado dura.
  - Tierra apisonada con relieve suave, en vez de la costra pareja de ahora.
  - Senderos gastados por donde la gente camina de verdad (los recorridos `R1` de `visor.js`), huellas de carreta, barro al pie de las paredes, paja junto a los puestos.
  - Matas y yuyos escaneados, de fuente libre.
- Sin charcos ni agua, como ya se decidió.

### 5. La gente y la ropa
En `materiaGente` y `mugre()` (`materia.js`), `vida.js` y `personas.js`.
- **Las manchas que parecen agujeros:** la mugre pasa a ser polvo en el ruedo, roce en codos y rodillas, y sudor.
- **Arrugas y costuras** con mapas de normales, en vez del dibujo por fórmula; trama de la tela solo de muy cerca.
- **Jinetes** sin pantalón de aspecto vaquero. **Más variedad** de caras y telas.
- **Caras a contraluz** menos negras.
- Antes de modelar, buscar un modelo libre.

### 6. El código, a fondo
Con la placa aliviada, el límite puede pasar al hilo de dibujo.
- Sacar la basura por cuadro (copias, `sort` y `filter` en `actualiza()`) y los deopts que se repiten.
- Los bucles calientes (`repartir`, `actualiza`, `vive`, `ponManchas`, piedritas) pasan a módulos chicos con arreglos tipados. Así d8 los corre solos y se lee su ensamblador (`D:\perf-tools\d8kit`).
- **Tope:** ensamblador solo para funciones que pesen más del 3 % de su hilo. Lo que mueva menos de 0,1 ms no se persigue.
- Si un bucle largo lo justifica, wasm con SIMD.

### 7. Sin trabas la primera vez
Compilar todos los sombreadores y subir las texturas durante la carga, ampliando el `compileAsync` de `afinar()`, que hoy cubre solo algunos materiales (tarea 39).

### 8. Solo si sobra presupuesto
Cielo con nubes horneadas para los cuatro momentos (hoy son planas y se calculan en cada píxel), sombra de nubes en el campo, polvo en el aire y texturas comprimidas para bajar la memoria.

## Reglas
- **Alta no pierde calidad.** Bajar resolución, bordes o cantidad de gente no cuenta como ahorro. Si con las etapas 2 a 4 el mercado no llega a 60, lo digo con los números y decide Facundo.
- Cada etapa: medir antes y después, fotos de antes y después, y commits chicos con sus números. Si una mejora no cabe, se achica o no entra.
- Un material que cambia necesita cambiar también su `customProgramCacheKey`.
- Un solo Chrome midiendo por vez, sin sonido y con la notebook enchufada.
- `main` publica sola: después de la etapa 0, no se sube nada ahí sin su visto bueno.

## Verificación
1. **Velocidad:** `node pruebas/placa.mjs mercado,arco,vado,domingo,puente "alta" "maxima"`, base contra rama. Listo cuando las cinco vistas dan 60 en Alta con 400 personas y hasta 16 ms de placa.
2. **Que no cambie lo que no debía:** en las etapas 2, 3 y 6, fotos iguales salvo la oclusión nueva, y nada que aparezca o desaparezca en los bordes al girar rápido. Se mira en movimiento, no solo en fotos.
3. **Sombras y orillas:** `pruebas/quietos.mjs`, `pruebas/orillas.mjs`, `pruebas/huecos.mjs` y `pruebas/encimadas.mjs`.
4. **Los cuatro momentos del día** y todas las vistas, sin errores en consola.
5. **Trabas:** correr plaza → campo → pulpería y mirar el cuadro más largo, antes y después de la etapa 7.
6. **Realismo:** fotos al lado de las de `referencias/`; el visto bueno del suelo y de la ropa es de Facundo.
7. **Al cerrar cada etapa:** capítulo en `DEVLOG.md` con imágenes, y `BACKLOG.md` y `HANDOFF.md` al día.
