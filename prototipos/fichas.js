// Los animales de la pagina: que tamaño y que pelajes tiene cada uno y que se sabe de el en Buenos Aires en 1806.
//   talle     1 es el tamaño del modelo. El caballo criollo, por ejemplo, es mas chico que el ingles del modelo (1,44 m a la cruz contra 1,62)
//   pelos     [rojo, verde, azul, cuanto se le saca al color del modelo]. En los overos se suma 4 por el numero de dibujo de las manchas
//   usa       si se dibuja con la malla de otro animal
//   fuente    de donde sale que haya de estos, y cuan seguro es. Con mas detalle en docs/referencias/animales.md
import { ESPECIES as E } from '../mundo/animales/especies.js';
const IGUAL = [[1, 1, 1, 0]];
export const FICHA = {
  caballo: { nombre: 'Caballo', ...E.caballo, ensilla: true, fuente: ['Seguro', 'Estaban en todos lados.'] },
  mula: { nombre: 'Mula', ...E.mula, fuente: ['Seguro', 'Vidal (p. 92) las vio en la playa, traídas de Mendoza con vino. Las del vino viajaban solo en verano.'] },
  burro: { nombre: 'Burro', ...E.burro, fuente: ['Probable', 'Ya está en el juego.'] },
  vaca: { nombre: 'Vaca', ...E.vaca, fuente: ['Seguro', 'Tambos de una a tres millas de la ciudad (Vidal, p. 33).'] },
  toro: { nombre: 'Toro', ...E.toro, fuente: ['Seguro', 'La lámina del matadero del sur, de Vidal.'] },
  buey: { nombre: 'Buey', ...E.buey, fuente: ['Seguro', 'Seis por carreta (Vidal, pp. 101-103). La biblioteca no tiene buey: este es el toro, con otro pelaje.'] },
  ternero: { nombre: 'Ternero', ...E.ternero, fuente: ['Seguro', 'Con las vacas de los tambos (Vidal, p. 33).'] },
  oveja: { nombre: 'Oveja', ...E.oveja, fuente: ['Seguro', 'Pocas cerca de la ciudad, y chicas (Vidal, p. 72).'] },
  oveja_paramo: { nombre: 'Oveja con cuernos', talle: .9, pelos: [[1, 1, 1, 0], [1.25, 1.15, 1, .2], [.75, .62, .5, .1]], fuente: ['Parecida', 'Chica y con cuernos, como las del campo: Gillespie las vio hasta de cuatro y cinco (p. 137). El modelo es de una raza alemana.'] },
  oveja_esquilada: { nombre: 'Oveja esquilada', talle: .9, pelos: IGUAL, fuente: ['No va', 'En julio, en pleno invierno, no se esquila. Está por si sirve para otra época.'] },
  chancho: { nombre: 'Chancho rosado', talle: .85, pelos: IGUAL, fuente: ['Dudoso', 'Tan rosado y pelado parece de criadero de hoy. Está para comparar.'] },
  chancho_lanudo: { nombre: 'Chancho', ...E.chancho_lanudo, fuente: ['Seguro', 'Había piaras al lado de los mataderos, comiendo cabezas e hígados (Vidal, p. 36). Que fueran oscuros y peludos es una suposición. El modelo es de una raza húngara, con otros colores.'] },
  perro: { nombre: 'Perro', ...E.perro, fuente: ['Seguro', 'La noche del 11 de agosto de 1806 no pararon de ladrar en el Retiro (Gillespie, p. 95).'] },
  perrito: { nombre: 'Perro chico', ...E.perrito, fuente: ['Seguro', 'Con perros chicos se cazaban mulitas (Vidal, p. 25). El modelo es un terrier inglés, de una raza posterior.'] },
  gato: { nombre: 'Gato', talle: 1, pelos: IGUAL, fuente: ['Supuesto', 'No encontré ninguno en Buenos Aires en 1806. Gillespie cuenta que para las ratas criaban otro bicho, el «rattone» (p. 121).'] },
  rata: { nombre: 'Rata', ...E.rata, fuente: ['Seguro', 'Una plaga: se cruzaban con la gente en la calle y cada mañana aparecían muertas (Gillespie, p. 120).'] },
  gallina: { nombre: 'Gallina', talle: 1, pelos: [[1, 1, 1, 0], [.34, .34, .37, .6], [2.5, 2.42, 2.25, .85], [1.15, .82, .62, .1]], fuente: ['Seguro', 'Se vendían en la plaza en doble fila (Vidal, p. 23). El modelo es de MAXDESIGN-3D (CC BY 4.0), achicado a 35 cm, lo que mide una gallina parada. El picoteo lo hicimos nosotros.'] },
  pavo: { nombre: 'Pavo', ...E.pavo, fuente: ['Seguro', 'Se los sirvieron a Gillespie en una cena en 1806 (p. 69), y cuenta cómo los criaban (p. 118).'] },
  pato: { nombre: 'Pato criollo', ...E.pato, fuente: ['Probable', 'Gillespie comió pato (p. 69), sin decir cuál. Este es el americano, que ya se criaba acá.'] },
  paloma_barrada: { nombre: 'Paloma', ...E.paloma_barrada, fuente: ['Probable', 'Se criaban en palomares, cerca de la ciudad. Gris con dos barras, la de siempre. El picoteo lo hicimos nosotros.'] },
  gaviota: { nombre: 'Gaviota cocinera', ...E.gaviota, fuente: ['Seguro', 'La que limpiaba los mataderos: pico y patas amarillos, lomo azulado y el resto blanco (Vidal, p. 38). Es una gaviota europea, repintada y agrandada. El picoteo lo hicimos nosotros.'] },
  garza_mora: { nombre: 'Garza gris', ...E.garza_mora, fuente: ['Supuesto', 'Es la europea. La mora, de acá, es más grande y de corona negra.'] },
};
export const NOMBRE_CLIP = { quieto: 'Quieto', alerta: 'Alerta', pasta: 'Pasta', hoza: 'Hoza', picotea: 'Picotea', descansa: 'Descansa', rumia: 'Rumia', sentado: 'Sentado', ladra: 'Ladra', jadea: 'Jadea', se_rasca: 'Se lame', se_lame: 'Se lava', duerme: 'Duerme', olfatea: 'Olfatea', come: 'Come', tierra: 'Baño de tierra', rueda: 'Hace la rueda', nada: 'Nada', paso: 'Paso', trote: 'Trote', galopito: 'Galope corto', galope: 'Galope tendido', corre: 'Corre', aletea: 'Corre aleteando', vuela: 'Vuela', revuelca: 'Se revuelca', levanta: 'Se levanta' };
// La foto de familia: filas de atras para adelante. z: a cuantos metros del centro va cada fila
export const FAMILIA = [
  { z: -10.5, que: ['caballo', 'mula', 'burro'] }, { z: -3.8, que: ['vaca', 'ternero', 'toro', 'buey'] }, { z: 1, que: ['oveja', 'oveja_paramo', 'oveja_esquilada', 'chancho_lanudo', 'chancho'] },
  { z: 4.1, que: ['garza_mora', 'perro', 'perrito', 'gato', 'rata', 'pavo'] }, { z: 6.4, que: ['gallina', 'pato', 'gaviota', 'paloma_barrada'] }];
