/* ================= SIEGE: tower defense when the dead counterattack a district ================= */
const BUILD={
  barricade:{name:'Barricade',short:'BARRIC',cost:10,hp:14,desc:'Blocks a tile. They must go around or tear it down.'},
  turret:{name:'MG Turret',short:'TURRET',cost:40,hp:12,range:5,dmg:[2,3],cd:0.5,acc:72,snd:'lmg',desc:'Automatic machine gun. Range 5.'},
  flamer:{name:'Flame Turret',short:'FLAME',cost:50,hp:12,range:2.2,dmg:[2,3],cd:1.0,acc:100,burn:true,snd:'shotgun',desc:'Torches a 3x3 area and leaves it burning.'},
  wire:{name:'Razor Wire',short:'WIRE',cost:12,hp:16,trap:true,desc:'They walk through it at a crawl and get cut up.'},
  mine:{name:'Mine',short:'MINE',cost:15,hp:1,trap:true,desc:'Explodes under the first infected to step on it.'},
};
const ZSPEED={walker:0.75,runner:1.6,spitter:0.7,bloater:0.5,brute:0.6,crawler:0.55,screamer:0.8,riot:0.65,hunter:1.4,matriarch:0.45,juggernaut:0.5,patientzero:0.8};
const WRANGE={pistol:4,close:3,mid:6,long:9};
const WCD={pistol:0.9,revolver:1.0,u_hush:0.8,smg:0.55,shotgun:1.4,autoshot:0.9,rifle:0.9,battle:0.85,sniper:2.0,hunting:1.4,lmg:0.6,crossbow:1.3,launcher:2.2,flamer:1.0};
const WABBR={rifle:'AR',pistol:'PI',smg:'SM',shotgun:'SG',sniper:'SN',lmg:'MG',crossbow:'XB',launcher:'GL',flamer:'FL'};
function solTower(s){ const w=WEAPONS[s.weapon]; return {range:WRANGE[w.range]||5, dmg:w.dmg, cd:WCD[s.weapon]||1.0, acc:clamp(aimOf(s),35,95), splash:s.weapon==='launcher', burn:s.weapon==='flamer'}; }
function structSprite(v){ const k=dirIndex(v.face); return v.struct==='turret'?'turret_'+k:v.struct==='flamer'?'flameturret_'+k:v.struct==='mine'?'mine':v.struct==='wire'?'p_wire':'sandbags'; }
function towerOf(u){ if(u.tower) return u.tower; const B=BUILD[u.struct]; if(!B||!B.range) return null; return u.lvl>1?{...B,range:B.range+0.8,dmg:[B.dmg[0]+1,B.dmg[1]+1],cd:B.cd*0.85,acc:Math.min(100,B.acc+10)}:B; }
const upCost=u=>Math.round(BUILD[u.struct].cost*0.9), fixCost=u=>Math.max(1,Math.ceil(BUILD[u.struct].cost*0.5*(1-u.hp/u.maxHp))), sellVal=u=>Math.floor(BUILD[u.struct].cost*(u.lvl>1?1:0.55)*u.hp/u.maxHp);
function makeWave(w,S_){ const n=Math.round(2+w*2+S_.str*0.42), d=clamp(S_.diff+(w>=4?1:0),1,8); const q=[]; for(let i=0;i<n;i++){ let ty=zTypeFor(d); if(ty==='screamer') ty='walker'; q.push(ty); }
  if(w===S_.waves&&S_.str>=9){ q.push('brute'); if(S_.str>=13) q.push('brute'); } if(w>=3&&S_.str>=7) q.push('runner','runner'); return shuffle(q); }

