// El ombu que eligio Facundo el 2/1/2027, entero y en su version simple. ?cual=a,b (cuales)&v=lejos&limpio (sin panel)&yaw=&pit=&d=&y= (altura a la que mira)
import * as THREE from '../src/lib/three.js';
import { GLTFLoader } from '../src/lib/three.js';
import { nuestro } from './nuestros.js';
import { R, esc, cam, camara, CAM, mira } from './escena.js';
import { cartel, ponCarteles } from './carteles.js';
const $ = id => document.getElementById(id), URLP = new URLSearchParams(location.search), metros = x => x.toFixed(1).replace('.', ',') + ' m';
// las dos mallas: entera hasta 60 m, simple hasta 120. Mas lejos es una foto
const MODELOS = { a: 'El ombú', b: 'El simple, de 60 a 120 m' }, VISTAS = { cerca: ['De cerca', { yaw: .25, pit: .1 }, 1], lejos: ['De lejos', { yaw: .25, pit: .03 }, 2.6] };
const cuales = (URLP.get('cual')?.split(',') ?? ['a']).filter(k => MODELOS[k]), L = await Promise.all(cuales.map(async k => { const o = await nuestro({ arbol: 'ombu0' }, k), b = new THREE.Box3().setFromObject(o); let n = 0; o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; } }); return { k, o, b, n, ancho: b.max.x - b.min.x }; }));
const AIRE = 5, total = L.reduce((a, l) => a + l.ancho, 0) + AIRE * (L.length - 1); let x = -total / 2;
const persona = async () => { const g = await new GLTFLoader().loadAsync('../mundo/vida/paisano.glb'), fuera = []; g.scene.traverse(m => { if (!m.isMesh) return; if (/^(lejos|puntito)/.test(m.name)) return fuera.push(m); m.frustumCulled = false; m.castShadow = true; m.material.side = THREE.DoubleSide; m.material.metalness = 0; }); for (const m of fuera) m.removeFromParent(); const mx = new THREE.AnimationMixer(g.scene); mx.clipAction(g.animations.find(a => /idle/i.test(a.name)) ?? g.animations[0]).play(); mx.update(1); return g.scene; }, gente = await Promise.all(L.map(persona));
for (const [i, l] of L.entries()) { const px = x + l.ancho / 2; l.o.position.x = px - (l.b.max.x + l.b.min.x) / 2; esc.add(l.o); x += l.ancho + AIRE; cartel(`${MODELOS[l.k]} · ${metros(l.b.max.y)} de alto`, { x: px, z: 6 }); gente[i].position.set(px + l.ancho * .2, 0, 5.5); esc.add(gente[i]); }
$('datos').innerHTML = L.map(l => `<tr><td>${MODELOS[l.k]}</td><td>${metros(l.b.max.y)} · copa ${metros(l.ancho)} · ${Math.round(l.n).toLocaleString('es-AR')} triángulos</td></tr>`).join('');
const ve = v => { const [, vista, lejos] = VISTAS[v]; esc.fog.near = 60 * lejos; esc.fog.far = 260 * lejos; cam.far = 900; const d = Math.max(total * .62 / Math.tan(cam.fov * Math.PI / 360) / cam.aspect, 24) * lejos; camara({ ...vista, d }); cam.updateProjectionMatrix(); for (const b of $('vistas').children) b.setAttribute('aria-pressed', b.dataset.v === v); };
$('vistas').replaceChildren(...Object.entries(VISTAS).map(([v, [n]]) => { const b = document.createElement('button'); b.textContent = n; b.dataset.v = v; b.onclick = () => ve(v); return b; })); ve(URLP.get('v') ?? 'cerca'); $('panel').hidden = URLP.has('limpio');
const alto = Math.max(...L.map(l => l.b.max.y)); globalThis.PROTO = { lista: true, CAM, R, para: () => R.setAnimationLoop(null) };
R.setAnimationLoop(() => { mira(0, +(URLP.get('y') ?? alto * .42), 0, Math.max(40, total * .8)); ponCarteles(); R.info.reset(); R.render(esc, cam); });
