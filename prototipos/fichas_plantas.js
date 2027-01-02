// Las plantas de la pagina. Una por renglon, y de cada una solo la version que eligio Facundo el 31/12/2026:
//   nueva             esta en plantas/<clave>.glb (la armo prototipos/taller/ con WeedsJS)
//   hoy               queda la que ya tiene el juego (ver nuestros.js).  talle: cuanto se agranda
//   nombre, nota      lo que se lee
//   lado              metros entre una y otra en el manchon.  hasta: a cuantos metros cambia de malla
//   pared             crece contra una pared.  flor: va en macetas (ver mundo/plantas/macetas.js)
const G = [16, 45], JULIO = 'En julio, en pleno invierno, no estaría así: es de primavera y verano. Va igual porque la elegiste.', IGUAL = 'Queda la que ya tiene el juego.';
export const PLANTAS = {
  parral: { nombre: 'Parra', hoy: { patio: ['parral', 'F'] }, nota: 'Queda la del juego: 1.836 triángulos contra 34.316 de la nueva.' },
  madreselva: { nombre: 'Madreselva', pared: true, hoy: { patio: ['pared', 'madreselva', 'F', 12] }, nota: IGUAL }, jazmin: { nombre: 'Jazmín del país', pared: true, hoy: { patio: ['pared', 'jazmin', 'F', 11] }, nota: IGUAL },
  rosa_pared: { nombre: 'Rosa trepadora', nueva: true, hasta: [6, 18], pared: true, nota: 'No está en el juego y todavía no la elegiste. ¿La ponemos en alguna pared?' },
  naranjo: { nombre: 'Naranjo', nueva: true, lado: 4.6, hasta: G, nota: 'Con las ramas más gruesas.' }, limonero: { nombre: 'Limonero', nueva: true, lado: 4.6, hasta: G, nota: 'Con las ramas más gruesas.' },
  durazno: { nombre: 'Duraznero', nueva: true, lado: 4.4, hasta: G, nota: 'Con las ramas más gruesas. WeedsJS no tiene duraznero: es su cerezo con otra fruta.' },
  higuera: { nombre: 'Higuera', hoy: { arbol: 'higuera0' }, nota: 'Queda la del juego, de casi cinco metros. La nueva era una planta joven, de 1,70 m.' }, membrillo: { nombre: 'Membrillo', hoy: { arbol: 'membrillo0' }, nota: 'Es un solo árbol: el membrillero echa varios troncos desde el pie.' },
  sauce: { nombre: 'Sauce', nueva: true, lado: 11, hasta: [28, 75] }, ombu: { nombre: 'Ombú', hoy: { arbol: 'ombu0' }, nota: 'El viejo y grande, que elegiste el 2/1/2027. De cerca está en la página de los ombúes.' }, tala: { nombre: 'Tala', hoy: { arbol: 'tala0' }, nota: IGUAL }, ceibo: { nombre: 'Ceibo', hoy: { arbol: 'ceibo0' }, nota: IGUAL },
  pita: { nombre: 'Pita', nueva: true, lado: 1.9, hasta: [9, 26] }, tuna: { nombre: 'Tuna', hoy: { arbol: 'tuna0' }, nota: IGUAL },
  rosa: { nombre: 'Rosa criolla', nueva: true, lado: .9, hasta: [4, 12], flor: true }, clavel: { nombre: 'Clavel', flor: true, hoy: { patio: ['clavel', 0, 'F'] }, nota: 'El del juego, con la maceta aparte.' },
  calendula: { nombre: 'Caléndula', nueva: true, lado: .4, flor: true, nota: 'Para las macetas: en Buenos Aires florece en invierno.' }, salvia: { nombre: 'Salvia', nueva: true, lado: .5, flor: true, nota: 'Para las macetas: es la de la cocina y los remedios.' },
  cardo: { nombre: 'Cardo de Castilla, en roseta', corto: 'Cardo en roseta', nueva: true, lado: 1, nota: 'Así se lo ve en invierno.' }, cardo_flor: { nombre: 'Cardo de Castilla, en flor', corto: 'Cardo en flor', nueva: true, lado: 1.2, nota: JULIO }, abrojo: { nombre: 'Cardo negro', nueva: true, lado: .75, nota: JULIO },
  totora: { nombre: 'Totora', nueva: true, lado: .34 }, junco: { nombre: 'Junco', nueva: true, lado: .26 }, cana: { nombre: 'Carrizo', nueva: true, lado: .3 },
  romaza: { nombre: 'Lengua de vaca', nueva: true, lado: .7 }, diente: { nombre: 'Diente de león', nueva: true, lado: .3, nota: 'Para las orillas de los arroyos y los zanjones.' },
  alfalfa: { nombre: 'Alfalfa', nueva: true, lado: .16, hasta: [3, 8] }, cebolla: { nombre: 'Cebolla', nueva: true, lado: .2 }, haba: { nombre: 'Habas', nueva: true, lado: .3 },
};
// Las fotos de conjunto: filas de atras para adelante. z: a cuantos metros del centro va cada fila. macetas: cada flor en cada maceta
export const CONJUNTOS = {
  arboles: { nombre: 'Árboles, parra y enredaderas', vista: { yaw: 0, pit: .46, d: 52 }, mira: [-5, 1, -3], filas: [{ z: -20, que: ['sauce', 'ombu'] }, { z: -7, que: ['naranjo', 'limonero', 'durazno', 'higuera'] }, { z: 4, que: ['membrillo', 'tala', 'ceibo', 'parral'] }, { z: 13, que: ['madreselva', 'jazmin', 'rosa_pared', 'pita', 'tuna'] }] },
  bajas: { nombre: 'Plantas bajas y huerta', vista: { yaw: 0, pit: .42, d: 9 }, mira: [-1, .2, -.9], filas: [{ z: -4.2, que: ['totora', 'junco', 'cana', 'cardo_flor', 'abrojo'] }, { z: -1.7, que: ['cardo', 'romaza', 'rosa', 'haba'] }, { z: .5, que: ['alfalfa', 'cebolla', 'diente', 'calendula', 'salvia'] }] },
  macetas: { nombre: 'Macetas con flores', vista: { yaw: 0, pit: .42, d: 9 }, mira: [-.75, .3, 0], macetas: true },
};
