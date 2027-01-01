// Pasto de hojas de verdad, alrededor de la camara. Es todo el pasto del juego: el del campo, el de la barranca y el foso, la paja (que es pasto seco, amarillo) y el trigo recien nacido, que va en hileras.
// Los valores de CONFIG los eligio el dueño en prototipos/pasto.html. En el panel del juego se cambia hasta donde llega y cuanto hay.
//
// La idea: la computadora guarda un cuadrado de pasto y la placa lo repite alrededor de la camara. Cada hoja averigua sola, en la placa, donde esta parada:
//   - tLugar: una imagen de 128 x 128 metros que acompaña a la camara. Dice a que altura esta el piso, cuanto pasto crece, si es corto o paja, y que tan seco esta.
//   - tPisa: otra, de 64 x 64 metros, con lo que se piso hace poco.
//   - el azar sale del lugar en el mundo, no del cuadrado: por eso no se nota que se repite. Y una hoja es siempre la misma, se la mire de cerca o de lejos: al caminar ninguna se cambia por otra.
// De lejos hay menos hojas y son mas anchas: el piso queda igual de tapado, y ninguna mide menos que un punto de la pantalla (ahi es cuando titilan).
//
// Lo que no se hace, para que cueste poco:
//   - no se manda lo que no se ve. Cerca los cuadrados son de 1 m y se recortan justo; despues de 2 y de 4 m, asi son pocos. Donde no crece nada no se manda ninguno.
//   - cada escalon de distancia manda solo las hojas que le tocan (estan ordenadas: alcanza con cortar la lista).
//   - la luz, la sombra y la niebla se calculan en cada punta de la hoja, y no en cada punto de la pantalla. Las cuentas son las de materiaPlanta (materia.js).
//   - si la camara no se movio, las listas son las mismas y no se tocan.
import * as THREE from '../../src/lib/three.js';
import { RUIDO, leeRuido, FAROL_EN_PUNTA, U, AREA, CENTRO, sinContacto } from '../../src/dibujo/materia.js';
import { encarga, primeroCerca, enObra } from '../../src/dibujo/detalle.js';
import { deCamara, envia } from '../../src/dibujo/recorte.js';
import { suelo, sueloMalla, enMalla } from '../../src/terreno.js';
import { suave } from '../../src/datos.js';
import { A } from '../../src/ajustes.js';
import { via, orilla, laguna, banado, ruido } from './relieve.js';
import { parcelaEn, enCasa } from './campo.js';

// ---------- lo que se puede elegir ----------
export const CONFIG = { // los valores que eligio el dueño el 31-12
  tramos: [ // de cerca a lejos: cuantos triangulos tiene cada hoja, y hasta cuantos metros. Donde termina el ultimo se termina el pasto
    { triangulos: 3, hasta: 10 },
    { triangulos: 1, hasta: 11.5 },
    { triangulos: 1, hasta: 14 },
    { triangulos: 1, hasta: 58 },
  ],
  cuanto: .7,    // hojas: 1 son 1100 por metro cuadrado
  tupido: 3.5,   // hasta cuantos metros estan todas. Despues van quedando menos
  largo: 1.9,    // cuantas veces mas largas que un pasto comun (a 1, de 5 a 80 cm segun el lugar)
  grosor: 1.5,   // cuantas veces mas anchas (a 1, de 3 a 7 mm, mas un punto de la pantalla)
  viento: .6,
  pisar: true,   // si se aplasta al caminar
  cambia: [1.5, 4], // donde termina un anillo y empieza el otro, en veces `tupido`. Es solo para la velocidad: no se tiene que notar
};
export const TRIANGULOS = [1, 3, 5, 7, 9, 11, 13], LIMITE = 60; // cuantos puede tener una hoja, y hasta que distancia puede llegar el pasto

const TOPE = 1100, RALEA = 1.8;          // hojas por metro cuadrado, como mucho. Pasado `tupido` quedan (tupido / distancia) ^ RALEA: el ancho crece solo en proporcion a la distancia, porque de lejos se mira casi de costado y unas hojas tapan a otras
const LADOS = [1, 2, 4], PARTE = [1, .75, .13]; // los anillos: metros de lado de sus cuadrados, y que parte de las hojas guarda cada uno (mas lejos ya no hacen falta todas). Uno de 2 m son cuatro de 1 m, y uno de 4 son dieciseis: las mismas hojas en el mismo lugar, asi no se ve donde termina un anillo y empieza el otro
const MAPA = 128, N = 256, MP = MAPA / N; // metros que cubre tLugar, puntos por lado, y cuanto mide un punto
const CERCA = 16, CRECE = 80;             // al saltar a otro lugar: hasta cuantos metros se averigua en ese mismo cuadro, y a cuantos metros por segundo se extiende el resto a medida que se sabe
const EMPINADO = 1.4;                    // en una cuesta se ve el suelo de frente, y hacen falta mas hojas por metro: hasta tantas veces
const HUELLA = 64, NP = 256, LP = HUELLA / NP, SEGUNDOS = 45; // lo mismo para tPisa, y cuanto tarda en levantarse el pasto pisado
const ENTRE = Math.PI * 2 / 8.976, SURCO = 3; // un surco cada 70 cm, igual que los del piso (materia.js). SURCO: a lugar.z, que dice el anillo, se le suma esto por el rumbo de las hileras (1 o 2)

