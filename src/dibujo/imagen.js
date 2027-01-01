// De la escena a la pantalla: 1) la escena, en un lienzo aparte con varias muestras por punto; 2) la sombra de contacto; 3) un solo paso final, con el revelado (AgX), el color y el grano.
// Antes el revelado era un paso aparte, que escribia en otro lienzo con muestras: medio milisegundo y 100 MB para nada.
//
// Sombra de contacto: donde algo se apoya en otra cosa llega menos luz del cielo. En vez de dibujar la escena de nuevo para saber que hay (asi lo hace GTAOPass, y costaba 7 ms), usa la profundidad que
// dejo la escena: de cada punto se sabe a que distancia esta, y con los de al lado, para donde mira. Se calcula a media resolucion, mirando unos puntos en espiral alrededor (la cuenta es la de
// "Scalable Ambient Obscurance", McGuire 2012), se alisa sin cruzar bordes, y al ampliarla cada punto toma solo los vecinos que estan a su misma profundidad: es la idea de lightEdges.js, de WeedJS.
// Sol en el polvo del aire: en el mismo paso, por cada punto se camina desde la camara hasta lo que se ve, y en cada tranco se pregunta al mapa de sombras si ahi da el sol. Lo que junta se suma al final: por eso bajo la
// Recova se ven los chorros de luz entre los pilares. Va a media resolucion y se alisa y se amplia junto con la sombra de contacto, asi que cuesta solo la caminata.
import * as THREE from '../lib/three.js';
import { tRuido } from './materia.js'; import { ponerLente, DISCO } from './lente.js';

const TRI = new THREE.BufferGeometry(); TRI.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const VERT = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', LEE = 'uniform highp sampler2D tD;uniform vec4 K;float hondo(vec2 p){return K.x/(K.y*textureLod(tD,p,0.).r+K.z);}'; // K: para pasar de la profundidad guardada a metros

const CONTACTO = `varying vec2 u;uniform vec2 px,tan2;uniform float radio,alto,fuerza;${LEE}
uniform highp sampler2DShadow tS;uniform mat3 sM,aM;uniform vec3 sA,hSol,ojo,haz,vA,vB;uniform sampler2D tAlt,tRuido; // sM sA: de la camara al mapa de sombras. aM ojo: al mundo. hSol: donde esta el sol, visto desde la camara. haz: fuerza, hasta donde, y cuanto mas polvo hay bajo techo. tAlt: el mapa de alturas de la ciudad (mapaAlturas, en visor.js). vA vB: dos ejes cruzados con el sol, para las vetas
float rayos(vec3 P,float g){if(haz.x<=0.)return 0.;float T=min(length(P),haz.y),s=0.;vec3 d=normalize(P),q=sM*d,v=aM*d;float m=dot(d,hSol),f=.05+.064/pow(1.36-1.2*m,1.5),w=T/float(PASOS),e=haz.z*(.12/f+.35);
for(int i=0;i<PASOS;i++){float x=(float(i)+g)/float(PASOS),a=x*x*T;vec3 c=sA+q*a;float l=all(greaterThan(c,vec3(0.)))&&all(lessThan(c,vec3(1.)))?texture(tS,vec3(c.xy,c.z-.0003)):1.;vec3 p=ojo+v*a;vec2 ua=(p.xz-vec2(0.,-10.))/720.+.5;float te=textureLod(tAlt,ua,0.).r*8.,n=1.,b=te>1.6&&max(abs(ua.x-.5),abs(ua.y-.5))<.5?smoothstep(.4,1.4,te-p.y):0.;if(l*b>0.)n=mix(1.,e*smoothstep(.34,.72,textureLod(tRuido,vec2(dot(p,vA),dot(p,vB))*.03125,0.).b),b);s+=l*2.*x*w*exp(-max(p.y,0.)*.11)*n*smoothstep(0.,2.5,a);}return s*f*haz.x;} // los trancos son mas cortos cerca. De frente al sol el polvo brilla veinte veces mas que de espaldas. Bajo techo el polvo va en vetas que siguen al sol: con el aire parejo, los arcos son tan anchos que todo queda igual de iluminado y no se ve ninguna columna. Techo es donde el mapa tiene algo construido: el campo y la playa estan mas abajo que la plaza, y comparar solo la altura los daba por techados. Ahi ademas brilla mas parejo (e), para que mirando hacia el sol no se lave lo de afuera
vec3 lugar(vec2 p){p=(floor(p/px)+.5)*px;float z=hondo(p);return vec3((p*2.-1.)*tan2*z,-z);} // siempre el centro de un pixel: ahi se midio la profundidad
// la u del triangulo cae justo entre dos pixeles. El redondeo elegia uno u otro segun la fila, y en el agua quieta quedaban rayas oscuras de lado a lado
void main(){vec2 u=(floor(gl_FragCoord.xy)*2.+.5)*px;vec3 P=lugar(u);float z=-P.z;ivec2 q=ivec2(gl_FragCoord.xy)&3;float g=float((q.x*5+q.y*7+q.x*q.y*3)&15)/16.,sol=rayos(P,g);if(z>LEJOS){gl_FragColor=vec4(1.,z,sol,1.);return;} // g: un giro distinto en cada uno de 4 x 4 puntos: despues el alisado los junta
vec2 X=vec2(px.x,0.),Y=vec2(0.,px.y);vec3 a=lugar(u+X)-P,b=P-lugar(u-X),c=lugar(u+Y)-P,d=P-lugar(u-Y);
vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
float R=min(alto*radio/z,.16),s=0.,r2=radio*radio;
for(int i=0;i<MUESTRAS;i++){float k=(float(i)+.5+g*.8)/float(MUESTRAS),w=float(i)*2.3999632+g*6.2831853;vec2 o=vec2(cos(w),sin(w))*k*R;o.x*=px.x/px.y;vec3 v=lugar(u+o)-P;float vv=dot(v,v),f=max(r2-vv,0.);s+=f*f*f*max((dot(v,N)-.012-z*.0015)/(vv+.004),0.);}
float ao=max(0.,1.-s*fuerza*3.6/(r2*r2*r2*float(MUESTRAS))*radio);gl_FragColor=vec4(mix(ao,1.,smoothstep(LEJOS*.5,LEJOS,z)),z,sol,1.);}`;

