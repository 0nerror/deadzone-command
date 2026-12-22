/* ================= MISSION SETUP ================= */
function zTypeFor(d){
  const w=[['walker',60],['runner',d>=2?14+3*d:6],['spitter',d>=2?6+3*d:0],['bloater',d>=2?5+2*d:0],['brute',d>=3?3*d:0],['crawler',8+d],['riot',d>=2?3+2*d:0],['screamer',d>=3?2+d:0],['hunter',d>=4?2*d:0]];
  let tot=w.reduce((a,b)=>a+b[1],0), r=R()*tot; for(const [k,v] of w){ if((r-=v)<0) return k; } return 'walker';
}
function mkZombie(type,x,y,d,alert,pod){ const Z=ZOMBIES[type]; const hp=Z.hp+(Z.boss?(d-1)*3:Math.floor((d-1)/3)); return {uid:T.uid++,side:'z',type,x,y,rx:x,ry:y,hp,maxHp:hp,alert:!!alert,pod:pod==null?-1:pod,dead:false,face:R()*6.28,wob:R()*10}; }
function mkUnit(s,x,y,side){ const mh=side==='c'?Math.min(5,maxHp(s)):maxHp(s); return {uid:T.uid++,side,sol:s,x,y,rx:x,ry:y,hp:mh,maxHp:mh,ap:2,ammo:clipOf(s.weapon),overwatch:false,hunker:false,moved:false,downed:0,stable:false,evac:false,dead:false,cd:{},charges:{rocket:1,triage:2},itemUses:s.item?ITEMS[s.item].uses+(s.item==='medkit'&&s.cls==='medic'?1:0)+(s.item==='medkit'&&hasP(s,'fieldmed')?1:0)+(['frag','molotov','thermite'].includes(s.item)&&hasP(s,'grenadier')?1:0):0,kills:0,xpGain:0,face:0,hitRun:false, mom:false, infected:0,recruit:side==='c'}; }

