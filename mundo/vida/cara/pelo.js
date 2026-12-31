// El pelo de un protagonista, hebra por hebra: raya al medio, recogido en un rodete alto y unos rulos en la sien, como se usaba hacia 1806.
// Cada hebra es una cintita que nace en el cuero cabelludo y camina sobre la cabeza hasta el rodete. Se arma una sola vez, al cargar.
import * as THREE from '../../../src/lib/three.js';
const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), suave = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const C = new THREE.Vector3(0, .655, .075); // el medio de la cabeza, en metros, en la postura de reposo
// Hasta donde llega el pelo: a cada angulo desde la frente (0) hasta la nuca (180), la altura donde empieza
const LINEA = [[0, .690], [20, .693], [36, .689], [47, .678], [57, .660], [66, .634], [73, .622], [82, .638], [102, .640], [112, .622], [124, .598], [138, .580], [156, .570], [180, .566]];
export function lineaDelPelo(x, y, z) { const a = Math.abs(Math.atan2(x, z - C.z)) * 180 / PI; let i = 1; while (i < LINEA.length - 1 && LINEA[i][0] < a) i++; const [a0, y0] = LINEA[i - 1], [a1, y1] = LINEA[i]; return y - (y0 + (y1 - y0) * suave(a0, a1, a)); }

// La forma de la cabeza y como se peina: lo comparten las hebras y los mechones. puntos: los de la malla de la cabeza en reposo
export function peinado(puntos) {
  // ---------- la forma de la cabeza, sin orejas ni cara: a que distancia del medio esta la piel, para cada lado ----------
  const U = []; for (let i = 0; i < puntos.length; i += 3) { const x = puntos[i], y = puntos[i + 1], z = puntos[i + 2]; if (y < .565 || z > .115 && y < .672 || Math.abs(x) > .0735 && y > .572 && y < .637 && z > .042 && z < .098) continue; const dx = x - C.x, dy = y - C.y, dz = z - C.z, r = Math.hypot(dx, dy, dz); if (r < .055) continue; U.push(dx / r, dy / r, dz / r, r); }
  const AN = 96, AL = 48, mapa = new Float32Array(AN * (AL + 1)); for (let j = 0; j <= AL; j++) for (let i = 0; i < AN; i++) { const f = i / AN * 2 * PI - PI, t = j / AL * PI - PI / 2, x = Math.sin(f) * Math.cos(t), y = Math.sin(t), z = Math.cos(f) * Math.cos(t); let s = 0, w = 0; for (let k = 0; k < U.length; k += 4) { const c = U[k] * x + U[k + 1] * y + U[k + 2] * z; if (c < .80) continue; const e = Math.exp((c - 1) * 520) + 1e-5 * Math.exp((c - 1) * 30); s += U[k + 3] * e; w += e; } mapa[j * AN + i] = w ? s / w : .09; }
  const radio = (x, y, z) => { const f = (Math.atan2(x, z) + PI) / (2 * PI) * AN, t = clamp((Math.asin(clamp(y, -1, 1)) + PI / 2) / PI * AL, 0, AL - 1e-4), i = Math.floor(f) % AN, j = Math.floor(t), a = f - Math.floor(f), b = t - j, q = (i + 1) % AN; return (mapa[j * AN + i] * (1 - a) + mapa[j * AN + q] * a) * (1 - b) + (mapa[(j + 1) * AN + i] * (1 - a) + mapa[(j + 1) * AN + q] * a) * b; };
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), en = (dir, sale) => sale.copy(dir).multiplyScalar(radio(dir.x, dir.y, dir.z)).add(C);
  const piel = (p, pos, nor) => { d.copy(p).sub(C).normalize(); en(d, pos); e1.set(d.z, 0, -d.x); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); e2.crossVectors(d, e1); const h = .06; en(a.copy(d).addScaledVector(e1, h).normalize(), a); en(b.copy(d).addScaledVector(e2, h).normalize(), b); a.sub(pos); b.sub(pos); nor.crossVectors(a, b).normalize(); if (nor.dot(d) < 0) nor.negate(); };

  // de donde sale el rodete
  const RB = new THREE.Vector3(0, .69, -.72).normalize(), base = new THREE.Vector3(), nb = new THREE.Vector3(); piel(new THREE.Vector3().copy(C).add(RB), base, nb);
  // el camino de un pelo: nace en p, con la cara de la cabeza hacia n, y va hasta el rodete pegado al cuero. Los de adelante primero se abren desde la raya
  const s0 = new THREE.Vector3(), n0 = new THREE.Vector3(), dir = new THREE.Vector3(), lat = new THREE.Vector3(), q = new THREE.Vector3();
  function camino(p, n, { alza, tuerce, orilla = 0, bulto = 1 }) { s0.copy(p); n0.copy(n); q.copy(p); const frente = suave(.075, .135, s0.z) * suave(.66, .70, s0.y), signo = Math.sign(s0.x) || 1, L = [], NN = []; let s = 0;
    for (let i = 0; i < 60; i++) { L.push(q.clone()); NN.push(n0.clone()); dir.copy(base).sub(s0); const falta = dir.length(); if (falta < .017) break; dir.normalize(); lat.set(signo, -.42, -.28); dir.addScaledVector(lat, 2.4 * frente * Math.exp(-s / .040) * (1 - .55 * suave(.02, .07, Math.abs(s0.x)))); dir.addScaledVector(lat.crossVectors(n0, dir), tuerce(s)); dir.addScaledVector(n0, -dir.dot(n0)).normalize(); const paso = .0065; s += paso; q.copy(s0).addScaledVector(dir, paso); piel(q, s0, n0); q.copy(s0).addScaledVector(n0, (typeof alza === 'function' ? alza(s) : alza) + bulto * (.0075 * frente + .0035) * Math.sin(PI * clamp(s / (s + falta), 0, 1)) * (1 - orilla * .4)); }
    return [L, NN]; }
  return { piel, camino, base, nb, B: base.clone().addScaledVector(nb, .021) };
}

