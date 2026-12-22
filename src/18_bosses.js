/* ================= SPECIAL INFECTED & BOSSES ================= */
const BOSS_INFO={
  matriarch:{title:'THE MATRIARCH',col:'#d0f048',scene:'boss_matriarch'},
  juggernaut:{title:'THE JUGGERNAUT',col:'#ff8a3a',scene:'boss_juggernaut'},
  patientzero:{title:'PATIENT ZERO',col:'#a8ff70',scene:'boss_patientzero'},
};
Object.assign(SCENES,{
  boss_matriarch:[['okonkwo','Commander, that thing is a hive mother. It is birthing new infected every few minutes.'],['okonkwo','Kill it fast, or you will drown in its children. And stay out of range of that acid.']],
  boss_juggernaut:[['sparks','Whoa. Big guy is wearing half a SWAT truck. Bullets are going to bounce.'],['sparks',"Don't line up with it! It charges in straight lines and goes right through cover."]],
  boss_patientzero:[['okonkwo',"That's him. Patient Zero. The first one. The strain rebuilt him into something else."],['okonkwo','He regenerates. Fire stops the healing. Use molotovs or thermite, then pour it on.']],
});
function spawnAt(type,cands,n,d){
  let k=0; for(const [x,y] of shuffle(cands)){ if(k>=n) break; if(!canEnd(x,y)) continue; T.units.push(mkZombie(type,x,y,d,true,-1)); k++; } return k;
}
function edgeTiles(minD){ const ps=activePlayers(); const c=[]; for(let x=0;x<MW;x++){ c.push([x,0],[x,MH-1]); } for(let y=1;y<MH-1;y++){ c.push([0,y],[MW-1,y]); }
  return c.filter(([x,y])=>canEnd(x,y)&&(!ps.length||Math.min(...ps.map(p=>dist(p.x,p.y,x,y)))>=minD)); }
