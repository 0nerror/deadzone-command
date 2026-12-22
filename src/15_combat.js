/* ================= COMBAT ================= */
function setPose(u,seq){ u.pose={seq,t0:performance.now()}; }
function poseOf(u,now){ if(!u.pose) return null; let e=now-u.pose.t0; for(const [n,ms] of u.pose.seq){ if(e<ms) return n; e-=ms; } u.pose=null; return null; }
async function shoot(u,t,opts){
  opts=opts||{}; const s=u.sol,w=WEAPONS[s.weapon],sh=calcShot(u,t,opts); if(t.marked==null) t.marked=0;
  u.face=Math.atan2(t.y-u.y,t.x-u.x); u.ammo=Math.max(0,u.ammo-1);
  setPose(u,[['aim',190],['recoil',120],['aim',380]]);
  await sleep(190);
  SFX.shot(s.weapon);
  const hit=R()*100<sh.hit;
  let tx=t.x+.5,ty=t.y+.5; if(!hit){ tx+=(R()-.5)*1.8; ty+=(R()-.5)*1.8; }
  const ox=u.x+.5+Math.cos(u.face)*0.5, oy=u.y+.5+Math.sin(u.face)*0.5;
  T.fx.push({k:s.weapon==='crossbow'?'bolt':'tracer',x0:ox,y0:oy,x1:tx,y1:ty,t0:performance.now(),life:s.weapon==='crossbow'?260:160,shotgun:s.weapon==='shotgun'});
  if(s.weapon!=='crossbow'){ T.fx.push({k:'flash',x:ox,y:oy,t0:performance.now(),life:90}); T.fx.push({k:'shell',x:u.x+.5,y:u.y+.5,vx:Math.cos(u.face)>0?-1:1,t0:performance.now(),life:420}); T.fx.push({k:'smoke',x:ox,y:oy-.2,r:.5,p:R()*6,t0:performance.now(),life:700}); T.shake=Math.max(T.shake,s.weapon==='pistol'?1:2.5); }
  if(w.noise) noise(u.x,u.y,w.noise*(hasMod('rain')?0.5:1)*(hasEng('suppress')&&['pistol','smg','rifle','battle'].includes(s.weapon)?0.5:1));
  await sleep(200);
  if(hit){ const crit=opts.forceCrit||R()*100<sh.crit; let dmg=rnd(sh.dmg[0],sh.dmg[1]); if(crit) dmg+=Math.ceil(w.dmg[1]/2); await damage(t,dmg,u,{crit}); if(sh.slow&&!t.dead&&t.side==='z'&&!ZOMBIES[t.type].boss){ t.slow=2; floater(t.x,t.y-.5,'CRIPPLED','#ffb040'); } if(t.dead&&t.side==='z'&&u.side==='p'){ if(crit) T.stats.crit++; if(crit&&!opts.reaction) momentum(u); } }
  else { floater(t.x,t.y,'MISS','#c8c3ad'); if(R()<0.25) bark(u,'miss'); }
  if(t.dead&&R()<0.45) bark(u,'kill');
  await sleep(260);
}
async function damage(t,amt,src,opts){
  if(T&&T.siege&&t.side==='p'){ siegeHurt(t,amt); return; }
  opts=opts||{}; if(t.dead||t.evac) return;
  if(t.side==='z'&&ZOMBIES[t.type].armor&&!opts.explosive&&!opts.fire) amt=Math.max(1,amt-ZOMBIES[t.type].armor);
  if(t.side!=='z'&&t.downed){ killUnit(t,src); if(t.side==='p'&&!t.vehicle&&!t.recruit) await fallenMoment(t,src); return; }
  t.hp-=amt;
  if(t.side==='p'&&!t.vehicle&&t.hp>0&&R()<0.35) bark(t,'hurt');
  if(opts.fire||opts.burn) t.burnedT=T.turn;
  t.flashT=performance.now();
  { const from=opts.from||src; if(from){ const dx=t.x-from.x, dy=t.y-from.y, l=Math.hypot(dx,dy)||1; t.kb={dx:dx/l,dy:dy/l,t0:performance.now()}; } }
  floater(t.x,t.y,(opts.crit?'CRIT ':'')+'-'+amt,opts.crit?'#ffd34a':t.side==='z'?'#ff8a6a':'#ff5a4a',opts.crit);
  for(let i=0;i<8;i++) T.parts.push({x:t.x+.5,y:t.y+.5,vx:(R()-.5)*3,vy:(R()-.5)*3,life:400+R()*300,t0:performance.now(),c:t.side==='z'?'#556b20':'#9a1c14',s:2+R()*2});
  if(t.side==='z'&&t.alert===false){ t.alert=true; if(t.pod>=0) alertPod(t.pod,true); }
  if(t.hp>0&&!t.vehicle&&t.type!=='nest'&&!(t.pose&&poseOf(t,performance.now())&&!['aim','hurt'].includes(poseOf(t,performance.now())))) setPose(t,[['hurt',280]]);
  if(t.hp<=0){
    if(t.side==='z'){ killUnit(t,src); if(ZOMBIES[t.type].explode){ await sleep(150); await explode(t.x,t.y,1,[3,4],null,{noise:6,label:'BLOATER BURSTS'}); } }
    else if(t.side==='p'&&t.vehicle){ t.hp=0; t.dead=true; T.rigLost=true; floater(t.x,t.y,'RIG DESTROYED','#ff5a4a',true); addLog('The Rig is destroyed!'); await explode(t.x,t.y,1,[2,3],null,{noise:12}); }
    else if(t.side==='p'&&hasP(t.sol,'secondwind')&&!t.swUsed){ t.swUsed=true; t.hp=1; floater(t.x,t.y,'SECOND WIND','#ffd040',true); }
    else if(t.side==='p'){
      const pDown=0.55+ARMORS[t.sol.armor].hp*0.05;
      if(R()<pDown&&amt<t.maxHp+4){ t.hp=0; t.downed=3; t.stable=false; t.fallT0=performance.now(); t.overwatch=false; t.hunker=false; t.ap=0; T.stats.downs++; floater(t.x,t.y,'BLEEDING OUT','#ff5a4a',true); addLog(`${unitName(t)} is down and bleeding out! Stabilize within 3 turns.`); }
      else { killUnit(t,src); if(!t.recruit) await fallenMoment(t,src); }
    } else killUnit(t,src);
  }
}
function momentum(u){ if(u.mom||u.dead||u.downed||T.phase!=='player') return; u.mom=true; u.momGain=true; }
function payMomentum(u){ if(!u.momGain) return; u.momGain=false; if(u.dead||u.downed) return; u.ap=Math.min(3,u.ap+1); floater(u.x,u.y-.3,'MOMENTUM +1','#ffd040',true); SFX.tone(500,1100,0.18,0.07,'square'); }
function infect(t){ if(!t.sol||t.vehicle||t.dead||t.downed||t.infected||T.siege) return; const ch={clothes:20,vest:16,riot:0,plate:8,hazmat:0}[t.sol.armor]; if(R()*100<ch){ t.infected=1; floater(t.x,t.y-.5,'INFECTED','#a8f048',true); addLog(`${unitName(t)} is infected! A medkit or triage cures it. If they die like this, they get back up.`); } }
function killUnit(t,src){
  t.dead=true; t.hp=0;
  if(t.side==='z'){
    T.dying.push({x:t.x,y:t.y,type:t.type,o:Math.cos(t.face)>=0?0:1,t0:performance.now(),boss:!!t.boss});
    T.stats.kills++; if(T.phase!=='siege') T.resolve=Math.min(6,(T.resolve||0)+(t.boss?3:1));
    if(src&&src.sol){ src.kills++; src.xpGain+=ZOMBIES[t.type].xp; if(hasMod('bounty')&&src.side==='p') T.bounty=(T.bounty||0)+4; if(hasP(src.sol,'bloodlust')&&src.hp<src.maxHp&&!src.dead){ src.hp++; floater(src.x,src.y,'+1','#70e050'); } }
    if(t.type==='nest'){ T.dying.pop(); tileAt(t.x,t.y).dec='blood'; T.mapDirty=true; T.fx.push({k:'boom',x:t.x+.5,y:t.y+.5,r:1,t0:performance.now(),life:500}); SFX.boom(); addLog('A hive nest bursts.'); }
    if(t.boss){ const lg=Object.keys(WEAPONS).filter(k=>WEAPONS[k].unique&&!(G.stock[k]>0)&&!G.roster.some(q=>q.weapon===k)); if(lg.length){ const it=pick(lg); T.lootItems.push(it); addLog(`It dropped something: the legendary ${WEAPONS[it].name}.`); } }
    if(t.boss){ T.bossKilled=true; floater(t.x,t.y-1,'BOSS DOWN','#ffd040',true); T.shake=14; addLog(`${ZOMBIES[t.type].name} is dead!`); musicMode(T.phase==='enemy'?'enemy':'player'); }
  } else {
    if(t.infected&&!t.vehicle) T.turned.push({x:t.x,y:t.y,name:t.sol.nick||t.sol.first});
    floater(t.x,t.y,t.side==='c'?'KILLED':'KIA','#ff3a2a',true);
    addLog(t.side==='c'?`The survivor ${t.sol.first} ${t.sol.last} was killed.`:`${sName(t.sol)} has been killed.`);
    const o=Math.cos(t.face)>=0?0:1;
    if(t.downed&&t.fallT0) { T.corpses.push({x:t.x,y:t.y,type:'human',o,look:lookOf(t.sol)}); T.mapDirty=true; }
    else T.dying.push({x:t.x,y:t.y,type:'human',o,look:lookOf(t.sol),t0:performance.now()});
  }
}
async function explode(cx,cy,r,dmgR,src,opts){
  opts=opts||{};
  SFX.boom(); T.shake=12;
  T.fx.push({k:'boom',x:cx+.5,y:cy+.5,r,t0:performance.now(),life:600,green:!!opts.green});
  for(let i=0;i<30;i++) T.parts.push({x:cx+.5,y:cy+.5,vx:(R()-.5)*7,vy:(R()-.5)*7,life:500+R()*500,t0:performance.now(),c:pick(['#ffb347','#ff6a2a','#555','#333']),s:2+R()*3});
  if(opts.label) floater(cx,cy-0.5,opts.label,'#ffb347');
  noise(cx,cy,opts.noise==null?16:opts.noise); const chain=[];
  for(let i=0;i<7;i++) T.fx.push({k:'smoke',x:cx+.5+(R()-.5)*r*1.6,y:cy+.5+(R()-.5)*r,r:1.2+R(),p:R()*6,t0:performance.now()+i*50,life:1500+R()*700});
  for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++){ if(!inB(x,y)||dist(x,y,cx,cy)>r+0.5) continue; const tl=tileAt(x,y);
    if(opts.destroy&&tl.o&&((tl.o!=='wall'&&tl.o!=='container')||opts.walls)){ if(tl.o==='container'){ for(const [dx,dy] of DIRS.slice(0,4)){ const nx=x+dx,ny=y+dy; if(inB(nx,ny)&&tileAt(nx,ny).o==='container'&&tileAt(nx,ny).cont&&tl.cont&&tileAt(nx,ny).cont.h===tl.cont.h){ tileAt(nx,ny).o=null; tileAt(nx,ny).cont=null; tileAt(nx,ny).dec='rubble'; } } tl.cont=null; } if(tl.o==='car'){ /* destroy both parts */ for(const [dx,dy] of DIRS.slice(0,4)){ const nx=x+dx,ny=y+dy; if(inB(nx,ny)&&tileAt(nx,ny).o==='car'&&tileAt(nx,ny).car&&tl.car&&tileAt(nx,ny).car.col===tl.car.col&&tileAt(nx,ny).car.h===tl.car.h){ tileAt(nx,ny).o=null; tileAt(nx,ny).dec='rubble'; tileAt(nx,ny).car=null; } } }
      tl.o=null; tl.car=null; tl.dec='rubble'; }
    if(isRed(tl)&&!(x===cx&&y===cy)&&!tl.boom){ tl.boom=true; chain.push([x,y]); }
    if(!tl.o&&R()<0.8) tl.dec=tl.dec==='rubble'?'rubble':'scorch'; }
  T.mapDirty=true;
  await sleep(180);
  const hit=T.units.filter(u=>!u.dead&&!u.evac&&dist(u.x,u.y,cx,cy)<=r+0.5);
  for(const u of hit){ const al=!u.dead; await damage(u,rnd(dmgR[0],dmgR[1]),src,{explosive:true,from:{x:cx,y:cy}}); if(al&&u.dead&&u.side==='z') T.stats.blast++; }
  for(const [bx,by] of chain) await barrelBoom(bx,by,src);
  computeVis();
  await sleep(300);
}


