/* [v2] Autos con carrocería "esculpida": secciones suaves unidas a lo largo del auto */
window.crearAuto = function(cfg, fantasma){
  const T=THREE, g=new T.Group(), cuerpo=new T.Group(); g.add(cuerpo);
  const pintura=Graficos.borde(new T.MeshPhysicalMaterial({vertexColors:true,metalness:0.5,roughness:0.24,clearcoat:1,clearcoatRoughness:0.05}),0.35);
  const liso=c=>Graficos.borde(new T.MeshPhysicalMaterial({color:c,metalness:0.45,roughness:0.3,clearcoat:1}),0.3);
  const base=liso(cfg.color), acento=liso(cfg.color2);
  const negro=new T.MeshStandardMaterial({color:"#101014",roughness:0.75});
  const goma=new T.MeshStandardMaterial({color:"#151517",roughness:0.95});
  const cromo=new T.MeshStandardMaterial({color:"#cfd5df",metalness:0.95,roughness:0.22});
  const vidrio=Graficos.borde(new T.MeshPhysicalMaterial({color:"#16324a",metalness:0.6,roughness:0.04,clearcoat:1,emissive:"#ff8a3d",emissiveIntensity:0.05}),0.9,"#ffb066");
  const poner=(geo,m,x,y,z,padre)=>{ const o=new T.Mesh(geo,m); o.position.set(x,y,z); o.castShadow=true; (padre||cuerpo).add(o); return o; };
  const caja=(a,b,c,m,x,y,z)=>poner(new T.BoxGeometry(a,b,c),m,x,y,z);

  const cr=(a,b,c,d,t)=>0.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  // cada sección: [z, mitad del ancho, altura abajo, altura arriba, redondez]
  function carroceria(sec, mat, franja){
    const filas=[], n=sec.length;
    for(let i=0;i<n-1;i++) for(let s=0;s<5;s++){ const t=s/5; filas.push(sec[i].map((_,k)=>cr(sec[Math.max(0,i-1)][k],sec[i][k],sec[i+1][k],sec[Math.min(n-1,i+2)][k],t))); }
    filas.push(sec[n-1]);
    const M=40, pos=[], col=[], idx=[], c1=new T.Color(cfg.color), c2=new T.Color(cfg.color2), bajo=new T.Color("#0d0d10");
    filas.forEach(([z,w,yb,yt,e])=>{ for(let j=0;j<M;j++){ const a=j/M*Math.PI*2, cx=Math.cos(a), sy=Math.sin(a), p=2/e;
      const x=Math.sign(cx)*Math.pow(Math.abs(cx),p)*w, y=(yb+yt)/2+Math.sign(sy)*Math.pow(Math.abs(sy),p)*(yt-yb)/2;
      pos.push(x,y,z); const c= sy<-0.55?bajo : (franja&&sy>0.5&&Math.abs(x)<0.32)?c2:c1; col.push(c.r,c.g,c.b); } });
    for(let i=0;i<filas.length-1;i++) for(let j=0;j<M;j++){ const a=i*M+j, b=i*M+(j+1)%M; idx.push(a,b,a+M, b,b+M,a+M); }
    [0,filas.length-1].forEach((f,k)=>{ const centro=pos.length/3, r=filas[f]; pos.push(0,(r[2]+r[3])/2,r[0]); col.push(bajo.r,bajo.g,bajo.b);
      for(let j=0;j<M;j++){ const a=f*M+j, b=f*M+(j+1)%M; k?idx.push(centro,a,b):idx.push(centro,b,a); } });
    const geo=new T.BufferGeometry(); geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(col,3)); geo.setIndex(idx); geo.computeVertexNormals();
    return poner(geo,mat,0,0,0);
  }
  const F={
    deportivo:{ cuerpo:[[-2.45,.85,.55,1.05,3],[-2.2,1.08,.4,1.3,3.5],[-1.4,1.18,.35,1.32,3.5],[-.4,1.02,.35,1.12,3.2],[.6,1.05,.35,1.08,3.2],[1.55,1.16,.35,1.02,3],[2.3,.95,.35,.78,3],[2.65,.55,.42,.6,2.5]],
      cabina:[[-1.7,.55,1.1,1.32,2.5],[-.9,.82,1.0,1.78,2.6],[-.1,.82,1.0,1.84,2.6],[.55,.75,.95,1.55,2.5],[1.2,.55,.9,1.06,2.4]], techo:[-.45,1.82] },
    gt:{ cuerpo:[[-2.5,.9,.55,1.2,3.5],[-2.1,1.15,.4,1.35,4],[-1.3,1.2,.32,1.3,4],[-.2,1.1,.32,1.14,3.6],[1.0,1.08,.32,1.04,3.4],[1.9,1.15,.32,.94,3.2],[2.55,.98,.32,.72,3],[2.85,.6,.36,.52,2.6]],
      cabina:[[-2.0,.5,1.15,1.35,2.5],[-1.2,.8,1.05,1.72,2.8],[-.45,.85,1.0,1.82,2.8],[.2,.76,.95,1.58,2.6],[.85,.56,.9,1.08,2.4]], techo:[-.7,1.8] },
    clasico:{ cuerpo:[[-2.4,.55,.6,1.0,2.2],[-2.0,.98,.45,1.35,2.5],[-1.2,1.1,.4,1.45,2.8],[-.2,.95,.42,1.38,2.8],[.9,.92,.42,1.36,2.6],[1.8,.98,.42,1.25,2.4],[2.4,.78,.45,1.05,2.2],[2.65,.35,.6,.85,2]],
      cabina:[[-1.4,.5,1.25,1.55,2.2],[-.8,.78,1.25,2.15,2.4],[0,.78,1.25,2.2,2.4],[.6,.65,1.2,1.75,2.3],[1.0,.45,1.15,1.4,2.2]], techo:[-.35,2.18] },
    buggy:{ cuerpo:[[-2.1,.7,.8,1.25,4],[-1.7,.92,.65,1.4,4],[-.6,.8,.65,1.3,4],[.6,.8,.65,1.3,4],[1.5,.85,.65,1.2,3.5],[2.15,.55,.75,.98,3]],
      cabina:[[-.9,.55,1.2,1.5,3],[-.4,.7,1.2,1.95,3],[.3,.68,1.2,1.9,3],[.8,.5,1.15,1.4,3]], techo:[-.05,1.93] }
  };
  const f=F[cfg.forma]||F.deportivo, buggy=cfg.forma==="buggy", gr=buggy?0.75:0.62;
  carroceria(f.cuerpo,pintura,true); carroceria(f.cabina,vidrio,false);
  caja(.72,.07,.85,base,0,f.techo[1],f.techo[0]);
  // guardabarros, faldones, parrilla y difusor
  [[-1,1.55],[1,1.55],[-1,-1.55],[1,-1.55]].forEach(([l,z])=>{
    const arco=new T.TorusGeometry(gr+.1,.13,10,20,Math.PI); arco.rotateY(Math.PI/2); arco.scale(1.9,1,1); poner(arco,base,l*1.1,gr,z); });
  [-1,1].forEach(l=>{ caja(.14,.16,1.6,negro,l*1.08,.45,0); caja(.3,.14,.22,base,l*1.02,1.35,.75); caja(.1,.1,.16,negro,l*.88,1.3,.75); });
  caja(1.5,.2,.14,negro,0,.55,2.62); caja(2.1,.08,.5,negro,0,.34,2.45); caja(1.9,.22,.35,negro,0,.5,-2.42);
  for(let i=-2;i<=2;i++) caja(.05,.24,.4,cromo,i*.36,.45,-2.5);
  if(buggy){ [-.78,.78].forEach(x=>poner(new T.TorusGeometry(.9,.08,8,20,Math.PI),cromo,x,1.3,-.4).rotation.y=Math.PI/2);
    for(let i=-1;i<=1;i++) poner(new T.SphereGeometry(.13,10,8),new T.MeshBasicMaterial({color:new T.Color(4,3.5,2)}),i*.35,2.2,-.4); 
    caja(1.56,.08,.08,cromo,0,2.2,-.4); }
  if(cfg.aleron){ caja(2.45,.09,.55,acento,0,1.95,-2.25); [-1.22,1.22].forEach(x=>caja(.07,.35,.65,base,x,1.93,-2.25)); [-.7,.7].forEach(x=>caja(.1,.65,.22,negro,x,1.6,-2.2)); }
  const faro=new T.MeshBasicMaterial({color:new T.Color(5,4.6,3.4)}), stop=new T.MeshBasicMaterial({color:new T.Color(3.5,.1,.08)});
  const zf=f.cuerpo[f.cuerpo.length-2], zt=f.cuerpo[0][0];
  [-1,1].forEach(l=>{ const o=poner(new T.SphereGeometry(.16,14,10),faro,l*zf[1]*.62,zf[3]-.04,zf[0]+.02); o.scale.set(1.5,.55,.8);
    caja(.55,.12,.08,stop,l*.55,1.03,zt-.04); poner(new T.CylinderGeometry(.13,.15,.35,12),cromo,l*.5,.62,zt-.05).rotation.x=Math.PI/2; });
  const cv=document.createElement("canvas"); cv.width=cv.height=128; const x2=cv.getContext("2d");
  x2.fillStyle="#fff"; x2.beginPath(); x2.arc(64,64,60,0,7); x2.fill(); x2.fillStyle="#111"; x2.font="bold 70px sans-serif"; x2.textAlign="center"; x2.textBaseline="middle"; x2.fillText(cfg.numero,64,68);
  const nt=new T.CanvasTexture(cv); nt.colorSpace=T.SRGBColorSpace; const nm=new T.MeshStandardMaterial({map:nt,transparent:true});
  const ancho=buggy?.86:cfg.forma==="clasico"?1.02:1.13;
  [-1,1].forEach(l=>poner(new T.PlaneGeometry(.68,.68),nm,l*ancho,.9,0).rotation.y=l*Math.PI/2);
  if(cfg.imagen){ const tx=new T.TextureLoader().load(cfg.imagen); tx.colorSpace=T.SRGBColorSpace;
    const d=poner(new T.PlaneGeometry(.8,.8),new T.MeshStandardMaterial({map:tx,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}),0,f.cuerpo[4][3]+.12,f.cuerpo[4][0]); d.rotation.x=-Math.PI/2; }
  // ruedas con llanta de 5 radios y disco de freno
  const ruedas=[];
  [[-1.18,1.55],[1.18,1.55],[-1.18,-1.55],[1.18,-1.55]].forEach(([x,z])=>{
    const eje=new T.Group(); eje.position.set(x,gr,z); g.add(eje); const giro=new T.Group(); eje.add(giro);
    const pf=[[gr-.22,-.23],[gr-.06,-.25],[gr,-.17],[gr,.17],[gr-.06,.25],[gr-.22,.23]].map(p=>new T.Vector2(p[0],p[1]));
    const ll=new T.LatheGeometry(pf,28); ll.rotateZ(Math.PI/2); poner(ll,goma,0,0,0,giro);
    const ar=new T.TorusGeometry(gr-.23,.045,8,28); ar.rotateY(Math.PI/2); const lado=Math.sign(x)*.2; poner(ar,cromo,lado,0,0,giro);
    const disco=new T.CylinderGeometry(gr-.3,gr-.3,.1,20); disco.rotateZ(Math.PI/2); poner(disco,negro,0,0,0,giro);
    for(let i=0;i<5;i++){ const r=new T.BoxGeometry(.08,gr-.24,.1); r.translate(0,(gr-.24)/2,0); poner(r,cromo,lado,0,0,giro).rotation.x=i*Math.PI*2/5; }
    const tapa=new T.CylinderGeometry(.1,.1,.12,10); tapa.rotateZ(Math.PI/2); poner(tapa,acento,lado*1.1,0,0,giro);
    ruedas.push({eje,giro,delantera:z>0});
  });
  g.scale.setScalar(cfg.tamano);
  if(fantasma){ const m=new T.MeshBasicMaterial({color:"#9fe8ff",transparent:true,opacity:.22,depthWrite:false}); g.traverse(o=>{ if(o.isMesh){o.material=m;o.castShadow=false;} }); }
  return {grupo:g,cuerpo,ruedas};
};