function startSiege(m,squad){
  SFX.init();
  const Sx=sec(m.defense); const kind=m.kind||Sx.kind||'downtown';
  const map=genMap('siege',kind,m.loc);
  T={m, tiles:map.tiles, spawn:map.spawn, units:[], turn:1, phase:'siege', vis:new Uint8Array(MW*MH).fill(1), fire:new Map(), caches:[], fx:[], parts:[], floaters:[], corpses:[], dying:[],
     tod:pickTod(m), stats:{crit:0,melee:0,blast:0,kills:0,downs:0}, extra:[], turned:[],
     mode:'siege', tact:null, target:null, sel:null, hover:null, reach:null, busy:false, over:false, loot:0, lootItems:[], uid:1, shake:0, banner:null, log:[],
     horde:Infinity, mapDirty:true, squad, touchPreview:null, flares:[]};
  T.tiles.forEach(c=>{ c.seen=true; });
  const str=(Sx.warn&&Sx.warn.str)||Math.round(4+threat()*1.4);
  const goal=new Set(); for(let y=map.spawn.y;y<map.spawn.y+map.spawn.h;y++)for(let x=map.spawn.x;x<map.spawn.x+map.spawn.w;x++) goal.add(idx(x,y));
  // entries: the middle of the widest open runs on the far edge
  let ex=MW-1, cand=[]; while(ex>MW-8){ cand=[]; for(let y=1;y<MH-1;y++) if(!tileAt(ex,y).o) cand.push(y); if(cand.length) break; ex--; }
  const runs=[]; for(const y of cand){ const r=runs[runs.length-1]; if(r&&y===r[r.length-1]+1) r.push(y); else runs.push([y]); }
  runs.sort((a,b)=>b.length-a.length);
  const garr=garrisonOf(Sx.id).length, bonus=45+10*garr+4*str;
  T.siege={phase:'build', wave:0, waves:5, leaks:0, maxLeaks:Math.min(10,6+garr), bonus, sel:squad.length?'sol:'+squad[0].id:'turret', queue:[], spawnT:0, kills:0, salvage:0, spent:0,
           str, diff:clamp(Math.round(str/2.2),1,8), speed:1, free:bonus, pick:null, paused:false, last:performance.now(), toPlace:squad.slice(), placed:[], fireT:0, burnT:0, goal,
           entries:runs.slice(0,str>=10?3:2).map(r=>[ex,r[Math.floor(r.length/2)]]), flow:null};
  T.siege.flow=siegeFlow(); T.siege.next=makeWave(1,T.siege);
  T.bg=document.createElement('canvas'); T.bg.width=MW*16; T.bg.height=MH*16;
  T.fogC=document.createElement('canvas'); T.fogC.width=MW; T.fogC.height=MH; T.fogImg=T.fogC.getContext('2d').createImageData(MW,MH);
  T.cam={x:0,y:0,tx:0,ty:0}; T.hits=[]; T.logT=performance.now();
  openTac(); musicPlay('tact'); musicMode('player');
  camCenter(Math.floor(MW/2),Math.floor(MH/2),true); T.cam.x=T.cam.tx; T.cam.y=T.cam.ty;
  addLog(`The horde is coming for ${m.loc}. The district's stockpile adds ${bonus} supplies. Post your squad, build defenses, then start the first wave.`);
  showBanner('Prepare defenses','gold',m.loc);
  if(!G.ui.siegeHelp){ G.ui.siegeHelp=true; save();
    showModal(`<h2>Hold the district</h2><p>The dead are pouring in from the <b style="color:#ff6a4a">far edge</b> and heading for the <b style="color:#86b86a">outpost line</b> on your side. If <b>${T.siege.maxLeaks}</b> of them break through, ${esc(m.loc)} falls. The district's stockpile adds <b style="color:var(--gold)">${T.siege.bonus}</b> supplies for defenses (more for every soldier garrisoned here).</p>
      <p class="muted">Pick a soldier or defense along the bottom, then tap a tile to place it. Everyone fires on their own. Razor wire slows them down, so put it where your guns can reach. You can't seal the route: the dotted line shows where they'll walk.</p>
      <p class="muted">Tap anything you've built to upgrade, repair or sell it. Kills earn salvage, and you can keep building during a wave.</p>`,[{label:'To the barricades',primary:true,fn:hideModal}]); }
}

