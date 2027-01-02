// Lo que hacen los vecinos en la calle, de cerca, antes de pasarlo al juego: una pared encalada y un piso de tierra, con la gente, la luz y la imagen final del juego.
// En la direccion queda lo que se elige: ?v=hombre_Sentado&hora=manana&ritmo=1. Ademas: &g=.6&alza=.2&d=2.4 para la camara, &seg=12 para pararlos en ese segundo, y &limpio para sacar el panel
import * as THREE from '../src/lib/three.js';
import { cargarVida } from '../mundo/vida/vida.js';
import { PARED } from '../mundo/vida/calle.js';
import { mallaEscoba, agarraEscoba } from '../mundo/vida/escoba.js';
import { materia, materiaGente, animaEnPlaca, tGente, U, RUIDO, tRuido, fotosListas } from '../src/dibujo/materia.js';
import { mirar, recorta, SOLO_SOMBRA, soloLoQueSeVe } from '../src/dibujo/recorte.js';
import { atajo } from '../src/dibujo/juntar.js';
import { ponerImagen } from '../src/dibujo/imagen.js';
import { ponerEstreno } from '../src/dibujo/estreno.js';
import { A } from '../src/ajustes.js';
import { suave, clamp } from '../src/datos.js';
import { SITIO } from '../src/rutas.js';

const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search), num = (k, d) => URLP.has(k) && isFinite(+URLP.get(k)) ? +URLP.get(k) : d, espera = ms => new Promise(r => setTimeout(r, ms));
const HORAS = { manana: ['Mañana', 8.8, 1.75, 1.42], atardecer: ['Atardecer', 16.9, 1.9, 1.75] }, RITMOS = { 1: ['Normal'], .25: ['Lento'], 0: ['Quietos'] }; // HORAS: hora, CIELO (visor.js) y cuanto se aclara la imagen
const QUIEN = { hombre: 'Vecino', paisano: 'Paisano', negro: 'Esclavo', senor: 'Señor', negra: 'Esclava', mujer: 'Mujer', senora: 'Señora' }, HACEN = { Habla: 'Charla', Oye: 'Escucha', Espera: 'Espera', Fuma: 'Fuma', Espalda: 'De espaldas a la pared', Hombro: 'De hombro', Sentado: 'Sentado', Duerme: 'Duerme la mona', Pide: 'Pide limosna', Barre: 'Barre', Reza: 'Reza la oración', Saluda: 'Saluda', Walk_Lento: 'Camina despacio', Walk_Rapido: 'Camina apurado', Walk_Mona: 'Camina borracho' }, PARED_ = /^(Espalda|Hombro|Sentado|Duerme|Pide)$/;
const C = { quien: 'todos', hace: 'todo', hora: HORAS[URLP.get('hora')] ? URLP.get('hora') : 'manana', ritmo: RITMOS[URLP.get('ritmo')] ? URLP.get('ritmo') : '1' };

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

// ---------- la pared y el piso ----------
{ const tierra = new THREE.Mesh(new THREE.PlaneGeometry(120, 60).rotateX(-Math.PI / 2), materia('tierra', '#8a7355', '#d39a2c')); tierra.receiveShadow = true; esc.add(tierra);
  const f = new THREE.Shape(), a = 22, h = 3.4; f.moveTo(-a, 0); f.lineTo(a, 0); f.lineTo(a, h); f.lineTo(-a, h); const g = new THREE.ExtrudeGeometry(f, { depth: .5, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 4 }); g.translate(0, 0, -.55); const o = new THREE.Mesh(g, materia('cal', '#d8d2c2', '#d39a2c')); o.castShadow = o.receiveShadow = true; esc.add(o); }
const V = await cargarVida({ materiaGente, animaEnPlaca, tGente, sol: haciaSol, madera: (m, x) => materia(m.name, m.color, '#d39a2c', x) }); esc.add(V.grupo); V.grupo.traverse(o => { if (o.isMesh && o.material?.userData?.hacer) o.material = o.material.userData.hacer(); });

