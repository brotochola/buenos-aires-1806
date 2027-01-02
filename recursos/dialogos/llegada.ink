// LA LLEGADA. El comienzo de la historia: se llega de Tucuman en carreta, se busca un cuarto y trabajo, y se junta naranja.
// Es un solo libreto para toda la gente del comienzo. Cada uno empieza en su nudo. Lo que pone el juego antes de hablar: plata, dia, cuarto y naranjas.
//   #quien:nombre   el que habla (en la rueda son tres)        #hace:algo   le avisa al juego (abre una puerta, cobra, paga)        #chau   la opcion con la que termina
// La gente de aca es inventada. De donde sale lo demas (alquilar cuartos, lo que se paga, las camas): docs/referencias/historia.md
VAR plata = 8
VAR dia = 1
VAR cuarto = ""
VAR naranjas = 0
VAR trabajo = false
VAR pagado = false
-> DONE

// ---------- el carretero ----------
=== carretero ===
{carretero > 1: -> otra}
Hasta acá llego yo, amigo. Las carretas paran en los corrales de Miserere, y de acá a la plaza se sigue a pie. #quien:carretero
Casi dos meses de camino. Ya ni me acuerdo de cómo es una cama.
+ [Buenas tardes, don Eusebio. Gracias por traerme desde Tucumán.]
    No hay de qué. Usted ayudó con los bueyes en cada río, y eso vale un pasaje.
+ [Le quedo debiendo, don Eusebio. Sin usted no llegaba.]
    No me debe nada. El que empuja una carreta en el barro ya pagó.
- ¿Tiene a alguien en Buenos Aires?
+ [A nadie. No conozco a una sola persona.]
    Entonces hable. Acá el que no pregunta duerme en la zanja.
+ [Me dijeron que acá se consigue trabajo.]
    Se consigue, si uno se levanta temprano. Pero primero, un techo.
