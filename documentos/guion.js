/* [v2] GUION. Cada línea: [zona de la cámara, quién habla, texto]. Zonas: 0 desierto, 1 ciudad, 2 montaña, 3 playa */
window.GUION = {
  capitulos: [
    { titulo:"Capítulo 1 · La carta", clima:"normal", meta:3, objetivo:"Termina entre los 3 primeros",
      antes:[
        [3,"Narrador","Puerto Coral. Durante cuarenta años, el Taller Llanos reparó ambulancias, botes y camiones de agua. A quien no podía pagar, no se le cobraba."],
        [3,"Abuelo Tito","Llegó una carta de Voltrax. Compraron la deuda del taller. Si no pagamos al final de la temporada, lo derriban."],
        [1,"Eze","¿Deuda? Abuelo, nunca me hablaste de ninguna deuda."],
        [1,"Abuelo Tito","La pedí hace diez años, cuando tu padre se fue. No quería que crecieras pensando que nos faltaba algo."],
        [0,"Narrador","Queda un camino: el Gran Circuito Cuatro Mundos. Tres carreras. Un premio capaz de salvar el taller."],
        [0,"Eze","Entonces saca la lona del auto rojo. El que armaste con papá."] ],
      gana:[
        [1,"Cromo","Nada mal para un aprendiz. ¿Sabes quién me enseñó a mí a tomar esas curvas? Pregúntale al viejo."],
        [3,"Abuelo Tito","Es verdad. Víctor barría este taller cuando tenía doce años. Yo le enseñé a manejar... y un día le cerré la puerta."] ],
      pierde:"El auto respondió, pero tú todavía no confías en él. El abuelo aprieta una tuerca: «Otra vez. Frena antes de la curva, no dentro»." },
    { titulo:"Capítulo 2 · La tormenta", clima:"tormenta", meta:2, objetivo:"Termina entre los 2 primeros",
      antes:[
        [2,"Abuelo Tito","Víctor tomaba piezas para correr de noche. Lo eché delante de todos. Nunca le pregunté por qué: necesitaba el dinero para su madre."],
        [2,"Eze","Por eso quiere el terreno. No es negocio. Es una cuenta pendiente."],
        [1,"Marea","Ojo, rojo. Voltrax no quiere solo el taller: quiere todo el muelle. Si cae tu abuelo, caemos los demás."],
        [1,"Narrador","Esa noche la tormenta apagó medio pueblo. La carrera no se suspendió."],
        [2,"Abuelo Tito","Tu padre amaba la lluvia. Decía que ahí no gana el más rápido, sino el que sabe esperar."] ],
      gana:[
        [2,"Narrador","En la curva más alta, Cromo perdió el control y quedó contra la baranda. Eze bajó la velocidad... y esperó a que volviera a la pista."],
        [1,"Cromo","¿Por qué me esperaste? Pudiste ganar por media vuelta."],
        [1,"Eze","Porque en el Taller Llanos no se deja a nadie tirado. Eso lo aprendiste antes que yo."] ],
      pierde:"La lluvia cobra cada error. «El agua no perdona el apuro», dice el abuelo. «Sube neumáticos en el Garaje y vuelve»." },
    { titulo:"Capítulo 3 · El último amanecer", clima:"atardecer", meta:1, objetivo:"Gana la carrera",
      antes:[
        [0,"Abuelo Tito","Encontré esto en la guantera. Es la letra de tu padre: «Cuando Eze lo maneje, que no corra por mí. Que corra por los suyos»."],
        [3,"Narrador","Al amanecer, el pueblo entero llenó las tribunas. Pescadores, choferes, enfermeras: todos con algo que el taller les había arreglado."],
        [1,"Cromo","Si gano, Voltrax se queda con el muelle. Me lo prometieron como si fuera un premio."],
        [1,"Eze","¿Y lo es?"],
        [1,"Cromo","...No lo sé. Corre. No te voy a regalar nada."],
        [0,"Eze","No esperaba otra cosa."] ],
      gana:[
        [3,"Narrador","El premio pagó la deuda esa misma mañana. El muelle siguió siendo de quienes lo trabajan."],
        [3,"Cromo","Renuncié a Voltrax. ¿Todavía... necesitan a alguien que barra?"],
        [3,"Abuelo Tito","Necesitamos un mecánico. Mañana abrimos temprano."],
        [3,"Narrador","Y por primera vez en diez años, las luces del Taller Llanos quedaron encendidas toda la noche. FIN."] ],
      pierde:"Por un suspiro. El abuelo sonríe: «El plazo vence a medianoche. Pidieron revancha, y la aceptamos»." }
  ]
};
