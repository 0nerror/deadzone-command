/* ================= TACTICAL HELPERS ================= */
function addLog(s){ T.log.unshift(s); if(T.log.length>40) T.log.pop(); T.logT=performance.now(); }
function floater(x,y,text,color,big){ T.floaters.push({x:x+.5,y:y+.2,text,color:color||'#fff',t0:performance.now(),big:!!big}); }
function selUnit(){ return T.units.find(u=>u.uid===T.sel)||null; }
function players(){ return T.units.filter(u=>u.side==='p'&&!u.dead&&!u.evac); }
function activePlayers(){ return T.units.filter(u=>u.side==='p'&&!u.dead&&!u.evac&&!u.downed); }
function zombies(){ return T.units.filter(u=>u.side==='z'&&!u.dead); }
function unitName(u){ return u.side==='z'?ZOMBIES[u.type].name:`${u.sol.first} ${u.sol.last}`; }
function inEvac(u){ const s=T.spawn; return u.x>=s.x&&u.x<s.x+s.w&&u.y>=s.y&&u.y<s.y+s.h; }
function evacOpen(){ return T.m.type!=='final'||T.turn>8; }
function selectUnit(u){ if(!u||u.side!=='p'||u.dead||u.evac) return; T.pendingCenter=null; T.sel=u.uid; T.kb=false; T.focus='menu'; T.menuIdx=0; camCenter(u.x,u.y); T.mode='move'; T.tact=null; T.target=null; T.touchPreview=null; refreshReach(); updateHUD(); }
function refreshReach(){ const u=selUnit(); if(!u||u.ap<=0||u.downed||T.phase!=='player'){ T.reach=null; return; } const mob=mobOf(u.sol)-(u.slow?2:0); const pf=pathfind(u.x,u.y,'p',mob*Math.min(2,u.ap),u.vehicle); T.reach={dist:pf.dist,prev:pf.prev,mob,uid:u.uid}; }

