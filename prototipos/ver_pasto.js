// Pagina para probar el pasto nuevo (pasto.js) en el campo de verdad: el piso, los arroyos, los arboles, la luz y la imagen final son los del juego. Las matas de siempre no se dibujan.
// En la direccion queda lo que se elige en el panel: ?v=vado&largo=1.9&grosor=1.5&tri=3,1,1,1&hasta=7,11.5,14,58&cuanto=.7&tupido=3.5&viento=.6&pisar=1&otras=1&red=1
// Ademas: &x=70&z=-1500&yaw=1.2&pit=-.2&ojo=1.6 para pararse en otro lado, &t=5 para congelar el viento, &limpio para sacar el panel, y &que=nada o &que=ahora (las matas del juego) para comparar
import * as THREE from '../src/lib/three.js';
import { ponerOeste } from '../mundo/oeste/oeste.js';
import { U, RUIDO, tRuido, fotosListas } from '../src/dibujo/materia.js';
import { mirar, recorta, SOLO_SOMBRA, soloLoQueSeVe } from '../src/dibujo/recorte.js';
import { trabaja, obras } from '../src/dibujo/detalle.js';
import { ponerImagen } from '../src/dibujo/imagen.js';
import { ponerEstreno } from '../src/dibujo/estreno.js';
import { A } from '../src/ajustes.js';
import { VISTAS, suave, clamp } from '../src/datos.js';
import { suelo } from '../src/terreno.js';
import { SITIO } from '../src/rutas.js';
import { ponerPasto, CONFIG, TRIANGULOS, LIMITE } from './pasto.js';

const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search), num = (k, d) => URLP.has(k) ? +URLP.get(k) : d;
const LUGARES = { abierto: ['Campo abierto', [-720, -3040], [-760, -3080]], orilla: ['Orilla de un arroyo', [930, -1900], [960, -1870]], huella: ['Camino entre pastos', [960, -1690], [960, -1730]], vado: ['Vado del zanjón'], miserere: ['Corrales de Miserere'], quinta: ['Quinta sembrada', [150, -1560], [60, -1700]] };
$('v').replaceChildren(...Object.entries(LUGARES).map(([k, [n]]) => new Option(n, k))); if (URLP.has('v')) $('v').value = URLP.get('v');

// ---------- la configuracion: el panel la cambia, y la direccion la recuerda ----------
const LISOS = ['largo', 'grosor', 'cuanto', 'tupido', 'viento'], NOMBRES = ['Al lado', 'Cerca', 'Lejos', 'Muy lejos'], coma = x => String(x).replace('.', ','), DE_ENTRADA = structuredClone(CONFIG), C = structuredClone(CONFIG);
for (const k of LISOS) C[k] = num(k, C[k]); if (URLP.has('pisar')) C.pisar = URLP.get('pisar') === '1'; (URLP.get('tri') || '').split(',').forEach((v, i) => { if (C.tramos[i] && TRIANGULOS.includes(+v)) C.tramos[i].triangulos = +v; }); (URLP.get('hasta') || '').split(',').forEach((v, i) => { if (C.tramos[i] && +v > 0) C.tramos[i].hasta = Math.min(LIMITE, +v); });
$('otras').checked = URLP.has('otras'); $('red').checked = URLP.has('red');
$('tramos').innerHTML = '<tr><th></th><th>Triángulos</th><th colspan="2" style="padding-left:8px">Hasta</th></tr>' + C.tramos.map((q, i) => `<tr><td>${NOMBRES[i]}</td><td style="text-align:left"><select data-i="${i}" aria-label="Triángulos, ${NOMBRES[i]}">${TRIANGULOS.map(n => `<option>${n}</option>`).join('')}</select></td><td><input type="range" data-i="${i}" aria-label="Hasta cuántos metros, ${NOMBRES[i]}" min="1" max="${[12, 25, 40, LIMITE][i]}" step=".5"></td><td></td></tr>`).join('');
function muestra() { for (const k of LISOS) { $(k).value = C[k]; const o = $(k).nextElementSibling; o.textContent = coma(C[k]) + (o.dataset.u || ''); } $('pisar').checked = C.pisar; for (const e of $('tramos').querySelectorAll('select')) e.value = C.tramos[e.dataset.i].triangulos; for (const e of $('tramos').querySelectorAll('input')) { const m = C.tramos[e.dataset.i].hasta; e.value = m; e.closest('td').nextElementSibling.textContent = coma(m) + ' m'; } }
function guarda() { // en la direccion va solo lo que no es de entrada
  const q = new URLSearchParams(location.search), E = DE_ENTRADA, pone = (k, v, era) => { if (String(v) === String(era)) q.delete(k); else q.set(k, v); }; for (const k of LISOS) pone(k, C[k], E[k]); pone('pisar', +C.pisar, +E.pisar); pone('tri', C.tramos.map(t => t.triangulos), E.tramos.map(t => t.triangulos)); pone('hasta', C.tramos.map(t => t.hasta), E.tramos.map(t => t.hasta)); pone('otras', +$('otras').checked, 0); pone('red', +$('red').checked, 0); pone('v', $('v').value, 'abierto'); history.replaceState(null, '', '?' + q.toString().replaceAll('%2C', ','));
}
function cambia() { muestra(); P.arma(); guarda(); limpia(); }
for (const k of LISOS) $(k).oninput = () => { C[k] = +$(k).value; cambia(); }; $('pisar').onchange = () => { C.pisar = $('pisar').checked; cambia(); }; $('otras').onchange = $('red').onchange = cambia;
$('tramos').oninput = e => { const i = +e.target.dataset.i, T = C.tramos; if (e.target.tagName === 'SELECT') T[i].triangulos = +e.target.value; else { T[i].hasta = +e.target.value; for (let k = i + 1; k < T.length; k++) T[k].hasta = Math.max(T[k].hasta, T[i].hasta); for (let k = i - 1; k >= 0; k--) T[k].hasta = Math.min(T[k].hasta, T[i].hasta); } cambia(); }; // un tramo empuja a los otros: nunca quedan al reves
$('cero').onclick = () => { Object.assign(C, structuredClone(DE_ENTRADA)); cambia(); };

