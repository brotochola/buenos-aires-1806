// CUALQUIERA. El que no tiene archivo propio usa éste. Las frases salen de personas.js según quién es:
// oficio, genio, de dónde viene, qué le toca hacer ahora y el último chisme que corre.
EXTERNAL veces()
EXTERNAL momento()
EXTERNAL conoce(quien)
EXTERNAL sabe(dato)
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
VAR confianza = 0
VAR busca_juana = ""
VAR busca_ramon = ""
VAR busca_anselmo = ""
-> DONE

=== hola ===
{saludo}
{recuerdo != "": {recuerdo}}
-> charla

=== charla ===
* [¿Cómo se llama?]
    {dice_nombre} #nombre
    ~ confianza++
    -> charla
* [¿A qué se dedica?]
    {oficio} #nota:oficio
    ~ confianza++
    -> charla
* {confianza > 1} [¿Y le alcanza con eso?]
    {oficio2}
    ~ confianza++
    -> charla
* {confianza > 0} [¿Es de acá?]
    {origen}
    ~ confianza++
    -> charla
* [¿Qué piensa de los ingleses?]
    {desconfia && confianza < 2: ¿Y usted para quién pregunta? Primero diga quién es, después hablamos.|{ingleses}}
    -> charla
+ [¿Qué tiene que hacer ahora?]
    {tarea}
    -> charla
+ (chisme) {rumor != ""} [{chisme > 0: ¿Y qué más se dice?|¿Qué se cuenta por ahí?}]
    {desconfia && confianza < 1: -> no_cuento}
    {rumor} #rumor
    -> charla
* {busca_juana != ""} [¿Sabe dónde anda Juana, la de las tortas?]
    {busca_juana}
    -> charla
* {busca_anselmo != ""} [¿Vio a don Anselmo Arrieta?]
    {busca_anselmo}
    -> charla
* {busca_ramon != ""} [¿Y a Ramón, el carretero?]
    {busca_ramon}
    -> charla
+ [{veces() % 2 == 0: Me tengo que ir.|No le robo más tiempo.} #chau]
    {adios}
    -> DONE

=== no_cuento ===
No ando contando cosas a desconocidos. ¿Ni el nombre me pregunta?
-> charla
