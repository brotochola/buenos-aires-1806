// metrics.js — reloj común entre workers y métricas sin alocar en el hot path.

// Todos los roles comparten el mismo epoch absoluto (lo fija createSync en el main).
// clock() = ms desde el epoch, comparable entre workers porque usa timeOrigin.
let EPOCH = 0;
export function setEpoch(e) { EPOCH = e; }
export function clock() { return performance.timeOrigin + performance.now() - EPOCH; }

// Ring buffer de muestras. add() no aloca. take() resume y resetea (fuera del hot path).
export class Metric {
  constructor(cap = 4096) {
    this.cap = cap;
    this.buf = new Float64Array(cap);
    this.n = 0;
  }
  add(v) {
    this.buf[this.n % this.cap] = v;
    this.n++;
  }
  take() {
    const n = this.n < this.cap ? this.n : this.cap;
    const count = this.n;
    this.n = 0;
    if (n === 0) return null;
    const a = this.buf.slice(0, n).sort();
    let sum = 0;
    for (let i = 0; i < n; i++) sum += a[i];
    return {
      n: count,
      avg: sum / n,
      min: a[0],
      p50: a[(n * 0.5) | 0],
      p95: a[Math.min(n - 1, (n * 0.95) | 0)],
      max: a[n - 1],
    };
  }
}
