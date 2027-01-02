// Materiales de la plaza: texturas fotografiadas (Poly Haven, CC0) proyectadas en metros reales, sin UV.
// Cada textura son dos imagenes: _c = color; _n = normal en rojo y verde, relieve (altura) en azul.
import { SITIO } from '../rutas.js';
import * as THREE from '../lib/three.js';
import { fundido, TRAMA } from './detalle.js';
import { REDONDO } from '../../mundo/ciudad/cantos.js';
import { PASO_DIBUJO, MEDIO_DIBUJO } from '../../mundo/ciudad/casas.js';

// m = metros que cubre una repeticion; p = color promedio lineal de la foto
const T = {
  revoque: { m: 2.2, p: [.1712, .1012, .0412] }, cal: { m: 2.0, p: [.5038, .4983, .4622] }, roto: { m: 2.6, p: [.3069, .2362, .1782] },
  ladrillo: { m: 2.0, p: [.2313, .1333, .0864] }, muro: { m: 2.6, p: [.246, .1339, .0778] }, teja: { m: 2.4, p: [.3156, .0847, .023] },
  baldosa: { m: 1.8, p: [.13, .0875, .063] }, vereda: { m: 1.6, p: [.1134, .0516, .0276] }, terron: { m: 1.3, p: [.1957, .1198, .0547] },
  tierra: { m: 1.3, p: [.1145, .0947, .0713] }, piedra: { m: 2.6, p: [.2854, .233, .1518] }, huella: { m: 3.2, p: [.2, .2, .2] },
  pasto: { m: 2.0, p: [.0795, .0456, .0055] }, tabla: { m: 1.6, p: [.1228, .0899, .0609] }, losa: { m: 2.6, p: [.1969, .1368, .083] }, paja: { m: 1.5, p: [.2797, .1916, .0740] },
};
const g8 = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
const cache = {}; let avisa = () => { }, aniso = 8;
export const alCargar = (f, a) => { avisa = f; aniso = a; };
// TextureLoader usa <img>, que en un worker no existe. createImageBitmap ademas decodifica la foto fuera de este hilo
const BAJAN = new Set(); export function cargaTextura(url, gris) { const p = trae(url, gris), fuera = () => BAJAN.delete(p); BAJAN.add(p); p.then(fuera, fuera); return p; }
export async function fotosListas() { while (BAJAN.size) await Promise.allSettled([...BAJAN]); } // espera a todas las que se hayan pedido hasta ahora
async function trae(url, gris) { // gris: un solo canal (o los tres, con 'color'), sin dar vuelta y sin mipmaps
  const r = await fetch(url); if (!r.ok) throw new Error(url + ': HTTP ' + r.status); const t = new THREE.Texture(await createImageBitmap(await r.blob(), { imageOrientation: gris ? 'none' : 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; if (gris) { if (gris !== 'color') t.format = THREE.RedFormat; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.needsUpdate = true; return t;
}
export function tex(k, q) { // arranca con el color promedio y se reemplaza cuando llega la foto
  const id = k + q; if (cache[id]) return cache[id];
  const c = new OffscreenCanvas(4, 4), x = c.getContext('2d'), p = T[k].p; x.fillStyle = q === '_c' ? `rgb(${p.map(g8)})` : 'rgb(128,128,128)'; x.fillRect(0, 0, 4, 4);
  const u = { value: new THREE.CanvasTexture(c) }; if (q === '_c') u.value.colorSpace = THREE.SRGBColorSpace;
  cargaTextura(`${SITIO}recursos/tex/${id}.jpg`).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (q === '_c') t.colorSpace = THREE.SRGBColorSpace; u.value = t; avisa(); }).catch(() => console.warn('falta textura', id));
  return cache[id] = u;
}

// Ruido precalculado: 1024x1024, se repite cada 32 unidades. R = 5 octavas, G = 3 octavas, B = 1 octava.
// Antes se calculaba en cada pixel y las placas en Windows tardaban minutos en compilarlo.
export const tRuido = { value: null }; export let leeRuido, tablaRuido; // leeRuido: lo mismo que fbm() en la placa (con c = 1, que fb3()), para plantar donde el piso dice que hay pasto. tablaRuido: sus partes, para recorrer una imagen entera: d[(donde(y) * N + donde(x)) * 4] / 255
{
  const N = 1024, L = 32, d = new Uint8Array(N * N * 4), H = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483629) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
  const oct = []; for (let o = 0; o < 5; o++) { const c = L << o, t = new Float32Array(c * c); for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) t[y * c + x] = H(x, y, o + 1); oct.push([c, t]); }
  const F = new Float32Array(N * N * 5); for (let o = 0; o < 5; o++) { const [c, t] = oct[o], k = c / N; const X = new Int32Array(N), U_ = new Float32Array(N); for (let x = 0; x < N; x++) { const f = (x + .5) * k; X[x] = f | 0; const r = f - X[x]; U_[x] = r * r * (3 - 2 * r); }
    for (let y = 0; y < N; y++) { const a = X[y] * c, b = (X[y] + 1) % c * c, v = U_[y]; for (let x = 0; x < N; x++) { const q = X[x], w = (q + 1) % c, u = U_[x], s = t[a + q] + (t[a + w] - t[a + q]) * u, i = t[b + q] + (t[b + w] - t[b + q]) * u; F[(y * N + x) * 5 + o] = s + (i - s) * v; } } }
  for (let i = 0; i < N * N; i++) { const p = i * 5, a = F[p], b = F[p + 1], c = F[p + 2]; d[i * 4] = 255 * (a * .5 + b * .25 + c * .125 + F[p + 3] * .0625 + F[p + 4] * .03125); d[i * 4 + 1] = 255 * (a * .5 + b * .25 + c * .13); d[i * 4 + 2] = 255 * a; d[i * 4 + 3] = 255; }
  tablaRuido = { d, donde: v => ((Math.floor(v * 32) % N) + N) % N, N }; leeRuido = (x, y, c = 0) => d[((((Math.floor(y * 32) % N) + N) % N) * N + ((Math.floor(x * 32) % N) + N) % N) * 4 + c] / 255;
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; tRuido.value = t;
}
// ---------- uniformes que comparten todos ----------
const vacia = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType); vacia.needsUpdate = true;
const hueco = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); hueco.needsUpdate = true;
export const U = {
  barro: { value: .45 }, cierto: { value: 0 }, t: { value: 0 }, sol: { value: new THREE.Vector3(0, 1, 0) }, solC: { value: new THREE.Color() }, lAb: { value: new THREE.Color(.3, .31, .33) },
  tAlt: { value: vacia }, tHue: { value: vacia }, uHue: { value: new THREE.Vector4() }, tVel: { value: vacia }, // tHue, uHue: las huellas en vivo (huellas.js): el centro, hasta donde llega y uno sobre el lado
  uMano: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uPared: { value: new Uint32Array(96) }, vela: { value: 0 }, fiesta: { value: 0 }, uEspejo: { value: 1 }, tRuido, tFar: { value: null }, uFar: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
  tAirA: { value: hueco }, tAirD: { value: hueco }, airO: { value: new THREE.Vector3() }, airT: { value: new THREE.Vector3(1, 1, 1) }, airN: { value: new THREE.Vector3(2, 2, 2) }, uPul: { value: new THREE.Vector4(0, 1, 1, 1) }, uLla: { value: Array.from({ length: 9 }, () => new THREE.Vector4()) }, // la pulperia: luz en el aire, prendida o no, maximos y parpadeo, y donde esta cada llama
  tLuz: { value: vacia }, tLuzP: { value: vacia }, tSon: { value: vacia }, kLuz: { value: 0 }, lTop: { value: new THREE.Vector2(1, 1) }, tOlaA: { value: vacia }, tOlaB: { value: vacia }, tEsp: { value: vacia }, uEsp: { value: new THREE.Vector4() }, /* la espuma alrededor de lo que toca el agua (mundo/playa/espuma.js) */ uAni: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uAniC: { value: new THREE.Vector4(0, 0, 0, 0) }, /* los anillos del que anda por el agua, en mundo/playa/rio.js */ // la luz horneada del momento: paredes, piso y sondas en el aire; si ya llego, y el valor maximo de cada una. lAb: la luz de cielo a campo abierto
};
// lo que sale del panel de ajustes: hasta donde se ve el relieve del suelo, y desde y hasta donde las plantas son una foto
Object.assign(U, { uRel: { value: 20 }, uFoto: { value: new THREE.Vector2(112, 1100) } });
// los faroles que hacen sombra (faroles.js): cuantos a la vez, puntos por lado de cada cuadrado, desde y hasta donde, y el margen para que un cuadrado no lea del vecino
export const FAROLES = { N: 4, LADO: 256, CERCA: .12, LEJOS: 12.5, BORDE: 1 + 10 / 256 };
export const AREA = 720, CENTRO = [0, -10], AREAV = 440, CENTROV = [0, -10], NV = 512;

export const RUIDO = `
uniform sampler2D tRuido;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
#define vn(p) textureLod(tRuido,(p)*.03125,0.).b
#define fbm(p) texture2D(tRuido,(p)*.03125).r
#define fb3(p) texture2D(tRuido,(p)*.03125).g
// Adentro de un "si", fbm y fb3 no sirven: para saber cuanto cubre el pixel la placa los compara con el de al lado, y por eso los calcula siempre, tambien donde no hacen falta.
// Este recibe esa medida hecha (x, y: cuanto cambia p de un pixel al otro), y ahi si se lo saltea. r: fbm, g: fb3
#define ruidoCon(p,x,y) textureGrad(tRuido,(p)*.03125,(x)*.03125,(y)*.03125)
`;

// la placa admite 16 texturas por material, y el piso las usa todas. Una es la tablita con que three.js calcula el brillo (dfgLUT): aca se la cambia por la cuenta aproximada de Karis, y queda lugar para la sombra de los faroles
const sinTabla = s => s.replace('uniform sampler2D dfgLUT;', 'vec2 brillo(float r,float v){vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);return vec2(-1.04,1.04)*(min(q.x*q.x,exp2(-9.28*v))*q.x+q.y)+q.zw;}').replace(/texture2D\( dfgLUT, vec2\( ([\w.]+), (\w+) \) \)\.rg/g, 'brillo($1,$2)');
const F = x => x.toFixed(6);
// ---------- la luz de los faroles ----------
const PARPA = 'float parpa(float f){float a=t*6.+f*371.;return .80+.26*vn(vec2(a,f*57.))+.10*sin(a*2.3+3.*vn(vec2(a*.6,f)));}';
const LLAMA = `vec3 llama(vec3 B){if(vela>0.)B.r=mix(B.r,max(B.r,(B.g-lAb.g)*2.17),smoothstep(.62,.9,B.r/lTop.x));return B;} // cerca de un farol la luz guardada se corta: el rojo pasa del tope y el verde no, y quedaba un halo verdoso. La llama tiene siempre el mismo rojo por cada verde, asi que se lo repone`;
const VELAS = `// si la luz del farol de mano i llega hasta v (metros al costado del farol) sin cruzar una pared. uPared: 64 rumbos por farol, un byte cada uno (hastaPared, en visor.js). Se miran los dos rumbos vecinos, y eso ablanda el borde
float corte(int q,float h){float m=float(uPared[q>>4][(q>>2)&3]>>uint((q&3)*8)&255u)*${F(9.6 / 255)};return 1.-smoothstep(m+.22,m+.5,h);}
float pared(int i,vec2 v){float a=atan(v.y,v.x)*10.185916+64.,k=floor(a),h=length(v);return mix(corte(i*64+(int(k)&63),h),corte(i*64+(int(k)+1&63),h),a-k);}
// las dos velas mas cercanas a cada punto, guardadas en una textura
vec3 velas(vec3 p,vec3 n,bool fijas){float e=0.;if(vela>0.){vec2 u=(p.xz+n.xz*.25-vec2(${CENTROV[0]}.,${CENTROV[1]}.))/${AREAV}.+.5;if(fijas&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)for(int i=0;i<2;i++){vec4 l=textureLod(tVel,vec2(u.x,(clamp(u.y,.002,.998)+float(i))*.5),0.);if(l.w>0.){
 vec3 d=l.xyz-p;float r=dot(d,d),w=max(0.,1.-r/150.),som=1.;if(r<60.)for(int j=0;j<${FAROLES.N};j++)if(uFar[j].w>0.&&uFar[j].w<1.5&&dot(l.xyz-uFar[j].xyz,l.xyz-uFar[j].xyz)<.05)som=mix(1.,tapa(j,p,.12),uFar[j].w*min(1.,(60.-r)*.05));
 e+=w*w*(som*max(dot(n,d)/sqrt(r+1e-4)*.88+.12,0.)/(r*.55+.42)+.42/(r*.6+2.6)*(.4+.6*som))*parpa(l.w);}}
  // los seis faroles de mano mas cercanos a la camara. w: su parpadeo, mas 1 y su lugar en uFar si hace sombra
  for(int i=0;i<6;i++){vec4 l=uMano[i];if(l.w<=0.)break;vec3 d=l.xyz-p;float r=dot(d,d);if(r>90.)continue;float w=(1.-r/90.)*sqrt(pared(i,-d.xz)),som=1.;if(w<=0.)continue;int j=int(l.w)-1;if(j>=0&&r<60.)som=mix(1.,tapa(j,p,.06),(uFar[j].w-2.)*min(1.,(60.-r)*.05));e+=w*w*(som*max(dot(n,d)/sqrt(r+1e-4)*.8+.2,0.)/(r*.7+.35)+.25/(r*.6+1.8)*(.4+.6*som))*parpa(fract(l.w));}}
 float f=0.;if(fiesta>0.){float x=smoothstep(-66.,-61.,p.x)*(1.-smoothstep(-1.,4.,p.x));for(int i=0;i<3;i++){vec2 c=i==0?vec2(6.95,-150.72):i==1?vec2(11.35,-151.6):vec2(.7,-150.9);vec2 d=c-p.yz;float r=dot(d,d)+.05;f+=x*max((n.y*d.x+n.z*d.y)/sqrt(r)*.85+.15,0.)/sqrt(r)*exp(-r*.003)*.40;}
 f*=.9+.12*vn(vec2(p.x*.9,t*5.));}
 return vec3(1.,.46,.135)*(e*vela+f*fiesta*vela);}`;
