// La raiz del sitio. Todo lo que se baja se pide desde aca: SITIO + 'recursos/tex/cal_c.jpg'. Una ruta suelta no sirve, porque el navegador la busca al lado de la pagina o del hilo que la pide,
// y los hilos estan en src/
export const SITIO = new URL('../', import.meta.url).href;
