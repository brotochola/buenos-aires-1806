# En qué difieren hoy el mapa y el juego

Comparado con el juego en `e55473a` (30/12/2026): `blender/plaza.py`, `terreno.js`, `rio.js` y `playa.js` contra `mapa.json`. Coordenadas del juego, en metros: x = norte, z = este. El juego no se tocó.

## Lo que ya coincide

- **El origen y los ejes son los mismos.** No hay que convertir nada.
- **Recova, Fuerte, Cabildo, Catedral, San Ignacio, San Francisco, pulpería, Altos de Escalada y mercado** están en el mismo lugar, con diferencias de pocos metros. El mapa copia del juego el Fuerte, la pulpería, los Altos y el mercado.
- **Las manzanas de alrededor de la plaza**, casi todas con menos de 6 m de diferencia.

## Lo que no coincide

| Qué | En el juego | En el mapa |
|---|---|---|
| **Alcance** | Edificado de x -470 a 470 y de z -537 a 185. Más allá no hay nada. | De x -5900 a 4300 y de z -10300 a 1500: hasta Flores, Barracas y Retiro. |
| **Santo Domingo** | Al oeste de Defensa (z -76 a -20). | Al este de Defensa (z -16 a 40). |
| **La Merced** | Al oeste de Reconquista (z -70 a -20). | Al este de Reconquista (z -11 a 39). |
| **Iglesia sin nombre** en x 480, z -152 a -192 | Está, sin identificar. | No está: no sé cuál sería. |
| **Manzanas al este de z 115**, a los costados del Fuerte | Cuatro manzanas chicas, entre z 116 y 185. | No hay manzanas: es el bajo, con ranchos sueltos. El borde este del damero es Balcarce y 25 de Mayo. |
| **Manzanas de la franja de Balcarce** a x -271/-204 y 213/258 | Más angostas: 67 y 45 m de norte a sur. | Enteras, de 120 m. |
| **Manzana de la pulpería** | De x -196 a -75. | De x -204 a -75: 8 m más larga hacia Alsina. |
| **Manzana de los Altos** | De x -187 a -70. | De x -204 a -70: 17 m más larga hacia Alsina. |
| **Manzana al norte del Cabildo** | Llega solo hasta x 1,5: el resto es el Cabildo. | Una manzana entera, de x -73 a 71, con el Cabildo adentro. |
| **Manzanas al oeste de z -283**, frente a la calle de las Torres | De x -69 a 51: la calle queda más ancha. | De x -73 a 71. |
| **Orilla del agua** | Entre z 278 y 298 frente al centro. | Entre z 320 y 335: de 25 a 55 m más lejos. |
| **Casitas de la playa** | Seis, entre x -215 y -84. | Ranchos sueltos en la misma zona, en otros puntos. |
| **Casas** | Cada una inventada por el juego. | Inventadas por el mapa. No coinciden una por una. |
| **Edificios con nombre** | No están. | Consulado, Coliseo Provisional, Café de Marco, Ranchería, Real Colegio, Imprenta, Fonda de los Tres Reyes, Aduana y Casa de la Virreina Vieja, entre otros. |
| **Zanjones, puentes y vados** | No hay. | Los terceros, con sus cruces. |

## Qué tan firme es cada lado

- **Santo Domingo y La Merced:** el mapa las pone en la vereda donde están hoy, según conocimiento general. Conviene confirmarlo con una fuente antes de mover el modelo.
- **Orilla:** el mapa la calca del plano de c. 1809, que tiene unos 6,5 m por píxel. El río además subía y bajaba. La del juego puede estar bien.
- **Costados del Fuerte y franja de Balcarce:** el juego usa el plano de 1867, ya con el bajo más poblado. El de c. 1809 es más cercano a 1806.
- **Casas sueltas:** en los dos lados son inventadas. No hay una correcta.

## Por dónde empezar

1. Mover Santo Domingo y La Merced, si se confirma la vereda.
2. Que las manzanas de afuera de la plaza salgan de `mapa.json` en vez de estar escritas en `plaza.py`.
3. Sumar los edificios con nombre.
4. Seguir por la calle de las Torres hacia Miserere y Flores.
