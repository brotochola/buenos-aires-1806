// Las nubes, con volumen: cada rayo camina adentro de la nube y pregunta cuanto sol llega hasta ahi.
// Hecho entero en cada cuadro costaria varios milisegundos. Por eso el cielo se pinta de a cuadraditos en una imagen, unos pocos por cuadro, y cuando se completa se funde con la anterior.
// Mientras tanto el viento corre la imagen que se ve (MIRA_NUBES). La imagen es el cielo visto desde abajo: el cenit al medio y el horizonte en el borde.
//   En cada punto va cuanto sol (r) y cuanto cielo (g) devuelve la nube, y cuanto tapa (a). El color lo pone el domo: si cambia la hora, cambia en el momento
import * as THREE from '../lib/three.js';

const BASE = 1150, GROSOR = 1500, CIRROS = 7200, K = 1 / (2 * 6.371e6), RUIDO = 128, FICHA = 128, VIENTO = [6.5, -3.2], ELEGIDO = [66080, -28424], FUNDE = 1.6, TARDA = 3.4, MEDIA = 1700, // VIENTO: m/s. ELEGIDO: el pedazo de cielo que queda mejor a la mañana, que es lo primero que se ve
  f = v => v.toFixed(Math.abs(v) < 1e-3 ? 12 : 3);
const VERT = 'void main(){gl_Position=vec4(position.xy,0.,1.);}';
// a donde mira cada punto de la imagen, y al reves. Llega un grado por debajo del horizonte
const IDA = 'vec2 enImagen(vec3 n){return .5+.5*acos(clamp(n.y,-1.,1.))*.6302*n.xz/max(length(n.xz),1e-5);}';
const VUELTA = 'vec3 haciaDonde(vec2 u){vec2 q=u*2.-1.;float r=length(q),a=r/.6302;return vec3(q/max(r,1e-5)*sin(a),cos(a)).xzy;}';
// a que distancia cruza un rayo la altura H, con la Tierra redonda: sin eso las nubes del horizonte no bajan nunca
const LEJOS = `float cruza(float y,float H){float m=${f(K)}*max(1.-y*y,1e-4);return (sqrt(max(y*y+4.*m*H,0.))-y)/(2.*m);}`;

// lo que usan el domo y las estrellas. uNa, uNb: cuanto corrio el viento a cada imagen desde que se pinto. kNub: cuanto se ve de la segunda
// toda la imagen se corre como si estuviera a la misma altura. Con la altura de cada nube, donde se tocan una baja y un cirro el borde salia dos veces
const UNA = `vec4 unaNube(sampler2D tx,vec3 n,vec2 corre){vec3 p=n*cruza(n.y,${f(MEDIA)});p.xz-=corre;vec4 c=textureLod(tx,enImagen(normalize(p)),0.);c.rg*=c.rg*2.;return c;}`;
export const MIRA_NUBES = `uniform sampler2D tNa,tNb;uniform vec2 uNa,uNb;uniform float kNub;${IDA}${LEJOS}
${UNA}
vec4 nubes(vec3 n){if(n.y<-.01)return vec4(0.);vec4 c=unaNube(tNa,n,uNa);if(kNub>0.)c=mix(c,unaNube(tNb,n,uNb),kNub);return c;}`;

const AZAR = `uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(vec3 p,float n){return vec3(pcg(uvec3(mod(p,n)+.5)))/4294967295.;}`;
// r: bultos grandes (perlin comido por celdas). g: celdas medianas. b: celdas chicas. a: perlin solo, para lo deshilachado. Los cuatro se repiten sin costura
const HACE_RUIDO = `uniform float capa;${AZAR}
float celdas(vec3 p,float n){vec3 i=floor(p),q=fract(p);float d=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 o=vec3(x,y,z),r=o+h3(i+o,n)-q;d=min(d,dot(r,r));}return clamp(1.-sqrt(d),0.,1.);}
float g3(vec3 i,vec3 q,vec3 o,float n){return dot(h3(i+o,n)*2.-1.,q-o);}
float perlin(vec3 p,float n){vec3 i=floor(p),q=fract(p),u=q*q*q*(q*(q*6.-15.)+10.);return mix(mix(mix(g3(i,q,vec3(0.,0.,0.),n),g3(i,q,vec3(1.,0.,0.),n),u.x),mix(g3(i,q,vec3(0.,1.,0.),n),g3(i,q,vec3(1.,1.,0.),n),u.x),u.y),mix(mix(g3(i,q,vec3(0.,0.,1.),n),g3(i,q,vec3(1.,0.,1.),n),u.x),mix(g3(i,q,vec3(0.,1.,1.),n),g3(i,q,vec3(1.,1.,1.),n),u.x),u.y),u.z);}
float tres(vec3 p,float n){return celdas(p*n,n)*.625+celdas(p*n*2.,n*2.)*.25+celdas(p*n*4.,n*4.)*.125;}
void main(){vec3 p=vec3(gl_FragCoord.xy,capa+.5)/${RUIDO}.;float a=.5,s=0.,n=4.;for(int i=0;i<5;i++){s+=perlin(p*n+float(i)*0.,n)*a;n*=2.;a*=.5;}s=clamp(s*.95+.5,0.,1.);float w=tres(p,4.);gl_FragColor=vec4(clamp(mix(w,1.,s),0.,1.),tres(p,8.),tres(p,16.),s);}`;

