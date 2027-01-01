// Las huellas en vivo: el pie, el casco y la rueda que pasan dejan su marca en la tierra, y la marca se borra de a poco.
// Es una imagen de unos metros alrededor de la camara. Cada pisada se estampa una sola vez, en la placa, y el piso la lee (tHue y uHue, en materiaSuelo). Guarda la pendiente en rojo y verde, y cuanto se hunde en azul; el medio (.5) es tierra sin tocar.
// La imagen da la vuelta sobre si misma: al caminar no se mueve nada, solo se limpian las franjas por donde entra tierra nueva, que pisan a las que quedaron atras.
import * as THREE from '../lib/three.js';
import { U } from './materia.js';

const MAX = 192, FRANJAS = 16, BORRA = .1, CADA = .55; // en cada turno (CADA segundos) se borra un poco (BORRA) una de las franjas. Al minuto y medio queda un tercio de la huella, y a los cuatro minutos nada
export const MOLDE = { PIE: 0, BOTA: 1, VASO: 2, PEZUNA: 3, PATITA: 4, RUEDA: 5 }; const LIMPIA = -1;
// cual: medio ancho, medio largo del cuadrado que se estampa, y cuanto se hunde, en metros
const MOLDES = [[.085, .165, .015], [.085, .185, .017], [.10, .10, .026], [.10, .10, .028], [.05, .05, .007], [.13, 0, .032]];
const VERT = `precision highp float;in vec3 position;in vec4 donde,como;out vec2 p;flat out vec4 q;uniform float lado;
// donde: lugar, y medio ancho y medio largo, en metros. como: seno y coseno del rumbo, el molde, y cuanto marca
void main(){p=position.xy*donde.zw;q=como;vec2 X=vec2(como.y,-como.x),F=vec2(como.x,como.y);gl_Position=vec4((donde.xy+X*p.x+F*p.y)/lado*2.-1.,0.,1.);}`;
const FRAG = `precision highp float;in vec2 p;flat in vec4 q;uniform float hondo[6];out vec4 sale;
float elipse(vec2 a,vec2 r){float l=length(a/r);return (l-1.)*min(r.x,r.y);}float capsula(vec2 a,float y0,float y1,float r){return length(vec2(a.x,a.y-clamp(a.y,y0,y1)))-r;}
float borde(vec2 a){int m=int(q.z);float d=abs(a.x)-.045; // distancia al borde de la marca: negativa adentro
 if(m==0){a.x*=sign(q.w);d=min(elipse(a-vec2(0.,-.088),vec2(.030,.034)),elipse(a-vec2(-.004,.040),vec2(.042,.046)));d=min(d,capsula(a-vec2(.016,0.),-.08,.03,.015));d=min(d,length(a-vec2(-.024,.100))-.015);for(int i=0;i<4;i++)d=min(d,length(a-vec2(float(i)*.016-.002,.103-float(i*i)*.0035))-.0095);}
 else if(m==1)d=min(capsula(a,-.115,-.085,.034),elipse(a-vec2(0.,.045),vec2(.046,.098)));
 else if(m==2)d=max(length(a)-.066,-max(abs(a.x)-.020-a.y*-.35,a.y+.012));
 else if(m==3)d=min(elipse(a-vec2(.034,0.),vec2(.030,.062)),elipse(a-vec2(-.034,0.),vec2(.030,.062)));
 else if(m==4)d=min(elipse(a-vec2(0.,-.008),vec2(.018,.014)),min(length(a-vec2(.012,.016))-.009,length(a-vec2(-.012,.016))-.009));
 return d;}
float hunde(vec2 a){float d=borde(a);return smoothstep(.010,-.014,d)-.38*exp(-(d-.020)*(d-.020)/.00016);} // y alrededor, la tierra que se corrio
void main(){if(q.z<0.){sale=vec4(vec3(.5),q.w);return;}float e=.006,f=abs(q.w),h=hunde(p),d=borde(p);vec2 g=-hondo[int(q.z)]*vec2(hunde(p+vec2(e,0.))-hunde(p-vec2(e,0.)),hunde(p+vec2(0.,e))-hunde(p-vec2(0.,e)))/(2.*e);
 vec2 s=g.x*vec2(q.y,-q.x)+g.y*vec2(q.x,q.y);sale=vec4(clamp(s/3.,-.5,.5)+.5,h*(q.z>4.5?.24:.5)+.5,f*smoothstep(.048,.020,d));}`; // el surco de la rueda oscurece la mitad que una pisada: a la sombra parecia una raya pintada

