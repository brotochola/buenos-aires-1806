// Pagina para ver si un cerco de tuna o de pita cambia de forma al alejarse. Las mallas y las distancias son las del juego: la tuna sale de mundo/oeste/taller/tunas.js, la pita de mundo/plantas/mallas.bin y cuando cambia cada una, de HASTA, en mundo/oeste/campo.js
// En la direccion: ?que=pita&d=45&yaw=.4&pit=.08&catalejo=0&antes=0&red=1
import * as THREE from '../src/lib/three.js';
import { mergeGeometries } from '../src/lib/three.js';
import { tuna, PENCAS } from '../mundo/oeste/taller/tunas.js';
import { cargaMallas, malla, TALLAS } from '../mundo/plantas/mallas.js';
import { HASTA } from '../mundo/oeste/campo.js';
import { R, esc, cam, camara, CAM, mira } from './escena.js';
import { cartel, sacaCarteles, ponCarteles } from './carteles.js';
const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search); for (const k of ['que', 'd']) if (URLP.has(k)) $(k).value = URLP.get(k); for (const k of ['catalejo', 'antes', 'red']) if (URLP.has(k)) $(k).checked = URLP.get(k) !== '0';

// la sombra que cada planta se hace a si misma viene aparte (ext): aca se la pone en el color
function lista(geo) { const g = geo.clone(), c = g.attributes.color, e = g.attributes.ext, C = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const s = e.getY(i); C[i * 3] = c.getX(i) * s; C[i * 3 + 1] = c.getY(i) * s; C[i * 3 + 2] = c.getZ(i) * s; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }
// la de lejos hasta el 2/1/2027, para comparar: otro sorteo, con 8 pies en vez de 12 y 61 pencas en vez de 231
function tunaDeAntes() { let sem = 500; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), P = [];
  const penca = (o, d, e, n) => { const p = [0, 0, 1, 0, 0, -1], ix = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; p.push(Math.cos(a), Math.sin(a), 0); ix.push(0, 2 + i, 2 + (i + 1) % 6, 1, 2 + (i + 1) % 6, 2 + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.translate(0, .95, 0);
    const v = az(), c = [.115 + v * .06, .165 + v * .06, .062 + v * .03]; g.applyMatrix4(new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromUnitVectors(Y, d).multiply(new THREE.Quaternion().setFromAxisAngle(Y, az() * 6.28)), V(e * .66, e, e * .15))); const C = [], E = []; for (let i = 0; i < 8; i++) { const y = g.attributes.position.getY(i); C.push(...c); E.push(y, .45 + .55 * Math.min(1, y / 1.3)); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('ext', new THREE.Float32BufferAttribute(E, 2)); P.push(g);
    if (n) for (let i = 0, k = 1 + (az() < .8) + (az() < .3); i < k; i++) { const f = V((az() - .5) * 1.8, .7 + az() * .6, (az() - .5) * 1.8).normalize().lerp(d, .3).normalize(); penca(o.clone().addScaledVector(d, e * (1.5 + az() * .3)), f, e * (.80 + az() * .2), n - 1); } };
  for (let i = 0; i < 8; i++) penca(V(-1.5 + (i + az()) / 8 * 3, -.05, (az() - .5) * .9), V((az() - .5) * .9, 1, (az() - .5) * .9).normalize(), (.24 + az() * .07) * 1.15, 2); return mergeGeometries(P); }

await cargaMallas(); const GEO = { tuna: TALLAS.map(t => lista(tuna(PENCAS[t]))), pita: TALLAS.map(t => lista(malla('cerco0', t))) }, VIEJA = lista(tunaDeAntes()), ANTES = 19; // ANTES: a cuantos metros cambiaba
const MAT = { tuna: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide }), pita: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }) };
// en el juego la luz no distingue el lado de atras de una hoja
MAT.pita.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
// tres cercos de dos tramos: el completo, el del juego y el de antes
const LARGO = 3, cercos = [0, 1, 2].map(() => { const g = new THREE.Group(); for (const e of [-.5, .5]) { const o = new THREE.Mesh(); o.position.x = e * LARGO; if (e > 0) o.rotation.y = Math.PI; o.castShadow = o.receiveShadow = true; g.add(o); } esc.add(g); return g; });
let hay = 0; function acomoda() { const q = $('que').value, antes = q === 'tuna' && $('antes').checked; $('fila_antes').hidden = q !== 'tuna'; hay = antes ? 3 : 2; sacaCarteles(); ['El completo', 'El del juego, a esa distancia', 'Cómo era antes'].slice(0, hay).forEach((t, i) => { const x = (i - (hay - 1) / 2) * 7.4; cercos[i].position.x = x; cartel(t, { x, z: 1.1 }); }); cercos[2].visible = antes; }
$('que').onchange = $('antes').onchange = acomoda; acomoda(); camara({ yaw: 0, pit: .09, d: +$('d').value }); CAM.min = 4; $('d').oninput = () => { CAM.d = +$('d').value; };
const num = x => Math.round(x).toLocaleString('es-AR'), cuantos = g => g.index.count / 3; globalThis.PROTO = { CAM, R, cam };
R.setAnimationLoop(() => { const q = $('que').value, d = CAM.d, [z, a] = HASTA[q + '0'], k = d < z ? 0 : d < a ? 1 : 2, mallas = [GEO[q][0], GEO[q][k], d < ANTES ? GEO.tuna[0] : VIEJA]; MAT[q].wireframe = $('red').checked;
  cercos.forEach((g, i) => { for (const o of g.children) { o.geometry = mallas[i]; o.material = MAT[q]; } }); $('metros').textContent = d.toFixed(0) + ' m'; if (document.activeElement !== $('d')) $('d').value = d;
  const ancho = hay * 7.4 + 7, fov = $('catalejo').checked ? 2 * Math.atan(ancho / cam.aspect / 2 / d) * 180 / Math.PI : 60; if (Math.abs(cam.fov - fov) > .001) { cam.fov = fov; cam.updateProjectionMatrix(); } mira(-ancho * .1, .8, 0, 16); ponCarteles(); R.info.reset(); R.render(esc, cam);
  const filas = [['Se ve la versión', ['completa', 'media', 'de lejos'][k]], ['Triángulos por tramo', `${num(cuantos(mallas[0]))} · ${num(cuantos(mallas[1]))}${hay > 2 ? ' · ' + num(cuantos(mallas[2])) : ''}`], ['Cambia a los', `${z} y ${a} m`]], t = filas.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join(''); if ($('datos').innerHTML !== t && $('datos').dataset.t !== t) { $('datos').innerHTML = t; $('datos').dataset.t = t; } });
