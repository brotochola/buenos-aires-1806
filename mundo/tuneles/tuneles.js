// Los tuneles en pantalla. Son una escena aparte: mientras se esta abajo, la ciudad ni se dibuja ni se calcula (visor.js, cuadroAbajo).
// La unica luz es la del candil que se lleva en la mano y, en el calabozo, el dia que entra por la lumbrera. Lo que no alcanza ninguna de las dos queda negro de verdad.
// La red esta en piezas de unos 40 m (piezas/red.json): se bajan las que quedan cerca, y las demas a medida que uno camina.
//   T = await ponerTuneles({ tex, cargaTextura, aniso })   T.esc: la escena   T.trae([x, z]): espera las piezas de alrededor   T.cuadro(cam, dt, seg, hora): mueve la luz y devuelve cuanto se abre el ojo
import * as THREE from '../../src/lib/three.js';
import { SITIO } from '../../src/rutas.js';
import { leePieza, ESCALA } from './lee.js'; import { SALAS, POZOS, hecha } from './trazado.js';
const HACES = [...SALAS.filter(s => hecha(s) && s.cielo).map(s => [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.redonda]), ...POZOS.filter(p => hecha(p) && p.cielo).map(p => [p.x, p.z, p.r])]; // los agujeros por donde baja el dia: el polvo del aire deja ver el chorro de luz

const VERT = `precision highp float;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;in vec4 position,normal,mat;in vec2 metros;out vec3 vP;centroid out vec3 vN;centroid out vec4 vM;out vec2 vU;centroid out vec2 vL;
void main(){vP=(modelMatrix*vec4(position.xyz,1.)).xyz;vN=normal.xyz;vM=mat;vU=metros*65.534;vL=vec2(position.w/65535.,normal.w*normal.w);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`; // metros viene en 1/500 m, normalizado

