/* El mapa: pista, terreno, decorados. Zonas: 0 desierto, 1 ciudad, 2 montaña, 3 playa */
window.Mapa = (() => {
  const T = THREE, N = 3200,   // [v2] pista mucho más larga
        ANCHO = 24, AGUA = 0;
  const suave = (a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
  const hash=(x,y)=>{ const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); };
  function ruido(x,y){ const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
    return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v; }
  const fbm=(x,y)=>ruido(x,y)*0.55+ruido(x*2.1,y*2.1)*0.28+ruido(x*4.3,y*4.3)*0.17;
  function zonas(x,z){
    let a=Math.atan2(z,x); if(a<0)a+=Math.PI*2;
    const w=[0,1,2,3].map(i=>{ let d=Math.abs(a-(i+0.5)*Math.PI/2); d=Math.min(d,Math.PI*2-d); return 1-suave(0.62,0.95,d); });
    const s=w[0]+w[1]+w[2]+w[3]; return w.map(v=>v/s);
  }
  const ctrl=[];   // [v2] circuito de unos 6 km
  for(let i=0;i<72;i++){
    const a=i/72*Math.PI*2, r=900+110*Math.sin(3*a)+60*Math.sin(5*a+1)+34*Math.sin(9*a+2)+14*Math.sin(13*a), x=r*Math.cos(a), z=r*Math.sin(a), w=zonas(x,z);
    ctrl.push(new T.Vector3(x, 5+w[2]*46-w[3]*2.5, z));
  }
  const curva=new T.CatmullRomCurve3(ctrl,true);
  const pts=curva.getSpacedPoints(N).slice(0,N);
  const tan=pts.map((p,i)=>pts[(i+1)%N].clone().sub(pts[(i-1+N)%N]).setY(0).normalize());
  const izq=tan.map(t=>new T.Vector3(t.z,0,-t.x));
  const CEL=90, rejilla=new Map();   // [v2] rejilla para buscar rápido en un mapa grande
  for(let i=0;i<N;i+=2){ const k=Math.floor(pts[i].x/CEL)+","+Math.floor(pts[i].z/CEL); (rejilla.get(k)||rejilla.set(k,[]).get(k)).push(i); }
  function cercano(x,z){ let m=1e18,k=0; const cx=Math.floor(x/CEL), cz=Math.floor(z/CEL);
    const probar=i=>{ const dx=pts[i].x-x,dz=pts[i].z-z,d=dx*dx+dz*dz; if(d<m){m=d;k=i;} };
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++) (rejilla.get((cx+a)+","+(cz+b))||[]).forEach(probar);
    if(m>CEL*CEL) for(let i=0;i<N;i+=16) probar(i);
    return {i:k,d:Math.sqrt(m)}; }
  function altura(x,z){
    const c=cercano(x,z), w=zonas(x,z), road=pts[c.i].y;
    let h = w[0]*(5+fbm(x*0.018,z*0.018)*16) + w[1]*5 + w[2]*(14+fbm(x*0.007,z*0.007)**2*230) + w[3]*(3+fbm(x*0.03,z*0.03)*3);
    const fuera=Math.hypot(x,z)-Math.hypot(pts[c.i].x,pts[c.i].z), costa=suave(2,14,fuera)*suave(ANCHO/2+5,ANCHO/2+26,c.d);   // el mar queda junto a la pista
    h = h*(1-w[3]*costa) + (-6)*w[3]*costa;
    const m=suave(ANCHO*0.5+5, ANCHO*0.5+38, c.d);
    return (road-0.35)*(1-m)+h*m;   // cerca de la pista el suelo sigue a la pista
  }

  function textura(n, fn){ const c=document.createElement("canvas"); c.width=c.height=n; const g=c.getContext("2d"), d=g.createImageData(n,n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){ const p=(y*n+x)*4, v=fn(x,y); d.data[p]=v[0]; d.data[p+1]=v[1]; d.data[p+2]=v[2]; d.data[p+3]=255; }
    g.putImageData(d,0,0); const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=8; return t; }
  // grano (color), relieve (mapa de normales) y brillo (mapa de rugosidad), todos con ruido procedural
  const alt=(x,y)=>fbm(x/6,y/6);
  const grano=()=>textura(256,(x,y)=>{const v=190+alt(x,y)*65; return [v,v,v];}); 
  const normal=()=>textura(256,(x,y)=>[128+(alt(x-1,y)-alt(x+1,y))*400, 128+(alt(x,y+1)-alt(x,y-1))*400, 255]);
  const rugos=()=>textura(128,(x,y)=>{const v=120+fbm(x/11,y/11)*135; return [v,v,v];});

  function crear(escena, borde){
    const U={tiempo:{value:0}};
    // TERRENO
    const G=new T.PlaneGeometry(3600,3600,440,440); G.rotateX(-Math.PI/2);
    const P=G.attributes.position, col=new Float32Array(P.count*3), c=new T.Color(), tmp=new T.Color();
    const base=["#d99a52","#5d626e","#5d7a45","#ecd49a"].map(s=>new T.Color(s));
    const L=441, H=new Float32Array(P.count);
    for(let k=0;k<P.count;k++) H[k]=altura(P.getX(k),P.getZ(k));
    for(let k=0;k<P.count;k++){
      const x=P.getX(k), z=P.getZ(k), h=H[k], w=zonas(x,z); P.setY(k,h);
      c.setRGB(0,0,0); w.forEach((v,i)=>{ tmp.copy(base[i]).multiplyScalar(v); c.add(tmp); });
      if(w[2]>0.1){ c.lerp(tmp.set("#7b746c"), suave(45,80,h)*w[2]); c.lerp(tmp.set("#f4f7ff"), suave(115,140,h)*w[2]); }
      const hueco=((H[k+1]??h)+(H[k-1]??h)+(H[k+L]??h)+(H[k-L]??h))/4-h;   // oclusión: oscurece huecos
      c.multiplyScalar((0.85+fbm(x*0.09,z*0.09)*0.3)*(1-Math.min(0.45,Math.max(0,hueco*0.12))));
      col.set([c.r,c.g,c.b],k*3);
    }
    G.setAttribute("color",new T.BufferAttribute(col,3)); G.computeVertexNormals();
    const tg=grano(), tn=normal(), tr=rugos(); [tg,tn,tr].forEach(t=>t.repeat.set(380,380));
    const mt=new T.MeshStandardMaterial({vertexColors:true,map:tg,normalMap:tn,roughnessMap:tr});
    mt.onBeforeCompile=s=>{ s.uniforms.tiempo=U.tiempo;   // cáusticas bajo el agua
      s.vertexShader="varying vec3 vW;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;");
      s.fragmentShader="varying vec3 vW; uniform float tiempo;\n"+s.fragmentShader.replace("#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         float bajo=smoothstep(.8,-.3,vW.y)*smoothstep(-7.,-1.,vW.y);
         vec2 q=vW.xz*.55; float k=abs(sin(q.x+sin(q.y+tiempo*1.3))+sin(q.y*1.2+sin(q.x*.8-tiempo)));
         totalEmissiveRadiance+=vec3(.5,.9,1.)*pow(max(0.,1.-k*.6),4.)*bajo*1.6;`); };
    const suelo=new T.Mesh(G,mt); suelo.receiveShadow=true; escena.add(suelo);

    // PISTA
    function cinta(desde,hasta,y,mat,rep){ const pos=[],uv=[],idx=[];
      for(let i=0;i<=N;i++){ const k=i%N,p=pts[k],n=izq[k];
        [desde,hasta].forEach((o,j)=>{ pos.push(p.x+n.x*o,p.y+y,p.z+n.z*o); uv.push(j,i/rep); });
        if(i<N){const a=i*2; idx.push(a,a+2,a+1,a+1,a+2,a+3);} }
      const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
      g.setAttribute("uv",new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
      mat.side=T.DoubleSide; const m=new T.Mesh(g,mat); m.receiveShadow=true; escena.add(m); return m; }
    const asf=textura(256,(x,y)=>{ let v=52+alt(x*3,y*3)*30; if((Math.abs(x-128)<3&&y<130)||x<9||x>246) v=225; return [v,v,v+4]; });
    const an=normal(); an.repeat.set(4,4);
    const asfalto=new T.MeshStandardMaterial({map:asf,normalMap:an,roughness:0.85,metalness:0.05});
    cinta(-ANCHO/2,ANCHO/2,0.05,asfalto,7);
    const piano=textura(64,(x,y)=>y<32?[220,40,40]:[240,240,240]);
    cinta(ANCHO/2,ANCHO/2+1.8,0.12,new T.MeshStandardMaterial({map:piano}),3);
    cinta(-ANCHO/2-1.8,-ANCHO/2,0.12,new T.MeshStandardMaterial({map:piano}),3);

    // DECORADOS
    let sem=7; const az=()=>(sem=(sem*16807)%2147483647)/2147483647;
    const M=new T.Object3D();
    function sembrar(geo,mat,zona,cant,dmin,dmax,esc,dy,recto){
      const im=new T.InstancedMesh(geo,mat,cant); let n=0;
      for(let t=0;t<cant*20&&n<cant;t++){
        const i=Math.floor((zona+az())*N/4)%N, lado=az()<0.5?-1:1, d=dmin+az()*(dmax-dmin);
        const x=pts[i].x+izq[i].x*d*lado, z=pts[i].z+izq[i].z*d*lado, h=altura(x,z);
        if(cercano(x,z).d<dmin-1 || h<0.8 || zonas(x,z)[zona]<0.6) continue;
        const s=esc[0]+az()*(esc[1]-esc[0]);
        M.position.set(x,h+dy*s,z); M.rotation.set(0, recto?Math.atan2(tan[i].x,tan[i].z):az()*6, 0); M.scale.setScalar(s); M.updateMatrix(); im.setMatrixAt(n++,M.matrix);
      }
      im.count=n; im.castShadow=true; im.receiveShadow=true; escena.add(im); return im;
    }
    const mat=(color,o)=>borde(new T.MeshStandardMaterial(Object.assign({color,roughness:0.85},o||{})));
    // roca "esculpida": esfera deformada con ruido
    const roca=new T.IcosahedronGeometry(3,4), rp=roca.attributes.position, v=new T.Vector3();
    for(let i=0;i<rp.count;i++){ v.fromBufferAttribute(rp,i); v.multiplyScalar(0.6+fbm(v.x*0.8+v.y,v.z*0.8-v.y)*0.85); v.y*=0.75; rp.setXYZ(i,v.x,v.y,v.z); }
    roca.computeVertexNormals();
    const unir=(partes)=>{ const pos=[],nor=[]; partes.forEach(g=>{ const n=g.index?g.toNonIndexed():g; pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); });
      const g=new T.BufferGeometry(); g.setAttribute("position",new T.Float32BufferAttribute(pos,3)); g.setAttribute("normal",new T.Float32BufferAttribute(nor,3)); return g; };
    const cil=(r1,r2,h,x,y,z,rz)=>{ const g=new T.CylinderGeometry(r1,r2,h,9); if(rz)g.rotateZ(rz); g.translate(x,y,z||0); return g; };
    // desierto
    sembrar(roca,mat("#b5703c"),0,380,20,120,[0.6,3.4],0.6);
    sembrar(unir([cil(.8,.8,9,0,4.5),cil(.45,.45,2.6,1.6,4,0,Math.PI/2),cil(.45,.45,3,2.7,5.4),cil(.45,.45,2.6,-1.6,5,0,Math.PI/2),cil(.45,.45,2.4,-2.7,6)]),mat("#3f7d3a"),0,330,18,100,[0.7,1.3],0);
    // ciudad: edificios con ventanas encendidas y faroles
    const vent=textura(128,(x,y)=>{ const on=(x%16>4&&x%16<13&&y%14>4&&y%14<11)&&hash(Math.floor(x/16),Math.floor(y/14))>0.35; return on?[255,205,120]:[0,0,0]; });
    ["#39465e","#5b4a6b","#2f5a66"].forEach(cl=>{
      const g=new T.BoxGeometry(14,34,14); g.translate(0,17,0);
      sembrar(g,mat(cl,{emissive:"#ffffff",emissiveMap:vent,emissiveIntensity:1.6,roughness:0.35,metalness:0.3}),1,120,27,110,[0.6,1.8],0,true);
    });
    const poste=unir([cil(.25,.35,10,0,5)]), foco=new T.SphereGeometry(0.8,10,8), haz=new T.ConeGeometry(5,10,20,1,true);
    const luzM=new T.MeshBasicMaterial({color:new T.Color(6,4.2,1.8)});
    const hazM=new T.MeshBasicMaterial({color:"#ffc870",transparent:true,opacity:0.07,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
    { const sitios=[]; for(let i=N/4;i<N/2;i+=22){ const l=(i/22)%2<1?-1:1; sitios.push([pts[i].x+izq[i].x*(ANCHO/2+4)*l, pts[i].y, pts[i].z+izq[i].z*(ANCHO/2+4)*l]); }
      [[poste,mat("#222831"),0],[foco,luzM,10],[haz,hazM,5]].forEach(([g,m,dy])=>{ const im=new T.InstancedMesh(g,m,sitios.length);
        sitios.forEach((p,n)=>{ M.position.set(p[0],p[1]+dy,p[2]); M.rotation.set(0,0,0); M.scale.setScalar(1); M.updateMatrix(); im.setMatrixAt(n,M.matrix); }); im.frustumCulled=false; escena.add(im); }); }
    // montaña
    const pino=unir([(()=>{const g=new T.ConeGeometry(4,7,9);g.translate(0,6,0);return g;})(),(()=>{const g=new T.ConeGeometry(3,6,9);g.translate(0,9,0);return g;})(),cil(.6,.8,3,0,1.5)]);
    sembrar(pino,mat("#2d5a3d"),2,900,18,140,[0.7,1.6],0);
    sembrar(roca,mat("#7d7a78"),2,230,19,90,[0.6,2.4],0.5);
    // playa
    const tronco=unir([cil(.4,.65,11,0,5.5)]), hojas=[];
    for(let i=0;i<7;i++){ const g=new T.SphereGeometry(1,8,6); g.scale(4,0.18,0.9); g.translate(3.4,0,0); g.rotateZ(-0.25); g.rotateY(i*0.9); g.translate(0,11,0); hojas.push(g); }
    sem=99; sembrar(tronco,mat("#8a5a35"),3,230,17,70,[0.8,1.3],0); sem=99; sembrar(unir(hojas),mat("#2f9e57"),3,230,17,70,[0.8,1.3],0);
    // arco de salida
    const arco=new T.Group(), am=mat("#ffd23f");
    [-1,1].forEach(l=>{ const b=new T.Mesh(new T.BoxGeometry(1.5,12,1.5),am); b.position.set(l*(ANCHO/2+2),6,0); b.castShadow=true; arco.add(b); });
    const lz=textura(64,(x,y)=>((x>>3)+(y>>3))%2?[20,20,20]:[250,250,250]); lz.repeat.set(9,1);
    const v2=new T.Mesh(new T.BoxGeometry(ANCHO+5.5,2.6,1),new T.MeshStandardMaterial({map:lz})); v2.position.y=12; arco.add(v2);
    arco.position.copy(pts[0]); arco.rotation.y=Math.atan2(tan[0].x,tan[0].z); escena.add(arco);
    lugares(escena,mat,textura);   // [v2]
    return U;
  }
  // [v2] puntos de referencia del mapa
  function lugares(escena,mat,textura){
    let sem=1234; const az=()=>(sem=(sem*16807)%2147483647)/2147483647;
    const pon=(geo,m,x,y,z,ry,padre)=>{ const o=new T.Mesh(geo,m); o.position.set(x,y,z); o.rotation.y=ry||0; o.castShadow=true; o.receiveShadow=true; (padre||escena).add(o); return o; };
    const enPista=(f,d,lado)=>{ const i=Math.floor(f*N)%N, x=pts[i].x+izq[i].x*d*lado, z=pts[i].z+izq[i].z*d*lado; return {i,x,z,y:pts[i].y,h:altura(x,z),r:Math.atan2(tan[i].x,tan[i].z)}; };
    const libre=(p,d)=>cercano(p.x,p.z).d>d;
    const letrero=(texto,fondo,color)=>{ const c=document.createElement("canvas"); c.width=512; c.height=128; const g=c.getContext("2d");
      g.fillStyle=fondo; g.fillRect(0,0,512,128); g.fillStyle=color; g.font="italic 900 66px sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(texto,256,68,480);
      const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; return new T.MeshBasicMaterial({map:t}); };
    const gris=mat("#9aa0aa",{roughness:.6}), blanco=mat("#e9e6df"), rojo=mat("#c0282d"), oscuro=mat("#262b33");
    // pórticos publicitarios sobre la pista
    [["TALLER LLANOS","#d7141a","#ffd23f",.015],["VOLTRAX","#10131c","#00f5d4",.31],["PUERTO CORAL","#1f6feb","#ffffff",.79],["VOLTRAX","#10131c","#00f5d4",.45],["CUATRO MUNDOS","#ffd23f","#1b1030",.14]].forEach(([t,f,c,q])=>{
      const p=enPista(q,0,1), g=new T.Group(); g.position.set(p.x,p.y,p.z); g.rotation.y=p.r; escena.add(g);
      [-1,1].forEach(l=>pon(new T.BoxGeometry(1,11,1),gris,l*(ANCHO/2+3),5.5,0,0,g));
      pon(new T.BoxGeometry(ANCHO+7,3.6,.6),oscuro,0,11.5,0,0,g);
      pon(new T.PlaneGeometry(16,3.2),letrero(t,f,c),0,11.5,-.32,Math.PI,g); });
    // tribunas con público en la salida
    const gente=new T.InstancedMesh(new T.SphereGeometry(.55,6,5),new T.MeshStandardMaterial({roughness:.8}),900), M=new T.Object3D(), c=new T.Color(); let n=0;
    [-1,1].forEach(l=>{ const p=enPista(.008,ANCHO/2+16,l), g=new T.Group(); g.position.set(p.x,p.y-.3,p.z); g.rotation.y=p.r; escena.add(g); g.updateMatrixWorld();
      for(let e=0;e<5;e++){ pon(new T.BoxGeometry(3,1.2*(e+1),46),e%2?blanco:gris,l*e*3,.6*(e+1),0,0,g);
        for(let k=0;k<90;k++){ M.position.set(l*(e*3+(az()-.5)*1.5),1.2*(e+1)+.5,-22+k*.49); M.position.applyMatrix4(g.matrixWorld); M.updateMatrix(); gente.setMatrixAt(n,M.matrix); gente.setColorAt(n++,c.setHSL(az(),.7,.55)); } }
      pon(new T.BoxGeometry(17,.4,48),rojo,l*6,11,0,0,g); [-23,23].forEach(z=>pon(new T.BoxGeometry(.6,11,.6),oscuro,l*13,5.5,z,0,g)); });
    gente.count=n; gente.frustumCulled=false; escena.add(gente);
    // flechas en las curvas cerradas
    const fl=letrero("> > >","#ffd23f","#10131c"), fr=letrero("< < <","#ffd23f","#10131c"); let ultimo=-99;
    for(let i=60;i<N-60;i+=10){ const a=tan[i], b=tan[(i+30)%N], giro=a.x*b.z-a.z*b.x;
      if(Math.abs(giro)>0.2 && i-ultimo>70){ ultimo=i; const l=giro>0?1:-1, p=enPista((i+30)/N,ANCHO/2+5,l), o=pon(new T.PlaneGeometry(7,1.8),giro>0?fl:fr,p.x,p.y+2.4,p.z,p.r+Math.PI); o.castShadow=false; } }
    // barandas en la montaña
    for(let i=N/2;i<N*3/4;i+=6) [-1,1].forEach(l=>{ const p=enPista(i/N,ANCHO/2+3.4,l); pon(new T.BoxGeometry(.3,.5,12.4),gris,p.x,p.y+.9,p.z,p.r).castShadow=false; });
    // desierto: mesetas y pirámides
    for(let k=0;k<34;k++){ const p=enPista((k+.5)/34*.23+.01,110+az()*200,az()<.5?-1:1); if(!libre(p,90))continue; const alto=30+az()*50, rad=18+az()*28;
      pon(new T.CylinderGeometry(rad*.62,rad,alto,9,3),mat("#a9582f"),p.x,p.h+alto/2-3,p.z,az()*6);
      pon(new T.CylinderGeometry(rad*.66,rad*.66,4,9),mat("#c9824a"),p.x,p.h+alto-3,p.z,az()*6); }
    [[.09,120,1,55],[.105,190,1,38]].forEach(([q,d,l,a])=>{ const p=enPista(q,d,l); if(libre(p,a)) pon(new T.ConeGeometry(a,a,4),mat("#d9a55c"),p.x,p.h+a/2-2,p.z,.6); });
    // ciudad: torres con punta luminosa
    for(let k=0;k<10;k++){ const p=enPista(.27+k*.021,130+az()*60,k%2?1:-1); if(!libre(p,60))continue; const a=90+az()*80;
      pon(new T.CylinderGeometry(7,11,a,8),mat("#2b3550",{metalness:.6,roughness:.25}),p.x,p.h+a/2,p.z);
      pon(new T.SphereGeometry(2,8,6),new T.MeshBasicMaterial({color:new T.Color(k%2?5:.3,1,k%2?.4:5)}),p.x,p.h+a+3,p.z); }
    // montaña: arcos de roca sobre la pista
    [.56,.575,.59,.69].forEach(q=>{ const p=enPista(q,0,1); pon(new T.TorusGeometry(ANCHO/2+6,4,8,18,Math.PI),mat("#6f6a66",{flatShading:true}),p.x,p.y-.5,p.z,p.r); });
    // playa: faro, sombrillas y veleros
    const f=enPista(.87,44,-1); if(libre(f,30)){ for(let k=0;k<5;k++) pon(new T.CylinderGeometry(5-k*.5,5.5-k*.5,8,16),k%2?rojo:blanco,f.x,Math.max(f.h,0)+4+k*8,f.z);
      pon(new T.SphereGeometry(3,14,10),new T.MeshBasicMaterial({color:new T.Color(6,5,2.5)}),f.x,Math.max(f.h,0)+43,f.z); }
    for(let k=0;k<40;k++){ const p=enPista(.77+az()*.21,17+az()*10,az()<.5?-1:1); if(p.h<1||!libre(p,16))continue;
      pon(new T.CylinderGeometry(.15,.15,4,6),blanco,p.x,p.h+2,p.z); pon(new T.ConeGeometry(2.8,1.4,10),mat(["#e63946","#1f6feb","#ffd23f"][k%3]),p.x,p.h+4.4,p.z); }
    for(let k=0;k<14;k++){ const p=enPista(.77+k*.015,60+az()*130,-1), q=enPista(.77+k*.015,60+az()*130,1), b=altura(p.x,p.z)<-2?p:q; if(altura(b.x,b.z)>-2)continue;
      const g=new T.Group(); g.position.set(b.x,0,b.z); g.rotation.y=az()*6; escena.add(g);
      pon(new T.BoxGeometry(3,1.4,9),blanco,0,.4,0,0,g); pon(new T.CylinderGeometry(.15,.15,11,6),oscuro,0,6,0,0,g);
      const v=pon(new T.ConeGeometry(3,9,3),blanco,0,6.5,1,0,g); v.scale.x=.1; }
  }
  return {N,ANCHO,AGUA,pts,tan,izq,zonas,altura,crear,suave};
})();
