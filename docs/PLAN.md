# Reglas y decisiones

Lo que ya se decidió sobre el juego y no hay que volver a discutir. **Lo que falta hacer está en [BACKLOG.md](BACKLOG.md).** Lo que es solo una idea para algún día va en [IDEAS.md](IDEAS.md), y lo ya hecho se cuenta en [DEVLOG.md](DEVLOG.md).

## Reglas que valen siempre
- **El juego se llama La Reconquista: Buenos Aires 1806** (Facundo, 2/1/2027).
- **Cómo se programa, se mide, se investiga y se documenta** está en [CLAUDE.md](../CLAUDE.md). También que el juego no va a andar en celulares (Facundo, 1/1/2027).
- Aspecto realista, nada de low poly.
- Sin agua ni charcos en el piso, y nada que de lejos parezca un charco. Los arroyos sí llevan agua (pedido del 30/12/2026).
- Los hilos comparten memoria (SharedArrayBuffer), y el sitio va en Vercel, que deja poner las cabeceras COOP y COEP que eso pide (Facundo, 31/12/2026). Hay un solo camino: sin las cabeceras el juego lo dice y no arranca.
- Por ahora, sin ingleses, voces ni movimiento de bocas.
- **El juego empieza el 18 de junio de 1806,** una semana antes de que desembarquen los ingleses (Facundo, 2/1/2027). Qué pasa cada día está en [dia-a-dia.md](referencias/dia-a-dia.md).
- **Los vecinos hablan de lo que pasa ese día, y no todos saben todo.** Se acuerdan de lo que hablaron con uno. Por ahora se lee; el audio viene después (Facundo, 2/1/2027).
- **Los sonidos son grabaciones reales:** nada de osciladores, filtros ni síntesis para fabricarlos (Facundo, 2/1/2027). Los mezcla un motor propio en un AudioWorklet.
- **Antes de modelar algo de cero, buscar si ya existe un modelo libre y adaptarlo.** Catálogos en `blender/pulperia/baja.py`.

## La historia (Facundo, 2/1/2027)
- **Se llega en carreta desde Tucumán, por el Camino Real, una semana antes que los ingleses.** Quien juega no conoce a nadie. El día 0 es el miércoles 18 de junio de 1806: el desembarco fue el miércoles 25.
- **Se alquila un cuarto en una de tres casas.** Cuestan lo mismo. Se paga la semana por adelantado, con la última plata: queda en cero.
- **Al día siguiente se trabaja:** se juntan veinte naranjas, el dueño paga poco y regala diez.
- **Las naranjas al alcance se encienden,** el personaje estira el brazo y las agarra, y van solas al inventario.
- Por ahora, todo en texto.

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

**Los ranchos** (Facundo, 1/1/2027). Tienen que mostrar la desigualdad: al lado de uno cuidado hay otro casi caído, con leña, piedras, tocones y basura alrededor.
- **Sin vidrio** en las ventanas: postigo o hueco.
- Tienen que parecer parados ahí hace décadas: barro al pie de la pared y yuyos.
- **Cuántos hay de cada clase es un supuesto.** Se cambia en `CUANTOS`, en `mundo/oeste/ranchos.js`.

**La pulpería.** El primer modelo se descartó: estaba hecho de memoria y era feo. Se rehizo a partir de inventarios, planos y pinturas ([`docs/referencias/pulperia.md`](referencias/pulperia.md)).
- **La del centro,** en una esquina, con puerta a las dos calles y poste esquinero. De noche está abierta, con las velas prendidas, y de día, cerrada. La idea original era verla abrir y prender las velas de a una; se simplificó porque el juego no tiene ciclo de día y noche.
- **La de campo** abre de día y de noche. Tiene galería de tejas, un trapo de color en la punta de una caña y mostrador de adobe.
- **Sin reja en el mostrador,** porque casi no aparece en los inventarios.
- **El payador** toca pero no canta.
- **Ojo con las fechas de la música:** el acordeón se inventó en 1829, así que no va. Guitarra sí. El cielito y la vidalita podrían ser un poco posteriores: revisarlo.

**La tertulia.** Sale del mismo texto que pasó Facundo para la pulpería: https://actosenlaescuela.com/vida-en-buenos-aires-en-1810/

**El mapa y la brújula.** "Como en el GTA": se abre con la M, se marca a dónde ir, y la brújula va arriba, en español.
