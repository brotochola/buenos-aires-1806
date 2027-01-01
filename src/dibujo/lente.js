// Lo que le hace una lente a la imagen: un brillo alrededor de las luces fuertes, y el fondo desenfocado mientras uno conversa.
// El brillo: se aparta lo que es mucho mas claro que lo que entra en la pantalla (las llamas, y no la ropa que alumbran), se achica de a mitades y se vuelve a agrandar sumando. Asi un farol brilla cerca y un poco lejos, con pocas cuentas.
// Un solo punto roto (NaN) se volveria una mancha: por eso al entrar va max(c,0.), que lo deja en negro. De donde salian esta arreglado (posa.js, tela.js), y lo cuida pruebas/lente.mjs.
// El desenfoque: cada punto del fondo junta los de un disco alrededor, mas grande cuanto mas atras de la cara esta. Va a media resolucion, y solo mientras hay una charla.
import * as THREE from '../lib/three.js';

const NIVELES = 5, VERT = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
// expo: con cuanto se revela. Lo que pasa de ahi para arriba es lo que brilla. El peso 1/(1+l) evita que un punto suelto muy fuerte titile al moverse
const APARTA = `varying vec2 u;uniform sampler2D tI;uniform vec2 px;uniform float expo;
void main(){vec3 s=vec3(0.);float n=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))*2.-1.;vec3 c=min(max(textureLod(tI,u+o*px,0.).rgb*expo,0.),vec3(40.));float l=max(c.r,max(c.g,c.b)),q=max(l-DESDE,0.),w=1./(1.+l);s+=c*(q*q/(q+1.)/max(l,1e-3))*w;n+=w;}gl_FragColor=vec4(s/n/expo,1.);}`;
const ACHICA = `varying vec2 u;uniform sampler2D tI;uniform vec2 px;void main(){vec3 s=textureLod(tI,u,0.).rgb*4.;for(int i=0;i<4;i++)s+=textureLod(tI,u+(vec2(float(i&1),float(i>>1))*2.-1.)*px,0.).rgb;gl_FragColor=vec4(s/8.,1.);}`;
const AGRANDA = `varying vec2 u;uniform sampler2D tI;uniform vec2 px;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))*2.-1.;s+=textureLod(tI,u+o*px*.5,0.).rgb*2.;s+=textureLod(tI,u+(i<2?vec2(o.x,0.):vec2(0.,o.x))*px,0.).rgb;}gl_FragColor=vec4(s/12.,SIGUE);}`; // se mezcla con lo que ya habia en ese tamaño
// disco: cuantos puntos (a media resolucion) se abre lo que esta en el infinito. foco: metros hasta donde se ve nitido. En el alfa va cuanto se abre cada punto
export const DISCO = 'uniform vec2 foco;float disco(float z){return foco.y*max(0.,1.-foco.x/z);}';
const JUNTA = `varying vec2 u;uniform sampler2D tC,tA;uniform highp sampler2D tD;uniform vec4 K;uniform vec2 px;uniform vec3 hazC;uniform float expo;${DISCO}
void main(){ivec2 M=textureSize(tC,0)-1,q=ivec2(gl_FragCoord.xy)*2;vec4 s=vec4(0.);float n=1e-4,m=0.;for(int i=0;i<4;i++){ivec2 p=min(q+ivec2(i&1,i>>1),M);vec4 c=texelFetch(tC,p,0);float d=disco(K.x/(K.y*texelFetch(tD,p,0).r+K.z));s+=c*(d+1e-4);n+=d+1e-4;m=max(m,d);}
vec3 a=textureLod(tA,u,0.).rgb;s=max(s/n,0.);s.rgb*=min(1.,8./max(1e-3,max(s.r,max(s.g,s.b))*expo));float o=mix(1.,.3+.7*a.r,.2+.8*min(s.a,1.));gl_FragColor=vec4(s.rgb*mix(o,1.,.6*smoothstep(.35,1.3,dot(s.rgb,vec3(.3,.59,.11))*expo))+hazC*a.b,m);}`; // los cuatro puntos pesan segun cuanto se abren: el color de la cara no se mezcla con el del fondo. La sombra de contacto y el sol en el aire van aca, porque despues ya esta todo mezclado
const ABRE = `varying vec2 u;uniform sampler2D tI;uniform vec2 px;
void main(){vec4 c=textureLod(tI,u,0.);float R=c.a;if(R<.35){gl_FragColor=c;return;}vec3 s=c.rgb;float n=1.;
for(int i=1;i<PUNTOS;i++){float r=sqrt(float(i)/float(PUNTOS))*R,w=float(i)*2.3999632;vec4 q=textureLod(tI,u+vec2(cos(w),sin(w))*r*px,0.);float k=clamp(q.a-r+1.,0.,1.);s+=q.rgb*k;n+=k;}gl_FragColor=vec4(s/n,R);}`; // un punto nitido que cae adentro del disco no aporta: si no, la cara dejaba un halo en el fondo
// los puntos del disco estan salteados: alrededor de una luz fuerte se veia el dibujo. Una segunda vuelta, chica, tapa los huecos
const RELLENA = `varying vec2 u;uniform sampler2D tI;uniform vec2 px;void main(){vec4 c=textureLod(tI,u,0.);if(c.a<.35){gl_FragColor=c;return;}vec3 s=c.rgb;float n=1.;for(int i=0;i<12;i++){float w=float(i)*2.3999632+.6;vec4 q=textureLod(tI,u+vec2(cos(w),sin(w))*sqrt((float(i)+.7)/12.)*c.a*.30*px,0.);float k=clamp(q.a-c.a*.3+1.,0.,1.);s+=q.rgb*k;n+=k;}gl_FragColor=vec4(s/n,c.a);}`;

