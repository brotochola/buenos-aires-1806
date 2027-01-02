// Los negocios de la ciudad, uno de cada uno, en dos cuadras del juego, para verlos antes de repartirlos. Las casas, el piso, la luz y la imagen final son los del juego; los negocios, los de mundo/tiendas/.
// Lo que pone un negocio en una casa es un solo dato, tienda, en la casa del mapa: aca se escribe en la copia que usa la pagina (NEGOCIOS). El mapa del juego no cambia.
// En la direccion queda lo que se elige: ?v=telas&hora=manana&letreros=1. Ademas: &x=76&z=-420&yaw=0&pit=0&ojo=1.62 para pararse en otro lado, y &limpio para sacar el panel
import * as THREE from '../src/lib/three.js';
import { GLTFLoader } from '../src/lib/three.js';
import { ponerOeste } from '../mundo/oeste/oeste.js';
import { ponerTiendas } from '../mundo/tiendas/tiendas.js';
import { RUBROS } from '../mundo/tiendas/rubros.js';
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
import { suelo } from '../src/terreno.js';
import { SITIO } from '../src/rutas.js';
import { cargarVida } from '../mundo/vida/vida.js'; import { ponerEncargados } from '../mundo/tiendas/encargados.js'; import { adentro } from '../mundo/tiendas/adentro.js'; import { materiaGente, animaEnPlaca, tGente } from '../src/dibujo/materia.js';

const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search), num = (k, d) => URLP.has(k) && isFinite(+URLP.get(k)) ? +URLP.get(k) : d, espera = ms => new Promise(r => setTimeout(r, ms));
// la cuadra: la calle que corre entre z = -533 y z = -310, con el eje en x = 76,5. Un frente mira al norte y el otro al sur
const CALLE = { x: 76.5, z0: -533, z1: -310 }, lejosDeLaCalle = (x, z, r = 0) => Math.hypot(Math.max(0, Math.abs(x - CALLE.x) - r), Math.max(0, CALLE.z0 - z - r, z - r - CALLE.z1));
// en que casa va cada uno: el medio de la casa, en mapa.json
const NEGOCIOS = { pulperia: [60.4, -426], libreria: [61.4, -448.8], sombrereria: [56, -460], telas: [51.8, -472], barberia: [56.3, -483], almacen: [56.3, -495.7], botica: [86.9, -423.8], zapateria: [95.3, -451.2], ropa: [101.1, -467.4], plateria: [93.7, -481.8], talabarteria: [95.5, -495.7], cafe: [58.2, -339.6], pulperia_c: [52.7, -354.7], herreria: [59.2, -323], carpinteria: [97, -365.4], hojalateria: [101.2, -353], panaderia: [95, -342.2] };
const LUGARES = { calle: ['La cuadra', 79.5, -451, .55, .03] }; // los demas salen de donde quedo cada negocio
const HORAS = { manana: ['Mañana', 8.8, 1.75, 1.42], atardecer: ['Atardecer', 16.9, 1.9, 1.75] }; // hora, CIELO (visor.js) y cuanto se aclara la imagen
const C = { v: NEGOCIOS[URLP.get('v')] ? URLP.get('v') : 'calle', hora: HORAS[URLP.get('hora')] ? URLP.get('hora') : 'manana' };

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

// ---------- las casas ----------
const TONO_ = '#b8452a', mapa = await (await fetch(SITIO + 'mundo/mapa/mapa.json')).json(); for (const k in NEGOCIOS) { const [x, z] = NEGOCIOS[k], c = mapa.casas.find(c => Math.hypot(c.p[0] - x, c.p[1] - z) < 1); if (c) { c.tienda = k; c.letrero = k; } else fallas.push('sin casa: ' + k); }
const CIU = await ponerCiudad({ esc, materia, tono: TONO_, plantados: [], mapa, cambia: () => { R.shadowMap.needsUpdate = true; } }), TI = await ponerTiendas({ esc, lugares: CIU.piezas, acomoda: CIU.acomoda });
for (const k in NEGOCIOS) { const e = RUBROS[k].esquina, i = CIU.piezas['tienda_' + k + '_i'] ? '_i' : '', L = CIU.piezas['tienda_' + k + i]; if (!L) { fallas.push('no entro: ' + k); continue; } const [x, , z, g] = L[0], d = e ? 6.2 : 5.6, a = e ? g + (i ? .72 : -.72) : g + .34; LUGARES[k] = [RUBROS[k].n, x + Math.sin(a) * d, z + Math.cos(a) * d, a, .09]; }

