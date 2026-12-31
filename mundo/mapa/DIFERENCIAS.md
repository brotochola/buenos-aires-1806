# En qué difieren hoy el mapa y el juego

Actualizado el 30/12/2026, cuando el centro del juego pasó a salir de `mapa.json`. Coordenadas del juego, en metros: x = norte, z = este.

## Lo que ya coincide

- **El origen y los ejes.** No hay que convertir nada.
- **Calles, manzanas y casas del centro.** Las lee `mundo/ciudad/casas.js` del mapa al cargar: si cambia el mapa, cambia el juego.
- **Las ocho manzanas que rodean la plaza.** Están en `blender/plaza.py`, con más detalle, sobre las mismas calles.
- **Recova, Fuerte, Cabildo, Catedral, pulpería, Altos de Escalada y mercado,** con diferencias de pocos metros.
- **Las iglesias.** Se movieron las dos cosas, juego y mapa:

| Iglesia | Dónde va | De dónde sale |
|---|---|---|
| San Francisco | Este de Defensa, sur de Alsina, frente al norte | Plano de 1867 (número 44) y [Ciudad de Buenos Aires](https://buenosaires.gob.ar/cultura/casco-historico/iglesia-y-convento-de-san-francisco) |
| San Roque | Al lado, sobre el mismo atrio | Plano de 1867 (número 43) |
| Santo Domingo | Este de Defensa, frente al norte, una sola torre | La cuadra donde está hoy. La segunda torre es posterior: de 1849 o de 1859, según la fuente ([Schávelzon](https://cau.iaa.fadu.uba.ar/wp-content/uploads/2022/03/Informe_rescate_arqueologico_Santo_Domingo.pdf)) |
| La Merced | Este de Reconquista, frente al oeste | La cuadra donde está hoy, por la numeración de la calle |

- **Edificios con nombre:** Consulado, Coliseo Provisional, Ranchería, Real Colegio, Imprenta, Aduana, Casa de la Virreina Vieja y Hospital de Mujeres están en su lugar. Qué parte de su forma tiene fuente y cuál es supuesta: [`docs/referencias/edificios.md`](../../docs/referencias/edificios.md).

## El camino corto

Mapa y juego coinciden, pero los dos son más cortos que la realidad entre la ciudad y Flores. Ver `LEEME.md`.

## Lo que no coincide

| Qué | En el juego | En el mapa |
|---|---|---|
| **Orilla del agua** | Entre z 278 y 298 frente al centro. | Entre z 320 y 335: de 25 a 55 m más lejos. |
| **Casitas de la playa** | Seis, entre x -215 y -84. | Ranchos sueltos en la misma zona, en otros puntos. |

**La orilla se dejó como estaba.** El mapa la calca del plano de c. 1809, que tiene unos 6,5 m por píxel, y el río subía y bajaba. Moverla obliga a rehacer la playa, las toscas y los barcos, sin una fuente que diga cuál de las dos es mejor.
