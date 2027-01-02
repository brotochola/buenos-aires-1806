// Hilo de dibujo: three.js sobre un OffscreenCanvas. Lo carga pinta.js cuando el hilo principal le entrega el lienzo.
// El modelo viene de Blender (plaza.py -> plaza.glb). Ejes: x = norte, z = este (rio), y = arriba, en metros.
import { parte, termina, bajados } from './carga.js'; // primero: cuenta lo que se baja
import { SITIO } from '../rutas.js';
import * as THREE from '../lib/three.js';
import { GLTFLoader, mergeGeometries } from '../lib/three.js';
import { ponerImagen } from './imagen.js';
import { ponerAire } from './aire.js';
import { ponerHuellas, MOLDE } from './huellas.js';
import { paradas } from '../../mundo/oeste/paradas.js';
import { joinSync, clock } from '../lib/sab-polyfill/index.js';
import { cargarVida, alguien, HOMBRES, MUJERES } from '../../mundo/vida/vida.js';
import { ponerPulperia } from '../../mundo/pulperia/pulperia.js';
import { ponerCiudad } from '../../mundo/ciudad/ciudad.js'; import { ponerTiendas } from '../../mundo/tiendas/tiendas.js'; import { ponerEncargados } from '../../mundo/tiendas/encargados.js'; import { enUnaCalle } from '../calles.js';
import { HACE, LENTO, RAPIDO, MONA, DUERME, REZA, BARRE, FUMA, PIDE, contraPared, enElPiso, unaVez } from '../haceres.js'; import { mallaEscoba, agarraEscoba } from '../../mundo/vida/escoba.js';
import { ponerParroquianos } from '../../mundo/pulperia/parroquianos.js'; import { ponerGente } from '../../mundo/cabildo/gente.js';
import { ponerPiezas } from '../../mundo/plaza/piezas.js';
import { materia as materiaFina, leeRuido, claseDe, conDatos, materiaSuelo, materiaGente, animaEnPlaca, tGente, U, RUIDO, tRuido, AREA, CENTRO, AREAV, CENTROV, NV, alCargar, cargaTextura, fotosListas, tex } from './materia.js';
import { FUERTE, BANDERA, FUENTES, TONO, M, DIOS, ORBITA, PIE, OJOS, ALTO, detras, MAXG, MAXC, DE_CALLE, COLUMNAS, D, ETAPAS_DIBUJO, T_DIBUJO, T_PLACA, T_LLEGADA, T_PERFIL, PERFIL, MOMENTOS, RUTAS, clamp, suave } from '../datos.js'; import { usoDeLaPlaza, tranquilo, verdor } from '../../mundo/plaza/piso.js';
import { hacerRio, ponerBarcos, mueveRio, enElAgua, espumaBarcos } from '../../mundo/playa/rio.js';
import { ponerPlaya } from '../../mundo/playa/playa.js';
import { ponerPuerto } from '../../mundo/playa/puerto.js';
import { ponerEspuma } from '../../mundo/playa/espuma.js';
import { ponerTuneles } from '../../mundo/tuneles/tuneles.js'; import { BOCAS, hecha } from '../../mundo/tuneles/trazado.js'; import { ponerTapas } from '../../mundo/tuneles/tapas.js'; import { pideCabildo, ponerCabildo, bajoTecho } from '../../mundo/cabildo/cabildo.js';
import { ponerMercado, parados, alforjas, SENTADAS } from '../../mundo/plaza/mercado.js';
import { ponVendedoras, LUGARES } from '../../mundo/plaza/vendedoras.js'; import { VENDEN } from '../../mundo/plaza/puestos.js'; import { enPantalla } from '../pagina/gritos.js'; // lo que se patea, y como se enojan
import { delCampo } from '../../mundo/oeste/tirados.js'; import { dibujaTirados } from '../../mundo/oeste/tirados_dibujo.js'; import { basuras } from '../../mundo/oeste/campo.js';
import { azar, VECINOS, sale } from '../../mundo/vida/vecinos.js';
import { dFuerte, suelo, sueloMalla, enMalla, piso, GRILLA, RIO, enElRio } from '../terreno.js';
import { ponerOeste } from '../../mundo/oeste/oeste.js';
import { ponerCarteles } from '../../mundo/carteles/carteles.js'; import { HOJA, HAY } from '../../mundo/mapa/hojas.js';
import { ponerPlantas } from '../../mundo/plantas/plantas.js';
import { separaMalla, pasaje } from './arreglos.js';
import { ponerRedondas, conGiro } from './redondas.js';
import { abreLocales, juntaLugares } from '../../mundo/tiendas/locales.js';
import { creaBandera } from './bandera.js';
import { ponerSonidos } from './suena.js';
import { ponerLavanderas } from '../../mundo/playa/lavanderas.js';
import { trabaja, reparte, cede, cedeCuadro, ritmo, obras, preparado, noVa } from './detalle.js';
import { nivelAgua } from '../../mundo/oeste/relieve.js';
import { ponerHabitantes } from '../../mundo/oeste/habitantes.js';
import { ponerBultos } from '../../mundo/animales/bultos.js';
import { ponerSueltos } from '../../mundo/animales/sueltos.js';
import { losQueAsustan } from '../../mundo/animales/asustan.js';
import { ponerGallinas } from '../../mundo/animales/gallinas.js';
import { ponerPalomas, bajaLugares } from '../../mundo/animales/palomas.js';
import { recorre } from '../../mundo/oeste/choques.js';
import { ponerMarca } from './marca.js'; import { creaDichos } from './dichos.js'; import { abre as abreDichos } from '../../mundo/vida/dichos.js';
import { A, AJUSTES, calcula } from '../ajustes.js';
import { porVista, mirar, entra, recorta, congela, soloLoQueSeVe, SOLO_SOMBRA } from './recorte.js';
import { juntar, repasa, atajo, LOTES } from './juntar.js';
import { sombraDeFaroles } from './faroles.js';
import { ponerEstreno } from './estreno.js';
import { ponerNubes, MIRA_NUBES } from './nubes.js';
import { usaMemoria } from '../../mundo/vida/tela_nucleo.js';

const { lienzo: LZ, mapa: MAPA, puerto, memoria, E, tactil, sync } = self.inicio, dice = (t, d) => postMessage({ t, ...d });
usaMemoria(memoria); // donde la fisica mueve la ropa
let { pantalla } = self.inicio; Object.assign(A, calcula(E.calidad, E.toques, tactil)); // los ajustes del dibujo: ajustes.js
// lo que manda la fisica se lee sin copiar ('hold'): se agarra el ultimo buffer y se devuelve en el mismo cuadro
const S = joinSync(sync, { hold: ['reloj'] }), mando = S.cols.mando;

// ---------- cada material tiene dos versiones: simple (sale al instante) y fina (entra cuando la placa termino de prepararla) ----------
const conFina = (s, f) => { s.userData.hacer = f; return s; };
const materia = (n, c, t, x, h) => conFina(new THREE.MeshStandardMaterial({ color: c, roughness: .9, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, ...Object.fromEntries(Object.entries(x || {}).filter(([k]) => !/^(campo|flota|ruina|junta|suelto|eje|alto|gira|canto)$/.test(k))) }), () => materiaFina(n, c, t, x, h));

// ---------- render ----------
const R = new THREE.WebGLRenderer({ canvas: LZ, antialias: false, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
R.toneMapping = THREE.AgXToneMapping; R.toneMappingExposure = 1.28;
const puntos = () => Math.min(pantalla.dpr, A.puntos) * A.resolucion / 100; let DPR = puntos();
const esc = Object.assign(new THREE.Scene(), { matrixAutoUpdate: false }), cam = new THREE.PerspectiveCamera(60, 1, .15, 6000);
const orb = { target: new THREE.Vector3() }; // centro de la vista desde el aire
const sol = new THREE.DirectionalLight(0xffffff, 3); sol.castShadow = true; sol.shadow.mapSize.setScalar(A.sombraMapa); sol.shadow.bias = -.00012; sol.shadow.normalBias = .03; esc.add(sol, sol.target);
const cielo = new THREE.HemisphereLight(0xffffff, 0x7a5b40, .5); esc.add(cielo);
esc.fog = new THREE.FogExp2(0xc9bda8, .002);

// ---------- cielo ----------
const uC = { dir: { value: new THREE.Vector3(0, 1, 0) }, lun: { value: new THREE.Vector3(.45, .62, -.64).normalize() }, ceni: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, luz: { value: new THREE.Color() }, br: { value: 0 }, t: { value: 0 }, noche: { value: 0 }, luna: { value: .03 }, tRuido, tVia: { value: null }, tNa: { value: null }, tNb: { value: null }, uNa: { value: new THREE.Vector2() }, uNb: { value: new THREE.Vector2() }, kNub: { value: 0 }, aEq: { value: new THREE.Matrix3() } };
const domo = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uC,
  vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 d;uniform vec3 dir,lun,ceni,hor,luz;uniform float br,t,noche,luna;uniform sampler2D tVia;uniform mat3 aEq;${RUIDO}${MIRA_NUBES}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,ceni,pow(y,.5));float s=max(dot(n,dir),0.);vec2 az=normalize(dir.xz+1e-4);float lado=.5+.5*dot(normalize(n.xz+1e-4),az);
  float bajo=1.-smoothstep(.0,.35,abs(dir.y));c+=luz*(pow(s,6.)*.18+pow(s,60.)*.35);c+=luz*bajo*pow(lado,3.)*exp(-y*7.)*.55*(1.-noche);
  vec4 nb=nubes(n);float k=nb.a,aire=exp(-cruza(n.y,1500.)/60000.);k*=aire;nb*=aire;c=c*(1.-k)+(luz+vec3(.55,.62,.8)*.03*luna*noche)*nb.r*1.05+(ceni*.45+hor*.55)*nb.g;
  if(noche>0.){vec3 e=aEq*n;vec3 vl=textureLod(tVia,vec2(atan(e.y,e.x)/6.2831853,.5+asin(clamp(e.z,-1.,1.))/3.14159265),0.).rgb;c+=vl*(.25+vl)*.17*noche*(1.-k)*smoothstep(.0,.35,n.y)*(1.-br*.8)*(1.-.8*luna);
  float dl=dot(n,lun);vec3 lx=normalize(cross(vec3(0.,1.,0.),lun)),ly=cross(lun,lx);vec2 q=vec2(dot(n,lx),dot(n,ly))/.0135;float dd=length(q);float x0=(1.-2.*luna)*sqrt(max(1.-q.y*q.y,0.));float lit=smoothstep(-.05,.05,q.x-x0);
  c+=vec3(.95,.93,.86)*smoothstep(1.03,.97,dd)*step(0.,dl)*(lit*(.7+.3*vn(q*3.))*.55+.004)*noche;c+=vec3(.55,.65,.85)*pow(max(dl,0.),180.)*.05*luna*noche;}
  c+=luz*(1.-k)*(1.-k)*(smoothstep(.99993,.99997,s)*90.+pow(s,2600.)*4.5+pow(s,320.)*.55);
  c=mix(c,hor,br*(1.-smoothstep(0.,.35,n.y)));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }));