// lo mismo, para el pasto (mundo/oeste/pasto.js), que calcula su luz en cada punta de la hoja: no mira que hay entre el farol y la hoja. Hacen falta RUIDO, t, lAb y lTop
export const FAROL_EN_PUNTA = `uniform float vela,fiesta;uniform vec4 uMano[6],uFar[${FAROLES.N}];uniform highp uvec4 uPared[24];uniform sampler2D tVel;float tapa(int j,vec3 p,float aire){return 1.;}
${PARPA}
${LLAMA}
${VELAS}`;
const COMUN = `
varying vec3 wP;uniform float barro,cierto,t,vela,fiesta;uniform vec3 sol,solC,lAb;uniform vec4 uMano[6],uFar[${FAROLES.N}];uniform highp uvec4 uPared[24];uniform highp sampler2DShadow tFar;uniform sampler2D tAlt,tVel;${RUIDO}
uniform float kLuz;uniform vec2 lTop;
#ifdef HORNO
varying vec2 vHorno;uniform sampler2D tLuz;
#ifdef OTRA
varying vec3 vOtra;
#endif
#ifdef TOPES
flat varying float vTope;varying vec3 vDib;
#endif
#elif defined(HORNO_PISO)
uniform sampler2D tLuzP;
#else
varying vec4 vSonA;varying vec3 vSonD;uniform highp sampler3D tAirA,tAirD;uniform vec3 airO,airT,airN;uniform vec4 uPul;
#define CON_AIRE
#endif
#ifdef LUZ_V
varying vec3 vLuzV;
#endif
#ifdef CAMPO
varying vec2 vExt; // lo del campo trae en cada punto su alto sobre el piso y cuanto cielo ve
#endif
vec3 nW;float rug,oscuro;
// cuanto cielo ve cada punto: mapa de alturas visto desde arriba, borroneado (P(altura<y) con Chebyshev)
float cielo(vec3 p,vec3 n){vec2 u=(p.xz+n.xz*1.1-vec2(${CENTRO[0]}.,${CENTRO[1]}.))/${AREA}.+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 1.;float y=max(p.y,0.)+.45+max(n.y,0.)*.25,v=0.; // el mapa no baja de cero: en la playa y en el foso, ocho metros mas abajo, todo parecia estar bajo techo
 for(int i=0;i<3;i++){float l=i==0?1.2:i==1?2.8:4.3;vec2 m=textureLod(tAlt,u,l).rg*vec2(8.,64.);float d=m.r-y,s=max(m.g-m.r*m.r,.12);v+=(d>0.?s/(s+d*d):1.)*(i==0?.40:i==1?.36:.24);}return clamp(v,0.,1.);}
${PARPA}
// cuanto deja pasar lo que hay entre el farol j y el punto p (faroles.js): 1, todo. uFar: donde esta y con que fuerza hace sombra, mas 2 si es de mano. aire: a cuanto de lo que tapa empieza la sombra
${LLAMA}
float tapa(int j,vec3 p,float aire){vec3 v=p-uFar[j].xyz,m=abs(v);float z,s,c;vec2 u;if(m.x>=m.y&&m.x>=m.z){z=m.x;s=sign(v.x);c=s>0.?0.:1.;u=vec2(v.z*s,v.y);}else if(m.y>=m.z){z=m.y;s=sign(v.y);c=s>0.?2.:3.;u=vec2(v.x*s,v.z);}else{z=m.z;s=sign(v.z);c=s>0.?4.:5.;u=vec2(-v.x*s,v.y);}
 float d=${F(FAROLES.LEJOS / (FAROLES.LEJOS - FAROLES.CERCA))}-${F(FAROLES.LEJOS * FAROLES.CERCA / (FAROLES.LEJOS - FAROLES.CERCA))}/max(z-aire,${F(FAROLES.CERCA)}),e=0.;u=vec2(c,float(j))+.5+u/z*${F(.5 / FAROLES.BORDE)};
 // la llama detras de los vidrios no es un punto: lejos, el borde es mas blando. Seis lecturas repartidas en redondo, giradas en cada pixel
 float g=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),R=min(.7+z*.55,4.2)*${F(1 / FAROLES.LADO)};
 for(int i=0;i<6;i++){float a=g+float(i)*2.39996;e+=textureGrad(tFar,vec3((u+vec2(cos(a),sin(a))*R*sqrt((float(i)+.5)/6.))/vec2(6.,${FAROLES.N}.),d),vec2(0.),vec2(0.));}return e/6.;}
${VELAS}
// La mugre, igual para todos: una sola textura de ruido leida a varias escalas. p: punto; n: hacia donde mira; k: cuanto (0 a 1); pie: altura sobre el piso o el agua
vec3 mugre(vec3 c,vec3 p,vec3 n,float k,float pie){
 vec2 q=vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);if(abs(n.y)>.7)q=p.xz;float g=fbm(q*.31+5.),m=fbm(q*1.3+17.),f=fb3(q*5.1+3.),lado=1.-smoothstep(.45,.8,abs(n.y));
 c*=mix(1.,.62+.72*g,k);                                                             // manchas grandes
 c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.12,1.06,.96)*1.12,smoothstep(.45,.72,m)*.55*k); // descolorido por el sol
 c*=mix(vec3(1.),vec3(.50,.46,.40),smoothstep(.47,.78,fb3(vec2(q.x*3.7,q.y*.21)+9.))*lado*k*.85); // chorreaduras
 c=mix(c,vec3(.19,.135,.085)*(.7+.6*f),smoothstep(.55,.95,n.y)*smoothstep(.38,.66,m)*.42*k); // polvo en lo que mira para arriba
 c=mix(c,vec3(.115,.078,.045)*(.7+.6*f),(1.-smoothstep(.02,.30+.55*g,pie))*smoothstep(.25,.6,f+.12)*lado*.75*k); // barro salpicado
 return c*mix(1.,.86+.28*f,k);}
// Donde la pared se junta con la calle. La calle es de tierra: el viento y las ruedas la amontonan contra el zocalo, y la lluvia la salpica para arriba. Sin esto la cal limpia terminaba en una raya contra el piso.
// c, n, rg: color, relieve y aspereza de la pared; q: el punto, a lo largo y para arriba; pie: altura sobre el piso. Del color de la tierra del piso (SECA, POLVO y MOJADA, mas abajo)
void zocalo(inout vec3 c,inout vec3 n,inout float rg,vec2 q,float pie,float lado){
 vec2 x=dFdx(q),y=dFdy(q);if(pie>1.5||pie<-.5||lado<.5)return;
 float A=ruidoCon(q*.53+7.,x*.53,y*.53).r,f=ruidoCon(q*2.9+2.,x*2.9,y*2.9).g,g=ruidoCon(q*11.+5.,x*11.,y*11.).g,L=ruidoCon(vec2(q.x*1.9,3.),vec2(x.x*1.9,0.),vec2(y.x*1.9,0.)).g;
 vec3 t=mix(vec3(.078,.052,.032),mix(vec3(.150,.102,.063),vec3(.300,.227,.150),smoothstep(.35,.7,f)),smoothstep(.25,.65,f*.5+A*.6-.25*(barro-.5)))*(.62+.75*g);
 float alto=(.20+.50*smoothstep(.30,.66,A))*(.7+.7*barro),pega=max(1.-smoothstep(alto*.12,alto,pie+(f-.45)*.22+(L-.45)*.24),1.-smoothstep(.03,.17,pie+(f-.45)*.16+(g-.45)*.08)),gota=smoothstep(.0,.10,g+(f-.45)*.7-.60-pie*.26)*(1.-smoothstep(.5,1.5,pie));
 c*=mix(vec3(1.),vec3(.63,.52,.40),(1.-smoothstep(.05,.70+.9*A,pie))*(.55+.45*barro));c=mix(c,t,max(pega*.96,gota*.62));n=normalize(mix(n,vec3((g-.45)*.8,(f-.45)*.8,1.),pega*.7));rg=mix(rg,.96,max(pega,gota*.5));}
// La ropa puesta. p: el punto de la prenda con la persona quieta (en unidades de cada prenda, cerca de medio metro); al: metros sobre los pies. Polvo de la calle que sube desde el ruedo, y sol en los hombros. Sin parches: con la mugre de las paredes parecian manchas de jirafa
vec3 gastada(vec3 c,vec3 p,vec3 n,float al){vec2 q=vec2(p.x*.8+p.z,p.y);float g=fbm(q*.7+5.),f=fb3(q*13.+3.),h=fb3(vec2(q.x*5.,q.y*1.3)+9.),l=dot(c,vec3(.3,.59,.11));
 c*=.90+.20*g;c=mix(c,vec3(l)*1.10+c*.10,smoothstep(.2,.9,n.y)*.16);                       // manchas apenas; los hombros, descoloridos
 float po=1.-smoothstep(-.05,.40+.40*(h-.4),al);po=po*po*.70+(1.-smoothstep(.2,1.1,al))*.07;return mix(c,vec3(.215,.155,.100)*(.75+.5*f),clamp(po*(.55+.9*f),0.,.75));}
vec3 desn(vec3 b,float k){vec2 q=(b.xy*2.-1.)*k;return vec3(q,sqrt(max(1.-dot(q,q),.05)));}`;

// aire: bruma mas densa abajo, teñida del lado del sol
const AIRE = `{vec3 vv=wP-cameraPosition;float L=length(vv),a=max(cameraPosition.y+9.,0.)/26.,b=max(wP.y+9.,0.)/26.,k=abs(b-a)<.002?exp(-a):(exp(-a)-exp(-b))/(b-a);
 float f=1.-exp(-pow(fogDensity*L*(.35+.95*k),1.35));
 #ifdef TOPES
 f*=mix(.1,1.,smoothstep(25.,70.,L)); // adentro no hay bruma: con el ojo abierto en lo oscuro, se veia todo azul
 #elif defined(CON_AIRE)
 if(uPul.x>0.&&all(greaterThan(wP,airO))&&all(lessThan(wP,airO+airT)))f*=mix(.1,1.,smoothstep(25.,70.,L));
 #endif
 float s=pow(max(dot(vv/L,sol),0.),7.);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+solC*s*.22*step(0.,sol.y),f);}`;
const VERT = s => s.replace('#include <common>', '#include <common>\nvarying vec3 wP;flat varying vec3 cN;\n#ifdef HORNO\nvarying vec2 vHorno;\n#ifdef OTRA\nattribute vec4 otra;varying vec3 vOtra;\n#endif\n#ifdef TOPES\nattribute vec4 tope;attribute vec3 dib;uniform vec4 cual;flat varying float vTope;varying vec3 vDib;\n#endif\n#elif !defined(HORNO_PISO)\nvarying vec4 vSonA;varying vec3 vSonD;uniform sampler2D tSon;uniform vec2 lTop;\n#endif\n#ifdef LUZ_V\nattribute vec4 luzv;varying vec3 vLuzV;\n#endif\n#ifdef CAMPO\nattribute vec2 ext;varying vec2 vExt;\n#endif')
  .replace('#include <fog_vertex>', `#include <fog_vertex>\n{vec4 w=vec4(transformed,1.);vec3 n=objectNormal;
  #ifdef USE_INSTANCING
  w=iM*w;n=mat3(iM)*n;
  #endif
  wP=(modelMatrix*w).xyz;cN=normalize(mat3(modelMatrix)*n);}
  #ifdef LUZ_V
  vLuzV=luzv.rgb;
  #endif
  #ifdef CAMPO
  vExt=ext;
  #endif
  #ifdef HORNO
  vHorno=uv;
  #ifdef OTRA
  vOtra=otra.xyz;
  #endif
  #ifdef TOPES
  {float q=dot(tope,cual);q*=q;vTope=q*q;vDib=dib;}
  #endif
  #elif !defined(HORNO_PISO)
  // sondas: luz horneada en 240 x 240 lugares del aire cada 1,25 m y a 4 alturas. Cada una guarda cuanta luz llega (A) y de que lado viene mas (D)
  {vec3 sP=wP+cN*.75;vec2 q=(sP.xz-vec2(-150.,-170.))/300.;vec2 b=smoothstep(vec2(0.),vec2(.03),q)*smoothstep(vec2(0.),vec2(.03),1.-q);q=clamp(q,.0021,.9979)*.25;float y=sP.y,a=y<.35?0.:y<1.7?(y-.35)/1.35:y<4.5?1.+(y-1.7)/2.8:min(2.+(y-4.5)/5.5,3.),i=min(floor(a),2.),r=floor(a+.5);
  vec3 c0=textureLod(tSon,q+vec2(0.,i*.25),0.).rgb,c1=textureLod(tSon,q+vec2(0.,(i+1.)*.25),0.).rgb;vSonA=vec4(mix(c0*c0,c1*c1,a-i)*lTop.y,b.x*b.y*(1.-smoothstep(11.,16.,wP.y))); // la sonda mas alta esta a 10 m: mas arriba vale el cielo abierto. Si no, la cupula de la Catedral tomaba la luz de adentro de la nave
  vSonD=vec3(dot(textureLod(tSon,q+vec2(.25,r*.25),0.).rgb,vec3(.3333)),dot(textureLod(tSon,q+vec2(.5,r*.25),0.).rgb,vec3(.3333)),dot(textureLod(tSon,q+vec2(.75,r*.25),0.).rgb,vec3(.3333)))*4.-2.;}
  #endif`);
// La luz que rebota llega calculada de antes (blender/hornear_luz.py): paredes y piso la leen de su textura, lo demas de las sondas.
// Mientras baja, o lejos de la plaza, se estima con el mapa de alturas
const LUZ = `#include <lights_fragment_end>
 {vec3 B;bool fijas=true;
 #if defined(TOPES)
 if(kLuz>.5){B=(exp2(texture2D(tLuz,vHorno).rgb*8.96867)-1.)*(lTop.x*vTope/500.);fijas=false;} // el Cabildo por dentro: cada cara esta guardada contra su propio maximo (blender/cabildo/hornear.py)
 else B=lAb*.1;
 #elif defined(HORNO)
 if(kLuz>.5){B=texture2D(tLuz,vHorno).rgb;
 #ifdef OTRA
 if(vOtra.z>.001)B=mix(B,textureLod(tLuz,vOtra.xy,0.).rgb,vOtra.z); // en la punta redonda de una casa de la plaza, la luz de las dos paredes: redondas.js
 #endif
 // en lo mas oscuro, y sobre todo de noche bajo los arcos, la luz guardada vale menos de 30 sobre 255, y ahi la compresion de la imagen cambia el color de a saltos: los pilares quedaban con franjas amarillas, azules y rojas. Donde hay tan poca, el color es el del cielo; de dia, el tibio que rebota en la tierra
 vec3 po=vela>0.?lAb/max(dot(lAb,vec3(.3,.59,.11)),1e-5):vec3(1.20,1.,.76);B=mix(dot(B,vec3(.3,.59,.11))*sqrt(po),B,smoothstep(.05,.17,max(B.r,max(B.g,B.b))));B=llama(B*B*lTop.x);fijas=false;}
 else B=lAb*(.25+.75*cielo(wP,nW))*(.85+.2*nW.y);
 #elif defined(HORNO_PISO)
 #ifdef CAMPO
 vec2 pH=wP.xz+nW.xz*2.;bool techo=vExt.x>2.&&nW.y>.6; // una pared toma la luz del piso que tiene adelante, no la de abajo de la casa; un techo, la del cielo abierto
 #else
 vec2 pH=wP.xz;const bool techo=false;
 #endif
 vec2 uH=(pH-vec2(${CENTRO[0]}.,${CENTRO[1]}.))/${AREA}.+.5;if(!techo&&kLuz>.5&&uH.x>.002&&uH.y>.002&&uH.x<.998&&uH.y<.998){B=texture2D(tLuzP,uH).rgb;
 #ifdef CAMPO
 // el canto de una moldura mira a lo largo de la pared: a los costados tiene la calle de un lado y la casa del otro. Vale la calle
 vec2 la=(abs(nW.x)+abs(nW.z)>.2?normalize(vec2(-nW.z,nW.x)):vec2(1.,0.))*(1.7/${AREA}.);B=max(B,.85*max(textureLod(tLuzP,uH+la,0.).rgb,textureLod(tLuzP,uH-la,0.).rgb));
 if(nW.y<-.5){la=la.yx;B=max(B,.85*max(textureLod(tLuzP,uH+la,0.).rgb,textureLod(tLuzP,uH-la,0.).rgb));} // lo que mira para abajo (la panza de una cornisa) no sabe de que lado esta la calle: se busca en los cuatro
 #endif
 B=llama(B*B*lTop.x);fijas=false;}
 else B=lAb;
 #ifdef CAMPO
 B*=vExt.y*(.74+.30*nW.y);B+=solC*(.318*.6*max(sol.y,0.)*(.5-.5*nW.y)*vExt.y)*vec3(.24,.17,.10); // el sol que rebota en la tierra de la calle: tibio, y sobre todo en lo que mira para abajo
 B+=solC*((fijas?.318:.22)*.45*max(-dot(nW.xz,sol.xz),0.)*smoothstep(.04,.3,sol.y)*(1.-vExt.y)*smoothstep(.2,.45,vExt.y))*vec3(1.,.88,.68); // en la calle, la fachada que le da la espalda al sol tiene enfrente otra que lo recibe de lleno, y le devuelve una luz tibia
 if(nW.y<-.5)B+=solC*(.318*.09*smoothstep(.02,.2,sol.y)*vExt.y)*vec3(1.,.90,.72); // y el que rebota en la pared blanca de al lado: sin eso, abajo de cada cornisa habia una raya negra
 B=mix(B,dot(B,vec3(.3,.5,.2))*vec3(2.1,1.62,1.13),.8*smoothstep(.55,.25,vExt.y)); // bajo techo la luz llega rebotada en el ladrillo y la cal, no directo del cielo
 #endif
 #else
 B=kLuz>.5&&vSonA.w>.999?vec3(0.):lAb*(.25+.75*cielo(wP,nW))*(.8+.3*nW.y);if(kLuz>.5)B=mix(B,vSonA.rgb*max(1.+dot(nW,vSonD),.12),vSonA.w);
 // adentro de la pulperia la luz del aire es otra, mucho mas fina
 if(uPul.x>0.){vec3 q=(wP+nW*(airT.x/(airN.x-1.)*.4)-airO)/airT; // un poco hacia afuera: si no, se colaba la luz del otro lado de la pared
 if(q.x>0.&&q.y>-.1&&q.z>0.&&q.x<1.&&q.y<1.&&q.z<1.){vec2 bo=((1.-q.xz)*airT.xz-.60)/.35;float k=smoothstep(0.,1.,min(bo.x,bo.y));q=(clamp(q,0.,1.)*(airN-1.)+.5)/airN;vec3 a=textureLod(tAirA,q,0.).rgb,d=textureLod(tAirD,q,0.).rgb*4.-2.;float l=length(d),r=min(l*.5,.96),e=1.+2.*r,f=(1.-r)/(1.+r);B=mix(B,a*a*uPul.y*uPul.w*(f+(1.-f)*(e+1.)*pow(max(.5+.5*dot(nW,d)/max(l,1e-4),0.),e)),k);if(k>.5)fijas=false;}} // cuanto le toca a una cara segun para donde mira: con la cuenta derecha (1+n.d), lo que da la espalda a una ventana quedaba negro
 #ifdef LUZ_V
 B=vLuzV*vLuzV*uPul.z*uPul.w;fijas=false;
 #endif
 #endif
 vec3 nC=inverseTransformDirection(normalize(nonPerturbedNormal),viewMatrix);if(dot(nC,nW)<0.)nC=-nC;
 // la luz calculada de antes ya trae sumados los faroles de la calle: donde alguien tapa uno, se le resta lo suyo, con la misma cuenta que solea() en hornear_luz.py (ahi es .612: lo que falta queda como rebote)
 #if defined(HORNO)||defined(HORNO_PISO)
 if(!fijas&&vela>0.){vec3 q=B;for(int j=0;j<${FAROLES.N};j++){float k=uFar[j].w;if(k<=0.||k>1.5)continue;vec3 d=uFar[j].xyz-wP;float r=dot(d,d),c=dot(nC,d)/sqrt(r+1e-4);if(r>150.||c<=0.)continue;float w=1.-r/150.,a=k*w*w*c/(r*.55+.35)*.52;if(a*.46<.03*B.g)continue;q-=(1.-tapa(j,wP+nC*.02,.02))*a*vec3(1.,.46,.135);}B=max(q,min(B,lAb*.55));}
 #endif
 // el relieve de la textura tambien recibe distinto segun para donde mira
B*=clamp(1.+.55*(nW.y-nC.y),.5,1.5)*mix(1.,oscuro,.75);
 float cu=clamp(dot(B,vec3(.3333))/max(dot(lAb,vec3(.3333)),1e-5),0.,1.);reflectedLight.indirectDiffuse=diffuseColor.rgb*B;reflectedLight.indirectSpecular*=cu*cu;
 reflectedLight.directDiffuse+=diffuseColor.rgb*velas(wP,nW,fijas)*.32;}`;

