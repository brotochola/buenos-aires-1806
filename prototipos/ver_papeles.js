// Los papeles de la calle en las paredes del juego, dia por dia. Las casas, la plaza, el piso, la luz y la imagen final son los del juego; los papeles, los de mundo/papeles/.
// En la direccion queda lo que se elige: ?dia=10&v=cabildo&hora=manana. Ademas: &x=&z=&yaw=&pit=&ojo=1.62 para pararse en otro lado, &lee=armas para abrir uno, y &limpio para sacar el panel
import * as THREE from '../src/lib/three.js';
import { GLTFLoader } from '../src/lib/three.js';
import { ponerOeste } from '../mundo/oeste/oeste.js';
import { ponerTiendas } from '../mundo/tiendas/tiendas.js';
import { conTiendas } from '../mundo/tiendas/lugares.js';
import { ponerCiudad } from '../mundo/ciudad/ciudad.js';
import { ponerPiezas } from '../mundo/plaza/piezas.js';
import { materia, U, RUIDO, tRuido, fotosListas } from '../src/dibujo/materia.js';
import { mirar, recorta, SOLO_SOMBRA, soloLoQueSeVe } from '../src/dibujo/recorte.js';
import { repasa, atajo } from '../src/dibujo/juntar.js';
import { trabaja, obras } from '../src/dibujo/detalle.js';
import { ponerImagen } from '../src/dibujo/imagen.js';
import { ponerEstreno } from '../src/dibujo/estreno.js';
import { A } from '../src/ajustes.js';
import { suave, clamp } from '../src/datos.js';
import { suelo, piso } from '../src/terreno.js';
import { SITIO } from '../src/rutas.js';

import { ponerPapeles } from '../mundo/papeles/papeles.js';
import { ponerLector } from '../mundo/papeles/lector.js';
import { ponerCabildo, pideCabildo } from '../mundo/cabildo/cabildo.js';
import { PAPELES } from '../mundo/papeles/textos.js';

const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search), num = (k, d) => URLP.has(k) && isFinite(+URLP.get(k)) ? +URLP.get(k) : d, espera = ms => new Promise(r => setTimeout(r, ms));
const HORAS = { manana: ['Mañana', 8.8, 1.75, 1.42], atardecer: ['Atardecer', 16.9, 1.9, 1.75] }; // hora, CIELO (visor.js) y cuanto se aclara la imagen
// los dias en que cambia algo en las paredes. El 0 es el miercoles 18 de junio de 1806
const DIAS = [[0, 'Llegás a la ciudad. Faltan siete días para el desembarco'], [7, 'Los ingleses desembarcan en Quilmes'], [10, 'Beresford ya gobierna desde el Fuerte'], [12, ''], [14, ''], [17, 'Llega el tesoro traído de Luján'], [19, ''], [31, ''], [47, ''], [55, 'La Reconquista: se arrancan los papeles ingleses'], [68, ''], [70, '']], SEM = ['Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo', 'Lunes', 'Martes'], ULTIMO = 74;
const fecha = d => { const n = 18 + d, [m, q] = n <= 30 ? ['junio', n] : n <= 61 ? ['julio', n - 30] : ['agosto', n - 61]; return `${SEM[d % 7]} ${q} de ${m} de 1806`; };
const C = { v: URLP.get('v') || 'cabildo', hora: HORAS[URLP.get('hora')] ? URLP.get('hora') : 'manana' }; let dia = clamp(Math.round(num('dia', 10)), 0, ULTIMO);

// ---------- como el juego ----------
const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }), LZ = R.domElement; R.info.autoReset = false; document.body.prepend(LZ); atajo(R.getContext());
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.AgXToneMapping;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .15, 6000), IMG = ponerImagen(R, esc, cam, A.bordes); IMG.contacto(!!A.ocl, A.oclRadio, A.oclMuestras, A.oclFuerza / 100); soloLoQueSeVe(esc);
const EST = ponerEstreno(R, esc, cam, IMG.lienzo, { luego: sombra => { if (sombra) R.shadowMap.needsUpdate = true; } });
{ const g = R.shadowMap.render.bind(R.shadowMap); R.shadowMap.render = (l, s, c) => { c.layers.enable(SOLO_SOMBRA); g(l, s, c); c.layers.disable(SOLO_SOMBRA); }; }

