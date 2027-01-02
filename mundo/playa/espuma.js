// La espuma que se junta alrededor de lo que toca el agua: las patas de los caballos, la gente, las ruedas de las carretillas, los cascos y las palas de los remos. Lo pidio Facundo el 2/1/2027: "un toque blanco".
// Es una imagen de 64 x 64 metros que acompaña a la camara y dice cuanta espuma hay en cada punto. Veinte veces por segundo cada cosa estampa su forma, y lo que ya estaba se apaga de a poco: por eso el que anda deja una estela, sin guardar por donde paso.
// El agua (materiaRio, en materia.js) lee esa imagen una sola vez por punto y la rompe en burbujas. Cuesta lo mismo con diez cosas que con cien.
import * as THREE from '../../src/lib/three.js';
import { RIO } from '../../src/terreno.js';
import { U } from '../../src/dibujo/materia.js';
const LADO = 64, PUNTOS = 512, CADA = .05, MAX = 160, { sin, cos, min, max, abs, floor, sqrt } = Math; // metros, puntos de la imagen, segundos entre una estampa y otra, y cuantas cosas entran

export function ponerEspuma(R) {
  const rt = () => new THREE.WebGLRenderTarget(PUNTOS, PUNTOS, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: false }); let va = rt(), viene = rt();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), esc = new THREE.Scene(), antes = { tAntes: { value: null }, corre: { value: new THREE.Vector2() }, baja: { value: 0 } }, lugar = { uCaja: { value: new THREE.Vector3() } };
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: antes, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'varying vec2 u;uniform sampler2D tAntes;uniform vec2 corre;uniform float baja;void main(){vec2 p=u+corre;float e=p.x<0.||p.y<0.||p.x>1.||p.y>1.?0.:texture2D(tAntes,p).r;gl_FragColor=vec4(max(0.,e-baja*(.45+e)));}' })); q.frustumCulled = false; q.renderOrder = 0; esc.add(q);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2), A = a.array, B = b.array; a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b); g.instanceCount = 0;
  // iA: x, z, rumbo y fuerza. iB: medio largo y medio ancho. Alrededor de la forma la espuma se abre treinta centimetros
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, uniforms: lugar,
    vertexShader: 'attribute vec4 iA;attribute vec2 iB;uniform vec3 uCaja;varying vec2 q;flat varying vec3 f;void main(){vec2 l=iB.yx+.34;q=position.xy*l;f=vec3(iB,iA.w);float s=sin(iA.z),c=cos(iA.z);vec2 w=iA.xy+vec2(c*q.x+s*q.y,-s*q.x+c*q.y);gl_Position=vec4((w-uCaja.xy)*uCaja.z*2.-1.,0.,1.);}',
    fragmentShader: 'varying vec2 q;flat varying vec3 f;void main(){vec2 r=max(f.yx,vec2(.02));float k=length(q/r),d=(k-1.)*min(r.x,r.y)*mix(1.,length(q)/(k*min(r.x,r.y)+1e-4),.7);gl_FragColor=vec4(f.z*(1.-smoothstep(0.,.30,d)));}' })); m.frustumCulled = false; m.renderOrder = 1; esc.add(m);
  let n = 0, falta = 0, x0 = 0, z0 = 0, hubo = false; U.tEsp.value = va.texture; const dir = new THREE.Vector3();
  function pone(x, z, g, largo, ancho, fuerza) { if (n >= MAX || x < x0 - 4 || z < z0 - 4 || x > x0 + LADO + 4 || z > z0 + LADO + 4) return; const i = n * 4, j = n * 2; A[i] = x; A[i + 1] = z; A[i + 2] = g; A[i + 3] = fuerza; B[j] = largo; B[j + 1] = ancho; n++; } // largo: hacia donde apunta
  const enAgua = y => RIO - y; // cuanto agua hay arriba de los pies
  function caballo(b) { const M = b.caja.matrixWorld.elements, h = enAgua(M[13]), e = b.talle * b.s.largo / 2.3; if (h < .05) return; const l = sqrt(M[8] * M[8] + M[10] * M[10]), s = M[8] / l, c = M[10] / l, g = Math.atan2(s, c), v = min(1, abs(b.vel)); if (h > .72 * e) { pone(M[12], M[14], g, 1.02 * e, .27 * e, .72 + .28 * v); pone(M[12] + s * 1.05 * e, M[14] + c * 1.05 * e, g, .20 * e, .20 * e, .75 + .25 * v); } else for (let i = -1; i < 2; i += 2) for (let k = -1; k < 2; k += 2) pone(M[12] + s * .62 * e * i + c * .17 * e * k, M[14] + c * .62 * e * i - s * .17 * e * k, g, .09, .08, (.55 + .45 * v) * min(1, h * 5)); }
  // otros: lo que no es ni gente ni animales. Cada uno pone lo suyo: f(pone)
  function cuadro(dt, camara, V, yo, otros) {
    const c = camara.position, lejos = c.z < 170 || c.y > 60; if (lejos && !hubo) return; falta -= dt; if (falta > 0) return; const paso = min(.25, CADA - falta); falta = CADA;
    camara.getWorldDirection(dir); const l = sqrt(dir.x * dir.x + dir.z * dir.z) || 1, t = LADO / PUNTOS, nx = floor((c.x + dir.x / l * 24 - LADO / 2) / t) * t, nz = floor((c.z + dir.z / l * 24 - LADO / 2) / t) * t; antes.corre.value.set((nx - x0) / LADO, (nz - z0) / LADO); x0 = nx; z0 = nz; n = 0; hubo = !lejos;
    if (!lejos) { const T = V.fauna.TODOS; for (let i = 0; i < T.length; i++) if (T[i].ve && !T[i].fuera && T[i].s.largo > .5) caballo(T[i]); for (let i = 0; i < V.vista.length; i++) { const s = V.vista[i], p = s.caja.position, h = enAgua(p.y); if (h > .04 && h < 1.5) { const r = h > .75 ? .21 : .15; pone(p.x, p.z, s.caja.rotation.y, r, h > .75 ? .25 : .19, min(1, .45 + h)); } } if (yo) pone(yo.x, yo.z, 0, .2, .2, .9); for (let i = 0; i < otros.length; i++) otros[i](pone); }
    g.instanceCount = n; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; b.clearUpdateRanges(); b.addUpdateRange(0, n * 2); b.needsUpdate = true;
    antes.tAntes.value = va.texture; antes.baja.value = paso * .55; lugar.uCaja.value.set(x0, z0, 1 / LADO); const r = R.getRenderTarget(), sombra = R.shadowMap.autoUpdate, pide = R.shadowMap.needsUpdate; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; R.setRenderTarget(viene); R.render(esc, cam); R.setRenderTarget(r); R.shadowMap.autoUpdate = sombra; R.shadowMap.needsUpdate = pide; const o = va; va = viene; viene = o;
    U.tEsp.value = va.texture; U.uEsp.value.set(x0, z0, 1 / LADO, lejos ? 0 : 1);
  }
  return { cuadro, get n() { return n; } };
}
