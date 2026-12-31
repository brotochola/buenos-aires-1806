// sync.js — columnas tipadas "como si fueran SAB", sincronizadas sin SharedArrayBuffer.
//
// Modelo
//  - Cada columna tiene escritor(es) y lectores. Con varios escritores, cada uno es dueño
//    de un RANGO de entidades (split parejo, alineado a 4 entidades).
//  - Por cada par (escritor -> lector) hay UN MessageChannel que lleva, en un solo
//    ArrayBuffer, el rango de ese escritor de todas las columnas que ese lector lee.
//  - Cada canal tiene un pool de buffers. commit() toma uno libre, lo llena y lo manda.
//    Si no hay libre NO encola: queda dirty y sale apenas vuelve uno (con lo más nuevo).
//  - En modo 'sab' la misma API devuelve vistas sobre SharedArrayBuffers y commit(),
//    pull() y release() no hacen nada. El código de los workers es el mismo.
//
// Escritura
//  - Normal: escribís en s.cols.x y commit() copia (memcpy) al buffer y lo manda.
//  - Sin copia: s.out('x') da una vista del tipo de la columna sobre el buffer que va a
//    viajar (o null si no hay libre). Escribís o[s.slot('x') + i] con i global, para
//    TODAS las columnas del canal, y commit() lo manda tal cual.
//
// Lectura (por canal, se elige en joinSync)
//  - 'auto' (default): al llegar se copia a s.cols.* (1 memcpy) y se devuelve el buffer.
//  - 'hold' (sin copia): se guarda solo el último buffer llegado. s.pull() lo toma,
//    s.chunks('x') da los canales (uno por escritor) con .held (Uint8Array del buffer
//    entero), .heldNew, .offsets[col] y .ranges[col]; s.release() los devuelve.
//
// Transporte
//  - 'transfer' (default): el buffer se transfiere y vuelve (ping pong). OJO: en V8,
//    apenas un worker hace detach de cualquier ArrayBuffer, sus loops sobre typed arrays
//    pierden una optimización (protector de detach): ~4% en Chrome 158, 25-40% en Node 22.
//  - 'clone': postMessage sin transfer list (el navegador copia), nadie hace detach.
//    El lector ackea con un número.
//  - 'shared': no viaja nada. Cada canal es un SharedArrayBuffer con tres lugares: el escritor
//    llena uno, el lector mira otro y el tercero espera en el medio. commit() y pull() cambian
//    el propio por el del medio con UN Atomics.exchange: nadie espera a nadie, siempre se lee
//    el último entero, y nunca uno a medio escribir (en modo 'sab' las vistas son las mismas
//    de los dos lados y eso puede pasar). Pide crossOriginIsolated.
//    Dos diferencias con los otros: nada llega solo, así que 'auto' también se trae con
//    s.pull(); y .heldNew queda en true hasta s.release(), por si se llama a pull() dos veces.
//    s.commit() no aloca ni manda mensajes, y no hay detach.
//
// Tipos: f32, u32, i32 (4 bytes) y u16, i16, f16 (2 bytes; f16 si existe Float16Array).
//
// Layout del buffer que viaja: header de 16 bytes ([0..7] float64 = momento del
// postMessage, [8] seq) y después cada columna (su rango), alineada a 4 bytes.
//
// Alocaciones por mensaje (transfer): el MessageEvent y el wrapper del ArrayBuffer
// (inevitables sin SAB) y las vistas sobre el buffer que llegó. Tamaño fijo, no
// escalan con N. Todo lo demás se crea una vez en el setup.

import { Metric, clock, setEpoch } from './metrics.js';

const CTORS = {
  f32: Float32Array, u32: Uint32Array, i32: Int32Array,
  u16: Uint16Array, i16: Int16Array, f16: globalThis.Float16Array,
};
const HDR = 16; // bytes de header

// Scratch para escribir/leer el float64 del header sin alocar.
const F64 = new Float64Array(1);
const F64B = new Uint8Array(F64.buffer);
function writeTime(u8, t) { F64[0] = t; u8.set(F64B, 0); }
function readTime(u8) { for (let i = 0; i < 8; i++) F64B[i] = u8[i]; return F64[0]; }
const align4 = (b) => (b + 3) & ~3;
const align16 = (b) => (b + 15) & ~15;