// ---------- edificios ----------
// tipo: cal (revoque pintado que se descascara), foto (la textura tal cual, teñida), liso
const CLASE = {
  cal: ['cal'], cal_rosa: ['cal'], cal_ocre: ['cal'], cal_gris: ['cal'], cal_cupula: ['cal'], franja: ['cal'], cal_interior: ['cal', 1],
  ladrillo: ['foto', 'ladrillo', .30, 1.5], ladrillo_fuerte: ['foto', 'muro', .6, 1.5], teja: ['foto', 'teja', .35, 1.5], bovedilla: ['foto', 'baldosa', .8, 1.2],
  tapia: ['foto', 'revoque', .55, 1.8], azotea: ['foto', 'baldosa', .55, 1.2], losa: ['foto', 'losa', .75, 1.2], tosca: ['foto', 'losa', .8, 1.9], vereda: ['foto', 'vereda', .45, 1.4],
  madera: ['foto', 'tabla', .75, 1.2], madera_verde: ['foto', 'tabla', .92, 1.2], madera_azul: ['foto', 'tabla', .92, 1.2], paja: ['foto', 'tabla', .9, 1.6], quincha: ['foto', 'paja', .55, 2.2],
};
const ASPERO = { hierro: .5, bronce: .4, urna: .42, vidrio: .06, ventana_luz: .5, tela: .95, tela_azul: .95 };
// Los edificios de la plaza eran 74 materiales que solo cambiaban en el color, en cuanto revoque se les cayo y en el tono de "que es dato". Eso va escrito en cada punto (extra.junta), asi los que son de la misma clase
// comparten material y juntar.js los dibuja de una vez. claseDe: que dos nombres dan el mismo material.   dato: [tono, ruina y si esta afuera]
export const claseDe = n => (CLASE[n]?.[0] === 'cal' ? 'cal' : (CLASE[n] || ['liso']).join()) + (ASPERO[n] ?? .92) + (/bronce|hierro/.test(n) ? n : '') + (/tela|cabo|cuero|paja/.test(n) ? 's' : '') + (/^(ventana_luz|hoja|tosca)$/.test(n) ? n : '');
export const CORRE_MAX = 1024; // metros: hasta cuanto se corre el dibujo de una pared de la plaza, que viaja en giro.w (redondas.js)
export function conDatos(g, color, tono, ruina, n) {
  const q = new THREE.BufferGeometry(), nv = g.attributes.position.count, C = new Uint16Array(nv * 4), D = new Uint8Array(nv * 4), t = new THREE.Color(tono), c = [color.r, color.g, color.b, 1].map(v => Math.round(Math.min(1, v) * 65535)), d = [t.r, t.g, t.b, ruina * .49 + (CLASE[n]?.[1] === 1 ? 0 : .5)].map(v => Math.round(v * 255));
  for (let i = 0; i < nv; i++) { C.set(c, i * 4); D.set(d, i * 4); } for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); q.setAttribute('dato', new THREE.BufferAttribute(D, 4, true)); q.setIndex(g.index); return q;
}
// suelto: para lo que se mueve. La foto, la mugre y el relieve se miden desde el objeto y giran con el. Sin esto se miden desde el mundo, que sirve para una pared pero no para una carreta: andaba, y la madera quedaba
//   quieta en el lugar, como vista a traves de un agujero. El numero corre el dibujo, asi dos carretas no tienen las mismas manchas.   eje: es una rueda, con el eje a esa altura: el barro va en toda la llanta.   alto: no toca el piso, va sin barro
// seguida: son pedazos repetidos de una misma pared, y el dibujo pasa de uno al otro sin cortarse.   gira: la pared esta torcida (mundo/ciudad/torcer.js). El dibujo del revoque se acomoda con la cara original, y la luz, con la torcida, que viene en el atributo giro.   canto: los bordes van redondos (mundo/ciudad/cantos.js), y trae a que distancia quedan, en el atributo borde
// torre: [x, z, radio, angulo]. Una pared redonda (mundo/oeste/palomar.js): el dibujo la va rodeando. Desde ese angulo sale para los dos lados, asi del otro lado se encuentra con el mismo dibujo y no queda un corte. En las molduras acompaña la curva. Va con gira
export function materia(nombre, base, tono, extra, horno) { // horno: el modelo trae el uv de las sombritas horneadas
  const [cl, a, mezcla = 0, fuerza = 1] = CLASE[nombre] || ['liso'];
  const m = new THREE.MeshStandardMaterial({ color: base, roughness: ASPERO[nombre] ?? .92, metalness: nombre === 'bronce' ? .75 : nombre === 'hierro' ? .35 : 0, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  if (extra) { const { flota, campo, ruina, junta, suelto, eje, alto, gira, canto, torre, seguida, ...x } = extra; Object.assign(m, x); if (campo) m.defines = { ...m.defines, CAMPO: '', HORNO_PISO: '' }; } if (horno) m.defines = { ...m.defines, HORNO: '', ...(extra?.gira && extra.junta ? { OTRA: '' } : {}), ...(horno.cual ? { TOPES: '' } : {}) };
  if (nombre === 'ventana_luz') m.emissive.set('#ff9a3d');
  if (nombre === 'hoja' || nombre === 'junco') sinContacto(m);
  const hoja = nombre === 'hoja', P = k => `vec3(${T[k].p.join(',')})`, M = k => T[k].m.toFixed(2), en = (...l) => l.includes(a) ? 1 : 0;
  const gira = !!extra?.gira, deLaPlaza = gira && !!extra?.junta, corrido = deLaPlaza || !!extra?.campo && !extra?.suelto && cl !== 'liso', canto = !!extra?.canto, torre = extra?.torre, suelto = !!extra?.suelto, eje = extra?.eje?.toFixed(3), P_ = suelto ? 'lP' : 'wP', pie = extra?.campo ? 'vExt.x' : eje ? `${eje}-length(lP.xy-vec2(0.,${eje}))` : extra?.flota || extra?.alto ? '9.' : `${P_}.y<-.6?9.:${P_}.y`; m.userData.fija = !suelto; // fija: pruebas/quietos.mjs avisa si la lleva algo que se mueve
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tono: { value: new THREE.Color(tono) } }, suelto ? { corre: { value: new THREE.Vector3(7.3, 0, 3.1).multiplyScalar(extra.suelto) } } : null, torre ? { torre: { value: new THREE.Vector4(...torre) } } : null, horno?.tLuz ? horno : null);
    if (cl === 'cal') Object.assign(s.uniforms, { afuera: { value: a === 1 ? 0 : 1 }, ruina: { value: extra?.ruina ?? 1 }, a1: tex('revoque', '_c'), b1: tex('revoque', '_n'), a2: tex('cal', '_c'), b2: tex('cal', '_n'), a3: tex('roto', '_c'), b3: tex('roto', '_n') });
    if (cl === 'foto') Object.assign(s.uniforms, { a1: tex(a, '_c'), b1: tex(a, '_n'), fP: { value: new THREE.Vector3(...T[a].p) }, fK: { value: new THREE.Vector4(T[a].m, mezcla, fuerza, en('ladrillo', 'muro') ? .5 : .43) }, fT: { value: new THREE.Vector4(en('ladrillo', 'muro'), en('teja'), en('vereda', 'losa', 'baldosa'), en('ladrillo', 'muro', 'baldosa', 'vereda', 'revoque', 'losa')) } });
    // ancla: el dibujo de la pared se mide desde el pie del modelo, y las caras casi derechas se enderezan. A 3.000 m del origen, el redondeo de la direccion de una cara corria el dibujo varios metros, y cada pedazo de pared salia con otro: parches cuadrados
    s.vertexShader = VERT(s.vertexShader).replace('#include <common>', '#include <common>\nflat varying vec3 vAn;').replace('#include <fog_vertex>', `#include <fog_vertex>
    vAn=vec3(0.);
    #ifdef USE_INSTANCING
    vAn=${extra?.seguida ? 'vec3(0.)' : 'instanceMatrix[3].xyz'};{vec3 n=objectNormal,k=step(vec3(.965),abs(n));if(k.x+k.y+k.z>0.)n=sign(n)*k;cN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*n);}
    #endif`); fundido(s); if (corrido) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nflat varying float vCorre;').replace('#include <fog_vertex>', `#include <fog_vertex>\n${deLaPlaza ? `vCorre=giro.w*${CORRE_MAX}.;` : ''}`).replace('vExt=ext;', `vExt=ext;vCorre=0.;if(ext.y>=2.){float k=floor(ext.y*.5);vExt.y-=k*2.;vCorre=(k-${MEDIO_DIBUJO}.)*${PASO_DIBUJO};}`); // el revoque de una casa da la vuelta a la esquina sin cortarse: sigueElDibujo(), en mundo/ciudad/casas.js
    if (suelto) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lP;flat varying vec3 cL;flat varying mat3 giro;').replace('#include <fog_vertex>', `#include <fog_vertex>
    {mat3 g=mat3(modelMatrix);
    #ifdef USE_INSTANCING
    g=g*mat3(instanceMatrix);
    #endif
    vec3 e=vec3(length(g[0]),length(g[1]),length(g[2]));lP=transformed*e;cL=normalize(objectNormal/e);giro=mat3(g[0]/e.x,g[1]/e.y,g[2]/e.z);}`); // en metros, aunque el objeto este agrandado
    if (gira || canto) s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vGi;${gira ? `attribute vec${deLaPlaza ? 4 : 3} giro;` : ''}${canto ? 'attribute vec4 borde;varying vec4 vBo;flat varying vec3 vCo;' : ''}`).replace('#include <fog_vertex>', `#include <fog_vertex>
    vGi=${gira ? 'giro.xyz' : 'objectNormal'};${canto ? 'vBo=borde;vCo=vec3(1.,0.,0.);' : ''}
    #ifdef USE_INSTANCING
    vGi=mat3(instanceMatrix)*vGi;${canto ? 'vCo=normalize(instanceMatrix[0].xyz);' : ''}
    #endif`);
    // three separa de la pared el punto donde se fija si hay sombra, hacia donde mira normal. En una punta redonda, medio arco lo separaba para el lado de la sombra: el sol se cortaba de golpe en el filo, como si fuera recta
    if (gira) s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', `{vec3 g=giro.xyz;
    #ifdef USE_INSTANCING
    g=mat3(instanceMatrix)*g;
    #endif
    transformedNormal=normalMatrix*g;}
    #include <shadowmap_vertex>`);
    const junta = !!extra?.junta; if (junta) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 dato;flat varying vec4 vDato;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvDato=dato;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      flat varying vec3 cN,vAn;${corrido ? 'flat varying float vCorre;' : ''}${suelto ? 'varying vec3 lP;flat varying vec3 cL;flat varying mat3 giro;uniform vec3 corre;' : ''}${junta ? 'flat varying vec4 vDato;vec3 tono;float afuera,ruina;' : 'uniform vec3 tono;'}${COMUN}${gira || canto ? 'varying vec3 vGi;' : ''}${canto ? REDONDO : ''}${torre ? 'uniform vec4 torre;' : ''}
      ${cl === 'cal' ? (junta ? '' : 'uniform float afuera,ruina;') + 'uniform sampler2D a1,b1,a2,b2,a3,b3;' : cl === 'foto' ? 'uniform sampler2D a1,b1;uniform vec3 fP;uniform vec4 fK,fT;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${junta ? 'tono=vDato.rgb;afuera=step(.4999,vDato.a);ruina=(vDato.a-.5*afuera)/.49;' : ''}vec3 cara=normalize(${suelto ? 'cL' : 'cN'})*(gl_FrontFacing?1.:-1.);vec3 ta=abs(cara.y)>.985?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),cara)),bi=cross(cara,ta);${suelto ? 'vec3 dP=lP+corre;vec2 q=vec2(dot(dP,ta),dot(dP,bi));' : 'vec3 dP=wP;vec2 q=vec2(dot(wP-vAn,ta),dot(wP-vAn,bi))+fract(vAn.xz*.137)*40.;' + (corrido ? 'q.x+=vCorre;' : '')}
      #ifdef TOPES
      if(vDib.z>.5){ta=vDib.z>1.5?vec3(-1.,0.,0.):vec3(0.,0.,-1.);bi=cross(cara,ta);q=vDib.xy;} // una boveda: el dibujo sigue la curva
      #endif
      ${torre ? '{vec2 d=wP.xz-torre.xy;float a=atan(d.x,d.y)-torre.w;a-=6.2831853*floor(a/6.2831853+.5);if(a<0.)ta=-ta;q=vec2(abs(a)*torre.z,wP.y-clamp(normalize(vGi).y*4.,-1.,1.)*(length(d)-torre.z));}' : ''}
      vec3 nt=vec3(0.,0.,1.);float h=.5;rug=roughness;oscuro=1.;const float flota=${extra?.flota ? '1.' : '0.'};float pie=${pie};const vec3 deCara=vec3(1.,${eje ? '0.' : '1.'},1.);
      ${cl === 'cal' ? `
      vec3 pint=diffuseColor.rgb;vec2 u1=q/${M('revoque')},u2=q/${M('cal')}+.37,u3=q/${M('roto')}+.11;
      vec3 c1=texture2D(a1,u1).rgb,k1=texture2D(b1,u1).rgb,k1b=texture2D(b1,u1*.31+.2).rgb;float l1=dot(c1,vec3(.3,.59,.11))/dot(${P('revoque')},vec3(.3,.59,.11));
      float gr=fbm(q*.33);vec3 col=pint*mix(1.,pow(l1,.8),.42)*(.62+.62*gr)*mix(vec3(1.),vec3(.93,.86,.74),smoothstep(.42,.70,fbm(q*.11+21.))*.75);nt=desn(k1,1.7)+vec3(desn(k1b,1.5).xy,0.);h=k1.z;
      // manos de cal viejas, saltadas
      float ru=ruina*(.62+.76*smoothstep(.30,.70,vn(wP.xz*.052+3.)));/* cada cuadra con su suerte */float w=smoothstep(.40,.56,fbm(q*.62+11.)-.10*(1.-min(ru,1.))+.16*(1.-smoothstep(0.,3.2,pie))+(k1.z-.5)*.10)*mix(.35,1.,afuera);vec3 c2=texture2D(a2,u2).rgb,k2=texture2D(b2,u2).rgb;
      vec3 v2=mix(vec3(.40,.35,.28),pint*1.06,smoothstep(.12,.62,dot(c2,vec3(.333))))*(.82+.3*gr);col=mix(col,v2,w);nt=mix(nt,desn(k2,1.25),w);
      // revoque caido, con el ladrillo a la vista
      float r=smoothstep(.0,.05,fbm(q*.47+40.)+.21*(1.-smoothstep(.1,2.4,pie))+(k1.z-.5)*.07-mix(.80,.665,afuera)-.13*(1.-ru));
      {float r0=fbm(q*.47+40.);vec2 gd=vec2(fbm((q+vec2(.02,0.))*.47+40.),fbm((q+vec2(0.,.02))*.47+40.))-r0;float bo2=r*(1.-r)*4.;nt.xy+=normalize(gd+1e-6)*bo2*.7;}vec3 c3=texture2D(a3,u3).rgb,k3=texture2D(b3,u3).rgb;
      float bo=r*(1.-r)*4.;col=mix(col,c3*mix(vec3(1.),pint*1.5,.35)*.95,r);nt=mix(nt,desn(k3,1.35),r);h=mix(h,k3.z,r);col*=1.-bo*.26;oscuro*=1.-bo*.25;
      // chorreaduras de lluvia y humedad que sube del piso
      float ch=smoothstep(.46,.80,fb3(vec2(q.x*3.1,q.y*.13)))*smoothstep(.2,.6,fbm(vec2(q.x*.35,q.y*.2)+9.))*step(abs(cara.y),.5);col*=mix(vec3(1.),vec3(.60,.57,.50),ch*.72*mix(.3,1.,afuera)*min(1.,.35+.65*ru));
      float hu=(1.-smoothstep(.05,.75+gr*1.5,pie))*step(abs(cara.y),.6);col=mix(col,col*vec3(.50,.42,.33)+vec3(.012,.008,.004),hu*(.45+.45*barro));
      col=mix(col,col*vec3(.62,.70,.46),smoothstep(.55,.85,fb3(q*1.3+2.))*(1.-smoothstep(.2,1.8,pie))*.5);
      rug=mix(.94,.80,w)-hu*barro*.22;zocalo(col,nt,rug,q,pie,step(abs(cara.y),.6)*afuera);diffuseColor.rgb=col;` : ''}
      ${cl === 'foto' ? `
      vec2 u=q/fK.x;float gr=fbm(q*.27),fi=fb3(q*1.7);vec3 c=texture2D(a1,u).rgb,k=texture2D(b1,u).rgb;
      {vec2 uu=u+vec2(.5,fK.w);float mz=smoothstep(.42,.58,fb3(q*.42+17.)+(k.z-.5)*.2)*fT.w;c=mix(c,texture2D(a1,uu).rgb,mz);k=mix(k,texture2D(b1,uu).rgb,mz);}
      vec3 col=c*mix(vec3(1.),diffuseColor.rgb/fP,fK.y);col*=.70+.62*gr;nt=desn(k,fK.z);h=k.z;oscuro=.45+.55*smoothstep(.0,.55,k.z);
      float mu=fbm(q*.6+3.),mg=fb3(q*1.1+4.);
      // ladrillo: cal vieja, chorreaduras y musgo
      col=mix(col,vec3(.36,.32,.25)*(.6+.7*fi),smoothstep(.60,.78,fbm(q*.5+30.))*.55*fT.x);col*=mix(vec3(1.),vec3(.52,.50,.46),smoothstep(.5,.82,fb3(vec2(q.x*2.2,q.y*.11)))*.7*fT.x);
      col=mix(col,vec3(.055,.075,.025)*(.6+.8*fi),smoothstep(.50,.80,mu+.24*(1.-smoothstep(-3.,1.6,${extra?.campo ? 'pie' : 'wP.y'})))*.55*fT.x);
      // teja: hollin y liquen
      col=mix(col,col*vec3(.55,.52,.42),smoothstep(.45,.75,fbm(q*.35+8.))*.8*fT.y);col=mix(col,vec3(.07,.085,.03),smoothstep(.62,.85,mg+(.5-k.z)*.3)*.5*fT.y);
      // pisos: tierra en las juntas
      col=mix(col,vec3(.11,.075,.045)*(.7+.6*fi),smoothstep(.45,.7,mu+(.5-k.z)*.35)*.75*fT.z);
      float hum=smoothstep(.4,.7,gr+.1)*barro*fT.z;col*=1.-.35*hum;rug=mix(.93,.42,hum);${nombre === 'tosca' ? 'float mj=1.-smoothstep(-8.22,-7.95,wP.y+(fi-.5)*.12);col*=mix(1.,.42,mj);col=mix(col,vec3(.045,.058,.022)*(.6+.8*fi),mj*smoothstep(.42,.66,mg)*.7);rug=mix(.9,.30,mj);' : ''}${a === 'tabla' ? 'col=mugre(col,dP,cara*deCara,flota>0.?1.:.8,pie);if(flota>0.){float ag=wP.y+8.25,vd=fb3(q*1.9+2.);col=mix(col,vec3(.05,.062,.026)*(.6+.8*vd),(1.-smoothstep(.05,.45+.5*vd,' + (suelto ? 'lP.y' : 'ag') + '))*.85);col*=1.-.45*(1.-smoothstep(-.05,.18,ag));rug=mix(rug,.45,1.-smoothstep(0.,.3,ag));}' : ''}${!suelto && /^(tapia|ladrillo|quincha)$/.test(nombre) ? 'zocalo(col,nt,rug,q,pie,step(abs(cara.y),.6));' : ''}diffuseColor.rgb=col;` : ''}
      ${cl === 'liso' ? 'diffuseColor.rgb=mugre(diffuseColor.rgb*(.80+.36*fbm(q*2.1)),dP,cara,' + (/tela|cabo|cuero|paja/.test(nombre) ? '1.' : '.55') + ',pie);' : ''}
      ${gira || canto ? `vec3 cG=normalize(vGi)${canto ? '+redondo(normalize(cN),wP)' : ''};cG*=gl_FrontFacing?1.:-1.;` : ''}nW=normalize(${suelto ? 'giro*' : ''}(ta*nt.x+bi*nt.y+${gira || canto ? 'cG' : 'cara'}*nt.z));diffuseColor.rgb=mix(diffuseColor.rgb,tono,cierto*.72);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rug;')
      .replace('#include <normal_fragment_maps>', `${hoja ? 'normal*=faceDirection;' : ''}${cl === 'liso' ? 'nW=normalize(inverseTransformDirection(normal,viewMatrix));' : 'normal=normalize((viewMatrix*vec4(nW,0.)).xyz);'}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=vela*.5*parpa(h21(floor(wP.xz)));')
      .replace('#include <lights_fragment_end>', LUZ).replace('#include <fog_fragment>', AIRE);
  };
  m.customProgramCacheKey = () => 'e23' + (suelto ? 'S' : '') + (!suelto && /^(tapia|ladrillo|quincha)$/.test(nombre) ? 'z' : '') + pie + cl + (hoja ? 'h' : '') + (horno ? 'o' : '') + (/tela|cabo|cuero|paja/.test(nombre) ? 's' : '') + (a === 'tabla' ? 't' : '') + (extra?.flota ? 'f' : '') + (nombre === 'tosca' ? 'k' : '') + (extra?.campo ? 'C' : '') + (extra?.junta ? 'J' : '') + (gira ? 'G' : '') + (canto ? 'B' : '') + (torre ? 'R' : '') + (extra?.seguida ? 'Q' : ''); return m;
}

// ---------- gente ----------
// Multitud: la placa mueve los huesos. tH guarda, por cuadro, la matriz de cada hueso (3 texeles).
// iAnim = primer cuadro, cantidad de cuadros, fase y cuadros por segundo de cada persona. En las sombras, con los cuadros por segundo en negativo va sin la ropa que se mueve sola: esa sombra la hace su propia red (vestuario.js)
export const tGente = { value: 0 };
// La posa se calcula una vez por punto y sirve para el lugar y para la normal. huesos: cuantos mueven cada punto (a lo lejos alcanza con dos). saca: que se guarda adentro del cuerpo si va sin la ropa: 1, lo de arriba (_manto > 0); 2, tambien la pollera
export function animaEnPlaca(m, tH, extra, huesos = 4, saca = 0) {
  const antes = m.onBeforeCompile, clave = m.customProgramCacheKey(); m.onBeforeCompile = s => {
    antes?.(s); s.uniforms.tH = { value: tH }; s.uniforms.tG = tGente;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 iAnim,skinIndex,skinWeight;${saca ? 'attribute float _manto;' : ''}${extra ? 'attribute vec3 iManto,iAbajo;varying vec3 vManto,vAbajo;' : ''}uniform highp sampler2D tH;uniform float tG;
mat4 huesoEn(int b,int f){vec4 x=texelFetch(tH,ivec2(b*3,f),0),y=texelFetch(tH,ivec2(b*3+1,f),0),z=texelFetch(tH,ivec2(b*3+2,f),0);return mat4(x.x,y.x,z.x,0.,x.y,y.y,z.y,0.,x.z,y.z,z.z,0.,x.w,y.w,z.w,1.);}
mat4 pose_;bool pose_ya=false;mat4 posa(){if(pose_ya)return pose_;pose_ya=true;float c=mod(tG*abs(iAnim.w)+iAnim.z,iAnim.y),k=fract(c);int a=int(iAnim.x)+int(c),b=int(iAnim.x)+int(mod(floor(c)+1.,iAnim.y));mat4 m=mat4(0.);
 for(int i=0;i<${huesos};i++){float w=skinWeight[i];if(w>0.){int h=int(skinIndex[i]);m+=(huesoEn(h,a)*(1.-k)+huesoEn(h,b)*k)*w;}}pose_=m;return m;}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=normalize(mat3(posa())*objectNormal);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed=(posa()*vec4(transformed,1.)).xyz;${saca ? `if(iAnim.w<0.&&${saca > 1 ? 'abs(_manto)' : '_manto'}>.5)transformed=vec3(0.,.9,0.);` : ''}${extra ? 'vManto=iManto;vAbajo=iAbajo;' : ''}`);
    if (extra) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vManto,vAbajo;').replace('mix(vec3(1.),tM,vM)', 'mix(mix(vec3(1.),vManto,max(vM,0.)),vAbajo,max(-vM,0.))');
  }; m.customProgramCacheKey = () => clave + 'N' + (extra ? 1 : 0) + huesos + (saca || ''); return m;
}
// Toma el material del .glb (color + relieve escaneados) y le suma la luz de cielo, las velas y la bruma de la plaza.
// manto: tinte del poncho o rebozo; en la version de lejos lo limita la mascara _manto del modelo.
export function materiaGente(orig, { manto = null, tinte = null, lejos = false, cara = null, cosa = false, mancha = 0, mota = false, apaga = 0, pollera = false } = {}) { // apaga: cuanto se gastan los colores (los tintes de 1806 no eran tan vivos)
  // mota: el color y la mascara vienen en cada punto, sin foto
  // mancha: pelo overo, blanco a parches (el numero cambia el dibujo). cara: recorte de la piel con el doble de detalle, para cuando se conversa
  const m = orig.clone(), piel = /^piel/.test(orig.name), ojo = orig.name === 'ojo', ceja = orig.name === 'pelo_ceja' ? 1 : orig.name === 'pelo_pest' ? 2 : 0, pelo = ceja || lejos || !orig.map ? 0 : /^(pelo|mota)/.test(orig.name) ? orig.vertexColors ? /^mota/.test(orig.name) ? 20 : 9 : 1 : 0 /* mas de uno: trae en cada punto cuanto pelo hay, y el numero lleva el dibujo de su foto a la escala de 0 a 1 */, ropa = !lejos && !cosa && !tinte && !/^(piel|pelo|ojo|boton|papel|fruta|manta|mota)/.test(orig.name); m.envMapIntensity = .8; m.metalness = 0; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide;
  const capa = lejos || cosa ? 0 : /^(piel|ojo|pelo_)/.test(orig.name) ? .014 : /^(camisa|abajo)/.test(orig.name) ? pollera ? (orig.name === 'camisa' ? .011 : .004) : .007 : 0; // la blusa va adentro de la pollera, y la camisa del hombre afuera del pantalon // lo que va por debajo se dibuja un poco mas lejos, sin moverse de lugar: asi la camisa no asoma por las costuras del saco, ni la pierna por la bota
  if (pelo || /^pelo/.test(orig.name)) { m.transparent = false; m.depthWrite = true; m.alphaTest = 0; m.alphaToCoverage = true; } // cejas y pestañas: el alfa va entero a las muestras del borde. Con un corte, cada pelito fino pasaba a ser una mancha negra maciza, como pintada con marcador
  if (ojo) { m.alphaTest = .5; m.envMapIntensity = 1.3; } // la cornea es una capa transparente delante del iris: si se dibuja, tapa el ojo de negro
  if (tinte) m.color.copy(tinte); const tM = { value: manto || new THREE.Color(1, 1, 1) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tono: { value: new THREE.Color('#d39a2c') }, tM, tCara: { value: cara }, uMa: { value: mancha } }); // el dibujo de la mancha es un dato y no parte del programa: antes cada buey overo armaba el suyo al aparecer, y el juego se frenaba un cuarto de segundo
    s.vertexShader = VERT(s.vertexShader); if (lejos) s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${mota ? 'attribute vec4 tono_;varying vec3 vTo;' : 'attribute float _manto;'}varying float vM,vPie;`).replace('#include <fog_vertex>', `#include <fog_vertex>\n#ifdef USE_INSTANCING\nvPie=(instanceMatrix*vec4(transformed,1.)).y-instanceMatrix[3].y;\n#else\nvPie=9.;\n#endif\n${mota ? 'vM=tono_.a*2.-1.;vTo=tono_.rgb*tono_.rgb;' : 'vM=_manto;'}`);
    if (capa) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\ngl_Position=projectionMatrix*vec4(mvPosition.xyz*(1.+${capa}/max(length(mvPosition.xyz),.05)),1.);`);
    if (mancha) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMa;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvMa=position;');
    if (ropa) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCu,vCn;varying float vPie;').replace('#include <fog_vertex>', `#include <fog_vertex>
    vPie=(modelMatrix*vec4(transformed,1.)).y-modelMatrix[3].y;
    // el punto de la tela con la persona quieta: asi la mugre no se corre al moverse
    #ifdef USE_SKINNING
    vCu=(bindMatrix*vec4(position,1.)).xyz;vCn=mat3(bindMatrix)*normal;
    #else
    vCu=position;vCn=normal;
    #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${ropa ? 'varying vec3 vCu,vCn;varying float vPie;' : ''}${mancha ? 'varying vec3 vMa;uniform float uMa;' : ''}flat varying vec3 cN;uniform vec3 tono,tM;${lejos ? 'varying float vM,vPie;' : ''}${mota ? 'varying vec3 vTo;' : ''}${cara ? 'uniform sampler2D tCara;' : ''}${COMUN}`)
      .replace('#include <map_fragment>', cara ? `#include <map_fragment>\n{vec2 q=(vMapUv-vec2(.72,.33))/vec2(.265,.37),b=smoothstep(vec2(0.),vec2(.06),q)*smoothstep(vec2(0.),vec2(.06),1.-q);diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(tCara,q).rgb*diffuse,b.x*b.y);}` : ojo ? '#include <map_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.55)*mix(2.4,.72,smoothstep(.03,.22,l));}' : '#include <map_fragment>')
      .replace('#include <color_fragment>', `#include <color_fragment>\noscuro=1.;${ceja ? `if(diffuseColor.a<.10)discard;diffuseColor.a*=${ceja > 1 ? '.45' : '.80'};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.050,.034,.024),.75);` : ''}${pelo ? (pelo > 1 ? 'diffuseColor.a=diffuseColor.a*1.9-clamp(1.-dot(diffuseColor.rgb,vec3(' + pelo + '.)),0.,1.)*.9;' : '') + '{float a=smoothstep(.05,.80,diffuseColor.a);diffuseColor.a=a+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*a*(1.-a);if(diffuseColor.a<.1)discard;}' : ''}${/* el pelo se funde con la piel en las muestras del borde. El granito reparte los escalones: con cuatro muestras hay solo cinco transparencias */ ''}${mota ? 'diffuseColor.rgb*=vTo;' : ''}diffuseColor.rgb*=${lejos ? 'mix(vec3(1.),tM,vM)' : 'tM'};diffuseColor.rgb/=max(1.,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))/.74);${apaga ? `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*vec3(1.08,1.,.88),${apaga.toFixed(2)});` : ''}${/* el tinte puede aclarar mucho una tela oscura: las listas claras no pueden pasar de blanco */ ''}${ropa || lejos && !cosa ? 'diffuseColor.rgb=diffuseColor.rgb*.96+vec3(.021,.018,.015);' : ''}${/* el paño negro usado devuelve un 2 o 3 por ciento de luz. Con menos, a contraluz la gente era una mancha negra */ ''}${ropa ? 'diffuseColor.rgb=gastada(diffuseColor.rgb,vCu,normalize(vCn),vPie);' : ''}${lejos ? '{float po=1.-smoothstep(-.05,.42,vPie);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.215,.155,.100),po*po*.6);}' : ''}${mancha ? `{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)),b=smoothstep(.0,.05,fb3(vMa.zy*vec2(2.1,2.6)+vMa.x*1.7+uMa)-.47);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.54,.45)*(.45+min(l*3.,.75)),b);}` : ''}diffuseColor.rgb=mix(diffuseColor.rgb,tono,cierto*.72);`)
      .replace('#include <normal_fragment_maps>', (ropa ? `#include <normal_fragment_maps>
      {float ce=1.-smoothstep(5.,13.,length(vViewPosition));if(ce>0.){ // arrugas: pliegues cruzados y desparejos, mas chicos y mas juntos hacia los codos y las rodillas
       vec2 q=vec2(vCu.x*.8+vCu.z,vCu.y); /* sin elegir entre frente y costado: en el cambio de uno a otro habia un salto, y se veia una costura de rayitas */ float w=fb3(q*vec2(5.,9.)+3.),hh=fb3(vec2(q.x*7.+w*3.,q.y*17.+w*5.))*.7+fb3(vec2(q.x*30.,q.y*21.)+w)*.3;
       vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float de=dot(sx,R1);vec3 gr=sign(de)*(dFdx(hh)*R1+dFdy(hh)*R2);gr*=.013*ce;gr*=min(1.,.7*abs(de)/max(length(gr),1e-12));normal=normalize(max(abs(de),1e-12)*normal-gr); /* con tope: en los bordes de los triangulos la cuenta se disparaba y salian puntaditas claras */diffuseColor.rgb*=mix(1.,.80+.4*hh,ce);}}` : '#include <normal_fragment_maps>') + '\nnW=normalize(inverseTransformDirection(normal,viewMatrix));')
      // la piel deja pasar algo de luz roja en el borde de la sombra. La de los animales no: tiene pelo o plumas, y en la cabeza de las aves eso encendia puntitos blancos
      .replace('#include <lights_fragment_end>', (ojo ? LUZ.replace('indirectSpecular*=cu*cu;', 'indirectSpecular*=cu;') : LUZ) /* a la sombra, el reflejo del cielo en el ojo es lo que le da vida */ + 'if(uPul.x>0.&&all(greaterThan(wP,airO))&&all(lessThan(wP,airO+airT)))reflectedLight.indirectSpecular*=.12;' /* adentro de la pulpería no se refleja el cielo */ + (piel && !cosa ? 'float ns=dot(nW,sol);vec3 ro=diffuseColor.rgb*solC*vec3(.10,.025,.012)*smoothstep(-.35,.1,ns)*(1.-smoothstep(.1,.5,ns));reflectedLight.directDiffuse+=ro*min(1.,.22*dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(1.))/max(dot(ro,vec3(1.)),1e-6));' /* nunca mas que una parte de la luz que ya llega: si no, con toda la cara a la sombra los pliegues quedaban pintados de rojo */ : ''))
      .replace('#include <fog_fragment>', (piel || ojo ? `gl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11)))*(uPul.x>0.&&all(greaterThan(wP,airO))&&all(lessThan(wP,airO+airT))?vec3(1.42,.80,.34):vec3(${piel ? '1.30,.93,.58' : '1.12,.98,.8'})),gl_FragColor.rgb,1.-${piel ? '.30' : '.5'}*min(vela,1.));` : '') + AIRE); // a la luz de la vela el ojo se acostumbra: la piel no se ve tan roja
  };
  m.customProgramCacheKey = () => 'g16' + ceja + (pelo ? 'h' + pelo : '') + (apaga ? 'a' + apaga : '') + (mancha ? 'm' : '') + (lejos ? 'l' : '') + (mota ? 't' : '') + (piel ? cosa ? 'pc' : 'p' : '') + (cara ? 'c' : '') + (ojo ? 'o' : '') + (ropa ? 'r' : '') + (capa * 1000 | 0); return m;
}

