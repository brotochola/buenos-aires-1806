// Donde se paran los personajes: la luz (de dia o con una vela), el piso de tierra y la camara, que va de un primer plano de la cara al cuerpo entero.
import * as THREE from '../../../src/lib/three.js';
const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), suave = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, v = new THREE.Vector3(), q = new THREE.Quaternion();
// Lo que la rodea. No se ve nitido, pero es lo que se refleja en los ojos: un cielo, el suelo, y una ventana o una vela
const LUCES = {
  dia: { sol: ['#fff0d8', 3.4, [-1.1, 1.25, 1.5]], relleno: ['#a9c4e6', .55, [1.6, .3, .9]], cielo: ['#8fb2d8', '#e9e2d2', '#7a6248'], fuerza: .85, cajas: [['#fff6e6', 9, [-3.2, 3, 4.2], 1.5, 1.9], ['#dfeaff', 2.2, [4, 1.5, 2.5], 1.6, 2.6]], ventana: 7, expo: 1.05, pupila: .31, fondo: ['#b9c3c9', '#d8d0c0', '#c4b69f'] },
  vela: { sol: ['#ff9a45', 3.2, [.80, .30, 1.10]], relleno: ['#4a6ea8', .22, [-1.4, .9, -.6]], cielo: ['#0b0d14', '#1a130d', '#0f0906'], fuerza: .8, cajas: [['#ffb060', 60, [2.2, .85, 3.2], .22, .42]], ventana: 5, expo: 1.25, pupila: .44, fondo: ['#0f0e12', '#1f1711', '#17110c'] } };
// atras, un telon liso como el de un fotografo: tres colores, de arriba a abajo
function telon(C) { const c = Object.assign(document.createElement('canvas'), { width: 4, height: 512 }), g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 512); C.forEach((x, i) => d.addColorStop(i * .5, x)); g.fillStyle = d; g.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export const VISTAS = { Cara: { d: .95, pit: .02 }, Busto: { d: 1.9, pit: .03 }, Cuerpo: { d: 5.1, pit: .08 } }, LADOS = { Frente: 0, 'Tres cuartos': .6, Costado: PI / 2, Espalda: PI };