// transport 'shared': [control, 64 bytes][lugar 0][lugar 1][lugar 2]
const CTL = 64, SLOTS = 3, FRESH = 4; // control: qué lugar está en el medio (0..2) y si trae algo sin leer
const slotBytes = (b) => (b + 63) & ~63;
const slotsOf = (sab, bytes) => Array.from({ length: SLOTS }, (_, i) => new Uint8Array(sab, CTL + i * slotBytes(bytes), bytes));

// ---------------------------------------------------------------------------
// Main: define columnas y arma un setup por rol.
//
//   const sync = createSync({
//     mode: 'transfer' | 'sab', transport: 'transfer' | 'clone' | 'shared', pool: 3,
//     columns: {
//       x:  { len: N, type: 'f32', writer: 'physics', readers: ['render'] },
//       xy: { len: 2 * N, stride: 2, type: 'u16', writer: ['p0', 'p1'], readers: ['render'] },
//     },
//   });
//   worker.postMessage({ sync: sync.setup('p0') }, sync.transfer('p0'));
// ---------------------------------------------------------------------------
export function createSync({ mode = 'transfer', transport = 'transfer', columns, pool = 2, sabCheck = true, wasm = null }) {
  if ((mode === 'sab' || transport === 'shared') && sabCheck && !globalThis.crossOriginIsolated) {
    throw new Error('Shared memory needs crossOriginIsolated (COOP/COEP headers, or the coi-serviceworker).');
  }
  const epoch = performance.timeOrigin + performance.now();
  const meta = {};
  const roles = new Set();
  for (const name in columns) {
    const c = columns[name];
    const type = c.type || 'f32';
    if (!CTORS[type]) throw new Error(`Unsupported column type in this environment: ${type}`);
    const writers = Array.isArray(c.writer) ? c.writer : [c.writer];
    const stride = c.stride || 1;
    const ents = c.len / stride;
    // Rango de cada escritor, en elementos, alineado a 4 entidades.
    const ranges = {};
    const step = Math.ceil(ents / writers.length / 4) * 4;
    writers.forEach((w, k) => {
      const a = Math.min(ents, k * step);
      const b = k === writers.length - 1 ? ents : Math.min(ents, (k + 1) * step);
      ranges[w] = [a * stride, b * stride];
    });
    meta[name] = { len: c.len, type, bytes: CTORS[type].BYTES_PER_ELEMENT, writers, ranges, readers: c.readers || [] };
    for (const w of writers) roles.add(w);
    for (const r of meta[name].readers) roles.add(r);
  }

  const setups = {};
  const transfers = {};
  for (const r of roles) {
    setups[r] = { mode, transport, role: r, meta, pool, epoch, out: [], in: [], sab: null };
    transfers[r] = [];
  }

  if (mode === 'sab' && wasm) {
    // Arena: todas las columnas (y un scratch por rol) dentro de UNA WebAssembly.Memory
    // compartida, para que un módulo WASM lea y escriba las columnas sin copiar.
    const offsets = {}, scratch = {};
    let top = 64;
    for (const n in meta) { offsets[n] = top; top = align16(top + meta[n].len * meta[n].bytes); }
    for (const r in wasm.scratch || {}) { scratch[r] = [top, top + wasm.scratch[r]]; top = align16(top + wasm.scratch[r]); }
    const pages = Math.ceil(top / 65536) + 1;
    const memory = new WebAssembly.Memory({ initial: pages, maximum: pages, shared: true });
    for (const r of roles) setups[r].arena = { memory, offsets, scratch: scratch[r] || null };
  } else if (mode === 'sab') {
    const sab = {};
    for (const n in meta) sab[n] = new SharedArrayBuffer(align4(meta[n].len * meta[n].bytes));
    for (const r of roles) setups[r].sab = sab;
  } else {
    const pairs = new Map();
    for (const n in meta) {
      for (const w of meta[n].writers) {
        for (const rd of meta[n].readers) {
          const key = w + '>' + rd;
          if (!pairs.has(key)) pairs.set(key, { w, r: rd, cols: [] });
          pairs.get(key).cols.push(n);
        }
      }
    }
    for (const { w, r, cols } of pairs.values()) {
      if (transport === 'shared') {
        const sab = new SharedArrayBuffer(CTL + SLOTS * slotBytes(layout(meta, cols, w).bytes));
        new Int32Array(sab, 0, 1)[0] = 1; // el escritor arranca con el lugar 0 y el lector con el 2
        setups[w].out.push({ sab, cols, writer: w, peer: r });
        setups[r].in.push({ sab, cols, writer: w, peer: w });
        continue;
      }
      const ch = new MessageChannel();
      setups[w].out.push({ port: ch.port1, cols, writer: w, peer: r });
      transfers[w].push(ch.port1);
      setups[r].in.push({ port: ch.port2, cols, writer: w, peer: w });
      transfers[r].push(ch.port2);
    }
  }

  return {
    mode, transport, epoch, meta,
    roles: [...roles],
    setup: (role) => setups[role],
    transfer: (role) => transfers[role],
    join: (role, opts) => joinSync(setups[role], opts),
  };
}

