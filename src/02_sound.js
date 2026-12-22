/* ================= SOUND ================= */
const SFX={ctx:null,on:true,buf:null,
  init(){ if(this.ctx) return; try{ const C=window.AudioContext||window.webkitAudioContext; if(!C) return; this.ctx=new C(); const n=this.ctx.sampleRate; this.buf=this.ctx.createBuffer(1,n,n); const d=this.buf.getChannelData(0); for(let i=0;i<n;i++) d[i]=R()*2-1; }catch(e){this.ctx=null} },
  noise(dur,freq,vol,type){ if(!this.on||!this.ctx||this.mute||FAST) return; try{ const c=this.ctx,t=c.currentTime,s=c.createBufferSource(); s.buffer=this.buf; const f=c.createBiquadFilter(); f.type=type||'lowpass'; f.frequency.value=freq; const g=c.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t,R()*0.4); s.stop(t+dur);}catch(e){} },
  tone(f0,f1,dur,vol,type){ if(!this.on||!this.ctx||this.mute||FAST) return; try{ const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain(); o.type=type||'sawtooth'; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+dur);}catch(e){} },
  shot(w){ if(w==='crossbow'){this.noise(0.12,1400,0.18,'bandpass');return} this.noise(w==='shotgun'||w==='lmg'?0.3:0.18,w==='pistol'?3200:2200,0.45); this.tone(170,45,0.12,0.22,'square'); },
  boom(){ this.noise(1.0,380,0.9); this.tone(90,28,0.7,0.5,'sine'); },
  groan(){ this.tone(rnd(85,125),rnd(55,75),0.8,0.09,'sawtooth'); },
  hit(){ this.noise(0.09,900,0.35,'bandpass'); },
  slash(){ this.noise(0.12,3500,0.25,'highpass'); },
  click(){ this.tone(900,700,0.03,0.04,'square'); },
  spit(){ this.noise(0.25,700,0.2,'bandpass'); },
};

