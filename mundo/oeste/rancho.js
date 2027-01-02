// Ranchos por partes: paredes de adobe, techo de paja en hiladas y lo que los rodea. Todo sale de unos pocos números, así que cada uno puede ser distinto.
// Medidas en metros. El frente mira a +z y la cumbrera corre a lo largo de x. Texturas de adobe y paja sacadas de los escaneos (hornea.mjs).
import * as THREE from '../../src/lib/three.js'; // la misma que usa prototipos/casas
const V = (x,y,z) => new THREE.Vector3(x,y,z), mez = (a,b,t) => a+(b-a)*t, sua = (a,b,x) => { const t = Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const h3 = (x,y,z) => { const v = Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return v-Math.floor(v); };
function rui(x,y,z=0) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x-i, g = y-j, h = z-k, a = f*f*(3-2*f), b = g*g*(3-2*g), c = h*h*(3-2*h);
  const p = q => mez(mez(h3(i,j,q),h3(i+1,j,q),a), mez(h3(i,j+1,q),h3(i+1,j+1,q),a), b); return mez(p(k),p(k+1),c)*2-1; }
export { Malla, rui, h3, mez, sua, V };
const DE_BASE = { techo:1, paso:.24, pasoTecho:.17, largo:6.6, ancho:4.2, alto:2.1, cumbre:3.75, grueso:.38, semilla:1, estado:.5, galeria:0, cal:0, paja:0xffffff, barro:0xdcdfe6, alero:.5, hiladas:7, hueco:0, derrumbe:0, hondo:.25, hunde:.05, puerta:'cuero', puertaX:[-.5,.42], puertaAlto:1.78, ventanas:[[1.6,2.2,1.0,1.55]], atras:[], puntal:0 };

export async function texturas(tex) { const [adC,adN,paC,paN,cal,cuero,tabla] = await Promise.all([tex('adobe_c',true),tex('adobe_n'),tex('paja_c',true),tex('paja_n'),tex('cal_c',true),tex('cuero_c',true),tex('tabla_c',true)]); const tierra = await tex('tierra_c',true); return { adC,adN,paC,paN,cal,cuero,tabla,tierra }; }

// La paja se corta en flecos: vD va de 0 (entera) a 1 (ya no hay). Cada mechón se corta a otra altura.
const CORTE = `float mech(float x){ float i=floor(x),f=fract(x); float a=fract(sin(i*91.7)*4375.5),b=fract(sin((i+1.)*91.7)*4375.5); return mix(a,b,f*f*(3.-2.*f)); }
 void cortaPaja(){ float n=mech(vUvP.x*46.)*.30+mech(vUvP.x*151.)*.38+mech(vUvP.x*420.)*.32; if(vD+(1.-n)*.62>1.) discard; }`;
function materialPaja(t, color) { const m = new THREE.MeshStandardMaterial({ name:'paja', map:t.paC, normalMap:t.paN, roughness:1, side:THREE.DoubleSide, color, vertexColors:true }); m.color.multiplyScalar(1.35); m.normalScale.set(1.7,1.7);
  const pon = s => { s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nattribute float d; varying float vD; varying vec2 vUvP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvD=d; vUvP=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vD; varying vec2 vUvP;\n'+CORTE).replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\ncortaPaja();'); };
  m.onBeforeCompile = pon; m.customProgramCacheKey = () => 'paja'; const dm = new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking, side:THREE.DoubleSide }); dm.onBeforeCompile = pon; dm.customProgramCacheKey = () => 'pajaS'; return [m, dm]; }

