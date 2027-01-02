# El mapa

Buenos Aires en 1806, del río a San José de Flores, en las mismas coordenadas del juego (metros, x = norte, z = este, origen en el centro de la Recova).

**El camino a Flores está acortado a propósito.** La ciudad es de tamaño real. Del fin de las cuadras edificadas a Miserere hay 1 km (eran 1,8), y de Miserere a la plaza de Flores, 1,5 km (eran 5,5). Se hizo para que caminarlo no canse. `mapa.js` sigue escrito con las medidas de verdad y `acortar.mjs` hace la cuenta:
- Entre la ciudad y Miserere se sacan seis cuadras de quintas (de z = -1714 a -2497). Lo demás se corre, sin achicarse.
- De Miserere a Flores se juntan los lugares, cada uno con su tamaño.
- `mapa.json` trae `tramos` (pares [z del juego, z de verdad]), y cada lugar corrido trae `real`, su posición verdadera. Sirven para decir las leguas de verdad en un cartel.

| Archivo | Qué es |
|---|---|
| `mapa.js` | **Lo que se edita a mano:** costa, barranca, arroyos, caminos, plazas, edificios, rótulos. |
| `acortar.mjs` | Pasa las medidas de verdad a las del juego. Lo ubicado a mano para el juego está en `JUEGO`, al final de `mapa.js`. |
| `calco.json` | Manzanas, calles y casas sueltas calcadas del plano de c. 1800. |
| `calcar_casas.py` | Busca las casas en el plano y las deja en `calco.json`, con su medida y su forma. Con un nombre de archivo, guarda el plano con lo que encontró marcado, para revisarlo. |
| `generar.mjs` | Inventa quintas, chacras, casas, pozos y árboles, siempre igual (semilla 1806). |
| `dibujar.mjs` | Colores, tramas y visor. |
| `DIFERENCIAS.md` | En qué difieren hoy el mapa y el juego. |
| `nombres.mjs` | Saca de `mapa.json` los nombres que aparecen en la pantalla al llegar a un lugar, y cuánto ocupa cada edificio: quedan en `nombres.js`. |
| `hojas.mjs`, `hojas.js` | Corta `mapa.svg`, sin los nombres, en 168 cuadrados de 512 metros: es el mapa chico que se ve jugando. Quedan en `recursos/mapa/`. |
| `mapa.json`, `mapa.svg`, `ver.html`, `nombres.js` | Resultado. No se editan: **`npm run mapa`** los vuelve a hacer, junto con las hojas del mapa chico. |

`mapa.json` es lo que puede leer el juego: cada casa es `p` [x, z], `m` [largo en x, largo en z] y `g` giro. Una casa en L, en U o con patio son varias, una por ala: `de` es el centro de la primera, y `junta`, la punta que se pega. `calcada`: sale del plano; cada parcela tiene polígono, cultivo y cerco.

## De dónde sale cada cosa

