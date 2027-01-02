# El piso de la plaza, los comercios y los oficios de la calle

Para las tareas 91 a 100 del [backlog](../BACKLOG.md). Sirve también para la 17 (tertulia) y la 19 (Alameda).

**SEGURO**: fuente de época o imagen vista. **PROBABLE**: fuente posterior aplicada a 1806. **SUPUESTO**: cálculo o criterio de Claude.

**Ojo con las fechas:** los cuadros son de entre 10 y 40 años después de 1806. Mirar "Qué no copiar", al final.

## El empedrado

![Arriba, los cuadros. En el medio, las piedras. Abajo, el plano de hoy y el propuesto](empedrado-de-la-plaza.jpg)

| Lugar | Qué se ve o se lee | Hoy en el juego |
|---|---|---|
| **Lado del Fuerte** (el mercado) | En Vidal, las vendedoras y las carretas están sobre una faja de piedra gris con el borde neto. Entre la faja y la Recova el piso es más claro y sin piedras. Adelante, barro con huellas largas ([lámina](vidal-1820-mercado.jpg)) | Piedra pegada a la Recova, hasta unos 8 m de los arcos. Las vendedoras están más allá, sobre tierra |
| **Lado del Cabildo** | En Pellegrini, 1829, se ven piedras tenues en una franja pegada a la Recova, con el borde recto. El resto es tierra ([museo](https://www.bellasartes.gob.ar/coleccion/obra/3139/)) | Igual. Queda como está |
| **Abajo del arco grande** | Barro con huellas. Asoman piedras afuera, contra la pared ([lámina de Vidal](vidal-1820-plaza-desde-la-recova.jpg)) | Piedra |
| **Calles** | "A cada lado del Cabildo hay calles empedradas", de media milla (Vidal, p. 30) | Todas de tierra |

- **Lo que dicen los textos:** el mercado estaba "sobre un sector empedrado", en la esquina con la Recova, y en 1811 las calles que rodeaban la plaza estaban empedradas ([Moreno][1], p. 128 y 129). La primera frase describe una vista posterior a 1821.
- **Para 1806: PROBABLE.** Las obras de empedrado iban de 1799 a 1809 ([naturaleza.md](naturaleza.md)). No apareció un texto de 1806 que lo confirme.
- **Ancho de la faja del mercado:** unos 15 m, a ojo. En el juego sería de z = 24 a z = 40, para que entren las dos filas de vendedoras. **SUPUESTO**.
- **Dónde está en el código:** el rectángulo de piedra se define en `materiaSuelo`, en `src/dibujo/materia.js` (la variable `emp`).

**Las piedras.** En dos láminas de Bacle, de hacia 1830 (el farolero y el vendedor de escobas), son cantos redondos, desparejos y apretados. Comparados con el zapato, miden de 15 a 30 cm. Las del juego son cuadradas y van en hileras, un estilo de fines del siglo XIX. Vidal las pinta grises; las nuestras tiran a marrón.

## Dónde se compraba

Hacia 1810 había **500 pulperías, más de 260 tiendas y unas 130 casas mayoristas**, para unas 40.000 personas ([Moreno][1], p. 125).

| Dónde | Qué vendían |
|---|---|
| **Mercado**, en el suelo, a la mañana | Carne, pescado, verdura, aves, huevos, perdices y mulitas |
| **Ambulantes** | Pan en árganas de cuero, leche, velas colgadas de un palo, mazamorra, tortas calientes con un farolito |
| **Bándolas**, en la vereda ancha del sur de la plaza | Peines, alfileres, dedales, rosarios, anillos, collares de vidrio |
| **Tiendas** | Telas y ropa |
| **Pulperías**, muchas en las esquinas | Bebida, yerba, tabaco, velas |

**Una tienda** ([Moreno][1], p. 142):
- Un cuarto a la calle, en la planta baja de una casa, de 4 a 5 m de ancho: lo que daba una viga. Pocas tenían trastienda, que se usaba de depósito o taller.
- Las telas se colgaban en la pared de afuera. Las de esquina tenían una puerta a cada calle.
- Abrían a las ocho, y el tendero se paraba frente al mostrador (d'Orbigny, 1826-33, citado en [Continuemos Estudiando][2]).
- Los estantes y cómo se acomodaba la mercadería no aparecieron: **SUPUESTO**, tomado de las pulperías ([pulperia.md](pulperia.md)).

**La Recova** ([Moreno][1], p. 128, 149 y 150): 48 cuartos en doble fila, casi todos tiendas de ropa hecha "de lo más ordinario", adonde iban sobre todo los marineros. Se construyó para meter ahí el mercado, pero la ocuparon las tiendas y el mercado siguió afuera.

**Las bándolas** ([Moreno][1], p. 147 y 148): un cajón de pino de dos varas de largo por una o más de ancho, sobre cuatro patas. La tapa tenía bisagras y, abierta, hacía de estante. Había permisos desde 1774. Los toldos altos son de las primeras décadas del siglo XIX. La vereda ancha era de ladrillo, de cinco varas. Falta comparar esto con los puestos con toldo que tiene hoy el juego.

## Los oficios de la calle

| Quién | Cómo era | De dónde sale |
|---|---|---|
| **Aguatero** | Un tonel acostado entre dos ruedas enormes, tirado por dos bueyes. Va sentado sobre el yugo, con una caña larga. Lleva una campanita, y en Vidal un santo en la punta de un palo. Carga en el río y reparte por las casas | [Pellegrini](https://www.bellasartes.gob.ar/coleccion/obra/3125/), Vidal (p. 21), d'Orbigny |
| **Lavandera** | Batea de madera en la cabeza con el atado de ropa encima, pañuelo, pipa, y la pava en la mano para el mate | Bacle, d'Orbigny |
| **Farolero** | Escalera al hombro, mecha encendida en la mano, calzoncillo con flecos, zapatos de cuero crudo | Bacle |
| **Vendedor de escobas** | Escobas y plumeros atados al hombro | Bacle |
| **Panadero** | A caballo o en mula, sentado entre dos canastas grandes de cuero. Muchos eran esclavos de una panadería | Vidal (p. 30 y 32), d'Orbigny |

**El carro del aguatero, con medidas** (Vidal, p. 19 a 21). SEGURO para 1816-18:
- Ruedas de 8 pies (2,4 m), para entrar hondo en el río. Todo de madera dura del Paraguay, sin nada de hierro. Tres vigas largas y dos cruzadas; la del medio hace de lanza.
- Los bueyes tiran **de los cuernos**, atados con tiras de cuero a un travesaño. El conductor va sentado ahí, con la picana en una mano y un mazo de madera en la otra.
- El agua sale por una manga atrás del tonel. El balde es de unos 15 litros y se apoya sobre un pedazo de cuero que cuelga atrás, para que no se ensucie.
- Andaban todo el día, y eran muchos: el agua de los pozos era salobre.

La mula no va en el juego (decisión de Facundo), así que el panadero va a caballo.

## Los edificios
- **Miradores y azoteas:** "muchas casas tenían azotea y miradores", para ver el río y los barcos que llegaban ([Continuemos Estudiando][2]). Desde el agua, Pellegrini pinta una ciudad baja y despareja, con paredes blancas y de ladrillo, torres y cúpulas. Cuántos había en 1806: **SUPUESTO**.
- **La Recova en Pellegrini (1829):** postes de madera bajos, a un par de metros de los arcos; zócalo negro en los pilares; faroles de hierro en las paredes. El zócalo puede ser posterior a 1806.

## Para las tareas 17, 19 y 99
- **Tertulia:** sillas y sofá contra la pared, cuadros colgados muy alto, una imagen religiosa, mate, una criada en la puerta. Son de 1831: sirven para la sala, no para la ropa.
- **Alameda:** una hilera pareja de árboles bajos y bancos, en Pellegrini (1834) y Carlsen (1845). En 1806 los árboles eran más chicos ([naturaleza.md](naturaleza.md)).
- **Candombe:** los domingos, en casas o baldíos del sur, con tambores ([Continuemos Estudiando][2]). El cuadro de Boneo es de la época de Rosas. Falta una fuente más cercana a 1806.

## Qué no copiar
- **La Pirámide de Mayo:** es de 1811.
- **La Recova Nueva,** la galería de arcos del lado sur en Pellegrini: es de 1818 o 1819.
- **Los peinetones y las mangas infladas:** son de las décadas de 1820 y 1830.
- **La bandera celeste y blanca** en la lámina de Vidal.

[1]: https://www.argentina.gob.ar/sites/default/files/del_mercado_a_la_pulperia_-_carlos_moreno.pdf "Carlos Moreno, Del mercado a la pulpería, tomo 1, Buenos Aires, 2004"
[2]: https://continuemosestudiando.abc.gob.ar/contenido/vida-cotidiana-en-la-buenos-aires-de-principios-del-siglo-xix/ "Vida cotidiana en la Buenos Aires de principios del siglo XIX"

Vidal: *Picturesque Illustrations of Buenos Ayres and Monte Video*, 1820 ([texto completo](https://archive.org/stream/picturesqueillus00vida/picturesqueillus00vida_djvu.txt)). Las láminas de Bacle, Carlsen y Boneo están en [Continuemos Estudiando][2].
