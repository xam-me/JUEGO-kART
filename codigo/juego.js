/* La carrera: controles, física, rivales, cámara, historia e interfaz */
(() => {
const T=THREE, $=id=>document.getElementById(id), {N,ANCHO,pts,tan,izq,zonas,suave}=Mapa;
const VUELTAS=3, MURO=ANCHO/2+4;
const renderer=new T.WebGLRenderer({canvas:$("lienzo"),antialias:false,powerPreference:"high-performance"});
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFShadowMap;
const escena=new T.Scene(); escena.fog=new T.FogExp2("#f0b680",0.002);
const cam=new T.PerspectiveCamera(65,1,0.5,4000);
const sol=new T.DirectionalLight("#ffe0b0",2.6); sol.castShadow=true; sol.shadow.mapSize.set(2048,2048);
Object.assign(sol.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:300}); sol.shadow.bias=-0.0006; sol.shadow.radius=4; escena.add(sol,sol.target);
const hemi=new T.HemisphereLight("#bfd8ff","#7a5a3a",1.1); escena.add(hemi);
const cielo=Graficos.cielo(escena), U=Mapa.crear(escena,Graficos.borde);
const agua=Graficos.agua(escena,renderer,Mapa.AGUA), llover=Graficos.lluvia(escena), filtro=Graficos.filtro(renderer);
let alta=!matchMedia("(pointer:coarse)").matches;
function tam(){ const k=Math.min(devicePixelRatio,alta?1.5:1)*(alta?1:0.8); renderer.setPixelRatio(1); 
  const w=Math.round(innerWidth*k),h=Math.round(innerHeight*k); renderer.setSize(w,h,false); filtro.tam(w,h); agua.u.res.value.set(w,h); cam.aspect=innerWidth/innerHeight; cam.updateProjectionMatrix(); }
addEventListener("resize",tam); tam();

const autos=AUTOS.map((cfg,i)=>{ const a=crearAuto(cfg); escena.add(a.grupo); return Object.assign(a,{cfg,id:i}); });
let estado="menu", reloj=0, cuenta=0, linea=0, tLinea=0, vista=0, orden=autos.slice(), avisoT=0, flash=0;

function reiniciar(){
  autos.forEach((a,i)=>{ const puesto=i===0?5:i-1, idx=N-6-Math.floor(puesto/2)*7, lado=puesto%2?-4.5:4.5;
    const p=pts[idx], n=izq[idx];
    Object.assign(a,{idx,prog:idx-N,x:p.x+n.x*lado,z:p.z+n.z*lado,h:Math.atan2(tan[idx].x,tan[idx].z),v:0,deriva:0,turbo:30,usando:false,lat:lado,fin:null,carril:lado,golpe:0,vuelta:1});
    colocar(a,0); });
  reloj=0; orden=autos.slice();
}
function colocar(a,dt){
  const p=pts[a.idx], sig=pts[(a.idx+8)%N];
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
  if(estado==="historia"&&(e.code==="Enter"||e.code==="Space")&&!e.repeat) siguiente();
  if(estado==="historia"&&e.code==="Escape") largar();
  if(e.code==="KeyC") vista=(vista+1)%3;
  if(e.code==="KeyM") Sonido.silencio();
  if(e.code==="KeyQ"){ alta=!alta; tam(); avisar("Calidad "+(alta?"ALTA":"BAJA")); }
  if(e.code==="KeyR"&&(estado==="carrera"||estado==="fin")) largar(); });
addEventListener("keyup",e=>tecla[e.code]=false);
document.querySelectorAll("#tactil button").forEach(b=>{ const t=b.dataset.t, p=v=>e=>{e.preventDefault(); toque[t]=v;};
  b.addEventListener("pointerdown",p(true)); ["pointerup","pointercancel","pointerleave"].forEach(n=>b.addEventListener(n,p(false))); });
const entradaJugador=()=>({
  gas:tecla.ArrowUp||tecla.KeyW||toque.gas, freno:tecla.ArrowDown||tecla.KeyS||toque.freno,
  giro:((tecla.ArrowLeft||tecla.KeyA||toque.izq)?1:0)-((tecla.ArrowRight||tecla.KeyD||toque.der)?1:0),
  derrape:tecla.Space||toque.derrape, turbo:tecla.ShiftLeft||tecla.ShiftRight||toque.turbo });
