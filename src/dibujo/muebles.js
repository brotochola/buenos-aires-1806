// Lo que comparten los interiores (la pulperia y el Cabildo): los materiales de lo hecho en los talleres de blender/, y los modelos bajados repetidos con instancing.
import { SITIO } from '../rutas.js';
import * as THREE from '../lib/three.js'; import { GLTFLoader } from '../lib/three.js';
import { materiaCosa, cargaTextura } from './materia.js';
// con foto: [donde esta, cuantos metros cubre, cuanto se aclara, aspereza, y si tiene relieve]. 'entera': no se repite, cada cosa trae su pedazo.   Sin foto: [aspereza, metal]
const FOTO = { madera: ['pulperia/veta', 1.6, 1.9, .62, 1], cana: ['pulperia/cania', 1.5, 1., .9, 1], arpillera: ['pulperia/arpillera', .55, 1.6, .95, 1], tela: ['pulperia/arpillera', .30, 2.4, .95, 1], damasco: ['cabildo/damasco', .85, 2.6, .62, 1], alfombra: ['cabildo/alfombra', 1, 1.25, .97], papel: ['cabildo/papel', 1, .9, .9], retrato: ['cabildo/retrato', 1, 1, .42], cristo: ['cabildo/cristo', 1, 1, .45] };
const LISO = { vidrio: [.10, 0], loza: [.26, 0], metal: [.34, .9], hierro: [.55, .55], cuero: [.42, 0], sebo: [.5, 0], teja: [.95, 0], barro: [.85, 0], naipe: [.8, 0], piedra: [.95, 0], paja: [.9, 0] }, LIMPIO = new Set(['vidrio', 'sebo', 'naipe', 'papel', 'retrato', 'cristo', 'paja']);
export const entera = m => /^(alfombra|papel|retrato|cristo)$/.test(m);
const fotos = {}, mats = {};
const foto = async (n, relieve) => { const f = async (q, s) => { const t = await cargaTextura(`${SITIO}mundo/${n}${relieve ? '_' + q : ''}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; }; return Promise.all([f('c', 1), relieve ? f('n') : null]); };
export async function mate(m, vert) { // vert: trae la luz calculada en cada vertice; si no, la toma del aire
  if (mats[m + vert]) return mats[m + vert]; const F = FOTO[m], [rug, met] = F ? [F[3], 0] : LISO[m], o = new THREE.MeshStandardMaterial({ name: m, roughness: rug, metalness: met, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  if (F) { const [c, n] = await (fotos[F[0]] ??= foto(F[0], F[4])); o.map = c; if (n) o.normalMap = n; o.color.setScalar(F[2]); } return mats[m + vert] = materiaCosa(o, { propia: true, vert, metros: F ? F[1] : 1, mugre: LIMPIO.has(m) ? 0 : m === 'teja' ? .8 : vert ? .3 : .6 });
}
// Arma un .glb ya bajado: solo los modelos que estan en M, y las fotos de a dos. Son cien fotos, y abrirlas todas juntas dejaba la pantalla quieta 120 ms
export function modelos(bytes, M) {
  const c = new GLTFLoader(); c.register(p => { const fila = [0, 0], abre = p.loadImageSource.bind(p); let n = 0; p.loadImageSource = (i, l) => { const k = n++ & 1; return fila[k] = Promise.resolve(fila[k]).catch(() => 0).then(() => abre(i, l)); }; return { name: 'DE_A_DOS', async beforeRoot() { for (const s of p.json.scenes) s.nodes = s.nodes.filter(i => p.json.nodes[i].name.slice(4) in M); } }; }); return c.parseAsync(bytes, '');
}
// los modelos bajados. M: { nombre: [[matriz, tinte], ...] }, en los ejes de Blender. Devuelve las mallas
const eje = new THREE.Matrix4().makeRotationX(-Math.PI / 2), EJE_1 = new THREE.Matrix4().makeRotationX(Math.PI / 2); // los modelos salen en ejes de three.js y las matrices estan en los de Blender
export function copias(glb, M) {
  const L = [], m0 = new THREE.Matrix4(), co = new THREE.Color(); glb.scene.updateMatrixWorld(true); glb.scene.traverse(o => { if (!o.isMesh) return; const n = (/^pz__/.test(o.name) ? o.name : o.parent.name).slice(4), k = M[n] ? n : n.replace(/_\d+$/, ''), P = M[k]; if (!P) return; const mt = materiaCosa(o.material, { mugre: .15 }); if (/glass/.test(o.material.name)) { mt.transparent = true; mt.opacity = .18; mt.depthWrite = false; }
    const I = new THREE.InstancedMesh(o.geometry, mt, P.length); P.forEach(([m, t], i) => { m0.fromArray(m).premultiply(eje).multiply(EJE_1).multiply(o.matrixWorld); I.setMatrixAt(i, m0); I.setColorAt(i, co.setRGB(...t)); }); I.computeBoundingSphere(); I.name = k; L.push(I); }); return L;
}