// ---------- la luz: las mismas cuentas que luz(), en visor.js ----------
const sol = new THREE.DirectionalLight(), cielo = new THREE.HemisphereLight(), haciaSol = new THREE.Vector3(), ABIERTO = await fetch(SITIO + 'recursos/tex/luz.json').then(r => r.json()); sol.castShadow = true; sol.shadow.mapSize.setScalar(A.sombraMapa); sol.shadow.bias = -.00012; sol.shadow.normalBias = .03; esc.add(sol, sol.target, cielo);
const ceni = new THREE.Color(), hor = new THREE.Color(), luzC = new THREE.Color(), domo = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { dir: { value: haciaSol }, ceni: { value: ceni }, hor: { value: hor }, luz: { value: luzC }, tRuido }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 dir,ceni,hor,luz;${RUIDO}void main(){vec3 n=normalize(d);float s=max(dot(n,dir),0.);vec3 c=mix(hor,ceni,pow(max(n.y,0.),.5))+luz*(pow(s,6.)*.18+pow(s,60.)*.35);if(n.y>.01){vec2 q=n.xz/(n.y+.16)*1.25;float m=fbm(q+fb3(q*2.3+7.)*.09)*.78+fbm(q*3.7)*.22;c=mix(c,hor*1.15+luz*.22,smoothstep(.46,.72,m)*.55*smoothstep(.01,.16,n.y));}gl_FragColor=vec4(c,1.);}` }));
domo.onBeforeRender = () => { domo.position.copy(cam.position); domo.updateMatrixWorld(); }; domo.renderOrder = -10; domo.frustumCulled = false; const solo = new THREE.Scene(), pm = new THREE.PMREMGenerator(R);
function luz() {
  const [, hora, CIELO, clara] = HORAS[C.hora], br = .19, lat = -34.6 * Math.PI / 180, dec = 15 * Math.PI / 180, H = (hora - 12) * 15 * Math.PI / 180, sn = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), n = Math.sin(dec) - sn * Math.sin(lat), e = -Math.cos(dec) * Math.sin(H) * Math.cos(lat), l = Math.hypot(n, e), ce = Math.sqrt(1 - sn * sn);
  const mezcla = (o, a, b, t) => o.set(a).lerp(new THREE.Color(b), t), dia = suave(.02, .42, sn); haciaSol.set(n / l * ce, sn, e / l * ce).normalize(); mezcla(luzC, '#ff9a55', '#ffeccd', suave(0, .46, sn)); mezcla(ceni, '#4f7ab4', '#2763b0', dia).lerp(new THREE.Color('#b9b6ac'), br * .75); mezcla(hor, '#a8aab2', '#a9c0d6', dia).lerp(new THREE.Color('#cfc7b8'), br * .7);
  sol.color.copy(luzC); sol.intensity = THREE.MathUtils.lerp(3.6, 7.4, dia) * (1 - br * .55); cielo.color.copy(ceni).lerp(hor, .5); cielo.groundColor.set('#7a5b40'); cielo.intensity = .06 + br * .5; esc.fog = new THREE.FogExp2(hor.clone().multiplyScalar(.92), .00045 + br * br * .016);
  U.sol.value.copy(haciaSol); U.solC.value.copy(luzC); U.barro.value = .42; U.lAb.value.setRGB(...ABIERTO[C.hora].abierto).multiplyScalar(CIELO); R.toneMappingExposure = clara;
  solo.add(domo); esc.environment?.dispose(); esc.environment = pm.fromScene(solo, 0, .1, 5000).texture; esc.environmentIntensity = .42 + br * .4; esc.add(domo); dondeSombra.x = 1e9;
}
const dondeSombra = new THREE.Vector3(1e9, 0, 0); function sombra() {
  const r = A.sombraLejos, c = cam.position; if (dondeSombra.distanceTo(c) < r * .22) return; dondeSombra.copy(c); const f = cam.getWorldDirection(new THREE.Vector3()).setY(0), m = c.clone().addScaledVector(f, r * .55), p = 2 * r / A.sombraMapa, a = new THREE.Vector3(0, 1, 0).cross(haciaSol).normalize(), b = haciaSol.clone().cross(a), da = m.dot(a), db = m.dot(b);
  m.addScaledVector(a, Math.round(da / p) * p - da).addScaledVector(b, Math.round(db / p) * p - db); sol.target.position.copy(m); sol.position.copy(m).addScaledVector(haciaSol, 420); Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 60, far: 800 }); sol.shadow.camera.updateProjectionMatrix(); sol.target.updateMatrixWorld(); R.shadowMap.needsUpdate = true;
}

// ---------- el campo del juego: de ahi salen el piso y el horizonte ----------
const fallas = [], OE = await ponerOeste({ esc, falla: t => { fallas.push(t); console.warn(t); } }); OE.G.visible = true;
const afina = () => esc.traverse(o => { if (o.isMesh && o.material?.userData?.hacer) o.material = o.material.userData.fino ??= o.material.userData.hacer(); });

// ---------- las casas y los papeles ----------
const TONO_ = '#b8452a', mapa = conTiendas(await (await fetch(SITIO + 'mundo/mapa/mapa.json')).json(), await (await fetch(SITIO + 'mundo/tiendas/lugares.json')).json());
const CIU = await ponerCiudad({ esc, materia, tono: TONO_, plantados: [], mapa, cambia: () => { R.shadowMap.needsUpdate = true; } }), TI = await ponerTiendas({ esc, lugares: CIU.piezas, acomoda: CIU.acomoda }), PA = await ponerPapeles({ esc }), LE = ponerLector(() => teclas.clear());

// ---------- rejas, puertas, balcones y remates: una lista corrida con la pared y otra derecha ----------
const PIEZAS = new THREE.Group(); esc.add(PIEZAS);
{ const { scene } = await new GLTFLoader().parseAsync(await (await fetch(SITIO + 'mundo/plaza/plaza.glb')).arrayBuffer(), ''), PZ = {}, hechos = {}; scene.updateMatrixWorld(true);
  const plana = o => { const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), w = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, i * 3); }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setIndex(g.index); return r; }; // como en visor.js: el archivo trae los puntos en enteros, y si se los mueve ahi mismo se cortan
  scene.traverse(o => { if (!o.isMesh) return; const [ed, mt] = (o.name.includes('__') ? o.name : o.parent.name).split('__'); if (!ed.startsWith('pz_')) { const m = new THREE.Mesh(plana(o), hechos[mt] ??= materia(o.material.name, o.material.color, TONO_)); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; PIEZAS.add(m); return; } if (ed.startsWith('pz_')) (PZ[ed.slice(3)] ??= []).push([plana(o), hechos[mt] ??= materia(o.material.name, o.material.color, TONO_), o.material.name]); });
  const L = {}, INS = await (await fetch(SITIO + 'mundo/plaza/piezas.json')).json(); for (const k in INS) L[k] = [...INS[k]]; for (const k in CIU.piezas) L[k] = [...(L[k] || []), ...CIU.piezas[k].filter(l => Math.hypot(l[0], l[2]) < 620)];
  ponerPiezas(PZ, {}, L, (cerca, lejos, M, n) => { const va = [[], []]; for (let i = 0; i < n; i++) { M[i * 16 + 3] = M[i * 16 + 7] = M[i * 16 + 11] = 0; va[lejos && Math.hypot(M[i * 16 + 12], M[i * 16 + 14]) > 420 ? 1 : 0].push(i); }
    va.forEach((I, q) => { if (I.length) for (const [g, m, s] of q ? lejos : cerca) { const o = new THREE.InstancedMesh(g, m, I.length); I.forEach((i, j) => { for (let e = 0; e < 16; e++) o.instanceMatrix.array[j * 16 + e] = M[i * 16 + e]; }); o.frustumCulled = false; o.castShadow = !!s; o.receiveShadow = true; o.matrixAutoUpdate = false; PIEZAS.add(o); } }); }, { materia, acomoda: CIU.acomoda }); }

// ---------- el Cabildo y el piso de la plaza ----------
await ponerCabildo({ pedido: pideCabildo(), escena: esc, tono: '#c9a06a', halo: () => new THREE.Group(), estrena: async g => g, falla: t => fallas.push(t), gente: async () => { } }).catch(e => { fallas.push('cabildo: ' + e.message); console.warn('cabildo', e.message); });
{ const q = 2.4, x0 = -330, z0 = -290, nx = 276, nz = 260, P = new Float32Array(nx * nz * 3), I = new Uint32Array((nx - 1) * (nz - 1) * 6); let k = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * q, z = z0 + j * q; P[k++] = x; P[k++] = suelo(x, z) - .004; P[k++] = z; } k = 0; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + nx; I[k++] = a; I[k++] = b; I[k++] = a + 1; I[k++] = a + 1; I[k++] = b; I[k++] = b + 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); const m = new THREE.Mesh(g, materia('tierra', new THREE.Color(.34, .23, .14), TONO_)); m.receiveShadow = true; m.matrixAutoUpdate = false; esc.add(m); }

// ---------- el panel ----------
// un lugar de cada clase: uno se para a 1,1 m del papel
const VISTAS = {}, frente = (n, d = 1.15) => { let x = PA.X[n] + PA.MX[n] * d; const z = PA.Z[n] + PA.MZ[n] * d; if (PA.filas[n][1] === 'fuerte') x = clamp(x, 7.5, 10.4); /* en el Fuerte se pisa el puente: al costado esta el foso */ return [x, z, Math.atan2(x - PA.X[n], z - PA.Z[n]), -.02]; }, NOMBRES = { cabildo: 'Cabildo', fuerte: 'Fuerte', merced: 'La Merced', 'plaza-chica': 'Recova', aduana: 'Aduana', escalada: 'Altos de Escalada', esquina: 'Una esquina', pulperia: 'Una pulpería' };
for (const k in NOMBRES) VISTAS[k] = [NOMBRES[k], 0, 0, 0, 0]; if (!VISTAS[C.v]) C.v = 'cabildo';
function acomodaVistas() { for (const k in NOMBRES) { let n = -1; for (let i = 0; i < PA.N; i++) if (PA.filas[i][1] === k && PA.visto[i] && (n < 0 || PA.filas[i][8] > PA.filas[n][8] && PA.filas[i][8] <= dia)) n = i; VISTAS[k].n = n; if (n < 0) n = PA.filas.findIndex(f => f[1] === k); VISTAS[k].splice(1, 4, ...frente(n)); } }
function ponDia(d) { dia = clamp(d, 0, ULTIMO); PA.ponDia(dia); acomodaVistas(); usa(); }
function pasa(s) { const L = DIAS.map(d => d[0]), q = s > 0 ? L.find(d => d > dia) : L.findLast(d => d < dia); if (q !== undefined) ponDia(q); }
function usa() { $('fecha').textContent = fecha(dia); $('pasa').textContent = DIAS.findLast(d => d[0] <= dia && d[1])?.[1] ?? ''; $('dia').value = dia; const H = PAPELES.filter(p => dia >= p.desde && dia < p.hasta); $('hay').replaceChildren(...H.map(p => { const b = document.createElement('button'); b.textContent = p.n; b.onclick = () => { b.blur(); ve(p.id); }; if (p.desde === dia) b.classList.add('nuevo'); return b; }));
  for (const b of document.querySelectorAll('.opciones button')) { b.setAttribute('aria-pressed', b.dataset.v === C[b.parentNode.id === 'horas' ? 'hora' : 'v']); if (b.parentNode.id === 'lugares') b.disabled = VISTAS[b.dataset.v].n < 0; } const q = new URLSearchParams(location.search); for (const k of ['v', 'hora']) q.set(k, C[k]); q.set('dia', dia); history.replaceState(null, '', '?' + q); }
function ve(id) { const n = PA.filas.findIndex((f, i) => f[0] === id && PA.visto[i]); if (n < 0) return; C.v = PA.filas[n][1]; const [x, z, yaw, pit] = frente(n, .8); Object.assign(YO, { x, z, yaw, pit }); usa(); }
for (const [id, L, k, hace] of [['lugares', VISTAS, 'v', () => va()], ['horas', HORAS, 'hora', () => luz()]]) $(id).replaceChildren(...Object.entries(L).map(([v, [n]]) => { const b = document.createElement('button'); b.textContent = n; b.dataset.v = v; b.onclick = () => { C[k] = v; hace(); usa(); b.blur(); }; return b; }));
$('dia').max = ULTIMO; $('dia').oninput = e => ponDia(+e.target.value); $('dia').onchange = e => e.target.blur(); $('antes').onclick = () => { pasa(-1); $('antes').blur(); }; $('despues').onclick = () => { pasa(1); $('despues').blur(); };
// el papel que se tiene delante
const DIR = new THREE.Vector3(); let hay = -1; function mira() { cam.getWorldDirection(DIR); const n = LE.abierto() ? -1 : PA.delante(cam.position.x, cam.position.y, cam.position.z, DIR.x, DIR.y, DIR.z); if (n === hay) return; hay = n; $('leer').hidden = n < 0; if (n >= 0) $('leer').textContent = 'E  Leer: ' + PA.papel(n).n; }
function lee(n = hay) { if (n >= 0 && !LE.abierto()) LE.abrir(PA.papel(n), PA.lugar(n)); } $('leer').onclick = () => lee();

// ---------- caminar y mirar ----------
const YO = { x: 0, z: 0, yaw: 0, pit: 0, ojo: num('ojo', 1.62) }, teclas = new Set(); let agarra = null;
function va(deLaDireccion) { const [, x, z, yaw, pit] = VISTAS[C.v], n = (k, v) => deLaDireccion ? num(k, v) : v; Object.assign(YO, { x: n('x', x), z: n('z', z), yaw: n('yaw', yaw), pit: n('pit', pit) }); }
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.code.startsWith('Arrow')) return; if (e.code === 'KeyE' && !e.repeat) lee(); if (e.code === 'Comma') pasa(-1); if (e.code === 'Period') pasa(1); if (e.code === 'KeyH' && !e.repeat) $('panel').hidden = !$('panel').hidden; teclas.add(e.code); }); addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear());
LZ.addEventListener('pointerdown', e => { document.activeElement?.blur(); agarra = [e.clientX, e.clientY]; LZ.setPointerCapture(e.pointerId); }); LZ.addEventListener('pointerup', () => { agarra = null; });
LZ.addEventListener('pointermove', e => { if (!agarra) return; YO.yaw += (e.clientX - agarra[0]) * .004; YO.pit = clamp(YO.pit + (e.clientY - agarra[1]) * .004, -1.5, 1.2); agarra = [e.clientX, e.clientY]; });
function camina(dt) { const T = (a, b) => +(teclas.has(a) || teclas.has(b)), ad = T('KeyW', 'ArrowUp') - T('KeyS', 'ArrowDown'), la = T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft'), v = (T('ShiftLeft', 'ShiftRight') ? 8 : 2) * dt / (Math.hypot(ad, la) || 1), s = Math.sin(YO.yaw), c = Math.cos(YO.yaw); YO.x += (-s * ad + c * la) * v; YO.z += (-c * ad - s * la) * v; cam.position.set(YO.x, piso(YO.x, YO.z) + YO.ojo, YO.z); cam.rotation.set(YO.pit, YO.yaw, 0, 'YXZ'); }

// ---------- cada cuadro ----------
const talle = () => { R.setPixelRatio(Math.min(devicePixelRatio, A.puntos)); R.setSize(innerWidth, innerHeight); IMG.mide(LZ.width, LZ.height); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); dondeSombra.x = 1e9; }; addEventListener('resize', talle); talle();
let t = 0, vistos = 0; function afinaSiFalta() { let n = 0; for (const g of Object.values(OE.grupos)) n += g.children.length; if (n !== vistos) { vistos = n; afina(); } }
function dibuja(dt) { t += dt; U.t.value = IMG.t.value = num('t', t); camina(dt); cam.updateMatrixWorld(); if (TI.reparte(cam.position.x, cam.position.z, false)) R.shadowMap.needsUpdate = true; mirar(cam, LZ.height); if (OE.cuadro(cam, LZ.height, dt)) R.shadowMap.needsUpdate = true; trabaja(); afinaSiFalta(); EST.corre(); CIU.reparte(cam.position); TI.reparte(cam.position.x, cam.position.z, false); mira(); sombra(); R.info.reset(); recorta(); repasa(); if (globalThis.PROTO?.mide) return; /* apoyar.mjs solo quiere las casas en su lugar */ IMG.escena(); if (IMG.hayContacto) IMG.sombra(); IMG.final(); }
const mallas = () => { const L = []; esc.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) L.push([o, m]); if (o.customDepthMaterial) L.push([o, o.customDepthMaterial]); }); return L; };
ponDia(dia); va(true); luz(); camina(0); CIU.reparte(cam.position); await CIU.torcidas.listas(); mirar(cam, LZ.height); OE.cuadro(cam, LZ.height, 0); await fotosListas(); afinaSiFalta(); await EST.prepara(mallas()); do { dibuja(0); await espera(20); } while (EST.cuantos()); await fotosListas(); $('carga').remove(); $('panel').hidden = URLP.has('limpio');
if (URLP.has('lee')) lee(PA.filas.findIndex(f => f[0] === URLP.get('lee'))); let antes = performance.now(), dato = antes, cuadros = 0; globalThis.PROTO = { lista: true, OE, esc, YO, C, U, R, cam, CIU, fallas, usa, va, luz, dibuja, obras, falta: EST.cuantos, TI, VISTAS, PA, LE, ponDia, lee, frente };
R.setAnimationLoop(ahora => { const dt = clamp((ahora - antes) / 1000, 0, .1); antes = ahora; dibuja(dt); cuadros++; if (ahora - dato < 500) return; const n = x => Math.round(x).toLocaleString('es-AR'); $('datos').innerHTML = `<tr><td>Cuadros por segundo</td><td>${n(cuadros * 1000 / (ahora - dato))}</td></tr><tr><td>Triángulos de todo el cuadro</td><td>${n(R.info.render.triangles)}</td></tr>`; dato = ahora; cuadros = 0; });
