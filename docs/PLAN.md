# Reglas y decisiones

Lo que ya se decidió sobre el juego y no hay que volver a discutir. **Lo que falta hacer está en [BACKLOG.md](BACKLOG.md).** Lo que es solo una idea para algún día va en [IDEAS.md](IDEAS.md), y lo ya hecho se cuenta en [DEVLOG.md](DEVLOG.md).

## Reglas que valen siempre
- Aspecto realista, nada de low poly.
- Sin agua ni charcos en el piso, y nada que de lejos parezca un charco. Los arroyos sí llevan agua (pedido del 30/12/2026).
- Los hilos comparten memoria (SharedArrayBuffer), y el sitio va en Vercel, que deja poner las cabeceras COOP y COEP que eso pide (Facundo, 31/12/2026). Hay un solo camino: sin las cabeceras el juego lo dice y no arranca.
- Por ahora, sin ingleses, voces ni movimiento de bocas.
- **Antes de modelar algo de cero, buscar si ya existe un modelo libre y adaptarlo.** Catálogos en `blender/pulperia/baja.py`.

## Licencias que Facundo aprobó
- **El camino está acortado:** 1 km del fin de la ciudad a Miserere y 1,5 km de ahí a Flores. "Se me hace muy largo".
- **Flores tiene plaza y capilla,** aunque en julio de 1806 no estaban.
- **Hay túneles bajo la plaza,** hasta San Ignacio, la Catedral y el Fuerte, aunque nadie los encontró. Los del Cabildo sí existen ([`docs/referencias/tuneles.md`](referencias/tuneles.md)).
- **Hay carteles** de calles y de puntos de interés, aunque no los hubiera en la época ([`docs/referencias/carteles.md`](referencias/carteles.md)).
- **Los árboles tienen hojas** aunque sea invierno. Unos más, otros menos, nunca todo pelado.

## Cómo tiene que ser cada cosa

**El campo.** Tiene que verse como [esta pintura](referencias/pueyrredon-un-alto-en-la-pulperia-c1860.jpg) (Prilidiano Pueyrredón, *Un alto en la pulpería*, hacia 1860), que a Facundo le encanta: camino de tierra naranja en curva, lomadas verdes, nubes altas, una carreta con toldo de cuero y bueyes, la pulpería blanca con alero de tejas y revoque caído, cercos de cactus y vacas a lo lejos. Ojo: es de unos cincuenta años después, así que la ropa hay que ajustarla a 1806.
- Manzana por manzana, según el [plano de la defensa](referencias/manzanas.json): edificadas, con huerta o chacra, y plazas.
- Mapa que pasó Facundo: https://juegosdehistoria.blogspot.com/2012/07/invasiones-inglesas-buenos-aires.html

**La pulpería.** El primer modelo se descartó: estaba hecho de memoria y era feo. Se rehizo a partir de inventarios, planos y pinturas ([`docs/referencias/pulperia.md`](referencias/pulperia.md)).
- **La del centro,** en una esquina, con puerta a las dos calles y poste esquinero. De noche está abierta, con las velas prendidas, y de día, cerrada. La idea original era verla abrir y prender las velas de a una; se simplificó porque el juego no tiene ciclo de día y noche.
- **La de campo** abre de día y de noche. Tiene galería de tejas, un trapo de color en la punta de una caña y mostrador de adobe.
- **Sin reja en el mostrador,** porque casi no aparece en los inventarios.
- **El payador** toca pero no canta.
- **Ojo con las fechas de la música:** el acordeón se inventó en 1829, así que no va. Guitarra sí. El cielito y la vidalita podrían ser un poco posteriores: revisarlo.

**Las armas** (Facundo, 1/1/2027).
- **Referencias:** *Outlaws* en cómo se juega y *Hunt: Showdown* en cómo se ve y en el tipo de armas. Con la misma estética que el resto del juego.
- **Sin enemigos por ahora.** Se tira y se golpea a blancos de práctica: tablas, botellas y bolsas.
- **A los vecinos y a los animales no se los puede herir.** Ni el tiro ni el golpe les hacen nada.
- **Recarga intermedia:** un tiro y a recargar, con los pasos de verdad acortados a entre 6 y 8 segundos. Se puede interrumpir.
- **En tercera persona, sacar un arma pasa a primera,** y guardarla vuelve a la vista de antes.
- **Se llevan todas desde el inicio.**
- **Cruz fija en el centro,** y se dispara desde la cadera. No se apunta por la mira.
- **Solo en computadora.** En el teléfono el juego queda sin armas.
- **Los modelos salen de modelos libres,** retocados. Los que piden nombrar al autor (CC BY) lo llevan en el README. Lo que no existe libre se hace en Blender.
- **Las armas no cambian con la fecha del juego.** Alcanza con que sean de la época.
- **Boleadoras de tres bolas unidas,** con un sistema propio: pueden ser lo distintivo del juego.
- **Lo que decidió Claude y Facundo todavía no confirmó:** la F saca y guarda; con un arma en la mano, la V la guarda y pasa a tercera; conversar, volar o mirar desde arriba la guarda; en los túneles se puede usar; el clic corta la recarga; la arrojadiza se recupera sola al pasar cerca, o desde lejos con la R; nadie reacciona a los tiros; los blancos están en la playa, al norte del Fuerte, y tienen su botón de vista; la cuenta de aciertos no se guarda. Las seis armas: fusil español con bayoneta, pistola de arzón, trabuco, cuchillo largo, chuza y boleadoras. En las boleadoras: mantener el clic revolea, soltarlo cuando pasan por adelante las tira derecho, el clic derecho las baja, y los blancos para enredar son bichos de paja.

**La tertulia.** Sale del mismo texto que pasó Facundo para la pulpería: https://actosenlaescuela.com/vida-en-buenos-aires-en-1810/

**El mapa y la brújula.** "Como en el GTA": se abre con la M, se marca a dónde ir, y la brújula va arriba, en español.