- **Calcado:** damero, qué manzanas estaban edificadas, unas 1.200 casas sueltas con su forma ([cómo](../../docs/referencias/quintas.md)), huecos, calles, dos terceros, costa y barranca, de Retiro a San Telmo y hasta la cuadra 20. Plano: *Plan de la Ville de Buenos-Ayres*, [c. 1809](https://kingscollections.org/exhibitions/specialcollections/latin-america/colonialism).
- **Del oeste:** `docs/referencias/oeste.md`. El trazado del camino, el Maldonado, la barranca sur y el Riachuelo siguen la ciudad de hoy: error estimado de 50 a 200 m.
- **Terceros:** [Pulpería Argentina](https://pulperia.ar/arroyos-de-buenos-aires-terceros-en-discordia/) y [Junta de Parque Patricios](https://buenosaireshistoria.org/juntas/geografia-de-la-ciudad-asiento-de-parque-de-los-patricios/). **Huecos y plaza de toros:** [Barriada](https://www.barriada.com.ar/las-plazas-de-buenos-aires-y-su-historia/). **Chacarita:** [La Nación](https://www.lanacion.com.ar/economia/campo/la-chacarita-de-los-padres-el-corazon-rural-que-latia-en-buenos-aires-nid10012026/).
- **Copiado del juego:** contorno del Fuerte, pulpería de la Plaza, Altos de Escalada, puestos del mercado (`MERCADO`) y los dos frentes que dan a la plaza por el sur (`FRENTES`). Si se mueven en el juego, hay que moverlos acá.
- **Iglesias, conventos, plazas y huecos:** su manzana sale de los planos de c. 1800, 1805 y 1814 ([lugares.md](../../docs/referencias/lugares.md)). San Francisco y San Roque, del plano de 1867 (números 43 y 44). El tamaño es supuesto. En `mapa.js`, `hacia` dice a qué calle da el frente y `patio` arma cuatro alas; un abierto con `t: 'atrio'` es la entrada de una iglesia, y uno con `limpio` borra las casas del plano que caen adentro.
- **El bajo, del Retiro a los Recoletos:** el camino al pie, las bajadas (`BAJADAS`), las quintas de abajo (`QUINTAS_BAJO`) y los montes (`MONTES`) salen de los mismos tres planos ([bajo.md](../../docs/referencias/bajo.md)). `CORRIDAS` son las dos casas del filo que hubo que mover.
- **Calles de árboles** (`ARBOLEDAS`, con sus quintas, casas y huellas): de los planos de 1805 y 1814 ([arboledas.md](../../docs/referencias/arboledas.md)). La especie es supuesta.
- **Inventado:** cada casa de las manzanas, cada quinta y chacra, qué se cultivaba en cada una, aljibes, pozos, corrales, ranchos y árboles.

## Calles y cruces

- **Qué calles existen:** cada tramo está solo si el plano lo dibuja (`callesEO` y `callesNS` en `calco.json`). Donde no lo dibuja, la quinta ocupa varias manzanas. En la Recoleta las calles van en diagonal, como en el plano.
- **Los zanjones** corren por donde los dibuja el plano. En doce tramos ocupan la calle misma, que ahí queda cortada (`t: "zanjon"` en `mapa.json`). El recorrido del Tercero del Medio coincide con el que da la [Junta Central de Estudios Históricos](https://buenosaireshistoria.org/juntas/la-ciudad-vieja-servicio-urbano-en-el-ano-1774/): Tucumán, Cerrito, Viamonte, Suipacha, Paraguay y Florida.
- **Puentes:** eran de tablas, sin baranda, mantenidos por el Cabildo y los vecinos ([Junta](https://buenosaireshistoria.org/juntas/la-ciudad-vieja-servicio-urbano-en-el-ano-1774/), [Barriada](https://www.barriada.com.ar/el-agua-en-la-epoca-colonial-2da-parte-por-mabel-crego/)). Los lugares salen de [un blog sobre el zanjón](http://zanjon-de-granados.blogspot.com/) y [El arcón de la historia](https://elarcondelahistoria.com/los-terceros-y-las-inundaciones-en-el-viejo-buenos-aires/). Ninguna fuente da fecha. El de los Suspiros es dudoso: tres lo ponen en Viamonte y Suipacha, una en Lavalle y Libertad, y una dice que es de mediados del siglo XIX.
- **Los demás cruces son supuestos:** vado de barro, con un tablón para la gente a pie donde hay casas.
- **Empedrado:** hacia 1796 había 36 cuadras del centro ([Junta](https://buenosaireshistoria.org/juntas/la-ciudad-de-buenos-aires-y-la-domesticacion-de-sus-calles/)), pero no encontré cuáles, salvo Bolívar entre Yrigoyen y Alsina. No está marcado.

## Ojo

- **Flores con pueblo es una licencia,** pedida por facu: en julio de 1806 había unos ranchos y un potrero. La capilla se empezó en noviembre.
- El plano deforma el borde sur. De San Telmo para abajo (Barracas, Riachuelo) el mapa sigue la geografía real.
- Los nombres de las calles son los de hoy.
