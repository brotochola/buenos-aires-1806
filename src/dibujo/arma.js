// El arma en la mano, su humo y los blancos. Lo que pasa lo decide la fisica (src/punteria.js): de ahi llegan el estado, en la columna `arma`, y cada hecho, una sola vez, por mensaje. Aca solo se muestra.
// Con el arma guardada el grupo esta apagado: no se recorre, no se calcula y no se dibuja.
// El arma va en la escena de siempre y no en una aparte, asi la alumbra la luz del lugar donde se esta. Para que no atraviese las paredes se dibuja en la franja mas cercana de la profundidad (depthRange), y ademas
// se recoge cuando hay algo adelante. No hace sombra: seria la sombra de un arma sola, sin nadie que la tenga.
import * as THREE from '../lib/three.js';
import { GLTFLoader } from '../lib/three.js';
import { SITIO } from '../rutas.js';
import { ARMAS } from '../../mundo/armas/lista.js';
import { E } from '../../mundo/armas/manejo.js';
import { suave, clamp } from '../datos.js';
import { forma } from './formas.js';
import { ponerHumo } from './humo.js';
import { ponerBlancos } from './blancos.js';
import { ponerBoleadoras } from './boleadora.js';

const NODOS = ['boca', 'llave', 'rastrillo', 'cazoleta', 'gatillo', 'baqueta', 'mano_d', 'mano_i', 'punta'], CAIDA = -.95, ABIERTO = -1.05; // cuanto giran la llave y el rastrillo, en radianes: negativo es hacia adelante
const COLOR = { madera: [.27, .135, .062], hierro: [.30, .29, .28], bronce: [.50, .33, .13], cuero: [.30, .18, .09], tela: [.55, .50, .40], cabo: [.35, .26, .15] };
// Los gestos: [en que momento, [derecha, arriba, atras], [giro x, y, z]], sumados a la postura de siempre. El momento va de 0 a 1 hasta que pega, y de 1 a 2 hasta que termina
const GESTO = {
  tajo: [[0, [0, 0, 0], [0, 0, 0]], [.6, [.10, .17, .08], [.55, -.45, -.5]], [1.05, [-.17, 0, -.20], [-.35, .55, .8]], [1.35, [-.26, -.16, -.10], [-.75, .8, 1.05]], [2, [0, 0, 0], [0, 0, 0]]],
  punta: [[0, [0, 0, 0], [0, 0, 0]], [.6, [.02, .01, .17], [-.12, .02, 0]], [1, [-.12, .07, -.40], [-.30, -.08, .1]], [1.25, [-.11, .06, -.36], [-.30, -.08, .1]], [2, [0, 0, 0], [0, 0, 0]]],
  culata: [[0, [0, 0, 0], [0, 0, 0]], [.55, [.05, .03, .12], [.55, .25, .1]], [1, [-.13, .16, -.34], [1.35, .55, .85]], [1.2, [-.12, .14, -.30], [1.3, .55, .8]], [2, [0, 0, 0], [0, 0, 0]]],
  bola: [[0, [0, 0, 0], [0, 0, 0]], [.6, [.03, .10, .05], [0, 0, 0]], [1, [-.07, .08, -.12], [0, 0, 0]], [2, [0, 0, 0], [0, 0, 0]]],
  arroja: [[0, [0, 0, 0], [0, 0, 0]], [.65, [.03, .17, .16], [1.25, 0, -.1]], [1, [-.08, .08, -.34], [-.55, 0, 0]], [1.3, [-.10, -.10, -.28], [-.9, 0, 0]], [2, [0, 0, 0], [0, 0, 0]]] };
const PO = { p: [0, 0, 0], r: [0, 0, 0] }; function curva(L, t) { let i = 1; while (i < L.length - 1 && L[i][0] < t) i++; const a = L[i - 1], b = L[i], k = suave(a[0], b[0], t); for (let e = 0; e < 3; e++) { PO.p[e] = a[1][e] + (b[1][e] - a[1][e]) * k; PO.r[e] = a[2][e] + (b[2][e] - a[2][e]) * k; } return PO; }

