// El candombe, antes de pasarlo al juego: los tambores, los que tocan, los que bailan y los que miran son los del juego (mundo/candombe/). Aca estan en la plaza, sobre tierra pelada: falta el fondo de la casa.
// En la direccion queda lo que se elige: ?v=todo&hora=atardecer&ritmo=1. Ademas: &g=.6&alza=.2&d=2.4 para la camara, &seg=12 para empezar en ese segundo de la musica, y &limpio para sacar el panel
import * as THREE from '../src/lib/three.js';
import { cargarVida } from '../mundo/vida/vida.js';
import { ponerCandombe } from '../mundo/candombe/candombe.js';
import { LUGAR, FOGON } from '../mundo/candombe/lugar.js';
import { abreBanco, prende } from '../src/sonido/salida.js';
import { columnas } from '../src/sonido/columnas.js';
import { emisor } from '../src/sonido/emite.js';
import { createSync } from '../src/lib/sab-polyfill/index.js';
import { usoDeLaPlaza } from '../mundo/plaza/piso.js';
import { materia, materiaSuelo, materiaGente, animaEnPlaca, tGente, U, RUIDO, tRuido, fotosListas } from '../src/dibujo/materia.js';
import { mirar, recorta, SOLO_SOMBRA, soloLoQueSeVe } from '../src/dibujo/recorte.js';
import { atajo } from '../src/dibujo/juntar.js';
import { ponerImagen } from '../src/dibujo/imagen.js';
import { ponerEstreno } from '../src/dibujo/estreno.js';
import { A } from '../src/ajustes.js';
import { suave, clamp } from '../src/datos.js';
import { suelo } from '../src/terreno.js';
import { SITIO } from '../src/rutas.js';

const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search), num = (k, d) => URLP.has(k) && isFinite(+URLP.get(k)) ? +URLP.get(k) : d, espera = ms => new Promise(r => setTimeout(r, ms));
const L = { ...LUGAR, x: 8, z: 40 }, QUIEN = { todo: ['Todo', 9, 1.1], macu: ['Macú', 2.5, .55], llamador: ['Llamador', 2.1, .75], repicador: ['Repicador', 2.1, .7], manos: ['Las manos', 1.35, .78], bailan: ['Los que bailan', 4, .95], miran: ['Los que miran', 5, .95] }; // cuan lejos se para la camara, y a que altura mira
const HORAS = { manana: ['Mañana', 8.8, 1.75, 1.42], atardecer: ['Atardecer', 16.9, 1.9, 1.75] }, RITMOS = { 1: ['Normal'], .25: ['Lento'], 0: ['Quietos'] }; // HORAS: hora, CIELO (visor.js) y cuanto se aclara la imagen
const de = (k, L, d) => L[URLP.get(k)] ? URLP.get(k) : d, C = { v: de('v', QUIEN, 'todo'), hora: de('hora', HORAS, 'atardecer'), ritmo: de('ritmo', RITMOS, '1') };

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
  sol.color.copy(luzC); sol.intensity = THREE.MathUtils.lerp(3.6, 7.4, dia) * (1 - br * .2); cielo.color.copy(ceni).lerp(hor, .5); cielo.groundColor.set('#7a5b40'); cielo.intensity = .06 + br * .5; esc.fog = new THREE.FogExp2(hor.clone().multiplyScalar(.92), .00045 + br * br * .016);
  U.sol.value.copy(haciaSol); U.solC.value.copy(luzC); U.barro.value = .42; U.lAb.value.setRGB(...ABIERTO[C.hora].abierto).multiplyScalar(CIELO); R.toneMappingExposure = clara;
  solo.add(domo); esc.environment?.dispose(); esc.environment = pm.fromScene(solo, 0, .1, 5000).texture; esc.environmentIntensity = .42 + br * .4; esc.add(domo); dondeSombra.x = 1e9;
}
const dondeSombra = new THREE.Vector3(1e9, 0, 0); function sombra() {
  const r = 26, c = cam.position; R.shadowMap.needsUpdate = true; if (dondeSombra.distanceTo(c) < 1) return; dondeSombra.copy(c); const f = cam.getWorldDirection(new THREE.Vector3()).setY(0), m = c.clone().addScaledVector(f, r * .2), p = 2 * r / A.sombraMapa, a = new THREE.Vector3(0, 1, 0).cross(haciaSol).normalize(), b = haciaSol.clone().cross(a), da = m.dot(a), db = m.dot(b);
  m.addScaledVector(a, Math.round(da / p) * p - da).addScaledVector(b, Math.round(db / p) * p - db); sol.target.position.copy(m); sol.position.copy(m).addScaledVector(haciaSol, 420); Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 60, far: 800 }); sol.shadow.camera.updateProjectionMatrix(); sol.target.updateMatrixWorld(); R.shadowMap.needsUpdate = true;
}

