/* La carrera: controles, física, rivales, cámara, historia e interfaz */
(() => {
const T=THREE, $=id=>document.getElementById(id), {N,ANCHO,pts,tan,izq,zonas,suave}=Mapa;
const MURO=ANCHO/2+4, NM=Mapa.N;
let VUELTAS=2;
// [v2] modo de carrera y opciones (las cambia el menú)
const ajustes={calidad:!matchMedia("(pointer:coarse)").matches, guia:true, volumen:0.8, musica:1};
let carrera={modo:"rapida",clima:"normal",dificultad:1,vueltas:2}, mejoras={motor:0,turbo:0,neumaticos:0}, agarre=1, mejorVuelta=null, inicioVuelta=0, grabando=[], fantasma=null, record=null, pausado=false, alTerminar=()=>{};
const renderer=new T.WebGLRenderer({canvas:$("lienzo"),antialias:false,powerPreference:"high-performance"});
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFShadowMap;
const escena=new T.Scene(); escena.fog=new T.FogExp2("#f0b680",0.002);
const cam=new T.PerspectiveCamera(65,1,0.5,7000);
const sol=new T.DirectionalLight("#ffe0b0",2.6); sol.castShadow=true; sol.shadow.mapSize.set(2048,2048);
Object.assign(sol.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:300}); sol.shadow.bias=-0.0006; sol.shadow.radius=4; escena.add(sol,sol.target);
const hemi=new T.HemisphereLight("#bfd8ff","#7a5a3a",1.1); escena.add(hemi);
const cielo=Graficos.cielo(escena), U=Mapa.crear(escena,Graficos.borde);
const agua=Graficos.agua(escena,renderer,Mapa.AGUA), llover=Graficos.lluvia(escena), filtro=Graficos.filtro(renderer);
let alta=ajustes.calidad;
function tam(){ const k=Math.min(devicePixelRatio,alta?1.5:1)*(alta?1:0.8); renderer.setPixelRatio(1); 
  const w=Math.round(innerWidth*k),h=Math.round(innerHeight*k); renderer.setSize(w,h,false); filtro.tam(w,h); agua.u.res.value.set(w,h); cam.aspect=innerWidth/innerHeight; cam.updateProjectionMatrix(); }
addEventListener("resize",tam); tam();

const autos=AUTOS.map((cfg,i)=>{ const a=crearAuto(cfg); escena.add(a.grupo); return Object.assign(a,{cfg:Object.assign({},cfg),id:i}); });
// [v2] velocidad recomendada en cada punto de la pista según la curva (para rivales y guía de frenado)
const segura=pts.map((_,i)=>{ const a=tan[i], b=tan[(i+22)%NM]; const g=Math.acos(Math.max(-1,Math.min(1,a.x*b.x+a.z*b.z))); return Math.min(90,26/Math.max(0.05,g)*0.95+14); });
const guia=new T.InstancedMesh(new T.ConeGeometry(.7,1.8,3).rotateX(Math.PI/2).scale(1,.12,1),new T.MeshBasicMaterial({transparent:true,opacity:.7,depthWrite:false}),24); guia.frustumCulled=false; escena.add(guia);
const marca=new T.Object3D(), tono=new T.Color();
function pintarGuia(yo){
  guia.visible=ajustes.guia&&(estado==="carrera"||estado==="cuenta"); if(!guia.visible)return;
  for(let k=0;k<24;k++){ const i=(yo.idx+8+k*5-(yo.idx%5))%NM, p=pts[i]; marca.position.set(p.x,p.y+.2,p.z); marca.rotation.y=Math.atan2(tan[i].x,tan[i].z); marca.updateMatrix(); guia.setMatrixAt(k,marca.matrix);
    const e=yo.v-segura[i]; guia.setColorAt(k,tono.set(e>8?"#ff2b2b":e>0?"#ffd23f":"#36d6ff")); }
  guia.instanceMatrix.needsUpdate=true; guia.instanceColor.needsUpdate=true;
}
let estado="menu", reloj=0, cuenta=0, lineas=[], linea=0, tLinea=0, alFinDialogo=null, vista=0, orden=autos.slice(), avisoT=0, flash=0;

function reiniciar(){
  autos.forEach((a,i)=>{ const solo=carrera.modo==="tiempo", puesto=solo?0:(i===0?5:i-1), idx=NM-6-Math.floor(puesto/2)*7, lado=solo?0:(puesto%2?-4.5:4.5);
    const p=pts[idx], n=izq[idx];
    Object.assign(a,{idx,prog:idx-NM,x:p.x+n.x*lado,z:p.z+n.z*lado,h:Math.atan2(tan[idx].x,tan[idx].z),v:0,giroV:0,deriva:0,turbo:30,usando:false,lat:lado,fin:null,carril:lado||3,golpe:0,vuelta:1});
    a.grupo.visible=!(solo&&i>0); colocar(a,0); });
  reloj=0; orden=autos.slice(); inicioVuelta=0; grabando=[]; mejorVuelta=null; if(fantasma) fantasma.grupo.visible=false;
}
// [v2] cambia la forma y el color de tu auto desde el Garaje
function vestir(forma,color){
  const yo=autos[0]; yo.cfg=Object.assign({},AUTOS[0],{forma,color});
  escena.remove(yo.grupo); Object.assign(yo,crearAuto(yo.cfg)); escena.add(yo.grupo);
  if(fantasma) escena.remove(fantasma.grupo); fantasma=crearAuto(yo.cfg,true); fantasma.grupo.visible=false; escena.add(fantasma.grupo);
  colocar(yo,0);
}
function colocar(a,dt){
  const p=pts[a.idx], sig=pts[(a.idx+8)%NM];
  a.grupo.position.set(a.x,p.y+0.08,a.z);
  a.grupo.rotation.set(-Math.atan2(sig.y-p.y,Math.hypot(sig.x-p.x,sig.z-p.z))*Math.cos(a.h-Math.atan2(tan[a.idx].x,tan[a.idx].z)), a.h+a.deriva*0.35, 0,"YXZ");
  a.cuerpo.rotation.z+=((a.giroV||0)*Math.min(a.v,40)*0.0022-a.cuerpo.rotation.z)*Math.min(1,dt*8);
  a.cuerpo.position.y=Math.sin(performance.now()*0.03+a.id)*0.015*Math.min(1,a.v/20);
  a.ruedas.forEach(r=>{ r.giro.rotation.x+=a.v*dt/0.6; if(r.delantera) r.eje.rotation.y=(a.giroV||0)*0.4; });
}

// CONTROLES: todos los autos se manejan con el mismo objeto (así luego se puede hacer multijugador)
const tecla={}, toque={};
addEventListener("keydown",e=>{ tecla[e.code]=true;
  if(e.code.startsWith("Arrow")||e.code==="Space") e.preventDefault();
  if(e.code==="Escape"&&(estado==="carrera"||estado==="cuenta")){ window.Menu.pausa(); return; }
  if(estado==="historia"&&(e.code==="Enter"||e.code==="Space")&&!e.repeat) siguiente();
  if(estado==="historia"&&e.code==="Escape") finDialogo();
  if(e.code==="KeyC") vista=(vista+1)%3;
  if(e.code==="KeyM") Sonido.silencio();
  if(e.code==="KeyQ"){ alta=ajustes.calidad=!alta; tam(); avisar("Calidad "+(alta?"ALTA":"BAJA")); }
  if(e.code==="KeyR"&&estado==="carrera"&&!pausado) largar(); });
addEventListener("keyup",e=>tecla[e.code]=false);
document.querySelectorAll("#tactil button").forEach(b=>{ const t=b.dataset.t, p=v=>e=>{e.preventDefault(); toque[t]=v;};
  b.addEventListener("pointerdown",p(true)); ["pointerup","pointercancel","pointerleave"].forEach(n=>b.addEventListener(n,p(false))); });
const entradaJugador=()=>({
  gas:tecla.ArrowUp||tecla.KeyW||toque.gas, freno:tecla.ArrowDown||tecla.KeyS||toque.freno,
  giro:((tecla.ArrowLeft||tecla.KeyA||toque.izq)?1:0)-((tecla.ArrowRight||tecla.KeyD||toque.der)?1:0),
  derrape:tecla.Space||toque.derrape, turbo:tecla.ShiftLeft||tecla.ShiftRight||toque.turbo });
function entradaRival(a){
  const j=(a.idx+10+Math.floor(a.v*0.35))%NM, lado=a.carril*0.8+Math.sin(reloj*0.4+a.id*2)*2;
  const tx=pts[j].x+izq[j].x*lado, tz=pts[j].z+izq[j].z*lado;
  let d=Math.atan2(tx-a.x,tz-a.z)-a.h; d=Math.atan2(Math.sin(d),Math.cos(d));
  const tope=segura[(a.idx+14)%NM]*(0.94+carrera.dificultad*0.07);
  return {gas:a.v<tope+4, freno:a.v>tope+10, giro:Math.max(-1,Math.min(1,d*3)), derrape:false, turbo:a.turbo>60&&Math.abs(d)<0.08};
}

function mover(a,c,dt){
  let max=a.cfg.velocidad;
  if(a.id) max*=[0.91,0.98,1.04][carrera.dificultad]; else max+=MODELOS[a.cfg.forma].velocidad+mejoras.motor*2;   // [v2] dificultad y mejoras
  const firme=a.id?1.08:agarre+mejoras.neumaticos*0.07;
  if(a.id){ const dif=autos[0].prog-a.prog; max*=1+Math.max(-0.07,Math.min(0.08,dif*0.0003)); } // rivales que no se escapan
  const fuera=Math.abs(a.lat)>ANCHO/2+1.5;
  if(c.turbo&&a.turbo>1){ if(!a.usando&&a.id===0) Sonido.turbo(); a.usando=true; a.turbo-=30*dt; max+=18; a.v+=30*dt; } else a.usando=false;
  if(fuera) max*=0.55;
  if(c.gas) a.v+=(max-a.v)*0.55*dt; else a.v*=1-0.35*dt;
  if(c.freno) a.v-=38*dt;
  if(a.v>max) a.v+=(max-a.v)*2*dt;
  a.v=Math.max(-10,a.v);
  const z=zonas(a.x,a.z), mojado=carrera.clima==="tormenta"?1:z[1]+z[2];
  const derr=c.derrape&&c.giro&&a.v>20;
  a.deriva+=((derr?c.giro:0)-a.deriva)*Math.min(1,dt*(mojado>0.5?3:6));
  if(derr){ a.turbo+=(22+mejoras.turbo*6*(a.id?0:1))*dt; a.v*=1-0.06*dt; } a.turbo=Math.min(100,a.turbo+2*dt);
  a.giroV=(a.giroV||0)+(c.giro-(a.giroV||0))*Math.min(1,dt*(mojado>0.5?6:10));
  a.h+=a.giroV*(derr?2.0:1.45)*firme*Math.min(1,Math.abs(a.v)/14)*Math.sign(a.v||1)*dt;
  a.x+=Math.sin(a.h)*a.v*dt; a.z+=Math.cos(a.h)*a.v*dt;
  // posición en la pista
  let m=1e18,k=a.idx; for(let o=-12;o<=20;o++){ const i=(a.idx+o+NM)%NM, d=(pts[i].x-a.x)**2+(pts[i].z-a.z)**2; if(d<m){m=d;k=i;} }
  let av=k-a.idx; if(av>NM/2)av-=NM; if(av<-NM/2)av+=NM; a.idx=k; a.prog+=av;
  const n=izq[k]; a.lat=(a.x-pts[k].x)*n.x+(a.z-pts[k].z)*n.z;
  if(Math.abs(a.lat)>MURO){ const e=a.lat-Math.sign(a.lat)*MURO; a.x-=n.x*e; a.z-=n.z*e;
    let d=Math.atan2(tan[k].x,tan[k].z)-a.h; d=Math.atan2(Math.sin(d),Math.cos(d)); a.h+=d*Math.min(1,dt*6);
    if(a.id===0&&a.v>20&&a.golpe<=0){ Sonido.choque(); a.golpe=0.6; a.v*=0.7; } a.v*=1-0.6*dt; }
  a.golpe-=dt;
  if(a.fin===null&&a.prog>=VUELTAS*NM) a.fin=reloj;
  const v=Math.floor(a.prog/NM)+1;
  if(v>a.vuelta){ a.vuelta=v; if(a.id===0){ vueltaCompleta(); if(v<=VUELTAS){ Sonido.vuelta(); avisar(v===VUELTAS?"¡ÚLTIMA VUELTA!":"Vuelta "+v); } } }
}
function vueltaCompleta(){
  const t=reloj-inicioVuelta; inicioVuelta=reloj; if(mejorVuelta===null||t<mejorVuelta) mejorVuelta=t;
  if(carrera.modo==="tiempo"&&(!record||t<record.t)){ record={t,pasos:grabando}; window.Menu.guardarRecord(record); avisar("¡NUEVO RÉCORD!"); }
  grabando=[];
}
function chocar(){
  for(let i=0;i<autos.length;i++) for(let j=i+1;j<autos.length;j++){ const a=autos[i],b=autos[j], dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d<3.4&&d>0.01){ const e=(3.4-d)/2, ux=dx/d,uz=dz/d; a.x-=ux*e; a.z-=uz*e; b.x+=ux*e; b.z+=uz*e;
      if(i===0&&a.golpe<=0){ Sonido.choque(); a.golpe=0.5; a.v*=0.93; } } }
}