// ---------- cosas ----------
// Muebles y cacharros con su propia foto. vert: la luz viene calculada en cada vertice; metros: cuanto cubre la foto. Las velas de la pulperia les dan brillo
export function materiaCosa(orig, { propia = false, vert = false, metros = 1, mugre = .3 } = {}) {
  const m = orig.clone(); m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; m.envMapIntensity = .7; m.defines = { ...m.defines, ...(vert ? { LUZ_V: '' } : {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tono: { value: new THREE.Color('#888') } }); s.vertexShader = VERT(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nflat varying vec3 cN;uniform vec3 tono;uniform vec4 uLla[9];${propia ? 'varying vec3 vTin;' : ''}${COMUN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\noscuro=1.;${propia ? 'diffuseColor.rgb*=vTin;' : ''}${mugre ? `diffuseColor.rgb=mugre(diffuseColor.rgb,wP,normalize(cN),${mugre.toFixed(2)},9.);` : ''}diffuseColor.rgb=mix(diffuseColor.rgb,tono,cierto*.72);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnW=normalize(inverseTransformDirection(normal,viewMatrix));')
      .replace('#include <lights_fragment_end>', LUZ + `
 if(uPul.x>0.&&all(greaterThan(wP,airO))&&all(lessThan(wP,airO+airT))){reflectedLight.indirectSpecular*=.12;vec3 V=normalize(cameraPosition-wP);float al=max(material.roughness*material.roughness,.012),n=2./(al*al)-2.;vec3 e=vec3(0.);for(int i=0;i<9;i++){if(uLla[i].w<=0.)break;vec3 d=uLla[i].xyz-wP;float r2=dot(d,d);d/=sqrt(r2);float nl=dot(nW,d);if(nl<=0.)continue;vec3 H=normalize(d+V);e+=min((n+8.)*.125*pow(max(dot(nW,H),0.),n),60.)*min(nl*4.,1.)*(.04+.96*pow(1.-max(dot(V,H),0.),5.))/(r2*.55+.35)*uLla[i].w;}
  reflectedLight.directSpecular+=e*vec3(1.,.46,.135)*.61*uPul.w*mix(vec3(1.),diffuseColor.rgb*25.,metalnessFactor);}`).replace('#include <fog_fragment>', AIRE);
    if (propia) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tinte;varying vec3 vTin;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvTin=tinte.rgb;').replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv*=${(1 / metros).toFixed(4)};\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv*=${(1 / metros).toFixed(4)};\n#endif`);
  }; m.customProgramCacheKey = () => 'c2' + (vert ? 'v' : '') + (propia ? 'p' + metros : '') + 'm' + mugre; return m;
}

// Los ranchos del campo (mundo/oeste/armar_ranchos.js): adobe, cal, madera, cuero y paja en un solo material, asi un rancho entero es un solo dibujo. Las fotos van por uv, que las trae cada malla, y no por el lugar del mundo:
// las hiladas de paja siguen la caida del techo. F: las fotos. El color del punto es el promedio de cada cosa (lo que se ve con los materiales simples), y la foto lo tiñe alrededor.
// foto: una cosa suelta con su propia foto (el techo alto, la leña, los tocones): todo lo demas es igual
const CORTE_PAJA = `float mecha(float x){float i=floor(x),f=fract(x),a=fract(sin(i*91.7)*4375.5),b=fract(sin((i+1.)*91.7)*4375.5);return mix(a,b,f*f*(3.-2.*f));}`; // la paja termina en flecos: cada mechon se corta a otra altura
export function materiaRancho(F, { foto = false, barro = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, vertexColors: !foto }); m.defines = { ...m.defines, CAMPO: '', HORNO_PISO: '' }; m.envMapIntensity = .7;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tono: { value: new THREE.Color('#b8452a') } }); for (const k in F) s.uniforms['r_' + k] = { value: F[k] };
    s.vertexShader = VERT(s.vertexShader).replace('#include <common>', `#include <common>\nvarying vec2 vU;varying vec3 vPa;flat varying float vQue;flat varying vec2 vSuyo;${foto ? '' : 'attribute vec4 parte;'}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\nvU=uv;${foto ? 'vQue=9.;vPa=vec3(0.);' : 'vQue=floor(parte.x*255./32.+.5);vPa=parte.yzw;'}vSuyo=vec2(.5);\n#ifdef USE_INSTANCING\n{vec2 o=fract(instanceMatrix[3].xz*vec2(.1931,.2717));vSuyo=fract(vec2((o.x+.37)*(o.y+.71)*43.7,(o.x+.11)*(o.y+.53)*91.3));}\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nflat varying vec3 cN;uniform vec3 tono;varying vec2 vU;varying vec3 vPa;flat varying float vQue;flat varying vec2 vSuyo;${Object.keys(F).map(k => `uniform sampler2D r_${k};`).join('')}vec2 cielo2;vec3 rel;${COMUN}${CORTE_PAJA}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\noscuro=1.;rel=vec3(0.,0.,1.);cielo2=vExt;vec3 col=diffuseColor.rgb;vec2 dx=dFdx(vU),dy=dFdy(vU);bool cerca=length(vViewPosition)<70.;float rug=1.,pie=vExt.x;
      ${foto ? 'col=texture2D(r_foto,vU).rgb;' : `if(vQue>4.5){float n=mecha(vU.x*46.)*.30+mecha(vU.x*151.)*.38+mecha(vU.x*420.)*.32;if(vPa.x*1.5+(1.-n)*.62>1.)discard;vec3 c=textureGrad(r_paC,vU,dx,dy).rgb/vec3(.240,.177,.123);col*=c*mix(vec3(.86,.90,1.02),vec3(1.16,1.07,.92),vSuyo.x);if(cerca)rel=textureGrad(r_paN,vU,dx,dy).xyz*2.-1.;rel.xy*=1.5;oscuro=clamp(dot(c,vec3(.33)),.45,1.);
        if(dot(cN,wP-cameraPosition)>0.&&cameraPosition.y<wP.y+.3)cielo2.y=min(cielo2.y,.16);} // la panza del techo
      else if(vQue>3.5)col*=textureGrad(r_cuero,vU,dx,dy).rgb/vec3(.227,.150,.093);else if(vQue>1.5)col*=textureGrad(r_tabla,vU,dx,dy).rgb/vec3(.122,.092,.063);
      else{vec3 c=textureGrad(r_adC,vU,dx,dy).rgb/vec3(.193,.118,.060);c=mix(vec3(1.),c,.78);col*=mix(c,vec3(dot(c,vec3(.33))),.5)*mix(vec3(.88,.90,.94),vec3(1.14,1.07,.98),vSuyo.y);if(cerca)rel=textureGrad(r_adN,vU,dx,dy).xyz*2.-1.;rel.xy*=.55;oscuro=clamp(.45+.55*dot(c,vec3(.33)),.6,1.);
        if(vQue>.5){vec2 q=vU*vec2(.62,.8),qx=dx*.8,qy=dy*.8;vec3 c=textureGrad(r_cal,q,qx,qy).rgb;float l=dot(c,vec3(.333)),g=textureGrad(r_cal,q*.23+.37,qx*.23,qy*.23).g,ch=textureGrad(r_cal,vec2(q.x*1.3,q.y*.05+.2),qx,qy*.1).g,ma=textureGrad(r_cal,q*.11+.6,qx*.11,qy*.11).g,vi=vPa.z;
         l-=vi*(smoothstep(.62,.40,ma)*.30+.16*smoothstep(.55,.35,ch)*smoothstep(.6,2.1,pie));float k=smoothstep(.20,.42,l)*smoothstep(.02,.55+.5*(1.-g),pie)*smoothstep(0.,.25,l+vPa.y-.75+g*.35)*vPa.y;
         vec3 b=mix(vec3(.56,.50,.41),vec3(.78,.74,.65),smoothstep(.35,.8,l))*mix(vec3(1.),vec3(.66,.55,.42),vi*smoothstep(.62,.38,ch)*(.35+.65*smoothstep(.4,2.1,pie)));col=mix(col,b*(.85+.5*dot(col,vec3(.33))),k);rel.xy*=1.-.6*k;oscuro=mix(oscuro,1.,k);}}`}
      ${barro ? `if(vQue!=5.&&pie<1.5){vec3 nt=vec3(0.,0.,1.);vec3 d=abs(cN);zocalo(col,nt,rug,vec2(d.x>d.z?wP.z:wP.x,pie),pie${foto ? '*2.+.05' : ''},1.);rel.xy+=nt.xy*.5;}` : ''}
      diffuseColor.rgb=mix(col,tono,cierto*.72);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rug;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif(rel.x!=0.||rel.y!=0.){vec3 e0=dFdx(-vViewPosition),e1=dFdy(-vViewPosition),q1=cross(e1,normal),q0=cross(normal,e0);vec3 T=q1*dx.x+q0*dy.x,B=q1*dx.y+q0*dy.y;float de=max(dot(T,T),dot(B,B));if(de>0.){float e=inversesqrt(de);normal=normalize(T*(rel.x*e)+B*(rel.y*e)+normal*rel.z);}}nW=normalize(inverseTransformDirection(normal,viewMatrix));`)
      .replace('#include <lights_fragment_end>', LUZ.replaceAll('vExt', 'cielo2')).replace('#include <fog_fragment>', AIRE);
    fundido(s);
  }; m.customProgramCacheKey = () => 'ra1' + (foto ? 'f' : '') + barro; return m;
}