// ---------- el piso, el fogon y ellos ----------
{ const x0 = -52, x1 = 68, z0 = -20, z1 = 100, n = 121, P = new Float32Array(n * n * 3), I = []; let k = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1), z = z0 + (z1 - z0) * j / (n - 1); P[k++] = x; P[k++] = suelo(x, z); P[k++] = z; if (i < n - 1 && j < n - 1) { const a = j * n + i; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, materiaSuelo(null, usoDeLaPlaza())); o.receiveShadow = true; esc.add(o); }
const V = await cargarVida({ materiaGente, animaEnPlaca, tGente, sol: haciaSol, madera: (m, x) => materia(m.name, m.color, '#d39a2c', x) }); esc.add(V.grupo); V.probador(); const CA = await ponerCandombe({ esc, V, l: L }); CA.turno(true);
const enL = (a, b, o, alto = 0) => { const x = L.x + Math.cos(L.g) * a + Math.sin(L.g) * b, z = L.z - Math.sin(L.g) * a + Math.cos(L.g) * b; return o.set(x, suelo(x, z) + alto, z); };
for (const [q, a, b] of [['fogon', ...FOGON], ['tronco', FOGON[0] + 1.2, FOGON[1] - .9]]) { const o = V.objetos[q].clone(); o.position.add(enL(a, b, new THREE.Vector3())); o.castShadow = o.receiveShadow = true; esc.add(o); }

// ---------- la camara: da vueltas alrededor de lo elegido ----------
const YO = { g: num('g', .35), alza: num('alza', .2), d: num('d', QUIEN[C.v][1]) }, ojo = new THREE.Vector3(), va = new THREE.Vector3(); let agarra = null, t = 0;
const DE = { todo: [0, 2], macu: [1.6, .7], llamador: [.32, .2], repicador: [-.72, .2], manos: [-.2, .38], bailan: [.1, 3.1], miran: [.3, 5] }, centro = o => enL(...DE[C.v], o, QUIEN[C.v][2]), rumbo = () => L.g; centro(ojo);
LZ.addEventListener('pointerdown', e => { document.activeElement?.blur(); agarra = [e.clientX, e.clientY]; LZ.setPointerCapture(e.pointerId); }); LZ.addEventListener('pointerup', () => { agarra = null; }); LZ.addEventListener('pointermove', e => { if (!agarra) return; YO.g -= (e.clientX - agarra[0]) * .006; YO.alza = clamp(YO.alza + (e.clientY - agarra[1]) * .005, -.05, 1.4); agarra = [e.clientX, e.clientY]; });
LZ.addEventListener('wheel', e => { e.preventDefault(); YO.d = clamp(YO.d * Math.exp(e.deltaY * .001), .5, 90); }, { passive: false }); addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.repeat) $('panel').hidden = !$('panel').hidden; });
function camara(dt) { ojo.lerp(centro(va), 1 - Math.exp(-dt * 6)); const g = YO.g + rumbo(), c = Math.cos(YO.alza) * YO.d; cam.position.set(ojo.x + Math.sin(g) * c, ojo.y + Math.sin(YO.alza) * YO.d, ojo.z + Math.cos(g) * c); cam.position.y = Math.max(cam.position.y, suelo(cam.position.x, cam.position.z) + .15); cam.lookAt(ojo); }