function siegeFlow(extraBlock){
  const N=MW*MH, d=new Float32Array(N).fill(Infinity), blk=new Uint8Array(N), q=[];
  for(let i=0;i<N;i++) if(T.tiles[i].o) blk[i]=1;
  for(const u of T.units) if(!u.dead&&u.side==='p'&&!u.trap) blk[idx(u.x,u.y)]=1;
  if(extraBlock!=null) blk[extraBlock]=1;
  for(const i of T.siege.goal) if(!blk[i]){ d[i]=0; q.push(i); }
  for(let h=0;h<q.length;h++){ const i=q[h], x=i%MW, y=(i/MW)|0;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx, ny=y+dy; if(!inB(nx,ny)) continue; const j=ny*MW+nx; if(blk[j]||d[j]<=d[i]+1) continue; d[j]=d[i]+1; q.push(j); } }
  return d;
}
function siegeCanPlace(x,y,kind){
  const S_=T.siege; if(!inB(x,y)) return 'Out of bounds'; const i=idx(x,y);
  if(T.tiles[i].o) return 'Blocked';
  if(S_.goal.has(i)) return 'Too close to the outpost';
  if(S_.entries.some(([ex,ey])=>ex===x&&ey===y)) return 'That is where they come in';
  if(T.units.some(u=>!u.dead&&u.x===x&&u.y===y)) return 'Occupied';
  if(!(kind&&BUILD[kind]&&BUILD[kind].trap)){ const d=siegeFlow(i); if(S_.entries.some(([ex,ey])=>!isFinite(d[idx(ex,ey)]))) return 'That would seal the route';
    if(T.units.some(z=>z.side==='z'&&!z.dead&&!isFinite(d[idx(z.x,z.y)]))) return 'That would trap them'; }
  if(kind&&BUILD[kind]&&!canPay(BUILD[kind].cost)) return 'Not enough supplies';
  return null;
}
function siegePlace(x,y){
  const S_=T.siege, sel=S_.sel; { const on=T.units.find(u=>u.side==='p'&&!u.dead&&u.x===x&&u.y===y); if(on){ S_.pick=S_.pick===on?null:on; T.hudT=0; SFX.click(); return; } S_.pick=null; T.hudT=0; }
  if(!sel) return;
  const fail=why=>{ toast(why,1500); SFX.tone(220,120,0.12,0.08,'square'); };
  if(sel.startsWith('sol:')){
    const s=S_.toPlace.find(q=>'sol:'+q.id===sel); if(!s) return;
    const why=siegeCanPlace(x,y,null); if(why) return fail(why);
    const u=mkUnit(s,x,y,'p'); u.tower=solTower(s); u.cdT=0.3; u.face=Math.PI; u.ap=0; T.units.push(u);
    S_.toPlace=S_.toPlace.filter(q=>q!==s); S_.placed.push(u); floater(x,y,'IN POSITION','#86b86a');
    S_.sel=S_.toPlace.length?'sol:'+S_.toPlace[0].id:'turret';
  } else {
    const B=BUILD[sel]; const why=siegeCanPlace(x,y,sel); if(why) return fail(why);
    sPay(B.cost);
    T.units.push({uid:T.uid++, side:'p', struct:sel, x, y, rx:x, ry:y, hp:B.hp, maxHp:B.hp, lvl:1, face:Math.PI, cdT:0.2, dead:false, trap:!!B.trap, cd:{}, ap:0, kills:0, xpGain:0});
    floater(x,y,`-${B.cost}`,'#e8c547');
  }
  S_.flow=siegeFlow(); SFX.click();
}
function siegeStartWave(){
  const S_=T.siege; if(S_.phase!=='build'||T.over) return;
  S_.wave++; S_.phase='wave';
  S_.queue=S_.next; S_.next=S_.wave<S_.waves?makeWave(S_.wave+1,S_):null; S_.spawnT=0.4; S_.pick=null; T.hudT=0;
  showBanner(`Wave ${S_.wave}`,'bad',S_.wave===S_.waves?'The last one':''); musicMode('enemy'); SFX.groan&&SFX.groan();
  addLog(`Wave ${S_.wave}: ${S_.queue.length} infected incoming.`);
}
function siegeHurt(u,amt){
  if(u.dead||T.attract) return; T.hudT=0; u.hp-=amt; u.flashT=performance.now();
  floater(u.x,u.y,'-'+amt,'#ff5a4a');
  if(u.sol&&u.hp>0) setPose(u,[['hurt',260]]);
  if(u.hp<=0){ u.hp=0; u.dead=true;
    if(u.sol){ floater(u.x,u.y,'DOWN','#ff3a2a',true); addLog(`${unitName(u)} is down!`); T.dying.push({x:u.x,y:u.y,type:'human',o:Math.cos(u.face)>=0?0:1,look:lookOf(u.sol),t0:performance.now()}); }
    else { floater(u.x,u.y,'DESTROYED','#ff8a3a',true); T.fx.push({k:'boom',x:u.x+.5,y:u.y+.5,r:0.6,t0:performance.now(),life:380}); SFX.boom(); }
    T.siege.flow=siegeFlow(); }
}
function siegeFire(u,z,tw){
  u.face=Math.atan2(z.y-u.y,z.x-u.x); const ox=u.x+.5, oy=u.y+.5, now=performance.now();
  if(u.sol){ setPose(u,[['aim',110],['recoil',100],['aim',220]]); SFX.shot(u.sol.weapon); } else SFX.shot(tw.snd||'lmg');
  if(tw.burn){
    for(const o of T.units) if(o.side==='z'&&!o.dead&&cheb(o.x,o.y,z.x,z.y)<=1) damage(o,rnd(tw.dmg[0],tw.dmg[1]),u.sol?u:null,{fire:true});
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){ const x=z.x+dx, y=z.y+dy; if(inB(x,y)&&!tileAt(x,y).o) T.fire.set(idx(x,y),3); }
    T.fx.push({k:'tracer',x0:ox,y0:oy,x1:z.x+.5,y1:z.y+.5,t0:now,life:220,shotgun:true}); T.fx.push({k:'flash',x:z.x+.5,y:z.y+.5,t0:now,life:200});
    return; }
  const hit=R()*100<tw.acc; let tx=z.x+.5, ty=z.y+.5; if(!hit){ tx+=(R()-.5)*1.6; ty+=(R()-.5)*1.6; }
  T.fx.push({k:u.sol&&u.sol.weapon==='crossbow'?'bolt':'tracer',x0:ox,y0:oy,x1:tx,y1:ty,t0:now,life:140,shotgun:u.sol&&u.sol.weapon==='shotgun'});
  T.fx.push({k:'flash',x:ox+Math.cos(u.face)*0.5,y:oy+Math.sin(u.face)*0.5,t0:now,life:80});
  if(!hit) return;
  const amt=rnd(tw.dmg[0],tw.dmg[1])+(u.sol&&hasEng('barrels')&&u.sol.weapon!=='crossbow'?1:0);
  if(tw.splash){ for(const o of T.units) if(o.side==='z'&&!o.dead&&dist(o.x,o.y,z.x,z.y)<=1.5) damage(o,amt,u,{}); T.fx.push({k:'boom',x:z.x+.5,y:z.y+.5,r:1,t0:now,life:420}); SFX.boom(); T.shake=Math.max(T.shake,4); }
  else damage(z,amt,u.sol?u:null,{});
}
function siegeMine(m){
  m.dead=true; T.fx.push({k:'boom',x:m.x+.5,y:m.y+.5,r:1,t0:performance.now(),life:500}); SFX.boom(); T.shake=Math.max(T.shake,7);
  for(const o of T.units) if(o.side==='z'&&!o.dead&&dist(o.x,o.y,m.x,m.y)<=1.5) damage(o,rnd(3,5),null,{});
  tileAt(m.x,m.y).dec='scorch'; T.mapDirty=true;
}
function siegeLeak(z){
  const S_=T.siege; z.dead=true; z.leaked=true; z.counted=true; S_.leaks++;
  if(T.attract) return;
  floater(z.x,z.y,'BREACH!','#ff3a2a',true); T.shake=Math.max(T.shake,9); SFX.tone(300,90,0.4,0.2,'sawtooth');
  addLog(`An infected broke through the line! (${S_.leaks}/${S_.maxLeaks})`);
  if(S_.leaks>=S_.maxLeaks) endSiege(false);
}
function siegeUpdate(now){
  const S_=T.siege; if(!S_) return;
  const real=S_.paused||!$('#modal').hidden?0:Math.min(0.1,(now-S_.last)/1000); S_.last=now; const dt=real*S_.speed;
  for(const z of T.units){ if(z.side!=='z'||z.dead) continue; const k=Math.min(1,real*9*S_.speed); z.rx+=(z.x-z.rx)*k; z.ry+=(z.y-z.ry)*k; z.walk=Math.abs(z.x-z.rx)+Math.abs(z.y-z.ry)>0.05; }
  if(T.over||S_.phase!=='wave') return;
  // spawn
  S_.spawnT-=dt;
  if(S_.queue.length&&S_.spawnT<=0){
    const [ex,ey]=pick(S_.entries); const spots=[[ex,ey],[ex,ey-1],[ex,ey+1],[ex-1,ey]].filter(([x,y])=>inB(x,y)&&!tileAt(x,y).o&&!unitAt(x,y)&&isFinite(S_.flow[idx(x,y)]));
    if(spots.length){ const [x,y]=spots[0]; const z=mkZombie(S_.queue.shift(),x,y,S_.diff,true,-1); z.prog=0; z.atk=0; z.face=Math.PI; T.units.push(z); }
    S_.spawnT=Math.max(0.4,1.15-S_.wave*0.13);
  }
  // the dead advance along the flow field, attacking whatever stands next to them
  const occ=new Set(); for(const z of T.units) if(z.side==='z'&&!z.dead) occ.add(idx(z.x,z.y));
  for(const z of T.units){
    if(z.side!=='z'||z.dead) continue; z.atk=(z.atk||0)-dt;
    const cur=S_.flow[idx(z.x,z.y)];
    let best=null, bd=cur;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=z.x+dx, ny=z.y+dy; if(!inB(nx,ny)) continue; const j=idx(nx,ny), d=S_.flow[j]; if(d<bd&&!occ.has(j)){ bd=d; best=[nx,ny]; } }
    const adj=T.units.find(u=>u.side==='p'&&!u.dead&&!u.trap&&cheb(u.x,u.y,z.x,z.y)<=1);
    const brutal=['brute','hunter','juggernaut','patientzero','matriarch'].includes(z.type);
    if(adj&&z.atk<=0&&(!best||brutal||R()<0.45)){
      z.atk=1.25; z.face=Math.atan2(adj.y-z.y,adj.x-z.x); setPose(z,[['attack',380]]);
      const Z=ZOMBIES[z.type]; if(R()*100<Z.hit) siegeHurt(adj,rnd(Z.dmg[0],Z.dmg[1])); else floater(adj.x,adj.y,'MISS','#c8c4dc');
      continue;
    }
    if(adj&&!best) continue;
    if(!best) continue;
    const wr=T.units.find(u=>u.struct==='wire'&&!u.dead&&u.x===z.x&&u.y===z.y); if(wr){ z.wireT=(z.wireT||0)+dt; if(z.wireT>=1){ z.wireT=0; damage(z,1,null,{explosive:true}); siegeHurt(wr,1); if(z.dead) continue; } }
    z.prog=(z.prog||0)+dt*(ZSPEED[z.type]||0.7)*(wr?0.35:1);
    if(z.prog>=1){ z.prog-=1; occ.delete(idx(z.x,z.y)); z.face=Math.atan2(best[1]-z.y,best[0]-z.x); z.x=best[0]; z.y=best[1]; occ.add(idx(z.x,z.y));
      const mn=T.units.find(u=>u.struct==='mine'&&!u.dead&&u.x===z.x&&u.y===z.y); if(mn) siegeMine(mn);
      if(!z.dead&&S_.goal.has(idx(z.x,z.y))){ siegeLeak(z); if(T.over) return; } }
  }
  // soldiers and turrets open fire on whoever is closest to the outpost
  for(const u of T.units){
    if(u.side!=='p'||u.dead||u.trap) continue; const tw=towerOf(u); if(!tw) continue;
    u.cdT=(u.cdT||0)-dt; if(u.cdT>0) continue;
    let tgt=null, tb=Infinity;
    for(const z of T.units){ if(z.side!=='z'||z.dead) continue; const dd=dist(u.x,u.y,z.x,z.y); if(dd>tw.range+0.3) continue; if(dd>1.5&&!hasLOS(u.x,u.y,z.x,z.y)) continue; const fd=S_.flow[idx(z.x,z.y)]; if(fd<tb){ tb=fd; tgt=z; } }
    if(!tgt) continue; u.cdT=tw.cd*(0.9+R()*0.2); siegeFire(u,tgt,tw);
  }
  // burning ground hurts, then dies down
  S_.burnT+=dt; if(S_.burnT>=1){ S_.burnT=0; for(const z of T.units) if(z.side==='z'&&!z.dead&&T.fire.has(idx(z.x,z.y))) damage(z,1,null,{fire:true}); }
  S_.fireT+=dt; if(S_.fireT>=2){ S_.fireT=0; for(const [k,v] of [...T.fire]){ if(v<=1) T.fire.delete(k); else T.fire.set(k,v-1); } }
  // salvage from kills
  for(const z of T.units) if(z.side==='z'&&z.dead&&!z.counted){ z.counted=true; S_.kills++; S_.salvage+=2; if(!T.attract) G.supplies+=2; T.hudT=0; }
  // wave over?
  if(!S_.queue.length&&!T.units.some(z=>z.side==='z'&&!z.dead)){
    if(S_.wave>=S_.waves) endSiege(true);
    else { S_.phase='build'; musicMode('player'); T.hudT=0; showBanner(`Wave ${S_.wave} held`,'go','Repair and reinforce'); addLog(`Wave ${S_.wave} repelled. Reinforce the line, then send in the next wave.`); }
  }
}
function drawSiegeOverlay(g,t){
  const S_=T.siege;
  // entries
  for(const [ex,ey] of S_.entries){ tintTile(g,`rgba(255,60,40,${0.25+0.12*Math.sin(t*5)})`,ex,ey); const bx=ex*AT, by=ey*AT; g.fillStyle='#ff3a2a'; g.fillRect(bx+3,by+7,8,2); g.fillRect(bx+3,by+5,2,6); g.fillRect(bx+1,by+6,2,4); }
  // predicted routes: dotted line from each entry along the flow field
  for(const [ex,ey] of S_.entries){ let x=ex, y=ey; for(let s=0;s<120;s++){ const d=S_.flow[idx(x,y)]; if(!isFinite(d)||d===0) break;
      let nx=x, ny=y, bd=d; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const ax=x+dx, ay=y+dy; if(!inB(ax,ay)) continue; const dd=S_.flow[idx(ax,ay)]; if(dd<bd){ bd=dd; nx=ax; ny=ay; } }
      if(nx===x&&ny===y) break;
      if((s+Math.floor(t*6))%2===0){ g.fillStyle='#0a0814'; g.fillRect(x*AT+7,y*AT+7,3,3); g.fillStyle='#ff9a4a'; g.fillRect(x*AT+7,y*AT+7,2,2); }
      x=nx; y=ny; } }
  const ring=(R_,cx,cy,col)=>{ for(let a=0;a<96;a++){ if((a+Math.floor(t*8))%3===0) continue; const an=a/96*Math.PI*2; g.fillStyle=col; g.fillRect(R0(cx+Math.cos(an)*R_),R0(cy+Math.sin(an)*R_),1,1); } };
  if(S_.pick&&!S_.pick.dead){ const u=S_.pick, tw=towerOf(u); brackets(g,u.x*AT,u.y*AT,AT,AT,'#ffd040',1+Math.floor(t*4)%2); if(tw) ring((tw.range+.3)*AT,u.x*AT+8,u.y*AT+8,'#ffd040'); }
  if(T.hover&&!T.over&&S_.sel&&!S_.pick&&!T.units.some(u=>u.side==='p'&&!u.dead&&u.x===T.hover[0]&&u.y===T.hover[1])){ const [hx,hy]=T.hover; const sel=S_.sel; const kind=sel.startsWith('sol:')?null:sel;
    const why=siegeCanPlace(hx,hy,kind); tintTile(g,why?'rgba(255,60,40,.35)':'rgba(80,220,120,.35)',hx,hy);
    let range=0; if(kind&&BUILD[kind].range) range=BUILD[kind].range; else if(!kind){ const s=S_.toPlace.find(q=>'sol:'+q.id===sel); if(s) range=solTower(s).range; }
    if(range&&!why)ring((range+0.3)*AT,hx*AT+8,hy*AT+8,'#ffd040'); }
}
/* fort points come with the district and are spent before supplies */
const canPay=c=>G.supplies+T.siege.free>=c; function sPay(c){ const S_=T.siege, f=Math.min(S_.free,c); S_.free-=f; G.supplies-=c-f; S_.spent+=c; T.hudT=0; }
function siegeHUD(){
  const S_=T.siege, act=!T.over, build=S_.phase==='build'; el('hSquad').hidden=true; el('hUnit').hidden=true; el('hOrd').hidden=true; el('hBoss').hidden=true; el('hBot').className='';
  const left=S_.queue.length+T.units.filter(z=>z.side==='z'&&!z.dead).length;
  setH(el('hTurn'),`<div><b>${S_.wave}/${S_.waves}</b>wave</div><div><b class="${S_.leaks>=S_.maxLeaks-2?'bad':''}">${S_.maxLeaks-S_.leaks}</b>breaches left</div>${S_.free?`<div><b class="good">${S_.free}</b>fort points</div>`:""}<div><b class="gold">${G.supplies}</b>supplies</div>`);
  const p=S_.pick&&!S_.pick.dead?S_.pick:null; let h='';
  if(p){ const tw=towerOf(p); const nm=p.struct?BUILD[p.struct].name+(p.lvl>1?' Mk II':''):p.sol.nick||p.sol.last;
    h=`<div class="sg" style="align-items:center;gap:12px;padding:10px 14px"><div>${p.struct?ico(structSprite(p),2):face(p.sol)}</div><div style="white-space:nowrap"><b style="font:400 22px/1 var(--display)">${esc(nm)}</b><div class="muted">${p.hp}/${p.maxHp} HP${tw?` · range ${Math.floor(tw.range)} · ${tw.dmg.join('–')} dmg`:''}</div></div>
      ${p.struct&&tw&&p.lvl<2?`<button class="primary" data-sg="up" ${!canPay(upCost(p))?'disabled':''}>Upgrade ${upCost(p)}</button>`:''}${p.struct&&p.hp<p.maxHp?`<button data-sg="fix" ${!canPay(fixCost(p))?'disabled':''}>Repair ${fixCost(p)}</button>`:''}${p.struct?`<button data-sg="sell">Sell +${sellVal(p)}</button>`:build?'<button data-sg="move">Move</button>':''}<button data-sg="close">Close</button></div>`; }
  else { h=`<div class="sg">${S_.toPlace.map(s=>`<button class="ab ${S_.sel==='sol:'+s.id?'on':''}" data-bs="sol:${s.id}"><span class="ic">${face(s)}</span><span class="s" style="color:${CLASSES[s.cls].color}">${esc(s.nick||s.last).slice(0,10)}</span></button>`).join('')}${Object.keys(BUILD).map(k=>`<button class="ab ${S_.sel===k?'on':''} ${!canPay(BUILD[k].cost)?'no':''}" data-bs="${k}" title="${esc(BUILD[k].desc)}"><span class="ic">${ico({barricade:'sandbags',turret:'turret_4',flamer:'flameturret_4',mine:'mine',wire:'p_wire'}[k],2)}</span><span>${BUILD[k].name.replace(' Turret','')}</span><span class="s gold">${BUILD[k].cost}</span></button>`).join('')}</div>`; }
  if(build&&S_.next&&!p){ const c={}; S_.next.forEach(k=>c[k]=(c[k]||0)+1); h=`<div class="sg" style="align-self:center;padding:4px 14px;align-items:center;gap:12px"><span class="muted">Next wave</span>${Object.keys(c).map(k=>`<span class="wv" title="${ZOMBIES[k].name}">${zface(k,1)}<b>×${c[k]}</b></span>`).join('')}</div>`+h; }
  setH(el('hActs'),`<div style="display:flex;flex-direction:column;gap:5px;align-items:center;max-width:100%;min-width:0">${h}</div>`);
  const E=el('hEnd'); E.hidden=!act; E.className=build?'':'wait'; setH(E,build?(S_.wave?'Next wave':'Start')+`<small>wave ${S_.wave+1}</small>`:`Speed ${S_.speed}×<small>${left} left</small>`);
}
function siegeClick(d){ const S_=T.siege, p=S_.pick; if(T.over) return;
  if(d.h==='end'){ if(S_.phase==='build') siegeStartWave(); else S_.speed=S_.speed%3+1; SFX.click(); return; }
  if(d.bs){ S_.sel=S_.sel===d.bs?null:d.bs; SFX.click(); return; }
  if(!d.sg||!p) return; SFX.click();
  if(d.sg==='up'&&canPay(upCost(p))){ const c=upCost(p); sPay(c); p.lvl=2; const g=Math.round(p.maxHp*.5); p.maxHp+=g; p.hp+=g; floater(p.x,p.y,'MK II','#ffd040',true); }
  if(d.sg==='fix'&&canPay(fixCost(p))){ const c=fixCost(p); sPay(c); p.hp=p.maxHp; floater(p.x,p.y,'REPAIRED','#86b86a'); }
  if(d.sg==='sell'){ S_.free+=sellVal(p); p.dead=true; T.units=T.units.filter(u=>u!==p); S_.pick=null; S_.flow=siegeFlow(); }
  if(d.sg==='move'){ p.dead=true; T.units=T.units.filter(u=>u!==p); S_.placed=S_.placed.filter(u=>u!==p); S_.toPlace.unshift(p.sol); S_.sel='sol:'+p.sol.id; S_.pick=null; S_.flow=siegeFlow(); }
  if(d.sg==='close') S_.pick=null; }