function avisar(t,s=2){ $("aviso").textContent=t; avisoT=s; }
const tactil=matchMedia("(pointer:coarse)").matches;
function mostrar(ids){ ["panel","hud","dialogo","tactil"].forEach(i=>$(i).classList.toggle("oculto",!ids.includes(i))); }
function dialogo(l,al){ estado="historia"; lineas=l; linea=-1; alFinDialogo=al; mostrar(["dialogo"]); siguiente(); }
function siguiente(){ linea++; tLinea=0; const l=lineas[linea]; if(!l) return finDialogo(); $("quien").textContent=l[1]; $("texto").textContent=l[2]; }
function finDialogo(){ const f=alFinDialogo; alFinDialogo=null; if(f) f(); }
$("dialogo").onclick=()=>siguiente();
function configurar(c,extra){ carrera=c; VUELTAS=c.vueltas; mejoras=extra.mejoras; agarre=MODELOS[autos[0].cfg.forma].agarre; record=extra.record||null; }
function largar(){ reiniciar(); pausado=false; estado="cuenta"; cuenta=4; mostrar(tactil?["hud","tactil"]:["hud"]); vistaLista=false; }
function pausar(v){ pausado=v; if(!v) mostrar(tactil?["hud","tactil"]:["hud"]); }
function irMenu(){ estado="menu"; pausado=false; reiniciar(); }
function terminar(){ estado="fin"; const p=carrera.modo==="tiempo"?1:orden.indexOf(autos[0])+1; p<=3?Sonido.ganar():Sonido.perder();
  alTerminar({puesto:p,tiempo:reloj,mejor:mejorVuelta}); }
