# Entrar al Cabildo

Plan de la tarea 77 del [backlog](../BACKLOG.md). Qué se sabe del edificio y con qué certeza está en [la ficha del Cabildo](../referencias/cabildo.md); los números de cada cuarto, en [`mundo/cabildo/planta.js`](../../mundo/cabildo/planta.js).

**Hecho el 1 de enero de 2027.** Cómo salió y cuánto cuesta, en el capítulo 87 del [devlog](../DEVLOG.md). Lo que terminó distinto de lo que dice este plan:

- **El calabozo de abajo no es un cuarto más del Cabildo:** sigue siendo parte de los túneles. Se baja por la escalera del patio chico y en la puerta se aprieta la E.
- **La gente son veintiuna personas,** no catorce.
- **Dos calabozos están cerrados con candado,** con un preso atrás de la reja. A todos los demás cuartos se entra.
- **Hay velas prendidas de día** en la capilla, la escalera y los cuartos del alcaide, que casi no tienen ventanas.

Lo que sigue es el plan como se escribió.

**Está cuando:** se recorre la planta baja y la Sala Capitular sin pantallas de carga, y al túnel se baja por el calabozo y no desde la puerta de la plaza.

## Cómo se entra

**Caminando, sin corte.** El Cabildo por dentro no es otra escena, como los túneles: está en su lugar, atrás de las puertas. Así, desde el zaguán se ve la plaza, desde el patio se ve la torre, y desde el balcón de la Sala Capitular se ve todo. Eso último es lo mejor que puede dar esta tarea.

| Recorrido | Por dónde |
|---|---|
| Plaza → patio | Galería, zaguán, patio principal |
| Plaza → Sala Capitular | Galería, cuarto de paso, escalera vieja, antesala, sala, balcón |
| Patio → túnel | Patio chico, escalera al calabozo subterráneo, puerta. Ahí sí se aprieta la E, porque los túneles son otra escena |

## Qué hay hoy

`blender/plaza.py` hace la fachada, las dos galerías, un muro de fondo con once puertas (a 4,6 m del frente) y atrás un bloque macizo hasta los 15 m. Después hay un patio de 45 × 31 m con dos alas, que no se parece a la planta: el patio de verdad mide 9 × 27.

**Se queda:** la fachada, las galerías, el balcón, el techo de tejas y la torre. **Se va:** el muro de fondo, el bloque macizo, las alas y el aljibe del patio.

Las once puertas están en el medio de cada arco. Los cuartos de la planta, no: en dos arcos cae una pared. Ahí no va puerta.

| Arco (metros al norte del medio) | Qué hay atrás | Puerta |
|---|---|---|
| −27 · −21,6 | Escribanías | Sí |
| −16,2 | Paso a la escalera vieja | Sí, abierta |
| −10,8 | Pared entre la escribanía angosta y la guardia | No. Una ventana con reja a cada lado |
| −5,4 | Cuerpo de guardia | Sí, abierta |
| 0 | Zaguán | Portón de 2,6 m, abierto |
| 5,4 | Oficial | Sí |
| 10,8 | Alcaidía | Sí, corrida 1 m al norte |
| 16,2 | Pared | No. Una ventana con reja |
| 21,6 · 27 | Escribanías | Sí |

## Lo que hay que inventar

Nada de esto figura en ninguna fuente. Va anotado como supuesto en la ficha y en el cartel del juego.

- **El alto de los cuartos** sale de la fachada: 4,9 m libres abajo y 5 arriba.
- **La escalera vieja:** su caja de 5 × 3,4 m es segura. Entran dos tramos de quince escalones, de ladrillo con el borde de madera, y un descanso.
- **La Sala Capitular** va sobre el zaguán, de 16 × 5,5 m, con tres puertas al balcón. Antes, una antesala.
- **La escalera al calabozo subterráneo:** catorce escalones en el patio chico. Entran justo entre la puerta que ya existe en el túnel y el final del patio.
- **Por dónde se entra a cada cuarto de atrás.**

El resto de los altos queda con las puertas cerradas.

**Julio de 1806.** La ciudad estaba ocupada y el Cabildo siguió reuniéndose. En el juego no hay ingleses a la vista, y acá tampoco.

## Cómo se hace

Igual que los túneles: los números en un archivo, y un programa que levanta las paredes. Se corrige un número y se vuelve a correr.

