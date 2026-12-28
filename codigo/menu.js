/* [v2] Menús, garaje, campeonato, opciones y guardado de la partida */
window.Menu = (() => {
  const J=window.JUEGO, panel=document.getElementById("panel");
  let datos={creditos:500, capitulo:0, forma:AUTOS[0].forma, color:AUTOS[0].color, comprados:["deportivo"], mejoras:{motor:0,turbo:0,neumaticos:0}, record:null, ajustes:{}, dificultad:1, vueltas:2};
  try{ Object.assign(datos, JSON.parse(localStorage.getItem("cuatroMundos")||"{}")); }catch(e){}
  const guardar=()=>{ datos.ajustes=J.ajustes; try{ localStorage.setItem("cuatroMundos",JSON.stringify(datos)); }catch(e){} };
  Object.assign(J.ajustes,datos.ajustes); J.aplicar(); J.vestir(datos.forma,datos.color);
  const reloj=t=>Math.floor(t/60)+":"+(t%60).toFixed(1).padStart(4,"0");

  // dibuja una pantalla: título, texto y botones {t, sub, f, clase, no}
  function pantalla(titulo, html, botones, clase){
    J.mostrar(["panel"]); panel.className="capa "+(clase||""); panel.innerHTML=titulo+(html||"");
    let caja=document.createElement("div"); caja.className="rejilla"; panel.appendChild(caja);
    botones.forEach(b=>{ if(b.fila){ const f=document.createElement("div"); f.className="fila"; panel.appendChild(f); b.fila.forEach(x=>f.appendChild(boton(x))); caja=document.createElement("div"); caja.className="rejilla"; panel.appendChild(caja); }
      else caja.appendChild(boton(b)); });
    panel.scrollTop=0;
  }
  function boton(b){ const e=document.createElement("button"); e.innerHTML=b.t+(b.sub?"<small>"+b.sub+"</small>":""); e.className=b.clase||""; e.disabled=!!b.no;
    if(b.color){ e.style.background=b.color; e.title=b.color; }
    e.onclick=()=>{ Sonido.iniciar(); J.aplicar(); e.blur(); b.f(); }; return e; }
  const volver=f=>({fila:[{t:"← Volver",clase:"sec",f:f||principal}]});

  function principal(){ J.irMenu(); pantalla("<h1>CUATRO MUNDOS</h1>","<p>La carrera por el Taller Llanos · Créditos: <b>"+datos.creditos+"</b></p>",[
    {t:"Campeonato",sub:"La historia en 3 capítulos",f:campeonato},
    {t:"Carrera rápida",sub:"Elige vueltas, rivales y clima",f:rapida},
    {t:"Contrarreloj",sub:datos.record?"Récord "+reloj(datos.record.t):"Marca tu mejor vuelta",f:()=>correr({modo:"tiempo",clima:"normal",dificultad:1,vueltas:3})},
    {t:"Garaje",sub:"Autos, colores y mejoras",f:garaje},
    {t:"Opciones",sub:"Gráficos, sonido y ayudas",f:()=>opciones(principal)},
    {t:"Cómo jugar",sub:"Controles",f:()=>ayuda(principal)} ]); }

  function campeonato(){ J.irMenu(); pantalla("<h2>Campeonato</h2>","<p>Gana créditos, mejora tu auto y avanza en la historia.</p>",
    GUION.capitulos.map((c,i)=>({t:(i<datos.capitulo?"✔ ":i>datos.capitulo?"🔒 ":"")+c.titulo,sub:c.objetivo,no:i>datos.capitulo,f:()=>capitulo(i)}))
    .concat([volver()])); }
  function capitulo(i){ const c=GUION.capitulos[i];
    J.dialogo(c.antes,()=>correr({modo:"historia",cap:i,clima:c.clima,dificultad:i===2?datos.dificultad:Math.max(0,datos.dificultad-(i?0:1)),vueltas:2})); }

  function rapida(){ const op=(campo,v,t)=>({t,clase:datos[campo]===v?"sec activo":"sec",f:()=>{ datos[campo]=v; guardar(); rapida(); }});
    pantalla("<h2>Carrera rápida</h2>","<p>Vueltas y dificultad:</p>",[
      {fila:[1,2,3].map(n=>op("vueltas",n,n+(n>1?" vueltas":" vuelta")))},
      {fila:["Fácil","Normal","Difícil"].map((t,i)=>op("dificultad",i,t))},
      {t:"Día",sub:"Lluvia en ciudad y montaña",f:()=>correr({modo:"rapida",clima:"normal",dificultad:datos.dificultad,vueltas:datos.vueltas})},
      {t:"Atardecer",f:()=>correr({modo:"rapida",clima:"atardecer",dificultad:datos.dificultad,vueltas:datos.vueltas})},
      {t:"Tormenta",sub:"Lluvia en todo el mapa",f:()=>correr({modo:"rapida",clima:"tormenta",dificultad:datos.dificultad,vueltas:datos.vueltas})},
      volver()]); }

  let actual=null;
  function correr(c){ actual=c; J.irMenu(); J.configurar(c,{mejoras:datos.mejoras,record:datos.record}); J.largar(); }

  J.alTerminar(r=>{
    const premio=actual.modo==="tiempo"?200:[1500,1000,700,450,300,200][r.puesto-1];
    datos.creditos+=premio;
    const c=actual.modo==="historia"?GUION.capitulos[actual.cap]:null, paso=c&&r.puesto<=c.meta;
    if(paso) datos.capitulo=Math.max(datos.capitulo,actual.cap+1);
    guardar();
    const resumen=()=>pantalla("<h1>"+(actual.modo==="tiempo"?"¡Listo!":r.puesto===1?"¡CAMPEÓN!":r.puesto+"º lugar")+"</h1>",
      (c&&!paso?"<p>"+c.pierde+"</p>":"")+"<p>Tiempo "+reloj(r.tiempo)+" · Mejor vuelta "+reloj(r.mejor||r.tiempo)+"<br>Ganaste <b>"+premio+"</b> créditos (tienes "+datos.creditos+")</p>",[
      paso&&actual.cap<2?{t:"Siguiente capítulo",f:()=>capitulo(actual.cap+1)}:{t:"Correr otra vez",f:()=>c?capitulo(actual.cap):correr(actual)},
      {t:"Garaje",f:garaje},{t:"Menú principal",clase:"sec",f:principal}]);
    if(paso) J.dialogo(c.gana,resumen); else resumen();
  });

  function garaje(){ J.irMenu(); J.garaje(true); verGaraje(); }
  function verGaraje(){
    const botones=Object.entries(MODELOS).map(([k,m])=>{ const mio=datos.comprados.includes(k);
      return {t:m.nombre,sub:datos.forma===k?"En uso":mio?"Usar":"Comprar · "+m.precio,clase:datos.forma===k?"activo":"",no:!mio&&datos.creditos<m.precio,
        f:()=>{ if(!mio){ datos.creditos-=m.precio; datos.comprados.push(k); } datos.forma=k; J.vestir(k,datos.color); guardar(); verGaraje(); }}; });
    botones.push({fila:["#d7141a","#1f6feb","#1f8a3b","#f4b400","#7b2cbf","#e9ecef","#14161c","#ff5fa2"].map(c=>({t:"",color:c,clase:"color"+(datos.color===c?" activo":""),
      f:()=>{ datos.color=c; J.vestir(datos.forma,c); guardar(); verGaraje(); }}))});
    [["motor","Motor","más velocidad"],["turbo","Turbo","carga más rápido"],["neumaticos","Neumáticos","dobla mejor"]].forEach(([k,n,d])=>{
      const nv=datos.mejoras[k], precio=600*(nv+1);
      botones.push({t:n+" "+"★".repeat(nv)+"☆".repeat(3-nv),sub:nv>=3?"Al máximo":d+" · "+precio,no:nv>=3||datos.creditos<precio,
        f:()=>{ datos.creditos-=precio; datos.mejoras[k]++; guardar(); verGaraje(); }}); });
    botones.push(volver());
    pantalla("<h2>Garaje</h2>","<p>Créditos: <b>"+datos.creditos+"</b></p>",botones,"lado");
  }

  function opciones(atras){ const a=J.ajustes, cambiar=(t,f,sub)=>({t,sub,f:()=>{ f(); J.aplicar(); guardar(); opciones(atras); }});
    pantalla("<h2>Opciones</h2>","",[
      cambiar("Gráficos: "+(a.calidad?"ALTOS":"BAJOS"),()=>a.calidad=!a.calidad,"Usa bajos si va lento"),
      cambiar("Guía de frenado: "+(a.guia?"SÍ":"NO"),()=>a.guia=!a.guia,"Azul: acelera. Rojo: frena"),
      cambiar("Música: "+(a.musica?"SÍ":"NO"),()=>a.musica=a.musica?0:1),
      cambiar("Volumen: "+Math.round(a.volumen*100)+"%",()=>a.volumen=a.volumen>=1?0:Math.round((a.volumen+0.2)*10)/10),
      volver(atras)]); }
  function ayuda(atras){ pantalla("<h2>Cómo jugar</h2>","<p>Flechas o WASD: manejar<br>Espacio: derrape (carga el turbo)<br>Shift: turbo<br>Esc o ☰: pausa · C: cámara · M: silencio · R: reiniciar</p><p>La guía del suelo se pone roja cuando vas muy rápido para la curva.</p>",[volver(atras)]); }

  function pausa(){ J.pausar(true); pantalla("<h2>Pausa</h2>","",[
    {t:"Continuar",f:()=>J.pausar(false)},{t:"Reiniciar carrera",f:()=>J.largar()},
    {t:"Opciones",f:()=>opciones(pausa)},{t:"Cómo jugar",f:()=>ayuda(pausa)},{t:"Salir al menú",clase:"sec",f:principal}]); }

  principal();
  return {pausa, principal, guardarRecord:r=>{ datos.record=r; guardar(); }};
})();
