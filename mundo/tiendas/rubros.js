// Los negocios de la ciudad: que vende cada uno, como se lo reconoce desde la calle y que dice su letrero. Solo datos: lo usan el que hornea (armar.mjs, pinta.mjs), el que dibuja (tiendas.js) y la pagina del prototipo.
// Que es dato y que es supuesto: docs/referencias/tiendas.md
// esquina: ocupa la punta de la casa y tiene una puerta a cada calle. t: el letrero, [chico, GRANDE, chico]
export const RUBROS = {
  telas: { n: 'Tienda de géneros', t: ['Tienda de', 'GÉNEROS', 'paños, lienzos y bayetas'], ve: 'Las telas colgadas en la pared de afuera, como se cuenta para hacia 1820, y las piezas apiladas en los estantes.', q: 'parte' },
  ropa: { n: 'Ropa hecha', t: ['Ropa', 'HECHA', 'camisas y ponchos'], ve: 'Camisas, calzones, chaquetas y ponchos, de lo más ordinario, para marineros y peones.', q: 'parte' },
  barberia: { n: 'Barbería', t: ['Barbero y', 'SANGRADOR'], ve: 'La cortina en la puerta y la bacía de bronce: así lo mandaba un bando de México de 1799. De Buenos Aires no apareció ninguno.', q: 'parte' },
  zapateria: { n: 'Zapatería', t: ['Maestro', 'ZAPATERO', 'botas y zapatos'], ve: 'Zapatos atados de a pares, botas y el banco de trabajo en la puerta, donde hay luz.', q: 'supuesto' },
  sombrereria: { n: 'Sombrerería', t: ['Fábrica de', 'SOMBREROS'], ve: 'Sombreros de ala redonda y de dos picos, en perchas contra la pared.', q: 'supuesto' },
  plateria: { n: 'Platería', t: ['Maestro', 'PLATERO'], ve: 'Mates, candeleros, jarras y estribos sobre una mesa en la puerta.', q: 'supuesto' },
  talabarteria: { n: 'Talabartería', t: ['Recados y', 'LOMILLOS', 'talabartero'], ve: 'Un cuero, riendas, lazos y estribos.', q: 'supuesto' },
  libreria: { n: 'Librería', t: ['Libros y', 'PAPEL', 'estampas y plumas'], ve: 'Estampas prendidas de un hilo y una mesa con libros.', q: 'supuesto' },
  almacen: { n: 'Almacén por mayor', t: ['Almacén', 'POR MAYOR', 'yerba, vino y azúcar'], ve: 'Barriles, cajones y tercios de yerba, que iban cosidos en cuero.', q: 'parte' },
  pulperia: { n: 'Pulpería', t: ['Pulpería', 'VINO Y YERBA', 'tabaco, velas y pan'], ve: 'La esquina abierta a las dos calles, con el poste de madera que sostiene los dinteles. Velas, ajos y barriles.', q: 'parte', esquina: 1 },
  botica: { n: 'Botica', t: ['Maestro', 'BOTICARIO', 'simples y compuestos'], ve: 'Una puerta a cada calle y los botes de loza en fila. Nada colgado afuera.', q: 'parte', esquina: 1 },
};
export const PUERTA = { m: .86, de: .05, a: 2.92 }, // medio ancho del hueco, desde y hasta
  LOCAL = { a: 1.68, f: 3.5, h: 3.55 },             // medio ancho del cuarto, fondo y alto: de 4 a 5 varas, lo que daba una viga (Moreno, pagina 142)
  ESQUINA = { l: 4.6, h: 3.55, poste: .15, hueco: 1.75, pilar: .55 }; // lado del cuarto; medio grueso del poste; ancho de cada hueco, y cuanta pared queda entre la punta y el hueco cuando no hay poste

// La lamina: una sola imagen para todos los negocios. [x, y, ancho, alto] en puntos, y cuantos metros cubre a lo ancho
export const LAMINA = { W: 2048, H: 3200 }, C = 512, celda = (i, m) => [i % 4 * C, (i >> 2) * C, C, C, m];
export const HOJAS = {
  tabla: celda(0, 1.0), cal: celda(1, 2.2), baldosa: celda(2, 1.3), lienzo: celda(3, .8),
  listado: celda(4, .8), angaripola: celda(5, .8), pampa: celda(6, .8), cuadros: celda(7, .8),
  cuero: celda(8, .8), lomos: celda(9, .9), loza: celda(10, .5), estampas: celda(11, 1),
  metal: celda(12, .5), soga: celda(13, .3), fieltro: celda(14, .5), pelo: celda(15, 1.3),
};
export const LETRERO = Object.fromEntries(Object.keys(RUBROS).map((k, i) => [k, [i % 4 * 512, 2048 + (i >> 2) * 200, 512, 200]])), LM = [1.5, .586]; // y cuanto mide la tabla
export const MODELOS = ['wine_barrel_01', 'wooden_crate_01', 'antique-stoneware-jug', 'wooden_stool_01'], FOTO = Object.fromEntries(MODELOS.map((k, i) => [k, [i % 4 * 512, 2660 + (i >> 2) * 512, 512, 512]])); // de mundo/pulperia/cosas.glb
