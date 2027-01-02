// Lo que puede estar haciendo cada persona, para los dos hilos: la fisica elige (calles.js) y el dibujo pone la animacion que se llama igual (mundo/vida/calle.js).
// Viaja en la columna `hace` (datos.js), cuatro numeros por persona en el mismo orden que `gente`: que hace (lugar en HACE, 0 si nada en especial), cuantas veces empezo algo, con quien charla (o -1) y si es el que habla.
export const HACE = ['', 'Habla', 'Oye', 'Espera', 'Fuma', 'Espalda', 'Hombro', 'Sentado', 'Duerme', 'Barre', 'Pide', 'Reza', 'Saluda', 'Walk_Lento', 'Walk_Rapido', 'Walk_Mona'];
export const HABLA = 1, OYE = 2, ESPERA = 3, FUMA = 4, ESPALDA = 5, HOMBRO = 6, SENTADO = 7, DUERME = 8, BARRE = 9, PIDE = 10, REZA = 11, SALUDA = 12, LENTO = 13, RAPIDO = 14, MONA = 15;
export const contraPared = h => h >= ESPALDA && h <= DUERME || h === PIDE, enElPiso = h => h === SENTADO || h === DUERME || h === PIDE, unaVez = h => h === REZA || h === SALUDA;
export const DURA_REZA = 11.6, DURA_SALUDA = 2.3; // segundos: un poco menos que la animacion, que si no vuelve a empezar
// las que sabe cada cuerpo ademas de Habla, Oye, Espera, Reza, Saluda y las dos caminatas, que las saben todos. Tiene que coincidir con blender/gente/paso/calle.py: lo mira pruebas/vecinos.mjs
const SABE = { hombre: [FUMA, ESPALDA, HOMBRO, SENTADO, DUERME, MONA], paisano: [FUMA, ESPALDA, HOMBRO, SENTADO, DUERME, PIDE, MONA], negro: [ESPALDA, SENTADO, DUERME, BARRE, PIDE], senor: [FUMA], negra: [HOMBRO, BARRE], mujer: [HOMBRO], senora: [] }, TODOS = [HABLA, OYE, ESPERA, REZA, SALUDA, LENTO, RAPIDO];
const BITS = Object.fromEntries(Object.entries(SABE).map(([q, L]) => [q, [...TODOS, ...L].reduce((a, h) => a | 1 << h, 0)]));
export const sabe = (q, h) => (BITS[q] >> h & 1) === 1;