// ---------- el cuadrado de pasto ----------
// Seis de cada diez hojas nacen en matas: cada una guarda donde esta parada ella y donde esta el centro de su mata. Las otras son el colchon, pasto corto y parejo (llevan la suerte en negativo).
// Van ordenadas por turno, y para dibujar menos alcanza con cortar la lista. El colchon se va primero: de lejos ya lo hace la foto del piso
const HECHOS = {};
function cuadrado(anillo, triangulos) {
  const ya = HECHOS[anillo + ':' + triangulos]; if (ya) return ya;
  const lado = LADOS[anillo], tramos = (triangulos + 1) / 2, n = TOPE * lado * lado, quedan = Math.round(n * PARTE[anillo]), puntas = tramos * 2 + 1; let s = 1806; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
  const M = Array.from({ length: 42 }, () => [az() - .5, az() - .5, .03 + az() ** 2 * .10]); // un metro cuadrado. Los cuadrados mas grandes son este, repetido
  const H = Array.from({ length: TOPE }, (_, i) => { const bajo = i % 10 > 5, m = M[az() * M.length | 0], a = az() * 6.2832, r = m[2] * Math.sqrt(-Math.log(1 - az() * .98)), x = bajo ? az() - .5 : m[0] + Math.cos(a) * r, z = bajo ? az() - .5 : m[1] + Math.sin(a) * r; return { x, z, m: bajo ? [x, z] : m, suerte: (.001 + az()) * (bajo ? -1 : 1), t: bajo ? .30 + .70 * az() : .80 * az() }; }).sort((a, b) => a.t - b.t);
  const P = new Float32Array(quedan * puntas * 4), Q = new Float32Array(quedan * puntas * 4), I = new Uint32Array(quedan * triangulos * 3); let p = 0, q = 0;
  for (let i = 0; i < quedan; i++) {
    const de = Math.floor(i / (lado * lado)), parte = i % (lado * lado), { x, z, m, suerte } = H[de], b = i * puntas; // la hoja, y en cual de los cuadrados de 1 m esta
    for (let k = 0; k <= tramos; k++) for (const l of k < tramos ? [-1, 1] : [0]) { P.set([x, k / tramos, z, l + 3 * parte], p); Q.set([m[0], m[1], de / TOPE, suerte], p); p += 4; }
    for (let k = 0; k < tramos; k++) { const c = b + k * 2; I[q++] = c; I[q++] = c + 1; I[q++] = c + 2; if (k < tramos - 1) { I[q++] = c + 1; I[q++] = c + 3; I[q++] = c + 2; } }
  }
  return HECHOS[anillo + ':' + triangulos] = { hoja: new THREE.BufferAttribute(P, 4), mata: new THREE.BufferAttribute(Q, 4), indice: new THREE.BufferAttribute(I, 1), hojas: quedan, total: n };
}