function endSiege(win){
  if(T.over) return; T.over=true; T.busy=true;
  const S_=T.siege, m=T.m, Sx=sec(m.defense); const report=[];
  for(const u of S_.placed){ const s=u.sol; if(!G.roster.includes(s)) continue;
    s.missions++; s.kills+=u.kills||0; const gain=Math.min(5,1+(win?1:0)+Math.floor((u.kills||0)/5)); s.xp+=gain;
    const oldRank=s.rank; while(s.rank<6&&s.xp>=RANK_XP[s.rank+1]){ s.rank++; if(s.cls==='rookie'&&s.rank>=1) s.pendingClass=true; s.perkPts=(s.perkPts||0)+1; }
    if(u.dead){ if(R()<0.25){ lostSoldier(s,m.loc); report.push([s,'Killed holding the line','bad']); continue; }
      s.wounded=Math.max(s.wounded,rnd(3,5)); report.push([s,`Went down · wounded ${s.wounded} days`,'gold']); }
    else { const miss=u.maxHp-u.hp; if(miss>0) s.wounded=Math.max(s.wounded,Math.ceil(miss*0.6));
      report.push([s,`${u.kills||0} kills · +${gain} XP${s.rank>oldRank?` · <b class="gold">promoted to ${RANKS[s.rank]}</b>`:''}${s.wounded?` · wounded ${s.wounded}d`:''}`,'']); }
  }
  if(win){ Sx.warn=null; Sx.calm=2; G.supplies+=m.reward||20; garrisonOf(Sx.id).forEach(x=>x.xp+=1); }
  else { Sx.owner='z'; Sx.inf=3; Sx.warn=null; garrisonOf(Sx.id).forEach(x=>{ x.post=null; }); }
  G.missionsDone++; if(win) G.missionsWon++;
  const notes=advanceDay(1); G.ui.selMission=null; G.ui.squad=[]; save();
  showBanner(win?'District held':'District lost',win?'go':'bad'); jingle(win); musicMode('player');
  let h=`<h2 style="color:${win?'var(--good)':'var(--bad)'}">${win?`${esc(m.loc)} holds`:`${esc(m.loc)} has fallen`}</h2>
    <p class="muted">${S_.wave} of ${S_.waves} waves · ${S_.kills} infected killed · ${S_.leaks} broke through · ${S_.spent} spent on defenses · +${S_.salvage} salvage${win?` · +${m.reward||20} reward`:''}</p>
    <div style="margin:8px 0">${report.map(([s,x,c])=>`<div class="fate">${face(s)}<b>${esc(sName(s))}</b><span class="${c}">${x}</span></div>`).join('')}</div>
    ${win?'<p>The line held. The district is safe for now.</p>':'<p style="color:var(--bad)">The dead overran the outpost line. Liberate the district again to win it back.</p>'}
    ${notes.length?`<p class="muted" style="font-size:14px">${notes.map(esc).join('<br>')}</p>`:''}`;
  later(()=>showModal(h,[{label:'Return to outpost',primary:true,fn:()=>{ hideModal(); T=null; renderBase(); }}]),1400);
}