function entradaRival(a){
  const j=(a.idx+10+Math.floor(a.v*0.35))%N, lado=a.carril*0.8+Math.sin(reloj*0.4+a.id*2)*2;
  const tx=pts[j].x+izq[j].x*lado, tz=pts[j].z+izq[j].z*lado;
  let d=Math.atan2(tx-a.x,tz-a.z)-a.h; d=Math.atan2(Math.sin(d),Math.cos(d));
  return {gas:true, freno:Math.abs(d)>0.5&&a.v>35, giro:Math.max(-1,Math.min(1,d*3)), derrape:false, turbo:a.turbo>60&&Math.abs(d)<0.08};
}

function mover(a,c,dt){
  let max=a.cfg.velocidad;
  if(a.id){ const dif=autos[0].prog-a.prog; max*=1+Math.max(-0.07,Math.min(0.08,dif*0.0003)); } // rivales que no se escapan
  const fuera=Math.abs(a.lat)>ANCHO/2+1.5;
  if(c.turbo&&a.turbo>1){ if(!a.usando&&a.id===0) Sonido.turbo(); a.usando=true; a.turbo-=30*dt; max+=18; a.v+=30*dt; } else a.usando=false;
  if(fuera) max*=0.55;
  if(c.gas) a.v+=(max-a.v)*0.55*dt; else a.v*=1-0.35*dt;
  if(c.freno) a.v-=38*dt;
  if(a.v>max) a.v+=(max-a.v)*2*dt;
  a.v=Math.max(-10,a.v);
  const z=zonas(a.x,a.z), mojado=z[1]+z[2];
  const derr=c.derrape&&c.giro&&a.v>20;
  a.deriva+=((derr?c.giro:0)-a.deriva)*Math.min(1,dt*(mojado>0.5?3:6));
  if(derr){ a.turbo+=22*dt; a.v*=1-0.06*dt; } a.turbo=Math.min(100,a.turbo+2*dt);
  a.giroV=(a.giroV||0)+(c.giro-(a.giroV||0))*Math.min(1,dt*(mojado>0.5?6:10));
  a.h+=a.giroV*(derr?2.0:1.45)*Math.min(1,Math.abs(a.v)/14)*Math.sign(a.v||1)*dt;
  a.x+=Math.sin(a.h)*a.v*dt; a.z+=Math.cos(a.h)*a.v*dt;
  // posición en la pista
  let m=1e18,k=a.idx; for(let o=-12;o<=20;o++){ const i=(a.idx+o+N)%N, d=(pts[i].x-a.x)**2+(pts[i].z-a.z)**2; if(d<m){m=d;k=i;} }
  let av=k-a.idx; if(av>N/2)av-=N; if(av<-N/2)av+=N; a.idx=k; a.prog+=av;
  const n=izq[k]; a.lat=(a.x-pts[k].x)*n.x+(a.z-pts[k].z)*n.z;
  if(Math.abs(a.lat)>MURO){ const e=a.lat-Math.sign(a.lat)*MURO; a.x-=n.x*e; a.z-=n.z*e;
    let d=Math.atan2(tan[k].x,tan[k].z)-a.h; d=Math.atan2(Math.sin(d),Math.cos(d)); a.h+=d*Math.min(1,dt*6);
    if(a.id===0&&a.v>20&&a.golpe<=0){ Sonido.choque(); a.golpe=0.6; a.v*=0.7; } a.v*=1-0.6*dt; }
  a.golpe-=dt;
  if(a.fin===null&&a.prog>=VUELTAS*N) a.fin=reloj;
  const v=Math.min(VUELTAS,Math.max(1,Math.floor(a.prog/N)+1));
  if(v>a.vuelta){ a.vuelta=v; if(a.id===0){ Sonido.vuelta(); avisar(v===VUELTAS?"¡ÚLTIMA VUELTA!":"Vuelta "+v); } }
}
function chocar(){
  for(let i=0;i<autos.length;i++) for(let j=i+1;j<autos.length;j++){ const a=autos[i],b=autos[j], dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d<3.4&&d>0.01){ const e=(3.4-d)/2, ux=dx/d,uz=dz/d; a.x-=ux*e; a.z-=uz*e; b.x+=ux*e; b.z+=uz*e;
      if(i===0&&a.golpe<=0){ Sonido.choque(); a.golpe=0.5; a.v*=0.93; } } }
}

