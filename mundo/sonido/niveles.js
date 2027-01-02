// A que volumen suena cada uno, y hasta donde llega: [volumen, metros hasta los que suena entero, metros desde los que no se oye, cuanto cambia el tono de una vez a otra].
// Son a ojo (SUPUESTO), con dos reglas: lo que de verdad es fuerte llega mas lejos, y el ruido del motor de un auto no existia, asi que de lejos se oia mucho mas que ahora.
const GOLPE = [.7, 2, 45, .05], VUELTA = [.6, 2, 45, .02], CAMA = [.5, 1, 1, 0];
const N = {
  viento_campo: [.45], viento_ciudad: [.25], viento_altura: [.6], rafaga: [.5, 20, 200, .1], hojas: [.35, 5, 45], pastizal: [.3, 4, 30], bandera: [.5, 4, 60], toldo: [.35, 2, 30, .1],
  rio_orilla: [.55, 8, 160], rio_sudestada: [.8, 14, 260], arroyo: [.45, 3, 45], laguna: [.3, 3, 30], agua_paso: [.5, 2, 30, .1], agua_cuerpo: [.5, 2, 25], gota: [.35, 2, 40, .15], aljibe: [.5, 2, 40], agua_cae: [.45, 1.5, 25, .08],
  hornero: [.7, 8, 130, .03], chingolo: [.5, 5, 80, .03], benteveo: [.7, 8, 130, .03], zorzal: [.6, 8, 120, .02], cotorra: [.7, 8, 140, .04], tero: [.9, 12, 220, .03], chimango: [.6, 10, 180, .04], lechucita: [.5, 6, 110, .03], lechuza: [.6, 6, 110, .04], gaviota: [.7, 10, 180, .06], paloma: [.35, 2.5, 30, .05], paloma_vuela: [.5, 3, 45, .08], garza: [.5, 5, 90, .05],
  ranita: [.3, 3, 50], mosca: [.2, .8, 6], rata: [.3, 1, 12, .1],
  gallo: [.9, 12, 400, .05], gallina: [.45, 2, 45, .08], gallina_susto: [.7, 3, 70, .08], pavo: [.6, 3, 80, .06], pato: [.6, 3, 70, .06], perro: [.9, 7, 220, .12], perro_lejos: [.35, 60, 600, .05], 'perro_gruñe': [.4, 1, 14, .08], chancho: [.55, 2.5, 50, .1], oveja: [.6, 4, 110, .1], vaca: [.8, 8, 300, .08], toro: [.95, 10, 400, .06], ternero: [.7, 6, 200, .06], pasta: [.3, .8, 10, .08],
  casco_tierra: [.45, 2, 45, .08], casco_piedra: [.6, 3, 90, .06], casco_agua: [.5, 2, 45, .08], relincho: [.85, 8, 260, .06], resoplido: [.5, 1.5, 25, .08], apero: [.25, 1, 14, .1], rebuzno: [.9, 8, 320, .05], 'pezuña': [.4, 1.5, 28, .1],
  eje: [.8, 6, 240, .04], rueda_tierra: [.5, 3, 60], rueda_piedra: [.7, 4, 120], rueda_vado: [.6, 4, 70], puente: [.7, 4, 110], carga: [.5, 2, 40, .1],
  paso_tierra: [.35, 1.5, 22, .07], paso_barro: [.35, 1.5, 22, .08], paso_piedra: [.4, 1.5, 32, .06], paso_madera: [.45, 1.5, 30, .06], paso_pasto: [.3, 1.5, 18, .08], descalzo: [.18, 1, 12, .1], espuela: [.3, 1.2, 22, .06], salto: [.5, 2, 25, .06], ropa: [.15, .8, 6, .1],
  campana_cabildo: [1, 30, 900, 0], campana_grande: [1, 40, 1500, 0], campana_chica: [.9, 20, 700, 0], repique: [.4, 150, 1500, .01], cencerro: [.4, 2, 90, .05], aguatero: [.45, 3, 90, .03],
  mercado_gente: [.5], monedas: [.35, 1, 12, .05], canasto: [.25, 1, 12, .08], cajon: [.5, 2, 40, .1], aves_atadas: [.4, 2, 35], cuchilla: [.5, 2, 40, .08], escoba: [.35, 2, 30, .06],
  yunque: [.9, 8, 320, .02], carpintero: [.6, 4, 110, .05], 'leña': [.75, 5, 180, .06], mortero: [.55, 3, 80, .04], lavandera: [.6, 4, 120, .08], telar: [.4, 2, 25], pluma: [.25, .8, 7, .05],
  fogon: [.55, 2, 35], brasero: [.3, 1, 12], llama: [.3, 1, 12], fritura: [.35, 1.2, 15],
  pulperia_gente: [.55, 4, 50], guitarra: [.7, 3, 60, 0], vaso: [.35, 1.2, 18, .08], servir: [.35, 1, 12, .05], naipes: [.3, 1, 12, .06], banco: [.45, 1.5, 22, .08], mate: [.25, .8, 7, .05],
  porton: [.7, 3, 90, .05], bisagra: [.4, 2, 40, .08], reja: [.6, 3, 70, .05], cerrojo: [.45, 1.5, 25, .04], golpea: [.7, 3, 70, .03], casco_barco: [.5, 5, 90], bote: [.5, 4, 90], soga_barco: [.4, 3, 50, .08],
  taba_cae: [.4, 1.5, 22, .08], lazo_gira: [.4, 2, 40, .05], lazo_tira: [.5, 2, 45, .05], rebenque: [.6, 3, 80, .06], tunel: [.5], cuarto: [.25], cadena: [.5, 2, 45, .06], reloj: [.5, 3, 40], calle_gente: [.35], tos: [.45, 1.5, 25, .08], chifla: [.7, 5, 140, .05], chicos: [.4, 20, 200], pregon: [.7, 5, 130, .03], candombe: [1, 7, 330, 0], 'cañon': [1, 100, 3000, .03], tambor: [.8, 10, 350], fusil: [.45, 1.5, 25, .06],
  mapa_abre: [.5], marca: [.4], hoja: [.4] };
export const nivel = s => { const b = s.forma === 'cama' ? CAMA : s.forma === 'vuelta' ? VUELTA : GOLPE, n = N[s.id] || []; return b.map((v, i) => n[i] ?? v); };