// ---------- que crece en cada lugar ----------
const V4 = [0, 0, 0, 0], OR = { baja: 0, agua: 9, corte: 0 }, PL3 = [0, 0, 0];
// cuanto pasto pinta el piso del campo: las mismas cuentas que materiaSuelo (materia.js), asi las hojas salen donde el piso es verde. Si se cambia una hay que cambiar la otra. fuera: metros hasta el borde del camino
function pintado(X, Z, pisado, fuera, uso) {
  const F = (k, c) => leeRuido(X * k + c, c - Z * k, 1) - .45, fino = F(1.7, 0); let t = pisado;
  const cerca = fuera < 8.75 ? 1 - suave(2, 6.5, fuera + F(.3, 8) * 5) : 0; if (cerca > 0) { const borde = fuera + .9 + (leeRuido(X * .06 + 5, 5 - Z * .06) - .5) * 9 + F(.22, 2) * 7 + F(1.5, 0) * 2.4; t += (Math.max(1 - suave(-.9, 1.3, borde), suave(.45, .80, uso.ancho(X, Z) + F(.13, 3) * .35)) - t) * cerca; } // en medio de una plaza de tierra el camino no tiene banquina de pasto
  if (pisado > .075 && fuera > -3.65) t = Math.max(t, suave(.35, .70, pisado + F(.4, 6) * .5) * suave(.2, 4.2, fuera + F(.35, 4) * 7));
  if (t < .62) t = Math.max(t, suave(.64, .78, leeRuido(X * .09 + 41, 41 - Z * .09) + fino * .35) * .62); return suave(.30, .62, (1 - t) * .8 + fino * .55 + .11) ** .7; // los claros de tierra
}
function queCrece(X, Z, uso, enPlaza, o, k) { // deja en o[k...]: altura del piso, cuanto pasto (0 a 1, y hasta EMPINADO en una cuesta), corto o paja (menos de 0: mas corto todavia, de tan pisado), y que tan seco. Devuelve para donde van las hileras, si esta sembrado: 0 no, 1 a lo largo de z, 2 a lo largo de x
  if (enMalla(X, Z)) { const y = sueloMalla(X, Z); enPlaza(X, Z, y, PL3); o[k] = y; o[k + 1] = PL3[0]; o[k + 2] = PL3[1]; o[k + 3] = PL3[2]; return 0; }
  const y = suelo(X, Z), man = ruido(X * .05, Z * .05, 31), [pisado, arado, rumbo, fondo] = uso(X, Z); let hay = 1, surco = 0;
  if (enCasa(X, Z, .15) || y < -7.9 && !banado(X, Z)) hay = 0;
  if (hay) { via(X, Z, V4, 0); hay = pintado(X, Z, pisado, Math.abs(V4[0]) - V4[2], uso); }
  if (hay) { orilla(X, Z, OR); if (OR.baja > .06) hay *= .75 * suave(.40, .60, OR.agua) * (1 - suave(.40, .60, OR.corte)); }
  if (hay) { if (laguna(X, Z) * 3.6 > .5) hay = 0; if (hay && arado > .45 && pisado < .4) { if (arado > .66 && parcelaEn(X, Z)?.cul === 'trigo') { surco = rumbo; hay *= .62 * suave(.14, .34, ruido(X * .11, Z * .11, 79)); } else hay = 0; } } // la tierra arada esta pelada, salvo donde ya nacio el trigo
  if (hay && Math.abs(V4[0]) - V4[2] > 3 && parcelaEn(X, Z)?.cul === 'alfalfa') hay *= .25; if (hay && banado(X, Z) > .5) hay *= .5;
  const patio = hay > 0 && !surco && (fondo > .03 || enCasa(X, Z, 5 + man * 9)); if (patio) hay *= .62; // en el patio de una casa el pasto esta comido por las aves y pisado: es corto y ralo
  o[k] = y; o[k + 1] = Math.max(0, (hay - .08) / .92); o[k + 2] = patio ? man * .4 : pisado > .3 ? -.45 * suave(.3, .7, pisado) : man; o[k + 3] = Math.max(0, Math.min(1, (ruido(X * .021, Z * .021, 57) - .36) * 4)); return surco; // de menos de .08 no se veia nada, y se mandaban las hojas igual
}

