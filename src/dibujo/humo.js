// El humo de la polvora, el polvo, las chispas y las marcas de los tiros.
// El humo son planos que miran siempre a la camara, todos en un solo dibujo. Cada uno se escribe una vez, al nacer: despues la placa lo mueve, lo agranda y lo borra segun la hora, y el hilo no hace nada. Cuando no queda ninguno vivo, no se dibuja.
import * as THREE from '../lib/three.js';
const N = 224, MARCAS = 96;
const VERT = `attribute vec4 a,b,c;uniform float t;uniform vec3 viento;varying vec2 q;varying vec3 k;varying float s;
void main(){float e=t-a.w,d=b.w,v=e/d;if(v<0.||v>=1.||d<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
float tipo=c.w,hu=step(tipo,.5),fr=mix(3.,2.1,hu);vec3 p=a.xyz+b.xyz*(1.-exp(-fr*e))/fr+viento*hu*max(0.,e-.3)*(.5+.5*fract(c.z*7.))+vec3(0.,hu*.10*e-(1.-hu)*step(tipo,1.5)*1.1*e*e-step(1.5,tipo)*step(tipo,2.5)*4.9*e*e,0.);
float r=mix(c.x,c.y,hu>.5?1.-exp(-1.15*e):1.-exp(-5.*e));vec4 m=viewMatrix*vec4(p,1.);float g=c.z*6.28+e*(fract(c.z*13.)-.5)*.5;vec2 o=position.xy;q=o;m.xy+=mat2(cos(g),sin(g),-sin(g),cos(g))*o*r;gl_Position=projectionMatrix*m;
s=c.z;k=vec3(v,tipo,smoothstep(.12,.55,-m.z));}`;
const FRAG = `varying vec2 q;varying vec3 k;varying float s;uniform vec3 uHumo,uPolvo,uAgua;uniform float uLuz,uCampo;
float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float f(vec2 p){return n(p)*.52+n(p*2.1+3.)*.28+n(p*4.3+9.)*.14+n(p*8.7+1.)*.06;}
void main(){float d=length(q);if(d>1.)discard;float v=k.x,t=k.y;
if(t>2.5){float g=exp(-d*d*6.)*(1.-v);vec2 p=q*2.5+s*40.;float z=(1.-smoothstep(.5,1.,d))*g*1.3+max(0.,f(p*1.6)-.35)*(1.-d)*(1.-d)*3.2*(1.-v);gl_FragColor=vec4(mix(vec3(1.,.28,.05),vec3(1.,.82,.5),clamp(g*1.6,0.,1.))*z*uLuz,0.);} // el fogonazo: solo suma luz
else if(t>1.5){float a=1.-smoothstep(.5,1.,d);gl_FragColor=vec4(vec3(2.2,.9,.25)*a*(1.-v)*uLuz*.5,0.);}
else{float z=f(q*1.7+s*57.+v*.5),b=(1.-smoothstep(.25,1.,d+(.5-z)*.9))*(1.-smoothstep(.55,1.,d));float hu=step(t,.5),a=b*(hu>.5?smoothstep(0.,.02,v)*pow(1.-v,1.7)*.62:pow(1.-v,1.4)*.55)*k.z;
vec3 c=hu>.5?uHumo*(.80+.45*(z-.5)+.16*q.y):t<1.3?mix(uPolvo,uHumo,clamp((t-1.)*4.,0.,1.))*(.75+.5*z):uAgua;c+=hu*vec3(1.,.5,.2)*uLuz*.35*exp(-v*90.);gl_FragColor=vec4(c*a,a);}
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function ponerHumo(esc) {
  const g = new THREE.InstancedBufferGeometry(), A = ['a', 'b', 'c'].map(n => { const q = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; }); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
  const col = () => ({ value: new THREE.Color(.5, .5, .5) }), U = { t: { value: 0 }, viento: { value: new THREE.Vector3(.22, .03, .34) }, uHumo: col(), uPolvo: col(), uAgua: col(), uLuz: { value: 1 } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: U, vertexShader: VERT, fragmentShader: FRAG, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), o = new THREE.Mesh(g, m); o.name = 'humo'; o.frustumCulled = false; o.visible = false; o.renderOrder = 4; esc.add(o);
  let i = 0, fin = 0, sucio = false; const az = k => (Math.random() - .5) * 2 * k;
  // tipo: 0 humo, 1 polvo de tierra, hasta 1.25 polvo mas claro, 1.4 agua, 2 chispa, 3 fogonazo. Se mueve con v, que se va frenando; crece de r0 a r1 en `dura` segundos
  function nace(x, y, z, vx, vy, vz, dura, r0, r1, tipo, luego = 0) { const k = i * 4, t = U.t.value + luego; i = (i + 1) % N; A[0].array.set([x, y, z, t], k); A[1].array.set([vx, vy, vz, dura], k); A[2].array.set([r0, r1, Math.random(), tipo], k); fin = Math.max(fin, t + dura); sucio = true; }

  // ---------- las marcas: un hoyo oscuro pegado a lo que se toco. Quedan las ultimas 96. Las de un blanco se mueven con el ----------
  const gm = new THREE.PlaneGeometry(1, 1), semi = new THREE.InstancedBufferAttribute(new Float32Array(MARCAS * 2), 2); gm.setAttribute('s', semi);
  const mm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'attribute vec2 s;varying vec2 q;varying vec2 k;void main(){q=position.xy*2.;k=s;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 q;varying vec2 k;float h(float n){return fract(sin(n*127.1+k.x*311.7)*43758.5);}void main(){vec2 p=q;float an=atan(p.y,p.x),d=length(p),i=floor((an+3.1416)*1.9),f=smoothstep(0.,1.,fract((an+3.1416)*1.9)),o=mix(h(i),h(mod(i+1.,12.)),f);if(k.y>.5){d=length(vec2(p.x*.16,p.y*3.2));}float a=(1.-smoothstep(.16,.34,d-o*.10))*.88+(1.-smoothstep(.3,.95,d-o*.22))*.30;if(a<.01)discard;gl_FragColor=vec4(0.,0.,0.,a);}' });
  const I = new THREE.InstancedMesh(gm, mm, MARCAS); I.name = 'marcas'; I.frustumCulled = false; I.count = 0; I.visible = false; I.renderOrder = 1; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); esc.add(I); let j = 0; const de = new Int16Array(MARCAS).fill(-1), loc = Array.from({ length: MARCAS }, () => new THREE.Matrix4()), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), NN = new THREE.Vector3();
  // blanco: el objeto que la lleva, o null. tajo: una raya en lugar de un hoyo
  function marca(x, y, z, nx, ny, nz, mide, tajo, nb, blanco) {
    NN.set(nx, ny, nz); Q.setFromUnitVectors(Z, NN).multiply(Q2.setFromAxisAngle(Z, tajo ? .5 + Math.random() * .5 : Math.random() * 6.28)); M.compose(P.set(x + nx * .004, y + ny * .004, z + nz * .004), Q, S.setScalar(mide)); const k = j; j = (j + 1) % MARCAS; I.count = Math.max(I.count, k + 1); I.visible = true;
    de[k] = -1; if (blanco) { de[k] = nb; loc[k].copy(blanco.matrixWorld).invert().multiply(M); } I.setMatrixAt(k, M); I.instanceMatrix.needsUpdate = true; semi.array[k * 2] = Math.random(); semi.array[k * 2 + 1] = tajo ? 1 : 0; semi.needsUpdate = true;
  }
  return { U, o, I, nace, marca, az, get vivo() { return o.visible; },
    mueve(nb, blanco) { let si = false; for (let k = 0; k < I.count; k++) if (de[k] === nb) { I.setMatrixAt(k, M.multiplyMatrices(blanco.matrixWorld, loc[k])); si = true; } if (si) I.instanceMatrix.needsUpdate = true; },
    borra(nb) { for (let k = 0; k < I.count; k++) if (nb === undefined || de[k] === nb) { I.setMatrixAt(k, M.makeScale(0, 0, 0)); de[k] = -1; } I.instanceMatrix.needsUpdate = true; },
    cuadro(t) { if (!o.visible && !sucio) return void (U.t.value = t); U.t.value = t; if (sucio) { for (const q of A) q.needsUpdate = true; sucio = false; } o.visible = t < fin; },
    luz(r, g2, b, cuanto = 1) { U.uHumo.value.setRGB(r, g2, b); U.uPolvo.value.setRGB(r * .62, g2 * .48, b * .36); U.uAgua.value.setRGB(r * .9, g2 * .95, b); U.uLuz.value = cuanto; },
    a(otra) { otra.add(o, I); } };
}
