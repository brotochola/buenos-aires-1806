// JUANA. Vende tortas en la plaza. Es esclava "a jornal": le entrega una suma fija al amo y lo que sobra es de ella.
// Quiere comprar su libertad. Es un personaje inventado, pero el reclamo existía: el amo pedía de más y el Defensor de Pobres hacía tasar.
EXTERNAL dia()
EXTERNAL veces()
EXTERNAL momento()
EXTERNAL sabe(dato)
EXTERNAL dias(dato)
EXTERNAL aprende(dato)
EXTERNAL conoce(quien)
VAR confianza = 0
-> DONE

=== hola ===
{
- veces() == 0: -> primera
- sabe("juana_libre"): Mire quién viene. ¿Una torta? Hoy invito yo. -> charla
- dias("acuerdo") >= 1: -> libre
- dias("juana_defensor") >= 1 && not tramite: -> tramite
}
{momento():
- 0: Llegó temprano. Todavía estoy acomodando la canasta.
- 1: {confianza > 1: Ahí está mi forastero. Hoy salieron doradas.|Otra vez por acá. ¿Ahora sí me compra?}
- 2: Camine conmigo, que si me quedo quieta no vendo.
- else: ¿Usted no duerme? Yo tampoco. Me falta juntar lo de hoy.
}
-> charla

=== primera ===
¡Tortas! ¡Tortitas de grasa, calientes!
Usted no es de acá. Mira la Recova como si se le fuera a caer encima.
-> charla

=== charla ===
* [¿Tanto se me nota?]
    En las botas. Las de acá ya vienen con barro de fábrica.
    ~ confianza++
    -> charla
* [¿Cómo se llama?]
    Juana. A secas. El apellido que me dieron es el del amo, y ése no lo pienso cargar toda la vida. #nombre #nota:Vende tortas en la plaza. No usa el apellido del amo.
    -> charla
* [Deme una torta.]
    Medio real. Y le aviso: después de ésta, las de su madre le van a saber a poco.
    ~ confianza++
    Coma acá, que quiero verle la cara.
    -> charla
* {veces() > 0 || confianza > 0} [¿Para quién vende?]
    Para mí y para don Anselmo Arrieta. Él pone el derecho, yo pongo las piernas.
    Le entrego dos reales por día, venda o no venda. Lo que sobra es mío.
    Y lo que es mío está enterrado en un lugar que no le voy a decir. #nota:Es esclava de don Anselmo Arrieta. Le paga dos reales por día y guarda lo que sobra.
    -> charla
* {confianza > 1} [¿Y para qué junta?]
    -> para_que
* {sabe("juana_precio") && sabe("defensor") && not sabe("juana_defensor")} [Hay un funcionario que puede fijar su precio: el Defensor de Pobres.]
    -> le_cuento
* {sabe("juana_precio") && conoce("anselmo") && not sabe("acuerdo") && not sabe("defensor")} [Hablé con don Anselmo.]
    ¿Y? No me diga nada. Le habló del precio del trigo, de Cádiz y de lo mucho que sufre.
    A ese hombre no se lo convence con lástima. Tiene la lástima tasada.
    -> charla
* {sabe("recado")} [¿Le tiene confianza a Ramón, el de las carretas?]
    Ramón habla poco y cumple. En esta plaza eso vale más que un marqués.
    -> charla
* {dia() < -1} [¿Qué dice la gente de los ingleses?]
    Que vienen, que no vienen, que son cien. Mientras corren me compran. El miedo da hambre.
    -> charla
* {dia() >= -1} [¿Qué dice la gente de los ingleses?]
    El primer día hubo quien bailó. Nos dijeron que venían a soltarnos.
    Al otro día el general mandó avisar que no, que cada cual siguiera con su amo.
    Ahí entendí: cambian la bandera, no el dueño. #nota:Dice que los ingleses no liberaron a los esclavos.
    ~ confianza++
    -> charla
* {confianza > 1} [¿De dónde es usted?]
    Nací acá, en la calle de San Francisco. Mi madre vino de Benguela, en un barco del que nunca quiso hablar.
    Me enseñó a hacer masa y a contar. Lo segundo sin que nadie se enterara.
    -> charla