const ALISA = `varying vec2 u;uniform sampler2D tA;uniform vec2 px,va;void main(){vec3 c=textureLod(tA,u,0.).rgb;vec2 s=c.rb,t=vec2(1.);
for(int i=-3;i<=3;i++){if(i==0)continue;vec3 q=textureLod(tA,u+va*px*float(i),0.).rgb;vec2 w=(1.-abs(float(i))*.18)*max(vec2(0.),1.-abs(q.g-c.g)/vec2(.02*c.g+.03,.4*c.g+.5));s+=q.rb*w;t+=w;}s/=t;gl_FragColor=vec4(s.x,c.g,s.y,1.);} // a la luz del aire le importa poco que el fondo salte: con el peso de la sombra, entre tirante y tirante quedaba a rayas`;

const FINAL = `varying vec2 u;uniform sampler2D tC,tG;uniform float t,gK,cK;
#ifdef CONTACTO
uniform sampler2D tA,tB;uniform vec2 pxA;uniform vec3 hazC;${LEE}${DISCO}
vec2 sombra(){float z=hondo(u);vec2 g=u/pxA-.5,f=fract(g),b=(floor(g)+.5)*pxA;vec2 s=vec2(0.),n=vec2(1e-4);
for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1)),w=mix(1.-f,f,o);vec3 q=textureLod(tA,b+o*pxA,0.).rgb;vec2 k=(w.x*w.y+.02)/(vec2(.02,.3)+abs(q.g-z)/z*vec2(8.,2.));s+=q.rb*k;n+=k;}return s/n;}
#endif
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){gl_FragColor=texture2D(tC,u);
#ifdef CONTACTO
{vec2 luz=sombra();float a=mix(1.,.3+.7*luz.x,.2+.8*min(gl_FragColor.a,1.)),l=dot(gl_FragColor.rgb,vec3(.3,.59,.11))*EXPONE;gl_FragColor.rgb*=mix(a,1.,.6*smoothstep(.35,1.3,l));gl_FragColor.rgb+=hazC*luz.y;
if(foco.y>0.){vec2 e=pxA*.5;float d=(disco(hondo(u))*2.+disco(hondo(u+vec2(e.x,0.)))+disco(hondo(u-vec2(e.x,0.)))+disco(hondo(u+vec2(0.,e.y)))+disco(hondo(u-vec2(0.,e.y))))/6.,m=smoothstep(.25,1.1,d);if(m>0.){vec3 b=vec3(0.);for(int i=0;i<4;i++)b+=textureLod(tB,u+(vec2(float(i&1),float(i>>1))-.5)*pxA,0.).rgb;gl_FragColor.rgb=mix(gl_FragColor.rgb,b*.25,m);}}} // al rincon mas tapado le llega igual luz rebotada: el .3. En las hojas (alfa 0, sinContacto en materia.js) casi no va. Al sol pesa menos: ahi casi toda la luz viene derecha, y no del cielo
#endif
if(gK>0.)gl_FragColor.rgb+=textureLod(tG,u,0.).rgb*gK;
#include <tonemapping_fragment>
#include <colorspace_fragment>
vec3 c=gl_FragColor.rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.22);c=mix(c,c*c*(3.-2.*c),cK);c*=mix(vec3(.96,.985,1.03),vec3(1.03,1.,.955),l);vec2 q=u-.5;c*=1.-dot(q,q)*.55;c+=(h(gl_FragCoord.xy+fract(t)*517.)-.5)*.016;gl_FragColor=vec4(c,1.);}`.replace('EXPONE', 'toneMappingExposure');

