// LA GENTE DE LA PULPERÍA, de noche. Uno por nudo: pulpero, payador, naipes1, naipes2, naipes3, acodado y escucha.
// Lo que preguntan todos (nombre, chismes, ingleses, irse) está en "comunes". Los datos salen de referencias/pulperia.md.
// Hay un hilo que los une: al mazo le falta el siete de oros. Datos: falta_carta -> tiene_carta -> carta_devuelta.
EXTERNAL ocupada()
EXTERNAL veces()
EXTERNAL momento()
EXTERNAL conoce(quien)
EXTERNAL sabe(dato)
EXTERNAL aprende(dato)
VAR quien = ""
VAR saludo = ""
VAR nombre = ""
VAR dice_nombre = ""
VAR oficio = ""
VAR oficio2 = ""
VAR tarea = ""
VAR rumor = ""
VAR rumor_id = ""
VAR ingleses = ""
VAR origen = ""
VAR adios = ""
VAR recuerdo = ""
VAR desconfia = false
VAR busca_juana = ""
VAR busca_ramon = ""
VAR busca_anselmo = ""
-> DONE

=== hola ===
{saludo}
{quien:
- "pulpero": -> pulpero
- "payador": -> payador
- "naipes1": -> naipes1
- "naipes2": -> naipes2
- "naipes3": -> naipes3
- "acodado": -> acodado
- else: -> escucha
}

=== comunes(-> vuelta) ===
* [¿Cómo se llama?]
    {dice_nombre} #nombre #nota:oficio
    -> vuelta
* [¿Qué piensa de los ingleses?]
    {ingleses}
    -> vuelta
+ (chisme) {rumor != ""} [{chisme > 0: ¿Y qué más se dice?|¿Qué se cuenta por acá?}]
    {rumor} #rumor
    -> vuelta