async function scream(z,n,type){
  const vis=visible(z); setPose(z,[['attack',700]]);
  if(vis){ SFX.tone(900,300,0.7,0.18,'sawtooth'); SFX.noise(0.6,2600,0.25,'bandpass'); T.shake=Math.max(T.shake,5); floater(z.x,z.y,'SCREAM','#e8e8ff',true); }
  for(const o of T.units) if(o.side==='z'&&!o.dead) o.alert=true;
  const k=spawnAt(type,edgeTiles(8),n,T.m.diff);
  addLog(`${ZOMBIES[z.type].name==='Screamer'?'A Screamer':ZOMBIES[z.type].name} shrieks. ${k?`${k} more infected answer the call.`:'Every infected nearby is coming.'}`);
  await sleep(vis?650:150);
}
async function births(z,n){
  const c=[]; for(const [dx,dy] of DIRS){ c.push([z.x+dx,z.y+dy]); c.push([z.x+dx*2,z.y+dy*2]); }
  const k=spawnAt('walker',c.filter(([x,y])=>inB(x,y)),n,T.m.diff);
  if(k){ if(visible(z)){ SFX.noise(0.5,500,0.4); floater(z.x,z.y,'BIRTHS','#d0f048',true); setPose(z,[['attack',500]]); for(let i=0;i<14;i++) T.parts.push({x:z.x+.5,y:z.y+.5,vx:(R()-.5)*4,vy:(R()-.5)*4,life:500+R()*300,t0:performance.now(),c:'#b8d040',s:3}); }
    addLog(`The Matriarch births ${k} new infected.`); await sleep(visible(z)?600:100); }
}
function lineTarget(z,maxD){
  for(const [dx,dy] of DIRS){ let x=z.x, y=z.y;
    for(let i=1;i<=maxD;i++){ x+=dx; y+=dy; if(!inB(x,y)||tileAt(x,y).o==='wall') break; const u=unitAt(x,y); if(u){ if(u.side==='p'&&!u.downed) return {u,dx,dy,d:i}; if(u.side==='z') break; } } }
  return null;
}
async function charge(z,lt){
  const vis=visible(z)||visible(lt.u); setPose(z,[['windup',450],['attack',700],['strike',500]]); if(vis){ floater(z.x,z.y,'CHARGE!','#ff8a3a',true); SFX.groan(); await sleep(350); }
  for(let i=1;i<lt.d;i++){ const nx=z.x+lt.dx, ny=z.y+lt.dy; const tl=tileAt(nx,ny);
    if(tl.o&&tl.o!=='wall'){ if(tl.o==='car'||tl.o==='container'){ for(const [ax,ay] of DIRS.slice(0,4)){ const qx=nx+ax,qy=ny+ay; if(inB(qx,qy)&&tileAt(qx,qy).o===tl.o){ tileAt(qx,qy).o=null; tileAt(qx,qy).car=null; tileAt(qx,qy).cont=null; tileAt(qx,qy).dec='rubble'; } } }
      tl.o=null; tl.car=null; tl.cont=null; tl.dec='rubble'; T.mapDirty=true; T.shake=Math.max(T.shake,7); SFX.boom(); }
    if(unitAt(nx,ny)) break;
    z.face=Math.atan2(lt.dy,lt.dx); if(vis) await tween(z,nx,ny,45); z.x=nx; z.y=ny; z.rx=nx; z.ry=ny; await checkOverwatch(z); if(z.dead) return; }
  const t=lt.u; if(t.dead) return;
  T.shake=12; SFX.hit(); SFX.boom();
  const hc=clamp(90-defOf(t.sol)-(t.hunker?20:0),10,95);
  if(R()*100<hc){ await damage(t,rnd(6,8),z,{});
    const kx=t.x+lt.dx, ky=t.y+lt.dy; if(!t.dead&&!t.downed&&canEnd(kx,ky)){ await tween(t,kx,ky,90); t.x=kx; t.y=ky; t.rx=kx; t.ry=ky; floater(t.x,t.y,'KNOCKED BACK','#ffb070'); } }
  else floater(t.x,t.y,'DODGED','#c8c3ad');
  computeVis();
}
async function smash(z){
  const vis=visible(z); setPose(z,[['windup',340],['strike',420]]); if(vis){ await sleep(340); await lunge(z,adjacentTarget(z)||z); T.shake=10; SFX.boom(); T.fx.push({k:'boom',x:z.x+.5,y:z.y+.5,r:1,t0:performance.now(),life:400}); }
  for(const t of T.units.filter(u=>prey(u)&&!u.dead&&!u.evac&&adjOK(z.x,z.y,u.x,u.y))){
    const hc=t.downed?100:clamp(80-defOf(t.sol)-(t.hunker?20:0),10,95);
    if(R()*100<hc) await damage(t,rnd(4,6),z,{}); else floater(t.x,t.y,'DODGED','#c8c3ad'); }
}
async function leap(z){
  const ps=activePlayers().filter(p=>dist(p.x,p.y,z.x,z.y)<=13&&dist(p.x,p.y,z.x,z.y)>2.5); if(!ps.length) return false;
  ps.sort((a,b)=>(a.hp-b.hp)||(dist(a.x,a.y,z.x,z.y)-dist(b.x,b.y,z.x,z.y)));
  for(const tg of ps){ const spots=DIRS.map(([dx,dy])=>[tg.x+dx,tg.y+dy]).filter(([x,y])=>canEnd(x,y)&&adjOK(x,y,tg.x,tg.y));
    if(!spots.length) continue; const [x,y]=spots.sort((a,b)=>dist(a[0],a[1],z.x,z.y)-dist(b[0],b[1],z.x,z.y))[0];
    const vis=visible(z)||T.vis[idx(x,y)];
    if(vis){ setPose(z,[['windup',320],['strike',900]]); await sleep(320); camCenter(x,y); floater(z.x,z.y,'LEAP','#a8ff70',true); SFX.tone(200,900,0.25,0.12,'sawtooth'); z.jump={t0:performance.now(),dur:420}; await tween(z,x,y,420); z.jump=null; T.shake=8; SFX.boom(); }
    z.x=x; z.y=y; z.rx=x; z.ry=y; z.face=Math.atan2(tg.y-y,tg.x-x); computeVis(); return true; }
  return false;
}
async function specialAct(z){
  z.cd=z.cd||{}; for(const k in z.cd) if(z.cd[k]>0) z.cd[k]--;
  const t=z.type;
  if(t==='screamer'){ if(!z.cd.scream&&activePlayers().some(p=>dist(p.x,p.y,z.x,z.y)<=11)){ await scream(z,2,R()<0.5?'walker':'runner'); z.cd.scream=3; return true; } return false; }
  if(t==='matriarch'){ if(!z.cd.birth){ await births(z,2); z.cd.birth=2; if(T.over) return true; } return false; }
  if(t==='juggernaut'){
    if(adjacentTarget(z)){ await smash(z); return true; }
    if(!z.cd.charge){ const lt=lineTarget(z,8); if(lt&&lt.d>1){ await charge(z,lt); z.cd.charge=2; return true; } }
    return false; }
  if(t==='patientzero'){
    if(!z.cd.scream){ await scream(z,3,'runner'); z.cd.scream=4; if(T.over) return true; }
    if(!adjacentTarget(z)&&!z.cd.leap){ if(await leap(z)) z.cd.leap=2; }
    const a=adjacentTarget(z); if(a){ await zAttack(z,a); const b=adjacentTarget(z); if(b&&!z.dead&&!T.over) await zAttack(z,b); return true; }
    return false; }
  return false;
}
function bossRegen(){
  for(const z of zombies()){ if(z.type!=='patientzero') continue;
    if(T.fire.has(idx(z.x,z.y))||z.burnedT===T.turn){ if(visible(z)) floater(z.x,z.y,'NO REGEN','#ff9a40'); continue; }
    if(z.hp<z.maxHp){ const h=Math.min(3,z.maxHp-z.hp); z.hp+=h; if(visible(z)) floater(z.x,z.y,`+${h}`,'#a8ff70'); } }
}
function placeBoss(type,far){
  const c=far(12).filter(([x,y])=>canEnd(x,y)); if(!c.length) return;
  const sp=T.spawn, scx=sp.x+sp.w/2, scy=sp.y+sp.h/2;
  c.sort((a,b)=>dist(b[0],b[1],scx,scy)-dist(a[0],a[1],scx,scy));
  const [x,y]=c[Math.floor(R()*Math.min(10,c.length))];
  const z=mkZombie(type,x,y,T.m.diff,false,T.nextPod++); z.boss=true; T.boss=z; T.units.push(z);
  const k=spawnAt('walker',DIRS.map(([dx,dy])=>[x+dx*2,y+dy*2]).filter(([a,b])=>inB(a,b)),2,T.m.diff); for(const u of T.units.slice(-k)) u.pod=z.pod;
}
function bossCheck(){
  const b=T.boss; if(!b||b.dead||T.bossSeen) return;
  if(visible(b)){ T.bossSeen=true; T.bossIntroPending=true; b.alert=true; if(b.pod>=0) alertPod(b.pod,true); camCenter(b.x,b.y,true); showBanner(ZOMBIES[b.type].name,'bad','Boss fight'); musicMode('boss'); addLog(`${ZOMBIES[b.type].name} has found you.`); }
}

