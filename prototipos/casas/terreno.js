// Terreno: pampa casi plana, con tierra pisada alrededor de las casas y huellas de carro.
import * as THREE from 'three';
import { planos } from './disposicion.js';
export const LADO = 260;
function base(x, z) {
  return 0.55*Math.sin(x*0.021+1.3)*Math.cos(z*0.017) + 0.22*Math.sin(x*0.06+z*0.045) + 0.07*Math.sin(x*0.23-z*0.19+2.);
}
// Las casas grandes se apoyan en un plano: [x, z, medio ancho, medio largo, giro, altura]
export function altura(x, z) {
  let h = base(x,z);
  for (const [X,Z,A,B,r,y] of planos) { const c=Math.cos(r), s=Math.sin(r), u=c*(x-X)-s*(z-Z), v=s*(x-X)+c*(z-Z), d=Math.hypot(Math.max(Math.abs(u)-A,0),Math.max(Math.abs(v)-B,0));
    const k=Math.max(0,1-d/12); h += (y-h)*k*k*(3-2*k); }
  return h;
}
// Pinta en un lienzo: rojo = suelo pisado, verde = barro removido y huellas
export function mascara(layout, extra) {
  const c = document.createElement('canvas'); c.width = c.height = 2048;
  const g = c.getContext('2d'), e = 2048/LADO, p = v => (v+LADO/2)*e;
  g.fillStyle = '#000'; g.fillRect(0,0,2048,2048); g.globalCompositeOperation = 'lighter';
  for (const [x,z,r,f=1] of layout.pisado) {
    const q = g.createRadialGradient(p(x),p(z),0,p(x),p(z),r*e);
    q.addColorStop(0,`rgba(255,0,0,${f})`); q.addColorStop(.55,`rgba(255,0,0,${f*.8})`); q.addColorStop(1,'rgba(255,0,0,0)');
    g.fillStyle = q; g.fillRect(0,0,2048,2048);
  }
  g.lineCap = g.lineJoin = 'round';
  for (const s of layout.caminos) {
    const [q0,q1]=[s.puntos[0],s.puntos.at(-1)], L=Math.hypot(q1[0]-q0[0],q1[1]-q0[1]), nx=-(q1[1]-q0[1])/L, nz=(q1[0]-q0[0])/L;
    const traza = (ancho, color, dx=0) => { g.strokeStyle = color; g.lineWidth = ancho*e; g.beginPath();
      s.puntos.forEach(([x,z],i,a) => { const X=p(x)+dx*e*nx, Z=p(z)+dx*e*nz; if(!i) return g.moveTo(X,Z);
        const [ax,az]=a[i-1]; g.quadraticCurveTo(p(ax)+dx*e*nx,p(az)+dx*e,(p(ax)+p(x))/2+dx*e*nx,(p(az)+p(z))/2+dx*e); if(i==a.length-1) g.lineTo(X,Z); }); g.stroke(); };
    g.filter='blur(12px)'; traza(s.ancho,'rgba(235,0,0,1)'); traza(s.ancho*.55,'rgba(90,0,0,1)');
    if (s.huellas) { g.filter='blur(2px)'; traza(.38,'rgba(0,215,0,1)',-.85); traza(.38,'rgba(0,215,0,1)',.85); }
    g.filter='none';
  }
  extra?.(g, p, e);
  const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
}
export async function terreno(layout, cargar, extra) {
  const [tc,tn,bc,bn,pc,pn] = await Promise.all(['tierra_c','tierra_n','barro_c','barro_n','pasto_c','pasto_n'].map(n => cargar(n, n.endsWith('_c'))));
  const geo = new THREE.PlaneGeometry(1,1,1,1), N = 300, pos = [], uv = [], idx = [];
  // malla más fina en el centro, estirada hasta el horizonte
  const f = t => { const s=Math.sign(t), a=Math.abs(t); return s*(a<.8 ? a/.8*110 : 110+Math.pow((a-.8)/.2,3)*1900); };
  for (let j=0;j<=N;j++) for (let i=0;i<=N;i++) { const x=f(i/N*2-1), z=f(j/N*2-1), d=Math.hypot(x,z);
    pos.push(x, altura(x,z)*THREE.MathUtils.smoothstep(400-d,0,250), z); uv.push(x,z); }
  for (let j=0;j<N;j++) for (let i=0;i<N;i++) { const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1; idx.push(a,c,b,b,c,d); }
  geo.setIndex(idx); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  const U = { tc,tn,bc,bn,pc,pn, mk: mascara(layout, extra) };
  mat.onBeforeCompile = s => {
    for (const k in U) s.uniforms[k] = { value: U[k] };
    s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 vP; uniform sampler2D tc,tn,bc,bn,pc,pn,mk; vec4 gN;
      float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.1)*.08; }
      const mat2 RT = mat2(.8,.6,-.6,.8);
      void dos(sampler2D c, sampler2D n, vec2 p, float e, float m, out vec3 C, out vec4 Nn){
        vec2 a=p/e, b=RT*p/(e*1.73)+.37; C=mix(texture2D(c,a).rgb,texture2D(c,b).rgb,m);
        vec4 n1=texture2D(n,a), n2=texture2D(n,b); n2.xy=(n2.xy*2.-1.)*RT*.5+.5; Nn=mix(n1,n2,m); }`)
    .replace('#include <map_fragment>',`
      float m=smoothstep(.35,.65,vn(vP*.31)), gran=fb(vP*.035), med=fb(vP*.19+9.);
      vec3 ct,cb,cp; vec4 nt,nb,np;
      dos(tc,tn,vP,2.6,m,ct,nt); dos(bc,bn,vP,2.3,m,cb,nb); dos(pc,pn,vP,2.2,m,cp,np);
      vec4 k=texture2D(mk,vP/${LADO.toFixed(1)}+.5); if(abs(vP.x)>${(LADO/2-1).toFixed(1)}||abs(vP.y)>${(LADO/2-1).toFixed(1)}) k=vec4(0);
      // pisado le gana al pasto, con borde irregular según el relieve de cada textura
      float wT = smoothstep(.22,.80, k.r*.95 + (med-.46)*1.1*(.35+k.r)*(1.-k.r*.6) + (gran-.5)*.5 + (nt.a-np.a)*.45);
      float wB = smoothstep(.3,.7, k.g*1.2 + (med-.5)*.6*k.r + (nb.a-.5)*.3);
      float gr=smoothstep(.3,.7,gran); cp *= mix(vec3(1.10,1.72,.80),vec3(1.85,1.95,1.05),gr); cp = mix(vec3(dot(cp,vec3(.3,.59,.11)))*vec3(1.1,1.06,.72),cp,.5)*1.12; cp = mix(cp, cp*vec3(1.12,1.08,.88), smoothstep(.42,.62,med));
      ct *= mix(.80,1.15,gran)*vec3(1.08,1.0,.90); ct=mix(vec3(dot(ct,vec3(.3,.59,.11)))*vec3(1.16,1.,.80),ct,.45)*1.12; cb *= vec3(.86,.76,.62);
      vec3 C = mix(mix(cp,ct,wT),cb,wB); gN = mix(mix(np,nt,wT),nb,wB);
      float lejos = smoothstep(60.,420.,length(vViewPosition)); C = mix(C, mix(vec3(.16,.165,.075),vec3(.27,.235,.13),gr), lejos*.75);
      C *= 1.-.42*smoothstep(.15,.95,k.b*(.7+.6*med)); diffuseColor.rgb = C * mix(.72,1.,smoothstep(.1,.6,gN.a));`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor = clamp(gN.b*.35+.68,.72,1.);')
    .replace('#include <normal_fragment_maps>',`vec2 nx=(gN.xy*2.-1.)*1.25*(1.-smoothstep(25.,140.,length(vViewPosition)));
      normal = normalize(normal + mat3(viewMatrix)*vec3(nx.x,0.,-nx.y));`);
  };
  const malla = new THREE.Mesh(geo, mat); malla.receiveShadow = true; malla.frustumCulled = false; return malla;
}
