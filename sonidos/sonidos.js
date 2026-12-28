/* Todos los sonidos y la música se GENERAN CON CÓDIGO (Web Audio): no hay archivos ni derechos de autor. */
window.Sonido = (() => {
  let ac, master, motor, motorG, amb = {}, mudo = false, paso = 0, sig = 0, musica = 1, vol = 0.8;
  function ruido(tipo, frec, q) {            // ruido procedural filtrado
    const b = ac.createBuffer(1, ac.sampleRate*3, ac.sampleRate), d = b.getChannelData(0);
    let v = 0; for (let i=0;i<d.length;i++){ const w=Math.random()*2-1; v=(v+0.04*w)/1.04; d[i]= tipo==="lowpass"? v*3 : w*0.5; }
    const s=ac.createBufferSource(); s.buffer=b; s.loop=true;
    const f=ac.createBiquadFilter(); f.type=tipo; f.frequency.value=frec; f.Q.value=q||0.7;
    const g=ac.createGain(); g.gain.value=0; s.connect(f).connect(g).connect(master); s.start();
    return {g,f};
  }
  function tono(f, dur, tipo, vol, cuando, fin) {
    if(!ac) return; const t=ac.currentTime+(cuando||0), o=ac.createOscillator(), g=ac.createGain();
    o.type=tipo||"square"; o.frequency.setValueAtTime(f,t); if(fin) o.frequency.exponentialRampToValueAtTime(fin,t+dur);
    g.gain.setValueAtTime(vol||0.15,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o.connect(g).connect(master); o.start(t); o.stop(t+dur+0.05);
  }
  return {
    iniciar() {
      if (ac) { ac.resume(); return; }
      ac = new (window.AudioContext||window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value=0.8; master.connect(ac.destination);
      motor = ac.createOscillator(); motor.type="sawtooth"; motorG=ac.createGain(); motorG.gain.value=0;
      const f=ac.createBiquadFilter(); f.type="lowpass"; f.frequency.value=600; motor.connect(f).connect(motorG).connect(master); motor.start();
      amb.viento = ruido("bandpass",500,1.2); amb.ciudad = ruido("lowpass",220); amb.lluvia = ruido("highpass",2500);
      amb.mar = ruido("lowpass",700); amb.derrape = ruido("bandpass",1800,6);
    },
    // z = pesos [desierto, ciudad, montaña, playa]
    actualizar(z, lluvia, velocidad, derrapando, corriendo) {
      if(!ac) return; const t=ac.currentTime, a=(n,v)=>amb[n].g.gain.setTargetAtTime(v,t,0.3);
      a("viento", z[0]*0.22 + z[2]*0.3); a("ciudad", z[1]*0.35); a("lluvia", lluvia*0.16);
      a("mar", z[3]*(0.25+0.22*Math.sin(t*0.9))); a("derrape", derrapando?0.12:0);
      amb.viento.f.frequency.setTargetAtTime(400+200*Math.sin(t*0.6),t,0.2);
      motor.frequency.setTargetAtTime(48 + (velocidad%13)*5.5 + velocidad*1.3, t, 0.05);
      motorG.gain.setTargetAtTime(corriendo?0.07:0, t, 0.1);
      // música de fondo (compuesta por código)
      if (sig < t) sig = t;
      while (sig < t+0.25) {
        const bajo=[110,110,87.3,98], mel=[440,523,659,523,587,523,440,392,349,440,523,440,392,494,587,494];
        const c=Math.floor(paso/8)%4, d=sig-t;
        if(paso%2===0) tono(bajo[c],0.22,"triangle",0.11*musica+0.0001,d);
        if(corriendo && paso%2===0) tono(mel[c*4+(paso/2)%4],0.16,"square",0.025*musica+0.0001,d);
        if(paso%4===0) tono(120,0.12,"sine",0.18*musica+0.0001,d,40);
        paso++; sig+=0.17;
      }
    },
    choque(){ tono(160,0.25,"sawtooth",0.3,0,40); },
    cuenta(){ tono(440,0.25,"square",0.2); },
    salida(){ tono(880,0.6,"square",0.2); },
    turbo(){ tono(200,0.7,"sawtooth",0.18,0,900); },
    vuelta(){ tono(660,0.15,"square",0.15); tono(990,0.3,"square",0.15,0.15); },
    trueno(){ tono(70,1.6,"sawtooth",0.25,0,25); },
    ganar(){ [523,659,784,1047].forEach((f,i)=>tono(f,0.4,"square",0.2,i*0.18)); },
    perder(){ [392,330,262,196].forEach((f,i)=>tono(f,0.45,"triangle",0.3,i*0.25)); },
    silencio(){ mudo=!mudo; if(master) master.gain.value = mudo?0:vol; },
    ajustar(v,m){ vol=v; musica=m; if(master) master.gain.value = mudo?0:vol; }   // [v2] volumen
  };
})();