// ---------- la gente: uno por cada cosa que hace cada cuerpo. Los que se apoyan, contra la pared; los que caminan van y vienen ----------
const FICHA = {}, LUGAR = {}; let T = 0;
for (const q in QUIEN) for (const n in HACEN) if (V.modelo(q).animations.some(a => a.name === n)) { const s = V.persona(q, n, { i: 0, j: 0 }); s.caja.scale.setScalar(1); s.vel = 1; s.calle = true; s.fase = 0; FICHA[q + '_' + n] = s; s.n_ = n; s.anda = /^Walk/.test(n); s.fuera = true; }
const escobas = []; for (const k in FICHA) if (/_Barre$/.test(k)) { const o = mallaEscoba(materia); o.visible = false; FICHA[k].caja.add(o); esc.add(FICHA[k].caja); escobas.push([FICHA[k], o]); }
const pon = (k, x, z, g) => { const s = FICHA[k]; if (!s) return; s.fuera = false; s.x0 = x; s.caja.position.set(x, 0, z); s.caja.rotation.y = s.g0 = g; s.px = x; s.pz = z; s.sale = T; if (/^(Saluda|Reza)$/.test(s.n_)) V.gesto(s, s.n_); };
const ESCENA = [['negro_Sentado', -7.4, PARED, 0], ['paisano_Duerme', -5.9, PARED, 0], ['paisano_Espalda', -3.9, PARED, 0], ['hombre_Habla', -3.1, 1.6, 1.35], ['negra_Hombro', -.9, PARED, 0], ['mujer_Oye', -1.9, 1.9, -1.8], ['hombre_Duerme', .6, PARED, 0], ['negro_Barre', 2.3, 1.2, .5], ['senor_Habla', 3.6, 2.2, 1.5], ['senora_Oye', 4.7, 2.3, -1.6], ['hombre_Fuma', 5.3, .8, .2], ['paisano_Pide', 6.7, PARED, 0], ['negra_Walk_Lento', -2, 3.4, 1.571], ['hombre_Walk_Rapido', 4, 4.2, -1.571], ['paisano_Walk_Mona', 7, 3, -1.571]];
function reparte() { // quien y que: uno solo, todos los que hacen lo mismo, o la calle entera
  for (const k in FICHA) FICHA[k].fuera = true; if (C.hace === 'todo' && C.quien === 'todos') { for (const e of ESCENA) pon(...e); return; }
  const L = Object.keys(FICHA).filter(k => { const i = k.indexOf('_'); return (C.quien === 'todos' || k.slice(0, i) === C.quien) && (C.hace === 'todo' || k.slice(i + 1) === C.hace); }), d = 1.45; L.forEach((k, i) => pon(k, (i - (L.length - 1) / 2) * d, PARED_.test(FICHA[k].n_) ? PARED : 1.2, FICHA[k].anda ? 1.571 : 0)); }
{ const v = (URLP.get('v') || '').match(/^([a-z]+)_(.+)$/); if (v) { if (QUIEN[v[1]] || v[1] === 'todos') C.quien = v[1]; if (HACEN[v[2]] || v[2] === 'todo') C.hace = v[2]; } }
function mueve(dt) { T += dt; for (const k in FICHA) { const s = FICHA[k], p = s.caja.position; if (s.fuera || !s.anda) continue; const v = V.paso(s), mona = s.n_ === 'Walk_Mona', t = T - s.sale, g = s.g0 + (mona ? Math.sin(t * .9) * .5 + Math.sin(t * 2.3) * .2 : 0); s.caja.rotation.y = g; p.x += Math.sin(g) * v * dt; p.z += Math.cos(g) * v * dt; if (Math.abs(p.x - s.x0) > 5) { p.x = s.x0 - Math.sign(p.x - s.x0) * 4.9; s.px = p.x; } }
  for (const [s, o] of escobas) { o.visible = !s.fuera; if (!s.fuera) agarraEscoba(V, s, o); } }

// ---------- la camara ----------
const YO = { g: num('g', .35), alza: num('alza', .12), d: num('d', 7), x: num('x', 0), y: num('y', .95), z: num('z', .8) }, ojo = new THREE.Vector3(); let agarra = null, t = 0;
LZ.addEventListener('pointerdown', e => { document.activeElement?.blur(); agarra = [e.clientX, e.clientY]; LZ.setPointerCapture(e.pointerId); }); LZ.addEventListener('pointerup', () => { agarra = null; }); LZ.addEventListener('pointermove', e => { if (!agarra) return; YO.g = clamp(YO.g - (e.clientX - agarra[0]) * .006, -1.5, 1.5); YO.alza = clamp(YO.alza + (e.clientY - agarra[1]) * .005, -.05, 1.4); agarra = [e.clientX, e.clientY]; });
LZ.addEventListener('wheel', e => { e.preventDefault(); YO.d = clamp(YO.d * Math.exp(e.deltaY * .001), .9, 40); }, { passive: false }); const teclas = { KeyA: [-1, 0], KeyD: [1, 0], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }, va = new Set(); addEventListener('keydown', e => { va.add(e.code); if (e.code === 'KeyH' && !e.repeat) $('panel').hidden = !$('panel').hidden; }); addEventListener('keyup', e => va.delete(e.code)); addEventListener('blur', () => va.clear());
function camara(dt) { for (const k of va) if (teclas[k]) YO.x = clamp(YO.x + teclas[k][0] * dt * 3, -14, 14); const c = Math.cos(YO.alza) * YO.d; ojo.set(YO.x, YO.y, YO.z); cam.position.set(ojo.x + Math.sin(YO.g) * c, Math.max(.15, ojo.y + Math.sin(YO.alza) * YO.d), Math.max(.3, ojo.z + Math.cos(YO.g) * c)); cam.lookAt(ojo); }