function startMission(m,squad,withRig){
  SFX.init();
  const map=genMap(m.type,m.kind||LOC_KIND[m.loc]||'downtown',m.loc);
  T={m, tiles:map.tiles, spawn:map.spawn, units:[], turn:1, phase:'player', vis:new Uint8Array(MW*MH), fire:new Map(), caches:[], fx:[], parts:[], floaters:[], corpses:[], dying:[],
     resolve:2, ff:false, digin:false, decoy:null, turned:[], aim:'body', stats:{crit:0,melee:0,blast:0,kills:0,downs:0}, extra:[],
     mode:'move', tact:null, target:null, sel:null, hover:null, reach:null, busy:false, over:false, loot:0, lootItems:[], uid:1, shake:0, banner:null, log:[],
     horde:m.type==='clear'?Infinity:m.type==='final'?2:7, mapDirty:true, squad, touchPreview:null, flares:[]};
  const sp=map.spawn;
  const reach=pathfind(sp.x+1,sp.y+1,'p',999);
  const reachable=[]; for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){ if(isFinite(reach.dist[idx(x,y)])&&isPass(x,y)) reachable.push([x,y]); }
  const spawnTiles=[]; for(let y=sp.y;y<sp.y+sp.h;y++)for(let x=sp.x;x<sp.x+sp.w;x++) spawnTiles.push([x,y]);
  shuffle(spawnTiles);
  T.tod=pickTod(m); T.bonus=rollBonus(m);
  SIGHT=hasMod('night')?6:hasMod('fog')?5:9; ZSIGHT=hasMod('night')?5:hasMod('fog')?4:7; T.bounty=0; T.someoneFell=false;
  squad.forEach((s,i)=>{ const [x,y]=spawnTiles[i]; const u=mkUnit(s,x,y,'p'); u.face=sp.x<5?0:R()*6; T.units.push(u); });
  if(withRig){ const fr=spawnTiles.slice(squad.length).find(([x,y])=>canEnd(x,y)&&tileAt(x,y).g!=='floor'); if(fr){ T.rig=mkRig(fr[0],fr[1]); T.units.push(T.rig); } }
  const scx=sp.x+sp.w/2, scy=sp.y+sp.h/2;
  const far=(minD)=>reachable.filter(([x,y])=>dist(x,y,scx,scy)>=minD&&!unitAt(x,y));
  // objectives
  if(m.type==='scavenge'){
    let c=far(9).filter(([x,y])=>tileAt(x,y).g==='floor'); if(c.length<6) c=far(9);
    shuffle(c); const per=Math.round(m.reward/3*(hasMod('rich')?1.5:1));
    if(m.story==='samples'){ const fc=c.slice().sort((a,b)=>dist(b[0],b[1],scx,scy)-dist(a[0],a[1],scx,scy)); const [sx,sy]=fc[0]; T.caches.push({x:sx,y:sy,taken:false,amount:0,special:true}); }
    for(const [x,y] of c){ if(T.caches.length>=(hasMod('rich')?4:3)) break; if(T.caches.some(k=>dist(k.x,k.y,x,y)<6)) continue; T.caches.push({x,y,taken:false,amount:per+rnd(-4,4)}); }
  }
  if(m.type==='rescue'){
    let c=far(15).filter(([x,y])=>tileAt(x,y).g==='floor'); if(c.length<4) c=far(12); if(c.length<2) c=far(6);
    shuffle(c); let n=0;
    for(const [x,y] of c){ if(n>=m.civs) break; if(T.units.some(u=>u.side==='c'&&dist(u.x,u.y,x,y)<6)) continue; const s=newSoldier('rookie'); s.weapon='pistol'; s.look=rnd(5,6);
      const st=m.story&&STORY.find(q=>q.id===m.story); if(st&&st.npc){ if(st.npc==='okonkwo'){ s.first='Mara'; s.last='Okonkwo'; s.look=6; } else { s.first='Teo'; s.last='Varga'; s.look=5; } }
      const cu=mkUnit(s,x,y,'c'); if(st&&st.npc){ cu.npc=st.npc; cu.hp=cu.maxHp=9; } T.units.push(cu); n++; }
  }
  // zombies
  const d=m.diff;
  let pods=m.type==='final'?2:m.type==='defend'?2:3+Math.floor(d*0.7)+(m.type==='clear'?1:0)+(hasMod('infested')?2:0);
  const zc=far(m.type==='final'?7:9);
  let podId=0;
  for(let p=0;p<pods;p++){
    let center=null; for(let k=0;k<40;k++){ const c=pick(zc); if(!c) break; if(T.units.some(u=>u.side==='z'&&dist(u.x,u.y,c[0],c[1])<5)) continue; center=c; break; }
    if(!center) continue;
    const n=rnd(2,3)+(d>=4&&R()<0.5?1:0);
    let placed=0;
    for(let k=0;k<30&&placed<n;k++){ const x=center[0]+rnd(-2,2), y=center[1]+rnd(-2,2); if(!canEnd(x,y)||!isFinite(reach.dist[idx(x,y)])) continue; if(dist(x,y,scx,scy)<7) continue; T.units.push(mkZombie(zTypeFor(d),x,y,d,m.type==='final',podId)); placed++; }
    podId++;
  }
  T.nextPod=podId;
  if(m.type==='purge') placeNests(far);
  if(m.type==='defend'){ if(m.defense==null) placeShelter(); T.horde=Infinity; }
  scheduleEvent();
  later(()=>{ const sp0=T&&T.units.find(u=>u.side==='p'&&!u.vehicle); if(sp0) bark(sp0,'start'); },1600);
  { const bt=m.boss||({samples:'matriarch',sparks:'juggernaut',relay:'patientzero'})[m.story]; if(bt) placeBoss(bt,far); }
  if(m.type==='final') T.units.filter(u=>u.side==='z').forEach(z=>z.alert=true);
  computeVis();
  for(let y=sp.y-1;y<=sp.y+sp.h;y++)for(let x=sp.x-1;x<=sp.x+sp.w;x++) if(inB(x,y)) tileAt(x,y).seen=true;
  T.bg=document.createElement('canvas'); T.bg.width=MW*16; T.bg.height=MH*16;
  { const sq=T.units.filter(u=>u.side==='p'); const cx=sq.reduce((a,u)=>a+u.x,0)/sq.length, cy=sq.reduce((a,u)=>a+u.y,0)/sq.length; T.cam={x:0,y:0,tx:0,ty:0}; T.hits=[]; T.logT=performance.now(); }
  T.fogC=document.createElement('canvas'); T.fogC.width=MW; T.fogC.height=MH; T.fogImg=T.fogC.getContext('2d').createImageData(MW,MH);
  openTac(); musicPlay('tact');
  addLog(`${m.op} — ${m.loc}. ${MTYPES[m.type].desc}`);
  if(m.type==='final') addLog('The helicopter is inbound. Hold the landing zone for 8 turns.');
  selectUnit(T.units.find(u=>u.side==='p'));
  { const u0=selUnit(); if(u0){ camCenter(u0.x,u0.y,true); T.cam.x=T.cam.tx; T.cam.y=T.cam.ty; } }
  showBanner(m.loc,'go',m.op); T.introT=performance.now();
  updateHUD();
}

