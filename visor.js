// Visor de la Plaza Mayor de Buenos Aires, 1806.
// El modelo viene de Blender (plaza.py -> plaza.glb). Ejes: x = norte, z = este (rio), y = arriba, en metros.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cargarVida } from './vida.js';
import { materia as materiaFina, materiaSuelo, materiaRio, materiaGente, animaEnPlaca, tGente, U, RUIDO, tRuido, AREA, CENTRO, AREAV, CENTROV, NV, alCargar } from './materia.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const suave = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const tactil = matchMedia('(pointer:coarse)').matches;

// ---------- planta del Fuerte (contorno exterior) y puente, sale de planta.json ----------
const FUERTE = [[-71.89,97.86],[-42.36,102.68],[-40.47,115.73],[56.78,113.36],[56.19,99.96],[99.11,95.04],[90.11,136.91],[81.13,137.9],[83.27,189.37],[94.23,189.16],[103.33,237.23],[50.44,233.35],[49.02,219.47],[-60.03,220.28],[-60.74,234.68],[-110.96,233.69],[-94.17,197.39],[-83.34,199.14],[-68.03,128.53],[-75.43,126.22]];
const PUENTE = { x0: 6.6, x1: 11.0, z0: 99, z1: 119 };
const BANDERA = [82.33, 123.98];

// ---------- vistas ----------
const VISTAS = [
  { id: 'gente', n: 'Entre la gente', p: [10.5, 1.7, 27.5], a: [-6, 1.5, 22], f: 58 },
  { id: 'mercado', n: 'Vidal: el mercado', p: [15, 1.7, 47], a: [-11, 6.2, 9], f: 60, g: ['vidal-mercado.jpg', 'E. E. Vidal, 1820. Tocá para agrandar'] },
  { id: 'arco', n: 'Vidal: bajo el arco', p: [1.2, 1.9, 7.5], a: [-1.5, 6.5, -60], f: 62, g: ['vidal-arco.jpg', 'E. E. Vidal, 1820. La Pirámide es de 1811: acá no está'] },
  { id: 'cabildo', n: 'Cabildo', p: [-22, 1.7, -112], a: [-31, 8.5, -152], f: 62 },
  { id: 'catedral', n: 'Catedral', p: [36, 1.7, -82], a: [95, 11, -114], f: 62 },
  { id: 'calle', n: 'Vereda norte', p: [76.4, 1.72, -90], a: [79.6, 2.9, -52], f: 64 },
  { id: 'rio', n: 'Desde la playa', p: [-52, -6, 282], a: [6, 4, 214], f: 62 },
  { id: 'fuerte', n: 'Puerta del Fuerte', p: [-6, 1.7, 66], a: [12, 4, 118], f: 60 },
  { id: 'aire', n: 'Desde el aire', p: [150, 125, 285], a: [0, 0, 25], f: 42, orb: 1 },
  { id: 'planta', n: 'En planta', p: [0, 430, 41], a: [0, 0, 40], f: 42, orb: 1 },
];

// ---------- qué es dato y qué supuesto ----------
const FUENTES = [
  ['recova', 'Recova', 0, 'Largo y fondo del plano de 1867; frente según Vidal.', 'mercado'],
  ['fuerte', 'Fuerte', 1, 'Planta del plano de 1800. Las alturas son supuestas.', 'fuerte'],
  ['cabildo', 'Cabildo', 1, 'Once arcos y torre según Vidal. Medidas estimadas.', 'cabildo'],
  ['catedral', 'Catedral', 1, 'Sin fachada, según Vidal. Medidas estimadas.', 'catedral'],
  ['casas', 'Casas', 2, 'La línea de las calles sale del plano. Cada casa es inventada.', 'aire'],
  ['iglesias', 'Iglesias', 2, 'San Ignacio, San Francisco, Santo Domingo y La Merced, en su lugar aproximado. Las formas son supuestas.', 'aire'],
  ['mercado', 'Mercado', 1, 'Ranchos y toldos según Vidal, que dibujó diez años después.', 'mercado'],
];
const TONO = ['#3f7d4e', '#d39a2c', '#b8452a'];

// ---------- cada material tiene dos versiones: simple (sale al instante) y fina (entra cuando la placa termino de prepararla) ----------
const conFina = (s, f) => { s.userData.hacer = f; return s; };
const materia = (n, c, t, x) => conFina(new THREE.MeshStandardMaterial({ color: c, roughness: .9, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, ...x }), () => materiaFina(n, c, t, x));

// ---------- estado (sobrevive a cada nueva exportación) ----------
const E = { vista: 'mercado', gente: 140, hora: 8.3, luz: 2, bruma: 8, barro: 45, luna: 3, fiesta: false, calidad: 'auto', foto: true, mapa: true, dios: false, plano: false, cierto: false, panel: false, p: null, yaw: 0, pit: 0, orb: null };
try { const g = JSON.parse(localStorage.getItem('plaza1806') || '{}'); if (g.luz !== 2) { delete g.hora; g.luz = 2; } Object.assign(E, g); } catch {}

// ---------- render ----------
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
R.toneMapping = THREE.AgXToneMapping; R.toneMappingExposure = 1.28;
let DPR = Math.min(devicePixelRatio || 1, tactil ? 1.25 : 1.5);
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .15, 6000);
const orb = new OrbitControls(cam, R.domElement); orb.enableDamping = true; orb.maxPolarAngle = 1.5; orb.minDistance = 20; orb.maxDistance = 700; orb.enabled = false;
const sol = new THREE.DirectionalLight(0xffffff, 3); sol.castShadow = true; sol.shadow.mapSize.setScalar(tactil ? 2048 : 4096); sol.shadow.bias = -.00012; sol.shadow.normalBias = .03; esc.add(sol, sol.target);
const cielo = new THREE.HemisphereLight(0xffffff, 0x7a5b40, .5); esc.add(cielo);
esc.fog = new THREE.FogExp2(0xc9bda8, .002);

// ---------- cielo ----------
const uC = { dir: { value: new THREE.Vector3(0, 1, 0) }, lun: { value: new THREE.Vector3(.45, .62, -.64).normalize() }, ceni: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, luz: { value: new THREE.Color() }, br: { value: 0 }, t: { value: 0 }, noche: { value: 0 }, luna: { value: .03 }, tRuido, tVia: { value: null }, aEq: { value: new THREE.Matrix3() } };
const domo = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uC,
  vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 d;uniform vec3 dir,lun,ceni,hor,luz;uniform float br,t,noche,luna;uniform sampler2D tVia;uniform mat3 aEq;${RUIDO}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,ceni,pow(y,.5));float s=max(dot(n,dir),0.);vec2 az=normalize(dir.xz+1e-4);float lado=.5+.5*dot(normalize(n.xz+1e-4),az);
  float bajo=1.-smoothstep(.0,.35,abs(dir.y));c+=luz*(pow(s,6.)*.18+pow(s,60.)*.35);c+=luz*bajo*pow(lado,3.)*exp(-y*7.)*.55*(1.-noche);
  float k=0.;if(n.y>.01){vec2 q=n.xz/(n.y+.16)*1.25;vec2 sd=normalize(dir.xz+1e-4)*.10;float w=fb3(q*2.3+7.)*.35;float m=fbm(q+w*.25+t*.004)*.78+fbm(q*3.7+t*.008)*.22,m2=fbm(q+w*.25+sd+t*.004)*.78+fbm(q*3.7+sd*1.4+t*.008)*.22;
  k=smoothstep(.505,.625,m)*smoothstep(.02,.13,n.y);float lz=clamp(.5+(m-m2)*5.5,0.,1.),gr=smoothstep(.55,.78,m);
  vec3 nub=mix(hor*.72+luz*.08,luz*.78+hor*.40,lz)*(1.-.28*gr*(1.-lz));nub+=luz*pow(s,8.)*.35*(1.-gr);nub+=vec3(.55,.62,.8)*.02*luna*noche;c=mix(c,nub,k*.9);}
  if(noche>0.){vec3 e=aEq*n;vec3 vl=textureLod(tVia,vec2(atan(e.y,e.x)/6.2831853,.5+asin(clamp(e.z,-1.,1.))/3.14159265),0.).rgb;c+=vl*(.25+vl)*.17*noche*(1.-k)*smoothstep(.0,.35,n.y)*(1.-br*.8)*(1.-.8*luna);
  float dl=dot(n,lun);vec3 lx=normalize(cross(vec3(0.,1.,0.),lun)),ly=cross(lun,lx);vec2 q=vec2(dot(n,lx),dot(n,ly))/.0135;float dd=length(q);float x0=(1.-2.*luna)*sqrt(max(1.-q.y*q.y,0.));float lit=smoothstep(-.05,.05,q.x-x0);
  c+=vec3(.95,.93,.86)*smoothstep(1.03,.97,dd)*step(0.,dl)*(lit*(.7+.3*vn(q*3.))*.55+.004)*noche;c+=vec3(.55,.65,.85)*pow(max(dl,0.),180.)*.05*luna*noche;}
  c+=luz*smoothstep(.99965,.9998,s)*14.;
  c=mix(c,hor,br*(1.-smoothstep(0.,.35,n.y)));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }));
domo.frustumCulled = false; esc.add(domo);
// Estrellas de verdad (catalogo hasta magnitud 6), girando segun la hora sobre Buenos Aires
new THREE.TextureLoader().load('cielo/vialactea.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; uC.tVia.value = t; pinta(); });
let estrellas; fetch('cielo/estrellas.json').then(r => r.json()).then(L => {
  const n = L.length / 4, P = new Float32Array(n * 3), C = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = L[i * 4] * Math.PI / 180, d = L[i * 4 + 1] * Math.PI / 180, m = L[i * 4 + 2], b = clamp(L[i * 4 + 3], -.3, 1.8); P.set([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)], i * 3); C.set([Math.min(1, .72 + b * .32), .86 - Math.abs(b - .4) * .10, clamp(1.08 - b * .42, .4, 1), m], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('col', new THREE.BufferAttribute(C, 4));
  estrellas = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { ...uC, px: { value: 1 } },
    vertexShader: `attribute vec4 col;varying vec3 vc;uniform mat3 aEq;uniform float t,noche,br,luna,px;${RUIDO}
    void main(){vec3 n=position*aEq;float k=0.;if(n.y>.01){vec2 q=n.xz/(n.y+.16)*1.25;float w=textureLod(tRuido,(q*2.3+7.)*.03125,0.).g*.35;k=smoothstep(.505,.625,textureLod(tRuido,(q+w*.25+t*.004)*.03125,0.).r*.78+textureLod(tRuido,(q*3.7+t*.008)*.03125,0.).r*.22);}
    float f=pow(2.512,-col.w),l=pow(f,.74)*(.86+.14*sin(t*7.+position.x*900.)*(1.-n.y*.6));float s=clamp(1.5+pow(f,.33)*3.6,1.7,7.5);gl_PointSize=s*px;
    vc=col.rgb*l*4.2/(s*s)*4.*noche*(1.-k)*(1.-br*.9)*(1.-.55*luna)*smoothstep(.0,.22,n.y);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(n*3800.),1.);if(n.y<.01||noche<.02)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `varying vec3 vc;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(vc*exp(-d*3.2),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  estrellas.frustumCulled = false; estrellas.renderOrder = -1; esc.add(estrellas); luz(); pinta();
});
const pmrem = new THREE.PMREMGenerator(R), escCielo = new THREE.Scene(); let env = null;

// ---------- terreno: plaza a nivel, foso, barranca y playa ----------
function dFuerte(x, z) { // distancia con signo al contorno del Fuerte (negativa adentro)
  let d = 1e9, s = 1;
  for (let i = 0, j = FUERTE.length - 1; i < FUERTE.length; j = i++) {
    const [ax, az] = FUERTE[i], [bx, bz] = FUERTE[j], ex = bx - ax, ez = bz - az, wx = x - ax, wz = z - az, t = clamp((wx * ex + wz * ez) / (ex * ex + ez * ez), 0, 1);
    d = Math.min(d, (wx - ex * t) ** 2 + (wz - ez * t) ** 2);
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) s = -s;
  } return s * Math.sqrt(d);
}
const rz = (x, z) => Math.sin(x * .031) * 4 + Math.sin(x * .011 + 2) * 7 + Math.sin(x * .09) * 1.2;
function suelo(x, z) {
  const b = -7.6 * suave(186, 232, z + rz(x, z) * .6) - 1.2 * suave(238, 330, z), d = (x > -140 && x < 130 && z > 70 && z < 262) ? dFuerte(x, z) : 99;
  if (d < 0) return d < -4 ? 0 : THREE.MathUtils.lerp(Math.min(b, -2.9), 0, -d / 4);
  return Math.min(b, -2.9 * (1 - suave(5, 9.5, d)) * (1 - suave(186, 215, z)));
}
const piso = (x, z) => (x > PUENTE.x0 && x < PUENTE.x1 && z > PUENTE.z0 && z < PUENTE.z1) ? .12 : suelo(x, z);
let suelito;
function terreno() {
  const eje = (a, b, p, far) => { const v = []; for (let k = far; k > 8; k /= 1.45) v.push(a - k); for (let x = a; x <= b; x += p) v.push(x); for (let k = 8; k < far; k *= 1.45) v.push(b + k); return v.sort((m, n) => m - n); };
  const X = eje(-330, 330, 2.4, 3500), Z = eje(-290, 330, 2.4, 3500), nx = X.length, nz = Z.length, pos = new Float32Array(nx * nz * 3), ix = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let k = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { pos[k++] = X[i]; pos[k++] = suelo(X[i], Z[j]); pos[k++] = Z[j]; }
  k = 0; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; ix[k++] = a; ix[k++] = a + nx; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = a + nx; ix[k++] = a + nx + 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals();
  const m = conFina(new THREE.MeshStandardMaterial({ color: '#7d624a', roughness: 1 }), materiaSuelo);
  const t = new THREE.Mesh(g, m); t.receiveShadow = true; t.frustumCulled = false; suelito = t; esc.add(t);
}
// ---------- rio ----------
let agua; function rio() {
  const m = conFina(new THREE.MeshStandardMaterial({ color: 0x6e5539, roughness: .3 }), materiaRio);
  const g = new THREE.PlaneGeometry(7000, 3400); g.rotateX(-Math.PI / 2); const w = new THREE.Mesh(g, m); w.position.set(0, -8.25, 1700 + 252); agua = w; esc.add(w);
}
// ---------- bandera de 1785 ----------
let bandera; function flamea() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#9c1c1a'; x.fillRect(0, 0, 8, 64); x.fillStyle = '#d9a21b'; x.fillRect(0, 16, 8, 32);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(5.4, 3.4, 24, 8); g.translate(2.7, 0, 0);
  bandera = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: .9 })); bandera.position.set(BANDERA[0], 15.8, BANDERA[1]); bandera.rotation.y = 2.5; bandera.userData.b = g.attributes.position.array.slice(); esc.add(bandera);
}
// ---------- plano de 1867 sobre el piso ----------
let plano; function verPlano() {
  if (E.plano && !plano) {
    const S = 130.8 / 336, x0 = (74 - 765) * S, x1 = (1428 - 765) * S, z0 = (72 - 326) * S, z1 = (1220 - 326) * S, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
    const t = new THREE.TextureLoader().load('plano-1867.jpg', pinta); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    plano = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .86, toneMapped: true, fog: false, depthWrite: false })); plano.position.set((x0 + x1) / 2, .25, (z0 + z1) / 2); plano.renderOrder = 2; esc.add(plano);
  } if (plano) plano.visible = E.plano;
}

