// El destino marcado en el mapa, visto desde el juego: una columna de chispas que sube desde el lugar y asoma por encima de los techos.
// Son puntos y no una malla: asi la oclusion en vivo no la toma como una pared.
import * as THREE from '../lib/three.js';
export function ponerMarca(esc, piso) {
  const N = 220, ALTO = 85, g = new THREE.BufferGeometry(), f = new Float32Array(N); for (let i = 0; i < N; i++) f[i] = (i * .6180339) % 1; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('f', new THREE.BufferAttribute(f, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, k: { value: 500 }, b: { value: 1 } },
    vertexShader: `attribute float f;uniform float t,k;varying float a;void main(){float h=fract(f+t*.012),s=f*9173.;vec4 p=modelViewMatrix*vec4(sin(s+t*.5)*.45,h*${ALTO}.,cos(s*1.7+t*.4)*.45,1.);float L=length(p.xyz);a=smoothstep(0.,.02,h)*(1.-h*h)*smoothstep(3.,14.,L)*.95;gl_Position=projectionMatrix*p;gl_PointSize=clamp(k*1.0/max(L,.5),5.,44.);}`,
    fragmentShader: `varying float a;uniform float b;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(mix(vec3(1.,.2,.03),vec3(1.5,.6,.16),exp(-d*6.))*b,a*(1.-d*d));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 3; esc.add(o); let de = null;
  return (d, t, k, noche) => { if (d !== de) { de = d; o.visible = !!d; if (d) o.position.set(d.x, piso(d.x, d.z), d.z); } if (d) { m.uniforms.t.value = t; m.uniforms.k.value = k; m.uniforms.b.value = noche ? .3 : 1; /* de noche el ojo esta mas abierto */ } };
}