- Arrímese a aquellos tres que están conversando al costado del camino. Son gente del lugar.
Y guarde bien esos ocho reales, que es todo lo que le queda.
+ [Gracias por todo. Vaya con Dios. #chau]
    -> DONE
= otra
Vaya, vaya. Pregúnteles a esos tres, antes de que se haga de noche. #quien:carretero
+ [Ahí voy. Gracias otra vez. #chau]
    -> DONE

// ---------- la rueda: Faustino, Gregoria y don Cipriano ----------
=== rueda ===
{rueda > 1: -> otra}
Buenas tardes. Esa carreta es de las de arriba. ¿Viene de lejos? #quien:faustino
+ [Buenas tardes. De Tucumán. Recién llego y no conozco a nadie.]
    ¡De Tucumán! Con razón trae tierra hasta en las pestañas. #quien:gregoria
+ [Buenas. Dos meses de carreta, desde Tucumán.]
    Dos meses. Siéntese, hombre, que ya llegó. #quien:gregoria
- ¿Y qué lo trae por acá? #quien:cipriano
+ [Me dijeron que acá podía conseguir trabajo.]
- -> preguntas
= preguntas
{not techo: Trabajo hay. Lo que falta son brazos. Pero dígame, ¿ya tiene dónde dormir? #quien:cipriano}
* (techo) [¿Dónde se puede alquilar un cuarto?]
    Siga el camino para el lado de la ciudad. A mano derecha hay tres casas, y en las tres alquilan. #quien:gregoria
    La primera es el rancho de Rosa Cabral. Es de barro, pero no entra una gota, y cocina como los ángeles.
    Después viene la casa rosada, la de Jaime, el tonelero. Catalán. Habla fuerte, pero es buena persona. #quien:faustino
    Y la última, la blanca, es la de doña Petrona Arce. Quedó viuda y vive de ese cuarto. #quien:cipriano
    -> preguntas
* [¿Cuánto cobran por un cuarto?]
    Las tres, más o menos lo mismo. Un peso por semana, y se paga por adelantado. #quien:gregoria
    Un peso son ocho reales. ¿Los tiene? #quien:faustino
    + + [Justo. Ni uno más.]
        Entonces mañana va a tener que trabajar. #quien:faustino
    - - -> preguntas
* (oferta) {techo} [¿Y de trabajo, qué hay?]
    Yo tengo un naranjal acá enfrente, del otro lado del camino. La fruta está madura y se me cae al suelo. #quien:cipriano
    Cipriano Lezcano, para servirle. Empiece mañana, si quiere. Junta naranjas y me las trae.
    + + [Mañana mismo. Cuente conmigo.]
        Así me gusta. Venga a la tranquera del naranjal en cuanto se levante. #quien:cipriano
    + + [¿Y cuánto paga?]
        Poco, no le voy a mentir. Pero en el día, y se lleva unas naranjas para usted. #quien:cipriano
        Es verdad, paga en el día. Yo también voy mañana. #quien:faustino
    - - ~ trabajo = true
    -> preguntas
* {techo} [¿Cómo anda la ciudad?]
    Tranquila, como siempre. Dicen en el puerto que se vieron velas, allá por Montevideo. Vaya a saber: en el puerto dicen cada cosa. #quien:gregoria
    De eso mejor no se hable en el camino. #quien:cipriano
    -> preguntas
+ {oferta} [Muchas gracias a los tres. Voy a golpear puertas. #chau]
    Suerte. Golpee fuerte, que doña Petrona oye poco. #quien:faustino #hace:buscar
    -> DONE
= otra
{cuarto != "": ¿Ya tiene cuarto? Bien. Descanse, que mañana hay que madrugar. |Son las tres casas de la derecha, yendo para la ciudad. Golpee nomás.} #quien:faustino
+ [Gracias. #chau]
    -> DONE

// ---------- doña Petrona Arce, la viuda ----------
=== viuda_puerta ===
¡Ya va, ya va! ¿Quién es? #quien:viuda #hace:abre
+ [Buenas tardes, señora. Me dijeron que alquila un cuarto.]
- Alquilo, sí. Desde que murió mi marido, ese cuarto me da de comer.
Pase, así lo ve. Límpiese los pies, que el piso es de ladrillo. #hace:pasar
+ [Con permiso. #chau]
    -> DONE
=== viuda ===
{cuarto == "viuda": -> huesped}
{viuda > 1: ¿Y? ¿Se decidió? #quien:viuda |El cuarto es ese del fondo, a la izquierda, pasando la puerta. Tiene catre, colchón de lana y una ventana al camino. #quien:viuda}
-> charla
= charla
* [Qué linda sala, señora.]
    Ese estrado era de mi madre. Ahí nos sentábamos las mujeres, a coser. Ahora me siento sola.
    El Cristo es del Cuzco. No lo vendo, aunque me lo han pedido.
    -> charla
* [¿Cuánto pide por el cuarto?]
    Un peso por semana. Ocho reales, por adelantado. Y nada de entrar con las botas embarradas.
    -> charla
* [¿Dónde se compra comida por acá?]
    Para lo de todos los días, la pulpería de González Varela, por donde usted vino. Yerba, pan, velas, vino, todo.
    Carne y verdura fresca, en la Plaza Mayor, a la mañana temprano. Es una buena caminata, pero no hay otra igual.
    -> charla
* [¿Y si necesito ropa, o un remiendo?]
    Las tiendas están cerca de la plaza, en la Recova y las calles de alrededor. Lleve plata, que ahí no fían.
    -> charla
+ {cuarto == ""} [Me quedo con el cuarto. Acá tiene los ocho reales.]
    ~ cuarto = "viuda"
    ~ plata = plata - 8
    Ocho. Están justos. Tome la llave, y que Dios lo ayude. #hace:alquila:viuda
    Si sale de noche, cierre despacio. Y mañana, si va a lo de Lezcano, póngase el poncho, que hay helada.
    -> charla
+ [{cuarto == "viuda": Voy a acomodar mis cosas.|Lo voy a pensar. Gracias.} #chau]
    -> DONE
= huesped
{dia > 1: Buen día. ¿Durmió bien? Las naranjas de Lezcano son las mejores del camino. |Su cuarto está listo. Acuéstese cuando quiera.} #quien:viuda
-> charla

// ---------- Rosa Cabral ----------
=== parda_puerta ===
¡Empuje, que está abierto! Tengo las manos en la masa. #quien:parda #hace:abre
+ [Con permiso. Buenas tardes. #chau]
    -> DONE
=== parda ===
{cuarto == "parda": -> huesped}
{parda > 1: ¿Qué dice? ¿Se queda o no se queda? #quien:parda |Buenas. Arrímese al fuego, que afuera está fresco. ¿Qué anda buscando? #quien:parda}
-> charla
= charla
* [Me dijeron que alquila un cuarto.]
    Ese de ahí, atrás del cuero. Catre de cuero, frazada de Córdoba y una vela. Es chico, pero es calentito.
    Un peso la semana, adelantado. Lo mismo que en las otras casas, y acá huele a comida.
    -> charla
* [¿Qué está cocinando?]
    Empanadas. Las hago a la noche y a la mañana las llevo a la plaza en la canasta. Medio real las dos.
    Con eso compré este rancho. Nací esclava, ¿sabe? La libertad también la pagué así, de a medio real.
    -> charla
* [¿Dónde consigo qué comer?]
    Acá, primero. Después, en la pulpería de González Varela. Queda por donde lo dejó la carreta.
    Y en la plaza, a la mañana, hay de todo: carne, pescado, zapallo, perdices. Pregunte el precio dos veces.
    -> charla
* [¿Y el agua?]
    Pasa el aguatero con la carreta y el cencerro. Es agua del río: déjela asentar en la tinaja hasta que aclare.
    -> charla
+ {cuarto == ""} [Me quedo acá. Tome, los ocho reales.]
    ~ cuarto = "parda"
    ~ plata = plata - 8
    Hecho. Esta es su casa por una semana. #hace:alquila:parda
    Mañana, si se levanta temprano, hay mate. Si se levanta tarde, hay lo que quede.
    -> charla
+ [{cuarto == "parda": Voy a acomodar mis cosas.|Voy a ver las otras casas. Gracias.} #chau]
    -> DONE
= huesped
{dia > 1: ¿Ya se levantó? Tómese un mate y vaya, que Lezcano no espera. |Pase cuando quiera, el cuarto ya es suyo.} #quien:parda
-> charla

// ---------- Jaime Puig, el tonelero ----------
=== tonelero_puerta ===
¿Quién llama? ¡Entre, entre, que no muerdo! #quien:tonelero #hace:abre
+ [Buenas tardes. Permiso. #chau]
    -> DONE
=== tonelero ===
{cuarto == "tonelero": -> huesped}
{tonelero > 1: ¿Ya lo pensó? #quien:tonelero |Cuidado con las virutas, que resbalan. ¿Viene por un barril o por el cuarto? #quien:tonelero}
-> charla
= charla
* [Por el cuarto.]
    Es ahí, al lado del taller. La cama la hice yo: tablas de roble sobre dos bancos. No se mueve ni con un temblor.
    Un peso por semana, antes de entrar. Martillo desde que sale el sol, le aviso.
    -> charla
* [¿Hace todos estos barriles solo?]
    Solo. Para el vino, para la yerba, para la carne salada que va a La Habana. Aprendí en Mataró, con mi padre.
    Mire ese, el abierto. Le falta el fuego para doblar las duelas, y los aros. Dos días de trabajo.
    -> charla
* [¿Dónde se puede comer?]
    En la pulpería de González Varela, al oeste, hay pan, queso y vino. El vino es malo, pero el barril es mío.
    Y si quiere empanadas, al lado, lo de Rosa. No hay mejores en todo el camino.
    -> charla
* [¿Qué más tendría que conocer?]
    La Recova, en la plaza. Las tiendas, una al lado de la otra. Y el muelle no lo busque, que no hay: se baja en carreta, por el agua.
    -> charla
+ {cuarto == ""} [Lo tomo. Ocho reales, cuéntelos.]
    ~ cuarto = "tonelero"
    ~ plata = plata - 8
    No hace falta contar. Bueno, sí. Ocho. Trato hecho. #hace:alquila:tonelero
    Si necesita algo, grite. Con el martillo no oigo nada.
    -> charla
+ [{cuarto == "tonelero": Voy a acomodar mis cosas.|Déjeme pensarlo. Gracias.} #chau]
    -> DONE
= huesped
{dia > 1: ¡Buen día! ¿Lo desperté? Mejor. El naranjal es ahí enfrente. |El cuarto es suyo. Descanse, que por hoy dejo el martillo.} #quien:tonelero
-> charla

// ---------- el naranjal ----------
=== patron ===
{pagado: -> despues}
{patron > 1: -> cuenta}
Buen día. Cumplió. Muchos dicen que vienen y no vienen. #quien:cipriano
+ [Buen día, don Cipriano. ¿Por dónde empiezo?]
- Por donde quiera. Entre por la tranquera y junte las que estén bien amarillas, las que alcance con la mano.
Cuando tenga veinte, me las trae y arreglamos.
+ [Veinte. Ya vuelvo. #chau]
    Despacio, no me rompa las ramas. #quien:cipriano #hace:cosechar
    -> DONE
= cuenta
{naranjas < 20: Todavía le faltan {20 - naranjas}. Lo espero acá. #quien:cipriano|-> entrega}
+ [Enseguida. #chau]
    -> DONE
= entrega
A ver... dieciocho, diecinueve, veinte. Y ninguna machucada. Tiene buena mano. #quien:cipriano
+ [Acá las tiene.]
- Le doy tres reales. No es mucho, ya sé. Es lo que puedo. #hace:paga
Y estas diez son para usted. Regaladas, para que no le falte el desayuno.
~ pagado = true
+ [Muchas gracias, don Cipriano. Mañana vuelvo.]
    Lo espero. Con usted ya son dos los que no me fallan.
+ [Con tres reales no llego al alquiler.]
    Llega, llega. Tiene seis días más, y naranjas me sobran.
- -> DONE
= despues
Por hoy ya está. Vaya, coma algo y conozca la ciudad. #quien:cipriano
+ [Hasta mañana. #chau]
    -> DONE
=== peon ===
{&La fruta se agarra y se gira, no se tira. Así no se rompe la rama. |Las de abajo ya las junté yo. Busque entre las hojas. |Coma una, hombre. Don Cipriano hace como que no ve.} #quien:faustino
+ [Gracias, Faustino. #chau]
    -> DONE
