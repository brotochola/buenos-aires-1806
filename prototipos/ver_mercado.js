// La pagina del mercado que se patea: dos filas de vendedoras con lo suyo en el suelo, para caminar y correr por encima, antes de pasarlo al juego.
// Que hay y donde esta, en mundo/plaza/puestos.js; la fisica, en patadas.js; el dibujo, en mercaderia.js; las vendedoras, en vendedoras.js. Son los mismos archivos que usa el juego.
// En la direccion: &x=0&z=5&yaw=0&pit=0 para pararse en otro lado, y &limpio para sacar el panel
import * as THREE from '../src/lib/three.js';
import RAPIER from '../src/lib/rapier.js';
import { R, esc, cam, sol, haciaSol } from './escena.js';
import { cargarVida } from '../mundo/vida/vida.js';
import { animaEnPlaca, tGente, materiaGente, U, cargaTextura, fotosListas } from '../src/dibujo/materia.js';
import { mirar, recorta, SOLO_SOMBRA } from '../src/dibujo/recorte.js';
import { repasa } from '../src/dibujo/juntar.js';
import { arma, TIPOS } from '../mundo/plaza/puestos.js';
import { ponMercaderia, G_YO, MON, PZ } from '../mundo/plaza/patadas.js';
import { mercaderia } from '../mundo/plaza/mercado.js';
import { ponVendedoras } from '../mundo/plaza/vendedoras.js';
import { ponVestidos } from '../src/vestidos.js';
import { VE, MAXV } from '../src/datos.js';
import { empuja } from '../mundo/plaza/pesados.js';
import { arma as armaTirados, ponTirados } from '../mundo/oeste/tirados.js';
import { dibujaTirados } from '../mundo/oeste/tirados_dibujo.js';
import { GLTFLoader } from '../src/lib/three.js';
import { gritos, enPantalla } from '../src/pagina/gritos.js';
const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), num = (k, d) => q.has(k) && isFinite(+q.get(k)) ? +q.get(k) : d, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), PI = Math.PI;
const H = 1 / 60, ANDA = 2.1, CORRE = 5.8, OJOS = 1.68;

