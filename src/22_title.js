/* ================= TITLE SCREEN, SAVE SLOTS, NEWS BROADCASTS ================= */
// ---- title theme: "Ashes of Halvern" (D minor, bells over a slow pulse) ----
const TI_CH=[ch('D4 F4 A4 D5'),ch('Bb3 D4 F4 Bb4'),ch('G3 Bb3 D4 G4'),ch('A3 C#4 E4 A4')];
TRACKS.title={bpm:72,
  bass:[[[0,'D2',8],[8,'D2',8]],[[0,'Bb1',8],[8,'Bb1',8]],[[0,'G1',8],[8,'G1',8]],[[0,'A1',8],[8,'A1',8]]],
  arp:arpBars(TI_CH,[0,1,2,3,2,1],2),
  pad:padBars([ch('D3 A3 F4'),ch('Bb2 F3 D4'),ch('G2 D3 Bb3'),ch('A2 E3 C#4')]),
  lead:melody(['A5:6 G5:2 F5:4 E5:4','D5:8 F5:4 Bb4:4','G4:4 Bb4:4 D5:4 G5:4','E5:8 C#5:4 A4:4','-:16','-:16','-:16','-:16']),
  drums:{player:{k:'x.......x.......',s:'................',h:'........x.......'}}};
TRACKS.title.inst='bell';
const SLOTS=[0,1,2,3];   // 0 = autosave
const slotKey=n=>n===0?SAVE_KEY:`deadzone-slot-${n}`;
function readSlot(n){ try{ const s=localStorage.getItem(slotKey(n)); if(!s) return null; const g=JSON.parse(s); return g&&g.v===1?g:null; }catch(e){ return null; } }
function writeSlot(n){ try{ G.savedAt=Date.now(); localStorage.setItem(slotKey(n),JSON.stringify(G)); return true; }catch(e){ return false; } }
function slotSummary(g){ if(!g) return 'Empty';
  const ch=g.story&&g.story.done?Object.keys(g.story.done).length+1:1;
  return `Day ${g.day} · chapter ${Math.min(ch,5)} · ${g.map?g.map.sectors.filter(x=>x.owner==='p'&&!x.home).length:g.missionsWon}/${WIN_REQ} districts · ${g.roster.length} soldiers${g.won?' · won':''}`; }
