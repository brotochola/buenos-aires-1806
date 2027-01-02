# San Ignacio por dentro, en 1806

Ficha del prototipo [prototipos/iglesia.html](../../prototipos/iglesia.html). Es la iglesia más vieja que queda en pie en la ciudad: la hicieron los jesuitas entre 1712 y 1722 y se consagró en 1734. A los jesuitas los echaron en 1767. En 1806 también sirvió de cuartel [2].

## Qué es dato y qué es supuesto

| Cosa | Qué se sabe | En el prototipo |
|---|---|---|
| Planta y alturas | **Dato.** Planta y cortes medidos por la UTN [1]. De ahí salen la nave de 9,80 m de ancho, las cinco capillas por lado, el crucero, la bóveda y la cúpula | Igual, con una diferencia de 2 a 5 % por leer las medidas de las figuras |
| Cúpula | **Dato.** Sin linterna, con una pasarela con baranda en la base [1][2] | Igual. Las cuatro ventanas son supuesto |
| Galerías altas sobre las capillas | **Dato** [1][2] | Igual. El tamaño de sus ventanas es supuesto |
| Paredes | **Dato.** Blanqueadas [2] | Cal blanca, con manchas suaves |
| Piso | **Supuesto.** El de hoy, calcáreo con estrellas, es moderno | Ladrillo, lo corriente en la ciudad |
| Retablo mayor | **Dato.** De madera tallada y dorada, de Isidro Lorea, segunda mitad del siglo XVIII. En 1836 tenía arriba un nicho grande con una cruz, y abajo la Virgen de Montserrat [3]. Hoy tiene fondo azul y columnas doradas | El nicho con la cruz arriba, la Virgen en el medio, el fondo azul. **El dibujo es supuesto:** sigue el orden del altar mayor de la Compañía de Jesús de Córdoba (tres calles, dos cuerpos, remate y columnas salomónicas) |
| Cuántos altares | **Dato.** Doce en los inventarios de 1767 y 1770 [3] | Trece, uno de más: el mayor, dos en el crucero y uno en cada una de las diez capillas. No sabemos cuál capilla no tenía |
| De quién era cada altar | **Dato parcial.** En 1836 había de San José, San Luis Gonzaga, Santiago Apóstol, San Felipe Neri y Covadonga, entre otros [3]. No se sabe en qué capilla estaba cada uno | San José y San Luis Gonzaga están. Los demás son los santos que se consiguieron, y su lugar es supuesto |
| Cuadros | **Dato.** Diez en los inventarios [3], sin decir cómo eran | Nueve cuadros de la época, la mayoría del Cuzco. Cuáles había es supuesto |
| El monograma IHS | **Supuesto.** Era el sello de la Compañía. Pudo quedar después de 1767 | En el remate del retablo mayor |
| Púlpito | **Supuesto.** El que hay hoy es posterior a 1820 | Uno antiguo de madera pintada, de otro lado |
| Bancos | **Dato.** No había filas de bancos. *"Families going to mass are attended by slaves and servants carrying the carpeting upon which they kneel"* [4] | Alfombras en el piso, y bancos solo contra las paredes |
| Cómo se sentía | **Dato.** *"A gloomy structure, both outside and inside"*, dice un inglés que vivió acá entre 1820 y 1825 [4] | Oscura, con el sol entrando por pocas ventanas |
| Barandas, puertas, comulgatorio, confesionario, lámpara | **Supuesto.** Un confesionario figura en 1836 [3] | Hechos como los de la época |
| Órgano | No hay datos | No está |

## Fuentes

1. Fontán Balestra y otros, *Tecnología y Ciencia* nº 17, UTN. Planta en la figura 4, cortes en las figuras 2 y 15. https://rtyc.utn.edu.ar/index.php/rtyc/article/download/1005/916/6036
2. Wikipedia, *Iglesia de San Ignacio (Buenos Aires)*. https://es.wikipedia.org/wiki/Iglesia_de_San_Ignacio_(Buenos_Aires)
3. V. Rodríguez do Campo, *Quinto Sol* 28-1, 2024. Inventarios de 1767, 1770 y 1836. https://www.redalyc.org/journal/231/23177087012/html/
4. *A Five Years' Residence in Buenos Ayres, 1820 to 1825*. https://www.gutenberg.org/ebooks/42482

## De dónde salió cada pieza

Los modelos son escaneos 3D de piezas reales, bajados de la copia pública de Objaverse. Cada uno se achicó a unos pocos miles de triángulos, y el detalle fino quedó en una foto del relieve (`blender/iglesia/santos.py`).

**Los de licencia CC BY hay que nombrarlos en los créditos del juego.**