// ---------- rejas, puertas, balcones y remates: una lista corrida con la pared y otra derecha ----------
const PIEZAS = new THREE.Group(); esc.add(PIEZAS);
{ const { scene } = await new GLTFLoader().parseAsync(await (await fetch(SITIO + 'mundo/plaza/plaza.glb')).arrayBuffer(), ''), PZ = {}, hechos = {}; scene.updateMatrixWorld(true);
  const plana = o => { const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), w = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, i * 3); }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setIndex(g.index); return r; }; // como en visor.js: el archivo trae los puntos en enteros, y si se los mueve ahi mismo se cortan
  scene.traverse(o => { if (!o.isMesh) return; const [ed, mt] = (o.name.includes('__') ? o.name : o.parent.name).split('__'); if (ed.startsWith('pz_')) (PZ[ed.slice(3)] ??= []).push([plana(o), hechos[mt] ??= materia(o.material.name, o.material.color, TONO_), o.material.name]); });
  const L = {}; for (const k in CIU.piezas) L[k] = CIU.piezas[k].filter(l => lejosDeLaCalle(l[0], l[2]) < 430);
  ponerPiezas(PZ, {}, L, (cerca, lejos, M, n) => { const va = [[], []]; for (let i = 0; i < n; i++) { M[i * 16 + 3] = M[i * 16 + 7] = M[i * 16 + 11] = 0; va[lejos && lejosDeLaCalle(M[i * 16 + 12], M[i * 16 + 14]) > 45 ? 1 : 0].push(i); }
    va.forEach((I, q) => { if (I.length) for (const [g, m, s] of q ? lejos : cerca) { const o = new THREE.InstancedMesh(g, m, I.length); I.forEach((i, j) => { for (let e = 0; e < 16; e++) o.instanceMatrix.array[j * 16 + e] = M[i * 16 + e]; }); o.frustumCulled = false; o.castShadow = !!s; o.receiveShadow = true; o.matrixAutoUpdate = false; PIEZAS.add(o); } }); }, { materia, acomoda: CIU.acomoda }); }

// ---------- los que atienden: los mismos del juego ----------
let ENC = null; { const lienzo = (w, h, f) => { const c = new OffscreenCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }, V = await cargarVida({ materiaGente, animaEnPlaca, tGente, madera: (m, x) => materia(m.name === 'cuero' ? 'tela' : m.name, m.color, '#d39a2c', x) }), g = new THREE.Group(); ENC = await ponerEncargados({ V, grupo: g, lienzo, negocios: TI.negocios, cede: () => 0 }); esc.add(g); }

// ---------- el panel ----------
let letreros = URLP.get('letreros') !== '0';
function usa() { TI.letreros.visible = letreros; R.shadowMap.needsUpdate = true; $('letreros').textContent = letreros ? 'Sacar los letreros' : 'Poner letreros'; $('letreros').setAttribute('aria-pressed', letreros); for (const b of document.querySelectorAll('.opciones button')) b.setAttribute('aria-pressed', b.dataset.v === C[b.parentNode.id === 'horas' ? 'hora' : 'v']);
  const f = RUBROS[C.v]; $('ficha').innerHTML = f ? `<b>${f.n}</b>${f.ve} ${{ parte: 'Una parte es dato y otra, supuesto.', supuesto: 'Es supuesto.' }[f.q]}` : '';
  const q = new URLSearchParams(location.search); for (const k of ['v', 'hora']) q.set(k, C[k]); q.set('letreros', +letreros); history.replaceState(null, '', '?' + q); }
for (const [id, L, k, hace] of [['lugares', LUGARES, 'v', () => va()], ['horas', HORAS, 'hora', () => luz()]]) $(id).replaceChildren(...Object.entries(L).map(([v, [n]]) => { const b = document.createElement('button'); b.textContent = n; b.dataset.v = v; b.onclick = () => { C[k] = v; hace(); usa(); b.blur(); }; return b; }));
// entrar: a un metro de la puerta, mirando al que atiende
const estaAdentro = () => { for (const k in NEGOCIOS) { const L = CIU.piezas['tienda_' + k] ?? CIU.piezas['tienda_' + k + '_i']; if (!L) continue; const [x, , z, g] = L[0], e = CIU.piezas['tienda_' + k] ? 1 : -1, a = YO.x - x, b = YO.z - z; if (adentro(k, (a * Math.cos(g) - b * Math.sin(g)) * e, a * Math.sin(g) + b * Math.cos(g))) return true; } return false; };
function entra() { if (C.v === 'calle' || estaAdentro()) { if (C.v === 'calle') C.v = 'telas'; else { va(); usa(); return; } } const i = CIU.piezas['tienda_' + C.v] ? 1 : -1, L = CIU.piezas['tienda_' + C.v + (i > 0 ? '' : '_i')][0], n = ENC.claves.findIndex(k => k.startsWith('t-' + C.v + '.')), [x, , z, g] = L, esq = RUBROS[C.v].esquina, lx = (esq ? 1.35 : 0) * i, lz = esq ? -1.35 : -.55; YO.x = x + lx * Math.cos(g) + lz * Math.sin(g); YO.z = z - lx * Math.sin(g) + lz * Math.cos(g); YO.yaw = Math.atan2(YO.x - ENC.lugar.X[n], YO.z - ENC.lugar.Z[n]); YO.pit = -.12; usa(); }
$('entrar').onclick = () => { entra(); $('entrar').blur(); };
const cambia = () => { letreros = !letreros; usa(); }; $('letreros').onclick = () => { cambia(); $('letreros').blur(); };