// ---------- suelo ----------
// uso: la version del campo. Trae de que esta hecho cada lugar en un mapa (tUso: rojo = tierra pisada, verde y azul = surcos en una u otra direccion; los dos juntos sobre tierra pisada = el pasto del fondo de una casa)
// plaza: la del centro. Trae por donde pasan las carretas y la gente (piso.js)
export function materiaSuelo(uso, plaza) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), M = k => (1 / T[k].m).toFixed(4);
  m.defines = { ...m.defines, HORNO_PISO: '', ...(uso ? { USO: '' } : {}) }; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tC: tex('tierra', '_c'), tN: tex('tierra', '_n'), bC: tex('terron', '_c'), bN: tex('terron', '_n'), pC: tex('piedra', '_c'), pN: tex('piedra', '_n'), gC: tex('pasto', '_c'), hN: tex('huella', '_n') }, uso || plaza);
    s.vertexShader = VERT(s.vertexShader).replace('flat varying vec3 cN', 'varying vec3 cN'); /* la luz se suaviza entre punto y punto: con una sola por triangulo, se veian los triangulos */ if (uso) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 via,zona;varying vec4 vVia,vZona;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvVia=via;vZona=zona;');
    for (const k of ['lights_physical_pars_fragment', 'lights_fragment_begin']) s.fragmentShader = s.fragmentShader.replace(`#include <${k}>`, sinTabla(THREE.ShaderChunk[k]));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 cN;${COMUN}
      #ifdef USO
      #define PASTO 1.
      #define PIE 0.
      #else
      #define PASTO (min(gasto.b,1.)*(1.-emp)*(1.-pisado))
      #define PIE muro
      #endif
      uniform sampler2D tC,tN,bC,bN,pC,pN,hN,tHue;uniform vec4 uHue;uniform float uRel; // en la plaza van justo las 16 imagenes que permite una placa: si hace falta otra, hay que sacar una
      #ifdef USO
      uniform sampler2D gC;
      #define VERDE (vec3(.92,1.28,1.25)*(.7+.7*b)*leer(gC,p,${M('pasto')}).rgb)
      varying vec4 vVia,vZona;uniform sampler2D tUso; // vZona: bañado, cuanto baja la orilla, metros sobre el agua, y si es un corte
uniform vec4 cajaUso;
      #else
      #define VERDE (mix(colorPasto(p0,FB(p0*.052+17.,.052),fino,b),vec3(.066,.092,.026)*(.6+.8*b),.12+.68*smoothstep(.97,.80,cu.y))*(.45+1.2*F3(p*6.,6.))*(.35+.65*dot(gruesa,vec3(.33)))) // en lo empinado, mas verde: Vidal pinto el Fuerte apoyado en una loma verde
      uniform sampler2D tUsoP;uniform vec4 cajaP; // por donde pasan carretas y gente (piso.js)
      #endif
      vec2 gx,gy;const mat2 GI=mat2(.82,.57,-.57,.82);
      // Cada parte del piso se calcula solo donde se ve (ver ruidoCon). q: el lugar, ya con su escala; k: la escala
      #define FB(q,k) ruidoCon(q,gx*(k),gy*(k)).r
      #define F3(q,k) ruidoCon(q,gx*(k),gy*(k)).g
      vec4 leer(sampler2D s,vec2 p,float k){return textureGrad(s,p*k,gx*k,gy*k);}
      vec3 leerG(sampler2D s,mat2 g,vec2 p,float k){return textureGrad(s,g*p*k,g*gx*k,g*gy*k).rgb;} // la foto girada
      vec3 derecha(vec3 n,mat2 g){return vec3(((n.xy*2.-1.)*g)*.5+.5,n.z);} // al relieve girado hay que devolverle el rumbo: si no, el sol le pega del lado equivocado
      // pasto de invierno: verde apagado, con manchones pajizos. No hay un solo pasto: hay de verde tierno, de paja seca, rojizo y de trebol, de 10 a 100 metros. Las hojas de pasto.js salen del mismo color (colorPiso)
      vec3 colorPasto(vec2 p,float mch,float fino,float b){float man=FB(p*.011+3.,.011),z1=FB(p*.0067+51.,.0067),z2=FB(p*.021+77.,.021),z3=FB(p*.043+91.,.043),bo=(fino-.45)*.16+(b-.5)*.10;vec3 vp=mix(vec3(.088,.108,.030),vec3(.190,.155,.066),smoothstep(.36,.66,man*.55+mch*.5+(fino-.45)*.25))*(.62+.8*b);
       vp=mix(vp,vec3(.062,.118,.024)*(.65+.75*b),smoothstep(.52,.62,z1*.6+z2*.4+bo)*.85);
       vp=mix(vp,vec3(.265,.205,.085)*(.62+.70*b),smoothstep(.54,.63,z2*.65+(1.-z1)*.35+bo)*.85);
       vp=mix(vp,vec3(.165,.098,.044)*(.65+.70*b),smoothstep(.60,.68,z3+bo)*.75);
       return mix(vp,vec3(.040,.092,.026)*(.70+.65*fino),smoothstep(.60,.66,FB(p*.075+63.,.075)+bo)*.80)*1.3;}
      // un manojo de surcos: l = metros al costado del eje, s = metros a lo largo (dl, ds: cuanto cambian de un pixel al otro). Sale cuanto hunde, la pendiente hacia el costado, y el borde de tierra que levanta la rueda
      vec3 surcos(float l,float s,float n,vec2 dl,vec2 ds){float L=log2(max(max(abs(ds.x),abs(ds.y))*32.,1e-6));
       l+=(textureLod(tRuido,vec2(s*.031,n)*.03125,L-5.01).r-.48)*4.2+(textureLod(tRuido,vec2(s*.17,n+7.)*.03125,L-2.56).g-.45)*.55+(ruidoCon(vec2(s*2.1,l*2.7+n),vec2(ds.x*2.1,dl.x*2.7),vec2(ds.y*2.1,dl.y*2.7)).g-.45)*.16;float c=l/.52,i=floor(c);vec3 r=vec3(0.);
       for(int k=-1;k<=1;k++){float j=i+float(k),q=vn(vec2(j*5.31+n,j*2.17+3.)),z=smoothstep(.34,.66,textureLod(tRuido,vec2(j*3.73+n,s*.075+j*1.9)*.03125,L-3.74).g)*(.25+.95*fract(q*3.7)),an=.055+.075*fract(q*7.3),u=(c-j-.22-.56*q)*.52/an,e=exp(-u*u),o=abs(u)-1.75,b=exp(-o*o*1.6);r+=vec3(e*z,2.*u*e*z/an-.55*z*b*3.2*o*sign(u)/an,b*z);}return r;}
      // la tierra: una pisada y lisa, y otra de terrones, las dos en su tamaño de verdad (cada foto mide 1,30 m de lado). Estiradas, los terrones parecian cascotes
      const vec3 SECA=vec3(.150,.102,.063),POLVO=vec3(.300,.227,.150),MOJADA=vec3(.078,.052,.032);
      float caja(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return length(max(d,0.))+min(max(d.x,d.y),0.);}
