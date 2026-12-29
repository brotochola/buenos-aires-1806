// Lo que saben los tres hilos sobre los vecinos: quien es cada uno, donde esta en cada momento del dia y quien se va a dormir.
// Un numero de persona es siempre la misma persona: por eso el azar que las crea sale de una semilla y no de Math.random.
export const semilla = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
export const azar = semilla(18060722); // el de cada hilo que cree gente: siempre la misma secuencia
export const revuelve = (id, k = 0) => { let h = 2166136261 ^ k; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

// Los vecinos con historia propia. rutina: amanecer, mañana, atardecer, noche. Parado: [x, z, hacia donde mira]. Caminando: { pts }
export const VECINOS = [
  { id: 's0', clave: 'juana', q: 'negra', i: 1, j: 4, rutina: [[-1.2, 17.6, .3], [7.6, 29.2, .35], { pts: [[7, 31], [-10, 34], [-26, 31], [-10, 37]] }, [3.4, 17.4, -.4]] },
  { id: 's1', clave: 'anselmo', q: 'senor', i: 1, j: 0, rutina: [{ pts: [[0, -20], [-4, -60], [6, -90], [8, -40]] }, [-6.5, 18.2, .5], [-8.4, 38.6, 1.2], null] },
  { id: 's2', clave: 'ramon', q: 'paisano', i: 1, j: 0, rutina: [[-47.4, 58.2, .9], [30.2, 57.4, -2.2], [-47.4, 58.2, .9], [36.6, 57.2, -1.2]] },
];
export const TOMASA = 'p2'; // es una de las que venden sentadas en el piso

// Quien esta en la calle. De noche se levantan los puestos y queda uno de cada cuatro; al amanecer, poco mas de la mitad
export const sale = (id, rol, k, farol) => rol === 'vecino' ? !!VECINOS.find(v => v.id === id).rutina[k] : k === 1 ? true : rol === 'puesto' || rol === 'piso' ? k !== 3 : k === 3 ? !!farol || (rol !== 'rueda' && revuelve(id, 7) < .22) : revuelve(id, k) < (k ? .85 : .6);