// ---------- hora: sol de Buenos Aires, 12 de agosto ----------
const mezcla = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t), LUNAC = new THREE.Color('#9fb4d8');
let nocheK = 0, prende = 0;
function luz() {
  const lat = -34.6 * Math.PI / 180, dec = 15 * Math.PI / 180, H = (E.hora - 12) * 15 * Math.PI / 180;
  const sn = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), el = Math.asin(sn);
  const n = (Math.sin(dec) - sn * Math.sin(lat)), e = -Math.cos(dec) * Math.sin(H) * Math.cos(lat), l = Math.hypot(n, e) || 1, ce = Math.max(Math.cos(el), .01);
  const d = uC.dir.value.set(n / l * ce, sn, e / l * ce).normalize(), alto = suave(.02, .42, sn), br = E.bruma / 100, lu = E.luna / 100;
  const no = nocheK = 1 - suave(-.26, -.015, sn), cr = suave(-.30, .02, sn); prende = 1 - suave(-.03, .05, sn); // crepusculo
  const cs = mezcla('#ff9a55', '#ffeccd', suave(.0, .46, sn));
  const cen = mezcla('#2c4a80', '#2763b0', alto).lerp(new THREE.Color('#b9b6ac'), br * .75), ho = mezcla('#c99a80', '#a9c0d6', alto).lerp(new THREE.Color('#cfc7b8'), br * .7);
  const osc = .0042 + lu * .012; uC.ceni.value.copy(cen).multiplyScalar(cr * cr).add(new THREE.Color(.28, .42, .85).multiplyScalar(osc * .8)); uC.hor.value.copy(ho).multiplyScalar(cr * cr).add(new THREE.Color(.5, .55, .75).multiplyScalar(osc * 1.3));
  uC.luz.value.copy(cs).multiplyScalar(suave(-.2, .05, sn)); uC.br.value = .35 + br * .65; uC.noche.value = no; uC.luna.value = lu;
  { // hora sideral del 12 de agosto: lleva las direcciones del mundo (x norte, y arriba, z este) a ascension recta y declinacion
    const T = (9.45 + E.hora - 12) * 15 * Math.PI / 180, cl = Math.cos(lat), sl = Math.sin(lat), cT = Math.cos(T), sT = Math.sin(T); uC.aEq.value.set(-sl * cT, cl * cT, -sT, -sl * sT, cl * sT, cT, cl, sl, 0); }
  if (estrellas) { estrellas.visible = no > .02; estrellas.material.uniforms.px.value = DPR; }
  const dia = sn > -.02; if (dia) { sol.color.copy(cs); sol.intensity = THREE.MathUtils.lerp(3.6, 7.4, alto) * (1 - br * .55) * suave(-.02, .05, sn); luzDir.copy(d); if (luzDir.y < .03) { luzDir.y = .03; luzDir.normalize(); } }
  else { sol.color.copy(LUNAC); sol.intensity = .16 * Math.pow(lu, 1.3) * (1 - br * .6) * no; luzDir.copy(uC.lun.value); }
  U.sol.value.copy(luzDir); U.solC.value.copy(sol.color).multiplyScalar(dia ? suave(-.02, .05, sn) : 0);
  U.rebote.value.set(.50, .40, .30).multiply(sol.color).multiplyScalar(sol.intensity * Math.max(luzDir.y, .04) * .15);
  esc.fog.color.copy(uC.hor.value).multiplyScalar(.92); esc.fog.density = .00045 + br * br * .016;
  cielo.color.copy(uC.ceni.value).lerp(uC.hor.value, .5); cielo.groundColor.set('#7a5b40').multiplyScalar(cr * cr + osc); cielo.intensity = .06 + br * .5 + no * 1.6;
  U.barro.value = E.barro / 100; U.cierto.value = E.cierto ? 1 : 0; U.vela.value = prende * 1.7; U.fiesta.value = E.fiesta ? prende : 0;
  R.toneMappingExposure = 1.42 + 6.6 * no * no; esc.background = null;
  escCielo.add(domo); domo.position.set(0, 0, 0); const v = pmrem.fromScene(escCielo, 0, .1, 5000); esc.add(domo); env?.dispose(); env = v; esc.environment = v.texture; esc.environmentIntensity = .42 + br * .4 + no * 1.5;
  if (faroles) { faroles.visible = prende > .02; } if (llamas) llamas.visible = prende > .02; if (candil) candil.visible = E.fiesta && prende > .02; sombra(true);
}
const luzDir = new THREE.Vector3(0, 1, 0);
const uls = new THREE.Vector3(1e9, 0, 0); let ulr = 0;
function sombra(ya) {
  const c = E.orbita ? orb.target : cam.position, r = E.orbita ? clamp(cam.position.distanceTo(orb.target) * .75, 120, 300) : E.dios ? clamp(Math.round(cam.position.y / 20) * 32, 95, 300) : 95;
  if (!ya && uls.distanceTo(c) < r * .22 && r === ulr) return; uls.copy(c); ulr = r; const f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; const m = c.clone().addScaledVector(f, E.orbita ? 0 : r * .55); m.y = 0;
  sol.target.position.copy(m); sol.position.copy(m).addScaledVector(luzDir, 420); const s = sol.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.near = 60; s.far = 800; s.updateProjectionMatrix(); sol.target.updateMatrixWorld(); R.shadowMap.needsUpdate = true;
}