function avisar(t,s=2){ $("aviso").textContent=t; avisoT=s; }
function mostrar(ids){ ["menu","hud","dialogo","tactil","fin"].forEach(i=>$(i).classList.toggle("oculto",!ids.includes(i))); }
function historia(){ estado="historia"; reiniciar(); linea=-1; mostrar(["dialogo"]); siguiente(); }
function siguiente(){ linea++; tLinea=0; const l=GUION.intro[linea]; if(!l) return largar(); $("quien").textContent=l.quien; $("texto").textContent=l.texto; }
function largar(){ reiniciar(); estado="cuenta"; cuenta=4; mostrar(matchMedia("(pointer:coarse)").matches?["hud","tactil"]:["hud"]); vistaLista=false; }
function terminar(){ estado="fin"; const p=orden.indexOf(autos[0])+1, g=p===1; g?Sonido.ganar():Sonido.perder();
  $("finT").textContent=g?"¡CAMPEÓN!":"Llegaste en el puesto "+p; $("finP").textContent=g?GUION.gana:GUION.pierde; mostrar(["fin"]); }
$("bJugar").onclick=()=>{ Sonido.iniciar(); $("bJugar").blur(); historia(); };
$("bDirecto").onclick=()=>{ Sonido.iniciar(); $("bDirecto").blur(); largar(); };
$("bOtra").onclick=()=>{ $("bOtra").blur(); largar(); };
$("dialogo").onclick=()=>siguiente();

const mini=$("mini").getContext("2d");
function interfaz(){
  const yo=autos[0], p=orden.indexOf(yo)+1;
  $("pos").textContent=p+"º / "+autos.length; $("vuelta").textContent="Vuelta "+yo.vuelta+" / "+VUELTAS;
  $("tiempo").textContent=Math.floor(reloj/60)+":"+(reloj%60).toFixed(1).padStart(4,"0");
  $("kmh").textContent=Math.round(Math.abs(yo.v)*3.6); $("turbo").style.width=yo.turbo+"%";
  mini.clearRect(0,0,180,180); mini.lineWidth=7;
  const col=["#f0a04b","#8d99ae","#5cb85c","#48cae4"], P=q=>[90+q.x*0.19,90+q.z*0.19];
  for(let z=0;z<4;z++){ mini.strokeStyle=col[z]; mini.beginPath(); for(let i=z*N/4;i<=(z+1)*N/4;i+=10) mini.lineTo(...P(pts[i%N])); mini.stroke(); }
  for(let i=autos.length-1;i>=0;i--){ const [x,y]=P(autos[i]); mini.fillStyle=autos[i].cfg.color; mini.strokeStyle="#fff"; mini.lineWidth=2; mini.beginPath(); mini.arc(x,y,i?4:6,0,7); mini.fill(); mini.stroke(); }
}

// AMBIENTE según la zona
const col=a=>a.map(c=>new T.Color(c));
const cArriba=col(["#3f7fd0","#232c44","#2c3a4c","#1c7ed6"]), cAbajo=col(["#ffbd7a","#5a5670","#8794a3","#ffd6a5"]), nieb=[0.0017,0.0038,0.0045,0.0012];
const mezcla=(dest,l,w)=>{ dest.setRGB(0,0,0); l.forEach((c,i)=>{ dest.r+=c.r*w[i]; dest.g+=c.g*w[i]; dest.b+=c.b*w[i]; }); };
const vCam=new T.Vector3(), vMira=new T.Vector3(), vSol=new T.Vector3(); let vistaLista=false;