export function creaPelo({ piel, camino, base, nb, B }, { color = '#2b1a10', hebras = 7000 } = {}) {
  let semilla = 11; const az = () => (semilla = semilla * 16807 % 2147483647) / 2147483647, P = [], N = [], T = [], K = [], cintas = [];
  // de una lista de puntos con su normal, una cintita. capa: 0 abajo, 1 arriba: las de abajo estan en sombra
  const lado = new THREE.Vector3(), t = new THREE.Vector3(), nn = new THREE.Vector3(); function cinta(pts, nor, ancho, tono, capa) { const n = pts.length, base = P.length / 3; cintas.push([base, n]); for (let i = 0; i < n; i++) { const s = i / (n - 1), w = ancho * (s < .06 ? .5 + s / .12 : 1 - .75 * suave(.72, 1, s)) / 2; t.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); lado.crossVectors(t, nor[i]).normalize(); for (const q of [-1, 1]) { P.push(pts[i].x + lado.x * w * q, pts[i].y + lado.y * w * q, pts[i].z + lado.z * w * q); nn.copy(nor[i]).addScaledVector(lado, q * .55).normalize(); N.push(nn.x, nn.y, nn.z); T.push(t.x, t.y, t.z); K.push(tono, capa); } } }

  // ---------- el pelo peinado ----------
  const p = new THREE.Vector3(), s0 = new THREE.Vector3(), n0 = new THREE.Vector3(); let hechas = 0;
  for (let intento = 0; hechas < hebras && intento < hebras * 12; intento++) {
    const y = -.95 + 1.95 * az(), f = az() * 2 * PI, q = Math.sqrt(1 - y * y); p.set(Math.sin(f) * q, y, Math.cos(f) * q); if (az() < .13) { const u = (.30 + 1.35 * az()); p.set((az() < .5 ? -1 : 1) * (.012 + .07 * az()), Math.sin(u), Math.cos(u)).normalize(); } p.add(C); piel(p, s0, n0); const sobre = lineaDelPelo(s0.x, s0.y, s0.z); if (sobre < -.0015 + az() * .007 || s0.distanceTo(base) < .02) continue;
    const orilla = 1 - suave(.0, .012, sobre); if (Math.abs(s0.x) < .0012 && s0.z > .02) continue; // la raya
    const capa = az(), mecha = Math.floor((Math.atan2(s0.x, s0.z - C.z) + PI) * 14) + 97 * Math.floor(s0.y * 60), onda = Math.sin(mecha * 12.9898) * 43758.5453 % 1, [L, NN] = camino(s0, n0, { alza: .0012 + capa * .0042, orilla, tuerce: s => .16 * Math.sin(s * 55 + mecha) + .10 * onda });
    if (L.length < 5) continue; const M = 13, X = [], Y = []; for (let i = 0; i < M; i++) { const u = i / (M - 1) * (L.length - 1), k = Math.min(L.length - 2, Math.floor(u)), f = u - k; X.push(L[k].clone().lerp(L[k + 1], f)); Y.push(NN[k].clone().lerp(NN[k + 1], f).normalize()); } X[0].addScaledVector(Y[0], -.0016);
    cinta(X, Y, (.00052 + az() * .00042) * (1 - orilla * .65), az(), .25 + .75 * capa); hechas++;
  }
  // ---------- el rodete: una rosca de mechas enrolladas ----------
  const eje = nb.clone(), u1 = new THREE.Vector3(1, 0, 0), u2 = new THREE.Vector3().crossVectors(eje, u1).normalize(), radial = new THREE.Vector3(); for (let i = 0; i < 1900; i++) { const mecha = Math.floor(az() * 9), v0 = (mecha + az() * .85) / 9 * 2 * PI, cap = az(), X = [], Y = [], f0 = az() * 2 * PI, largo = 1.5 + az() * 1.3, rm = .0165 * (.90 + .13 * cap) * (1 + .05 * Math.sin(v0 * 9)); for (let j = 0; j < 17; j++) { const f = f0 + j / 16 * largo, v = v0 + f * 1.15; radial.copy(u1).multiplyScalar(Math.cos(f)).addScaledVector(u2, Math.sin(f)); const n = radial.clone().multiplyScalar(Math.cos(v)).addScaledVector(eje, Math.sin(v)); X.push(B.clone().addScaledVector(radial, .0205).addScaledVector(n, rm)); Y.push(n); } cinta(X, Y, .0006 + az() * .0005, az(), .3 + .7 * cap); }
  // ---------- los rulos de la sien ----------
  for (const signo of [-1, 1]) for (const [ang, alto, cae, r, vueltas] of [[48, .680, .062, .0062, 2.3], [63, .650, .040, .0050, 1.7]]) { const f = ang / 180 * PI * signo; p.set(Math.sin(f) * .1, alto - C.y, Math.cos(f) * .1).add(C); piel(p, s0, n0); const fase = az() * 6; for (let i = 0; i < 85; i++) { const q = az() * .9, gr = Math.sqrt(az()) * .0030, g = az() * 2 * PI, X = [], Y = [], largo = .82 + az() * .18; for (let j = 0; j < 40; j++) { const h = j / 39 * largo, abre = suave(0, .16, h) * (1 - .25 * h), v = fase + h * vueltas * 2 * PI * signo + q * 1.5, cx = s0.x + n0.x * (.004 + .006 * abre) + Math.sin(f) * .003 * h, cz = s0.z + n0.z * (.004 + .006 * abre) + .002 * h, y = s0.y - cae * h; const n = new THREE.Vector3(Math.cos(v), 0, Math.sin(v)); X.push(new THREE.Vector3(cx + n.x * r * abre + Math.cos(g) * gr, y + Math.sin(g) * gr, cz + n.z * r * abre)); Y.push(n.clone().addScaledVector(n0, .6).normalize()); } cinta(X, Y, .0005 + az() * .0004, az(), .55 + .45 * az()); } }

  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('hebra', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('tono', new THREE.Float32BufferAttribute(K, 2));
  const ix = []; for (const [base, n] of cintas) for (let a = 0; a < n - 1; a++) { const v = base + a * 2; ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } g.setIndex(ix);
  const m = new THREE.Mesh(g, materiaPelo(color, {})); m.name = 'pelo'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}