export function ponerLente(pinta, { tC, tA, tD, K, hazC }) {
  const uno = v => ({ value: v }), rt = (f = THREE.LinearFilter) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: f, magFilter: f });
  const tI = uno(null), px = uno(new THREE.Vector2()), expo = uno(1), foco = uno(new THREE.Vector2(1, 0)), tG = uno(null), tB = uno(null), gK = uno(0);
  const hace = (fragmentShader, uniforms, defines = {}, mas = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, ...mas });
  const aparta = hace(APARTA, { tI: tC, px, expo }, { DESDE: '2.4' }), achica = hace(ACHICA, { tI, px }), agranda = hace(AGRANDA, { tI, px }, { SIGUE: '.62' }, { transparent: true }), junta = hace(JUNTA, { tC, tA, tD, K, px, hazC, foco, expo }), abre = hace(ABRE, { tI, px }, { PUNTOS: 48 }), rellena = hace(RELLENA, { tI, px });
  let cadena = [], discos = [], w = 4, h = 4, listo = false;
  const mide = (a, b) => { w = a; h = b; cadena.forEach((t, i) => t.setSize(Math.max(2, Math.ceil(w / 2 ** (i + 1))), Math.max(2, Math.ceil(h / 2 ** (i + 1))))); for (const t of discos) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); };
  const de = t => { tI.value = t.texture; px.value.set(1 / t.width, 1 / t.height); };
  return {
    mide, usa: { tG, tB, gK, foco },
    arma(brillo, desenfoque) {
      if (!!brillo !== !!cadena.length) { for (const t of cadena) t.dispose(); cadena = brillo ? Array.from({ length: NIVELES }, () => rt()) : []; } if (!!desenfoque !== !!discos.length) { for (const t of discos) t.dispose(); discos = desenfoque ? [rt(), rt()] : []; listo = false; }
      tG.value = cadena[0]?.texture || null; tB.value = discos[0]?.texture || null; mide(w, h);
    },
    // fuerza: del brillo. cara: a cuantos metros esta el que habla. charla: de 0 a 1, cuanto se acerco uno
    corre(fuerza, exposicion, cara, charla) {
      expo.value = exposicion; gK.value = cadena.length ? fuerza : 0; if (gK.value) { px.value.set(1 / w, 1 / h); pinta(aparta, cadena[0]); for (let i = 1; i < NIVELES; i++) { de(cadena[i - 1]); pinta(achica, cadena[i]); } for (let i = NIVELES - 1; i > 0; i--) { de(cadena[i]); pinta(agranda, cadena[i - 1]); } }
      foco.value.set(Math.max(.5, cara) + .4, discos.length && charla > 0 ? charla * h * .0085 : 0); if (discos.length && (foco.value.y > .3 || !listo)) { listo = true; /* una vez al empezar, asi la primera charla no espera a que se compile */ pinta(junta, discos[0]); de(discos[0]); pinta(abre, discos[1]); de(discos[1]); pinta(rellena, discos[0]); } else foco.value.y = 0;
    },
  };
}