// ---------- el sonido: el mismo motor del juego ----------
let SON = null, pone = false; const boton = $('oir'); async function oir() {
  pone = !pone; boton.textContent = pone ? 'Silenciar' : 'Escuchar'; boton.setAttribute('aria-pressed', pone); if (SON) return pone ? SON.ctx.resume() : SON.ctx.suspend(); if (!pone) return; const ctx = new AudioContext(), sync = createSync({ transport: 'shared', columns: columnas('dibujo', 'sonido') }); SON = { ctx, K: null }; const B = await abreBanco(); await prende(ctx, sync, B); SON.S = sync.join('dibujo'); SON.K = emisor(SON.S, B.numero);
} boton.onclick = oir;
const suena = () => { if (!SON?.K) return; const p = CA.tambores, c = cam.position; SON.K.oido(c.x, c.y, c.z, Math.atan2(c.x - ojo.x, c.z - ojo.z)); if (C.ritmo === '1') SON.K.fuente(0, SON.K.n.candombe, p.x, p.y, p.z, 1, 1, 0, CA.t); else SON.K.calla(0); SON.S.commit(); };

// ---------- el panel ----------
function usa() { const q = new URLSearchParams(location.search); for (const b of document.querySelectorAll('.opciones button')) b.setAttribute('aria-pressed', b.dataset.v === C[b.parentNode.dataset.k]); for (const k in C) q.set(k, C[k]); history.replaceState(null, '', '?' + q); }
for (const [id, L, k, hace] of [['quienes', QUIEN, 'v', () => { YO.d = QUIEN[C.v][1]; }], ['ritmos', RITMOS, 'ritmo'], ['horas', HORAS, 'hora', () => luz()]]) { $(id).dataset.k = k; $(id).replaceChildren(...Object.entries(L).sort((a, b) => k === 'ritmo' ? b[0] - a[0] : 0).map(([v, n]) => { const b = document.createElement('button'); b.textContent = [].concat(n)[0]; b.dataset.v = v; b.onclick = () => { C[k] = v; hace?.(); usa(); b.blur(); }; return b; })); }

// ---------- cada cuadro ----------
const talle = () => { R.setPixelRatio(Math.min(devicePixelRatio, A.puntos)); R.setSize(innerWidth, innerHeight); IMG.mide(LZ.width, LZ.height); cam.fov = 42; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); dondeSombra.x = 1e9; }; addEventListener('resize', talle); talle(); let cuesta = 0, reloj = num('seg', 0) * 1000;
function dibuja(dt, lento = dt * +C.ritmo) { t += dt; U.t.value = IMG.t.value = t; camara(dt); cam.updateMatrixWorld(); mirar(cam, LZ.height); reloj += lento * 1000; const a = performance.now(); CA.cuadro(lento, cam.position, cam.position); V.actualiza(lento, cam.position, 0, reloj); cuesta += (performance.now() - a - cuesta) * .05; sombra(); EST.corre(); R.info.reset(); recorta(); IMG.escena(); if (IMG.hayContacto) IMG.sombra(); IMG.final(); suena(); }
const mallas = () => { const L = []; esc.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) L.push([o, m]); }); return L; };
await luz(); usa(); ojo.copy(centro(va)); await fotosListas(); await EST.prepara(mallas()); do { dibuja(0); await espera(20); } while (EST.cuantos()); await fotosListas(); $('carga').remove(); $('panel').hidden = URLP.has('limpio');
let antes = performance.now(), dato = antes, cuadros = 0; globalThis.PROTO = { lista: true, esc, YO, C, R, cam, CA, V, usa, luz, dibuja, EST, get reloj() { return reloj; }, set reloj(x) { reloj = x; }, centra: () => centro(ojo) };
R.setAnimationLoop(ahora => { const dt = clamp((ahora - antes) / 1000, 0, .1); antes = ahora; dibuja(dt); cuadros++; if (ahora - dato < 500) return; const n = (x, k = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: k }); $('datos').innerHTML = `<tr><td>Cuadros por segundo</td><td>${n(cuadros * 1000 / (ahora - dato))}</td></tr><tr><td>Mover a todos tarda</td><td>${n(cuesta, 2)} ms</td></tr><tr><td>Triángulos de todo el cuadro</td><td>${n(R.info.render.triangles)}</td></tr>`; dato = ahora; cuadros = 0; });
