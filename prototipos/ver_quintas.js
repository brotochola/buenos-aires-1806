// Las quintas con las casas calcadas de nuevo del plano de c. 1800: que lugar, que medida y que forma tiene cada una. El campo, las casas y la luz son los del juego; no hay gente ni casas del centro.
// lugares.html usa este mismo archivo: ademas trae las casas del centro (centro.js) y muestra, de cada iglesia o plaza, como la dibujan tres planos.
// bajo.html tambien: el bajo entre el Retiro y los Recoletos.
// arboledas.html tambien: las calles de arboles.
// ?antes: con las casas de antes (antes/quintas.json, el datos.json del 1/1/2027). Ademas: ?v=esquina&hora=manana&x=&z=&yaw=&pit=&ojo= para pararse en otro lado, y &limpio para sacar el panel
const URLP = new URLSearchParams(location.search), QUE = document.body.dataset.que, SITIOS = QUE === 'lugares', BAJO = QUE === 'bajo', ARB = QUE === 'arboledas', PLANO = SITIOS || BAJO || ARB, ANTES = !PLANO && URLP.has('antes');
if (ANTES) { const pide = globalThis.fetch; globalThis.fetch = (u, o) => pide(String(u).endsWith('oeste/datos.json') ? new URL('antes/quintas.json', import.meta.url) : u, o); }
import * as THREE from '../src/lib/three.js';
import { materia, U, RUIDO, tRuido, fotosListas } from '../src/dibujo/materia.js';
import { mirar, recorta, SOLO_SOMBRA, soloLoQueSeVe } from '../src/dibujo/recorte.js';
import { repasa, atajo } from '../src/dibujo/juntar.js';
import { trabaja } from '../src/dibujo/detalle.js';
import { ponerImagen } from '../src/dibujo/imagen.js';
import { ponerEstreno } from '../src/dibujo/estreno.js';
import { A } from '../src/ajustes.js';
import { suave, clamp } from '../src/datos.js';
import { suelo } from '../src/terreno.js';
import { SITIO } from '../src/rutas.js';
const { ponerOeste } = await import('../mundo/oeste/oeste.js');

const $ = id => document.getElementById(id), num = (k, d) => URLP.has(k) && isFinite(+URLP.get(k)) ? +URLP.get(k) : d, espera = ms => new Promise(r => setTimeout(r, ms));
// nombre, x, z, giro, inclinacion, altura de los ojos
const LUGARES = SITIOS ? {
  telmo: ['San Telmo', -1379, 92, 0.3, 0.14, 2.2], monserrat: ['Plaza de Monserrat', -352, -806, .9, -.1, 7], 'monserrat-iglesia': ['Iglesia de Monserrat', -474, -968, -.75, .12, 2.2], concepcion: ['Plaza de la Concepción', -998, -930, 2.34, -0.14, 14], miguel: ['San Miguel', 208, -672, 2.07, 0.16, 2], capuchinas: ['Capuchinas', -206, -530, 0.88, 0.16, 2], nueva: ['Plaza Nueva', 458, -797, 2.05, -.12, 7],
  lorea: ['Hueco de Lorea', 84, -1400, 0.92, -0.14, 9], piedad: ['La Piedad', 208, -1490, 1.99, 0.14, 2], catalinas: ['Santa Catalina', 990, -155, -2.73, 0.14, 2.2], socorro: ['El Socorro', 1781, -655, 2.37, 0.12, 2.5], ejercicios: ['Casa de Ejercicios', -978, -985, 0.94, -0.26, 15], betlemitas: ['Betlemitas', -722, -30, 2.42, -0.26, 15], convalecencia: ['La Convalecencia', -3075, -1210, 0.86, -0.13, 13], corrales: ['Corrales del Alto', -1790, -700, 1.01, -0.12, 14] } : BAJO ? {
  aire: ['Desde el aire', 2330, -800, 1.15, -.24, 34], pie: ['El camino del pie', 2296, -1052, 2.68, -.02, 1.7], bajada: ['Una bajada', 2112, -991, -2.3, -.02, 1.7], filo: ['Desde el filo', 2052, -850, -1.9, -.12, 3], quinta: ['Una quinta del bajo', 2290, -1128, 1.25, 0, 1.7], pajonal: ['El pajonal', 2172, -744, 1.4, .03, 1.7], recoletos: ['Hacia los Recoletos', 2425, -1290, .45, .01, 1.7] } : ARB ? {
  larga: ['Calle Larga de Barracas', -3300, -426, 1.6, 0, 1.7], cruz: ['La quinta de las cuatro calles', 1195, -2210, 3.14, -.02, 1.7], centro: ['La quinta de la doble hilera', -255, -1972, 3.14, 0, 1.7], sur: ['La quinta del sudoeste', -824, -1972, 3.14, 0, 1.7], riachuelo: ['La calle al Riachuelo', -4672, -440, 3.14, 0, 1.7] } : { aire: ['Desde el aire', -420, -980, .5, -.36, 60], ele: ['Una casa en L', -530, -735, -2.26, -.35, 22], u: ['Una casa en U', 215, -1429, 1.57, -.28, 16], patio: ['El patio', -512, -712, -2.4, .05], calle: ['Una calle', -470.5, -765, 3.1, .04], norte: ['Hacia el norte', 1120, -1050, .6, -.4, 70] };
