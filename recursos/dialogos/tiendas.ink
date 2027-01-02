// LOS QUE ATIENDEN LOS NEGOCIOS, de día. Un nudo por letrero (los de mundo/tiendas/rubros.js); lo que preguntan todos está en "comunes".
// Quién es cada uno y de quién es el negocio sale de mundo/vida/tenderos.js y de mundo/tiendas/duenos.js. Qué es dato y qué es invento: docs/referencias/tiendas.md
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
VAR busca_juana = ""
VAR busca_ramon = ""
VAR busca_anselmo = ""
VAR dueno = ""
VAR cierra = ""
VAR visto = ""
VAR desconfia = false
-> DONE

=== hola ===
{saludo}
{recuerdo != "": {recuerdo}}
{quien:
- "tienda": -> tienda
- "merceria": -> merceria
- "ropa": -> ropa
- "sastre": -> sastre
- "barberia": -> barberia
- "zapateria": -> zapateria
- "sombrereria": -> sombrereria
- "plateria": -> plateria
- "relojero": -> relojero
- "talabarteria": -> talabarteria
- "suelas": -> suelas
- "libreria": -> libreria
- "almacen": -> almacen
- "velas": -> velas
- "barraca": -> barraca
- "estanco": -> estanco
- "cafe": -> cafe
- "fonda": -> fonda
- "confiteria": -> confiteria
- "herreria": -> herreria
- "armero": -> armero
- "carpinteria": -> carpinteria
- "hojalateria": -> hojalateria
- "panaderia": -> panaderia
- "botica": -> botica
- else: -> pulperia
}

=== comunes(-> vuelta) ===
* [¿Cómo se llama?]
    {dice_nombre} #nombre #nota:oficio
    -> vuelta
* {dueno != ""} [¿El negocio es suyo?]
    {dueno}
    -> vuelta
* [¿Hasta qué hora abre?]
    {cierra}
    -> vuelta
* [¿Qué piensa de los ingleses?]
    {ingleses}
    -> vuelta
+ (chisme) {rumor != ""} [{chisme > 0: ¿Y qué más se dice?|¿Qué se cuenta por acá?}]
    {rumor} #rumor
    -> vuelta
* {busca_juana != ""} [¿Vio a Juana, la de las tortas?]
    {busca_juana}
    -> vuelta
* {busca_ramon != ""} [¿Sabe de Ramón, el carretero?]
    {busca_ramon}
    -> vuelta
