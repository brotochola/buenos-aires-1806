# Qué había en cada manzana

Pedido de Facundo (1/1/2027): cruzar censos, registros y diarios para saber qué había en cada casa y en cada manzana, y qué carteles daban a la calle. El mapa está en [`prototipos/manzanas/`](../../prototipos/manzanas/). Cada lugar, con su fuente, está en [`datos.js`](../../prototipos/manzanas/datos.js).

**Ojo:** las fuentes se leyeron con un lector que resume. Abrir el original antes de citar textual. Varias son páginas de divulgación, no documentos de época. Las marcadas "citado en tu informe" salen del informe que subió Facundo y no se pudieron abrir para revisar.

## Los archivos
| Archivo | Qué es |
|---|---|
| [`negocios.json`](../../prototipos/manzanas/negocios.json) | **La lista para hacer las fachadas.** Un negocio por renglón: rubro, dueño, `x` y `z` del juego, a qué lado mira la puerta (`mira`: n, s, e, o; dos letras si es esquina), certeza del lugar, criterio, y qué se sabe de la fachada. Se genera: no se edita a mano |
| [`padrones.js`](../../prototipos/manzanas/padrones.js) | Extranjeros de 1804, 1807 y 1809 |
| [`supuestos.js`](../../prototipos/manzanas/supuestos.js) | Los que existieron sin que conste dónde, con el lugar elegido y el criterio |
| [`fachadas.js`](../../prototipos/manzanas/fachadas.js) | Cómo mostraba la mercadería cada rubro |
| [`de1778.txt`](../../prototipos/manzanas/de1778.txt) | Oficios sacados del padrón de 1778 |

Después de tocar algo: `node prototipos/manzanas/armar.mjs`.

## Las tres certezas
- **Documentado:** una fuente da la manzana o la dirección. La puerta exacta casi nunca. Si `veredaSupuesta` es `true`, también la vereda la elegimos nosotros.
- **Aproximado:** la cuadra, el número de manzana o el año es una deducción.
- **Supuesto:** el negocio existió y no consta dónde. Facundo pidió el 2/1/2027 que les eligiéramos un lugar.

## Los padrones
Facundo subió los dos textos completos. Son escaneos leídos por un programa, con errores. No se cotejaron con la página impresa.

