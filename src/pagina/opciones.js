// Lo que se puede elegir en la configuracion, en una sola tabla. El cuaderno (pausa.js) se arma solo a partir de esto: para sumar una opcion alcanza con un renglon.
//   op: lista de [valor, como se escribe]. si: 1, dos respuestas. de: [minimo, maximo, paso] y u, la unidad. ayuda: lo que se lee al pararse encima
// Aca va lo que le sirve al que juega. Lo que es para hacer el juego va en la depuracion (obra.js).
export const SECCIONES = [
  { id: 'imagen', n: 'La imagen', sub: 'lo que se ve, y con cuánto detalle', L: [
    { k: 'calidad', n: 'Calidad', op: [['auto', 'Automática'], ['baja', 'Liviana'], ['media', 'Media'], ['alta', 'Alta'], ['maxima', 'Máxima']], ayuda: 'Cuánto trabaja la placa de video. Automática empieza en Alta y baja la resolución si el juego va lento.' },
    { k: 'resolucion', n: 'Resolución', de: [50, 200, 5], u: '%', ayuda: 'Con menos de 100 se ve más borroso y va más rápido. Con más, se ve más nítido.' },
    { k: 'tope', n: 'Tope de cuadros', op: [[0, 'Sin tope'], [60, '60 por segundo'], [30, '30 por segundo']], ayuda: 'Con un tope la computadora calienta menos y hace menos ruido.' },
    { k: 'gente', n: 'Gente en la calle', de: [0, 400, 10], ayuda: 'Cuántos vecinos andan por la ciudad. Con menos, el juego va más rápido.' },
    { k: 'contraste', n: 'Contraste', de: [0, 200, 10], u: '%', ayuda: 'Cuánta diferencia hay entre lo claro y lo oscuro.' },
    { k: 'desenfoque', n: 'Fondo borroso al conversar', si: 1, ayuda: 'Cuando hablás con alguien, lo de atrás se ve fuera de foco. Hace falta calidad Alta o Máxima.' },
    { k: 'completa', n: 'Pantalla completa', si: 1, ayuda: 'El juego ocupa todo el monitor.' } ] },
  { id: 'sonido', n: 'El sonido', sub: 'lo que se oye en la ciudad y en el campo', L: [
    { k: 'sonido', n: 'Sonido', si: 1, ayuda: 'Prende o apaga todo lo que suena.' },
    { k: 'volumen', n: 'Volumen', de: [0, 100, 5], u: '%', ayuda: 'Cuán fuerte suena todo.' } ] },
  { id: 'camara', n: 'La cámara', sub: 'desde dónde se mira, y con qué pulso', L: [
    { k: 'tercera', n: 'Se mira', op: [[true, 'de atrás'], [false, 'con sus ojos']], ayuda: 'De atrás ves al personaje. Con sus ojos ves lo que ve él. Jugando, se cambia con la V.' },
    { k: 'zoom', n: 'Distancia', de: [1.5, 7, .1], u: ' m', ayuda: 'A cuántos metros va la cámara del personaje. Jugando, se cambia con la rueda del mouse.' },
    { k: 'angulo', n: 'Ángulo de visión', de: [50, 90, 1], u: '°', ayuda: 'Cuánto entra en la pantalla. Más ancho muestra más a los costados y achica lo del medio.' },
    { k: 'pulso', n: 'Sensibilidad del mouse', de: [10, 300, 10], u: '%', ayuda: 'Cuánto gira la mirada al mover el mouse.' },
    { k: 'alreves', n: 'Invertir arriba y abajo', si: 1, ayuda: 'Al llevar el mouse para adelante se mira hacia abajo, como en un avión.' } ] },
  { id: 'pantalla', n: 'La pantalla', sub: 'lo que queda a la vista mientras se juega', L: [
    { k: 'letra', n: 'Tamaño de la letra', op: [[.88, 'Chica'], [1, 'Normal'], [1.14, 'Grande']], ayuda: 'Cambia todo lo escrito: los menús y lo que se ve jugando.' },
    { k: 'brujula', n: 'Brújula', si: 1, ayuda: 'La tira de arriba, con los rumbos y el lugar que marcaste en el mapa.' },
    { k: 'mapa', n: 'Mapa chico', si: 1, ayuda: 'El recuadro de abajo a la derecha, con lo que tenés alrededor.' },
    { k: 'reloj', n: 'La hora y el lugar', op: [['cambia', 'Al cambiar'], ['siempre', 'Siempre'], ['nunca', 'Nunca']], ayuda: 'Al cambiar: el nombre aparece unos segundos cuando llegás a un lugar o pasa el tiempo, y después queda solo el sol o la luna.' },
    { k: 'recuerda', n: 'Recordar las teclas', si: 1, ayuda: 'Al empezar muestra con qué tecla se abre cada cosa.' } ] },
  { id: 'teclas', n: 'Las teclas', sub: 'con qué se hace cada cosa', teclas: [['W A S D', 'Caminar'], ['Shift', 'Correr'], ['Espacio', 'Saltar o trepar'], ['E', 'Hablar, entrar'], ['V', 'Cambiar la vista'], ['R', 'Esperar'], ['M', 'El mapa'], ['L', 'La libreta'], ['Esc', 'La pausa'], ['T', 'Depuración']], ayuda: 'El mouse mueve la mirada y la rueda acerca o aleja la cámara.' },
];
// estas son ajustes del dibujo (ajustes.js): lo elegido va con lo que se toca a mano en la depuracion
export const DEL_DIBUJO = new Set(['resolucion', 'tope', 'contraste', 'desenfoque']);
// los valores de fabrica
export const FABRICA = { calidad: 'auto', resolucion: 100, tope: 0, gente: 140, contraste: 100, desenfoque: true, completa: false, sonido: true, volumen: 100, tercera: true, zoom: 3.2, angulo: 60, pulso: 100, alreves: false, letra: 1, brujula: true, mapa: true, reloj: 'cambia', recuerda: true };
