/* ================= PLAYER ACTIONS ================= */
function getActions(u){
  const A=[]; if(!u||u.side!=='p'||u.dead||u.evac) return A;
  if(u.vehicle) return rigActions(u);
  const s=u.sol,w=WEAPONS[s.weapon], has=u.ap>0&&!u.downed&&T.phase==='player'&&!T.busy;
  const noAp=u.downed?'Downed':T.phase!=='player'?'Not your turn':'No actions left';
  const tg=validTargets(u,'shoot'), adj=validTargets(u,'knife'), still=w.still&&u.moved;
  if(w.area||w.cone) A.push({id:'shoot',label:w.cone?'Burn':'Launch',sub:`${w.name} ${u.ammo}/${clipOf(u.sol.weapon)}`,ok:has&&u.ammo>0,why:!has?noAp:'Out of ammo. Reload first.'}); else
  A.push({id:'shoot',label:'Shoot',sub:`${w.name} ${u.ammo}/${clipOf(u.sol.weapon)}`,ok:has&&u.ammo>0&&tg.length>0&&!still,why:!has?noAp:u.ammo<=0?'Out of ammo. Reload first.':still?'Sniper rifle cannot fire after moving.':!tg.length?'No targets in line of sight.':''});
  A.push({id:'knife',label:'Knife',sub:'Silent melee',ok:has&&adj.length>0,why:!has?noAp:'Needs a zombie in an adjacent tile.'});
  A.push({id:'overwatch',label:'Overwatch',sub:'Reaction shot',ok:has&&u.ammo>0,why:!has?noAp:'Out of ammo.'});
  A.push({id:'reload',label:'Reload',sub:'1 action',ok:has&&u.ammo<clipOf(u.sol.weapon),why:!has?noAp:'Magazine is full.'});
  A.push({id:'hunker',label:'Hunker',sub:'Double cover',ok:has,why:noAp});
  if(s.item&&s.item!=='scope'){ const it=ITEMS[s.item]; const okT=s.item==='medkit'?allyTargets(u,'medkit').length>0:s.item==='chainsaw'?adj.length>0:true; A.push({id:'item',label:it.name,sub:`${u.itemUses} left`,ok:has&&u.itemUses>0&&okT,why:!has?noAp:u.itemUses<=0?'Used up for this mission.':'No wounded ally in reach.'}); }
  const ab=CLASSES[s.cls].abil;
  if(ab==='machete'){ const cd=u.cd.machete||0; A.push({id:'machete',label:'Machete',sub:cd?`Ready in ${cd}`:'1 action',ok:has&&!cd&&adj.length>0,why:!has?noAp:cd?'Cooling down.':'Needs an adjacent zombie.'}); }
  if(ab==='headshot'){ const cd=u.cd.headshot||0; A.push({id:'headshot',label:'Headshot',sub:cd?`Ready in ${cd}`:'+15 aim, crit',ok:has&&!cd&&tg.length>0&&u.ammo>0&&!still,why:!has?noAp:cd?'Cooling down.':'No valid target.'}); }
  if(ab==='rocket'){ A.push({id:'rocket',label:'Rocket',sub:`${u.charges.rocket} left`,ok:has&&u.charges.rocket>0,why:!has?noAp:'No rockets left.'}); }
  if(ab==='triage'){ A.push({id:'triage',label:'Triage',sub:`${u.charges.triage} left`,ok:has&&u.charges.triage>0&&allyTargets(u,'triage').length>0,why:!has?noAp:u.charges.triage<=0?'No charges left.':'No injured ally adjacent.'}); }
  if(ab==='hitrun'){ const cd=u.cd.hitrun||0; A.push({id:'hitrun',label:'Hit & Run',sub:u.hitRun?'Active':cd?`Ready in ${cd}`:'Free shot',ok:has&&!cd&&!u.hitRun,why:!has?noAp:u.hitRun?'Already active.':'Cooling down.'}); }
  const a2=ABIL2[s.cls]; if(a2&&s.rank>=AB2_RANK){ const cd=u.cd[a2]||0, D=ABIL[a2]; let ok=has&&!cd, why=!has?noAp:cd?'Cooling down.':'';
    if(ok&&(a2==='mark'||a2==='suppress')&&!tg.length){ ok=false; why='No targets in line of sight.'; } if(ok&&a2==='suppress'&&u.ammo<2){ ok=false; why='Needs 2 rounds.'; } if(ok&&a2==='adrenal'&&!allyTargets(u,'adrenal').length){ ok=false; why='No ally adjacent.'; }
    A.push({id:a2,label:D.name,sub:cd?`Ready in ${cd}`:a2==='rungun'?'+1 action':'1 action',ok,why,tip:D.desc}); }
  if(allyTargets(u,'stabilize').length) A.push({id:'stabilize',label:'Stabilize',sub:'Stop bleeding',ok:has,why:noAp});
  if(inEvac(u)) A.push({id:'evac',label:'Evac',sub:evacOpen()?'Leave the map':`Heli in ${9-T.turn}`,ok:has&&evacOpen(),why:!has?noAp:'The helicopter has not landed yet.'});
  return A;
}
async function startAction(id){
  const u=selUnit(); if(!u||T.busy||T.phase!=='player') return;
  const a=getActions(u).find(x=>x.id===id); if(!a||!a.ok) return;
  SFX.click();
  if(id==='shoot'&&!u.vehicle&&(WEAPONS[u.sol.weapon].area||WEAPONS[u.sol.weapon].cone)){ const w=WEAPONS[u.sol.weapon]; T.mode='area'; T.areaPrev=null; T.kbArea=false; T.tact={kind:w.cone?'flamer':'launcher',range:w.cone||9,radius:w.cone?0:1,cone:!!w.cone}; updateHUD(); return; }
  if(id==='rungun'){ u.ap++; u.cd.rungun=ABIL.rungun.cd; floater(u.x,u.y,'RUN & GUN','#e0892b'); refreshReach(); return updateHUD(); }
  if(id==='decoy'){ T.mode='area'; T.areaPrev=null; T.kbArea=false; T.tact={kind:'decoy',range:9,radius:7}; updateHUD(); return; }
  if(id==='adrenal'){ T.allyIdx=0; T.mode='ally'; T.tact={kind:'adrenal'}; T.targets=allyTargets(u,'adrenal'); updateHUD(); return; }
  if(id==='shoot'||id==='headshot'||id==='knife'||id==='machete'||id==='ram'||id==='mark'||id==='suppress'){
    T.mode='target'; T.aim='body'; T.tact={kind:id}; T.targets=validTargets(u,id==='machete'||id==='ram'?'knife':id); T.target=bestTarget(u,T.targets,id); if(T.target) camAim(); updateHUD(); return;
  }
  if(id==='overwatch'){ u.overwatch=true; u.ap=0; floater(u.x,u.y,'OVERWATCH','#5aa9e6'); return afterAction(); }
  if(id==='hunker'){ u.hunker=true; u.ap=0; floater(u.x,u.y,'HUNKERED','#5aa9e6'); return afterAction(); }
  if(id==='reload'){ setPose(u,[['reload0',170],['reload1',230],['reload2',190]]); SFX.click&&SFX.click(); u.ammo=clipOf(u.sol.weapon); if(!hasP(u.sol,'quickdraw')) u.ap--; floater(u.x,u.y,'RELOADED','#c8c3ad'); return afterAction(); }
  if(id==='hitrun'){ u.hitRun=true; u.cd.hitrun=ABIL.hitrun.cd; floater(u.x,u.y,'HIT & RUN','#4fc1b0'); return updateHUD(); }
  if(id==='evac'){ bark(u,'evac'); u.evac=true; u.ap=0; addLog(`${unitName(u)} evacuated.`); floater(u.x,u.y,'EVACUATED','#86b86a'); return afterAction(); }
  if(id==='stabilize'){ T.allyIdx=0; T.mode='ally'; T.tact={kind:'stabilize'}; T.targets=allyTargets(u,'stabilize'); updateHUD(); return; }
  if(id==='triage'){ T.allyIdx=0; T.mode='ally'; T.tact={kind:'triage'}; T.targets=allyTargets(u,'triage'); updateHUD(); return; }
  if(id==='item'){ const it=u.sol.item;
    if(it==='medkit'){ T.allyIdx=0; T.mode='ally'; T.tact={kind:'medkit'}; T.targets=allyTargets(u,'medkit'); updateHUD(); return; }
    if(it==='chainsaw'){ T.mode='target'; T.tact={kind:'chainsaw'}; T.targets=validTargets(u,'knife'); T.target=T.targets[0]||null; updateHUD(); return; }
    if(it==='stim'){ u.itemUses--; u.ap=Math.min(3,u.ap+1); const hh=Math.min(2,u.maxHp-u.hp); u.hp+=hh; floater(u.x,u.y,'STIM +1 AP','#a8f048'); SFX.tone(400,1200,0.2,0.08,'square'); return afterAction(); }
    T.mode='area'; T.areaPrev=null; T.kbArea=false; T.tact={kind:it,range:ITEMS[it].range+(hasEng('shrapnel')&&it!=='molotov'?1:0),radius:ITEMS[it].radius}; updateHUD(); return; }
  if(id==='rocket'){ T.mode='area'; T.areaPrev=null; T.kbArea=false; T.tact={kind:'rocket',range:10+(hasEng('shrapnel')?1:0),radius:2}; updateHUD(); return; }
}
function shotOpts(kind){ return kind==='headshot'?{aimBonus:15,forceCrit:true,kind}:{aim:T.aim||'body',kind}; }
function bestTarget(u,L,kind){ if(!L.length) return null; if(['knife','machete','ram','chainsaw'].includes(kind)) return L[0]; let b=null,bs=-1; for(const z of L){ const c=calcShot(u,z,kind==='headshot'?{aimBonus:15}:{}); const s=c.hit+(z.hp<=c.dmg[0]?25:0)+(z.boss?5:0); if(s>bs){ bs=s; b=z; } } return b; }
function cancelMode(){ if(!T) return; T.focus='menu'; T.mode='move'; T.tact=null; T.target=null; T.targets=null; T.barrel=null; updateHUD(); }
async function confirmTarget(t){
  const u=selUnit(); if(!u||!t||T.busy||!T.tact) return; const kind=T.tact.kind, aimMode=T.aim||'body';
  T.busy=true; T.reach=null; T.mode='move'; const tact=T.tact; T.tact=null; T.target=null; updateHUD();
  if(kind==='mark'){ t.marked=1; u.ap--; u.cd.mark=ABIL.mark.cd; u.face=Math.atan2(t.y-u.y,t.x-u.x); setPose(u,[['aim',400]]); floater(t.x,t.y,'MARKED','#ff6b35',true); SFX.tone(900,1400,0.12,0.08,'square'); await sleep(350); }
  else if(kind==='suppress'){ u.ap--; u.ammo=Math.max(0,u.ammo-2); u.cd.suppress=ABIL.suppress.cd; u.face=Math.atan2(t.y-u.y,t.x-u.x); setPose(u,[['aim',100],['recoil',90],['aim',90],['recoil',90],['aim',90],['recoil',90],['aim',300]]);
    for(let i=0;i<5;i++){ SFX.shot('lmg'); T.fx.push({k:'tracer',x0:u.x+.5,y0:u.y+.5,x1:t.x+.5+(R()-.5)*1.4,y1:t.y+.5+(R()-.5)*1.4,t0:performance.now(),life:130},{k:'flash',x:u.x+.5+Math.cos(u.face)*.5,y:u.y+.5+Math.sin(u.face)*.5,t0:performance.now(),life:70}); await sleep(90); }
    noise(u.x,u.y,WEAPONS[u.sol.weapon].noise||10); t.stun=1; floater(t.x,t.y,'PINNED','#a8dcff',true); await damage(t,1,u,{explosive:true}); await sleep(200); }
  else if(kind==='knife'||kind==='machete'||kind==='ram'||kind==='chainsaw'){
    const machete=kind==='machete'; u.face=Math.atan2(t.y-u.y,t.x-u.x); setPose(u,[['melee',300]]); SFX.slash(); T.fx.push({k:'slash',x:t.x+.5,y:t.y+.5,a:u.face,t0:performance.now()+60,life:200}); await lunge(u,t);
    if(kind==='chainsaw'){ SFX.noise(0.5,260,0.4); noise(u.x,u.y,10); u.itemUses--; }
    if(kind==='ram'){ SFX.boom(); T.shake=8; }
    const hit=machete||kind==='ram'||(kind==='chainsaw'?R()<0.95:R()*100<knifeChance(u,t));
    const dmg=machete?rnd(4,6):kind==='ram'?rnd(4,6)+(facLvl('motor')>=2?2:0):kind==='chainsaw'?rnd(6,8):rnd(2,3)+Math.floor(u.sol.rank/2);
    if(hit){ await damage(t,dmg,u,{}); if(kind==='ram'&&!t.dead){ const dx=Math.sign(t.x-u.x), dy=Math.sign(t.y-u.y); if(canEnd(t.x+dx,t.y+dy)){ await tween(t,t.x+dx,t.y+dy,90); t.x+=dx; t.y+=dy; t.rx=t.x; t.ry=t.y; } } if(t.dead){ if(kind!=='ram'){ T.stats.melee++; momentum(u); } if(R()<0.45) bark(u,'kill'); } } else floater(t.x,t.y,'MISS','#c8c3ad');
    if(machete){ u.cd.machete=ABIL.machete.cd; u.ap=Math.max(0,u.ap-1); } else if(kind==='ram'||kind==='chainsaw') u.ap=Math.max(0,u.ap-1); else u.ap=0;
    await sleep(200);
  } else {
    const opts=kind==='headshot'?{aimBonus:15,forceCrit:true,kind}:{aim:aimMode,kind};
    if(kind==='headshot') u.cd.headshot=ABIL.headshot.cd;
    await shoot(u,t,opts);
    if(u.hitRun){ u.hitRun=false; u.ap=Math.max(0,u.ap-1); } else u.ap=0;
  }
  payMomentum(u); T.busy=false; afterAction();
}
async function useArea(x,y){
  const u=selUnit(); if(!u||T.busy) return; const tc=T.tact;
  if(dist(u.x,u.y,x,y)>tc.range+0.4||!tileAt(x,y).seen) return;
  T.busy=true; T.mode='move'; T.tact=null; T.reach=null; updateHUD();
  if(tc.kind==='decoy'){ u.cd.decoy=ABIL.decoy.cd; u.ap--; u.face=Math.atan2(y-u.y,x-u.x); T.fx.push({k:'lob',x0:u.x+.5,y0:u.y+.5,x1:x+.5,y1:y+.5,t0:performance.now(),life:380}); await sleep(380); T.decoy={x,y}; floater(x,y,'DECOY','#58c8ff'); SFX.tone(1200,700,0.3,0.1,'square'); T.fx.push({k:'ring',x:x+.5,y:y+.5,r:8,t0:performance.now(),life:700,c:'88,200,255'}); T.busy=false; return afterAction(); }
  u.face=Math.atan2(y-u.y,x-u.x);
  if(tc.kind!=='flamer') T.fx.push({k:'lob',x0:u.x+.5,y0:u.y+.5,x1:x+.5,y1:y+.5,t0:performance.now(),life:380,rocket:tc.kind==='rocket'});
  await sleep(tc.kind==='rocket'?260:380);
  const sb=hasEng('shrapnel')?1:0;
  if(tc.kind==='frag'){ u.itemUses--; await explode(x,y,1,[3+sb,4+sb],u,{destroy:true}); }
  else if(tc.kind==='thermite'){ u.itemUses--; for(let yy=y-1;yy<=y+1;yy++)for(let xx=x-1;xx<=x+1;xx++){ if(inB(xx,yy)&&tileAt(xx,yy).o!=='wall') T.fire.set(idx(xx,yy),2); } await explode(x,y,1,[5+sb,6+sb],u,{destroy:true,noise:10}); }
  else if(tc.kind==='launcher'){ const w=WEAPONS[u.sol.weapon]; u.ammo--; await explode(x,y,1,[w.dmg[0]+sb,w.dmg[1]+sb],u,{destroy:true,noise:w.noise}); }
  else if(tc.kind==='flamer'){ const w=WEAPONS[u.sol.weapon]; u.ammo--; const tl=coneTiles(u,x,y,tc.range); SFX.noise(0.9,700,0.5); noise(u.x,u.y,w.noise);
    for(const [cx,cy] of tl){ for(let i=0;i<3;i++) T.parts.push({x:cx+.5,y:cy+.5,vx:(R()-.5)*1.5,vy:-R()*2,life:500+R()*400,t0:performance.now()+dist(u.x,u.y,cx,cy)*40,c:pick(['#ff4a1a','#ffa030','#ffe080']),s:3}); T.fire.set(idx(cx,cy),2); tileAt(cx,cy).dec='scorch'; }
    T.mapDirty=true; await sleep(300);
    for(const v of T.units.filter(q=>!q.dead&&!q.evac&&q!==u&&tl.some(([a,b])=>a===q.x&&b===q.y))) await damage(v,rnd(w.dmg[0],w.dmg[1]),u,{fire:true}); }
  else if(tc.kind==='rocket'){ u.charges.rocket--; await explode(x,y,2,[5+sb,7+sb],u,{destroy:true,walls:true,noise:20}); }
  else if(tc.kind==='molotov'){ u.itemUses--; SFX.noise(0.6,900,0.4); noise(x,y,4);
    for(let yy=y-1;yy<=y+1;yy++)for(let xx=x-1;xx<=x+1;xx++){ if(!inB(xx,yy)||tileAt(xx,yy).o==='wall') continue; T.fire.set(idx(xx,yy),3); tileAt(xx,yy).dec='scorch'; }
    T.mapDirty=true;
    const hit=T.units.filter(v=>!v.dead&&!v.evac&&cheb(v.x,v.y,x,y)<=1); for(const v of hit) await damage(v,2,u,{fire:true}); await sleep(250); }
  u.ap=0; T.busy=false; afterAction();
}
async function useAlly(a){
  const u=selUnit(); if(!u||T.busy||!T.targets||!T.targets.includes(a)) return; const k=T.tact.kind;
  T.mode='move'; T.tact=null;
  if(k==='adrenal'){ a.ap++; u.cd.adrenal=ABIL.adrenal.cd; floater(a.x,a.y,'+1 ACTION','#ffd040',true); SFX.tone(400,1200,0.2,0.08,'square'); }
  if((k==='medkit'||k==='triage')&&a.infected){ a.infected=0; floater(a.x,a.y-.4,'CURED','#a8f048'); }
  if(k==='stabilize'){ a.stable=true; floater(a.x,a.y,'STABILIZED','#86b86a'); addLog(`${unitName(u)} stabilized ${unitName(a)}.`); }
  if(k==='medkit'){ u.itemUses--; if(a.downed){ a.stable=true; floater(a.x,a.y,'STABILIZED','#86b86a'); } else { const h=Math.min((hasRes('surgery')?6:4)+(hasP(u.sol,'fieldmed')?2:0),a.maxHp-a.hp); a.hp+=h; floater(a.x,a.y,`+${h} HP`,'#86b86a'); } }
  if(k==='triage'){ u.charges.triage--; if(a.downed){ a.downed=0; a.stable=false; a.hp=Math.min(a.maxHp,3); a.ap=0; a.fallT0=0; floater(a.x,a.y,'REVIVED','#86b86a',true); addLog(`${unitName(u)} got ${unitName(a)} back on their feet.`); } else { const h=Math.min(hasRes('surgery')?7:5,a.maxHp-a.hp); a.hp+=h; floater(a.x,a.y,`+${h} HP`,'#86b86a'); } }
  u.ap=Math.max(0,u.ap-1); afterAction();
}
async function doMove(u,x,y){
  const r=T.reach; if(!r||r.uid!==u.uid) return; const i=idx(x,y); const c=r.dist[i]; if(!isFinite(c)||!canEnd(x,y)) return;
  const cost=c<=r.mob+0.01?1:2; if(cost>u.ap) return;
  const path=buildPath(r.prev,u.x,u.y,x,y);
  T.busy=true; T.touchPreview=null; T.reach=null; T.focus='menu'; updateHUD();
  u.ap-=cost; u.moved=true; u.overwatch=false; u.hunker=false;
  await moveUnit(u,path);
  onArrive(u);
  T.busy=false; afterAction();
}
function afterAction(){
  if(T) T.focus='menu';
  if(T.over) return;
  computeVis(); spotCheck();
  if(checkEnd()) return;
  let u=selUnit();
  if(!u||u.ap<=0||u.dead||u.evac||u.downed){
    const nx=T.units.find(v=>v.side==='p'&&!v.dead&&!v.evac&&!v.downed&&v.ap>0);
    if(nx){ T.sel=nx.uid; T.pendingCenter={uid:nx.uid,t:performance.now()+1500}; }
    else { T.mode='move'; T.tact=null; refreshReach(); updateHUD(); later(()=>{ if(T&&!T.over&&T.phase==='player'&&!T.busy&&!activePlayers().some(v=>v.ap>0)) endTurn(); },550); return; }
  }
  T.mode='move'; T.tact=null; T.target=null;
  refreshReach(); updateHUD();
}
function checkEnd(){
  if(T.over) return true;
  const ps=T.units.filter(u=>u.side==='p');
  const active=ps.filter(u=>!u.dead&&!u.evac&&!u.downed&&!u.vehicle);
  if(T.m.type==='defend'&&T.m.defense==null&&!T.units.some(u=>u.shelter&&!u.dead)){ endMission('lost'); return true; }
  if(T.m.type==='clear'&&!zombies().length&&active.length){ endMission('cleared'); return true; }
  if(T.m.sector!=null&&T.m.type!=='final'&&T.m.type!=='defend'&&!zombies().length&&active.length&&sec(T.m.sector).owner==='z'){ liberateMap(); addLog(`Every infected is down. ${sec(T.m.sector).inf>2?`${T.m.loc} is quiet for now.`:`${T.m.loc} is liberated!`}`); endMission('cleared'); return true; }
  if(!active.length){ endMission(ps.some(u=>u.evac)?'evac':'wiped'); return true; }
  return false;
}

