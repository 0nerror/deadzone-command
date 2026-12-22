/* ================= TURNS / AI ================= */
async function endTurn(){
  if(!T||T.over||T.phase!=='player'||T.busy) return;
  T.ff=false; T.phase='enemy'; T.busy=true; T.mode='move'; T.tact=null; T.reach=null; T.focus='menu'; musicMode(T.boss&&T.bossSeen&&!T.boss.dead?'boss':'enemy'); updateHUD();
  showBanner('Enemy turn','bad');
  await sleep(700);
  if(T.digin) for(const u of activePlayers()) u.hunker=true;
  await riseDead();
  await zombieTurn();
  if(!T||T.over) return;
  T.digin=false; T.decoy=null; for(const z of T.units){ if(z.side==='z'){ z.marked=0; z.stun=0; if(z.slow) z.slow--; } }
  T.turn++;
  await startPlayerTurn();
}
async function startPlayerTurn(){
  for(const u of T.units){ if(u.side!=='p'||u.dead||u.evac) continue;
    u.overwatch=false; u.hunker=false; u.moved=false; u.hitRun=false; u.mom=false; u.momGain=false; u.ap=u.downed?0:2;
    if(u.infected&&!u.downed&&u.side==='p'){ u.infected++; if(u.infected%2===1&&u.hp>1){ u.hp--; floater(u.x,u.y,'-1','#a8f048'); } }
    for(const k in u.cd) if(u.cd[k]>0) u.cd[k]--;
    if(u.downed&&!u.stable){ u.downed--; if(u.downed<=0){ killUnit(u,null); addLog(`${unitName(u)} bled out.`); if(!u.recruit) await fallenMoment(u,null); } }
    if(u.shaken){ u.shaken--; } u.owFired=false;
  }
  for(const u of T.units){ if(u.dead||u.evac||u.side==='z') continue; if(T.fire.has(idx(u.x,u.y))) await damage(u,2,null,{fire:true}); }
  for(const [k,v] of [...T.fire]){ if(v<=1) T.fire.delete(k); else T.fire.set(k,v-1); }
  T.phase='player'; T.busy=false; musicMode(T.boss&&T.bossSeen&&!T.boss.dead?'boss':'player');
  computeVis();
  if(T.m.type==='defend'&&T.turn>6){ endMission('held'); return; }
  if(checkEnd()) return;
  fireEvent();
  if(T.m.type==='final'&&T.turn===9){ addLog('The helicopter has landed! Get everyone to the evac zone.'); showBanner('Helicopter down','gold','Everyone to evac!'); }
  else showBanner('Your turn','go',`Turn ${T.turn}`);
  const first=activePlayers().find(u=>u.ap>0);
  if(first){ selectUnit(first); T.pendingCenter={uid:first.uid,t:performance.now()+900}; } else { updateHUD(); later(()=>{ if(T&&!T.over&&T.phase==='player'&&!T.busy) endTurn(); },700); }
}
/* trapped survivors keep quiet: nothing hunts them until your squad has found them */
const prey=t=>t.side==='p'||(t.side==='c'&&(!!t.shelter||tileAt(t.x,t.y).seen));
async function zombieTurn(){
  for(const z of zombies()){ if(T.fire.has(idx(z.x,z.y))) await damage(z,2,null,{fire:true}); }
  if(checkEnd()) return;
  bossRegen();
  const ps=()=>T.units.filter(u=>prey(u)&&!u.dead&&!u.evac);
  const zs=zombies().sort((a,b)=>{ const da=Math.min(...ps().map(p=>dist(p.x,p.y,a.x,a.y)),99), db=Math.min(...ps().map(p=>dist(p.x,p.y,b.x,b.y)),99); return da-db; });
  await nestTick(); waveTick();
  for(const z of zs){
    if(T.over) return; if(z.dead) continue;
    if(z.static) continue;
    if(z.stun){ if(visible(z)) floater(z.x,z.y,'PINNED','#a8dcff'); continue; }
    if(!z.alert){ await zWander(z); continue; }
    const wasVis=visible(z);
    await zAct(z);
    if(T.over) return;
    if(wasVis||(!z.dead&&visible(z))) await sleep(140);
    if(checkEnd()) return;
  }
  if(T.m.type!=='clear'){ T.horde--; if(T.horde<=0){ spawnHorde(); T.horde=T.m.type==='final'?2:hasMod('surge')?3:rnd(4,5); } }
  computeVis(); updateHUD();
}
async function riseDead(){ for(const c of T.turned.splice(0)){ if(!canEnd(c.x,c.y)) continue; T.corpses=T.corpses.filter(k=>!(k.x===c.x&&k.y===c.y&&k.type==='human')); T.mapDirty=true; const z=mkZombie('walker',c.x,c.y,T.m.diff,true,-1); T.units.push(z); if(visible(z)){ camCenter(z.x,z.y); floater(z.x,z.y,`${c.name.toUpperCase()} RISES`,'#a8f048',true); SFX.groan(); await sleep(900); } addLog(`${c.name} gets back up. That is not ${c.name} anymore.`); } }
async function zWander(z){
  if(R()<0.5){ const opts=DIRS.filter(([dx,dy])=>canEnd(z.x+dx,z.y+dy)&&!(dx&&dy&&(!isPass(z.x+dx,z.y)||!isPass(z.x,z.y+dy)))); if(opts.length){ const [dx,dy]=pick(opts); await moveUnit(z,[[z.x+dx,z.y+dy]]); } }
  for(const p of activePlayers()){ if(dist(z.x,z.y,p.x,p.y)<=ZSIGHT-(hasP(p.sol,'ghost')?3:0)&&hasLOS(z.x,z.y,p.x,p.y)){ z.alert=true; if(z.pod>=0) alertPod(z.pod); break; } }
}
function adjacentTarget(z){
  let best=null,bs=-1;
  for(const t of T.units){ if(!prey(t)||t.dead||t.evac) continue; if(!adjOK(z.x,z.y,t.x,t.y)) continue; const sc=(t.downed?1:3)+(t.hp<=3?1:0); if(sc>bs){bs=sc;best=t;} }
  return best;
}
function spitTarget(z){
  const Z=ZOMBIES[z.type]; let best=null,bs=-1;
  for(const t of T.units){ if(!prey(t)||t.dead||t.evac||t.downed) continue; const d=dist(z.x,z.y,t.x,t.y); if(d>Z.range+0.4||d<1.5) continue; if(!hasLOS(z.x,z.y,t.x,t.y)) continue; const sc=10-coverFrom(t,z.x,z.y)*4-d*0.3; if(sc>bs){bs=sc;best=t;} }
  return best;
}
async function zAct(z){
  if(visible(z)){ camCenter(z.x,z.y); await camSettle(); }
  if(await specialAct(z)) return;
  if(z.dead||T.over) return;
  const Z=ZOMBIES[z.type], mob=z.slow?Math.max(1,Math.floor(Z.mob/2)):Z.mob;
  let adj=adjacentTarget(z); if(adj){ await zAttack(z,adj); return; }
  if(Z.range){ const st=spitTarget(z); if(st){ await zSpit(z,st); return; } }
  const pf=pathfind(z.x,z.y,'z',80);
  if(T.decoy&&!z.boss&&dist(z.x,z.y,T.decoy.x,T.decoy.y)<=9){ let b=-1,bd=1e9; for(let i=0;i<MW*MH;i++){ if(pf.dist[i]>mob) continue; const x=i%MW,y=(i/MW)|0; if(!canEnd(x,y)) continue; const d=dist(x,y,T.decoy.x,T.decoy.y); if(d<bd){ bd=d; b=i; } } if(b>=0&&bd<dist(z.x,z.y,T.decoy.x,T.decoy.y)) await moveUnit(z,buildPath(pf.prev,z.x,z.y,b%MW,(b/MW)|0)); return; }
  let best=null,bc=Infinity;
  for(const t of T.units){ if(!prey(t)||t.dead||t.evac) continue; const pen=t.downed?3:0;
    for(const [dx,dy] of DIRS){ const x=t.x+dx,y=t.y+dy; if(!inB(x,y)) continue; const i=idx(x,y); if(!isFinite(pf.dist[i])) continue; const occ=unitAt(x,y); if(occ&&occ!==z) continue; if(!adjOK(x,y,t.x,t.y)) continue; const c=pf.dist[i]+pen; if(c<bc){bc=c;best={x,y};} } }
  if(!best){ // nobody reachable: shuffle toward nearest player
    await zWander(z); return; }
  const full=buildPath(pf.prev,z.x,z.y,best.x,best.y);
  let cost=0,cut=0,lastFree=-1;
  for(let i=0;i<full.length;i++){ const [x,y]=full[i]; const [px,py]=i?full[i-1]:[z.x,z.y]; cost+=(x!==px&&y!==py)?1.5:1; if(cost>mob+0.01) break; cut=i+1; if(!unitAt(x,y)) lastFree=i;
    if(Z.range){ // spitters stop once they can spit
      const tmpx=z.x,tmpy=z.y; z.x=x; z.y=y; const st=spitTarget(z); z.x=tmpx; z.y=tmpy; if(st&&!unitAt(x,y)){ lastFree=i; break; } } }
  const path=full.slice(0,lastFree+1);
  if(path.length) await moveUnit(z,path);
  if(z.dead||T.over) return;
  adj=adjacentTarget(z); if(adj){ await zAttack(z,adj); return; }
  if(Z.range){ const st=spitTarget(z); if(st) await zSpit(z,st); }
}
async function zAttack(z,t){
  const Z=ZOMBIES[z.type]; z.face=Math.atan2(t.y-z.y,t.x-z.x);
  const vis=visible(z)||visible(t);
  if(Z.boss){ setPose(z,[['windup',300],['strike',360]]); if(vis){ SFX.groan(); await sleep(300); } } else setPose(z,[['attack',380]]);
  if(vis){ if(!Z.boss) SFX.groan(); await lunge(z,t); }
  if(z.type==='brute'&&vis) T.shake=Math.max(T.shake,6);
  let hit=Z.hit;
  if(t.side==='p'&&!t.downed){ hit-=defOf(t.sol); hit-=coverFrom(t,z.x,z.y)*10; if(t.hunker) hit-=20; }
  if(t.downed) hit=100;
  if(R()*100<hit){ SFX.hit(); if(t.downed) addLog(`${Z.boss?Z.name:'A '+Z.name} tears into the helpless ${unitName(t)}.`); await damage(t,rnd(Z.dmg[0],Z.dmg[1]),z,{}); if(!t.dead&&!t.downed) infect(t); }
  else floater(t.x,t.y,'DODGED','#c8c3ad');
  if(vis) await sleep(180);
}
async function zSpit(z,t){
  const Z=ZOMBIES[z.type]; z.face=Math.atan2(t.y-z.y,t.x-z.x); setPose(z,Z.boss?[['windup',260],['attack',360]]:[['attack',360]]); if(Z.boss&&visible(z)) await sleep(260); SFX.spit();
  T.fx.push({k:'spit',x0:z.x+.5,y0:z.y+.5,x1:t.x+.5,y1:t.y+.5,t0:performance.now(),life:340});
  await sleep(320);
  const cov=coverFrom(t,z.x,z.y); let hit=Z.hit-(t.sol?defOf(t.sol):0)-(cov===1?20:cov===2?40:0)*(t.hunker?2:1);
  if(R()*100<hit){ await damage(t,rnd(Z.dmg[0],Z.dmg[1]),z,{}); } else floater(t.x,t.y,'MISS','#c8c3ad');
  await sleep(150);
}
function spawnHorde(){
  let n=T.m.type==='final'?2+Math.floor(T.turn/2):1+Math.ceil(T.m.diff/2); if(T.hordeBig){ n*=2; T.hordeBig=false; }
  const ps=activePlayers(); if(!ps.length) return;
  const c=[]; for(let x=0;x<MW;x++){ c.push([x,0],[x,MH-1]); } for(let y=1;y<MH-1;y++){ c.push([0,y],[MW-1,y]); }
  const ok=shuffle(c.filter(([x,y])=>canEnd(x,y)&&Math.min(...ps.map(p=>dist(p.x,p.y,x,y)))>=9));
  let k=0; for(const [x,y] of ok){ if(k>=n) break; T.units.push(mkZombie(zTypeFor(T.m.diff),x,y,T.m.diff,true,-1)); k++; }
  if(k){ addLog(`The horde grows: ${k} more infected shamble in from the edge of the map.`); SFX.groan(); }
}

