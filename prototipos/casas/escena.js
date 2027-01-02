import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { terreno, altura } from './terreno.js';
import { cielo, SOL } from './cielo.js';
import * as D from './disposicion.js';
import { rancho, texturas, asentar } from '../../mundo/oeste/rancho.js';
import { monticulos, detalle, pintar, suelo } from './asiento.js';
import * as S from './sueltas.js';
import * as LOD from './lod.js';
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search);
const ren = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio, 1.75)); ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.shadowMap.autoUpdate = false;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .1, 4000), ctl = new OrbitControls(cam, ren.domElement);
Object.assign(ctl, { enableDamping: true, dampingFactor: .08, maxPolarAngle: 1.56, minDistance: 1.5, maxDistance: 120 });
esc.fog = new THREE.FogExp2(0xb4b2a8, .0022);
const cl = cielo(); esc.add(cl);
{ const e2 = new THREE.Scene(), c2 = cielo(); c2.material.uniforms.disco.value = 0; c2.scale.setScalar(10); e2.add(c2); const pm = new THREE.PMREMGenerator(ren);
  const tm = ren.toneMapping; ren.toneMapping = THREE.NoToneMapping; esc.environment = pm.fromScene(e2, 0, .1, 100).texture; ren.toneMapping = tm; esc.environmentIntensity = .6; }
const sol = new THREE.DirectionalLight(0xffdfb6, 4.8); sol.castShadow = true; sol.shadow.mapSize.set(4096,4096); sol.shadow.bias = -.0004; sol.shadow.normalBias = .05;
Object.assign(sol.shadow.camera, { left:-75, right:75, top:60, bottom:-60, near:1, far:320 }); sol.position.copy(SOL).multiplyScalar(160); esc.add(sol, sol.target);
const tl = new THREE.TextureLoader(), aniso = ren.capabilities.getMaxAnisotropy();
const tex = async (n, color) => { const t = await tl.loadAsync((/^(barro|pasto|tierra)/.test(n) ? 'tex/' : '../../mundo/oeste/tex/rancho/')+n+'.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
function medir(){ const w = innerWidth, h = innerHeight; ren.setSize(w,h,false); cam.aspect = w/h; cam.fov = w<h ? 58 : 42; cam.updateProjectionMatrix(); }
addEventListener('resize', medir); medir();
function mirar(k){ const v = D.vistas[k]; if(!v) return; cam.position.set(...v.de); cam.position.y += altura(v.de[0],v.de[2]); ctl.target.set(...v.a); ctl.target.y += altura(v.a[0],v.a[2]); ctl.update();
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k===k)); }
for (const k in D.vistas) { const b = document.createElement('button'); b.textContent = D.vistas[k].nombre; b.dataset.k = k; b.onclick = () => mirar(k); $('nav').append(b); }
$('#cred ul').innerHTML = D.creditos.map(([n,u,a,l,c]) => `<li><a href="https://sketchfab.com/3d-models/${u}" target="_blank" rel="noopener">${n}</a>, de ${a} (${l}). ${c}.</li>`).join('') + '<li>Texturas del suelo, la cal y las tablas: Poly Haven (CC0)</li>';
mirar(Q.get('v') || Object.keys(D.vistas)[0]);
ren.setAnimationLoop(() => { ctl.update(); const m = altura(cam.position.x,cam.position.z)+.5; if (cam.position.y<m) cam.position.y = m; LOD.repartir(cam, ren.shadowMap.needsUpdate); ren.render(esc, cam); cuenta(); });
let ult = 0; function cuenta(){ const a = performance.now(); if (a-ult < 400) return; ult = a; $('#caras').textContent = `${Math.round(ren.info.render.triangles/1000).toLocaleString('es-AR')} mil triángulos en pantalla`; }
for (const b of document.querySelectorAll('#nivel button')) b.onclick = () => { LOD.estado.fuerza = +b.dataset.n; document.querySelectorAll('#nivel button').forEach(q => q.setAttribute('aria-pressed', q === b)); };
const ter = await terreno(D, tex, pintar), caras = window.caras = {}; esc.add(ter); { const m = monticulos(ter.material); caras.monticulos = m.userData.caras; esc.add(m); }
const t = await texturas(tex);
{ // techos escaneados, con sus tres versiones: usan todos la textura del de cerca
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), techo = async n => { let mat; return Promise.all(['','_1','_2'].map(q => gl.loadAsync(`modelos/${n}${q}.glb`))).then(G => G.map(({ scene:g }) => { g.traverse(o => { if (!o.isMesh) return; if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); mat ||= new THREE.MeshStandardMaterial({ map:o.material.map, side:THREE.DoubleSide, roughness:1 }); o.material = mat; }); g.rotation.y = Math.PI/2; return g; })); };
  for (const c of D.ranchos) { const T = c.techoDe && await techo(c.techoDe), y = altura(c.x,c.z)+(c.y||0), M = new THREE.Matrix4().makeRotationY(c.r).setPosition(c.x,y,c.z); caras[c.nombre] = LOD.casa(esc, c.nombre, [0,1,2].map(nivel => { const g = rancho(t, { ...c, nivel, base:y+.04 }); if (T) g.add(T[nivel]); return g; }), M); }
  const M = S.materiales(t); for (const [que, L] of [['pozo',D.pozos],['ramas',D.ramas],['escombro',D.escombros]]) for (const c of L) { const y = suelo(c.x,c.z)-(que === 'pozo' ? .1 : .03), g = S[que](t, M, c, y+.02); g.position.set(c.x,y,c.z); g.rotation.y = c.r||0; esc.add(g); caras[que] = (caras[que]||0)+g.userData.caras; }
  const d = detalle(t); caras.detalle = d.userData.caras; esc.add(d); ren.shadowMap.needsUpdate = true; }