domo.frustumCulled = false; esc.add(domo);
// Estrellas de verdad (catalogo hasta magnitud 6), girando segun la hora sobre Buenos Aires
cargaTextura(SITIO + 'mundo/cielo/vialactea.jpg').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; uC.tVia.value = t; }).catch(e => console.warn(e));
let estrellas; fetch(SITIO + 'mundo/cielo/estrellas.json').then(r => r.json()).then(L => {
  const n = L.length / 4, P = new Float32Array(n * 3), C = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = L[i * 4] * Math.PI / 180, d = L[i * 4 + 1] * Math.PI / 180, m = L[i * 4 + 2], b = clamp(L[i * 4 + 3], -.3, 1.8); P.set([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)], i * 3); C.set([Math.min(1, .72 + b * .32), .86 - Math.abs(b - .4) * .10, clamp(1.08 - b * .42, .4, 1), m], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('col', new THREE.BufferAttribute(C, 4));
  estrellas = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { ...uC, px: { value: 1 } },
    vertexShader: `attribute vec4 col;varying vec3 vc;uniform mat3 aEq;uniform float t,noche,br,luna,px;${MIRA_NUBES}
    void main(){vec3 n=position*aEq;float k=nubes(n).a;
    float f=pow(2.512,-col.w),l=pow(f,.74)*(.86+.14*sin(t*7.+position.x*900.)*(1.-n.y*.6));float s=clamp(1.5+pow(f,.33)*3.6,1.7,7.5);gl_PointSize=s*px;
    vc=col.rgb*l*4.2/(s*s)*4.*noche*(1.-k)*(1.-br*.9)*(1.-.55*luna)*smoothstep(.0,.22,n.y);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(n*3800.),1.);if(n.y<.01||noche<.02)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `varying vec3 vc;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(vc*exp(-d*3.2),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  estrellas.frustumCulled = false; estrellas.renderOrder = -1; esc.add(estrellas); pide.luz = true;
});
const NUB = ponerNubes(R, uC, tRuido, A.nubes);
const pmrem = new THREE.PMREMGenerator(R), escCielo = new THREE.Scene(); let env = null;

// ---------- terreno: plaza a nivel, foso, barranca y playa ----------
let suelito, scene_; // el piso y las casas de la ciudad: a mas de 5 km los tapa la bruma y no se dibujan
function terreno() {
  const eje = (a, b, p, far) => { const v = []; for (let k = far; k > 8; k /= 1.45) v.push(a - k); for (let x = a; x <= b; x += p) v.push(x); for (let k = 8; k < far; k *= 1.45) v.push(b + k); return v.sort((m, n) => m - n); };
  const X = eje(GRILLA.x0, GRILLA.x1, GRILLA.p, 8), Z = eje(GRILLA.z0, GRILLA.z1, GRILLA.p, 8), nx = X.length, nz = Z.length, pos = new Float32Array(nx * nz * 3), ix = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let k = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { pos[k++] = X[i]; pos[k++] = suelo(X[i], Z[j]); pos[k++] = Z[j]; }
  // donde el piso es plano, de a bloques de 8 x 8: un abanico desde el centro (32 triangulos en vez de 128). El borde conserva sus puntos, asi no quedan rendijas
  k = 0; const pone = (...v) => { for (const q of v) ix[k++] = q; }, B = 8; for (let J = 0; J < nz - 1; J += B) for (let I = 0; I < nx - 1; I += B) {
    const u = Math.min(I + B, nx - 1), w = Math.min(J + B, nz - 1); let llano = u - I === B && w - J === B; for (let j = J; j <= w && llano; j++) for (let i = I; i <= u; i++) if (Math.abs(pos[(j * nx + i) * 3 + 1]) > 1e-5) { llano = false; break; }
    if (llano) { const c = (J + B / 2) * nx + I + B / 2, b = []; for (let i = 0; i < B; i++) b.push(J * nx + I + i); for (let j = 0; j < B; j++) b.push((J + j) * nx + u); for (let i = 0; i < B; i++) b.push(w * nx + u - i); for (let j = 0; j < B; j++) b.push((w - j) * nx + I); b.forEach((q, i) => pone(c, b[(i + 1) % b.length], q)); }
    else for (let j = J; j < w; j++) for (let i = I; i < u; i++) { const a = j * nx + i; pone(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(ix.slice(0, k), 1)); g.computeVertexNormals();
  // en Liviana el piso no tiene dibujo: al menos la loma del Fuerte, el foso y la playa llevan el color del pasto. Va en un tercio, para que entre en un byte
  const uso = usoDeLaPlaza(CIUDAD.fondos), C = new Uint8Array(nx * nz * 4), TIERRA = [174, 104, 59], PASTO = [108, 124, 34]; for (let q = 0; q < nx * nz; q++) { const y = pos[q * 3 + 1], p = y < -.1 ? pintado(pos[q * 3], pos[q * 3 + 2], y) : 0; for (let i = 0; i < 3; i++) C[q * 4 + i] = TIERRA[i] + (PASTO[i] - TIERRA[i]) * p; } g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  const m = conFina(new THREE.MeshStandardMaterial({ color: new THREE.Color(.3, .3, .3), vertexColors: true, roughness: 1 }), () => materiaSuelo(null, uso));
  const t = new THREE.Mesh(g, m); t.name = 'piso de la plaza'; t.receiveShadow = true; suelito = t; esc.add(t);
}
// ---------- el reloj y la bandera ----------
// el reloj del Cabildo, en hora: estaba clavado a las tres
let agujas = null; function ponerReloj() {
  const m = materia('hierro', new THREE.Color(.03, .03, .03), '#888'), aguja = (l, a) => { const s = new THREE.Shape([[-a * .7, -l * .22], [a * .7, -l * .22], [a * .45, 0], [a, l * .62], [0, l], [-a, l * .62], [-a * .45, 0]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }); g.deleteAttribute('uv'); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  agujas = [aguja(.52, .062), aguja(.80, .042)]; agujas.forEach((o, i) => { o.position.set(-31, 16.3, -152.64 + i * .03); esc.add(o); }); enHora();
}
function enHora() { if (!agujas) return; agujas[0].rotation.z = -E.hora / 12 * 2 * Math.PI; agujas[1].rotation.z = -(E.hora % 1) * 2 * Math.PI; for (const o of agujas) o.updateMatrix(), o.updateMatrixWorld(true); }
let bandera; function flamea() { bandera = creaBandera({ x: BANDERA[0], y: 15.8, z: BANDERA[1], U }); esc.add(bandera); }
// ---------- plano de 1867 sobre el piso ----------
let plano; function verPlano() {
  if (E.plano && !plano) {
    const S = 130.8 / 336, x0 = (74 - 765) * S, x1 = (1428 - 765) * S, z0 = (72 - 326) * S, z1 = (1220 - 326) * S, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
    const mt = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: true, fog: false, depthWrite: false }); cargaTextura(SITIO + 'mundo/plaza/plano-1867.jpg').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mt.map = t; mt.opacity = .86; mt.needsUpdate = true; }).catch(e => falla('No se pudo bajar el plano: ' + e.message));
    plano = new THREE.Mesh(g, mt); plano.position.set((x0 + x1) / 2, .25, (z0 + z1) / 2); plano.renderOrder = 2; esc.add(plano);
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
  // con el sol en el horizonte solo se enciende su lado (lo suma el domo); el resto del cielo queda malva y celeste. Con todo el horizonte anaranjado, las sombras salian rojas
  const cen = mezcla('#4f7ab4', '#2763b0', alto).lerp(new THREE.Color('#b9b6ac'), br * .75), ho = mezcla('#a8aab2', '#a9c0d6', alto).lerp(new THREE.Color('#cfc7b8'), br * .7);
  const osc = .0042 + lu * .012; uC.ceni.value.copy(cen).multiplyScalar(cr * cr).add(new THREE.Color(.28, .42, .85).multiplyScalar(osc * .8)); uC.hor.value.copy(ho).multiplyScalar(cr * cr).add(new THREE.Color(.5, .55, .75).multiplyScalar(osc * 1.3));
  uC.luz.value.copy(cs).multiplyScalar(suave(-.2, .05, sn)); uC.br.value = .35 + br * .65; uC.noche.value = no; uC.luna.value = lu;
  { // hora sideral del 12 de agosto: lleva las direcciones del mundo (x norte, y arriba, z este) a ascension recta y declinacion
    const T = (9.45 + E.hora - 12) * 15 * Math.PI / 180, cl = Math.cos(lat), sl = Math.sin(lat), cT = Math.cos(T), sT = Math.sin(T); uC.aEq.value.set(-sl * cT, cl * cT, -sT, -sl * sT, cl * sT, cT, cl, sl, 0); }
  if (estrellas) { estrellas.visible = no > .02; estrellas.material.uniforms.px.value = DPR; }
  const dia = sn > -.02; if (dia) { sol.color.copy(cs); sol.intensity = THREE.MathUtils.lerp(3.6, 7.4, alto) * (1 - br * .55) * suave(-.02, .05, sn); luzDir.copy(d); if (luzDir.y < .03) { luzDir.y = .03; luzDir.normalize(); } }
  else { sol.color.copy(LUNAC); sol.intensity = .16 * Math.pow(lu, 1.3) * (1 - br * .6) * no; luzDir.copy(uC.lun.value); }
  U.sol.value.copy(luzDir); U.solC.value.copy(sol.color).multiplyScalar(dia ? suave(-.02, .05, sn) : 0);
  esc.fog.color.copy(uC.hor.value).multiplyScalar(.92); esc.fog.density = .00045 + br * br * .016;
  cielo.color.copy(uC.ceni.value).lerp(uC.hor.value, .5); cielo.groundColor.set('#7a5b40').multiplyScalar(cr * cr + osc); cielo.intensity = .06 + br * .5 + no * 1.6;
  U.barro.value = E.barro / 100; U.cierto.value = E.cierto ? 1 : 0; U.vela.value = prende * 1.7; U.fiesta.value = E.fiesta ? prende : 0;
  OJO.base = 1.42 + 15 * no * no; esc.background = null;
  NUB.cambia(E.hora, .38 + .05 * suave(.3, .05, sn) * (1 - no) - .07 * no); reflejo(); esc.environmentIntensity = .42 + br * .4 + no * 1.5; U.uEspejo.value = Math.max(1, .95 / esc.environmentIntensity);
  enHora(); if (faroles) { faroles.visible = prende > .02; } if (llamas) llamas.visible = prende > .02; if (candil) candil.visible = E.fiesta && prende > .02; sombra(true);
}
function reflejo() { escCielo.add(domo); domo.position.set(0, 0, 0); const v = pmrem.fromScene(escCielo, 0, .1, 5000); esc.add(domo); env?.dispose(); env = v; esc.environment = v.texture; } // el cielo que se refleja en las cosas
const luzDir = new THREE.Vector3(0, 1, 0);
const uls = new THREE.Vector3(1e9, 0, 0); let ulr = 0;
function sombra(ya) {
  const c = E.orbita ? orb.target : cam.position, r = E.orbita ? clamp(cam.position.distanceTo(orb.target) * .75, 120, 300) : E.dios ? clamp(Math.round(cam.position.y / 20) * 32, 95, 300) : A.sombraLejos;
  if (!ya && uls.distanceTo(c) < r * .22 && r === ulr) return; uls.copy(c); ulr = r; const f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; const m = c.clone().addScaledVector(f, E.orbita ? 0 : r * .55); m.y = 0;
  // el mapa de sombras se corre de a puntos enteros: si no, al caminar los bordes de las sombras tiemblan
  { const p = 2 * r / sol.shadow.mapSize.x, z = luzDir, a = new THREE.Vector3(0, 1, 0).cross(z).normalize(), b = z.clone().cross(a), da = m.dot(a), db = m.dot(b); m.addScaledVector(a, Math.round(da / p) * p - da).addScaledVector(b, Math.round(db / p) * p - db); }
  sol.target.position.copy(m); sol.position.copy(m).addScaledVector(luzDir, 420); const s = sol.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.near = 60; s.far = 800; s.updateProjectionMatrix(); sol.target.updateMatrixWorld(); cambiaQuieto();
}

// ---------- piezas repetidas y vegetacion: detalle completo cerca, version simple lejos ----------
const LODS = [], mt4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), ejeY = new THREE.Vector3(0, 1, 0), v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
function lod(cerca, lejos, M, n, radio, lejisimos, medio) { // cerca, lejos y lejisimos: [geometria, material, haceSombra]. radio: hasta donde va el de cerca; medio: hasta donde el de lejos, si hay otro despues
  const arma = L => (L || []).map(([g, m, s]) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = !!s; o.receiveShadow = true; o.count = 0; o.matrixAutoUpdate = false; esc.add(o); return porVista(o); }); const q = { a: arma(cerca), b: arma(lejos), c: arma(lejisimos), M, n, radio, medio }; LODS.push(q); return q.a;
}
let piedritas = null, CIUDAD = null, TIENDAS = null, PLA = null; const ulL = new THREE.Vector3(1e9, 0, 0);
// desde el campo no se ve la fruta del mercado, pero se dibujaba igual, a dos kilometros: 600 mil triangulos por cuadro. Lo menudo del centro se aparta
// (cambiando de capa, porque `visible` lo maneja cada cual). Quedan las paredes, los techos y las torres, que son la silueta de la ciudad
const DEL_CAMPO = new THREE.Group(), LEJISIMO = 900, SILUETA = /__(cal|teja|ladrillo)/, bola = new THREE.Sphere();
function aparta(o, si) { if (si === (o.userData.capa !== undefined)) return; if (si) { o.userData.capa = o.layers.mask; o.layers.set(31); } else { o.layers.mask = o.userData.capa; delete o.userData.capa; } }
function alcance(lejos, c) {
  if (!lejos && !alcance.hay) return; alcance.hay = lejos; const alto = c.y > 60, no = new Set([OE?.G, DEL_CAMPO, V?.grupo, CIUDAD?.grupo, PLA?.G, suelito, domo]);
  const sobra = (nombre, padre) => lejos && !alto && bola.radius < 260 && bola.center.z > -700 && !SILUETA.test(nombre) && !SILUETA.test(padre) && bola.center.distanceTo(c) - bola.radius > LEJISIMO;
  const ve = o => { if (no.has(o)) return; if (o.lote) { const { cadenas, E } = o.lote; cadenas.forEach((C, i) => { if (C.includes(CIUDAD?.grupo)) return; bola.center.fromArray(E, i * 4); bola.radius = E[i * 4 + 3]; aparta(C[0], sobra(C[0].name, C[1]?.name || '')); }); return; } if (o.isMesh || o.isPoints) {
      o.updateWorldMatrix(true, false); if (o.isSkinnedMesh) { bola.center.setFromMatrixPosition(o.matrixWorld); bola.radius = 2; } else { const g = o.isInstancedMesh ? o : o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); bola.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); }
      aparta(o, sobra(o.name, o.parent.name)); }
    for (const h of o.children) ve(h); };
  for (const o of esc.children) ve(o);
}
const deNuevo = (l, c) => reparte(l.M, l.n, c, l.c.length ? [{ L: l.a, hasta: l.radio }, { L: l.b, hasta: l.medio }, { L: l.c, hasta: 0 }] : l.b.length ? [{ L: l.a, hasta: l.radio }, { L: l.b, hasta: l.hasta || 0 }] : [{ L: l.a, hasta: l.radio }], 5);
function repartir(ya) {
  piedritas?.();
  if (!ya && ulL.distanceTo(cam.position) < 5) return; ulL.copy(cam.position); const c = cam.position, lejos = Math.hypot(c.x, c.z) > 1100; if (lejos !== repartir.lejos) { repartir.lejos = lejos; for (const l of LODS) for (const o of [...l.a, ...l.b, ...l.c]) o.visible = !lejos; } alcance(lejos, c); PLA?.reparte(c, lejos); if (lejos) return; CIUDAD?.reparte(c); TIENDAS?.reparte(c.x, c.z, cualMomento() === 3);
  for (const l of LODS) deNuevo(l, c); for (const q of CERCANOS) junto(q); cambiaQuieto();
}
const matrices = (L, f) => { const M = new Float32Array(L.length * 16); L.forEach((l, i) => { f(l, i); mt4.compose(v0, qt, v1).toArray(M, i * 16); }); return M; };
const plana = o => { const g = o.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), w = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, i * 3); } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setIndex(g.index); return r; };
// hojas y pastos: tarjetas dibujadas en canvas
function lienzo(w, h, f) { const c = new OffscreenCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const FRUTALES = []; // las matrices de naranjos, limoneros, y los de hoja caduca
const CARDOS = [], PITAS = [], OMBUES = []; // x y z tamaño: lo que crece en la barranca, el foso y la Alameda
const TRONCOS = []; // x y z radio alto: para que la fisica no deje atravesar los arboles
let sem = 7; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
// cuanto pasto crece en la ciudad, y si es corto (0) o paja (1). Lo dibuja mundo/oeste/pasto.js, igual que el del campo.
// Crece donde el piso esta pintado de verde: son las mismas cuentas que materiaSuelo (materia.js), y si se cambia una hay que cambiar la otra. Las matas sueltas y las de la barranca se anotan aparte, con mancha(), cada medio metro
function pintado(x, z, y) {
  const llano = suave(-.7, -.1, y), playa = suave(6.7, 7.8, -y), fino = leeRuido(x * 1.7, -z * 1.7, 1), ruido = (k, c) => leeRuido(x * k + c, -z * k + c); let hay = (1 - llano) * (1 - suave(6.6, 7.6, -y)) * 1.25;
  if (llano > 0 && Math.max(Math.abs(x) - 66.6, Math.abs(z) - 16.8) > 2.3) { const v = verdor(x, z), q = tranquilo(x, z) * (.7 + .3 * v); if (q > .05) hay += q * suave(.50, .72, ruido(.06, 31) + (cercaMuro(x, z) ? .1 : 0) + v * .34); }
  hay = Math.min(1, hay) * suave(.28, .60, fino + .175) * (1 - playa); if (playa > 0) hay += playa * suave(.485, .565, ruido(.10, 31)) * suave(-8.13, -7.95, y); // el manchon de la playa
  if (hay > 0 && z > 186 && z < 245 && y > -6.5) { const d = dFuerte(x, z); if (d < 0) hay *= suave(.05, .5, y + 9.5 + d * 2.65); } // la loma del Fuerte termina donde sale la pared, que desde la playa sube 2,65 m por metro: mas arriba las hojas asomarian entre los ladrillos
  return hay;
}
const VERDE = (() => {
  const X0 = -202, Z0 = -168, W = 848, H = 822, D = new Uint8Array(W * H * 2);
  return { mancha(x, z, r, cuanto, tipo) { const a = (x - X0) * 2 - .5, b = (z - Z0) * 2 - .5, m = r * 2; for (let j = Math.max(0, Math.ceil(b - m)); j <= Math.min(H - 1, b + m); j++) for (let i = Math.max(0, Math.ceil(a - m)); i <= Math.min(W - 1, a + m); i++) { const v = 255 * cuanto * (1 - suave(m * .35, m, Math.hypot(i - a, j - b))), k = (j * W + i) * 2; if (v > D[k]) { D[k] = v; D[k + 1] = 255 * tipo; } } },
    en(x, z, y, o) { if (bajoTecho(x, z)) { o[0] = o[1] = 0; return; } const i = Math.floor((x - X0) * 2), j = Math.floor((z - Z0) * 2), k = (j * W + i) * 2, en = i >= 0 && j >= 0 && i < W && j < H, mata = en ? D[k] / 255 : 0, p = pintado(x, z, y); o[0] = Math.max(mata, (p - .08) / .92); if (o[0] > .5 && y < -.3 && y > -7.4) o[0] *= Math.min(1.4, Math.hypot(1, 2 * (sueloMalla(x + .5, z) - y), 2 * (sueloMalla(x, z + .5) - y))); o[1] = p > mata ? (y < -.15 && y > -6.7 ? .12 + .5 * leeRuido(x * .3, -z * .3) : -.3 + .5 * verdor(x, z)) : en ? D[k + 1] / 255 : 0; o[2] = .75; } };
})();
function ponerVerde(ARB) {
  const plantar = (L, r = .035) => matrices(L, l => { TRONCOS.push([l[0], suelo(l[0], l[1]), l[1], r * l[2] * (l[4] || 1), 2.2]); v0.set(l[0], suelo(l[0], l[1]), l[1]); qt.setFromAxisAngle(ejeY, az() * 6.28); v1.set(l[2] * (l[4] || 1), l[2], l[2] * (l[4] || 1)); }), T0 = ARB.filter(a => a[3] === 0).map(a => [a[0], a[1], Math.min(a[2], 4.6), 0]), T1 = ARB.filter(a => a[3] === 1).map(a => [a[0], a[1], Math.min(a[2], 4.8), 1]);
  // los dibuja mundo/plantas/plantas.js. Aca solo se dice donde va cada uno. SIEMBRA: desde donde arranca la cuenta del azar en cada grupo; asi ningun arbol, ombu ni tuna se muda si cambia la manera de dibujarlos
  const SIEMBRA = [2094950045, 1665191064, 76132767, 295025101]; for (let k = 0; k < 3; k++) { sem = SIEMBRA[k]; FRUTALES[k] = plantar(k < 2 ? T0.filter((_, i) => (i % 3 === 2 ? 1 : 0) === k) : T1); } sem = SIEMBRA[3];
  // ombues ralos de la Alameda, al norte del Fuerte, todavia chicos, y uno viejo al sur. Los dibuja mundo/plantas/plantas.js, con el mismo modelo que en el campo
  { const L = [[-150, 205, 12.5]]; for (let x = 112; x < 226; x += 8.5) if (az() < .72 && !choca(x, 180)) L.push([x + az() * 2 - 1, 180 + az() * 2.4 - 1.2, 3.8 + az() ** 2 * 5]); for (const [x, z, alto] of L) { OMBUES.push([x, suelo(x, z), z, alto]); TRONCOS.push([x, suelo(x, z), z, .15 * alto, 2.2]); } }
  // cercos de tuna: pencas aplastadas que nacen una de otra
  { const penca = (P, o, d, e, n) => { const g = new THREE.SphereGeometry(1, 9, 7), q = new THREE.Quaternion().setFromUnitVectors(ejeY, d).multiply(new THREE.Quaternion().setFromAxisAngle(ejeY, az() * 6.28)); g.deleteAttribute('uv'); g.scale(e * .62, e, e * .13); g.translate(0, e * .92, 0); g.applyQuaternion(q); g.translate(o.x, o.y, o.z); P.push(g); if (n) for (let i = 0, k = 1 + Math.floor(az() * 2.4); i < k; i++) { const f = new THREE.Vector3((az() - .5) * 1.7, .75 + az() * .5, (az() - .5) * 1.7).normalize().lerp(d, .35).normalize(); penca(P, o.clone().addScaledVector(d, e * (1.45 + az() * .3)), f, e * (.74 + az() * .2), n - 1); } };
    const mata = () => { const P = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + az(); penca(P, new THREE.Vector3(Math.cos(a) * .3 * az(), -.03, Math.sin(a) * .3 * az()), new THREE.Vector3((az() - .5) * .8, 1, (az() - .5) * .8).normalize(), .15 + az() * .05, 4); } return mergeGeometries(P); }, mt = [materia('tuna', new THREE.Color(.115, .150, .070), '#b8452a'), materia('tuna', new THREE.Color(.150, .165, .085), '#b8452a')];
    for (const k of [0, 1]) { const L = [], g = mata(); for (let i = 0; i < 3000 && L.length < 70; i++) { const x = -200 + az() * 430, z = 168 + az() * 62, y = suelo(x, z), n = Math.sin(x * .06 + k * 2) + Math.sin(z * .11); if (choca(x, z) || dFuerte(x, z) < 10 || y < -6.6 || y > -.08 || n < .5) continue; L.push([x, z, 1 + az() * .9, 0, 1.15]); } lod([[g, mt[k], 1]], null, plantar(L, .3), L.length, 130); } }
  // el pasto de la barranca, del foso y del pie de los muros
  const K = []; for (let i = 0; i < 90000 && K.length < 15000; i++) { const x = -200 + az() * 420, z = -165 + az() * 405, y = suelo(x, z), d = (x > -140 && x < 130 && z > 70 && z < 262) ? dFuerte(x, z) : 99; const pend = y < -.15 && y > -7.2; if (d < .4 || !pend && x > -76 && x < 70 && z > 14 && z < 92 && (x < -52 && z > 72 || !cercaMuro(x, z))) continue; /* donde se arma el mercado todos los dias no crece nada */  if (bajoTecho(x, z)) continue; if (pend ? az() < .9 : (az() < .006 || (cercaMuro(x, z) && az() < .4))) K.push([x, y, z, pend ? .7 + az() * .7 : .22 + az() * .4]); }
  CARDOS.push(...K.filter((l, i) => i % 9 === 2 && l[3] >= .63)); let s = 71; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 6000 && PITAS.length < 46; i++) { const x = -200 + r() * 430, z = 168 + r() * 66, y = suelo(x, z); if (choca(x, z) || dFuerte(x, z) < 9 || y < -6.6 || y > -.05 && r() < .9) continue; PITAS.push([x, y, z, .65 + r() * .6]); } // los dibuja mundo/plantas/plantas.js
  for (const [x, , z, e] of K) { const cuesta = e >= .63, r = .3 + e * .45; VERDE.mancha(x, z, r, cuesta ? .95 : .55, cuesta ? .24 + .62 * leeRuido(x * .3, z * .3) : .2); }
  // En la ciudad no hay piedras: Vidal escribio que no se encuentra una en cien leguas. Son cascotes de ladrillo, pocos y sobre todo al pie de las paredes, y terrones que acompañan a la camara (ver piedritas). Las piedras quedan en la playa
  const pi = new THREE.IcosahedronGeometry(1, 1), pp = pi.attributes.position; for (let i = 0; i < pp.count; i++) { const f = .78 + .4 * ((Math.sin(pp.getX(i) * 7 + pp.getY(i) * 5) + 1) / 2); pp.setXYZ(i, pp.getX(i) * f, pp.getY(i) * f * .6, pp.getZ(i) * f); } pi.deleteAttribute('uv'); pi.setIndex([...Array(pp.count).keys()]); pi.computeVertexNormals();
  const S = [], C = []; for (let i = 0; i < 9000; i++) { const x = -190 + az() * 400, z = -150 + az() * 420; if (choca(x, z) || bajoTecho(x, z) || dFuerte(x, z) < 1 && z > 90) continue; if (z < 226 && az() > (cercaMuro(x, z) ? .7 : .05)) continue; (z < 226 ? C : S).push([x, suelo(x, z), z, z > 226 ? .03 + az() ** 4 * .16 : .018 + az() ** 5 * .10]); }
  // las piedritas tienen 20 triangulos y no hacen sombra; las que pasan de 10 cm, 80
  const chica = new THREE.IcosahedronGeometry(1, 0); { const q = chica.attributes.position; for (let i = 0; i < q.count; i++) { const f = .82 + .36 * ((Math.sin(q.getX(i) * 7 + q.getY(i) * 5) + 1) / 2); q.setXYZ(i, q.getX(i) * f, q.getY(i) * f * .62, q.getZ(i) * f); } chica.deleteAttribute('uv'); chica.setIndex([...Array(q.count).keys()]); chica.computeVertexNormals(); }
  const mS = materia('losa', new THREE.Color(.30, .27, .23), '#b8452a'), ubica = S => matrices(S, l => { v0.set(l[0], l[1], l[2]); qt.setFromEuler(new THREE.Euler(az() * .5, az() * 6, az() * .5)); v1.set(l[3] * (.7 + az() * .7), l[3], l[3]); }), S1 = S.filter(l => l[3] < .1), S2 = S.filter(l => l[3] >= .1); lod([[chica, mS, 0]], null, ubica(S1), S1.length, 34); lod([[pi, mS, 1]], null, ubica(S2), S2.length, 60); lod([[chica, materia('losa', new THREE.Color(.30, .125, .072), '#b8452a'), 0]], null, ubica(C), C.length, 34);
  const NP = 8000, LP = 26, U3 = new Float64Array(NP * 3).fill(1e9), B = new Float32Array(NP * 5); /* U3: donde quedo cada una y a que altura */ for (let i = 0; i < NP; i++) { const g = az(); B.set([az() * LP, az() * LP, .006 + g ** 6 * .055 + az() * .007, az() * 6.28, az()], i * 5); }
  const canto = new THREE.OctahedronGeometry(1, 0); canto.deleteAttribute('uv'); canto.scale(1, .62, .85); canto.setIndex([...Array(24).keys()]); // miden uno o dos centimetros: con ocho caras alcanza
  const im = new THREE.InstancedMesh(canto, materia('losa', new THREE.Color(.200, .142, .092), '#b8452a'), NP); im.frustumCulled = false; im.receiveShadow = true; esc.add(im); porVista(im); const ulP = new THREE.Vector2(1e9, 0), eu = new THREE.Euler();
  piedritas = ya => { const c = cam.position; if (E.orbita || !A.piedritas || c.y - piso(c.x, c.z) > 12) { im.visible = false; return; } im.visible = true; if (!ya && Math.hypot(c.x - ulP.x, c.z - ulP.y) < 1.5) return; im.count = Math.min(NP, A.piedritas); ulP.set(c.x, c.z);
    for (let i = 0; i < im.count; i++) { const p = i * 5, x = c.x - LP / 2 + ((B[p] - c.x) % LP + LP) % LP, z = c.z - LP / 2 + ((B[p + 1] - c.z) % LP + LP) % LP, d = Math.hypot(x - c.x, z - c.z), k = clamp((LP / 2 - d) / 3, 0, 1), e = B[p + 2] * k, u = i * 3; if (Math.abs(U3[u] - x) + Math.abs(U3[u + 1] - z) > .01) { U3[u] = x; U3[u + 1] = z; U3[u + 2] = piso(x, z); } const y = U3[u + 2]; /* al caminar solo cambian de lugar unas pocas */ v0.set(x, y - e * .12, z); qt.setFromEuler(eu.set(B[p + 4] * .6, B[p + 3], 0)); v1.set(e * (.8 + B[p + 4] * .7), e, e); if (k <= 0 || (Math.abs(x) < 66 && Math.abs(z) < 17)) v1.setScalar(0); im.setMatrixAt(i, mt4.compose(v0, qt, v1)); } im.instanceMatrix.needsUpdate = true; };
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
const HALOS = []; let faroles, llamas, candil; const FIJADOS = [];
const caja = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
function halo(pts, tam, br, cerca) { // cerca: el resplandor crece al acercarse
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(p => p.slice(0, 3)), 3)); g.setAttribute('f', new THREE.Float32BufferAttribute(pts.map((p, i) => (i * .6180339) % 1 * .98 + .01), 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tRuido, t: U.t, vela: U.vela, k: { value: 1 }, niebla: { value: 0 } },
    vertexShader: `attribute float f;uniform float k,t;varying float v,L;${RUIDO}void main(){vec4 p=modelViewMatrix*vec4(position,1.);L=length(p.xyz);float a=t*6.+f*371.;v=.80+.26*vn(vec2(a,f*57.))+.10*sin(a*2.3+3.*vn(vec2(a*.6,f)));p.xyz*=1.-.25/max(L,.5);gl_Position=projectionMatrix*p;gl_PointSize=clamp(k*${tam.toFixed(2)}/L,2.,420.);}`,
    fragmentShader: `uniform float vela,niebla;varying float v,L;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;vec2 q=p*vec2(1.35,1.)+vec2(0.,.0);float ll=exp(-dot(q,q)*220.)*2.6;float hl=pow(1.-r,3.2)*(.055+niebla*.16);gl_FragColor=vec4((vec3(1.,.70,.30)*ll+vec3(1.,.42,.10)*hl)*v*vela*${br.toFixed(2)}*exp(-L*niebla*.02),1.);}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; esc.add(o); if (cerca) HALOS.push(o.material.uniforms); return o;
}
// Pocos y pobres: velas de sebo sin reflector que pagaba cada vecino. Se suman las carretas con su farol y los fogones, que van al final y sin farol
const FOGONES = [[-45.5, 63], [31, 64.5], [12, 58]];
function luces(L) {
  const q = L.filter((l, i) => Math.abs(l[2]) < 17.5 && Math.abs(l[0]) < 67 ? i % 2 : (i * .6180339) % 1 < .58); for (const [x, z, g] of [[-50, 60, .5], [-41, 66, 1.1], [34, 60, 2.2]]) q.push([x + Math.cos(g) * 1.45 - Math.sin(g) * 1.6, 1.95, z - Math.sin(g) * 1.45 - Math.cos(g) * 1.6, Math.cos(g), -Math.sin(g)]);
  for (const [x, z] of FOGONES) q.push([x + .12, .42, z + .05, 0, 1], [x - .1, .34, z - .08, 0, 1]); q.push([-74.38, 2.935, -19.38, 0, 1]); return q; // el ultimo: el farol de la pulperia
}
function ponerFaroles(L, sinFarol = 0) {
  FIJADOS.push(...L.slice(0, L.length - sinFarol), ...FOGONES.map(([x, z]) => [x, .5, z]), L.at(-1)); // con que hacer sombra: un fogon son dos llamas, y cuenta una sola vez, como en hornear_luz.py
  const vid = new THREE.MeshBasicMaterial({ color: '#ffb057', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }), hie = materia('hierro', new THREE.Color(.03, .03, .03), '#888');
  const f = []; for (const [x, z] of [[-.13, -.13], [.13, -.13], [-.13, .13], [.13, .13]]) f.push(caja(.018, .36, .018, x, .02, z)); f.push(caja(.30, .025, .30, 0, -.17, 0), caja(.32, .025, .32, 0, .20, 0), caja(.2, .08, .2, 0, .25, 0), caja(.05, .14, .05, 0, .35, 0), caja(.035, .12, .035, 0, -.10, 0));
  const brazo = mergeGeometries([caja(.035, .035, .62, 0, .43, -.26), caja(.03, .34, .03, 0, .27, -.54), caja(.03, .03, .48, 0, .30, -.32).rotateX(-.0)]), arm = mergeGeometries(f), vg = mergeGeometries([caja(.25, .34, .004, 0, .02, .128), caja(.25, .34, .004, 0, .02, -.128), caja(.004, .34, .25, .128, .02, 0), caja(.004, .34, .25, -.128, .02, 0)]);
  const n = L.length - sinFarol, a = new THREE.InstancedMesh(arm, hie, n), b = new THREE.InstancedMesh(brazo, hie, n), c = new THREE.InstancedMesh(vg, vid, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), uno = new THREE.Vector3(1, 1, 1);
  L.slice(0, n).forEach((l, i) => { q.setFromAxisAngle(up, Math.atan2(l[3], l[4])); M.compose(new THREE.Vector3(l[0], l[1], l[2]), q, uno); for (const o of [a, b, c]) o.setMatrixAt(i, M); }); b.castShadow = true; for (const o of [a, b, c]) o.frustumCulled = false;
  faroles = new THREE.Group(); faroles.add(a, c); esc.add(faroles, b); llamas = halo(L, 2.6, 1.0, true);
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
  candil = halo(c6, 1.5, .85, true);
}
// ---------- mancha oscura al pie de lo que se mueve o esta apoyado: hace de sombrita sin costar casi nada ----------
let manchas; const MANCHAS = 900; function ponerManchas() {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, vertexShader: 'varying vec2 u;varying float f;void main(){u=position.xz;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);f=1.-smoothstep(45.,75.,length(p.xyz));gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying float f;void main(){float r=length(u);float a=max(0.,1.-r);gl_FragColor=vec4(0.,0.,0.,a*a*(1.6-.6*a)*.78*f);}' });
  manchas = new THREE.InstancedMesh(g, m, MANCHAS); manchas.instanceMatrix.setUsage(THREE.DynamicDrawUsage); manchas.frustumCulled = false; manchas.count = 0; manchas.renderOrder = 1; esc.add(manchas);
}
function ponManchas() {
  if (!manchas) return; const c = cam.position, a = manchas.instanceMatrix.array; let n = 0; const pon = (x, y, z, g, w, l) => { if (n >= MANCHAS || (x - c.x) ** 2 + (z - c.z) ** 2 > 5600) return; const s = Math.sin(g), k = Math.cos(g), p = n++ * 16; a[p] = k * w; a[p + 1] = 0; a[p + 2] = -s * w; a[p + 3] = 0; a[p + 4] = 0; a[p + 5] = 1; a[p + 6] = 0; a[p + 7] = 0; a[p + 8] = s * l; a[p + 9] = 0; a[p + 10] = k * l; a[p + 11] = 0; a[p + 12] = x; a[p + 13] = y + .015; a[p + 14] = z; a[p + 15] = 1; };
  if (V) { V.S.forEach((s, i) => { if (i < E.gente || s.boyero || s.calle) pon(s.caja.position.x, s.caja.position.y, s.caja.position.z, 0, .52, .52); }); for (const j of JINETES) { const o = j.b.caja; pon(o.position.x, o.position.y, o.position.z, o.rotation.y, .55, 1.25); } for (const [x, y, z, g, hx, , hz, ox, , oz] of FIJOS) pon(x + ox * Math.cos(g) + oz * Math.sin(g), y, z - ox * Math.sin(g) + oz * Math.cos(g), g, hx * 1.5, hz * 1.3);
    SUELTAS.forEach((c, i) => { const k = i * 7, B = ACT.cosas, y = piso(B[k], B[k + 2]), h = c.fis.h, r = Math.max(h[0], h[2], B[k + 1] - y > h[1] * .4 ? h[1] : 0); if (B[k + 1] - y < 1) pon(B[k], y, B[k + 2], 0, r * 1.5, r * 1.5); }); }
  manchas.count = n; manchas.instanceMatrix.needsUpdate = true;
}
// ---------- mapa chico: el mismo dibujo del mapa grande, en hojas que se hornean (mundo/mapa/hojas.mjs). Se bajan solo las de alrededor. El norte va arriba ----------
const NH = 24, hI = new Int16Array(NH).fill(999), hJ = new Int16Array(NH), hUso = new Uint32Array(NH), hojas = new Array(NH).fill(null), PM = MAPA.getContext('2d'), ulM = new Float64Array(6).fill(1e9), miraM = new THREE.Vector3(), FLECHA = new Path2D('M0-17L12 13 0 6-12 13Z'); let usoM = 0;
function hojaM(i, j) { // la hoja, o null si todavia no llego. Quedan las ultimas NH que se miraron
  let n = 0; for (let q = 0; q < NH; q++) { if (hI[q] === i && hJ[q] === j) { hUso[q] = ++usoM; return hojas[q]; } if (hUso[q] < hUso[n]) n = q; } if (i < HAY.i0 || i > HAY.i1 || j < HAY.j0 || j > HAY.j1) return null;
  hojas[n]?.close(); hojas[n] = null; hI[n] = i; hJ[n] = j; hUso[n] = ++usoM; fetch(`${SITIO}recursos/mapa/${i}_${j}.webp`).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }).then(b => createImageBitmap(b)).then(im => { if (hI[n] !== i || hJ[n] !== j) return im.close(); hojas[n] = im; ulM[0] = 1e9; }).catch(e => console.error('mapa', i, j, e)); return null;
}
function hojasDe(x, z, m, pone) { for (let i = Math.floor((x - m / 2) / HOJA), I = Math.floor((x + m / 2) / HOJA); i <= I; i++) for (let j = Math.floor((z - m / 2) / HOJA), J = Math.floor((z + m / 2) / HOJA); j <= J; j++) { const h = hojaM(i, j); if (h && pone) { const W = MAPA.width, e = W / m; PM.drawImage(h, W / 2 + (j * HOJA - z) * e, W / 2 - ((i + 1) * HOJA - x) * e, HOJA * e + .5, HOJA * e + .5); } } }
function mapita() {
  if (!E.mapa) return; const p = E.orbita ? orb.target : cam.position, d = E.destino, dx = d ? d.x : 1e8, dz = d ? d.z : 1e8, m = E.orbita || E.dios ? 520 : Math.abs(p.x) < 900 && p.z > -1300 ? 240 : 340; /* metros de lado: en la ciudad, en el campo y volando */ cam.getWorldDirection(miraM); const a = Math.atan2(miraM.z, miraM.x);
  if (Math.abs(ulM[0] - p.x) < .1 && Math.abs(ulM[1] - p.z) < .1 && Math.abs(ulM[2] - a) < .008 && ulM[3] === dx && ulM[4] === dz && ulM[5] === m) return; ulM[0] = p.x; ulM[1] = p.z; ulM[2] = a; ulM[3] = dx; ulM[4] = dz; ulM[5] = m;
  const W = MAPA.width, r = W / 2, e = W / m; PM.setTransform(1, 0, 0, 1, 0, 0); PM.fillStyle = '#e5dabd'; PM.fillRect(0, 0, W, W); hojasDe(p.x, p.z, m, true); PM.fillStyle = '#b4404a'; PM.strokeStyle = '#1d140d'; PM.lineJoin = 'round';
  if (d) { const u = (dz - p.z) * e, v = (p.x - dx) * e, l = Math.max(1, Math.hypot(u, v) / (r - 18)); PM.lineWidth = 4; PM.beginPath(); PM.arc(r + u / l, r + v / l, 10, 0, 7); PM.stroke(); PM.fill(); } // el destino; si no entra, en el borde
  PM.translate(r, r); PM.rotate(a); PM.scale(1.2, 1.2); PM.lineWidth = 2.5; PM.stroke(FLECHA); PM.fill(FLECHA);
}

// ---------- choques: corte de las paredes a 1 m, en una grilla de 25 cm ----------
const G = { x: -340, z: -290, n: 2720, m: 2360, d: new Uint8Array(2720 * 2360) };
function cortar(o) {
  const at = o.geometry.attributes.position, p = new Float32Array(at.count * 3), ix = o.geometry.index.array, w = new THREE.Vector3(); for (let i = 0; i < at.count; i++) { w.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld); p[i * 3] = w.x; p[i * 3 + 1] = w.y; p[i * 3 + 2] = w.z; }
  for (const h of [.75, 1.45]) for (let i = 0; i < ix.length; i += 3) {
    const q = []; for (let k = 0; k < 3; k++) { const a = ix[i + k] * 3, b = ix[i + (k + 1) % 3] * 3, ya = p[a + 1] - h, yb = p[b + 1] - h; if (ya * yb < 0) { const t = ya / (ya - yb); q.push(p[a] + (p[b] - p[a]) * t, p[a + 2] + (p[b + 2] - p[a + 2]) * t); } }
    if (q.length === 4) { const n = Math.ceil(Math.hypot(q[2] - q[0], q[3] - q[1]) / .2) + 1; for (let s = 0; s <= n; s++) { const x = ((q[0] + (q[2] - q[0]) * s / n - G.x) * 4) | 0, z = ((q[1] + (q[3] - q[1]) * s / n - G.z) * 4) | 0; if (x >= 0 && z >= 0 && x < G.n && z < G.m) G.d[z * G.n + x] |= h > 1 ? 2 : 1; } }
  }
}
// Hasta donde llega la luz de un farol de mano antes de dar con una pared, en 64 rumbos (pared(), en materia.js). Se tiran 128 rayos por la grilla, y a cada rumbo le toca el mas largo de los que lo rodean: asi
// una pared que se mira de costado no se hace sombra a si misma. Los faroles de la calle no lo necesitan: su luz viene calculada de Blender, con paredes y todo
const LUZ_HASTA = 9.6, RAYOS = Array.from({ length: 128 }, (_, i) => [Math.cos(i / 64 * Math.PI), Math.sin(i / 64 * Math.PI)]), CORTES = new Map(), crudo = new Float32Array(128);
function hastaPared(id, x, z) {
  let q = CORTES.get(id); if (!q) { if (CORTES.size > 40) CORTES.clear(); CORTES.set(id, q = { x: 1e9, z: 0, T: new Uint8Array(64) }); } if (Math.abs(x - q.x) + Math.abs(z - q.z) < .04) return q.T; q.x = x; q.z = z;
  const a = (x - G.x) * 4, b = (z - G.z) * 4, fin = LUZ_HASTA * 4; if (a < fin || b < fin || a > G.n - fin || b > G.m - fin) return q.T.fill(255);
  for (let k = 0; k < 128; k++) { const [c, s] = RAYOS[k]; let i = 1.5; while (i < fin && !(G.d[((b + s * i) | 0) * G.n + ((a + c * i) | 0)] & 2)) i += .8; crudo[k] = Math.min(i, fin); }
  for (let k = 0; k < 64; k++) { let m = 0; for (let i = -2; i <= 2; i++) m = Math.max(m, crudo[(k * 2 + i) & 127]); q.T[k] = m / fin * 255; } return q.T;
}
const choca = (x, z) => { if (x > -82.7 && x < -74.9 && z > -28.7 && z < -19.9) return true; /* adentro de la pulpería */ const a = ((x - G.x) * 4) | 0, b = ((z - G.z) * 4) | 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (G.d[(b + j) * G.n + a + i]) return true; return false; };

// ---------- lo que llega de la fisica: se guardan los dos ultimos pasos y se dibuja en el medio, asi 60 pasos se ven suaves a 40, 60 o 144 cuadros ----------
const RETRASO = 22, col = n => new Float32Array(n), pasoDe = () => ({ ojo: col(4), yo: col(4), proeza: col(4), muneco: col(80), gente: col(MAXG * 4), carro: col(4), cosas: col(MAXC * 7), fruta: col(COLUMNAS.fruta.len), tirados: col(COLUMNAS.tirados.len) }), ANT = pasoDe(), ACT = pasoDe(), CUENTA = { fruta: 1, tirados: 1 }; // las de CUENTA llevan adelante un numero que cambia solo cuando algo se movio: si es el mismo, no se copian
const HACEN = new Int16Array(MAXG * 4), ch_ = (ch, k) => { const [a, b] = ch.ranges[k]; return new Int16Array(ch.held.buffer, ch.held.byteOffset + ch.offsets[k], b - a); }; // que hace cada uno (src/haceres.js): no se mezcla, vale lo ultimo que llego
let tAnt = 0, tAct = 0, saltoAct = -1, mez = 1, todas = false; // mez: cuanto del ultimo paso y cuanto del anterior; todas: tras un corte hay que volver a ubicar todos los objetos
function recibe() {
  S.pull(); const ch = S.chunks('reloj')[0]; if (ch.heldNew) {
    const lee = k => { const [a, b] = ch.ranges[k]; return new Float32Array(ch.held.buffer, ch.held.byteOffset + ch.offsets[k], b - a); }, r = lee('reloj'), t = r[0] * 1000 + r[1], corte = r[2] !== saltoAct || t - tAct > 400;
    HACEN.set(ch_(ch, 'hace'));
    for (const k in ACT) { const n = lee(k); if (CUENTA[k] && n[0] === ACT[k][0]) { if (ANT[k][0] !== n[0]) ANT[k].set(ACT[k]); continue; } if (!corte) ANT[k].set(ACT[k]); ACT[k].set(n); if (corte) ANT[k].set(ACT[k]); } if (corte) todas = true; tAnt = corte ? t - 1 : tAct; tAct = t; saltoAct = r[2];
  } S.release(); mez = clamp((clock() - RETRASO - tAnt) / Math.max(1, tAct - tAnt), 0, 1.25);
}
const entre = (k, i) => ANT[k][i] + (ACT[k][i] - ANT[k][i]) * mez, giro = (k, i) => { const a = ANT[k][i], d = ACT[k][i] - a; return a + Math.atan2(Math.sin(d), Math.cos(d)) * mez; };

// ---------- camara: la mirada llega derecho del hilo principal; los pies, de la fisica ----------
const YO = { p: new THREE.Vector3(), pie: 0, t: 0, va: false, d: [0, 0, 0] }; // el que juega: ojos, pies, y cuanto se esta en tercera persona (0 a 1)
const lis = { zoom: 3.2, yaw: 0, pit: 0, d: 0, c: new THREE.Vector3(), salto: -1 };
function camara(dt) {
  const m = mando, corte = m[M.TELE] !== lis.salto, mo = m[M.MODO], antes = E.orbita; E.orbita = mo === ORBITA; E.dios = mo === DIOS; { const f = m[M.FOV] + (CH.fov - m[M.FOV]) * suave(0, 1, CH.k); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } }
  const k = corte || !E.orbita ? 1 : 1 - Math.exp(-dt * 16); lis.yaw += (m[M.YAW] - lis.yaw) * k; lis.pit += (m[M.PIT] - lis.pit) * k; cam.rotation.set(lis.pit, lis.yaw, 0, 'YXZ');
  if (E.orbita) { lis.d += (m[M.DIST] - lis.d) * k; lis.c.lerp(v0.set(m[M.TX], m[M.TY], m[M.TZ]), k); orb.target.copy(lis.c); const h = Math.cos(lis.pit); cam.position.set(lis.c.x + Math.sin(lis.yaw) * h * lis.d, lis.c.y - Math.sin(lis.pit) * lis.d, lis.c.z + Math.cos(lis.yaw) * h * lis.d); }
  else if (saltoAct !== m[M.TELE]) cam.position.set(m[M.PX], m[M.PY], m[M.PZ]); // la fisica todavia no se entero del salto de vista
  else cam.position.set(entre('ojo', 0), entre('ojo', 1), entre('ojo', 2));
  // tercera persona: la camara cuelga detras del hombro. Al conversar vuelve a los ojos, y el cuerpo propio no se dibuja
  const enOjos = saltoAct !== m[M.TELE]; YO.p.copy(cam.position); YO.pie = enOjos ? cam.position.y - OJOS : entre('ojo', 3); YO.va = mo === PIE; const quiere = YO.va && m[M.TERCERA] ? 1 : 0; YO.t = corte ? quiere : clamp(YO.t + (quiere - YO.t) * (1 - Math.exp(-dt * 9)), 0, 1); if (Math.abs(quiere - YO.t) < .004) YO.t = quiere;
  if (YO.t && YO.va) { const z_ = lis.zoom = corte ? m[M.ZOOM] : lis.zoom + (m[M.ZOOM] - lis.zoom) * (1 - Math.exp(-dt * 10)); detras(YO.d, lis.yaw, lis.pit, z_); const k = YO.t * (1 - suave(0, .8, CH.k)) * clamp(entre('yo', 3), .05, 1); cam.position.x += YO.d[0] * k; cam.position.y += (ALTO - OJOS) * YO.t * (1 - CH.k) + YO.d[1] * k; cam.position.z += YO.d[2] * k; cam.position.y = Math.max(cam.position.y, suelo(cam.position.x, cam.position.z) + .22, OE ? nivelAgua(cam.position.x, cam.position.z) + .25 : -99); }
  { const n = bajoTierra() ? .05 : Math.max(.15, Math.round((cam.position.y - 60) / 25) * .25); if (cam.near !== n) { cam.near = n; cam.updateProjectionMatrix(); } } // desde lo alto, lo que esta a 4 cm de otra cosa (la azotea y el techo de abajo) no se distinguia, y los techos salian con triangulos de dos colores
  if (corte || E.orbita || E.dios) CH.k = 0; else encuadra(dt);
  llego = corte; lis.salto = m[M.TELE]; if (corte || antes !== E.orbita) sombra(true);
}

// ---------- conversar: quien esta adelante, y la camara que se le acerca ----------
// El hilo principal lleva el dialogo. Aca solo se avisa a quien se tiene enfrente, se encuadra al que habla y se lo hace gesticular
let mercado = null, VEN = null, TIR = null, LAV = null; /* lo que se vende en el suelo, las que lo venden y lo que esta tirado por el campo */ const HABLAN = [], CH = { con: null, k: 0, baja: 0, fov: 36, c: new THREE.Vector3(), y: 0, i: 0 }; let enfrente = null, tCerca = 0;
function turno() { if (!V) return; const k = cualMomento(); for (const s of V.S) s.fuera = !sale(s.id, s.rol, k, s.farol); const esta = id => sale(id, 'piso', k); for (const h of HABLAN) if (h.rol === 'piso') h.fuera = !esta(h.id); LAV?.turno(esta); HAB?.candombe?.turno(k > 1); /* desde media tarde hasta altas horas de la noche (Wilde) */ if (mercado) { mercado.turno(esta); VEN.presentes(esta); repartir(true); }
  for (const v of VECINOS) { const s = V.S.find(q => q.id === v.id), r = v.rutina[k]; if (s && r) { s.reposo = r.pts ? 'Walk_Loop' : 'Idle_Loop'; V.clip(s, s.reposo); } } }
function charlar({ id, dice: habla, fin }) {
  if (fin) { if (CH.con?.w) CH.con.w.habla = false; if (CH.con?.b) CH.con.b.habla = null; if (CH.con) { lis.yaw = CH.y; lis.pit = CH.i; dice('mirada', { yaw: CH.y, pit: CH.i }); } const s = CH.con?.s; if (s) { s.habla = null; if (!contraPared(s.hace)) V.clip(s, s.farol && prende > .02 ? 'Walk_Farol' : s.vuelve); } const v = CH.con?.v?.s; if (v) { v.habla = null; V.clip(v, 'Vende_Espera'); } CH.con = null; return; }
  const h = HABLAN.find(q => q.id === id) || HAB?.hablan.find(q => q.id === id) || MESA?.hablan.find(q => q.id === id) || ENC?.hablan.find(q => q.id === id && !q.fuera); if (!h) return; if (CH.con !== h) { CH.con = h; if (h.s) { h.s.vuelve = h.s.farol ? h.s.dia : h.s.para || h.s.clip; h.s.para = null; } }
  if (h.v) { h.v.s.habla = habla ? 'dice' : 'oye'; V.clip(h.v.s, habla ? 'Vende_Ofrece' : 'Vende_Espera'); } // la que vende sigue sentada, y muestra lo suyo
  if (h.w) h.w.habla = true; if (h.b) h.b.habla = habla ? 'dice' : 'oye'; // el de la pulperia sigue en lo suyo, pero levanta la cabeza
  if (h.s) { h.s.habla = habla ? 'dice' : 'oye'; if (!contraPared(h.s.hace)) V.clip(h.s, h.s.farol && prende > .02 ? 'Idle_Farol' : habla ? 'Idle_Talking_Loop' : 'Idle_Loop'); }
}
function encuadra(dt) {
  if (CH.con) { const h = CH.con, p = h.p, f = h.s ? h.s.caja.scale.y : 1; CH.c.set(p.x, p.y + h.alto * f, p.z); CH.fov = h.rol === 'jinete' || h.rol === 'piso' ? 40 : 37; }
  CH.k = clamp(CH.k + (CH.con ? dt / .9 : -dt / .7), 0, 1); if (!CH.k) return; const k = suave(0, 1, CH.k), c = cam.position; if (CH.con?.rol === 'piso') CH.baja = .5; else if (CH.con) CH.baja = 0; c.y -= CH.baja * k; // frente a las que estan sentadas uno se agacha
  const jo = CH.con?.rol === 'jinete' ? CH.con.o : null; if (jo) { const g = jo.rotation.y, cx = Math.cos(g), cz = -Math.sin(g), l = (c.x - CH.c.x) * cx + (c.z - CH.c.z) * cz; CH.cx = cx; CH.cz = cz; CH.corre = (l < 0 ? -1 : 1) * Math.max(0, 1.7 - Math.abs(l)); } else if (CH.con) CH.corre = 0; if (CH.corre) { c.x += CH.cx * CH.corre * k; c.z += CH.cz * CH.corre * k; } // de frente, la cabeza del caballo tapa al jinete: uno se corre a un costado
   const d = Math.hypot(CH.c.x - c.x, CH.c.z - c.z);
  if (CH.con) { const y = Math.atan2(-(CH.c.x - c.x), -(CH.c.z - c.z)), i = Math.atan2(CH.c.y - .17 - c.y, d); CH.y = y; CH.i = i; } // la cara queda arriba del centro: abajo va el texto
  const a = Math.atan2(Math.sin(CH.y - lis.yaw), Math.cos(CH.y - lis.yaw)); cam.rotation.set(lis.pit + (CH.i - lis.pit) * k, lis.yaw + a * k, 0, 'YXZ');
}
// lo que conversan los vecinos entre ellos, encima de las cabezas (dichos.js). d: { dia, k, dichos }. Lo que uno alcanza a oir se lo avisa a la pagina, que lleva la memoria
let DICHOS = null, tDichos = 0; const DIA = { dia: 0, k: 1 }, OYENTES = [HABLAN, null, null];
function alDia(d) { DIA.dia = d.dia; DIA.k = d.k; if (d.dichos) DICHOS ??= creaDichos({ R, cam, B: abreDichos(d.dichos), avisa: (h, como) => dice('oido', { h, como }), habla: (q, o, seg) => { if (q.s && o.s) puerto.postMessage({ t: 'turno', n: q.n, con: o.n, seg }); } /* los gestos van con cada renglon: src/calles.js */ }); if (DICHOS) { DICHOS.calla(); DICHOS.momento(DIA.dia * 4 + DIA.k); } }
const seLoVe = h => h.s ? !(h.s.fuera || h.s.hace === DUERME || h.s.hace === REZA || h.n >= E.gente && h.rol !== 'vecino' && !h.s.calle) : !(h.fuera || h.v?.e || /* la que esta enojada no conversa */ h.rol === 'pulperia' && !PUL?.G[2].visible || h.w && !h.w.o.visible);
function conversan(ah) { if (!DICHOS || ah - tDichos < 200) return; tDichos = ah; if (E.orbita || E.dios || CH.con) return DICHOS.calla(); OYENTES[1] = HAB ? HAB.hablan : null; OYENTES[2] = MESA ? MESA.hablan : null; DICHOS.mira(OYENTES, seLoVe, YO.p.x, YO.p.z); }
function mira(ah) { // diez veces por segundo: el mas centrado de los que estan a menos de tres metros
  if (ah - tCerca < 100 || !HABLAN.length) return; tCerca = ah; let m = null, mv = 1e9; const abajo = bajoTierra(); if (!abajo && !E.orbita && !E.dios && !CH.con) { cam.getWorldDirection(v0); const l = Math.hypot(v0.x, v0.z) || 1, ex = v0.x / l, ez = v0.z / l;
    for (const h of [...HABLAN, ...HAB?.hablan || [], ...MESA?.hablan || [], ...ENC?.hablan || []]) { if (!seLoVe(h) || h.tapa && Math.hypot(h.p.x - YO.p.x, h.p.z - YO.p.z) < 3.2 && h.tapa(YO.p)) continue; const dx = h.p.x - YO.p.x, dz = h.p.z - YO.p.z, d = Math.hypot(dx, dz), t = (h.rol === 'jinete' ? 4 : 3.1) - YO.t * .4; if (d > t || d < .1) continue; const c = Math.max((dx * ex + dz * ez) / d, YO.t > .5 ? (dx * Math.sin(ACT.yo[0]) + dz * Math.cos(ACT.yo[0])) / d - .05 : -1); if (c < (YO.t > .5 ? .55 : .86)) continue; const v = d - c * (YO.t > .5 ? 2.5 : 6) - (h.antes || 0); if (v < mv) { mv = v; m = h; } } }
  if (!m && YO.va && !CH.con) for (const b of BOCAS) { if (!hecha(b)) continue; const q = abajo ? b.abajo.p : [b.arriba.p[0], b.arriba.p[2]]; if (Math.hypot(q[0] - YO.p.x, q[1] - YO.p.z) < b.cerca) m = { id: (abajo ? 'sale-' : 'entra-') + b.id, boca: b.id, p: { x: q[0], z: q[1] } }; } // la boca de un tunel
  const id = m?.id ?? null; if (id !== enfrente || m && Math.hypot(m.p.x - mira.x, m.p.z - mira.z) > .5) { enfrente = id; mira.x = m?.p.x; mira.z = m?.p.z; /* los que andan cambian de lugar */ dice('cerca', { id, boca: m?.boca, n: m?.n, x: m?.p.x, z: m?.p.z, cerca: m?.cerca }); }
}

// ---------- composicion ----------
let IMG = null, EST = null; function armar() { IMG = ponerImagen(R, esc, cam, A.bordes); EST = ponerEstreno(R, esc, cam, IMG.lienzo, { fotos: !tactil /* en el telefono la memoria no sobra: las fotos suben cuando hacen falta */, luego: sombra => { if (sombra) cambiaQuieto(); } }); for (const [k, d] of [['escena', D.ESCENA], ['sombra', D.OCLUSION], ['final', D.FINAL]]) IMG[k] = durante(d, IMG[k]); medir(); }
function medir() { const { w, h } = pantalla; cam.aspect = w / h; cam.updateProjectionMatrix(); R.setPixelRatio(DPR); R.setSize(w, h, false); IMG.mide(LZ.width, LZ.height); }

// ---------- calidad ----------
let entero = false, fino = false, nivel = A.finos, avisos = []; // entero: termino toda la carga. fino: ya estan preparados los materiales finos. nivel: 1 si se usan, 0 los simples
const falla = t => { avisos.push(t); dice('falla', { txt: t }); };
const gl = R.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), PLACA = (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'desconocida').replace(/^ANGLE \((.*)\)$/, '$1');
// Un valor `flat` sale de un solo vertice del triangulo: en WebGL, del ultimo; en DirectX, del primero. Para que coincidan, Chrome en Windows agrega una etapa (geometry shader) que copia todos los
// triangulos de cada material que tenga uno, y aca lo tienen todos (cN y vLod). Con esto se le dice que use el primero, y la etapa desaparece
{ const e = gl.getExtension('WEBGL_provoking_vertex'); e?.provokingVertexWEBGL(e.FIRST_VERTEX_CONVENTION_WEBGL); atajo(gl); }
R.debug.onShaderError = (g, p, a, b) => { const l = (g.getShaderInfoLog(b) || g.getShaderInfoLog(a) || g.getProgramInfoLog(p) || 'sin detalle').trim().slice(0, 300); console.error('shader', l); falla('Un material no compiló en esta placa: ' + l); };
R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); lista = false; dice('perdida'); });
let pasoFino = '', diagUl = '';
function diag() { const t = `Placa: ${PLACA}. Calidad ${{ baja: 'liviana', media: 'media', alta: 'alta', maxima: 'máxima' }[E.calidad] || 'automática'}${Object.keys(E.toques || {}).length ? ', con cambios' : ''}${A.solo && DPR < puntos() ? ', con menos resolución para ganar velocidad' : ''}. ${pasoFino}${avisos.length ? ' ' + avisos[avisos.length - 1] : ''}`; if (t !== diagUl) dice('diag', { txt: diagUl = t }); }
// la luz horneada: tres imagenes por momento del dia. Solo queda en la placa la del momento que se esta viendo
// el ojo se acostumbra: segun la luz horneada del lugar donde esta la camara, la imagen se aclara de a poco (hasta tres veces) o vuelve a la normalidad
// Fuera del centro no hay luz horneada, y ahi manda el fotometro (src/dibujo/imagen.js): si lo que se ve esta mas oscuro que una calle normal a esa hora, se aclara poco mas de la mitad de lo que falta.
// Una calle en sombra daba siete veces menos luz que la plaza al sol, y se veia negra
const OJO = { base: 1.42, k: 1, d: null, ref: 1, n: 0, espera: 0 }, NORMAL = { bajo: -3, alto: -2.4, noche: -6.2 }; // NORMAL: cuanta luz tiene una vista normal, en pasos de al doble, con el sol bajo, con el sol alto y de noche
function aclara(piso, tope) { const m = IMG.luz.hay; if (m === null || E.orbita) return 1; const n = (NORMAL.bajo + (NORMAL.alto - NORMAL.bajo) * suave(.1, .4, luzDir.y)) * (1 - prende) + NORMAL.noche * prende; return clamp(2 ** (.6 * (n - m - Math.log2(OJO.base))), piso, tope); }
function leeSondas(t, top, ab) { const c = new OffscreenCanvas(960, 960), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(t.image, 0, 0); const d = x.getImageData(0, 0, 240, 960).data, L = new Float32Array(240 * 960); for (let i = 0; i < L.length; i++) { const f = q => (d[i * 4 + q] / 255) ** 2; L[i] = (f(0) + f(1) + f(2)) / 3 * top; } OJO.d = L; OJO.ref = (ab[0] + ab[1] + ab[2]) / 3; }
// cuanto se aclara lo horneado. A la mañana el cielo daba 0,22 de lo que da el sol en el piso, y con el sol a 22 grados y sin nubes es cerca de 0,44: las sombras salian negras. Con esto queda en 0,39.
// Con el sol en el horizonte, casi toda la luz del piso es la del cielo
const CIELO = { amanecer: 1.9, manana: 1.75, atardecer: 1.9 };
// los faroles de mano no estan en la luz guardada: lo que llega de ellos a un punto, con las mismas unidades y la misma cuenta que velas(), en materia.js
const deMano = p => { let s = 0; for (const m of U.uMano.value) { if (m.w <= 0) break; const r = (m.x - p.x) ** 2 + (m.y - p.y) ** 2 + (m.z - p.z) ** 2, w = Math.max(0, 1 - r / 40); s += w * w * (.45 / (r * .7 + .35) + .25 / (r * .6 + 1.8)); } return s * .29 * prende; };
const DEVUELVE = { senora: 1.4, senor: 1.15, negro: .45, negra: .2 }; // cuanta luz devuelve la piel, al lado de la de los demas
const CIERRA = .21; function acostumbra(dt, ya) {
  const enCab = CAB ? CAB.luzEn(cam.position) : -1; // adentro del Cabildo se mide en su propia grilla
  const pu = PUL?.adentro(cam.position) || 0, pc = OE?.adentro(cam.position) || 0; // con las velas tan cerca, el ojo se cierra
  const p = cam.position, i = ((p.x + 150) / 1.25) | 0, j = ((p.z + 170) / 1.25) | 0; let q = 1; if (OJO.d && U.kLuz.value && !E.orbita && i >= 1 && j >= 1 && i < 239 && j < 239 && p.y < 8) { let s = 0; const h = p.y < 1 ? 0 : p.y < 3.1 ? 1 : 2; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) s += OJO.d[(h * 240 + j + b) * 240 + i + a]; s = s / 5 + deMano(p); q = clamp((OJO.ref * .62 / Math.max(s, 1e-5)) ** .62, 1, 3.2); }
  if (enCab >= 0 && U.kLuz.value && !E.orbita) q = clamp((OJO.ref * .7 / Math.max(enCab + deMano(p), 1e-6)) ** .7, 1 - .8 * prende, 36 - 28 * prende); // hay cuartos con mil veces menos luz que la plaza. De noche, con las velas tan cerca, el ojo se cierra
  if (CH.con) CH.q = CH.con.q; if (CH.k && prende > .02) { const s = deMano(CH.c) * (DEVUELVE[CH.q] || 1); q += (Math.min(q, Math.max(.22, .055 / Math.max(s, 1e-5))) - q) * suave(0, 1, CH.k); } // el que conversa con un farol en la mano tiene la cara al lado de la llama: se quemaba entera, blanca
  q *= 1 + .45 * suave(330, 700, Math.max(Math.abs(p.x), -p.z)) * suave(15.5, 16.8, E.hora) * suave(19, 17.5, E.hora); // en campo abierto, con el sol bajo, el ojo se abre un poco mas
  // en una charla se mide la luz en la cara, como haria un fotografo: mas clara con el sol atras o en el horizonte (ahi casi todos estan a la sombra de las casas), y un poco mas oscura si le da de frente
  if (CH.k && prende < .9) { const d = v1.copy(p).sub(CH.c).setY(0).normalize(), c = d.x * luzDir.x + d.z * luzDir.z, alto = suave(.1, .35, luzDir.y); q *= 1 + suave(0, 1, CH.k) * (1 - prende) * (Math.max(.6 * suave(.35, -.25, c), .45 * (1 - alto)) * (1.6 - .6 * Math.min(1, DEVUELVE[CH.q] || 1)) - .22 * alto * suave(.3, .8, c)); }
  q = Math.max(q, 1 + ((enCab >= 0 ? aclara(1 - .8 * prende, 36 - 28 * prende) : aclara(1, 3.2)) - 1) * (1 - suave(0, 1, CH.k))); // los dos miden lo mismo de distinta manera: vale el que mas aclara. En una charla manda la luz de la cara
  if (enCab >= 0) q *= 1 + .5 * suave(6, 20, q) * (1 - prende); // de dia, los cuartos mas oscuros se abren un poco mas: si no, los muebles y la ropa se pierden en negro
  q += (CIERRA - q) * pu; q *= 1 + (prende > .02 ? -.42 : 2.2) * pc; if (ya) OJO.espera = IMG.luz.n + 2; else if (OJO.espera && IMG.luz.n >= OJO.espera) { OJO.espera = 0; ya = true; } OJO.k = ya ? q : OJO.k + (q - OJO.k) * (1 - Math.exp(-dt * (q > OJO.k ? .9 : 2.2))); R.toneMappingExposure = OJO.base * OJO.k;
}
// la luz en el aire, para lo que se mueve: hay lugar para la de un solo edificio. Va la de la pulperia si esta prendida y mas cerca, y si no la del Cabildo
let aireDe = null; function eligeAire() { const p = cam.position, a = PUL?.aire, q = a?.uPul.x && Math.hypot(p.x + 78, p.z + 24) < Math.hypot(p.x + 31, p.z + 178) ? a : CAB?.aire.tAirA ? CAB.aire : a?.tAirA ? a : null; if (q && (q !== aireDe || U.tAirA.value !== q.tAirA)) { aireDe = q; for (const k in q) U[k].value = q[k]; } }
let PUL = null, CAB = null, tablaLuz = null; const LUCES = { hay: -1, pide: -1 }, cualMomento = () => MOMENTOS.reduce((a, b, i) => Math.abs(b.hora - E.hora) < Math.abs(MOMENTOS[a].hora - E.hora) ? i : a, 0);
function traeLuz() { // devuelve si ya esta la del momento actual; si no, la va a buscar
  const k = cualMomento(); if (LUCES.hay === k) return true; if (LUCES.pide === k) return false; LUCES.pide = k; const id = MOMENTOS[k].id;
  Promise.all([tablaLuz || fetch(SITIO + 'recursos/tex/luz.json').then(r => r.json()), ...['', '_piso', '_sondas'].map(s => cargaTextura(`${SITIO}recursos/tex/luz_${id}${s}.webp`, 'color')), CAB?.trae(id)]).then(([tb, a, b, c, cab]) => {
    tablaLuz = tb; if (LUCES.pide !== k) { for (const t of [a, b, c]) t.dispose(); return; } for (const [u, t] of [['tLuz', a], ['tLuzP', b], ['tSon', c]]) { const v = U[u].value; U[u].value = t; if (v.isTexture && !v.isDataTexture) v.dispose(); }
    const g = CIELO[id] || 1; cab?.(g); U.lTop.value.set(tb[id].top * g, tb[id].sondas * g); U.lAb.value.setRGB(...tb[id].abierto).multiplyScalar(g); U.kLuz.value = 1; LUCES.hay = k; leeSondas(c, tb[id].sondas, tb[id].abierto); OJO.ya = true; pide.luz = true;
  }).catch(e => { console.warn('luz horneada', e); LUCES.hay = k; U.kLuz.value = 0; pide.luz = true; }); return false;
}
// cuando cambia un ajuste se rehace solo lo que depende de el (el campo `rehace` de la tabla, en ajustes.js)
const REHACE = {
  imagen() { DPR = puntos(); IMG.muestras(A.bordes); medir(); },
  oclusion() { IMG.contacto(!!A.ocl, A.oclRadio, A.oclMuestras, A.oclFuerza / 100); IMG.lente(A.brillo, A.desenfoque); },
  sombra() { const s = sol.shadow; if (s.mapSize.x !== A.sombraMapa) { s.mapSize.setScalar(A.sombraMapa); } s.radius = A.sombraBorde; s.intensity = A.sombraFuerza / 100; sombra(true); },
  materiales() { nivel = A.finos; if (!nivel) return void simplifica(); esc.traverse(o => { if (o.isMesh && o.userData.fina) o.material = o.userData.fina; }); if (!fino && lista) afinar(); },
  nubes() { if (NUB.lista) NUB.mide(A.nubes); }, relieve() { U.uRel.value = A.relieve; }, campo() { OE?.rehace(); }, ciudad() { repartir(true); }, piedritas() { piedritas?.(true); },
};
function ajusta(todo) { // todo: tambien lo que no cambio (al arrancar, y al cambiar el tamaño de la ventana)
  const B = calcula(E.calidad, E.toques, tactil), H = new Set(todo || A.solo !== B.solo ? ['imagen', 'materiales'] : []); for (const q of AJUSTES) { if (q.rehace && (todo || A[q.k] !== B[q.k])) H.add(q.rehace); A[q.k] = B[q.k]; }
  for (const h of H) REHACE[h](); lentos = cuenta = 0; diag();
}
let afinando = null; const afinar = () => afinando ??= afina().finally(() => { afinando = null; }); // si ya habia uno en marcha, devuelve ese
async function afina() { // prepara cada material fino sin frenar la pagina y lo cambia cuando esta listo. Se puede volver a llamar: hace lo que falte
  if (!nivel) return; const G = new Map(); esc.traverse(o => { if (o.isMesh && o.material?.userData?.hacer) { if (!G.has(o.material)) G.set(o.material, []); G.get(o.material).push(o); } }); if (!G.size) return;
  // los que comparten programa van juntos: se compila uno solo y se cambian todos
  const C = new Map(); for (const [s, os] of G) { await cede(); const f = s.userData.fino ??= s.userData.hacer(), c = f.customProgramCacheKey(); if (!C.has(c)) C.set(c, []); C.get(c).push([s, f, os]); }
  const L = [...C.values()].sort((a, b) => (b.some(x => x[2].includes(suelito)) - a.some(x => x[2].includes(suelito))) || b.length - a.length); let k = 0; const t0 = performance.now(), ant = avisos.length;
  const uno = async grupo => {
    await EST.prepara(grupo.flatMap(([, f, os]) => (f.userData.partes || [f]).flatMap(m => os.map(o => [o, m])))); if (avisos.length > ant) return;
    for (const [s, f, os] of grupo) for (const o of os) { o.userData.simple = s; o.userData.fina = f; if (nivel) o.material = f; }
    pasoFino = `Materiales: ${++k} de ${L.length}.`; if (entero) dice('nota', { txt: `Preparando materiales: ${k} de ${L.length}` }); diag();
  };
  await Promise.all(L.map(uno));
  if (avisos.length > ant) { esc.traverse(o => { if (o.isMesh && o.userData.simple) o.material = o.userData.simple; }); nivel = 0; } else { fino = true; if (entero) dice('nota', {}); } pasoFino = `Materiales listos en ${((performance.now() - t0) / 1000).toFixed(1)} s.`; diag();
}

// Pasa a los materiales simples, cuando estan listos
async function simplifica() { nivel = 0; const L = []; esc.traverse(o => { if (o.isMesh && o.userData.simple) L.push([o, o.userData.simple]); }); await EST.prepara(L); if (!nivel) for (const [o, m] of L) o.material = m; }

// Deja listo todo lo que cuelga de `raiz`, se vea o no (estreno.js). Se puede volver a llamar cuando se agrega algo: lo que ya esta no se repite
// Los simples que esperan su version fina no se preparan, y la gente recien cuando esta vestida: gente(), abajo
const mallas = (raiz = esc) => { const L = []; for (const h of raiz.children) if (h !== V?.grupo || h.visible) h.traverse(o => { if (!o.isMesh && !o.isPoints) return; for (const m of [].concat(o.material || [])) if (!nivel || !m.userData.hacer) L.push([o, m]); if (o.customDepthMaterial) L.push([o, o.customDepthMaterial]); }); return L; }, estrena = (raiz = esc, prisa = 0) => EST.prepara(mallas(raiz), prisa);

// Que el programa este listo no alcanza: la placa lo termina de armar la primera vez que dibuja con el, y eso cambia segun la forma de la malla. En la playa eran 130 ms de pantalla quieta por un animal de lejos,
// y otros 150 por la sombra de unas mantas: las sombras tienen programas propios, que three.js pide recien al usarlos. Aca se dibuja todo una vez, se vea o no, con la pantalla de carga puesta.
// Las sombras van dos veces: en la primera estreno.js saltea lo que no esta listo y lo pide. En la escena no se pide nada: lo que falta ahi es la gente sin vestir, que nunca se dibuja asi
async function dibujaTodo() {
  const todo = f => { const ocultos = [], recortados = [], vacios = []; esc.traverse(o => { if (!o.visible) { ocultos.push(o); o.visible = true; } if (o.frustumCulled) { recortados.push(o); o.frustumCulled = false; } if (o.isInstancedMesh && !o.count) { vacios.push(o); o.count = 1; } });
    try { f(); } finally { for (const o of ocultos) o.visible = false; for (const o of recortados) o.frustumCulled = true; for (const o of vacios) o.count = 0; } };
  for (let i = 0; i < 2; i++) { todo(() => { R.shadowMap.needsUpdate = true; R.shadowMap.render([sol], esc, cam); }); while (EST.cuantos()) await new Promise(r => setTimeout(r, 8)); }
  await cede(); todo(() => EST.sinPedir(() => IMG.escena())); cambiaQuieto(); EST.falta();
}

// Lo mismo para lo que llega con el juego andando: una cosa de cada clase (programa, forma de la malla) se dibuja una vez antes de mostrarla, de a una por cuadro. Lo tapan las paredes, porque va en su lugar
async function deAUna(raiz) {
  const ya = new Set(), L = []; raiz.updateWorldMatrix(true, true); raiz.traverse(o => { if (!o.isMesh || !EST.esta(o, o.material)) return; const A = o.geometry.attributes, k = [...R.properties.get(o.material).programs?.values() ?? []].map(p => p.id).join() + (o.isSkinnedMesh ? 's' : o.isInstancedMesh ? 'i' : '') + o.material.side + o.material.transparent + Object.keys(A).map(n => n + A[n].itemSize + A[n].array.constructor.name).join(); if (!ya.has(k)) { ya.add(k); L.push(o); } });
  for (const o of L) { let falta = true; const p = o.clone(false); p.visible = true; p.castShadow = p.frustumCulled = p.matrixAutoUpdate = false; p.matrix.copy(o.matrixWorld); p.onAfterRender = () => { falta = false; }; esc.add(p); p.updateMatrixWorld(true); for (let k = 0; falta && k < 8; k++) await new Promise(r => proximo(r)); p.removeFromParent(); if (p.isInstancedMesh) p.dispose(); } return L.length;
}
const estrenaYa = async raiz => { await estrena(raiz); await deAUna(raiz); };

// ---------- medidas para el panel ----------
const perfil = new Float32Array(PERFIL); let nPerfil = 0; // los ultimos cuadros, de a uno: la pagina los dibuja
const reloj = { n: 0, t: performance.now(), peor: 0, lat: 0 }, ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); R.info.autoReset = false;
// etapa(k) termina la etapa anterior y empieza la k. En las que dibujan, ademas abre un cronometro adentro de la placa: ese resultado llega unos cuadros despues
const NE = ETAPAS_DIBUJO.length, NP = D.FINAL - D.SOMBRAS + 1, cpu = new Float64Array(NE), gpu = new Float64Array(NP), cola = [], libres = []; let act = -1, tE = 0, abierto = false, midePlaca = false, nPlaca = 0;
function etapa(k) {
  const t = performance.now(); if (act >= 0) cpu[act] += t - tE; if (abierto) { gl.endQuery(ext.TIME_ELAPSED_EXT); abierto = false; } act = k; tE = t;
  if (midePlaca && k >= D.SOMBRAS && k <= D.FINAL) { const q = libres.pop() || gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); cola.push([q, k - D.SOMBRAS]); abierto = true; }
}
const durante = (k, f) => (...a) => { const antes = act; etapa(k); f(...a); etapa(antes); };
function juntaPlaca() {
  if (!ext) return; if (cola.length && gl.getParameter(ext.GPU_DISJOINT_EXT)) { for (const [q] of cola.splice(0)) if (q) gl.deleteQuery(q); gpu.fill(0); nPlaca = 0; } // la placa cambio de velocidad: esos tiempos no valen
  while (cola.length) { const [q, k] = cola[0]; if (!q) { nPlaca++; cola.shift(); continue; } if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break; gpu[k] += gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; libres.push(q); cola.shift(); }
  midePlaca = (E.tiempos || E.mide) && cola.length < 60; // solo si se estan mirando
}
// ---------- sombras del sol: lo quieto se guarda, y en cada cuadro se dibuja encima solo lo que se mueve ----------
// Lo que se mueve lleva en su raiz userData.mueve = metros que ocupa alrededor de su punto (gente, animales, carretas, lo que se patea). Si a algo le falta, su sombra queda clavada: pruebas/quietos.mjs avisa.
// Copiar el mapa guardado cuesta segun el tamaño (1 ms entero en una GTX 1650), asi que va en casilleros de 12 metros y se copian solo los que tenian a alguien en el cuadro anterior.
const CAS = 16, ocupados = new Uint8Array(CAS * CAS), MUEVEN = [], SOLO = { visible: true, layers: { test: () => false }, children: [] }; // SOLO hace de escena, con lo que se mueve nada mas
let guardado = null, sucio = true, tQuieto = 0; function cambiaQuieto() { sucio = true; R.shadowMap.needsUpdate = true; }
const seVe = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, junta = o => { for (const h of o.children) if (h.userData.mueve) MUEVEN.push(h); else if (h.children.length) junta(h); };
// los mapas se arman aca y no en three.js: con 16 bits de profundidad (un paso cada 1,1 cm) y sin color, que nadie lee, ocupan un tercio
const mapaSombra = n => { const T = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); T.compareFunction = THREE.LessEqualCompare; T.minFilter = T.magFilter = THREE.LinearFilter; const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, depthTexture: T }); R.initRenderTarget(t); return t; }, tiraMapa = t => { t?.depthTexture.dispose(); t?.dispose(); };
function copiaMapa(de, a, todo) { // de placa a placa. Los casilleros seguidos van juntos
  const n = de.width, l = n / CAS, e = R.state, fb = t => R.properties.get(t).__webglFramebuffer, va = (x0, y0, x1, y1) => gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.DEPTH_BUFFER_BIT, gl.NEAREST); e.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(de)); e.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(a));
  if (todo) va(0, 0, n, n); else for (let j = 0; j < CAS; j++) for (let i = 0; i < CAS; i++) { if (!ocupados[j * CAS + i]) continue; const i0 = i; while (i + 1 < CAS && ocupados[j * CAS + i + 1]) i++; va(i0 * l, j * l, (i + 1) * l, (j + 1) * l); } e.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
}
function ocupa(o) { // marca los casilleros que puede tocar la sombra de algo, visto desde el sol
  const m = sol.shadow.matrix.elements, r = o.userData.mueve / (2 * sol.shadow.camera.right) * CAS, W = o.matrixWorld.elements, en = (x, y, z) => { const u = (m[0] * x + m[4] * y + m[8] * z + m[12]) * CAS, v = (m[1] * x + m[5] * y + m[9] * z + m[13]) * CAS; for (let j = Math.max(0, Math.floor(v - r)), J = Math.min(CAS - 1, Math.floor(v + r)); j <= J; j++) for (let i = Math.max(0, Math.floor(u - r)), I = Math.min(CAS - 1, Math.floor(u + r)); i <= I; i++) ocupados[j * CAS + i] = 1; };
  if (!o.isInstancedMesh) return en(W[12], W[13], W[14]); const t = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) en(t[i * 16 + 12], t[i * 16 + 13], t[i * 16 + 14]); // las repetidas estan sueltas en la escena: su matriz ya es la del mundo
}
function dibujaSombras(g, luces, escena, camara) {
  const s = sol.shadow, ah = performance.now(), n = s.mapSize.x, color = R.state.buffers.color, f = (...a) => { color.setMask(false); color.setLocked(true); g(...a); color.setLocked(false); color.setMask(true); }; if (s.map?.width !== n) { tiraMapa(s.map); s.map = mapaSombra(n); sucio = true; }
  if (!A.sombraGuarda) { sucio = true; return f(luces, escena, camara); }
  if (sucio || ah - tQuieto > 5000) { // cada 5 segundos igual, por lo que termina de cargar despues
    MUEVEN.length = 0; junta(escena); const se = MUEVEN.map(o => o.visible); for (const o of MUEVEN) o.visible = false; f(luces, escena, camara); MUEVEN.forEach((o, i) => o.visible = se[i]); sucio = false; tQuieto = ah;
    if (guardado?.width !== n) { tiraMapa(guardado); guardado = mapaSombra(n); } copiaMapa(s.map, guardado, true);
  } else copiaMapa(guardado, s.map);
  SOLO.children = MUEVEN.filter(seVe); ocupados.fill(0); SOLO.children.forEach(ocupa); const limpia = R.clear; R.clear = () => { }; R.shadowMap.needsUpdate = true; f(luces, SOLO, camara); R.clear = limpia; // sin borrar lo que se copio
}
{ const f = durante(D.SOMBRAS, dibujaSombras), g = R.shadowMap.render.bind(R.shadowMap); R.shadowMap.render = (...a) => { if (!A.sombraFuerza) R.shadowMap.needsUpdate = false; if (!R.shadowMap.needsUpdate || !a[0].length) g(...a); else { const antes = V?.dobles(true); a[2].layers.enable(SOLO_SOMBRA); f(g, ...a); a[2].layers.disable(SOLO_SOMBRA); V?.dobles(antes); } if (a[1] === esc && FAR?.va) deFaroles(g, a[2]); }; const deFaroles = durante(D.SOMBRAS, sombraFaroles); } // three las dibuja en el medio de otra etapa
// ---------- la sombra que hacen la gente, los animales y las cosas sueltas a la luz de los faroles (faroles.js) ----------
let FAR = null; const AL_LADO = 9; // metros alrededor de un farol en que alguien le hace sombra
const alLado = (p, x, z, r = AL_LADO) => (x - p.x) ** 2 + (z - p.z) ** 2 < r * r, lugar = i => ACT.cosas.subarray(i * 7, i * 7 + 3);
function eligeFaroles(dt) { // de los que estan cerca y alumbran algo que se ve, los que tienen a alguien al lado. El que va en una mano siempre lo tiene
  const van = A.farolSombra && prende > .02 && V; if (!van) { if (FAR?.va) { FAR.va = false; FAR.apaga(); V.conFaroles([]); } return; } if (!FAR) FAR = sombraDeFaroles(R); if (!FAR.va) { FAR.va = true; V.conFaroles(FAR.PUESTOS); }
  const C = [], c = cam.position; FIJADOS.forEach((l, i) => { const d = Math.hypot(l[0] - c.x, l[1] - c.y, l[2] - c.z); if (d > FAR.HASTA || !entra(l[0], l[1], l[2], 12.3)) return; const p = { x: l[0], z: l[2] }; if (V.vista.some(s => alLado(p, s.caja.position.x, s.caja.position.z)) || V.fauna.TODOS.some(b => b.som && alLado(p, b.caja.matrixWorld.elements[12], b.caja.matrixWorld.elements[14])) || SUELTAS.some((s, k) => { const q = lugar(k); return alLado(p, q[0], q[2], 5); }) || MUEVEN.some(o => !o.isInstancedMesh && alLado(p, o.matrixWorld.elements[12], o.matrixWorld.elements[14]))) C.push([d, l[0], l[1] - .04, l[2], i, false]); });
  for (const m of U.uMano.value) { if (m.w <= 0) break; const d = Math.hypot(m.x - c.x, m.y - c.y, m.z - c.z); if (d < FAR.HASTA && entra(m.x, m.y, m.z, 9.5)) C.push([d, m.x, m.y, m.z, 1000 + m.w, true]); } FAR.elige(C, c, dt); FAR.PUESTOS.forEach((p, j) => { if (!p.k || !p.mano) return; for (const m of U.uMano.value) if (1000 + m.w === p.id) m.w += j + 1; }); // el sombreador sabe asi que lugar del mapa le toca
}
function alrededor(p) { // lo que hay al lado de un farol
  const B = []; for (const s of V.vista) if (s.alFarol) { const q = s.caja.position; if (alLado(p, q.x, q.z)) B.push([q.x, q.y + .9, q.z, 1.1, V.dobleDe(s), ...CARGAS.filter(c => !c.noche && c.L.includes(s)).map(c => c.M)]); }
  for (const b of V.fauna.TODOS) if (b.som && b.alFarol) { const W = b.caja.matrixWorld.elements, r = b.s.radio * b.talle; if (alLado(p, W[12], W[14], AL_LADO + r - 1)) B.push([W[12], W[13] + b.s.alto * .5, W[14], b.jinete ? 1.8 : r, ...V.fauna.enSombra(b)]); }
  for (const o of MUEVEN) { if (o.isInstancedMesh || !seVe(o)) continue; const W = o.matrixWorld.elements, r = o.userData.mueve; if (alLado(p, W[12], W[14], AL_LADO + r - 2)) B.push([W[12], W[13] + 1, W[14], r, o]); }
  if (p.lejos < 25) SUELTAS.forEach((s, i) => { const q = lugar(i); if (alLado(p, q[0], q[2], 5)) B.push([q[0], q[1] + .3, q[2], .7, Math.hypot(q[0] - cam.position.x, q[2] - cam.position.z) < 14 ? s.de.M : s.de.F]); }); return B;
}
function sombraFaroles(g, camara) {
  const color = R.state.buffers.color, antes = V.dobles(true), L = [...V.doblesFinos, ...V.fauna.sombras()], n = L.map(I => I.count); L.forEach(I => { I.count = I.userData.alFarol; }); color.setMask(false); color.setLocked(true); R.shadowMap.needsUpdate = true;
  FAR.dibuja(g, alrededor, camara); R.shadowMap.needsUpdate = false; color.setLocked(false); color.setMask(true); L.forEach((I, i) => { I.count = n[i]; }); V.dobles(antes);
}
function informa(ah) {
  const r = reloj, dt = ah - r.t; if (dt < 500 || !r.n) return; const c = S.cols.medidas; let s = 0; c[0] = r.n / dt * 1000; c[1] = dt / r.n; c[2] = r.peor; cpu.forEach((v, i) => { c[T_DIBUJO + i] = v / r.n; s += v / r.n; }); c[3] = s;
  if (!ext) c[4] = -1; else if (nPlaca) { s = 0; gpu.forEach((v, i) => { c[T_PLACA + i] = v / nPlaca; s += v / nPlaca; }); c[4] = s; gpu.fill(0); nPlaca = 0; }
  for (const q of S.report()) if (q.from === 'fisica') { if (q.latency) c[T_LLEGADA] = q.latency.avg; if (q.age) c[T_LLEGADA + 1] = q.age.avg; c[T_LLEGADA + 2] = q.dropped / dt * 1000; } else if (q.from === 'main') c[T_LLEGADA + 3] = q.latency ? q.latency.avg : 0;
  c[5] = R.info.render.calls; c[6] = R.info.render.triangles; c[7] = r.lat; c[8] = LZ.width; c[9] = LZ.height; c[T_PERFIL] = nPerfil; c.set(perfil, T_PERFIL + 1); S.commit('medidas'); r.n = r.peor = 0; cpu.fill(0); r.t = ah; diag();
}

// ---------- ajustes que manda el panel: se juntan y se aplican una sola vez por cuadro, aunque la barra mande cien ----------
const pide = { luz: false, calidad: false, plano: false, pantalla: false, mapa: false };
function atiende({ t, d }) {
  if (t === 'suena') return SON?.pagina(d);
  if (t === 'pantalla') { pantalla = d; pide.pantalla = true; return; } if (t === 'charla') return charlar(d); if (t === 'dia') return alDia(d); if (t === 'baja') return traeTunel(d); if (t === 'voy') { voy = d; if (voy) { OE?.viaja(v0.fromArray(d.p)); hojasDe(d.p[0], d.p[2], 340); } else noVa(); return; } if (t !== 'E') return; Object.assign(E, d);
  for (const k in d) { if (/hora|bruma|barro|luna|fiesta/.test(k)) pide.luz = true; if (k === 'calidad' || k === 'toques') pide.calidad = true; if (k === 'plano') pide.plano = true; if (k === 'mapa') pide.mapa = true; if (k === 'cierto') U.cierto.value = d[k] ? 1 : 0; }
}
self.onmessage = ({ data }) => atiende(data); for (const d of self.cola.splice(0)) atiende(d);
function aplica() { const p = pide; if (p.calidad) ajusta(); if (p.pantalla) { REHACE.imagen(); lentos = cuenta = 0; } const falta = p.luz && !traeLuz() && LUCES.hay >= 0; if (p.luz && !falta) { luz(); turno(); PUL?.momento(cualMomento() === 3); if (E.aviso) { avisaLuz = 2; } } if (p.plano) verPlano(); if (p.mapa) ulM[0] = 1e9; for (const k in p) p[k] = false; p.luz = falta; }

// ---------- bajo tierra: los tuneles (mundo/tuneles) son otra escena. Se traen la primera vez que uno baja, con la pantalla en negro ----------
let TUN = null, hace = null; function bajoTierra() { return !!TUN && mando[M.BAJO] === 1; }
function traeTunel(p) { // p: la boca, [x, z]. La primera vez se arma todo; despues, solo faltan las piezas de ese lado
  (hace ??= (async () => { const t = await ponerTuneles({ tex, cargaTextura, aniso: Math.min(8, R.capabilities.getMaxAnisotropy()) }); await Promise.all([t.trae(p), fotosListas()]); R.setRenderTarget(IMG.lienzo); const q = R.compileAsync(t.esc, cam); R.setRenderTarget(null); await q; for (const k in t.U) { const f = t.U[k].value; if (f?.isTexture) { R.initTexture(f); await cede(); } } return t; })()).then(async t => { await t.trae(p); TUN = t; dice('tunel'); }).catch(e => { if (!TUN) hace = null; console.error('tunel', e); dice('tunel', { mal: e?.message || String(e) }); });
}
function cuadroAbajo(ah, dt) { // la ciudad queda quieta y guardada: no se recorre, no se anima y no se dibuja
  trabaja(); if (voy && preparado()) { dice('llegue', { n: voy.n }); voy = null; } mira(ah); SON?.tunel(dt, cam.position, lis.yaw, momentoOido); IMG.t.value = (ah / 1000) % 10; R.toneMappingExposure = OJO.base * TUN.cuadro(cam, dt, ah / 1000, E.hora, llego); etapa(D.ESCENA); IMG.escena(TUN.esc); IMG.rayos(null); if (IMG.hayContacto) IMG.sombra(); IMG.final(.42 * A.contraste / 100, A.brillo / 100);
}

// ---------- bucle ----------
const HAZ = .002; // cuanto polvo tiene el aire: lo que se suma de sol por cada metro, mirando de frente
let MARCA = null; // el destino marcado en el mapa
let voy = null, llego = false; // voy: { n, p }, un salto a otra vista. La pagina avisa a donde, aca se arma lo de alrededor sin dejar de dibujar el lugar de siempre, y cuando esta se contesta 'llegue': recien ahi salta
let avisaLuz = 0, ulS = 0, ult = performance.now(), lentos = 0, cuenta = 0, lista = false, vMando = 0; const proximo = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
function cuadro() {
  proximo(cuadro); S.pull(); const ah = performance.now(), real = ah - ult; if (A.tope && lista && real < 1000 / A.tope - 3) return; const dt = Math.min(.1, real / 1000); ult = ah; if (!lista || mando[M.VISTO] === 0 && !pide.calidad && !pide.pantalla) { /* en la pausa no se dibuja, salvo un cuadro cuando cambia un ajuste o la ventana */ reloj.t = ah; reloj.n = 0; cpu.fill(0); return; }
  if (entero) EST.corre(); juntaPlaca(); etapa(D.RECIBE); recibe(); etapa(D.CAMARA); aplica(); camara(dt); if (vuelta) { cam.rotation.y += vuelta; R.shadowMap.needsUpdate = true; } acostumbra(dt, OJO.ya || mando[M.TELE] !== OJO.salto); OJO.ya = false; OJO.salto = mando[M.TELE]; R.info.reset();
  if (bajoTierra()) cuadroAbajo(ah, dt); else {
  U.t.value = uC.t.value = ah / 1000; IMG.t.value = (ah / 1000) % 10; domo.position.copy(cam.position); PUL?.cuadro(ah / 1000); if (entero) CAB?.cuadro(cam.position, ah / 1000); eligeAire(); (MARCA ??= ponerMarca(esc, piso))(E.destino || null, ah / 1000, LZ.height / 2 / Math.tan(cam.fov * Math.PI / 360), E.hora > 19);
  bandera?.cuadro(dt, cam, sol);
  etapa(D.DETALLE); mirar(cam, LZ.height); repartir(false); if (OE?.cuadro(cam, LZ.height, dt, llego)) cambiaQuieto(); trabaja(); if (voy && preparado()) { dice('llegue', { n: voy.n }); voy = null; } vive(dt); pisan(); marcan(dt); airea(dt); mira(ah); conversan(ah); oyen(dt); ponManchas(); etapa(D.CAMARA); if (V && ah - ulS > 1000 / A.sombraHz - 4) { /* 4 ms de changüí: los cuadros no caen justo */ ulS = ah; R.shadowMap.needsUpdate = true; } sombra(false); if (llamas) { const h = LZ.height / 2 / Math.tan(cam.fov * Math.PI / 360); for (const u of HALOS) { u.k.value = h; u.niebla.value = E.bruma / 100; } }
  { const v = cam.position.z > -2900; if (scene_ && scene_.visible !== v) scene_.visible = suelito.visible = v; } etapa(D.DETALLE); recorta(); repasa(); etapa(D.ESCENA); enElAgua(YO.p.x, YO.p.z, YO.va && YO.p.z > 200 ? RIO - YO.pie : 0, U.t.value); mueveRio(R, ah / 1000, dt, cam); if (NUB.cuadro(dt)) reflejo(); IMG.escena(); IMG.fotometro(OJO.espera); IMG.rayos(sol, luzDir, U.solC.value, prende < .9 ? A.solAire / 100 * HAZ : 0, 40, 95, U.tAlt.value); if (IMG.hayContacto) IMG.sombra(); IMG.final((.42 + .16 * (1 - prende)) * A.contraste / 100 /* de noche, con mas contraste, la calle se pierde */ / Math.max(1, OJO.k) /* con el ojo abierto en la sombra, tambien: se hundia lo mas oscuro */, A.brillo / 100, CH.k ? -v1.copy(CH.c).applyMatrix4(cam.matrixWorldInverse).z : 1, suave(0, 1, CH.k)); DICHOS?.cuadro(dt, LZ); } if (avisaLuz && !--avisaLuz) { E.aviso = 0; dice('luz'); } etapa(D.MAPA); mapita(); etapa(-1); if (midePlaca) cola.push([null]); // la marca separa un cuadro del otro
  const v = mando[M.SEG] * 1000 + mando[M.MS]; if (v !== vMando) { vMando = v; const l = clock() - v; if (l < 1000) reloj.lat = reloj.lat ? reloj.lat * .9 + l * .1 : l; } reloj.n++; reloj.total = (reloj.total || 0) + 1; reloj.peor = Math.max(reloj.peor, real); perfil[nPerfil++ % PERFIL] = real; informa(ah);
  if (A.solo && fino && real < 400 && ++cuenta > 12) { lentos = lentos ? lentos * .96 + real * .04 : real; if (cuenta > 100 && lentos > (A.tope === 30 ? 42 : 36)) { if (DPR > .8) { DPR = Math.max(.75, DPR * .8); medir(); } else if (nivel) simplifica(); cuenta = lentos = 0; } }
}

// ---------- vida: gente, caballos y carretas ----------
let V = null, CARRO = null; const SUELTAS = [], ESCOBAS = []; // SUELTAS: objetos que mueve la fisica
// ---------- papeles y pintadas en las paredes ----------
// Los bandos se fijaban en las esquinas y los pasquines aparecian de noche. La copla contra Sobremonte es de 1806. De los bandos solo se lee el encabezado: el texto no se inventa
async function papeles() {
  const gr = "'Alegreya', Georgia, serif", mano = "'Homemade Apple', 'Segoe Script', 'Bradley Hand', cursive", bruto = "'Nothing You Could Do', 'Segoe Print', 'Bradley Hand', cursive"; 
  await Promise.all([['Homemade Apple', 'homemade-apple'], ['Nothing You Could Do', 'nothing-you-could-do'], ['Alegreya', 'alegreya-700', { weight: '700' }]].map(async ([n, u, o]) => { const f = new FontFace(n, `url(${SITIO}recursos/fuentes/${u}.woff2)`, o); await f.load(); self.fonts.add(f); })).catch(e => console.warn('tipografias', e)); // en un worker no existen las de la pagina
 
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
  const pegados = new THREE.Group(), o = new THREE.Vector3(), n = new THREE.Vector3(), pega = ([x, y, z, nx, nz, g, k, giro]) => { const [m, w, h] = (g ? G : P)[k % (g ? G : P).length], q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); n.set(nx, 0, nz); q.position.set(x, y, z).addScaledVector(n, .012); q.lookAt(o.copy(q.position).add(n)); q.rotateZ(giro); q.receiveShadow = true; pegados.add(q); };
  for (const l of await (await fetch(SITIO + 'mundo/plaza/papeles.json')).json()) { pega(l); PEGADOS.push(l); } esc.add(pegados); juntar(pegados); congela(pegados);
}
const PEGADOS = []; let CARTELES = null;
// ---------- cosas tiradas y en uso: cada lugar tiene lo suyo ----------
function trastos() {
  const L = {}, pon = (n, x, z, e = 1, y = 0, vuelco = 0, g = az() * 6.28) => { if (!V.objetos[n]) return; (L[n] ??= []).push([x, piso(x, z) + y, z, g, e * (.88 + az() * .24), vuelco]); }, cerca = (x, z, r) => { const a = az() * 6.28, d = r * (.45 + az() * .55); return [x + Math.cos(a) * d, z + Math.sin(a) * d]; };
  SENTADAS.forEach(({ x, z, g, que }, i) => { if (!que || i % 3 === 1) return; const s = Math.sin(g), c = Math.cos(g), a = i % 2 ? .95 : -.95; pon(['canasta', 'tinaja', 'balde', 'canasta', 'olla', 'cajon'][i % 6], x + c * a - s * .35, z - s * a - c * .35, .9); }); // al lado de cada vendedora, lo que trajo
  for (const [x, z, n] of [[29.6, 29.4, 5], [45.6, 23.6, 4], [-48.8, 36.6, 5]]) { for (let k = 0; k < n; k++) { const [a, b] = cerca(x, z, 1.7); pon(['barril', 'barrica', 'tronco', 'barril', 'balde'][k % 5], a, b, 1, k === 1 ? .3 : 0, k === 1 ? 1.57 : 0); } }          // pulperias y ranchos
  for (const [x, z] of FOGONES) { pon('fogon', x, z); pon('caldero', x + .1, z, .9, .22); for (let k = 0; k < 3; k++) { const [a, b] = cerca(x, z, 1.9); pon(k ? 'tronco' : 'craneo', a, b, 1); } const [a, b] = cerca(x, z, 1.5); pon('olla', a, b); }     // fogones: asiento de tronco y de craneo de vaca
  for (const [x, z] of [[-50, 60], [34, 60], [-41, 66]]) for (let k = 0; k < 6; k++) { const [a, b] = cerca(x, z, 3.6); pon(['cajon', 'barrica', 'soga', 'canasta', 'tinaja', 'trigo'][k], a, b, 1, k === 5 ? .08 : 0, k === 5 ? 1.4 : 0); }                                      // carga bajada de las carretas
  pon('carreton', 46, 33, 1, 0, 0, 2.4); pon('carreton', -60.5, 24, 1, 0, 0, .6); pon('galera', 62, -34, 1, 0, 0, 0); pon('escoba', -61.2, 12.5, 1, 0, .22, 1.2);
  let n = 0; for (let i = 0; i < 4000 && n < 26; i++) { const x = -66 + az() * 140, z = 40 + az() * 46; if (choca(x, z) || dFuerte(x, z) < 6) continue; n++; pon(['craneo', 'canasta', 'soga', 'balde', 'craneo', 'barrica', 'tronco'][n % 7], x, z, .7 + az() * .3, 0, n % 7 === 4 ? 1.3 : (az() - .5) * .3); }                      // basura suelta en la plaza chica
  V.gallinas.plaza = [[27, 27.5, 3, 7], [-47, 43, 3, 6], [-20, 26, 3, 4]];
  for (const [x, z, k] of [[-20, 32, 3], [24, 30, 2], [-49, 37, 2], [-60, 8, 2]]) for (let i = 0; i < k; i++) { const [a, b] = cerca(x, z, 5); V.sueltos.pon('rata', esc, a, b, 7, 'olfatea'); } // de noche salen las ratas: «la gran plaga», dice Gillespie (p. 120)
  for (const k in L) { const o = V.objetos[k], M = new THREE.InstancedMesh(o.geometry, o.material, L[k].length), e = new THREE.Euler(); L[k].forEach((l, i) => { v0.set(l[0], l[1], l[2]); qt.setFromEuler(e.set(l[5], l[3], 0, 'YXZ')); v1.setScalar(l[4]); M.setMatrixAt(i, mt4.compose(v0, qt, v1).multiply(o.matrixWorld)); }); M.castShadow = M.receiveShadow = true; { const g = o.geometry; g.computeBoundingSphere(); const b = g.boundingSphere; M.userData.mueve = (b.center.length() + b.radius) * o.matrixWorld.getMaxScaleOnAxis() * Math.max(...L[k].map(l => l[4])); } M.computeBoundingSphere(); esc.add(M);
    { M.frustumCulled = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); porVista(M); const F = new THREE.InstancedMesh(o.userData.lejos, o.material, L[k].length); F.castShadow = F.receiveShadow = true; F.userData.mueve = M.userData.mueve; F.frustumCulled = false; F.instanceMatrix.setUsage(THREE.DynamicDrawUsage); esc.add(F); porVista(F); CERCANOS.push({ M, F, ocupa: M.userData.mueve, quieta: 0, todas: M.instanceMatrix.array.slice(), n: L[k].length, r: /barril|barrica|cajon|carreton|galera|fogon/.test(k) ? 95 : 55 }); }
    const b = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld), c = b.getCenter(new THREE.Vector3()), h = b.getSize(new THREE.Vector3()).multiplyScalar(.5), quieto = QUIETOS[k]; // tamaño para la fisica
    if (quieto) L[k].forEach(l => FIJOS.push([l[0], l[1], l[2], l[3], h.x * l[4] * quieto, h.y * l[4], h.z * l[4] * quieto, c.x * l[4], c.y * l[4], c.z * l[4]]));
    else if (quieto === undefined) { L[k].forEach((l, i) => { if (SUELTAS.length >= MAXC) return; const q = new THREE.Quaternion().setFromEuler(e.set(l[5], l[3], 0, 'YXZ')); SUELTAS.push({ iba: true, de: CERCANOS.at(-1), i, o, e: l[4], fis: { tipo: k, p: [l[0], l[1], l[2]], q: q.toArray(), e: l[4], c: c.clone().multiplyScalar(l[4]).toArray(), h: h.clone().multiplyScalar(l[4]).toArray() } }); }); } }
  // bosta y paja pisada
  const bo = [], pa = []; for (let i = 0; i < 9000 && bo.length + pa.length < 1500; i++) { const x = -66 + az() * 140, z = 20 + az() * 64; if (choca(x, z) || dFuerte(x, z) < 4) continue; const d = Math.min(...[[24, 38], [-42, 34], [-46, 58], [34, 60], [13, 26]].map(q => Math.hypot(x - q[0], z - q[1]))); if (az() < Math.exp(-d / 6) + .02) (bo.length < pa.length * .45 ? bo : pa).push([x, z]); }
  const gb = new THREE.SphereGeometry(1, 7, 5); const mb = new THREE.InstancedMesh(gb, materiaFina('tela', new THREE.Color(.085, .058, .030), '#b8452a'), bo.length * 5); let q = 0; for (const [x, z] of bo) for (let k = 0; k < 5; k++) { const a = az() * 6.28, d = k ? .06 : 0, s = .020 + az() * .012; v0.set(x + Math.cos(a) * d * .6, piso(x, z) + s * .5 + (k ? 0 : .02), z + Math.sin(a) * d); qt.setFromAxisAngle(ejeY, a); v1.set(s * 1.25, s * .8, s); mb.setMatrixAt(q++, mt4.compose(v0, qt, v1)); } mb.receiveShadow = true; esc.add(mb); 
  const li = lienzo(512, 512, (x, w, h) => { for (let i = 0; i < 520; i++) { const a = w / 2 + (az() + az() - 1) * w * .46, b = h / 2 + (az() + az() - 1) * h * .46, r = az() * 6.28, l = 8 + az() * az() * 74; x.strokeStyle = `hsl(${36 + az() * 10} ${20 + az() * 20}% ${30 + az() * 28}%)`; x.lineWidth = .8 + az() * 1.2; /* una caña de trigo mide 3 o 4 mm */ x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(r) * l, b + Math.sin(r) * l); x.stroke(); } });
  const gp = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mp = new THREE.InstancedMesh(gp, materiaFina('hoja', new THREE.Color(1, 1, 1), '#b8452a', { map: li, alphaTest: .35, polygonOffset: true, polygonOffsetFactor: -2 }), pa.length); pa.forEach(([x, z], i) => { v0.set(x, piso(x, z) + .012, z); qt.setFromAxisAngle(ejeY, az() * 6.28); v1.setScalar(.6 + az() * 1.3); mp.setMatrixAt(i, mt4.compose(v0, qt, v1)); }); mp.receiveShadow = true; esc.add(mp); 
}
// lo que no se mueve de su lugar (el numero achica la caja para no trabarse con el borde); 0 = se atraviesa. El resto lo puede empujar el que camina
const QUIETOS = { fogon: .8, caldero: .8, carreton: .9, galera: .9, escoba: 0 }, FIJOS = [];
const CERCANOS = [], PICAN = []; let tP = 0;
// de cada objeto suelto, los que estan cerca. Mientras nadie los toque cuentan como quietos, y su sombra se guarda con las demas (dibujaSombras)
// a mas de catorce metros va la version de un octavo de los triangulos (F)
function junto(q) { reparte(q.todas, q.n, cam.position, [{ L: [q.M], hasta: 14 }, { L: [q.F], hasta: q.r }], 5); q.M.visible = q.M.count > 0; q.F.visible = q.F.count > 0; }
// los perros de la calle: el que queda lejos aparece en otra cuadra, a la espalda o donde ya casi no se lo ve
const CUZCOS = []; let tCuzco = 0; function cuzcos(dt) {
  if (!CIUDAD || (tCuzco += dt) < .4) return; tCuzco = 0; const b = CUZCOS.shift(); if (!b) return; CUZCOS.push(b); const c = cam.position; if (Math.hypot(b.x - c.x, b.z - c.z) < 150) return;
  const q = enUnaCalle(CIUDAD.calles, c.x, c.z, 45, 135); if (!q) return; cam.getWorldDirection(v1); const d = Math.hypot(q[0] - c.x, q[1] - c.z); if (d < 110 && ((q[0] - c.x) * v1.x + (q[1] - c.z) * v1.z) / d > .3) return; b.b.caja.position.set(q[0], piso(...q), q[1]); V.sueltos.muda(b, ...q);
}
// lo que una gallina o una paloma no atraviesa, ademas de las paredes: los puestos, las carretas paradas, los barriles, y en el campo lo mismo que frena al que camina
function estorbos(x, z, r, caja, tronco) { for (const L of [FIJOS, CIUDAD?.fijos ?? []]) for (const f of L) if (Math.hypot(f[0] - x, f[2] - z) < r + 4) caja(f[0], f[1], f[2], f[3], f.slice(4, 10)); for (const L of [TRONCOS, CIUDAD?.troncos ?? []]) for (const t of L) if (Math.hypot(t[0] - x, t[2] - z) < r) tronco(t[0], t[1], t[2], t[3]); for (const { fis: { p, h } } of SUELTAS) if (Math.hypot(p[0] - x, p[2] - z) < r) tronco(p[0], p[1], p[2], Math.max(h[0], h[2])); if (OE) recorre(x, z, r, caja, tronco); if (!enMalla(x - r, z - r) || !enMalla(x + r, z + r)) CIUDAD?.muros(x, z, r, caja); }
let cuelga = null; async function poblar(cuerpos, techos) { // techos: lugares.bin, de las palomas
  V = await cuerpos; V.sueltos = ponerSueltos({ F: V.fauna, piso, libre: (x, z) => !choca(x, z) }); V.bultos = ponerBultos(V.fauna, V.EXTRA); V.asustan = losQueAsustan({ F: V.fauna, personas: [V.S, V.EXTRA] }); V.gallinas = ponerGallinas({ F: V.fauna, esc, asustan: V.asustan, alto: sueloMalla, choca: (x, z) => enMalla(x, z) && choca(x, z), estorbos }); V.grupo.visible = false; /* aparecen todos juntos y vestidos: ver gente(), abajo */ esc.add(V.grupo);
  puerto.onmessage = ({ data: d }) => d.t === 'telas' && V.ropa.enchufa(d.L); puerto.postMessage(V.ropa.moldes()); // la ropa de los de cerca la mueve la fisica
  const pone1 = (s, x, z, g) => { s.caja.position.set(x, piso(x, z), z); s.caja.rotation.y = g; return s; }, az2 = L => L[Math.floor(azar() * L.length)], P = Math.PI;
  for (const v of VECINOS) { const s = V.persona(v.q, 'Idle_Loop', { rol: 'vecino', i: v.i, j: v.j }), [x, z, g] = v.rutina[1]; pone1(s, x, z, g); s.id = v.id; s.caja.scale.setScalar(1); }
  for (const { q, x, z, g, rol } of parados()) pone1(V.persona(q, azar() < .6 ? 'Idle_Talking_Loop' : 'Idle_Loop', { rol }), x, z, g); // el mercado: los que venden parados y los que compran
  // ruedas de charla
  const AT = ['senora', 'negra', 'senor', 'mujer', 'senora'], corro = [null, ['paisano', 'negro', 'hombre'], ['senor'], ['senora', 'senor'], null, AT, AT, AT]; for (const [c0, [x, z, n]] of [[8, 40, 3], [-14, 47, 4], [-30, -62, 3], [20, -88, 3], [60, -60, 2], [-221, 3, 4], [-226, 12, 2], [-479, 3, 4]].entries()) /* los tres ultimos, a la salida de misa */ for (let i = 0; i < n; i++) { const a = i / n * 2 * P; pone1(V.persona(corro[c0] ? az2(corro[c0]) : alguien(i ? undefined : HOMBRES), az2(['Idle_Talking_Loop', 'Idle_Loop']), { rol: 'rueda' }), x + Math.sin(a) * .85, z + Math.cos(a) * .85, a + P); }
  // caballos atados a los palenques, burros de carga, bueyes y perros
  const bicho = (t, c, x, z, g, ensillado) => { const b = V.animal(t, c); if (ensillado) V.monta(b, 'nadie'); b.caja.position.set(x, piso(x, z), z); b.caja.rotation.y = g; esc.add(b.caja); FIJOS.push(V.bulto(b)); return b; };
  await cede(); for (const [x, z, g, c, en] of [[21.4, 38, P, 'quieto', 1], [23.6, 38.3, P + .15, 'pasta'], [26.1, 38.6, P - .1, 'quieto', 1], [-44, 33, 2.7, 'quieto', 1], [-40.5, 34.4, 2.6, 'pasta'], [58, 34, 1.9, 'pasta']]) await cede(), bicho('caballo', c, x, z, g, en);
  for (const [x, z, g, c] of [[13.2, 26.5, .7, 'quieto'], [-24, 27, -1.2, 'pasta'], [-55.5, -50, 1.4, 'quieto']]) await cede(), bicho('burro', c, x, z, g);
  for (const [x, z, g, c, t = 'perro'] of [[2, 27.5, 2.2, 'sentado'], [-31, 33, .4, 'duerme'], [40, 24, 4, 'sentado'], [-50.2, 76.4, -.6, 'sentado'], [-48.6, 80.8, -1.5, 'duerme'], [-37.8, 82.3, .9, 'sentado'], [-13, 41, 2.2, 'sentado', 'perrito']]) await cede(), bicho(t, c, x, z, g);
  for (const [x, z] of [[-6, 34], [33, 40], [-58, 49]]) V.sueltos.pon('perro', esc, x, z, 9, 'sentado'); // y tres que dan vueltas
  for (let i = 0; i < 4; i++) CUZCOS.push(V.sueltos.pon('perro', esc, 207, -250 - i * 9, 3, i & 1 ? 'duerme' : 'sentado'));
  // carretas: dos desuncidas con los bueyes pastando al lado, una con la yunta esperando y otra en viaje, con su boyero a pie
  for (const [x, z, g] of [[-50, 60, .5], [-41, 66, 1.1]]) { const c = V.carreta(); c.caja.position.set(x, piso(x, z), z); c.caja.rotation.y = g; esc.add(c.caja); FIJOS.push([x, piso(x, z), z, g, 1.15, 1.5, 2.0, 0, 1.5, 0]); } for (const [x, z, g] of [[-46, 55.5, 2], [-44.2, 57.5, .7], [-36, 61, 4.4]]) bicho('buey', 'pasta', x, z, g);
  await cede(); { const c = V.carreta(true); c.caja.position.set(34, piso(34, 60), 60); c.caja.rotation.y = 2.2; esc.add(c.caja); FIJOS.push([34, piso(34, 60), 60, 2.2, 1.15, 1.5, 2.0, 0, 1.5, 0], [34, piso(34, 60), 60, 2.2, 1.0, .75, 1.2, 0, .75, 5]); }
  await cede(); { const c = V.carreta(true), h = V.persona('hombre', 'Walk_Loop'); h.vel = .72 / h.k.v; h.boyero = true; esc.add(c.caja); CARRO = { c, px: null, fis: { x: -20, z: 52, g: 0, v: .72, h: V.S.length - 1, pts: [[-55, 51], [28, 53], [52, 47], [44, 71], [-20, 75], [-46, 71.5], [-58, 66]] } }; }
  await cede(); const BARCO = await ponerBarcos(esc, materiaFina, FIJOS).catch(e => console.error('barcos', e)), PLAYA = await ponerPlaya(esc, { materia: materiaFina, materiaGente, lod, lienzo, fijos: FIJOS, V }).catch(e => console.error('playa', e)); await cede(); try { ESPUMA = ponerEspuma(R); TOCAN.push(espumaBarcos); PUERTO = ponerPuerto({ esc, V, materia: materiaFina, materiaGente, carretilla: PLAYA.carretilla, bote: BARCO.bote, fijos: FIJOS }); TOCAN.push(PUERTO.espuma); PUERTO.adelanta(45); /* que al llegar ya esten trabajando */ } catch (e) { console.error('puerto', e); } await cede(); ponerTapas(esc, materiaFina, FIJOS); trastos(); await cede(); cuelga = parte('carteles', async () => { await papeles(); CARTELES = await ponerCarteles({ esc, suelo, corre: CIUDAD.corre }); puerto.postMessage({ t: 'palos', L: CARTELES.palos }); }, { que: 'los carteles' }); /* los carteles usan la letra que baja papeles() */
  // los que caminan: van y vienen por rutas de puntos. Se crean todos y el control "Gente" decide cuantos se ven
  const R1 = RUTAS, al = (a, b) => a + azar() * (b - a);
  for (let n = 0; V.S.length < 396; n++) { if (!(n & 15)) await cede();
    const r = R1[n % R1.length], an = n % R1.length ? 3.2 : 1.1, /* la primera va por el pasillo del mercado, entre las dos filas */ dx = al(-an, an), dz = al(-an, an), pts = r.map(p => [p[0] + dx + al(-.8, .8), p[1] + dz + al(-.8, .8)]); if (azar() < .5) pts.reverse();
    const s = V.persona(alguien(), azar() < .7 ? 'Walk_Formal_Loop' : 'Walk_Loop'), i = Math.floor(al(0, pts.length)), a = pts[i], b = pts[(i + 1) % pts.length], k = azar(); s.caja.position.set(a[0] + (b[0] - a[0]) * k, 0, a[1] + (b[1] - a[1]) * k); s.caja.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); s.ruta = { v: V.paso(s), pts, i: (i + 1) % pts.length }; s.calle = V.S.length > 396 - DE_CALLE; // los ultimos andan por las calles (src/calles.js)
  }
  mercado = await ponerMercado({ V, lod: (...a) => { lod(...a); DEL_MERCADO.push(LODS.at(-1)); return LODS.at(-1); }, lienzo, materiaGente, fijos: FIJOS, grupo: esc }); VEN = ponVendedoras({ V, L: VENDEN, grita: d => dice('grito', d) }); await cede(); LAV = await ponerLavanderas({ esc, V, materia: materiaFina, fijos: FIJOS, cede, suena: (que, x, y, z) => SON?.ropa(que, x, y, z) }).catch(e => (console.error('lavanderas', e), null)); await cede(); cargas(); await jinetes(R1); await cede(); V.S.forEach((s, i) => { s.id = 's' + i; s.rol ??= 'camina'; }); JINETES.forEach((j, i) => { j.id = 'j' + i; });
  // la lista de con quien se puede hablar: los que caminan, los que venden en el piso y los jinetes
  HABLAN.push(...V.S.map((s, n) => ({ id: s.id, n, q: s.q, rol: s.rol, s, alto: 1.60, cerca: 1.55, p: s.caja.position })), ...SENTADAS.map(({ id, q, x, y, z }, i) => ({ id, v: VEN.T[i], n: -1, q, rol: 'piso', alto: .93, cerca: 1.75, p: new THREE.Vector3(x, y, z) })), ...LAV?.hablan ?? [], ...JINETES.map((j, i) => ({ id: j.id, n: V.S.length + i, q: j.q, rol: 'jinete', que: j.que, alto: 2.28, cerca: 2.5, p: j.b.caja.position, o: j.b.caja })));
  for (let i = 0; i < 4; i++) { const o = mallaEscoba(materiaFina); o.visible = false; o.userData.mueve = 2; esc.add(o); ESCOBAS.push(o); } { const g = new THREE.CylinderGeometry(.0038, .0034, .068, 7), m = materiaFina('papel_cigarro', new THREE.Color('#cdbf9d'), '#b8452a', { suelto: 1, alto: 1 }); for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(g, m); o.visible = false; o.userData.mueve = .5; esc.add(o); ESCOBAS.push(o); } } // las cuatro escobas y los cuatro cigarros de papel: los usan los que esten mas a mano
  V.forastero(); dice('gente', { lista: HABLAN.map(({ id, n, q, rol, que }) => ({ id, n, q, rol, que })) }); turno(); V.deNoche(prende > .02);
  puerto.postMessage({ t: 'vida', gente: [...V.S.map(s => ({ id: s.id, rol: s.rol, farol: s.farol, calle: s.calle, x: s.caja.position.x, y: s.caja.position.y, z: s.caja.position.z, g: s.caja.rotation.y, boyero: s.boyero, q: s.q, manto: s.i, carga: s.carga, v: V.paso(s, 'Walk_Loop'), ...s.ruta, ...(s.calle ? { vs: { [LENTO]: V.paso(s, 'Walk_Lento'), [RAPIDO]: V.paso(s, 'Walk_Rapido'), [MONA]: V.S && s.q in { hombre: 1, paisano: 1 } ? V.paso(s, 'Walk_Mona') : 0 } } : null) })), ...JINETES.map(j => j.fis)], fijos: FIJOS, troncos: TRONCOS, fondos: { fijos: CIUDAD.fijos, troncos: CIUDAD.troncos }, carro: CARRO.fis, cosas: SUELTAS.map(c => c.fis) });
  if (OE) { esc.add(DEL_CAMPO); await cede(); HAB = await ponerHabitantes({ esc: DEL_CAMPO, V, halo, avisa: L => puerto.postMessage({ t: 'viajan', L }), ladra: (x, z, i, h) => SON?.ladra(x, z, i, h) }); HAB.candombe?.turno(cualMomento() > 1); V.deNoche(prende > .02);
    await cede(); TIR = dibujaTirados({ L: delCampo(basuras(), paradas()), grupo: DEL_CAMPO, malla: q => { const t = OE.TIRADAS[q], o = V.objetos[q]; return t || o && { g: o.geometry, m: o.material, mundo: o.matrixWorld }; } }); }
  await cede(); V.palomas = await ponerPalomas({ F: V.fauna, esc, asustan: V.asustan, piso: sueloMalla, estorbos, datos: techos }); // al final, cuando ya esta todo lo que no atraviesan
}
async function gente() { V.probador(); await estrena(V.grupo, 1); V.grupo.visible = true; }
// ---------- lo que la gente lleva encima: canasto en la cabeza de dia, farol en la mano de noche ----------
const FAROL = [-.015, -.265, .034], CARGAS = [], PARED8 = new Uint8Array(U.uPared.value.buffer); let halosMano = null;
function cargas() {
  const ca = V.S.filter(s => s.ruta && (s.q === 'negra' || s.q === 'mujer') && azar() < .28), fa = V.S.filter(s => s.ruta && s.q === 'negro' && azar() < .6); for (const s of fa) { s.farol = true; s.dia = s.clip; } for (const s of ca) s.carga = true;
  const carga = (g, m, L, hueso, off, noche) => { const M = new THREE.InstancedMesh(g, m, L.length); M.frustumCulled = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.castShadow = !noche; M.receiveShadow = true; M.userData.mueve = 2.5; esc.add(M); porVista(M); CARGAS.push({ M, L, hueso, off, noche }); };
  const o = V.objetos.canasta, rodete = new THREE.TorusGeometry(.058, .023, 8, 40).rotateX(Math.PI / 2), R = rodete.attributes.position; for (let i = 0; i < R.count; i++) { const a = Math.atan2(R.getZ(i), R.getX(i)), d = Math.hypot(R.getX(i), R.getZ(i)) - .058, y = R.getY(i), k = 1 + .13 * Math.cos(2 * (Math.atan2(y, d) + 4 * a)); R.setXYZ(i, Math.cos(a) * (.058 + d * k), y * k * .8, Math.sin(a) * (.058 + d * k)); } rodete.computeVertexNormals(); // el trapo retorcido que va entre la cabeza y el canasto
  for (const q of ['negra', 'mujer']) { const L = ca.filter(s => s.q === q); if (!L.length) continue; const en = q === 'negra' ? [0, .184, .005] : [0, .242, -.012] /* donde apoya: la coronilla, el paño y el rodete */, baja = new THREE.Matrix4().makeTranslation(en[0], en[1] - .016, en[2]); carga(rodete, materiaGente(new THREE.MeshStandardMaterial({ name: 'rodete', color: new THREE.Color(.42, .36, .27), roughness: .95 })), L, 'head', baja); carga(o.geometry, o.material, L, 'head', new THREE.Matrix4().makeTranslation(...en).multiply(o.matrixWorld)); const B = []; for (let i = 0; i < 15; i++) { const a = i * 2.4, d = .045 * Math.sqrt(i), g = new THREE.SphereGeometry(.052, 8, 6); g.translate(Math.cos(a) * d * 1.25, .16 + .05 * (1 - i / 15), Math.sin(a) * d); B.push(g); } carga(mergeGeometries(B), materiaGente(new THREE.MeshStandardMaterial({ name: 'fruta', color: q === 'negra' ? new THREE.Color(.45, .27, .11) : new THREE.Color(.60, .24, .035), roughness: .8 })), L, 'head', new THREE.Matrix4().makeTranslation(...en)); }
  const B = []; for (const [x, z] of [[-.13, -.13], [.13, -.13], [-.13, .13], [.13, .13]]) B.push(caja(.018, .36, .018, x, .02, z)); B.push(caja(.30, .025, .30, 0, -.17, 0), caja(.32, .025, .32, 0, .20, 0), caja(.2, .08, .2, 0, .25, 0), caja(.03, .16, .03, 0, .36, 0), caja(.035, .12, .035, 0, -.10, 0)); const vg = mergeGeometries([caja(.25, .34, .004, 0, .02, .128), caja(.25, .34, .004, 0, .02, -.128), caja(.004, .34, .25, .128, .02, 0), caja(.004, .34, .25, -.128, .02, 0)]);
  const E_ = new THREE.Matrix4().makeTranslation(...FAROL).scale(new THREE.Vector3(.62, .62, .62)); if (fa.length) { carga(mergeGeometries(B), materiaFina('hierro', new THREE.Color(.05, .042, .032), '#888', { suelto: 1, alto: 1 }), fa, 'hand_r', E_, true); carga(vg, new THREE.MeshBasicMaterial({ color: '#ffb057', transparent: true, opacity: .20, depthWrite: false, side: THREE.DoubleSide }), fa, 'hand_r', E_, true); halosMano = halo(fa.map(() => [0, -50, 0]), 2.0, .8, true); halosMano.userData.L = fa; }
}
function llevar() {
  const deNoche = prende > .02, m = new THREE.Matrix4(), m2 = new THREE.Matrix4(); if (deNoche !== llevar.antes) { llevar.antes = deNoche; V.deNoche(deNoche); } if (llevar.cierra !== (cualMomento() === 3)) { llevar.cierra = cualMomento() === 3; if (TIENDAS?.reparte(cam.position.x, cam.position.z, llevar.cierra)) cambiaQuieto(); }
  const estan = V.grupo.visible; for (const { M, L, hueso, off, noche } of CARGAS) { let n = 0; if (estan && (!noche || deNoche)) for (const s of L) if (s.d < 90 && (s.ve || s.som)) { s.caja.updateMatrix(); M.setMatrixAt(n++, m.multiplyMatrices(s.caja.matrix, m2.makeTranslation(V.donde(s, hueso, v0))).multiply(off)); } M.count = n; M.visible = n > 0; M.instanceMatrix.needsUpdate = true; }
  const u = U.uMano.value; if (!halosMano) return; halosMano.visible = deNoche && estan; if (!halosMano.visible) { u[0].w = 0; return; }
  const p = halosMano.geometry.attributes.position, C = []; halosMano.userData.L.forEach((s, i) => { if (s.d > 200) { p.setXYZ(i, 0, -50, 0); return; } if (!s.ve && !s.som) s.caja.updateMatrix(); /* al que no se ve nadie le calcula el lugar, y su farol quedaba prendido donde se lo habia visto por ultima vez */ V.donde(s, 'hand_r', v0); v0.x += FAROL[0]; v0.y += FAROL[1]; v0.z += FAROL[2]; v0.applyMatrix4(s.caja.matrix); p.setXYZ(i, v0.x, v0.y, v0.z); C.push([s.d, v0.x, v0.y, v0.z, (i * .6180339) % 1 * .98 + .01]); }); p.needsUpdate = true;
  if (CH.k > .1) { const c = cam.position, dx = c.x - CH.c.x, dz = c.z - CH.c.z, l = Math.hypot(dx, dz) || 1; C.push([-1, CH.c.x + dx / l * .85 + dz / l * .5, CH.c.y - .05, CH.c.z + dz / l * .85 - dx / l * .5, .37]); } // de noche, uno levanta su farol para verle la cara al que habla
  HAB?.alumbran(cam.position, C); C.sort((a, b) => a[0] - b[0]); for (let i = 0; i < 6; i++) if (C[i]) { u[i].set(...C[i].slice(1)); PARED8.set(hastaPared(C[i][4], C[i][1], C[i][3]), i * 64); } else u[i].w = 0;
}
// ---------- jinetes: van y vienen al paso; los que venden en la puerta de la pulperia esperan montados ----------
const JINETES = [];
async function jinetes(R1) {
  for (const [k, [r, i, q]] of [[2, 0, 'paisano'], [5, 0, 'hombre'], [7, 1, 'paisano'], [9, 1, 'senor'], [1, 0, 'negro'], [10, 1, 'senora'], [10, 3, 'paisano']].entries()) { await cede(); const b = V.monta(V.animal('caballo', 'paso'), q, k); b.solido = false; /* lo mueve la fisica */ const pts = R1[r].map(p => [p[0] + 2.5, p[1] + 1.8]), [x, z] = pts[i]; b.caja.position.set(x, piso(x, z), z); esc.add(b.caja); JINETES.push({ b, q, fis: { x, y: piso(x, z), z, g: 0, v: 1.25 + k * .05, pts, i: (i + 1) % pts.length, siempre: true, jinete: true, calle: k === 0 || k === 3 || k === 4 } }); } // los dos lecheros y un señor tambien andan por las calles
  // dos lecheros con sus tarros y uno que trae perdices para vender
  const mc = materiaGente(new THREE.MeshStandardMaterial({ name: 'fruta', roughness: .7, vertexColors: true })); mc.vertexColors = true; for (const [k, que] of [[0, 'leche'], [4, 'leche'], [2, 'aves']]) { V.cuelga(JINETES[k].b, alforjas(que), mc); JINETES[k].que = que; }
  const q = V.monta(V.animal('caballo', 'quieto'), 'paisano', 1); q.caja.position.set(21, piso(21, 42), 42); q.caja.rotation.y = 2.7; esc.add(q.caja); FIJOS.push(V.bulto(q));
}
// ---------- los de las pulperias: la de la esquina, que abre de noche, y las de campo, que comparten a los mismos tres ----------
let MESA = null, PARR = null;
async function traeMesa() { const G = new THREE.Group(); G.visible = false; DEL_CAMPO.add(G); const p = await ponerParroquianos({ V, grupo: G, lienzo, campo: true }); await estrena(G); MESA = { G, p, hablan: [] }; }
let ENC = null; async function traeEncargados() { const g = new THREE.Group(); g.visible = false; esc.add(g); const e = await ponerEncargados({ V, grupo: g, lienzo, negocios: TIENDAS.negocios, cede: cedeCuadro }); await estrena(g); g.visible = true; ENC = e; } // los que atienden los negocios
async function traeParroquia() {
  const g = new THREE.Group(); g.visible = false; PUL.G[2].add(g); const p = await ponerParroquianos({ V, grupo: g, lienzo }); await estrena(g); g.visible = true; PARR = p;
  HABLAN.push(...p.T.map(s => ({ id: 'b-' + s.id, n: -1, q: s.q, rol: 'pulperia', alto: s.cara.y - s.caja.position.y, cerca: s.cerca || 1.5, p: new THREE.Vector3(s.cara.x, s.caja.position.y, s.cara.z), b: s }))); dice('gente', { lista: p.T.map(s => ({ id: 'b-' + s.id, n: -1, q: s.q, rol: 'pulperia' })) });
}
function mesa(dt) { // los naipes y la guitarra de la pulperia de campo que se tenga cerca
  if (!MESA) return; const c = OE?.puesta; MESA.G.visible = !!c; if (!c) { MESA.hablan.length = 0; MESA.c = null; return; }
  if (MESA.c !== c) { MESA.c = c; MESA.p.muda(c, suelo(c.x, c.z)); MESA.hablan = MESA.p.T.map(s => ({ id: `c-${s.id}-${s.q}_${Math.round(s.cara.x)}_${Math.round(s.cara.z)}`, n: -1, q: s.q, rol: 'campo', alto: s.cara.y - s.piso, cerca: 1.4, p: new THREE.Vector3(s.cara.x, s.piso, s.cara.z), b: s })); }
  MESA.p.actualiza(dt, cam.position); }
const genteDelCabildo = async (grupo, seVe) => { const g = await ponerGente({ V, grupo, lienzo, seVe }), L = g.hablan(); HABLAN.push(...L); dice('gente', { lista: L.map(({ id, n, q, rol }) => ({ id, n, q, rol })) }); return g; };
function parroquia(dt) { CAB?.anima(dt, cam.position); if (PARR && PUL.G[2].visible) PARR.actualiza(dt, cam.position); }
const qa = new THREE.Quaternion();
let PUERTO = null, ESPUMA = null; const TOCAN = []; // el puerto y la espuma. TOCAN: los que dicen que toca el agua
// el que juega, cuando se choca y cae como un muñeco: la fisica manda las piezas y aca se mezclan con la animacion. Mientras corre, se le manda la postura de cada cuadro
const POSE = new Float32Array(77), COPIA = new Float32Array(77);
function flojo(s) {
  const q = ACT.proeza[0], A = ANT.muneco, B = ACT.muneco, igual = ANT.proeza[2] === ACT.proeza[2]; s.pose = POSE; s.flojo = q === 8 ? 1 : q === 9 || q === 10 ? 1 - suave(0, .95, ACT.proeza[1]) : 0;
  if (q === 8) for (let i = 0; i < 77; i += 7) { const d = igual && A[i + 3] * B[i + 3] + A[i + 4] * B[i + 4] + A[i + 5] * B[i + 5] + A[i + 6] * B[i + 6] < 0 ? -1 : 1, k = igual ? mez : 1; let n = 0; for (let j = 0; j < 7; j++) { const a = A[i + j] * (j > 2 ? d : 1), v = a + (B[i + j] - a) * k; POSE[i + j] = v; if (j > 2) n += v * v; } n = 1 / Math.sqrt(n || 1); for (let j = 3; j < 7; j++) POSE[i + j] *= n; } else if (q > 8 && s.flojo) for (let i = 0; i < 77; i++) POSE[i] = B[i];
  const c = S.cols.postura, va = !s.sombra && s.cu && q < 2 && ACT.yo[1] > 3; c[0] = va && s.copia ? 1 : 0; if (c[0]) { const p = s.cu.r.position; c[1] = p.x; c[2] = p.y; c[3] = p.z; c.set(COPIA, 4); } /* sale junto con la ropa, mas abajo */ s.copia = va ? COPIA : null; // la del cuadro anterior
}
function vive(dt) { // cada cosa va a donde dice la fisica, a mitad de camino entre los dos ultimos pasos
  if (!V) return; etapa(D.UBICA); if (ACT.gente[1] || ACT.gente[0]) {
    V.S.forEach((s, i) => { const o = s.caja, k = i * 4; if (s.calle && Math.abs(ACT.gente[k] - ANT.gente[k]) + Math.abs(ACT.gente[k + 2] - ANT.gente[k + 2]) > 3) { o.position.set(ACT.gente[k], ACT.gente[k + 1], ACT.gente[k + 2]); o.rotation.y = ACT.gente[k + 3]; return; } /* cambio de calle */ o.position.set(entre('gente', k), entre('gente', k + 1), entre('gente', k + 2)); o.rotation.y = giro('gente', k + 3); });
    haciendo();
    JINETES.forEach((j, i) => { const o = j.b.caja, k = (V.S.length + i) * 4; o.position.set(entre('gente', k), entre('gente', k + 1), entre('gente', k + 2)); o.rotation.y = giro('gente', k + 3); });
    const a = CARRO, o = a.c.caja; v1.copy(o.position); o.position.set(entre('carro', 0), entre('carro', 1), entre('carro', 2)); o.rotation.y = giro('carro', 3); const p = a.px ? Math.min(1, v1.distanceTo(o.position)) : 0; a.px = true; for (const w of a.c.ruedas) w.rotation.x += p / 1.15; // las ruedas giran lo que avanza
    const A = ANT.cosas, B = ACT.cosas; SUELTAS.forEach((c, i) => { // solo las que se movieron
      const k = i * 7; let mov = todas; for (let e = 0; e < 7 && !mov; e++) if (A[k + e] !== B[k + e]) mov = true; if (!mov && !c.iba) return; c.iba = mov;
      v0.set(entre('cosas', k), entre('cosas', k + 1), entre('cosas', k + 2)); qt.set(A[k + 3], A[k + 4], A[k + 5], A[k + 6]).slerp(qa.set(B[k + 3], B[k + 4], B[k + 5], B[k + 6]), Math.min(1, mez)); mt4.compose(v0, qt, v1.setScalar(c.e)).multiply(c.o.matrixWorld).toArray(c.de.todas, c.i * 16); c.de.quieta = 2; }); todas = false; }
  for (const c of CERCANOS) { const u = c.M.userData, f = c.F.userData; if (c.quieta > 0) { if (!u.mueve) { u.mueve = f.mueve = c.ocupa; cambiaQuieto(); } junto(c); c.quieta -= dt; } else if (u.mueve) { u.mueve = f.mueve = 0; junto(c); cambiaQuieto(); } } // uno de estos se movio hace menos de dos segundos, o ya no
  tP += dt; for (const { M, L, o } of PICAN) { if (M.boundingSphere.center.distanceTo(cam.position) > 90) continue; const e = new THREE.Euler(); L.forEach((l, i) => { const k = Math.sin(tP * (.5 + (i % 5) * .09) + i * 2.4), c = k > .25 ? Math.max(0, Math.sin(tP * 7 + i)) * .55 : 0; v0.set(l[0], l[1], l[2]); qt.setFromEuler(e.set(c, l[3] + Math.sin(tP * .21 + i * 3) * .7, 0, 'YXZ')); v1.setScalar(l[4]); M.setMatrixAt(i, mt4.compose(v0, qt, v1).multiply(o.matrixWorld)); }); M.instanceMatrix.needsUpdate = true; }
  desparramo(dt);
  if (V.propio) { // el cuerpo propio: vida.js mezcla los pasos segun la velocidad
    const s = V.propio; s.caja.position.set(YO.p.x + entre('muneco', 77), YO.pie, YO.p.z + entre('muneco', 78)); flojo(s); V.anda(s, dt, entre('yo', 1), ACT.yo[2], giro('yo', 0), ACT.proeza[0], ANT.proeza[2] === ACT.proeza[2] ? entre('proeza', 1) : ACT.proeza[1]); s.fuera = !YO.va; s.sombra = YO.t < .02 || !s.flojo && cam.position.distanceTo(YO.p) < .85; }
  HAB?.cuadro(cam.position, dt, YO.p, E.dios || E.orbita, LZ.height / 2 / Math.tan(cam.fov * Math.PI / 360), prende > .02); etapa(D.ANIMA); cuzcos(dt); V.sueltos.cuadro(dt, E.dios || E.orbita ? null : YO.p, prende > .02); V.asustan.cuadro(dt, E.dios || E.orbita ? null : YO.p, YO.pie, A.avesPiensan); V.gallinas.B.gustos.piensan = A.avesPiensan; V.gallinas.cuadro(dt, cam.position); V.palomas?.cuadro(dt, cam.position, prende > .02); LAV?.cuadro(dt, cam.position); { const hora = tAnt + (tAct - tAnt) * mez; if (PUERTO) { PUERTO.cuadro(dt, cam.position, prende > .02); if (PUERTO.choca(S.cols.puerto)) S.commit('puerto'); } V.actualiza(dt, cam.position, E.gente, hora); V.publicaRopa(S.cols.vestidos, hora); V.bultos.publica(S.cols.bichos); S.commit('vestidos'); /* va con todo lo que el dibujo le manda a la fisica: tambien los animales */ ESPUMA?.cuadro(dt, cam, V, YO.va && YO.p.z > 200 && YO.pie < RIO - .03 ? YO.p : null, TOCAN); } HAB?.sogas(dt, cam.position); llevar(); eligeFaroles(dt); parroquia(dt); mesa(dt); ENC?.cuadro(dt, cam.position, YO.p.x, YO.p.z, cualMomento() !== 3);
}

// ---------- lo que se patea: la mercaderia de la plaza y lo que esta tirado por el campo. Y como se enojan las que venden ----------
const DEL_MERCADO = [], PIES = { x: 0, y: 0, z: 0 }; let sombraVieja = false, tSombra = 0, gritan = false;
function desparramo(dt) {
  const c = cam.position, aPie = !E.dios && !E.orbita; PIES.x = YO.p.x; PIES.y = YO.pie; PIES.z = YO.p.z;
  if (TIR?.cuadro(ANT.tirados, ACT.tirados, mez, c)) sombraVieja = true;
  if (mercado && (gritan || c.x * c.x + c.z * c.z < 250 * 250)) {
    if (mercado.cuadro(ANT.fruta, ACT.fruta, mez, c)) { for (const l of DEL_MERCADO) deNuevo(l, c); sombraVieja = true; } // una pila que se desarma deja de ser un dibujo solo
    const hay = VEN.cuadro(dt, ACT.fruta, aPie ? PIES : null); if (hay) for (let i = 0; i < LUGARES; i++) enPantalla(S.cols.gritos, i * 4, VEN.LETRA[i].p, cam); if (hay || gritan) S.commit('gritos'); gritan = hay;
  }
  tSombra += dt; if (sombraVieja && tSombra > .4) { sombraVieja = false; tSombra = 0; cambiaQuieto(); } // la sombra de lo quieto se rehace entera: corriendo por el mercado, no mas de dos veces por segundo
}

// ---------- lo que hace cada uno: la fisica lo elige (src/calles.js) y aca se le pone la animacion ----------
// El que charla mira al otro, y el que esta quieto te mira si le pasas cerca. Al que se apoya en una pared se lo corre con ella: las de cerca estan unos centimetros torcidas (mundo/ciudad/torcer.js)
const OTRO = new THREE.Vector3(); function haciendo() {
  const noche = prende > .02, S_ = V.S; for (let i = 0, j = 0; i < S_.length; i++, j += 4) { const s = S_[i]; const p = s.caja.position; if (s.boyero) continue; if (s.habla) { if (contraPared(s.hace)) { p.x += s.correX; p.z += s.correZ; } continue; } const h = s.farol && noche ? 0 : HACEN[j];
    if (h !== s.hace || HACEN[j + 1] !== s.vez && h) { const era = s.hace; s.hace = h; s.vez = HACEN[j + 1]; if (h || era) { s.anda ??= s.dia || s.para || s.clip; if (!h) { s.plantado = false; s.para = null; if (!(s.farol && noche)) V.clip(s, s.anda); } else { s.plantado = !/^Walk/.test(HACE[h]); s.para = null; if (unaVez(h)) V.gesto(s, HACE[h]); else V.clip(s, HACE[h]); } } s.pegaX = s.pegaZ = 1e9; s.correX = s.correZ = 0; }
    if (contraPared(h)) { if (Math.abs(s.pegaX - p.x) + Math.abs(s.pegaZ - p.z) > .01) { s.pegaX = p.x; s.pegaZ = p.z; const g = s.caja.rotation.y, a = p.x - Math.sin(g) * .34, b = p.z - Math.cos(g) * .34, c = CIUDAD.corre(a, p.y + (enElPiso(h) ? .5 : 1.3), b), q = (c[0] - a) * Math.sin(g) + (c[2] - b) * Math.cos(g); s.correX = Math.sin(g) * q; s.correZ = Math.cos(g) * q; } p.x += s.correX; p.z += s.correZ; }
    if (!s.plantado || s.d > 30) { if (s.mira && s.ojos === s.mira) s.mira = null; continue; } const con = HACEN[j + 2], q = (s.ojos ??= new THREE.Vector3()); if (con >= 0 && con < S_.length) { const o = S_[con].caja.position; q.set(o.x, o.y + 1.55, o.z); s.mira = q; } else if (h !== DUERME && h !== REZA && h !== BARRE && OTRO.copy(YO.p).sub(p).setY(0).lengthSq() < (h === PIDE ? 42 : 12)) { q.copy(YO.p); s.mira = q; } else s.mira = null; }
  for (let i = 0; i < ESCOBAS.length; i++) ESCOBAS[i].visible = false; for (let i = 0, k = 0, c = 4; i < S_.length; i++) { const s = S_[i], barre = s.hace === BARRE; if (!barre && s.hace !== FUMA || s.habla || s.fuera || !(s.d < (barre ? 70 : 14)) || (barre ? k > 3 : c > 7)) continue; const o = ESCOBAS[barre ? k++ : c++]; s.caja.updateMatrix(); o.scale.setScalar(1); if (barre) agarraEscoba(V, s, o); else { V.donde(s, 'puño', o.position); o.position.z += .03; o.quaternion.set(.5, 0, .28, .82); } o.updateMatrix(); o.matrix.premultiply(s.caja.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale); o.visible = true; }
}
// ---------- el pasto se aplasta por donde pasa alguien: el que juega, un pie de cada lado; y la gente y los animales que esten cerca, unos pocos en cada cuadro ----------
const PISA = { x: 1e9, z: 0, pie: 1, i: 0 }, PESAN = [];
function pisan() {
  if (!OE || !V) return; const c = cam.position, P = OE.pasto; if (!E.dios && !E.orbita && YO.va) { const dx = YO.p.x - PISA.x, dz = YO.p.z - PISA.z, l = Math.hypot(dx, dz); if (l > .38) { if (l < 2) { const e = (PISA.pie = -PISA.pie) * .13 / l; P.pisa(YO.p.x - dz * e, YO.p.z + dx * e, .27); } PISA.x = YO.p.x; PISA.z = YO.p.z; } }
  const F = V.fauna.TODOS, G = HAB?.cuerpos.gente || PESAN, n = V.S.length + F.length + G.length; for (let k = Math.ceil(n / 8); k--;) { let i = PISA.i = (PISA.i + 1) % n, o, r = .26; if (i < V.S.length) o = V.S[i].caja; else if ((i -= V.S.length) < F.length) { o = F[i].caja; r = F[i].pisa; if (!r || F[i].fuera || !F[i].ve) continue; } else o = G[i - F.length].b.caja; const M = o.matrixWorld.elements; if ((o.visible || F[i]?.caja === o) && Math.abs(M[12] - c.x) < 26 && Math.abs(M[14] - c.z) < 26) P.pisa(M[12], M[14], r); }
}

// ---------- las huellas (huellas.js): cada uno marca donde apoya, y las ruedas, a medida que avanzan ----------
let HUE = null, carros = null; const DESCALZOS = new Set(['negro', 'negra', 'mujer']), VASOS = new Set(['caballo', 'burro']), TROCHA = 1.02; // TROCHA: de una rueda al eje del carro
const conRuedas = () => carros ??= [CARRO.c.caja, ...HAB.VIAJAN.filter(w => w.t === 'carreta').map(w => w.o), ...PUERTO?.CARROS ?? []], ruedas = f => { for (const o of conRuedas()) { const M = o.matrixWorld.elements; for (const l of [-TROCHA, TROCHA]) f(o, l, M[12] + M[0] * l, M[14] + M[2] * l); } };
// los pies que apoyan dejan huella y suenan. Se pregunta una sola vez por cuadro: pisadas() recuerda donde estaba cada uno
const OYEN = 24, HU = { h: 0, f: 0 }, enTierra = (s, x, z) => Math.abs(s.caja.position.y - piso(x, z)) < .35 && !enElRio(x, z), seMarca = (x, z) => Math.abs(x - cam.position.x) < HU.h && Math.abs(z - cam.position.z) < HU.h; // enTierra: el que anda por una azotea o un balcon no marca la calle
const unPie = (s, x, z, g, lado) => { SON?.paso(s, x, z); if (HU.h && seMarca(x, z) && enTierra(s, x, z)) HUE.estampa(DESCALZOS.has(s.q) ? MOLDE.PIE : MOLDE.BOTA, x, z, g, HU.f * lado); };
const unaPata = (b, x, z, g) => { SON?.pata(b, x, z); if (HU.h && seMarca(x, z) && enTierra(b, x, z)) HUE.estampa(VASOS.has(b.t) ? MOLDE.VASO : b.s.radio > 1.5 ? MOLDE.PEZUNA : MOLDE.PATITA, x, z, g, HU.f); };
function marcan(dt) {
  if (!V || !HAB || !CARRO) return; HUE ??= ponerHuellas(R); HUE.arma(A.huellas); const h = HU.h = A.huellas ? A.huellas + 2 : 0, f = HU.f = .55 + .45 * E.barro / 100, c = cam.position, oye = SON ? OYEN : 0; V.pisadas(Math.max(h, oye), unPie); V.fauna.pisadas(Math.max(h, oye * 1.8), unaPata); if (!h) return;
  ruedas((o, l, x, z) => { const q = o.userData.rodo ??= {}, a = q[l] ??= [x, z], dx = x - a[0], dz = z - a[1], d = Math.hypot(dx, dz); if (d < .12) return; a[0] = x; a[1] = z; if (d < 1.5 && !enElRio(x, z) && Math.abs(x - c.x) < h && Math.abs(z - c.z) < h) HUE.estampa(MOLDE.RUEDA, x - dx / 2, z - dz / 2, Math.atan2(dx, dz), f, d / 2 + .015); });
  HUE.cuadro(c.x, c.z, dt);
}

// ---------- el polvo que se levanta al pasar y el humo de los fogones (aire.js) ----------
// cada: metros entre una bocanada y otra. r0 y r1: tamaño al nacer y al morir. lejos: hasta donde se ve
let AIR = null, fuegos = null; const PIE_ = { cada: .74, r0: .09, r1: .5, tapa: .55, vive: 1.9, lejos: 20 }, GALOPE = { cada: .5, r0: .38, r1: 2.3, tapa: 1, vive: 4.4, lejos: 150 }, CASCO = { cada: .4, r0: .2, r1: 1.25, tapa: 1, vive: 3.6, lejos: 60 }, PATA = { cada: .5, r0: .05, r1: .28, tapa: .34, vive: 1.2, lejos: 13 }, RUEDA = { cada: .26, r0: .22, r1: 1.5, tapa: .95, vive: 4.2, lejos: 80 };
const empedrado = (x, z) => Math.abs(z) < 12 && Math.abs(x) < 70; // la Recova y sus veredas
function airea(dt) {
  const c = cam.position, seco = A.polvo / 100 * (1 - .7 * E.barro / 100); if (!A.polvo || !V || !HAB || !CARRO) { if (AIR) AIR.malla.visible = false; return; } AIR ??= ponerAire({ esc, grupo: DEL_CAMPO, sol, piso }); // en el campo la ciudad entera se esconde (alcance), y el aire se iba con ella
  const va = (q, x, z, h) => { if (!empedrado(x, z) && !enElRio(x, z)) AIR.levanta(q, x, z, c, h, seco); }; if (YO.va && !E.dios && !E.orbita) va('yo', YO.p.x, YO.p.z, PIE_);
  for (const s of V.vista) va(s, s.caja.position.x, s.caja.position.z, PIE_); for (const b of V.fauna.TODOS) { if (b.fuera || !b.ve) continue; const M = b.caja.matrixWorld.elements; va(b, M[12], M[14], b.s.radio > 1 ? b.vel > 3 ? GALOPE : CASCO : PATA); } // ve, y no caja.visible: la caja de un animal solo se prende si lleva algo colgado
  ruedas((o, l, x, z) => va(l < 0 ? o : o.uuid, x, z, RUEDA));
  fuegos ??= [...FOGONES.map(([x, z]) => [x, piso(x, z) + .2, z]), ...paradas().flatMap(r => r.fogones.map(([x, z]) => [x, piso(x, z) + .2, z]))]; AIR.humea(fuegos, c, dt); AIR.cuadro(esc.fog.density, CIELO_.copy(cielo.color).multiplyScalar(cielo.intensity * .5 + esc.environmentIntensity * .5));
}
const CIELO_ = new THREE.Color();

// ---------- lo que se oye (suena.js) ----------
let SON = null; async function sonidos() {
  const altos = TRONCOS.filter(t => t[4] > 2); try { SON = await ponerSonidos({ S, E, V, HAB, arboles: Float32Array.from([...altos, ...OMBUES].flatMap(t => [t[0], t[2]])), bandera: [BANDERA[0], 15.8, BANDERA[1]], barcos: [[101, 487], [-14, 322], [-88, 312], [78, 338]],
    fogones: [...FOGONES.map(([x, z]) => [x, piso(x, z) + .2, z]), ...paradas().flatMap(r => r.fogones.map(([x, z]) => [x, piso(x, z) + .2, z]))], moscas: [[-6, 24], [20, 44], ...paradas().flatMap(r => [...r.reses, ...r.cueros].slice(0, 2).map(q => [q[0], q[1]]))] }); } catch (e) { console.error('sonido', e); } // sin sonido se juega igual
}
let horaOida = -1, momentoOido = 0; const guitarrero = T => { for (let i = 0; i < T.length; i++) if (T[i].id === 'payador') return T[i].cara; return null; };
function oyen(dt) {
  if (!SON) return; if (horaOida !== E.hora) { horaOida = E.hora; momentoOido = cualMomento(); } const c = cam.position, pie = YO.va && !E.dios && !E.orbita, enPul = c.x > -82.7 && c.x < -74.9 && c.z > -28.7 && c.z < -19.9 && c.y < 4, m = MESA?.c, enCampo = !!m && (c.x - m.x) ** 2 + (c.z - m.z) ** 2 < 20;
  SON.cuadro(dt, c, lis.yaw, pie ? YO.p : null, YO.pie, momentoOido, conRuedas(), PARR && PUL.G[2].visible ? guitarrero(PARR.T) : m ? guitarrero(MESA.p.T) : null, enPul || enCampo ? 1 : 0);
}

// ---------- carga ----------
// cuanto se le cayo el revoque a cada uno. La Recova se termino en 1804: en 1806 estaba casi nueva
const RUINA = { recova: .15, cabildo: .5, catedral: .7, iglesias: .75, fuerte: .8 };
// lo chico y lo curvo no tiene lugar en la textura de luz: la toma de las sondas (la misma regla que en blender/hornear.py)
const MENUDO = /^(mercado__(?!ladrillo|teja)|.*__(urna|hierro|bronce|tela|fruta|cuero|paja|cal_cupula|madera))/;
// Todo se hace con la pantalla de carga puesta, y cada parte cuenta por donde va (carga.js). El juego empieza recien cuando esta todo y el ensayo salio parejo
async function empezar() {
  try {
    ritmo(40); const cuerpos = cargarVida({ materiaGente, animaEnPlaca, tGente, sol: luzDir, madera: (m, x) => materiaFina(m.name === 'cuero' ? 'tela' : m.name, m.color, '#d39a2c', x) }); const techos = bajaLugares(); cuerpos.catch(() => { }); techos.catch(() => { }); // se bajan mientras se arma la ciudad; si falla, lo dice poblar()
    const [campo, verde] = await parte('plaza', levanta), cosas = pueblo(campo, verde, cuerpos, techos), nubes = parte('cielo', async () => { await NUB.prepara(cede); reflejo(); });
    await parte('materiales', async () => { // se van armando en la placa mientras este hilo hace el resto: cada tanto se piden los de lo que haya aparecido
      const barre = setInterval(() => { afinar(); estrena(); }, 1500); await afinar(); await cosas; clearInterval(barre); await afinar(); await afinar(); /* el primero puede ser uno que ya estaba en marcha */ await fotosListas(); await estrena(); await EST.sube(mallas()); await dibujaTodo(); await nubes;
    }, { cuenta: EST.cuenta });
  await sonidos(); termina(); await parte('ensayo', ensaya); entero = true; ritmo(8); dice('lista'); if (V && TIENDAS) traeEncargados().catch(e => { console.error(e); falla('No se pudo traer a los que atienden los negocios: ' + (e?.message || e)); }); // con el juego andando, de a pedazos
  } catch (e) { console.error(e); falla(`No se pudo cargar la plaza: ${e?.message || e}. Recargá la página.`); }
}
async function pueblo(campo, verde, cuerpos, techos) { // todo lo que va sobre la plaza ya levantada
  cuerpos.then(v => { v.probador(); estrena(v.grupo, 1); }, () => { }); // la ropa es la mitad de los programas: se piden apenas estan los cuerpos
  PLA = await verde; if (PLA) repartir(true); OE = await campo; if (OE) OE.G.visible = true;
  const pulpe = parte('pulperia', async () => { const p = await ponerPulperia({ esc, halo, falla }); PUL = p; p.momento(cualMomento() === 3); await OE?.amuebla(); }, { que: 'la pulpería' });
  await parte('gente', async () => { await poblar(cuerpos, techos); await gente(); await pulpe; if (PUL) await traeParroquia(); if (OE) await traeMesa(); }, { que: 'la gente', cuenta: () => [V?.S.length || 0, 396] }); await pulpe; await cuelga;
}
// Con la pantalla de carga todavia puesta se dibuja de verdad. Primero una vuelta entera, para que todo lo de alrededor llegue a la placa. Despues, hasta que ande parejo: al principio la placa viene
// de estar quieta, con el reloj bajo, y el navegador todavia no optimizo este codigo. Son unos 3 segundos a 35 o 40 cuadros. Termina cuando en un segundo no se pierden mas de tres cuadros, o cuando deja de
// mejorar, que es lo que pasa en una maquina mas lenta. Un cuadro cuenta 250 ms como mucho: asi no se vence con la pestaña tapada
let vuelta = 0; async function ensaya() {
  const L = [], medio = Q => Q.sort((x, y) => x - y)[Q.length >> 1]; let t = 0, a = performance.now(); const otro = async () => { for (const h = reloj.total || 0; (reloj.total || 0) === h;) await new Promise(proximo); const b = performance.now(), d = b - a; a = b; t += Math.min(d, 250); return d; };
  lista = true; for (let i = 1; i <= 8 && t < 4000; i++) { vuelta = i * Math.PI / 4; await otro(); } vuelta = t = 0; EST.falta();
  while (t < 9000) {
    const d = await otro(); if (EST.falta() || EST.cuantos() || obras() || !traeLuz()) { L.length = 0; continue; } L.push(d); if (L.length % 15) continue; dice('carga', { k: 'ensayo', n: Math.round(1000 / medio(L.slice(-15))), de: 60 });
    if (L.length >= 60 && L.slice(-60).filter(d => d > 20).length < 4 || L.length >= 120 && medio(L.slice(-60)) > medio(L.slice(-120, -60)) * .93) break;
  } lentos = cuenta = 0;
}
async function levanta() { // la plaza y la ciudad. Devuelve el campo y las plantas, que siguen por su cuenta
  const cab = pideCabildo();
  const { scene } = await new GLTFLoader().parseAsync(await (await fetch(SITIO + 'mundo/plaza/plaza.glb')).arrayBuffer(), ''); scene_ = scene; const far = await (await fetch(SITIO + 'mundo/plaza/faroles.json')).json(); alCargar(() => { }, Math.min(8, R.capabilities.getMaxAnisotropy())); const cache = {}, tono = Object.fromEntries(FUENTES.map(f => [f[0], TONO[f[2]]]));
  scene.updateMatrixWorld(true); pasaje(scene); const PZ = {}, INS = await (await fetch(SITIO + 'mundo/plaza/piezas.json')).json(), ARB = await (await fetch(SITIO + 'mundo/plaza/arboles.json')).json(), sacar = [], LOC = await abreLocales(scene, INS), puntas = await ponerRedondas(); PARED.push(LOC.tapa); scene.traverse(o => { if (!o.isMesh) return; const [ed, mt] = (o.name.includes('__') ? o.name : o.parent.name).split('__'); if (ed === 'costa') return void sacar.push(o); /* los barcos viejos */ if (ed.startsWith('pz_')) { const k = ed.slice(3); (PZ[k] ??= []).push([plana(o), cache['pz' + mt] ??= materia(o.material.name, o.material.color, TONO[2]), o.material.name]); sacar.push(o); return; } const n = (o.material.name || mt), horno = !!o.geometry.attributes.uv && !MENUDO.test(`${ed}__${n}`); const color = o.material.color; puntas.inglete(o, ed, n); separaMalla(o, ed, n); puntas.redondea(o, ed, n); o.geometry = conDatos(o.geometry, color, tono[ed] || '#888', RUINA[ed] ?? 1, n); o.material = cache[claseDe(n) + horno] ??= materia(n, new THREE.Color(1, 1, 1), '#888', { junta: 1, vertexColors: true, gira: conGiro(n) ? 1 : 0 }, horno); o.castShadow = true; o.receiveShadow = true; if (ed === 'pulperia' && n === 'teja') o.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); /* tapa la luz, no se ve: encima van las tejas */ cortar(o); if (!/^(fruta|urna)/.test(n)) PARED.push(o); });
  for (const o of sacar) o.removeFromParent(); CAB = await ponerCabildo({ pedido: cab, escena: scene, tono: TONO[1], halo, estrena: estrenaYa, falla, gente: genteDelCabildo }); CAB.solidos.forEach(cortar); PARED.push(...CAB.solidos); CIUDAD = await ponerCiudad({ esc, materia, tono: TONO[2], plantados: ARB, cambia: cambiaQuieto }); puerto.postMessage({ t: 'calles', L: CIUDAD.calles }); PARED.push(...CIUDAD.solidos); scene.add(CIUDAD.grupo); esc.add(scene); CIUDAD.reparte({ x: 0, y: 200, z: 0 }); TIENDAS = await ponerTiendas({ esc, lugares: juntaLugares(CIUDAD.piezas, LOC.lugares), acomoda: CIUDAD.acomoda }); TIENDAS.reparte(cam.position.x, cam.position.z, cualMomento() === 3); mapaAlturas(scene); for (const o of CIUDAD.solidos) cortar(o); terreno(); const campo = parte('campo', async () => { const o = await ponerOeste({ esc, falla, enPlaza: VERDE.en, fondos: CIUDAD.fondos }); await o.prepara(cam.position); return o; }, { que: 'el campo' }); ponerManchas(); hacerRio(esc, conFina); flamea(); ponerReloj(); ponerFaroles(luces(far), 7); ponerPiezas(PZ, INS, CIUDAD.piezas, lod, { materia, acomoda: CIUDAD.acomoda }); ponerVerde(ARB); const verde = parte('verde', () => ponerPlantas({ esc, INS, CIU: CIUDAD.piezas, frutales: FRUTALES, cardos: CARDOS, pitas: PITAS, ombues: OMBUES, choca, troncos: TRONCOS }), { que: 'las plantas' }); armar();
  paredes(LOC.tapa.geometry); recibe(); camara(1); ajusta(true); luz(); verPlano(); repartir(true); juntar(scene_); congela(scene_); soloLoQueSeVe(esc); return [campo, verde];
}
let OE = null, HAB = null; // el campo, de la plaza a Flores: mundo/oeste/oeste.js
const PARED = []; function paredes(tapa) { // la fisica choca contra los mismos triangulos que se dibujan: se juntan y se le TRANSFIEREN por el puerto directo
  let nv = 0, ni = 0; for (const o of PARED) { nv += o.geometry.attributes.position.count; ni += o.geometry.index.count; } const pos = new Float32Array(nv * 3), ix = new Uint32Array(ni), w = new THREE.Vector3(); let a = 0, b = 0;
  for (const o of PARED) { const p = o.geometry.attributes.position, q = o.geometry.index.array; for (let i = 0; i < p.count; i++) w.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(pos, (a + i) * 3); for (let i = 0; i < q.length; i++) ix[b + i] = q[i] + a; a += p.count; b += q.length; }
  const { q, M } = TIENDAS.negocios; puerto.postMessage({ t: 'mundo', pos, ix, tiendas: { q, M }, tapa: { pos: tapa.attributes.position.array, ix: tapa.index.array } }, [pos.buffer, ix.buffer]);
}
proximo(cuadro); empezar();
self.__plaza = { S, get SON() { return SON; }, CARGAS, get CIUDAD() { return CIUDAD; }, NUB, uC, IMG, OJO, get TUN() { return TUN; }, get CARTELES() { return CARTELES; }, get PUL() { return PUL; }, get CAB() { return CAB; }, get PLA() { return PLA; }, get PARR() { return PARR; }, get OE() { return OE; }, get HAB() { return HAB; }, get LAV() { return LAV; }, get MESA() { return MESA; }, get ENC() { return ENC; }, get TIENDAS() { return TIENDAS; }, get DICHOS() { return DICHOS; }, get VEN() { return VEN; }, get TIR() { return TIR; }, get mercado() { return mercado; }, LUCES, U, HABLAN, CH, gente: () => V?.S.length || 0, V: () => V, pegados: PEGADOS, listo: () => entero, bajados, EST: () => EST, avisos, E, cam, choca, piso, R, S, SUELTAS, JINETES, get CARRO() { return CARRO; }, get HUE() { return HUE; }, get IMG() { return IMG; }, info: () => ({ ...R.info.render }), reloj, get mez() { return mez; }, ANT, ACT, A, esc };