// ---------- piezas repetidas y vegetacion: detalle completo cerca, version simple lejos ----------
const LODS = [], mt4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), ejeY = new THREE.Vector3(0, 1, 0), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
function lod(cerca, lejos, M, n, radio) { // cerca/lejos: [geometria, material, haceSombra]
  const arma = L => (L || []).map(([g, m, s]) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = !!s; o.receiveShadow = true; o.count = 0; esc.add(o); return o; }); LODS.push({ a: arma(cerca), b: arma(lejos), M, n, radio });
}
let piedritas = null; const ulL = new THREE.Vector3(1e9, 0, 0);
function repartir(ya) {
  piedritas?.();
  if (!ya && ulL.distanceTo(cam.position) < 5) return; ulL.copy(cam.position); const c = cam.position;
  for (const l of LODS) {
    let i = 0, j = 0; const r2 = l.radio * l.radio; for (let k = 0; k < l.n; k++) {
      const q = k * 16, d = (l.M[q + 12] - c.x) ** 2 + (l.M[q + 13] - c.y) ** 2 + (l.M[q + 14] - c.z) ** 2;
      if (d < r2) { for (const o of l.a) { const t = o.instanceMatrix.array, p = i * 16; for (let e = 0; e < 16; e++) t[p + e] = l.M[q + e]; } i++; } else { for (const o of l.b) { const t = o.instanceMatrix.array, p = j * 16; for (let e = 0; e < 16; e++) t[p + e] = l.M[q + e]; } j++; }
    } for (const o of l.a) { o.count = i; o.instanceMatrix.needsUpdate = true; } for (const o of l.b) { o.count = j; o.instanceMatrix.needsUpdate = true; }
  } R.shadowMap.needsUpdate = true;
}
const matrices = (L, f) => { const M = new Float32Array(L.length * 16); L.forEach((l, i) => { f(l, i); mt4.compose(v0, qt, v1).toArray(M, i * 16); }); return M; };
const plana = o => { const g = o.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), w = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, i * 3); } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setIndex(g.index); return r; };
function ponerPiezas(PZ, INS) {
  const mad = materia('madera', new THREE.Color(.075, .05, .03), '#b8452a'), ver = materia('madera_verde', new THREE.Color(.10, .17, .12), '#b8452a'), hi = materia('hierro', new THREE.Color(.03, .03, .03), '#b8452a'), ca = materia('cal', new THREE.Color(.80, .76, .68), '#b8452a');
  const LEJOS = {
    reja: [[caja(1.15, 2, .04, 0, 1, -.1), mad]], puerta: [[caja(1.5, 2.9, .04, 0, 1.45, -.2), mad]], puerta_v: [[caja(1.5, 2.9, .04, 0, 1.45, -.2), ver]], puerta_a: [[caja(1.5, 2.9, .04, 0, 1.45, -.2), ver]],
    balcon: [[caja(1.1, 2.5, .04, 0, 1.25, -.15), mad], [mergeGeometries([caja(2.1, .12, .84, 0, -.1, .4), caja(1.7, .1, .2, 0, 2.73, .1)]), ca], [mergeGeometries([caja(2.04, .04, .04, 0, .95, .78), ...[-1, -.6, -.2, .2, .6, 1].map(x => caja(.03, .95, .03, x, .47, .78))]), hi]],
    portal: [[mergeGeometries([caja(.3, 3, .12, -.91, 1.5, .05), caja(.3, 3, .12, .91, 1.5, .05), caja(2.4, .4, .25, 0, 3.2, .1)]), ca]], pinaculo: [[caja(.3, 1.1, .3, 0, .55, 0), ca]], balaustre: [[mergeGeometries([caja(1, .12, .22, 0, .06, -.15), caja(1, .12, .26, 0, .76, -.15), caja(.14, .6, .14, -.25, .4, -.15), caja(.14, .6, .14, .25, .4, -.15)]), ca]],
    chimenea: [[caja(.7, 2.1, .6, 0, 1.05, 0), materia('ladrillo', new THREE.Color(.42, .19, .12), '#b8452a')]],
  }; LEJOS.reja_luz = LEJOS.reja; LEJOS.portal_f = LEJOS.portal;
  const RAD = { reja: 75, reja_luz: 75, balcon: 85, puerta: 75, puerta_v: 75, puerta_a: 75, portal: 110, portal_f: 90, balaustre: 70, pinaculo: 90, viga: 45, mechinal: 90, gargola: 60, bala: 60, aljibe: 140, poste: 120, chimenea: 110 }, SIN = { mechinal: 1, viga: 1 };
  for (const k in INS) { if (!PZ[k]) continue; const L = INS[k], M = matrices(L, l => { v0.set(l[0], l[1], l[2]); qt.setFromAxisAngle(ejeY, l[3]); k === 'viga' ? v1.set(l[4], l[4], l[5]) : v1.set(l[4], l[5], 1); }); lod(PZ[k].map(([g, m]) => [g, m, !SIN[k]]), (LEJOS[k] || []).map(x => [...x, k === 'balcon']), M, L.length, RAD[k] || 90); }
}
// hojas y pastos: tarjetas dibujadas en canvas
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
let sem = 7; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
function ponerVerde(ARB) {
  const hoja = lienzo(256, 256, (x, w, h) => { for (let i = 0; i < 150; i++) { const a = az() * 6.283, r = Math.sqrt(az()) * 104, px = w / 2 + Math.cos(a) * r, py = h / 2 + Math.sin(a) * r, s = 9 + az() * 13, l = 17 + az() * 26; x.save(); x.translate(px, py); x.rotate(az() * 6.283); x.fillStyle = `hsl(${78 + az() * 34} ${38 + az() * 26}% ${l}%)`; x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * .55, s, 0); x.quadraticCurveTo(0, s * .55, -s, 0); x.fill(); x.strokeStyle = `hsl(80 30% ${l + 12}%)`; x.lineWidth = 1; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke(); x.restore(); } });
  const mh = materia('hoja', new THREE.Color(1, 1, 1), '#b8452a', { map: hoja, alphaTest: .45, roughness: .62 }), tr = materia('madera', new THREE.Color(.16, .115, .075), '#b8452a');
  const copa = (n, t) => { const P = [], N = [], W = [], I = []; for (let i = 0; i < n; i++) { let d = new THREE.Vector3(az() * 2 - 1, az() * 2 - 1, az() * 2 - 1); if (d.length() > 1) { i--; continue; } const r = .55 + .45 * d.length(); d.normalize().multiplyScalar(r); const c = new THREE.Vector3(d.x * .36, .66 + d.y * .30, d.z * .36), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(az() * 3, az() * 6, az() * 3)), b = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = new THREE.Vector3(u * t, v * t, 0).applyQuaternion(q).add(c); P.push(p.x, p.y, p.z); const nn = d.clone().normalize().addScaledVector(ejeY, .35).normalize(); N.push(nn.x, nn.y, nn.z); W.push((u + 1) / 2, (v + 1) / 2); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(W, 2)); g.setIndex(I); return g; };
  const rama = (n, esq) => { const L = []; const palo = (a, b, r0, r1) => { const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), 5, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(ejeY, b.clone().sub(a).normalize())); g.translate(...a.clone().add(b).multiplyScalar(.5)); g.deleteAttribute('uv'); L.push(g); }; const o = new THREE.Vector3(0, -.02, 0), k = new THREE.Vector3(.02, .34, .01); palo(o, k, .034, .026); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + az(), e = new THREE.Vector3(Math.cos(a) * (.16 + az() * .1), .55 + az() * .16, Math.sin(a) * (.16 + az() * .1)); palo(k, e, .017, .009); if (esq) for (let j = 0; j < 4; j++) { const f = e.clone().add(new THREE.Vector3((az() - .5) * .34, .10 + az() * .2, (az() - .5) * .34)); palo(e, f, .008, .003); for (let m = 0; m < 2; m++) palo(f, f.clone().add(new THREE.Vector3((az() - .5) * .2, .05 + az() * .12, (az() - .5) * .2)), .003, .001); } } return mergeGeometries(L); };
  // naranjos y limoneros con fruta (agosto), y frutales de hoja caduca pelados: higueras, durazneros, parras
  const fruta = c => lienzo(256, 256, (x, w, h) => { x.drawImage(hoja.image, 0, 0); for (let i = 0; i < 9; i++) { const a = az() * 6.283, r = az() * 78, px = w / 2 + Math.cos(a) * r, py = h / 2 + Math.sin(a) * r, R = 9 + az() * 5, g = x.createRadialGradient(px - R * .35, py - R * .35, 1, px, py, R); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.beginPath(); x.arc(px, py, R, 0, 7); x.fill(); } });
  const mn = materia('hoja', new THREE.Color(1, 1, 1), '#b8452a', { map: fruta(['#ffb04a', '#c25a0c']), alphaTest: .45, roughness: .6 }), ml = materia('hoja', new THREE.Color(1, 1, 1), '#b8452a', { map: fruta(['#ffe97a', '#c9a41c']), alphaTest: .45, roughness: .6 });
  const plantar = L => matrices(L, l => { v0.set(l[0], suelo(l[0], l[1]), l[1]); qt.setFromAxisAngle(ejeY, az() * 6.28); v1.set(l[2] * (l[4] || 1), l[2], l[2] * (l[4] || 1)); }), T0 = ARB.filter(a => a[3] === 0).map(a => [a[0], a[1], Math.min(a[2], 4.6), 0]), T1 = ARB.filter(a => a[3] === 1).map(a => [a[0], a[1], Math.min(a[2], 4.8), 1]);
  [mn, ml].forEach((m, k) => { const L = T0.filter((_, i) => (i % 3 === 2 ? 1 : 0) === k); lod([[copa(230, .085), m, 1], [rama(6, 0), tr, 1]], [[copa(46, .17), m, 1], [rama(3, 0), tr, 0]], plantar(L), L.length, 70); });
  lod([[rama(7, 1), tr, 1]], [[rama(5, 1), tr, 0]], plantar(T1), T1.length, 70);
  // ombues ralos de la Alameda, al norte del Fuerte, y alguno suelto: tronco ancho, con raices a la vista
  { const t = new THREE.CylinderGeometry(.058, .135, .36, 18, 8, true), p = t.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .18, a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + (.34 * Math.max(0, 1 - y / .16) + .07) * Math.sin(a * 5 + 1) + .10 * Math.sin(a * 3 + y * 20), f = y < .16 ? .55 + .75 * (1 - y / .16) ** 2 : .55 + (y - .16) * .5; p.setXYZ(i, Math.cos(a) * .115 * k * f * 1.15, y - .02, Math.sin(a) * .115 * k * f * 1.15); } t.deleteAttribute('uv'); t.computeVertexNormals();
    const L = []; for (let x = 112; x < 226; x += 8.5) if (az() < .72 && !choca(x, 180)) L.push([x + az() * 2 - 1, 180 + az() * 2.4 - 1.2, 3.2 + az() ** 2 * 5, 0, 1.25]); L.push([-104, 172, 9.5, 0, 1.35], [150, 168, 8.6, 0, 1.3], [-150, 205, 7.8, 0, 1.3]); const cor = materia('madera', new THREE.Color(.17, .145, .115), '#b8452a'); const monton = (n, t) => mergeGeometries([[0, 0, .02, .86], [.25, .1, -.05, .66], [-.17, .22, -.02, .7], [-.12, -.25, .05, .62], [.13, -.2, -.08, .58]].map(([a, b, y, e]) => { const g = copa(n, t / e); g.translate(0, -.66, 0); g.scale(e, e * .82, e); g.translate(a, .66 + y, b); return g; }));
    for (const k of [0, 1, 2]) { const Q = L.filter((_, i) => i % 3 === k); if (Q.length) lod([[monton(130, .066), mh, 1], [t, cor, 1], [rama(6 + k, 0), cor, 1]], [[monton(20, .15), mh, 1], [t, cor, 1]], plantar(Q), Q.length, 80); } }
  // cercos de tuna: pencas aplastadas que nacen una de otra
  { const penca = (P, o, d, e, n) => { const g = new THREE.SphereGeometry(1, 9, 7), q = new THREE.Quaternion().setFromUnitVectors(ejeY, d).multiply(new THREE.Quaternion().setFromAxisAngle(ejeY, az() * 6.28)); g.deleteAttribute('uv'); g.scale(e * .62, e, e * .13); g.translate(0, e * .92, 0); g.applyQuaternion(q); g.translate(o.x, o.y, o.z); P.push(g); if (n) for (let i = 0, k = 1 + Math.floor(az() * 2.4); i < k; i++) { const f = new THREE.Vector3((az() - .5) * 1.7, .75 + az() * .5, (az() - .5) * 1.7).normalize().lerp(d, .35).normalize(); penca(P, o.clone().addScaledVector(d, e * (1.45 + az() * .3)), f, e * (.74 + az() * .2), n - 1); } };
    const mata = () => { const P = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + az(); penca(P, new THREE.Vector3(Math.cos(a) * .3 * az(), -.03, Math.sin(a) * .3 * az()), new THREE.Vector3((az() - .5) * .8, 1, (az() - .5) * .8).normalize(), .15 + az() * .05, 4); } return mergeGeometries(P); }, mt = [materia('tuna', new THREE.Color(.115, .150, .070), '#b8452a'), materia('tuna', new THREE.Color(.150, .165, .085), '#b8452a')];
    for (const k of [0, 1]) { const L = [], g = mata(); for (let i = 0; i < 3000 && L.length < 70; i++) { const x = -200 + az() * 430, z = 168 + az() * 62, y = suelo(x, z), n = Math.sin(x * .06 + k * 2) + Math.sin(z * .11); if (choca(x, z) || dFuerte(x, z) < 10 || y < -6.6 || y > -.08 || n < .5) continue; L.push([x, z, 1 + az() * .9, 0, 1.15]); } lod([[g, mt[k], 1]], null, plantar(L), L.length, 130); } }
  // sauces pelados junto al agua, con las varas amarillas del invierno
  { const v = lienzo(128, 256, (x, w, h) => { for (let i = 0; i < 26; i++) { const a = 8 + az() * (w - 16); x.strokeStyle = `hsl(${40 + az() * 14} ${34 + az() * 20}% ${30 + az() * 20}%)`; x.lineWidth = 1.6 + az(); x.beginPath(); x.moveTo(a, 0); x.quadraticCurveTo(a + (az() - .5) * 22, h * .5, a + (az() - .5) * 26, h * (.6 + az() * .4)); x.stroke(); } }), G = []; for (let i = 0; i < 44; i++) { const g = new THREE.PlaneGeometry(.17, .5), a = az() * 6.283, d = .08 + az() * .30; g.translate(0, -.25, 0); g.rotateY(az() * 6.283); g.translate(Math.cos(a) * d, .97 - d * .55 + az() * .06, Math.sin(a) * d); const n = g.attributes.normal; for (let j = 0; j < n.count; j++) n.setXYZ(j, Math.cos(a) * .6, .8, Math.sin(a) * .6); G.push(g); }
    const L = []; for (let i = 0; i < 400 && L.length < 26; i++) { const x = az() < .5 ? -195 + az() * 115 : 108 + az() * 115, z = 226 + az() * 16; if (choca(x, z) || dFuerte(x, z) < 8 || L.some(l => Math.hypot(l[0] - x, l[1] - z) < 6)) continue; L.push([x, z, 5 + az() * 3.6, 1, 1.1]); } const gs = mergeGeometries(G), mv = materia('hoja', new THREE.Color(1, 1, 1), '#b8452a', { map: v, alphaTest: .32 }); lod([[gs, mv, 1], [rama(9, 1), tr, 1]], [[gs, mv, 1], [rama(5, 0), tr, 0]], plantar(L), L.length, 90); }
  // matas de pasto en la barranca, el foso y contra los muros
  const br = lienzo(256, 256, (x, w, h) => { for (let i = 0; i < 74; i++) { const b = 20 + az() * (w - 40), t = b + (az() - .5) * 120, y = h * (.05 + az() * .55); x.strokeStyle = `hsl(${46 + az() * 34} ${20 + az() * 22}% ${18 + az() * 26}%)`; x.lineWidth = 2 + az() * 3; x.beginPath(); x.moveTo(b, h); x.quadraticCurveTo(b + (az() - .5) * 26, h * .6, t, y); x.stroke(); } });
  const mp = materia('hoja', new THREE.Color(1, 1, 1), '#b8452a', { map: br, alphaTest: .4 }), pg = mergeGeometries([0, 1, 2].map(i => { const g = new THREE.PlaneGeometry(1, .62); g.translate(0, .29, 0); g.rotateY(i * Math.PI / 3); const n = g.attributes.normal; for (let j = 0; j < n.count; j++) n.setXYZ(j, 0, 1, 0); return g; }));
  const K = []; for (let i = 0; i < 90000 && K.length < 15000; i++) { const x = -200 + az() * 420, z = -165 + az() * 405, y = suelo(x, z), d = (x > -140 && x < 130 && z > 70 && z < 262) ? dFuerte(x, z) : 99; const pend = y < -.15 && y > -7.2; if (d < .4) continue; if (pend ? az() < .9 : (az() < .006 || (cercaMuro(x, z) && az() < .4))) K.push([x, y, z, pend ? .7 + az() * .7 : .22 + az() * .4]); }
  const mata = f => materia('hoja', new THREE.Color(1, 1, 1), '#b8452a', { map: lienzo(256, 160, f), alphaTest: .42 }), poner = (L, m) => lod([[pg, m, 1]], null, matrices(L, l => { v0.set(l[0], l[1] - .03, l[2]); qt.setFromAxisAngle(ejeY, az() * 6.28); v1.setScalar(l[3]); }), L.length, 60);
  const malva = mata((x, w, h) => { for (let i = 0; i < 70; i++) { const a = w * (.12 + az() * .76), b = h * (.25 + az() * .7), R = 9 + az() * 13; x.strokeStyle = '#4a5528'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(w / 2 + (a - w / 2) * .4, h); x.lineTo(a, b); x.stroke(); x.fillStyle = `hsl(${78 + az() * 26} ${30 + az() * 20}% ${17 + az() * 20}%)`; x.beginPath(); for (let k = 0; k <= 20; k++) { const t = k / 20 * 6.283, q = R * (1 + .16 * Math.sin(t * 5)); x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q * .7); } x.fill(); } });
  const cardo = mata((x, w, h) => { for (let i = 0; i < 6; i++) { const a = w * (.2 + az() * .6), t = a + (az() - .5) * 40, y = h * (.06 + az() * .3); x.strokeStyle = `hsl(36 26% ${30 + az() * 14}%)`; x.lineWidth = 3; x.beginPath(); x.moveTo(a, h); x.lineTo(t, y); x.stroke(); x.fillStyle = '#7b6440'; x.beginPath(); x.arc(t, y, 7, 0, 7); x.fill(); for (let k = 0; k < 9; k++) { const u = az(); x.lineWidth = 1.6; x.beginPath(); x.moveTo(a + (t - a) * u, h + (y - h) * u); x.lineTo(a + (t - a) * u + (az() - .5) * 46, h + (y - h) * u - 4 - az() * 14); x.stroke(); } } for (let i = 0; i < 16; i++) { const a = w * (.1 + az() * .8); x.fillStyle = `hsl(84 14% ${30 + az() * 16}%)`; x.beginPath(); x.moveTo(w / 2 + (a - w / 2) * .3, h); x.lineTo(a - 9, h * (.62 + az() * .2)); x.lineTo(a + 12, h * (.70 + az() * .2)); x.fill(); } });
  poner(K.filter((l, i) => i % 4 === 1 && l[3] < .63).map(l => [l[0], l[1], l[2], l[3] * 1.05]), malva); poner(K.filter((l, i) => i % 9 === 2 && l[3] >= .63).map(l => [l[0], l[1], l[2], l[3] * 1.5]), cardo);
  lod([[pg, mp, 1]], null, matrices(K, l => { v0.set(l[0], l[1] - .03, l[2]); qt.setFromAxisAngle(ejeY, az() * 6.28); v1.set(l[3], l[3] * (.7 + az() * .6), l[3]); }), K.length, 60);
  // cascotes y piedras sueltas; las chicas acompañan a la camara (ver piedritas)
  const pi = new THREE.IcosahedronGeometry(1, 1), pp = pi.attributes.position; for (let i = 0; i < pp.count; i++) { const f = .78 + .4 * ((Math.sin(pp.getX(i) * 7 + pp.getY(i) * 5) + 1) / 2); pp.setXYZ(i, pp.getX(i) * f, pp.getY(i) * f * .6, pp.getZ(i) * f); } pi.deleteAttribute('uv'); pi.setIndex([...Array(pp.count).keys()]); pi.computeVertexNormals();
  const S = []; for (let i = 0; i < 9000; i++) { const x = -190 + az() * 400, z = -150 + az() * 420; if (choca(x, z) || dFuerte(x, z) < 1 && z > 90) continue; S.push([x, suelo(x, z), z, z > 236 ? .06 + az() ** 4 * .8 : .018 + az() ** 5 * .10]); }
  lod([[pi, materia('losa', new THREE.Color(.30, .27, .23), '#b8452a'), 1]], null, matrices(S, l => { v0.set(l[0], l[1], l[2]); qt.setFromEuler(new THREE.Euler(az() * .5, az() * 6, az() * .5)); v1.set(l[3] * (.7 + az() * .7), l[3], l[3]); }), S.length, 42);
  const NP = nivel === 0 ? 0 : 5200, LP = 26, B = new Float32Array(NP * 5); for (let i = 0; i < NP; i++) { const g = az(); B.set([az() * LP, az() * LP, .006 + g ** 6 * .055 + az() * .007, az() * 6.28, az()], i * 5); }
  const im = new THREE.InstancedMesh(pi, materia('losa', new THREE.Color(.33, .25, .175), '#b8452a'), NP); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; esc.add(im); const ulP = new THREE.Vector2(1e9, 0), eu = new THREE.Euler();
  piedritas = () => { const c = cam.position; if (E.orbita || c.y - piso(c.x, c.z) > 12) { im.visible = false; return; } im.visible = true; if (Math.hypot(c.x - ulP.x, c.z - ulP.y) < 1.5) return; ulP.set(c.x, c.z);
    for (let i = 0; i < NP; i++) { const p = i * 5, x = c.x - LP / 2 + ((B[p] - c.x) % LP + LP) % LP, z = c.z - LP / 2 + ((B[p + 1] - c.z) % LP + LP) % LP, d = Math.hypot(x - c.x, z - c.z), k = clamp((LP / 2 - d) / 3, 0, 1), e = B[p + 2] * k, y = piso(x, z); v0.set(x, y - e * .12, z); qt.setFromEuler(eu.set(B[p + 4] * .6, B[p + 3], 0)); v1.set(e * (.8 + B[p + 4] * .7), e, e); if (k <= 0 || (Math.abs(x) < 66 && Math.abs(z) < 17)) v1.setScalar(0); im.setMatrixAt(i, mt4.compose(v0, qt, v1)); } im.instanceMatrix.needsUpdate = true; };
}
const cercaMuro = (x, z) => { for (const [a, b] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (choca(x + a, z + b)) return !choca(x, z); return false; };

// ---------- mapa de alturas desde arriba: con el se calcula cuanto cielo ve cada rincon ----------
function mapaAlturas(edif) {
  const n = 1024, rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const s = new THREE.Scene(), c = new THREE.OrthographicCamera(-AREA / 2, AREA / 2, AREA / 2, -AREA / 2, 1, 200); c.position.set(CENTRO[0], 120, CENTRO[1]); c.up.set(0, 0, 1); c.lookAt(CENTRO[0], 0, CENTRO[1]);
  // la camara mira hacia abajo: se corrige el espejo en X para que u crezca con x y v con z
  c.left = AREA / 2; c.right = -AREA / 2; c.updateProjectionMatrix();
  s.overrideMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y;void main(){vec4 w=vec4(position,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nw=modelMatrix*w;y=max(w.y,0.);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying float y;void main(){float h=y/8.;gl_FragColor=vec4(h,h*h,0.,1.);}' });
  const padre = edif.parent; s.add(edif); const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); R.setRenderTarget(rt); R.setClearColor(0, 1); R.clear(); R.render(s, c); R.setRenderTarget(null); R.setClearColor(cc, ca); (padre || esc).add(edif); U.tAlt.value = rt.texture;
}
// ---------- faroles a vela: se sacaban a la calle al anochecer y se retiraban a la mañana (bando de 1777) ----------
let faroles, llamas, candil;
const caja = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
function halo(pts, tam, br) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(p => p.slice(0, 3)), 3)); g.setAttribute('f', new THREE.Float32BufferAttribute(pts.map((p, i) => (i * .6180339) % 1 * .98 + .01), 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tRuido, t: U.t, vela: U.vela, k: { value: 1 }, niebla: { value: 0 } },
    vertexShader: `attribute float f;uniform float k,t;varying float v,L;${RUIDO}void main(){vec4 p=modelViewMatrix*vec4(position,1.);L=length(p.xyz);float a=t*6.+f*371.;v=.80+.26*vn(vec2(a,f*57.))+.10*sin(a*2.3+3.*vn(vec2(a*.6,f)));p.xyz*=1.-.25/max(L,.5);gl_Position=projectionMatrix*p;gl_PointSize=clamp(k*${tam.toFixed(2)}/L,2.,420.);}`,
    fragmentShader: `uniform float vela,niebla;varying float v,L;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;vec2 q=p*vec2(1.35,1.)+vec2(0.,.0);float ll=exp(-dot(q,q)*220.)*2.6;float hl=pow(1.-r,3.2)*(.055+niebla*.16);gl_FragColor=vec4((vec3(1.,.70,.30)*ll+vec3(1.,.42,.10)*hl)*v*vela*${br.toFixed(2)}*exp(-L*niebla*.02),1.);}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; esc.add(o); return o;
}
// Pocos y pobres: velas de sebo sin reflector que pagaba cada vecino. Se suman las carretas con su farol y los fogones, que van al final y sin farol
const FOGONES = [[-45.5, 63], [31, 64.5], [12, 58]];
function luces(L) {
  const q = L.filter((l, i) => Math.abs(l[2]) < 17.5 && Math.abs(l[0]) < 67 ? i % 2 : (i * .6180339) % 1 < .58); for (const [x, z, g] of [[-50, 60, .5], [-41, 66, 1.1], [34, 60, 2.2]]) q.push([x + Math.cos(g) * 1.45 - Math.sin(g) * 1.6, 1.95, z - Math.sin(g) * 1.45 - Math.cos(g) * 1.6, Math.cos(g), -Math.sin(g)]);
  for (const [x, z] of FOGONES) q.push([x + .12, .42, z + .05, 0, 1], [x - .1, .34, z - .08, 0, 1]); return q;
}
function ponerFaroles(L, sinFarol = 0) {
  const vid = new THREE.MeshBasicMaterial({ color: '#ffb057', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }), hie = materia('hierro', new THREE.Color(.03, .03, .03), '#888');
  const f = []; for (const [x, z] of [[-.13, -.13], [.13, -.13], [-.13, .13], [.13, .13]]) f.push(caja(.018, .36, .018, x, .02, z)); f.push(caja(.30, .025, .30, 0, -.17, 0), caja(.32, .025, .32, 0, .20, 0), caja(.2, .08, .2, 0, .25, 0), caja(.05, .14, .05, 0, .35, 0), caja(.035, .12, .035, 0, -.10, 0));
  const brazo = mergeGeometries([caja(.035, .035, .62, 0, .43, -.26), caja(.03, .34, .03, 0, .27, -.54), caja(.03, .03, .48, 0, .30, -.32).rotateX(-.0)]), arm = mergeGeometries(f), vg = mergeGeometries([caja(.25, .34, .004, 0, .02, .128), caja(.25, .34, .004, 0, .02, -.128), caja(.004, .34, .25, .128, .02, 0), caja(.004, .34, .25, -.128, .02, 0)]);
  const n = L.length - sinFarol, a = new THREE.InstancedMesh(arm, hie, n), b = new THREE.InstancedMesh(brazo, hie, n), c = new THREE.InstancedMesh(vg, vid, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), uno = new THREE.Vector3(1, 1, 1);
  L.slice(0, n).forEach((l, i) => { q.setFromAxisAngle(up, Math.atan2(l[3], l[4])); M.compose(new THREE.Vector3(l[0], l[1], l[2]), q, uno); for (const o of [a, b, c]) o.setMatrixAt(i, M); }); b.castShadow = true; for (const o of [a, b, c]) o.frustumCulled = false;
  faroles = new THREE.Group(); faroles.add(a, c); esc.add(faroles, b); llamas = halo(L, 2.6, 1.0);
  // las dos velas mas cercanas a cada celda del piso
  const d = new Float32Array(NV * NV * 2 * 4), D = new Float32Array(NV * NV * 2).fill(1e9), k = NV / AREAV, r = 12.5;
  L.forEach((l, id) => { const cx = (l[0] - CENTROV[0]) * k + NV / 2, cz = (l[2] - CENTROV[1]) * k + NV / 2, R_ = Math.ceil(r * k); for (let j = Math.max(0, cz - R_ | 0); j < Math.min(NV, cz + R_); j++) for (let i = Math.max(0, cx - R_ | 0); i < Math.min(NV, cx + R_); i++) {
    const q2 = ((i + .5 - cx) ** 2 + (j + .5 - cz) ** 2) / k / k; if (q2 > r * r) continue; const a0 = j * NV + i, a1 = a0 + NV * NV, v = [l[0], l[1] - .04, l[2], (id * .6180339) % 1 * .98 + .01];
    if (q2 < D[a0]) { D[a1] = D[a0]; d.copyWithin(a1 * 4, a0 * 4, a0 * 4 + 4); D[a0] = q2; d.set(v, a0 * 4); } else if (q2 < D[a1]) { D[a1] = q2; d.set(v, a1 * 4); } } });
  const t = new THREE.DataTexture(d, NV, NV * 2, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; U.tVel.value = t;
  // luminarias: en 1791 el Cabildo se iluminaba entero con 600 candilejas de aceite
  const c6 = []; for (let i = 0; i < 118; i++) { const x = -61 + i * .51; c6.push([x, 7.0, -150.72], [x, 11.35, -151.6]); if (i % 2) c6.push([x, 5.95, -150.75]); }
  for (let s = 0; s < 4; s++) for (let i = 0; i < 12; i++) { const u = -2.8 + i * .5, y = [18.7, 24.2][s % 2], h = s % 2 ? 2.5 : 2.9, w = clamp(u, -h, h); c6.push(s < 2 ? [-31 + w, y, -152.7 + (s % 2 ? -.2 : 0)] : [-31 + (i % 2 ? h : -h), y, -155.6 + w]); }
  for (let i = 0; i < 82; i++) { const x = -63 + i * 1.55; if (Math.abs(x) > 12.5) c6.push([x, 7.35, 10.6], [x, 7.35, -10.6]); }
  candil = halo(c6, 1.5, .85);
}
// ---------- espejo para los charcos ----------
let espejo; function ponerEspejo() {
  if (tactil) return; const g = new THREE.PlaneGeometry(10, 10); espejo = new Reflector(g, { textureWidth: 768, textureHeight: 432, clipBias: .003, multisample: 0 }); espejo.rotation.x = -Math.PI / 2; espejo.position.y = .0; espejo.visible = false; esc.add(espejo); espejo.updateMatrixWorld(true);
  U.tEsp.value = espejo.getRenderTarget().texture; U.mEsp.value = espejo.material.uniforms.textureMatrix.value; const inv = new THREE.Matrix4().copy(espejo.matrixWorld).invert(); espejo.userData.inv = inv;
}
const mE = new THREE.Matrix4(); let sinEsp = false;
function reflejar() {
  if (!espejo || sinEsp || nivel < 2 || !fino || E.orbita || U.barro.value < .03) { U.hayEsp.value = 0; return; }
  suelito.visible = agua.visible = false; if (plano) plano.visible = false; esc.updateMatrixWorld(); cam.updateMatrixWorld(); espejo.onBeforeRender(R, esc, cam); espejo.visible = false; suelito.visible = agua.visible = true; if (plano) plano.visible = E.plano;
  U.mEsp.value = mE.copy(espejo.material.uniforms.textureMatrix.value).multiply(espejo.userData.inv); U.hayEsp.value = 1;
}

// ---------- minimapa: techos dibujados una vez desde arriba, norte arriba ----------
let mapaC = null; function ponerMapa(edif) {
  const n = 1024, rt = new THREE.WebGLRenderTarget(n, n), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-AREA / 2, AREA / 2, AREA / 2, -AREA / 2, 1, 200); c.position.set(CENTRO[0], 120, CENTRO[1]); c.up.set(1, 0, 0); c.lookAt(CENTRO[0], 0, CENTRO[1]);
  s.overrideMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y;varying vec3 n;void main(){vec4 w=modelMatrix*vec4(position,1.);y=w.y;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying float y;varying vec3 n;void main(){float l=.80+.20*dot(normalize(n),normalize(vec3(.5,.6,-.6)));vec3 c=mix(vec3(.66,.40,.28),vec3(.97,.92,.82),smoothstep(3.,10.,y))*l;gl_FragColor=vec4(c,step(1.2,y));}' });
  const padre = edif.parent, d = new Uint8Array(n * n * 4), cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); s.add(edif); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(s, c); R.readRenderTargetPixels(rt, 0, 0, n, n, d); R.setRenderTarget(null); R.setClearColor(cc, ca); padre.add(edif); rt.dispose();
  const im = new ImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = ((n - 1 - j) * n + i) * 4, q = (j * n + i) * 4, z = CENTRO[1] - AREA / 2 + i / n * AREA; let p = d[o + 3] > 90 ? [d[o], d[o + 1], d[o + 2]] : z > 252 ? [112, 92, 70] : z > 215 ? [176, 152, 112] : [150, 124, 92]; im.data.set([p[0], p[1], p[2], 255], q); }
  mapaC = document.createElement('canvas'); mapaC.width = mapaC.height = n; mapaC.getContext('2d').putImageData(im, 0, 0);
}
let ultM = ''; function mapita() {
  const c = $('mapa'); if (!mapaC || !E.mapa) return; const d = new THREE.Vector3(); cam.getWorldDirection(d); const p = E.orbita ? orb.target : cam.position, a = Math.atan2(d.z, d.x), k = [p.x.toFixed(1), p.z.toFixed(1), a.toFixed(2)].join(); if (k === ultM) return; ultM = k;
  const x = c.getContext('2d'), W = c.width, m = E.orbita || E.dios ? 420 : 190, e = W / m, g = 1024 / AREA; x.fillStyle = '#96' + '7c5c'; x.fillRect(0, 0, W, W); // metros visibles: 190 a pie, 420 volando
  x.drawImage(mapaC, W / 2 - (p.z - CENTRO[1] + AREA / 2) * e, W / 2 - (CENTRO[0] + AREA / 2 - p.x) * e, AREA * e, AREA * e);
  x.save(); x.translate(W / 2, W / 2); x.rotate(a); x.fillStyle = '#a3401f'; x.strokeStyle = '#fff8ea'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -15); x.lineTo(10, 11); x.lineTo(0, 5); x.lineTo(-10, 11); x.closePath(); x.stroke(); x.fill(); x.restore();
  x.fillStyle = '#2a1d14'; x.font = '700 22px Alegreya, serif'; x.textAlign = 'center'; x.fillText('N', W / 2, 24);
}

// ---------- choques: corte de las paredes a 1 m, en una grilla de 25 cm ----------
const G = { x: -340, z: -290, n: 2720, m: 2360, d: new Uint8Array(2720 * 2360) };
function cortar(o) {
  const at = o.geometry.attributes.position, p = new Float32Array(at.count * 3), ix = o.geometry.index.array, w = new THREE.Vector3(); for (let i = 0; i < at.count; i++) { w.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld); p[i * 3] = w.x; p[i * 3 + 1] = w.y; p[i * 3 + 2] = w.z; }
  for (const h of [.75, 1.45]) for (let i = 0; i < ix.length; i += 3) {
    const q = []; for (let k = 0; k < 3; k++) { const a = ix[i + k] * 3, b = ix[i + (k + 1) % 3] * 3, ya = p[a + 1] - h, yb = p[b + 1] - h; if (ya * yb < 0) { const t = ya / (ya - yb); q.push(p[a] + (p[b] - p[a]) * t, p[a + 2] + (p[b + 2] - p[a + 2]) * t); } }
    if (q.length === 4) { const n = Math.ceil(Math.hypot(q[2] - q[0], q[3] - q[1]) / .2) + 1; for (let s = 0; s <= n; s++) { const x = ((q[0] + (q[2] - q[0]) * s / n - G.x) * 4) | 0, z = ((q[1] + (q[3] - q[1]) * s / n - G.z) * 4) | 0; if (x >= 0 && z >= 0 && x < G.n && z < G.m) G.d[z * G.n + x] = 1; } }
  }
}
const choca = (x, z) => { const a = ((x - G.x) * 4) | 0, b = ((z - G.z) * 4) | 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (G.d[(b + j) * G.n + a + i]) return true; return false; };

// ---------- camara ----------
const pos = new THREE.Vector3(), tecla = {}; let palo = [0, 0], vel = new THREE.Vector2(), gy = 0;
function ir(id, anim) {
  const v = VISTAS.find(o => o.id === id) || VISTAS[0]; E.vista = v.id; E.orbita = !!v.orb; orb.enabled = E.orbita; cam.fov = v.f + (cam.aspect < 1 ? 14 : 0); cam.updateProjectionMatrix(); vel.set(0, 0);
  if (v.orb) { cam.position.set(...v.p); orb.target.set(...v.a); if (cam.aspect < 1) cam.position.sub(orb.target).multiplyScalar(1.5).add(orb.target); orb.update(); }
  else { pos.set(...v.p); gy = pos.y - 1.68; const d = new THREE.Vector3(...v.a).sub(pos); E.yaw = Math.atan2(-d.x, -d.z); E.pit = Math.atan2(d.y, Math.hypot(d.x, d.z)); pone(); }
  E.dios = false; vy = 0; boton(); grabado(v.g); textosModo(); $('stick').classList.toggle('on', !E.orbita); sombra(true); if (anim) guarda();
}
function pone() { cam.position.copy(pos); cam.rotation.set(E.pit, E.yaw, 0, 'YXZ'); }
function grabado(g) { const b = $('grab'); ultG = g; b.classList.toggle('on', !!g && E.foto); b.classList.remove('big'); if (g) { b.querySelector('img').src = g[0]; b.querySelector('img').alt = 'Grabado de la plaza por Vidal'; b.querySelector('span').textContent = g[1]; } }
function boton() { for (const b of $('vistas').children) b.setAttribute('aria-pressed', b.dataset.v === E.vista); }
let ultG = null, vy = 0, alto = 0; // vy y alto: el salto
// modo Dios: vuelo libre, sin choques. Se avanza hacia donde se mira
function vuela(dt) {
  const f = (tecla.KeyW || tecla.ArrowUp ? 1 : 0) - (tecla.KeyS || tecla.ArrowDown ? 1 : 0) - palo[1], l = (tecla.KeyD || tecla.ArrowRight ? 1 : 0) - (tecla.KeyA || tecla.ArrowLeft ? 1 : 0) + palo[0], u = (tecla.Space || tecla.KeyE ? 1 : 0) - (tecla.KeyC || tecla.KeyQ ? 1 : 0);
  if (!f && !l && !u) return false; const v = (tecla.ShiftLeft || tecla.ShiftRight ? 90 : 24) * dt, s = Math.sin(E.yaw), c = Math.cos(E.yaw), h = Math.cos(E.pit);
  pos.x = clamp(pos.x + (-s * h * f + c * l) * v, -900, 900); pos.z = clamp(pos.z + (-c * h * f - s * l) * v, -900, 900); pos.y = clamp(pos.y + (Math.sin(E.pit) * f + u) * v, suelo(pos.x, pos.z) + .4, 500); pone(); return true;
}
function dios(si) {
  if (E.orbita) { const d = new THREE.Vector3(); cam.getWorldDirection(d); pos.copy(cam.position); E.yaw = Math.atan2(-d.x, -d.z); E.pit = Math.asin(clamp(d.y, -1, 1)); E.orbita = false; orb.enabled = false; E.vista = ''; boton(); grabado(null); }
  E.dios = si; vel.set(0, 0); vy = alto = 0;
  if (!si) { let x = clamp(pos.x, -330, 330), z = clamp(pos.z, -280, 275); for (let k = 0; k < 400 && choca(x, z); k++) { const a = k * .7; x = clamp(pos.x + Math.cos(a) * k * .08, -330, 330); z = clamp(pos.z + Math.sin(a) * k * .08, -280, 275); } pos.x = x; pos.z = z; gy = piso(x, z); pos.y = gy + 1.68; }
  else if (pos.y < 12) pos.y += 14; // despega para que se note
  pone(); textosModo(); sombra(true); pinta(); guarda();
}
function textosModo() { $('dios').setAttribute('aria-pressed', !!E.dios); $('mira').classList.toggle('on', !E.orbita && !E.dios && !tactil); }
function camina(dt) {
  if (tecla.Space && alto === 0 && vy === 0) vy = 4.3; // salto
  if (vy || alto) { alto += vy * dt; vy -= 12 * dt; if (alto <= 0) alto = vy = 0; pos.y = gy + 1.68 + alto; pone(); }
  const enAire = vy || alto;
  const f = (tecla.KeyW || tecla.ArrowUp ? 1 : 0) - (tecla.KeyS || tecla.ArrowDown ? 1 : 0) - palo[1], l = (tecla.KeyD || tecla.ArrowRight ? 1 : 0) - (tecla.KeyA || tecla.ArrowLeft ? 1 : 0) + palo[0], n = Math.max(1, Math.hypot(f, l)), v = (tecla.ShiftLeft || tecla.ShiftRight) ? 9 : 3.2;
  const s = Math.sin(E.yaw), c = Math.cos(E.yaw), tx = (-s * f + c * l) / n * v, tz = (-c * f - s * l) / n * v, k = 1 - Math.exp(-dt * 9); vel.x += (tx - vel.x) * k; vel.y += (tz - vel.y) * k;
  if (Math.hypot(vel.x, vel.y) < .01) return !!enAire;
  const pasos = Math.ceil(Math.hypot(vel.x, vel.y) * dt / .15) || 1, dx = vel.x * dt / pasos, dz = vel.y * dt / pasos;
  for (let i = 0; i < pasos; i++) { const libre = choca(pos.x, pos.z), sube = (x, z) => piso(x, z) - gy < .55 || piso(x, z) - piso(pos.x, pos.z) < .5; if ((libre || !choca(pos.x + dx, pos.z)) && sube(pos.x + dx, pos.z)) pos.x += dx; if ((libre || !choca(pos.x, pos.z + dz)) && sube(pos.x, pos.z + dz)) pos.z += dz; }
  pos.x = clamp(pos.x, -330, 330); pos.z = clamp(pos.z, -280, 275); gy += (piso(pos.x, pos.z) - gy) * (1 - Math.exp(-dt * 10)); andado += Math.hypot(vel.x, vel.y) * dt; pos.y = gy + 1.68 + alto + (alto ? 0 : Math.sin(andado * 4.2) * .018); pone(); return true;
}
let andado = 0;

// ---------- composicion ----------
let comp, ao, fin; function armar() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); comp = new EffectComposer(R, rt); comp.addPass(new RenderPass(esc, cam));
  if (!tactil) { ao = new GTAOPass(esc, cam, 4, 4); ao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 10 }); ao.blendIntensity = .9; comp.addPass(ao); }
  comp.addPass(new OutputPass());
  fin = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.22);c=mix(c,c*c*(3.-2.*c),.42);c*=mix(vec3(.96,.985,1.03),vec3(1.03,1.,.955),l);vec2 q=u-.5;c*=1.-dot(q,q)*.55;c+=(h(gl_FragCoord.xy+fract(t)*517.)-.5)*.016;gl_FragColor=vec4(c,1.);}` });
  comp.addPass(fin); medir();
}
function medir() { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.updateProjectionMatrix(); R.setPixelRatio(DPR); R.setSize(w, h, false); comp.setPixelRatio(DPR); comp.setSize(w, h); pinta(); }