// Borra el suelo que trae cada escaneo, con borde irregular
function recorte(mat, o, [r, h]) { const m = mat.clone(); m.onBeforeCompile = s => { s.uniforms.uC = { value: o.position }; s.uniforms.uR = { value: new THREE.Vector2(r,h) };
  s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vW; uniform vec3 uC; uniform vec2 uR; float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nif(vW.y<uC.y+uR.y){float q=length(vW.xz-uC.xz)/uR.x+(vv(vW.xz*3.)-.5)*.35+(vv(vW.xz*11.)-.5)*.22+(hh(floor(vW.xz*90.))-.5)*.22; if(q>1.) discard;}`); };
  m.customProgramCacheKey = () => 'recorte'; return m; }
const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), nombres = [...new Set(D.cosas.map(c => c.m))]; let hechos = 0;
const avance = () => $('#carga').textContent = hechos<nombres.length ? `Cargando modelos: ${hechos} de ${nombres.length}` : ''; avance();
await Promise.all(nombres.map(async n => { try {
  const g = (await gl.loadAsync(`modelos/${n}.glb`)).scene;
  g.traverse(o => { if (o.isMesh) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    if (o.material.isMeshBasicMaterial) o.material = new THREE.MeshStandardMaterial({ map: o.material.map, side: o.material.side, roughness: 1, metalness: 0 }); o.castShadow = o.receiveShadow = true; for (const t of [o.material.map,o.material.normalMap]) if (t) t.anisotropy = aniso; } });
  for (const c of D.cosas.filter(c => c.m===n)) { const o = g.clone(), y0 = suelo(c.x,c.z); o.position.set(c.x, (c.alt ? altura(c.x,c.z) : y0)+(c.y||0), c.z); o.rotation.set(c.rx||0, c.r||0, c.rz||0); o.scale.setScalar(c.s||1); o.traverse(q => { if (q.isMesh) q.material = asentar(c.corte ? recorte(q.material, o, c.corte) : q.material.clone(), t.tierra, y0-.01, c.sucio||.14, 1); }); esc.add(o); }
  ren.shadowMap.needsUpdate = true;
 } catch (e) { console.error('modelo', n, e); } hechos++; avance(); }));
window.listo = true;
