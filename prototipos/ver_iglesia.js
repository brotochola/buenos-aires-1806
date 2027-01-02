// San Ignacio por dentro, para caminarla antes de ponerla en el juego. El edificio y su luz: mundo/iglesia/. La imagen final, el sol, el cielo y el polvo en el aire son los del juego.
// En la direccion queda lo que se elige: ?v=nave&hora=manana. Ademas: &x=0&z=-20&y=1.62&yaw=0&pit=0 para pararse en otro lado, y &limpio para sacar el panel
import * as THREE from '../src/lib/three.js';
import { ponerIglesia } from '../mundo/iglesia/iglesia.js';
import { materia, U, RUIDO, tRuido, fotosListas } from '../src/dibujo/materia.js';
import { ponerImagen } from '../src/dibujo/imagen.js';
import { A } from '../src/ajustes.js';
import { suave, clamp } from '../src/datos.js';

const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search), num = (k, d) => URLP.has(k) && isFinite(+URLP.get(k)) ? +URLP.get(k) : d, espera = ms => new Promise(r => setTimeout(r, ms)), OJOS = 1.62;
// desde donde se mira: [nombre, x, alto de los ojos, z, hacia donde, arriba o abajo, que se ve]
const LUGARES = {
  entrada: ['La entrada', 0, OJOS, -3.2, 0, .08, 'El nártex, debajo del coro. Tres arcos dan a la nave.'],
  nave: ['La nave', -1.6, OJOS, -13, -.12, .14, 'Una sola nave, con cinco capillas de cada lado y galerías altas encima.'],
  capilla: ['Una capilla', 3.2, OJOS, -20.2, -1.5, .12, 'Las capillas se comunican entre sí por arcos. El techo son dos bóvedas cruzadas.'],
  crucero: ['El crucero', 0, OJOS, -36.5, 0, .3, 'Donde la nave se cruza con los dos brazos. Arriba, la cúpula.'],
  cupula: ['La cúpula', 0, OJOS, -41.2, 0, 1.25, 'Sin linterna, con cuatro ventanas y una pasarela con baranda.'],
  altar: ['El altar mayor', 0, OJOS + .17, -50.5, 0, .22, 'El retablo es una reconstrucción: dos cuerpos y remate, como los que talló Isidro Lorea.'],
  atras: ['Hacia la puerta', .8, OJOS, -33, Math.PI - .05, .16, 'El coro alto, arriba de la entrada.'],
  galeria: ['La galería alta', 6, 8.12, -13.2, 1.15, -.04, 'Corre arriba de las capillas y se asoma a la nave.'],
};
// hora, y cuanto se aclara lo que esta guardado (CIELO, en visor.js)
const HORAS = { amanecer: ['Amanecer', 7.05, 1.9], manana: ['Mañana', 8.8, 1.75], atardecer: ['Atardecer', 16.9, 1.9], noche: ['Noche', 20.5, 1] };
const C = { v: LUGARES[URLP.get('v')] ? URLP.get('v') : 'nave', hora: HORAS[URLP.get('hora')] ? URLP.get('hora') : 'manana' };

// ---------- como el juego ----------
const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }), LZ = R.domElement; R.info.autoReset = false; document.body.prepend(LZ);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.AgXToneMapping;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(68, 1, .12, 6000), IMG = ponerImagen(R, esc, cam, 4); IMG.contacto(true, A.oclRadio, A.oclMuestras || 12, A.oclFuerza / 100); IMG.lente(100, 0);

