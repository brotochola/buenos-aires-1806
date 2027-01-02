// TOMASA. Vieja, liberta, vende sentada en el piso. Sabe todo y cobra en atención.
EXTERNAL ocupada()
EXTERNAL veces()
EXTERNAL momento()
EXTERNAL sabe(dato)
EXTERNAL aprende(dato)
EXTERNAL conoce(quien)
VAR paciencia = 0
-> DONE

=== hola ===
{
- veces() == 0: Córrase del sol, que me tapa las papas.
- sabe("juana_libre"): Ya me contó la Juana. No me lo cuente de nuevo, que lloro y espanto a los clientes.
- momento() == 0: Temprano le duelen a una los huesos y a usted, la curiosidad.
- else: {~Siéntese. Digo, si se anima a ensuciarse.|Volvió. O le gustan las papas, o le gusto yo.|Hable fuerte de este lado, que el otro oído lo tengo jubilado.}
}
-> charla

=== charla ===
* [Buenos días para usted también.]
    {ocupada(): Buenos serán. Ayer pasó un inglés y me quiso pagar con una moneda que tenía la cara de otro.|Buenos serán. Ayer uno me quiso pagar con una promesa. Le di una papa prometida.}
    ~ paciencia++
    -> charla
* [¿Cómo se llama, abuela?]
    Tomasa. Y abuela será la suya. #nombre #nota:Vende papas y huevos sentada en el piso, cerca de Juana.
    ~ paciencia++
    -> charla
* [¿A cuánto las papas?]
    Para usted, caras. Para el que se queda a conversar, menos caras.
    ~ paciencia++
    -> charla
* {sabe("tomasa_pista")} [Juana me contó que usted compró su libertad.]
    La Juana habla mucho.
    {paciencia > 1: -> la_historia}
    Y usted va muy rápido. Primero se conversa, después se pregunta. ¿Ni el nombre me va a preguntar? ¿Ni el precio?
    -> insiste
* {insiste && paciencia > 1 && not la_historia} [Entonces, ahora que ya conversamos…]
    Je. Aprende rápido.
    -> la_historia
* {ocupada()} [¿Usted vio entrar a los ingleses?]
    Los vi, los oí y los olí. Llovía. Entraron con gaitas, unos hombres grandes con pollera.
    Le juro por ésta. Con pollera.
    Y el Virrey, a esa hora, iba por el camino de Córdoba. Rápido, eso sí. Nunca lo habían visto tan decidido. #nota:Vio entrar a los ingleses: llovía, venían con gaitas.
    -> charla
* {sabe("recado")} [¿Qué se sabe de los hombres que se juntan en las quintas?]
    Yo no sé nada, y usted tampoco. Así llegué a vieja.
    -> charla
+ [¿Y hoy qué hace?]
    {momento():
    - 0: Extender la manta, contar los huevos, pelearme con las palomas. En ese orden.
    - 1: Estar sentada. Parece fácil. Pruebe usted seis horas.
    - else: En cuanto baje el sol levanto la manta. De noche acá no queda nadie decente.
    }
    -> charla
+ [Me tengo que ir. #chau]
    {&Vaya, vaya. Las papas no se van a ningún lado.|Pise con cuidado. Los huevos son lo más caro que tengo.|Que le vaya bonito. Y salude al irse, que no soy un poste.}
    -> DONE

=== insiste ===
-> charla

=== la_historia ===
Cuarenta y un años tenía yo. Mi ama pedía una fortuna, y cada año pedía más.
Hasta que un fraile me sopló que en el Cabildo hay un señor que se llama Defensor de Pobres.
Uno va, reclama, y él manda tasar. Un tasador dice cuánto vale una. Feo, sí. Pero lo que dice el papel es lo que se paga.
A mi ama casi le da un ataque. Me salió ciento ochenta. #nota:Contó el secreto: el Defensor de Pobres, en el Cabildo, manda tasar y el amo tiene que aceptar ese precio.
~ aprende("defensor")
* [¿Por qué no se lo contó a Juana?]
    Porque el que reclama se gana un enemigo que duerme en la misma casa.
    Yo no quería cargar con eso. Pero usted es forastero. A usted se le puede echar la culpa.
    -> charla
* [Gracias, Tomasa.]
    Gracias no. Lleve papas.
    -> charla
