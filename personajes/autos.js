/* ============================================================
   AQUÍ SE CAMBIAN LOS AUTOS. Es el único archivo que debes tocar.
   color / color2 : colores (formato "#rrggbb")
   tamano         : 1 = normal, 1.2 = 20% más grande
   forma          : "deportivo", "clasico" o "buggy"
   aleron         : true o false
   numero         : número pintado en el auto
   imagen         : calcomanía para el capó, ej. "personajes/logo.png" (o null)
   velocidad      : velocidad máxima (50 a 62 recomendado)
   El PRIMER auto de la lista es el tuyo.
   ============================================================ */
window.AUTOS = [
  { nombre:"Eze",    color:"#ff3b30", color2:"#ffd23f", tamano:1,    forma:"deportivo", aleron:true,  numero:7,  imagen:null, velocidad:60 },
  { nombre:"Cromo",  color:"#2b2d42", color2:"#00f5d4", tamano:1.08, forma:"deportivo", aleron:true,  numero:1,  imagen:null, velocidad:58.5 },
  { nombre:"Duna",   color:"#ff9f1c", color2:"#3a2618", tamano:1,    forma:"buggy",     aleron:false, numero:23, imagen:null, velocidad:56 },
  { nombre:"Nube",   color:"#3a86ff", color2:"#ffffff", tamano:0.95, forma:"clasico",   aleron:false, numero:11, imagen:null, velocidad:55 },
  { nombre:"Roca",   color:"#38b000", color2:"#111111", tamano:1.1,  forma:"buggy",     aleron:true,  numero:44, imagen:null, velocidad:54 },
  { nombre:"Marea",  color:"#9d4edd", color2:"#ffd6ff", tamano:1,    forma:"clasico",   aleron:true,  numero:9,  imagen:null, velocidad:55.5 }
];
