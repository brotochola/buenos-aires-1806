// El Rio de la Plata: agua playa y barrosa, con olas que se frenan y rompen en la orilla, y los barcos que se mecen con ellas.
import { SITIO } from '../../src/rutas.js';
import * as THREE from '../../src/lib/three.js';
import { GLTFLoader } from '../../src/lib/three.js';
import { materiaRio, U } from '../../src/dibujo/materia.js';
import { suelo, RIO } from '../../src/terreno.js';
import { azar } from '../vida/vecinos.js';

export const NIVEL = RIO, BALDOSA = [36, 7.3]; // metros que cubre cada baldosa de olas
// ---------- olas: suma de ondas que entran justo en una baldosa, asi se repite sin costura ----------
// Cada onda viaja a la velocidad que le toca en dos metros de agua. La placa las suma una vez por cuadro en dos texturas chicas; de ahi leen el agua y los barcos
const G = 9.81, HONDO = 2, NO = 36, TAU = Math.PI * 2;
let sem = 1806; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
function ondas(L, l0, l1, empinada, abre) { // largo de la baldosa, largo de onda minimo y maximo
  const O = [], vistos = new Set(); for (let q = 0; q < 6000 && O.length < NO; q++) { const l = l0 * (l1 / l0) ** rnd(), a = -Math.PI / 2 + .35 + (rnd() + rnd() + rnd() - 1.5) * abre, m = Math.round(Math.cos(a) * L / l), n = Math.round(Math.sin(a) * L / l), id = m + ',' + n; if (!m && !n || vistos.has(id)) continue; vistos.add(id);
    const k = TAU * Math.hypot(m, n) / L, w = Math.sqrt(G * k * Math.tanh(k * HONDO) + .000074 * k ** 3), lr = TAU / k; O.push({ m, n, k, w, f: rnd() * TAU, a: empinada / k * (lr / l1) ** .15 * (.5 + rnd()) }); } return O; }
const A = ondas(BALDOSA[0], 2.6, 19, .020, 1.0), B = ondas(BALDOSA[1], .30, 2.6, .034, 1.9);
const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fs = `varying vec2 u;uniform vec4 o[${NO}];uniform float L;void main(){float h=0.;vec2 s=vec2(0.);for(int i=0;i<${NO};i++){vec4 q=o[i];float f=6.2831853*dot(q.xy,u)-q.w,e=exp(sin(f)-1.);h+=q.z*(e-.45);s+=q.xy*(q.z*e*cos(f)*6.2831853/L);}gl_FragColor=vec4(h,s,dot(s,s));}`;
let paso = null;
function armaPaso() {
  const rt = () => { const t = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); t.texture.anisotropy = 8; return t; };
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), esc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; esc.add(q);
  const uno = (O, L) => ({ O, rt: rt(), m: new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { L: { value: L }, o: { value: O.map(o => new THREE.Vector4(o.m, o.n, o.a, 0)) } }, vertexShader: vs, fragmentShader: fs }) });
  paso = { cam, esc, q, L: [uno(A, BALDOSA[0]), uno(B, BALDOSA[1])] }; U.tOlaA.value = paso.L[0].rt.texture; U.tOlaB.value = paso.L[1].rt.texture;
}
// altura del agua en un punto, con la misma cuenta que la placa
export const alturaOla = (x, z, t) => { let h = 0; for (const o of A) h += o.a * (Math.exp(Math.sin(TAU * (o.m * x + o.n * z) / BALDOSA[0] - o.w * t) - 1) - .45); return h; };

