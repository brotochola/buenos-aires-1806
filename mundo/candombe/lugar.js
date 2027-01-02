// Donde esta el candombe y quien es cada uno. No usa nada del dibujo: lo leen tambien los que plantan (mundo/oeste/campo.js) y la fisica (mundo/oeste/choques.js).
// El fondo de la casa de Salta entre Chile y Mexico, que el plano de 1800 ya traia con durazneros. El documento de 1802 describe una "casa y sitio del tango" asi, pero no dice en que lote: es supuesto (docs/referencias/candombe.md)
export const LUGAR = { x: -766, z: -1088.5, g: Math.PI, claro: 11 }; // g: hacia donde miran los que tocan. La casa les queda atras. claro: hasta donde la tierra esta pelada, medido desde el medio de la rueda
// [tambor, a lo largo del banco, hacia adelante, giro, color de camisa, color de pantalon]
export const TOCAN = [['macu', 1.75, .55, -.55, 1, 0], ['llamador', .32, 0, .06, 0, 2], ['repicador', -.72, 0, .16, 2, 1]];
// las dos parejas: [quien, el medio de la pareja, [a cuanto, vueltas por cada vuelta de la musica], de que lado, colores]
export const BAILAN = [['negra', [.15, 3.1], [.62, 1], 0, 1, 1], ['negro', [.15, 3.1], [.62, 1], 1, 3, 1], ['negra', [-2.5, 2.6], [.60, -1], .3, 3, 3], ['negro', [-2.5, 2.6], [.60, -1], 1.3, 2, 0]];
export const MIRAN = [['negra', 'Candombe_Jarra', 2.9, 3.4, 0, 2, 0], ['negro', 'Candombe_Mece', 2.3, 4.7, 1, 2, 4], ['negra', 'Candombe_Mece', .9, 5.5, 2, 4, 2], ['negro', 'Candombe_Jarra', -.5, 5.7, 0, 1, 6], ['negra', 'Candombe_Jarra', -2.1, 5.2, 4, 0, 3], ['negro', 'Candombe_Mece', -4.5, 3.3, 2, 2, 1]];
export const FOGON = [3.4, 1.2]; // a un costado: al calor se templan los cueros
export const enSitio = (a, b) => [LUGAR.x + Math.cos(LUGAR.g) * a + Math.sin(LUGAR.g) * b, LUGAR.z - Math.sin(LUGAR.g) * a + Math.cos(LUGAR.g) * b];
const M = enSitio(0, 2.6); export const enYarda = (x, z, mas = 0) => (x - M[0]) ** 2 + (z - M[1]) ** 2 < (LUGAR.claro + mas) ** 2; // ahi no hay pasto ni frutales, ni pasa nadie
