// En que casa va cada negocio. lugares.json sale de repartir.mjs: [x, z, rubro, letrero, quien], con el x y el z de la casa en mapa.json
// Lo que necesitan todos los que arman la ciudad (ciudad.js, el hilo de las manzanas, los carteles) es que la casa diga su tienda
export function conTiendas(mapa, lugares) { const C = new Map(mapa.casas.map(c => [c.p[0] + ',' + c.p[1], c])); for (const [x, z, tienda, letrero] of lugares) { const c = C.get(x + ',' + z); if (!c) { console.warn('negocio sin casa:', x, z, tienda); continue; } c.tienda = tienda; c.letrero = letrero; } return mapa; }
