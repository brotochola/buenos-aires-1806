// Que toma va de cada postal, de las que saca pruebas/postales.mjs. Con numeros, se recorta: desde que lugar, a lo ancho y a lo alto, y que parte del cuadro queda (todo de 0 a 1)
export const ELEGIDAS = {
  cabildo: ['cabildo-3'], arco: ['arco-3'], bandera: ['bandera-2'], galeria: ['galeria-1'], rio: ['rio-2'], pulperia: ['pulperia-1'], payador: ['payador-1'], sala: ['sala-1'], mercado: ['mercado-1'],
  campo: ['campo-1', .17, .03, .83], // abajo a la izquierda, un cardo de los de lejos
  laguna: ['laguna-1', .2, 0, .73], // abajo, una totora pegada a la camara
  lazo: ['lazo-1', .05, 0, .86], // abajo, la pata de una vaca carneada
  gallinas: ['gallinas-3', .115, .05, .86], // abajo a la izquierda, un terron
};
// las que en el README son otra toma. En la carga, el titulo tapaba al hombre del farol
export const LEEME = { cabildo: ['cabildo-2'] };