// ---------- el lugar: tierra, y la luz del juego sin la parte horneada ----------
Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 160 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.mapSize.setScalar(4096); { const g = R.shadowMap.render.bind(R.shadowMap); R.shadowMap.render = (l, s, c) => { c.layers.enable(SOLO_SOMBRA); g(l, s, c); c.layers.disable(SOLO_SOMBRA); }; }
esc.fog = new THREE.FogExp2('#b9c4c9', .004); U.sol.value.copy(haciaSol); U.solC.value.set('#ffedd0'); U.lAb.value.setRGB(.34, .38, .45); R.toneMappingExposure = 1.15; cam.fov = 62; cam.updateProjectionMatrix();
for (const o of [...esc.children]) if (o.isMesh) o.removeFromParent(); // el pasto de escena.js
{ const t = await new THREE.TextureLoader().loadAsync('../recursos/tex/tierra_c.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(300 / 2.2); t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(300, 300).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: t, color: '#d8cdbd', roughness: 1 })); m.receiveShadow = true; esc.add(m); }

// ---------- las vendedoras y lo que venden ----------
const QUE = [['huevos', 'negra'], ['naranjas', 'mujer'], ['zapallos', 'negra'], ['perdices', 'negra'], ['verdura', 'mujer'], ['aves', 'negra']], V_ = []; for (let i = 0; i < 12; i++) { const [que, k] = QUE[(i < 6 ? i : i * 5 + 1) % 6], f = i < 6; V_.push({ x: (i % 6 - 2.5) * 3.3 + (f ? 0 : .9), z: f ? -3.2 : 3.2, y: 0, g: (f ? 0 : PI) + Math.sin(i * 7) * .2, id: 'p' + i, que, q: k }); }
const V = await cargarVida({ materiaGente, animaEnPlaca, tGente, sol: haciaSol, madera: m => m }); esc.add(V.grupo);
const A = arma(V_, undefined, () => 0), lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const MALLAS = [], lod = (cerca, lejos, M, n) => { const a = cerca.map(([g, m, s]) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = !!s; o.receiveShadow = true; o.frustumCulled = false; esc.add(o); return o; }), l = { a, M, n }; MALLAS.push(l); return l; }, reparte = () => { for (const l of MALLAS) for (const o of l.a) { o.count = l.n; o.instanceMatrix.array.set(l.M.subarray(0, l.n * 16)); o.instanceMatrix.needsUpdate = true; } };
const MER = await mercaderia({ A, V, lod, lienzo, materiaGente, grupo: esc }); MER.turno(() => true); reparte();
const G = gritos(3), VEN = ponVendedoras({ V, L: V_, grita: ({ i, texto, id }) => G.dice(i, texto, id) }); V.forastero();

// ---------- lo pesado: dos montones de al lado de un rancho, y troncos, barriles y trastos ----------
const TIRADOS = armaTirados([[-5.5, 11, .4], [1.5, 12.2, 2.2]], [[-1.8, 10.2, .3, 'tronco', 1], [-1.2, 12.6, 1.2, 'tronco', 1.05], [5.2, 10.4, 0, 'barril', 1], [6.1, 10.9, 1, 'barril', .95], [6.0, 12.4, 2, 'barrica', 1], [7.6, 11.2, .5, 'cajon', 1], [4.4, 12.4, 0, 'tinaja', 1], [8.4, 12.6, 2, 'banco', 1], [7.2, 13.4, 0, 'balde', 1], [5.0, 14.0, 1, 'craneo', 1], [3.4, 14.4, 0, 'soga', 1], [8.8, 10, 0, 'trigo', 1]], () => 0), RANCHO = {}; (await new GLTFLoader().loadAsync('../mundo/oeste/cosas_de_rancho.glb')).scene.traverse(o => { if (o.isMesh) { o.updateWorldMatrix(true, false); RANCHO[o.name] = o; } });
const TIR = dibujaTirados({ L: TIRADOS, grupo: esc, malla: q => { const o = RANCHO[(q === 'hueso' ? 'craneo' : q) + '_a'] && !V.objetos[q] ? RANCHO[(q === 'hueso' ? 'craneo' : q) + '_a'] : V.objetos[q]; return o && { g: o.geometry, m: o.material, mundo: o.matrixWorld }; } });

// ---------- la fisica, en este mismo hilo ----------
await RAPIER.init(); const mundo = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); mundo.timestep = H; const C = RAPIER.ColliderDesc, B = RAPIER.RigidBodyDesc; mundo.createCollider(C.cuboid(60, 1, 60).setTranslation(0, -1, 0).setFriction(.9)); for (const v of V_) mundo.createCollider(C.cuboid(.34, .5, .34).setTranslation(v.x, .5, v.z));
const cuerpo = mundo.createRigidBody(B.kinematicPositionBased()), tubo = mundo.createCollider(C.capsule(.58, .27).setTranslation(0, .85, 0).setCollisionGroups(G_YO), cuerpo), pies = mundo.createCharacterController(.02); pies.enableAutostep(.45, .12, false); pies.enableSnapToGround(.3); pies.setApplyImpulsesToDynamicBodies(false);
const PAT = ponMercaderia(RAPIER, mundo, A, { piso: () => 0 }), ANT = PAT.F.slice(), ACT = PAT.F.slice(), PES = ponTirados(RAPIER, mundo, TIRADOS), ANT2 = PES.F.slice(), ACT2 = PES.F.slice(); PES.cerca(0, 8);
const PUESTA = new Float32Array(VE.CAB + MAXV * VE.POR), ROPA = ponVestidos({ postMessage: d => V.ropa.enchufa(d.L) }); ROPA.moldes(V.ropa.moldes()); let hora = 1000; // la ropa: la misma cuenta del juego (src/vestidos.js). hora: la de la fisica, en milisegundos
const LUGARES = { fila: ['Entre las filas', -9.5, 0, -PI / 2, -.12], frente: ['Frente a los zapallos', -1.65, .6, 0, -.28], pesado: ['Troncos y piedras', -2.5, 7.2, PI, -.3], arriba: ['Desde arriba', 0, 9, 0, -.32] };
const P = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, pit: 0, ojos: OJOS }, teclas = new Set(); let guion = null, ms = 0, toca = null;
function ve(k, dir) { const [, x, z, yaw, pit] = LUGARES[k], n = (a, d) => dir ? num(a, d) : d; Object.assign(P, { x: n('x', x), z: n('z', z), yaw: n('yaw', yaw), pit: n('pit', pit), y: 0, vx: 0, vz: 0, ojos: k === 'arriba' ? 4.2 : OJOS }); cuerpo.setTranslation({ x: P.x, y: 0, z: P.z }, true); guion = null; }
const T = (a, b) => +(teclas.has(a) || teclas.has(b)); function paso() {
  let ad = T('KeyW', 'ArrowUp') - T('KeyS', 'ArrowDown'), la = T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft'), corre = T('ShiftLeft', 'ShiftRight'); if (guion) { guion.t += H; ad = 1; la = 0; corre = guion.corre; if (P.x > guion.hasta) { guion = null; ad = 0; } }
  const l = Math.hypot(ad, la) || 1, v = corre ? CORRE : ANDA, s = Math.sin(P.yaw), c = Math.cos(P.yaw), k = 1 - Math.exp(-H * 9); P.vx += ((la * c - ad * s) / l * v - P.vx) * k; P.vz += ((-la * s - ad * c) / l * v - P.vz) * k; if (Math.hypot(P.vx, P.vz) < .004) P.vx = P.vz = 0;
  const t0 = performance.now(), q = Math.min(PAT.paso(P.x, P.y, P.z, P.vx, P.vz, true), PES.paso(P.x, P.y, P.z, P.vx, P.vz, true)); P.vx *= q; P.vz *= q; pies.computeColliderMovement(tubo, { x: P.vx * H, y: -.01, z: P.vz * H }, undefined, G_YO); empuja(pies, P.vx, P.vz, P.y, H); const m = pies.computedMovement(); P.x = clamp(P.x + m.x, -36, 36); P.y = Math.max(0, P.y + m.y); P.z = clamp(P.z + m.z, -36, 36); cuerpo.setNextKinematicTranslation({ x: P.x, y: P.y, z: P.z }); mundo.step(); ANT.set(ACT); PAT.lee(); ACT.set(PAT.F); ANT2.set(ACT2); PES.lee(); ACT2.set(PES.F); hora += H * 1000; ROPA.paso(PUESTA, hora, []); ms += performance.now() - t0; }

