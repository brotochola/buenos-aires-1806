// La pagina del puerto: la playa al lado del Fuerte y la de la Aduana, para caminar en primera persona y ver el ir y venir de carretillas, botes y cargadores antes de pasarlo al juego.
// Lo que hacen esta en mundo/playa/puerto.js y los gestos en puerto_gestos.js. La gente, los caballos, el rio, los barcos, los edificios y la luz son los del juego. Falta la gente de la plaza.
// En la direccion queda lo que se elige. Ademas: &x=10&z=260&yaw=3.5&pit=0 para pararse en otro lado, &limpio para sacar el panel y &pelado para no cargar la ciudad ni el campo (arranca mucho antes)
import * as THREE from '../src/lib/three.js';
import { GLTFLoader } from '../src/lib/three.js';
import { ponerOeste } from '../mundo/oeste/oeste.js';
import { ponerCiudad } from '../mundo/ciudad/ciudad.js';
import { ponerPiezas } from '../mundo/plaza/piezas.js';
import { usoDeLaPlaza } from '../mundo/plaza/piso.js';
import { hacerRio, mueveRio, ponerBarcos, espumaBarcos } from '../mundo/playa/rio.js';
import { ponerPlaya, pisoTosca } from '../mundo/playa/playa.js';
import { ponerEspuma } from '../mundo/playa/espuma.js';
import { ponerPuerto } from '../mundo/playa/puerto.js';
import { cargarVida } from '../mundo/vida/vida.js';
import { materia, materiaSuelo, materiaGente, animaEnPlaca, tGente, conDatos, claseDe, cargaTextura, U, RUIDO, tRuido, fotosListas } from '../src/dibujo/materia.js';
import { separaMalla, pasaje } from '../src/dibujo/arreglos.js';
import { mirar, recorta, porVista, SOLO_SOMBRA, soloLoQueSeVe } from '../src/dibujo/recorte.js';
import { repasa, atajo, juntar } from '../src/dibujo/juntar.js';
import { trabaja, obras, reparte as porDistancia } from '../src/dibujo/detalle.js';
import { ponerImagen } from '../src/dibujo/imagen.js';
import { ponerEstreno } from '../src/dibujo/estreno.js';
import { A } from '../src/ajustes.js';
import { suave, clamp, FUENTES, TONO } from '../src/datos.js';
import { suelo, sueloMalla, GRILLA } from '../src/terreno.js';
import { SITIO } from '../src/rutas.js';

const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search), num = (k, d) => URLP.has(k) && isFinite(+URLP.get(k)) ? +URLP.get(k) : d, espera = ms => new Promise(r => setTimeout(r, ms)), PELADO = URLP.has('pelado');
const ANDA = 2.1, CORRO = 5.8, OJOS = 1.68; // los del juego (src/datos.js)
// nombre, donde se para, que mira, y cuanto levanta la vista
const LUGARES = { pasajeros: ['Los pasajeros', 19, 262, 33, 300, -.06], lancha: ['La lancha que se descarga', 44, 273, 56, 272, -.08], rio: ['Con el agua a la cintura', 24, 305, 38, 312, -.02], aduana: ['La playa de la Aduana', -498, 262, -512, 290, -.05], pila: ['La pila de bultos', -513, 256, -520, 268, -.1], fuera: ['La puerta de la Aduana', -514, 196, -524, 240, -.06] };
const HORAS = { manana: ['Mañana', 8.8, 1.75, 1.42], atardecer: ['Atardecer', 16.9, 1.9, 1.75] }; // hora, CIELO (visor.js) y cuanto se aclara la imagen
const ENTRADA = { v: 'pasajeros', hora: 'manana', ritmo: 1 }, C = Object.fromEntries(Object.entries(ENTRADA).map(([k, d]) => [k, typeof d === 'number' ? num(k, d) : URLP.get(k) ?? d])); if (!LUGARES[C.v]) C.v = ENTRADA.v; if (!HORAS[C.hora]) C.hora = ENTRADA.hora; C.ritmo = clamp(C.ritmo, 0, 8);

