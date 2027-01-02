// Qué había en cada manzana de Buenos Aires hacia 1806. Se edita a mano; después: node prototipos/manzanas/armar.mjs
// p = [x norte, z este] en metros, la misma base del juego (mundo/mapa/mapa.js)
// c: dato = lugar y fecha con fuente | cerca = falta afinar el lugar o el año | supuesto = deducción
export const FUENTES = {
  p12: ['Padrones de extranjeros de 1804, 1807 y 1809 (Documentos para la historia argentina, tomo XII)', 'https://archive.org/details/documentosparal1213buen'],
  p11: ['Padrón de la ciudad de 1778 (Documentos para la historia argentina, tomo XI)', 'https://archive.org/details/padron-de-la-ciudad-de-buenos-aires-de-1778'],
  carrera: ['Carrera, 2012: pulperos en el padrón de 1806 y 1807', 'https://www.anuarioiha.fahce.unlp.edu.ar/article/download/IHAn12d05/pdf_8/6427'],
  junta: ['Junta Central de Estudios Históricos: La Librería del Colegio', 'https://buenosaireshistoria.org/juntas/la-libreria-del-colegio/'],
  cafes: ['Infobae, 2025: cafés y fondas coloniales', 'https://www.infobae.com/historia/2025/05/19/tomar-y-comer-en-el-buenos-aires-colonial-cafes-politicos-el-auge-del-billar-y-el-desparpajo-de-los-mozos-de-las-fondas/'],
  gcba: ['Gobierno de la Ciudad: libro de los cafés (prólogos)', 'https://www.buenosaires.gob.ar/sites/default/files/media/document/2014/07/09/f9f7c849e79b8f6d3756d63d83ca977aa0690b5b.pdf'],
  avisos: ['Avisos del Telégrafo Mercantil, 1801-1802 (revista Épocas, USAL)', 'https://p3.usal.edu.ar/index.php/epocas/article/download/1148/1392/0'],
  reyes: ['Wikipedia: Fonda de los Tres Reyes', 'https://en.wikipedia.org/wiki/Fonda_de_los_Tres_Reyes'],
  quiron: ['Archivo Quirón: acuerdo del Cabildo del 16/8/1806 (citado en tu informe)', 'https://quironhistoria.netlify.app/fichas/1806-08-16-1'],
  pillado: ['Pillado, Buenos Aires colonial, 1910 (citado en tu informe)', 'https://upload.wikimedia.org/wikipedia/commons/b/b9/Buenos_Aires_colonial_-_Jose_Antonio_Pillado.pdf#page=89'],
  rezz: ['Rezzónico: Recovas de Buenos Aires', 'https://www.colegio-escribanos.org.ar/biblioteca/cgi-bin/ESCRI/ARTICULOS/39272.pdf'],
  moreno: ['Carlos Moreno: Del mercado a la pulpería', 'https://www.argentina.gob.ar/sites/default/files/del_mercado_a_la_pulperia_-_carlos_moreno.pdf'],
  otero: ['Otero: Espacios privados, lugares públicos (citado en tu informe)', 'https://digital.cic.gba.gob.ar/server/api/core/bitstreams/3a783822-07c3-4d32-bba4-02a059bcb192/content'],
  liniers: ['Argentina.gob.ar: casa de Liniers (citado en tu informe)', 'https://www.argentina.gob.ar/capital-humano/cultura/monumentos/antigua-casa-de-santiago-de-liniers'],
  belgrano: ['Perfil: la verdadera casa de Belgrano (Colimodio)', 'https://www.perfil.com/noticias/amp/opinion/roberto-colimodio-manuel-belgrano-la-historia-en-torno-a-la-verdadera-casa-en-la-que-nacio-y-murio.phtml'],
  arconCasas: ['El arcón de la historia: casas famosas', 'https://elarcondelahistoria.com/casas-famosas/'],
  arconAvisos: ['El arcón de la historia: avisos de antaño', 'https://elarcondelahistoria.com/noticiero-de-antano/'],
  jabon: ['El arcón de la historia: la jabonería de Vieytes', 'https://elarcondelahistoria.com/la-jaboneria-de-vieytes-41810/'],
  anatomia: ['Cabrejas, Mayo y Miranda: Anatomía de la pulpería porteña', 'https://aportesdelahistoria.com.ar/anatomia-de-la-pulperia-portena-por-laura-cabrejas-carlos-a-mayo-y-julieta-miranda/'],
  esparza: ['Wikipedia: Miguel Gerónimo de Esparza', 'https://en.wikipedia.org/wiki/Miguel_Ger%C3%B3nimo_de_Esparza'],
  canaveris: ['Wikipedia: Juan de Canaveris', 'https://en.wikipedia.org/wiki/Juan_de_Canaveris'],
  sepa: ['Sepa Argentina: los catalanes', 'https://sepaargentina.com/2020/05/25/emancipacion-en-el-rio-de-la-plata-apoyo-de-catalanes-y-de-otros-inmigrantes/'],
  libros: ['El libro en Buenos Aires (Acta Académica)', 'https://cdsa.aacademica.org/000-010/597.pdf'],
  tunel: ['Wikipedia: Martín de Álzaga', 'https://es.wikipedia.org/wiki/Mart%C3%ADn_de_%C3%81lzaga'],
  carrera: ['Carrera: Esplendor y ocaso de las pulperías porteñas', 'https://www.anuarioiha.fahce.unlp.edu.ar/article/download/IHAn12d05/pdf_8/6427'],
  ingles: ['A Five Years’ Residence in Buenos Ayres, 1820-1825', 'https://gutenberg.org/files/42482/42482-0.txt'],
  juego: ['docs/referencias/edificios.md y mundo/mapa, en el repo del juego', 'https://github.com/brotochola/buenos-aires-1806/blob/main/docs/referencias/edificios.md'],
};
// t: comercio | casa | publico. prec: qué tan fino es el lugar
export const SITIOS = [
  { id: 'botica-marull', n: 'Botica de Marull', t: 'comercio', r: 'Botica', p: [-219, -137], prec: 'Esquina sudeste de Alsina y Bolívar', a: '1777 en adelante', c: 'dato', q: 'Narciso Marull, sobrino del fundador, Francisco Salvio Marull', d: 'En agosto de 1806 el Cabildo lo nombra por los medicamentos que entregó. Es el comercio mejor ubicado de todos. El sitio también se cuenta como el origen de la Librería del Colegio.', f: ['quiron', 'junta'] },
  { id: 'marco', n: 'Café de Marco', t: 'comercio', r: 'Café y billar', p: [-194, -157], prec: 'Esquina de Alsina y Bolívar, frente al Colegio. En cuál de las esquinas del lado norte: sin confirmar', a: 'Aviso de junio de 1801', c: 'dato', q: 'Pedro José Marco', d: 'El aviso de apertura ofrece billar, confitería, botillería, salón de tertulia, sótano, cuartos para huéspedes y un coche de alquiler.', f: ['avisos', 'gcba', 'cafes'] },
  { id: 'catalanes', n: 'Café de los Catalanes', t: 'comercio', r: 'Café', p: [350, -138], prec: 'Cruce de San Martín y Perón. Falta saber cuál de las cuatro esquinas', a: '1799 a 1873', c: 'cerca', q: 'Miguel Delfino', d: 'Abrió el 2 de enero de 1799.', f: ['cafes'] },
  { id: 'comedia', n: 'Café de la Comedia', t: 'comercio', r: 'Café', p: [330, -24], prec: 'Cruce de Reconquista y Perón, junto al teatro. Falta la esquina', a: '1804 a 1809', c: 'dato', q: 'Raymond Aignasse, francés', d: 'El padrón lo confirma con café en 1807 y en 1809. Puede ser el mismo «Mr. Ramón» que en 1802 avisaba salsas inglesas y cerveza en el Telégrafo. Eso es una suposición nuestra.', f: ['p12', 'cafes', 'avisos'] },
  { id: 'tres-reyes', n: 'Fonda de los Tres Reyes', t: 'comercio', r: 'Fonda y posada', p: [98, 100], prec: '25 de Mayo, casi Rivadavia', a: 'Hacia 1800 a 1830', c: 'dato', q: 'Juan Bonfiglio o Bonfillo, genovés, desde 1802', d: 'El padrón lo anota como dueño en 1807 y en 1809. Ahí pararon Beresford y sus oficiales en 1806.', f: ['p12', 'reyes', 'cafes'] },
  { id: 'recova-confiteria', n: 'Confitería de San Pedro y Pasos', t: 'comercio', r: 'Confitería', p: [38, 5], prec: 'Recova, ala norte, lado del Fuerte. El cuarto exacto no se sabe', a: '1804', c: 'cerca', q: 'Leonardo de San Pedro y Pasos', d: 'Dulces y licores. Quince años después seguía con el cuarto, pero Pillado no sabe si con el mismo negocio.', f: ['pillado'] },
  { id: 'recova-lauro', n: 'Cuartos de Lauro y de Sierra', t: 'comercio', r: 'Cuartos de la Recova', p: [-38, 0], prec: 'Recova. El cuarto no se sabe', a: '1805', c: 'cerca', q: 'Vicente Lauro y Juan Francisco Sierra', d: 'Alquilaron en 1805. Lauro seguía con casa abierta en 1821. No se sabe qué vendían.', f: ['pillado'] },
  { id: 'recova', n: 'Recova', t: 'comercio', r: 'Tiendas de ropa hecha', p: [0, 0], prec: 'Edificio', a: 'Desde 1803', c: 'dato', d: 'Entre 40 y 48 cuartos en doble fila, según la fuente. Se hizo para el mercado, pero la ocuparon tiendas de ropa hecha ordinaria, adonde iban sobre todo marineros.', f: ['moreno', 'rezz'] },
  { id: 'mercado', n: 'Mercado de la plaza', t: 'comercio', r: 'Carne, pescado, verdura y aves', p: [8, 48], prec: 'Plaza, del lado del Fuerte', a: '1806', c: 'dato', d: 'En el suelo y en carretas, a la mañana. No apareció ninguna lista de vendedores por puesto.', f: ['moreno'] },
  { id: 'bandolas', n: 'Bándolas', t: 'comercio', r: 'Mercería al paso', p: [-68, -75], prec: 'Vereda ancha del sur de la plaza', a: 'Permisos desde 1774', c: 'cerca', d: 'Cajones de pino con patas y tapa que se abría como estante: peines, alfileres, dedales, rosarios, anillos.', f: ['moreno'] },
  { id: 'altos-escalada', n: 'Altos de Escalada', t: 'comercio', r: 'Tiendas y tabernas, con vivienda arriba', p: [-86, 24], prec: 'Yrigoyen entre Defensa y Balcarce', a: 'Permiso de 1785', c: 'dato', q: 'Antonio José de Escalada, dueño', d: 'Locales a la calle, cuatro zaguanes y casas en los altos con balcón corrido. El padrón de 1807 nombra a varios inquilinos: están en el mapa.', f: ['otero', 'moreno'] },
  { id: 'sedas-sarratea', n: 'Casa de Sarratea, después de Liniers', t: 'casa', r: 'Casa con venta de sedas', p: [-588, -104], prec: 'Venezuela 469', a: 'Década de 1780 en adelante', c: 'cerca', q: 'Martín Simón de Sarratea', d: 'La familia vendía sedas en la sala chica que da a Venezuela. No está probado que siguieran en 1806. Liniers vivió acá: una fuente dice desde 1806, otra desde 1808 o 1809.', f: ['liniers'] },
  { id: 'belgrano', n: 'Casa de los Belgrano', t: 'casa', r: 'Casa de comerciante', p: [-484, -58], prec: 'Belgrano 430', a: 'Desde 1764', c: 'dato', q: 'Familia Belgrano Pérez y González', d: 'El frente estaba pensado para comercio, almacén o depósito. Acá nació y murió Manuel Belgrano.', f: ['belgrano'] },
  { id: 'espinosa', n: 'Casa de Espinosa', t: 'casa', r: 'Casa', p: [-484, -82], prec: 'Belgrano 450', a: 'Hecha entre 1776 y 1778', c: 'dato', q: 'Julián Gregorio de Espinosa, cuñado de Belgrano', d: 'Es la casa con balcón que se suele mostrar, por error, como la de Belgrano. Que siguiera en la familia en 1806 no está confirmado.', f: ['belgrano'] },
  { id: 'esparza', n: 'Casa de Esparza', t: 'casa', r: 'Casa', p: [200, -25], prec: 'Cruce de Reconquista y Mitre. Falta la esquina', a: 'Segunda mitad del siglo XVIII', c: 'cerca', q: 'Juan Miguel de Esparza y Antonia Cabral de Melo', d: 'Sale de protocolos de 1748 a 1801.', f: ['esparza'] },
  { id: 'canaveris', n: 'Casa de Canaveris', t: 'casa', r: 'Casa', p: [200, 48], prec: 'Mitre entre Reconquista y 25 de Mayo', a: 'Dirección de 1830', c: 'cerca', q: 'Familia Canaveris', d: 'La dirección es de un diario de 1830. Que ya vivieran ahí en 1806 es probable, no seguro.', f: ['canaveris'] },
  { id: 'mariquita', n: 'Casa de Mariquita Sánchez', t: 'casa', r: 'Casa', p: [405, -268], prec: 'Florida al 200. Falta la vereda', a: 'Sin fecha en la fuente', c: 'cerca', q: 'Familia Sánchez de Velazco', d: 'La casa de las tertulias. La calle se llamaba San José y le decían del Empedrado o del Correo.', f: ['arconCasas'] },
  { id: 'jabon-a', n: 'Jabonería de Vieytes (México)', t: 'comercio', r: 'Fábrica de jabón', p: [-741, -866], prec: 'México 1050 a 1068: uno de los dos lugares posibles', a: 'Sociedad de 1806, después de la Reconquista', c: 'supuesto', q: 'Hipólito Vieytes y Nicolás Rodríguez Peña', d: 'Es el lugar oficial desde 1966. La Academia de la Historia no lo pudo confirmar. En julio de 1806 todavía no existía.', f: ['jabon'] },
  { id: 'jabon-b', n: 'Jabonería de Vieytes (Venezuela)', t: 'comercio', r: 'Fábrica de jabón', p: [-610, -921], prec: 'Cruce de Lima y Venezuela: el otro lugar posible', a: 'Sociedad de 1806, después de la Reconquista', c: 'supuesto', q: 'Hipólito Vieytes y Nicolás Rodríguez Peña', d: 'Es el de la tradición, con placa, sin documentos.', f: ['jabon'] },
  { id: 'amirall', n: 'Pulpería de Amirall', t: 'comercio', r: 'Pulpería', p: [590, -815], prec: 'Frente a la plaza de San Nicolás. El punto es aproximado', a: '1794', c: 'cerca', q: 'José Amirall. La atendía Justo José', d: 'Es la única pulpería del centro que encontramos hasta ahora con dueño, lugar y fecha cercana.', f: ['anatomia'] },
  { id: 'larrea', n: 'Almacén de Larrea', t: 'comercio', r: 'Almacén mayorista', p: [350, -75], prec: 'Calle de la Merced, hoy Perón. Falta la cuadra', a: 'Sin fecha en la fuente', c: 'cerca', q: 'Juan Larrea, catalán', d: 'Vinos, cueros y azúcar. La fuente lo pone «a pocos metros de la Plaza Mayor», que no cierra del todo con esa calle.', f: ['sepa'] },
  { id: 'casa-merced', n: 'Casa en venta', t: 'casa', r: 'Aviso de diario', p: [425, -8], prec: 'A media cuadra de la Merced. No dice para qué lado', a: '30 de mayo de 1801', c: 'cerca', d: 'Es uno de los pocos avisos del Telégrafo que dan un lugar.', f: ['avisos'] },
];
// Edificios que ya están en mundo/mapa/mapa.json: el lugar sale de ahí
export const PUBLICOS = ['fuerte', 'cabildo', 'catedral', 'san-ignacio', 'colegio', 'rancheria', 'imprenta', 'san-francisco', 'san-roque', 'santo-domingo', 'merced', 'comedias', 'san-miguel', 'san-nicolas', 'capuchinas', 'hospital-mujeres', 'consulado', 'aduana', 'virreina', 'catalinas', 'san-telmo', 'concepcion'];

// Comercios con dueño y fecha, pero sin lugar
export const SIN_LUGAR = [
  ['Otras cuatro librerías o tiendas con libros', 'Las cuenta una lista de 1807. Se leyeron tres nombres, que ya están en el mapa', '1807', 'libros'],
];
// Personas que declararon ese oficio en 1806-1807, en cinco cuarteles de veinte (Carrera, sobre Ravignani)
export const PULPEROS = [[1, 4], [2, 24], [6, 23], [13, 8], [17, 15]];
