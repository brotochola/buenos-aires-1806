// Cómo mostraba la mercadería cada rubro. b: dato = lo dice una fuente para Buenos Aires, cerca en el tiempo; supuesto = criterio nuestro.
// No apareció el texto de ningún cartel de comercio de 1806.
export const FACHADAS = {
  tienda: ['dato', 'Cuarto a la calle de 4 a 5 m de ancho, en la planta baja. Las telas colgadas en la pared de afuera. Si era de esquina, una puerta a cada calle. Abría a las ocho, con el tendero parado delante del mostrador', 'docs/referencias/plaza-y-comercio.md'],
  pulperia: ['dato', 'Casi siempre en la esquina: les decían directamente «esquina». Mostrador adentro', 'docs/referencias/pulperia.md'],
  recova: ['dato', 'Cuarto bajo el arco, con ropa hecha a la vista', 'docs/referencias/plaza-y-comercio.md'],
  almacen: ['supuesto', 'Portón ancho para entrar bultos, con barricas y tercios junto a la puerta', ''],
  comida: ['supuesto', 'Puerta ancha abierta y mesas adentro. Un farol en la puerta', ''],
  panaderia: ['supuesto', 'Casa con horno al fondo. Poco a la vista: el pan salía en canastas, a caballo o en mula', 'docs/referencias/plaza-y-comercio.md'],
  taller: ['supuesto', 'Cuarto a la calle con la puerta abierta, para tener luz. El trabajo terminado, colgado en la puerta', ''],
  herreria: ['supuesto', 'Puerta ancha, el fuego a la vista, y rejas y herraduras apoyadas afuera', ''],
  barberia: ['supuesto', 'Una bacía colgada sobre la puerta, como se usaba en España. No la encontramos documentada en Buenos Aires', ''],
  botica: ['supuesto', 'Puerta con postigos, y adentro los frascos en estantes. Ningún letrero documentado', ''],
  libreria: ['supuesto', 'Un cuarto a la calle como el de una tienda, con los libros adentro', ''],
};
// Del oficio al rubro. El primero que coincide gana. [expresión, rubro, fachada]
export const RUBROS = [
  [/recova|ropa hecha/i, 'Tiendas', 'recova'], [/mozo de pulper|pulper/i, 'Pulperías', 'pulperia'], [/caf[eé]|fond|figon|bodegon|confiter|chocolat/i, 'Cafés, fondas y confiterías', 'comida'], [/botica/i, 'Boticas', 'botica'], [/librer/i, 'Librerías', 'libreria'],
  [/panad|fideer|hornero/i, 'Panaderías y fideerías', 'panaderia'], [/zapat|boter|horma/i, 'Zapateros', 'taller'], [/sastre|sombrer/i, 'Sastres y sombrereros', 'taller'], [/barb|peluq/i, 'Barberos', 'barberia'], [/plater|relojer|dorador/i, 'Plateros y relojeros', 'taller'],
  [/herrer|armero|cerraj|chapas/i, 'Herreros y armeros', 'herreria'], [/almac|barraca|mader(as|a$)|mayorista/i, 'Almacenes y barracas', 'almacen'], [/tend|tienda|mercer|mercader|quincall|sedas|cuartos/i, 'Tiendas', 'tienda'],
  [/comerciante/i, 'Comerciantes', ''], [/carpint|torner|tonel|estañ|hojalat|farol|talab|siller|curtid|cepill|afil|guitarr|vidri|velas|veler|jab[oó]n|escult|pintor|albañ|carret|broncer/i, 'Otros talleres', 'taller'], [/./, 'Otros', ''],
];
export const rubro = t => RUBROS.find(r => r[0].test(t));
