// Cielo de tarde de invierno, calculado: degradé, nubes y sol bajo. También ilumina la escena.
import * as THREE from 'three';
export const SOL = new THREE.Vector3(-.80,.56,.16).normalize();
export function cielo(){
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite:false, fog:false, uniforms:{ sol:{value:SOL}, disco:{value:1} },
  vertexShader:`varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
  fragmentShader:`varying vec3 d; uniform vec3 sol; uniform float disco;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*v(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
    void main(){ vec3 n=normalize(d); float y=max(n.y,0.), s=max(dot(n,sol),0.);
      vec3 c=mix(vec3(.68,.66,.60),vec3(.10,.24,.55),pow(y,.48)); c=mix(c,vec3(.86,.70,.50),pow(s,5.)*.55*(1.-y)); c+=vec3(1.,.72,.42)*pow(s,60.)*.35;
      vec2 p=n.xz/(y+.13)*1.05; float q=fb(p*1.1+vec2(4.,1.)), r=fb(p*1.1+vec2(4.,1.)+sol.xz*.16);
      float dens=smoothstep(.43,.66,q+.05*v(p*.5)); float luz=clamp(.62+(q-r)*3.2,0.,1.2);
      vec3 nube=mix(vec3(.43,.45,.50),vec3(1.05,.97,.87),luz)+vec3(.5,.34,.16)*pow(s,8.)*.5;
      c=mix(c,nube,dens*smoothstep(.015,.22,n.y)*.9); c+=disco*vec3(18.,13.,8.)*smoothstep(.99965,.99985,s)*(1.-dens*.9);
      if(n.y<0.) c=mix(vec3(.60,.585,.54),vec3(.22,.18,.13),smoothstep(0.,-.12,n.y));
      gl_FragColor=vec4(c,1.); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1,48,32),mat); m.frustumCulled=false; m.renderOrder=-1; return m;
}
