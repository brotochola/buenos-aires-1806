// En el hilo del audio no existe performance, y sab-polyfill lo usa para medir demoras. Va primero en los import de motor.js.
globalThis.performance ??= { timeOrigin: 0, now: () => currentTime * 1000 };
