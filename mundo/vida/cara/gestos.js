// Los gestos: que musculos usa cada uno, y cuanto. Los musculos son de tres juegos (ver caras_vivas.py): los 52 de siempre, los modelados a mano (m_) y los huesitos de la cara (b_)
// Van aparte de cara.js porque el panel del editor los nombra, y el panel no carga three.js
const lr = (k, v) => ({ [k + 'Left']: v, [k + 'Right']: v }), ceja = (k, v) => ({ ['m_eyebrows-left-' + k]: v, ['m_eyebrows-right-' + k]: v }), par = (k, v) => ({ ['b_Left' + k]: v, ['b_Right' + k]: v }), boca = (k, v) => ({ ['m_mouth-' + k]: v });
// Una sonrisa es de verdad cuando la hacen tambien los ojos: sube el cachete, y empuja el parpado de abajo. Solo con la boca da miedo
const ojosContentos = (cachete, parpado, entrecierra) => ({ ...par('CheekUp', cachete), ...par('LowerLidUp', parpado), ...lr('eyeSquint', entrecierra) });
export const GESTOS = {
  neutra: { ...boca('corner-puller', .12), ...lr('mouthPress', .08), ...ceja('inner-up', .12) },
  sonrisa: { ...boca('corner-puller', .62), ...ojosContentos(.28, .40, .15), ...ceja('inner-up', .18) },
  risa: { ...boca('corner-puller', .72), ...lr('mouthSmile', .22), jawOpen: .16, ...lr('mouthUpperUp', .62), ...ojosContentos(.38, .50, .30), ...ceja('up', .25), ...ceja('inner-up', .30) },
  sorpresa: { ...ceja('up', .80), ...ceja('inner-up', .85), ...lr('eyeWide', .50), jawOpen: .26, mouthFunnel: .25 },
  enojo: { ...ceja('down', .95), ...par('BrowDown', .45), b_NoseWrinkler: .35, ...boca('compression', .6), ...lr('eyeSquint', .32), ...par('LowerLidUp', .4) },
  tristeza: { ...ceja('inner-up', 1), ...boca('depression', .55), ...lr('eyeBlink', .16), b_lowerLipUp: .3 },
  desconfianza: { 'm_eyebrows-right-up': .8, 'm_eyebrows-left-down': .75, eyeSquintLeft: .55, eyeSquintRight: .28, b_LeftLowerLidUp: .5, b_MouthLeftPullSide: .7, ...boca('compression', .3) },
  miedo: { ...ceja('inner-up', .9), ...ceja('up', .4), ...lr('eyeWide', .55), ...boca('retraction', .5), jawOpen: .05 },
  asco: { 'm_nose-left-elevation': .9, 'm_nose-right-elevation': .9, b_NoseWrinkler: .6, ...lr('mouthUpperUp', .45), ...boca('depression', .35), ...ceja('down', .45), ...par('LowerLidUp', .6), ...lr('eyeSquint', .3) }
};