// El fotometro: cuanta luz hay en lo que se ve. La imagen se resume en 24 x 14 cuadritos, cada uno con el promedio de 16 puntos (del logaritmo: asi mide el ojo), y se lee sin frenar la placa: llega dos o tres cuadros despues
const ANCHO = 24, ALTO = 14, FOTOMETRO = `varying vec2 u;uniform sampler2D tC;void main(){float s=0.;for(int i=0;i<16;i++){vec2 o=(vec2(float(i&3),float(i>>2))+.5)/4.-.5;s+=log2(clamp(dot(textureLod(tC,u+o/vec2(${ANCHO}.,${ALTO}.),0.).rgb,vec3(.3,.59,.11)),1e-4,8.));}gl_FragColor=vec4((s/16.+14.)/17.);}`;

export function ponerImagen(R, esc, cam, muestras) {
  const lienzo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: muestras, resolveDepthBuffer: false }), malla = new THREE.Mesh(TRI), plana = new THREE.Camera(), uno = v => ({ value: v }); malla.frustumCulled = false; malla.matrixAutoUpdate = false;
  const K = uno(new THREE.Vector4()), tan2 = uno(new THREE.Vector2()), alto = uno(1), px = uno(new THREE.Vector2()), pxA = uno(new THREE.Vector2()), radio = uno(.7), fuerza = uno(1), haz = uno(new THREE.Vector3()), hazC = uno(new THREE.Color()), tS = uno(null), sM = uno(new THREE.Matrix3()), sA = uno(new THREE.Vector3()), hSol = uno(new THREE.Vector3()), aM = uno(new THREE.Matrix3()), ojo = uno(new THREE.Vector3()), tAlt = uno(null), vA = uno(new THREE.Vector3()), vB = uno(new THREE.Vector3()), M4 = new THREE.Matrix4(), t = uno(0), tC = uno(lienzo.texture), tD = uno(null), tA = uno(null), cK = uno(.42);
  const hace = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false });
  const pinta = (m, rt) => { malla.material = m; const a = R.autoClear; R.autoClear = false; R.setRenderTarget(rt); R.render(malla, plana); R.autoClear = a; }, L = ponerLente(pinta, { tC, tA, tD, K, hazC }), final = hace(FINAL, { tC, tA, tD, K, pxA, t, hazC, cK, ...L.usa }), va = uno(new THREE.Vector2()), alisa = hace(ALISA, { tA, px: pxA, va }); let contacto = null, medio = [], w = 4, h = 4;
  const mide = (a, b) => { w = a; h = b; lienzo.setSize(w, h); px.value.set(1 / w, 1 / h); const c = Math.ceil(w / 2), d = Math.ceil(h / 2); pxA.value.set(1 / c, 1 / d); for (const m of medio) m.setSize(c, d); L.mide(w, h); };
  const fotometro = hace(FOTOMETRO, { tC }), chico = new THREE.WebGLRenderTarget(ANCHO, ALTO, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), cuadritos = new Uint8Array(ANCHO * ALTO * 4), orden = new Uint8Array(ANCHO * ALTO); let leyendo = false, turno = 0;
  const luz = { hay: null, n: 0 }; // hay: cuanta luz, en pasos de al doble (log2). n: cuantas veces se midio
  const midio = () => { leyendo = false; for (let i = 0; i < orden.length; i++) orden[i] = cuadritos[i * 4]; orden.sort(); const a = orden.length * .2 | 0, b = orden.length - a; let s = 0; for (let i = a; i < b; i++) s += orden[i]; luz.hay = s / (b - a) / 255 * 17 - 14; luz.n++; }; // sin el quinto mas oscuro ni el mas claro: ni el saco del que juega ni el cielo mandan
  return {
    lienzo, mide, t, luz,
    fotometro(ya) { if (leyendo || !ya && turno++ % 6) return; leyendo = true; pinta(fotometro, chico); R.readRenderTargetPixelsAsync(chico, 0, 0, ANCHO, ALTO, cuadritos).then(midio, () => { leyendo = false; }); },
    muestras(n) { if (lienzo.samples !== n) { lienzo.samples = n; lienzo.dispose(); } },
    contacto(si, r, n, f) { // r: radio en metros; n: puntos que mira alrededor; f: fuerza
      radio.value = r; fuerza.value = f; const era = !!contacto; if (si === era && (!si || contacto.defines.MUESTRAS === n)) return; contacto?.dispose(); contacto = null; for (const m of medio) m.dispose(); medio = [];
      if (si) { contacto = hace(CONTACTO, { tD, K, px, tan2, alto, radio, fuerza, haz, tS, sM, sA, hSol, aM, ojo, tAlt, vA, vB, tRuido }, { MUESTRAS: n, LEJOS: '80.', PASOS: 12 }); medio = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); }
      if (si !== era) { lienzo.dispose(); lienzo.depthTexture?.dispose(); lienzo.depthTexture = si ? new THREE.DepthTexture(w, h) : null; lienzo.resolveDepthBuffer = si; tD.value = lienzo.depthTexture; final.defines = si ? { CONTACTO: '' } : {}; final.needsUpdate = true; } mide(w, h);
    },
    get hayContacto() { return !!contacto; },
    escena(otra = esc) { R.setRenderTarget(lienzo); R.render(otra, cam); R.setRenderTarget(null); },
    // luz: el sol (DirectionalLight), con su mapa. k: cuanto polvo hay en el aire, o 0. hasta: metros. techo: cuantas veces mas hay bajo techo, donde no corre viento
    rayos(luz, hacia, color, k, hasta, techo, alturas) { const s = luz?.shadow; if (!k || !s?.map) { haz.value.x = 0; hazC.value.setRGB(0, 0, 0); return; } tS.value = s.map.depthTexture; M4.multiplyMatrices(s.matrix, cam.matrixWorld); sM.value.setFromMatrix4(M4); sA.value.setFromMatrixPosition(M4); haz.value.set(k, hasta, techo); tAlt.value = alturas; aM.value.setFromMatrix4(cam.matrixWorld); ojo.value.copy(cam.position); hazC.value.copy(color); vA.value.set(hacia.z, 0, -hacia.x).normalize(); vB.value.crossVectors(hacia, vA.value).multiplyScalar(1.5); vA.value.multiplyScalar(1.5); hSol.value.copy(hacia).transformDirection(cam.matrixWorldInverse); },
    sombra() {
      const n = cam.near, f = cam.far, e = cam.projectionMatrix.elements; K.value.set(n * f, n - f, f, 0); tan2.value.set(1 / e[0], 1 / e[5]); alto.value = e[5] / 2;
      pinta(contacto, medio[0]); tA.value = medio[0].texture; va.value.set(1, 0); pinta(alisa, medio[1]); tA.value = medio[1].texture; va.value.set(0, 1); pinta(alisa, medio[0]); tA.value = medio[0].texture;
    },
    lente(brillo, desenfoque) { L.arma(brillo, desenfoque && !!contacto); },
    // contraste: cuanto se oscurece lo oscuro y se aclara lo claro. brillo: de 0 a 1. cara: metros hasta el que habla. charla: de 0 a 1
    final(contraste = .42, brillo = 0, cara = 1, charla = 0) { cK.value = contraste; L.corre(brillo * .9, R.toneMappingExposure, cara, charla); pinta(final, null); },
  };
}