+ [{veces() % 2 == 0: Nada más, gracias.|Estoy mirando, nomás.} #chau]
    {adios}
    -> DONE

=== tienda ===
<- temas
<- comunes(-> tienda)
-> DONE
= temas
* [¿Qué telas tiene?]
    Bayeta, lienzo de algodón, angaripola y paño azul. El azul es el que sale: todos quieren parecer serios.
    Lo de afuera lo cuelgo para que lo miren. Para que lo toquen está adentro, que acá los veo.
    -> tienda
* {ocupada()} [¿Le compran los ingleses?]
    Al revés: me venden. Entraron con más fardos que fusiles.
    Mi paño cuesta ocho. El de ellos, cuatro. Estoy evaluando tener principios. #nota:Los ingleses trajeron paño a la mitad de precio.
    -> tienda
* [Todo me parece caro.]
    Eso es porque no regateó. El primer precio es para saludarse.
    -> tienda

=== merceria ===
<- temas
<- comunes(-> merceria)
-> DONE
= temas
* [¿Qué es lo que vende?]
    Cintas, hilo, agujas, botones y dedales. Cosas que nadie ve hasta que faltan.
    Las agujas vienen de Europa. Llegan cien y cuento noventa. Las otras diez las encuentra uno descalzo.
    -> merceria
* [¿Se vive de vender hilo?]
    Se vive de que se rompa todo lo demás.
    -> merceria
* [¿Qué le piden más estos días?]
    Botones colorados. A los soldados se les caen y no los van a pedir a Londres.
    Yo los anoto. Por los botones sé cuántos son. #nota:En la mercería saben cuántos soldados hay: los cuentan por los botones.
    -> merceria

=== ropa ===
<- temas
<- comunes(-> ropa)
-> DONE
= temas
* [¿Qué ropa tiene?]
    Hecha. Camisas, calzones, ponchos. Tres talles: le queda, casi le queda y es para su hermano.
    Es de lo más ordinario, se lo digo antes de que lo descubra lavándola.
    -> ropa
* [¿Quién se la compra?]
    Marineros. Bajan con plata y suben con camisa. A veces, ni una cosa ni la otra.
    -> ropa
* {ocupada()} [¿Le vendió a algún inglés?]
    Tres ponchos en una semana. Uno pidió que fuera usado. Y que no lo anotara. #nota:Un inglés compró un poncho usado y pidió que no lo anotaran. Parece que alguno piensa irse.
    -> ropa

=== sastre ===
<- temas
<- comunes(-> sastre)
-> DONE
= temas
* [¿Me haría una casaca?]
    Le hago la casaca. El porte lo pone usted.
    Tres pruebas y una seña. La seña va primero, por experiencia.
    -> sastre
* [¿Qué se está usando?]
    Hace un mes, lo de Madrid. Ahora todos preguntan cómo la lleva el general.
    Le falta un ojo y tiene la mejor espalda que vi. No me deja tomarle medidas.
    -> sastre
* [¿Le pagan bien?]
    Los ricos pagan tarde y los pobres pagan en partes. Nadie se viste del todo.
    -> sastre

=== barberia ===
<- temas
<- comunes(-> barberia)
-> DONE
= temas
* [¿Me afeita?]
    Con cortina, agua tibia y navaja de verdad. La conversación va incluida y no se puede sacar.
    -> barberia
* [¿Y qué más hace?]
    Saco muelas, sangro y pongo ventosas. El médico ordena y yo trabajo: así se reparte la ciencia.
    Con la muela elegimos entre los dos cuál es. Si erramos, la otra es gratis.
    -> barberia
* [Usted debe enterarse de todo.]
    El que tiene la navaja en el cuello contesta. Yo ni pregunto: me gusta el silencio, pero no me lo respetan.
    -> barberia

=== zapateria ===
<- temas
<- comunes(-> zapateria)
-> DONE
= temas
* [¿Cuánto tarda un par?]
    Dos días, si no me hablan. Hoy va por tres.
    -> zapateria
* [¿Quién le enseñó?]
    Otro negro, maestro también. En esta ciudad media calle camina sobre zapatos nuestros.
    Cuando quisieron armar el gremio propusieron que un esclavo no pudiera ser maestro. El Cabildo les dijo que no. Les deben haber apretado los zapatos. #nota:Los zapateros quisieron un gremio sin maestros esclavos. El Cabildo lo rechazó.
    -> zapateria
* [Se me gastó la suela.]
    Ya vi. Camina como si buscara algo. El que busca gasta más del talón.
    -> zapateria

=== sombrereria ===
<- temas
<- comunes(-> sombrereria)
-> DONE
= temas
* [¿Cuál me queda bien?]
    El de ala. El de dos picos es para el que da órdenes, y usted vino preguntando.
    -> sombrereria
* [¿Cómo los hace?]
    Fieltro, vapor, goma y paciencia. La cabeza la trae el cliente, que es lo que menos calza.
    -> sombrereria
* [¿Vende muchos?]
    {ocupada(): Desde junio, menos. Hay que sacárselo cada vez que pasa un oficial, y la gente prefiere no tener.|Los necesarios. El que se saca mucho el sombrero lo gasta antes: vivo de los educados.}
    -> sombrereria

=== plateria ===
<- temas
<- comunes(-> plateria)
-> DONE
= temas
* [¿Qué está haciendo?]
    Un pie de mate. La plata baja del Potosí, y acá le enseñamos a tomar mate.
    -> plateria
* [¿Vende o guarda?]
    {ocupada():
        Este mes, guardo. La gente trae los candeleros para componer y no los viene a buscar. Dicen que acá están más seguros.
        Yo digo que sí y duermo arriba. #nota:Muchas familias dejaron la platería en lo del platero, para que no la vean los ingleses.
    - else:
        Vendo, cuando me pagan. Hay un obispo que me debe un cáliz. ¿Cómo le cobro? ¿Lo confieso?
    }
    -> plateria
* [¿Cómo sé que es plata?]
    Muérdala. Si se dobla la cuchara, es plata. Si se dobla el diente, es de otro platero.
    -> plateria

=== relojero ===
<- temas
<- comunes(-> relojero)
-> DONE
= temas
* [¿Me dice la hora?]
    Tengo once relojes y once horas. Elija una que le convenga.
    -> relojero
* [¿Qué le traen a componer?]
    {ocupada(): Relojes de bolsillo que se cayeron en junio. Todos pararon a la misma hora: cuando entraron los ingleses y hubo que correr.|Relojes que atrasan. El dueño también, pero eso no se compone.}
    -> relojero
* [¿Le queda tiempo?]
    Es lo único que entra roto y sale andando. A veces.
    -> relojero

=== talabarteria ===
<- temas
<- comunes(-> talabarteria)
-> DONE
= temas
* [¿Qué hace acá?]
    Lomillos, riendas, cinchas y estribos. El caballo es barato; lo que va arriba, no.
    -> talabarteria
* [¿Tiene trabajo?]
    De más. Hay quien encarga veinte cinchas y paga al contado. No pregunté para qué tantos caballos.
    Él tampoco me lo dijo. Nos entendimos bien. #nota:Alguien encargó veinte cinchas y las pagó al contado. Hay mucha gente ensillando.
    -> talabarteria
* [No sé andar a caballo.]
    Con un buen recado no se nota hasta el segundo zanjón.
    -> talabarteria

=== suelas ===
<- temas
<- comunes(-> suelas)
-> DONE
= temas
* [¿Qué es ese olor?]
    Cuero. Al mes uno no lo siente. Los demás lo sienten a uno.
    -> suelas
* [¿De dónde vienen los cueros?]
    Del campo, a carretadas. De la vaca acá se vende el cuero y se regala la vaca.
    -> suelas
* [¿A quién le vende?]
    Al zapatero, al talabartero y al barco. El barco paga mejor y discute en otro idioma.
    -> suelas

=== libreria ===
<- temas
<- comunes(-> libreria)
-> DONE
= temas
* [¿Qué se lee?]
    Vidas de santos, gramáticas y leyes. Lo otro se pide en voz baja.
    -> libreria
* [¿Y qué es lo otro?]
    ¿Vio el estante de arriba, el de los sermones? Hay uno en francés que no es un sermón.
    Yo lo tengo por el papel, que es muy bueno. #nota:En la librería hay un libro francés escondido entre los sermones.
    -> libreria
* [¿Hay algún diario?]
    Había. Ahora los bandos salen en dos idiomas y ninguno de los dos me convence.
    Papel sí tengo. En tiempos así la gente escribe más y firma menos.
    -> libreria

=== almacen ===
<- temas
<- comunes(-> almacen)
-> DONE
= temas
* [¿Qué guarda acá?]
    Yerba del Paraguay, vino de Mendoza, aguardiente de San Juan y azúcar. El barril de adelante es el que se prueba.
    Por mayor. Si quiere un jarro, la pulpería está en la esquina.
    -> almacen
* [¿Por qué la yerba viene en cuero?]
    Se cose mojado. Al secarse aprieta tanto que ni el que la cosió la puede sacar. A eso le dicen tercio.
    -> almacen
* [¿Sube todo?]
    Lo que viene por el río. Como no viene nada por el río, sube todo.
    -> almacen

=== velas ===
<- temas
<- comunes(-> velas)
-> DONE
= temas
* [¿Qué vende?]
    Velas de sebo y jabón. Los dos salen de la misma vaca. La vaca alumbra y limpia, y nadie le agradece.
    -> velas
* [¿Tiene de cera?]
    Eso es para la iglesia. Dios paga al contado; los demás, sebo.
    -> velas
* [¿Se vende mucho?]
    {ocupada():
        Desde que están los ingleses, el doble. La gente se queda despierta hablando bajito. #nota:Se venden el doble de velas: de noche, mucha gente se reúne.
    - else:
        En junio, sí. A las seis es de noche y todos descubren que les falta una.
    }
    -> velas

=== barraca ===
<- temas
<- comunes(-> barraca)
-> DONE
= temas
* [¿Qué hay acá?]
    Cueros, sebo y lo que espera barco. Hace un mes que todo espera barco.
    -> barraca
* [¿No hay barcos?]
    Hay de sobra. De los nuestros, ninguno.
    -> barraca
* [¿Cuánto vale un cuero?]
    Más que la vaca. La vaca nunca se enteró, por suerte.
    -> barraca

=== estanco ===
<- temas
<- comunes(-> estanco)
-> DONE
= temas
* [¿Me vende tabaco?]
    Solo el del Rey. Negro, en rama o en cigarros. El otro es contrabando y es mejor, pero yo no dije eso.
    -> estanco
* [¿De qué rey?]
    Ahí me agarra. {ocupada(): El cartel es de uno, la caja la cuenta el otro. Yo sigo pesando.|Del mismo que sale en la moneda. Nunca lo vi pasar por acá a buscar el vuelto.}
    -> estanco
* [¿Lo controla alguien?]
    Antes venía un inspector a ver si yo robaba. {ocupada(): Ahora viene un inglés a ver cuánto robaba el inspector.|Ya no viene. Se ve que le gustó cómo.}
    -> estanco

=== pulperia ===
<- temas
<- comunes(-> pulperia)
-> DONE
= temas
* [¿Qué tiene?]
    Yerba, velas, jabón, pan, ajo, vino y aguardiente. Y hilo. Siempre alguien pide hilo.
    -> pulperia
* [¿Fía?]
    Al vecino, sí. Al forastero, también, pero al contado.
    -> pulperia
* [¿Por qué siempre en la esquina?]
    Dos puertas. Por una entran y por la otra se van cuando viene la patrona.
    Algunos no consiguieron esquina. Ahí se entra y se sale por el mismo lado, que es más honesto.
    -> pulperia
* [¿De noche no abre?]
    Yo cierro. De noche se vende más, pero se barre vidrio hasta la mañana. Vaya a la de la plaza, que a ése le gusta. #nota:De noche cierran todas menos la pulpería de la plaza.
    -> pulperia

=== cafe ===
<- temas
<- comunes(-> cafe)
-> DONE
= temas
* [Un café.]
    Café, chocolate o licor. El café es para hablar de política. El chocolate, para hablar mal de los presentes.
    Si se queda parado no le cobro. Si se sienta, tampoco, pero me va a mirar distinto.
    -> cafe
* [¿Quién viene?]
    Comerciantes, escribanos y gente que dice que espera a alguien. Nunca llega nadie, pero vuelven a esperarlo.
    -> cafe
* {ocupada()} [¿Vienen ingleses?]
    Oficiales. Cuando entran, todos se ponen a hablar del tiempo. Nunca se habló tanto del tiempo. #nota:En el café, cuando entra un inglés, todos hablan del tiempo.
    -> cafe

=== fonda ===
<- temas
<- comunes(-> fonda)
-> DONE
= temas
* [¿Qué hay de comer?]
    Puchero. Ayer también. Mañana, lo que quede del puchero.
    -> fonda
* [¿A qué hora sirve?]
    Entre las dos y las tres. De acá comen todos los tenderos: les mando la vianda en lata y vuelve limpia. Del cajón, no tanto.
    -> fonda
* [¿Se queda a dormir alguien?]
    {ocupada():
        Hay camas. El general inglés paró en otra, cuando llegó. Desde entonces me fijo mucho en las sábanas, por si se cansa. #nota:Cuando llegó, el general inglés paró en la Fonda de los Tres Reyes.
    - else:
        Hay camas. El que ronca paga igual que los demás. El que escucha, también.
    }
    -> fonda

=== confiteria ===
<- temas
<- comunes(-> confiteria)
-> DONE
= temas
* [¿Qué dulces tiene?]
    Alfeñique, yemas, pasta de membrillo y licor de naranja. El licor está con los dulces para que las señoras puedan pedirlo.
    -> confiteria
* [¿Cuál es el mejor?]
    El que no está en el mostrador. Ése es para las monjas, que saben.
    -> confiteria
* [Eso es mucha azúcar.]
    Viene de la Habana y del Brasil. Cada vez que hay guerra, el dulce se pone amargo de precio.
    -> confiteria

=== herreria ===
<- temas
<- comunes(-> herreria)
-> DONE
= temas
* [¿Qué está forjando?]
    {ocupada(): Una reja. Desde junio todos quieren rejas. Antes las pedían lindas; ahora, gruesas.|Una reja, con firuletes. Es para una ventana que da a otra reja.}
    -> herreria
* [¿Hace herraduras?]
    Pocas. Acá el caballo anda descalzo, que no hay piedra que lo lastime. Las que cuelgan son para los de paso.
    -> herreria
* [¿Y otra cosa no le encargan?]
    ¿Otra cosa como qué? Puntas de chuza, por ejemplo, no. Nadie me encargó cuarenta puntas de chuza. #nota:El herrero jura que nadie le encargó cuarenta puntas de chuza.
    -> herreria

=== armero ===
<- temas
<- comunes(-> armero)
-> DONE
= temas
* [¿Arregla fusiles?]
    Arreglaba. Hubo que entregar las armas. Ahora compongo cerraduras, que también disparan, pero despacio.
    -> armero
* [¿Se entregaron todas?]
    Todas las que se entregaron, sí. #nota:Mandaron entregar las armas. El armero dice que se entregaron las que se entregaron.
    -> armero
* [¿Y eso que tapó?]
    Un asador. Largo. Con gatillo. Es para el asado de lejos.
    -> armero

=== carpinteria ===
<- temas
<- comunes(-> carpinteria)
-> DONE
= temas
* [¿Qué está haciendo?]
    Una puerta. La madera dura baja del Paraguay y llega enojada: hay que esperarla un año para que no se tuerza.
    -> carpinteria
* [¿Hace muebles?]
    Mesas, camas, arcones y cajones. Con los cajones no hay quejas: el cliente no vuelve.
    -> carpinteria
* [¿Le piden algo raro?]
    Un piso que se levante. En una casa cerca del Fuerte. Me hicieron jurar que no lo iba a contar.
    Y no lo conté. Usted lo escuchó solo. #nota:Un carpintero hizo un piso que se levanta, en una casa cerca del Fuerte.
    -> carpinteria

=== hojalateria ===
<- temas
<- comunes(-> hojalateria)
-> DONE
= temas
* [¿Qué vende?]
    Faroles, jarros, embudos y moldes. Si hace ruido al caerse, es mío.
    -> hojalateria
* [¿Arregla esto?]
    Todo se suelda. Menos la confianza. Eso lo dice el cura, yo sueldo jarros.
    -> hojalateria
* [¿Le compran faroles?]
    Hay bando: el que anda de noche, con luz. El bando lo escribieron ellos y los faroles los hago yo. Es la mejor parte de la invasión. #nota:De noche hay que andar con farol, por bando.
    -> hojalateria

=== panaderia ===
<- temas
<- comunes(-> panaderia)
-> DONE
= temas
* [¿Hay pan?]
    Del de hoy. El de ayer se lo llevaron los que dicen que es para los pollos.
    -> panaderia
* [¿Quién amasa?]
    Atrás. Hay gente libre y hay esclavos en el mismo horno. El pan sale igual y no se le nota a ninguno.
    Yo despacho. También amasé. Mire los brazos. #nota:En las panaderías trabajan juntos libres y esclavos.
    -> panaderia
* [¿Por qué está tan caro?]
    Porque hay dos mil bocas más que en mayo, y comen de pie y sin hablar.
    -> panaderia

=== botica ===
<- temas
<- comunes(-> botica)
-> DONE
= temas
* [¿Qué hay en los botes?]
    Quina, ruibarbo, láudano, ojos de cangrejo. Lo que cura lo dice el rótulo. Lo que mata, la cuchara.
    -> botica
* [No me siento bien.]
    Saque la lengua. Ajá. Guárdela y no se la muestre a nadie.
    Agua de la pila no tome. Agua del río, menos. Tome caldo y paciencia, que no los vendo.
    -> botica
* {ocupada()} [¿Le compran los ingleses?]
    Sus cirujanos. Piden en latín y pagan en plata. Con los dos idiomas nos entendemos. #nota:Los cirujanos ingleses compran sus remedios en la botica.
    -> botica