// Layout de un canal: offset en bytes y rango de cada columna (el rango del escritor).
function layout(meta, cols, writer) {
  const offsets = {}, ranges = {};
  let b = HDR;
  for (const n of cols) {
    const [a, e] = meta[n].ranges[writer];
    offsets[n] = b;
    ranges[n] = [a, e];
    b = align4(b + (e - a) * meta[n].bytes);
  }
  return { offsets, ranges, bytes: b };
}

// ---------------------------------------------------------------------------
// Worker (o main).
//
//   const s = joinSync(data.sync, { hold: ['x'] });
//   const [a, b] = s.range('x');    // qué elementos escribo yo
//   for (let i = a; i < b; i++) x[i] += vx[i] * dt;
//   s.commit();
// ---------------------------------------------------------------------------
export function joinSync(setup, opts) {
  return setup.mode === 'sab' ? new SabNode(setup) : new TransferNode(setup, opts);
}

class SabNode {
  constructor({ mode, role, meta, epoch, sab, arena }) {
    setEpoch(epoch);
    this.mode = mode;
    this.role = role;
    this.meta = meta;
    this.cols = {};
    this.memory = arena ? arena.memory : null;
    this.ptrs = {};
    this.heap = arena && arena.scratch ? new Bump(arena.memory.buffer, arena.scratch[0], arena.scratch[1]) : null;
    for (const n in meta) {
      if (meta[n].writers.includes(role) || meta[n].readers.includes(role)) {
        if (arena) {
          this.ptrs[n] = arena.offsets[n];
          this.cols[n] = new CTORS[meta[n].type](arena.memory.buffer, arena.offsets[n], meta[n].len);
        } else {
          this.cols[n] = new CTORS[meta[n].type](sab[n], 0, meta[n].len);
        }
      }
    }
  }
  range(col) { return this.meta[col].ranges[this.role] || [0, this.meta[col].len]; }
  // Memoria privada del rol (en el scratch de la arena si hay WASM; si no, normal).
  alloc(type, len) {
    const C = typeof type === 'string' ? CTORS[type] : type;
    return this.heap ? this.heap.alloc(C, len) : new C(len);
  }
  ptr(col) { return this.ptrs[col] ?? -1; }
  commit() {}
  out() { return null; }
  slot() { return 0; }
  pull() { return 0; }
  release() {}
  chunks() { return null; }
  version() { return -1; }
  report() { return []; }
}

