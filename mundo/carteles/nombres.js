// Que dice cada cartel. Solo datos: sirve tambien para el mapa. De donde sale cada nombre, en docs/referencias/carteles.md
// Calles con el nombre que tenian de 1769 a 1808. La clave es el eje en mundo/mapa/mapa.js (ESTE_OESTE y NORTE_SUR), en metros
// ancho y alto en metros: tablilla de calle, cartel de edificio, muestra colgada y flecha del campo
export const TAM = { calle: [1.5, .5], lugar: [1.9, .7], cuelga: [1.3, .66], flecha: [1.6, .42] };
export const ESTE_OESTE = { // x del eje: van del rio al campo
  '-862': 'San Andrés', '-732': 'San Bartolomé', '-601': 'del Rosario', '-470': 'Santo Domingo', '-340': 'San Francisco', '-210': 'San Carlos', '-79': 'del Cabildo', '76': 'de las Torres',
  '210': 'de la Piedad', '340': 'de la Merced', '470': 'Santa Lucía', '600': 'San Nicolás', '731': 'Santa Teresa', '862': 'Santiago',
};
export const NORTE_SUR = { // z del eje: el mismo nombre a los dos lados de la calle de las Torres
  '115': 'Santo Cristo', '-15': 'San Martín', '-147.5': 'Santísima Trinidad', '-278': 'San José', '-408.5': 'San Pedro', '-539': 'San Juan', '-669.5': 'San Miguel', '-800': 'San Cosme', '-930.5': 'Monserrat',
};
// [chico, GRANDE, chico]. "de la Piedad" ya trae el "de"
export const calle = n => /^Santísima/.test(n) ? ['Calle de la Santísima', 'TRINIDAD'] : /^de(l| )/.test(n) ? ['Calle ' + n.split(' ').slice(0, -1).join(' '), n.split(' ').at(-1).toUpperCase()] : ['Calle de', n.toUpperCase()];

// Lugares de la ciudad: id en mundo/mapa/mapa.js, hacia donde mira la puerta, y que dice. cuelga: muestra colgada de un hierro. poste: va en un poste, en ese punto. en: el frente donde ponerlo, si en el juego la casa no esta donde dice el mapa. Ortografia de la epoca (quartel, mugeres, virreyna)
export const LUGARES = [
  { id: 'cabildo', hacia: 'E', poste: [-33.6, -149.6], t: ['Casas del', 'CABILDO', 'y Real Cárcel'] },
  { id: 'catedral', hacia: 'S', t: ['Santa Iglesia', 'CATEDRAL'] },
  { id: 'fuerte', hacia: 'O', poste: [12.4, 96.6], t: ['Real Fuerte de', 'S. JUAN BALTASAR'] },
  { id: 'san-ignacio', hacia: 'E', t: ['Iglesia de', 'SAN IGNACIO'] },
  { id: 'colegio', hacia: 'E', t: ['Real Colegio de', 'SAN CARLOS'] },
  { id: 'rancheria', hacia: 'E', t: ['Quartel de la', 'RANCHERÍA'] },
  { id: 'imprenta', hacia: 'O', t: ['Real', 'IMPRENTA', 'de Niños Expósitos'] },
  { id: 'san-francisco', hacia: 'N', t: ['Convento de', 'SAN FRANCISCO'] },
  { id: 'san-roque', hacia: 'O', poste: [-231, 12.5], t: ['Capilla de', 'SAN ROQUE'] },
  { id: 'santo-domingo', hacia: 'N', t: ['Convento de', 'SANTO DOMINGO'] },
  { id: 'merced', hacia: 'O', t: ['Convento de', 'LA MERCED'] },
  { id: 'san-miguel', hacia: 'N', t: ['Iglesia de', 'SAN MIGUEL'] },
  { id: 'san-nicolas', t: ['Iglesia de', 'SAN NICOLÁS'] },
  { id: 'capuchinas', hacia: 'N', t: ['Monasterio de', 'CAPUCHINAS'] },
  { id: 'hospital-mujeres', t: ['Hospital de', 'MUGERES'] },
  { id: 'consulado', hacia: 'O', t: ['Real', 'CONSULADO', 'de Comercio'] },
  { id: 'aduana', hacia: 'N', t: ['Real', 'ADUANA'] },
  { id: 'comedias', hacia: 'E', t: ['Coliseo Provisional', 'COMEDIAS'] },
  { id: 'virreina', hacia: 'E', t: ['Casa de la', 'VIRREYNA', 'Vieja'] },
  { id: 'marco', hacia: 'E', cuelga: 1, t: ['Café de', 'MARCO', 'billar y botillería'] },
  { id: 'tres-reyes', hacia: 'S', en: [81.5, 57], cuelga: 1, t: ['Fonda de los', 'TRES REYES', 'posada y comida'] },
  { id: 'pulperia-plaza', hacia: 'E', cuelga: 1, t: ['Pulpería', 'VINO Y YERBA', 'tabaco, velas y pan'] },
];