const HORAS = { manana: ['Mañana', 8.8, 1.75, 1.42], atardecer: ['Atardecer', 16.9, 1.9, 1.75] }; // hora, CIELO (visor.js) y cuanto se aclara la imagen
const C = { v: LUGARES[URLP.get('v')] ? URLP.get('v') : Object.keys(LUGARES)[0], hora: HORAS[URLP.get('hora')] ? URLP.get('hora') : 'manana' };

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

// ---------- el campo del juego ----------
const fallas = [], OE = await ponerOeste({ esc, falla: t => { fallas.push(t); console.warn(t); } }); OE.G.visible = true;
const CENTRO = SITIOS ? await (await import('./centro.js')).ponerCentro({ esc, cambia: () => { R.shadowMap.needsUpdate = true; }, puntos: Object.values(LUGARES).map(l => [l[1], l[2]]) }) : null;
const afina = () => esc.traverse(o => { if (o.isMesh && o.material?.userData?.hacer) o.material = o.material.userData.fino ??= o.material.userData.hacer(); });

// ---------- el panel ----------
function usa() { for (const b of document.querySelectorAll('.opciones button')) b.setAttribute('aria-pressed', b.dataset.v === C[b.parentNode.id === 'horas' ? 'hora' : 'v']); const q = new URLSearchParams(location.search); for (const k of ['v', 'hora']) q.set(k, C[k]); for (const k of ['x', 'z', 'yaw', 'pit', 'ojo']) q.delete(k); history.replaceState(null, '', '?' + q); if (PLANO) $('plano').src = `planos/${BAJO ? 'bajo' : C.v}.webp`; }
for (const [id, L, k, hace] of [['lugares', LUGARES, 'v', () => va()], ['horas', HORAS, 'hora', () => luz()]]) $(id).replaceChildren(...Object.entries(L).map(([v, [n]]) => { const b = document.createElement('button'); b.textContent = n; b.dataset.v = v; b.onclick = () => { C[k] = v; hace(); usa(); b.blur(); }; return b; }));
if (!PLANO) $('compara').textContent = ANTES ? 'Volver a las casas nuevas' : 'Ver cómo era antes'; if (!PLANO) $('compara').onclick = () => { const q = new URLSearchParams({ v: C.v, hora: C.hora, x: YO.x.toFixed(1), z: YO.z.toFixed(1), yaw: YO.yaw.toFixed(3), pit: YO.pit.toFixed(3), ojo: YO.ojo }); if (!ANTES) q.set('antes', ''); location.search = q; }; // se carga de nuevo, parado en el mismo lugar