class TransferNode {
  constructor({ mode, transport, role, meta, pool, epoch, out, in: inc }, opts) {
    setEpoch(epoch);
    const clone = transport === 'clone';
    const hold = (opts && opts.hold) || [];
    this.mode = mode;
    this.role = role;
    this.meta = meta;
    this.cols = {};
    this.senders = [];
    this.receivers = [];
    this.colChunks = {}; // columna -> Receivers que la traen (uno por escritor), por rango
    this.colSend = {};   // columna -> Sender
    this.slots = {};     // columna -> base para out(): o[slot + i] con i global
    // opts.memory: WebAssembly.Memory (no compartida, tamaño fijo). Las columnas propias y
    // las recibidas en 'auto' se ubican adentro, para que un módulo WASM las use sin copiar.
    this.memory = (opts && opts.memory) || null;
    this.heap = this.memory ? new Bump(this.memory.buffer, 64, this.memory.buffer.byteLength) : null;
    this.ptrs = {};

    // clone: si el canal no está partido y sus columnas van solo a ese lector, las
    // columnas propias viven dentro del buffer del canal: commit() no empaqueta nada.
    const inlineBuf = new Map();
    if (clone) {
      for (const ch of out) {
        if (!ch.cols.every((n) => meta[n].readers.length === 1 && meta[n].writers.length === 1)) continue;
        const L = layout(meta, ch.cols, role);
        const ab = new ArrayBuffer(L.bytes);
        for (const n of ch.cols) this.cols[n] = new CTORS[meta[n].type](ab, L.offsets[n], meta[n].len);
        inlineBuf.set(ch, new Uint8Array(ab));
      }
    }
    // Resto de las columnas propias: memoria local, largo completo (se indexa con i global).
    for (const n in meta) {
      if (meta[n].writers.includes(role) && this.cols[n] === undefined) {
        this.cols[n] = this.alloc(meta[n].type, meta[n].len);
        if (this.heap) this.ptrs[n] = this.cols[n].byteOffset;
      }
    }

    for (const ch of inc) {
      const L = layout(meta, ch.cols, ch.writer);
      const isHold = ch.cols.some((n) => hold.includes(n));
      let local = null;
      if (!isHold) {
        if (ch.cols.some((n) => meta[n].writers.length > 1)) {
          throw new Error(`Columns with several writers can only be read with hold (${ch.cols})`);
        }
        // 'auto': ArrayBuffer local con el MISMO layout que el que viaja: recibir = 1 memcpy.
        local = this.heap ? this.heap.alloc(Uint8Array, L.bytes) : new Uint8Array(L.bytes);
        for (const n of ch.cols) {
          this.cols[n] = new CTORS[meta[n].type](local.buffer, local.byteOffset + L.offsets[n], meta[n].len);
          if (this.heap) this.ptrs[n] = local.byteOffset + L.offsets[n];
        }
      }
      const rc = ch.sab ? new SharedReceiver(ch, L, local) : new Receiver(ch, L, local, clone);
      this.receivers.push(rc);
      for (const n of ch.cols) (this.colChunks[n] ||= []).push(rc);
    }
    for (const n in this.colChunks) this.colChunks[n].sort((a, b) => a.ranges[n][0] - b.ranges[n][0]);

    for (const ch of out) {
      const sd = ch.sab ? new SharedSender(ch, meta, this.cols) : new Sender(ch, meta, this.cols, pool, clone, inlineBuf.get(ch) || null);
      this.senders.push(sd);
      for (const n of ch.cols) {
        this.colSend[n] = sd;
        this.slots[n] = sd.layout.offsets[n] / meta[n].bytes - meta[n].ranges[role][0];
      }
    }
  }

  range(col) { return this.meta[col].ranges[this.role] || [0, this.meta[col].len]; }
  alloc(type, len) {
    const C = typeof type === 'string' ? CTORS[type] : type;
    return this.heap ? this.heap.alloc(C, len) : new C(len);
  }
  ptr(col) { return this.ptrs[col] ?? -1; }

  commit(col) {
    const s = this.senders;
    for (let i = 0; i < s.length; i++) {
      if (col === undefined || s[i].cols.includes(col)) s[i].commit();
    }
  }

  // Escritura sin copia: vista (del tipo de `col`) sobre el buffer saliente, o null.
  out(col) { return this.colSend[col].acquire(this.meta[col].type); }
  slot(col) { return this.slots[col]; }

  // Lectura sin copia (canales 'hold').
  pull() {
    const r = this.receivers;
    let n = 0;
    for (let i = 0; i < r.length; i++) if (r[i].pull()) n++;
    return n;
  }
  chunks(col) { return this.colChunks[col]; }
  release() {
    const r = this.receivers;
    for (let i = 0; i < r.length; i++) r[i].release();
  }

  version(col) {
    const c = this.colChunks[col];
    return c === undefined ? 0 : c[0].version;
  }

  report() {
    const r = [];
    for (const s of this.senders) r.push(s.take());
    for (const rc of this.receivers) r.push(rc.take());
    return r;
  }
}

class Receiver {
  constructor({ port, cols, peer }, L, localU8, clone) {
    this.port = port;
    this.cols = cols;
    this.peer = peer;
    this.layout = L;
    this.offsets = L.offsets;   // byte donde arranca cada columna en el buffer
    this.ranges = L.ranges;     // rango [a, b) de elementos que trae este canal
    this.bytesPerMsg = L.bytes;
    this.local = localU8;       // null => modo hold
    this.clone = clone;
    this.pending = null;        // hold: último buffer llegado
    this.held = null;           // hold: buffer tomado con pull()
    this.heldNew = false;       // hold: el último pull() trajo uno nuevo
    this.version = 0;
    this.tl = [null];
    this.received = 0;
    this.applied = 0;
    this.dropped = 0;
    this.bytes = 0;
    this.latency = new Metric(); // postMessage del escritor -> llega acá
    this.copy = new Metric();    // auto: memcpy al local
    this.age = new Metric();     // postMessage del escritor -> dato disponible
    port.onmessage = this.onMessage.bind(this); // una vez
  }