| Fuente | Qué da | Límite |
|---|---|---|
| [Extranjeros de 1804, 1807 y 1809](https://archive.org/details/documentosparal1213buen) (tomo XII) | Nombre, oficio y, en los cuarteles 3, 4, 7, 8 y 14, la manzana. A veces calle, vereda y dueño de casa | **Solo extranjeros.** Los negocios de españoles y criollos, que eran más, no están |
| [Resúmenes de 1806 y 1807](https://archive.org/details/documentosparal1213buen) (tomo XII) | Habitantes y oficios por cuartel | No dan lugar. Los nombres de las columnas de oficios no se leen: la cuenta de pulperos sale de [Carrera](https://www.anuarioiha.fahce.unlp.edu.ar/article/download/IHAn12d05/pdf_8/6427) |
| [Padrón de 1778](https://archive.org/details/padron-de-la-ciudad-de-buenos-aires-de-1778) (tomo XI) | Nombre y oficio, vereda por vereda | 28 años antes. Se usó solo la parte que va del río a Piedras, al norte de la calle del Cabildo. Se leyeron 152 oficios; muchos otros quedaron ilegibles |

### Qué manzana es cada número (deducción nuestra)
Cada alcalde numeraba las suyas. Se ordenaron con los edificios que el mismo padrón nombra adentro:
- **Cuartel 3**, norte de la plaza: 2 Catedral, 3 Consulado, 5 la Merced, 8 Recova, 9 Fuerte. La 6 tiene la Fonda de los Tres Reyes, y por eso se la puso sobre la plaza; por el orden del recorrido podría ser la de más al norte. Las 10, 11 y 12 quedarían en la bajada al río.
- **Cuartel 4**, sur de la plaza: 1 la vereda ancha, 5 Santo Domingo, 7 San Francisco. En la 12 vivía el administrador de la Aduana.
- **Cuartel 7**: tres manzanas por fila, de Bolívar al oeste. Cierra con la calle de la Imprenta, la del Correo y San Juan.
- **Cuartel 8**: cada manzana figura con varias calles. De la 76 a la 79 y de la 133 a la 136 cierran todas. La 103, la 137 y la 138 no cierran con el orden.
- **Cuartel 14**: da calle y vereda. Se siguió la vuelta a cada manzana. Nombra casas con frente a la plaza de Monserrat que miran al este: se ponen en la vereda de enfrente, al oeste. El punto sale de la plaza que tenga `mundo/mapa/mapa.json`; si la plaza cambia, correr `armar.mjs`.

**Nombres de 1808 que usa el de 1809**, deducidos de los cruces: Victoria = Bolívar y San Martín. Villota = Yrigoyen. Alzaga = Alsina. Villanueva = Moreno. Pirán = Belgrano. Reconquista = Rivadavia. Lezica = Mitre. Sáenz Valiente = Perón. Mansilla = Sarmiento. Unquera = Florida. Lasala = Maipú. Correa = Piedras y Esmeralda. Parejas = Tacuarí. Ribas = B. de Irigoyen.

### Cómo se estimó la cuadra en 1778
El padrón recorre cada vereda en orden, de este a oeste o de norte a sur. [`ubicar1778.py`](../../prototipos/manzanas/ubicar1778.py) cuenta cuántos nombres hay antes de cada uno y lo pasa a metros, con más gente por cuadra cerca de la plaza. **Control con tres lugares conocidos:** el palacio del arzobispo cayó al lado de la Catedral; la casa de Azcuénaga, en la cuadra de Reconquista al norte de la plaza; el convento de la Merced, a menos de 20 m del lugar que tiene en el mapa. Son solo tres: puede errarle por una cuadra.

**Iglesias, conventos y atrios:** ningún negocio puede caer encima. `ubicar.js` los corre por la misma vereda hasta el primer lugar libre. Si cambia `mundo/mapa/mapa.json`, correr `armar.mjs`.

## Los supuestos
- **Pulperías sin nombre (59):** Carrera cuenta 4 pulperos en el cuartel 1, 24 en el 2, 23 en el 6 y 8 en el 13. Se puso un punto por pulpero en una esquina de su cuartel. Un pulpero no es siempre un local. Hasta dónde llegaba cada cuartel también es deducción. Los 15 del cuartel 17 no se pusieron: no sabemos dónde estaba.
- **Tiendas de los avisos:** alrededor de la calle del Correo y la plaza, donde se juntan las del padrón.
- **Librerías:** cerca del Colegio. **Barracas:** cerca del río y la Aduana.
- **Extranjeros con cuartel y sin manzana:** en algún punto de su cuartel. Se cargó una parte, no todos.

## Carteles y fachadas
- **Lo documentado para Buenos Aires:** las telas colgadas en la pared de afuera, el cuarto a la calle de 4 a 5 m y la pulpería en la esquina. Lo demás de `fachadas.js` es supuesto y lo dice.
- **Si se ponen letreros, es una licencia.** La bacía del barbero es costumbre española; no la encontramos documentada acá.
- **Comercios, 1806:** no apareció el texto de ninguno. Que no los hubiera no está probado.
- **1820 a 1825:** tiendas de ingleses con letrero, "Zapatero Ingles" y otros de sastre, carpintero y relojero; y una pulpería de la playa que izó un cuadro grande de un barco ([A Five Years' Residence](https://gutenberg.org/files/42482/42482-0.txt)).
- **Telas colgadas en la pared de afuera:** ver [plaza-y-comercio.md](plaza-y-comercio.md). **Carteles de calles:** [carteles.md](carteles.md).

## Lo que no cierra
- **Café de Marco:** la fuente dice "esquina frente al colegio". Cuál de las dos del norte de Alsina, sin confirmar. En el juego está en la noroeste.
- **Jabonería de Vieytes:** dos lugares posibles, y se formó después de la Reconquista: en julio de 1806 no estaba.
- **Almacén de Larrea:** la fuente dice calle de la Merced "a pocos metros de la Plaza Mayor", y están a dos cuadras.
- **Café de la Comedia:** el padrón lo cuenta en la manzana 4, que sería la del norte de Perón. En el mapa sigue en el cruce.
- **Casa de Liniers:** una fuente dice desde 1806, otra desde 1808 o 1809.
- **Calle de San Miguel, en 1778:** se tomó como la actual Mitre, por el orden en que el padrón recorre las calles.