// ---------- la luz: las mismas cuentas que luz(), en visor.js ----------
const sol = new THREE.DirectionalLight(), haciaSol = new THREE.Vector3(), TECHO = new THREE.DataTexture(new Float32Array([2.2, 0, 0, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType); TECHO.needsUpdate = true; sol.castShadow = true; sol.shadow.mapSize.setScalar(4096); sol.shadow.bias = -.00012; sol.shadow.normalBias = .03; esc.add(sol, sol.target);
Object.assign(sol.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 20, far: 160 });
const ceni = new THREE.Color(), hor = new THREE.Color(), luzC = new THREE.Color(), domo = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { dir: { value: haciaSol }, ceni: { value: ceni }, hor: { value: hor }, luz: { value: luzC }, tRuido }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 dir,ceni,hor,luz;${RUIDO}void main(){vec3 n=normalize(d);float s=max(dot(n,dir),0.);vec3 c=mix(hor,ceni,pow(max(n.y,0.),.5))+luz*(pow(s,6.)*.18+pow(s,60.)*.35);if(n.y>.01){vec2 q=n.xz/(n.y+.16)*1.25;float m=fbm(q+fb3(q*2.3+7.)*.09)*.78+fbm(q*3.7)*.22;c=mix(c,hor*1.15+luz*.22,smoothstep(.46,.72,m)*.55*smoothstep(.01,.16,n.y));}gl_FragColor=vec4(c,1.);}` }));
domo.onBeforeRender = () => { domo.position.copy(cam.position); domo.updateMatrixWorld(); }; domo.renderOrder = -10; domo.frustumCulled = false; const solo = new THREE.Scene(), pm = new THREE.PMREMGenerator(R);
const IG = await ponerIglesia({ escena: esc }); let noche = 0;
async function luz() {
  const id = C.hora, [, hora, CIELO] = HORAS[id], pon = await IG.trae(id); if (id !== C.hora) return; const br = .19, lat = -34.6 * Math.PI / 180, dec = 15 * Math.PI / 180, H = (hora - 12) * 15 * Math.PI / 180, sn = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), n = Math.sin(dec) - sn * Math.sin(lat), e = -Math.cos(dec) * Math.sin(H) * Math.cos(lat), l = Math.hypot(n, e), ce = Math.sqrt(1 - sn * sn), cr = suave(-.3, .02, sn) ** 2;
  const mezcla = (o, a, b, t) => o.set(a).lerp(new THREE.Color(b), t), dia = suave(.02, .42, sn); noche = sn < -.02 ? 1 : 0; haciaSol.set(n / l * ce, Math.max(sn, .03), e / l * ce).normalize(); mezcla(luzC, '#ff9a55', '#ffeccd', suave(0, .46, sn)).multiplyScalar(noche ? 0 : 1); mezcla(ceni, '#4f7ab4', '#2763b0', dia).lerp(new THREE.Color('#b9b6ac'), br * .75).multiplyScalar(cr).add(new THREE.Color(.0012, .0018, .0036).multiplyScalar(noche)); mezcla(hor, '#a8aab2', '#a9c0d6', dia).lerp(new THREE.Color('#cfc7b8'), br * .7).multiplyScalar(cr).add(new THREE.Color(.003, .0033, .0045).multiplyScalar(noche));
  sol.color.copy(luzC); sol.intensity = noche ? 0 : THREE.MathUtils.lerp(3.6, 7.4, dia) * (1 - br * .55) * suave(-.02, .05, sn); esc.fog = new THREE.FogExp2(hor.clone().multiplyScalar(.92), .0004); pon(CIELO);
  U.sol.value.copy(haciaSol); U.solC.value.copy(luzC); U.barro.value = .12; U.lAb.value.copy(hor).multiplyScalar(.9); U.vela.value = noche ? 1.7 : 0; // nadie entra con tanto barro
  solo.add(domo); esc.environment?.dispose(); esc.environment = pm.fromScene(solo, 0, .1, 5000).texture; esc.environmentIntensity = .42 + br * .4; esc.add(domo);
  sol.target.position.set(0, 9, -31.4); sol.position.copy(sol.target.position).addScaledVector(haciaSol, 90); sol.target.updateMatrixWorld(); R.shadowMap.needsUpdate = true; OJO.ya = true;
}
// el ojo se acostumbra, como en visor.js: adentro se abre, y al mirar para la calle la puerta encandila
// Se mide la luz donde uno esta y adelante, a 4 y a 9 metros
const OJO = { k: 1, ya: true }, REF = { amanecer: .17, manana: .28, atardecer: .22, noche: .055 }, mirada = new THREE.Vector3(), punto = new THREE.Vector3(); function acostumbra(dt) { let s = 0, n = 0; cam.getWorldDirection(mirada); for (let i = 0; i < 3; i++) { const l = IG.luzEn(punto.copy(cam.position).addScaledVector(mirada, i * (2.5 + i))); if (l >= 0) { s += Math.log(Math.max(l, 1e-6)); n++; } }
  const q = n ? clamp((REF[C.hora] / Math.exp(s / n)) ** .8, .2, 40) : 1; OJO.k = OJO.ya ? q : OJO.k + (q - OJO.k) * (1 - Math.exp(-dt * (q > OJO.k ? .9 : 2.2))); OJO.ya = false; R.toneMappingExposure = 1.42 * OJO.k * num('ev', 1); }
{ const s = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2).translate(0, -.06, 20), materia('tapia', new THREE.Color(.25, .17, .10), '#888')); s.receiveShadow = true; esc.add(s); } // la calle, por ahora

// ---------- el panel ----------
function usa() { for (const b of document.querySelectorAll('.opciones button')) b.setAttribute('aria-pressed', b.dataset.v === C[b.parentNode.id === 'horas' ? 'hora' : 'v']); $('ficha').textContent = LUGARES[C.v][6]; const q = new URLSearchParams(location.search); for (const k of ['v', 'hora']) q.set(k, C[k]); for (const k of ['x', 'y', 'z', 'yaw', 'pit']) q.delete(k); history.replaceState(null, '', '?' + q); }
for (const [id, L, k, hace] of [['lugares', LUGARES, 'v', () => va()], ['horas', HORAS, 'hora', () => luz()]]) $(id).replaceChildren(...Object.entries(L).map(([v, [n]]) => { const b = document.createElement('button'); b.textContent = n; b.dataset.v = v; b.onclick = () => { C[k] = v; hace(); usa(); b.blur(); }; return b; }));

// ---------- caminar y mirar ----------
const YO = { x: 0, y: OJOS, z: 0, yaw: 0, pit: 0, pie: 0 }, teclas = new Set(); let agarra = null;
function va(deLaDireccion) { const [, x, y, z, yaw, pit] = LUGARES[C.v], n = (k, v) => deLaDireccion ? num(k, v) : v; Object.assign(YO, { x: n('x', x), y: n('y', y), z: n('z', z), yaw: n('yaw', yaw), pit: n('pit', pit) }); YO.pie = YO.y - OJOS; OJO.ya = true; }
// un paso: si ahi no se puede pisar, o hay que subir mas de 34 cm, se prueba de costado. Asi uno se desliza contra la pared
const pisa = (x, z) => { const h = IG.piso(x, z, YO.pie); return h > -1 && Math.abs(h - YO.pie) < .34; }; let suelta = false;
function anda(dx, dz) { if (pisa(YO.x, YO.z)) suelta = false; if (suelta || pisa(YO.x + dx, YO.z + dz)) { YO.x += dx; YO.z += dz; } else if (pisa(YO.x + dx, YO.z)) YO.x += dx; else if (pisa(YO.x, YO.z + dz)) YO.z += dz; else if (!pisa(YO.x, YO.z)) suelta = true; }
addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.repeat) $('panel').hidden = !$('panel').hidden; teclas.add(e.code); }); addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear());
LZ.addEventListener('pointerdown', e => { document.activeElement?.blur(); agarra = [e.clientX, e.clientY]; LZ.setPointerCapture(e.pointerId); }); LZ.addEventListener('pointerup', () => { agarra = null; });
LZ.addEventListener('pointermove', e => { if (!agarra) return; YO.yaw += (e.clientX - agarra[0]) * .004; YO.pit = clamp(YO.pit + (e.clientY - agarra[1]) * .004, -1.5, 1.5); agarra[0] = e.clientX; agarra[1] = e.clientY; });
const T_ = (a, b) => +(teclas.has(a) || teclas.has(b));
function camina(dt) { const ad = T_('KeyW', 'ArrowUp') - T_('KeyS', 'ArrowDown'), la = T_('KeyD', 'ArrowRight') - T_('KeyA', 'ArrowLeft'), v = (T_('ShiftLeft', 'ShiftRight') ? 6 : 1.9) * dt / (Math.hypot(ad, la) || 1), s = Math.sin(YO.yaw), c = Math.cos(YO.yaw); for (let i = 0; i < 2; i++) anda((-s * ad + c * la) * v / 2, (-c * ad - s * la) * v / 2); if (ad || la) { const h = IG.piso(YO.x, YO.z, YO.pie); if (h > -1 && !suelta) { YO.pie = h; YO.y += (h + OJOS - YO.y) * (1 - Math.exp(-dt * 12)); } } cam.position.set(YO.x, YO.y, YO.z); cam.rotation.set(YO.pit, YO.yaw, 0, 'YXZ'); }

// ---------- cada cuadro ----------
const talle = () => { R.setPixelRatio(Math.min(devicePixelRatio, A.puntos)); R.setSize(innerWidth, innerHeight); IMG.mide(LZ.width, LZ.height); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', talle); talle();
let t = 0; function dibuja(dt) { t += dt; U.t.value = IMG.t.value = num('t', t); camina(dt); cam.updateMatrixWorld(); IG.altares.cuadro(dt, cam.position); acostumbra(dt); R.info.reset(); IMG.escena(); IMG.rayos(sol, haciaSol, U.solC.value, noche ? 0 : num('polvo', .012), 60, 6, TECHO); IMG.sombra(); IMG.final(.42 / Math.max(1, OJO.k), .8); }
va(true); usa(); await luz(); await fotosListas(); await R.compileAsync(esc, cam); dibuja(0); await fotosListas(); R.shadowMap.needsUpdate = true; dibuja(0); $('carga').remove(); $('panel').hidden = URLP.has('limpio');
let antes = performance.now(), dato = antes, cuadros = 0; globalThis.PROTO = { lista: true, esc, YO, C, U, R, cam, IG, OJO, sol, usa, va, luz, dibuja, LUGARES };
R.setAnimationLoop(ahora => { const dt = clamp((ahora - antes) / 1000, 0, .1); antes = ahora; dibuja(dt); cuadros++; if (ahora - dato < 500) return; const n = x => Math.round(x).toLocaleString('es-AR'); $('datos').innerHTML = `<tr><td>Cuadros por segundo</td><td>${n(cuadros * 1000 / (ahora - dato))}</td></tr><tr><td>Triángulos de todo el cuadro</td><td>${n(R.info.render.triangles)}</td></tr>`; dato = ahora; cuadros = 0; });