  onMessage(e) {
    const t0 = clock();
    const u = new Uint8Array(e.data);
    this.latency.add(t0 - readTime(u));
    this.received++;
    if (this.clone) this.port.postMessage(0); // ack: libera un lugar en vuelo
    if (this.local === null) {
      if (this.pending !== null) { this.dropped++; this.giveBack(this.pending); }
      this.pending = u;
    } else {
      this.local.set(u);                // memcpy nativo de todo el canal
      const t1 = clock();
      this.copy.add(t1 - t0);
      this.age.add(t1 - readTime(u));
      this.applied++;
      this.bytes += this.bytesPerMsg;
      this.version++;
      this.giveBack(u);
    }
  }

  pull() {
    const u = this.pending;
    if (u === null) { this.heldNew = false; return false; }
    if (this.held !== null) this.giveBack(this.held);
    this.held = u;
    this.heldNew = true;
    this.pending = null;
    this.age.add(clock() - readTime(u));
    this.applied++;
    this.bytes += this.bytesPerMsg;
    this.version++;
    return true;
  }

  sentAt() { return this.held === null ? NaN : readTime(this.held); }

  release() {
    if (this.held === null) return;
    this.giveBack(this.held);
    this.held = null;
  }

  giveBack(u) {
    if (this.clone) return;      // clone: el buffer es nuestro, lo junta el GC
    const tl = this.tl;
    tl[0] = u.buffer;
    this.port.postMessage(u.buffer, tl);
    tl[0] = null;
  }

  take() {
    const r = {
      dir: 'in', from: this.peer, cols: this.cols, bytesPerMsg: this.bytesPerMsg,
      read: this.local === null ? 'hold' : 'auto',
      received: this.received, applied: this.applied, dropped: this.dropped, bytes: this.bytes,
      latency: this.latency.take(), copy: this.copy.take(), age: this.age.take(),
    };
    this.received = 0; this.applied = 0; this.dropped = 0; this.bytes = 0;
    return r;
  }
}

class Sender {
  constructor({ port, cols: names, writer, peer }, meta, cols, poolSize, clone, inline) {
    this.port = port;
    this.cols = names;
    this.peer = peer;
    this.clone = clone;
    this.inline = inline !== null;
    this.layout = layout(meta, names, writer);
    this.bytesPerMsg = this.layout.bytes;
    // Alias Uint8 del rango propio de cada columna (para el memcpy del pack).
    this.srcs = names.map((n) => {
      const c = cols[n], [a, b] = meta[n].ranges[writer];
      return new Uint8Array(c.buffer, c.byteOffset + a * meta[n].bytes, (b - a) * meta[n].bytes);
    });
    this.offs = names.map((n) => this.layout.offsets[n]);
    // Tipos distintos del canal: out() da una vista de ese tipo sobre el buffer entero.
    this.types = [...new Set(names.map((n) => meta[n].type))];
    // Pool: por lugar, el Uint8Array del buffer y un array (fijo) con una vista por tipo.
    this.freeU = new Array(poolSize);
    this.freeV = new Array(poolSize);
    this.nFree = poolSize;
    for (let i = 0; i < poolSize; i++) {
      this.freeV[i] = new Array(this.types.length);
      const u = clone && i > 0 ? this.freeU[0] : inline !== null ? inline : new Uint8Array(this.bytesPerMsg);
      this.freeU[i] = u;
      this.fillViews(u.buffer, this.freeV[i]);
    }
    this.sentAt = new Float64Array(16); // clone: tiempos de envío para medir el ack
    this.acked = 0;
    this.takenU = null;          // buffer entregado por acquire() (escritura sin copia)
    this.takenV = null;
    this.tl = [null];
    this.dirty = false;
    this.dirtySince = 0;
    this.seq = 0;
    this.sent = 0;
    this.direct = 0;             // enviados sin copia (vía out())
    this.deferred = 0;
    this.bytes = 0;
    this.pack = new Metric();    // memcpy columnas -> buffer
    this.post = new Metric();    // costo de la llamada postMessage
    this.rtt = new Metric();     // ida y vuelta del buffer (o del ack)
    this.wait = new Metric();    // cuánto estuvo dirty esperando un lugar libre
    port.onmessage = this.onReturn.bind(this); // una vez
  }

