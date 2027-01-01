// De la escena a la pantalla: 1) la escena, en un lienzo aparte con varias muestras por punto; 2) la sombra de contacto; 3) un solo paso final, con el revelado (AgX), el color y el grano.
// Antes el revelado era un paso aparte, que escribia en otro lienzo con muestras: medio milisegundo y 100 MB para nada.
//
// Sombra de contacto: donde algo se apoya en otra cosa llega menos luz del cielo. En vez de dibujar la escena de nuevo para saber que hay (asi lo hace GTAOPass, y costaba 7 ms), usa la profundidad que
// dejo la escena: de cada punto se sabe a que distancia esta, y con los de al lado, para donde mira. Se calcula a media resolucion, mirando unos puntos en espiral alrededor (la cuenta es la de
// "Scalable Ambient Obscurance", McGuire 2012), se alisa sin cruzar bordes, y al ampliarla cada punto toma solo los vecinos que estan a su misma profundidad: es la idea de lightEdges.js, de WeedJS.
import * as THREE from '../lib/three.js';

const TRI = new THREE.BufferGeometry(); TRI.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const VERT = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', LEE = 'uniform highp sampler2D tD;uniform vec4 K;float hondo(vec2 p){return K.x/(K.y*textureLod(tD,p,0.).r+K.z);}'; // K: para pasar de la profundidad guardada a metros

const CONTACTO = `varying vec2 u;uniform vec2 px,tan2;uniform float radio,alto,fuerza;${LEE}
vec3 lugar(vec2 p){p=(floor(p/px)+.5)*px;float z=hondo(p);return vec3((p*2.-1.)*tan2*z,-z);} // siempre el centro de un pixel: ahi se midio la profundidad
// la u del triangulo cae justo entre dos pixeles. El redondeo elegia uno u otro segun la fila, y en el agua quieta quedaban rayas oscuras de lado a lado
void main(){vec2 u=(floor(gl_FragCoord.xy)*2.+.5)*px;vec3 P=lugar(u);float z=-P.z;if(z>LEJOS){gl_FragColor=vec4(1.,z,0.,1.);return;}
vec2 X=vec2(px.x,0.),Y=vec2(0.,px.y);vec3 a=lugar(u+X)-P,b=P-lugar(u-X),c=lugar(u+Y)-P,d=P-lugar(u-Y);
vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
float R=min(alto*radio/z,.16),s=0.,r2=radio*radio;ivec2 q=ivec2(gl_FragCoord.xy)&3;float g=float((q.x*5+q.y*7+q.x*q.y*3)&15)/16.; // un giro distinto en cada uno de 4 x 4 puntos: despues el alisado los junta
for(int i=0;i<MUESTRAS;i++){float k=(float(i)+.5+g*.8)/float(MUESTRAS),w=float(i)*2.3999632+g*6.2831853;vec2 o=vec2(cos(w),sin(w))*k*R;o.x*=px.x/px.y;vec3 v=lugar(u+o)-P;float vv=dot(v,v),f=max(r2-vv,0.);s+=f*f*f*max((dot(v,N)-.012-z*.0015)/(vv+.004),0.);}
float ao=max(0.,1.-s*fuerza*3.6/(r2*r2*r2*float(MUESTRAS))*radio);gl_FragColor=vec4(mix(ao,1.,smoothstep(LEJOS*.5,LEJOS,z)),z,0.,1.);}`;

const ALISA = `varying vec2 u;uniform sampler2D tA;uniform vec2 px,va;void main(){vec2 c=textureLod(tA,u,0.).rg;float s=c.r,t=1.;
for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=textureLod(tA,u+va*px*float(i),0.).rg;float w=(1.-abs(float(i))*.18)*max(0.,1.-abs(q.g-c.g)/(.02*c.g+.03));s+=q.r*w;t+=w;}gl_FragColor=vec4(s/t,c.g,0.,1.);}`;