// ---------- la hoja, en la placa ----------
const f = (x, d = 1) => x.toFixed(d);
const HOJA = `
attribute vec4 hoja,mata;attribute vec3 lugar; // hoja: donde nace, a que altura de la hoja va este punto (0 a 1) y de que lado (-1 a 1, mas 3 por el numero del cuadrado de 1 m). mata: el centro de su mata, su turno y su suerte. lugar: el centro del cuadrado, y de que anillo es (mas las hileras, si esta sembrado)
uniform sampler2D tLugar,tPisa,tLuzP;uniform float uCuanto,uTupido,uHasta,uLargo,uGrosor,uViento,uPisar,uPunto,uRecta,t,kLuz,cierto,fogDensity;uniform vec2 lTop,uCambia;uniform vec3 sol,solC,lAb,fogColor;centroid varying vec3 vColor;${RUIDO}${FAROL_EN_PUNTA}
#if NUM_DIR_LIGHTS > 0
struct DirectionalLight{vec3 direction;vec3 color;};uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
#endif
#if NUM_DIR_LIGHT_SHADOWS > 0
struct DirectionalLightShadow{float shadowIntensity;float shadowBias;float shadowNormalBias;float shadowRadius;vec2 shadowMapSize;};uniform DirectionalLightShadow directionalLightShadows[NUM_DIR_LIGHT_SHADOWS];uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];uniform highp sampler2DShadow directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
#endif
float azar(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
// el mismo color que tiene el piso en ese lugar (materiaSuelo, en materia.js): manchones de verde, de paja, rojizos y de trebol. Lo rojizo es tierra, y en una hoja queda pajizo
vec3 colorPiso(vec2 p){float man=fbm(p*.011+3.),mch=fbm(p*.052+17.),z1=fbm(p*.0067+51.),z2=fbm(p*.021+77.),z3=fbm(p*.043+91.);vec3 c=mix(vec3(.088,.108,.030),vec3(.190,.155,.066),smoothstep(.36,.66,man*.55+mch*.5));
 c=mix(c,vec3(.062,.118,.024),smoothstep(.52,.62,z1*.6+z2*.4)*.85);c=mix(c,vec3(.265,.205,.085),smoothstep(.54,.63,z2*.65+(1.-z1)*.35)*.85);c=mix(c,vec3(.165,.098,.044),smoothstep(.60,.68,z3)*.6);c=mix(c,vec3(.040,.092,.026),smoothstep(.60,.66,fbm(p*.075+63.))*.80)*1.3;
 return mix(c,vec3(dot(c,vec3(.36)))*vec3(1.12,1.10,.52),.75*smoothstep(1.05,1.45,c.r/c.g));}
vec2 vuelta(vec2 p,float v){if(mod(v,2.)>.5)p.x=-p.x;if(mod(floor(v*.5),2.)>.5)p.y=-p.y;return v>3.5?p.yx:p;} // el mismo cuadrado, puesto de ocho maneras
void main(){
 gl_Position=vec4(2.,2.,2.,1.);vColor=vec3(0.); // fuera de la pantalla: asi queda la hoja que no toca dibujar
 float y=hoja.y,parte=floor((hoja.w+1.5)/3.),lado=hoja.w-3.*parte;int e=int(lugar.z+.5),surco=e/${SURCO};e-=surco*${SURCO};
 float mide=e<1?1.:e<2?2.:4.;vec2 o=lugar.xy+vec2(mod(parte,mide),floor(parte/mide))+.5-mide*.5; // el centro de su cuadrado de 1 m
 vec2 oM=mod(o,64.);float v=floor(azar(oM+.5)*7.999);vec2 m=vuelta(mata.xy,v),c=o+fract(m+vec2(azar(oM+3.1),azar(oM+5.3)))-.5,q=c+vuelta(hoja.xz,v)-m; // cada cuadrado corre sus matas y las da vuelta a su manera
 if(surco>0){float w=surco==1?q.x:q.y,hi=((floor(w/${f(ENTRE, 6)}+.25)+.25)*${f(ENTRE, 6)}-w)*.88;vec2 k=surco==1?vec2(hi,0.):vec2(0.,hi);q+=k;c+=k;} // lo sembrado: cada hoja se corre hasta su hilera
 vec4 lu=textureLod(tLugar,q*${f(1 / MAPA, 8)},0.);vec3 aca=cameraPosition-vec3(q.x,lu.x-.02,q.y);float d=length(aca),a1=azar(mod(c,64.)),s=fract(abs(mata.w)+azar(oM+9.7)),s3=fract(s*913.7);
 if(e>0&&d<uCambia[e-1]||e<2&&d>=uCambia[e])return; // la dibuja el otro anillo
 // cuantas quedan a esta distancia, y si le toca a esta
 float cerca=min(1.,uTupido/d),quedan=pow(cerca,${f(RALEA, 2)})*uCuanto*1.10*max(lu.y,1.)*(1.-smoothstep(uHasta*.72,uHasta,d));
 float k=smoothstep(0.,.25,1.-mata.z/max(quedan,1e-5))*smoothstep(a1-.10,a1+.10,lu.y*1.2-.1)*smoothstep(.25,.6,d);
 if(k<.01)return;
 float a2=azar(mod(c,64.)+17.3),bajo=step(mata.w,0.),s2=fract(s*57.31);
 // corto, mediano o paja: lo decide el lugar, y cada mata se aparta un poco
 float tipo=lu.z+(a1-.5)*.5,med=smoothstep(.50,.62,tipo),paja=smoothstep(.70,.80,tipo),h=mix(mix(.08+.20*a2*a2,.20+.26*a2,med),.38+.40*a2,paja)*(.55+.55*s2);h=mix(h,(.035+.075*s2)*(1.+.9*med),bajo)*uLargo*(.6+.4*min(lu.y,1.))*(1.+min(lu.z,0.))*k;if(surco>0)h=(.09+.12*s2)*(.8+.4*a2)*k; // el trigo sembrado en otoño, en invierno mide un palmo
 float pisa=d<30.?uPisar*textureLod(tPisa,q*${f(1 / HUELLA, 8)},0.).r:0.;
 // para que lado cae: para afuera de su mata, cada una con su capricho. El viento son rafagas que corren por el campo
 float an=s3*6.2832;vec2 fu=q-c;fu=normalize(fu/max(length(fu),.02)+vec2(cos(an),sin(an))*.9);const vec2 W=vec2(.80,.60);
 float ra=smoothstep(.30,.66,fb3(q*.16-W*t*.55)),fz=uViento*(.06+.60*ra)*(.45+.55*smoothstep(.06,.45,h));vec2 cae=fu*h*(.18+.55*s*s+.25*paja*s2)+W*h*fz*.75+fu.yx*vec2(1.,-1.)*h*sin(t*(4.+3.*s2)+s*40.)*.10*uViento*(.3+ra);
 if(surco>0)cae*=.6;cae=mix(cae,normalize(fu+W*.3)*h*.96,pisa);float l=length(cae),tope=h*.96;if(l>tope){cae*=tope/l;l=tope;}float sube=sqrt(max(h*h-l*l,1e-6))*mix(1.,.5,pisa);
 // la hoja es una curva: sale parada y se dobla
 vec3 B=vec3(cae.x*.22,sube*.72,cae.y*.22),C=vec3(cae.x,sube,cae.y),T=normalize(2.*(1.-y)*B+2.*y*(C-B)+vec3(0.,1e-4,0.)),p=2.*y*(1.-y)*B+y*y*C;float recta=clamp(d/uRecta*1.25-.25,0.,1.);p=mix(p,y*C,recta); // se endereza de a poco, a lo largo de varios metros: cuando le toca quedar en un solo triangulo ya tiene esa forma, y no salta
 // ancho: el de verdad, mas lo que haga falta para tapar igual con menos hojas, mas un punto de la pantalla: asi una hoja sola tambien se ve. De canto casi no se veria: se la gira un poco hacia la camara
 float w=mix(.0034,.0068,s3)*(1.+.25*med)*(1.-.25*bajo)/cerca;w=max((w+uPunto*d)*uGrosor,uPunto*d);w=min(w,h*(.15+.2*uGrosor))*mix(1.-pow(y,2.6),1.-y,recta)*k;
 vec3 der=normalize(vec3(aca.z,0.,-aca.x)+1e-5),S=vec3(cos(an*1.7),0.,sin(an*1.7));S*=sign(dot(S,der)+1e-5);S=normalize(mix(S,der,.55));
 vec3 va=p+S*lado*w*.5-aca,P=cameraPosition+va;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*va,1.); // va: desde la camara. A 3 km de la plaza, en metros del mundo no alcanzan los decimales para una hoja
 // una hoja es tan fina que el sol la atraviesa: se ilumina siempre la cara que da al sol, y si la camara mira la otra, la luz sale mas verde y mas amarilla
 vec3 n=normalize(cross(S,T));n*=sign(dot(n,sol)+1e-5);float traves=smoothstep(.15,-.15,dot(n,normalize(aca)));n=normalize(n+S*lado*.45);n=normalize(mix(n,vec3(0.,1.,0.),.50+.35*smoothstep(3.,14.,d)));
 // color: el del piso, mas claro hacia la punta. En invierno cada mata tiene hojas secas, y la paja es casi toda seca
 vec3 cp=colorPiso(q+vec2(a1-.5,a2-.5)*2.4);float amar=smoothstep(.62,1.25,cp.r/cp.g),seca=step(1.-(mix(.07,.40,amar)*(.5+.5*lu.w)+.40*paja*amar)*(1.-.6*bajo),fract(s*311.7)),puntaSeca=smoothstep(.45,1.,y)*(.10+.5*s2*lu.w)*(.35+.65*amar);vec3 co=mix(cp,vec3(.120,.150,.042),.38);co=mix(co,vec3(.275,.240,.135),max(seca*.78,puntaSeca*.7))*mix(vec3(1.),vec3(1.02,1.08,.72),traves);if(surco>0)co=mix(vec3(.044,.098,.024),vec3(.092,.142,.036),a2)*mix(vec3(1.),vec3(1.02,1.08,.72),traves);
 // al pie llega poca luz: menos cuanto mas alto y mas junto el pasto
 float ho=mix(min(mix(.55,.28,smoothstep(.08,.35,h))*mix(1.,1.7,pisa),1.),1.,smoothstep(0.,.75,y));
 co*=(.66+.60*fract(s*77.7))*(.82+.36*a2)*mix(.62,1.32,y)*mix(.62,1.,ho)*(.86+.3*vn(P.xz*.7));co=mix(co,vec3(.479,.060,.023),cierto*.72); // cierto: el tono que muestra que es dato y que es invencion
 // la luz del cielo (LUZ, en materia.js): a campo abierto es una sola; cerca de la plaza esta calculada de antes
 bool fijas=true;vec3 luz=lAb;vec2 uH=(P.xz+n.xz*2.-vec2(${f(CENTRO[0])},${f(CENTRO[1])}))/${f(AREA)}+.5;if(kLuz>.5&&uH.x>.002&&uH.y>.002&&uH.x<.998&&uH.y<.998){vec3 b=textureLod(tLuzP,uH,0.).rgb;luz=llama(b*b*lTop.x);fijas=false;}
 luz=luz*ho*(.74+.30*n.y)+solC*(.191*max(sol.y,0.)*(.5-.5*n.y)*ho)*vec3(.24,.17,.10);luz=mix(luz,dot(luz,vec3(.3,.5,.2))*vec3(2.1,1.62,1.13),.8*smoothstep(.55,.25,ho));
 // el sol, con su sombra. De frente al sol la hoja se enciende
 #if NUM_DIR_LIGHTS > 0
 float da=1.;
 #if NUM_DIR_LIGHT_SHADOWS > 0
 {vec4 m=directionalShadowMatrix[0]*vec4(P+n*directionalLightShadows[0].shadowNormalBias,1.);m.xyz/=m.w;m.z+=directionalLightShadows[0].shadowBias;if(m.x>=0.&&m.x<=1.&&m.y>=0.&&m.y<=1.&&m.z<=1.)da=mix(1.,texture(directionalShadowMap[0],m.xyz),directionalLightShadows[0].shadowIntensity);}
 #endif
 float cs=max(dot(normalize(va),sol),0.);luz+=directionalLights[0].color*(.3183*max(dot(n,sol),0.)*da*mix(.45,1.,ho))*(1.+vec3(.60,.55,.25)*cs*cs*ho);
 #endif
 if(vela>0.)luz+=velas(P,n,fijas)*.32*ho;
 // el brillo del cielo, mas fuerte de costado, y la niebla (AIRE, en materia.js)
 vec3 brillo=lAb*(.06*ho*(.3+.7*pow(1.-max(dot(n,aca/d),0.),3.)));float L=length(va),a=max(cameraPosition.y+9.,0.)/26.,b=max(P.y+9.,0.)/26.,aire=abs(b-a)<.002?exp(-a):(exp(-a)-exp(-b))/(b-a);
 vColor=mix(co*luz+brillo,fogColor+solC*pow(max(dot(va/L,sol),0.),7.)*.22*step(0.,sol.y),1.-exp(-pow(fogDensity*L*(.35+.95*aire),1.35)));
}`;

