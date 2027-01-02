// Que animales se arman, de que archivo de animaJS sale cada uno y que movimientos se graban. Lo usa animales.mjs. Para sumar un animal alcanza con un renglon en la lista de abajo.
//   glb, key    el archivo de la biblioteca y el nombre del animal adentro
//   pasos       los que avanzan: { nombre nuestro: { acto: el de ellos, dura: segundos por zancada, largo: metros por zancada, n: cuadros que se graban } }
//   quietos     los que se hacen en el lugar: { nombre nuestro: [el de ellos, cuadros por segundo, cuanto dura (16 segundos si no dice)] }
//   nariz       de los perros: pinta de negro el hocico que queda detras de la nariz
//   baja        cuantos segundos tarda en bajar la cabeza para comer (1,7 si no dice)
//   come        las aves que no traen el picoteo: cuanto se inclinan el cuerpo, el cuello y la cabeza para llegar al piso, en radianes
//   hasta       a cuantos metros pasa a la malla de media distancia y a la de lejos. Si no dice, segun lo largo que es
//   partes      piezas que se simplifican aparte, con sus propios triangulos [de cerca, a media distancia, de lejos]. Las patas y la cola son tan finas que, mezcladas con el resto, desaparecian
//   tri         triangulos de cerca, a media distancia y de lejos
//   pruebas     en que movimientos se mide el error al sacar triangulos: los que mas doblan la piel
//   pelada      en las aves, que piezas no llevan plumas ademas de la cabeza y las patas. pinta: cambia el color de los puntos (pieza, [r, g, b], x: hacia adelante)
//   foto        si el modelo trae foto, a que tamaño se guarda. original: guarda tambien la malla entera, para compararla en la pagina
// Los nuestros se llaman igual en todos los animales (quieto, paso, trote...), asi la pagina y el juego los piden sin saber de quien son.

