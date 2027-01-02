// Los nombres que se leen al pie de cada cosa en las fotos de conjunto. Tocar uno lleva a verlo solo. Los usan ver.js y ver_plantas.js
import * as THREE from '../src/lib/three.js';
import { cam } from './escena.js';
const P = new THREE.Vector3(); let L = [];
export function cartel(texto, { x, z, y = -.02, hace = null, si = null }) { const e = document.createElement('button'); e.className = 'cartel' + (hace ? '' : ' hoy'); e.textContent = texto; if (hace) e.onclick = hace; else e.disabled = true; document.getElementById('carteles').append(e); L.push({ e, x, y, z, si }); return e; } // si: funcion que dice si todavia va
export function sacaCarteles() { for (const c of L) c.e.remove(); L = []; }
export function ponCarteles() { for (const { e, x, y, z, si } of L) { P.set(x, y, z).project(cam); const ve = P.z < 1 && Math.abs(P.x) < 1.1 && (!si || si()); e.hidden = !ve; if (ve) e.style.transform = `translate(-50%,0) translate(${((P.x * .5 + .5) * innerWidth).toFixed(1)}px,${((.5 - P.y * .5) * innerHeight + 3).toFixed(1)}px)`; } }
