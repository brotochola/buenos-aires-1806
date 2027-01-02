// Nada se dibuja hasta que la placa lo tiene listo.
// El navegador arma cada programa de la placa por su cuenta, en otros hilos, y tarda hasta medio segundo. Si se lo usa antes, el hilo de dibujo se queda esperando: la carga eran 27 segundos de pantalla quieta.
// Aca se mira cada dibujo antes de hacerlo. Si su programa todavia no esta, ese cuadro se saltea y se lo pide por detras; aparece unos cuadros despues, con sus fotos ya subidas.
//   EST = ponerEstreno(R, esc, cam, lienzo, { fotos, luego })   lienzo: donde se dibuja la escena (el programa depende de eso). luego(sombra): se termino de preparar algo que ya habia hecho falta
//   await EST.prepara([[malla, material], ...], prisa)   deja todo eso listo. Primero va siempre lo que se esta viendo, y despues lo de mas prisa
//   EST.corre()                                      en cada cuadro que se dibuja
//   EST.falta()                                      cuantos dibujos se saltearon desde la ultima vez que se pregunto
import * as THREE from '../lib/three.js';

const A_LA_VEZ = [32, 12], MS = [16, 4], VISTO = 9; // cuantos programas arma el navegador a la vez y cuantos ms seguidos trabaja el hilo (con la pantalla de carga puesta, y jugando), y la prisa de lo que se esta viendo
const respira = () => new Promise(r => setTimeout(r, 4)), variante = o => (o.isSkinnedMesh ? 1 : 0) | (o.isInstancedMesh ? 2 : 0) | (o.instanceColor ? 4 : 0); // el mismo material en una malla repetida, con huesos o con color por copia es otro programa

export function ponerEstreno(R, esc, cam, lienzo, { fotos = true, luego = () => { } } = {}) { // fotos: subir tambien las de lo que todavia no se ve
  const LISTO = new WeakMap(), PED = new Map(), van = [], directo = R.renderBufferDirect; let mudo = false, anda = false, salteados = 0, cupo = 0, corre = 0, hechos = 0, subio = false;
  function pide(o, m, urge) {
    const v = variante(o), k = m.id * 8 + v; let q = PED.get(k); if (q) { q.urge = Math.max(q.urge, urge); return q.fin; }
    q = { m, k, v, urge, o, P: null, F: null }; q.fin = new Promise(r => { q.hecho = r; }); PED.set(k, q); if (!anda) trabaja(); return q.fin;
  }
  const esta = (o, m) => (LISTO.get(m) >> variante(o) & 1) === 1;
  R.renderBufferDirect = function (c, e, g, m, o, gr) { // e: la escena, o null cuando se dibujan sombras. Lo demas (el paso final, el rio) no pasa por aca
    if ((e === esc || e === null) && !esta(o, m)) { if (mudo) return; salteados++; pide(o, m, VISTO); return; } directo.call(R, c, e, g, m, o, gr);
  };
  // A la malla se le pone el material un momento y se le devuelve el suyo. Con un objeto que hereda de ella (Object.create) V8 le hace una forma aparte a cada malla, y todo lo que las recorre anda un 20 % mas lento.
  // Le pide al navegador los programas de los que siguen en la fila. Traducir cada uno le lleva a la placa unos 30 ms en los que no dibuja: con el juego andando van de a dos por cuadro, y si los cuadros se atrasan, los pedidos tambien
  function arma() {
    const t = performance.now(), F = [...PED.values()].filter(q => !q.P).sort((a, b) => b.urge - a.urge); if (!F.length) return; const rt = R.getRenderTarget(); R.setRenderTarget(lienzo);
    R.compile({ traverse(f) { for (const q of F) { if (van.length >= A_LA_VEZ[corre] || performance.now() - t > MS[corre] || corre && cupo <= 0) return; if (!q.o.geometry) { PED.delete(q.k); q.hecho(); continue; } /* la juntaron con otras mientras esperaba (juntar.js): la nueva lo pide de vuelta */ cupo--; const o = q.o, suyo = o.material; try { o.material = q.m; f(o); q.P = [...R.properties.get(q.m).programs.values()]; } catch (e) { console.error('estreno', e); q.P = []; } o.material = suyo; van.push(q); } }, traverseVisible() { } }, cam, esc); R.setRenderTarget(rt);
  }
  const foto = (q, t) => { if (t?.isTexture && t.version && !t.isRenderTargetTexture && R.properties.get(t).__version !== t.version && !q.F.includes(t)) q.F.push(t); };
  // devuelve si q quedo listo. three.js le pregunta a la placa por las variables del programa recien al usarlo, y esa pregunta espera a que la placa termine lo que tenia: se hace aca, de a una. Las fotos, igual
  function termina(q) {
    for (const p of q.P) if (!p.isReady()) return false; if (!q.F) { for (const p of q.P) { p.getUniforms(); p.getAttributes(); } q.F = []; if (fotos || q.urge === VISTO) { for (const k in q.m) foto(q, q.m[k]); const u = R.properties.get(q.m).uniforms; for (const k in u) foto(q, u[k]?.value); } }
    while (q.F.length) { if (corre && subio && q.urge < VISTO) return false; /* jugando sube una por cuadro: cada foto grande son 5 ms. Lo que ya se esta viendo no espera */ const f = q.F.pop(); if (R.properties.get(f).__version === f.version) continue; subio = true; R.initTexture(f); return !q.F.length; } return true;
  }
  async function trabaja() {
    anda = true; await respira(); while (PED.size) {
      if (van.length < A_LA_VEZ[corre]) arma();
      const t = performance.now(); for (let i = 0; i < van.length && performance.now() - t < MS[corre]; i++) { const q = van[i]; let ya = true; try { ya = termina(q); } catch (e) { console.error('estreno', e); } if (!ya) continue; van.splice(i--, 1); PED.delete(q.k); LISTO.set(q.m, LISTO.get(q.m) | 1 << q.v); hechos++; q.hecho(); if (q.urge === VISTO) luego(!!q.m.isMeshDepthMaterial); }
      await respira();
    } anda = false;
  }
  // las fotos de L que llegaron despues de preparar su material: si no, suben la primera vez que se las ve
  async function sube(L) {
    if (!fotos) return; const q = { F: [] }; for (const m of new Set(L.map(([, m]) => m))) { for (const k in m) foto(q, m[k]); const u = R.properties.get(m).uniforms; for (const k in u) foto(q, u[k]?.value); }
    for (const f of q.F) { R.initTexture(f); await respira(); }
  }
  return { esta, sube, sinPedir(f) { mudo = true; try { f(); } finally { mudo = false; } }, // dibuja con f, y lo que no esta listo se saltea sin pedirlo
     cuenta: () => [hechos, hechos + PED.size], corre() { corre = 1; cupo = 2; subio = false; }, falta() { const n = salteados; salteados = 0; return n; }, cuantos: () => PED.size, prepara: (L, prisa = 0) => Promise.all(L.map(([o, m]) => esta(o, m) ? 0 : pide(o, m, prisa))) };
}
