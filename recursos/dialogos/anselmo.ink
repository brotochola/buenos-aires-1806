// DON ANSELMO ARRIETA. Comerciante de Cádiz. El comercio libre de los ingleses lo arruina. En secreto pone plata para echarlos.
EXTERNAL ocupada()
EXTERNAL veces()
EXTERNAL momento()
EXTERNAL sabe(dato)
EXTERNAL dias(dato)
EXTERNAL aprende(dato)
EXTERNAL conoce(quien)
VAR trato = 0
-> DONE

=== hola ===
{
- veces() == 0: ¿Lo conozco? No. Me acordaría de haberle prestado algo.
- dias("acuerdo") >= 0: Usted. Me ha salido usted caro, ¿sabe?
- sabe("recado_dado"): Baje la voz y sonría, como si habláramos del tiempo.
- momento() == 0: Camino hasta la Catedral antes de abrir. Es la única hora en que nadie me pide fiado.
- else: {~Sea breve. El tiempo es plata, y hoy no entra ninguna de las dos.|Otra vez. ¿No tiene usted ocupación conocida?}
}
-> charla

=== charla ===
* [¿Con quién tengo el gusto?]
    Anselmo Arrieta, del comercio de Cádiz. Paños, hierro, y vino cuando el mar lo permite. #nombre #nota:Comerciante de Cádiz: paños, hierro y vino.
    ~ trato++
    -> charla
* [Lindo chaleco.]
    Seda de Valencia. {ocupada(): El último que entró antes de que estos señores abrieran el puerto a cualquiera.|El último que entró. Con la guerra, la seda viaja menos que los rumores.}
    ~ trato++
    -> charla
* [¿Cómo van los negocios?]
    {ocupada():
        ¿Negocios? Los ingleses han bajado los derechos y han llenado la ciudad de telas baratas.
        Treinta años comprándole a Cádiz, y ahora cualquier marinero vende percal en una esquina.
        A mí no me venció un ejército. Me venció una liquidación. #nota:El comercio libre de los ingleses lo está fundiendo.
    - else:
        Tengo un barco que salió de Cádiz en enero, con mis paños. O se demoró, o lo usan de alfombra en Londres.
        Rezo por él todas las noches. Por el barco. El capitán está asegurado. #nota:Espera un barco de Cádiz con sus paños. Salió en enero.
    }
    ~ trato++
    -> charla
* {sabe("recado") && not sabe("recado_dado")} [Ramón le manda decir que la yunta está lista.]
    -> el_recado
* {sabe("juana_precio") && not sabe("tasada")} [Me hablaron de una vendedora suya. Juana.]
    ¿Le vendió algo en mal estado?
    -> sobre_juana
* {sabe("tasada") && not sabe("acuerdo")} [A Juana la tasaron en doscientos cincuenta.]
    -> la_firma
* {la_firma.dura && sabe("recado_dado") && not sabe("acuerdo")} [Sobre la firma de Juana, don Anselmo…]
    -> favor
* {sabe("recado_dado")} [¿Por qué arriesga su plata en esto?]
    Porque un hombre que sólo cuida su plata termina sin las dos cosas: sin plata y sin nada que contar.
    Y porque los odio. Eso también ayuda. #nota:Puso plata en secreto para echar a los ingleses.
    -> charla
+ [{momento() == 2: ¿Descansando?|¿Qué lo trae por la plaza?}]
    {momento():
    - 0: Misa primero, cuentas después. A media mañana me encuentra bajo la Recova, donde se cierran los tratos.
    - 1: Se compra, se vende, se mira quién saluda a quién. Hoy lo último es lo que más rinde.
    - else: Oigo. A esta hora la gente se afloja y dice cuánto pagó de verdad. De noche no salgo: {ocupada(): con patrullas en la calle|con una bolsa encima}, un comerciante duerme en su casa.
    }
    -> charla
+ [Me tengo que ir. #chau]
    {&Vaya usted con Dios. Y si trae noticias, tráigalas en voz baja.|Beso a usted la mano.|Que le vaya bien. Y pague siempre al contado.}
    -> DONE

=== sobre_juana ===
* [Dice que le pide cuatrocientos pesos por su libertad.]
    Y es barata. ¿Usted probó esas tortas?
    Me entrega dos reales todos los días del año, sin faltar uno. ¿Quién vende la gallina que pone?
    * * [Le costó doscientos ochenta.]
        Veo que ella lleva mis libros mejor que yo.
        No es crueldad, señor. Es aritmética. #nota:No quiere soltar a Juana: le deja dos reales por día.
        -> charla
    * * [No es una gallina.]
        …No. No lo es.
        Pero no se le ocurra decirme eso delante de mi contador. #nota:No quiere soltar a Juana: le deja dos reales por día. Pero algo le pesa.
        ~ trato++
        -> charla
* [No, nada. Muy ricas las tortas.]
    Lo sé. Las cobro.
    -> charla

=== la_firma ===
¿La tasaron? ¿Quién la mandó a…?
Usted. Fue usted.
- (dura) {ocupada():
        Un papel del Cabildo. Bajo gobierno inglés. ¿Y qué valor tiene hoy un papel del Cabildo? Que espere. #nota:Se niega a firmar. Dice que un papel del Cabildo no vale nada con los ingleses mandando.
    - else:
        Un papel del Cabildo. El Cabildo me debe a mí cuarenta varas de paño. Cuando me paguen, leo sus papeles. Que espere. #nota:Se niega a firmar. Dice que el Cabildo le debe plata a él.
    }
* {sabe("recado_dado")} [El mismo que el de sus conjurados. O valen los dos, o ninguno.]
    -> favor
* [Tiene que aceptar ese precio.]
    ¿Tengo? Señor mío, a mi edad uno sólo tiene que morirse, y pienso demorarlo.
    {not sabe("recado_dado"): Tráigame una razón de alguien en quien yo confíe. Usted, por ahora, es un acento raro con botas limpias. #nota:Firmaría si yo fuera de confianza. Quizás alguien de la plaza pueda presentarme.}
    -> charla

=== el_recado ===
…
Siga mirando para el Cabildo. No me mire a mí.
¿Cuándo se lo dijo?
* [Hace un rato, junto a las carretas.]
    Bien. Entonces mañana sale la plata para la quinta. #nota:Le di el recado de Ramón. Va a mandar plata a la quinta.
    ~ aprende("recado_dado")
    ~ trato = trato + 2
    Usted acaba de hacer algo por lo que cuelgan gente. ¿Lo sabía?
    * * [Me lo imaginaba.]
        Y vino igual. Le debo una, y yo pago mis deudas. Es el único vicio caro que tengo. #nota:Don Anselmo me debe un favor.
        -> charla
    * * [No, y preferiría no haberlo sabido.]
        Ja. Entonces le debo una y además una disculpa. Pero la disculpa no se la voy a dar. #nota:Don Anselmo me debe un favor.
        -> charla

=== favor ===
Me está cobrando.
* [Dijo que me debía una.]
    -> firma
* [Usted quiere que esta ciudad sea libre. Empiece por casa.]
    Eso es un golpe bajo.
    Es bueno. Pero es bajo.
    -> firma

=== firma ===
Doscientos cincuenta. Lo que tenga ahora y el resto a dos años. Sin intereses.
Y no se lo cuente a nadie: van a empezar a pedirme todos. #nota:¡Aceptó! Va a firmar la libertad de Juana por 250 pesos, a dos años.
~ aprende("acuerdo")
-> charla
