// Lo que hace el que juega ademas de caminar: treparse a lo que tiene adelante, y caer de lo alto segun desde donde.
// Aca estan las decisiones y por donde va el cuerpo; lo usan la fisica del juego (fisica.js) y el prototipo (prototipos/trepar.html). Las posturas son de mundo/vida/proezas.bin, y por donde va la raiz en cada una, de proezas.json: lo hace blender/gente/paso/proezas.py.
// El borde se busca una sola vez, al apretar la barra. En cada paso no se crea nada.
export const QUE = { NADA: 0, CAE: 1, ATERRIZA: 2, RUEDA: 3, LEVANTA: 4, SUBE: 5, TREPA: 6, CUELGA: 7, MUNECO: 8, REPONE: 9, REPONEARRIBA: 10, CUELGABAJO: 11 }, NOMBRES = ['', 'Cae', 'Aterriza', 'Rueda', 'Levanta', 'Sube', 'Trepa', 'Cuelga', 'Muneco', 'Repone', 'Reponearriba', 'Cuelgabajo']; // MUNECO no tiene animacion: el cuerpo lo mueve muneco.js
// golpe: a cuantos metros por segundo se llega al piso. Un salto comun cae a 3,7. Con 11 de gravedad, 5 es un metro largo; 7,4 son 2,5 metros; 11,5 son 6
export const GOLPE = { BLANDO: 5, RUEDA: 6, FEO: 7.4, PEOR: 11.5 };
// de cada trepada: para que alto se hizo la captura (hecha), hasta que alto sirve (hasta), en que segundo llegan las manos o los pies al borde (toca), desde cuando se la puede cortar caminando (suelta) y a que velocidad va (ritmo)
export const TREPA = [
  { que: QUE.SUBE, hecha: .7, hasta: 1, toca: .27, suelta: .46, ritmo: 1.1 },
  { que: QUE.TREPA, hecha: 1.25, hasta: 1.65, toca: .36, suelta: 1.34, ritmo: 1.2 },
  { que: QUE.CUELGABAJO, hecha: 1.68, hasta: 2.03, toca: .34, suelta: 2.26, ritmo: 1.15 }, // las piernas encogidas
  { que: QUE.CUELGA, hecha: 2.2, hasta: 2.6, toca: .34, suelta: 2.26, ritmo: 1.15 },
];
export const ALTO_MIN = .42, ALTO_MAX = TREPA[TREPA.length - 1].hasta;
const suave = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);