const FINAL = `varying vec2 u;uniform sampler2D tC;uniform float t;
#ifdef CONTACTO
uniform sampler2D tA;uniform vec2 pxA;${LEE}
float sombra(){float z=hondo(u);vec2 g=u/pxA-.5,f=fract(g),b=(floor(g)+.5)*pxA;float s=0.,n=1e-4;
for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1)),q=textureLod(tA,b+o*pxA,0.).rg,w=mix(1.-f,f,o);float k=(w.x*w.y+.02)/(.02+abs(q.g-z)/z*8.);s+=q.r*k;n+=k;}return s/n;}
#endif
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){gl_FragColor=texture2D(tC,u);
#ifdef CONTACTO
{float a=mix(1.,.3+.7*sombra(),.2+.8*min(gl_FragColor.a,1.)),l=dot(gl_FragColor.rgb,vec3(.3,.59,.11))*EXPONE;gl_FragColor.rgb*=mix(a,1.,.6*smoothstep(.35,1.3,l));} // al rincon mas tapado le llega igual luz rebotada: el .3. En las hojas (alfa 0, sinContacto en materia.js) casi no va. Al sol pesa menos: ahi casi toda la luz viene derecha, y no del cielo
#endif
#include <tonemapping_fragment>
#include <colorspace_fragment>
vec3 c=gl_FragColor.rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.22);c=mix(c,c*c*(3.-2.*c),.42);c*=mix(vec3(.96,.985,1.03),vec3(1.03,1.,.955),l);vec2 q=u-.5;c*=1.-dot(q,q)*.55;c+=(h(gl_FragCoord.xy+fract(t)*517.)-.5)*.016;gl_FragColor=vec4(c,1.);}`.replace('EXPONE', 'toneMappingExposure');

export function ponerImagen(R, esc, cam, muestras) {
  const lienzo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: muestras, resolveDepthBuffer: false }), malla = new THREE.Mesh(TRI), plana = new THREE.Camera(), uno = v => ({ value: v }); malla.frustumCulled = false; malla.matrixAutoUpdate = false;
  const K = uno(new THREE.Vector4()), tan2 = uno(new THREE.Vector2()), alto = uno(1), px = uno(new THREE.Vector2()), pxA = uno(new THREE.Vector2()), radio = uno(.7), fuerza = uno(1), t = uno(0), tC = uno(lienzo.texture), tD = uno(null), tA = uno(null);
  const hace = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false });
  const final = hace(FINAL, { tC, tA, tD, K, pxA, t }), va = uno(new THREE.Vector2()), alisa = hace(ALISA, { tA, px: pxA, va }); let contacto = null, medio = [], w = 4, h = 4;
  const pinta = (m, rt) => { malla.material = m; const a = R.autoClear; R.autoClear = false; R.setRenderTarget(rt); R.render(malla, plana); R.autoClear = a; };
  const mide = (a, b) => { w = a; h = b; lienzo.setSize(w, h); px.value.set(1 / w, 1 / h); const c = Math.ceil(w / 2), d = Math.ceil(h / 2); pxA.value.set(1 / c, 1 / d); for (const m of medio) m.setSize(c, d); };
  return {
    lienzo, mide, t,
    muestras(n) { if (lienzo.samples !== n) { lienzo.samples = n; lienzo.dispose(); } },
    contacto(si, r, n, f) { // r: radio en metros; n: puntos que mira alrededor; f: fuerza
      radio.value = r; fuerza.value = f; const era = !!contacto; if (si === era && (!si || contacto.defines.MUESTRAS === n)) return; contacto?.dispose(); contacto = null; for (const m of medio) m.dispose(); medio = [];
      if (si) { contacto = hace(CONTACTO, { tD, K, px, tan2, alto, radio, fuerza }, { MUESTRAS: n, LEJOS: '80.' }); medio = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); }
      if (si !== era) { lienzo.dispose(); lienzo.depthTexture?.dispose(); lienzo.depthTexture = si ? new THREE.DepthTexture(w, h) : null; lienzo.resolveDepthBuffer = si; tD.value = lienzo.depthTexture; final.defines = si ? { CONTACTO: '' } : {}; final.needsUpdate = true; } mide(w, h);
    },
    get hayContacto() { return !!contacto; },
    escena(otra = esc) { R.setRenderTarget(lienzo); R.render(otra, cam); R.setRenderTarget(null); },
    sombra() {
      const n = cam.near, f = cam.far, e = cam.projectionMatrix.elements; K.value.set(n * f, n - f, f, 0); tan2.value.set(1 / e[0], 1 / e[5]); alto.value = e[5] / 2;
      pinta(contacto, medio[0]); tA.value = medio[0].texture; va.value.set(1, 0); pinta(alisa, medio[1]); tA.value = medio[1].texture; va.value.set(0, 1); pinta(alisa, medio[0]); tA.value = medio[0].texture;
    },
    final() { pinta(final, null); },
  };
}