const FRAG = `precision highp float;precision highp int;
in vec3 vP;centroid in vec3 vN;centroid in vec4 vM;in vec2 vU;centroid in vec2 vL;out vec4 sale; // centroid: en el borde de un triangulo, que no se pase de los valores de sus puntas
uniform sampler2D tC,tN,lC,lN,cC,cN,mC,mN,pC,pN;uniform vec3 cameraPosition,uVela,uFuego,uDia,uCielo;
uniform vec3 uHaz[${HACES.length}];
float haz(vec3 d,float T){float s=0.;for(int i=0;i<${HACES.length};i++){vec2 q=cameraPosition.xz-uHaz[i].xy;float a=max(dot(d.xz,d.xz),1e-5),b=dot(q,d.xz),y=cameraPosition.y-d.y*b/a,r=uHaz[i].z*(1.-.07*clamp(y,-7.,0.)),k=b*b-a*(dot(q,q)-r*r);if(k<=0.)continue;k=sqrt(k);float t0=max((-b-k)/a,0.),t1=min((k-b)/a,T),l=t1-t0;if(l<=0.)continue;y=min(0.,cameraPosition.y+d.y*(t0+t1)*.5);s+=min(l*l/(2.*r),3.)/(1.+y*y*.32);}return s;} // cuanto chorro de luz se atraviesa hasta la pared. Los bordes son flojos porque ahi se atraviesa poco
vec3 suma(vec3 N,vec3 T,vec3 B,vec3 n,float k){return normalize(N+(T*n.x+B*n.y)*k);}
void main(){
 vec3 V=cameraPosition-vP;float lej=length(V);V/=lej;if(vM.x+vM.y+vM.z+vM.w>2.5){sale=vec4(uCielo,1.);return;} // lo que se ve por la lumbrera
 vec3 G=normalize(vN),N,C,dX=dFdx(vP),dY=dFdy(vP);float tosca=clamp(1.-vM.x-vM.y-vM.z-vM.w,0.,1.),piso=smoothstep(.55,.85,G.y),brillo=.04,raspa=.75;
 // --- tosca: tres fotos, una por cada eje, y se mezclan segun para donde mira la pared
 vec3 w=pow(abs(G),vec3(5.));w/=w.x+w.y+w.z;vec3 q=vP/1.6,gx=dX/1.6,gy=dY/1.6,o=step(vec3(0.),G)*vec3(.43,.27,.57); // o: la pared de enfrente toma otra parte de la foto. Sin esto, una era el espejo de la otra

 vec2 u0=q.zy+o.x,u1=q.xz+.37+o.y,u2=q.xy+.61+o.z;vec3 n0=textureGrad(tN,u0,gx.zy,gy.zy).xyz*2.-1.,n1=textureGrad(tN,u1,gx.xz,gy.xz).xyz*2.-1.,n2=textureGrad(tN,u2,gx.xy,gy.xy).xyz*2.-1.;
 C=textureGrad(tC,u0,gx.zy,gy.zy).rgb*w.x+textureGrad(tC,u1,gx.xz,gy.xz).rgb*w.y+textureGrad(tC,u2,gx.xy,gy.xy).rgb*w.z;
 N=normalize(G+(vec3(0.,n0.y,n0.x)*w.x+vec3(n1.x,0.,n1.y)*w.y+vec3(n2.x,n2.y,0.)*w.z)*1.15);
 // de cerca, el grano fino: la misma tierra de la plaza, chiquita, sobre el eje que mas mira
 {vec2 u,a,b;vec3 X,Y;if(w.x>w.y&&w.x>w.z){u=vP.zy;a=dX.zy;b=dY.zy;X=vec3(0.,0.,1.);Y=vec3(0.,1.,0.);}else if(w.y>w.z){u=vP.xz;a=dX.xz;b=dY.xz;X=vec3(1.,0.,0.);Y=vec3(0.,0.,1.);}else{u=vP.xy;a=dX.xy;b=dY.xy;X=vec3(1.,0.,0.);Y=vec3(0.,1.,0.);}
  const float F=2.9;vec3 f=textureGrad(pN,u*F,a*F,b*F).xyz*2.-1.;C*=clamp(1.+(dot(textureGrad(pC,u*F,a*F,b*F).rgb,vec3(3.5))-1.)*.55,.5,1.6);N=normalize(N+(X*f.x+Y*f.y)*.55);}
 float lento=dot(textureGrad(tC,(vP.xz+vP.yx*.6)*.097,dX.xz*.1,dY.xz*.1).rgb,vec3(.9,1.2,1.4)),humedo=smoothstep(.62,.80,dot(textureGrad(tC,(vP.zx*.8+vP.yy)*.061+.3,dX.zx*.06,dY.zx*.06).rgb,vec3(.9,1.2,1.4)));
 C*=.62+.55*lento; // manchas grandes, para que la foto no se note repetida
 if(piso>0.){vec2 u=vP.xz/1.3,a=dX.xz/1.3,b=dY.xz/1.3;vec3 f=textureGrad(pC,u,a,b).rgb*vec3(2.35,1.95,1.75),m=textureGrad(pN,u,a,b).xyz*2.-1.;C=mix(C,f*(.7+.4*lento),piso*.85);N=normalize(mix(N,normalize(G+vec3(m.x,0.,m.y)*.9),piso*.85));}
 C*=mix(1.,.62,humedo*.8);raspa=mix(raspa,.46,humedo);brillo=mix(.008,.022,humedo);
 // --- albañileria y madera: la foto va por donde corren las hiladas
 if(tosca<.999){vec2 a=dFdx(vU),b=dFdy(vU);vec3 p=cross(dY,G),s=cross(G,dX),T=p*a.x+s*b.x,B=p*a.y+s*b.y;float e=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));T*=e;B*=e;
  const vec2 L=vec2(1./2.7,1./1.62);vec3 lc=textureGrad(lC,vU*L,a*L,b*L).rgb,ln=textureGrad(lN,vU*L,a*L,b*L).xyz,cc=textureGrad(cC,vU*.5,a*.5,b*.5).rgb,cn=textureGrad(cN,vU*.5,a*.5,b*.5).xyz;
  float suma_=max(vM.x+vM.y+vM.z+vM.w,1e-4),cal=smoothstep(-.10,.10,vM.y/suma_-.5+(cn.z-.5)*.55+(.5-ln.z)*.35);
  vec3 D=mix(mix(lc,vec3(dot(lc,vec3(.4,.4,.2))),.28)*vec3(.88,.90,.92)*(.7+.4*lento),cc*vec3(.78,.72,.62),cal),M=suma(G,T,B,mix(ln,cn,cal)*2.-1.,mix(1.25,.9,cal));float r=.7,f=.02;
  if(vM.z/suma_>.5){vec2 k=vec2(1./1.1);D=textureGrad(mC,vU*k,a*k,b*k).rgb*vec3(.85,.72,.60);M=suma(G,T,B,textureGrad(mN,vU*k,a*k,b*k).xyz*2.-1.,1.);}
  if(vM.w/suma_>.5){D=vec3(.045,.030,.022)*(.6+lc.r*2.2);M=suma(G,T,B,ln*2.-1.,.4);r=.55;f=.04;}
  D*=mix(1.,.66,humedo*.7);float k=smoothstep(.30,.70,1.-tosca+(ln.z-.5)*.5);C=mix(C,D,k);N=normalize(mix(N,M,k));raspa=mix(raspa,mix(r,.35,humedo*.6),k);brillo=mix(brillo,f,k);}
 // --- luz
 vec3 l=uVela-vP;float d2=dot(l,l);l*=inversesqrt(d2);float nl=dot(N,l),gl=dot(G,l),ao=vL.x;
 float da=max(0.,(nl+.06)/1.06)*smoothstep(-.12,.12,gl);vec3 H=normalize(l+V);float a2=raspa*raspa;a2*=a2;float nh=max(dot(N,H),0.),t=nh*nh*(a2-1.)+1.,es=brillo*a2/(t*t)*max(nl,0.)*.8;
 vec3 E=uFuego*(da*(C+0.)+es)/(d2+.34); // el candil
 E+=uFuego*C*ao*ao*(.085/(d2*.55+.5)+.016/(d2*.06+1.)); // lo que rebota en las paredes de al lado
 E+=uDia*C*vL.y*(.55+.45*dot(N,G));
 sale=vec4(E*mix(.55,1.,ao)+uDia*haz(-V,lej)*vec3(.0115,.0103,.0086),1.);
}`;