// Cada hebra dibujada nace un poco antes o un poco despues, y el mechon se deshilacha a los lados y en la punta
const CORTE = largo => `dib=texture2D(uDibujo,vec2(vMecha.x,vMecha.y/${largo.toFixed(4)}));vTono=vec2(dib.r,vCapa.x*(.18+1.05*dib.g));
{float nace=mix(1.,smoothstep(0.,.0015,vMecha.y-dib.a*vCapa.y),step(.0001,vCapa.y)),costado=smoothstep(0.,.10,1.-.62*dib.a-abs(vMecha.z)),punta=smoothstep(0.,.06,1.-.42*dib.r*step(.0001,vMecha.w)-vMecha.w);diffuseColor.a=nace*mix(1.,costado,step(.0001,abs(vMecha.z)))*punta;}
`;
// El brillo del pelo no es una mancha redonda: corre atravesado a las hebras. Son dos: uno blanco, y otro mas ancho y del color del pelo, que es luz que entro y volvio a salir
// Con largo (los metros de una vuelta del dibujo) es para mechones: el tono, la altura y el lado de cada hebra salen de la textura uDibujo, y las puntas se recortan
export function materiaPelo(color, U, largo = 0) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .62, envMapIntensity: .75, side: THREE.DoubleSide }); if (largo) { m.alphaTest = .3; m.alphaToCoverage = true; } m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = largo ? s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 hebra;attribute vec4 mecha;attribute vec2 capa;varying vec3 vHebra;varying vec4 vMecha;varying vec2 vCapa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHebra=normalMatrix*hebra;vMecha=mecha;vCapa=capa;') : s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 hebra;attribute vec2 tono;varying vec3 vHebra;varying vec2 vTono;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHebra=normalMatrix*hebra;vTono=tono;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHebra;float solPelo=0.;' + (largo ? 'uniform sampler2D uDibujo;varying vec4 vMecha;varying vec2 vCapa;vec2 vTono;vec4 dib;' : 'varying vec2 vTono;')).replace('#include <color_fragment>', '#include <color_fragment>\n' + (largo ? CORTE(largo) : '') + 'float hondo=mix(.22,1.,vTono.y);diffuseColor.rgb*=(.62+.85*vTono.x*vTono.x)*hondo;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);' + (largo ? 'normal=normalize(normal+normalize(cross(vHebra,normal))*(dib.b*2.-1.)*.55);' : '') + 'vec3 nonPerturbedNormal=normal;')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/, '{float sh=$1;directLight.color*=sh;if(UNROLLED_LOOP_INDEX==0)solPelo=sh;}'))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
{vec3 T=normalize(vHebra),V=normalize(vViewPosition),L=directionalLights[0].direction,H=normalize(L+V);float corre=(vTono.x-.5)*.16,cara=smoothstep(-.25,.45,dot(normal,L));
float a=dot(normalize(T+normal*(corre-.06)),H),b=dot(normalize(T+normal*(corre+.12)),H);float k1=pow(sqrt(max(0.,1.-a*a)),130.),k2=pow(sqrt(max(0.,1.-b*b)),26.);
reflectedLight.directSpecular+=directionalLights[0].color*solPelo*cara*hondo*(k1*.075+k2*diffuseColor.rgb*.75);}
#endif
reflectedLight.indirectSpecular*=hondo*.55;`); }; m.customProgramCacheKey = () => largo ? 'pelo-mechones' : 'pelo-hebras'; return m;
}
// Para la sombra, los mechones se recortan igual. Si no, el borde del pelo hace sombra de visera en la frente
export function sombraPelo(U, largo) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mecha;attribute vec2 capa;varying vec4 vMecha;varying vec2 vCapa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMecha=mecha;vCapa=capa;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDibujo;varying vec4 vMecha;varying vec2 vCapa;vec2 vTono;vec4 dib;').replace('#include <alphatest_fragment>', CORTE(largo) + 'if(diffuseColor.a<.5)discard;'); }; m.customProgramCacheKey = () => 'sombra-mechones'; return m;
}