const isRed=t=>!!t&&t.o==='barrel'&&t.v<0.4;
async function barrelBoom(x,y,src){ const t=tileAt(x,y); if(t.o==='barrel') t.o=null; t.dec='scorch'; for(const [dx,dy] of DIRS.slice(0,4).concat([[0,0]])){ if(inB(x+dx,y+dy)&&!tileAt(x+dx,y+dy).o) T.fire.set(idx(x+dx,y+dy),2); } await explode(x,y,1,[4,6],src,{noise:14,label:'KABOOM'}); }
function barrelTarget(u,x,y){ if(!u||u.vehicle||u.ap<=0||u.ammo<=0||!inB(x,y)||!isRed(tileAt(x,y))) return false; const w=WEAPONS[u.sol.weapon]; if(w.area||w.cone||(w.still&&u.moved)) return false; const d=dist(u.x,u.y,x,y); return !!T.vis[idx(x,y)]&&(w.range==='long'||d<=SIGHT+.5)&&hasLOS(u.x,u.y,x,y); }
async function shootBarrel(u,x,y){
  T.busy=true; T.mode='move'; T.reach=null; T.touchPreview=null; T.barrel=null; updateHUD(); u.face=Math.atan2(y-u.y,x-u.x); u.ammo--; setPose(u,[['aim',190],['recoil',120],['aim',300]]); await sleep(190); SFX.shot(u.sol.weapon);
  T.fx.push({k:'tracer',x0:u.x+.5,y0:u.y+.5,x1:x+.5,y1:y+.5,t0:performance.now(),life:160},{k:'flash',x:u.x+.5+Math.cos(u.face)*.5,y:u.y+.5+Math.sin(u.face)*.5,t0:performance.now(),life:90});
  const w=WEAPONS[u.sol.weapon]; if(w.noise) noise(u.x,u.y,w.noise); await sleep(140); await barrelBoom(x,y,u); if(u.hitRun){ u.hitRun=false; u.ap=Math.max(0,u.ap-1); } else u.ap=0; T.busy=false; afterAction();
}
/* ---------- bonus objectives and squad orders ---------- */
const BONUS={
  fast:{txt:m=>`Finish by turn ${m.lim}`,ok:()=>T.turn<=T.bonus.lim,dead:()=>T.turn>T.bonus.lim},
  clean:{txt:()=>'No one goes down',ok:()=>!T.stats.downs&&!T.units.some(u=>u.side==='p'&&!u.vehicle&&u.dead),dead:()=>T.stats.downs>0||T.units.some(u=>u.side==='p'&&!u.vehicle&&u.dead)},
  crit:{txt:()=>`Critical kills ${Math.min(3,T.stats.crit)}/3`,ok:()=>T.stats.crit>=3},
  melee:{txt:()=>`Melee kills ${Math.min(2,T.stats.melee)}/2`,ok:()=>T.stats.melee>=2},
  blast:{txt:()=>`Explosion kills ${Math.min(3,T.stats.blast)}/3`,ok:()=>T.stats.blast>=3},
  kills:{txt:m=>`Kill ${m.lim} infected (${Math.min(m.lim,T.stats.kills)})`,ok:()=>T.stats.kills>=T.bonus.lim},
};
function rollBonus(m){ const c=['clean','crit','melee','kills']; if(!['defend','final'].includes(m.type)) c.push('fast'); if(m.diff>=2) c.push('blast'); const id=pick(c); return {id,lim:id==='fast'?9+Math.ceil(m.diff/2)+(m.type==='clear'?2:0):id==='kills'?7+m.diff:0,pay:15+5*m.diff}; }
const bonusText=()=>BONUS[T.bonus.id].txt(T.bonus);
const bonusOk=()=>BONUS[T.bonus.id].ok();
const bonusDead=()=>!!(BONUS[T.bonus.id].dead&&BONUS[T.bonus.id].dead());
const ORDERS={rally:{name:'Rally',cost:3,desc:'+1 action for the selected soldier'},focus:{name:'Focus fire',cost:2,desc:'+15 aim and +10 crit for everyone this turn'},digin:{name:'Dig in',cost:2,desc:'Everyone counts as hunkered during the next enemy turn'}};
function orderOk(k){ if(!T||T.siege||T.phase!=='player'||T.busy||T.over) return false; if(T.resolve<ORDERS[k].cost) return false; const u=selUnit(); if(k==='rally') return !!u&&!u.downed&&u.ap<3; return k==='focus'?!T.ff:!T.digin; }
function giveOrder(k){ if(!orderOk(k)) return; T.resolve-=ORDERS[k].cost; const u=selUnit(); SFX.tone(440,880,0.2,0.08,'square');
  if(k==='rally'){ u.ap++; floater(u.x,u.y,'+1 ACTION','#ffd040',true); refreshReach(); }
  if(k==='focus'){ T.ff=true; for(const p of activePlayers()) floater(p.x,p.y,'FOCUS','#ffd040'); }
  if(k==='digin'){ T.digin=true; for(const p of activePlayers()) floater(p.x,p.y,'DIG IN','#8af4dc'); }
  updateHUD(); }
