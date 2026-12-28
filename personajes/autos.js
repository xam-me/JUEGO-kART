/* ============================================================
   [v2] AQUÍ SE CAMBIAN LOS AUTOS.
   color / color2 : colores ("#rrggbb"). color2 es la franja
   tamano         : 1 = normal
   forma          : "deportivo", "gt", "clasico" o "buggy"
   aleron         : true o false
   numero         : número en las puertas
   imagen         : calcomanía del capó, ej. "personajes/logo.png" (o null)
   velocidad      : velocidad máxima (50 a 66)
   El PRIMER auto es el tuyo (color y forma también se cambian en el Garaje).
   ============================================================ */
window.AUTOS = [
  { nombre:"Eze",   color:"#d7141a", color2:"#ffd23f", tamano:1,    forma:"deportivo", aleron:true,  numero:7,  imagen:null, velocidad:60 },
  { nombre:"Cromo", color:"#1b1e2b", color2:"#00f5d4", tamano:1.04, forma:"gt",        aleron:true,  numero:1,  imagen:null, velocidad:60 },
  { nombre:"Duna",  color:"#f08a00", color2:"#2b1a10", tamano:1,    forma:"buggy",     aleron:false, numero:23, imagen:null, velocidad:56.5 },
  { nombre:"Nube",  color:"#1f6feb", color2:"#ffffff", tamano:0.97, forma:"clasico",   aleron:false, numero:11, imagen:null, velocidad:56 },
  { nombre:"Roca",  color:"#1f8a3b", color2:"#e8e8e8", tamano:1.03, forma:"gt",        aleron:false, numero:44, imagen:null, velocidad:57.5 },
  { nombre:"Marea", color:"#7b2cbf", color2:"#ffd6ff", tamano:1,    forma:"deportivo", aleron:false, numero:9,  imagen:null, velocidad:57 }
];
/* [v2] Precio de cada carrocería en el Garaje y lo que mejora */
window.MODELOS = {
  deportivo:{ nombre:"Deportivo", precio:0,    velocidad:0, agarre:1.00 },
  clasico:  { nombre:"Clásico",   precio:1200, velocidad:0, agarre:1.10 },
  buggy:    { nombre:"Buggy",     precio:1800, velocidad:-1,agarre:1.18 },
  gt:       { nombre:"GT",        precio:3500, velocidad:3, agarre:1.08 }
};
