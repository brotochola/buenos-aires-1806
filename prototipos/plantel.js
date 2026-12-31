// Plantas del prototipo: mallas con el color en cada punto y un dibujo de nervaduras compartido (las guarda prototipos/taller/plantas.mjs). El viento las mueve en la placa.
import * as THREE from '../src/lib/three.js';
import { GLTFLoader } from '../src/lib/three.js';
import { reloj } from './manada.js';
export const viento = { value: .35 }, TALLAS = ['cerca', 'medio', 'lejos']; // viento: 0 nada, 1 fuerte
const mapas = {}, traeMapa = n => mapas[n] ??= new THREE.TextureLoader().loadAsync(new URL('plantas/nervios_' + n + '.webp', import.meta.url).href).then(t => { t.flipY = false; t.anisotropy = 4; return t; });

// que canal del dibujo tiene las nervaduras y cual el relieve, segun el mapa
const CANAL = { gardenLeaf: 'max(n.r,n.b*.8)', tissue: 'n.g*step(.5,vParte)*step(vParte,1.5)', climber: 'n.g*step(.5,vParte)*step(vParte,1.5)', produce: 'n.r*step(.5,vParte)*step(vParte,1.5)' };
const MECE = `attribute float _viento,_parte;uniform float tG,uV;
vec3 mece(vec3 p,mat4 I){vec2 o=I[3].xz;float r=sin(dot(o,vec2(.31,.23))-tG*1.1)*.5+.5,a=uV*_viento*length(p.y+.02);return p+vec3(.55+.45*r+.25*sin(tG*3.1+o.x*3.+p.x*5.),-.18*(.5+r),.25*sin(tG*2.3+o.y*2.7+p.z*4.))*a*.42;}`;
function aire(m, mapa) { m.onBeforeCompile = s => { s.uniforms.tG = reloj; s.uniforms.uV = viento; s.uniforms.tNer = { value: mapa?.t ?? null };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MECE + 'attribute float _fina;varying float vFina,vParte;varying vec2 vHoja;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=mece(transformed,instanceMatrix);vFina=_fina;vParte=_parte;vHoja=uv;');
  if (mapa) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFina,vParte;varying vec2 vHoja;uniform sampler2D tNer;')
    .replace('#include <color_fragment>', mapa.t ? `#include <color_fragment>\n{vec4 n=texture2D(tNer,vHoja);float v=${CANAL[mapa.n] ?? '0.'};diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+vec3(.045,.05,.03),v*.75);}` : '#include <color_fragment>')
    // la hoja deja pasar un poco del sol que le pega del otro lado
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.2,.55)*directionalLights[0].color*max(0.,dot(-geometryNormal,directionalLights[0].direction))*vFina*.30;\n#endif`); };
  m.customProgramCacheKey = () => 'planta' + (mapa ? mapa.n : 'sombra'); return m; }

export async function traePlanta(nombre) { const g = await new GLTFLoader().loadAsync(new URL('plantas/' + nombre + '.glb', import.meta.url).href), datos = g.scene.userData, geos = {}; let m; g.scene.traverse(o => { if (o.isMesh) { geos[o.name] = o.geometry; m ??= o.material; } }); m.side = THREE.DoubleSide; const t = datos.mapa ? await traeMapa(datos.mapa) : null; return { nombre, ...datos, geos, material: aire(m, { t, n: datos.mapa ?? 'liso' }), sombra: aire(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), null) }; }

// Un monton de matas de la misma especie: un dibujo por variante y tamaño. Los puntos son [x, z, giro, talle, altura]
export class Matas {
  constructor(planta, puntos, hasta = [5, 14]) { this.planta = planta; this.hasta = hasta; this.fijo = null; this.grupo = new THREE.Group(); this.lista = puntos.map(([x, z, g, e, y = 0], i) => ({ x, z, v: i % planta.variantes, m: new THREE.Matrix4().makeRotationY(g).scale(P.setScalar(e)).setPosition(x, y, z) }));
    this.dibujos = Object.entries(planta.geos).map(([n, geo]) => { const [talla, v] = n.split('_'), I = new THREE.InstancedMesh(geo, planta.material, Math.max(1, this.lista.filter(p => p.v === +v).length)); I.name = n; I.castShadow = I.receiveShadow = true; I.frustumCulled = false; I.customDepthMaterial = planta.sombra; I.count = 0; this.grupo.add(I); return { talla, v: +v, I }; }); }
  dibuja(cam) { M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.setFromProjectionMatrix(M); for (const d of this.dibujos) d.I.count = 0; const alto = this.planta.alto;
    for (const p of this.lista) { S.center.set(p.x, alto / 2, p.z); S.radius = alto + .8; if (!F.intersectsSphere(S)) continue; const d = Math.hypot(p.x - cam.position.x, cam.position.y - alto / 2, p.z - cam.position.z), t = this.fijo ?? TALLAS[d < this.hasta[0] ? 0 : d < this.hasta[1] ? 1 : 2], q = this.dibujos.find(q => q.talla === t && q.v === p.v); q.I.setMatrixAt(q.I.count++, p.m); }
    for (const { I } of this.dibujos) { I.visible = I.count > 0; if (I.count) { I.instanceMatrix.clearUpdateRanges(); I.instanceMatrix.addUpdateRange(0, I.count * 16); I.instanceMatrix.needsUpdate = true; } } }
  cuenta() { const n = this.dibujos.filter(d => d.I.count); return { matas: n.reduce((a, d) => a + d.I.count, 0), dibujos: n.length, triangulos: n.reduce((a, d) => a + d.I.count * d.I.geometry.index.count / 3, 0) }; }
  suelta() { this.grupo.removeFromParent(); for (const { I } of this.dibujos) I.dispose(); }
}
const M = new THREE.Matrix4(), F = new THREE.Frustum(), S = new THREE.Sphere(), P = new THREE.Vector3();
