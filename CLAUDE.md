# La Reconquista: Buenos Aires 1806

La ciudad en julio de 1806, en three.js, para caminarla en el navegador. Antes de tocar algo, leé [docs/HANDOFF.md](docs/HANDOFF.md): cómo está armado, cómo se prueba y las trampas conocidas. Lo que falta está en [docs/BACKLOG.md](docs/BACKLOG.md), y lo que ya se decidió sobre el juego, en [docs/PLAN.md](docs/PLAN.md).

Las reglas que siguen las puso Facundo el 1/1/2027. Valen para todo lo que se haga.

## Código

- **Sin presión sobre el recolector de basura (GC).** Lo que corre en cada cuadro no crea nada: ni objetos, ni arrays, ni funciones, ni textos. La memoria se reserva al cargar y se reusa.
- **Typed arrays siempre que se pueda.** Ni objetos ni arrays comunes.
- **No copiar datos entre workers si no hace falta: van en SharedArrayBuffer.** Ya está armado en `src/datos.js`: el que escribe llama a `commit()` y el que lee, a `pull()`. `postMessage` queda para avisos sueltos.
- **Hornear todo lo posible.** Lo que se puede tener precalculado no se calcula con el juego andando. Así se hace ya con la luz, los túneles y la ropa: un script genera el archivo y el juego lo lee.

## Primero un prototipo, después el juego

**Antes de pasar algo al juego se crea un prototipo:** una página aparte en `prototipos/`, para que Facundo lo vea y lo pruebe solo. Cómo están armadas: [docs/HANDOFF-PROTOTIPOS.md](docs/HANDOFF-PROTOTIPOS.md).

## Velocidad: se mide, no se supone

Nada es "más rápido" hasta tener los números de antes y de después, tomados en las mismas condiciones. Van en el devlog.

| Qué se mira | Con qué |
|---|---|
| Milisegundos de cada tarea | La tecla T en el juego, `pruebas/placa.mjs` (placa e hilo de dibujo) y `pruebas/radiografia.mjs` (cosa por cosa) |
| Tiempo de cada función y quién pide memoria | `D:\perf-tools\plaza\hondo.mjs`, modos `cpu` y `heap` |
| Deopts | d8: `D:\perf-tools\v8\release\v8.exe --trace-opt --trace-deopt archivo.js` |
| Código de máquina de una función | d8 de depuración. Cómo se usa: `D:\perf-tools\LEEME.txt` |
| Costo de un sombreador | El HLSL que genera ANGLE: `angleHlslDump.mjs` y `d3dShaderStats.ps1`, en `tests/bench/` del repo de WeedJS |

Se mide en esta computadora, con la ventana de Chrome a la vista y de a una medición por vez.

## Historia: se investiga, no se supone

- **Antes de hacer algo, averiguar cómo era en Buenos Aires en 1806:** cómo se vivía y cómo se veía todo. Pinturas, planos, documentos y viajeros.
- **Dejar escrito lo que respalda cada decisión,** en `docs/referencias/`, con el enlace a cada fuente. Separar qué es dato y qué es supuesto.
- **Si solo hay descripciones escritas, pedirle imágenes de referencia a Gemini,** con Nano Banana 3. El pedido lleva todo el detalle que dio la investigación. Se hace en https://gemini.google.com/image, con el Chrome de Facundo.
- **Esas imágenes van en `docs/referencias/gemini/`,** y en su [LEEME.md](docs/referencias/gemini/LEEME.md) se anota qué muestra cada una y qué no hay que copiar. Sirven para el aspecto: no prueban nada sobre 1806.

## Pantallas

- **El juego no va a andar en celulares.** Sería demasiada optimización. No se diseña, no se prueba ni se optimiza para eso.
- **La interfaz sí se adapta a distintas resoluciones de pantalla.** Cada cambio de interfaz se prueba en varias.

## Devlog

**Todo lo que se hace se documenta en [docs/DEVLOG.md](docs/DEVLOG.md):** qué se hizo, por qué, qué salió mal, qué se aprendió y los números medidos. Un capítulo por tema, con el número siguiente, y las imágenes en `docs/devlog/`.