// la veta de la madera: rayas finas a lo largo, mas juntas en unos lados que en otros
function veta() {
  const w = 128, h = 256, D = new Uint8Array(w * h * 4), az = (i, s) => { const q = Math.sin(i * 127.1 + s * 311.7) * 43758.5; return q - Math.floor(q); }, on = (x, s, n) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return az(((i % n) + n) % n, s) * (1 - k) + az((((i + 1) % n) + n) % n, s) * k; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = j / h + .018 * Math.sin(i / w * 6.283 + on(j / 32, 5, 8) * 9), g = .5 * on(v * 16, 1, 16) + .3 * on(v * 53, 2, 53) + .2 * on(v * 128, 3, 128), p = az(j * 7 + (i >> 3), 9) > .965 ? .72 : 1, k = (.52 + .48 * g) * p, o = (j * w + i) * 4; D[o] = 255 * k; D[o + 1] = 250 * k * (.9 + .1 * g); D[o + 2] = 240 * k * (.84 + .16 * g); D[o + 3] = 255; }
  const t = new THREE.DataTexture(D, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.4, 8); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export async function ponerArmas({ esc, cam, gl, materia, materiaCosa, niebla, sol }) {
  const H = ponerHumo(esc), BL = ponerBlancos(esc, materia), G = new THREE.Group(), caja = new THREE.Group(); G.name = 'arma'; G.visible = false; G.rotation.order = 'YXZ'; G.add(caja); esc.add(G); const mats = {}, DE_ABAJO = new Map();
  const mat = n => mats[n] ??= n === 'madera' ? materia('culata', new THREE.Color(...COLOR.madera), '#b8452a', { suelto: 1, alto: 1, roughness: .48, map: veta() }) : materia(n, new THREE.Color(...(COLOR[n] || [.3, .3, .3])), '#b8452a', { suelto: 1, alto: 1 }); // los mismos materiales de la ciudad, medidos desde el objeto porque se mueve. La madera lleva una veta propia: la de la ciudad es de tablas, con sus juntas
  // ---------- los modelos: un .glb con sus nodos, o la forma simple. Si al modelo le falta un nodo, esa pieza no se mueve y nada mas; `boca` y `punta` salen entonces de su tamaño ----------
  const cerca = o => { o.onBeforeRender = () => gl.depthRange(0, .04); o.onAfterRender = () => gl.depthRange(0, 1); };
  const BOL = ponerBoleadoras(materia), BM = BOL.juego(cerca), BV = BOL.juego(null); BV.o.visible = false; BV.o.userData.mueve = 1.3; esc.add(BV.o);
  async function trae(a) {
    let o = a.tipo === 'bolea' ? BM.o : null; if (a.modelo) try { o = (await new GLTFLoader().parseAsync(await (await fetch(SITIO + a.modelo)).arrayBuffer(), '')).scene; o.traverse(m => { if (m.isMesh) m.material = m.material.map ? materiaCosa(m.material, { mugre: 0 }) : mat(m.material.name.split('.')[0]); }); } catch (e) { console.error('arma', a.id, e); o = null; } // si el modelo no baja, queda la forma simple
    o ??= forma(a.forma, mat); o.updateMatrixWorld(true); const N = {}; for (const n of NODOS) { const q = o.getObjectByName(n); if (!q) continue; N[n] = q; q.userData.p0 = q.position.clone(); q.userData.q0 = q.quaternion.clone(); } const b = new THREE.Box3().setFromObject(o);
    const pos = n => N[n] ? N[n].getWorldPosition(new THREE.Vector3()) : null, medio = new THREE.Vector3((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.min.z), boca = pos('boca') || pos('punta') || medio;
    o.traverse(m => { if (!m.isMesh) return; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; cerca(m); }); o.visible = false; caja.add(o); return { a, o, N, boca, cazo: pos('cazoleta') || boca.clone().setZ(boca.z * .15), punta: pos('punta') || boca };
  }
  const L = await Promise.all(ARMAS.map(trae));
  // ---------- lo que se ve en la mano mientras se carga. Tambien provisorio: no hay manos todavia ----------
  const util = (g, m) => { const o = new THREE.Mesh(g, mat(m)); o.visible = false; o.frustumCulled = false; cerca(o); caja.add(o); return o; }, cart = util(new THREE.CylinderGeometry(.0085, .0085, .062, 12), 'tela'), bala = util(new THREE.SphereGeometry(.0085, 14, 10), 'hierro'), polvorin = util(new THREE.ConeGeometry(.016, .095, 14), 'cuero');
  // ---------- la arrojada, suelta en el mundo ----------
  const tirada = L.find(q => q.a.tipo === 'arroja'), T = new THREE.Group(); T.visible = false; T.userData.mueve = .6; T.rotation.order = 'YXZ'; if (tirada) { const o = tirada.o.clone(); o.visible = true; o.traverse(m => { if (m.isMesh) { m.onBeforeRender = m.onAfterRender = () => { }; m.castShadow = true; m.frustumCulled = true; } }); T.add(o); } esc.add(T);

  // ---------- bajo tierra es otra escena, que se alumbra solo con el candil (mundo/tuneles): las mismas piezas, con un material que entiende esa luz ----------
  let tun = null, abajo = false;
  const deAbajo = m => { let q = DE_ABAJO.get(m); if (!q) DE_ABAJO.set(m, q = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, defines: m.map ? { FOTO: '' } : {}, uniforms: { c: { value: m.color }, mt: { value: m.metalness }, rg: { value: m.roughness }, tM: { value: m.map }, uVela: tun.U.uVela, uFuego: tun.U.uFuego },
    vertexShader: 'varying vec3 w,n,l;varying vec2 u;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;l=position;n=mat3(modelMatrix)*normal;u=uv;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w,n,l;varying vec2 u;uniform vec3 c,uVela,uFuego;uniform float mt,rg;uniform sampler2D tM;float h(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}
    void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.),V=normalize(cameraPosition-w),d=uVela+vec3(0.,.22,0.)-w;float r=dot(d,d);d/=sqrt(r);vec3 b=c*(.8+.4*h(l*vec3(420.,420.,38.)));
    #ifdef FOTO
    b*=texture2D(tM,u).rgb;
    #endif
    float s=pow(max(dot(N,normalize(d+V)),0.),mix(90.,8.,rg))*mix(.05,.9,mt);gl_FragColor=vec4(uFuego*(b*(max(dot(N,d),0.)*.8+.16)+mix(vec3(1.),c*2.,mt)*s*.5)*.17/(r*1.6+.42),1.);}` })); return q; };
  const visten = () => { const Q = []; for (const r of [G, T, BV.o]) r.traverse(o => { if (o.isMesh) Q.push(o); }); return Q; };
  function preparaAbajo(t) { if (tun) return; tun = t; const Z = new THREE.Group(); Z.visible = false; for (const o of visten()) { o.userData.arriba = o.material; o.userData.abajo = deAbajo(o.material); } for (const m of DE_ABAJO.values()) Z.add(new THREE.Mesh(bala.geometry, m)); t.esc.add(Z); Z.add(H.o.clone(), H.I.clone()); } // se agregan antes de compilar la escena de abajo
  function muda(si) { abajo = si; const e = si ? tun.esc : esc; for (const o of visten()) o.material = si ? o.userData.abajo : o.userData.arriba; e.add(G, T, BV.o); H.a(e); H.borra(); H.o.visible = false; }

  // ---------- cada cuadro ----------
  const S = { i: 0, paso: 0, yaw: 0, pit: 0, sx: 0, sy: 0, pat: 0, vis: 0, corre: 0, resp: 0, luzT: 0, boca: new THREE.Vector3() }, v = new THREE.Vector3(), w = new THREE.Vector3(), e1 = new THREE.Euler(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), B = [0, 0, 0]; let actual = null, apago = null, gesto = 'tajo', antes = .2;
  const cero = (o, N) => { for (const k in N) { N[k].position.copy(N[k].userData.p0); N[k].quaternion.copy(N[k].userData.q0); } }, gira = (n, x) => { if (n) n.quaternion.copy(n.userData.q0).multiply(q1.setFromEuler(e1.set(x, 0, 0))); };
  // lleva el arma a la postura en que `punto` (un lugar del arma) queda en B, girada r: asi la boca del cañon o la cazoleta quedan siempre a la vista, mida lo que mida
  function lleva(P, R, punto, bx, by, bz, rx, ry, rz, k) { if (k <= 0) return; q1.setFromEuler(e1.set(rx, ry, rz, 'XYZ')); v.copy(punto).applyQuaternion(q1); P.x += (bx - v.x - P.x) * k; P.y += (by - v.y - P.y) * k; P.z += (bz - v.z - P.z) * k; R.x += (rx - R.x) * k; R.y += (ry - R.y) * k; R.z += (rz - R.z) * k; }
  function recarga(q, k, t, d, P, R) { // k: que paso; t: segundos de ese paso; d: cuanto dura
    const N = q.N, f = t / d, que = q.a.recarga[k][0], sube = k === 0 ? suave(0, .35, t) : 1, corto = -q.boca.z < .5; const tiembla = Math.sin(t * 9) * .003;
    if (que === 'cebado') { const c = suave(0, .35, t) * (1 - suave(d - .3, d, t)); lleva(P, R, q.boca, .05, corto ? .06 : .13, corto ? -.46 : -.62, 1.02, .10, .10, 1 - suave(0, .35, t)); lleva(P, R, q.cazo, -.02, -.085 + tiembla, -.40, .30, .42, -.30, c);
      gira(N.rastrillo, ABIERTO * (1 - suave(.58, .66, f))); gira(N.llave, CAIDA * (1 - suave(.74, .86, f))); polvorin.visible = f > .12 && f < .56; if (polvorin.visible) { const s = suave(.12, .24, f) * (1 - suave(.46, .56, f)); polvorin.position.copy(q.cazo).add(v.set(.05 * (1 - s) + .012, .055 + .05 * (1 - s), .02)); polvorin.rotation.set(0, 0, Math.PI - .55); } return; }
    lleva(P, R, q.boca, .05, (corto ? .06 : .13) + tiembla, corto ? -.46 : -.62, 1.02, .10, .10, sube); gira(N.llave, CAIDA); gira(N.rastrillo, ABIERTO);
    if (que === 'polvora') { cart.visible = f > .22 && f < .96; const s = suave(.22, .4, f), vu = suave(.4, .5, f); cart.position.copy(q.boca).add(v.set(.07 * (1 - s) + .004, .012 + .02 * vu, -.045 - .03 * (1 - s) + Math.sin(t * 22) * .0018 * vu)); cart.rotation.set(-1.57 + 1.9 * vu, 0, .5); } // se da vuelta sobre la boca y se sacude
    else if (que === 'bala' || que === 'perdigon') { bala.visible = f > .15 && f < .8; const s = suave(.15, .5, f), cae = suave(.55, .8, f); bala.position.copy(q.boca).add(v.set(.06 * (1 - s), .02 * (1 - s), -.035 - .02 * (1 - s) + .05 * cae)); }
    else if (que === 'baqueta' && N.baqueta) { // sale de su lugar, entra por la boca, empuja dos veces y vuelve. Su origen es la punta de atras
      const n = N.baqueta, p0 = n.userData.p0, fuera = q.boca.z - .03, hondo = q.boca.z + Math.max(.05, (p0.z - q.boca.z) * .78); let z, k2; if (f < .2) { z = p0.z + (fuera - p0.z) * suave(0, .16, f); k2 = suave(.14, .2, f); } else if (f < .8) { const b = (f - .2) / .6; z = fuera + (hondo - fuera) * (b < .4 ? suave(0, .4, b) : b < .55 ? 1 - .45 * suave(.4, .55, b) : b < .66 ? .55 + .45 * suave(.55, .66, b) : 1 - suave(.7, 1, b)); k2 = 1; } else { z = fuera + (p0.z - fuera) * suave(.86, 1, f); k2 = 1 - suave(.8, .87, f); }
      n.position.set(p0.x + (q.boca.x - p0.x) * k2, p0.y + (q.boca.y - p0.y) * k2, z); P.y -= .012 * Math.sin(Math.max(0, f - .2) * 20) * (f < .8 ? 1 : 0); }
  }
  const MU = [0, 0]; let FA = 0; // por donde va el revoleo
  function enMano(dt, ACT, ANT, mez, ojos, va) {
    const i = ACT[0] | 0, est = ACT[1] | 0; if (!i || !ojos) { if (G.visible) { G.visible = false; if (apago) apago.o.visible = false; apago = actual = null; S.pat = S.vis = 0; } return; }
    const q = L[i - 1]; if (q !== actual) { if (apago) apago.o.visible = false; actual = apago = q; S.sx = S.sy = 0; } G.visible = true; const a = q.a, N = q.N, t = ANT[1] === ACT[1] && ANT[2] <= ACT[2] && ANT[0] === ACT[0] ? ANT[2] + (ACT[2] - ANT[2]) * Math.min(1, mez) : ACT[2], d = ACT[3] || 1, tiene = ACT[6] > .5, P = caja.position, R = caja.rotation; q.o.visible = tiene; cero(q.o, N); cart.visible = bala.visible = polvorin.visible = false;
    P.set(...a.mano.p); R.set(...a.mano.r);
    // el vaiven del paso, la mirada que se adelanta, y correr con el arma cruzada
    S.corre += (suave(3.4, 5, va) * (est === E.LISTA || est === E.SACA ? 1 : 0) - S.corre) * (1 - Math.exp(-dt * 8)); S.paso += dt * (va > .2 ? 4.2 * va : 0); const an = Math.min(1, va / 2), B2 = .008 + .010 * S.corre; P.x += Math.sin(S.paso * .5) * B2 * an; P.y += -Math.abs(Math.cos(S.paso * .5)) * B2 * an + Math.sin(S.resp * 1.3) * .0022; R.z += Math.sin(S.paso * .5) * .012 * an; S.resp += dt;
    const dy = Math.atan2(Math.sin(G.rotation.y - S.yaw), Math.cos(G.rotation.y - S.yaw)), dx = G.rotation.x - S.pit; S.yaw = G.rotation.y; S.pit = G.rotation.x; const s = 1 - Math.exp(-dt * 11); S.sx += (clamp(dy * 1.4, -.10, .10) - S.sx) * s; S.sy += (clamp(dx * 1.2, -.08, .08) - S.sy) * s; R.y -= S.sx; R.x -= S.sy; P.x += S.sx * .22; P.y -= S.sy * .18;
    if (S.corre > .01 && a.largo > 1) { R.y += .62 * S.corre; R.x += .12 * S.corre; P.y -= .05 * S.corre; P.x += .03 * S.corre; } else if (S.corre > .01) { R.x += .35 * S.corre; P.y -= .03 * S.corre; }
    if (a.tipo === 'fuego' && ACT[5] < .5) { gira(N.llave, CAIDA); gira(N.rastrillo, ABIERTO); }
    if (est === E.SACA || est === E.GUARDA) { const k = est === E.SACA ? 1 - suave(0, 1, t / d) : suave(0, 1, t / d); P.y -= .50 * k; P.z += .10 * k; R.x -= .95 * k; R.z += .25 * k; }
    else if (est === E.CHISPA) { gira(N.llave, CAIDA * suave(0, .035, t)); gira(N.rastrillo, ABIERTO * suave(.015, .05, t)); gira(N.gatillo, .3); } else if (est === E.SECO) { P.y -= Math.sin(clamp(t / d, 0, 1) * Math.PI) * .006; gira(N.gatillo, .3); }
    else if (est === E.GOLPE || est === E.ARROJA) { const c = curva(GESTO[gesto] || GESTO.tajo, t < antes ? t / antes : 1 + clamp((t - antes) / Math.max(.05, d - antes), 0, 1)); P.x += c.p[0]; P.y += c.p[1]; P.z += c.p[2]; R.x += c.r[0]; R.y += c.r[1]; R.z += c.r[2]; }
    else if (est === E.RECARGA) recarga(q, ACT[4] | 0, t, d, P, R);
    if (a.tipo === 'bolea' && tiene) { MU[0] = -dy / Math.max(.004, dt) * .5; MU[1] = Math.cos(S.paso * .5) * 3.2 * an; BOL.enMano(BM, dt, est, t, d, antes, FA, MU, caja); }
    // la patada: sube de golpe y vuelve sola
    S.pat *= Math.exp(-dt * 7.5); if (a.retro) { P.z += a.retro.atras * S.pat; R.x += a.retro.sube * S.pat; P.y += a.retro.sube * .12 * S.pat; }
    if (est !== E.RECARGA && a.tipo !== 'bolea') { const falta = clamp((a.largo - ACT[7]) / a.largo, 0, .8); if (falta > 0) { P.z += .30 * falta; P.y -= .20 * falta; R.x += 1.25 * falta; } } // hay una pared adelante: se recoge
  }
  const mundo = (p, o) => o.copy(p).applyMatrix4(caja.matrixWorld);
  function polvo(h, k) { // [x, y, z, normal, de que es, blanco, se mueve]
    const [x, y, z, nx, ny, nz, de, nb, suelto] = h, n = { 1: 5, 2: 4, 3: 2, 4: 6, 5: 2, 6: 2, 7: 3, 8: 1 }[de] || 2, tipo = { 1: 1, 2: 1.2, 3: 1.08, 4: 1.4, 5: 1.2, 6: 1.02, 7: 1.1, 8: 1.2 }[de] || 1, r = de === 4 ? .34 : de === 3 || de === 6 ? .16 : .30; for (let j = 0; j < Math.ceil(n * k); j++) { const s = (de === 4 ? 3.4 : 1.5) * (.4 + Math.random()); H.nace(x + nx * .03, y + ny * .03, z + nz * .03, nx * s + H.az(.55), ny * s + H.az(.4) + .35, nz * s + H.az(.55), (de === 4 ? .7 : 1.3) + Math.random() * .7, .03, r * (.7 + Math.random() * .7) * Math.sqrt(k), tipo); }
    if (de === 2 || de === 7 || de === 8) for (let j = 0; j < 2; j++) H.nace(x, y, z, nx * 2 + H.az(1.5), ny * 2 + Math.random() * 1.5, nz * 2 + H.az(1.5), .16 + Math.random() * .12, .007, .003, 2);
  }
  function marca(h, mide, tajo) { const [x, y, z, nx, ny, nz, de, nb, suelto] = h; if (de === 4 || de === 5 || de === 6 || suelto) return; H.marca(x, y, z, nx, ny, nz, mide * (de === 1 ? 1.5 : de === 2 || de === 7 ? 1.25 : 1), tajo, nb, nb >= 0 ? BL.O[nb] : null); } // en el agua, la loza y lo que rueda no queda marca
  const d3 = new THREE.Vector3();
  function evento(d) {
    const q = L[(d.i || S.i) - 1]; if (d.t === 'saca') S.i = d.i; if (d.t === 'amaga') { gesto = d.gesto; const a = L[S.i - 1]?.a; antes = (gesto === 'arroja' ? a?.vuelo : d.mano ? a?.golpe : a?.filo)?.antes || .2; }
    if (d.t === 'chispa' && actual) { mundo(actual.cazo, w); for (let k = 0; k < 7; k++) H.nace(w.x, w.y, w.z, H.az(.7), .5 + Math.random() * .8, H.az(.7), .08 + Math.random() * .12, .0035, .001, 2); H.nace(w.x, w.y, w.z, 0, .3, 0, .07, .018, .045, 3, .03); for (let k = 0; k < 3; k++) H.nace(w.x, w.y, w.z, H.az(.25), .55, H.az(.25), 2 + Math.random(), .015, .16 + Math.random() * .1, 0, .03); } // la cazoleta
    else if (d.t === 'fuego' && q) {
      S.pat = 1; S.vis = q.a.retro.vista; S.luzT = .075; if (actual === q && G.visible) mundo(q.boca, w); else w.copy(cam.position); d3.fromArray(d.d); const h = q.a.humo, n = Math.round(13 * h);
      S.boca.copy(w); H.nace(w.x + d3.x * .09, w.y + d3.y * .09, w.z + d3.z * .09, d3.x, d3.y, d3.z, .075, .10 * h + .05, .30 * h + .06, 3); H.nace(w.x + d3.x * .22, w.y + d3.y * .22, w.z + d3.z * .22, d3.x * 2, d3.y * 2, d3.z * 2, .06, .06, .20 * h, 3);
      for (let k = 0; k < 9; k++) { const s = 5 + Math.random() * 9; H.nace(w.x, w.y, w.z, d3.x * s + H.az(1.3), d3.y * s + H.az(1.1), d3.z * s + H.az(1.3), .12 + Math.random() * .2, .006, .002, 2); }
      for (let k = 0; k < n; k++) { const s = (k / n) ** 1.5 * 6.5 + .5, ab = .25 + s * .07; H.nace(w.x + d3.x * .05, w.y + d3.y * .05, w.z + d3.z * .05, d3.x * s + H.az(ab), d3.y * s + H.az(ab) + .1, d3.z * s + H.az(ab), (5 + Math.random() * 4.5) * (abajo ? 1.5 : 1), .05 + Math.random() * .05, (.42 + Math.random() * .6) * (abajo ? .7 : 1) * Math.sqrt(h), 0); }
      const k = 1 / Math.sqrt(d.L.length || 1); for (const x of d.L) { polvo(x, d.L.length > 1 ? .5 : 1); marca(x, d.L.length > 1 ? .045 : .075, false); }
    } else if (d.t === 'toca' && d.h) { polvo(d.h, .5); if (d.gesto !== 'culata') marca(d.h, d.gesto === 'tajo' ? .16 : .05, d.gesto === 'tajo'); } else if (d.t === 'bolazo') { polvo(d.h, clamp(d.v / 16, .2, 1)); } else if (d.t === 'enreda') { for (let k = 0; k < 5; k++) H.nace(d.h[0] + H.az(.2), d.h[1], d.h[2] + H.az(.2), H.az(.8), .4, H.az(.8), .9, .03, .22, 1); } else if (d.t === 'clava' && d.h) { polvo(d.h, .6); marca(d.h, .10, true); }
    else if (d.t === 'rompe') { const o = BL.O[d.i].position; for (let k = 0; k < 10; k++) H.nace(o.x, o.y + .1 + Math.random() * .1, o.z, H.az(1.4) + .6, Math.random() * 2, H.az(1.4), .5 + Math.random() * .4, .016, .007, 1.22); } else if (d.t === 'cae') { const o = BL.O[d.i].position; if (d.v > .8) for (let k = 0; k < 6; k++) H.nace(o.x + .3 + Math.random() * 1.3, o.y + .05, o.z + H.az(.4), H.az(.5), .3, H.az(.5), 1.4, .05, .35, 1); }
    else if (d.t === 'vuelve') H.borra(d.i);
  }
  function enElAire(ACT, ANT, mez) {
    const e = ACT[8] | 0; if (!e || !tirada) { if (T.visible) T.visible = false; return; } T.visible = true; const igual = ANT[8] === ACT[8], m = Math.min(1, mez), en = k => igual ? ANT[k] + (ACT[k] - ANT[k]) * m : ACT[k]; T.position.set(en(9), en(10), en(11)); const o = T.children[0];
    T.rotation.set(e === 3 ? 0 : -en(12) - (e === 2 ? .25 : 0), ACT[13], e === 3 ? Math.PI / 2 : 0); if (e === 2) o.position.copy(tirada.punta).negate().add(v.set(0, 0, -.03)); else if (e === 3) o.position.set(.02, -.05, 0); else o.position.set(0, -.07, 0); if (ACT[14] >= 0) T.quaternion.premultiply(q2.copy(BL.O[ACT[14]].quaternion));
  }
  return { G, H, BL, BV, L, evento, preparaAbajo, get visible() { return G.visible; }, get abajo() { return abajo; }, get fogonazo() { return S.luzT > 0 ? S.boca : null; }, // donde esta la boca mientras dura el fogonazo
    // ojos: se mira desde los ojos y se esta a pie. t: segundos. aire: cuanto esta abierto el ojo de noche
    cuadro({ dt, t, ACT, ANT, mez, ojos, va, bajo, aire }) {
      if (bajo !== abajo && tun) muda(bajo); G.position.copy(cam.position); G.rotation.copy(cam.rotation); { const a = ANT.bolas[24], b = ACT.bolas[24]; FA = b >= a ? a + (b - a) * Math.min(1, mez) : b; } enMano(dt, ACT.arma, ANT.arma, mez, ojos, va); if (G.visible) { G.updateMatrixWorld(true); if (S.vis > 1e-4) { cam.rotation.x += S.vis; S.vis *= Math.exp(-dt * 9); } } enElAire(ACT.arma, ANT.arma, mez); if (!abajo) BL.cuadro(cam.position, ANT.blancos, ACT.blancos, mez, H.mueve); BOL.enElMundo(BV, ANT.bolas, ACT.bolas, mez, BL.O, abajo); H.cuadro(t);
      if (H.vivo && !abajo) { const k = sol.intensity * Math.max(0, sol.position.y - sol.target.position.y > 0 ? 1 : 0) * .035, c = niebla.color; H.luz(c.r * .85 + sol.color.r * k, c.g * .85 + sol.color.g * k, c.b * .85 + sol.color.b * k, 7 / aire); }
    },
    alumbra(dt) { if (!abajo) { if (S.luzT > 0) S.luzT -= dt; return; } const f = tun.U.uFuego.value; if (H.vivo) H.luz(f.r * .16, f.g * .16, f.b * .16, 5); if (S.luzT > 0) { S.luzT -= dt; f.multiplyScalar(2.6); } } }; // bajo tierra el fogonazo alumbra la galeria: la llama del candil crece un instante
}