+ [{veces() % 2 == 0: Buenas noches.|Lo dejo tranquilo.} #chau]
    {adios}
    -> DONE

=== pulpero ===
<- temas
<- comunes(-> pulpero)
-> DONE
= temas
* (vende) [¿Qué se vende acá?]
    Aguardiente, carlón, yerba, velas, jabón, ponchos, loza, naipes y cuerdas de guitarra.
    Cuatrocientas cosas. Vienen todos por la misma.
    -> pulpero
* [Sírvame algo.]
    La primera la convida la casa. La jarra da la vuelta y toma el que está. Usted está.
    ** [Tomar un trago.]
        Así me gusta. No pregunte de dónde es la caña y ella no le pregunta a usted. #nota:Me convidó una caña.
        ~ aprende("cana")
        -> pulpero
    ** [Gracias, no tomo.]
        Acá decirle que no a la jarra es una ofensa. Se lo perdono por forastero. La próxima, moje los labios y mienta. #nota:Le rechacé la jarra. Lo tomó como ofensa.
        ~ aprende("desaire")
        -> pulpero
* (fia) [¿Fía?]
    Lo que no hago es otra cosa. Mire el libro: ése debe, ése debe, y ése debe lo de su padre.
    Si me pagaran todos juntos, cerraba. Por eso no me pagan: me cuidan.
    -> pulpero
* {fia} [¿Y esas cosas en el estante de atrás?]
    Prendas. El que no tiene plata deja algo. Dos ponchos, una pollera, un rosario.
    El rosario va por la cuarta vez. La dueña reza cuando lo recupera, y así le va. #nota:Guarda prendas de los que no pueden pagar.
    -> pulpero
* {vende} [¿La guitarra es suya?]
    De la casa. Cuando oscurece la pongo a dar vueltas y se queda con el que menos mal toca.
    Con música la gente toma más despacio. Pero toma más rato.
    -> pulpero
* {sabe("falta_carta") && not sabe("tiene_carta")} [A la mesa le falta una carta.]
    El mazo lo vendí entero, cuarenta. Después ya no me hago cargo. Barrí y no apareció.
    Lo que se cae al piso, acá, lo levanta el que está más cerca del mostrador.
    -> pulpero
* {tarea != "" } [¿Hasta qué hora está abierto?]
    {tarea}
    -> pulpero

=== payador ===
<- temas
<- comunes(-> payador)
-> DONE
= temas
* [¿Qué está tocando?]
    Un yaraví. Bajó del Perú con las mulas. Son todos el mismo: ella se va, él se queda, y la guitarra le da la razón a ella. #nota:Toca yaravíes, que son tristes y vienen del Perú.
    -> payador
* [¿No canta?]
    Si canto, tengo que ponerle letra. {ocupada(): Y con las patrullas afuera, la letra sale cara.|Y la letra, a esta hora, siempre es sobre alguien que está sentado acá.}
    -> payador
* {ocupada()} [¿Sabe la copla de Sobremonte?]
    Bajito, y no la oyó de mí. "Al primer cañonazo de los valientes, disparó Sobremonte con sus parientes."
    ** [¿La escribió usted?]
        ¿Yo? No sé escribir. Es la mejor coartada de Buenos Aires. #nota:Sabe la copla de Sobremonte. Dice que no la escribió.
        -> payador
    ** [Rima bien.]
        Rima sola. Lo difícil era el Virrey, y ése ya vino hecho.
        -> payador
* [¿Es difícil la guitarra?]
    Doce cuerdas, de a pares. Siempre hay una desafinada. Si no la encuentra, es que está al lado de usted.
    -> payador
* {sabe("falta_carta") && not sabe("tiene_carta")} [¿Vio una carta en el piso?]
    Vi una bota encima de una carta. De la bota para arriba no miré: estaba en la parte linda.
    La bota se fue para el mostrador.
    -> payador
* {sabe("carta_devuelta")} [Apareció el siete de oros.]
    Lo oí. Paré un compás. Es lo más que paro por nadie.
    -> payador

=== naipes1 ===
<- temas
<- comunes(-> naipes1)
-> DONE
= temas
* {not sabe("falta_carta")} [¿Quién gana?]
    -> pierde
* {sabe("tiene_carta") && not sabe("carta_devuelta")} [¿Este siete de oros es suyo?]
    -> devuelve
* [¿A qué juegan?]
    Empezamos a una cosa y vamos por otra. Las reglas las pone el que pierde, para que no se vaya.
    -> naipes1
* [¿Puedo jugar?]
    Somos tres y una sospecha. No entra nadie más.
    -> naipes1
* {sabe("falta_carta") && not sabe("tiene_carta")} [¿Dónde la vieron por última vez?]
    En mi mano, hace tres noches. Desde entonces pierdo. Pregunte por ahí, que a mí ya no me contesta nadie.
    -> naipes1
* {sabe("carta_devuelta")} [¿Mejoró la suerte?]
    No. Pero ahora pierdo con el mazo completo. Es otra dignidad.
    -> naipes1
= pierde
Yo no. Y hay motivo: al mazo le falta el siete de oros. Lo conté tres veces. Dos dieron treinta y nueve.
¿Y la otra? La otra ya había tomado. Si lo encuentra, me avisa a mí. A ellos no. #nota:Al mazo de la pulpería le falta el siete de oros.
~ aprende("falta_carta")
-> naipes1
= devuelve
¡El siete de oros! ¿Y esta marca redonda? Es de un vaso. No me diga de quién, que lo tengo que saludar igual.
Entonces lo de anoche no vale. Ni lo de anteanoche. ¡Señores, se cuenta todo de nuevo! #nota:Le devolví el siete de oros. Quiere contar todo de nuevo.
~ aprende("carta_devuelta")
-> naipes1

=== naipes2 ===
<- temas
<- comunes(-> naipes2)
-> DONE
= temas
* {not sabe("carta_devuelta")} [¿Va ganando?]
    Tres noches seguidas. Dicen que es suerte. Yo digo que es no hablar mientras juego. ¿Me entiende?
    -> naipes2
* {sabe("falta_carta") && not sabe("tiene_carta")} [Dicen que falta el siete de oros.]
    Dice él, que pierde. El que gana nunca cuenta el mazo.
    Y no me revise el poncho. Ya me lo revisaron.
    -> naipes2
* {sabe("carta_devuelta")} [Apareció la carta.]
    Sí, lo felicito. Me costó seis reales, su honradez. La próxima vez que encuentre algo, déjelo donde está. #nota:Perdió seis reales porque devolví la carta.
    -> naipes2
* [¿Qué apuestan?]
    Reales, si hay. Si no, tabaco. Una vez me llevé una espuela. Una sola. Hace un año que busco al de la otra.
    -> naipes2
* [¿Hoy no duerme en el campo?]
    Con la noche así, el caballo sabe volver y yo no. Espero a que aclare y lo sigo.
    -> naipes2

=== naipes3 ===
<- temas
<- comunes(-> naipes3)
-> DONE
= temas
* [¿De qué trabaja?]
    Salgo a jornal. Mi amo me alquila: cargo, blanqueo, acarreo. A la noche le llevo lo que él dijo, y lo que pasa de ahí es mío. #nota:Es esclavo y sale a jornal. Lo que sobra es de él.
    ** [¿Y lo juega?]
        Un real por noche, ni uno más. El resto lo guarda alguien que no juega. Tengo un precio, ¿sabe? Y lo voy a pagar yo. #nota:Junta para comprar su libertad.
        -> naipes3
    ** [¿Le alcanza?]
        Hay días que sobra y días que falta. Al amo, los que faltan le parecen más.
        -> naipes3
* {sabe("falta_carta") && not sabe("tiene_carta")} [¿Usted sabe quién tiene la carta?]
    Claro que sé. Pero a mí nadie me preguntó, y si digo algo sin que me pregunten, la tenía yo.
    Ahora preguntó usted. Fíjese debajo del vaso del que está acodado. Yo no miré para allá. #nota:Me dijo que mire debajo del vaso del que está acodado.
    ~ aprende("pista_vaso")
    -> naipes3
* {sabe("carta_devuelta")} [Tenía razón: estaba debajo del vaso.]
    No sé de qué me habla. Pero gracias.
    -> naipes3
* [¿Lo dejan entrar sin problema?]
    El pulpero mira la moneda, no la mano. Los de la {ocupada(): patrulla|ronda} miran la mano. Por eso me siento de espaldas a la puerta.
    -> naipes3

=== acodado ===
<- temas
<- comunes(-> acodado)
-> DONE
= temas
* {sabe("pista_vaso") && not sabe("tiene_carta")} [¿Me deja ver qué hay debajo del vaso?]
    ¿Esto? Estaba en el piso. El mostrador baila y el vaso se me iba. Con esto no baila más.
    ¿Es de ellos? Llévesela. Total, el que baila ahora soy yo. #nota:Usaba el siete de oros de posavasos. Me lo dio.
    ~ aprende("tiene_carta")
    -> acodado
* {sabe("falta_carta") && not sabe("pista_vaso") && not sabe("tiene_carta")} [¿No vio una carta tirada?]
    Vi muchas cosas en el piso esta noche. Una era yo.
    -> acodado
* [¿Espera a alguien?]
    A mi mujer. Viene a buscarme. Por eso me puse de este lado, que no se ve desde la calle.
    -> acodado
* [¿Cuántas lleva?]
    Dos. O una muy larga.
    -> acodado
* [¿No se cansa de estar parado?]
    Sentarme me siento. El asunto es después. El mostrador, en cambio, lo acompaña a uno hasta el final. #nota:No se sienta porque después no se levanta.
    -> acodado

=== escucha ===
<- temas
<- comunes(-> escucha)
-> DONE
= temas
* [¿Le gusta la música?]
    ¿Cuál música? Ah, sí. Muy linda.
    -> escucha
* [¿Qué escucha, entonces?]
    Lo que se dice entre una canción y otra. Usted no sabe lo que habla la gente cuando cree que el de al lado está triste. #nota:No escucha la música: escucha a la gente.
    ** [¿Para quién escucha?]
        Para mí. Todavía no encontré quién lo compre. ¿Le interesa?
        -> escucha
    ** [No le pregunté nada.]
        Eso mismo digo yo cuando me preguntan. Nos vamos a entender.
        -> escucha
* {sabe("recado")} [¿Escuchó hablar de una yunta?]
    De una yunta, no. De dos hombres que hablan mucho de bueyes y no tienen ninguno, sí. Baje la voz.
    -> escucha
* {sabe("falta_carta") && not sabe("tiene_carta")} [¿Oyó algo de una carta perdida?]
    De un naipe, sí. Pascual sabe. Pero hay que preguntarle, porque solo no va a hablar. Y hace bien.
    -> escucha
* [¿Qué dijeron de mí?]
    Que es {ocupada(): inglés|portugués}, que es contrabandista y que no sabe caminar. Ganó lo tercero.
    -> escucha