// ---------- como el juego ----------
const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }), LZ = R.domElement, gl = R.getContext(); R.info.autoReset = false; document.body.prepend(LZ); atajo(gl);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.AgXToneMapping;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .12, 6000), IMG = ponerImagen(R, esc, cam, A.bordes); IMG.contacto(!!A.ocl, A.oclRadio, A.oclMuestras, A.oclFuerza / 100); soloLoQueSeVe(esc);
const EST = ponerEstreno(R, esc, cam, IMG.lienzo, { luego: sombra => { if (sombra) sucio = true; } });

// ---------- la luz: las mismas cuentas que luz(), en visor.js ----------
const sol = new THREE.DirectionalLight(), cielo = new THREE.HemisphereLight(), haciaSol = new THREE.Vector3(), TABLA = await fetch(SITIO + 'recursos/tex/luz.json').then(r => r.json()); sol.castShadow = true; sol.shadow.mapSize.setScalar(A.sombraMapa); sol.shadow.bias = -.00012; sol.shadow.normalBias = .03; esc.add(sol, sol.target, cielo);
const ceni = new THREE.Color(), hor = new THREE.Color(), luzC = new THREE.Color(), domo = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { dir: { value: haciaSol }, ceni: { value: ceni }, hor: { value: hor }, luz: { value: luzC }, tRuido }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 dir,ceni,hor,luz;${RUIDO}void main(){vec3 n=normalize(d);float s=max(dot(n,dir),0.);vec3 c=mix(hor,ceni,pow(max(n.y,0.),.5))+luz*(pow(s,6.)*.18+pow(s,60.)*.35);if(n.y>.01){vec2 q=n.xz/(n.y+.16)*1.25;float m=fbm(q+fb3(q*2.3+7.)*.09)*.78+fbm(q*3.7)*.22;c=mix(c,hor*1.15+luz*.22,smoothstep(.46,.72,m)*.55*smoothstep(.01,.16,n.y));}gl_FragColor=vec4(c,1.);}` }));
domo.onBeforeRender = () => { domo.position.copy(cam.position); domo.updateMatrixWorld(); }; domo.renderOrder = -10; domo.frustumCulled = false; const solo = new THREE.Scene(), pm = new THREE.PMREMGenerator(R);
async function luz() {
  const [, hora, CIELO, clara] = HORAS[C.hora], br = .19, lat = -34.6 * Math.PI / 180, dec = 15 * Math.PI / 180, H = (hora - 12) * 15 * Math.PI / 180, sn = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), n = Math.sin(dec) - sn * Math.sin(lat), e = -Math.cos(dec) * Math.sin(H) * Math.cos(lat), l = Math.hypot(n, e), ce = Math.sqrt(1 - sn * sn);
  const mezcla = (o, a, b, t) => o.set(a).lerp(new THREE.Color(b), t), dia = suave(.02, .42, sn); haciaSol.set(n / l * ce, sn, e / l * ce).normalize(); mezcla(luzC, '#ff9a55', '#ffeccd', suave(0, .46, sn)); mezcla(ceni, '#4f7ab4', '#2763b0', dia).lerp(new THREE.Color('#b9b6ac'), br * .75); mezcla(hor, '#a8aab2', '#a9c0d6', dia).lerp(new THREE.Color('#cfc7b8'), br * .7);
  sol.color.copy(luzC); sol.intensity = THREE.MathUtils.lerp(3.6, 7.4, dia) * (1 - br * .55); cielo.color.copy(ceni).lerp(hor, .5); cielo.groundColor.set('#7a5b40'); cielo.intensity = .06 + br * .5; esc.fog = new THREE.FogExp2(hor.clone().multiplyScalar(.92), .00045 + br * br * .016);
  U.sol.value.copy(haciaSol); U.solC.value.copy(luzC); U.barro.value = .42; R.toneMappingExposure = clara; solo.add(domo); esc.environment?.dispose(); esc.environment = pm.fromScene(solo, 0, .1, 5000).texture; esc.environmentIntensity = .42 + br * .4; esc.add(domo); dondeSombra.x = 1e9;
  const id = C.hora, t = TABLA[id], L = await Promise.all(['', '_piso', '_sondas'].map(s => cargaTextura(`${SITIO}recursos/tex/luz_${id}${s}.webp`, 'color'))); ['tLuz', 'tLuzP', 'tSon'].forEach((u, i) => { U[u].value = L[i]; }); U.lTop.value.set(t.top * CIELO, t.sondas * CIELO); U.lAb.value.setRGB(...t.abierto).multiplyScalar(CIELO); U.kLuz.value = 1; } // la luz horneada, como traeLuz()
const dondeSombra = new THREE.Vector3(1e9, 0, 0), eje = new THREE.Vector3(0, 1, 0), f_ = new THREE.Vector3(), m_ = new THREE.Vector3(), a_ = new THREE.Vector3(), b_ = new THREE.Vector3(); function sombra() {
  const r = A.sombraLejos, c = cam.position; if (dondeSombra.distanceTo(c) < r * .22) return; dondeSombra.copy(c); const f = cam.getWorldDirection(f_).setY(0), m = m_.copy(c).addScaledVector(f, r * .55), p = 2 * r / A.sombraMapa, a = a_.copy(eje).cross(haciaSol).normalize(), b = b_.copy(haciaSol).cross(a), da = m.dot(a), db = m.dot(b);
  m.addScaledVector(a, Math.round(da / p) * p - da).addScaledVector(b, Math.round(db / p) * p - db); sol.target.position.copy(m); sol.position.copy(m).addScaledVector(haciaSol, 420); Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 60, far: 800 }); sol.shadow.camera.updateProjectionMatrix(); sol.target.updateMatrixWorld(); sol.updateMatrixWorld(); sucio = true;
}
// Las sombras, como en visor.js: la de lo quieto se guarda, y en cada cuadro se copia y se dibuja encima la de lo que se mueve
let MUEVEN = []; const SOLO = { visible: true, layers: { test: () => false }, children: MUEVEN }, junta = o => { for (const h of o.children) if (h.userData.mueve) MUEVEN.push(h); else if (h.children.length) junta(h); }, seVe = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, VEIAN = []; let guardado = null, sucio = true;
const mapaSombra = n => { const T = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); T.compareFunction = THREE.LessEqualCompare; T.minFilter = T.magFilter = THREE.LinearFilter; const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, depthTexture: T }); R.initRenderTarget(t); return t; };
function copiaMapa(de, a) { const n = de.width, e = R.state, fb = t => R.properties.get(t).__webglFramebuffer; e.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(de)); e.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(a)); gl.blitFramebuffer(0, 0, n, n, 0, 0, n, n, gl.DEPTH_BUFFER_BIT, gl.NEAREST); e.bindFramebuffer(gl.READ_FRAMEBUFFER, null); }
{ const g = R.shadowMap.render.bind(R.shadowMap), nada = () => { }; R.shadowMap.render = (l, s, c) => { if (!R.shadowMap.needsUpdate || !l.length || s !== esc) return g(l, s, c); const S = sol.shadow, n = S.mapSize.x, color = R.state.buffers.color; c.layers.enable(SOLO_SOMBRA); color.setMask(false); color.setLocked(true); if (S.map?.width !== n) { S.map = mapaSombra(n); guardado = mapaSombra(n); sucio = true; }
  if (sucio) { MUEVEN.length = VEIAN.length = 0; junta(esc); for (const o of MUEVEN) { VEIAN.push(o.visible); o.visible = false; } g(l, s, c); MUEVEN.forEach((o, i) => { o.visible = VEIAN[i]; }); copiaMapa(S.map, guardado); sucio = false; } else copiaMapa(guardado, S.map);
  SOLO.children = MUEVEN.filter(seVe); const limpia = R.clear; R.clear = nada; R.shadowMap.needsUpdate = true; g(l, SOLO, c); R.clear = limpia; color.setLocked(false); color.setMask(true); c.layers.disable(SOLO_SOMBRA); }; }

// ---------- el campo, la ciudad y la plaza ----------
// rejas, puertas y balcones: de cerca enteros, y de lejos simples, como lod() y repartir() en visor.js
const LODS = []; function lod(cerca, lejos, M, n, radio, lejisimos, medio) { const arma = T => (T || []).map(([g, m, s]) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = !!s; o.receiveShadow = true; o.count = 0; o.matrixAutoUpdate = false; esc.add(o); return porVista(o); }), q = { a: arma(cerca), b: arma(lejos), c: arma(lejisimos), M, n, radio, medio }; LODS.push(q); return q.a; }
function repartir(c) { const hay = Math.hypot(c.x, c.z) < 1100; for (const l of LODS) { for (const o of [...l.a, ...l.b, ...l.c]) o.visible = hay; if (hay) porDistancia(l.M, l.n, c, l.c.length ? [{ L: l.a, hasta: l.radio }, { L: l.b, hasta: l.medio }, { L: l.c, hasta: 0 }] : l.b.length ? [{ L: l.a, hasta: l.radio }, { L: l.b, hasta: 0 }] : [{ L: l.a, hasta: l.radio }], 5); } CIU?.reparte(c); sucio = true; }
const fallas = [], falla = t => { fallas.push(t); console.warn(t); }, conFina = (s, f) => { s.userData.hacer = f; return s; }, afina = () => esc.traverse(o => { if (o.isMesh && o.material?.userData?.hacer) o.material = o.material.userData.fino ??= o.material.userData.hacer(); });
const CIU = PELADO ? null : await ponerCiudad({ esc, materia, tono: TONO[2], plantados: [], cambia: () => { sucio = true; } }), OE = PELADO ? null : await ponerOeste({ esc, falla, fondos: CIU.fondos }); if (OE) OE.G.visible = true;
if (!PELADO) { const { scene } = await new GLTFLoader().parseAsync(await (await fetch(SITIO + 'mundo/plaza/plaza.glb')).arrayBuffer(), ''), PZ = {}, INS = await (await fetch(SITIO + 'mundo/plaza/piezas.json')).json(), cache = {}, sacar = [], tono = Object.fromEntries(FUENTES.map(f => [f[0], TONO[f[2]]])); scene.updateMatrixWorld(true); pasaje(scene);
  const RUINA = { recova: .15, cabildo: .5, catedral: .7, iglesias: .75, fuerte: .8 }, MENUDO = /^(mercado__(?!ladrillo|teja)|.*__(urna|hierro|bronce|tela|fruta|cuero|paja|cal_cupula|madera))/; // como en levanta(), en visor.js
  const plana = o => { const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), w = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, i * 3); } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setIndex(g.index); return r; };
  scene.traverse(o => { if (!o.isMesh) return; const [ed, mt] = (o.name.includes('__') ? o.name : o.parent.name).split('__'); if (ed === 'costa') return void sacar.push(o); if (ed.startsWith('pz_')) { (PZ[ed.slice(3)] ??= []).push([plana(o), cache['pz' + mt] ??= materia(o.material.name, o.material.color, TONO[2]), o.material.name]); return void sacar.push(o); }
    const n = o.material.name || mt, horno = !!o.geometry.attributes.uv && !MENUDO.test(`${ed}__${n}`), color = o.material.color; separaMalla(o, ed, n); o.geometry = conDatos(o.geometry, color, tono[ed] || '#888', RUINA[ed] ?? 1, n); o.material = cache[claseDe(n) + horno] ??= materia(n, new THREE.Color(1, 1, 1), '#888', { junta: 1, vertexColors: true }, horno); o.castShadow = o.receiveShadow = true; }); for (const o of sacar) o.removeFromParent(); scene.add(CIU.grupo); esc.add(scene);
  ponerPiezas(PZ, INS, CIU.piezas, lod, { materia, acomoda: CIU.acomoda });
  juntar(scene); }
{ const cortes = (a, b, p, far) => { const v = []; for (let k = far; k > 8; k /= 1.45) v.push(a - k); for (let x = a; x <= b; x += p) v.push(x); for (let k = 8; k < far; k *= 1.45) v.push(b + k); return v.sort((m, n) => m - n); }, X = cortes(GRILLA.x0, GRILLA.x1, GRILLA.p, 8), Z = cortes(GRILLA.z0, GRILLA.z1, GRILLA.p, 8), nx = X.length, nz = Z.length, P = new Float32Array(nx * nz * 3), I = new Uint32Array((nx - 1) * (nz - 1) * 6); let k = 0; // el piso de la plaza, como terreno() en visor.js
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { P[k++] = X[i]; P[k++] = suelo(X[i], Z[j]); P[k++] = Z[j]; } k = 0; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; for (const q of [a, a + nx, a + 1, a + 1, a + nx, a + nx + 1]) I[k++] = q; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); const o = new THREE.Mesh(g, materiaSuelo(null, usoDeLaPlaza(CIU?.fondos || { fijos: [], troncos: [] }))); o.receiveShadow = true; esc.add(o); }
hacerRio(esc, conFina);

// ---------- la gente y el puerto ----------
const lienzo = (w, h, f) => { const c = new OffscreenCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, V = await cargarVida({ materiaGente, animaEnPlaca, tGente, sol: haciaSol, madera: (m, x) => materia(m.name === 'cuero' ? 'tela' : m.name, m.color, '#d39a2c', x) }); esc.add(V.grupo); V.probador();
const bote = (await ponerBarcos(esc, materia, [])).bote, { carretilla } = await ponerPlaya(esc, { materia, materiaGente, lod, lienzo, fijos: [], V }), PUERTO = ponerPuerto({ esc, V, materia, materiaGente, carretilla, bote, fijos: [] });
PUERTO.adelanta(num('seg', 0));
const ESPUMA = ponerEspuma(R), TOCAN = [espumaBarcos, PUERTO.espuma], QUIEN = { x: 0, z: 0 }; // lo que toca el agua

// ---------- uno ----------
const P = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, pit: 0 }, teclas = new Set(); let toca = null;
function ve(deLaDireccion) { const [, x, z, tx, tz, pit] = LUGARES[C.v], n = (k, v) => deLaDireccion ? num(k, v) : v; Object.assign(P, { x: n('x', x), z: n('z', z), vx: 0, vz: 0 }); P.yaw = n('yaw', Math.atan2(P.x - tx, P.z - tz)); P.pit = n('pit', pit); avisa(); }
const gira = (a, b) => { P.yaw -= a * .0023; P.pit = clamp(P.pit - b * .0023, -1.45, 1.45); };
function avisa() { $('aviso').hidden = document.pointerLockElement === LZ || $('panel').hidden; $('mira').hidden = document.pointerLockElement !== LZ; }
addEventListener('keydown', e => { if (e.repeat || e.target.matches?.('input') && e.code.startsWith('Arrow')) return; if (e.code === 'KeyH') { $('panel').hidden = !$('panel').hidden; avisa(); } teclas.add(e.code); }); addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear());
LZ.addEventListener('pointerdown', e => { toca = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { toca = null; }); LZ.addEventListener('click', () => { if (document.pointerLockElement) return; document.activeElement?.blur?.(); LZ.requestPointerLock()?.catch?.(() => { }); }); document.addEventListener('pointerlockchange', () => { toca = null; avisa(); });
addEventListener('pointermove', e => { if (document.pointerLockElement === LZ) gira(e.movementX, e.movementY); else if (toca) { gira(toca[0] - e.clientX, toca[1] - e.clientY); toca[0] = e.clientX; toca[1] = e.clientY; } });
const Te = (a, b) => +(teclas.has(a) || teclas.has(b));
function camina(dt) { const ad = Te('KeyW', 'ArrowUp') - Te('KeyS', 'ArrowDown'), la = Te('KeyD', 'ArrowRight') - Te('KeyA', 'ArrowLeft'), l = Math.hypot(ad, la) || 1, v = Te('ShiftLeft', 'ShiftRight') ? CORRO : ANDA, s = Math.sin(P.yaw), c = Math.cos(P.yaw), qx = (la * c - ad * s) / l * v, qz = (-la * s - ad * c) / l * v, k = 1 - Math.exp(-dt * 10); P.vx += (qx - P.vx) * k; P.vz += (qz - P.vz) * k;
  const X = P.x + P.vx * dt, Z = P.z + P.vz * dt; if (Z > 186 && Z < 322 || Math.abs(Z - 254) < Math.abs(P.z - 254)) { P.x = X; P.z = Z; } cam.position.set(P.x, URLP.has('y') ? num('y', 0) : pisoTosca(P.x, P.z) + OJOS, P.z); cam.rotation.set(P.pit, P.yaw, 0, 'YXZ'); cam.updateMatrixWorld(); }

// ---------- el panel ----------
const boton = (padre, texto, hace) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => { hace(); pinta(); b.blur(); }; padre.append(b); return b; }, ELIGE = [];
for (const v in LUGARES) ELIGE.push(['v', v, boton($('lugares'), LUGARES[v][0], () => { C.v = v; ve(); })]); for (const v in HORAS) ELIGE.push(['hora', v, boton($('horas'), HORAS[v][0], () => { C.hora = v; luz(); })]); for (const [v, t] of [[0, 'Quieto'], [1, 'Normal'], [3, 'x3'], [8, 'x8']]) ELIGE.push(['ritmo', v, boton($('ritmo'), t, () => { C.ritmo = v; })]);
function pinta() { for (const [k, v, b] of ELIGE) b.setAttribute('aria-pressed', C[k] === v); const q = new URLSearchParams(location.search); for (const k in ENTRADA) if (C[k] === ENTRADA[k]) q.delete(k); else q.set(k, C[k]); history.replaceState(null, '', q.size ? '?' + q : location.pathname); }
const filas = ['Cuadros por segundo', 'Las cuentas del puerto', 'Triángulos del cuadro', 'Dibujos'].map(n => { const r = $('datos').insertRow(); r.insertCell().textContent = n; return r.insertCell(); }); let cuadros = 0, ms = 0, desde = performance.now();
function datos(ahora) { const c = (x, n) => x.toFixed(n).replace('.', ','); [c(cuadros * 1000 / (ahora - desde), 0), c(ms / cuadros, 2) + ' ms', R.info.render.triangles.toLocaleString('es-AR'), R.info.render.calls].forEach((x, i) => { filas[i].textContent = x; }); cuadros = ms = 0; desde = ahora; }

// ---------- cada cuadro ----------
const talla = () => { R.setPixelRatio(Math.min(devicePixelRatio, A.puntos)); R.setSize(innerWidth, innerHeight); IMG.mide(LZ.width, LZ.height); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); dondeSombra.x = 1e9; }; addEventListener('resize', talla); talla();
let reloj = 0; function cuadro(dt) { reloj += dt; camina(dt); mirar(cam, LZ.height); const t0 = performance.now(); PUERTO.cuadro(dt, cam.position, false); ms += performance.now() - t0; V.actualiza(dt, cam.position, 0, reloj * 1000); QUIEN.x = P.x; QUIEN.z = P.z; ESPUMA.cuadro(dt, cam, V, pisoTosca(P.x, P.z) < -8.3 ? QUIEN : null, TOCAN); }
let vistos = 0, ux = 1e9, uz = 1e9; function afinaSiFalta() { if (!OE) return; let n = 0; for (const g of Object.values(OE.grupos)) n += g.children.length; if (n !== vistos) { vistos = n; afina(); } }
function dibuja(dt) { U.t.value = IMG.t.value = reloj; mirar(cam, LZ.height); if (OE?.cuadro(cam, LZ.height, dt)) sucio = true; trabaja(); afinaSiFalta(); EST.corre(); if ((cam.position.x - ux) ** 2 + (cam.position.z - uz) ** 2 > 25) { ux = cam.position.x; uz = cam.position.z; repartir(cam.position); } sombra(); mueveRio(R, reloj, dt, cam); R.info.reset(); R.shadowMap.needsUpdate = true; recorta(); repasa(); IMG.escena(); if (IMG.hayContacto) IMG.sombra(); IMG.final(); }
const mallas = () => { const S = []; esc.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) S.push([o, m]); if (o.customDepthMaterial) S.push([o, o.customDepthMaterial]); }); return S; };
ve(true); await luz(); pinta(); cuadro(.016); repartir(cam.position); await CIU?.torcidas.listas(); mirar(cam, LZ.height); OE?.cuadro(cam, LZ.height, 0); await fotosListas(); afina(); await EST.prepara(mallas()); do { cuadro(0); dibuja(0); await espera(20); } while (EST.cuantos()); await fotosListas(); $('carga').remove(); $('panel').hidden = URLP.has('limpio'); avisa();
let va0 = performance.now(), suelto = true; globalThis.PROTO = { lista: true, PUERTO, V, P, C, U, R, esc, cam, teclas, fallas, ve, luz, cuadro, dibuja, get suelto() { return suelto; }, set suelto(v) { suelto = v; } }; // para las pruebas: con suelto en false, el tiempo lo lleva la prueba llamando a cuadro(dt)
R.setAnimationLoop(ahora => { const dt = clamp((ahora - va0) / 1000, 0, .05); va0 = ahora; if (suelto) { for (let i = 1; i < C.ritmo; i++) PUERTO.cuadro(dt, cam.position, false); cuadro(C.ritmo ? dt : 0); } dibuja(suelto ? dt : 0); cuadros++; if (ahora - desde > 400) datos(ahora); });