export function creaEscena(donde) {
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.AgXToneMapping; donde.append(R.domElement);
  const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(25, 1, .02, 120), sol = new THREE.DirectionalLight('#fff', 3), relleno = new THREE.DirectionalLight('#fff', .5), dSol = new THREE.Vector3(), dRelleno = new THREE.Vector3(); sol.castShadow = true; sol.shadow.mapSize.setScalar(2048); sol.shadow.radius = 3; esc.add(sol, sol.target, relleno, relleno.target);
  // el piso se pierde de a poco en el fondo: no hay horizonte
  const foto = new THREE.TextureLoader().load(new URL('../../../recursos/tex/terron_c.jpg', import.meta.url).href); foto.colorSpace = THREE.SRGBColorSpace; foto.wrapS = foto.wrapT = THREE.RepeatWrapping; foto.anisotropy = 8; const suelo = new THREE.MeshStandardMaterial({ map: foto, roughness: 1, transparent: true }), piso = new THREE.Mesh(new THREE.CircleGeometry(14, 64).rotateX(-PI / 2), suelo), uv = piso.geometry.attributes.uv, P = piso.geometry.attributes.position; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 1.7, P.getZ(i) / 1.7);
  suelo.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLejos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLejos=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLejos;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=1.-smoothstep(4.,13.,length(vLejos));'); }; piso.receiveShadow = true; piso.renderOrder = -1; esc.add(piso);
  const aro = new THREE.Mesh(new THREE.RingGeometry(.40, .43, 64).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: .8, depthWrite: false })); aro.position.y = .012; aro.visible = false; esc.add(aro); // marca a quien se esta editando, cuando hay varios

  const CAM = { yaw: .35, pit: .06, d: 5.1, sube: 0, tapa: 0, p: new THREE.Vector3(0, .9, 0) }; let W = 0, H = 0; // tapa: cuantos pixeles de la izquierda ocupa el panel
  const talle = () => { W = innerWidth; H = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(W, H); cam.aspect = W / H; const t = W - CAM.tapa > 320 ? CAM.tapa : 0; if (t) cam.setViewOffset(W, H, -t / 2, 0, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }; addEventListener('resize', talle);

  const pm = new THREE.PMREMGenerator(R); let entorno = null, enOjos = null, luz = null, T = 0;
  function pone(cual) {
    luz = LUCES[cual] ?? LUCES.dia; const L = luz, e = new THREE.Scene(), g = new THREE.SphereGeometry(10, 48, 32), c = new Float32Array(g.attributes.position.count * 3), [a, m, b] = L.cielo.map(x => new THREE.Color(x)), k = new THREE.Color(); for (let i = 0; i < c.length / 3; i++) { const y = g.attributes.position.getY(i) / 10; k.copy(m).lerp(y > 0 ? a : b, Math.min(1, Math.abs(y) * (y > 0 ? 1.7 : 5))).toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); e.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const cajas = []; for (const [col, f, p, w, h] of L.cajas) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); cajas.push(m.material); }
    entorno?.dispose(); entorno = pm.fromScene(e, .01); esc.environment = entorno.texture; esc.environmentIntensity = L.fuerza; esc.background = telon(L.fondo); R.toneMappingExposure = L.expo;
    cajas.forEach(m => m.color.multiplyScalar(L.ventana)); enOjos?.dispose(); enOjos = pm.fromScene(e, 0, .1, 100, { size: 512 }); // en los ojos la ventana se refleja mucho mas fuerte que lo que ilumina: ahi se nota que estan mojados
    sol.color.set(L.sol[0]); dSol.set(...L.sol[2]).normalize(); relleno.color.set(L.relleno[0]); relleno.intensity = L.relleno[1]; dRelleno.set(...L.relleno[2]).normalize();
  }
  // gente: las personas; elegida: la que se esta editando; ancho: cuanto ocupa el grupo, en metros; marca: con el aro en el piso
  function acomoda(dt, gente, elegida, ancho = 0, marca = false) {
    T += dt; const p = elegida, cerca = 1 - suave(1.1, 3.4, CAM.d), grupo = ancho ? suave(3, 5.5, CAM.d) : 0; v.set(p.x * (1 - grupo), THREE.MathUtils.lerp((p.ojo.y || 1.5) * .585, p.ojo.y - .012, cerca) + CAM.sube, p.z * (1 - grupo)); if (cerca > 0) { v.x += (p.ojo.x - p.x) * cerca; v.z += (p.ojo.z - p.z) * cerca; } CAM.p.lerp(v, CAM.salta ? 1 : 1 - Math.exp(-dt * 5)); CAM.salta = false;
    cam.position.set(CAM.p.x + Math.sin(CAM.yaw) * Math.cos(CAM.pit) * CAM.d, Math.max(.06, CAM.p.y + Math.sin(CAM.pit) * CAM.d), CAM.p.z + Math.cos(CAM.yaw) * Math.cos(CAM.pit) * CAM.d); cam.lookAt(CAM.p); cam.updateMatrixWorld();
    // la sombra cubre lo que se ve y nada mas: de cerca, la del pelo sobre la frente; de lejos, la del cuerpo en el piso
    const s = Math.max(clamp(CAM.d * .44, .42, 2.3), ancho * .62 * grupo), c = sol.shadow.camera; Object.assign(c, { left: -s, right: s, top: s, bottom: -s, near: .5, far: 8 + s * 4 }); c.updateProjectionMatrix(); sol.shadow.normalBias = .003 + s * .0042; sol.shadow.bias = -.0004;
    const vela = luz === LUCES.vela, tit = vela ? 1 + .06 * Math.sin(T * 11) * Math.sin(T * 7.3) + .05 * Math.sin(T * 23) : 1; sol.intensity = luz.sol[1] * tit; sol.position.copy(CAM.p).addScaledVector(dSol, 4 + s * 2); if (vela) sol.position.x += Math.sin(T * 5.1) * .04; sol.target.position.copy(CAM.p); relleno.position.copy(CAM.p).add(dRelleno); relleno.target.position.copy(CAM.p); piso.position.set(CAM.p.x, 0, CAM.p.z); foto.offset.set(CAM.p.x / 1.7, CAM.p.z / 1.7);
    aro.visible = marca; aro.position.x = p.x; aro.position.z = p.z;
    for (const g of gente) for (const { o } of g.cara.ojos) { const m = o.material; if (m.envMap !== enOjos.texture) { m.envMap = enOjos.texture; m.envMapIntensity = .8; m.needsUpdate = true; } o.getWorldQuaternion(q).invert(); m.userData.U.uSol.value.copy(dSol).applyQuaternion(q); m.userData.U.uPupila.value = luz.pupila; }
  }
  pone('dia'); return { R, esc, cam, CAM, pone, acomoda, talle, dibuja: () => R.render(esc, cam), get ancho() { return W; }, get alto() { return H; } };
}