// cob: cuanta nube hay. luzD: de donde viene la luz (el sol, o la luna). w: cuanto corrio el viento. paso: cambia en cada vuelta, para que el azar no sea siempre el mismo. tAntes: la imagen que se esta viendo
export const PINTA = `
#define HUECO .80
#define ANCHO 2800.
#define ALTO 2600.
#define CHICO 900.
#define COME .58
#define DURO 8.
#define CIELO .45
#define LARGO 160.
#define NITIDO 2500.
#define SOL 1.2
uniform highp sampler3D tN;uniform sampler2D tRuido;uniform vec3 luzD;uniform vec2 w;uniform float cob,paso,lado,evol,kAntes;uniform sampler2D tAntes;uniform vec2 uAntes;${AZAR}${VUELTA}${IDA}${LEJOS}${UNA}
float rango(float v,float a,float b){return clamp((v-a)/(b-a),0.,1.);}
float cuanta(vec2 q){vec2 r=textureLod(tRuido,q/56000.+.37,0.).rg;return clamp(cob+(r.r-.5)*1.9+(r.g-.5)*.35,0.,1.);}
// adelante del sol no se ponen: el piso de la ciudad tiene su luz grabada, y seguiria al sol
float claro(vec3 p,float r){float s=dot(normalize(p),luzD);return 1.-smoothstep(HUECO,.985,s+r)*smoothstep(HUECO-.1,.97,s);}
float densa(vec3 p,float lod,bool fina){
 float h=(p.y+dot(p.xz,p.xz)*${f(K)}-${f(BASE)})/${f(GROSOR)};if(h<0.||h>1.)return 0.;vec3 q=vec3(p.xz-w,p.y).xzy;float c=cuanta(q.xz);c*=claro(p,(c-.5)*-.12);if(c<.02)return 0.;
 float alto=mix(.16,1.,c*c),per=smoothstep(0.,.11,h)*(1.-smoothstep(alto*.30,alto,h)),b=textureLod(tN,vec3(q.xz/ANCHO,q.y/ALTO+evol).xzy,lod).r*per,d=rango(b,1.-c*.78,1.);if(d<=0.||!fina)return d;
 vec3 tu=textureLod(tN,q/1700.,lod).gab-.5,e=textureLod(tN,q/CHICO+tu*.22+vec3(0.,evol*3.,0.),lod).gba;float x=e.x*.42+e.y*.23+(1.-e.z)*.40;x=mix(x,1.-x,clamp(h*9.,0.,1.));return min(rango(d,x*COME,1.)*DURO,1.)*(.6+.6*h);}
float fase(float c,float g){return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
void main(){
 vec3 n=haciaDonde(gl_FragCoord.xy/lado);if(n.y<-.02){gl_FragColor=vec4(0.);return;}
 float mu=dot(n,luzD),t0=cruza(n.y,${f(BASE)}),t1=cruza(n.y,${f(BASE + GROSOR)}),T=1.,S=0.,C=0.,az=h3(vec3(gl_FragCoord.xy,paso),65536.).x;
 vec3 F=vec3(mix(fase(mu,.72),fase(mu,-.18),.52),mix(fase(mu,.42),fase(mu,-.1),.5),1.);
 float largo=clamp((t1-t0)/44.,34.,LARGO),t=t0+largo*.25*az;bool cerca=false;int nada=0;
 if(t0<160000.)for(int i=0;i<260;i++){if(t>t1||T<.012)break;vec3 p=n*t;float lod=clamp(log2(t/NITIDO),0.,4.),d;
  if(!cerca){d=densa(p,lod,false);if(d>0.){cerca=true;nada=0;t-=largo;}else t+=largo;continue;}
  d=densa(p,lod,true);float l=largo*.25;if(d<=0.){if(++nada>5){cerca=false;}t+=l;continue;}nada=0;
  float h=(p.y+dot(p.xz,p.xz)*${f(K)}-${f(BASE)})/${f(GROSOR)},o=0.,s=24.,a=s*(.25+.5*fract(az*7.13+float(i)*.618));for(int j=0;j<8;j++){o+=densa(p+luzD*a,lod+.4*float(j),j<5)*s;a+=s*.5;s*=1.6;a+=s*.5;}
  float e=d*.052,x=o*.052,tr=exp(-e*l),q=(1.-tr)*T;
  // la luz que reboto una, dos y mas veces: cada una entra mas hondo y viene de menos lejos
  float sol=F.x*exp(-x)*.30+F.y*exp(-x*.32)*.27+F.z*exp(-x*.09)*.20;sol*=SOL;
  S+=q*sol;C+=q*(CIELO+(1.25-CIELO)*smoothstep(0.,.75,h))*(1.-.35*d);T*=tr;t+=l;}
 // los cirros: hielo finito a siete kilometros, peinado por el viento de arriba
 {float s=cruza(n.y,${f(CIRROS)});vec2 q=(n.xz*s-w*${f(CIRROS / MEDIA)})/1000.;mat2 g=mat2(.86,.51,-.51,.86);vec2 r=g*q;float z=textureLod(tRuido,r*vec2(.0021,.0052)+.13,0.).r,c=textureLod(tRuido,(r+z*5.)*vec2(.0068,.043),0.).r*.6+textureLod(tRuido,(r+z*9.)*vec2(.019,.11)+.4,0.).r*.4;
 float a=smoothstep(.50,.80,c)*smoothstep(.46,.66,z)*.42*smoothstep(.02,.12,n.y)*T;S+=a*(.62+.10*F.x);C+=a*.8;T-=a;}
 vec4 o=vec4(S,C,0.,1.-T);if(kAntes>0.)o=mix(o,unaNube(tAntes,n,uAntes),kAntes); // se promedia con la imagen anterior: cada rayo arranca en un lugar al azar, y una sola se ve con vetas
 vec2 gr=(h3(vec3(gl_FragCoord.yx,paso+7.),65536.).xy-.5)/255.;gl_FragColor=vec4(sqrt(min(o.rg*.5,1.))+gr*step(.001,o.a),0.,o.a);}`;