let antes=performance.now();
function ciclo(ahora){
  requestAnimationFrame(ciclo);
  const dt=Math.min(0.05,Math.max(0,(ahora-antes)/1000)); antes=ahora;
  const yo=autos[0];
  if(estado==="cuenta"){ const p=Math.ceil(cuenta); cuenta-=dt; const n=Math.ceil(cuenta);
    if(n!==p&&n<=3&&n>0){ Sonido.cuenta(); avisar(""+n,1); }
    if(cuenta<=0){ estado="carrera"; Sonido.salida(); avisar("¡YA!",1); } }
  if(estado==="carrera"||estado==="fin"){
    reloj+=estado==="carrera"?dt:0;
    autos.forEach(a=>mover(a, a.id===0&&estado==="carrera"&&!window.PILOTO?entradaJugador():entradaRival(a), dt));
    chocar(); autos.forEach(a=>colocar(a,dt));
    orden.sort((a,b)=>(a.fin??1e9)-(b.fin??1e9)||b.prog-a.prog);
    if(estado==="carrera"&&yo.fin!==null) terminar();
  }
  // CÁMARA
  let foco=yo.grupo.position;
  if(estado==="historia"||estado==="menu"){
    tLinea+=dt; if(estado==="historia"&&tLinea>8) siguiente();
    const z=estado==="menu"?Math.floor(ahora/6000)%4:(GUION.intro[linea]||{zona:0}).zona;
    const t=estado==="menu"?(ahora/6000)%1:tLinea/8, i=Math.floor((z+0.3+t*0.35)*N/4)%N, p=pts[i], n=izq[i];
    const lado=z===3?-1:1;
    cam.position.set(p.x+n.x*9*lado-tan[i].x*22, p.y+12, p.z+n.z*9*lado-tan[i].z*22);
    cam.position.y=Math.max(cam.position.y,Mapa.altura(cam.position.x,cam.position.z)+5);
    cam.lookAt(p.x+tan[i].x*25,p.y+2,p.z+tan[i].z*25); foco=p;
  } else {
    const [d,al]=[[12,5],[20,9],[0.3,2.7]][vista], fx=Math.sin(yo.h), fz=Math.cos(yo.h);
    vCam.set(foco.x-fx*d,foco.y+al,foco.z-fz*d); vMira.set(foco.x+fx*10,foco.y+1.8,foco.z+fz*10);
    if(!vistaLista||vista===2){ cam.position.copy(vCam); vistaLista=true; } else cam.position.lerp(vCam,1-Math.exp(-9*dt));
    cam.lookAt(vMira); cam.fov=65+(yo.usando?12:0)+yo.v*0.08; cam.updateProjectionMatrix();
  }
  // CLIMA y luz
  const w=zonas(foco.x,foco.z), lluvia=suave(0.15,0.85,w[1]+w[2]);
  mezcla(cielo.material.uniforms.arriba.value,cArriba,w); mezcla(cielo.material.uniforms.abajo.value,cAbajo,w);
  escena.fog.color.copy(cielo.material.uniforms.abajo.value); escena.fog.density=w.reduce((s,v,i)=>s+v*nieb[i],0);
  sol.intensity=2.8-1.9*lluvia; hemi.intensity=1.2-0.25*lluvia; cielo.material.uniforms.brillo.value=1-lluvia;
  sol.position.copy(Graficos.luzSol.value).multiplyScalar(120).add(foco); sol.target.position.copy(foco); cielo.position.copy(cam.position);
  if(lluvia>0.8&&w[2]>0.6&&Math.random()<dt*0.12){ flash=0.7; Sonido.trueno(); } flash*=Math.exp(-9*dt);
  llover(dt,cam,lluvia); U.tiempo.value+=dt; agua.u.t.value+=dt; agua.u.usar.value=alta?1:0; agua.u.niebla.value.copy(escena.fog.color);
  cam.updateMatrixWorld(); vSol.copy(Graficos.luzSol.value).multiplyScalar(1000).add(cam.position).project(cam);
  filtro.u.sol.value.set(vSol.x*0.5+0.5,vSol.y*0.5+0.5);
  cam.getWorldDirection(vMira); filtro.u.rayos.value=vMira.dot(Graficos.luzSol.value)>0?0.55*(1-lluvia):0;
  filtro.u.alta.value=alta?1:0; filtro.u.flash.value=flash;
  Sonido.actualizar(w,lluvia,Math.abs(yo.v),Math.abs(yo.deriva)>0.4&&estado==="carrera",estado==="carrera"||estado==="cuenta");
  if(estado==="carrera"||estado==="cuenta"){ interfaz(); if((avisoT-=dt)<0) $("aviso").textContent=""; }
  if(alta && w[3]>0.02) agua.reflejar(cam);
  filtro.dibujar(escena,cam);
}
reiniciar(); requestAnimationFrame(ciclo);
window.JUEGO={autos,largar,historia,estado:()=>estado};
})();
