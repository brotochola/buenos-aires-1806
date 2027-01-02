// Saca las postales de la pantalla de carga y del README con el juego de verdad, en Chrome sin ventana. No toca ningun archivo del juego: la camara se agrega al servirlo, como en trailer.mjs.
//   SALE=carpeta node pruebas/postales.mjs prueba [cuales]    chicas, para elegir el encuadre. Con LISTA=archivo.mjs usa otra lista
//   SALE=carpeta node pruebas/postales.mjs buenas [cuales]    4 tomas de cada una, a 3840 x 2160 y con todo al maximo: la gente y los animales se mueven, y se elige la mejor
// Despues, prototipos/taller/postales.mjs achica las elegidas.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { abre, espera } from './placa.mjs'; import { en } from '../mundo/tuneles/trazado.js';
const [que = 'prueba', cuales] = process.argv.slice(2), SALE = process.env.SALE || '.', buena = que === 'buenas', TOMAS = buena ? +process.env.TOMAS || 4 : 1;
// h: el momento del dia. p: donde esta la camara. a: que mira. f: apertura, en grados. Con s, las alturas van desde el piso de ese lugar; si no, desde el nivel de la plaza
// ajusta: ajustes del dibujo para esa sola, como los copia el panel. foco: cuanto se desenfoca lo de atras (1 es como en una charla). fiesta: las luminarias del Cabildo. bajo: por que boca se baja a los tuneles. busca: codigo que corre en el hilo de dibujo y devuelve { p, a }
const MAXIMO = 'maxima resolucion:200 puntos:1 bordes:4 sombraMapa:8192 nubes:4096 oclMuestras:32 sombraGente:150 sombraAnimales:150 genteEntera:30 genteSimple:60 plantaEntera:70 plantaSimple:180 piedritas:3000 relieve:40 desenfoque:1';
export const cab = (u, v, y) => [-31 + u, y, -152 - v]; // adentro del Cabildo: u a lo ancho, v del frente al fondo
export const gal = (r, m, h = 1.5) => { const q = en(r, m); return [q.x, q.piso + h, q.z]; };
// la gallina con mas companeras cerca, vista desde su altura y con el sol de costado. da: desde que lado se mira, en grados
export const gallina = (x, z, da = 0, d = 2.1, alto = .42) => `(()=>{const B=__plaza.V().gallinas.B,L=[];for(let i=0;i<B.de.length;i++)if(B.de[i]!==255&&Math.hypot(B.x[i]-(${x}),B.z[i]-(${z}))<90)L.push([B.x[i],B.z[i]]);if(!L.length)return null;let m=null,M=-1;for(const q of L){let n=0;for(const w of L)if(Math.hypot(q[0]-w[0],q[1]-w[1])<1.6)n++;if(n>M){M=n;m=q;}}const g=${da}*Math.PI/180,px=m[0]+Math.sin(g)*${d},pz=m[1]+Math.cos(g)*${d};return{p:[px,__plaza.piso(px,pz)+${alto},pz],a:[m[0],__plaza.piso(m[0],m[1])+.2,m[1]],n:L.length}})()`;
export const POSTALES = {
  cabildo: { h: 'noche', fiesta: 1, p: [-17, 1.5, -128], a: [-34, 10, -152], f: 62 },
  arco: { h: 'atardecer', p: [2.2, 1.2, 12.5], a: [-5, 3.6, -60], f: 56 },
  laguna: { h: 'atardecer', p: [-4269.4, -6.29, -2814.1], a: [-4263.4, -6.39, -2854.1], f: 50 },
  gallinas: { h: 'manana', ajusta: 'piedritas:0', f: 40, foco: .8, cerca: [14, 40], busca: gallina(14, 40, 40, 1.9, .34) },
  bandera: { h: 'amanecer', p: [76, 17, 134], a: [86.5, 18.4, 120], f: 46 },
  galeria: { h: 'amanecer', p: cab(-13, 2.5, 1.6), a: cab(0, 3, 1.9), f: 54 },
  rio: { h: 'amanecer', p: [-34, -5.9, 268], a: [6, -5, 420], f: 44 },
  fogon: { h: 'noche', p: [89.4, -1.95, -2158.9], a: [94.5, -2.07, -2157.5], f: 48 },
  pulperia: { h: 'noche', p: [-64, 1.7, -14], a: [-78, 2.5, -24], f: 54 },
  payador: { h: 'noche', p: [-77.7, 1.15, -24.5], a: [-76.05, 1, -23.75], f: 44, foco: .6 },
  huerta: { h: 'atardecer', s: 1, p: [-667, 1.1, -892], a: [-665, 1.7, -910], f: 50 },
  vereda: { h: 'noche', p: [75.4, 1.6, -91.5], a: [79.2, 2.3, -58], f: 52 },
  sala: { h: 'noche', p: cab(-4.6, 6.8, 7.35), a: cab(7.2, 8.9, 7.05), f: 50 },
  mercado: { h: 'manana', p: [20, 1.5, 44], a: [2, 2.6, 14], f: 46 },
  lazo: { h: 'atardecer', s: 1, p: [230, 1, -2148], a: [238, 1.4, -2161], f: 40 },
  campo: { h: 'atardecer', s: 1, p: [-684, 1, -3556], a: [-695, 1.6, -3537], f: 44 },
};
const lista = process.env.LISTA ? (await import(pathToFileURL(path.resolve(process.env.LISTA)).href)).default({ cab, gal, gallina }) : POSTALES;
const HORAS = ['amanecer', 'manana', 'atardecer', 'noche'], L = Object.entries(lista).filter(([n]) => !cuales || cuales.split(',').some(c => c.endsWith('*') ? n.startsWith(c.slice(0, -1)) : n === c)).sort((a, b) => HORAS.indexOf(a[1].h) - HORAS.indexOf(b[1].h) || !!a[1].fiesta - !!b[1].fiesta || !!a[1].bajo - !!b[1].bajo);
const cambia = (u, t) => { const uno = (a, b) => { if (t.split(a).length !== 2) throw new Error('postales: no encuentro ' + a); t = t.split(a).join(b); };
  if (/src\/dibujo\/visor\.js$/.test(u)) { uno('camara(dt); if (vuelta)', 'camara(dt); self.__pone?.(cam); if (vuelta)'); uno('  const v = mando[M.SEG] * 1000 + mando[M.MS];', '  self.__saca?.(LZ);\n  const v = mando[M.SEG] * 1000 + mando[M.MS];'); }
  if (/src\/dibujo\/lente\.js$/.test(u)) uno('    corre(fuerza, exposicion, cara, charla) {', '    corre(fuerza, exposicion, cara, charla) { if (self.__foco) [cara, charla] = self.__foco;'); return t; };
