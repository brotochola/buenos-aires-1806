// Gente con oficio de los padrones de 1778 y de extranjeros de 1804, 1807 y 1809. Se edita a mano; después: node prototipos/manzanas/armar.mjs
// Filas de manzanas, de norte a sur, y columnas, de este a oeste: [borde, borde] en metros del juego
export const FILA = { N4: [475, 595], N3: [344, 464], N2: [213, 333], N1: [82, 202], P: [-73, 71], S1: [-204, -84], S2: [-334, -215], S3: [-464, -345], S4: [-595, -475] };
export const COL = { r: [117, 150], a: [-9, 110], b: [-142, -20], c: [-272, -153], d: [-402, -283], e: [-533, -413], f: [-664, -544], g: [-794, -675], h: [-924, -805] };
// La columna m es la vereda de enfrente, al oeste, de la plaza de Monserrat: su lugar sale del mapa del juego (ubicar.js)

// Cada renglón: manzana | lado (n s e o, esquina ne no se so, o nada) | nombre | oficio | año | certeza (d = dato, c = cerca, s = supuesto) | detalle
// La manzana es fila.columna. Cómo se dedujo cada número de manzana: docs/referencias/comercios-por-manzana.md
export const EXTRANJEROS = `
N1.b||José Antonio de Silva|mozo de pulpería|1809|d|Atendía en «una esquina», que era como les decían a las pulperías
N2.b||Daniel Donnoghue|talabartero de ante|1809|d|Irlandés. En 1804 tenía la tienda en la calle de San Francisco, con pieles, botas y calzones de ante, y casa propia en la de San Nicolás
N2.b||Antonio Márquez e hijo|zapatero|1809|d|Tienda de zapatería
N3.b||Mateo Reid|arquitecto|1809|c|
N3.b||Bernardo Artaijeta|talabartero|1809|c|
N1.a||Abundante Boqui|tornero|1807 y 1809|c|Italiano. En 1804 tenía la tienda en la calle de la Compañía
N1.a||José Boutin|pulpero|1807|c|Francés. En 1809 figura en otra manzana, donde «tenía pulpería»
N1.a||Juan Bautista Brusain|almacenero de suelas|1807|c|Francés. En 1804 se declaró curtidor. En 1809 tenía el almacén sobre Maipú
N2.a||Juan José González|herrero|1807|c|Portugués
N2.a||Juan Letar|cafetero|1807|c|Francés, con café
N2.a||Vicente Violi|herrero|1809|c|
P.recova||Juan Canova|tendero|1809|d|Tienda en la Recova
P.recova||Juan Bautista Canepa|tendero|1809|d|Tiendas en la Recova
N1.r||Manuel Flores|relojero|1807|c|Portugués, de 32 años
N1.r||Juan Luis More|sastre|1809|c|
N1.r||Luis José|afilador|1809|c|
N2.r||Domingo Ferreira|sastre|1807|c|Portugués
N3.r||Bernardo José de Medeiros|pulpero|1809|c|
N3.r||Juan Bautista Guiñet|zapatero|1809|c|Maestro
S1.b|n|Andrés Canova|tendero|1807 y 1809|d|Genovés, «mercader en la Plaza». Vereda ancha
S1.b|n|Juan Bautista Regis|cafetero|1807 y 1809|d|Café de la Esperanza, en la vereda ancha
S1.b|n|Cayetano Cardoso|platero|1807 y 1809|d|Portugués, «vecino antiguo». Vivía con un viejo que había recogido de caridad
S1.b|n|Santos Panizy|afilador|1807 y 1809|d|Italiano, «afilador en la Plaza antiguo», de 70 años
S1.b|n|Alberto Carey|cepillero|1809|d|Francés. En 1807 se declaró peinero y militar retirado
S1.b|n|Carlos Escalvino|fondero|1809|c|El padrón dice que «vive en la fonda» de la vereda ancha. Que fuera el dueño es suposición
S1.b|n|Pedro Lusie|estanquero|1807|d|Italiano, oficial retirado. Vendía tabaco «en la Plaza»
S1.b||Vicente Misereri|hojalatero y farolero|1807 y 1809|d|Casa propia, «frente a Cagigas»
S1.b|so|José Miguelen|tornero y flautero|1807 y 1809|d|Casa propia en la «esquina de la Compañía». Hacía flautas y era maestro de flauta
S1.a|no|José Antonio Ribero|pulpero|1807|d|Cuarto de Escalada, en la esquina de la plaza. Tenía un mozo portugués, José Antúnez
S1.a|n|José Díaz|pulpero|1807|d|Cuarto de Escalada, a la plaza. Paraban ahí marineros portugueses
S1.a|n|Antonio Márquez Torres|zapatero|1807|d|En los altos de Escalada desde hacía seis años
S1.a|n|José Silva|verdulero|1807|d|En casas de Escalada
S1.a|e|Carlos Fonco|figonero|1807|d|Genovés. Figón «frente a Altolaguirre, al río»
S1.a|e|Lorenzo Vivo|figonero|1807|d|Genovés. Figón «frente a Altolaguirre, al río»
S1.a|e|Manuel Márquez Silva|zapatero|1807 y 1809|d|Portugués. «Frente a Altolaguirre, al río»
S1.a||Juan González|herrero|1809|d|
S1.a||Francisco Borgues|mozo de pulpería|1809|d|No dice quién era el dueño
S1.a||Antonio Cavane|zapatero|1809|d|
S1.a||Carlos Desaules|relojero|1807 y 1809|d|Suizo y cojo. En 1807 vivía en lo del relojero Santiago Antoniny
S1.a||Santiago Antoniny|relojero|1807|c|Italiano, de 50 años, con un hijo
S2.b|o|Francisco Turpia|cafetero|1807 y 1809|d|Café «frente al Colegio»
S2.b||Jaime Crein|curtidor|1809|d|
S3.b||Juan y Bernardo de Victorica|almacenero de vino y azúcar|1809|d|
S4.b||Benito Arespurua|sombrerero|1809|d|
S1.r||Thomas Cardoso|zapatero|1809|c|
S2.r||Antonio José|mozo de pulpería|1809|c|No dice quién era el dueño
S3.r||Manuel|almacenero de vino y azúcar|1809|c|El padrón da solo el nombre de pila
S1.c|o|Bernardo Calandria|mercero|1807 y 1809|d|Piamontés. Cuartos de Miguel de Azcuénaga, en la calle del Correo
S1.c|o|Juan Barbarin|tendero|1804, 1807 y 1809|d|Francés. Tienda en la calle del Correo, y una fábrica de velas y marquetas de sebo
S1.c|o|Juan Gasparini|mercero|1804, 1807 y 1809|d|Italiano. Mercería en la calle del Correo, cuartos de la familia Lasala
S1.c|o|Luis Genela|mercader|1807|d|Cuartos del finado Pedro la Mata
S1.c||Pablo Gobernori|sombrerero|1804, 1807 y 1809|d|Italiano. Cuartos de Mercedes Lasala
S1.c||Benito Turro|peluquero|1807|d|Italiano, de 63 años
S1.c||Victor Furem|barbero y peluquero|1809|d|Cuartos de Mercedes Lasala
S1.c||Manuel Balerrama|mercader|1807|d|Italiano. Cuartos del finado Agustín Casimiro Aguirre
S1.d|n|Juan Terrada|comerciante|1804 y 1807|d|Francés. Casa propia en la calle del Cabildo. Tenía a medias una curtiembre con diez esclavos
S1.d||Santiago Esperco|cafetero|1807|d|Milanés. En 1809 el café figura en la esquina de Yrigoyen y Maipú
S1.d||Antonio Gómez y Pablo Conté|confitero|1809|d|Casas de Pastor Lezica
S1.d||Juan Bautista Márquez|zapatero|1807|d|Genovés. Casas chicas de Azcuénaga
S1.d||Alejandro Imbalde|fideero|1804 a 1809|d|Genovés. Hacía fideos con dependientes y esclavos, «en el barrio de la Ranchería»
S1.e||Antonio Silva|zapatero|1809|d|
S1.e||Juan Puente|zapatero|1809|d|Con oficiales
S1.e||Justo Labian|sastre|1809|d|Casa de Pedro Ofué
S1.e|so|Carlos Baneti|herrero|1804|d|Italiano. Tienda «junto a San Juan», con seis esclavos. En 1809 tenía casa propia en la manzana de enfrente
S2.c|o|Joaquín Pereyra Pardo|platero|1807|d|Pardo de Madera, teniente de granaderos. Cuartos de los Niños Expósitos, en la calle de la Imprenta
S2.c|o|Domingo López|platero|1807|d|Cuartos de los Niños Expósitos
S2.c|o|Leonardo José Correa|platero|1807|d|De Río de Janeiro. Cuartos de los Niños Expósitos
S2.d|e|Aniceto Rodríguez|talabartero|1807|d|Pardo de Río de Janeiro. Cuartos de Temporalidades, frente a los de los Expósitos
S2.e||Bartolomé Fulco|chocolatero|1804 y 1807|d|Genovés. Casa propia. «Labrar chocolate» era su oficio
S3.c|n|Diego Marengo|boticario|1804, 1807 y 1809|d|Piamontés. Casa y botica propias. Trabajaban con él sus sobrinos Julio y Carlos
S3.c||José Pasa|botero|1809|d|Casa de Jaime Martínez de Hoz
S3.c||José Joaquín Tejera|zapatero|1804 y 1807|d|Cojo y viudo con hijos. Casas del finado Estanislao Zamudio
S3.d|n|Cayetano de los Santos|carpintero|1807|c|Cuartos de Juan Ignacio Ezcurra
S3.d||Generoso Ignacio Moreira|sastre|1804|d|Portugués
S3.e|n|Antonio José Dantas|librero|1804 y 1807|d|Portugués de Colonia. Mandaba impresos a todo el Virreinato
S3.e|n|José Machado|platero|1804, 1807 y 1809|d|Maestro platero. Casa propia, con once hijos
S3.e||Juan González de Silva|sastre|1804 y 1807|d|Maestro, «con tienda pública». Negro, soltero
S3.e||Manuel Silva|sastre|1809|d|
S4.c||Juan Huin|sastre|1809|d|Altos de Josefa Lazcano
S4.c||Juan Barrel Casail|herrero|1809|d|
S4.c|ne|Carlos Marengo|boticario|1809|d|En la esquina de Atanasio Gutiérrez. Falta saber cuál esquina. En 1807 todavía trabajaba con su tío
S4.e||Miguel Gorman|médico|1809|d|El protomédico. Casas de Juan Ángel Lazcano
N1.c|e||café sin nombre|1809|d|Sobre San Martín, frente a la Catedral. El padrón dice solo «casa de café»
N1.c|o|F. Echeparen|mercader|1809|d|Tienda sobre Florida
N1.c|n|José Joaquín Magallanes|pulpero|1809|d|Portugués
N1.c|n|Francisco Chico-Grande|almacenero de azúcar|1809|d|Portugués
N2.c|e||talabartero inglés|1809|d|El padrón no da el nombre
N2.c|s|José Fuslot|relojero|1809|d|Alemán, con un compañero
N2.c|n||relojero portugués|1809|d|Con dos compañeros
N2.c|n||zapatero portugués|1809|d|Maestro
N3.c|e|Antonio Gómez de Castro|relojero|1809|d|
N3.c|o||almacén de ingleses|1809|d|Negociantes con «almacén de efectos de su nación»
N3.c|s||almacén de portugueses|1809|d|Azúcar y otras mercaderías
N3.c|s|Antonio Canesa|comerciante|1807 y 1809|d|Genovés
P.c|o|Francisco Romero|confitero y cafetero|1809|d|Genovés. En 1807 se declaró chocolatero, en otro cuartel
P.c|s|Pascual Balbañoli|farolero|1807 y 1809|d|Italiano
P.c|s|Santiago Pontiemne|sombrerero|1807 y 1809|d|Genovés
N3.d|e|Joaquín Estebes|carpintero|1807 y 1809|d|Maestro portugués
N1.d|o|Francisco Baldovinos|comerciante|1809|d|Francés
N1.d|s|Esteban Barbieri|estañero|1807 y 1809|d|
N1.d|s|José Rossa|estañero|1809|d|Piamontés
N1.d|n|José Joaquín Pinto|barbero|1809|d|Portugués
P.d|o|Juan Anchordoqui|carpintero de hormas|1809|d|Francés. Hormas para zapatos y botas
P.d|s|Pedro Basini|herrero|1809|d|Maestro alemán
P.d|n|Francisco Pinto|platero|1809|d|Portugués
P.e|e|Juan Bautista Broysan|almacenero de suelas|1809|c|Francés
P.e|s|Santiago Esposio|cafetero|1809|c|Milanés. Parece el mismo que en 1807 figura como Esperco, a una cuadra
N3.e|o|Pedro Leoné|zapatero|1809|c|Maestro genovés
N3.e|n|Juan Díaz|comerciante|1809|c|Francés
N1.e|s|Juan Lafranca|almacenero de quincalla|1809|c|Francés
S1.f|n|Laurencio Noble|zapatero|1807 y 1809|d|De Turín. Casa de Joaquín de Silva
S1.f|n|Manuel José Correa|tonelero|1809|d|De Madera. Cuarto de Joaquín de Silva
S1.f|s|José Luis de los Santos|zapatero|1807 y 1809|d|Portugués. Casa propia
S1.f|o|Juan Sarló|fondero|1807|c|Pardo libre de la isla Mauricio. Casa propia sobre Piedras
S1.f|e|Carlos Baneti|herrero|1807 y 1809|d|De Milán. Casa propia, donde también trabajaba el herrero prusiano Juan Coiks
S2.f|n|Juan Baque|sastre|1809|d|De Burdeos. Esquina de León Rosas
S2.f|n|Blas Esperiet|carpintero|1807|c|De Marsella. Casa de Santiago Ávila
S2.f|no|Andrés Cancharo|armero|1807|c|Cuarto y esquina de José Mouso. El padrón la anota después de las Capuchinas, que están en la otra punta de la cuadra
S2.f|no|Esteban Brisoleyse|fideero|1807|c|Genovés. Cuarto y esquina de José Mouso. En 1809 estaba en otro cuartel
S3.f|e|Jaime Egans|herrero|1807 y 1809|c|De Dublín. Casa de Isidoro Peña, sobre Piedras. Se la puso una cuadra al sur de las Capuchinas, porque el convento ocupaba la vereda
S3.g|e|Manuel Díaz|escultor|1807 y 1809|d|De Oporto. Casa propia, sobre Tacuarí
S3.g|o|Pedro Safores|fabricante de velas y sebo|1809|c|Casa de Juan Barbarin
S1.g|n|Antonio Silis|sombrerero|1809|c|De Ámsterdam. Cuarto de Antonio Obligado
S1.g|n|Johan Jachop Yamforj|sombrerero|1809|c|Sueco. Mismo cuarto que Silis
S1.g|s|Luis Genela|mercader|1807 y 1809|d|De Lombardía. Casa propia
S1.g|e|Domingo Rodríguez|comerciante|1809|c|Casa de Francisco Moreno
S1.g|o||panadería de Miguel Planes|1807 y 1809|d|Trabajaban ahí un panadero francés y un peón portugués
S3.m|e|Tomás de Acosta Matos|pintor|1807 y 1809|c|De Río de Janeiro. Cuarto de Miguel de Azcuénaga, a la plaza de Monserrat
S3.m|se|Tomás Pasón|sombrerero|1809|c|De Boston. Esquina de Azcuénaga, en la plaza de Monserrat
S3.m|e|Anastasio Silva|platero|1807|c|De Bahía. Cuarto de Azcuénaga, en la plaza de Monserrat
S3.h|so||pulpería de la esquina de Antonio Martínez|1809|c|Atendía Antonio Bernardino, portugués de 20 años
P.h|so|Pedro Pudisa|chanchero|1807|d|Francés. Casa propia en la calle de Monserrat, con cuartos sobre la del Cabildo
P.h|so|Juan Bautista Caballero|dorador|1807|d|Francés. Vivía en casa de Pudisa
P.g|s|Antonio Carrega|armero|1807|c|Genovés. Casa propia en la calle del Cabildo. Falta la cuadra
N1.f|n|Bartolomé Zambonino|estañero|1807|d|Cuartos de la Caridad, en la calle de San Miguel
N1.f|s|Juan Uñarte|vidriero|1807|d|Alemán. Ponía vidrios a relojes, ventanas y coches. Cuartos de la Caridad, en la calle de las Torres
P.f|n|Bartolomé Pipe y Antonio Bavañoli|estañero|1807|c|Cuartos de José Cipriano Moreno, en la calle de las Torres. Falta la cuadra
N2.h|s|Juan Grimau|panadero|1807|c|Francés. Casa de fray Domingo Viera, hacia el oeste. Falta la cuadra
N1.g|ne|Simón Granea|fideero|1807|c|Genovés. Cuartos de Mateo Masa, en la calle de San Miguel
N3.h|e|Pedro Bocón|tendero|1807|c|Genovés, de 62 años. Cuartos de Jacinto Aparcero, en la calle de la Plaza Nueva
N3.h|e|Santiago Lacosta|bodegonero|1807|c|Francés. Cuartos de Jacinto Aparcero
N3.h|ne|Antonio Quirós|guitarrero|1807|c|Portugués. Cuartos de Jacinto Aparcero, a la vuelta
N4.g|n|José Ignacio Ibarra|pulpero|1807|c|Esquina en la calle de San Nicolás. Falta cuál
`;