// uso(x, z): que hay en ese lugar del campo: [pisado, arado, rumbo de los surcos, fondo de una casa]. enPlaza(x, z, y, o): lo mismo de la ciudad, que ya viene resuelto (y: la altura del piso): deja en o cuanto pasto, si es corto o paja, y que tan seco
export function ponerPasto({ esc, uso, enPlaza, config = structuredClone(CONFIG) }) {
  const G = new THREE.Group(); G.name = 'pasto'; esc.add(G);
  const lugares = new Float32Array(N * N * 4), tLugar = new THREE.DataTexture(lugares, N, N, THREE.RGBAFormat, THREE.FloatType), pisado = new Uint8Array(NP * NP), tPisa = new THREE.DataTexture(pisado, NP, NP, THREE.RedFormat, THREE.UnsignedByteType);
  for (const t of [tLugar, tPisa]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; } tPisa.unpackAlignment = 1;
  const u = Object.fromEntries(['uCuanto', 'uTupido', 'uHasta', 'uLargo', 'uGrosor', 'uViento', 'uPisar', 'uPunto', 'uRecta'].map(k => [k, { value: 0 }])), { t, sol, solC, lAb, tLuzP, kLuz, lTop, tRuido, vela, fiesta, uMano, uFar, uPared, tVel, cierto } = U;
  const mat = sinContacto(new THREE.ShaderMaterial({ name: 'pasto', side: THREE.DoubleSide, lights: true, fog: true, vertexShader: HOJA, fragmentShader: 'centroid varying vec3 vColor;void main(){gl_FragColor=vec4(max(vColor,0.),1.);}' }));
  mat.uniforms = Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]), { t, sol, solC, lAb, tLuzP, kLuz, lTop, tRuido, vela, fiesta, uMano, uFar, uPared, tVel, cierto, tLugar: { value: tLugar }, tPisa: { value: tPisa }, uCambia: { value: new THREE.Vector2() } }, u);

  // ---------- los escalones: cada uno es un dibujo, con su cantidad de triangulos y de hojas ----------
  let niveles = LADOS.map(() => []), hasta = 0, cambios = [0, 0], vista = new Float64Array(20), cambio = true;
  const desde = e => e ? cambios[e - 1] : 0, fino = e => Math.min(cambios[e] ?? hasta, hasta); // desde y hasta donde va cada anillo
  function arma() { // hay que llamarla cada vez que se cambia algo de config, o los ajustes del panel
    const c = config, tope = Math.min(LIMITE, A.pastoLejos); let ant = 0; const T = c.tramos.map(q => ({ triangulos: q.triangulos, hasta: ant = Math.max(ant, Math.min(tope, q.hasta)) })); hasta = ant; ve = Math.min(ve, hasta); u.uHasta.value = ve; cambios = c.cambia.map(v => v * c.tupido); mat.uniforms.uCambia.value.fromArray(cambios); cambio = true;
    Object.entries({ uCuanto: c.cuanto * A.pastoCuanto / 100, uTupido: c.tupido, uLargo: c.largo, uGrosor: c.grosor, uViento: c.viento, uPisar: +c.pisar, uRecta: Math.max(.01, ...T.filter(q => q.triangulos > 1).map(q => q.hasta)) }).forEach(([k, v]) => { u[k].value = v; });
    const cortes = [...new Set(T.map(q => q.hasta))]; for (let d = 1.6; d < hasta; d *= 1.25) if (!cortes.some(e => Math.abs(e - d) < e * .12)) cortes.push(d); cortes.sort((a, b) => a - b); // los que elige config, y otros en el medio para no mandar hojas de mas
    const firma = JSON.stringify([T, cambios]); if (firma === arma.firma) return; arma.firma = firma; for (const q of niveles.flat()) { G.remove(q.o); q.g.dispose(); }
    niveles = LADOS.map((lado, anillo) => cortes.map((fin, i) => ({ de: i ? cortes[i - 1] : 0, fin })).filter(({ de, fin }) => fin > desde(anillo) && de < fino(anillo)).map(({ de, fin }) => {
      const triangulos = T.find(q => de < q.hasta).triangulos, h = cuadrado(anillo, triangulos), g = new THREE.InstancedBufferGeometry(), caben = (Math.ceil(Math.min(fin, fino(anillo)) / lado) * 2 + 3) ** 2, a = new THREE.InstancedBufferAttribute(new Float32Array(caben * 3), 3).setUsage(THREE.DynamicDrawUsage);
      g.setIndex(h.indice); g.setAttribute('hoja', h.hoja); g.setAttribute('position', h.hoja); /* no se usa, pero sin ella three no dibuja los bordes de los triangulos */ g.setAttribute('mata', h.mata); g.setAttribute('lugar', a); g.instanceCount = 0; // los escalones con los mismos triangulos comparten la memoria de las hojas
      const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = -5; G.add(o); // antes que el piso: lo que tapa el pasto ya no se pinta
      return { o, g, a, L: a.array, h, triangulos, fin, n: 0, d: 0, mas: 1, hojas: 0 };
    }));
  }

  // la imagen del lugar se da vuelta sobre si misma: al caminar entran solo los puntos nuevos, y pisan a los que quedaron atras.
  // sabe: hasta cuantos metros de `centro` esta al dia. ve: hasta donde se dibuja, que nunca pasa de ahi: mas lejos la imagen todavia tiene lo del lugar anterior, y saldrian hojas enterradas o en el aire
  const deX = new Int32Array(N * N).fill(1 << 30), deZ = new Int32Array(N * N).fill(1 << 30), surcos = new Uint8Array(N * N), centro = [1e9, 1e9]; let sabe = 0, ve = 0;
  function* llena(ci, cj, radio = MAPA / 2) { let n = 0; const m = radio / MP; for (let j = cj - m; j < cj + m; j++) for (let i = ci - m; i < ci + m; i++) { const k = (j & N - 1) * N + (i & N - 1); if (deX[k] === i && deZ[k] === j) continue; deX[k] = i; deZ[k] = j; surcos[k] = queCrece((i + .5) * MP, (j + .5) * MP, uso, enPlaza, lugares, k * 4); if (++n % 50 === 0) yield; } if (n) tLugar.needsUpdate = cambio = true; sabe = radio; }
  function* anillos(ci, cj) { yield* llena(ci, cj, CERCA * 2); yield* llena(ci, cj); } // lo que no entro en el primer cuadro, de adentro para afuera
  function sigue(c) {
    const ci = Math.round(c.x / MP / 4) * 4, cj = Math.round(c.z / MP / 4) * 4, corre = Math.max(Math.abs(ci - centro[0]), Math.abs(cj - centro[1])); if (!corre || corre <= 16 && enObra('pasto')) return;
    olvida(ci * MP, cj * MP); centro[0] = ci; centro[1] = cj; if (corre > 16) { primeroCerca('pasto', llena(ci, cj, CERCA), anillos(ci, cj)); ve = 0; } else { sabe = Math.min(sabe, MAPA / 2 - corre * MP); encarga('pasto', llena(ci, cj)); }
  }
  function alcanza(c, dt) { const hay = Math.min(hasta, sabe - Math.max(Math.abs(c.x - centro[0] * MP), Math.abs(c.z - centro[1] * MP)) - MP * 2), v = Math.min(hay, Math.max(ve + CRECE * dt, CERCA - 2)); if (v !== ve) { ve = v; u.uHasta.value = v; cambio = true; } }

  // lo pisado: un byte por punto, que se marca al pasar y baja solo. vivas: cuales no estan en cero, para no recorrer los 65.536. Se manda a la placa unas cinco veces por segundo, y nada si nadie piso
  const vivas = new Int32Array(NP * NP), TIC = SEGUNDOS / 255; let nv = 0, reloj = 0, px = 0, pz = 0;
  function pisa(x, z, r, fuerza = 1) {
    for (let j = Math.floor((z - r) / LP), jf = Math.floor((z + r) / LP); j <= jf; j++) for (let i = Math.floor((x - r) / LP), f = Math.floor((x + r) / LP); i <= f; i++) { const v = 255 * fuerza * (1 - suave(r * .45, r * 1.15, Math.hypot((i + .5) * LP - x, (j + .5) * LP - z))) | 0, k = (j & NP - 1) * NP + (i & NP - 1); if (v < 12 || pisado[k] >= v - 20) continue; if (!pisado[k]) vivas[nv++] = k; pisado[k] = v; tPisa.needsUpdate = true; }
  }
  function levanta(dt) { if (!nv) { reloj = 0; return; } reloj += dt; const baja = Math.floor(reloj / TIC); if (!baja) return; reloj -= baja * TIC; for (let i = nv - 1; i >= 0; i--) { const k = vivas[i]; if (pisado[k] > baja) pisado[k] -= baja; else { pisado[k] = 0; vivas[i] = vivas[--nv]; } } tPisa.needsUpdate = true; }
  function olvida(x, z) { // la imagen se repite cada 64 m: lo que quedo atras volveria a aparecer adelante. En 1 se borra solo, en el proximo tic
    const a = Math.round(x / LP) - NP / 2, b = Math.round(z / LP) - NP / 2; for (let q = 0; q < nv; q++) { const k = vivas[q], i = px + ((k & NP - 1) - px & NP - 1), j = pz + ((k >> 8) - pz & NP - 1); if (i < a || i >= a + NP || j < b || j >= b + NP) pisado[k] = 1; } px = a; pz = b;
  }

  // un cuadrado donde no crece nada (sembrado, camino, agua) ni se manda. Se miran sus puntos y los de alrededor, que la placa mezcla con ellos
  function pelado(x, z, lado) { const a = Math.round(x / MP) - 1, b = Math.round(z / MP) - 1, e = lado / MP + 1; for (let j = b; j <= b + e; j++) for (let i = a; i <= a + e; i++) if (lugares[((j & N - 1) * N + (i & N - 1)) * 4 + 1] > 0) return false; return true; }
  const alturaEn = (i, j) => lugares[((j & N - 1) * N + (i & N - 1)) * 4];
  const PL = deCamara().P; // los planos de la vista (recorte.js)
  function cabe(x, y, z, a, h) { for (let k = 0; k < 20; k += 4) if (PL[k] * x + PL[k + 1] * y + PL[k + 2] * z + PL[k + 3] < -((Math.abs(PL[k]) + Math.abs(PL[k + 2])) * a + Math.abs(PL[k + 1]) * h)) return false; return true; } // si una caja toca la vista: con esferas entraban a la lista los cuadrados pegados a los pies, que no se ven
  function seMovio(cam, alto) { const A = cam.matrixWorld.elements, B = vista; let si = cambio; for (let i = 0; i < 16; i++) if (B[i] !== A[i]) { B[i] = A[i]; si = true; } if (B[16] !== cam.fov || B[17] !== cam.aspect || B[18] !== alto) { B[16] = cam.fov; B[17] = cam.aspect; B[18] = alto; si = true; } cambio = false; return si; }
  function cuadro(cam, alto, dt) { // despues de mirar(cam), de recorte.js. alto: puntos de alto del lienzo
    const c = cam.position, cx = c.x, cy = c.y, cz = c.z, va = hasta > 0 && u.uCuanto.value > 0 && cy - suelo(cx, cz) < 40; if (G.visible !== va) { G.visible = va; cambio = true; } if (!va) return; sigue(c); alcanza(c, dt); levanta(dt); if (!seMovio(cam, alto)) return; u.uPunto.value = 2 * Math.tan(cam.fov * Math.PI / 360) / alto;
    for (let e = 0; e < LADOS.length; e++) {
      const V = niveles[e]; for (let i = 0; i < V.length; i++) { V[i].n = 0; V[i].d = 1e9; V[i].mas = 1; } const lado = LADOS[e], m = lado / 2, R = Math.min(fino(e), ve), empieza = desde(e), alza = .4 * u.uLargo.value, ancho = m + .25 * u.uLargo.value, alto2 = alza + .1 + m * .15, desnivel = .3 + m * .3, a = Math.floor((cx - R) / lado), af = Math.floor((cx + R) / lado), b = Math.floor((cz - R) / lado), bf = Math.floor((cz + R) / lado);
      if (V.length) for (let j = b; j <= bf; j++) for (let i = a; i <= af; i++) {
        const x = i * lado + m, z = j * lado + m, ax = Math.abs(x - cx), az = Math.abs(z - cz), dx = Math.max(0, ax - m), dz = Math.max(0, az - m); if (dx * dx + dz * dz > R * R) continue;
        const aca = (Math.floor(z / MP) & N - 1) * N + (Math.floor(x / MP) & N - 1), i0 = Math.floor((x - m) / MP), j0 = Math.floor((z - m) / MP), i1 = i0 + lado / MP, j1 = j0 + lado / MP, ya = alturaEn(i0, j0), yb = alturaEn(i1, j0), yc = alturaEn(i0, j1), yd = alturaEn(i1, j1), y0 = Math.min(ya, yb, yc, yd), y1 = Math.max(ya, yb, yc, yd), y = (y0 + y1) / 2, sube = (y1 - y0) / 2; // en la loma del Fuerte un cuadrado de 4 m tiene 7 de desnivel
        const ay = Math.abs(cy - y), dy = Math.max(0, ay - desnivel - sube), d = Math.sqrt(dx * dx + dz * dz + dy * dy); if (d >= R || e && (ax + m) ** 2 + (az + m) ** 2 + (ay + desnivel + sube) ** 2 < empieza * empieza || !cabe(x, y + alza, z, ancho, alto2 + sube) || pelado(x - m, z - m, lado)) continue;
        let q = 0; while (q < V.length - 1 && d >= V[q].fin) q++; const w = V[q], p = w.n++ * 3; w.L[p] = x; w.L[p + 1] = z; w.L[p + 2] = e + SURCO * surcos[aca]; if (d < w.d) w.d = d; if (lugares[aca * 4 + 1] > 1) w.mas = EMPINADO;
      }
      for (let i = 0; i < V.length; i++) { const q = V[i]; q.o.visible = q.n > 0; if (!q.n) continue; q.g.instanceCount = q.n; envia(q.a, q.n); q.hojas = Math.min(q.h.hojas, Math.ceil(q.h.total * Math.min(1, config.tupido / Math.max(q.d, empieza)) ** RALEA * u.uCuanto.value * 1.10 * q.mas)); q.g.setDrawRange(0, q.hojas * q.triangulos * 3); }
    }
  }
  arma();
  return { G, u, mat, config, arma, cuadro, pisa, pisadas: () => nv, cuenta: () => niveles.flat().reduce((s, q) => { if (q.n) { s.cuadrados += q.n; s.hojas += q.n * q.hojas; s.triangulos += q.n * q.hojas * q.triangulos; s.dibujos++; } return s; }, { cuadrados: 0, hojas: 0, triangulos: 0, dibujos: 0 }) };
}
