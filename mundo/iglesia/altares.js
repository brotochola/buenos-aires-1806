// Lo que hay adentro de San Ignacio: retablos, santos, cuadros, muebles y velas (blender/iglesia/cosas.py), con su luz guardada en cada punta (blender/iglesia/hornear.py).
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { materia, materiaCosa, conDatos, cargaTextura, U, RUIDO, tRuido } from '../../src/dibujo/materia.js';
import { MOMENTOS } from '../../src/datos.js';
const DE = `${SITIO}mundo/iglesia/`, abre = (n, que) => fetch(DE + n).then(r => { if (!r.ok) throw new Error(n + ': HTTP ' + r.status); return r[que](); });
const suelta = n => abre(n, 'blob').then(b => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const foto = async (n, { color = false, repite = false, aniso = 8 } = {}) => { const t = await cargaTextura(n, 'color'); t.wrapS = repite ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };

// Cada cosa dice su color (c), cuanto tiene de metal (me), que tan aspera es (ru) y cuanto se hunde (ao). vTi: el color de cada punta; en lo tallado, w dice si es todo dorado (1), todo pintado (.5) o dorada la talla y pintado el fondo (0)
// El oro viejo: gastado en lo que sobresale, donde asoma la tierra roja que va debajo de la hoja
const ORO = `float az=fb3(vec2(wP.x+wP.z,wP.y)*3.1+2.),fi=fb3(vec2(wP.x-wP.z,wP.y)*23.);vec3 oro=mix(vec3(.80,.47,.145),vec3(.94,.66,.27),az)*(.82+.3*fi);float ga=smoothstep(.66,.84,fb3(vec2(wP.x+wP.z*.9,wP.y)*9.+5.)+(ao-.7)*.18);oro=mix(oro,vec3(.20,.055,.022),ga*.5);`;
const QUE = {
  talla: `vec4 tn=texture2D(normalMap,vNormalMapUv);ao=tn.b;float mk=vTi.w>.75?1.:vTi.w>.25?0.:texture2D(tMas,vNormalMapUv).r;${ORO}c=mix(vTi.rgb*(.72+.5*fb3(vec2(wP.x+wP.z,wP.y)*1.3)),oro,mk);me=mk*(1.-ga*.8);ru=mix(.55,mix(.34,.7,ga),mk);`,
  calado: `vec4 tn=texture2D(normalMap,vNormalMapUv);ao=tn.b;diffuseColor.a=texture2D(tMas,vNormalMapUv).r;if(diffuseColor.a<.5)discard;float mk=vTi.w>.25?0.:1.;${ORO}c=mix(vTi.rgb,oro,mk);me=mk*(1.-ga*.8);ru=mix(.9,mix(.34,.7,ga),mk);`,
  santos: `c=pow(texture2D(map,vMapUv).rgb,vec3(.8))*vTi.rgb*1.1;me=texture2D(normalMap,vNormalMapUv).b*.85;ru=mix(.62,.36,me);`,
  cuadros: `c=pow(texture2D(map,vMapUv).rgb,vec3(.8))*1.1;ru=.42;`, alfombra: `c=texture2D(map,vMapUv).rgb;ru=.96;`,
  tela: 'c=vTi.rgb*(.8+.35*fb3(vec2(wP.x+wP.z,wP.y)*7.));ru=.95;', cera: 'c=vTi.rgb;ru=.5;', plata: 'float az=fb3(vec2(wP.x+wP.z,wP.y)*9.);c=vTi.rgb*(.55+.75*az);me=.85;ru=mix(.28,.5,az);',
};
function pinta(que, { map = null, relieve = null, mascara = null } = {}) {
  const m = materiaCosa(new THREE.MeshStandardMaterial({ map, normalMap: relieve, normalScale: new THREE.Vector2(1, -1) }), { vert: true, mugre: 0 }), antes = m.onBeforeCompile; if (que === 'cera') { m.emissive.set('#ff9a50'); m.emissiveIntensity = .05; }
  m.onBeforeCompile = s => {
    antes(s); s.uniforms.tMas = { value: mascara }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tinte;varying vec4 vTi;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvTi=vec4(tinte.rgb*tinte.rgb,tinte.a);');
    const ed = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('altares.js: no esta ' + a.slice(0, 40)); s.fragmentShader = s.fragmentShader.replace(a, b); };
    ed('#include <common>', '#include <common>\nvarying vec4 vTi;uniform sampler2D tMas;'); ed('#include <map_fragment>', `float ao=1.,me=0.,ru=.8;{vec3 c=vec3(.5);${QUE[que]}diffuseColor.rgb=c;}`); ed('oscuro=1.;', 'oscuro=ao;'); ed('#include <roughnessmap_fragment>', 'float roughnessFactor=ru;'); ed('#include <metalnessmap_fragment>', 'float metalnessFactor=me;');
    if (relieve) ed('#include <normal_fragment_maps>', '{vec3 w=vec3(texture2D(normalMap,vNormalMapUv).rg*2.-1.,0.);w.z=sqrt(max(1.-dot(w.xy,w.xy),.04));w.xy*=normalScale;normal=normalize(tbn*w);}');
    // lo que refleja un metal: la luz del aire hacia donde rebota la mirada, a tres distancias, y mas si de ese lado viene la luz. El cielo de afuera, no
    ed('reflectedLight.indirectSpecular*=.12;', `{vec3 V_=normalize(cameraPosition-wP),r_=reflect(-V_,nW),g=vec3(0.),b=(airN-1.)/airN,h=.5/airN;for(int i=0;i<3;i++){vec3 a=textureLod(tAirA,clamp((wP+nW*.3+r_*(i==0?.7:i==1?2.6:7.)-airO)/airT,0.,1.)*b+h,0.).rgb;g+=a*a*(i==0?.25:i==1?.35:.4);}
      vec3 d=textureLod(tAirD,clamp((wP+nW*.4-airO)/airT,0.,1.)*b+h,0.).rgb*4.-2.;float l=length(d),f=pow(1.-max(dot(nW,V_),0.),5.);g*=uPul.y*uPul.w*(.5+2.4*min(l,1.)*pow(max(.5+.5*dot(r_,d)/max(l,1e-4),0.),5.));
      vec3 f0=mix(vec3(.04),diffuseColor.rgb,metalnessFactor);reflectedLight.indirectSpecular=g*(f0+(1.-f0)*f*.5*(1.-roughnessFactor))*mix(.35,1.,ao);reflectedLight.indirectDiffuse*=${que === 'santos' || que === 'cuadros' ? '1.7*' : ''}(1.-.55*metalnessFactor);}`); // los santos y los cuadros, mas claros de lo que da la cuenta: en el fondo de un nicho no se les veia la cara
  }; m.customProgramCacheKey = () => 'altar2' + que + (relieve ? 'r' : ''); return m;
}
// las piezas escaneadas vienen una sola vez, con la lista de donde va cada copia. Aca se juntan todas las de una zona, para dibujarlas de una vez
function copia(g, r, moldes, bin) {
  const P = new Float32Array(r.n * 3), N = new Int8Array(r.n * 4), UV = new Uint16Array(r.n * 2), C = new Uint8Array(r.n * 4), I = new Uint32Array(r.ni); let a = 0, b = 0;
  for (const [cual, ...A] of r.puestos) {
    const m = moldes[cual], p = new Uint16Array(bin, m.p, m.n * 4), q = new Int8Array(bin, m.no, m.n * 4), ix = new Uint16Array(bin, m.i, m.ni), dado = A[0] * (A[5] * A[10] - A[6] * A[9]) - A[1] * (A[4] * A[10] - A[6] * A[8]) + A[2] * (A[4] * A[9] - A[5] * A[8]) < 0, e = Math.hypot(A[0], A[4], A[8]); UV.set(new Uint16Array(bin, m.uv, m.n * 2), a * 2); // dado: vuelta como en un espejo
    for (let i = 0; i < m.n; i++) { const x = m.lo[0] + p[i * 4] / 65535 * m.tam[0], y = m.lo[1] + p[i * 4 + 1] / 65535 * m.tam[1], z = m.lo[2] + p[i * 4 + 2] / 65535 * m.tam[2]; for (let k = 0; k < 3; k++) { P[(a + i) * 3 + k] = A[k * 4] * x + A[k * 4 + 1] * y + A[k * 4 + 2] * z + A[k * 4 + 3]; N[(a + i) * 4 + k] = (A[k * 4] * q[i * 4] + A[k * 4 + 1] * q[i * 4 + 1] + A[k * 4 + 2] * q[i * 4 + 2]) / e; C[(a + i) * 4 + k] = Math.sqrt(A[12 + k]) * 255; } }
    for (let i = 0; i < m.ni; i += 3) { I[b + i] = ix[i] + a; I[b + i + 1] = ix[i + (dado ? 2 : 1)] + a; I[b + i + 2] = ix[i + (dado ? 1 : 2)] + a; } a += m.n; b += m.ni;
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2, true)); g.setAttribute('tinte', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1));
}
// las llamas, como las de la pulperia (halo, en visor.js)
function llamas(L) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flat(), 3)); g.setAttribute('f', new THREE.Float32BufferAttribute(L.map((_, i) => (i * .6180339) % 1 * .98 + .01), 1)); const u = { tRuido, t: U.t, fuerza: { value: 1.7 } };
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `attribute float f;uniform float t;varying float v;${RUIDO}void main(){vec4 p=modelViewMatrix*vec4(position,1.);float L=length(p.xyz),a=t*6.+f*371.;v=.80+.26*vn(vec2(a,f*57.))+.10*sin(a*2.3+3.*vn(vec2(a*.6,f)));p.xyz*=1.-.05/max(L,.5);gl_Position=projectionMatrix*p;gl_PointSize=clamp(projectionMatrix[1][1]*900.*.34/L,2.,420.);}`,
    fragmentShader: 'uniform float fuerza;varying float v;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;vec2 q=p*vec2(2.3,1.)+vec2(0.,.03);q.x*=1.+max(-p.y,0.)*5.;float ll=exp(-dot(q,q)*130.)*3.4,hl=pow(1.-r,3.2)*.10;gl_FragColor=vec4((vec3(1.,.70,.30)*ll+vec3(1.,.42,.10)*hl)*v*fuerza,1.);}' })); o.frustumCulled = false; o.renderOrder = 5; return o;
}
export async function ponerAltares({ aire, luz, tono }) {
  const [J, bin, LU, santosC, santosN, tallaN, tallaM, cuadros, alfombra] = await Promise.all([abre('cosas.json', 'json'), suelta('cosas.bin'), suelta('cosas_luz.bin'), foto(DE + 'santos_c.jpg', { color: true }), foto(DE + 'santos_n.jpg'), foto(DE + 'talla_n.jpg', { repite: true }), foto(DE + 'talla_m.webp', { repite: true }), foto(DE + 'cuadros.jpg', { color: true }), foto(SITIO + 'mundo/cabildo/alfombra.webp', { color: true })]);
  const grupo = new THREE.Group(), C = {}, mat = m => C[m] ??= m === 'talla' || m === 'calado' ? pinta(m, { relieve: tallaN, mascara: tallaM }) : m === 'santos' ? pinta(m, { map: santosC, relieve: santosN }) : m === 'cuadros' ? pinta(m, { map: cuadros }) : m === 'alfombra' ? pinta(m, { map: alfombra }) : QUE[m] ? pinta(m) : (() => { const q = materia(m, new THREE.Color(1, 1, 1), tono, { junta: 1, vertexColors: true, gira: 1, alto: 1 }); q.defines = { ...q.defines, LUZ_V: '' }; return q; })();
  const mallas = []; let de = 0; grupo.name = 'iglesia_cosas';
  for (const r of J.mallas) {
    let g = new THREE.BufferGeometry(); if (r.puestos) copia(g, r, J.moldes, bin);
    else {
      const q = new Uint16Array(bin, r.p, r.n * 4), P = new Float32Array(r.n * 3), c8 = new Uint8Array(bin, r.c, r.n * 4); for (let i = 0; i < r.n; i++) for (let e = 0; e < 3; e++) P[i * 3 + e] = r.lo[e] + q[i * 4 + e] / 65535 * r.tam[e];
      const N = new THREE.BufferAttribute(new Int8Array(bin, r.no, r.n * 4), 4, true); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', N); if (r.uv !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, r.uv, r.n * 2), 2)); g.setIndex(new THREE.BufferAttribute(r.n > 65535 ? new Uint32Array(bin, r.i, r.ni) : new Uint16Array(bin, r.i, r.ni), 1));
      if (QUE[r.m]) g.setAttribute('tinte', new THREE.BufferAttribute(c8, 4, true)); else { g.setAttribute('giro', N); g = conDatos(g, new THREE.Color(1, 1, 1), tono, 1, r.m); const k = g.attributes.color.array; for (let i = 0; i < r.n; i++) for (let e = 0; e < 3; e++) k[i * 4 + e] = (c8[i * 4 + e] / 255) ** 2 * 65535; }
    }
    const luces = new Uint8Array(LU), v = MOMENTOS.map((_, k) => { const a = new Uint8Array(r.n * 4); for (let e = 0; e < 3; e++) for (let i = 0, o = de + (k * 3 + e) * r.n; i < r.n; i++) a[i * 4 + e] = luces[o + i]; return new THREE.BufferAttribute(a, 4, true); }); g.setAttribute('luzv', v[1]); de += r.n * 12; // la luz: cuatro momentos, uno atras del otro
    const o = new THREE.Mesh(g, mat(r.m)); o.name = `iglesia__${r.zona}_${r.m}`; o.castShadow = o.receiveShadow = true; grupo.add(o); mallas.push([g, v]);
  }
  const L = Float32Array.from(J.llamas.flat()), nl = J.llamas.length, todas = llamas(J.llamas), sola = llamas([J.velas.find(w => w[3]).slice(0, 3)]); sola.material.uniforms.fuerza.value = .5; grupo.add(todas, sola); let noche = false, cuando = 0; const d2 = new Float32Array(nl), usa = new Uint8Array(nl);
  return {
    grupo, llamas: todas,
    momento(id) { const k = MOMENTOS.findIndex(m => m.id === id); noche = id === 'noche'; todas.visible = noche; sola.visible = !noche; for (const [g, v] of mallas) g.setAttribute('luzv', v[k]); cuando = 0; },
    // las nueve llamas mas cercanas al que mira son las que le sacan brillo al oro
    cuadro(dt, p) {
      if ((cuando -= dt) > 0) return; cuando = .25; for (let i = 0; i < nl; i++) { d2[i] = (L[i * 3] - p.x) ** 2 + (L[i * 3 + 1] - p.y) ** 2 + (L[i * 3 + 2] - p.z) ** 2; usa[i] = 0; }
      for (let k = 0; k < 9; k++) { const l = aire.uLla[k]; if (!noche) { l.w = 0; continue; } let m = -1; for (let i = 0; i < nl; i++) if (!usa[i] && (m < 0 || d2[i] < d2[m])) m = i; if (m < 0) { l.w = 0; continue; } usa[m] = 1; l.set(L[m * 3], L[m * 3 + 1], L[m * 3 + 2], 1); }
    },
  };
}