export function ponerHuellas(R) {
  let lado = 0, rt = null, n = 0, franja = 0, reloj = 0, espera = 0; const c = [1e9, 1e9], donde = new Float32Array(MAX * 4), como = new Float32Array(MAX * 4), nada = U.tHue.value;
  const g = new THREE.InstancedBufferGeometry(), at = a => new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('donde', at(donde)); g.setAttribute('como', at(como)); g.instanceCount = 0;
  const u = { lado: { value: 1 }, hondo: { value: MOLDES.map(m => m[2]) } }, m = new THREE.RawShaderMaterial({ name: 'huellas', glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.NormalBlending });
  const malla = new THREE.Mesh(g, m), plana = new THREE.Camera(); malla.frustumCulled = false; malla.matrixAutoUpdate = false;
  const mete = (x, z, a, l, s, co, molde, f) => { if (n >= MAX) return; const q = n++ * 4; donde[q] = x; donde[q + 1] = z; donde[q + 2] = a; donde[q + 3] = l; como[q] = s; como[q + 1] = co; como[q + 2] = molde; como[q + 3] = f; }, mod = v => ((v % lado) + lado) % lado;
  const limpia = (x, z, a, l, f = 1) => mete(x, z, a, l, 0, 1, LIMPIA, f);
  // una franja de tierra nueva, de ancho l desde w metros, a lo largo del otro eje. Puede caer partida en el borde de la imagen
  function entra(eje, w, l) { const k = mod(w); for (const q of k + l > lado ? [k, k - lado] : [k]) eje ? limpia(lado / 2, q + l / 2, lado / 2, l / 2) : limpia(q + l / 2, lado / 2, l / 2, lado / 2); }
  return {
    get lado() { return lado; }, get hechas() { return n; }, textura: () => rt?.texture,
    // hasta: metros a la redonda. 0 las apaga
    arma(hasta) { const l = hasta ? Math.ceil(hasta * 2 + 3) : 0, px = hasta > 10 ? 2048 : 1024; if (l === lado) return; rt?.dispose(); rt = null; lado = l; c[0] = 1e9; U.uHue.value.set(0, 0, 0, 0); U.tHue.value = nada; if (!l) return;
      rt = new THREE.WebGLRenderTarget(px, px, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 }); u.lado.value = l; U.tHue.value = rt.texture; },
    // x, z: donde. g: hacia donde apunta. f: cuanto marca, de 0 a 1; en el pie, con menos adelante es el derecho. largo: el de la rueda, medido desde el centro
    estampa(molde, x, z, g, f, largo = 0) {
      if (!rt || Math.max(Math.abs(x - c[0]), Math.abs(z - c[1])) > lado / 2 - 1) return; const [a, l0] = MOLDES[molde], l = largo || l0, r = Math.hypot(a, l), X = mod(x), Z = mod(z), s = Math.sin(g), co = Math.cos(g);
      for (const i of X < r ? [0, 1] : X > lado - r ? [0, -1] : [0]) for (const j of Z < r ? [0, 1] : Z > lado - r ? [0, -1] : [0]) mete(X + i * lado, Z + j * lado, a, l, s, co, molde, f);
    },
    cuadro(x, z, dt) {
      if (!rt) return; const nx = Math.round(x), nz = Math.round(z), dx = nx - c[0], dz = nz - c[1];
      if (dx || dz) { const antes = n, D = donde.slice(0, n * 4), K = como.slice(0, n * 4); n = 0; if (Math.max(Math.abs(dx), Math.abs(dz)) >= lado - 1) limpia(lado / 2, lado / 2, lado / 2, lado / 2); else { if (dx) entra(0, dx > 0 ? c[0] + lado / 2 : nx - lado / 2, Math.abs(dx)); if (dz) entra(1, dz > 0 ? c[1] + lado / 2 : nz - lado / 2, Math.abs(dz)); }
        const k = Math.min(antes, MAX - n); donde.set(D.subarray(0, k * 4), n * 4); como.set(K.subarray(0, k * 4), n * 4); n += k; c[0] = nx; c[1] = nz; espera = 1; } // primero la limpieza: lo que se piso en este cuadro va arriba
      if ((reloj += dt) > CADA) { reloj = 0; const l = lado / FRANJAS; limpia(lado / 2, (franja + .5) * l, lado / 2, l / 2, BORRA); franja = (franja + 1) % FRANJAS; }
      U.uHue.value.set(c[0], c[1], lado / 2 - .5, 1 / lado); if (!n || (espera += dt) < .05) return; espera = 0;
      g.instanceCount = n; for (const k of ['donde', 'como']) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } n = 0;
      const t = R.getRenderTarget(), ac = R.autoClear; R.autoClear = false; R.setRenderTarget(rt); R.render(malla, plana); R.setRenderTarget(t); R.autoClear = ac;
    },
  };
}