// ---------- caminar y mirar ----------
const YO = { x: 0, z: 0, yaw: 0, pit: 0, ojo: 1.62 }, teclas = new Set(); let agarra = null;
function va(deLaDireccion) { const [, x, z, yaw, pit, ojo = 1.62] = LUGARES[C.v], n = (k, v) => deLaDireccion ? num(k, v) : v; Object.assign(YO, { x: n('x', x), z: n('z', z), yaw: n('yaw', yaw), pit: n('pit', pit), ojo: n('ojo', ojo) }); }
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.code.startsWith('Arrow')) return; if (e.code === 'KeyH' && !e.repeat) $('panel').hidden = !$('panel').hidden; teclas.add(e.code); }); addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear());
LZ.addEventListener('pointerdown', e => { document.activeElement?.blur(); agarra = [e.clientX, e.clientY]; LZ.setPointerCapture(e.pointerId); }); LZ.addEventListener('pointerup', () => { agarra = null; });
LZ.addEventListener('pointermove', e => { if (!agarra) return; YO.yaw += (e.clientX - agarra[0]) * .004; YO.pit = clamp(YO.pit + (e.clientY - agarra[1]) * .004, -1.5, 1.2); agarra = [e.clientX, e.clientY]; });
function camina(dt) { const T = (a, b) => +(teclas.has(a) || teclas.has(b)), ad = T('KeyW', 'ArrowUp') - T('KeyS', 'ArrowDown'), la = T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft'), v = (T('ShiftLeft', 'ShiftRight') ? 20 : 4) * dt / (Math.hypot(ad, la) || 1), s = Math.sin(YO.yaw), c = Math.cos(YO.yaw); YO.x += (-s * ad + c * la) * v; YO.z += (-c * ad - s * la) * v; cam.position.set(YO.x, suelo(YO.x, YO.z) + YO.ojo, YO.z); cam.rotation.set(YO.pit, YO.yaw, 0, 'YXZ'); }

// ---------- cada cuadro ----------
const talle = () => { R.setPixelRatio(Math.min(devicePixelRatio, A.puntos)); R.setSize(innerWidth, innerHeight); IMG.mide(LZ.width, LZ.height); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); dondeSombra.x = 1e9; }; addEventListener('resize', talle); talle();
let t = 0, vistos = 0; function afinaSiFalta() { let n = 0; for (const g of Object.values(OE.grupos)) n += g.children.length; if (CENTRO) n += CENTRO.grupo.children.length; if (n !== vistos) { vistos = n; afina(); } }
function dibuja(dt) { t += dt; U.t.value = IMG.t.value = num('t', t); camina(dt); cam.updateMatrixWorld(); mirar(cam, LZ.height); if (OE.cuadro(cam, LZ.height, dt)) R.shadowMap.needsUpdate = true; trabaja(); CENTRO?.reparte(cam.position); afinaSiFalta(); EST.corre(); sombra(); R.info.reset(); recorta(); repasa(); IMG.escena(); if (IMG.hayContacto) IMG.sombra(); IMG.final(); }
const mallas = () => { const L = []; esc.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) L.push([o, m]); if (o.customDepthMaterial) L.push([o, o.customDepthMaterial]); }); return L; };
va(true); luz(); usa(); camina(0); if (CENTRO) { CENTRO.reparte(cam.position); await CENTRO.torcidas.listas(); } mirar(cam, LZ.height); OE.cuadro(cam, LZ.height, 0); await fotosListas(); afinaSiFalta(); await EST.prepara(mallas()); do { dibuja(0); await espera(20); } while (EST.cuantos()); await fotosListas(); $('carga').remove(); $('panel').hidden = URLP.has('limpio');
let antes = performance.now(), dato = antes, cuadros = 0; globalThis.PROTO = { lista: true, esc, YO, C, R, cam, OE, fallas, va, luz, dibuja, para: () => R.setAnimationLoop(null) };
R.setAnimationLoop(ahora => { const dt = clamp((ahora - antes) / 1000, 0, .1); antes = ahora; dibuja(dt); cuadros++; if (ahora - dato < 500) return; const n = x => Math.round(x).toLocaleString('es-AR'); $('datos').innerHTML = `<tr><td>Cuadros por segundo</td><td>${n(cuadros * 1000 / (ahora - dato))}</td></tr><tr><td>Triángulos de todo el cuadro</td><td>${n(R.info.render.triangles)}</td></tr>`; dato = ahora; cuadros = 0; });