`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p=vec2(wP.x,-wP.z),p0=p;gx=dFdx(p);gy=dFdy(p);vec3 V=normalize(cameraPosition-wP),wx=dFdx(wP),wy=dFdy(wP);float dist=length(cameraPosition-wP);
      float a=fbm(p*.035),b=fbm(p*.23+4.);
      #ifdef USO
      float llano=1.;vec2 uU=vec2((wP.z-cajaUso.x)/cajaUso.z,(wP.x-cajaUso.y)/cajaUso.w);vec4 us=texture2D(tUso,uU);float deFondo=min(us.g,us.b)*smoothstep(.35,.60,us.r);us.rgb-=deFondo*vec3(2.,1.,1.);float salto=(abs(dFdx(vVia.x))+abs(dFdy(vVia.x)))/(length(gx)+length(gy)),fuera=vVia.z<.1||salto>2.?30.:abs(vVia.x)-vVia.z,cercaV=1.-smoothstep(170.,300.,dist),borde=9.,tierra=us.r; // fuera: metros hasta el borde del camino. A mitad de camino entre dos calles, la distancia salta de un lado al otro y pasa por cero: sin salto, ahi se pintaba una senda que no existe
      if(cercaV>0.&&fuera<8.75){float ce=cercaV*(1.-smoothstep(2.,6.5,fuera+(F3(p*.3+8.,.3)-.45)*5.)),abierto=textureLod(tUso,uU,3.5).r; // en medio de una plaza de tierra el camino no tiene banquina de pasto
       abierto=smoothstep(.45,.80,abierto+(F3(p*.13+3.,.13)-.45)*.35);if(vVia.z>=.1)borde=fuera+.9+(FB(p*.06+5.,.06)-.5)*9.+(F3(p*.22+2.,.22)-.45)*7.+(F3(p*1.5,1.5)-.45)*2.4;tierra=mix(us.r,max(1.-smoothstep(-.9,1.3,borde),abierto),ce);}
      if(us.r>.075&&fuera>-3.65)tierra=max(tierra,smoothstep(.35,.70,us.r+(F3(p*.4+6.,.4)-.45)*.5)*smoothstep(.2,4.2,fuera+(F3(p*.35+4.,.35)-.45)*7.));
      // la orilla: pared a pique donde el agua come, y una franja de barro al pie
      vec3 cn=normalize(cN),gn=normalize(cross(wx,wy));float pared=0.,barrial=0.;if(vZona.y>=.02){pared=smoothstep(.80,.62,mix(cn.y,abs(gn.y),smoothstep(.55,.9,vZona.w))+(vn(wP.xz*2.3)-.5)*.12);if(pared>.01)cn=normalize(mix(cn,normalize(vec3(cn.x,.22,cn.z)),pared));}
      if(vZona.z<1.32)barrial=1.-smoothstep(.18,.80,vZona.z+(F3(p*.8+9.,.8)-.45)*.7+(b-.5)*.4);
      vec2 ej=abs(gn.x)>abs(gn.z)?vec2(0.,1.):vec2(1.,0.);if(pared>.5){p=vec2(dot(wP.xz,ej),wP.y);gx=vec2(dot(wx.xz,ej),wx.y);gy=vec2(dot(wy.xz,ej),wy.y);} // en la pared la textura va de costado: desde arriba se estira en rayas
      const float emp=0.;
      #else
      float llano=smoothstep(-.7,-.1,wP.y),dr=caja(p,vec2(0.),vec2(66.6,16.8+3.5*(b-.5))),emp=0.;if(dr<-2.72)emp=llano;else if(dr<2.3)emp=(1.-smoothstep(-1.2,1.2,dr+2.6*(F3(p*.7,.7)-.42)))*llano;
      // relieve por paralaje, solo en las piedras: se corre la textura segun la altura que ve el ojo. La tierra es chata y no lo necesita
      float cerca=uRel>0.?(1.-smoothstep(uRel*.45,uRel,dist))*step(.02,emp):0.;
      // cuanto mas rasante se mira, mas pasos. Y entre los dos ultimos se busca el punto justo: sin eso cada piedra salia cortada en fetas
      if(cerca>.01){float ras=max(V.y,.20),np=floor(mix(20.,7.,smoothstep(.15,.75,V.y))),lod=.5*log2(max(length(gx)*length(gy),1e-12))+${Math.log2(1 / T.piedra.m).toFixed(3)}+log2(float(textureSize(pN,0).x));vec2 pa=vec2(V.x,-V.z)/ras*.062*cerca*smoothstep(.0,.5,emp),q=p,qa=p;
       float hh=1.,al=textureLod(pN,q*${M('piedra')},lod).z,da=0.;for(int i=0;i<20;i++){if(al>=hh||float(i)>=np)break;qa=q;da=hh-al;hh-=1./np;q-=pa/np;al=textureLod(pN,q*${M('piedra')},lod).z;}float pas=max(al-hh,0.);p=mix(q,qa,pas/max(pas+da,1e-4));}
      vec2 uP=(vec2(wP.x,wP.z)-cajaP.xy)/cajaP.zw;uP.y=clamp(uP.y,.001,.999)*.5;vec4 gasto=texture2D(tUsoP,uP+vec2(0.,.5)),su=texture2D(tUsoP,uP);float pisado=gasto.r*llano,rueda=gasto.a*llano,mugrero=gasto.g*llano*(1.-emp);
      // en el borde, la tierra toma de a poco el color de la del campo: si no, entre un piso y el otro habia una raya (x = -330, 330; z = -290)
      float orla=1.-smoothstep(4.,46.,min(min(wP.x-cajaP.x,cajaP.x+cajaP.z-wP.x),wP.z-cajaP.y));if(orla>0.){pisado=mix(pisado,.29,orla);rueda=mix(rueda,.83,orla);mugrero*=1.-orla;}
      // en lo empinado (la loma del Fuerte, el foso) la foto va de costado: puesta desde arriba se estiraba en rayas
      vec3 cu=normalize(cN);bool parado=cu.y<.74&&emp<=0.;vec2 ej=abs(cu.x)>abs(cu.z)?vec2(0.,1.):vec2(1.,0.);if(parado){p=vec2(dot(wP.xz,ej),wP.y);gx=vec2(dot(wx.xz,ej),wx.y);gy=vec2(dot(wy.xz,ej),wy.y);}
      // al pie de las paredes: el mapa de alturas borroneado dice si hay una cerca
      float muro=smoothstep(.10,1.1,textureLod(tAlt,(wP.xz-vec2(${CENTRO[0]}.,${CENTRO[1]}.))/${AREA}.+.5,2.6).r*8.-max(wP.y,0.))*llano*(1.-orla),junto=smoothstep(.04,.55,textureLod(tAlt,(wP.xz-vec2(${CENTRO[0]}.,${CENTRO[1]}.))/${AREA}.+.5,0.).r*8.-max(wP.y,0.))*llano*(1.-orla)*(1.-emp);pisado*=1.-.75*junto; // junto: la franja de medio metro pegada a la pared, donde nadie pisa y queda la tierra suelta
      #endif
      // los surcos de las carretas. lx, lz: cuanto cambia de un pixel al otro la distancia al eje y el largo
      vec3 zx=vec3(0.),zz=zx;vec2 lx,lz;
      #ifdef USO
      float pisado=tierra*.35,rueda=tierra*cercaV,mugrero=0.,muro=0.,junto=0.,fz=cercaV*vVia.w*step(.1,vVia.z)*(1.-smoothstep(-.4,.6,borde))*(1.-pared);lx=vec2(dFdx(vVia.x),dFdy(vVia.x));lz=vec2(dFdx(vVia.y),dFdy(vVia.y));if(fz>.01)zx=surcos(vVia.x,vVia.y,floor(vVia.z*4.+.5),lx,lz)*fz;
      #else
      float leS=(1.-smoothstep(90.,170.,dist))*(1.-emp);if(leS>0.){lx=vec2(wx.z,wy.z);lz=vec2(wx.x,wy.x);if(su.y>.01)zx=surcos(su.x,wP.x,3.,lx,lz)*su.y*leS;if(su.w>.01)zz=surcos(su.z,wP.z,11.,lz,lx)*su.w*leS;}
      #endif
      float hondo=min(1.,max(zx.x,zz.x)),lomo=max(zx.z,zz.z);
      // el relieve de la tierra. Abajo del empedrado no se ve. sue: terrones, en los bordes de los surcos y en lo revuelto; donde camina la gente la tierra queda lisa. tin: lo que aclaran o escurecen los surcos y las pisadas
      float mz=smoothstep(.35,.65,fb3(p*.31+3.)),c2=fbm(p*.085+21.),hf=.5,sue=0.,h=.5,tin=1.;vec3 nt=vec3(0.,0.,1.),nm=nt;
      if(emp<1.){vec3 n1=leer(tN,p,${M('tierra')}).rgb,n2=derecha(leerG(tN,GI,p,${(1 / T.tierra.m * .57).toFixed(4)}),GI),k1=derecha(leerG(bN,GI,p+.4,${(1 / T.terron.m * .83).toFixed(4)}),GI);hf=mix(n1.z,n2.z,.45);
       sue=max(smoothstep(-.10,.16,(F3(p*.55+14.,.55)-.52)*1.1+(c2-.5)*.9-.10+rueda*.10-pisado*.35+junto*.16+(k1.z-.5)*.5),smoothstep(.25,.8,lomo+(k1.z-.5)*.7))*(1.-.7*hondo);
       nm=desn(k1,1.25);nt=normalize(mix(desn(mix(n1,n2,.35+.3*mz),1.05),nm,sue));h=mix(hf,k1.z,sue);
       if(hondo+lomo>.01){
      #ifdef USO
        float de=wx.x*wy.z-wx.z*wy.x;if(abs(de)>1e-12){vec2 gu=vec2(lx.x*wy.z-lx.y*wx.z,lx.y*wx.x-lx.x*wy.x)/de;gu/=max(1.,length(gu));vec2 pe=clamp(gu*zx.y*.075,-.85,.85);nt=normalize(nt+vec3(-pe.x,pe.y,0.));}
      #else
        vec2 pe=clamp(vec2(zz.y,-zx.y)*.075,-.85,.85);nt=normalize(nt+vec3(-pe.x,pe.y,0.)); // el costado del camino es casi z en unos y x en otros. Sacarlo de las diferencias entre pixeles daba un puntillado: el mapa guarda media precision
      #endif
        tin=(1.-.15*hondo*(.6+.8*k1.z))*(1.+.12*lomo);h*=1.-.5*hondo;}}
      // las huellas en vivo. hue: la pendiente, y cuanto se hunde (o cuanto sobresale, si es negativo). En los terrones se marca mas: sin eso, el surco de una rueda sale perfecto
      vec3 hue=vec3(0.);if(uHue.z>0.&&emp<1.){vec2 lj=abs(wP.xz-uHue.xy);float ce=(1.-smoothstep(uHue.z*.62,uHue.z,max(lj.x,lj.y)))*(1.-emp)*llano;if(ce>0.){hue=(textureGrad(tHue,wP.xz*uHue.w,wx.xz*uHue.w,wy.xz*uHue.w).rgb-.50196)*2.;hue-=clamp(hue,-.04,.04);hue*=ce*(.55+.95*h);nt=normalize(nt+vec3(-hue.x,hue.y,0.)*2.1);tin*=1.-.47*max(hue.z,0.)-.85*min(hue.z,0.);}}
      float hum=smoothstep(.37,.66,(1.-a)*.62+(.5-(b-.5)*.5)*.36+(barro-.5)*.75+(fb3(p*.4+8.)-.45)*.5+rueda*.05-pisado*.16+muro*.20+hondo*.13+max(hue.z,0.)*.16+mugrero*.06-(hf-.5)*.18);
      vec3 seco=mix(SECA,POLVO,clamp(smoothstep(.40,.70,c2*.6+a*.4)*.7+pisado*.45,0.,1.))*(.80+.40*b),moj=MOJADA*(.75+.5*b),col=mix(seco,moj,hum);rug=mix(.97,.66,hum*(.3+.7*barro));if(junto>.01){col=mix(col,mix(MOJADA*1.25,vec3(.300,.227,.150),smoothstep(.30,.62,F3(p*1.3+5.,1.3)))*(.70+.55*b),junto*.62);float ca=F3(p*6.3+3.,6.3)*.6+F3(p*17.+1.,17.)*.4;col=mix(col,vec3(.43,.39,.32)*(.6+.6*b),junto*smoothstep(.585,.64,ca)*(1.-.5*hum));} // y los pedacitos de cal que se le caen a la pared
      // pisadas de gente descalza, bueyes y caballos: donde la tierra esta blanda
      #ifdef USO
      float ma=tierra;
      #else
      float ma=(1.-emp)*llano;
      #endif
      ma*=(1.-smoothstep(9.,26.,dist))*(1.-sue*.6)*(1.-hondo);
      if(ma>.01){ma*=smoothstep(.34,.62,F3(p*.27+13.,.27)*.55+hum*.30+rueda*.22+mugrero*.14);if(ma>.01){const mat2 GH=mat2(.97,.24,-.24,.97);vec3 k=derecha(leerG(hN,GH,p,${M('huella')}),GH);nt=normalize(nt+vec3((k.xy*2.-1.)*1.25*ma,0.));tin*=1.+(k.z-.5)*.62*ma;}}
      // cuanto pasto hay
      #ifdef USO
      float fino=fb3(p*1.7),claro=0.,ar=min(1.,us.g+us.b),en=0.;if(tierra<.62)claro=smoothstep(.64,.78,FB(p*.09+41.,.09)+(fino-.45)*.35)*.62;if(ar>.22)en=smoothstep(.22,.42,ar)*(1.-tierra); // en: tierra arada
      float pas=(1.-max(tierra,claro))*(1.-max(pared,barrial));pas=clamp(mix(pas,smoothstep(.30,.62,pas*.8+(fino-.45)*.55+h*.18),1.-smoothstep(60.,140.,dist)),0.,1.);bool pelada=pas<1.||en>0.;
      #else
      float pas=(1.-llano)*(1.-smoothstep(-6.6,-7.6,wP.y))*1.25,verdor=max(gasto.b-1.,0.),ralo=min(gasto.b,1.)*(1.-emp)*(1.-pisado)*(.7+.3*verdor);if(ralo>0.)pas+=ralo*smoothstep(.50,.72,FB(p*.06+31.,.06)+muro*.10+verdor*.34);pas=min(pas,1.);bool pelada=emp<1.;
      #endif
      // el color de la tierra: donde el pasto esta cerrado, o abajo de las piedras, no hace falta la foto
      vec3 gruesa=vec3(1.);if(pelada){gruesa=leerG(bC,GI,p+.4,${(1 / T.terron.m * .83).toFixed(4)})/vec3(${T.terron.p});gruesa=mix(vec3(dot(gruesa,vec3(.33))),gruesa,.55);
       col*=mix(mix(leer(tC,p,${M('tierra')}).rgb,leerG(tC,GI,p,${(1 / T.tierra.m * .57).toFixed(4)}),.3+.4*mz)/vec3(${T.tierra.p}),gruesa,sue)*tin;
      #ifdef USO
       float orla=1.;
      #else
       const float tierra=.83;
      #endif
       if(orla>0.){float z4=FB(p*.027+23.,.027),z5=FB(p*.09+37.,.09);col*=mix(vec3(1.),mix(vec3(.70,.68,.68),vec3(1.24,1.20,1.12),smoothstep(.36,.64,z4*.6+z5*.4)),.85*(1.-hum*.4)*orla); // tierra clara y polvorienta, u oscura y pisada: sin brillo, no es agua
       col*=mix(vec3(1.),vec3(1.10,.98,.86),tierra*(1.-hum*.6)*orla);} // tierra apenas colorada en el camino, como la de Pueyrredon
      }
      #ifdef USO
      if(pas>0.){float mch=FB(p*.052+17.,.052);vec3 vp=colorPasto(p,mch,fino,b);
       if(dist<200.)vp*=mix(1.,clamp(dot(leer(gC,p,${M('pasto')}).rgb,vec3(.33))/.0435,.35,1.9),.9*(1.-smoothstep(40.,200.,dist)));
       col=mix(col,mix(vp,vec3(.070,.088,.030)*(.7+.7*fino),vZona.x*(.55+.45*smoothstep(.4,.6,mch))),pas*.96);rug=mix(rug,.96,pas);}
      // hojas caidas de los frutales: manchitas ocres y pardas, mas juntas en algunos lugares
      if(us.a>0.&&tierra<1.){float q=vn(p*13.)*.55+vn(p*29.+7.)*.45,le=1.-smoothstep(14.,45.,dist),den=us.a*(1.-tierra)*(.45+.9*F3(p*.35+12.,.35)),hj=mix(den*.55,smoothstep(.30,.42,q*den*1.5),le);col=mix(col,mix(vec3(.300,.165,.040),vec3(.150,.085,.035),vn(p*17.+3.))*(.7+.6*b),clamp(hj,0.,1.)*.80);}
      // tierra arada: surcos cada 70 cm; donde ya nacio el trigo, renglones verdes
      if(en>0.){float dir=us.g>us.b?wP.x:wP.z,su=.5+.5*sin(dir*8.976+(F3(p*.8,.8)-.45)*1.6),bro=smoothstep(.62,.82,ar),le=1.-smoothstep(35.,110.,dist);su=mix(.5,su,le);
       vec3 ta=gruesa*vec3(.128,.086,.052)*(.55+.75*b)*(.55+.75*su);ta=mix(ta,vec3(.075,.125,.028)*(.7+.6*fino),bro*mix(.5,smoothstep(.45,.8,su+(fino-.45)*.5),le)*.85);col=mix(col,ta,en);h=mix(h,su,en*.7);rug=mix(rug,.95,en);nt=normalize(mix(nt,nm,en));}
      // la barranca, de arriba a abajo: tierra negra con raices, tosca en capas, y mas oscura cuanto mas cerca del agua
      if(pared>.01){float ca=ruidoCon(vec2(p.x*.30,wP.y*5.5+3.),vec2(gx.x*.30,wx.y*5.5),vec2(gy.x*.30,wy.y*5.5)).g,gr=.55+.9*h;vec3 to=mix(vec3(.118,.070,.040),vec3(.205,.132,.078),smoothstep(.32,.62,ca)),ne=vec3(.062,.044,.029);
       to=mix(to,ne,smoothstep(.62,.26,vZona.y+(ruidoCon(vec2(p.x*1.1,7.),vec2(gx.x*1.1,0.),vec2(gy.x*1.1,0.)).g-.45)*.5));to*=mix(.42,1.,smoothstep(.10,1.05,vZona.z+(b-.5)*.5));col=mix(col,to*gr,pared);rug=mix(rug,mix(.62,.95,smoothstep(.1,.6,vZona.z)),pared);}
      // la franja de barro pisado al pie, y el fondo
      if(barrial>0.){float mj=smoothstep(.30,.02,vZona.z);col=mix(col,moj*mix(vec3(1.05,.92,.78),vec3(.62,.54,.46),mj)*(.65+.6*b),barrial*.92);rug=mix(rug,mix(.72,.40,mj),barrial);nt=normalize(mix(nt,vec3(0.,0.,1.),barrial*mix(.15,.55,mj)));}
      #else
      // pasto ralo en bordes, foso y barranca
      float fino=F3(p*1.7,1.7);if(pas>0.){pas*=smoothstep(.28,.60,fino+h*.35);col=mix(col,VERDE,pas*.88);rug=mix(rug,.95,pas);}
      #endif
      nt=normalize(mix(nt,vec3(0.,0.,1.),.10+.40*smoothstep(3.,22.,dist)+.32*smoothstep(50.,220.,dist))); // con el sol bajo, los terrones se veian como rayas negras; de lejos, sin el dibujo que se repite
      #ifndef USO
      // empedrado: la tierra tapa las juntas
      if(emp>0.){vec3 pc=leer(pC,p,${M('piedra')}).rgb,pn=leer(pN,p,${M('piedra')}).rgb;float em=smoothstep(-.10,.14,emp*1.25-.55+(pn.z-.42)*.9);
       vec3 pie=pc*vec3(.80,.80,.84)*(.62+.55*b)*mix(vec3(1.),vec3(.62,.58,.55),hum*barro);col=mix(col*mix(1.,.8,emp),pie,em);nt=normalize(mix(nt,desn(pn,1.6),max(em,emp*.6)));h=mix(h,pn.z,emp);rug=mix(rug,mix(.82,.34,hum*barro),em);}
      #endif
      // playa: arena mojada
      float ply=smoothstep(-6.7,-7.8,wP.y);
      #ifdef USO
      ply*=(1.-vZona.x)*(1.-smoothstep(.07,.45,vZona.y));
      #endif
      if(ply>0.){vec3 ba=mix(seco*vec3(.62,.66,.70),moj*vec3(1.05,1.,.95),smoothstep(.40,.62,FB(p*.05+11.,.05)));float pc=smoothstep(.485,.565,FB(p*.10+31.,.10)+(h-.5)*.10)*smoothstep(-8.13,-7.95,wP.y);if(pc>0.)ba=mix(ba,VERDE,pc*.92);col=mix(col,ba,ply);rug=mix(rug,.95,pc*ply);
       float mo=ply*smoothstep(-7.98,-8.20,wP.y+(F3(p*.9,.9)-.45)*.10);col*=mix(vec3(1.),vec3(.40,.37,.34),mo);rug=mix(rug,.34,mo);nt=normalize(mix(nt,vec3(0.,0.,1.),mo*.55));}
      // los bajos quedan mas oscuros y humedos, pero sin agua
      if(barro>=.03){float niv=(1.-fbm(p*.055+2.))*.62+(1.-b)*.38+(barro-.5)*.52-.600-emp*.045;col*=1.-.34*smoothstep(-.10,.10,niv-(h-.35)*.17)*llano;}
      #ifndef USO
      // sombra propia de las piedras hacia el sol
      if(cerca>.01&&sol.y>0.){vec2 ds=vec2(sol.x,-sol.z)/max(sol.y,.12);float so=0.;for(int i=1;i<=3;i++){float f=float(i)*.018;so=max(so,(leer(pN,p+ds*f*.9,${M('piedra')}).z-h)*.075-f);}col*=1.-clamp(so*42.,0.,.62)*cerca*emp;}
      #endif
      #ifdef USO
      oscuro=.74+.26*smoothstep(.05,.6,h);
      #else
      oscuro=mix(.74+.26*smoothstep(.05,.6,h),.42+.58*smoothstep(.05,.6,h),emp)*(1.-.10*hondo);
      #endif
      #ifdef USO
      oscuro=mix(oscuro,1.,pas*.7);nt=normalize(mix(nt,vec3(0.,0.,1.),pas*.45));
      #endif
      vec3 ba=normalize(cN);
      #ifdef USO
      ba=cn;
      #endif
      nW=normalize(vec3(nt.x,0.,-nt.y)+ba*nt.z);
      #ifdef USO
      bool parado=pared>.5;
      #endif
      if(parado)nW=normalize(vec3(ej.x*nt.x,nt.y,ej.y*nt.x)+ba*nt.z);
     diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rug;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(nW,0.)).xyz);')
      .replace('#include <lights_fragment_end>', LUZ + 'reflectedLight.directSpecular*=mix(1.,.10,smoothstep(.36,.80,rug));') // con el sol bajo y de frente, la tierra seca y el pasto brillaban blancos como si estuvieran mojados
      .replace('#include <fog_fragment>', AIRE);
  };
  m.customProgramCacheKey = () => uso ? 'suelo35' : 'suelo25'; return m;
}

// ---------- rio ----------
// Agua con barro en suspension: opaca a los treinta centimetros. Las olas vienen de rio.js en dos texturas (alto y pendiente)
export function materiaRio() {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(.128, .088, .046), roughness: .08, transparent: true, depthWrite: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = VERT(s.vertexShader).replace('#include <common>', '#include <common>\nattribute float hondo;varying float vH;varying vec3 vOr;uniform sampler2D tOlaA;uniform float t;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      {float d=max(hondo,0.),f=1.-smoothstep(160.,420.,length(position.xz-cameraPosition.xz));float a=textureLod(tOlaA,position.xz/36.,0.).x*min(1.,.12+d*1.1);
      // en lo playo la ola se frena, sigue las curvas del fondo y se empina: la fase sale del tiempo que tarda en llegar
      float ta=2.*sqrt(d+.004)/(.0196*3.13),fa=1.9*(t+ta)+1.6*sin(position.x*.045)+.9*sin(position.x*.13+1.),e=exp(1.6*(sin(fa)-1.)),am=.13*smoothstep(-.05,.18,d)*(1.-smoothstep(.35,1.1,d))+.028;vOr=vec3(e,am,fa);
      transformed.y+=(a*f+(e-.3)*am);vH=hondo+(e-.3)*am+a*min(1.,d*3.);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nflat varying vec3 cN;varying float vH;varying vec3 vOr;uniform sampler2D tOlaA,tOlaB;uniform vec4 uAni[12],uAniC,uEsp;uniform sampler2D tEsp;float esp;${COMUN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p=wP.xz;float dis=length(cameraPosition-wP),raf=smoothstep(.30,.70,fbm(p*.018+vec2(t*.02,t*.05))),ba=clamp(vH*1.4,0.,1.);
      vec4 oa=texture2D(tOlaA,p/36.),ob=texture2D(tOlaB,p/7.3),oc=texture2D(tOlaB,mat2(.8,.6,-.6,.8)*p/17.9+.37);vec2 pe=oa.yz*(.15+.85*ba)+(ob.yz*(.35+.95*raf)+oc.yz*.8)*(.25+.75*ba);
      // la ola de la orilla empuja hacia la playa
      float em=vOr.x*cos(vOr.z)*vOr.y*1.9;pe.y+=clamp(em*1.5,-.5,.5);
      // espuma: en la cresta que rompe, y una linea que queda dibujada donde llega el agua
      float ru=fb3(p*vec2(1.1,1.6)+vec2(t*.12,-t*.35))*.6+fb3(p*4.3-vec2(0.,t*.5))*.4;esp=smoothstep(.62,.95,vOr.x)*smoothstep(.02,.10,vH)*(1.-smoothstep(.30,.75,vH))*smoothstep(.34,.60,ru)*.85;
      esp=max(esp,smoothstep(.075,.012,vH)*smoothstep(.36,.62,ru)*.75);esp=max(esp,smoothstep(.13,.26,oa.x+oc.x*.5)*smoothstep(.55,.72,ru)*raf*.5*(1.-smoothstep(60.,260.,dis)));
      // el que anda por el agua: anillos que se abren, y la espuma que deja cada paso
      if(uAniC.w>0.&&distance(p,uAniC.xy)<uAniC.z)for(int i=0;i<12;i++){vec4 q=uAni[i];float a=t-q.z;if(a<0.||a>3.2)continue;vec2 d=p-q.xy;float r=length(d)+.001,x=(r-.16-.72*a)/(.085+.055*a),f=q.w*exp(-a*1.15)*smoothstep(3.2,2.,a);pe+=d/r*f*exp(-x*x*.45)*sin(x*2.2)*.62;esp=max(esp,f*smoothstep(.62,.18,r)*exp(-a*1.6)*smoothstep(.34,.62,ru)*.55);}
      // alrededor de caballos, ruedas, botes y gente: pegada a ellos es casi pareja, y a medida que se apaga se abre en islas
      float bl=0.;vec2 ue=(p-uEsp.xy)*uEsp.z;if(uEsp.w>0.&&ue.x>0.&&ue.y>0.&&ue.x<1.&&ue.y<1.){float e=texture2D(tEsp,ue).r;if(e>.004){vec2 o=min(ue,1.-ue);e*=smoothstep(0.,.06,min(o.x,o.y));float bu=fb3(p*6.3+vec2(t*.22,-t*.17))*.5+fb3(p*19.-vec2(t*.3,t*.1))*.5,lo=.66-e*.50;bl=smoothstep(lo,lo+.26,bu)*min(1.,e*2.)*.82;esp=max(esp,bl);}}
      // mas claro y rojizo donde el fondo esta cerca y el agua levanta barro
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.35,1.2,1.05),diffuseColor.rgb*vec3(.86,.92,1.02),smoothstep(.1,1.6,vH));diffuseColor.rgb*=.92+.22*fbm(p*.03+t*.01);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.60,.52,.40),vec3(.80,.77,.70),bl),esp);
      diffuseColor.a=max(smoothstep(0.,.012,vH)*(1.-exp(-max(vH,0.)*9.))*.93+.07*smoothstep(0.,.03,vH),esp*smoothstep(0.,.02,vH));oscuro=1.;nW=normalize(vec3(-pe.x,1.,-pe.y));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.07+.20*smoothstep(15.,420.,dis)+.05*raf,.85,esp);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(nW,0.)).xyz);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=uEspejo;').replace('#include <common>', '#include <common>\nuniform float uEspejo;').replace('#include <fog_fragment>', AIRE);
  }; m.customProgramCacheKey = () => 'rio9'; return m;
}

// ---------- plantas del campo ----------
// En las hojas la sombra de contacto (imagen.js) casi no va: una mata son laminas finas que se tapan entre si, y quedaba negra. Para que se sepa donde hay hojas, dejan en cero el alfa de la imagen
export const sinContacto = m => Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor });
// Hojas y ramas en tarjetas recortadas. La luz pasa a traves de la hoja, y el viento las mueve segun la altura
// enDos: para donde hay muchas hojas pisadas (los cercos y las quintas). En una copa se pisan veinte tarjetas, y cada una calculaba la luz entera para quedar tapada por la siguiente.
//   Primero va una pasada que solo escribe la profundidad, con el recorte de la hoja y sin luz (parte 'fondo'); despues la del color, que no recorta nada y pinta solo donde la profundidad es
//   exactamente la suya (parte 'color'): cada punto se ilumina una vez. Las dos partes van en userData.partes, y las usa porVista(), en recorte.js. El material entero queda para las sombras.
// malla: las hojas son de verdad y no hay nada que recortar (mundo/plantas/mallas.js). map trae solo las nervaduras, en gris; el cuarto canal del color dice que es cada punto: 1 hoja, .67 petalo, .33 tallo o fruta, 0 tronco (va con corteza).
export function materiaPlanta(map, { viento = .02, hoja = true, corte = .42, rugosa = hoja ? .72 : .92, ambiente = .5, enDos = false, malla = false, parte = '' } = {}) {
  const recorta = hoja && !malla && parte !== 'color', m = new THREE.MeshStandardMaterial({ map: malla ? null : map, roughness: rugosa, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, vertexColors: true, alphaTest: recorta ? corte : 0 }); m.defines = { ...m.defines, CAMPO: '', HORNO_PISO: '' }; m.envMapIntensity = ambiente; if (recorta) m.alphaToCoverage = true;
  if (parte === 'fondo') m.colorWrite = false; else sinContacto(m); if (parte === 'color') { m.depthFunc = THREE.EqualDepth; m.depthWrite = false; } if (enDos) m.userData.partes = ['fondo', 'color'].map(parte => materiaPlanta(map, { viento, hoja, corte, rugosa, ambiente, parte }));
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tono: { value: new THREE.Color('#b8452a') } }, malla ? { tNer: { value: map } } : null); s.vertexShader = VERT(s.vertexShader).replace('#include <common>', `#include <common>\nuniform float t;${hoja && viento < .1 ? 'varying vec3 vTo;' + TONO : ''}${malla ? 'varying vec2 vNer;' : ''}`); if (malla) s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvNer=uv;'); if (hoja && viento < .1) s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvTo=vec3(1.);\n#ifdef USE_INSTANCING\nvTo=tonoDe(instanceMatrix[3].xz);\n#endif');
    if (viento) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
    {vec2 o=vec2(instanceMatrix[3].x,instanceMatrix[3].z);float f=dot(o,vec2(.13,.17)),k=ext.x*ext.x*${viento.toFixed(4)};float r=.55+.45*sin(t*.37+o.x*.013+o.y*.009);transformed.x+=k*r*(.6+sin(t*1.5+f+position.y*.6));transformed.z+=k*r*.6*sin(t*1.9+f*1.7+position.x);${viento > .1 ? '{float d=distance(vec3(o.x,instanceMatrix[3].y+.6,o.y),cameraPosition);transformed*=smoothstep(.9,1.9,d);transformed.xz*=1.+.14*smoothstep(20.,42.,d);}' : ''}} // la mata que queda pegada a la camara no se dibuja
    #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nflat varying vec3 cN;uniform vec3 tono;${hoja && viento < .1 ? 'varying vec3 vTo;' : ''}${malla ? 'varying vec2 vNer;uniform sampler2D tNer;float corteza;' : ''}${COMUN}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\noscuro=1.;diffuseColor.rgb*=.86+.3*vn(wP.xz*.7);' + (malla ? '{float h=step(.83,vColor.a),n=texture2D(tNer,vNer).r*h;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+vec3(.045,.05,.03),n*.75)*mix(vec3(1.),vTo,h*.4);if(vColor.a<.17){corteza=mix(vn(vec2(dot(wP.xz,vec2(.8,.6))*46.,wP.y*8.)),vn(vec2(dot(wP.xz,vec2(-.6,.8))*46.,wP.y*8.+7.)),.5)*.7+vn(wP.xz*19.+wP.y*31.)*.3;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.16,1.,.82),.6)*(.45+1.15*corteza);}}' /* el tono de cada una, solo en las hojas y a medias: las flores no cambian */ : hoja && viento < .1 ? 'diffuseColor.rgb*=vTo*.86;{vec2 d=fwidth(vMapUv)*vec2(1536.,1024.);diffuseColor.a*=1.+.55*max(0.,log2(max(max(d.x,d.y),1.)));}' /* de lejos la hoja chica se promedia con el aire y desaparecia: se le devuelve el cuerpo */ : '') + 'diffuseColor.rgb=mix(diffuseColor.rgb,tono,cierto*.72);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${hoja ? 'normal*=faceDirection;' : ''}${malla ? 'if(vColor.a<.17){float ce=1.-smoothstep(5.,14.,length(vViewPosition));if(ce>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float de=dot(sx,R1);vec3 gr=sign(de)*(dFdx(corteza)*R1+dFdy(corteza)*R2)*.016*ce;gr*=min(1.,.8*abs(de)/max(length(gr),1e-12));normal=normalize(max(abs(de),1e-12)*normal-gr);}}' /* el relieve de la corteza, solo cerca */ : ''}nW=normalize(inverseTransformDirection(normal,viewMatrix));`)
      .replace('#include <lights_fragment_end>', LUZ.replace('vec3 nC=inverseTransformDirection(normalize(nonPerturbedNormal),viewMatrix);if(dot(nC,nW)<0.)nC=-nC;', 'vec3 nC=nW;') + (hoja ? 'reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.15,.55)*solC*' + (malla ? 'step(.5,vColor.a)*.17*max(-dot(nW,sol),0.)*vExt.y*vExt.y;' /* la que tiene el sol del otro lado deja pasar un poco */ : '.045*pow(max(dot(normalize(wP-cameraPosition),sol),0.),3.)*vExt.y;') : '') + (viento > .1 ? 'reflectedLight.directSpecular*=.10;reflectedLight.indirectSpecular*=.5;' : '') + (malla ? 'if(vColor.a>.83)reflectedLight.directSpecular*=mix(1.,.22,smoothstep(3.,11.,length(vViewPosition)));' /* de lejos, cada hoja es un punto y su brillo la dejaba blanca */ : '')).replace('#include <fog_fragment>', AIRE);
    fundido(s, false, parte === 'color'); if (parte) s.vertexShader = 'invariant gl_Position;\n' + s.vertexShader; // la posicion tiene que salir identica en las dos partes
    if (parte === 'fondo') s.fragmentShader = soloFondo('vec2 d=fwidth(vMapUv)*vec2(1536.,1024.);float cu=1.+.55*max(0.,log2(max(max(d.x,d.y),1.)));');
  }; m.customProgramCacheKey = () => 'pl13' + (hoja ? 'h' : '') + (malla ? 'm' : '') + viento + parte; return m;
}
// lo unico que hace falta para saber que puntos tapa una hoja: la trama del cambio de modelo, y el recorte con el mismo cuerpo que se le devuelve de lejos en el color
const soloFondo = (cuerpo, medio) => `uniform sampler2D map;uniform float alphaTest;varying vec2 vMapUv;flat varying vec2 vLod;
void main(){${TRAMA}
 ${cuerpo}float a=texture2D(map,vMapUv).a*cu;${medio ? 'a+=.5*fwidth(a);' : ''}
 #ifdef ALPHA_TO_COVERAGE
 a=smoothstep(alphaTest,alphaTest+fwidth(a),a);if(a==0.)discard;
 #else
 if(a<alphaTest)discard;
 #endif
 gl_FragColor=vec4(0.,0.,0.,a);}`;