// ---------- calidad ----------
let fino = false, nivel = 2, avisos = []; // nivel: 0 liviana, 1 media, 2 alta
const falla = t => { avisos.push(t); const c = $('ct'); if (c) c.textContent = t; else { $('nota').textContent = t; } diag(); };
const gl = R.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), PLACA = (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'desconocida').replace(/^ANGLE \((.*)\)$/, '$1');
R.debug.onShaderError = (g, p, a, b) => { const l = (g.getShaderInfoLog(b) || g.getShaderInfoLog(a) || g.getProgramInfoLog(p) || 'sin detalle').trim().slice(0, 300); console.error('shader', l); falla('Un material no compiló en esta placa: ' + l); };
R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); lista = false; falla('La placa de video se reinició. Recargá la página y elegí la calidad Liviana.'); try { E.calidad = 'baja'; localStorage.setItem('plaza1806', JSON.stringify(E)); } catch {} });
const NOTA = $('nota').textContent; let msC = 0, pasoFino = '';
function diag() { const n = ['liviana', 'media', 'alta'][nivel]; $('diag').textContent = `Placa: ${PLACA}. ${msC ? (1000 / msC).toFixed(0) + ' cuadros por segundo. ' : ''}Calidad ${n}, ${R.domElement.width}×${R.domElement.height}. ${pasoFino}${avisos.length ? ' ' + avisos[avisos.length - 1] : ''}`; }
function medirCalidad() {
  nivel = { baja: 0, media: 1, alta: 2, auto: tactil ? 1 : 2 }[E.calidad] ?? 2; DPR = Math.min(devicePixelRatio || 1, nivel === 2 ? (tactil ? 1.25 : 1.5) : 1); if (ao) ao.enabled = nivel === 2; sinEsp = false; medir();
  esc.traverse(o => { if (o.isMesh && o.userData.fina) o.material = nivel ? o.userData.fina : o.userData.simple; }); if (nivel && !fino && lista) afinar(); diag(); pinta();
}
let afinando = false; async function afinar() { // prepara cada material fino sin frenar la pagina y lo cambia cuando esta listo
  if (afinando || fino || !nivel) return; afinando = true; const G = new Map(); esc.traverse(o => { if (o.isMesh && o.material?.userData?.hacer) { if (!G.has(o.material)) G.set(o.material, []); G.get(o.material).push(o); } });
  // los que comparten programa van juntos: se compila uno solo y se cambian todos
  const C = new Map(); for (const [s, os] of G) { const f = s.userData.hacer(), c = f.customProgramCacheKey(); if (!C.has(c)) C.set(c, []); C.get(c).push([s, f, os]); }
  const L = [...C.values()].sort((a, b) => (b.some(x => x[2].includes(suelito)) - a.some(x => x[2].includes(suelito))) || b.length - a.length); let k = 0; const t0 = performance.now(), ant = avisos.length;
  for (const grupo of L) {
    pasoFino = `Materiales: ${++k} de ${L.length}.`; $('nota').textContent = `Preparando materiales: ${k} de ${L.length}`; diag();
    try {
      const g = new THREE.Group(); for (const i of [false, true]) for (const [, f, os] of grupo) { const o = os.find(o => !!o.isInstancedMesh === i); if (!o) continue; const d = i ? new THREE.InstancedMesh(o.geometry, f, 1) : new THREE.Mesh(o.geometry, f); d.receiveShadow = true; d.frustumCulled = false; g.add(d); break; }
      const rt = R.getRenderTarget(); R.setRenderTarget(comp.renderTarget1); const pr = R.compileAsync(g, cam, esc); R.setRenderTarget(rt); await pr; if (avisos.length > ant) break;
      for (const [s, f, os] of grupo) for (const o of os) { o.userData.simple = s; o.userData.fina = f; if (nivel) o.material = f; } pinta();
    } catch (e) { console.error(e); falla('No se pudo preparar un material: ' + (e?.message || e)); break; }
    await new Promise(r => setTimeout(r, 30));
  }
  afinando = false; if (avisos.length > ant) { esc.traverse(o => { if (o.isMesh && o.userData.simple) o.material = o.userData.simple; }); nivel = 0; } else { fino = true; $('nota').textContent = NOTA; } pasoFino = `Materiales listos en ${((performance.now() - t0) / 1000).toFixed(1)} s.`; diag(); pinta();
}
setInterval(() => { if ($('panel').open) diag(); }, 1000);