// mide(x, y, z, dx, dy, dz, largo): a cuantos metros pega contra algo a lo que se pueda subir; deja hacia donde mira esa cara en `cara` (x, y, z). Si no pega, -1
// libre(x, y, z, dx, dy, dz, largo): si en esa direccion no hay nada. cabe(x, y, z): si una persona parada ahi no toca nada
export function creaProezas(tabla, { mide, cara, libre, cabe }) {
  const fps = tabla.fps, CLIP = NOMBRES.map(n => { const c = tabla.hace[n]; return c ? { dura: (c.n - 1) / fps, raiz: c.raiz ? Float32Array.from(c.raiz) : null, ojo: c.ojo ? Float32Array.from(c.ojo) : null } : null; });
  const P = { que: 0, t: 0, n: 0, x: 0, y: 0, z: 0, rumbo: 0, trepando: false, freno: 1, avanza: -1, ojo: 0, suelta: false, llego: false, alto: 0, corre: null, termina, paso, trepa, golpea, hay, choca, repone }; // que: cual se hace (QUE), t: por que segundo va, n: cambia con cada una. freno: por cuanto se multiplica lo que se camina. avanza: a cuanto lo lleva rodar, o -1. suelta: ya se puede cortar
  let a = null, ex = 0, ey = 0, ez = 0, dx = 0, dz = 0, oz = 0, fz = 0; // el borde, hacia donde esta lo de arriba, cuanto mas lejos se empezo y cuanto antes se termina
  const B = new Float64Array(6); // lo que encontro hay(): alto, distancia, direccion (x, z), fino y desde donde
  const en = (L, t, k, pasos) => { const f = Math.min(Math.max(t * fps, 0), L.length / pasos - 1.001), i = f | 0, u = f - i; return L[i * pasos + k] * (1 - u) + L[(i + 1) * pasos + k] * u; };
  function empieza(que) { P.que = que; P.t = 0; P.n = P.n % 1000 + 1; P.avanza = -1; P.freno = 1; P.suelta = P.llego = false; P.ojo = 0; }
  function termina() { if (!P.que) return; P.que = 0; P.trepando = P.llego = false; P.freno = 1; P.avanza = -1; P.suelta = false; P.ojo = 0; }

  // ¿hay un borde adelante? x, y, z: los pies. ux, uz: hacia donde se quiere ir. lejos: hasta donde se mira
  function hay(x, y, z, ux, uz, lejos, minimo = ALTO_MIN) {
    for (let lado = 0; lado < 3; lado++) { const l = lado === 1 ? .16 : lado === 2 ? -.16 : 0, px = x + uz * l, pz = z - ux * l; // si justo en el medio hay un hueco entre dos palos, prueba al costado
      for (let h = .3; h < ALTO_MAX; h += .32) {
        if (mide(px, y + h, pz, ux, 0, uz, lejos) < 0) continue; const nx = cara.x, nz = cara.z, m = Math.sqrt(nx * nx + nz * nz); if (m < .75) continue; const wx = -nx / m, wz = -nz / m; if (wx * ux + wz * uz < .5) continue; // una rampa, o muy de costado
        const d = mide(px, y + h, pz, wx, 0, wz, lejos); if (d < 0) continue; // derecho contra la pared
        const qx = px + wx * (d + .1), qz = pz + wz * (d + .1), baja = mide(qx, y + ALTO_MAX + .25, qz, 0, -1, 0, ALTO_MAX + .25 - minimo); if (baja < 0 || cara.y < .8) continue;
        const alto = ALTO_MAX + .25 - baja; if (alto > ALTO_MAX || alto < h - .02 || alto < minimo) continue;
        if (!libre(px, y + 1, pz, 0, 1, 0, alto + .35) || !libre(px, y + alto + .2, pz, wx, 0, wz, d + .45)) continue; // un alero, o la pared sigue
        const q = mide(px + wx * (d + .3), y + alto + .2, pz + wz * (d + .3), 0, -1, 0, .45), fino = q < 0 ? 1 : 0, f = fino ? .1 : .27; if (!cabe(px + wx * (d + f), y + alto + .04, pz + wz * (d + f))) continue;
        /* el filo de arriba puede sobresalir de la pared (una tapa, una cornisa): las manos van ahi */ const filo = mide(px, y + alto - .05, pz, wx, 0, wz, lejos), lejosFilo = filo > 0 && filo < d ? filo : d;
        B[0] = alto; B[1] = lejosFilo; B[2] = wx; B[3] = wz; B[4] = fino; B[5] = l; return B; } }
    return null;
  }
  // si hay algo a que treparse, empieza. v: a cuanto viene
  function trepa(x, y, z, ux, uz, v, enAire) {
    const b = enAire ? hay(x, y, z, ux, uz, .3 + Math.min(6, v) * .06, .25) : hay(x, y, z, ux, uz, .95 + Math.min(6, v) * .05); /* en el aire solo se agarra de lo que ya no alcanza a pasar por encima */ if (!b) return false; a = TREPA[0]; for (let i = 0; i < TREPA.length - 1 && b[0] > a.hasta; i++) a = TREPA[i + 1];
    const px = x + uz * b[5], pz = z - ux * b[5]; empieza(a.que); P.trepando = true; P.alto = b[0]; dx = b[2]; dz = b[3]; ex = px + dx * b[1]; ez = pz + dz * b[1]; ey = y + b[0]; const R = CLIP[a.que].raiz; oz = -b[1] - R[1]; fz = b[4] ? -.15 : 0; P.rumbo = Math.atan2(dx, dz); P.x = x; P.y = y; P.z = z; lx = x - (ex - dx * b[1]); lz = z - (ez - dz * b[1]); return true;
  }
  let lx = 0, lz = 0;
  // llego al piso. corre: si viene corriendo. Devuelve si el golpe se siente
  function golpea(g, corre, rumbo) {
    if (g < GOLPE.BLANDO) { if (P.que === QUE.CAE) termina(); return false; } P.rumbo = rumbo; empieza(corre && g >= GOLPE.RUEDA && g < GOLPE.PEOR ? QUE.RUEDA : g >= GOLPE.FEO ? QUE.LEVANTA : QUE.ATERRIZA); P.freno = 0; return true;
  }
  // se dio de frente contra algo, corriendo: desde aca lo lleva el muñeco
  function choca(rumbo) { P.rumbo = rumbo; empieza(QUE.MUNECO); P.freno = 0; }
  // el muñeco ya esta en el piso. m: el muñeco; y: el piso. Deja en x, y, z donde queda parado el cuerpo, para que la cadera de la animacion caiga donde esta la del muñeco
  function repone(m, y) {
    const que = m.boca > 0 ? QUE.REPONEARRIBA : QUE.REPONE, A = tabla.acostado[NOMBRES[que]]; P.rumbo = m.rumbo - A[3]; const s = Math.sin(P.rumbo), c = Math.cos(P.rumbo), hx = m.x - (A[0] * c + A[2] * s), hz = m.z - (A[2] * c - A[0] * s), d = Math.hypot(m.x - hx, m.z - hz) || 1, ux = (m.x - hx) / d, uz = (m.z - hz) / d;
    P.x = m.x; P.z = m.z; for (let k = 0; k < 10; k++) if (cabe(hx + ux * k * .12, y + .04, hz + uz * k * .12)) { P.x = hx + ux * k * .12; P.z = hz + uz * k * .12; break; } /* si justo ahi esta el arbol, mas aca */ P.y = y; empieza(que); P.freno = 0;
  }
  // un paso de dt segundos. vy: a cuanto sube o baja; vuela: segundos en el aire
  function paso(dt, enPiso, vy, vuela, quiere) {
    if (!P.que) { if (!enPiso && vuela > .14 && vy < -4.1) empieza(QUE.CAE); return; }
    if (P.que === QUE.CAE) { P.t += dt; if (enPiso) termina(); return; }
    if (P.que === QUE.MUNECO) { P.t += dt; return; }
    const c = CLIP[P.que], t0 = P.t; P.t += dt * (P.trepando ? a.ritmo : P.que === QUE.LEVANTA ? 1.1 : P.que === QUE.REPONEARRIBA ? 1.35 : P.que === QUE.REPONE ? 1.2 : 1); if (c.ojo) P.ojo = en(c.ojo, P.t, 0, 1);
    if (P.trepando) { const R = c.raiz, s = suave(P.t / a.toca), y = en(R, P.t, 0, 2), z = en(R, P.t, 1, 2) + oz * (1 - s) + fz * suave((P.t - a.toca) / (a.suelta - a.toca)); P.x = ex + dx * z + lx * (1 - s); P.z = ez + dz * z + lz * (1 - s); P.y = ey + y + (a.hecha - P.alto) * (1 - s); P.suelta = P.t >= a.suelta; if (P.t >= c.dura || P.suelta && quiere) { const q = Math.max(z, .1); P.x = ex + dx * q; P.z = ez + dz * q; P.y = ey; P.llego = true; } return; } // el que llama lo ve, lo planta arriba y termina
    if (P.que === QUE.RUEDA) { P.avanza = (en(c.raiz, P.t, 1, 2) - en(c.raiz, t0, 1, 2)) / dt * 1.25; P.suelta = P.t > 1; }
    else if (P.que === QUE.ATERRIZA) { P.freno = suave((P.t - .22) / .35); P.suelta = P.t > .34; } else { P.freno = 0; P.suelta = P.t > c.dura - .35; }
    if (P.t >= c.dura || P.suelta && quiere) termina();
  }
  return P;
}