// ---------- caminar y mirar ----------
const YO = { x: 0, z: 0, yaw: 0, pit: 0, ojo: num('ojo', 1.62) }, teclas = new Set(); let agarra = null;
function va(deLaDireccion) { const [, x, z, yaw, pit] = LUGARES[C.v], n = (k, v) => deLaDireccion ? num(k, v) : v; Object.assign(YO, { x: n('x', x), z: n('z', z), yaw: n('yaw', yaw), pit: n('pit', pit) }); }
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.code.startsWith('Arrow')) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) cambia(); } if (e.code === 'KeyH' && !e.repeat) $('panel').hidden = !$('panel').hidden; teclas.add(e.code); }); addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear());
LZ.addEventListener('pointerdown', e => { document.activeElement?.blur(); agarra = [e.clientX, e.clientY]; LZ.setPointerCapture(e.pointerId); }); LZ.addEventListener('pointerup', () => { agarra = null; });
LZ.addEventListener('pointermove', e => { if (!agarra) return; YO.yaw += (e.clientX - agarra[0]) * .004; YO.pit = clamp(YO.pit + (e.clientY - agarra[1]) * .004, -1.5, 1.2); agarra = [e.clientX, e.clientY]; });
function camina(dt) { const T = (a, b) => +(teclas.has(a) || teclas.has(b)), ad = T('KeyW', 'ArrowUp') - T('KeyS', 'ArrowDown'), la = T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft'), v = (T('ShiftLeft', 'ShiftRight') ? 8 : 2) * dt / (Math.hypot(ad, la) || 1), s = Math.sin(YO.yaw), c = Math.cos(YO.yaw); YO.x += (-s * ad + c * la) * v; YO.z += (-c * ad - s * la) * v; cam.position.set(YO.x, suelo(YO.x, YO.z) + YO.ojo, YO.z); cam.rotation.set(YO.pit, YO.yaw, 0, 'YXZ'); }

// ---------- cada cuadro ----------
const talle = () => { R.setPixelRatio(Math.min(devicePixelRatio, A.puntos)); R.setSize(innerWidth, innerHeight); IMG.mide(LZ.width, LZ.height); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); dondeSombra.x = 1e9; }; addEventListener('resize', talle); talle();
let t = 0, vistos = 0; function afinaSiFalta() { let n = 0; for (const g of Object.values(OE.grupos)) n += g.children.length; if (n !== vistos) { vistos = n; afina(); } }
function dibuja(dt) { t += dt; U.t.value = IMG.t.value = num('t', t); camina(dt); cam.updateMatrixWorld(); if (TI.reparte(cam.position.x, cam.position.z, false)) R.shadowMap.needsUpdate = true; mirar(cam, LZ.height); if (OE.cuadro(cam, LZ.height, dt)) R.shadowMap.needsUpdate = true; trabaja(); afinaSiFalta(); EST.corre(); CIU.reparte(cam.position); TI.reparte(cam.position.x, cam.position.z, false); ENC?.cuadro(dt, cam.position, cam.position.x, cam.position.z, true); sombra(); R.info.reset(); recorta(); repasa(); IMG.escena(); if (IMG.hayContacto) IMG.sombra(); IMG.final(); }
const mallas = () => { const L = []; esc.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) L.push([o, m]); if (o.customDepthMaterial) L.push([o, o.customDepthMaterial]); }); return L; };
va(true); luz(); usa(); camina(0); CIU.reparte(cam.position); await CIU.torcidas.listas(); mirar(cam, LZ.height); OE.cuadro(cam, LZ.height, 0); await fotosListas(); afinaSiFalta(); await EST.prepara(mallas()); do { dibuja(0); await espera(20); } while (EST.cuantos()); await fotosListas(); $('carga').remove(); $('panel').hidden = URLP.has('limpio');
let antes = performance.now(), dato = antes, cuadros = 0; globalThis.PROTO = { lista: true, esc, YO, C, U, R, cam, CIU, fallas, usa, va, luz, dibuja, obras, falta: EST.cuantos, TI, LUGARES, ENC, entra };
R.setAnimationLoop(ahora => { const dt = clamp((ahora - antes) / 1000, 0, .1); antes = ahora; dibuja(dt); cuadros++; if (ahora - dato < 500) return; const n = x => Math.round(x).toLocaleString('es-AR'); $('datos').innerHTML = `<tr><td>Cuadros por segundo</td><td>${n(cuadros * 1000 / (ahora - dato))}</td></tr><tr><td>Triángulos de todo el cuadro</td><td>${n(R.info.render.triangles)}</td></tr>`; dato = ahora; cuadros = 0; });
