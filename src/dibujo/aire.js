// El aire con cuerpo: el polvo que levantan las patas, las ruedas y los pies, y el humo de los fogones.
// Cada bocanada es un cuadrado que mira a la camara, con los bordes de ruido. Nacen unas pocas por cuadro: se escribe donde, cuando y para donde va, y de ahi en mas la mueve la placa sola.
// Viven en una lista que da la vuelta: la nueva pisa a la mas vieja. El sol que se ve en el polvo del aire esta en imagen.js.
import * as THREE from '../lib/three.js';
import { U, RUIDO } from './materia.js';

const MAX = 1024; // cuantas caben. Con la plaza llena nacen unas 70 por segundo y el humo vive hasta 11: con 512, el humo viejo desaparecia de golpe
// VIENTO: el mismo que mueve la ropa (src/vestidos.js)
const VERT = `#define VIENTO vec3(.8,0.,.6)\nprecision highp float;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition;uniform highp sampler2DShadow tSombra;uniform mat4 mSombra;uniform float t,haySol,uAncho;in vec3 position;in vec4 nace,va,como;
// nace: donde y cuando. va: velocidad, y cuanto vive. como: tamaño al nacer y al morir, cuanto tapa, y altura del piso; con 100 sumado, es humo
out vec2 vU;out vec4 vC;flat out float vS;flat out vec2 vH;out float vY;uniform vec3 sol,solC,cielo,fogColor;uniform float fogDensity,vela;
void main(){float a=t-nace.w,k=a/va.w;if(k<0.||k>=1.||como.z<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}bool humo=como.w>50.;float suelo=humo?como.w-100.:como.w;
 float fr=humo?.35:1.9,an=(1.-exp(-fr*a))/fr,vi=humo?a-(1.-exp(-.5*a))/.5:a*.35; // arranca con su envion y el viento se lo va llevando
 vec3 p=nace.xyz+va.xyz*an+VIENTO*vi*(humo?.9:.5);if(humo)p.xz+=vec2(sin(a*.9+nace.w*7.),cos(a*.7+nace.w*5.))*.09*a;
 float r=mix(como.x,como.y,humo?sqrt(k):1.-(1.-k)*(1.-k));vec3 z=normalize(cameraPosition-p),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);float g=nace.w*37.+a*(humo?.15:.35),c=cos(g),s=sin(g);
 vec3 q=p+(x*position.x+y*position.y)*r;float L=length(cameraPosition-p);vec4 o=mSombra*vec4(p,1.);float luz=haySol>0.&&all(greaterThan(o.xyz,vec3(0.)))&&all(lessThan(o.xyz,vec3(1.)))?texture(tSombra,vec3(o.xy,o.z-.0006)):1.;
 float mira=dot(-z,sol),fa=(humo?.34:.95)+2.2*pow(max(mira,0.),5.)+.5*max(mira,0.);vec3 al=humo?vec3(.74,.72,.69):vec3(.74,.60,.45),co=al*(solC*luz*fa*.30*step(0.,sol.y)+cielo);if(humo)co+=vec3(1.,.36,.09)*vela*.6*exp(-max(p.y-suelo,0.)*3.1);
 float n=1.-exp(-fogDensity*L*.9);vC=vec4(mix(co,fogColor,n),como.z*smoothstep(0.,humo?.05:.06,k)*pow(1.-k,1.3)*smoothstep(.5,2.2,L));
 vU=mat2(c,s,-s,c)*position.xy;vS=fract(nace.w*13.7);vH=vec2(r,humo?1.:0.);vY=(q.y-suelo)/(r*.55);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
const FRAG = `precision highp float;in vec2 vU;in vec4 vC;flat in float vS;flat in vec2 vH;in float vY;uniform float t;out vec4 sale;${RUIDO.replaceAll('texture2D', 'texture')}
void main(){float r=length(vU);if(r>1.||vC.a<.002)discard;float n=fbm(vU*(1.3+vH.x*.5)+vS*91.+t*.05),d=(1.-r*r);d=d*smoothstep(.16+.30*r,.62+.25*r,n+.10)*1.5;float a=vC.a*clamp(d,0.,1.)*clamp(vY,0.,1.);sale=vec4(vC.rgb*(.86+.28*n),a);}`;

export function ponerAire({ esc, grupo, sol, piso }) {
  const g = new THREE.InstancedBufferGeometry(), at = n => new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage), nace = at(), va = at(), como = at(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('nace', nace); g.setAttribute('va', va); g.setAttribute('como', como); g.instanceCount = MAX;
  const V = { tSombra: { value: null }, mSombra: { value: sol.shadow.matrix }, haySol: { value: 0 }, t: U.t, sol: U.sol, solC: U.solC, vela: U.vela, tRuido: U.tRuido, cielo: { value: new THREE.Color() }, fogColor: { value: esc.fog.color }, fogDensity: { value: 0 } };
  const m = new THREE.RawShaderMaterial({ name: 'aire', glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: V, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); // el alfa del lienzo dice cuanto pesa la sombra de contacto: no se toca
  const o = new THREE.Mesh(g, m); o.name = 'aire'; o.frustumCulled = false; o.renderOrder = 6; o.visible = false; grupo.add(o);
  let i = 0, desde = -1, hubo = 0; const GRIS = new THREE.Color(), az = (a, b) => a + Math.random() * (b - a);
  function nacer(x, y, z, vx, vy, vz, vive, r0, r1, tapa, suelo, humo) {
    const q = i * 4; nace.array[q] = x; nace.array[q + 1] = y; nace.array[q + 2] = z; nace.array[q + 3] = U.t.value; va.array[q] = vx; va.array[q + 1] = vy; va.array[q + 2] = vz; va.array[q + 3] = vive; como.array[q] = r0; como.array[q + 1] = r1; como.array[q + 2] = tapa; como.array[q + 3] = suelo + (humo ? 100 : 0);
    for (const a of [nace, va, como]) a.addUpdateRange(q, 4), a.needsUpdate = true; i = (i + 1) % MAX; hubo = U.t.value + vive;
  }
  // ---------- el polvo ----------
  // Cada cosa que anda deja una bocanada cada tantos metros. PIE_, CASCO, PATA y RUEDA, en visor.js, dicen cada cuanto, de que tamaño, cuanto tapa, cuanto vive y hasta donde se ve. seco: con barro hay menos
  const ANDAN = new Map();
  function levanta(quien, x, z, c, { cada, r0, r1, tapa, vive, lejos }, seco) {
    const d2 = (x - c.x) ** 2 + (z - c.z) ** 2; if (d2 > lejos * lejos) return ANDAN.delete(quien); const q = ANDAN.get(quien); if (!q) return ANDAN.set(quien, { x, z }); const dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz); if (l < cada) return; q.x = x; q.z = z; if (l > cada * 4) return;
    const y = piso(x, z), k = Math.min(1, l / cada); nacer(x - dx / l * .2 + az(-.12, .12), y + r0 * .5, z - dz / l * .2 + az(-.12, .12), dx / l * az(.1, .5), az(.15, .5), dz / l * az(.1, .5), vive * az(.7, 1.2), r0 * az(.8, 1.2), r1 * az(.75, 1.25), tapa * seco * k * az(.6, 1.1) * (1 - Math.sqrt(d2) / lejos), y, false);
  }
  // ---------- el humo ----------
  let debe = 0;
  function humea(F, c, dt) { debe += dt * 5; if (debe < 1) return; debe %= 1; for (const [x, y, z, k = 1] of F) { if ((x - c.x) ** 2 + (z - c.z) ** 2 > 14400) continue; nacer(x + az(-.1, .1), y + .25, z + az(-.1, .1), az(-.08, .08), az(.75, 1.05), az(-.08, .08), az(7, 11), .14, az(1.2, 2.1) * k, az(.26, .42) * k, y, true); } }
  return {
    levanta, humea, malla: o, nacer,
    // en cada cuadro, antes de dibujar. cielo: la luz que llega de arriba. niebla: la del aire
    cuadro(niebla, cielo) { o.visible = U.t.value < hubo; if (!o.visible) return; const s = sol.shadow.map; V.tSombra.value = s?.depthTexture || null; V.haySol.value = s ? 1 : 0; V.fogDensity.value = niebla; V.cielo.value.copy(cielo).lerp(GRIS.setScalar(cielo.r * .3 + cielo.g * .59 + cielo.b * .11), .85); }, // al polvo en la sombra le llega tambien la luz que rebota en la tierra: con el cielo solo, salia celeste,
  };
}
