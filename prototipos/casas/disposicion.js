// Dónde va cada cosa. Metros. r = giro en radianes, s = escala, y = cuánto sube o se hunde,
// corte = [radio, alto]: borra el borde de suelo que trae el escaneo, así no se ve el recorte cuadrado.
export const planos = [[-26,-33,6,4,-.35,.1],[-13,-1,4,3.2,.55,.15],[-21,-15,4.4,3.4,.5,.2],[6,-24,5.2,3.2,-1.35,.1],[-25,13,4.5,4,-.42,.1],[-14,18,3.7,3.6,-.62,.05],[-3.5,20.5,4,4,-.8,.05]];
export const pisado = [[3,-23.5,8,.9],[-6,-11,7,.8],[-14,0,10],[-26.5,15.5,7.5,.9],[-16,20.5,7.5,1],[-5.5,22.5,7,.9],[-24,9,8],[-26,-33,11,.9],[-20,-14,10,.9],[-7,7,8,.7],[-35,-4,9,.5]];
export const caminos = [
  { ancho: 5, huellas: true, puntos: [[-37,-81],[-25,-59],[-11,-34],[3,-7],[16,16],[33,47],[60,96]] },
  { ancho: 2, puntos: [[4,-3],[-5,3],[-16,5],[-23,7]] },
  { ancho: 1.4, puntos: [[-16,4],[-20,-4],[-25,-14],[-27,-26]] },
];
const T = (x,z,r,s=.38) => ({ m:'tocon2', x, z, r, s, y:-.05, alt:1, corte:[2.3*s/1.15,.3*s], lomo:[2.9*s,.045], sucio:.3 });
// pila de leña: hileras de leños sueltos, cruzados un poco
const lena = (X,Z,r,filas,semilla=1) => filas.flatMap((n,f) => Array.from({ length:n }, (_,i) => { const q = v => { const k = Math.sin((i*12.9+f*78.2+semilla*3.7+v)*1.3)*43758.5; return k-Math.floor(k); }, u = (i-(n-1)/2)*.205+(q(1)-.5)*.05, w = (q(2)-.5)*.16; return { m:'leno'+(1+Math.floor(q(3)*5)), x:X+Math.cos(r)*u+Math.sin(r)*w, z:Z-Math.sin(r)*u+Math.cos(r)*w, r:r+(q(4)-.5)*.22+(q(5) > .5 ? Math.PI : 0), rz:0, s:1.05, y:f*.165-.02, sucio:.16, pila:1 }; }));
export const pozos = [{ x:-7, z:-12, r:.9, ladrillo:1 },{ x:-2.2, z:-28.5, r:.9 }];
export const ramas = [{ x:-20.4, z:3.4, r:.3, l:2.1, n:40, semilla:1 },{ x:-16.0, z:-9.4, r:1.9, l:1.7, semilla:2 },{ x:-19.0, z:22.0, r:2.9, l:1.5, n:28, semilla:3 },{ x:-36.5, z:4.6, r:.8, l:2.6, n:46, semilla:4 }];
export const escombros = [{ x:-20.2, z:-29.0, r:.4, R:1.7, n:70, alto:.5, semilla:2 },{ x:-29.9, z:6.9, r:2.2, R:1.0, n:34, alto:.35, semilla:5 },{ x:-31.8, z:-28.6, r:1, R:1.2, n:36, semilla:8 }];
export const cosas = [
  ...lena(-8.2,-4.6,-1.0,[9,8,7,5],1), ...lena(-29.9,17.2,1.15,[6,5,3],4),
  { m:'piedras1', x:-18.6, z:5.6, r:.5, y:-.08, corte:[.92,.1], lomo:[1.5,.05] },
  { m:'piedras1', x:-27.9, z:-10.0, r:1.3, s:.9, y:-.07, corte:[.84,.1], lomo:[1.4,.05] },
  // monte talado
  { m:'tocon1', x:-33.5, z:20.5, r:.6, s:.05, y:-.24, alt:1, corte:[.80,.16], lomo:[1.6,.09], sucio:.25 },
  T(-36,-3,.4), T(-39,2,1.9,.3), T(-33,-7,3.1,.34), T(-41,-5,4.2,.42), T(-37,-11,5.3,.28), T(-44,0,2.6,.33), T(-31,-3,.9,.25), T(-46,-9,1.2,.36), T(-8.4,13.2,2.2,.3),
  { m:'leno3', x:-35.2, z:6.9, r:2.2, s:3.1, y:-.08, sucio:.3, lomo:[1.3,.06] }, { m:'leno1', x:-37.9, z:6.0, r:1.1, s:2.7, y:-.06, sucio:.3, lomo:[1.2,.06] },
  // sueltos, sacados de las pilas: [modelo, x, z, giro, escala, hundido]
  ...[['leno1',-6.3,4.4,.35],['leno3',-6.6,5.0,.75],['leno4',-5.6,5.6,-.6],['leno5',-7.4,3.6,1.9],['leno2',-19.5,18.6,1.2],['leno4',-20.1,19.1,.9],['leno5',-19.4,19.6,1.4,.9],['leno1',-19.1,5.0,1.2,.8],['leno3',-34.6,-1.6,.2],['leno4',-35.1,-5.1,2.2],['leno2',-38.2,-8.6,1.1],
   ['piedra1',-10.4,4.6,.4,1,.02],['piedra5',-10.9,5.3,2,1,.03],['piedra3',-8.1,4.3,1.1,1,.02],['piedra8',-11.6,4.2,3,.8,.02],['piedra7',-9.9,3.7,.2,.7,.02],['piedra2',-19.9,6.9,.9,1,.02],['piedra6',-17.5,4.2,2.2,1,.03],['piedra4',-26.1,-9.5,.3,1,.02],['piedra7',-26.6,-12,1.9,1.1,.03],['piedra3',-22.6,-26.9,.5,1,.03],['piedra8',-21.3,-27.9,1.5,1,.02],
   ['piedron1',-30.1,-25.6,.4,1.3,.05],['piedron2',-32.6,-25.9,1.7,1,.04],['piedron3',-29.3,-26.9,2.6,1,.05]].map(([m,x,z,r,s=1,h=.015]) => ({ m, x, z, r, s, y:-h*1.9, sucio:.09*s })),
  { m:'craneo', x:-22.4, z:5.4, r:.9, rx:.22, y:-.03 },
  { m:'craneo', x:-11.5, z:7.5, r:3.7, rx:.3, rz:.5, s:.9 },
];
// los tres ranchos por partes: uno cuidado, uno pobre y uno casi caído (ver rancho.js)
export const ranchos = [
  { nombre:'largo', x:6, z:-24, r:-1.35, semilla:23, largo:9.6, ancho:4.3, alto:2.15, cumbre:3.8, estado:.45, cal:.55, puerta:'tabla', abre:.55, postigo:1, paja:0xd3cdb6, barro:0xd8d6d6, puertaX:[-.2,.75], ventanas:[[2.5,3.1,1.0,1.55],[-3.3,-2.7,1.0,1.55]], hunde:.10 },
  // el techo es el de la casa de troncos (escaneo); las paredes, de palos y barro
  { nombre:'techo alto', techo:2, techoDe:'techo13', x:-21, z:-15, r:.5, semilla:13, largo:7.0, ancho:5.0, alto:2.05, estado:.5, palos:1, puerta:'tabla', abre:.7, barro:0xd6d2cf, puertaX:[-1.0,-.05], ventanas:[[1.4,1.95,1.0,1.5]] },
  { nombre:'mediano', x:-13, z:-1, r:.55, semilla:31, largo:6.6, ancho:4.0, alto:2.0, cumbre:3.65, estado:.6, puerta:'cuero', paja:0xcfc6ac, barro:0xd6d2cf, puertaX:[.3,1.2], ventanas:[[-1.9,-1.35,1.0,1.5]], hunde:.12 },
  { nombre:'tapera', techo:0, x:-26, z:-33, r:-.35, semilla:41, largo:9.4, ancho:5.2, alto:2.75, cumbre:4, grueso:.46, estado:1, cal:.72, paso:.17, puerta:'', barro:0xcfcbc8, puertaX:[-.7,.35], puertaAlto:1.9, ventanas:[[-3.1,-2.3,1.0,1.75],[1.5,2.2,1.0,1.7]], derrumbe:1 },
  { nombre:'cuidado', x:-25, z:13, r:-.42, y:0, semilla:3, largo:7.4, ancho:4.4, alto:2.2, cumbre:3.95, estado:.15, cal:.95, galeria:1.8, puerta:'tabla', abre:.9, postigo:1, paja:0xe9dfc0, ventanas:[[1.55,2.2,.98,1.62],[-2.5,-1.85,.98,1.62]], hunde:.02 },
  { nombre:'pobre', x:-14, z:18, r:-.62, y:0, semilla:7, largo:5.8, ancho:3.9, alto:1.95, cumbre:3.5, estado:.75, puerta:'cuero', cueroVentana:1, paja:0xc6c8c4, barro:0xd2d3da, ventanas:[[1.35,1.85,1.0,1.45]], hunde:.16, puntal:1, hueco:.0 },
  { nombre:'caido', x:-3.5, z:20.5, r:-.8, y:0, semilla:11, largo:6.0, ancho:4.0, alto:2.0, cumbre:3.5, estado:1, puerta:'', paja:0xa9b0b4, barro:0xc2c6d0, ventanas:[[-2.3,-1.75,1.0,1.5]], puertaX:[-.9,0], hunde:.3, hueco:1, derrumbe:1, puntal:1 },
];
export const vistas = {
  tres: { nombre: 'Los tres ranchos', de: [-27,2.6,35], a: [-13.5,1.3,16] },
  cuidado: { nombre: 'Cuidado', de: [-32.3,1.8,20.5], a: [-25.0,1.4,13.0] },
  pobre: { nombre: 'Pobre', de: [-20.8,1.7,23.2], a: [-14.0,1.4,18.0] },
  caido: { nombre: 'Casi caído', de: [-8.9,1.8,27.7], a: [-3.5,1.4,20.5] },
  general: { nombre: 'General', de: [-43,9,36], a: [-15,0,5] },
  rancho: { nombre: 'El mediano', de: [-13.5,1.6,8.3], a: [-13,1.4,-1] },
  largo: { nombre: 'El largo', de: [-5.5,1.8,-18], a: [5.5,1.4,-24] },
  sueltos: { nombre: 'Leños y piedras', de: [-4.6,1.25,7.9], a: [-8.2,.05,4.3] },
  tapera: { nombre: 'La tapera', de: [-34,2,-20], a: [-25,1.4,-33] },
  monte: { nombre: 'El monte talado', de: [-47,1.7,6], a: [-32,.6,-6] },
  pozo: { nombre: 'Pozo de adobe', de: [-6.4,1.6,-33], a: [-1.9,1.0,-28.3] },
  piedra: { nombre: 'Pozo de ladrillo', de: [-1,1.8,-17], a: [-8,1.1,-11] },
  alto: { nombre: 'Techo alto', de: [-12.6,1.8,-6.2], a: [-20.5,1.6,-14.6] },
  pie: { nombre: 'Pie de pared', de: [-19.3,.95,21.2], a: [-15.2,.35,17.9] },
};
// nombre, dirección en Sketchfab, autor, licencia, cambios
export const creditos = [
  ['Museum Village Düppel, House 17','museum-village-duppel-house-17-891577ea5c894fe3879c808af699079a','City Museum Berlin','CC BY','Solo su paja, como textura de los techos'],
  ['Museum Village Düppel, Haus 13','museum-village-duppel-haus-13-88cefd7c4ca94eeea3d1f7686e2651e5','City Museum Berlin','CC BY','Solo el techo, aligerado; las paredes son nuestras'],
  ['Adobe Small House','adobe-small-house-8dfb4ed9b35d4cafb897a83787f4bcc2','RubaQewar','CC BY','Solo su adobe, como textura de las paredes'],
  ['Pile of Stones','pile-of-stones-61fe51decdcd4d77990dd89ccde35ea4','vincurek.f','CC BY','Aligerado; algunas piezas separadas'],
  ['Firewood 3','firewood-3-4ce601cf47374acf87695fedf2482db8','orphanrtg','CC BY','Aligerado; algunas piezas separadas'],
  ['Tree Stump 1','tree-stump-1-60b03030191a443eacf691b6e9dce7a7','Alexandre González Rivas','CC BY','Recortado'],
  ['Cut beech tree stump','cut-beech-tree-stump-1b827163f5cf4b4abf4457b59f2501f6','matousekfoto','CC BY','Recortado'],
  ['Cow Skull','cow-skull-0b35b10c8a2e43ca8d1dd61bf0fefdd4','ForevereQ','CC BY','Aligerado'],
];
