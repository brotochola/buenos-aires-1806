// Pagina para ver si un cerco de tuna o de pita cambia de forma al alejarse: dos cercos, como era antes y como es ahora, y la camara que se aleja sola y vuelve
// Las mallas y las distancias de ahora son las del juego: la tuna sale de mundo/oeste/taller/tunas.js, la pita de mundo/plantas/mallas.bin y cuando cambia cada una, de HASTA, en mundo/oeste/campo.js
// En la direccion: ?que=pita&d=45 (con d se queda quieta ahi) &yaw=.4&pit=.08&real=1&red=1
import * as THREE from '../src/lib/three.js';
import { mergeGeometries } from '../src/lib/three.js';
import { tuna, PENCAS } from '../mundo/oeste/taller/tunas.js';
import { cargaMallas, malla, TALLAS } from '../mundo/plantas/mallas.js';
import { HASTA } from '../mundo/oeste/campo.js';
import { R, esc, cam, camara, CAM, mira } from './escena.js';
import { cartel, sacaCarteles, ponCarteles } from './carteles.js';
const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search), BOTONES = [...document.querySelectorAll('[data-que]')]; for (const k of ['real', 'red']) if (URLP.has(k)) $(k).checked = URLP.get(k) !== '0';

// la sombra que cada planta se hace a si misma viene aparte (ext): aca se la pone en el color
function lista(geo) { const g = geo.clone(), c = g.attributes.color, e = g.attributes.ext, C = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const s = e.getY(i); C[i * 3] = c.getX(i) * s; C[i * 3 + 1] = c.getY(i) * s; C[i * 3 + 2] = c.getZ(i) * s; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }
// la de lejos hasta el 2/1/2027, para comparar: otro sorteo, con 8 pies en vez de 12 y 61 pencas en vez de 231
function tunaDeAntes() { let sem = 500; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), P = [];
  const penca = (o, d, e, n) => { const p = [0, 0, 1, 0, 0, -1], ix = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; p.push(Math.cos(a), Math.sin(a), 0); ix.push(0, 2 + i, 2 + (i + 1) % 6, 1, 2 + (i + 1) % 6, 2 + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.translate(0, .95, 0);
    const v = az(), c = [.115 + v * .06, .165 + v * .06, .062 + v * .03]; g.applyMatrix4(new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromUnitVectors(Y, d).multiply(new THREE.Quaternion().setFromAxisAngle(Y, az() * 6.28)), V(e * .66, e, e * .15))); const C = [], E = []; for (let i = 0; i < 8; i++) { const y = g.attributes.position.getY(i); C.push(...c); E.push(y, .45 + .55 * Math.min(1, y / 1.3)); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('ext', new THREE.Float32BufferAttribute(E, 2)); P.push(g);
    if (n) for (let i = 0, k = 1 + (az() < .8) + (az() < .3); i < k; i++) { const f = V((az() - .5) * 1.8, .7 + az() * .6, (az() - .5) * 1.8).normalize().lerp(d, .3).normalize(); penca(o.clone().addScaledVector(d, e * (1.5 + az() * .3)), f, e * (.80 + az() * .2), n - 1); } };
  for (let i = 0; i < 8; i++) penca(V(-1.5 + (i + az()) / 8 * 3, -.05, (az() - .5) * .9), V((az() - .5) * .9, 1, (az() - .5) * .9).normalize(), (.24 + az() * .07) * 1.15, 2); return mergeGeometries(P); }
// y la pita de media distancia y de lejos, tal como estaban en el juego. Cada punto: lugar, color (con su sombra ya puesta) y hacia donde mira
const PITA = [{ n: 3093, ni: 8505, lo: [-2.14348, -.28923, -1.38783], esc: [4.05707, 1.59884, 2.87739], p: 0, c: 18560, m: 27840, i: 37120 }, { n: 459, ni: 819, lo: [-2.21865, -.05062, -1.25543], esc: [4.19046, 1.37811, 2.71883], p: 54132, c: 56888, m: 58268, i: 59648 }];
const pitaDeAntes = b => PITA.map(r => { const p = new Uint16Array(b, r.p, r.n * 3), c = new Uint8Array(b, r.c, r.n * 3), P = new Float32Array(r.n * 3), C = new Float32Array(r.n * 3); for (let i = 0; i < r.n * 3; i++) { P[i] = r.lo[i % 3] + p[i] / 65535 * r.esc[i % 3]; C[i] = (c[i] / 255) ** 2; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, r.m, r.n * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, r.i, r.ni), 1)); return g; });