// cada arbol tiene su tono: unos mas verdes, otros mas amarillos. Sale del lugar donde esta, asi es el mismo de lejos y de cerca
const TONO = 'vec3 tonoDe(vec2 o){vec2 q=fract(o*vec2(.1931,.2717));float a=fract((q.x+.37)*(q.y+.71)*43.7),b=fract((q.x+.11)*(q.y+.53)*91.3);return mix(vec3(.80,.94,.88),vec3(1.32,1.06,.62),a*a)*(.82+.36*b);}';
// ---------- los arboles de lejos: mundo/plantas/taller/copas.mjs ----------
// Cada punto de esas fotos junta muchas hojas. nor guarda el promedio de para donde miran, y si miran para distintos lados el promedio queda corto: de eso sale JUNTAS. Con todas iguales (1) la luz del sol es la de siempre; con las hojas para cualquier lado (0), a cada una le toca en promedio un cuarto
const JUNTAS = `float juntas=1.;
void soleadas(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 c,const in PhysicalMaterial m,inout ReflectedLight r){RE_Direct_Physical(l,p,n,v,c,m,r);r.directDiffuse+=(1.-juntas)*(.25-saturate(dot(n,l.direction)))*l.color*BRDF_Lambert(m.diffuseColor);}
#undef RE_Direct
#define RE_Direct soleadas`, LUZ_HOJA = LUZ.replace('vec3 nC=inverseTransformDirection(normalize(nonPerturbedNormal),viewMatrix);if(dot(nC,nW)<0.)nC=-nC;', 'vec3 nC=nW;');
// la hoja que tiene el sol del otro lado deja pasar un poco. Hay dos familias de arboles, y cada una lo hace de cerca a su manera (materiaPlanta). tono: cuanto lleva del tono propio de cada planta, que es lo que las distingue
const CONTRALUZ = tono => `reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.15,.55)*solC*(${tono}>.7?.045*pow(max(dot(normalize(wP-cameraPosition),sol),0.),3.)*vExt.y:${tono}>.1?.17*mix(.25,max(-dot(nW,sol),0.),juntas)*vExt.y*vExt.y:0.);`;
// al achicarse la foto, las hojas se promedian con el aire y el arbol se afina: se le devuelve el cuerpo. Los numeros salen de medir las fotos en cada tamano
const cuerpo = (map, k) => `vec2 d=fwidth(vMapUv)*vec2(${map.image.width}.,${map.image.height}.);float l=max(0.,log2(max(max(d.x,d.y),1.))),cu=1.+${k}*l*l;`;
// map: las fotos de los gajos. nor: para donde miran las hojas, parado el arbol sin girar. En el tronco map es blanco, y el color y para donde mira salen de la malla
export function materiaCopa(map, nor, { enDos = false, parte = '' } = {}) {
  const recorta = parte !== 'color', m = new THREE.MeshStandardMaterial({ map, roughness: .72, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, vertexColors: true, alphaTest: recorta ? .42 : 0 }); m.defines = { ...m.defines, CAMPO: '', HORNO_PISO: '' }; m.envMapIntensity = .5; if (recorta) m.alphaToCoverage = true;
  if (parte === 'fondo') m.colorWrite = false; else sinContacto(m); if (parte === 'color') { m.depthFunc = THREE.EqualDepth; m.depthWrite = false; } if (enDos) m.userData.partes = ['fondo', 'color'].map(parte => materiaCopa(map, nor, { parte }));
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tono: { value: new THREE.Color('#b8452a') }, tNor: { value: nor } });
    s.vertexShader = VERT(s.vertexShader).replace('#include <common>', '#include <common>\nuniform float t;uniform vec3 sol;attribute vec2 tinte;varying vec3 vTo;varying float vTinte;flat varying vec2 vGiro;' + TONO).replace('#include <fog_vertex>', '#include <fog_vertex>\nvTinte=tinte.x;vTo=vec3(1.);vGiro=vec2(1.,0.);\n#ifdef USE_INSTANCING\nvTo=tonoDe(instanceMatrix[3].xz);vGiro=normalize(instanceMatrix[0].xz);\n#endif')
      // las tarjetas estan adentro de la copa, y lo que muestran son las hojas de afuera: la sombra se busca un poco mas cerca del sol. Si no, el arbol entero quedaba a la sombra de si mismo
      .replace('#include <shadowmap_vertex>', `#ifdef USE_INSTANCING\nif(tinte.x>0.)worldPosition.xyz+=sol*tinte.y*8.*length(instanceMatrix[1].xyz);\n#endif\n#include <shadowmap_vertex>`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
    {vec2 o=vec2(instanceMatrix[3].x,instanceMatrix[3].z);float f=dot(o,vec2(.13,.17)),k=ext.x*ext.x*.0035;float r=.55+.45*sin(t*.37+o.x*.013+o.y*.009);transformed.x+=k*r*(.6+sin(t*1.5+f+position.y*.6));transformed.z+=k*r*.6*sin(t*1.9+f*1.7+position.x);} // el mismo viento que en materiaPlanta
    #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nflat varying vec3 cN;uniform vec3 tono;uniform sampler2D tNor;varying vec3 vTo;varying float vTinte;flat varying vec2 vGiro;${COMUN}`).replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + JUNTAS)
      .replace('#include <color_fragment>', `#include <color_fragment>\noscuro=1.;diffuseColor.rgb*=mix(vec3(1.),vTo,vTinte)*(.86+.3*vn(wP.xz*.7));${recorta ? `{${cuerpo(map, .036)}diffuseColor.a*=cu;diffuseColor.a+=.5*fwidth(diffuseColor.a);}` : ''}diffuseColor.rgb=mix(diffuseColor.rgb,tono,cierto*.72);`)
      .replace('#include <normal_fragment_maps>', '{vec3 n=texture2D(tNor,vMapUv).xyz*2.-1.;if(vTinte>.1){juntas=min(1.,length(n));n/=max(juntas,.01);nW=vec3(vGiro.x*n.x-vGiro.y*n.z,n.y,vGiro.y*n.x+vGiro.x*n.z);normal=normalize((viewMatrix*vec4(nW,0.)).xyz);}else{normal*=faceDirection;nW=normalize(inverseTransformDirection(normal,viewMatrix));}}')
      .replace('#include <lights_fragment_end>', LUZ_HOJA + CONTRALUZ('vTinte') + 'if(vTinte>.1){float ras=max(dot(nW,normalize(cameraPosition-wP)),0.);reflectedLight.directSpecular*=juntas*smoothstep(0.,.5,ras);}' /* la foto guarda el promedio de muchas hojas: mirado de costado y contra el sol, ese promedio brillaba como un espejo y la copa salia blanca */).replace('#include <fog_fragment>', AIRE);
    fundido(s, false, parte === 'color'); if (parte) s.vertexShader = 'invariant gl_Position;\n' + s.vertexShader; if (parte === 'fondo') s.fragmentShader = soloFondo(cuerpo(map, .036), true);
  }; m.customProgramCacheKey = () => 'co2' + parte; return m;
}
// Los de muy lejos son una foto parada que gira hacia la camara: de cada arbol hay ocho, dando la vuelta, y se ve la del lado que toca. Aparecen recien pasado uFoto.x metros, donde dejan de dibujarse los de verdad.
// Un cerco lleva una foto sola, que no gira. celdas: en que lugar de la imagen esta cada foto, de a ocho por planta (mundo/plantas/lejos.js)
export function materiaLejos(map, nor, celdas) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .95, side: THREE.DoubleSide, alphaTest: .4 }); m.defines = { ...m.defines, CAMPO: '', HORNO_PISO: '' }; m.alphaToCoverage = true; m.envMapIntensity = .4;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tono: { value: new THREE.Color('#b8452a') }, tNor: { value: nor }, uCelda: { value: celdas } });
    // lugar: x, y, z y desde que distancia (negativa: la de la ciudad, que no depende de los ajustes). forma: medio ancho, alto, giro, y cuanto se adelanta en aparecer, mas dos veces la clase: 0 arbol, 1 frutal o sauce, 2 membrillo, 3 tuna, 4 pita. cual: que planta es, y cuanto cielo ve lo de abajo y lo de arriba
    s.vertexShader = VERT(s.vertexShader).replace('vExt=ext;', 'vExt=vec2(ext.x,mix(cual.y,cual.z,position.y));').replace('#include <common>', `#include <common>\nattribute vec4 lugar,forma;attribute vec3 cual;uniform vec2 uFoto;uniform vec4 uCelda[${celdas.length / 4}];varying vec3 vTo;varying vec2 vOtra;flat varying vec4 vDe;` + TONO)
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n{float c=floor(forma.w*.5),t=c==3.?0.:c==1.||c==4.?.4:1.;vTo=mix(vec3(1.),tonoDe(lugar.xz),t);vDe.zw=vec2(c,t);}')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
      {vec2 d=cameraPosition.xz-lugar.xz;float q=forma.w>3.5?0.:fract((atan(d.x,d.y)-forma.z)/6.2831853+1.)*8.,k=floor(q+.5),r=q-k;int i=int(cual.x)*8;vec4 a=uCelda[i+int(mod(k,8.))],b=uCelda[i+int(mod(k+sign(r)+8.,8.))];vMapUv=a.xy+uv*a.zw;vOtra=b.xy+uv*b.zw-vMapUv;vDe=vec4(.5*smoothstep(.34,.5,abs(r)),forma.z,0.,0.);}`) // entre una foto y la que sigue, los puntos se reparten: no cambia de golpe
      .replace('#include <begin_vertex>', `vec3 transformed;{vec2 d=cameraPosition.xz-lugar.xz;bool cerco=forma.w>3.5;float l=length((cameraPosition-lugar.xyz)*vec3(1.,.5,1.)),f=mod(forma.w,2.);vec2 tr=lugar.w<0.?vec2(-lugar.w,1e5):vec2(min(lugar.w,uFoto.x),uFoto.y);vLod=vec2(1.-clamp((l/(tr.x*f)-.94)/.12,0.,1.),1.-clamp((l/(tr.y*f)-.94)/.12,0.,1.));vec2 e=cerco?vec2(cos(forma.z),-sin(forma.z)):normalize(vec2(d.y,-d.x));transformed=vec3(lugar.x+e.x*position.x*forma.x,lugar.y+position.y*forma.y,lugar.z+e.y*position.x*forma.x);if(vLod.x>=1.||vLod.y<=0.)transformed=vec3(0.,-9e3,0.);}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal;{vec2 d=normalize(cameraPosition.xz-lugar.xz);objectNormal=normalize(vec3(d.x*.5,.75,d.y*.5));}' /* asi miran los cercos. Los arboles lo sacan de nor */);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nflat varying vec3 cN;uniform vec3 tono;uniform sampler2D tNor;varying vec3 vTo;varying vec2 vOtra;flat varying vec4 vDe;vec2 uF;${COMUN}`).replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + JUNTAS)
      .replace('#include <map_fragment>', 'vec2 gx=dFdx(vMapUv),gy=dFdy(vMapUv);uF=fract(52.9829189*fract(dot(gl_FragCoord.yx+31.,vec2(.06711056,.00583715))))<vDe.x?vMapUv+vOtra:vMapUv;diffuseColor*=textureGrad(map,uF,gx,gy);')
      .replace('#include <color_fragment>', `#include <color_fragment>\noscuro=1.;diffuseColor.rgb*=vTo*(vDe.z>2.5?(.80+.42*vn(wP.xz*.21))*1.2:.86+.3*vn(wP.xz*.7));if(vDe.z<2.5){${cuerpo(map, .025)}diffuseColor.a*=cu;}diffuseColor.rgb=mix(diffuseColor.rgb,tono,cierto*.72);`)
      .replace('#include <normal_fragment_maps>', '{vec3 n=textureGrad(tNor,uF,gx,gy).xyz*2.-1.;if(vDe.z<1.5){juntas=min(1.,length(n));n/=max(juntas,.01);float c=cos(vDe.y),q=sin(vDe.y);nW=vec3(c*n.x+q*n.z,n.y,c*n.z-q*n.x);normal=normalize((viewMatrix*vec4(nW,0.)).xyz);}else{nW=normalize(inverseTransformDirection(vNormal,viewMatrix));normal=normalize(vNormal);}}')
      .replace('#include <lights_fragment_end>', LUZ_HOJA + 'if(vDe.z<2.5){' + CONTRALUZ('vDe.w') + '}').replace('#include <fog_fragment>', AIRE);
    fundido(s, true);
  }; m.customProgramCacheKey = () => 'lj8' + celdas.length; return m;
}
// El agua quieta y barrosa de los arroyos: refleja el cielo, con ondas chicas
export function materiaArroyo() {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(.105, .075, .042), roughness: .10, transparent: true }); m.defines = { ...m.defines, CAMPO: '', HORNO_PISO: '' };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = VERT(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nflat varying vec3 cN;uniform sampler2D tOlaB;${COMUN}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\n{vec2 p=wP.xz;vec4 a=texture2D(tOlaB,p/9.3+t*.004),b=texture2D(tOlaB,mat2(.8,.6,-.6,.8)*p/21.7-t*.003);vec2 pe=(a.yz*.16+b.yz*.20);oscuro=1.;nW=normalize(vec3(-pe.x,1.,-pe.y));float ve=smoothstep(.62,.80,fb3(p*.9+3.)+vExt.x*.34-.16);diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*fbm(p*.08)),vec3(.050,.066,.022),ve*.7);diffuseColor.a=.94*smoothstep(1.,.82,vExt.x);rug=mix(.09,.6,ve);}`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rug;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(nW,0.)).xyz);').replace('#include <lights_fragment_end>', LUZ + `
 // mirando casi al ras, el agua no refleja el cielo: refleja la orilla de enfrente, los juncos y los arboles. Sin eso, una laguna parecia un piso de cemento
 {vec3 V=normalize(wP-cameraPosition),R=reflect(V,nW);float az=atan(R.x,R.z),al=.035+.075*fbm(vec2(az*9.,3.))+.03*vn(vec2(az*60.,1.));reflectedLight.indirectSpecular*=mix(vec3(.20,.22,.14),vec3(.86,.90,.94),smoothstep(al*.55,al,R.y));}`).replace('#include <fog_fragment>', AIRE); };
  m.customProgramCacheKey = () => 'ar3'; return m;
}