| Pieza | Qué es | Autor | Licencia |
|---|---|---|---|
| [San José y el niño](https://sketchfab.com/3d-models/san-jose-y-el-nino-e2818cc72f084ce58da62fb20cda9dc1) | Imagen de vestir, estancia jesuítica La Candelaria, Córdoba | Universidad Provincial de Córdoba | CC BY |
| [Virgen La Candelaria](https://sketchfab.com/3d-models/virgen-la-candelaria-a1d1a4ed5c7f4eb696f59c0af738bced) | Imagen de vestir, de la misma estancia | Universidad Provincial de Córdoba | CC BY |
| [San Benito de Palermo](https://sketchfab.com/3d-models/san-benito-de-palermo-2e2e8d6b51d146a2bbaee951b00e1387) | De la misma estancia. Era el santo de las cofradías de africanos | Universidad Provincial de Córdoba | CC BY |
| [Angelito del altar](https://sketchfab.com/3d-models/angelito-del-altar-d2160ab4a5cd4d26ad6908d82fd0651e) | De la misma estancia | Universidad Provincial de Córdoba | CC BY |
| [Inmaculada Concepción](https://sketchfab.com/3d-models/inmaculada-concepcion-48cf2d97258246e19cf0c3a347c302ab) | Talla pintada. Ocupa el lugar de la Virgen de Montserrat | Digitalizacion 3D | CC BY |
| [Columna salomónica](https://sketchfab.com/3d-models/columna-salomonica-museu-de-manresa-f9ddd9f96f114a6fac5b7858b6d8515a) | De un retablo barroco, Museo de Manresa | Giravolt | CC BY |
| [Niño con escudo](https://sketchfab.com/3d-models/noi-amb-lescut-de-manresa-museu-de-manresa-331d006316f74c34b2a0b29418dbb33c) | Museo de Manresa. El escudo de Manresa no va en Buenos Aires: queda de espaldas o lejos | Giravolt | CC BY |
| [San Bartolomé](https://sketchfab.com/3d-models/sant-bartomeu-apostol-museu-de-reus-imrc-e6913b4704424957bdffeb90e2866d08) | Museo de Reus | Giravolt | CC BY |
| [San Pedro de Alcántara](https://sketchfab.com/3d-models/sant-pere-dalcantara-museu-frederic-mares-1a74f5182b6f4ec88452edd4d5e6db6e) | Museo Frederic Marès, Barcelona | Giravolt | CC BY |
| [Cristo del Candil](https://sketchfab.com/3d-models/cristo-del-candil-huescar-granada-5mb-1279f68b1cd94c5c85eb8d18804fa46a) | Huéscar, Granada | MCG Artscan 3D | CC BY |
| [Pila de agua bendita](https://sketchfab.com/3d-models/holy-water-font-stoup-benitier-9a18f31ff7f24da19163b259b9d23dbb) | De mármol | Migo's Workshop | CC BY |
| [Frisos](https://sketchfab.com/3d-models/1d-frieze-collection-for-free-264ee40d6fcc442d991b4b56b01906aa) | Los adornos tallados de todos los retablos | 1d_inc | CC BY |
| [San Luis Gonzaga](https://sketchfab.com/3d-models/hl-aloisius-von-gonzaga-373773086444433ca421465f84135ac9) | Piedra, Viena, siglo XVIII. Acá va dorado | noe-3d.at | CC0 |
| [Santa Gertrudis](https://sketchfab.com/3d-models/gertrude-the-great-cba5aca5628a4d59b3f8cfba0c1558ee) | Madera dorada, siglo XVIII | Virtual Museums of Małopolska | CC0 |
| [Púlpito](https://sketchfab.com/3d-models/pulpit-with-images-of-the-holy-fathers-a64da14fe5c84036a1fac1d2615a7f0f) | Madera pintada | Virtual Museums of Małopolska | CC0 |
| [Cabeza de ángel](https://sketchfab.com/3d-models/putto-head-a4d8226a7bb24dffa1a8cabff861068a) | Madera. Acá va dorada | Virtual Museums of Małopolska | CC0 |

Para el orden del retablo mayor se miró [el altar de la Compañía de Jesús de Córdoba](https://sketchfab.com/3d-models/altar-de-iglesia-de-compania-de-jesus-1dec3e416dcd4872a698437890faa97e), de Digitalizacion 3D. No se copió nada de ese archivo.

Los cuadros son del Metropolitan Museum de Nueva York, todos de dominio público:

| Cuadro | De dónde |
|---|---|
| [Nuestra Señora de Guápulo](https://www.metmuseum.org/art/collection/search/437271) | Cuzco, siglo XVIII |
| [Nuestra Señora de Valvanera](https://www.metmuseum.org/art/collection/search/764091) | Cuzco, hacia 1770-80 |
| [Nuestra Señora de la Merced, "la Peregrina de Quito"](https://www.metmuseum.org/art/collection/search/764092) | Cuzco, hacia 1730-40 |
| [Nuestra Señora de Cocharcas](https://www.metmuseum.org/art/collection/search/764094) | Cuzco, 1759 |
| [La Virgen del Camino](https://www.metmuseum.org/art/collection/search/635399) | Nicolás Enríquez, México, 1773 |
| [San Miguel Arcángel](https://www.metmuseum.org/art/collection/search/437729) | Ignacio de Ries, Sevilla, década de 1640 |
| [San Benito](https://www.metmuseum.org/art/collection/search/437970) | Zurbarán, hacia 1640-45 |
| [Las lágrimas de San Pedro](https://www.metmuseum.org/art/collection/search/441971) | Ribera, hacia 1612-13 |
| [Virgen con el Niño](https://www.metmuseum.org/art/collection/search/437175) | Murillo, década de 1670 |

Los cuatro españoles están en lugar de copias: a las iglesias de acá llegaban copias de pintores conocidos, no los originales.

## Modelos que se miraron y no sirven

Iglesias enteras escaneadas (Chihuahua, Cervera y otras): millones de triángulos, las partes finitas mordidas, todo en una sola malla y con la luz del día del escaneo pintada encima. De ahí solo sirven piezas sueltas.

## Lo que falta averiguar

- Cómo era el retablo mayor de Lorea antes de los cambios del siglo XIX, y si el fondo azul es original.
- Dónde estaba cada altar.
- Por dónde se subía al púlpito. En el prototipo no hay escalera.
- Si había órgano, y qué piso tenía.