// biblioteca: las tablas de zancadas de animaJS que hacen falta (las pasa animales.mjs, que es el que sabe en que carpeta esta)
export function especies({ trotLength, gallopLength, canidTravel, felineTrotTravel, felineWalk, bankMeasures, canineStride, catTrot, yardBirdGait, animalSpecies }) {
  // ---------- los de casco: las cuentas de gaitFor, en ungulates.js ----------
  const casco = ({ trote, galope, galopito, n = [32, 24, 28] }) => ({
    paso: { acto: 'walk', dura: m => m.period, largo: m => m.stride, n: n[0] }, trote: { acto: 'trot', dura: trote, largo: (m, k) => trotLength(k, m.stride), n: n[1] },
    ...(galopito && { galopito: { acto: 'canter', dura: galopito, largo: m => m.run * .747, n: 28 } }), galope: { acto: 'gallop', dura: galope, largo: (m, k) => gallopLength(k, m.run), n: n[2] } });
  const como = (base, alto, potencia) => m => base * (m.height / alto) ** potencia;
  const equino = casco({ trote: () => .688, galopito: como(.572, 1, .185), galope: como(.465, 1.617, .191) }), mular = casco({ trote: () => .719, galopito: como(.572, 1, .185), galope: como(.465, 1.617, .191) });
  const vacuno = casco({ trote: como(.748, 1.482, .19), galope: como(.476, 1.482, .184), n: [36, 26, 28] }), ternero = casco({ trote: como(.627, .848, .19), galope: como(.408, .848, .184) });
  const ovino = casco({ trote: como(.62, .719, .276), galope: como(.334, .416, .294) }), porcino = casco({ trote: como(.624, .867, .237), galope: m => .283 * (Math.max(m.height, .477) / .477) ** .394 });
  const pasta = { quieto: ['idle', 10], alerta: ['alert', 10], pasta: ['graze', 12], descansa: ['rest', 8] }, rumiante = { ...pasta, rumia: ['ruminate', 15], levanta: ['rise', 15] };

  // ---------- perro, gato y rata ----------
  const reloj = (m, foot) => .33 + .67 * Math.sqrt(-foot / .503), zancada = (acto, n) => ({ acto, dura: (m, k, foot) => canineStride(acto).period * reloj(m, foot), largo: (m, k) => canidTravel(k, acto), n });
  const canino = { paso: zancada('walk', 30), trote: zancada('trot', 24), galope: zancada('run', 26) };
  const felino = { paso: { acto: 'walk', dura: m => .706 * (m.tempo ?? 1), largo: (m, k) => felineWalk[k], n: 30 }, trote: { acto: 'trot', dura: m => catTrot.period * (m.tempo ?? 1), largo: (m, k) => felineTrotTravel(k), n: 22 }, galope: { acto: 'run', dura: m => .393 * (m.tempo ?? 1), largo: (m, k) => felineWalk[k] * 2.174, n: 24 } };
  const roedor = { paso: { acto: 'walk', dura: (m, k) => bankMeasures[k][1], largo: (m, k) => bankMeasures[k][0], n: 20 }, galope: { acto: 'run', dura: (m, k) => bankMeasures[k][1] * .62, largo: (m, k) => bankMeasures[k][2], n: 18 } };

  // ---------- las aves ----------
  // De corral (gamebirds.js): cuantos pasos por segundo y de que largo, segun el alto de la pata. ritmo y tranco son los de su tabla "style"
  const corral = (ritmo, tranco) => ({ paso: { acto: 'walk', dura: (m, k) => 16 / Math.round(16 * (yardBirdGait(k)?.cycleHz ?? .61 + 1.128 * ritmo)), largo: (m, k, foot) => (m.feet[1] - foot) * (.98 + tranco * 1.52), n: 26 } });
  // Las demas (birdSteps, en bird-legs.js). vadea: la garza, que camina en el agua baja
  const camina = vadea => { const pasos = (m, k, foot) => { const L = animalSpecies[k].length, paloma = animalSpecies[k].profile === 'pigeon', alto = m.feet[1] - foot, tranco = alto * (vadea ? .923 : 1.518), r = vadea ? .39 : Math.min(L, .39); return { tranco, hz: Math.round(Math.PI * 2 * r / tranco) * .7 / (Math.PI * 2), paloma }; };
    return { paso: { acto: vadea ? 'wade' : 'ground', dura: (...a) => 1 / pasos(...a).hz, largo: (...a) => pasos(...a).tranco, n: 28 } }; };
  // Volar: se graba dando una vuelta, asi el cuerpo se inclina. vuelta: radio en metros, v: metros por segundo. Dura unos segundos y un numero justo de aletazos
  const vuela = (v, vuelta, segundos, fps) => ({ acto: 'flight', vuela: { v, vuelta, segundos, fps } });

  const FAMILIA = { patas: ['pasta', 'hoza', 'galope', 'revuelca', 'levanta'], perro: ['galope', 'sentado', 'duerme'], ave: ['paso', 'picotea', 'vuela'] }, sculpt = q => 'extras/sculpts/' + q + '.glb', pack = q => 'assets/animals-' + q + '.glb';
  // La europea del modelo tiene capucha marron, pico y patas rojos y lomo gris claro. La de aca, la cocinera, es blanca, de pico y patas amarillos y lomo pizarra
  const cocinera = (pieza, [r, g, b], x) => pieza === 'head' ? r > .2 && g < .15 ? [.80, .46, .03] : r > .03 && r < .2 && g < .06 ? [.86, .86, .84] : [r, g, b] : /feet|shank|tibia/.test(pieza) ? g < .2 ? [.62 * r / .33, .46 * r / .33, .10 * r / .33] : [r, g, b] : /mantle|arm|hand/.test(pieza) ? r > .8 ? [r, g, b] : [r * .18, g * .185, b * .20] : [Math.min(.9, r * .55 + .5), Math.min(.9, g * .5 + .5), Math.min(.88, b * .5 + .49)];
  // El verde tornasolado es del cuello. El modelo lo lleva hasta la panza, y con tan pocos puntos la paloma quedaba con el pecho verde. Y a la sombra, con la luz del cielo, el gris azulado se veia azul marino: se le saca un tercio del color
  const tornasol = (pieza, c) => { if (/feet|shank/.test(pieza)) return c; const [r, g, b] = pieza === 'body' && c[1] > c[0] * 1.15 ? c.map((x, i) => x + ([.115, .125, .155][i] - x) * .8) : c, l = r * .3 + g * .59 + b * .11; return [r, g, b].map(x => x + (l - x) * .34); };
  return {
    caballo: { glb: sculpt('horse'), key: 'horse', pasos: equino, quietos: { ...pasta, revuelca: ['roll', 20], levanta: ['rise', 15] }, tri: [7000, 2200, 500], pruebas: ['pasta', 'galope', 'revuelca'], foto: 1024, original: true },
    toro: { glb: pack('cattle'), key: 'bull', pasos: vacuno, quietos: rumiante, tri: [7000, 2200, 500], pruebas: ['pasta', 'galope', 'levanta'], original: true },
    vaca: { glb: sculpt('cow'), key: 'cow', pasos: vacuno, quietos: rumiante, tri: [7000, 2200, 500], pruebas: ['pasta', 'galope', 'levanta'], foto: 1024 },
    ternero: { glb: pack('cattle'), key: 'calf', pasos: ternero, quietos: rumiante, baja: 1.3, tri: [6000, 1800, 400], pruebas: ['pasta', 'galope', 'levanta'] },
    burro: { glb: pack('equines'), key: 'donkey', pasos: equino, quietos: { ...pasta, revuelca: ['roll', 20], levanta: ['rise', 15] }, tri: [7000, 2200, 500], pruebas: ['pasta', 'galope', 'revuelca'] },
    mula: { glb: pack('paddock'), key: 'mule', pasos: mular, quietos: { ...pasta, revuelca: ['roll', 20], levanta: ['rise', 15] }, tri: [7000, 2200, 500], pruebas: ['pasta', 'galope', 'revuelca'] },
    oveja: { glb: pack('flock'), key: 'sheep', pasos: ovino, quietos: rumiante, baja: 1.3, tri: [6000, 1800, 700], pruebas: ['pasta', 'galope', 'levanta'] },
    oveja_paramo: { glb: pack('pasture'), key: 'heath-sheep', pasos: ovino, quietos: rumiante, baja: 1.3, tri: [6000, 1800, 700], pruebas: ['pasta', 'galope', 'levanta'] },
    oveja_esquilada: { glb: pack('pasture'), key: 'shorn-sheep', pasos: ovino, quietos: rumiante, baja: 1.3, tri: [6000, 1800, 700], pruebas: ['pasta', 'galope', 'levanta'] },
    chancho: { glb: pack('farmyard'), key: 'pig', pasos: porcino, quietos: { quieto: ['idle', 10], alerta: ['alert', 10], hoza: ['root', 12], descansa: ['rest', 8], revuelca: ['wallow', 20], levanta: ['rise', 15] }, baja: 1.3, tri: [6000, 1800, 700], pruebas: ['hoza', 'galope', 'revuelca'] },
    chancho_lanudo: { glb: pack('smallholding'), key: 'mangalica', pasos: porcino, quietos: { quieto: ['idle', 10], alerta: ['alert', 10], hoza: ['root', 12], descansa: ['rest', 8], revuelca: ['wallow', 20], levanta: ['rise', 15] }, baja: 1.3, tri: [6000, 1800, 700], pruebas: ['hoza', 'galope', 'revuelca'] },
    perro: { glb: pack('workingDogs'), key: 'farm-dog', pasos: canino, quietos: { quieto: ['idle', 10], sentado: ['sit', 10], ladra: ['bark', 24, 8], jadea: ['pant', 24, 6], se_rasca: ['groom', 15], duerme: ['sleep', 8] }, nariz: true, tri: [6000, 1800, 400], pruebas: FAMILIA.perro },
    perrito: { glb: pack('workingDogs'), key: 'farm-terrier', pasos: canino, quietos: { quieto: ['idle', 10], sentado: ['sit', 10], ladra: ['bark', 24, 8], jadea: ['pant', 24, 6], se_rasca: ['groom', 15], duerme: ['sleep', 8] }, nariz: true, tri: [5000, 1500, 350], pruebas: FAMILIA.perro },
    gato: { glb: sculpt('domestic-cat'), key: 'domestic-cat', pasos: felino, quietos: { quieto: ['idle', 10], sentado: ['sit', 10], se_lame: ['groom', 20], duerme: ['sleep', 8] }, tri: [5000, 1500, 350], pruebas: FAMILIA.perro, foto: 512 },
    rata: { glb: pack('farmSmall'), key: 'black-rat', pasos: roedor, quietos: { quieto: ['idle', 12], olfatea: ['alert', 15], come: ['forage', 15] }, tri: [2500, 700, 160], pruebas: ['galope', 'come', 'olfatea'] },
    pavo: { ave: true, glb: pack('poultry'), key: 'turkey', pelada: ['neck'], pasos: corral(.49, .25), quietos: { quieto: ['alert', 12], picotea: ['forage', 20], rueda: ['display', 20] }, tri: [6000, 1700, 320], pruebas: ['paso', 'picotea', 'rueda'] },
    pato: { ave: true, glb: pack('farmWater'), key: 'muscovy-duck', pasos: corral(.64, .266), quietos: { quieto: ['alert', 12], picotea: ['forage', 20], nada: ['swim', 15] }, tri: [4500, 1300, 260], pruebas: ['paso', 'picotea', 'nada'] },
    paloma_barrada: { ave: true, glb: pack('streets'), key: 'feral-pigeon', pinta: tornasol, pasos: camina(false), quietos: { quieto: ['ground', 12] }, vuela: vuela(9, 22, 5, 42), come: { cuerpo: .7, cuello: .47, cabeza: -.1 }, hasta: [3.5, 10], partes: [[/^(feet|shank)$/, [300, 120, 44]], [/^tail$/, [160, 60, 16]]], tri: [1800, 700, 190], pruebas: ['paso', 'vuela'] },
    gaviota: { ave: true, glb: pack('riverside'), key: 'black-headed-gull', pinta: cocinera, pasos: camina(false), quietos: { quieto: ['ground', 12] }, vuela: vuela(8, 16, 14, 24), come: { cuerpo: .62, cuello: .5, cabeza: -.1 }, hasta: [6, 16], partes: [[/^(feet|shank)$/, [320, 130, 44]], [/^tail$/, [160, 60, 16]]], tri: [2200, 800, 210], pruebas: ['paso', 'vuela'] },
    garza_mora: { ave: true, glb: pack('riverside'), key: 'grey-heron', pasos: camina(true), quietos: { quieto: ['wade', 12] }, vuela: vuela(8, 24, 14, 24), tri: [5000, 1500, 300], pruebas: ['paso', 'vuela'] },
  };
}