// ---------- la malla: apretada cerca de la orilla, cada vez mas abierta hacia el horizonte ----------
export let agua = null;
export function hacerRio(esc, conFina) {
  const crece = (v, d, k, tope) => { while (Math.abs(v[v.length - 1]) < tope) { d *= k; v.push(v[v.length - 1] + d); } return v; };
  const der = crece(Array.from({ length: 125 }, (_, i) => i * 2.4), 2.4, 1.22, 5200), X = [...der.slice(1).map(x => -x).reverse(), ...der], Z = crece(Array.from({ length: 105 }, (_, i) => 252 + i * 1.3), 1.3, 1.10, 5200), nx = X.length, nz = Z.length, P = new Float32Array(nx * nz * 3), H = new Float32Array(nx * nz), I = []; let k = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { H[k / 3] = NIVEL - suelo(X[i], Z[j]) + Math.max(0, Z[j] - 318) * .03; P[k++] = X[i]; P[k++] = NIVEL; P[k++] = Z[j]; }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; if (Math.max(H[a], H[a + 1], H[a + nx], H[a + nx + 1]) < -.32) continue; I.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('hondo', new THREE.BufferAttribute(H, 1)); g.setIndex(I);
  agua = new THREE.Mesh(g, conFina(new THREE.MeshStandardMaterial({ color: 0x6e5539, roughness: .3 }), materiaRio)); agua.receiveShadow = true; agua.renderOrder = 1; agua.computeBoundingSphere?.(); esc.add(agua); armaPaso();
}
// ---------- los barcos ----------
// nombre, x, z, rumbo (hacia donde apunta la proa), escala; varado: apoyado en la playa y escorado
const FLOTA = [
  ['justina', 128, 505, -.62, 1], ['goleta', -175, 432, 1.0, 1], ['goleta', 330, 640, .55, 1.05], ['balandra', -62, 356, .75, 1], ['balandra', 36, 392, .35, .94], ['balandra', 205, 372, 1.15, 1.05], ['balandra', -300, 520, .7, 1], ['balandra', -120, 610, .5, 1],
  ['balandra', -7, 383, .55, .96], ['goleta', -508, 447, -.85, .95], ['balandra', -560, 452, -.5, 1], // a estos tres van los botes del puerto (puerto.js)
  ['lanchon', 78, 338, -2.5, 1], ['lanchon', -128, 326, 2.0, 1], ['bote', 101, 487, -.7, 1], ['bote', -14, 322, -1.9, 1], ['chalana', -88, 312, 2.7, 1],
  ['chalana', -36, 279, 1.25, 1, .16], ['chalana', -46.5, 275, 2.1, .95, -.2], ['lanchon', 57, 277.5, 1.75, 1, .11], ['balandra', -148, 281, 2.65, 1, -.24], ['bote', 22, 282.5, 1.45, 1, .13],
];
const CASTA = { jarcia: 'cabo', cabo: 'cabo', vela: 'tela', blanco: 'tela', vidrio: 'vidrio', rojo: 'tela' }, flotan = [], VARADOS = []; let pabellon = null;
export async function ponerBarcos(esc, materia, fijos) {
  const { scene } = await new GLTFLoader().loadAsync(SITIO + 'mundo/playa/barcos.glb'), M = {}, P = {}; scene.traverse(o => { if (!o.isMesh) return; const [b, m] = (o.name.includes('__') ? o.name : o.parent.name).split('__'); (P[b] ??= []).push([o.geometry, M[m] ??= materia(CASTA[m] || 'madera', o.material.color, '#b8452a', { flota: 1, suelto: 1 }), m]); });
  for (const [n, x, z, g, e, varado] of FLOTA) { const o = new THREE.Group(); for (const [geo, mat, m] of P[n]) { const q = new THREE.Mesh(geo, mat); q.receiveShadow = true; q.castShadow = !!varado && m !== 'jarcia'; o.add(q); } o.rotation.order = 'YXZ'; o.scale.setScalar(e); const largo = { justina: 30, goleta: 16, balandra: 12, lanchon: 7.6, bote: 6, chalana: 4.8 }[n] * e;
    if (varado) { const cala = { balandra: 1.0, lanchon: .36, bote: .26, chalana: .22 }[n], a = Math.sin(g) * largo * .4, c = Math.cos(g) * largo * .4, y0 = suelo(x + c, z - a), y1 = suelo(x - c, z + a); o.position.set(x, (y0 + y1) / 2 + cala * e, z); o.rotation.set(varado, g, Math.atan2(y0 - y1, largo * .8)); fijos.push([x, o.position.y - cala * e, z, g, largo / 2, n === 'balandra' ? 1.1 : .5, n === 'balandra' ? 1.9 : .85, 0, .4, 0]); }
    else { flotan.push({ o, x, z, g, largo, f: azar() * 6, n }); if (z < 345) fijos.push([x, NIVEL - .3, z, g, largo / 2, .8, .85, 0, .4, 0]); } // a los de la orilla se llega caminando
    if (varado) VARADOS.push({ x, z, g, largo }); esc.add(o); o.updateMatrixWorld(true); }
  // el pabellon de los mercantes ingleses: rojo, con la Union de 1801 en el canton
  const c = new OffscreenCanvas(512, 256), q = c.getContext('2d'); q.fillStyle = '#a3141c'; q.fillRect(0, 0, 512, 256); q.save(); q.beginPath(); q.rect(0, 0, 256, 128); q.clip(); q.fillStyle = '#16244f'; q.fillRect(0, 0, 256, 128); const raya = (x0, y0, x1, y1, w, k) => { q.strokeStyle = k; q.lineWidth = w; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x1, y1); q.stroke(); }, bl = '#e4dccb', ro = '#a3141c';
  raya(0, 0, 256, 128, 26, bl); raya(256, 0, 0, 128, 26, bl); raya(0, 5, 118, 64, 8, ro); raya(256, 123, 138, 64, 8, ro); raya(251, 0, 133, 59, 8, ro); raya(5, 128, 123, 69, 8, ro); raya(128, 0, 128, 128, 42, bl); raya(0, 64, 256, 64, 42, bl); raya(128, 0, 128, 128, 25, ro); raya(0, 64, 256, 64, 25, ro); q.restore();
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const gb = new THREE.PlaneGeometry(4.6, 2.3, 26, 8); gb.translate(2.3, -1.2, 0); pabellon = new THREE.Mesh(gb, new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: .9 })); pabellon.userData.b = gb.attributes.position.array.slice(); const j = flotan.find(f => f.n === 'justina').o; pabellon.position.set(-17.5, 15.4, 0); j.add(pabellon); return P; // de estas mallas salen los botes del puerto (puerto.js)
}
// ---------- el que entra al agua ----------
// Cada medio paso nace un anillo, que se abre y se apaga en tres segundos. Andando, uno detras de otro hacen la estela. Los dibuja materiaRio()
const ANDA = { x: 0, z: 0, t: 0, i: 0 };
export function enElAgua(x, z, hondo, t) {
  const d = Math.hypot(x - ANDA.x, z - ANDA.z), L = U.uAni.value, c = U.uAniC.value; if (hondo < .03) { if (t - ANDA.t > 4) c.w = 0; return; } c.set(x, z, 7, 1); if (d < .34 && t - ANDA.t < 2.2) return; // quieto, igual se mueve un poco: respira
  L[ANDA.i = (ANDA.i + 1) % L.length].set(x, z, t, d < .34 ? .16 : Math.min(1, .35 + .6 * hondo) * Math.min(1, .5 + d / Math.max(.02, t - ANDA.t) * .2)); ANDA.x = x; ANDA.z = z; ANDA.t = t;
}
// la espuma de los cascos (espuma.js). Los varados, solo si les llega el agua
export function espumaBarcos(pone) { let i; for (i = 0; i < flotan.length; i++) { const f = flotan[i]; pone(f.x, f.z, f.g + Math.PI / 2, f.largo * .52, f.largo * .14, .62); } for (i = 0; i < VARADOS.length; i++) { const f = VARADOS[i]; if (suelo(f.x, f.z) < NIVEL + .10) pone(f.x, f.z, f.g + Math.PI / 2, f.largo * .52, f.largo * .15, .5); } }
export function mueveRio(R, t, dt, cam) {
  if (!paso || !agua) return; agua.visible = cam.position.z > -6200; if (cam.position.z < -1500 && paso.hubo) return; paso.hubo = 1; // desde el campo no se distinguen las olas
  const antes = R.getRenderTarget(), au = R.shadowMap.autoUpdate; for (const { O, m, rt } of paso.L) { m.uniforms.o.value.forEach((v, i) => { v.w = (O[i].w * t + O[i].f) % TAU; }); paso.q.material = m; R.setRenderTarget(rt); R.render(paso.esc, paso.cam); } R.setRenderTarget(antes); R.shadowMap.autoUpdate = au;
  for (const f of flotan) { // cada barco sube y baja con el agua que tiene debajo, y rola a su propio ritmo: los grandes, lento
    const s = Math.sin(f.g), c = Math.cos(f.g), l = f.largo * .38, w = l * .3, h = (a, b) => alturaOla(f.x + c * a + s * b, f.z - s * a + c * b, t), a = h(l, 0), b = h(-l, 0), d = h(0, w), e = h(0, -w), T = 2.1 + f.largo * .16, k = 1.3 / Math.sqrt(f.largo);
    f.o.position.set(f.x, NIVEL + (a + b + d + e) / 4 * Math.min(1, k * 1.6), f.z); f.o.rotation.set(Math.atan2(e - d, 2 * w) * k * .8 + Math.sin(t * TAU / T + f.f) * .05 * k, f.g + Math.sin(t * .07 + f.f) * .05, Math.atan2(a - b, 2 * l) * k * 1.2); }
  if (pabellon) { const p = pabellon.geometry.attributes.position, b = pabellon.userData.b; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.array[i * 3 + 2] = Math.sin(x * 1.5 - t * 5.2) * .13 * x + Math.sin(x * 3.1 - t * 8 + b[i * 3 + 1]) * .03 * x; p.array[i * 3 + 1] = b[i * 3 + 1] - x * x * .05; } p.needsUpdate = true; }
}