const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }), gl = R.getContext(), LZ = R.domElement; R.info.autoReset = false; document.body.prepend(LZ);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.AgXToneMapping; R.toneMappingExposure = 1.42;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .15, 6000), IMG = ponerImagen(R, esc, cam, A.bordes); IMG.contacto(!!A.ocl, A.oclRadio, A.oclMuestras, A.oclFuerza / 100); soloLoQueSeVe(esc);
const EST = ponerEstreno(R, esc, cam, IMG.lienzo, { luego: sombra => { if (sombra) R.shadowMap.needsUpdate = true; } }); // como en el juego: lo que la placa todavia no tiene listo se saltea, en vez de esperarlo
{ const g = R.shadowMap.render.bind(R.shadowMap); R.shadowMap.render = (l, s, c) => { c.layers.enable(SOLO_SOMBRA); g(l, s, c); c.layers.disable(SOLO_SOMBRA); }; } // las listas completas viven en una capa que solo miran las sombras

// ---------- la mañana del juego: las mismas cuentas que luz(), en visor.js, a las 8:48 ----------
const sol = new THREE.DirectionalLight(), cielo = new THREE.HemisphereLight(), haciaSol = new THREE.Vector3(); sol.castShadow = true; sol.shadow.mapSize.setScalar(A.sombraMapa); sol.shadow.bias = -.00012; sol.shadow.normalBias = .03; esc.add(sol, sol.target, cielo);
{
  const br = .19, lat = -34.6 * Math.PI / 180, dec = 15 * Math.PI / 180, H = (8.8 - 12) * 15 * Math.PI / 180, sn = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), n = Math.sin(dec) - sn * Math.sin(lat), e = -Math.cos(dec) * Math.sin(H) * Math.cos(lat), l = Math.hypot(n, e), ce = Math.sqrt(1 - sn * sn);
  const mezcla = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t), dia = suave(.02, .42, sn); haciaSol.set(n / l * ce, sn, e / l * ce).normalize(); const luz = mezcla('#ff9a55', '#ffeccd', suave(0, .46, sn)), ceni = mezcla('#4f7ab4', '#2763b0', dia).lerp(new THREE.Color('#b9b6ac'), br * .75), hor = mezcla('#a8aab2', '#a9c0d6', dia).lerp(new THREE.Color('#cfc7b8'), br * .7);
  sol.color.copy(luz); sol.intensity = THREE.MathUtils.lerp(3.6, 7.4, dia) * (1 - br * .55); cielo.color.copy(ceni).lerp(hor, .5); cielo.groundColor.set('#7a5b40'); cielo.intensity = .06 + br * .5; esc.fog = new THREE.FogExp2(hor.clone().multiplyScalar(.92), .00045 + br * br * .016);
  U.sol.value.copy(haciaSol); U.solC.value.copy(luz); U.barro.value = .42; U.lAb.value.setRGB(...(await fetch(SITIO + 'recursos/tex/luz.json').then(r => r.json())).manana.abierto).multiplyScalar(1.75); // 1.75: CIELO.manana, en visor.js
  const domo = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { dir: { value: haciaSol }, ceni: { value: ceni }, hor: { value: hor }, luz: { value: luz }, tRuido }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 dir,ceni,hor,luz;${RUIDO}void main(){vec3 n=normalize(d);float s=max(dot(n,dir),0.);vec3 c=mix(hor,ceni,pow(max(n.y,0.),.5))+luz*(pow(s,6.)*.18+pow(s,60.)*.35);if(n.y>.01){vec2 q=n.xz/(n.y+.16)*1.25;float m=fbm(q+fb3(q*2.3+7.)*.09)*.78+fbm(q*3.7)*.22;c=mix(c,hor*1.15+luz*.22,smoothstep(.46,.72,m)*.55*smoothstep(.01,.16,n.y));}gl_FragColor=vec4(c,1.);}` }));
  const solo = new THREE.Scene(), pm = new THREE.PMREMGenerator(R); solo.add(domo); esc.environment = pm.fromScene(solo, 0, .1, 5000).texture; esc.environmentIntensity = .42 + br * .4; esc.add(domo); domo.onBeforeRender = () => { domo.position.copy(cam.position); domo.updateMatrixWorld(); }; domo.renderOrder = -10; domo.frustumCulled = false;
}
const dondeSombra = new THREE.Vector3(1e9, 0, 0); function sombra(ya) {
  const r = A.sombraLejos, c = cam.position; if (!ya && dondeSombra.distanceTo(c) < r * .22) return; dondeSombra.copy(c); const f = cam.getWorldDirection(new THREE.Vector3()).setY(0), m = c.clone().addScaledVector(f, r * .55), p = 2 * r / A.sombraMapa, a = new THREE.Vector3(0, 1, 0).cross(haciaSol).normalize(), b = haciaSol.clone().cross(a), da = m.dot(a), db = m.dot(b);
  m.addScaledVector(a, Math.round(da / p) * p - da).addScaledVector(b, Math.round(db / p) * p - db); sol.target.position.copy(m); sol.position.copy(m).addScaledVector(haciaSol, 420); Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 60, far: 800 }); sol.shadow.camera.updateProjectionMatrix(); sol.target.updateMatrixWorld(); R.shadowMap.needsUpdate = true;
}

// ---------- el campo del juego, con sus materiales finos ----------
const fallas = [], OE = await ponerOeste({ esc, falla: t => { fallas.push(t); console.warn(t); } }); OE.G.visible = true;
const afina = () => esc.traverse(o => { if (o.isMesh && o.material?.userData?.hacer) o.material = o.material.userData.fino ??= o.material.userData.hacer(); });
// de que esta hecho cada lugar, un punto cada 4 m: es la misma imagen que lee el material del piso
let piso = null; OE.grupos.piso.traverse(o => { piso ??= o.material; }); if (!piso) { cam.position.set(0, 2, -1500); OE.cuadro(cam); OE.grupos.piso.traverse(o => { piso ??= o.material; }); }
const uso = (() => { const s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; (piso.userData.fino ??= piso.userData.hacer()).onBeforeCompile(s); const { data, width: w, height: h } = s.uniforms.tUso.value.image, { CU, paso } = OE, o = [0, 0], en = (i, j, k) => data[(clamp(j, 0, h - 1) * w + clamp(i, 0, w - 1)) * 4 + k];
  return (x, z) => { const a = (z - CU.z0) / paso - .5, b = (x - CU.x0) / paso - .5, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, lee = k => ((en(i, j, k) * (1 - u) + en(i + 1, j, k) * u) * (1 - v) + (en(i, j + 1, k) * (1 - u) + en(i + 1, j + 1, k) * u) * v) / 255; o[0] = lee(0); o[1] = Math.max(lee(1), lee(2)); return o; }; })();
const viejos = OE.grupos.pasto.children.slice(0, 8), OTRAS = [3, 4, 5]; // en el orden de ponerPasto(), en oeste.js: corto, mediano, paja, juncos, cardos, alfalfa, fleco y terrones
const P = ponerPasto({ esc, uso, config: C });

// ---------- que se ve: el pasto nuevo, y nada del de siempre ----------
// Con pastoCuanto en 0 el juego no planta sus matas ni las revisa en cada cuadro (con pastoLejos en 0 se irian tambien los sembrados). Solo se prenden si se piden los juncos y los cardos, o para medir contra las de ahora
const CUANTO = A.pastoCuanto; let conViejas = false; function pone(que) { P.G.visible = que === 'nuevo'; const o = $('otras').checked; viejos.forEach((q, i) => { q.visible = q.count > 0 && (que === 'ahora' || o && OTRAS.includes(i)); }); }

// ---------- caminar y mirar ----------
const YO = { x: 0, z: 0, yaw: 0, pit: 0, ojo: num('ojo', 1.62), pasos: 0 }, teclas = new Set(); let agarra = null;
function va() { const [, p, a] = LUGARES[$('v').value], v = VISTAS.find(q => q.id === $('v').value); const [x, z] = p || [v.p[0], v.p[2]], [ax, az] = a || [v.a[0], v.a[2]]; Object.assign(YO, { x: num('x', x), z: num('z', z), yaw: num('yaw', Math.atan2(x - ax, z - az)), pit: num('pit', -.16) }); }
addEventListener('keydown', e => { if (!/INPUT|SELECT/.test(e.target.tagName)) teclas.add(e.code); }); addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear());
LZ.addEventListener('pointerdown', e => { document.activeElement?.blur(); agarra = [e.clientX, e.clientY]; LZ.setPointerCapture(e.pointerId); }); LZ.addEventListener('pointerup', () => { agarra = null; });
LZ.addEventListener('pointermove', e => { if (!agarra) return; YO.yaw += (e.clientX - agarra[0]) * .004; YO.pit = clamp(YO.pit + (e.clientY - agarra[1]) * .004, -1.5, 1.2); agarra = [e.clientX, e.clientY]; });
function camina(dt) {
  const f = (teclas.has('KeyW') || teclas.has('ArrowUp')) - (teclas.has('KeyS') || teclas.has('ArrowDown')), l = (teclas.has('KeyD') || teclas.has('ArrowRight')) - (teclas.has('KeyA') || teclas.has('ArrowLeft')), v = (teclas.has('ShiftLeft') ? 6 : 1.7) * dt / (Math.hypot(f, l) || 1), s = Math.sin(YO.yaw), c = Math.cos(YO.yaw), dx = (-s * f + c * l) * v, dz = (-c * f - s * l) * v;
  if (f || l) { YO.x += dx; YO.z += dz; const antes = Math.floor(YO.pasos / .38); YO.pasos += Math.hypot(dx, dz); const k = Math.floor(YO.pasos / .38); if (k !== antes && C.pisar) { const e = (k & 1 ? .13 : -.13) / v; P.pisa(YO.x - dz * e, YO.z + dx * e, .27); } } // un pie de cada lado
  cam.position.set(YO.x, suelo(YO.x, YO.z) + YO.ojo, YO.z); cam.rotation.set(YO.pit, YO.yaw, 0, 'YXZ');
}

// ---------- cada cuadro ----------
const talle = () => { R.setPixelRatio(Math.min(devicePixelRatio, A.puntos)); R.setSize(innerWidth, innerHeight); IMG.mide(LZ.width, LZ.height); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); dondeSombra.x = 1e9; }; addEventListener('resize', talle); talle();
let que = URLP.get('que') || 'nuevo', t = 0; const M = { hilo: [], cuadros: [] };
function escena() { recorta(); IMG.escena(); }
function dibuja(dt) {
  t += dt; U.t.value = IMG.t.value = num('t', t); camina(dt); cam.updateMatrixWorld(); const h0 = performance.now(); mirar(cam, LZ.height); A.pastoCuanto = conViejas || que === 'ahora' || $('otras').checked ? CUANTO : 0; if (OE.cuadro(cam)) R.shadowMap.needsUpdate = true; trabaja(); afinaSiFalta(); EST.corre();
  sombra();
  P.mat.wireframe = $('red').checked; if (que === 'nuevo') P.cuadro(cam, LZ.height, dt); R.info.reset(); pone(que); escena();
  if (IMG.hayContacto) IMG.sombra(); IMG.final(); M.hilo.push(performance.now() - h0); M.cuadros.push(performance.now());
}
const mallas = () => { const L = []; esc.traverse(o => { if (!o.isMesh || viejos.includes(o)) return; for (const m of [].concat(o.material)) L.push([o, m]); if (o.customDepthMaterial) L.push([o, o.customDepthMaterial]); }); return L; };
let vistos = 0; function afinaSiFalta() { let n = 0; for (const g of Object.values(OE.grupos)) n += g.children.length; if (n !== vistos) { vistos = n; afina(); } }
const med = L => { const q = [...L].sort((a, b) => a - b); return q.length ? q[q.length >> 1] : NaN; }, limpia = () => { M.hilo.length = M.cuadros.length = 0; }, dec = (x, d = 1) => Number.isFinite(x) ? x.toFixed(d).replace('.', ',') : '—', ent = x => Math.round(x).toLocaleString('es-AR');
const saca = () => ({ hilo: med(M.hilo), fps: (M.cuadros.length - 1) * 1000 / (M.cuadros.at(-1) - M.cuadros[0]) });

// Cuanto tarda un cuadro sin esperar a la pantalla: se dibujan varios seguidos y se espera a que la placa termine (leer un punto la obliga). Mirar los cuadros por segundo no alcanza, porque la pantalla nunca pasa de 60
const punto = new Uint8Array(4), tanda = n => { const h = performance.now(); for (let i = 0; i < n; i++) dibuja(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punto); return (performance.now() - h) / n; };
// Sin pasto y con pasto, ida y vuelta: asi el calor de la placa no favorece a ninguno. Con orden = ['nada', 'ahora', 'nuevo'] mide tambien las matas del juego
const espera = ms => new Promise(r => setTimeout(r, ms)); let midiendo = false;
async function mide(orden = ['nada', 'nuevo'], vueltas = 8, n = 12) {
  if (midiendo) return; midiendo = true; $('medir').disabled = true; $('medir').textContent = 'Midiendo…'; const era = que, T = Object.fromEntries(orden.map(k => [k, []])); conViejas = orden.includes('ahora'); if (conViejas) que = 'ahora'; await espera(150); while (obras() || EST.cuantos()) await espera(50);
  for (let v = 0; v < vueltas; v++) for (const k of v & 1 ? [...orden].reverse() : orden) { que = k; tanda(3); T[k].push(tanda(n)); await espera(10); }
  const F = Object.fromEntries(orden.map(k => [k, med(T[k])])); que = era; conViejas = false; limpia(); $('medir').disabled = false; $('medir').textContent = 'Medir cuánto cuesta'; midiendo = false;
  $('medidas').innerHTML = `<tr><td>Un cuadro sin pasto</td><td>${dec(F.nada)} ms</td></tr><tr><td>Un cuadro con pasto</td><td>${dec(F.nuevo)} ms</td></tr><tr><td>Lo que cuesta el pasto</td><td>${dec(F.nuevo - F.nada)} ms</td></tr>`; return { F, T };
}
$('medir').onclick = () => mide(); $('v').onchange = () => { va(); guarda(); }; muestra(); va();

camina(0); mirar(cam, LZ.height); OE.cuadro(cam); await fotosListas(); afinaSiFalta(); await EST.prepara(mallas()); que = 'nuevo'; do { dibuja(0); await espera(20); } while (EST.cuantos()); await fotosListas(); que = URLP.get('que') || 'nuevo'; $('carga').remove(); $('panel').hidden = URLP.has('limpio');
let antes = performance.now(), dato = 0; globalThis.PROTO = { lista: true, esc, uso, P, OE, U, R, YO, M, A, cam, viejos, mide, tanda, limpia, saca, obras, falta: EST.cuantos, fallas, C, cambia, set que(v) { que = v; } };
R.setAnimationLoop(ahora => {
  const dt = clamp((ahora - antes) / 1000, 0, .1); antes = ahora; dibuja(dt);
  if (ahora - dato < 500 || midiendo) return; dato = ahora; const m = saca(), c = P.cuenta(), f = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`; if (M.cuadros.length > 90) limpia();
  $('datos').innerHTML = f('Cuadros por segundo', dec(m.fps, 0)) + f('Trabajo del procesador', dec(m.hilo) + ' ms') + f('Hojas', ent(c.hojas)) + f('Triángulos', ent(c.triangulos)) + f('Dibujos', c.dibujos);
});