+ [{momento() == 3: ¿No se va a dormir?|¿Qué tiene que hacer hoy?}]
    {momento():
    - 0: Primero, que se enfríen un poco. Después, frente a los puestos, antes de que lleguen las otras.
    - 1: Vender hasta que se vacíe la canasta. A la tarde camino la plaza, que la gente vuelve con hambre.
    - 2: Dar la vuelta hasta que caiga el sol. De noche me encuentra bajo el arco.
    - else: Cuando pase el último borracho. Los borrachos no regatean.
    }
    -> charla
+ [{veces() == 0: Me tengo que ir.|La dejo trabajar.} #chau]
    {&Vaya. Y si vuelve, vuelva con hambre.|Vaya con Dios, que yo me quedo con las tortas.|Acá me encuentra. No es que tenga muchos lados a donde ir.}
    -> DONE

=== para_que ===
Para comprar a una mujer. #nota:Junta plata para comprar su propia libertad.
A mí.
~ confianza++
* [¿Cuánto le falta?]
    Tengo ciento noventa pesos. A él le costé doscientos ochenta.
    El mes pasado le pregunté por cuánto me firmaba la carta. Me dijo que cuatrocientos.
    Cada torta que vendo, valgo más. Es el único negocio donde trabajar te aleja. #nota:Tiene 190 pesos. Don Anselmo le pide 400 por su libertad, y le había costado 280.
    ~ aprende("juana_precio")
    * * [¿Puede hacer eso?]
        Es el amo. ¿Quién le va a decir que no?
        Pregúntele a la vieja Tomasa, la que vende en el piso, acá al lado. Ella pudo. A mí nunca me quiso decir cómo. #nota:Me mandó a hablar con Tomasa, que vende sentada cerca de ella. #dato:tomasa_pista
        -> charla
    * * [Voy a ver qué puedo averiguar.]
        Averigüe. Pero no prometa. Las promesas me las cobran a mí.
        La vieja Tomasa, la que vende en el piso, compró la suya. Empiece por ahí. #nota:Me mandó a hablar con Tomasa, que vende sentada cerca de ella. #dato:tomasa_pista
        -> charla
* [Perdón. No quise meterme.]
    No se disculpe. Es la primera vez que alguien pregunta y no se ríe.
    -> charla

=== le_cuento ===
¿El Defensor de quién?
* [De Pobres. Manda tasar, y el amo tiene que aceptar esa cifra.]
    ~ aprende("juana_defensor")
    O sea que no valgo lo que él dice. Valgo lo que diga un papel.
    No sé si reírme o tirarle la canasta.
    Mañana dejo las tortas con Tomasa y voy. ¿Usted sabe escribir? No, deje. Yo sé contar, que es lo que hace falta. #nota:Le conté del Defensor de Pobres. Va a ir mañana.
    ~ confianza = confianza + 2
    -> charla

=== tramite ===
¡Fui!
Me tuvo parada dos horas y me habló como si fuera sorda. Pero escribió.
Doscientos cincuenta, dijo el tasador. Doscientos cincuenta y ni un real más. #nota:La tasaron en 250 pesos. Falta que don Anselmo firme.
~ aprende("tasada")
* [Le faltan sesenta.]
    Sesenta y su firma. Los sesenta los hago yo, de a medio real.
    La firma está ahí parada, con chaleco de seda. Si a usted lo escucha, háblele. #nota:Le faltan 60 pesos y la firma de don Anselmo. Me pidió que le hable.
    -> charla

=== libre ===
~ aprende("juana_libre")
Firmó.
Ayer, delante del escribano. Con una cara, el pobre, como si le sacaran una muela.
Aceptó lo que tengo y el resto en dos años. Puso el papel sobre la mesa y no me miró. #nota:¡Don Anselmo firmó! Juana es libre. Le termina de pagar en dos años.
* [¿Y ahora qué va a hacer?]
    Vender tortas. ¿Qué se cree?
    Pero hoy, por primera vez, las que sobran me las como yo.
* [Se lo ganó usted sola.]
    Sola no. Pero casi. Y ese casi es suyo.
-
    Me puse apellido, ¿sabe? Benguela. Como mi madre. Juana Benguela.
    Suena a alguien. #nota:Ahora se llama Juana Benguela.
    -> charla
