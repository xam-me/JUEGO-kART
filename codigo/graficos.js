/* Efectos visuales: luz de borde, agua con reflejo, cielo, lluvia y filtro final */
window.Graficos = (() => {
  const T = THREE;
  const luzSol = { value:new T.Vector3(0.5,0.55,0.35).normalize() };
  // luz de borde (fresnel) + dispersión del sol en los bordes
  function borde(m, fuerza=0.35, color="#ffd9a0"){
    m.onBeforeCompile=s=>{ s.uniforms.cBorde={value:new T.Color(color)};
      s.fragmentShader="uniform vec3 cBorde;\n"+s.fragmentShader.replace("#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       totalEmissiveRadiance += cBorde*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.)*${fuerza.toFixed(2)};`); };
    m.customProgramCacheKey=()=>"borde"+fuerza;
    return m;
  }

  function cielo(escena){
    const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
      uniforms:{sol:luzSol,arriba:{value:new T.Color()},abajo:{value:new T.Color()},brillo:{value:1}},
      vertexShader:`varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`uniform vec3 sol,arriba,abajo; uniform float brillo; varying vec3 d;
        void main(){ vec3 n=normalize(d); vec3 c=mix(abajo,arriba,pow(clamp(n.y,0.,1.),.55));
          vec2 q=n.xz/(n.y+.12)*1.6; float nube=0., amp=.55;   // [v2] nubes
          for(int i=0;i<4;i++){ vec2 e=floor(q), f=fract(q); f=f*f*(3.-2.*f);
            #define H(p) fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453)
            nube+=amp*mix(mix(H(e),H(e+vec2(1,0)),f.x),mix(H(e+vec2(0,1)),H(e+vec2(1,1)),f.x),f.y); q*=2.1; amp*=.5; }
          c=mix(c, abajo*1.18+.04, smoothstep(.48,.82,nube)*smoothstep(.02,.25,n.y)*.8);
          float s=max(dot(n,sol),0.); c+=brillo*(vec3(8.,5.,2.5)*smoothstep(.9985,.9993,s)+vec3(1.,.55,.25)*pow(s,24.)*.6);
          gl_FragColor=vec4(c,1.); }`});
    const o=new T.Mesh(new T.SphereGeometry(3200,32,20),m); o.frustumCulled=false; escena.add(o); return o;
  }

  // AGUA con reflejo plano: la escena se dibuja otra vez desde "debajo"
  function agua(escena, renderer, altura){
    const rt=new T.WebGLRenderTarget(768,432,{type:T.HalfFloatType});
    const m=new T.ShaderMaterial({transparent:true,
      uniforms:{refl:{value:rt.texture},res:{value:new T.Vector2(1,1)},t:{value:0},usar:{value:1},niebla:{value:new T.Color()}},
      vertexShader:`varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader:`uniform sampler2D refl; uniform vec2 res; uniform float t,usar; uniform vec3 niebla; varying vec3 w;
        void main(){ vec2 o=vec2(sin(w.x*.21+t*1.4)+sin(w.z*.37-t), cos(w.z*.27+t*1.1)+sin(w.x*.41+t*.7))*.004;
          vec2 uv=gl_FragCoord.xy/res; vec3 r=texture2D(refl,vec2(uv.x,1.-uv.y)+o).rgb;
          vec3 v=normalize(cameraPosition-w); float f=.3+.7*pow(1.-max(v.y,0.),3.);
          vec3 c=mix(vec3(.01,.22,.28), mix(vec3(.3,.5,.65),r*vec3(.55,.82,1.),usar), f);
          c=mix(c,niebla,smoothstep(300.,1300.,length(cameraPosition-w)));
          gl_FragColor=vec4(c,.72+.25*f); }`});
    const p=new T.Mesh(new T.PlaneGeometry(9000,9000),m); p.rotation.x=-Math.PI/2; p.position.y=altura; escena.add(p);
    const cam=new T.PerspectiveCamera(), dir=new T.Vector3(), corte=[new T.Plane(new T.Vector3(0,1,0),-altura+0.05)];
    return { u:m.uniforms, reflejar(cp){
      cam.copy(cp); cam.getWorldDirection(dir); const obj=cp.position.clone().addScaledVector(dir,10);
      cam.position.y=2*altura-cp.position.y; obj.y=2*altura-obj.y; cam.up.set(0,1,0); cam.lookAt(obj); cam.updateMatrixWorld();
      p.visible=false; renderer.clippingPlanes=corte; renderer.setRenderTarget(rt); renderer.render(escena,cam);
      renderer.clippingPlanes=[]; renderer.setRenderTarget(null); p.visible=true;
    }};
  }

  function lluvia(escena){
    const n=2600, pos=new Float32Array(n*6), g=new T.BufferGeometry(); g.setAttribute("position",new T.BufferAttribute(pos,3));
    const m=new T.LineBasicMaterial({color:"#cfe4ff",transparent:true,opacity:0,depthWrite:false});
    const o=new T.LineSegments(g,m); o.frustumCulled=false; escena.add(o);
    const gota=Array.from({length:n},()=>[Math.random()*120-60,Math.random()*50,Math.random()*120-60]);
    return (dt,cam,fuerza)=>{ o.visible=fuerza>0.02; m.opacity=0.55*fuerza; if(!o.visible)return;
      gota.forEach((q,i)=>{ q[1]-=60*dt; if(q[1]<0)q[1]+=50; const x=cam.position.x+q[0], y=cam.position.y-20+q[1], z=cam.position.z+q[2];
        pos.set([x,y,z,x+0.15,y+1.7,z],i*6); }); g.attributes.position.needsUpdate=true; };
  }

  // FILTRO FINAL: oclusión, contorno de tinta, rayos de luz, brillo (bloom) y mapeo tonal ACES
  function filtro(renderer){
    const cuad=new T.Mesh(new T.PlaneGeometry(2,2)), esc=new T.Scene(), oc=new T.OrthographicCamera(-1,1,1,-1,0,1); esc.add(cuad);
    const vs=`varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
    const op={type:T.HalfFloatType};
    const base=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}); base.depthTexture=new T.DepthTexture(4,4);
    const a=new T.WebGLRenderTarget(4,4,op), b=new T.WebGLRenderTarget(4,4,op);
    const blur=new T.ShaderMaterial({vertexShader:vs,uniforms:{tex:{value:null},d:{value:new T.Vector2()},corte:{value:0}},
      fragmentShader:`uniform sampler2D tex; uniform vec2 d; uniform float corte; varying vec2 v;
        void main(){ vec3 s=vec3(0.); float w[5]=float[](.227,.194,.121,.054,.016);
          for(int i=-4;i<=4;i++){ vec3 c=texture2D(tex,v+d*float(i)).rgb; s+=max(c-corte,0.)*w[abs(i)]; }
          gl_FragColor=vec4(s,1.); }`});
    const fin=new T.ShaderMaterial({vertexShader:vs,
      uniforms:{tex:{value:base.texture},prof:{value:base.depthTexture},glow:{value:a.texture},px:{value:new T.Vector2()},
        cerca:{value:0.5},lejos:{value:7000},sol:{value:new T.Vector2()},rayos:{value:0},alta:{value:1},flash:{value:0}},
      fragmentShader:`uniform sampler2D tex,prof,glow; uniform vec2 px,sol; uniform float cerca,lejos,rayos,alta,flash; varying vec2 v;
        float z(vec2 p){ float d=texture2D(prof,p).x; return cerca*lejos/(lejos-d*(lejos-cerca)); }
        void main(){ vec3 c=texture2D(tex,v).rgb; float d=z(v);
          if(alta>.5){
            float ao=0.; for(int i=0;i<10;i++){ float an=float(i)*2.399; float r=(3.+float(i)*2.2)*clamp(25./d,.25,1.6);
              float q=d-z(v+vec2(cos(an),sin(an))*px*r); ao+=step(.12,q)*(1.-smoothstep(.6,3.,q)); }
            c*=1.-.55*ao/10.*(1.-smoothstep(120.,300.,d));
            vec2 ex=vec2(px.x*1.3,0.), ey=vec2(0.,px.y*1.3);
            float l=abs(z(v+ex)+z(v-ex)-2.*d)+abs(z(v+ey)+z(v-ey)-2.*d);
            c=mix(c,vec3(.02,.01,.04), smoothstep(.04,.12,l/d)*.75*(1.-smoothstep(90.,260.,d)));
            vec2 p=v, paso=(sol-v)/28.; float luz=0.;
            for(int i=0;i<28;i++){ p+=paso; luz+=step(3000.,z(clamp(p,0.,1.)))*(1.-float(i)/28.); }
            c+=vec3(1.,.72,.42)*luz/28.*rayos*(1.-smoothstep(0.,1.1,length(sol-v)));
          }
          c+=texture2D(glow,v).rgb*.75 + flash;
          c*=1.02; c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
          c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.12);
          c*=1.-.25*pow(length(v-.5)*1.25,3.);
          gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }`});
    const pasar=(m,dest)=>{ cuad.material=m; renderer.setRenderTarget(dest); renderer.render(esc,oc); };
    return { u:fin.uniforms,
      tam(w,h){ base.setSize(w,h); a.setSize(w>>2,h>>2); b.setSize(w>>2,h>>2); fin.uniforms.px.value.set(1/w,1/h); },
      dibujar(escena,cam){
        renderer.setRenderTarget(base); renderer.render(escena,cam);
        const w=a.width,h=a.height, pon=(t,x,y,co)=>{ blur.uniforms.tex.value=t; blur.uniforms.d.value.set(x/w,y/h); blur.uniforms.corte.value=co; };
        pon(base.texture,1.5,0,1.1); pasar(blur,b); pon(b.texture,0,1.5,0); pasar(blur,a);
        pon(a.texture,2.5,0,0); pasar(blur,b); pon(b.texture,0,2.5,0); pasar(blur,a);
        pasar(fin,null);
      }};
  }
  return {luzSol,borde,cielo,agua,lluvia,filtro};
})();
