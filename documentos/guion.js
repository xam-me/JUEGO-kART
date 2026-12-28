/* GUION del juego. Puedes cambiar los textos. "zona" mueve la cámara: 0 desierto, 1 ciudad, 2 montaña, 3 playa */
window.GUION = {
  intro: [
    { zona:3, quien:"Narrador",    texto:"Puerto Coral. Durante cuarenta años, el Taller Llanos arregló gratis las ambulancias, los botes y los camiones de agua del pueblo." },
    { zona:3, quien:"Abuelo Tito", texto:"Eze... Voltrax compró la deuda del taller. Si no pagamos el domingo, lo derriban. Y sin taller, el pueblo se queda sin quien lo ayude." },
    { zona:0, quien:"Narrador",    texto:"Solo existe una forma de reunir ese dinero a tiempo: ganar el Gran Circuito Cuatro Mundos." },
    { zona:1, quien:"Cromo",       texto:"¿Con ese cacharro rojo? Yo corro para Voltrax. Cuando gane, tu taller será mi estacionamiento." },
    { zona:2, quien:"Abuelo Tito", texto:"Ese motor lo armamos tu padre y yo. Cuidado con la lluvia en la ciudad y en la montaña. Derrapa para cargar el turbo." },
    { zona:0, quien:"Eze",         texto:"No corro por el trofeo, abuelo. Corro para que las luces del taller sigan encendidas." }
  ],
  gana: "¡El Taller Llanos está a salvo! Esa noche todo Puerto Coral llevó sus faroles hasta la puerta. El abuelo Tito solo dijo: «Mañana abrimos temprano».",
  pierde: "Voltrax celebra... pero el abuelo sonríe: «El plazo es el domingo y aún queda una carrera. Ajusta las tuercas, campeón»."
};
