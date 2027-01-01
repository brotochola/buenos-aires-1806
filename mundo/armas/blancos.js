// Los blancos de practica: donde estan y de que son. Los mueve la fisica (src/punteria.js) y los dibuja src/dibujo/blancos.js. Son inventados: no salen de ninguna fuente.
// El lugar: la playa al norte del Fuerte, tirando hacia el norte, a lo largo de la orilla. Hay mas de cien metros parejos y sin nadie: las lavanderas, los pescadores y las carretillas estan todos al sur del x 105, a
// espaldas del que tira. A la izquierda queda la barranca y a la derecha el rio.
import { suelo } from '../../src/terreno.js';
export const LINEA = [140, 254], RADIO = 130; // desde donde se tira, y hasta que distancia de ahi se ve la cuenta de aciertos
// tabla: cae hacia atras y se vuelve a parar. botella: se rompe y aparece otra. bolsa: cuelga de una horca y se hamaca. bicho: un animal de paja sobre dos patas de palo, para bolear. Algunos corren de un lado al otro; con las patas atadas se caen, y no se levantan hasta que se sacan las boleadoras
// [que, x, z, y desde el piso, metros que corre hacia el rio, metros por segundo]
const L = [
  ['tabla', 150, 250.5], ['tabla', 165, 254.5], ['tabla', 165, 250], ['tabla', 190, 252], ['tabla', 222, 255.5], // 10, 25, 50 y 82 m
  ['botella', 152, 255.94, .93], ['botella', 152, 256.27, .93], ['botella', 152, 256.6, .93], ['botella', 152, 256.93, .93], ['botella', 152, 257.26, .93],
  ['bolsa', 143.2, 247.2, 1.9], ['bolsa', 146.5, 245.6, 1.9],
  ['bicho', 149, 249], ['bicho', 156, 246], ['bicho', 153, 241, 0, 6, 1.9], ['bicho', 161, 240, 0, 8.5, 2.9]]; // parados, a 10 y a 18 m; corriendo, a 18 y a 24
export const BLANCOS = L.map(([que, x, z, h = 0, corre = 0, v = 0], i) => ({ i, que, x, z, corre, v, y: suelo(x, z) + h }));
export const MESA = { x: 152, z: 256.6, y: suelo(152, 256.6), largo: 2.3, hondo: .34, alto: .93 };
export const TABLA = { ancho: .56, alto: 1.72, grueso: .035, cae: 4.2 }, BOTELLA = { r: .045, alto: .27, vuelve: 5 }, BOLSA = { r: .19, alto: .40, soga: .62, masa: 22 }, BICHO = { pata: .11, alto: .74, lomo: 1.0, cae: 4, libre: 1.2 }; // metros, segundos y kilos
export const MAXB = BLANCOS.length;
