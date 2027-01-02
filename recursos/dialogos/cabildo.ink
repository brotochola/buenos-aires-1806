// LA GENTE DEL CABILDO. Un nudo por persona; quien es cada una y donde esta: mundo/cabildo/presentes.js. Como saludan y se llaman: CABILDO, en mundo/vida/personas.js.
// Lo que preguntan todos (nombre, chismes, ingleses, irse) esta en "comunes". Lo de la carcel sale de expedientes de verdad: docs/referencias/cabildo.md. Los nombres son inventados.
// Hay un hilo: Ventura lleva dos años y medio preso "en deposito", sin delito. Datos: deposito -> legajo -> visita.
EXTERNAL ocupada()
EXTERNAL veces()
EXTERNAL momento()
EXTERNAL conoce(quien)
EXTERNAL sabe(dato)
EXTERNAL tras(dato)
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
- "portero": -> portero
- "guardia1": -> guardia1
- "guardia2": -> guardia2
- "alcaide": -> alcaide
- "anotador": -> anotador
- "escribano": -> escribano
- "copista": -> copista
- "deposito": -> deposito
- "pocero": -> pocero
- "engrillado": -> engrillado
- "cigarrero": -> cigarrero
- "vago": -> vago
- "cocinera": -> cocinera
- "casada": -> casada
- "verdulera": -> verdulera
- "ujier": -> ujier
- "regidor1": -> regidor1
- "regidor2": -> regidor2
- "regidor3": -> regidor3
- else: -> actas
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
+ [{momento() == 3: Buenas noches.|Lo dejo seguir.} #chau]
    {adios}
    -> DONE

=== portero ===
<- temas
<- comunes(-> portero)
-> DONE
= temas
* (pasa) [¿Se puede pasar?]
    Se puede. Todo el mundo puede entrar. Lo difícil es que le expliquen para qué vino.
    -> portero
* [¿Y las armas de la guardia?]
    Hubo que entregarlas en el Fuerte, con la capitulación. Me dejaron la vara.
    Si viene alguien peligroso, le hago sombra. #nota:A la guardia del Cabildo le sacaron las armas.
    -> portero
* {pasa} [¿Qué hay adentro?]
    A la izquierda, la guardia. A la derecha, el alcaide. Al fondo, los presos. Arriba, los regidores.
    Cuanto más arriba, menos lo escuchan.
    -> portero
* {pasa} [¿Cómo subo a la Sala?]
    No es por acá. Salga a la galería, a la derecha, y busque la segunda puerta. Adentro está la escalera.
    Hay gente que la buscó un año. Después se hizo regidor.
    -> portero

=== guardia1 ===
<- temas
<- comunes(-> guardia1)
-> DONE
= temas
* [¿Juegan en la guardia?]
    Jugamos a cuidar. Las cartas son para no dormirnos.
    Está prohibido, ya sé. El bando está pegado atrás de la puerta, así no lo ve nadie. #nota:En la guardia juegan a las cartas, que está prohibido.
    -> guardia1
* [¿Qué apuestan?]
    Guardias. Le debo hasta octubre. Si pierdo otra, me quedo a vivir.
    -> guardia1
* [¿Y si se escapa un preso?]
    ¿Adónde? {ocupada(): Afuera están los ingleses y adentro dan carne.|Afuera hace frío y adentro dan carne.} Hay que pensarlo bien.
    -> guardia1

=== guardia2 ===
<- temas
<- comunes(-> guardia2)
-> DONE
= temas
* [¿Va ganando?]
    Le gané todo octubre. Yo quería noviembre, que no hace tanto frío.
    -> guardia2
* [¿Para qué es ese estante vacío?]
    Era el armero. Ahora colgamos los ponchos. Nunca estuvo tan ordenado.
    -> guardia2
* [¿Es aburrido?]
    El domingo pasó un perro. Se habló toda la semana.
    -> guardia2

=== alcaide ===
<- temas
<- comunes(-> alcaide)
-> DONE
= temas
* (llaves) [¿Son muchas llaves?]
    Nueve. Puertas hay siete. Las otras dos no sé qué abren, y de noche pienso en eso.
    ** [Pruébelas.]
        ¿Y si abren? No, señor. Yo soy el que cierra.
        -> alcaide
    ** [¿Y la del patio chico?]
        Ésa baja a un calabozo que ya no se usa. De ahí para adentro sigue, dicen. Yo cerré y no pregunté. #nota:En el patio chico del Cabildo hay una bajada a un calabozo viejo.
        ~ aprende("bajada")
        -> alcaide
* [¿Cuántos presos hay?]
    Los que entran los anota el de al lado. Los que salen, los cuento yo. Nunca nos da lo mismo.
    -> alcaide
* [¿Qué comen?]
    Un pedazo de carne por día, del puesto. Antes había yerba y ají. Después hubo cuentas.
    Algunos tienen familia que les trae. Los otros tienen hambre. #nota:A los presos les dan un pedazo de carne por día.
    -> alcaide
* (pozo) [¿Es cierto lo del pozo?]
    Fue en el ochenta y cuatro, antes de mí. A un preso se le cayó un pescado al pozo. Era su comida. Bajó a buscarlo.
    El aire de ahí abajo estaba podrido, y no subió. Otro bajó a salvarlo y tampoco subió.
    Dos hombres por un pescado. Está en el expediente. El pescado no figura. #nota:En 1784 murieron dos presos en el pozo por rescatar un pescado.
    -> alcaide
* {sabe("deposito") && not sabe("visita")} [¿Qué hizo Ventura, el del calabozo?]
    Nada. Ése es el problema: al que hizo algo lo juzgan y se va. Al que no hizo nada, ¿cómo lo sueltan? No hay papel para eso.
    -> alcaide

=== anotador ===
<- temas
<- comunes(-> anotador)
-> DONE
= temas
* [¿Qué anota?]
    Quién entra. Nombre, seña y causa. En seña ponen todos "cara de preso", y eso no ayuda.
    -> anotador
* [¿Me puede anotar a mí?]
    Puedo, pero después hay que desanotarlo, y de eso se encarga otro. Ese otro no viene desde marzo.
    -> anotador
* [¿Cuál es la causa más común?]
    "Vago y mal entretenido". Me lo sé de memoria. Una vez escribí "bien entretenido" y el hombre pidió que se lo leyera dos veces. #nota:A muchos los encierran por "vagos y mal entretenidos".
    -> anotador

=== escribano ===
<- temas
<- comunes(-> escribano)
-> DONE
= temas
* [¿Qué escribe?]
    Una escritura de venta. Una casa, en tres hojas. La casa tiene menos paredes que esto.
    -> escribano
* [¿Ahora hay que poner al rey de ellos?]
    Dejé un espacio en blanco. Cuando se decidan, lo lleno. Tengo treinta escrituras con un agujero en el mismo lugar. #nota:El escribano deja en blanco el nombre del rey, por las dudas.
    -> escribano
* {tras("tasada") >= 0} [¿Usted tasó a la Juana?]
    Fue acá. El amo decía una cifra y ella otra. La de ella estaba mejor contada.
    Yo escribí la de ella. Después me dolió la mano, pero de contento.
    -> escribano
* [¿Cobra por hoja?]
    Por hoja, y por eso las letras son grandes. No se ría: hay familias enteras que viven del margen.
    -> escribano

=== copista ===
<- temas
<- comunes(-> copista)
-> DONE
= temas
* [¿Qué copia?]
    Lo que escribe él, tres veces. Si se equivoca él, me equivoco yo tres veces. Es una cadena muy respetada.
    -> copista
* {sabe("deposito") && not sabe("legajo")} [Busco los papeles de Ventura Medina.]
    -> papeles
* {sabe("legajo")} [¿Los papeles de Ventura siguen arriba?]
    {sabe("visita"): Se los llevó el regidor Urrutia, abajo del brazo. Dejaron un hueco en la pila. Me da impresión.|Arriba de todo, sí. Pero no espere mucho: la pila respira, y lo de arriba se va para abajo.}
    -> copista
* [¿Cuántos legajos hay acá?]
    Los de ese estante son los que se perdieron. Los que están, no sé dónde están.
    -> copista
= papeles
¿Medina, Ventura? "En depósito." Ése está abajo de todo. Los papeles acá se hunden solos.
Espere. Acá. Dos años y medio. No dice delito. Dice "pendiente de firma". Falta una.
** [¿Firma de quién?]
    Del que sea defensor de pobres. Este año es el regidor Urrutia. Arriba, en la Sala. Es el que está sentado.
** [¿Una sola firma?]
    Una. La tinta la pongo yo, si hace falta. Arriba, en la Sala, pregunte por Urrutia: este año es defensor de pobres.
--
Se lo dejo arriba de la pila. Es lo más que puedo hacer sin pedir permiso. #nota:Encontré los papeles de Ventura. Falta la firma del defensor de pobres, el regidor Urrutia, arriba en la Sala.
~ aprende("legajo")
-> copista

=== deposito ===
<- temas
<- comunes(-> deposito)
-> DONE
= temas
* {not sabe("deposito")} [¿Por qué está preso?]
    -> porque
* {sabe("legajo") && not sabe("visita")} [Aparecieron sus papeles.]
    ¿Aparecieron? Yo pensé que el papel era yo. ¿Y qué dicen?
    ** [Que falta una firma.]
        Una firma. Mire usted. Dos años y medio, y era una raya con un firulete.
        -> deposito
* {sabe("visita") && tras("visita") < 1} [Su caso va en la próxima visita de cárcel.]
    ¿En la próxima de verdad, o en la próxima?
    No, no me conteste. Gracias. A un baúl nadie viene a avisarle nada. #nota:Le conté a Ventura que su caso va en la visita.
    -> deposito
* {tras("visita") >= 1} [¿Lo llamaron?]
    Me leyeron. Dijeron bien mi nombre las dos veces. Falta que lo pasen en limpio.
    Yo ya elegí para qué lado salgo: para el sol.
    -> deposito
* [¿Le dan de comer?]
    A los esclavos presos les paga la comida el amo. El mío se murió, así que como lo que sobra. Nunca sobra.
    -> deposito
= porque
Por nada. Estoy en depósito.
** [¿En depósito?]
-- Se murió mi amo y los que arreglan la herencia no sabían dónde ponerme. Me trajeron acá, "por unos días".
Van dos años y medio. Como un baúl. Pero a los baúles los abren cada tanto. #nota:Ventura lleva dos años y medio preso sin delito: lo dejaron "en depósito" cuando murió su amo. Sus papeles tienen que estar en una escribanía.
~ aprende("deposito")
Si pasa por las escribanías, las de la galería, fíjese si existo. Medina, Ventura.
-> deposito

=== pocero ===
<- temas
<- comunes(-> pocero)
-> DONE
= temas
* (cava) [¿Qué tiene en las uñas?]
    Nada. Tierra. Es que soy de campo.
    ** [Está cavando un pozo.]
        Baje la voz. Es el tercero. El primero salió al calabozo de al lado. El segundo también: los de al lado estaban cavando para acá.
        Nos encontramos en el medio. Fue muy emocionante y no sirvió para nada. #nota:El del primer calabozo cava pozos para escaparse. Ya van tres.
        -> pocero
    ** [Claro. De campo.]
        Eso. Me traje un poco de recuerdo.
        -> pocero
* {cava} [¿Y la tierra, dónde la pone?]
    En los bolsillos. Después salgo al patio y me acuerdo de cosas tristes, caminando despacio.
    -> pocero
* {sabe("bajada")} [Dicen que abajo hay otro calabozo.]
    Ya sé. Lo oigo de noche: suena hueco. Si le erro al rumbo, caigo ahí. Me voy a escapar de un calabozo a otro más hondo.
    -> pocero
* [¿Por qué está preso?]
    Por pocero no. Por un caballo. El caballo me seguía. Eso no lo quiso escribir nadie.
    -> pocero

=== engrillado ===
<- temas
<- comunes(-> engrillado)
-> DONE
= temas
* [¿Le pesan los grillos?]
    Ocho libras cada pie. Los primeros días cansan. Después, cuando se los sacan, uno camina como un gallo.
    -> engrillado
* [¿Cuál es su condena?]
    Destierro. Cuatro años a la isla Martín García.
    {ocupada():
        Estaba por salir cuando llegaron los ingleses y taparon el río de barcos. No me pueden mandar. Es la primera guerra que me conviene. #nota:Uno tiene que cumplir destierro en Martín García, pero los barcos ingleses no dejan salir a nadie.
    - else:
        Salgo cuando haya viento. Hace once meses que no hay viento. No lo apure. #nota:Uno tiene que cumplir destierro en Martín García y espera el barco.
    }
    -> engrillado
* [¿Qué se hace todo el día?]
    Se espera que sea de noche. A la noche hay ratas, que por lo menos es una novedad.
    -> engrillado

=== cigarrero ===
<- temas
<- comunes(-> cigarrero)
-> DONE
= temas
* [¿Qué está haciendo?]
    Descanso. Armo cigarros para vender. Con eso como. El estanco dice que es contrabando; yo digo que ya estoy preso. #nota:Un preso arma cigarros y los vende para poder comer.
    ** [¿Me vende uno?]
        El que me los compra es el alcaide, y los revende en la galería al doble. Cómpreselo a él. Cuide el negocio.
        -> cigarrero
    ** [¿Y qué le pueden hacer?]
        Eso mismo le dije al escribano. Se quedó pensando. Creo que todavía piensa.
        -> cigarrero
* [¿Se duerme bien acá?]
    La tarima es de todos. El de al lado ronca desde abril. Hicimos una votación y perdió, pero sigue.
    -> cigarrero
* [¿Le falta mucho?]
    Me falta el juicio. En los dos sentidos, según mi mujer.
    -> cigarrero

=== vago ===
<- temas
<- comunes(-> vago)
-> DONE
= temas
* [¿De qué lo acusan?]
    De vago y mal entretenido. Lo de vago, puede ser. ¿Mal entretenido? Yo la estaba pasando bárbaro. #nota:A Anacleto lo agarraron por "mal entretenido". Dice que la estaba pasando bárbaro.
    -> vago
* [¿Dónde lo agarraron?]
    En una esquina. Estaba apoyado. Me preguntaron qué hacía y dije "nada". Hay que ver lo que se enojan cuando uno contesta la verdad.
    -> vago
* [¿Y eso de madera con agujeros?]
    El cepo. Va el pie ahí, y a pensar. Yo pensé en no volver a apoyarme en esa esquina. En otra, sí.
    -> vago

=== cocinera ===
<- temas
<- comunes(-> cocinera)
-> DONE
= temas
* (olla) [¿Qué cocina?]
    Lo de todos. Las presas cocinamos para los presos, al aire libre, llueva o truene. Si llueve sale más sopa. #nota:Las mujeres presas cocinan para toda la cárcel, al aire libre.
    -> cocinera
* {olla} [¿Alcanza?]
    La carne se corta mirando la cantidad de caras, no la cantidad de carne. Al final cada uno recibe una idea.
    -> cocinera
* [¿Por qué está acá?]
    Mi ama dijo que le contesté. No dijo qué. Yo me acuerdo, y se lo volvería a contestar.
    -> cocinera

=== casada ===
<- temas
<- comunes(-> casada)
-> DONE
= temas
* (marido) [¿Qué hace usted acá?]
    No quiero vivir con mi marido. Él me pega. Fui al juez, y el juez encontró una solución: me encerró a mí. #nota:Doña Manuela está presa por no querer volver con el marido, que le pegaba.
    ** [Eso no es justo.]
        No. Pero acá duermo. Mire cómo será la casa.
        -> casada
    ** [¿Y a él?]
        A él le dieron la razón y una silla. Me lo contó el escribano, que no sabía dónde poner los ojos.
        -> casada
* {marido} [¿Qué le piden para dejarla salir?]
    Que diga que vuelvo. Tres palabras. Todos los días me las preguntan, y todos los días se me olvidan.
    -> casada
* [¿Cómo es el cuarto?]
    Dos cuartos sin ventana. La luz entra por la puerta, cuando se acuerda. Por eso estoy acá afuera: para verme las manos.
    -> casada

=== verdulera ===
<- temas
<- comunes(-> verdulera)
-> DONE
= temas
* [¿La ayudo a pelar?]
    Deje. Si termino rápido me dan otra cosa. Acá a la que termina la castigan con más.
    -> verdulera
* [¿De qué la acusan?]
    De vender en la plaza sin permiso. El permiso se saca acá adentro. Ya estoy en la fila.
    -> verdulera
* [¿Vienen visitas?]
    Mis hijos, a la reja, los domingos. El más chico cree que trabajo acá. Y es verdad.
    -> verdulera

=== ujier ===
<- temas
<- comunes(-> ujier)
-> DONE
= temas
* [¿Están reunidos?]
    {ocupada(): Desde el veintisiete de junio. Entran, se miran, y salen más viejos.|Desde temprano. Están por decidir qué van a decidir.}
    -> ujier
* [Quiero hablar con un regidor.]
    Hoy no reciben. Pase.
    ** [¿Cómo, paso o no paso?]
        Yo tengo que decir que no reciben. Nadie me ordenó que lo atajara.
        -> ujier
* [¿Usted qué hace acá?]
    Abro la puerta, anuncio y cierro. Oigo todo. En veinte años aprendí tanto derecho que ya no confío en nadie.
    -> ujier

=== regidor1 ===
<- temas
<- comunes(-> regidor1)
-> DONE
= temas
* [¿Qué busca en ese libro?]
    La ley para cuando lo invaden a uno. Están las Leyes de Indias enteras. Hay una para los perros sueltos y otra para el ancho de los carros.
    Para esto, nada. Parece que no se les ocurrió. #nota:En la Sala buscan qué dice la ley sobre una invasión. No dice nada.
    -> regidor1
* (jura) [¿Ustedes juraron a Jorge III?]
    Nos pidieron seguir en los puestos y obedecer. Seguimos. Obedecer, obedecemos despacio.
    -> regidor1
* {jura} [¿Y el retrato de Carlos IV?]
    Ahí, bajo el dosel. Nadie mandó descolgarlo, y nadie quiso preguntar. Cuando entra un oficial, todos miramos por la ventana. #nota:El retrato de Carlos IV sigue colgado en la Sala Capitular.
    -> regidor1

=== regidor2 ===
<- temas
<- comunes(-> regidor2)
-> DONE
= temas
* {sabe("legajo") && not sabe("visita")} [A un preso le falta una firma suya.]
    -> firma
* (pobres) [¿Qué es lo que hace usted?]
    Este año me tocó ser defensor de pobres. Es un honor que nadie pide. Hablo por los presos que no tienen quién hable. #nota:El regidor Urrutia es, este año, el defensor de pobres.
    -> regidor2
* {pobres} [¿Conoce la cárcel?]
    Bajo una vez por semana, con pañuelo. El año pasado el Cabildo escribió que esa cárcel, más que guardar, castiga.
    Quedó muy bien escrito. Falta hacer otra.
    -> regidor2
* {sabe("visita")} [¿Cómo sigue lo de Ventura?]
    {tras("visita") >= 1: Se leyó en la visita. Salió que es inocente de no se sabe qué. Ahora falta que alguien firme que yo firmé.|Está anotado. Primero en la lista. Nunca puse a nadie primero: no sabía que se podía.}
    -> regidor2
= firma
¿Una sola? Lo normal es que falten tres. ¿Quién es?
** [Ventura Medina. Dos años y medio, sin delito.]
    "En depósito." Dios mío. Firmé cosas así para muebles.
** [Uno que está en el calabozo por nada.]
    Por nada hay varios. Medina, ¿no? El que dejaron "en depósito". Lo tenía por un error de copia.
--
Lo pongo en la próxima visita de cárcel. Van los jueces, se los nombra de a uno, y el que no tiene causa se tendría que ir.
Y si se pierde el papel otra vez, me lo aprendo. #nota:El regidor Urrutia firmó. El caso de Ventura va en la próxima visita de cárcel.
~ aprende("visita")
-> regidor2

=== regidor3 ===
<- temas
<- comunes(-> regidor3)
-> DONE
= temas
* [¿Qué mira?]
    {ocupada(): El Fuerte. Desde acá se ve la bandera de ellos. Si me doy vuelta, adentro está el retrato del nuestro. Hago equilibrio.|El río, atrás del Fuerte. Dicen que se vieron velas. Yo veo río. Mucho.}
    -> regidor3
* {ocupada()} [¿Son muchos?]
    Los cuento todas las mañanas cuando forman. Hacen tres filas muy largas y muy finitas, para que parezcan más. #nota:Desde el balcón del Cabildo un regidor cuenta a los ingleses todas las mañanas.
    ** [¿Y cuántos le dan?]
        Menos que los que vienen a comprar pan. No lo repita. O repítalo.
        ~ aprende("cuenta")
        -> regidor3
    ** [Mejor no me diga.]
        Como quiera. Es un número chico. Se lleva bien en la cabeza.
        -> regidor3
* [Linda vista.]
    Es lo mejor del cargo. Abajo la misma plaza tiene olor.
    -> regidor3

=== actas ===
<- temas
<- comunes(-> actas)
-> DONE
= temas
* [¿Qué está escribiendo?]
    El acta de hoy. "Se juntaron los señores y no resolvieron nada." Es verdad, y encima hay que ponerlo con letra linda.
    -> actas
* {ocupada()} [¿Anotó el día que llegaron los ingleses?]
    Tres renglones. Ese día escribir poco era lo más valiente que se podía hacer. #nota:El acta del día de la invasión tiene tres renglones.
    -> actas
* [¿Quién va a leer todo eso?]
    Nadie. Pero dentro de doscientos años alguno va a querer saber, y se va a quejar de la letra.
    -> actas
* {momento() == 3} [¿Trabaja de noche?]
    De noche se dicen las cosas que de día no se anotan. Yo prendo las velas y dejo la pluma en el tintero. Que se note.
    -> actas