// ---------- bucle: dibuja solo cuando algo se mueve o con el rio y el cielo a ritmo lento ----------
let dtV = 0, ulS = 0, sucio = 3, ult = performance.now(), quieto = 0, lentos = 0, cuenta = 0, lista = false; function pinta() { sucio = 3; }
function cuadro(ah) {
  requestAnimationFrame(cuadro); const dt = Math.min(.1, (ah - ult) / 1000), real = ah - ult; ult = ah; if (!lista || document.hidden) return;
  let mueve = E.orbita ? orb.update() : E.dios ? vuela(dt) : camina(dt); if (mueve) { sucio = 2; guardaLuego(); }
  dtV = Math.min(.25, dtV + dt); quieto += dt; if (sucio <= 0 && quieto < 1 / 30) return; quieto = 0; if (sucio > 0) sucio--;
  U.t.value = uC.t.value = ah / 1000; fin.uniforms.t.value = (ah / 1000) % 10; domo.position.copy(cam.position);
  if (bandera) { const p = bandera.geometry.attributes.position, b = bandera.userData.b; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.array[i * 3 + 2] = Math.sin(x * 1.7 - ah * .006) * .11 * x; p.array[i * 3 + 1] = b[i * 3 + 1] - x * x * .018; } p.needsUpdate = true; }
  repartir(false); vive(dtV); dtV = 0; if (V && ah - ulS > (E.orbita || E.dios ? 400 : 60)) { ulS = ah; R.shadowMap.needsUpdate = true; } sombra(false); if (llamas) { const h = R.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360); for (const o of [llamas, candil]) { o.material.uniforms.k.value = h; o.material.uniforms.niebla.value = E.bruma / 100; } } reflejar(); comp.render(); mapita();
  if (mueve) msC = msC ? msC * .92 + real * .08 : real;
  if (mueve && E.calidad === 'auto' && fino && ++cuenta > 12) { lentos = lentos * .94 + real * .06; if (cuenta > 80 && lentos > 40) { if (ao && ao.enabled) ao.enabled = false; else if (espejo && !sinEsp) sinEsp = true; else if (DPR > .8) { DPR = Math.max(.75, DPR * .8); medir(); } else if (nivel) { nivel = 0; esc.traverse(o => { if (o.isMesh && o.userData.simple) o.material = o.userData.simple; }); } cuenta = 12; lentos = 20; } }
}