function rangeMod(type,d){
  switch(type){
    case 'close': return d<=2?30:d<=4?15:d<=6?0:-Math.round((d-6)*8);
    case 'mid': return d<=3?8:d<=10?0:-Math.round((d-10)*5);
    case 'long': return d<=2?-25:d<=5?-10:d<=8?0:10;
    case 'pistol': return d<=3?10:d<=7?0:-Math.round((d-7)*6);
  } return 0;
}
function coverFrom(t,ax,ay){
  const adx=ax-t.x,ady=ay-t.y; let c=0;
  if(adx!==0&&Math.abs(adx)*2>=Math.abs(ady)) c=Math.max(c,coverAt(t.x+Math.sign(adx),t.y));
  if(ady!==0&&Math.abs(ady)*2>=Math.abs(adx)) c=Math.max(c,coverAt(t.x,t.y+Math.sign(ady)));
  return c;
}
function calcShot(u,t,opts){
  opts=opts||{}; const s=u.sol,w=WEAPONS[s.weapon],d=dist(u.x,u.y,t.x,t.y);
  const sit=situational(u,t);
  const rows=[], add=(l,v)=>{ if(v) rows.push([l,v]); return v; }, A=AIMS[opts.aim||'body'];
  let aim=aimOf(s); rows.push([u.vehicle?'Turret':'Aim',aim]);
  aim+=add('Range',rangeMod(w.range,d)); aim+=add(opts.kind==='headshot'?'Headshot':'Bonus',opts.aimBonus||0); aim+=add('Situation',sit.aim);
  if(opts.reaction) aim+=add('Reaction shot',-10);
  const ambush=t.side==='z'&&!t.alert; if(ambush) aim+=add('Unaware',15);
  if(T.ff&&u.side==='p') aim+=add('Focus fire',15);
  if(t.marked) aim+=add('Marked',20);
  aim+=add(A.name+' shot',A.hit);
  const cov=coverFrom(t,u.x,u.y);
  // the dead don't use cover on purpose: it only half protects them
  aim+=add('Target defense',-(t.side==='z'?ZOMBIES[t.type].def:(t.sol?defOf(t.sol):0)));
  aim+=add(cov===2?'Full cover':'Half cover',-(t.side==='z'?(cov===1?10:cov===2?20:0):(cov===1?20:cov===2?40:0)*(t.hunker?2:1)));
  const hit=clamp(Math.round(aim),1,100);
  let crit=opts.reaction?0:w.crit+(cov===0?10:0)+A.crit+(opts.critBonus||0)+(T.ff&&u.side==='p'?10:0)+(t.side==='z'&&hasRes('anatomy')?10:0)+sit.crit; if(opts.forceCrit) crit=100;
  const db=(hasEng('barrels')?1:0)+(A.dmg||0)+(t.marked?1:0);
  return {hit,crit:clamp(crit,0,100),cov,d,ambush,rows,dmg:[Math.max(1,w.dmg[0]+db),Math.max(1,w.dmg[1]+db)],slow:!!A.slow};
}
function knifeChance(u,t){ return clamp(85+u.sol.rank*2-ZOMBIES[t.type].def,5,97); }
function validTargets(u,kind){
  const res=[]; if(!u) return res;
  const w=WEAPONS[u.sol.weapon];
  for(const z of T.units){ if(z.side!=='z'||z.dead) continue;
    if(kind==='knife'||kind==='machete'){ if(adjOK(u.x,u.y,z.x,z.y)) res.push(z); }
    else { if(!visible(z)) continue; const d=dist(u.x,u.y,z.x,z.y); if(w.range!=='long'&&d>SIGHT+0.5) continue; if(hasLOS(u.x,u.y,z.x,z.y)) res.push(z); }
  }
  res.sort((a,b)=>dist(u.x,u.y,a.x,a.y)-dist(u.x,u.y,b.x,b.y));
  return res;
}
function allyTargets(u,kind){
  return T.units.filter(a=>a.side==='p'&&!a.dead&&!a.evac&&cheb(u.x,u.y,a.x,a.y)<=1&&(
    kind==='medkit'?((!a.downed&&(a.hp<a.maxHp||a.infected))||(a.downed&&!a.stable)):
    kind==='triage'?(a.downed||a.hp<a.maxHp||a.infected):
    kind==='adrenal'?(a!==u&&!a.downed&&!a.vehicle&&a.ap<3):
    kind==='stabilize'?(a.downed&&!a.stable&&a!==u):false));
}
function noise(x,y,r){
  if(!r) return; T.fx.push({k:'ring',x:x+.5,y:y+.5,r,t0:performance.now(),life:520}); const woke=new Set();
  for(const z of T.units){ if(z.side!=='z'||z.dead||z.alert) continue; if(dist(x,y,z.x,z.y)<=r){ woke.add(z.pod); z.alert=true; } }
  for(const p of woke) if(p>=0) alertPod(p,true);
}
function alertPod(pod,quiet){
  let n=0,vis=0;
  for(const z of T.units){ if(z.side==='z'&&!z.dead&&z.pod===pod){ if(!z.alert||!quiet){} z.alert=true; n++; if(visible(z)){ vis++; floater(z.x,z.y,'!','#ff6a4a',true);} } }
  if(vis){ SFX.groan(); addLog(`A pack of ${n} infected is on to you.`); }
}
function spotCheck(){
  const ps=activePlayers();
  for(const z of T.units){ if(z.side!=='z'||z.dead||z.alert) continue;
    for(const p of ps){ if(dist(z.x,z.y,p.x,p.y)<=ZSIGHT-(hasP(p.sol,'ghost')?3:0)&&hasLOS(z.x,z.y,p.x,p.y)){ z.alert=true; if(z.pod>=0) alertPod(z.pod); else { floater(z.x,z.y,'!','#ff6a4a',true); } break; } } }
}
function tween(u,tx,ty,dur){ if(FAST){ u.rx=tx; u.ry=ty; return Promise.resolve(); } dur/=SPD; return new Promise(res=>{ const fx=u.rx,fy=u.ry,t0=performance.now(); const f=now=>{ const k=Math.min(1,(now-t0)/dur); u.rx=fx+(tx-fx)*k; u.ry=fy+(ty-fy)*k; if(k<1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); }); }
async function lunge(u,t){ const fx=u.x,fy=u.y; u.face=Math.atan2(t.y-u.y,t.x-u.x); await tween(u,fx+(t.x-fx)*0.45,fy+(t.y-fy)*0.45,90); await tween(u,fx,fy,110); }

async function moveUnit(u,path){
  u.walk=true;
  for(const [x,y] of path){
    if(u.dead||T.over) break;
    const seenMove=u.side==='p'||T.vis[idx(u.x,u.y)]||T.vis[idx(x,y)];
    u.face=Math.atan2(y-u.y,x-u.x);
    if(seenMove) await tween(u,x,y,u.side==='p'?95:(u.type==='runner'?55:80)); else { u.rx=x; u.ry=y; }
    u.x=x; u.y=y;
    if(u.side==='p'){ computeVis(); spotCheck(); camCenter(x,y); }
    else { await checkOverwatch(u); }
  }
  u.rx=u.x; u.ry=u.y; u.walk=false;
}
async function checkOverwatch(z){
  for(const u of T.units){
    if(z.dead||T.over) return;
    if(u.side!=='p'||!u.overwatch||u.dead||u.downed||u.evac||u.ammo<=0) continue;
    const w=WEAPONS[u.sol.weapon];
    if(!visible(z)) continue;
    const d=dist(u.x,u.y,z.x,z.y); if(w.range!=='long'&&d>SIGHT+0.5) continue;
    if(!hasLOS(u.x,u.y,z.x,z.y)) continue;
    if(hasP(u.sol,'sentinel')&&!u.owFired) u.owFired=true; else u.overwatch=false; floater(u.x,u.y,'OVERWATCH','#5aa9e6');
    await shoot(u,z,{reaction:true});
  }
}
function onArrive(u){
  for(const c of T.caches){ if(!c.taken&&c.special&&cheb(u.x,u.y,c.x,c.y)<=1){ c.taken=true; T.gotSpecial=true; floater(c.x,c.y,'SAMPLE CASE','#ff6a4a'); addLog(`${unitName(u)} has Patient Zero's sample case. Get it to the evac zone!`); SFX.click(); continue; }
    if(!c.taken&&cheb(u.x,u.y,c.x,c.y)<=1){ c.taken=true; const amt=Math.round(c.amount*(hasT(u.sol,'scav')?1.25:1)); T.loot+=amt; floater(c.x,c.y,`+${amt} SUPPLIES`,'#e8c547'); addLog(`${unitName(u)} secured ${c.drop?'the supply drop':'a cache'}: ${amt} supplies.`); if(c.legendary){ T.lootItems.push(c.legendary); floater(c.x,c.y-1,'LEGENDARY!','#ffd040',true); addLog(`Inside the crate: the legendary ${WEAPONS[c.legendary].name}!`); }
      if(R()<0.4){ const it=pick(['medkit','frag','molotov','vest','scope','smg','shotgun','crossbow']); T.lootItems.push(it); addLog(`The cache also holds a ${gearName(it)}.`); } SFX.click(); } }
  for(const c of T.units){ if(c.side==='c'&&!c.dead&&!c.shelter&&cheb(u.x,u.y,c.x,c.y)<=1){ c.side='p'; c.ap=0; c.ammo=WEAPONS.pistol.clip; floater(c.x,c.y,'RESCUED','#86b86a'); addLog(`${c.sol.first} ${c.sol.last} is rescued and joins the squad. Get them to the evac zone.`); } }
}

