/* Construye cada auto en 3D a partir de personajes/autos.js */
window.crearAuto = function(cfg){
  const T=THREE, g=new T.Group(), cuerpo=new T.Group(); g.add(cuerpo);
  const pintura=Graficos.borde(new T.MeshPhysicalMaterial({color:cfg.color,metalness:0.45,roughness:0.28,clearcoat:1,clearcoatRoughness:0.08}),0.7);
  const acento=Graficos.borde(new T.MeshStandardMaterial({color:cfg.color2,metalness:0.4,roughness:0.35}),0.5);
  const negro=new T.MeshStandardMaterial({color:"#141418",roughness:0.8});
  const cromo=new T.MeshStandardMaterial({color:"#d8dde6",metalness:0.9,roughness:0.25});
  // vidrio: la luz lo atraviesa (brillo interno cálido)
  const vidrio=Graficos.borde(new T.MeshPhysicalMaterial({color:"#7fc8ff",metalness:0.1,roughness:0.05,transparent:true,opacity:0.72,emissive:"#ff8a3d",emissiveIntensity:0.12,clearcoat:1}),1.1,"#ffb066");
  const poner=(geo,m,x,y,z,padre)=>{ const o=new T.Mesh(geo,m); o.position.set(x,y,z); o.castShadow=true; (padre||cuerpo).add(o); return o; };
  // carrocería "esculpida": perfil lateral extruido con bordes redondeados
  function perfil(pts,ancho,m){
    const s=new T.Shape(); s.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++){ const p=pts[i]; if(p.length===4) s.quadraticCurveTo(p[0],p[1],p[2],p[3]); else s.lineTo(p[0],p[1]); }
    const geo=new T.ExtrudeGeometry(s,{depth:ancho,bevelEnabled:true,bevelSize:0.18,bevelThickness:0.25,bevelSegments:4,curveSegments:14});
    geo.translate(0,0,-ancho/2); geo.rotateY(-Math.PI/2); return poner(geo,m,0,0,0);
  }
  const F={
    deportivo:{c:[[-2.3,0.45],[2.2,0.45],[2.55,0.55,2.45,0.85],[1.6,1.15,0.7,1.2],[-1.5,1.3],[-2.35,1.35,-2.3,0.9]], v:[[-1.3,1.25],[-0.8,2.0,0,1.95],[0.55,1.9,1.05,1.2]]},
    clasico:{c:[[-2.1,0.5],[2.1,0.5],[2.6,0.9,2.0,1.35],[0.9,1.5],[-1.4,1.5],[-2.4,1.45,-2.1,0.5]], v:[[-1.4,1.45],[-1.3,2.4,-0.4,2.3],[0.4,2.3,0.9,1.45]]},
    buggy:{c:[[-2.0,0.7],[1.9,0.7],[2.3,1.0],[1.7,1.35],[-1.7,1.35],[-2.1,1.0]], v:[[-1.0,1.35],[-0.8,1.9],[0.2,1.9],[0.7,1.35]]}
  }[cfg.forma] || null;
  const f=F||{c:[[-2,0.5],[2,0.5],[2,1.3],[-2,1.3]],v:[[-1,1.3],[-1,2],[0.5,2],[0.8,1.3]]};
  perfil(f.c,1.7,pintura); perfil(f.v,1.25,vidrio);
  poner(new T.BoxGeometry(0.45,0.06,1.5),acento,0,cfg.forma==="clasico"?1.7:1.5,1.45).rotation.x=0.04;
  if(cfg.forma==="buggy"){ [-0.75,0.75].forEach(x=>{ poner(new T.TorusGeometry(0.85,0.09,8,20,Math.PI),cromo,x,1.35,-0.4).rotation.y=Math.PI/2; });
    poner(new T.CylinderGeometry(0.09,0.09,1.5,8),cromo,0,2.2,-0.4).rotation.z=Math.PI/2; }
  if(cfg.aleron){ poner(new T.BoxGeometry(2.6,0.12,0.6),acento,0,2.0,-2.15); [-0.8,0.8].forEach(x=>poner(new T.BoxGeometry(0.12,0.75,0.3),negro,x,1.6,-2.1)); }
  poner(new T.BoxGeometry(2.3,0.22,0.5),negro,0,0.5,2.35);
  const faro=new T.MeshBasicMaterial({color:new T.Color(5,4.5,3)}), stop=new T.MeshBasicMaterial({color:new T.Color(4,0.15,0.1)});
  [-0.65,0.65].forEach(x=>{ poner(new T.SphereGeometry(0.17,12,8),faro,x,0.85,2.55); poner(new T.BoxGeometry(0.5,0.18,0.1),stop,x,1.1,-2.55);
    poner(new T.CylinderGeometry(0.14,0.17,0.4,10),cromo,x*0.8,0.65,-2.55).rotation.x=Math.PI/2; });
  // número y calcomanía
  const cv=document.createElement("canvas"); cv.width=cv.height=128; const x2=cv.getContext("2d");
  x2.fillStyle="#fff"; x2.beginPath(); x2.arc(64,64,60,0,7); x2.fill(); x2.fillStyle="#111"; x2.font="bold 70px sans-serif"; x2.textAlign="center"; x2.textBaseline="middle"; x2.fillText(cfg.numero,64,68);
  const nm=new T.MeshStandardMaterial({map:new T.CanvasTexture(cv),transparent:true}); nm.map.colorSpace=T.SRGBColorSpace;
  [-1,1].forEach(l=>{ poner(new T.PlaneGeometry(0.8,0.8),nm,l*1.12,0.95,0).rotation.y=l*Math.PI/2; });
  if(cfg.imagen){ const tx=new T.TextureLoader().load(cfg.imagen); tx.colorSpace=T.SRGBColorSpace;
    const d=poner(new T.PlaneGeometry(1.1,1.1),new T.MeshStandardMaterial({map:tx,transparent:true}),0,cfg.forma==="clasico"?1.76:1.58,1.4); d.rotation.x=-Math.PI/2; }
  // ruedas
  const gr=cfg.forma==="buggy"?0.72:0.58, ruedas=[];
  [[-1.25,1.55],[1.25,1.55],[-1.25,-1.55],[1.25,-1.55]].forEach(([x,z])=>{
    const eje=new T.Group(); eje.position.set(x,gr,z); g.add(eje); const giro=new T.Group(); eje.add(giro);
    const ll=new T.TorusGeometry(gr-0.2,0.22,10,22); ll.rotateY(Math.PI/2); poner(ll,negro,0,0,0,giro);
    const ar=new T.CylinderGeometry(gr-0.3,gr-0.3,0.3,14); ar.rotateZ(Math.PI/2); poner(ar,cromo,0,0,0,giro);
    for(let i=0;i<3;i++) poner(new T.BoxGeometry(0.34,(gr-0.3)*1.9,0.09),acento,0,0,0,giro).rotation.x=i*Math.PI/3;
    ruedas.push({eje,giro,delantera:z>0});
  });
  g.scale.setScalar(cfg.tamano);
  return {grupo:g,cuerpo,ruedas};
};