const [vieja] = await Promise.all([fetch('pita_antes.bin').then(r => r.arrayBuffer()).then(pitaDeAntes), cargaMallas()]);
const AHORA = { tuna: TALLAS.map(t => lista(tuna(PENCAS[t]))), pita: TALLAS.map(t => lista(malla('cerco0', t))) }, V = lista(tunaDeAntes()), ANTES = { tuna: [AHORA.tuna[0], V, V], pita: [AHORA.pita[0], ...vieja] }, HASTA_ANTES = { tuna: [19, 19], pita: [7, 24] }; // a cuantos metros cambiaba
const DICE = { tuna: '<b>Antes</b>, a los 19 metros, se cambiaba por otro cactus, más bajo y con huecos.', pita: '<b>Antes</b> perdía hojas a los 7 metros, y a los 24 quedaba pelada y casi blanca.' };
const MAT = { tuna: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide }), pita: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }) };
// en el juego la luz no distingue el lado de atras de una hoja
MAT.pita.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
// dos cercos de dos tramos: a la izquierda el de antes y a la derecha el de ahora
const LARGO = 3, APARTE = 7.6, cercos = [-1, 1].map(s => { const g = new THREE.Group(); for (const e of [-.5, .5]) { const o = new THREE.Mesh(); o.position.x = e * LARGO; if (e > 0) o.rotation.y = Math.PI; o.castShadow = o.receiveShadow = true; g.add(o); } g.position.x = s * APARTE / 2; esc.add(g); return g; });
const CARTEL = [-1, 1].map(s => cartel('', { x: s * APARTE / 2, z: 1.1 })), num = x => Math.round(x).toLocaleString('es-AR'), cual = (d, [a, b]) => d < a ? 0 : d < b ? 1 : 2;
let que = '', solo = !URLP.has('d'), t = 0, antes = 0, puesto = ''; const CERCA = 12, LEJOS = 60, TARDA = 9; // se aleja y vuelve sola: de CERCA a LEJOS en TARDA segundos
const elige = q => { que = q; puesto = ''; $('mirar').innerHTML = 'Mirá los dos cercos mientras te alejás. ' + DICE[q] + ' <b>Ahora</b> tiene que verse siempre igual.'; for (const b of BOTONES) b.setAttribute('aria-pressed', b.dataset.que === q); }, anda = si => { solo = si; $('solo').textContent = si ? 'Parar' : 'Alejarse y volver'; if (si) t = Math.acos(1 - 2 * Math.min(1, Math.max(0, (CAM.d - CERCA) / (LEJOS - CERCA)))) / Math.PI * TARDA; };
for (const b of BOTONES) b.onclick = () => elige(b.dataset.que); $('solo').onclick = () => anda(!solo); R.domElement.addEventListener('wheel', () => { if (solo) anda(false); }); $('d').oninput = () => { anda(false); CAM.d = +$('d').value; };
camara({ yaw: 0, pit: .09, d: CERCA }); CAM.min = 5; elige(URLP.get('que') === 'pita' ? 'pita' : 'tuna'); anda(solo); globalThis.PROTO = { CAM, R, cam, elige, anda };
R.setAnimationLoop(ms => { const dt = Math.min(.1, (ms - antes) / 1000); antes = ms; if (solo) { t += dt; CAM.d = CERCA + (LEJOS - CERCA) * (.5 - .5 * Math.cos(t / TARDA * Math.PI)); }
  const d = CAM.d, a = cual(d, HASTA_ANTES[que]), h = cual(d, HASTA[que + '0']), red = $('red').checked, real = $('real').checked, k = que + a + h + red + real;
  if (k !== puesto) { puesto = k; MAT[que].wireframe = red; [ANTES[que][a], AHORA[que][h]].forEach((g, i) => { for (const o of cercos[i].children) { o.geometry = g; o.material = MAT[que]; } CARTEL[i].textContent = (i ? 'Ahora' : 'Antes') + (real ? '' : ' · ' + num(g.index.count / 3) + ' triángulos'); }); }
  const m = Math.round(d); if (+$('metros').dataset.m !== m) { $('metros').dataset.m = m; $('metros').textContent = m + (m === 1 ? ' metro' : ' metros'); } if (solo || document.activeElement !== $('d')) $('d').value = d;
  const ancho = APARTE * 2 + 5, fov = real ? 60 : 2 * Math.atan(ancho / cam.aspect / 2 / d) * 180 / Math.PI; if (Math.abs(cam.fov - fov) > .001) { cam.fov = fov; cam.updateProjectionMatrix(); } mira(real ? 0 : -ancho * .1, .8, 0, 16); ponCarteles(); R.info.reset(); R.render(esc, cam); });