function slotWhen(g){ if(!g||!g.savedAt) return ''; const d=new Date(g.savedAt); return d.toLocaleDateString()+' '+d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}); }
function loadFromSlot(n){ const g=readSlot(n); if(!g) return false; G=migrate(g); save(); return true; }
// ---- save, load and settings ----
function systemMenu(){
  let h=`<h2>Saves and settings</h2><p class="muted" style="margin:6px 0 12px">The game autosaves after every change. Saves live in this browser only.</p><div class="stack">`;
  for(const n of SLOTS){ const g=n===0?G:readSlot(n);
    h+=`<div class="pick"><div class="g"><b>${n===0?'Autosave':'Slot '+n}</b><br><span class="muted">${esc(slotSummary(g))}${g&&g.savedAt?'<br>'+esc(slotWhen(g)):''}</span></div>${n?`<button data-save="${n}">Save</button>`:''}<button data-load="${n}" ${g?'':'disabled'}>Load</button></div>`; }
  h+=`</div><div class="sec">${settingsRows()}</div>`;
  showModal(h,[{label:'Close',primary:true,esc:true,fn:hideModal},{label:'Quit to title',fn:()=>{ hideModal(); showTitle(); }}]);
  bindSettings(()=>systemMenu());
  $('#mbox').querySelectorAll('[data-save]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); writeSlot(+b.dataset.save); SFX.click(); systemMenu(); });
  $('#mbox').querySelectorAll('[data-load]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); if(loadFromSlot(+b.dataset.load)){ hideModal(); renderBase(); } });
}
// ---- title screen: a live night battle behind the menu ----
const TITLE={on:false,menu:'main',idx:0,confirm:false,items:[]};
function titleItems(){
  const back={l:'Back',f:()=>{ TITLE.menu='main'; TITLE.idx=0; }};
  if(TITLE.menu==='main'){ const g=readSlot(0); return [g&&{l:'Continue',s:slotSummary(g),f:()=>{ G=migrate(readSlot(0)); hideTitle(); renderBase(); }},
    {l:TITLE.confirm?'Replace the autosave?':'New campaign',s:TITLE.confirm?'Press again to start over':'',f:()=>{ if(g&&!TITLE.confirm){ TITLE.confirm=true; return; } TITLE.confirm=false; newCampaign(); G.story.pending.push('news_outbreak','intro'); hideTitle(); renderBase(); }},
    {l:'Load game',f:()=>{ TITLE.menu='load'; TITLE.idx=0; }},{l:'Settings',f:()=>{ TITLE.menu='opts'; TITLE.idx=0; }}].filter(Boolean); }
  if(TITLE.menu==='load') return SLOTS.map(n=>{ const g=readSlot(n); return {l:n===0?'Autosave':'Slot '+n,s:slotSummary(g),off:!g,f:()=>{ if(loadFromSlot(n)){ hideTitle(); renderBase(); } }}; }).concat([back]);
  return [['music',`Music: ${MUSIC.on?'on':'off'}`],['sound',`Sound: ${SFX.on?'on':'off'}`],['speed',`Animations: ${SPD<=1?'slow':SPD<1.7?'normal':SPD<2.6?'fast':'fastest'}`],['crt',`Scanlines: ${CRT?'on':'off'}`]].map(([k,l])=>({l,f:()=>applySetting(k)})).concat([back]);
}
function drawTitleMenu(){ TITLE.items=titleItems(); TITLE.idx=clamp(TITLE.idx,0,TITLE.items.length-1); setH(el('titleMenu'),TITLE.items.map((it,i)=>`<button data-ti="${i}" class="${i===TITLE.idx?'on':''}" ${it.off?'disabled':''}>${esc(it.l)}${it.s?`<small>${esc(it.s)}</small>`:''}</button>`).join('')); }
function titleActivate(i){ const it=TITLE.items[i]; if(!it||it.off) return; SFX.init(); musicStart(); SFX.click(); it.f(); if(TITLE.on) drawTitleMenu(); }
function showTitle(){ TITLE.on=true; TITLE.menu='main'; TITLE.idx=0; TITLE.confirm=false; startAttract(); el('base').hidden=true; el('tac').hidden=false; el('hud').hidden=true; el('title').hidden=false; el('titleMenu')._h=null; SFX.mute=true; fitCanvas(); drawTitleMenu(); musicPlay('title'); }
function hideTitle(){ TITLE.on=false; SFX.mute=false; T=null; el('title').hidden=true; el('tac').hidden=true; }
el('titleMenu').addEventListener('click',e=>{ const b=e.target.closest('[data-ti]'); if(b) titleActivate(+b.dataset.ti); });
el('titleMenu').addEventListener('pointermove',e=>{ const b=e.target.closest('[data-ti]'); if(b&&e.pointerType==='mouse'&&+b.dataset.ti!==TITLE.idx){ TITLE.idx=+b.dataset.ti; drawTitleMenu(); } });
window.addEventListener('keydown',e=>{ if(!TITLE.on||!$('#modal').hidden) return; const n=TITLE.items.length, k=e.key;
  if(k==='ArrowDown'||k==='ArrowUp'){ e.preventDefault(); let i=TITLE.idx; do{ i=(i+(k==='ArrowDown'?1:n-1))%n; }while(TITLE.items[i].off); TITLE.idx=i; SFX.click(); drawTitleMenu(); }
  else if(k==='Enter'||k===' '||k==='z'||k==='Z'){ e.preventDefault(); titleActivate(TITLE.idx); }
  else if(k==='Escape'||k==='x'||k==='X'){ TITLE.menu='main'; TITLE.idx=0; TITLE.confirm=false; drawTitleMenu(); } });
function sceneState(o){ return Object.assign({m:{mods:[],type:'x',loc:'',id:1},units:[],turn:1,phase:'scene',vis:new Uint8Array(MW*MH).fill(1),fire:new Map(),caches:[],fx:[],parts:[],floaters:[],corpses:[],dying:[],extra:[],props:[],turned:[],stats:{},log:[],mode:'move',uid:1,shake:0,mapDirty:true,nofog:true,tod:'day',cam:{x:0,y:0,tx:0,ty:0},bg:Object.assign(document.createElement('canvas'),{width:MW*16,height:MH*16})},o); }
function startAttract(){
  const [loc,kind]=pick([['City Library','downtown'],['Cedar Motel','suburb'],['Eastgate Mall','downtown'],['Lincoln High School','suburb'],['Precinct 14','downtown']]); const map=genMap('siege',kind,loc);
  T=sceneState({attract:true,tod:'night',tiles:map.tiles,spawn:map.spawn}); T.tiles.forEach(c=>c.seen=true);
  const goal=new Set(); for(let y=map.spawn.y;y<map.spawn.y+map.spawn.h;y++) for(let x=map.spawn.x;x<map.spawn.x+map.spawn.w;x++) goal.add(idx(x,y));
  const ent=[]; for(let y=1;y<MH-1;y++) if(!tileAt(MW-1,y).o) ent.push([MW-1,y]);
  T.siege={phase:'wave',wave:1,waves:9,leaks:0,maxLeaks:1e9,queue:[],spawnT:0,kills:0,salvage:0,str:6,diff:4,speed:1,last:performance.now(),fireT:0,burnT:0,goal,entries:ent.length?ent:[[MW-1,10]],flow:null,sel:null}; T.siege.flow=siegeFlow();
  const spots=[]; for(let y=3;y<MH-3;y++)for(let x=15;x<=20;x++) if(canEnd(x,y)&&isFinite(T.siege.flow[idx(x,y)])) spots.push([x,y]); spots.sort((a,b)=>Math.abs(a[1]-11)*2+Math.abs(a[0]-17)-Math.abs(b[1]-11)*2-Math.abs(b[0]-17));
  ['rifle','shotgun','lmg','sniper','smg'].forEach((w,i)=>{ const p=spots.find(q=>!unitAt(q[0],q[1])&&!T.units.some(u=>cheb(u.x,u.y,q[0],q[1])<2)); if(!p) return; T.units.push({uid:T.uid++,side:'p',sol:{id:i,look:i,cls:['assault','scout','heavy','sniper','medic'][i],weapon:w,armor:'vest',first:'',last:'',rank:2},x:p[0],y:p[1],rx:p[0],ry:p[1],hp:9,maxHp:9,ap:0,face:0,cd:{},kills:0,xpGain:0,tower:{range:8,dmg:[2,4],cd:.9+i*.15,acc:82},cdT:i*.2}); });
  const far=[]; for(let y=2;y<MH-2;y++)for(let x=21;x<MW-1;x++) if(canEnd(x,y)&&isFinite(T.siege.flow[idx(x,y)])) far.push([x,y]); shuffle(far).slice(0,9).forEach(([x,y],i)=>{ const z=mkZombie(['walker','runner','walker','brute','walker','riot','crawler','walker','hunter'][i],x,y,3,true,-1); z.prog=0; z.atk=0; z.face=Math.PI; T.units.push(z); });
  for(let k=0;k<4;k++){ const p=pick(spots); T.fire.set(idx(clamp(p[0]+rnd(3,9),0,MW-1),clamp(p[1]+rnd(-6,6),0,MH-1)),1e9); } for(const [k] of [...T.fire]) if(T.tiles[k].o) T.fire.delete(k);
}
function attractTick(now){ const S_=T.siege, t=now/1000; T.floaters=[]; if(S_.queue.length<4) S_.queue.push(pick(['walker','walker','runner','crawler','riot','hunter','brute','bloater'])); if(T.units.filter(u=>u.side==='z'&&!u.dead).length>16) S_.spawnT=Math.max(S_.spawnT,.6); T.units=T.units.filter(u=>!u.dead);
  const wide=VIEW.dw>VIEW.dh, cx=(wide?17:19)*AT-VW*(wide?.58:.45)+Math.sin(t*.09)*46, cy=11*AT-VH*(wide?.5:.36)+Math.sin(t*.07+1)*30; T.cam.x=T.cam.tx=clamp(cx,-10,Math.max(-10,MAPW-VW+10)); T.cam.y=T.cam.ty=clamp(cy,-10,Math.max(-10,MAPH-VH+10)); }
// ---- News broadcasts ----
const NEWS={
  news_outbreak:{ch:'CH7',anchor:'Diane Park, Channel 7',look:5,inset:'map',spread:1,ticker:'HALVERN GENERAL TURNS AWAY PATIENTS * ROUTE 9 BRIDGE CLOSED * GOVERNOR URGES CALM * SCHOOLS CLOSED UNTIL FURTHER NOTICE *',
    lines:['THREE WEEKS AGO...','Good evening. Halvern General is turning away patients tonight as a mystery illness sweeps through the east side.','Officials call it a severe flu. Witnesses describe the sick as violent, unresponsive and impossible to stop.','Police have closed the Route 9 bridge. Residents should stay indoors and lock their doors. We will stay on the air as long as we can.']},
  news_quarantine:{ch:'EBS',inset:'bars',ticker:'THIS IS NOT A TEST * HALVERN QUARANTINE IN EFFECT * DO NOT APPROACH THE QUARANTINE LINE * TUNE TO THIS STATION FOR INSTRUCTIONS *',
    lines:['EMERGENCY BROADCAST SYSTEM','By order of the federal government, the city of Halvern is under total quarantine. All bridges have been destroyed.','Persons approaching the quarantine line will be fired upon. Remain where you are. Help is not coming soon.']},
  news_spread:{ch:'WNN',anchor:'Marcus Bell, WNN',look:3,inset:'map',spread:2,ticker:'CASES CONFIRMED IN ASHFORD AND PORT LYLE * THREE STATES DECLARE EMERGENCY * MARKETS CLOSED * "HALVERN STRAIN" NAMED BY WHO *',
    lines:['WORLD NEWS NETWORK','The quarantine has failed. Infections are now confirmed in Ashford and Port Lyle, two hundred miles from Halvern.','The World Health Organization has named it the Halvern Strain. There is no treatment. There is no vaccine.']},
  news_samples:{ch:'WNN',anchor:'Marcus Bell, WNN',look:3,inset:'lab',ticker:'CDC FIELD TEAM PRESUMED LOST * RADIO HAMS REPORT SURVIVOR BROADCASTS FROM HALVERN * RESEARCH DATA "PROMISING" SAYS UNNAMED SOURCE *',
    lines:['The CDC says its Halvern field team is presumed lost.','But amateur radio operators report coded transmissions from inside the city. Someone in Halvern is still doing research.']},
  news_national:{ch:'WNN',anchor:'Marcus Bell, WNN',look:3,inset:'map',spread:3,ticker:'NATIONAL EMERGENCY DECLARED * MILITARY WITHDRAWS EAST OF THE RIVER * CURFEW NATIONWIDE * REFUGEE CAMPS OVERWHELMED *',
    lines:['A national emergency has been declared. The military is withdrawing from every city east of the river.','Officials say the strain is mutating. New forms are faster, stronger, and some are... organized.']},
  news_cure:{ch:'WNN',anchor:'Marcus Bell, WNN',look:3,inset:'lab',cure:true,ticker:'HALVERN BROADCAST CLAIMS WORKING ANTIVIRAL * CDC "CAUTIOUSLY HOPEFUL" * PENTAGON CONFIRMS RESCUE PLANNING *',
    lines:['Breaking tonight: a broadcast out of Halvern claims a working antiviral, made from the original Patient Zero samples.','The CDC calls the data "real and extraordinary". For the first time in months, there is hope.']},
  news_end_cure:{ch:'WNN',anchor:'Marcus Bell, WNN',look:3,inset:'map',spread:-1,ticker:'INFECTION RATES FALL FOR 12TH STRAIGHT WEEK * HALVERN ANTIVIRAL IN MASS PRODUCTION * QUARANTINE ZONES REOPEN *',
    lines:['SIX MONTHS LATER','Infection rates have fallen for twelve straight weeks. The Halvern Antiviral is being produced in eleven countries.','It started with a handful of survivors in a fire hall on Pine Street. Tonight, the world is taking its cities back.']},
  news_end_plain:{ch:'WNN',anchor:'Marcus Bell, WNN',look:3,inset:'map',spread:4,ticker:'STRAIN CONFIRMED ON EVERY CONTINENT * SURVIVOR COLONIES ORGANIZE * RESEARCH CONTINUES *',
    lines:['SIX MONTHS LATER','The Halvern Strain has reached every continent. Cities have gone dark one by one.','But the Halvern survivors are out, and they are still searching for a cure. As long as people like them are out there, so are we.']},
};
for(const id in NEWS) SCENES[id]=NEWS[id].lines.map(l=>['news',l]);
function drawNewsTV(g,n,t){
  g.fillStyle='#0a0814'; g.fillRect(0,0,240,135);
  if(n.inset==='bars'){ const cols=['#c0c0c0','#c0c000','#00c0c0','#00c000','#c000c0','#c00000','#0000c0']; cols.forEach((c,i)=>{ g.fillStyle=c; g.fillRect(i*35,0,35,92); }); g.fillStyle='#000'; g.fillRect(0,92,240,22);
    txt(g,'EMERGENCY',120-tw('EMERGENCY'),30,'#ffffff','#000',2); txt(g,'ALERT',120-tw('ALERT')/2,52,'#ff4040'); }
  else {
    for(let i=0;i<6;i++){ g.fillStyle=['#14204a','#182658','#1c2c66','#203274','#243882','#283e90'][i]; g.fillRect(0,i*16,240,16); }
    g.fillStyle=n.ch==='CH7'?'#d83a2a':'#2a6ad8'; g.fillRect(6,6,28,12); txt(g,n.ch,8,8,'#ffffff',false);
    { g.save(); g.translate(52,0); g.scale(2,2); S(g,/Marcus/.test(n.anchor||'')?'c5_2_0':'c6_2_0',0,54); g.restore(); g.fillStyle=n.ch==='CH7'?'#d83a2a':'#2a6ad8'; g.fillRect(6,6,28,12); txt(g,n.ch,8,8,'#ffffff',false); }
    g.fillStyle='#3a2a1c'; g.fillRect(14,82,76,30); g.fillStyle='#5a4028'; g.fillRect(14,82,76,3); g.fillStyle='#ece8f6'; g.fillRect(40,88,24,4);
    // inset monitor
    const ix=122, iy=12; g.fillStyle='#08060e'; g.fillRect(ix-2,iy-2,110,72); g.fillStyle='#ecE8f6'; g.fillRect(ix-1,iy-1,108,70); g.fillStyle='#0a1020'; g.fillRect(ix,iy,106,68);
    if(n.inset==='map'){ const rr=mulberry(31); g.fillStyle='#1a3a2a'; for(let k=0;k<26;k++){ g.fillRect(ix+8+Math.floor(rr()*84),iy+8+Math.floor(rr()*48),14,10); }
      g.fillStyle='#2a5a3a'; g.fillRect(ix+10,iy+10,86,48); g.fillStyle='#1a3a5a'; for(let y=0;y<68;y++){ const rx=ix+60+Math.round(Math.sin(y/8)*6); g.fillRect(rx,iy+y,3,1); }
      const sp=n.spread, cx=ix+30, cy=iy+40; const R=sp<0?Math.max(4,30-((t*4)%26)):[0,6,16,30,60][sp];
      for(let y=0;y<68;y++)for(let x=0;x<106;x++){ const d=Math.hypot(ix+x-cx,(iy+y-cy)*1.2); const jitter=((x*7+y*13)%11)/11*6; if(d<R+jitter&&(x+y)%2===0){ g.fillStyle=sp<0?'#40e070':'#e02a2a'; g.fillRect(ix+x,iy+y,1,1); } }
      g.fillStyle='#ffffff'; g.fillRect(cx-1,cy-1,3,3); txt(g,'HALVERN',cx-24,cy+6,'#ffffff');
      txt(g,sp<0?'RECOVERY':'INFECTION',ix+4,iy+58,sp<0?'#40e070':'#ff6a5a'); }
    else if(n.inset==='lab'){ g.fillStyle='#10202a'; g.fillRect(ix,iy,106,68); for(let i=0;i<5;i++){ g.fillStyle='#2a4a5a'; g.fillRect(ix+8+i*20,iy+40,14,20); g.fillStyle=n.cure?'#60f080':'#a0f040'; g.fillRect(ix+11+i*20,iy+48-(Math.floor(t*3+i)%4),8,10); }
      g.save(); g.translate(ix+38,iy+6); g.scale(3,3); drawIcon9(g,'sci',0,0); g.restore(); }
  }
  // breaking news bar + ticker
  g.fillStyle='#c81e1e'; g.fillRect(0,114,240,10); txt(g,n.cure||n.spread<0?'GOOD NEWS':'BREAKING NEWS',4,115,'#ffffff',false);
  g.fillStyle='#ece8f6'; g.fillRect(0,124,240,11); const tk=ascii(n.ticker); const off=Math.floor(t*30)%(tw(tk)+240); g.save(); g.beginPath(); g.rect(0,124,240,11); g.clip(); txt(g,tk,240-off,126,'#141018',false); g.restore();
  if(Math.floor(t*8)%17===0){ for(let k=0;k<40;k++){ g.fillStyle='rgba(255,255,255,.25)'; g.fillRect(Math.random()*240|0,Math.random()*135|0,6,1); } }
  for(let y=0;y<135;y+=2){ g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(0,y,240,1); }
}