$("bMenu").onclick=()=>{ $("bMenu").blur(); window.Menu.pausa(); };

const mini=$("mini").getContext("2d");
const reloj_=t=>Math.floor(t/60)+":"+(t%60).toFixed(1).padStart(4,"0");
function interfaz(){
  const yo=autos[0], p=orden.indexOf(yo)+1;
  $("pos").textContent=carrera.modo==="tiempo"?"Contrarreloj":p+"º / "+autos.length; $("vuelta").textContent="Vuelta "+Math.min(yo.vuelta,VUELTAS)+" / "+VUELTAS;
  $("tiempo").textContent=reloj_(reloj);
  $("mejor").textContent=carrera.modo==="tiempo"&&record?"Récord "+reloj_(record.t):mejorVuelta?"Mejor vuelta "+reloj_(mejorVuelta):"";
  $("marcha").textContent=yo.v<-0.5?"R":"M"+Math.min(6,1+Math.floor(Math.max(0,yo.v)/13));
  $("kmh").textContent=Math.round(Math.abs(yo.v)*3.6); $("turbo").style.width=yo.turbo+"%";
  mini.clearRect(0,0,190,190); mini.lineWidth=7;
  const col=["#f0a04b","#8d99ae","#5cb85c","#48cae4"], P=q=>[95+q.x*0.082,95+q.z*0.082];
  for(let z=0;z<4;z++){ mini.strokeStyle=col[z]; mini.beginPath(); for(let i=z*NM/4;i<=(z+1)*NM/4;i+=20) mini.lineTo(...P(pts[i%NM])); mini.stroke(); }
  for(let i=carrera.modo==="tiempo"?0:autos.length-1;i>=0;i--){ const [x,y]=P(autos[i]); mini.fillStyle=autos[i].cfg.color; mini.strokeStyle="#fff"; mini.lineWidth=2; mini.beginPath(); mini.arc(x,y,i?4:6,0,7); mini.fill(); mini.stroke(); }
}