  fillViews(buf, arr) {
    for (let t = 0; t < this.types.length; t++) {
      const C = CTORS[this.types[t]];
      arr[t] = new C(buf, 0, (buf.byteLength / C.BYTES_PER_ELEMENT) | 0);
    }
  }

  acquire(type) {
    if (this.inline) return null;  // las columnas ya viven en el buffer: escribí en s.cols
    if (this.takenU === null) {
      if (this.nFree === 0) return null;
      const i = --this.nFree;
      this.takenU = this.freeU[i];
      this.takenV = this.freeV[i];
    }
    const types = this.types;
    for (let t = 0; t < types.length; t++) if (types[t] === type) return this.takenV[t];
    return null;
  }

  commit() {
    if (this.takenU !== null) {   // ya escrito directo en el buffer: solo mandarlo
      const u = this.takenU;
      this.takenU = null;
      this.takenV = null;
      this.direct++;
      this.send(u, clock());
      this.dirty = false;
      return;
    }
    if (this.nFree === 0) {
      if (!this.dirty) { this.dirty = true; this.dirtySince = clock(); }
      this.deferred++;
      return;
    }
    this.flush();
  }

  flush() {
    const t0 = clock();
    const dst = this.freeU[--this.nFree];
    if (!this.inline) {
      const srcs = this.srcs, offs = this.offs;
      for (let j = 0; j < srcs.length; j++) dst.set(srcs[j], offs[j]); // memcpy nativo
    }
    const t1 = clock();
    this.pack.add(t1 - t0);
    if (this.dirty) { this.wait.add(t0 - this.dirtySince); this.dirty = false; }
    this.send(dst, t1);
  }

  send(u, t) {
    writeTime(u, t);
    u[8] = ++this.seq & 255;
    if (this.clone) {
      this.port.postMessage(u.buffer);    // copia nativa (structured clone), sin detach
      this.sentAt[this.seq & 15] = t;     // el buffer queda; nFree cuenta mensajes en vuelo
    } else {
      const tl = this.tl;
      tl[0] = u.buffer;
      this.port.postMessage(u.buffer, tl);
      tl[0] = null;
    }
    this.post.add(clock() - t);
    this.sent++;
    this.bytes += this.bytesPerMsg;
  }

  // Vuelve un buffer (transfer) o un ack (clone): queda un lugar libre.
  // Si hubo commits mientras tanto, mando ya.
  onReturn(e) {
    if (this.clone) {
      this.rtt.add(clock() - this.sentAt[(++this.acked) & 15]);
    } else {
      const buf = e.data;
      const u = new Uint8Array(buf);
      this.rtt.add(clock() - readTime(u));
      this.freeU[this.nFree] = u;
      this.fillViews(buf, this.freeV[this.nFree]); // reusa el array del lugar
    }
    this.nFree++;
    if (this.dirty) this.flush();
  }

  take() {
    const r = {
      dir: 'out', to: this.peer, cols: this.cols, bytesPerMsg: this.bytesPerMsg,
      sent: this.sent, direct: this.direct, deferred: this.deferred, bytes: this.bytes,
      pack: this.pack.take(), post: this.post.take(), rtt: this.rtt.take(), wait: this.wait.take(),
    };
    this.sent = 0; this.direct = 0; this.deferred = 0; this.bytes = 0;
    return r;
  }
}

// ---------------------------------------------------------------------------
// transport 'shared': la misma forma que Receiver y Sender, sin mensajes.
// ---------------------------------------------------------------------------
class SharedReceiver {
  constructor({ sab, cols, peer }, L, localU8) {
    this.cols = cols;
    this.peer = peer;
    this.layout = L;
    this.offsets = L.offsets;
    this.ranges = L.ranges;
    this.bytesPerMsg = L.bytes;
    this.ctl = new Int32Array(sab, 0, 1);
    this.slots = slotsOf(sab, L.bytes);
    this.front = 2;             // el lugar que es del lector
    this.local = localU8;       // null => modo hold
    this.held = null;           // hold: el lugar propio. Vale hasta el próximo pull()
    this.heldNew = false;       // hold: hay uno nuevo desde el último release()
    this.version = 0;
    this.seq = -1;
    this.applied = 0;
    this.dropped = 0;
    this.bytes = 0;
    this.latency = new Metric(); // commit() del escritor -> pull()
    this.copy = new Metric();
  }