export function ponerNubes(R, uC, tRuido, puntos) {
  const uno = v => ({ value: v }), esc = new THREE.Scene(), cam = new THREE.Camera(), g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), malla = new THREE.Mesh(g); malla.frustumCulled = false; esc.add(malla);
  const hace = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const tN = new THREE.WebGL3DRenderTarget(RUIDO, RUIDO, RUIDO, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: false }); tN.texture.wrapR = THREE.RepeatWrapping;
  const V = { tN: uno(tN.texture), tRuido, luzD: uno(new THREE.Vector3(0, 1, 0)), w: uno(new THREE.Vector2()), cob: uno(.5), paso: uno(0), lado: uno(puntos), evol: uno(0), tAntes: uno(null), uAntes: uno(new THREE.Vector2()), kAntes: uno(0) }, capa = uno(0), mRuido = hace(HACE_RUIDO, { capa }), mPinta = hace(PINTA, V);
  let L = [], fichas = [], i = 0, junta = 0, funde = -1, seg = 0, prisa = false, nace = [0, 0], cual = 0, lista = false, hora = 0, fija = false, pidio = 0, tardo = 0; // cual: la que se ve. i: por que ficha va la otra. seg: el reloj del viento
  const w = (s, o) => o.set(VIENTO[0] * s, VIENTO[1] * s);
  function mide(n) { puntos = n; for (const t of L) t.dispose(); L = [0, 1].map(() => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false })); V.lado.value = n; fichas = [];
    const c = n / FICHA; for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) { const d = (a) => Math.max(0, Math.abs(a * 2 + 1 - c) - 1) / c; if (Math.hypot(d(x), d(y)) < 1) fichas.push([x * FICHA, y * FICHA]); } fichas.sort((a, b) => b[1] - a[1] || a[0] - b[0]); uC.tNa.value = uC.tNb.value = L[0].texture; }
  function pinta(m, rt, capa = 0) { const a = R.getRenderTarget(), auto = R.autoClear; R.autoClear = false; malla.material = m; R.setRenderTarget(rt, capa); R.render(esc, cam); R.setRenderTarget(a); R.autoClear = auto; }
  // empieza a pintar la que no se ve, con el sol y el viento de ahora
  // El que va a hacer falta: del medio del rato en que se va a ver. Asi el viento la corre poco para cada lado
  function empieza() { i = junta = 0; funde = -1; V.paso.value = (V.paso.value + 1) % 64; const s = seg + (prisa || !lista ? .5 : TARDA) + FUNDE + TARDA / 2; w(s + (hora - 8.8) * 1400, V.w.value); V.w.value.x += ELEGIDO[0]; V.w.value.y += ELEGIDO[1]; V.evol.value = seg * .00012; V.luzD.value.copy(uC.noche.value > .6 ? uC.lun.value : uC.dir.value); if (V.luzD.value.y < .035) { V.luzD.value.y = .035; V.luzD.value.normalize(); } nace[1 - cual] = s; V.kAntes.value = lista && !prisa ? .55 : 0; V.tAntes.value = L[cual].texture; w(s - nace[cual], V.uAntes.value); }
  function ficha() { const rt = L[1 - cual], [x, y] = fichas[i++]; rt.scissorTest = true; rt.scissor.set(x, y, FICHA, FICHA); pinta(mPinta, rt); return i >= fichas.length; }
  const corre = () => { const u = cual ? uC.uNb : uC.uNa, o = cual ? uC.uNa : uC.uNb; w(seg - nace[cual], u.value); w(seg - nace[1 - cual], o.value); uC.kNub.value = cual ? 1 - Math.max(0, funde) : Math.max(0, funde); };
  mide(puntos); uC.tNa.value = L[0].texture; uC.tNb.value = L[1].texture;
  return {
    V, mPinta, mide(n) { mide(n); uC.tNa.value = L[0].texture; uC.tNb.value = L[1].texture; cual = 0; lista = true; prisa = true; fija = false; empieza(); }, get lista() { return lista; }, get funde() { return funde; }, get fija() { return fija; }, get tardo() { return tardo; }, get mapa() { return L[cual]; }, // fija: ya se completo una imagen desde el ultimo cambio
    // al cargar: el ruido, de a unas capas, y el cielo entero. cede: deja respirar al hilo
    async prepara(cede) { const a = R.getRenderTarget(); R.setRenderTarget(L[0]); const P = [mRuido, mPinta].map(m => { malla.material = m; return R.compileAsync(esc, cam); }); R.setRenderTarget(a); await Promise.all(P); for (let z = 0; z < RUIDO; z++) { capa.value = z; if (z === RUIDO - 1) tN.texture.generateMipmaps = true; pinta(mRuido, tN, z); if (z % 16 === 15) await cede(); } tN.texture.generateMipmaps = false; empieza(); while (!ficha()) if (i % 12 === 0) await cede(); cual = 1 - cual; lista = true; corre(); empieza(); },
    // h: la hora. Cada una tiene su cielo: en el medio paso el viento. cuanta: de 0 a 1. Se pinta todo de vuelta, rapido
    cambia(h, cuanta) { pidio = performance.now(); hora = h; V.cob.value = cuanta; if (!lista) return; if (funde > .5) { cual = 1 - cual; } prisa = true; fija = false; empieza(); },
    // devuelve si se termino de pintar el cielo de otra hora
    adelanta(s) { seg += s; fija = false; prisa = true; empieza(); }, // para las pruebas: pasaron s segundos
    cuadro(dt) { if (!lista) return false; let nuevo = false; seg += dt; if (funde >= 0) { funde += dt / (prisa ? .5 : FUNDE); if (funde >= 1) { cual = 1 - cual; nuevo = prisa; if (prisa) tardo = performance.now() - pidio; prisa = false; fija = true; empieza(); } } else { junta = Math.min(prisa ? 14 * (puntos / 2048) ** 2 : 3, junta + (prisa ? 99 : dt * fichas.length / TARDA)); while (junta >= 1) if (junta--, ficha()) { funde = 0; break; } } corre(); return nuevo; },
  };
}