// El campo: un poste al borde del camino mas cercano a cada lugar, con una flecha que lo señala. El lugar sale de mundo/mapa/mapa.json por su id (lugares o abiertos), asi que se corre solo si cambia el mapa
export const CAMPO = [
  ['piedad', 'Iglesia de', 'LA PIEDAD'], ['monserrat', 'Plaza de', 'MONSERRAT'], ['monserrat-iglesia', 'Iglesia de', 'MONSERRAT'], ['concepcion', 'Iglesia de', 'LA CONCEPCIÓN'], ['ejercicios', 'Casa de', 'EJERCICIOS'], ['alto', 'Alto de', 'SAN PEDRO'], ['san-telmo', 'Iglesia de', 'SAN TELMO'], ['residencia', 'Hospital de', 'LA RESIDENCIA'], ['betlemitas', 'Hospital de', 'BETLEMITAS'], ['concepcion-plaza', 'Plaza de', 'LA CONCEPCIÓN'], ['plaza-nueva', 'Plaza', 'NUEVA'],
  ['lorea', 'Hueco de', 'LOREA'], ['zamudio', 'Hueco de', 'ZAMUDIO'], ['engracia', 'Hueco de', 'DOÑA ENGRACIA'], ['cabecitas', 'Hueco de', 'LAS CABECITAS'], ['corrales-alto', 'Corrales', 'DEL ALTO'], ['sauces', 'Hueco de', 'LOS SAUCES'],
  ['catalinas', 'Monasterio de', 'LAS CATALINAS'], ['retiro', 'Campo del', 'RETIRO'], ['toros', 'Plaza de', 'TOROS'], ['socorro', 'Iglesia del', 'SOCORRO'], ['recoletos', 'Convento de', 'RECOLETOS'], ['lezama', 'Quinta de', 'GALLEGO'], ['convalecencia', 'Chacra de la', 'CONVALECENCIA'], ['santa-lucia', 'Capilla de', 'SANTA LUCÍA'], ['galvez', 'Puente de', 'GÁLVEZ'], ['burgos', 'Paso de', 'BURGOS'],
  ['miserere', 'Corrales de', 'MISERERE'], ['balvanera', 'Capilla de', 'BALVANERA'], ['gonzalez-varela', 'Pulpería y posada', 'MISERERE'], ['white', 'Quinta que fue de', 'LINIERS'], ['valente', 'Quinta de', 'VALENTE'], ['chacarita', 'Chacarita de los', 'COLEGIALES'],
  ['pulperia-almagro', 'Vino y yerba', 'PULPERÍA'], ['pulperia-flores', 'Vino y yerba', 'PULPERÍA'], ['pulperia-larga', 'Vino y yerba', 'PULPERÍA'], ['horno-1', 'Hornos de', 'LADRILLO'], ['horno-2', 'Horno de', 'LADRILLO'], ['millan', 'Quinta de', 'MILLÁN'], ['casa-flores', 'Chacra de', 'FLORES'], ['plaza-flores', 'San José de', 'FLORES'], ['capilla-flores', 'Capilla de', 'SAN JOSÉ'],
];
// Los postes de los cruces: donde se cruzan dos caminos de mapa.json, y a que lugar (id) va cada flecha
export const CRUCES = [
  { a: 'real-oeste', b: 'tunas', van: [['plaza-mayor', 'A la', 'PLAZA MAYOR'], ['miserere', 'Camino Real a', 'MISERERE'], ['plaza-flores', 'Camino Real a', 'FLORES']] },
  { a: 'chacarita', b: 'tunas', van: [['chacarita', 'Camino a la', 'CHACARITA'], ['recoletos', 'A los', 'RECOLETOS'], ['plaza-mayor', 'A la', 'PLAZA MAYOR']] },
];