// ---------- vida: gente, caballos y carretas ----------
let V = null; const ANDAN = [], RUEDAN = [];
// ---------- papeles y pintadas en las paredes ----------
// Los bandos se fijaban en las esquinas y los pasquines aparecian de noche. La copla contra Sobremonte es de 1806. De los bandos solo se lee el encabezado: el texto no se inventa
async function papeles() {
  const gr = "'Alegreya', Georgia, serif", mano = "'Homemade Apple', 'Segoe Script', 'Bradley Hand', cursive", bruto = "'Nothing You Could Do', 'Segoe Print', 'Bradley Hand', cursive"; await Promise.race([Promise.all([document.fonts.load(`20px 'Homemade Apple'`), document.fonts.load(`20px 'Nothing You Could Do'`)]).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
  const papel = (w, h, f) => lienzo(w, h, (x) => { x.fillStyle = `hsl(${38 + az() * 6} ${34 + az() * 12}% ${56 + az() * 9}%)`; x.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * 4, l = Math.floor(t) % 4, u = t % 1, j = () => 3 + az() * 5; x.lineTo(...[[u * w, j()], [w - j(), u * h], [w - u * w, h - j()], [j(), h - u * h]][l]); } x.fill(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(96,66,30,${.03 + az() * .07})`; x.beginPath(); x.arc(az() * w, az() * h, 14 + az() * 70, 0, 7); x.fill(); } f(x, w, h); x.fillStyle = 'rgba(30,20,10,.8)'; for (const [a, b] of [[.08, .05], [.92, .05], [.08, .95], [.92, .95]]) { x.beginPath(); x.arc(a * w, b * h, 3, 0, 7); x.fill(); } });
  const renglones = (x, w, y0, y1, a = .62) => { x.fillStyle = `rgba(14,8,4,${a + .12})`; for (let y = y0; y < y1; y += 11) for (let k = w * .11; k < w * .87;) { const l = 5 + az() * 22; x.fillRect(k, y + az(), Math.min(l, w * .89 - k), 3.4); k += l + 5; } }, tit = (x, t, y, p, w) => { x.fillStyle = '#0c0603'; x.textAlign = 'center'; x.font = `700 ${p}px ${gr}`; x.fillText(t, w / 2, y, w * .8); };
  const bando = papel(300, 420, (x, w) => { x.font = `44px ${gr}`; tit(x, '✠', 50, 40, w); tit(x, 'DON RAFAEL DE SOBREMONTE', 84, 22, w); tit(x, 'Marqués de Sobremonte, Virrey,', 108, 17, w); tit(x, 'Gobernador y Capitán General', 128, 17, w); tit(x, 'BANDO', 166, 32, w); renglones(x, w, 184, 372); tit(x, 'Real Imprenta de Niños Expósitos', 400, 12, w); });
  const ingles = papel(300, 400, (x, w) => { tit(x, 'PROCLAMA', 56, 38, w); tit(x, 'GUILLERMO CARR BERESFORD', 90, 20, w); tit(x, 'Mayor General', 112, 17, w); renglones(x, w, 132, 366); });
  const copla = papel(300, 230, (x, w) => { x.fillStyle = '#0e0704'; x.textAlign = 'left'; x.font = `700 22px ${mano}`; ['Al primer cañonazo', 'de los valientes,', 'disparó Sobremonte', 'con sus parientes'].forEach((t, i) => { x.save(); x.translate(28, 56 + i * 43); x.rotate((az() - .5) * .05); x.fillText(t, 0, 0, w * .82); x.fillText(t, .7, .3, w * .82); x.restore(); }); });
  const aviso = papel(260, 180, (x, w) => { x.fillStyle = '#2a1a10'; renglones(x, w, 36, 140, .5); });
  const raya = (w, h, f) => lienzo(w, h, (x) => { x.lineCap = 'round'; x.lineJoin = 'round'; f(x, w, h); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w * h / 26; i++) { x.fillStyle = `rgba(0,0,0,${az() * .75})`; x.fillRect(az() * w, az() * h, 1 + az() * 3, 1 + az() * 2); } }), carbon = 'rgba(24,20,18,.86)', almagre = 'rgba(112,34,20,.82)';
  const texto = (L, c, p) => raya(512, 60 + L.length * 74, (x, w) => { x.fillStyle = c; x.textAlign = 'left'; L.forEach((t, i) => { let k = 20 + az() * 20; x.font = `700 ${p}px ${bruto}`; for (const l of t) { x.save(); x.translate(k, 74 + i * 74 + (az() - .5) * 9); x.rotate((az() - .5) * .16); x.fillText(l, 0, 0); x.restore(); k += x.measureText(l).width * 1.02; } }); });
  const cuentas = raya(256, 200, (x) => { x.strokeStyle = carbon; x.lineWidth = 5; for (let f = 0; f < 3; f++) for (let g = 0; g < 3; g++) { const a = 22 + g * 78, b = 26 + f * 58; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(a + k * 13, b); x.lineTo(a + k * 13 + az() * 5, b + 36); x.stroke(); } if (az() < .8) { x.beginPath(); x.moveTo(a - 8, b + 30); x.lineTo(a + 52, b + 5); x.stroke(); } } });
  const barco = raya(320, 260, (x) => { x.strokeStyle = carbon; x.lineWidth = 5; const l = (...p) => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }; l([40, 180], [70, 226], [250, 224], [290, 172], [40, 180]); for (const a of [100, 160, 220]) { l([a, 178], [a + 2, 40]); l([a - 30, 72], [a + 30, 70]); l([a - 26, 122], [a + 28, 120]); l([a - 30, 72], [a - 26, 122]); l([a + 30, 70], [a + 28, 120]); } l([290, 172], [312, 140]); }), cruz = raya(140, 200, (x) => { x.strokeStyle = almagre; x.lineWidth = 11; x.beginPath(); x.moveTo(70, 16); x.lineTo(72, 180); x.moveTo(24, 64); x.lineTo(118, 60); x.stroke(); });
  const M = (t, tr) => materiaGente(new THREE.MeshStandardMaterial({ name: 'papel', map: t, roughness: .95, ...(tr ? { transparent: true, depthWrite: false } : { alphaTest: .5 }) }));
  const P = [[bando, .34, .47], [copla, .34, .26], [ingles, .33, .44], [aviso, .26, .18], [bando, .34, .47], [copla, .34, .26]].map(([t, w, h]) => [M(t), w * 1.18, h * 1.18, 1.72]), G = [[texto(['Disparó', 'Sobremonte'], carbon, 62), 1.5, .61], [cuentas, .55, .43], [barco, .62, .50], [cruz, .32, .46], [texto(['Viva el Rey'], almagre, 66), 1.35, .35]].map(([t, w, h]) => [M(t, 1), w, h, 1.5]);
  // las posiciones se buscan una sola vez con blender/papeles.py y quedan en papeles.json
  const o = new THREE.Vector3(), n = new THREE.Vector3(), pega = ([x, y, z, nx, nz, g, k, giro]) => { const [m, w, h] = (g ? G : P)[k % (g ? G : P).length], q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); n.set(nx, 0, nz); q.position.set(x, y, z).addScaledVector(n, .012); q.lookAt(o.copy(q.position).add(n)); q.rotateZ(giro); q.receiveShadow = true; esc.add(q); };
  for (const l of await (await fetch('papeles.json')).json()) { pega(l); PEGADOS.push(l); }
}
const PEGADOS = [];
// ---------- cosas tiradas y en uso: cada lugar tiene lo suyo ----------
function trastos() {
  const L = {}, pon = (n, x, z, e = 1, y = 0, vuelco = 0, g = az() * 6.28) => { if (!V.objetos[n]) return; (L[n] ??= []).push([x, piso(x, z) + y, z, g, e * (.88 + az() * .24), vuelco]); }, cerca = (x, z, r) => { const a = az() * 6.28, d = r * (.45 + az() * .55); return [x + Math.cos(a) * d, z + Math.sin(a) * d]; };
  const P = [[-4, 22], [5, 24.5], [-20, 20.5], [-36, 20.5], [16, 22.5], [26, 21], [-28, 36], [-6, 33]];
  P.forEach(([x, z], i) => { // detras del puesto: donde se sienta la vendedora y lo que trajo
    pon('banco', x - .6, z - 1.25); pon(['tinaja', 'olla', 'balde', 'cajon'][i % 4], x + 1.05, z - .95); pon(['canasta', 'cajon', 'canasta', 'barril'][i % 4], x - 1.2, z - .75); if (i % 2) pon('trigo', x + 1.3, z - .4, .8, .08, 1.35); if (i % 3 === 0) pon('olla', x + .7, z - 1.3, .8); if (i % 3 === 1) pon('tinaja', x - .9, z + .2, .75); });
  for (const [x, z, n] of [[29.6, 29.4, 5], [45.6, 23.6, 4], [-48.8, 36.6, 5]]) { for (let k = 0; k < n; k++) { const [a, b] = cerca(x, z, 1.7); pon(['barril', 'barrica', 'tronco', 'barril', 'balde'][k % 5], a, b, 1, k === 1 ? .3 : 0, k === 1 ? 1.57 : 0); } }          // pulperias y ranchos
  for (const [x, z] of FOGONES) { pon('fogon', x, z); pon('caldero', x + .1, z, .9, .22); for (let k = 0; k < 3; k++) { const [a, b] = cerca(x, z, 1.9); pon(k ? 'tronco' : 'craneo', a, b, 1); } const [a, b] = cerca(x, z, 1.5); pon('olla', a, b); }     // fogones: asiento de tronco y de craneo de vaca
  for (const [x, z] of [[-50, 60], [34, 60], [-41, 66]]) for (let k = 0; k < 6; k++) { const [a, b] = cerca(x, z, 3.6); pon(['cajon', 'barrica', 'soga', 'canasta', 'tinaja', 'trigo'][k], a, b, 1, k === 5 ? .08 : 0, k === 5 ? 1.4 : 0); }                                      // carga bajada de las carretas
  pon('carreton', 46, 33, 1, 0, 0, 2.4); pon('carreton', -60.5, 24, 1, 0, 0, .6); pon('galera', 62, -34, 1, 0, 0, 0); pon('escoba', -61.2, 12.5, 1, 0, .22, 1.2);
  for (let i = 0, k = 0; i < 6000 && k < 46; i++) { const x = -200 + az() * 430, z = 168 + az() * 66, y = suelo(x, z), d = dFuerte(x, z); if (choca(x, z) || d < 9 || y < -6.6 || (y > -.05 && az() < .9)) continue; k++; pon('pita', x, z, .8 + az() * .8, -.07); } // pitas de los cercos
  let n = 0; for (let i = 0; i < 4000 && n < 70; i++) { const x = -66 + az() * 140, z = 21 + az() * 62; if (choca(x, z) || dFuerte(x, z) < 6) continue; n++; pon(['craneo', 'tronco', 'craneo', 'tronco', 'soga', 'canasta', 'balde'][n % 7], x, z, .7 + az() * .3, 0, n % 7 === 6 ? 1.3 : (az() - .5) * .3); }                      // basura suelta en la plaza chica
  for (const [x, z, k] of [[27, 27.5, 7], [-47, 43, 6], [6, 30, 4]]) for (let i = 0; i < k; i++) { const [a, b] = cerca(x, z, 3.2); pon('gallina', a, b); } for (const [x, z, k] of [[-12, 26, 9], [20, 46, 8], [10, -40, 10]]) for (let i = 0; i < k; i++) { const [a, b] = cerca(x, z, 2.6); pon('paloma', a, b); }
  for (const k in L) { const o = V.objetos[k], M = new THREE.InstancedMesh(o.geometry, o.material, L[k].length), e = new THREE.Euler(); L[k].forEach((l, i) => { v0.set(l[0], l[1], l[2]); qt.setFromEuler(e.set(l[5], l[3], 0, 'YXZ')); v1.setScalar(l[4]); M.setMatrixAt(i, mt4.compose(v0, qt, v1).multiply(o.matrixWorld)); }); M.castShadow = M.receiveShadow = true; M.computeBoundingSphere(); esc.add(M); if (/gallina|paloma/.test(k)) PICAN.push({ M, L: L[k], o }); }
  // bosta y paja pisada
  const bo = [], pa = []; for (let i = 0; i < 9000 && bo.length + pa.length < 1500; i++) { const x = -66 + az() * 140, z = 20 + az() * 64; if (choca(x, z) || dFuerte(x, z) < 4) continue; const d = Math.min(...[[24, 38], [-42, 34], [-46, 58], [34, 60], [13, 26]].map(q => Math.hypot(x - q[0], z - q[1]))); if (az() < Math.exp(-d / 6) + .02) (bo.length < pa.length * .45 ? bo : pa).push([x, z]); }
  const gb = new THREE.SphereGeometry(1, 7, 5); const mb = new THREE.InstancedMesh(gb, materiaFina('tela', new THREE.Color(.085, .058, .030), '#b8452a'), bo.length * 5); let q = 0; for (const [x, z] of bo) for (let k = 0; k < 5; k++) { const a = az() * 6.28, d = k ? .06 : 0, s = .035 + az() * .035; v0.set(x + Math.cos(a) * d, piso(x, z) + s * .5 + (k ? 0 : .03), z + Math.sin(a) * d); qt.setFromAxisAngle(ejeY, a); v1.set(s * 1.25, s * .8, s); mb.setMatrixAt(q++, mt4.compose(v0, qt, v1)); } mb.castShadow = mb.receiveShadow = true; esc.add(mb);
  const li = lienzo(256, 256, (x, w, h) => { for (let i = 0; i < 150; i++) { const a = w / 2 + (az() + az() - 1) * w * .46, b = h / 2 + (az() + az() - 1) * h * .46, r = az() * 6.28, l = 8 + az() * 34; x.strokeStyle = `hsl(${38 + az() * 12} ${28 + az() * 25}% ${38 + az() * 30}%)`; x.lineWidth = 1.2 + az() * 1.6; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(r) * l, b + Math.sin(r) * l); x.stroke(); } });
  const gp = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mp = new THREE.InstancedMesh(gp, materiaFina('hoja', new THREE.Color(1, 1, 1), '#b8452a', { map: li, alphaTest: .35, polygonOffset: true, polygonOffsetFactor: -2 }), pa.length); pa.forEach(([x, z], i) => { v0.set(x, piso(x, z) + .012, z); qt.setFromAxisAngle(ejeY, az() * 6.28); v1.setScalar(.6 + az() * 1.3); mp.setMatrixAt(i, mt4.compose(v0, qt, v1)); }); mp.receiveShadow = true; esc.add(mp);
}
const PICAN = []; let tP = 0;
async function poblar() {
  V = await cargarVida({ materiaGente, animaEnPlaca, tGente, madera: m => materiaFina(m.name === 'cuero' ? 'tela' : m.name, m.color, '#d39a2c') }); esc.add(V.grupo);
  if (ao) { const f = ao._renderOverride; ao._renderOverride = function (...a) { V.normales(true); f.apply(this, a); V.normales(false); }; }
  const pone1 = (s, x, z, g) => { s.caja.position.set(x, piso(x, z), z); s.caja.rotation.y = g; return s; }, az2 = L => L[Math.floor(Math.random() * L.length)], T = ['hombre', 'mujer'], P = Math.PI;
  // vendedoras detras de los toldos, y quien compra enfrente
  for (const [x, z] of [[-4, 22], [5, 24.5], [-20, 20.5], [-36, 20.5], [16, 22.5], [26, 21], [-28, 36], [-6, 33]]) { pone1(V.persona('mujer', az2(['Idle_Talking_Loop', 'Idle_Loop'])), x + .3, z - 1.3, 0); if (Math.random() < .75) pone1(V.persona(az2(T), 'Idle_Talking_Loop'), x - .4, z + 1.8, P); }
  // ruedas de charla
  for (const [x, z, n] of [[8, 40, 3], [-14, 47, 4], [-30, -62, 3], [20, -88, 3], [60, -60, 2]]) for (let i = 0; i < n; i++) { const a = i / n * 2 * P; pone1(V.persona(i ? az2(T) : 'hombre', az2(['Idle_Talking_Loop', 'Idle_Loop'])), x + Math.sin(a) * .85, z + Math.cos(a) * .85, a + P); }
  // caballos atados a los palenques, burros de carga, bueyes y perros
  const bicho = (t, c, x, z, g, e) => { const b = V.animal(t, c, e); b.caja.position.set(x, piso(x, z), z); b.caja.rotation.y = g; esc.add(b.caja); return b; };
  for (const [x, z, g, c] of [[21.4, 38, P, 'Idle'], [23.6, 38.3, P + .15, 'Graze'], [26.1, 38.6, P - .1, 'Idle'], [-44, 33, 2.7, 'Idle'], [-40.5, 34.4, 2.6, 'Graze'], [58, 34, 1.9, 'Graze']]) bicho('caballo', c, x, z, g);
  for (const [x, z, g, c] of [[13.2, 26.5, .7, 'Idle'], [-24, 27, -1.2, 'Graze'], [-55.5, -50, 1.4, 'Idle']]) bicho('burro', c, x, z, g);
  for (const [x, z, g, c] of [[2, 27.5, 2.2, 'Idle'], [-31, 33, .4, 'Idle'], [40, 24, 4, 'Idle']]) bicho('perro', c, x, z, g);
  // carretas: dos desuncidas con los bueyes pastando al lado, una con la yunta esperando y otra en viaje, con su boyero a pie
  for (const [x, z, g] of [[-50, 60, .5], [-41, 66, 1.1]]) { const c = V.carreta(); c.caja.position.set(x, piso(x, z), z); c.caja.rotation.y = g; esc.add(c.caja); } for (const [x, z, g] of [[-46, 55.5, 2], [-44.2, 57.5, .7], [-36, 61, 4.4]]) bicho('buey', 'Graze', x, z, g);
  { const c = V.carreta('Idle'); c.caja.position.set(34, piso(34, 60), 60); c.caja.rotation.y = 2.2; esc.add(c.caja); }
  { const c = V.carreta('Walk'), h = V.persona('hombre', 'Walk_Loop'); h.vel = .74; c.caja.position.set(-20, 0, 52); esc.add(c.caja); RUEDAN.push({ c, h, v: .72, i: 1, pts: [[-55, 51], [28, 53], [52, 47], [44, 71], [-20, 76], [-58, 70]] }); }
  trastos(); papeles().then(pinta).catch(e => console.error('papeles', e));
  // los que caminan: van y vienen por rutas de puntos. Se crean todos y el control "Gente" decide cuantos se ven
  const R1 = [[[-50, 26], [0, 30], [0, -30], [-50, -40]], [[70, -30], [74, -80], [30, -70]], [[0, 60], [0, -100], [-20, -140]], [[-66, -20], [-66, -130]], [[40, 14], [60, 40], [10, 52]], [[8.7, 95], [0, 60], [0, 20]], [[70, 20], [66, 62], [20, 62]], [[-10, -146], [60, -146], [60, -100]], [[-68, 28], [-40, 62], [-10, 55]], [[30, -30], [-40, -25], [-50, -100], [20, -120]]], al = (a, b) => a + Math.random() * (b - a);
  for (let n = 0; V.S.length < 400; n++) {
    const r = R1[n % R1.length], dx = al(-3.2, 3.2), dz = al(-3.2, 3.2), pts = r.map(p => [p[0] + dx + al(-.8, .8), p[1] + dz + al(-.8, .8)]); if (Math.random() < .5) pts.reverse();
    const s = V.persona(az2(T), Math.random() < .7 ? 'Walk_Formal_Loop' : 'Walk_Loop'), i = Math.floor(al(0, pts.length)), a = pts[i], b = pts[(i + 1) % pts.length], k = Math.random(); s.caja.position.set(a[0] + (b[0] - a[0]) * k, 0, a[1] + (b[1] - a[1]) * k); s.caja.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); ANDAN.push({ s, v: 1.02 * s.vel, pts, i: (i + 1) % pts.length });
  }
}
const des = new THREE.Vector2(); function vive(dt) {
  if (!V) return;
  for (const a of ANDAN) { if (a.s.d > 1e8 && a.s.puesto) continue; a.s.puesto = true; const o = a.s.caja, [x, z] = a.pts[a.i]; des.set(x - o.position.x, z - o.position.z); if (des.length() < .6) { a.i = (a.i + 1) % a.pts.length; continue; } const meta = Math.atan2(des.x, des.y), g = Math.atan2(Math.sin(meta - o.rotation.y), Math.cos(meta - o.rotation.y)); o.rotation.y += clamp(g, -dt * 2, dt * 2); const p = a.v * dt * (Math.abs(g) > 1 ? .3 : 1); o.position.x += Math.sin(o.rotation.y) * p; o.position.z += Math.cos(o.rotation.y) * p; o.position.y = piso(o.position.x, o.position.z); }
  for (const a of RUEDAN) { // la carreta dobla despacio, las ruedas giran lo que avanza y el boyero va al lado de la yunta
    const o = a.c.caja, [x, z] = a.pts[a.i]; des.set(x - o.position.x, z - o.position.z); if (des.length() < 3) a.i = (a.i + 1) % a.pts.length; const meta = Math.atan2(des.x, des.y), g = Math.atan2(Math.sin(meta - o.rotation.y), Math.cos(meta - o.rotation.y)), p = a.v * dt; o.rotation.y += clamp(g, -dt * .16, dt * .16); const sn = Math.sin(o.rotation.y), cs = Math.cos(o.rotation.y); o.position.x += sn * p; o.position.z += cs * p; o.position.y = piso(o.position.x, o.position.z); for (const w of a.c.ruedas) w.rotation.x += p / 1.15;
    const h = a.h.caja; h.position.set(o.position.x + cs * 1.75 + sn * 5.4, 0, o.position.z - sn * 1.75 + cs * 5.4); h.position.y = piso(h.position.x, h.position.z); h.rotation.y = o.rotation.y; }
  tP += dt; for (const { M, L, o } of PICAN) { if (M.boundingSphere.center.distanceTo(cam.position) > 90) continue; const e = new THREE.Euler(); L.forEach((l, i) => { const k = Math.sin(tP * (.5 + (i % 5) * .09) + i * 2.4), c = k > .25 ? Math.max(0, Math.sin(tP * 7 + i)) * .55 : 0; v0.set(l[0], l[1], l[2]); qt.setFromEuler(e.set(c, l[3] + Math.sin(tP * .21 + i * 3) * .7, 0, 'YXZ')); v1.setScalar(l[4]); M.setMatrixAt(i, mt4.compose(v0, qt, v1).multiply(o.matrixWorld)); }); M.instanceMatrix.needsUpdate = true; }
  V.actualiza(dt, cam.position, E.gente);
}

// ---------- controles ----------
let tg; function guarda() { E.p = E.orbita ? null : pos.toArray(); E.orb = E.orbita ? [cam.position.toArray(), orb.target.toArray()] : null; try { localStorage.setItem('plaza1806', JSON.stringify(E)); } catch {} } function guardaLuego() { clearTimeout(tg); tg = setTimeout(guarda, 400); }
function textos() { const h = Math.floor(E.hora + .001), m = Math.round((E.hora - h) * 60); $('v-hora').textContent = `${m === 60 ? h + 1 : h}:${String(m % 60).padStart(2, '0')}`; $('v-bruma').textContent = E.bruma + '%'; $('v-barro').textContent = E.barro + '%'; $('v-luna').textContent = E.luna + '%'; $('v-gente').textContent = E.gente; for (const k of ['hora', 'bruma', 'barro', 'luna', 'gente']) $(k).value = E[k]; $('fiesta').checked = E.fiesta; $('calidad').value = E.calidad; $('foto').checked = E.foto; $('verMapa').checked = E.mapa; $('mapa').classList.toggle('on', E.mapa); $('plano').checked = E.plano; $('cierto').checked = E.cierto; $('fuentes').classList.toggle('on', E.cierto); }
for (const k of ['hora', 'bruma', 'barro', 'luna', 'gente']) $(k).addEventListener('input', e => { E[k] = +e.target.value; textos(); luz(); pinta(); guardaLuego(); });
$('plano').addEventListener('change', e => { E.plano = e.target.checked; verPlano(); pinta(); guarda(); });
$('cierto').addEventListener('change', e => { E.cierto = e.target.checked; U.cierto.value = E.cierto ? 1 : 0; textos(); pinta(); guarda(); });
$('fiesta').addEventListener('change', e => { E.fiesta = e.target.checked; if (E.fiesta && nocheK < .5) { E.hora = 20.5; } textos(); luz(); pinta(); guarda(); });
$('calidad').addEventListener('change', e => { E.calidad = e.target.value; medirCalidad(); guarda(); });
$('foto').addEventListener('change', e => { E.foto = e.target.checked; grabado(ultG); guarda(); });
$('verMapa').addEventListener('change', e => { E.mapa = e.target.checked; ultM = ''; textos(); pinta(); guarda(); });
$('dios').onclick = () => { dios(!E.dios); cv.focus({ preventScroll: true }); };
$('panel').addEventListener('toggle', () => { diag(); E.panel = $('panel').open; guardaLuego(); });
for (const v of VISTAS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v.id; b.textContent = v.n; b.onclick = () => { ir(v.id, true); pinta(); ayuda(!v.orb); }; $('vistas').append(b); }
for (const [, n, t, d, v] of FUENTES) { const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('b'); b.type = 'button'; i.style.background = TONO[t]; s.textContent = n + '. '; b.append(i, s, d); b.onclick = () => { ir(v, true); pinta(); }; $('fuentes').append(b); }
$('grab').onclick = () => $('grab').classList.toggle('big');
let yaAyudo = false; function ayuda(si) { if (!si || yaAyudo) return; yaAyudo = true; const a = $('ayuda'); if (tactil) a.textContent = 'Arrastrá para mirar. Caminás con el círculo de la izquierda.'; a.style.opacity = 1; setTimeout(() => a.style.opacity = 0, 4200); }
addEventListener('keydown', e => {
  if (!lista || e.target.matches?.('input[type=range],select') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!e.repeat) { if (e.code === 'KeyG') return dios(!E.dios); if (e.code === 'KeyF') { $('foto').click(); return; } if (e.code === 'KeyM') { $('verMapa').click(); return; } }
  if (/^(Key[WASDQEC]|Arrow|Space|Shift)/.test(e.code)) { tecla[e.code] = 1; if (E.orbita) return; if (!e.code.startsWith('Shift')) e.preventDefault(); $('ayuda').style.opacity = 0; }
});
addEventListener('keyup', e => { tecla[e.code] = 0; }); addEventListener('blur', () => { for (const k in tecla) tecla[k] = 0; });
let arr = null; const cv = R.domElement;
cv.addEventListener('pointerdown', e => { cv.focus({ preventScroll: true }); $('grab').classList.remove('big'); if (E.orbita) return; if (e.pointerType === 'mouse') { if (document.pointerLockElement === cv) return; try { const q = cv.requestPointerLock(); q?.catch?.(() => { }); } catch { } } arr = [e.pointerId, e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch { } });
// un clic captura el mouse y Esc lo suelta; si el navegador no deja, se mira arrastrando
document.addEventListener('mousemove', e => { if (document.pointerLockElement !== cv || E.orbita) return; const k = .0022 * cam.fov / 60; E.yaw -= clamp(e.movementX, -200, 200) * k; E.pit = clamp(E.pit - clamp(e.movementY, -200, 200) * k, -1.5, 1.5); pone(); pinta(); guardaLuego(); });
document.addEventListener('pointerlockchange', () => { arr = null; if (document.pointerLockElement !== cv) for (const k in tecla) tecla[k] = 0; });
cv.addEventListener('pointermove', e => { if (!arr || document.pointerLockElement === cv || E.orbita || e.pointerId !== arr[0]) return; const k = .0032 * cam.fov / 60; E.yaw -= (e.clientX - arr[1]) * k; E.pit = clamp(E.pit - (e.clientY - arr[2]) * k, -1.35, 1.35); arr[1] = e.clientX; arr[2] = e.clientY; pone(); pinta(); guardaLuego(); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => arr = null);
{ const s = $('stick'), i = s.firstElementChild; let id = null; const m = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - 58) / 48, y = (e.clientY - r.top - 58) / 48; const l = Math.max(1, Math.hypot(x, y)); palo = [x / l, y / l]; i.style.transform = `translate(${palo[0] * 38}px,${palo[1] * 38}px)`; };
  s.addEventListener('pointerdown', e => { id = e.pointerId; s.setPointerCapture(id); m(e); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) m(e); }); for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => { id = null; palo = [0, 0]; i.style.transform = ''; }); }

// ---------- carga ----------
async function traer(url, total) {
  const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); if (!r.body) return r.arrayBuffer();
  const lec = r.body.getReader(), pz = []; let n = 0;
  for (;;) { const { done, value } = await lec.read(); if (done) break; pz.push(value); n += value.length; $('barra').firstElementChild.style.width = Math.min(100, n / total * 100) + '%'; $('ct').textContent = `Bajando la plaza: ${(n / 1e6).toFixed(1)} MB`; }
  const b = new Uint8Array(n); let k = 0; for (const p of pz) { b.set(p, k); k += p.length; } return b.buffer;
}
// en GitHub Pages se baja plaza.glb; en claude.ai los .glb no se entregan a visitantes y va dentro de un .json
async function modelo() {
  if (!/claudeusercontent|claude\.ai/.test(location.hostname)) return traer('plaza.glb', 8.32e6);
  const bin = atob(JSON.parse(new TextDecoder().decode(await traer('plaza.json', 11.1e6))).b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8.buffer;
}
let empezo = false;
async function empezar(d) {
  if (empezo) return; empezo = true;
  if (d && typeof d === 'object') Object.assign(E, d); $('panel').open = !!E.panel; textos();
  try {
    const glb = await modelo(); $('ct').textContent = 'Armando la plaza'; await new Promise(r => setTimeout(r, 30));
    const { scene } = await new GLTFLoader().parseAsync(glb, ''); const far = await (await fetch('faroles.json')).json(); alCargar(() => pinta(), Math.min(8, R.capabilities.getMaxAnisotropy())); const cache = {}, tono = Object.fromEntries(FUENTES.map(f => [f[0], TONO[f[2]]]));
    scene.updateMatrixWorld(true); const PZ = {}, INS = await (await fetch('piezas.json')).json(), ARB = await (await fetch('arboles.json')).json(), sacar = []; scene.traverse(o => { if (!o.isMesh) return; const [ed, mt] = (o.name.includes('__') ? o.name : o.parent.name).split('__'); if (ed.startsWith('pz_')) { const k = ed.slice(3); (PZ[k] ??= []).push([plana(o), cache['pz' + mt] ??= materia(o.material.name, o.material.color, TONO[2])]); sacar.push(o); return; } const n = (o.material.name || mt), k = ed + n; o.material = cache[k] ??= materia(n, o.material.color, tono[ed] || '#888'); o.castShadow = true; o.receiveShadow = true; cortar(o); });
    for (const o of sacar) o.removeFromParent(); esc.add(scene); mapaAlturas(scene); ponerMapa(scene); terreno(); rio(); flamea(); ponerFaroles(luces(far), 6); ponerPiezas(PZ, INS); ponerVerde(ARB); ponerEspejo(); armar();
    const p = E.p, o = E.orb, y = E.yaw, i = E.pit, v = E.vista, di = E.dios; ir(v); if (p && !E.orbita) { pos.fromArray(p); gy = piso(pos.x, pos.z); E.dios = di; textosModo(); E.yaw = y; E.pit = i; pone(); } if (o && E.orbita) { cam.position.fromArray(o[0]); orb.target.fromArray(o[1]); orb.update(); }
    luz(); verPlano(); addEventListener('resize', medir); repartir(true); medirCalidad(); lista = true; $('carga').remove(); pinta(); ayuda(!E.orbita && !p); await new Promise(r => setTimeout(r, 250)); afinar(); poblar().then(pinta).catch(e => { console.error(e); falla('No se pudo cargar la gente: ' + e.message); });
  } catch (e) { console.error(e); falla('No se pudo cargar la plaza: ' + (e?.message || e)); }
}
requestAnimationFrame(cuadro);
window.__plaza = { gente: () => V?.S.length || 0, V: () => V, pegados: PEGADOS, listo: () => fino, avisos, info: () => { R.info.autoReset = false; R.info.reset(); comp.render(); const r = { ...R.info.render }; R.info.autoReset = true; return r; }, E, ir, pinta, luz, cam, pos, choca, piso, R, textos, verPlano };
const hot = window.claude?.hot; hot?.snapshot?.(() => { guarda(); return JSON.parse(JSON.stringify(E)); });
if (hot?.ready) { hot.ready(empezar); setTimeout(() => empezar(hot.data), 2500); } else empezar(hot?.data);
window.__visor = 1;