// ---------- el panel ----------
function usa() { const q = new URLSearchParams(location.search); for (const b of document.querySelectorAll('.opciones button')) b.setAttribute('aria-pressed', b.dataset.v === C[b.parentNode.dataset.k]); q.set('v', C.quien + '_' + C.hace); q.set('hora', C.hora); q.set('ritmo', C.ritmo); history.replaceState(null, '', '?' + q); reparte(); }
for (const [id, L, k, hace] of [['quienes', { todos: 'Todos', ...QUIEN }, 'quien'], ['hacen', { todo: 'De todo', ...HACEN }, 'hace'], ['ritmos', RITMOS, 'ritmo'], ['horas', HORAS, 'hora', () => luz()]]) { $(id).dataset.k = k; $(id).replaceChildren(...Object.entries(L).sort((a, b) => k === 'ritmo' ? b[0] - a[0] : 0).map(([v, n]) => { const b = document.createElement('button'); b.textContent = [].concat(n)[0]; b.dataset.v = v; b.onclick = () => { C[k] = v; if (!Object.keys(FICHA).some(f => (C.quien === 'todos' || f.startsWith(C.quien + '_')) && (C.hace === 'todo' || f.endsWith('_' + C.hace)))) C[k === 'quien' ? 'hace' : 'quien'] = k === 'quien' ? 'todo' : 'todos'; /* ese no hace eso */ hace?.(); usa(); b.blur(); }; return b; })); }

// ---------- cada cuadro ----------
const talle = () => { R.setPixelRatio(Math.min(devicePixelRatio, A.puntos)); R.setSize(innerWidth, innerHeight); IMG.mide(LZ.width, LZ.height); cam.fov = 42; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); dondeSombra.x = 1e9; }; addEventListener('resize', talle); talle(); let cuesta = 0, hora = 0;
function dibuja(dt, lento = dt * +C.ritmo) { t += dt; hora += lento * 1000; U.t.value = IMG.t.value = t; camara(dt); cam.updateMatrixWorld(); mirar(cam, LZ.height); mueve(lento); const a = performance.now(); V.actualiza(dt, cam.position, 999, hora); cuesta += (performance.now() - a - cuesta) * .05; sombra(); EST.corre(); R.info.reset(); recorta(); IMG.escena(); if (IMG.hayContacto) IMG.sombra(); IMG.final(); }
const mallas = () => { const L = []; esc.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) L.push([o, m]); }); return L; }, en = seg => { for (let i = 0; i < seg * 10; i++) { mueve(.1); hora += 100; V.actualiza(.1, cam.position, 999, hora); } };
{ const g = R.shadowMap.render; R.shadowMap.render = (l, s, c) => { const a = V.dobles(true); g(l, s, c); V.dobles(a); }; }
await luz(); usa(); camara(0); V.probador(); await fotosListas(); await EST.prepara(mallas()); do { dibuja(0); await espera(20); } while (EST.cuantos()); await fotosListas(); if (URLP.has('seg')) en(num('seg', 0)); $('carga').remove(); $('panel').hidden = URLP.has('limpio');
let antes = performance.now(), dato = antes, cuadros = 0; globalThis.PROTO = { lista: true, esc, YO, C, R, cam, V, FICHA, HACEN, QUIEN, usa, luz, dibuja, en, EST, pon };
R.setAnimationLoop(ahora => { const dt = clamp((ahora - antes) / 1000, 0, .1); antes = ahora; dibuja(dt); cuadros++; if (ahora - dato < 500) return; const n = (x, k = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: k }); $('datos').innerHTML = `<tr><td>Cuadros por segundo</td><td>${n(cuadros * 1000 / (ahora - dato))}</td></tr><tr><td>Mover a la gente tarda</td><td>${n(cuesta, 2)} ms</td></tr>`; dato = ahora; cuadros = 0; });