const COLOR = [[7, [.55, .66, .9], .35], [8.8, [.80, .90, 1], 1], [16.9, [1, .74, .5], .55], [20.5, [.35, .48, .9], .004]]; // que dia entra por la lumbrera, segun la hora del juego
export async function ponerTuneles({ tex, cargaTextura, aniso = 8 }) {
  const foto = (n, color) => cargaTextura(`${SITIO}mundo/tuneles/${n}.webp`).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; });
  const [RED, tC, tN] = await Promise.all([fetch(`${SITIO}mundo/tuneles/piezas/red.json`).then(r => { if (!r.ok) throw new Error('red.json: HTTP ' + r.status); return r.json(); }), foto('tosca_c', true), foto('tosca_n')]), uno = value => ({ value });
  const U = { tC: uno(tC), tN: uno(tN), lC: tex('muro', '_c'), lN: tex('muro', '_n'), cC: tex('cal', '_c'), cN: tex('cal', '_n'), mC: tex('tabla', '_c'), mN: tex('tabla', '_n'), pC: tex('tierra', '_c'), pN: tex('tierra', '_n'), uVela: uno(new THREE.Vector3()), uFuego: uno(new THREE.Color()), uDia: uno(new THREE.Color()), uCielo: uno(new THREE.Color()), uHaz: uno(HACES.map(h => new THREE.Vector3(...h))) };
  const esc = Object.assign(new THREE.Scene(), { matrixAutoUpdate: false }), mat = new THREE.RawShaderMaterial({ name: 'tunel', glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: U }); esc.background = new THREE.Color(0, 0, 0);
  const PZ = RED.map(c => ({ c, o: null, viene: null })), lejos = ({ lo, tam }, x, z) => Math.hypot(Math.max(lo[0] - x, 0, x - lo[0] - tam[0]), Math.max(lo[2] - z, 0, z - lo[2] - tam[2])); // a cuantos metros queda una pieza
  const pide = q => q.viene ??= leePieza(q.c.id).then(P => { const g = new THREE.BufferGeometry(), A = THREE.BufferAttribute; g.setAttribute('position', new A(P.pos, 4)); g.setAttribute('normal', new A(P.nor, 4, true)); g.setAttribute('mat', new A(P.mat, 4, true)); g.setAttribute('metros', new A(P.met, 2, true)); g.setIndex(new A(P.ind, 1)); const t = P.tam.map(v => v / 2 / ESCALA); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...t), Math.hypot(...t));
    const o = q.o = new THREE.Mesh(g, mat); o.matrixAutoUpdate = false; o.matrix.makeScale(ESCALA, ESCALA, ESCALA).setPosition(...P.lo); o.matrixWorld.copy(o.matrix); esc.add(o); }).catch(e => { q.viene = null; throw e; });
  const trae = ([x, z], r = 45) => Promise.all(PZ.filter(q => lejos(q.c, x, z) < r).map(pide)); let pausa = 0; // lo que se ve desde la boca se espera con la pantalla en negro
  const SS = SALAS.filter(s => hecha(s) && s.ojo), abre = p => { for (const s of SS) if (p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1) return s.ojo; return .74; }; let ojo = .74; // cuanto se abre el ojo: poco entre paredes que estan a un palmo, mucho en la cisterna
  const V = new THREE.Vector3(), mano = new THREE.Vector3(), der = new THREE.Vector3(), c = new THREE.Color(); let primera = true;
  return { esc, U, PZ, trae,
    cuadro(cam, dt, t, hora, corte) {
      if (corte || (pausa -= dt) < 0) { pausa = .25; const { x, z } = cam.position; let m = null, dm = 75; for (const q of PZ) { const d = lejos(q.c, x, z); if (d < dm && !q.viene && t > (q.falla || 0)) { dm = d; m = q; } if (q.o) q.o.visible = d < 90; } if (m && !PZ.some(q => q.viene && !q.o)) pide(m).catch(e => { m.falla = t + 3; console.warn('túnel', m.c.id, e); }); } // al caminar, las piezas se piden 75 m antes, de a una y primero la mas cercana. Si falla la conexion, se vuelve a pedir
      // el candil va en la mano: abajo, adelante y un poco a la derecha, y llega un poco despues que la mirada
      cam.updateMatrixWorld(); cam.getWorldDirection(V); der.set(-V.z, 0, V.x).normalize(); mano.copy(cam.position).addScaledVector(der, .13).addScaledVector(V, .16); mano.y = cam.position.y - .2 + Math.min(0, V.y) * .05; if (corte || primera) U.uVela.value.copy(mano); else U.uVela.value.lerp(mano, 1 - Math.exp(-dt * 14)); primera = false;
      const f = 1 + .05 * Math.sin(t * 9.1) * Math.sin(t * 3.7) + .045 * Math.sin(t * 17.3 + Math.sin(t * 5.1) * 2) + .03 * Math.sin(t * 2.3); U.uFuego.value.setRGB(1, .68, .40).multiplyScalar(1.75 * f); // la llama tiembla
      let i = 0; while (i < 2 && Math.abs(COLOR[i + 1][0] - hora) < Math.abs(COLOR[i][0] - hora)) i++; if (hora > 19) i = 3; const [, k, m] = COLOR[i]; c.setRGB(...k); U.uDia.value.copy(c).multiplyScalar(5 * m); U.uCielo.value.copy(c).multiplyScalar(3.2 * m); ojo += (abre(cam.position) - ojo) * (corte ? 1 : 1 - Math.exp(-dt * 1.3)); return ojo;
    } };
}