  pull() {
    if (!(Atomics.load(this.ctl, 0) & FRESH)) return false;
    this.front = Atomics.exchange(this.ctl, 0, this.front) & 3;
    const u = this.slots[this.front], t0 = clock(), seq = u[8];
    this.latency.add(t0 - readTime(u));
    if (this.seq >= 0) this.dropped += (seq - this.seq - 1) & 255; // los que se pisaron sin leer
    this.seq = seq;
    if (this.local === null) { this.held = u; this.heldNew = true; }
    else { this.local.set(u); this.copy.add(clock() - t0); }
    this.applied++;
    this.bytes += this.bytesPerMsg;
    this.version++;
    return true;
  }

  sentAt() { return this.held === null ? NaN : readTime(this.held); }
  release() { this.heldNew = false; }

  take() {
    const latency = this.latency.take();
    const r = {
      dir: 'in', from: this.peer, cols: this.cols, bytesPerMsg: this.bytesPerMsg,
      read: this.local === null ? 'hold' : 'auto',
      received: this.applied, applied: this.applied, dropped: this.dropped, bytes: this.bytes,
      latency, copy: this.copy.take(), age: latency,
    };
    this.applied = 0; this.dropped = 0; this.bytes = 0;
    return r;
  }
}

class SharedSender {
  constructor({ sab, cols: names, writer, peer }, meta, cols) {
    this.cols = names;
    this.peer = peer;
    this.layout = layout(meta, names, writer);
    this.bytesPerMsg = this.layout.bytes;
    this.ctl = new Int32Array(sab, 0, 1);
    this.slots = slotsOf(sab, this.bytesPerMsg);
    this.back = 0;              // el lugar que es del escritor
    this.srcs = names.map((n) => {
      const c = cols[n], [a, b] = meta[n].ranges[writer];
      return new Uint8Array(c.buffer, c.byteOffset + a * meta[n].bytes, (b - a) * meta[n].bytes);
    });
    this.offs = names.map((n) => this.layout.offsets[n]);
    this.types = [...new Set(names.map((n) => meta[n].type))];
    this.views = this.slots.map((u) => this.types.map((t) => new CTORS[t](sab, u.byteOffset, (u.byteLength / CTORS[t].BYTES_PER_ELEMENT) | 0)));
    this.taken = false;         // se escribió directo en el lugar, vía out()
    this.seq = 0;
    this.sent = 0;
    this.direct = 0;
    this.bytes = 0;
    this.pack = new Metric();
  }

  acquire(type) { this.taken = true; return this.views[this.back][this.types.indexOf(type)] || null; }

  commit() {
    const u = this.slots[this.back], t0 = clock();
    if (this.taken) { this.taken = false; this.direct++; }
    else for (let j = 0; j < this.srcs.length; j++) u.set(this.srcs[j], this.offs[j]);
    const t1 = clock();
    this.pack.add(t1 - t0);
    writeTime(u, t1);
    u[8] = ++this.seq & 255;
    this.back = Atomics.exchange(this.ctl, 0, this.back | FRESH) & 3;
    this.sent++;
    this.bytes += this.bytesPerMsg;
  }

  take() {
    const r = {
      dir: 'out', to: this.peer, cols: this.cols, bytesPerMsg: this.bytesPerMsg,
      sent: this.sent, direct: this.direct, deferred: 0, bytes: this.bytes,
      pack: this.pack.take(), post: null, rtt: null, wait: null,
    };
    this.sent = 0; this.direct = 0; this.bytes = 0;
    return r;
  }
}

// Bump allocator sobre un buffer (memoria de WASM). Solo en el setup.
class Bump {
  constructor(buf, start, end) { this.buf = buf; this.top = align16(start); this.end = end; }
  alloc(C, len) {
    const at = this.top;
    this.top = align16(at + len * C.BYTES_PER_ELEMENT);
    if (this.top > this.end) throw new Error('Not enough WASM memory');
    return new C(this.buf, at, len);
  }
}