| Pieza | Archivo | Qué hace |
|---|---|---|
| Números | `mundo/cabildo/planta.js` | Se le suman los huecos (puertas, ventanas y rejas), los altos y las escaleras |
| Paredes | `mundo/cabildo/levantar.mjs` | Muros con sus huecos, pisos, techos de vigas, bóvedas y escalones. También las paredes para chocar |
| Luz | `blender/cabildo/hornear.py` | La de la pulpería, con el sol y el cielo de `hornear_luz.py`. Una imagen por momento del día y una grilla en el aire para la gente y los muebles |
| Muebles | `blender/cabildo/cosas.py` | Modelos de Poly Haven (CC0), como en la pulpería. Lo que no haya, con fotos de madera y hierro. Nada de cajas lisas |
| Juego | `mundo/cabildo/cabildo.js` | Baja todo cuando uno se acerca o se queda quieto, y nunca durante la carga |
| Física | `src/fisica.js`, `src/terreno.js` | Las paredes, y un pozo en el terreno debajo del patio chico |

Cuatro cosas que pueden salir mal:

- **El pozo.** El piso de la plaza es una malla de puntos cada 2,4 m, así que el pozo queda más ancho que la escalera. Lo tapan los pisos del Cabildo, que son propios. Hay que mirar que nada más use ese piso.
- **La luz de la plaza está guardada en imágenes.** Si cambia `plaza.py` hay que rehacer toda la cadena (`npm run modelo`), y el frente tiene que quedar igual que hoy. Se compara foto contra foto.
- **La luz del día que entra por una puerta es mucha más que la de adentro.** El ojo del juego ya se acomoda, pero lo hace por la cámara. Hay que mirar el zaguán en los dos sentidos.
- **La pulpería ya usa la grilla de luz en el aire, y hay lugar para una sola.** Están a 130 m: se usa la de la que esté más cerca.

## Etapas

Cada una termina con una foto, las pruebas y un commit en `optimizar`.

| | Qué | Está cuando |
|---|---|---|
| 1 | **Los números.** Huecos, altos y escaleras, y el plano dibujado de nuevo con las puertas | En el plano se puede seguir con el dedo cada recorrido, y ningún cuarto queda sin entrada |
| 2 | **Las paredes, en gris.** Se saca el bloque macizo y se camina | Una persona entra a todos los cuartos, sube a la sala, sale al balcón y baja al calabozo, sin trabarse ni caerse. La plaza se ve igual que antes |
| 3 | **La luz** | Los cuatro momentos del día, sin manchas en los rincones ni luz que se cuele por las paredes |
| 4 | **Puertas, rejas, pisos y techos** | De cerca aguanta la mirada, como la pulpería |
| 5 | **Los muebles.** Primero la sala y la guardia; después las escribanías, la capilla y los calabozos | Cada cuarto se entiende sin leer el cartel |
| 6 | **La gente.** Unos catorce: escribanos, dos de guardia, el alcaide con sus llaves, presos atrás de las rejas, mujeres en su patio, y arriba tres regidores y el portero | Se puede hablar con todos, y cada uno está donde corresponde a esa hora |
| 7 | **El túnel por el calabozo.** Se muda la boca, y el botón del túnel sigue andando | `pruebas/tuneles.mjs` pasa con la entrada nueva |
| 8 | **Que vaya a 60** | 60 cuadros en Alta en los cuartos, el patio y el balcón; la plaza cuesta lo mismo que antes; ningún cuadro de más de 50 ms al entrar |

## Topes

- **Descarga:** 8 MB como mucho, y solo para el que se acerca. Hoy el juego entero pesa unos 100.
- **Placa:** desde la plaza, hasta 0,3 ms más que hoy. Si adentro no alcanza, cada cuarto anota de antemano qué otros se ven desde él, y lo demás no se dibuja.
- **Gente de cerca:** hay 16 cuerpos con esqueleto para toda la escena. En un cuarto no entran más de cinco personas.

## La Sala Capitular

Es lo que más se va a mirar. El dosel de damasco carmesí y el retrato del rey figuran en las cuentas del Cabildo; los escaños y las alfombras inglesas los repiten varios libros sin citar el acta.

- **El retrato:** Carlos IV, de un cuadro de la época que ya es de todos. Queda anotado en [las licencias](../LICENCIAS.md).
- **El dosel:** tela de verdad, calculada una sola vez y guardada. No hace falta que se mueva.
- **La mesa**, con tapete, tinteros, velas y papeles.

## La prueba nueva

`pruebas/cabildo.mjs` camina cada recorrido solo, con el cuerpo del juego, y anota si se traba, si cae o si atraviesa algo. Con `SALE=carpeta` saca una foto de cada cuarto en los cuatro momentos. En menos de un minuto, partida en tandas.