// Asienta un material en el piso: abajo toma el color de la tierra, con salpicaduras y humedad de borde irregular. base = altura del suelo
export function asentar(m, tierra, base, alto = .5, fuerza = 1) { const antes = m.onBeforeCompile, clave = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = (s, r) => { antes?.call(m, s, r); Object.assign(s.uniforms, { aT:{ value:tierra }, aB:{ value:base }, aA:{ value:alto }, aF:{ value:fuerza } });
    s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 aW;').replace('#include <project_vertex>',`#include <project_vertex>
      #ifdef USE_INSTANCING
       aW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #else
       aW=(modelMatrix*vec4(transformed,1.)).xyz;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 aW; uniform sampler2D aT; uniform float aB,aA,aF; float aH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float aN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(aH(i),aH(i+vec2(1,0)),f.x),mix(aH(i+vec2(0,1)),aH(i+vec2(1,1)),f.x),f.y);}`)
     .replace('#include <color_fragment>',`#include <color_fragment>
      { float u=aW.x+aW.z*.73, h=(aW.y-aB)/aA; vec3 t=texture2D(aT,vec2(u,aW.y*1.3+aW.z*.4)/2.6).rgb; t=mix(vec3(dot(t,vec3(.3,.59,.11)))*vec3(1.16,1.,.80),t,.45)*vec3(1.05,.98,.88);
        float b=aN(vec2(u*1.1,aW.y*.6))*.55+aN(vec2(u*4.3,aW.y*3.))*.30+aN(vec2(u*17.,aW.y*15.))*.25; float barro=1.-smoothstep(.10,.55,h-b*.42+.06), hum=1.-smoothstep(.35,1.25,h-b*.7+.15);
        float gota=step(.80,aN(vec2(u*31.,aW.y*31.)))*(1.-smoothstep(.3,1.3,h)); diffuseColor.rgb*=mix(1.,.74,hum*aF); diffuseColor.rgb=mix(diffuseColor.rgb,t,clamp(barro*.92+gota*.5,0.,.94)*aF); diffuseColor.rgb*=mix(1.,.72,(1.-smoothstep(-.05,.16,h))*aF); }`); };
  m.customProgramCacheKey = () => clave+'asentado'; return m; }

class Malla { constructor() { this.p=[]; this.u=[]; this.c=[]; this.d=[]; this.i=[]; } v(q,u,v,c=1,d=0) { this.p.push(q.x,q.y,q.z); this.u.push(u,v); if (typeof c === 'number') this.c.push(c,c,c); else this.c.push(...c); this.d.push(d); return this.d.length-1; }
  q(a,b,c,d) { this.i.push(a,b,c,a,c,d); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3)); g.setAttribute('d',new THREE.Float32BufferAttribute(this.d,1)); g.setIndex(this.i); g.computeVertexNormals(); return g; } }

export function rancho(t, op) { const o = { ...DE_BASE, ...op }, H0 = o.hondo||.25, HP = Math.max(.3,H0), G = new THREE.Group(), a = o.largo/2, b = o.ancho/2, h = o.alto, th = o.grueso, S = o.semilla*17.3, E = o.estado;
  const nv = o.nivel||0; if (nv) { o.paso = [0,.62,1.7][nv]; o.pasoTecho = [0,.55,1.5][nv]; } // nivel: 0 de cerca, 1 del medio, 2 de lejos
  const pon = (m, mat, dm) => { const q = new THREE.Mesh(m.isBufferGeometry ? m : m.geo(), mat); q.castShadow = q.receiveShadow = true; if (dm) q.customDepthMaterial = dm; G.add(q); return q; };
  // ---- forma del techo
  const caida = x => o.derrumbe ? sua(a-o.derrumbe*2.6, a+.2, x) : 0; // la punta derecha se vino abajo
  const cumbre = x => o.cumbre-o.hunde*(1-Math.pow(x/a,2))*(1+.5*rui(x*.9,S))-.05*E*rui(x*1.3,S+4)-caida(x)*1.05;
  const pend = (o.cumbre-h)/(b), sube = .10; // cuánto baja por metro
  const techoY = (x, z) => { const r = cumbre(x), al = h+sube-caida(x)*.42; const k = Math.abs(z)/b; return r+sube+(al-r-sube)*k+.045*E*rui(x*1.1,z*1.3,S); };
  const pared = (x, z) => { let y = h; if (!o.techo) { const fr = Math.abs(x) > a-.2; y = h*.93+.50*rui(x*.42,z*.42,S+3); if (fr) y += Math.max(0,(1-Math.abs(z)/b))*(x < 0 ? 1.45 : .8)*(1+.22*rui(z*1.6,S)); // se fue deshaciendo de a hiladas de adobe: escalones, no ondas
    const w = x*(fr ? 0 : 1)+z*(fr ? 1 : 0), ad = Math.floor(w/.34+S); y -= .85*Math.pow(Math.max(0,rui(w*.55+9,S,fr ? 3 : z)),1.4); y = Math.round((y+.34*(h3(ad,S,fr ? 2 : z > 0 ? 1 : 0)-.5))/.12)*.12+.035*rui(w*9,S,z); y = Math.max(.25, y); } if (o.derrumbe) { const l = Math.hypot(x-a, (z-b)*.9); y = Math.min(y, .35+2.3*sua(.5,2.5+o.derrumbe,l)+.16*rui(x*3,z*3,S)+.08*Math.round(rui(x*7,z*7,S)*1.4)); } return y; };

  // ---- paredes: un anillo con esquinas redondeadas, cara de afuera y de adentro
  const r = .11, est = []; let per = 0; const lado = (n, x0, z0, x1, z1, nx, nz, vanos) => { const L = Math.hypot(x1-x0,z1-z0), T = new Set([0,L]); for (let q = .13; q < L-.05; q += o.paso) T.add(q); const mid = L/2, sg = x1 > x0 || z1 < z0 ? 1 : 1;
      const vs = vanos.map(([p0,p1,y0,y1]) => { const c = p => nz ? (x1 > x0 ? p-x0 : x0-p) : (z1 > z0 ? p-z0 : z0-p); const A = c(p0), B = c(p1); return [Math.min(A,B),Math.max(A,B),y0,y1]; }); vs.forEach(v => { for (const e of [v[0],v[1]]) { for (const q of T) if (q > 0 && q < L && Math.abs(q-e) < .05) T.delete(q); T.add(e); } });
      const ks = [...T].sort((p,q) => p-q); ks.forEach(q => est.push({ x:mez(x0,x1,q/L), z:mez(z0,z1,q/L), nx, nz, s:per+q, n, q, vs })); per += L; };
  const esq = (cx,cz,a0) => { for (let k = 1; k < 2; k++) { const f = a0+k/2*Math.PI/2; est.push({ x:cx+Math.cos(f)*r, z:cz+Math.sin(f)*r, nx:Math.cos(f), nz:Math.sin(f), s:per+k/2*r*1.57, n:-1, vs:[] }); } per += r*1.57; };
  const P0 = o.puertaX, frente = [[P0[0],P0[1],-.1,o.puertaAlto], ...o.ventanas];
  // se recorre en sentido del ángulo creciente (de +x a +z)
  lado(0, a, -b+r, a, b-r, 1, 0, []); esq(a-r, b-r, 0); lado(1, a-r, b, -a+r, b, 0, 1, frente); esq(-a+r, b-r, Math.PI/2); lado(2, -a, b-r, -a, -b+r, -1, 0, []); esq(-a+r, -b+r, Math.PI); lado(3, -a+r, -b, a-r, -b, 0, -1, o.atras); esq(a-r, -b+r, Math.PI*1.5); est.push({ ...est[0], s:per });
  const ys = new Set(); for (let y = -H0; y < h-.05; y += nv ? o.paso : y < .3 ? .16 : o.paso) ys.add(+y.toFixed(3)); ys.add(h); for (const v of [...frente, ...o.atras]) for (const e of [v[2],v[3]]) if (e > -.05) { for (const y of ys) if (y !== h && Math.abs(y-e) < .05) ys.delete(y); ys.add(e); } const Y = [...ys].sort((p,q) => p-q), NG = o.techo ? [4,2,1][nv] : [7,3,2][nv];
  const af = new Malla(), ad = new Malla(), F = [], D = [], alt = [], dentro = [], filas = Y.length+NG, TW = 1.78, TH = 2.3;
  est.forEach((e, i) => { const gab = o.techo !== 2 && Math.abs(e.z) < b ? Math.max(0, techoY(Math.sign(e.x)*a, e.z)-sube-.02-h) : 0, hast = Math.abs(e.nx) > .5 ? gab : 0; const top = pared(e.x, e.z), ix = Math.min(a-th,Math.max(-a+th,e.x-e.nx*th)), iz = Math.min(b-th,Math.max(-b+th,e.z-e.nz*th));
    for (let j = 0; j < filas; j++) { let y = j < Y.length ? Y[j] : h+hast*(j-Y.length+1)/NG; if (o.derrumbe || !o.techo) y = Math.min(y, top+(top < h || !o.techo ? 0 : 9)); const libre = e.vs.some(v => Math.abs(e.q-v[0]) < .3 || Math.abs(e.q-v[1]) < .3) ? .35 : 1;
      const n = (.045*rui(e.x*.8,y*.9,e.z*.8+S)+.022*rui(e.x*3.1,y*3.3,e.z*3.1+S))*(.6+E)*libre-(.05*E+.015)*sua(.4,.02,y)*(1+rui(e.x*4,e.z*4,S)), c = mez(.62,1,sua(-.05,.5+.25*rui(e.x*2,e.z*2,S),y))*(1-.20*E*Math.max(0,rui((e.x+e.z)*3.2,y*.35,S+9))*sua(h-1.3,h,y))*(1+.10*rui(e.x*.7+S,y*.8,e.z*.7));
      F.push(af.v(V(e.x+e.nx*n,y,e.z+e.nz*n), e.s/TW, y/TH+S*.13, c)); D.push(ad.v(V(ix,y,iz), e.s/TW+.4, y/TH+.3, c*.8)); alt.push(y); } });
  const mu = new Malla(), f4 = (A,B,C,Dd,c=.85) => { const m = [A,B,C,Dd].map(p => mu.v(p, (p.x+p.z)/TW, (p.y+(p.x-p.z)*.5)/TH, c)); mu.q(...m); }, pt = (M, k) => V(M.p[k*3],M.p[k*3+1],M.p[k*3+2]);
  const vano = (i, j) => { if (j < 0 || j >= Y.length-1) return false; const e = est[i], g = est[i+1]; if (!g || e.n < 0 || e.n !== g.n) return false; const q = (e.q+g.q)/2, y = (Y[j]+Y[j+1])/2; return e.vs.some(v => q > v[0] && q < v[1] && y > v[2] && y < v[3]); };
  for (let i = 0; i < est.length-1; i++) for (let j = 0; j < filas-1; j++) { const A = i*filas+j, B = A+1, C = A+filas+1, Q = A+filas; if (vano(i,j)) { // jambas, umbral y dintel
      const W = (p,q) => f4(pt(af,F[p]),pt(af,F[q]),pt(ad,D[q]),pt(ad,D[p]),.72); if (!vano(i-1,j)) W(A,B); if (!vano(i+1,j)) W(C,Q); if (!vano(i,j+1)) W(B,C); if (!vano(i,j-1) && Y[j] > .1) W(Q,A); continue; }
    if (alt[B]-alt[A] < .002 && alt[C]-alt[Q] < .002) continue; af.q(F[A],F[B],F[C],F[Q]); ad.q(D[A],D[Q],D[C],D[B]); }
  for (let i = 0; i < est.length-1; i++) { const A = i*filas+filas-1, B = A+filas; const e = est[i], g = est[i+1], m = [[af,F[A],e.s,0],[ad,D[A],e.s,th],[ad,D[B],g.s,th],[af,F[B],g.s,0]].map(([M,k,u,w]) => { const q = pt(M,k); return mu.v(q, u/TW+.2, (q.y*.7+w)/TH, .95); }); mu.q(...m); } // el lomo de la pared: la foto sigue su largo, así no se estira donde se cayó
  const mAd = new THREE.MeshStandardMaterial({ map:t.adC, normalMap:t.adN, roughness:1, vertexColors:true, color:o.barro, side:THREE.DoubleSide }); mAd.color.multiplyScalar(1.25).multiply(new THREE.Color(.90,1.04,1.34)); mAd.normalScale.set(.42,.42); mAd.name = 'adobe'; // los nombres los usa el juego (armar_ranchos.js)
  let mAf = mAd; if (o.cal) { mAf = mAd.clone(); mAf.name = 'cal'; const cal = o.cal; mAf.onBeforeCompile = s => { s.uniforms.tCal = { value:t.cal }; s.uniforms.uCal = { value:cal }; s.uniforms.uViejo = { value:E }; s.uniforms.uTope = { value:h }; s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO; uniform sampler2D tCal; uniform float uCal,uViejo,uTope;').replace('#include <map_fragment>',`#include <map_fragment>
        { vec2 q=vMapUv*vec2(.62,.8); vec3 c=texture2D(tCal,q).rgb; float l=dot(c,vec3(.333)), g=texture2D(tCal,q*.23+.37).g; float chorro=texture2D(tCal,vec2(q.x*1.3,q.y*.05+.2)).g, mancha=texture2D(tCal,q*.11+.6).g, viejo=uViejo; l-=viejo*(smoothstep(.62,.40,mancha)*.30+.16*smoothstep(.55,.35,chorro)*smoothstep(uTope-1.5,uTope,vO.y)); float k=smoothstep(.20,.42,l)*smoothstep(.02,.55+.5*(1.-g),vO.y)*smoothstep(0.,.25,l+uCal-.75+g*.35);
          vec3 cal=mix(vec3(.55,.49,.40),vec3(.74,.70,.62),smoothstep(.35,.8,l)); cal*=mix(vec3(1.),vec3(.66,.55,.42),viejo*smoothstep(.62,.38,chorro)*(.35+.65*smoothstep(.4,uTope,vO.y))); diffuseColor.rgb=mix(diffuseColor.rgb,cal*(.72+.45*dot(diffuseColor.rgb,vec3(.9))),k*uCal); }`); }; mAf.customProgramCacheKey = () => 'cal'; }
  pon(af, mAf); pon(ad, mAd); pon(mu, mAd);

  // ---- maderas
  const mMad = new THREE.MeshStandardMaterial({ name:'madera', map:t.tabla, color:0xddd2c2, roughness:1 }), palo = (A, B, r0, r1 = r0*.85, tuerce = .03) => { if (nv === 1 && r0 < .03 || nv === 2 && r0 < .05) return; const L = A.distanceTo(B), g = new THREE.CylinderGeometry(r1, r0, L, nv === 2 ? 3 : nv || r0 < .02 ? 4-!nv : 6, nv || r0 < .03 ? 1 : 3, nv > 0 || r0 < .02), p = g.attributes.position, sm = A.x*3+A.z*7+S; for (let i = 0; i < p.count; i++) { const y = p.getY(i)/L+.5, k = Math.sin(y*Math.PI), q = 1+.13*rui(p.getX(i)*30,y*5,sm); p.setX(i, p.getX(i)*q+tuerce*k*rui(sm,1)*2); p.setZ(i, p.getZ(i)*q+tuerce*k*rui(sm,5)*2); } const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i)*.16+h3(sm,2,1), u.getY(i)*L*.7);
      g.computeVertexNormals(); const m = pon(g, mMad); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0,1,0), B.clone().sub(A).normalize()); return m; };
  const caja = (x,y,z,w,al,f,mat=mMad,giro=0) => { const g = new THREE.BoxGeometry(w,al,f), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i)*Math.max(w,f)*.55+x*.31, u.getY(i)*al*.5); const m = pon(g, mat); m.position.set(x,y,z); m.rotation.y = giro; return m; };
  if (o.techo === 1) {
  const tira = a+.28; for (let k = 0; k < 7; k++) { const x0 = mez(-tira,tira,k/6), x1 = mez(-tira,tira,Math.min(1,(k+1)/6)); if (k < 6) palo(V(x0,cumbre(x0)-.02,0), V(x1,cumbre(x1)-.02,0), .075,.07,.01); }
  const nt = Math.round(o.largo/.75); for (let k = 0; k <= nt; k++) { const x = mez(-tira+.1,tira-.1,k/nt); for (const s of [-1,1]) { if (o.derrumbe && caida(x) > .72 && s > 0) continue; const ze = b+o.alero-.1; palo(V(x+.04*rui(k,s),techoY(x,ze)-.16,s*ze), V(x,cumbre(x)+.02,0), .042,.035,.02); } }
  for (const s of [-1,1]) for (let q = 0; q < 9; q++) { const z = s*mez(.2,b+o.alero-.15,q/8); let A = null; for (let k = 0; k <= 4; k++) { const x = mez(-tira,o.derrumbe ? a-.1 : tira,k/4), B = V(x,techoY(x,z)-.10,z); if (A && !(o.derrumbe && s > 0 && caida(x) > .6)) palo(A,B,.015,.014,.0); A = B; } } // cañas
  }
  // palo a pique: las paredes son de palos embarrados y algunos quedaron a la vista
  if (o.palos) { const L = [], n = Math.round(o.largo/.62), m = Math.round(o.ancho/.62); for (let k = 1; k < n; k++) for (const s of [1,-1]) L.push([mez(-a,a,k/n),s*(b+.005),0,s]); for (let k = 1; k < m; k++) for (const s of [1,-1]) L.push([s*(a+.005),mez(-b,b,k/m),s,0]); L.forEach(([x,z,nx,nz],k) => { if (h3(k,S,2) < .28 || nz > 0 && [P0,...o.ventanas].some(v => x > v[0]-.16 && x < v[1]+.16)) return; const y0 = h3(k,S,5) < .5 ? .1-HP : .5*h3(k,S,6), u = .05*rui(k,S); palo(V(x+u,y0,z-nz*.01), V(x-u,h+.02,z), .05+.012*h3(k,1,S),.042,.02); });
    for (const y of [.75,1.45]) for (const s of [1,-1]) palo(V(s*(a+.03),y+.03*rui(y,s),-b), V(s*(a+.03),y,b), .031,.027,.02); palo(V(-a,.95,-b-.03),V(a,1.0,-b-.03),.031,.027,.02); }
  // horcones a la vista en las esquinas y al lado de la puerta
  for (const [x,z] of [[-a-.02,b-.1],[a+.02,-b+.1],[-a-.02,-b+.1],...(o.derrumbe ? [] : [[a+.02,b-.1]])]) palo(V(x,-HP,z), V(x,h+.06,z), .078,.066,.03);
  const pm = (P0[0]+P0[1])/2, pw = P0[1]-P0[0]; caja(pm,o.puertaAlto+.05,b-.07,pw+.42,.12,.2); for (const v of o.ventanas) { caja((v[0]+v[1])/2,v[3]+.045,b-.08,v[1]-v[0]+.3,.09,.2); }

  // ---- techo de paja
  const [mPa, dPa] = materialPaja(t, o.paja); const paja = new Malla(), PW = 3.7, PH = 1.15;
  const roto = (x, q, s) => { if (!o.hueco && !o.derrumbe) return 0; let d = 0; if (o.hueco) { const cx = -a*.42, l = Math.hypot((x-cx)/(1.0*o.hueco), (q-1.25)/(.72*o.hueco))+.35*rui(x*2.3,q*2.3,S+s); if (s > 0) d = Math.max(d, 1.35*sua(1.25,.55,l)); } if (o.derrumbe) { const l = x-(a-1.55*o.derrumbe)-(s > 0 ? .45 : -.75)+.55*rui(x*1.5,q*1.6,S+s*3); d = Math.max(d, 1.4*sua(-.35,.45,l)); } return d; };
  function faldon(f, LQ, N, s, X0, X1, rot = () => 0, gr = .085) { const xs = [X0,X0+.08]; { const n = Math.ceil((X1-X0-.16)/o.pasoTecho); for (let i = 1; i < n; i++) xs.push(mez(X0+.08,X1-.08,i/n)); xs.push(X1-.08,X1); } const nx = xs.length-1, al = LQ/N; // f(x,q): punto a q metros de la cumbrera
    for (let n = N-1; n >= 0; n--) { const q0 = Math.max(0,n*al-.16), q1 = (n+1)*al, fil = []; const pasos = nv === 2 ? [[0,.05,0],[1,gr,0],[1.16,-.01,.9]] : nv ? [[0,.04,0],[.95,gr,.02],[1.22,-.01,.95]] : [[0,.03,0],[.6,.075,0],[.95,gr,.02],[1.08,gr*.5,.48],[1.24,-.01,1.0]], uo = h3(n,s,S);
      for (const [k,e,d] of pasos) { const fi = []; for (let i = 0; i <= nx; i++) { const x = xs[i], ond = .10*(.45+E)*rui(x*1.3,n*3.1,S+s)+.06*(.4+E)*rui(x*5,n*5.3,S), q = q0+(q1-q0)*k+ond*sua(.3,1,k), p = f(x,Math.max(0,q)), px = f(x+.05,Math.max(0,q)), pq = f(x,Math.max(0,q)+.05), nn = px.sub(p).cross(pq.sub(p)).normalize(); if (nn.y < 0) nn.negate();
            const gg = e*(1+.35*rui(x*2.6,q*2.1,S+n)*(.4+E))+.02*E*rui(x*8,q*3,S); p.addScaledVector(nn,gg); const bd = Math.min(x-X0,X1-x); p.y -= .05*sua(.16,0,bd);
            const edad = 1-.28*E*Math.max(0,rui(x*.9,q*.9,S+2))+.16*rui(x*3.3,n*2.7,S+6)+.16*rui(x*.55,q*.7,S+12), som = k < .3 ? .7+.3*k/.3 : k > 1 ? .84 : 1; fi.push(paja.v(p, x/PW+uo+(s < 0 ? .37 : 0), -q/PH+uo, edad*som, Math.max(d, rot(x,q,s), .9*sua(.07,-.02,bd+.05*rui(q*9,n,S))))); } fil.push(fi); }
      for (let j = 0; j < fil.length-1; j++) for (let i = 0; i < nx; i++) { const c = [fil[j][i],fil[j][i+1],fil[j+1][i+1],fil[j+1][i]]; if (c.every(z => paja.d[z] >= 1)) continue; s > 0 ? paja.q(c[0],c[3],c[2],c[1]) : paja.q(c[0],c[1],c[2],c[3]); } } }
  if (o.techo === 1) {
  const zq = Math.hypot(1,pend), LQ = (b+o.alero)*zq, X = a+.38; for (const s of [-1,1]) faldon((x,q) => { const z = q/zq; return V(x,techoY(x,z),s*z); }, LQ, nv === 2 ? 2 : o.hiladas, s, -X, X, roto);
  // caballete: paja doblada sobre la cumbrera, atada con palos
  for (const s of [1,-1]) faldon((x,q) => { const z = Math.max(.0,q/zq-.015); return V(x,techoY(x,z)+.085-.05*z,s*z); }, .46, 1, s, -X-.02, X+.02, (x,q) => roto(x,.2,-1)*.9+(E > .8 ? .5*sua(.1,.7,rui(x*1.1,S)) : 0), .07);
  const np = Math.round(o.largo/.8); for (let k = 0; k <= np; k++) { const x = mez(-a,a,k/np)+.1*rui(k,S); if (roto(x,.2,-1) > .3 || (E > .7 && h3(k,S,3) < .45)) continue; for (const s of [-1,1]) { const z = .5; palo(V(x+.09*s,techoY(x,z)+.10,s*z), V(x-.02*s,cumbre(x)+.33,-s*.1), .024,.02,.02); } }
  }
  // ---- galería
  if (o.galeria) { const g = o.galeria, zi = b+.12, y0 = h+.06, y1 = h-.24, zf = b+g+.3, gq = Math.hypot(zf-zi,y0-y1); faldon((x,q) => { const k = q/gq; return V(x,mez(y0,y1,k)+.03*rui(x*.8,q,S)-.05*Math.sin((x+a)/o.largo*9)**2, mez(zi,zf,k)); }, gq, nv === 2 ? 1 : 4, 1, -a-.25, a+.25, () => 0, .10);
    const n = 4; for (let k = 0; k <= n; k++) { const x = mez(-a+.05,a-.05,k/n); if (k === 2 && Math.abs(x-pm) < pw) continue; palo(V(x,-HP,b+g), V(x+.03*rui(k,S),y1-.03,b+g), .078,.062,.05); } palo(V(-a-.15,y1-.04,b+g), V(a+.15,y1-.04,b+g), .058,.05,.02); for (let k = 0; k <= 9; k++) { const x = mez(-a-.1,a+.1,k/9); palo(V(x,y0-.03,zi-.1), V(x,y1+.0,zf-.1), .035,.03,.015); }
    caja(1.95,.44,b+.28,1.5,.055,.3); for (const x of [1.35,2.55]) caja(x,.22,b+.28,.07,.42,.24); }
  // ---- puerta
  if (o.puerta === 'tabla') { const g = new THREE.BoxGeometry(pw-.06,o.puertaAlto-.06,.05), m = pon(g, new THREE.MeshStandardMaterial({ name:'tabla', map:t.tabla, color:0xe2d2ba, roughness:1 })); g.translate((pw-.06)/2,0,0); m.position.set(P0[0]+.03,o.puertaAlto/2,b-.2); m.rotation.y = -.0+(o.abre ? o.abre : 0); for (const y of [.35,1.35]) { const q = new THREE.Mesh(new THREE.BoxGeometry(pw-.1,.1,.035), mMad); q.position.set((pw-.06)/2,y-o.puertaAlto/2,.04); q.castShadow = true; m.add(q); } }
  if (o.puerta === 'cuero') { const q = new Malla(), nx = [8,4,2][nv], ny = [9,4,2][nv], w = pw+.16, al = o.puertaAlto+.04; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i/nx, v = j/ny, corre = .42*v*v*(1-.25*u), x = P0[0]-.08+w*u*(1-corre)+.02*rui(u*5,v*6,S), y = al*(1-v*.97)+.05*v*rui(u*3.4,2,S)*1.6+(j === 0 ? -.03*Math.abs(Math.sin(u*9)) : 0), z = b+.05+.055*Math.sin(u*9+v*1.5)*(.25+v)+.04*v; q.v(V(x,y,z), u*.9, v*1.1, .8+.2*Math.cos(u*9+v*1.5)); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const A = j*(nx+1)+i; q.q(A,A+nx+1,A+nx+2,A+1); } pon(q, new THREE.MeshStandardMaterial({ name:'cuero', map:t.cuero, vertexColors:true, roughness:.85, side:THREE.DoubleSide })); palo(V(P0[0]-.2,al+.0,b+.04), V(P0[1]+.2,al+.03,b+.04), .025); }
  if (o.postigo) for (const v of o.ventanas) { const m = caja(v[0]-.0,(v[2]+v[3])/2,b+.02,v[1]-v[0],v[3]-v[2],.035); m.geometry.translate(-(v[1]-v[0])/2,0,0); m.rotation.y = .28; }
  if (o.cueroVentana) for (const v of o.ventanas) { const q = new THREE.PlaneGeometry(v[1]-v[0]+.16,v[3]-v[2]+.1,nv ? 1 : 6,nv ? 1 : 6), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i,p.getX(i)+.03*rui(i,1),p.getY(i)+.04*rui(i,7),.03*rui(i,3)); q.computeVertexNormals(); pon(q, new THREE.MeshStandardMaterial({ name:'cuero', map:t.cuero, roughness:.85, side:THREE.DoubleSide })).position.set((v[0]+v[1])/2,(v[2]+v[3])/2+.02,b+.06); }
  if (o.puntal) for (const x of [-a*.55,a*.45].slice(0,o.puntal)) palo(V(x,-.15,b+1.25), V(x+.12,h-.18,b+.03), .062,.05,.04);
  // ---- adobes y paja caídos
  if (o.derrumbe) { const cu = []; for (let k = 0; k < [60,26,0][nv]*o.derrumbe; k++) { const f = h3(k,S,1)*Math.PI*.9-.35, d = .25+2.3*Math.pow(h3(k,S,2),1.25), x = a-.15+Math.cos(f)*d*.9, z = b-.15+Math.sin(f)*d*.9, e = .55+.6*h3(k,S,4), g = new THREE.BoxGeometry(.38*e*mez(.45,1,h3(k,4,S)),.11*mez(.8,1.3,e),.19,1,1,1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = [p.getX(i),p.getY(i),p.getZ(i)], n = .03*rui(q[0]*9+k,q[1]*9,q[2]*9), r2 = 1-.16*Math.pow(Math.abs(q[0])/.19,2)*Math.abs(q[2])/.095; p.setXYZ(i,q[0]*r2+n,q[1]*(1+n*6),q[2]*r2+n); }
      const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i,u.getX(i)*.2+h3(k,1,2),u.getY(i)*.07+h3(k,3,2)); g.computeVertexNormals(); const mm = new THREE.Matrix4().compose(V(x,Math.max(.03,.42*(1-d/1.6))*h3(k,5,S)+.04,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(.5*rui(k,1),h3(k,6,S)*6.3,.5*rui(k,2))), V(1,1,1)); g.applyMatrix4(mm); cu.push(g); }
    const m = new Malla(); for (const g of cu) { const n0 = m.d.length, p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) m.v(V(p.getX(i),p.getY(i),p.getZ(i)),u.getX(i),u.getY(i),.85); for (const i of g.index.array) m.i.push(n0+i); } pon(m, mAd);
    const mo = new Malla(), R = 2.1, n = [18,10,7][nv], J = [6,4,3][nv]; for (let j = 0; j <= J; j++) for (let i = 0; i <= n; i++) { const d = j/J, f = i/n*Math.PI*2, x = a-.1+Math.cos(f)*d*R*(1+.25*rui(f*1.3,S)), z = b-.2+Math.sin(f)*d*R*(1+.25*rui(f*1.3,S)); mo.v(V(x,.48*Math.pow(1-d,1.6)*(1+.5*rui(x*2,z*2,S))-.06*d-.02,z), x/TW, z/TH, .78); } for (let j = 0; j < J; j++) for (let i = 0; i < n; i++) { const A = j*(n+1)+i; mo.q(A,A+1,A+n+2,A+n+1); } pon(mo, mAd); // montón de barro
    if (o.techo) faldon((x,q) => V(x+.25*q,.62-.42*q+.06*rui(x*2,q*3,S)-.10*(x-a+.4), b+.15+q*.9), 1.35, 3, 1, a-1.5, a+.5, (x,q) => .55*sua(-.1,.5,rui(x*2.1,q*2.1,S+8)), .09); // un paño de techo en el piso
    palo(V(a-1.9,.1,b+1.7), V(a+.35,1.25,b-.3), .05); palo(V(a+1.25,.02,b+.9), V(a-.35,.85,b-.7), .045); palo(V(a+.9,.05,b-1.6), V(a-.1,1.5,b-1.1), .05); }
  if (paja.i.length) pon(paja, mPa, dPa);
  const base = o.base||0; for (const m of new Set([mAd, mAf])) asentar(m, t.tierra, base, .5, 1); asentar(mMad, t.tierra, base, .32, .9);
  // se junta lo que comparte material: muchas maderas, un solo dibujo
  const por = new Map(); G.updateMatrixWorld(true); G.traverse(q => { if (!q.isMesh) return; const k = q.material; (por.get(k) || por.set(k,[]).get(k)).push(q); }); const J = new THREE.Group(); J.userData.caras = 0;
  for (const [mat, L] of por) { const m = new Malla(), N = []; for (const q of L) { const g = q.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, d = g.attributes.d, n0 = m.d.length, w = V(), nm = new THREE.Matrix3().getNormalMatrix(q.matrixWorld); for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p,i).applyMatrix4(q.matrixWorld); m.v(w,u.getX(i),u.getY(i),c ? [c.getX(i),c.getY(i),c.getZ(i)] : 1,d ? d.getX(i) : 0); w.fromBufferAttribute(n,i).applyMatrix3(nm).normalize(); N.push(w.x,w.y,w.z); } for (const i of g.index.array) m.i.push(n0+i); }
    const g = m.geo(); g.setAttribute('normal', new THREE.Float32BufferAttribute(N,3)); if (mat !== mPa) g.deleteAttribute('d'); const q = new THREE.Mesh(g, mat); q.castShadow = q.receiveShadow = true; q.customDepthMaterial = L[0].customDepthMaterial; J.add(q); J.userData.caras += m.i.length/3; }
  return J; }
