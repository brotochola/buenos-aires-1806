// Las charlas de los vecinos, escritas encima de la cabeza del que habla. Aparecen cuando uno pasa cerca y siguen solas: si uno se va, se cortan.
// Dos vecinos quietos y cerca uno del otro se ponen a conversar. De que, lo elige mundo/vida/dichos.js segun el dia, quienes son y que sabe cada uno.
// Cada renglon se dibuja una sola vez, en un lienzo chico, cuando empieza; despues, en cada cuadro, solo se corre. Nada de esto reserva memoria mientras se juega: el que mira y los que hablan viven en arrays de numeros.
//   const D = creaDichos({ R, cam, B })     B: lo que devuelve abre()
//   D.momento(dia * 4 + k); D.mira(listas, esta, x, z, t) cinco veces por segundo; D.cuadro(dt, alto) despues de dibujar todo
import * as THREE from '../lib/three.js';
import { persona } from '../../mundo/vida/personas.js'; import { grupos, numero, voz, C } from '../../mundo/vida/dichos.js';
export const OYE = 7, DEJA = 9, JUNTOS = 3.1, RUEDOS = 2; // a cuantos metros se empieza a oir y a cuantos se corta; a cuantos pueden estar los dos que conversan; cuantas charlas a la vez
const W = 768, H = 176, TOPE = 1400, CERCA = 40, LETRA = '700 %px Alegreya, Georgia, serif';
export function creaDichos({ R, cam, B, avisa = () => {}, habla = () => {} }) {
  const esc = new THREE.Scene(), plana = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new THREE.PlaneGeometry(1, 1), v = new THREE.Vector3();
  // ---------- cada uno: se lo anota la primera vez que se lo tiene cerca ----------
  const num = new Int32Array(TOPE), gr = new Int32Array(TOPE), px = new Float32Array(TOPE), pz = new Float32Array(TOPE), libre = new Float32Array(TOPE), quieto = new Uint8Array(TOPE), ocupado = new Uint8Array(TOPE); let n = 1;
  const anota = h => { if (n >= TOPE) return 0; const p = persona(h); h.dicho = n; num[n] = numero(h.id); gr[n] = grupos(p); px[n] = h.p.x; pz[n] = h.p.z; h.voz = voz(h.id); return n++; };
  const cerca = new Array(CERCA).fill(null), dist = new Float32Array(CERCA);
  // ---------- los ruedos: dos que conversan, y el cartel de cada charla ----------
  const S = Array.from({ length: RUEDOS }, () => { const c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : new OffscreenCanvas(W, H), x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.premultiplyAlpha = true;
    const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: t }, d: { value: new THREE.Vector4() }, a: { value: 0 } }, vertexShader: 'uniform vec4 d;varying vec2 u;void main(){u=uv;gl_Position=vec4(d.xy+position.xy*d.zw,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform float a;varying vec2 u;void main(){gl_FragColor=texture2D(t,u)*a;}' }), o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.visible = false; esc.add(o);
    return { x, t, o, d: m.uniforms.d.value, a: m.uniforms.a, uno: null, otro: null, charla: -1, k: 0, nl: 0, vuelta: 0, resta: 0, pausa: 0, sale: 0, w: 1, h: 1, quien: null, oido: false }; });
  let reloj = 0, alto = 720, puesto = null, letra = '';
  function pinta(s, h, texto) { // un renglon nuevo: el unico momento en que se crean letras
    const px1 = Math.max(13, Math.min(38, Math.round(alto * .029))), x = s.x; if (puesto !== px1) { puesto = px1; letra = LETRA.replace('%', px1); } const P = texto.split('\n'), paso = Math.round(px1 * 1.12), filo = Math.max(3, px1 * .22); x.clearRect(0, 0, W, H); x.font = letra; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = filo; x.strokeStyle = '#140b06'; x.fillStyle = h.voz;
    let w = 0; for (let i = 0; i < P.length; i++) { const y = H - filo - px1 * .3 - (P.length - 1 - i) * paso; x.strokeText(P[i], W / 2, y); x.fillText(P[i], W / 2, y); w = Math.max(w, x.measureText(P[i]).width); } s.w = w + filo * 2; s.h = P.length * paso + filo; s.t.needsUpdate = true;
  }
  const corta = s => { if (s.uno) { const a = s.uno.dicho, b = s.otro.dicho; ocupado[a] = ocupado[b] = 0; libre[a] = reloj + 9 + (num[a] & 7); libre[b] = reloj + 9 + (num[b] & 7); habla(s.uno, s.otro, 0); } s.uno = s.otro = null; s.charla = -1; s.sale = 1; };
  function renglon(s) { if (s.k >= s.nl) return corta(s); const r = B.c(s.charla, C.L0) + s.k++, q = B.r(r, 0) ^ s.vuelta, t = B.texto(B.r(r, 1)); s.quien = q ? s.otro : s.uno; pinta(s, s.quien, t); s.resta = 1.2 + t.length * .055; s.pausa = .28; habla(s.quien, q ? s.uno : s.otro, s.resta); if (s.k === 2 && !s.oido) { s.oido = true; const h = B.c(s.charla, C.HECHO); if (h >= 0) avisa(h, B.c(s.charla, C.COMO)); } }
  function empieza(s, a, b) { const i = a.dicho, j = b.dicho, c = B.elige(num[i], gr[i], num[j], gr[j], (reloj * 1000 | 0) & 0xFFFFFF); if (c < 0) return; s.uno = a; s.otro = b; s.charla = c; s.k = 0; s.nl = B.c(c, C.NL); s.vuelta = B.vuelta; s.oido = false; s.sale = 0; ocupado[i] = ocupado[j] = 1; renglon(s); }
  const lejos = (h, x, z) => Math.hypot(h.p.x - x, h.p.z - z);
  return {
    S, esc, momento: B.momento, get reloj() { return reloj; }, calla() { for (let i = 0; i < RUEDOS; i++) if (S[i].uno) corta(S[i]); },
    // listas: arrays de { id, q, rol, que, alto, p }. esta(h): si se lo ve. Cinco veces por segundo alcanza
    mira(listas, esta, x, z) { cam.getWorldDirection(v); const fx = v.x, fz = v.z;
      let m = 0; for (let l = 0; l < listas.length; l++) { const L = listas[l]; if (L) for (let i = 0; i < L.length && m < CERCA; i++) { const h = L[i], dx = h.p.x - x, dz = h.p.z - z, d = dx * dx + dz * dz; if (d > DEJA * DEJA || !esta(h)) continue; const k = h.dicho || anota(h); if (!k) continue; quieto[k] = Math.abs(h.p.x - px[k]) + Math.abs(h.p.z - pz[k]) < .04 ? Math.min(20, quieto[k] + 1) : 0; px[k] = h.p.x; pz[k] = h.p.z; cerca[m] = h; dist[m++] = Math.sqrt(d); } }
      for (let i = 0; i < RUEDOS; i++) { const s = S[i]; if (s.uno && (lejos(s.uno, x, z) > DEJA || !esta(s.uno) || !esta(s.otro) || lejos(s.uno, s.otro.p.x, s.otro.p.z) > JUNTOS + .6)) corta(s); }
      for (let i = 0; i < RUEDOS; i++) { const s = S[i]; if (s.uno || s.o.visible) continue; let a = null, b = null, mejor = OYE * 2; for (let j = 0; j < m; j++) { const h = cerca[j], k = h.dicho; if (dist[j] > OYE || quieto[k] < 4 || ocupado[k] || libre[k] > reloj || (h.p.x - x) * fx + (h.p.z - z) * fz < dist[j] * .7) continue; /* a los que estan atras no se los lee */ let c = JUNTOS, o = null; for (let q = 0; q < m; q++) { if (q === j) continue; const g = cerca[q], e = g.dicho; if (quieto[e] < 4 || ocupado[e] || libre[e] > reloj) continue; const d = lejos(h, g.p.x, g.p.z); if (d < c && d > .2 && Math.abs(h.p.y - g.p.y) < 1) { c = d; o = g; } } const p = dist[j] * 1.25 - (h.p.x - x) * fx - (h.p.z - z) * fz; /* gana el que uno esta mirando, aunque haya otro mas cerca al costado */ if (o && p < mejor) { mejor = p; a = h; b = o; } } if (a) empieza(s, a, b); }
      for (let j = 0; j < m; j++) cerca[j] = null;
    },
    // en cada cuadro. lz: el lienzo, para saber cuantos puntos tiene
    cuadro(dt, lz) {
      reloj += dt; alto = lz.height; let hay = false; const ancho = lz.width;
      for (let i = 0; i < RUEDOS; i++) { const s = S[i]; if (s.uno) { s.resta -= dt; if (s.resta <= 0) { s.pausa -= dt; if (s.pausa <= 0) renglon(s); } } const h = s.quien; if (!h) continue; const ve = s.uno && s.resta > 0; s.a.value = Math.max(0, Math.min(1, s.a.value + (ve ? dt * 7 : -dt * 6))); if (!s.a.value) { s.o.visible = false; if (!s.uno) s.quien = null; continue; }
        v.copy(h.p); v.y += h.alto + .27; v.project(cam); if (v.z > 1 || v.z < -1 || v.x > 1.1 || v.x < -1.1) { s.o.visible = false; continue; } s.o.visible = hay = true; // lo que dice queda entero adentro de la pantalla
        const bx = Math.max(s.w / 2 + 8, Math.min(ancho - s.w / 2 - 8, (v.x * .5 + .5) * ancho)), by = Math.max(alto * .1, Math.min(alto - s.h - alto * .06, (v.y * .5 + .5) * alto)); s.d.set((Math.round(bx) / ancho) * 2 - 1, (Math.round(by + H / 2) / alto) * 2 - 1, W / ancho * 2, H / alto * 2); }
      if (!hay) return; if (S[0].o.visible && S[1].o.visible) { const a = S[0], b = S[1]; if (Math.abs(a.d.x - b.d.x) * ancho * .5 < (a.w + b.w) / 2 && Math.abs(a.d.y - b.d.y) * alto * .5 < Math.max(a.h, b.h)) { const q = a.d.y < b.d.y ? 1 : 0, w = 1 - q; S[q].d.y = S[w].d.y + (S[w].h + 4) / alto * 2; } } // si se pisan, el de mas arriba sube
      const c = R.autoClear; R.autoClear = false; R.setRenderTarget(null); R.render(esc, plana); R.autoClear = c;
    } };
}