const CINE = `(()=>{const C=self.__cine={s:null};self.__foco=null;
self.__pone=cam=>{const s=C.s;if(!s)return;cam.position.set(...s.p);cam.up.set(0,1,0);cam.lookAt(...s.a);if(s.gira)cam.rotateZ(s.gira);if(cam.fov!==s.f){cam.fov=s.f;cam.updateProjectionMatrix();}cam.updateMatrixWorld();};
self.__saca=LZ=>{if(!C.foto)return;const r=C.foto;C.foto=null;LZ.convertToBlob({type:'image/png'}).then(b=>b.arrayBuffer()).then(b=>{C.B=new Uint8Array(b);r(C.B.length);});};
C.pedazo=(i,t)=>{const b=C.B.subarray(i*t,(i+1)*t);let s='';for(let k=0;k<b.length;k+=32768)s+=String.fromCharCode(...b.subarray(k,k+32768));return btoa(s);};
C.pon=s=>{if(s.s){s.p[1]+=__plaza.piso(s.p[0],s.p[2]);s.a[1]+=__plaza.piso(s.a[0],s.a[2]);}C.s=s;self.__foco=s.foco?[s.cara||Math.hypot(s.a[0]-s.p[0],s.a[1]-s.p[1],s.a[2]-s.p[2]),s.foco]:null;return [s.p,s.a];};})()`;
fs.mkdirSync(SALE, { recursive: true }); const J = await abre({ ancho: buena ? 1920 : 1280, alto: buena ? 1080 : 720, tope: buena ? 900 : 420, guardado: { p: [60, 30, 300], yaw: 0, pit: 0, calidad: buena ? 'maxima' : 'alta', tiempos: false, gente: 260 }, cambia }); let mal = 0;
const saca = async f => { const n = await J.dib('new Promise(r=>{__cine.foto=r})'), P = 2 << 20, T = []; for (let i = 0; i * P < n; i++) T.push(Buffer.from(await J.dib(`__cine.pedazo(${i},${P})`), 'base64')); fs.writeFileSync(f, Buffer.concat(T)); };
try {
  await J.dib(CINE); if (buena) { await J.pg(`__plaza.ajusta('${MAXIMO}')`); await espera(6000); }
  console.log(`Cargado en ${J.segundos.toFixed(0)} s. El cuadro mide ${(await J.dib('[__plaza.R.domElement.width,__plaza.R.domElement.height]')).join(' x ')}`); let hora = '', bajo = null, toco = '';
  const pon = s => J.dib(`__cine.pon(${JSON.stringify(s)})`), va = ([p, a]) => { const d = a.map((v, i) => v - p[i]); return J.pg(`__plaza.vuela(${JSON.stringify(p)},${Math.atan2(-d[0], -d[2])},${Math.atan2(d[1], Math.hypot(d[0], d[2]))})`); };
  for (const [n, t] of L) { try { const s = { f: 50, ...t }, H = s.h + !!s.fiesta;
    if (bajo && bajo !== s.bajo) { await J.pg('__plaza.sube().then(()=>0)'); bajo = null; } if (hora !== H) { await J.pg(`__plaza.momento('${s.h}',{fiesta:${!!s.fiesta}}).then(()=>0)`); hora = H; }
    if (s.bajo) { await J.pg(`__plaza.baja('${s.bajo}').then(()=>0)`); bajo = s.bajo; }
    if (buena && toco !== (s.ajusta || '')) { toco = s.ajusta || ''; await J.pg(`__plaza.ajusta('${MAXIMO} ${toco}')`); await espera(3000); }
    if (s.busca) { const c = s.cerca; s.p = [c[0], 0, c[1]]; s.a = [c[0] + 1, 0, c[1]]; s.s = 1; const q = await pon({ ...s, p: [c[0], 2, c[1]], a: [c[0] + 5, 1, c[1]] }); await va(q); await espera(5000); const r = await J.dib(s.busca); if (!r) { console.log('nada ', n); continue; } delete s.s; Object.assign(s, r); }
    const q = await pon(s); if (!s.bajo) await va(q); await espera(buena ? 9000 : s.busca ? 900 : 3500);
    for (let k = 0; k < TOMAS; k++) { if (k) await espera(2200); if (s.busca && k) { const r = await J.dib(s.busca); if (r) { await pon({ ...s, ...r }); await espera(400); } } await saca(path.join(SALE, `${n}${TOMAS > 1 ? '-' + (k + 1) : ''}.png`)); } console.log('bien ', n, JSON.stringify(q.map(v => v.map(x => +x.toFixed(2)))));
  } catch (e) { mal = 1; console.log('MAL  ', n, e.message.slice(0, 200)); } }
  if (J.errores.length) console.log([...new Set(J.errores)].slice(0, 5).join('\n'));
} catch (e) { mal = 1; console.log('ERROR', e.message, [...new Set(J.errores)].slice(0, 3)); } await J.cierra(); process.exit(mal);