// ---------- el panel y el mouse ----------
const gira = (a, b) => { P.yaw -= a * .0023; P.pit = clamp(P.pit - b * .0023, -1.45, 1.45); }, lona = R.domElement; for (const k in LUGARES) { const b = document.createElement('button'); b.textContent = LUGARES[k][0]; b.onclick = () => { ve(k); b.blur(); }; $('lugares').append(b); }
const corrida = (corre = 1, z = 2.2) => { ve('fila'); P.z = z; cuerpo.setTranslation({ x: P.x, y: 0, z }, true); guion = { t: 0, corre, hasta: 10 }; }, ordena = () => { PAT.presentes(() => true); ACT.set(PAT.F); ANT.set(ACT); }; $('corrida').onclick = () => { corrida(); $('corrida').blur(); }; $('ordena').onclick = () => { ordena(); $('ordena').blur(); };
addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.repeat) $('panel').hidden = !$('panel').hidden; if (/^(Key[WASD]|Arrow)/.test(e.code)) guion = null; teclas.add(e.code); }); addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear());
lona.addEventListener('pointerdown', e => { toca = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { toca = null; }); lona.addEventListener('click', () => { if (!document.pointerLockElement) lona.requestPointerLock()?.catch?.(() => { }); }); document.addEventListener('pointerlockchange', () => { const si = document.pointerLockElement === lona; $('aviso').hidden = si; $('mira').hidden = !si; toca = null; });
addEventListener('pointermove', e => { if (document.pointerLockElement === lona) gira(e.movementX, e.movementY); else if (toca) { gira(toca[0] - e.clientX, toca[1] - e.clientY); toca[0] = e.clientX; toca[1] = e.clientY; } });
const filas = ['Cuadros por segundo', 'Piezas en el mercado', 'Moviéndose ahora', 'Física por cuadro'].map(n => { const r = $('datos').insertRow(); r.insertCell().textContent = n; return r.insertCell(); });

// ---------- cada cuadro ----------
const SALE = new Float32Array(4); let reloj = 0, resto = 0, cuadros = 0, desde = performance.now();
function cuadro(dt) { resto = Math.min(.1, resto + dt); while (resto >= H) { paso(); resto -= H; } reloj += dt; cam.position.set(P.x, P.y + P.ojos, P.z); cam.rotation.set(P.pit, P.yaw, 0, 'YXZ'); if (PROTO.mira) { cam.position.fromArray(PROTO.mira); cam.lookAt(PROTO.mira[3], PROTO.mira[4], PROTO.mira[5]); } cam.updateMatrixWorld(); const ojo = cam.position, x = Math.round(P.x), z = Math.round(P.z); sol.target.position.set(x, 0, z); sol.position.copy(haciaSol).multiplyScalar(80).add(sol.target.position); sol.target.updateMatrixWorld();
  if (MER.cuadro(ANT, ACT, resto / H, ojo)) reparte(); TIR.cuadro(ANT2, ACT2, resto / H, ojo); mirar(cam, lona.height); U.t.value = reloj; if (VEN.cuadro(dt, ACT, P)) for (let i = 0; i < 3; i++) if (VEN.LETRA[i].de) { enPantalla(SALE, 0, VEN.LETRA[i].p, cam); G.lugar(i, SALE[0], SALE[1], SALE[2], SALE[3]); } const ve = hora - (H - resto) * 1000; V.actualiza(dt, ojo, 0, ve); V.publicaRopa(PUESTA, ve); }
const dibuja = () => { R.info.reset(); recorta(); repasa(); R.render(esc, cam); cuadros++; };
{ const g = R.shadowMap.render; R.shadowMap.render = (l, s, c) => { V.dobles(true); g(l, s, c); V.dobles(false); }; }
globalThis.PROTO = {}; ve('fila', true); cuadro(.016); await fotosListas(); dibuja(); $('carga').remove(); $('panel').hidden = $('aviso').hidden = q.has('limpio');
let va = performance.now(), suelto = true; Object.assign(PROTO, { lista: true, mira: null, para: () => { guion = null; P.vx = P.vz = 0; }, P, V, A, PAT, ROPA, PUESTA, PES, TIR, VEN, MER, ACT, ANT, G, R, esc, cam, U, mundo, teclas, ve, corrida, ordena, paso, cuadro, dibuja, pausa: () => { suelto = false; } }); // mira: [x, y, z, adonde x, y, z] deja la camara fija. Para las pruebas: con pausa(), el tiempo lo lleva la prueba llamando a cuadro(dt)
R.setAnimationLoop(t => { const dt = clamp((t - va) / 1000, 0, .05); va = t; if (!suelto) return; cuadro(dt); dibuja(); if (t - desde > 500) { [(cuadros * 1000 / (t - desde)).toFixed(0), A.n, PAT.vivas, (ms / cuadros).toFixed(2).replace('.', ',') + ' ms'].forEach((x, i) => { filas[i].textContent = x; }); cuadros = ms = 0; desde = t; } });
