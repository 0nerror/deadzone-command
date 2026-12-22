/* ================= MUSIC: original chiptune score, Web Audio step sequencer with SNES-style echo ================= */
const MUSIC={on:(()=>{ try{ return localStorage.getItem('dz-music')!=='0'; }catch(e){ return true; } })(),
  ctx:null, out:null, echoIn:null, track:null, want:null, mode:'player', step:0, nextT:0, timer:null, jingleUntil:0};
const NOTE_IDX={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11};
function nfreq(n){ const m=/^([A-G](?:#|b)?)(-?\d)$/.exec(n); if(!m) return 0; const midi=(+m[2]+1)*12+NOTE_IDX[m[1]]; return 440*Math.pow(2,(midi-69)/12); }
function musicSetup(){
  if(MUSIC.ctx||!SFX.ctx) return; const c=SFX.ctx; MUSIC.ctx=c;
  MUSIC.out=c.createGain(); MUSIC.out.gain.value=MUSIC.on?0.55:0; MUSIC.out.connect(c.destination);
  const comp=c.createDynamicsCompressor(); comp.threshold.value=-18; comp.ratio.value=4; comp.connect(MUSIC.out); MUSIC.bus=comp;
  // SPC700-style echo: delay with filtered feedback
  const d=c.createDelay(1.0); d.delayTime.value=0.3; const fb=c.createGain(); fb.gain.value=0.34; const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=2400;
  const wet=c.createGain(); wet.gain.value=0.32; MUSIC.echoIn=c.createGain();
  MUSIC.echoIn.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(comp);
}
function voice(type,f,t,dur,o){
  const c=MUSIC.ctx; if(!c||!f) return;
  const g=c.createGain(); const flt=c.createBiquadFilter(); flt.type='lowpass'; flt.frequency.value=o.cut||2000; flt.Q.value=o.q||0.7;
  const oscs=[]; for(const [tp,det] of o.osc){ const os=c.createOscillator(); os.type=tp; os.frequency.value=f; os.detune.value=det||0; os.connect(flt); oscs.push(os); }
  if(o.vib){ const l=c.createOscillator(), lg=c.createGain(); l.frequency.value=5.6; lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(o.vib,t+0.18); l.connect(lg); for(const os of oscs) lg.connect(os.detune); l.start(t); l.stop(t+dur+0.4); }
  if(o.fenv){ flt.frequency.setValueAtTime(o.cut*o.fenv,t); flt.frequency.exponentialRampToValueAtTime(o.cut,t+0.12); }
  const a=o.a||0.005, r=o.r||0.06, v=o.v||0.2, sus=o.sus==null?0.7:o.sus;
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(Math.max(0.0001,v*sus),t+a+0.08);
  g.gain.setValueAtTime(Math.max(0.0001,v*sus),t+Math.max(a+0.08,dur)); g.gain.exponentialRampToValueAtTime(0.0001,t+Math.max(a+0.08,dur)+r);
  flt.connect(g); g.connect(MUSIC.bus); if(o.echo){ const s=c.createGain(); s.gain.value=o.echo; g.connect(s); s.connect(MUSIC.echoIn); }
  for(const os of oscs){ os.start(t); os.stop(t+dur+r+0.05); }
}
function drum(kind,t,v){
  const c=MUSIC.ctx; if(!c) return; v=v||1;
  if(kind==='k'){ const o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.setValueAtTime(140,t); o.frequency.exponentialRampToValueAtTime(42,t+0.13); g.gain.setValueAtTime(0.55*v,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.22); o.connect(g); g.connect(MUSIC.bus); o.start(t); o.stop(t+0.25); return; }
  const s=c.createBufferSource(); s.buffer=SFX.buf; const f=c.createBiquadFilter(); const g=c.createGain();
  if(kind==='s'){ f.type='bandpass'; f.frequency.value=1700; f.Q.value=0.8; g.gain.setValueAtTime(0.32*v,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.16);
    const o=c.createOscillator(), og=c.createGain(); o.type='triangle'; o.frequency.setValueAtTime(190,t); o.frequency.exponentialRampToValueAtTime(120,t+0.08); og.gain.setValueAtTime(0.18*v,t); og.gain.exponentialRampToValueAtTime(0.001,t+0.09); o.connect(og); og.connect(MUSIC.bus); o.start(t); o.stop(t+0.1);
    const se=c.createGain(); se.gain.value=0.25; g.connect(se); se.connect(MUSIC.echoIn); }
  else { f.type='highpass'; f.frequency.value=7200; g.gain.setValueAtTime((kind==='o'?0.07:0.05)*v,t); g.gain.exponentialRampToValueAtTime(0.001,t+(kind==='o'?0.12:0.035)); }
  s.connect(f); f.connect(g); g.connect(MUSIC.bus); s.start(t,Math.random()*0.5); s.stop(t+0.2);
}
const INST={
  bass:{osc:[['square',0],['triangle',0]],cut:700,fenv:2.2,q:2,v:0.22,a:0.004,r:0.05,sus:0.6},
  lead:{osc:[['square',-5],['sawtooth',6]],cut:2600,v:0.085,a:0.01,r:0.12,sus:0.75,vib:9,echo:0.55},
  flute:{osc:[['triangle',0],['sine',1200]],cut:3000,v:0.12,a:0.04,r:0.25,sus:0.8,vib:12,echo:0.6},
  arp:{osc:[['square',0]],cut:1600,fenv:2.5,v:0.045,a:0.003,r:0.05,sus:0.3,echo:0.45},
  pad:{osc:[['sawtooth',-9],['sawtooth',9]],cut:800,v:0.045,a:0.35,r:0.6,sus:0.9,echo:0.35},
  low:{osc:[['sawtooth',0],['square',-12]],cut:420,q:4,v:0.12,a:0.01,r:0.2,sus:0.8},
  bell:{osc:[['sine',0],['square',1200]],cut:3600,v:0.07,a:0.002,r:0.5,sus:0.2,echo:0.7},
};
// ---- score helpers ----
const ch=s=>s.split(' ');
function melody(spec){ const out=[]; for(const bar of spec){ const ev=[]; let st=0; for(const tok of bar.split(' ')){ const [n,l]=tok.split(':'); if(n!=='-') ev.push([st,n,+l]); st+=+l; } out.push(ev); } return out; }
function arpBars(chords,pat,len){ return chords.map(cs=>{ const ev=[]; for(let i=0;i<16;i+=len) ev.push([i,cs[pat[(i/len)%pat.length]],len]); return ev; }); }
function eighths(bars){ return bars.map(b=>ch(b).map((n,i)=>[i*2,n,2]).filter(e=>e[1]!=='-')); }
function padBars(chords){ return chords.map(cs=>cs.map(n=>[0,n,16])); }
// ---- TRACK 1: "Dead Ground" (tactical, D minor, i-VI-VII-V) ----
const T_CH=[ch('D4 F4 A4 D5'),ch('Bb3 D4 F4 Bb4'),ch('C4 E4 G4 C5'),ch('A3 C#4 E4 A4')];
const TACT={bpm:116,
  bass:eighths(['D2 D3 D2 D3 A2 D3 F2 A2','Bb1 Bb2 Bb1 Bb2 F2 Bb2 D2 F2','C2 C3 C2 C3 G2 C3 E2 G2','A1 A2 A1 A2 E2 A2 C#3 E2']),
  arp:arpBars(T_CH,[0,1,2,3,2,1,2,3],2),
  pad:padBars([ch('D3 A3 F4'),ch('Bb2 F3 D4'),ch('C3 G3 E4'),ch('A2 E3 C#4')]),
  lead:melody(['A4:4 F4:2 A4:2 D5:6 C5:2','Bb4:4 A4:2 G4:2 F4:6 G4:2','E4:4 G4:2 C5:2 E5:4 D5:2 C5:2','C#5:6 A4:2 E4:4 A4:4',
               'D5:2 E5:2 F5:4 E5:2 D5:2 C5:4','D5:6 Bb4:2 F4:8','G4:2 A4:2 Bb4:2 C5:2 E5:4 G5:4','F5:4 E5:4 C#5:4 A4:4',
               '-:16','-:16','-:16','-:8 E5:2 F5:2 G5:4',
               'A5:6 G5:2 F5:4 E5:2 D5:2','D5:4 C5:2 Bb4:2 C5:4 D5:4','E5:4 G5:4 C5:4 E5:4','C#5:8 E5:4 A5:4']),
  drums:{player:{k:'x.......x.x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},
         enemy:{k:'x..x..x.x..x..x.',s:'....x.......x.xx',h:'xxxxxxxxxxxxxxxx'}}};
// ---- TRACK 2: "The Outpost" (base screens, A minor, slow) ----
const B_CH=[ch('A3 C4 E4 A4'),ch('F3 A3 C4 F4'),ch('G3 B3 D4 G4'),ch('E3 G#3 B3 E4')];
const BASE={bpm:78,
  bass:[[[0,'A1',8],[8,'A2',8]],[[0,'F1',8],[8,'F2',8]],[[0,'G1',8],[8,'G2',8]],[[0,'E1',8],[8,'E2',8]]],
  arp:arpBars(B_CH,[0,2,1,3,2,1],2),
  pad:padBars([ch('A2 E3 C4'),ch('F2 C3 A3'),ch('G2 D3 B3'),ch('E2 B2 G#3')]),
  lead:melody(['E5:6 D5:2 C5:4 B4:4','C5:6 A4:2 F4:8','D5:4 B4:4 G4:4 B4:4','G#4:8 E4:8',
               'A4:4 C5:4 E5:4 A5:4','G5:4 F5:4 E5:4 C5:4','D5:6 E5:2 D5:4 B4:4','B4:16','-:16','-:16','-:16','-:16']),
  drums:{player:{k:'x...............',s:'................',h:'....x.......x...'}}};
const TRACKS={tact:TACT,base:BASE};
function musicTick(){
  const c=MUSIC.ctx; if(!c||!MUSIC.track) return;
  while(MUSIC.nextT<c.currentTime+0.15){
    const tr=MUSIC.track, st=MUSIC.step, t=MUSIC.nextT, s16=st%16, bar=Math.floor(st/16);
    if(MUSIC.on&&t>MUSIC.jingleUntil){
      const boss=tr===TACT&&MUSIC.mode==='boss', enemy=tr===TACT&&(MUSIC.mode==='enemy'||boss), dur=60/tr.bpm/4;
      const play=(bars,inst,tr8)=>{ const b=bars[bar%bars.length]; for(const [s0,n,l] of b) if(s0===s16) voice('x',nfreq(tr8?n.replace(/\d$/,d=>+d+tr8):n),t,l*dur*0.95,inst); };
      play(tr.bass,INST.bass);
      if(!enemy) play(tr.arp,INST.arp); else if(s16%4===0) play(tr.arp.map(b=>b.filter(e=>e[0]%4===0)),INST.arp);
      if(enemy||tr!==TACT) play(tr.pad,INST.pad);
      if(!enemy) play(tr.lead,tr.inst?INST[tr.inst]:(tr===BASE?INST.flute:INST.lead));
      if(enemy&&s16%4===0){ const root=tr.bass[bar%4][0][1]; voice('x',nfreq(root),t,dur*1.6,INST.low); }
      const dp=tr.drums[enemy?'enemy':'player']||tr.drums.player;
      if(boss){ if(s16%4===0) drum('k',t,0.9); if(s16%2===0){ const root=tr.bass[bar%4][0][1]; voice('x',nfreq(root.replace(/\d$/,d=>+d+1)),t,dur*0.9,INST.arp); } if(s16===0||s16===8) voice('x',nfreq(tr.bass[bar%4][0][1]),t,dur*7,INST.low); }
      if(dp.k[s16]==='x') drum('k',t); if(dp.s[s16]==='x') drum('s',t,s16>13?0.6:1); if(dp.h[s16]==='x') drum(s16%4===2?'o':'h',t,enemy?0.8:1);
    }
    MUSIC.step++; MUSIC.nextT+=60/MUSIC.track.bpm/4;
    if(MUSIC.want&&MUSIC.want!==MUSIC.track&&MUSIC.step%16===0){ MUSIC.track=MUSIC.want; MUSIC.step=0; }
  }
}
function musicPlay(name){
  const tr=TRACKS[name]; if(!tr) return; if(MUSIC.want!==tr) MUSIC.mode='player'; MUSIC.want=tr;
  if(!MUSIC.ctx) return;
  if(!MUSIC.track){ MUSIC.track=tr; MUSIC.step=0; MUSIC.nextT=MUSIC.ctx.currentTime+0.1; }
  if(!MUSIC.timer) MUSIC.timer=setInterval(musicTick,25);
}
function musicMode(m){ MUSIC.mode=m; }
function musicStart(){ SFX.init(); musicSetup(); if(MUSIC.ctx&&MUSIC.ctx.state==='suspended') MUSIC.ctx.resume().catch(()=>{}); if(MUSIC.want){ const nm=Object.keys(TRACKS).find(k=>TRACKS[k]===MUSIC.want); if(nm) musicPlay(nm); } }
function musicToggle(){ MUSIC.on=!MUSIC.on; try{ localStorage.setItem('dz-music',MUSIC.on?'1':'0'); }catch(e){} musicStart(); if(MUSIC.out) MUSIC.out.gain.setTargetAtTime(MUSIC.on?0.55:0,MUSIC.ctx.currentTime,0.05); syncMusicButtons(); }
function syncMusicButtons(){ document.querySelectorAll('[data-music-btn]').forEach(b=>b.textContent='Music: '+(MUSIC.on?'on':'off')); }
function jingle(win){
  if(!MUSIC.ctx||!MUSIC.on) return; const c=MUSIC.ctx, t=c.currentTime+0.05; const d=0.11;
  const seq=win?[['C5',0,1],['E5',1,1],['G5',2,1],['C6',3,1],['G5',5,1],['C6',6,6]]:[['A4',0,2],['G4',2,2],['E4',4,2],['F4',6,2],['D4',8,3],['C#4',11,8]];
  for(const [n,s,l] of seq) voice('x',nfreq(n),t+s*d,l*d,win?INST.lead:INST.flute);
  if(win){ voice('x',nfreq('C3'),t+6*d,6*d,INST.bass); drum('k',t+6*d); drum('s',t+6*d); for(const n of ['C4','E4','G4']) voice('x',nfreq(n),t+6*d,8*d,INST.pad); }
  else { voice('x',nfreq('D2'),t+8*d,10*d,INST.low); }
  MUSIC.jingleUntil=t+(win?14:20)*d;
}
document.addEventListener('pointerdown',()=>musicStart(),{passive:true});
document.addEventListener('keydown',()=>musicStart());