// AMBIENTE según la zona
const col=a=>a.map(c=>new T.Color(c));
const cArriba=col(["#3f7fd0","#232c44","#2c3a4c","#1c7ed6"]), cAbajo=col(["#ffbd7a","#5a5670","#8794a3","#ffd6a5"]), nieb=[0.0009,0.0024,0.0026,0.0007];
const mezcla=(dest,l,w)=>{ dest.setRGB(0,0,0); l.forEach((c,i)=>{ dest.r+=c.r*w[i]; dest.g+=c.g*w[i]; dest.b+=c.b*w[i]; }); };
const vCam=new T.Vector3(), vMira=new T.Vector3(), vSol=new T.Vector3(); let vistaLista=false;

let antes=performance.now();
function ciclo(ahora){
  requestAnimationFrame(ciclo);
  const dt=Math.min(0.05,Math.max(0,(ahora-antes)/1000)); antes=ahora;
  const yo=autos[0];
  if(pausado){ filtro.dibujar(escena,cam); Sonido.actualizar([0,0,0,0],0,0,false,false); return; }
  if(estado==="cuenta"){ const p=Math.ceil(cuenta); cuenta-=dt; const n=Math.ceil(cuenta);
    if(n!==p&&n<=3&&n>0){ Sonido.cuenta(); avisar(""+n,1); }
    if(cuenta<=0){ estado="carrera"; Sonido.salida(); avisar("¡YA!",1); } }
  if(estado==="carrera"||estado==="fin"){
    reloj+=estado==="carrera"?dt:0;
    autos.forEach(a=>mover(a, a.id===0&&estado==="carrera"&&!window.PILOTO?entradaJugador():entradaRival(a), dt));
    if(carrera.modo!=="tiempo") chocar(); autos.forEach(a=>colocar(a,dt));
    if(carrera.modo==="tiempo"&&estado==="carrera"){   // [v2] auto fantasma de tu récord
      const n=Math.floor((reloj-inicioVuelta)*10); while(grabando.length<=n) grabando.push([+yo.x.toFixed(1),+yo.grupo.position.y.toFixed(1),+yo.z.toFixed(1),+yo.grupo.rotation.y.toFixed(2)]);
      const q=record&&record.pasos[n]; fantasma.grupo.visible=!!q; if(q){ fantasma.grupo.position.set(q[0],q[1],q[2]); fantasma.grupo.rotation.y=q[3]; } }
    orden.sort((a,b)=>(a.fin??1e9)-(b.fin??1e9)||b.prog-a.prog);
    if(estado==="carrera"&&yo.fin!==null) terminar();
  }
  // CÁMARA
  let foco=yo.grupo.position;
  if(estado==="garaje"){ const t=ahora/4000, q=yo.grupo.position; cam.position.set(q.x+Math.sin(t)*9.5,q.y+3.6,q.z+Math.cos(t)*9.5);
    const lado=innerWidth>innerHeight?3.2:0; cam.lookAt(q.x-Math.cos(t)*lado,q.y+.8,q.z+Math.sin(t)*lado); cam.fov=50; cam.updateProjectionMatrix(); }
  else if(estado==="historia"||estado==="menu"){
    tLinea+=dt; if(estado==="historia"&&tLinea>10) siguiente();
    const z=estado==="menu"?Math.floor(ahora/9000)%4:(lineas[linea]||[0])[0];
    const t=estado==="menu"?(ahora/9000)%1:tLinea/10, i=Math.floor((z+0.3+t*0.28)*NM/4)%NM, p=pts[i], n=izq[i];
    const lado=z===3?-1:1;
    cam.position.set(p.x+n.x*9*lado-tan[i].x*22, p.y+13, p.z+n.z*9*lado-tan[i].z*22);
    cam.position.y=Math.max(cam.position.y,Mapa.altura(cam.position.x,cam.position.z)+5);
    cam.lookAt(p.x+tan[i].x*25,p.y+2,p.z+tan[i].z*25); foco=p; cam.fov=65; cam.updateProjectionMatrix();
  } else {
    const [d,al]=[[12,5],[20,9],[0.3,2.7]][vista], fx=Math.sin(yo.h), fz=Math.cos(yo.h);
    vCam.set(foco.x-fx*d,foco.y+al,foco.z-fz*d); vMira.set(foco.x+fx*10,foco.y+1.8,foco.z+fz*10);
    if(!vistaLista||vista===2){ cam.position.copy(vCam); vistaLista=true; } else cam.position.lerp(vCam,1-Math.exp(-9*dt));
    cam.lookAt(vMira); cam.fov=65+(yo.usando?12:0)+yo.v*0.08; cam.updateProjectionMatrix();
  }
  // CLIMA y luz
  const w=zonas(foco.x,foco.z), clima=estado==="menu"||estado==="garaje"?"normal":carrera.clima, lluvia=clima==="tormenta"?1:suave(0.15,0.85,w[1]+w[2]);
  mezcla(cielo.material.uniforms.arriba.value,cArriba,w); mezcla(cielo.material.uniforms.abajo.value,cAbajo,w);
  escena.fog.color.copy(cielo.material.uniforms.abajo.value); escena.fog.density=w.reduce((s,v,i)=>s+v*nieb[i],0);
  if(clima==="tormenta"){ cielo.material.uniforms.arriba.value.multiplyScalar(.35); cielo.material.uniforms.abajo.value.multiplyScalar(.5); escena.fog.color.multiplyScalar(.5); }
  if(clima==="atardecer"){ cielo.material.uniforms.arriba.value.multiply(tono.setRGB(.9,.55,.75)); cielo.material.uniforms.abajo.value.multiply(tono.setRGB(1.15,.7,.5)); escena.fog.color.copy(cielo.material.uniforms.abajo.value); }
  sol.color.set(clima==="atardecer"?"#ffb070":"#ffe0b0"); sol.intensity=(2.8-1.9*lluvia)*(clima==="tormenta"?.5:1); hemi.intensity=1.2-0.25*lluvia; cielo.material.uniforms.brillo.value=1-lluvia;
  sol.position.copy(Graficos.luzSol.value).multiplyScalar(120).add(foco); sol.target.position.copy(foco); cielo.position.copy(cam.position);
  if(lluvia>0.8&&(w[2]>0.6||clima==="tormenta")&&Math.random()<dt*0.12){ flash=0.7; Sonido.trueno(); } flash*=Math.exp(-9*dt);
  llover(dt,cam,lluvia); U.tiempo.value+=dt; agua.u.t.value+=dt; agua.u.usar.value=alta?1:0; agua.u.niebla.value.copy(escena.fog.color);
  cam.updateMatrixWorld(); vSol.copy(Graficos.luzSol.value).multiplyScalar(1000).add(cam.position).project(cam);
  filtro.u.sol.value.set(vSol.x*0.5+0.5,vSol.y*0.5+0.5);
  cam.getWorldDirection(vMira); filtro.u.rayos.value=vMira.dot(Graficos.luzSol.value)>0?0.55*(1-lluvia):0;
  filtro.u.alta.value=alta?1:0; filtro.u.flash.value=flash;
  Sonido.actualizar(w,lluvia,Math.abs(yo.v),Math.abs(yo.deriva)>0.4&&estado==="carrera",estado==="carrera"||estado==="cuenta");
  pintarGuia(yo);
  if(estado==="carrera"||estado==="cuenta"){ interfaz(); if((avisoT-=dt)<0) $("aviso").textContent=""; }
  if(alta && w[3]>0.02) agua.reflejar(cam);
  filtro.dibujar(escena,cam);
}
reiniciar(); requestAnimationFrame(ciclo);
window.JUEGO={autos,largar,configurar,dialogo,pausar,irMenu,vestir,mostrar,ajustes,
  estado:()=>estado, garaje:v=>{ estado=v?"garaje":"menu"; }, alTerminar:f=>alTerminar=f,
  aplicar(){ alta=ajustes.calidad; tam(); Sonido.ajustar(ajustes.volumen,ajustes.musica); }};
})();
