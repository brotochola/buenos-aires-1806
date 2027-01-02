// RAMÓN. Carretero. Habla poco. Junta hombres y caballos para los que quieren echar a los ingleses.
EXTERNAL ocupada()
EXTERNAL veces()
EXTERNAL momento()
EXTERNAL sabe(dato)
EXTERNAL aprende(dato)
EXTERNAL conoce(quien)
EXTERNAL dia()
VAR callado = 2
-> DONE

=== hola ===
{
- veces() == 0: Cuidado con el buey overo. Patea con las dos.
- sabe("recado_dado"): Ya sé. Lo vi hablar con él. Cumplió.
- momento() == 3: Shh. Están echados.
- else: {~Buenas.|Ajá. Usted.|Diga.}
}
-> charla

=== charla ===
* [¿Son suyos los bueyes?]
    Los bueyes, sí. La carreta, la mitad. La otra mitad es de mi cuñado, y es la mitad que se rompe.
    ~ callado--
    -> charla
* [¿Cómo se llama?]
    Ramón Leiva. #nombre #nota:Carretero. Para al lado de las carretas, en la plaza chica.
    -> charla
* {callado < 2} [¿De dónde viene?]
    De Tucumán. Dos meses y medio, si no llueve.
    Llovió.
    ~ callado--
    -> charla
* {callado < 1} [Dos meses y medio solo. ¿En qué piensa?]
    En lo que voy a decir cuando llegue.
    Después llego y no digo nada.
    ~ callado--
    -> charla
* [¿Qué lleva en la carreta?]
    {callado > 0: Cueros.|Cueros. Arriba.}
    {callado <= 0 && ocupada(): Abajo no le conviene saber.}
    -> charla
* {callado <= 0 && ocupada() && not sabe("recado")} [¿Qué hay abajo de los cueros?]
    -> recado
* {sabe("recado") && not sabe("recado_dado")} [Todavía no hablé con don Anselmo.]
    De mañana, bajo la Recova. De tarde, por la plaza chica. Chaleco a rayas.
    De noche no. De noche hay patrullas.
    -> charla
* {sabe("juana_precio")} [¿La conoce a Juana, la de las tortas?]
    Me fía desde el invierno pasado. No se lo diga a don Anselmo.
    -> charla
* {sabe("recado_dado")} [¿Y ahora qué va a pasar?]
    {
    - dia() >= 43: Ya pasó. ¿No oyó el ruido?
    - dia() >= 32: Nada. Lo del primero de agosto salió mal. Nos corrieron. Pero no éramos todos.
    - else: Ahora, nada. Nada es lo que se ve. En unos días mire para el norte.
    }
    -> charla
+ [¿Qué le toca hacer hoy?]
    {momento():
    - 0: Darles agua antes de que hiele la bajada. Después cargo del otro lado de la plaza.
    - 1: Cargar. A la tarde vuelvo acá, con éstos.
    - 2: Que descansen ellos. Yo miro.
    - else: Quedarme despierto. Hay quien se lleva un buey como quien se lleva una gallina.
    }
    -> charla
+ [Me tengo que ir. #chau]
    {&Vaya.|Ajá.|Con Dios.}
    -> DONE

=== recado ===
…
Usted llegó hace poco. No es de los de acá, ni de los de allá.
* [No soy de nadie.]
    Mejor.
* [Depende de quién pregunte.]
    Buena respuesta. No la use dos veces.
-
Hay gente que se junta en una quinta, al norte. Yo llevo lo que haga falta.
El que paga es un comerciante. Conmigo no lo pueden ver hablando. Con usted, sí.
* [¿Qué tengo que decirle?]
    Que la yunta está lista. Nada más. Él entiende.
    Don Anselmo Arrieta. Chaleco de seda, a rayas. #nota:Me dio un recado para don Anselmo Arrieta: "La yunta está lista". De mañana para bajo la Recova.
    ~ aprende("recado")
    -> charla
* [No quiero meterme en eso.]
    Hace bien. Olvídese.
    Si se le pasa el miedo, el que busca es don Anselmo Arrieta, y hay que decirle que la yunta está lista. #nota:Me dio un recado para don Anselmo Arrieta: "La yunta está lista". De mañana para bajo la Recova.
    ~ aprende("recado")
    -> charla
