/* ================= BASE SCREENS ================= */
const TABS=[['outpost','Outpost','a_repair'],['ops','City map','a_decoy'],['barracks','Squad','g_vest'],['armory','Armory','g_rifle'],['guide','Manual','a_mark']];
function threatBars(n){ let h='<span class="threat" aria-label="threat '+n+' of 8">'; for(let i=1;i<=8;i++) h+=`<i class="${i<=n?'f':''}"></i>`; return h+'</span>'; }
function renderStats(){ setH(el('topbar'),`<div class="chip"><span>Day</span><b>${G.day}</b></div><div class="chip">${ico('a_supply',1)}<b class="gold">${G.supplies}</b><span class="l">+${dayIncome()} a day</span></div><div class="chip"><span>Districts</span><b class="blue">${sectorsHeld()}/${WIN_REQ}</b></div><div class="chip"><span class="l">Threat</span>${threatBars(threat())}</div><div class="chip"><span class="l">Roster</span><b>${G.roster.length}/${rosterMax()}</b></div>`); }
function dayIncome(){ return DAILY+heldSectors().reduce((a,S)=>a+2+((SBONUS[S.kind]||{}).sup||0),0); }
let lastTab=null;
function renderBase(){
  el('base').hidden=false; el('tac').hidden=true; el('title').hidden=true; musicPlay('base'); renderStats();
  const promo=G.roster.filter(s=>s.pendingClass||s.perkPts>0).length, warn=G.missions.filter(m=>m.defense!=null).length;
  setH(el('tabs'),`<div class="logo">Deadzone<span>Command</span></div>`+TABS.map(([id,n,ic])=>{ const b=id==='barracks'?promo:id==='ops'?warn:0; return `<button data-tab="${id}" class="${G.ui.tab===id?'on':''}"><span class="ic">${ico(ic,2)}</span>${n}${b?`<span class="badge">${b}</span>`:''}</button>`; }).join('')+`<div class="sp"></div><button data-tab="sys"><span class="ic">${ico('g_scope',2)}</span>System</button>`);
  const b=el('tabBody'), keep=lastTab===G.ui.tab, pos=keep?[b.scrollTop,...[...b.querySelectorAll('.scr,.view')].map(e=>[e.scrollTop,e.scrollLeft])]:null; lastTab=G.ui.tab;
  b.innerHTML=({ops:htmlOps,barracks:htmlBarracks,armory:htmlArmory,guide:htmlGuide}[G.ui.tab]||htmlOutpost)(); paintSprs(b); fitViews();
  if(pos){ b.scrollTop=pos[0]; [...b.querySelectorAll('.scr,.view')].forEach((e,i)=>{ if(pos[i+1]){ e.scrollTop=pos[i+1][0]; e.scrollLeft=pos[i+1][1]; } }); } else b.scrollTop=0;
  if(G.missions.some(m=>m.type==='final')&&!G.story.seen.final&&!G.story.pending.includes('final')) G.story.pending.push('final');
  if(G.missionsDone>=4&&!G.story.seen.news_spread&&!G.story.pending.includes('news_spread')) G.story.pending.push('news_spread');
  startSceneAnim();
  if($('#modal').hidden) setTimeout(runPendingScenes,50);
  if($('#modal').hidden) setTimeout(()=>{ if(G&&!G.story.pending.length&&!T) runPendingCampaign(); },90);
  checkGameOver();
}
function checkGameOver(){
  if(G.won||G.roster.length||G.radioPending||G.supplies>=50) return;
  showModal(`<h2 class="bad">The outpost has fallen</h2><p class="muted" style="margin-top:8px">No one is left to hold the line, and there aren't enough supplies to call for more survivors.</p><p>Day ${G.day} · ${sectorsHeld()} districts held · ${G.fallen.length} fallen</p>`,[{label:'Start a new campaign',primary:true,fn:()=>{newCampaign();hideModal();renderBase();}}]);
}
/* views scale to the largest size that fits their column; phones scroll sideways instead of shrinking */
function fitViews(){ document.querySelectorAll('.view').forEach(v=>{ const n=v.querySelector('.in'); if(!n) return; const ar=+n.dataset.ar, W=v.clientWidth, two=innerWidth>900; v.style.height=''; const H=two?v.clientHeight:1e9; let w=Math.min(W,H*ar); if(!two) w=Math.max(W,Math.min(640,innerHeight*.5*ar)); w=Math.floor(w); n.style.width=w+'px'; n.style.height=Math.floor(w/ar)+'px'; const c=n.querySelector('canvas'); v.style.height=Math.floor(w/ar)+'px'; const k=clamp(Math.ceil(w*(window.devicePixelRatio||1)/(+n.dataset.w)),1,5); const cw=+n.dataset.w*k, ch=Math.round(+n.dataset.w/ar)*k; if(c.width!==cw){ c.width=cw; c.height=ch; } c._k=k; if(!two&&!v._c&&w>W){ v._c=true; const f=n.querySelector('.on'); v.scrollLeft=f?f.offsetLeft-W/2:(w-W)/2; } }); }
window.addEventListener('resize',()=>{ if(!el('base').hidden) fitViews(); });

/* ---------- the outpost as a living scene ---------- */
const LOTS=[{x:1,y:2,w:8,h:7},{x:23,y:2,w:8,h:7},{x:1,y:11,w:7,h:7,up:1},{x:9,y:11,w:7,h:7,up:1},{x:17,y:11,w:7,h:7,up:1},{x:25,y:11,w:6,h:7,up:1}], HQR={x:10,y:1,w:12,h:8};
OBJ._={cover:0,los:false,name:''};
let OPS_=null;
const withScene=(st,fn)=>{ const o=T; T=st; try{ return fn(); }finally{ T=o; } };
function outpostKey(){ return G.seed+'|'+JSON.stringify(G.base.lots)+'|'+G.roster.map(s=>[s.id,s.wounded?1:0,s.training?1:0,s.post==null?'':s.post,s.weapon,s.cls].join()).join(';')+JSON.stringify(G.story.flags)+(G.rig&&G.rig.repair||0); }
function outpostScene(){
  const key=outpostKey(); if(OPS_&&OPS_.key===key) return OPS_;
  const rr=mulberry(G.seed^77), tiles=[]; for(let i=0;i<MW*MH;i++) tiles.push({g:'conc',o:null,v:rr(),dec:null,fs:0,seen:true,car:null});
  const S_=sceneState({tiles,key,tod:'camp',spots:{},spawn:{x:0,y:0,w:1,h:1}}); const at=(x,y)=>tiles[y*MW+x];
  const put=(n,x,y,o)=>{ o=o||{}; S_.extra.push({n,ax:Math.round(x*16+8),ay:Math.round(y*16+8+(o.dy||0)),key:(Math.floor(y)+1)*16-3,x:clamp(Math.floor(x),0,MW-1),y:clamp(Math.floor(y),0,MH-1),light:o.light,lx:o.lx,ly:o.ly,fire:o.fire}); if(!o.free&&inB(Math.floor(x),Math.floor(y))) at(Math.floor(x),Math.floor(y)).o='_'; };
  const room=(r,fs,win)=>{ for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){ const e=x===r.x||y===r.y||x===r.x+r.w-1||y===r.y+r.h-1; const c=at(x,y); c.g='floor'; c.fs=fs; c.dec=null; c.o=e?'wall':null; } const dx=r.x+Math.floor(r.w/2), dy=r.up?r.y:r.y+r.h-1; at(dx,dy).o=null; at(dx-1,dy).o=null; for(const x of [r.x+2,r.x+r.w-3]) if(r.y>0&&!r.up) at(x,r.y).o='window'; };
  for(let x=0;x<MW;x++) for(const y of [9,10]) at(x,y).g='walk';
  for(let x=0;x<MW;x++){ at(x,20).g='road'; at(x,21).g='road'; at(x,0).g='grass'; at(x,19).g='conc'; }
  for(let k=0;k<26;k++){ const c=at(Math.floor(rr()*MW),Math.floor(rr()*MH)); c.dec=rr()<.7?'trash':null; }
  room(HQR,0); put('p_map',15.5,4); at(16,4).o='_'; put('p_radio',11.5,2.6); at(12,2).o='_'; put('p_rack',18.5,2.6); at(19,2).o='_'; put('p_rack',20,2.6); put('p_light',11,6,{light:62,ly:-16}); put('p_light',20,6,{light:62,ly:-16}); put('p_couch',18.4,6); put('p_stove',11,4.4,{light:26}); put('p_crates',20,4.5); if(facLot('med')<0){ put('p_cot',12.6,6.3); S_.spots.bed=[[12.6,6.3]]; }
  S_.spots.hq=[[14,6],[17,6],[14,3],[17,3]];
  const F={
    training(r){ put('p_bagp',r.x+1.2,r.y+2.4); put('p_bagp',r.x+2.8,r.y+2.4); put('p_weights',r.x+1.6,r.y+r.h-2.6); put('p_target',r.x+r.w-2,r.y+2); put('p_target',r.x+r.w-3.2,r.y+2); put('p_light',r.x+r.w-2,r.y+r.h-2.4,{light:54,ly:-16}); S_.spots.train=[[r.x+2,r.y+3.4],[r.x+3.6,r.y+3.4],[r.x+r.w-2.4,r.y+4]]; return 1; },
    med(r){ const b=[]; for(let i=0;i<Math.min(4,r.w-3);i++){ put('p_cot',r.x+1.2+i*1.5,r.y+(r.up?4.4:2.8)); b.push([r.x+1.2+i*1.5,r.y+(r.up?4.4:2.8)]); } put('p_iv',r.x+1.9,r.y+(r.up?3.8:2.2),{free:1}); put('p_medcab',r.x+r.w-2,r.y+(r.up?3:4.6)); put('p_light',r.x+1,r.y+r.h-2.2,{light:56,ly:-16}); S_.spots.bed=b; return 3; },
    eng(r){ put('p_bench',r.x+2,r.y+2.4); at(r.x+3,r.y+2).o='_'; put('p_tools',r.x+4.6,r.y+1.9); put('p_gen',r.x+r.w-2,r.y+r.h-2.6); put('p_crates',r.x+1.1,r.y+r.h-2.6); put('p_light',r.x+r.w-2,r.y+2.6,{light:54,ly:-16}); S_.spots.eng=[[r.x+2.6,r.y+3.6]]; return 5; },
    sci(r){ put('p_tank',r.x+1.1,r.y+2.6,{light:34,ly:-8}); put('p_tank',r.x+2.3,r.y+2.6,{light:34,ly:-8}); put('p_lab',r.x+4.2,r.y+2.6); at(r.x+5,r.y+2).o='_'; put('p_medcab',r.x+r.w-2,r.y+r.h-2.6); put('p_light',r.x+1,r.y+r.h-2.4,{light:50,ly:-16}); S_.spots.sci=[[r.x+4.2,r.y+3.8]]; return 3; },
    bunks(r){ for(let i=0;i<Math.min(3,Math.floor((r.w-2)/2));i++) put('p_bunk',r.x+1.4+i*1.9,r.y+2.8); put('p_couch',r.x+2,r.y+r.h-2.5); put('p_light',r.x+r.w-2,r.y+r.h-2.4,{light:54,ly:-16}); return 4; },
    motor(r){ put('p_tools',r.x+1.6,r.y+2); put('p_crates',r.x+r.w-2,r.y+2.4); put(G.rig&&G.rig.repair?'wreck_h':'rig_0',r.x+r.w/2-.5,r.y+r.h-2.8); for(let i=0;i<3;i++) at(r.x+2+i,r.y+r.h-3).o='_'; put('p_light',r.x+1,r.y+r.h-2.2,{light:54,ly:-16}); return 5; },
    radio(r){ put('p_radio',r.x+2,r.y+2.8); at(r.x+3,r.y+2).o='_'; put('p_gen',r.x+r.w-2,r.y+2.6); put('p_couch',r.x+2,r.y+r.h-2.5); put('p_light',r.x+r.w-2,r.y+r.h-2.4,{light:54,ly:-16}); return 0; } };
  G.base.lots.forEach((lot,i)=>{ const r=LOTS[i];
    if(!lot||(lot.days>0&&lot.lvl<2)){ for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){ const c=at(x,y); c.g=lot?'floor':'grass'; c.fs=5; if(!lot&&rr()<.05) c.dec='rubble'; }
      if(lot){ for(let x=r.x;x<r.x+r.w;x++) if(x%3) at(x,r.up?r.y+r.h-1:r.y).o='wall'; put('p_crates',r.x+1.4,r.y+r.h-2.4); put('p_tools',r.x+r.w-2.4,r.y+2.4); put('p_light',r.x+r.w-2,r.y+r.h-2.4,{light:60,ly:-16}); put('p_gen',r.x+2.4,r.y+2.8); } else { const n=[['crate_s','tires','bush_dead'],['wreck_h','bush','crate'],['bush_dead','barrel_rust','bush']][i%3]; put(n[0],r.x+1.5,r.y+2.4); put(n[1],r.x+r.w-2.6,r.y+r.h-2.4); put(n[2],r.x+r.w-1.8,r.y+1.6); }
    } else { room(r,0); const fs=F[lot.fac](r); for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++) at(x,y).fs=fs; } });
  for(let x=0;x<MW;x+=1.15) if(x<13.5||x>17.5) put('sandbags',x,19.2);
  put('p_tower',3,18.5); put('p_tower',28,18.5); put('p_wire',13.6,20.6,{free:1}); put('p_wire',18,20.6,{free:1}); put('p_fire',16.5,9.9,{light:58,ly:-4,fire:1}); put('p_tent',9.3,18.4); put('p_light',8.3,9.4,{light:60,ly:-16}); put('p_light',23,9.4,{light:60,ly:-16}); put('car_green_h',24,20.5); put('p_crates',21.6,18.4);
  withScene(S_,()=>{
    const free=(x,y)=>[clamp(Math.round(x),0,MW-1),clamp(Math.round(y),0,MH-1)], beds=(S_.spots.bed||[]).slice(), tr=(S_.spots.train||[]).slice(), hq=S_.spots.hq.slice();
    const add=(s,x,y,o)=>S_.units.push(Object.assign({uid:S_.uid++,side:'p',sol:s,x,y,rx:x,ry:y,hp:5,maxHp:5,ap:0,cd:{},face:rr()*6,wait:rr()*3},o||{}));
    const open=[]; for(let y=1;y<19;y++)for(let x=1;x<MW-1;x++) if(isPass(x,y)&&(at(x,y).g==='walk'||at(x,y).g==='conc'||(x>10&&x<21&&y>1&&y<8))) open.push([x,y]);
    for(const s of G.roster){ if(s.post!=null) continue; if(s.wounded&&beds.length){ const b=beds.shift(); add(s,b[0],b[1],{downed:1,stable:true,still:1,quietBed:1}); continue; }
      if(s.training&&tr.length){ const b=tr.shift(); add(s,b[0],b[1],{still:1,drill:1,face:-1.57}); continue; } const p=open[Math.floor(rr()*open.length)]; add(s,p[0],p[1],{roam:open}); }
    if(G.story.flags.okonkwo){ const p=(S_.spots.sci||hq)[0]; add({look:6,civ:1,cls:'medic',weapon:'pistol'},p[0],p[1],{civ:true,still:1,face:-1.57}); }
    if(G.story.flags.sparks){ const p=(S_.spots.eng||hq.slice(1))[0]; add({look:5,civ:1,cls:'heavy',weapon:'pistol'},p[0],p[1],{civ:true,still:1,face:-1.57}); }
    G.base.lots.forEach((lot,i)=>{ if(lot&&lot.days>0){ const r=LOTS[i]; add({look:5,civ:1,cls:'rookie',weapon:'pistol'},r.x+3,r.y+3.2,{civ:true,still:1,drill:1}); } });
  });
  return OPS_=S_;
}
function outpostTick(S_,now){ const dt=Math.min(.1,(now-(S_.lastT||now))/1000); S_.lastT=now; for(const u of S_.units){ if(u.drill){ if(!u.pose&&R()<.02) setPose(u,[['melee',330],['aim',200]]); continue; } if(u.still||u.downed) continue;
    if(u.path&&u.path.length){ const [x,y]=u.path[0], d=Math.hypot(x-u.rx,y-u.ry), v=1.7*dt; u.walk=true; u.face=Math.atan2(y-u.ry,x-u.rx); if(d<=v){ u.rx=x; u.ry=y; u.x=x; u.y=y; u.path.shift(); if(!u.path.length){ u.walk=false; u.wait=2+R()*6; } } else { u.rx+=(x-u.rx)/d*v; u.ry+=(y-u.ry)/d*v; } }
    else { u.wait-=dt; if(u.wait<=0){ const to=pick(u.roam); const pf=pathfind(u.x,u.y,'c',40); if(isFinite(pf.dist[idx(to[0],to[1])])) u.path=buildPath(pf.prev,u.x,u.y,to[0],to[1]); else u.wait=1; } } } }
const obuf=document.createElement('canvas'); obuf.width=MW*16; obuf.height=MH*16;
function drawOutpost(){ const c=el('baseMap'); if(!c||!ATL.ok) return; const S_=outpostScene(), now=performance.now(), g=obuf.getContext('2d'); g.imageSmoothingEnabled=false;
  withScene(S_,()=>{ outpostTick(S_,now); g.fillStyle='#0b1112'; g.fillRect(0,0,512,352); drawWorld(g,512,352,0,0,now,true); });
  const L=G.ui.lot, r=L==='hq'?HQR:LOTS[L], t=now/1000; if(r) brackets(g,r.x*16-2,r.y*16-8,r.w*16+4,r.h*16+10,'#ffb14a',Math.floor(t*3)%2);
  const q=c.getContext('2d'); q.imageSmoothingEnabled=false; q.drawImage(obuf,0,0,c.width,c.height); }

/* ---------- city map ---------- */
const MK=3, CW=OW*MK, CH=OH*MK; let CITY=null, cityOv=null;
const SITE_SPR={library:'b_library',school:'b_school',elementary:'b_school',church:'b_church',precinct:'b_police',mall:'b_mall',supermarket:'b_mall',pharmacy:'b_shop0',hardware:'b_shop1',motel:'b_motel',apartments:'b_apt0',projects:'b_apt1',station:'b_station',railyard:'b_ware0',cannery:'b_factory',waterworks:'b_plant'};
const KIND_SPR={downtown:['b_tower0','b_tower1','b_tower2','b_apt0','b_apt1','b_apt2','b_shop0','b_shop1','b_shop2','b_shop0'],suburb:['b_house0','b_house1','b_house2','b_house3','b_house0','b_house1','b_shop2','b_tree0','b_tree1'],hospital:['b_apt0','b_apt1','b_shop0','b_shop1','b_house2','b_tree0'],industrial:['b_ware0','b_ware1','b_factory','b_water','b_ware1','b_gas'],park:['b_tree0','b_tree1','b_tree2','b_tree0','b_tree0','b_house2'],cemetery:['b_graves','b_graves','b_crypt','b_tree2','b_tree1','b_house3'],highway:['b_gas','b_motel','b_ware1','b_shop2','b_tree2'],stadium:['b_tree0','b_shop1','b_house0','b_tree1']};
function cityBase(){
  const key=G.seed+G.map.sectors.map(S=>S.owner+(S.owner==='z'?S.inf>3?1:0:'')).join(''); if(CITY&&CITY.key===key) return CITY;
  const c=document.createElement('canvas'); c.width=CW; c.height=CH; const g=c.getContext('2d'); g.imageSmoothingEnabled=false; const rr=mulberry(G.seed^0x5eed), grid=sectGrid(), sAt=(x,y)=>G.map.sectors[grid[clamp(Math.floor(y/MK),0,OH-1)*OW+clamp(Math.floor(x/MK),0,OW-1)]];
  const lit=[], fires=[], spr=[], vx=[], hy=[]; for(let x=22+Math.floor(rr()*14);x<CW-16;x+=46+Math.floor(rr()*18)) vx.push(x); for(let y=30+Math.floor(rr()*10);y<CH-14;y+=40+Math.floor(rr()*12)) hy.push(y);
  const ry0=CH*(0.36+rr()*0.24), rp=rr()*6, ra=12+rr()*16, river=x=>ry0+Math.sin(x/70+rp)*ra+Math.sin(x/27+rp*2)*4;
  const gc={park:['#39502c','#2f4425'],cemetery:['#3a4a30','#324029'],suburb:['#43522f','#3a4829'],stadium:['#43522f','#39472a'],downtown:['#55565a','#4c4d52'],hospital:['#5a5c5e','#515356'],industrial:['#5c564c','#524d44'],highway:['#4f5042','#464739']};
  for(let y=0;y<CH;y+=2)for(let x=0;x<CW;x+=2){ const k=gc[sAt(x,y).kind]||gc.downtown; g.fillStyle=k[rr()<.7?0:1]; g.fillRect(x,y,2,2); }
  for(const x of vx){ g.fillStyle='#2b2d31'; g.fillRect(x-1,0,9,CH); g.fillStyle='#3a3d42'; g.fillRect(x,0,7,CH); g.fillStyle='#8d8250'; for(let y=2;y<CH;y+=8) g.fillRect(x+3,y,1,4); }
  for(const y of hy){ g.fillStyle='#2b2d31'; g.fillRect(0,y-1,CW,9); g.fillStyle='#3a3d42'; g.fillRect(0,y,CW,7); g.fillStyle='#8d8250'; for(let x=2;x<CW;x+=8) g.fillRect(x,y+3,4,1); }
  for(let x=0;x<CW;x++){ const cy=Math.round(river(x)), br=vx.some(v=>x>=v-1&&x<v+8); g.fillStyle='#6a6250'; g.fillRect(x,cy-13,1,27); g.fillStyle='#22404e'; g.fillRect(x,cy-11,1,23); g.fillStyle='#2d5566'; g.fillRect(x,cy-8,1,16); g.fillStyle='#386a7c'; if((x*7)%13<5) g.fillRect(x,cy-4+((x*5)%9),1,1); if(br){ g.fillStyle='#54575c'; g.fillRect(x,cy-15,1,31); } }
  for(const v of vx){ const cy=Math.round(river(v)); g.fillStyle='#8b8f94'; g.fillRect(v-2,cy-15,1,31); g.fillRect(v+8,cy-15,1,31); }
  const occ=[]; const hitR=(x,y,w,h)=>occ.some(o=>x<o[0]+o[2]&&x+w>o[0]&&y<o[1]+o[3]&&y+h>o[1]);
  const place=(n,x,y,force)=>{ const f=ATLAS_MAP[n]; if(!f) return false; const fw=f[2]-4, fh=Math.min(22,Math.round(f[2]*.62)); const bx=x-fw/2, by=y-fh+4; if(!force&&(bx<2||by<8||bx+fw>CW-2||by+fh>CH-2||hitR(bx,by,fw,fh))) return false;
    if(!force){ if(vx.some(v=>bx<v+9&&bx+fw>v-2)||hy.some(h=>by<h+8&&by+fh>h-1)) return false; for(let q=bx;q<bx+fw;q+=4){ const cy=river(q); if(by<cy+14&&by+fh>cy-14) return false; } }
    occ.push([bx-1,by-1,fw+2,fh+2]); spr.push([n,x,y,fw]); return true; };
  for(const S of G.map.sectors){ const x=S.x*MK, y=S.y*MK; occ.push([x-24,y-13,48,20]); spr.push([S.home?'b_hq':S.kind==='hospital'?'b_hospital':S.kind==='stadium'?'b_stadium':SITE_SPR[LOC_SITE[S.name]]||({highway:'b_overpass',cemetery:'b_crypt',park:'b_tree0'})[S.kind]||'b_tower0',x,y+4,40]); }
  for(let k=0;k<2600;k++){ const x=rr()*CW,y=rr()*CH,S=sAt(x,y); let n=KIND_SPR[S.kind]||KIND_SPR.downtown; n=n[Math.floor(rr()*n.length)]; if(S.owner==='z'&&rr()<.06*S.inf) n='b_ruin'+Math.floor(rr()*3); if(place(n,Math.round(x),Math.round(y))){ if(S.owner==='z'&&rr()<.018*S.inf) fires.push([Math.round(x),Math.round(y)]); if(S.owner==='p'&&n.indexOf('tree')<0&&rr()<.6) lit.push([x,y-8]); } }
  for(let k=0;k<700;k++){ const x=Math.round(rr()*CW),y=Math.round(rr()*CH),S=sAt(x,y); if(['suburb','park','cemetery','stadium','highway'].includes(S.kind)||rr()<.3) place('b_tree'+Math.floor(rr()*3),x,y); }
  spr.sort((a,b)=>a[2]-b[2]); for(const [n,x,y,w] of spr){ if(ATLK.img){ const f=ATLAS_MAP[n]; g.save(); g.translate(x,y); g.transform(1,0,-.6,.3,0,0); g.globalAlpha=.36; g.drawImage(ATLK.img,f[0],f[1],f[2],f[3],-f[4],-f[5],f[2],f[3]); g.restore(); } } for(const [n,x,y] of spr) S(g,n,x,y);
  return CITY={key,c,lit,fires,river};
}
function cityOverlay(){ // dark over the infested districts, clean light over the ones you hold, glowing front line
  const key=G.seed+G.map.sectors.map(S=>S.owner+S.inf).join('')+'|'+G.ui.selSector; if(cityOv&&cityOv.key===key) return cityOv.c; const grid=sectGrid(), c=document.createElement('canvas'); c.width=CW; c.height=CH; const g=c.getContext('2d'), im=g.createImageData(CW,CH), d=im.data, SS=G.map.sectors;
  const at=(x,y)=>x<0||y<0||x>=CW||y>=CH?-1:grid[Math.floor(y/MK)*OW+Math.floor(x/MK)];
  for(let y=0;y<CH;y++)for(let x=0;x<CW;x++){ const s=at(x,y), S=SS[s], o=(y*CW+x)*4, sel=G.ui.selSector===s; let e=0,fr=0; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]]){ const t=at(x+dx,y+dy); if(t>=0&&t!==s){ e=Math.max(e,Math.abs(dx+dy)===1?2:1); if(SS[t].owner!==S.owner) fr=1; } }
    if(S.owner==='z'){ d[o]=46; d[o+1]=8; d[o+2]=22; d[o+3]=96+S.inf*13-(sel?54:0); } else { d[o]=255; d[o+1]=226; d[o+2]=160; d[o+3]=sel?34:12; }
    if(e){ if(sel){ d[o]=255; d[o+1]=200; d[o+2]=90; d[o+3]=e===2?255:170; } else if(fr){ if(S.owner==='p'){ d[o]=120; d[o+1]=224; d[o+2]=255; } else { d[o]=255; d[o+1]=86; d[o+2]=64; } d[o+3]=e===2?240:120; } else if(e===2){ d[o]=14; d[o+1]=16; d[o+2]=18; d[o+3]=150; } } }
  g.putImageData(im,0,0); cityOv={key,c}; return c; }
const cbuf=document.createElement('canvas'); cbuf.width=CW; cbuf.height=CH;
function drawCity(){ const c=el('opsMap'); if(!c||!ATL.ok) return; const B=cityBase(), g=cbuf.getContext('2d'), t=performance.now()/1000; g.imageSmoothingEnabled=false; g.drawImage(B.c,0,0);
  for(let k=0;k<44;k++){ const x=Math.floor((k*37+t*9)%CW), y=Math.round(B.river(x))-8+(k*5)%16; g.fillStyle=k%3?'rgba(140,190,205,.35)':'rgba(190,225,235,.5)'; g.fillRect(x,y,3,1); }
  g.drawImage(cityOverlay(),0,0); g.globalCompositeOperation='lighter'; for(const [x,y] of B.lit) glow(g,'rgba(255,196,110,.20)',x,y,15); B.fires.forEach(([x,y],i)=>glow(g,'rgba(255,110,40,.42)',x,y-6,24+3*Math.sin(t*8+i))); g.globalCompositeOperation='source-over';
  B.fires.forEach(([x,y],i)=>{ S(g,'fire'+(Math.floor(t*9+i)%4),x-8,y-17); for(let k=0;k<5;k++){ const p=(t*.18+k/5+i*.37)%1; g.fillStyle=`rgba(34,34,38,${.42*(1-p)})`; g.beginPath(); g.arc(x+Math.sin(p*5+i)*4+p*22,y-14-p*46,2.5+p*8,0,7); g.fill(); } });
  for(const S_ of G.map.sectors){ if(!S_.warn||S_.owner!=='p') continue; const F=sec(S_.warn.from)||S_, x0=F.x*MK,y0=F.y*MK,x1=S_.x*MK,y1=S_.y*MK,L=Math.hypot(x1-x0,y1-y0)||1; for(let q=10;q<L-16;q+=9){ const k=((q+t*22)%(L-20))/L; const zx=x0+(x1-x0)*k, zy=y0+(y1-y0)*k; S(g,`zwalker_${dirIndex(Math.atan2(y1-y0,x1-x0))}_${4+Math.floor(t*8+q)%6}`,zx,zy+6); } }
  for(const [x,y,s] of [[0,0,1],[260,120,1.3],[90,210,1.1]]){ const cx=((x+t*3)%(CW+240))-120; g.globalAlpha=.10; g.fillStyle='#000'; g.beginPath(); g.ellipse(cx,y+40,90*s,34*s,0,0,7); g.fill(); g.globalAlpha=1; }
  const q=c.getContext('2d'); q.imageSmoothingEnabled=false; q.drawImage(cbuf,0,0,c.width,c.height); }
let animT=0; function sceneTick(){ if(el('base').hidden||(!el('opsMap')&&!el('baseMap'))){ animT=0; return; } try{ if(el('opsMap')) drawCity(); else drawOutpost(); }catch(e){ console.error(e); } animT=setTimeout(()=>requestAnimationFrame(sceneTick),el('opsMap')?70:33); }
function startSceneAnim(){ if(animT) clearTimeout(animT); animT=0; sceneTick(); }

/* ---------- outpost screen ---------- */
function htmlOutpost(){
  const L=G.ui.lot, lab=(r,id,n)=>`<button class="sn ${L===id?'on':''}" data-lot="${id}" style="left:${(r.x+r.w/2)/MW*100}%;top:${(r.y+r.h-.3)/MH*100}%">${n}</button>`;
  let h=`<div class="two"><div class="stack" style="grid-template-rows:minmax(0,1fr) auto"><div class="view"><div class="in" data-ar="1.4545" data-w="512"><canvas id="baseMap" class="pix"></canvas>${lab(HQR,'hq','Fire Hall HQ')}${G.base.lots.map((l,i)=>lab(LOTS[i],i,l?(l.days>0?`${FAC[l.fac].name}: ${l.days}d`:FAC[l.fac].name+(l.lvl>1?' II':'')):'+ Build')).join('')}</div></div>
    <div class="row"><button class="primary" id="btnRest">Rest one day</button><span class="muted" style="flex:1;min-width:200px">${G.res.cur?`Research: ${RES[G.res.cur.id].name}, ${G.res.cur.days}d. `:facLvl('sci')?'<span class="gold">Lab idle.</span> ':''}${G.eng.cur?`Engineering: ${ENG[G.eng.cur.id].name}, ${G.eng.cur.days}d.`:facLvl('eng')?'<span class="gold">Engineers idle.</span>':''} Wounds heal and work advances each day. So do the dead.</span></div></div><div class="scr"><div class="panel">`;
  if(L==='hq'||L==null){
    const cost=facLvl('radio')?30:50, n=facLvl('radio')>=2?2:1, full=G.roster.length>=rosterMax();
    h+=`<h2>Fire Hall HQ</h2><h3 class="sec">Call for survivors</h3><p class="muted">${n>1?'Two people arrive':'One person arrives'} tomorrow${facLvl('radio')?', already a Private with a rifle':', a Rookie with a pistol'}.</p><div class="row" style="margin-top:8px"><button class="primary" id="btnBroadcast" ${G.supplies<cost||G.radioPending||full?'disabled':''}>Broadcast for ${cost}</button>${G.radioPending?'<span class="tag gold">On the way</span>':''}${full?'<span class="tag">Barracks full</span>':''}</div>`+storyPanel();
    const need=[]; if(!G.base.lots.some(Boolean)) need.push('Build a Training Room or a Med Center on an empty lot.'); if(G.roster.some(s=>s.pendingClass||s.perkPts>0)) need.push('Someone has a promotion waiting on the Squad screen.'); if(G.missions.some(m=>m.defense!=null)) need.push('A horde attacks one of your districts tomorrow. See the City map.'); if(need.length) h+=`<h3 class="sec">To do</h3>${need.map(x=>`<p class="gold">${x}</p>`).join('')}`;
  } else { const lot=G.base.lots[L];
    if(!lot){ h+=`<h2>Empty lot</h2><p class="muted" style="margin:4px 0 10px">Each facility can be built once.</p><div class="stack">`;
      for(const id in FAC){ const F=FAC[id], built=facLot(id)>=0, locked=F.req&&!G.story.flags[F.req]; if(built) continue; h+=`<div class="pick"><div class="ic">${ico(FAC_IC[id],2)}</div><div class="g"><b>${F.name}</b><br><span class="muted">${locked?(F.req==='okonkwo'?'Rescue Dr. Okonkwo first.':'Find Sparks first.'):esc(F.desc[0])}</span></div><button data-build="${id}" ${locked||G.supplies<F.cost[0]?'disabled':''}>${F.cost[0]}<br><small>${F.days[0]} days</small></button></div>`; }
      h+=`</div>`;
    } else { const F=FAC[lot.fac], lvl=lot.days>0?lot.lvl-1:lot.lvl; h+=`<div class="spread"><h2>${F.name}</h2><span class="tag gold">${lot.days>0?`${lot.days} day${lot.days>1?'s':''} left`:'Level '+lvl}</span></div><p class="muted" style="margin-top:6px">${F.desc.slice(0,Math.max(1,lvl)).map(esc).join('<br>')}</p>`;
      if(lot.days<=0&&lot.lvl<2) h+=`<div class="pick" style="margin-top:10px"><div class="g"><b>Upgrade</b><br><span class="muted">${esc(F.desc[1])}</span></div><button data-upgrade="${L}" ${G.supplies<F.cost[1]?'disabled':''}>${F.cost[1]}<br><small>${F.days[1]} days</small></button></div>`;
      if(lvl>0) h+=facilityBody(lot.fac); } }
  return h+`</div></div></div>`;
}
const FAC_IC={training:'a_knife',med:'g_medkit',eng:'a_repair',sci:'g_stim',bunks:'p_bunk',motor:'a_ram',radio:'a_decoy'};
function facilityBody(fac){
  const proj=(cat,cur,done,mk)=>{ let h=''; if(cur) h+=`<p style="margin-top:8px"><span class="tag gold">In progress</span> ${cat[cur.id].name}, ${cur.days} day${cur.days>1?'s':''} left</p>`; h+='<div class="stack" style="margin-top:8px">'; for(const id in cat){ const E=cat[id]; h+=`<div class="pick"><div class="g"><b>${E.name}</b><br><span class="muted">${esc(E.desc)}</span>${done(id)?'':mk(id).why?`<br><span class="gold">${esc(mk(id).why)}</span>`:''}</div>${done(id)?'<span class="tag good">Done</span>':mk(id).btn}</div>`; } return h+'</div>'; };
  if(fac==='training') return `<div class="stack" style="margin-top:12px">${G.roster.map(trainRow).join('')}</div>`;
  if(fac==='med'){ const w=G.roster.filter(s=>s.wounded), r=1+facLvl('med')+(heldSectors().some(x=>x.kind==='hospital')?1:0); return `<h3 class="sec">Ward</h3>`+(w.length?w.map(s=>`<div class="fate">${face(s)}<b>${esc(sName(s))}</b><span class="muted">${Math.ceil(s.wounded/r)} day${Math.ceil(s.wounded/r)>1?'s':''}</span></div>`).join(''):'<p class="muted">Every bed is empty.</p>'); }
  if(fac==='eng') return proj(ENG,G.eng.cur,hasEng,id=>({btn:`<button data-eng="${id}" ${G.eng.cur||G.supplies<engCost(id)?'disabled':''}>${engCost(id)}<br><small>${engDays(id)} days</small></button>`}));
  if(fac==='sci') return proj(RES,G.res.cur,hasRes,id=>{ const Rr=RES[id], av=resAvailable(id), nf=Rr.flag&&!G.story.flags[Rr.flag]; return {why:!av?`Needs ${Rr.req.filter(x=>!hasRes(x)).map(x=>RES[x].name).join(', ')}`:nf?'Needs the Patient Zero samples':'',btn:`<button data-res="${id}" ${G.res.cur||!av||nf||G.supplies<Rr.cost?'disabled':''}>${Rr.cost}<br><small>${resDays(id)} days</small></button>`}; });
  if(fac==='radio') return `<button class="sec" data-lot="hq">Go to the radio</button>`;
  return '';
}
function trainRow(s){ let b=''; if(!available(s)) b=`<span class="muted">${s.training?`Training, ${s.training.days}d`:s.post!=null?'On garrison':`Wounded, ${s.wounded}d`}</span>`;
  else b=(s.cls==='rookie'?`<button data-spec="${s.id}" ${G.supplies<TRAIN.class.cost?'disabled':''}>Specialty ${TRAIN.class.cost}</button>`:'')+`<button data-train="drill" data-sid="${s.id}" title="+5 aim" ${G.supplies<TRAIN.drill.cost||s.drills>=drillMax()?'disabled':''}>Aim ${s.drills}/${drillMax()}</button><button data-train="fit" data-sid="${s.id}" title="+1 HP" ${G.supplies<TRAIN.fit.cost||s.fit>=2?'disabled':''}>HP ${s.fit}/2</button>`;
  return `<div class="pick" style="flex-wrap:wrap">${face(s)}<div class="g" style="min-width:110px"><b>${esc(sName(s))}</b><br><span class="muted">${CLASSES[s.cls].name} · aim ${aimOf(s)}</span></div><div class="row" style="gap:5px">${b}</div></div>`; }

/* ---------- city map screen ---------- */
const MIC={scavenge:'a_supply',rescue:'a_stabilize',clear:'a_headshot',purge:'g_molotov',defend:'a_hunker',final:'a_evac'};
function missionReward(m){ const S=m.sector!=null?sec(m.sector):null; let r='';
  if(m.type==='scavenge') r=`About ${m.reward} supplies in three caches`; if(m.type==='rescue') r=m.story?`${m.story==='okonkwo'?'Dr. Okonkwo':'Sparks'} joins the outpost`:`${m.civs} survivor${m.civs>1?'s':''} to recruit`; if(m.story==='samples') r='The samples, and supplies'; if(m.type==='clear'||m.type==='purge') r=`${m.reward} supplies`; if(m.type==='final') r='Win the campaign'; if(m.type==='defend') r=m.defense!=null?`${m.reward} supplies plus salvage`:`${m.reward} supplies, up to 3 recruits`; return r; }
function missionCard(m){ const S=m.sector!=null?sec(m.sector):null, boss=m.boss||({samples:1,sparks:1,relay:1})[m.story];
  return `<button class="mc ${G.ui.selMission===m.id?'on':''}" data-mission="${m.id}"><span class="t ${m.story?'s':m.defense!=null?'d':''}"><span>${m.story?'Story: ':''}${m.defense!=null?'Under attack':MTYPES[m.type].name}${boss?' · boss':''} · ${placeName(m.loc,m.kind)}</span>${threatBars(m.diff)}</span><h3>${esc(m.loc)}</h3><p class="gold">${missionReward(m)}</p>${m.mods&&m.mods.length?`<p>${m.mods.map(k=>`<span class="tag">${MODS[k].name}</span>`).join(' ')}</p>`:''}</button>`; }
function htmlOps(){
  const at=[]; const pins=G.missions.map(m=>{ let px=m.mx*100, py=m.my*100-7; while(at.some(([a,b])=>Math.abs(a-px)<5&&Math.abs(b-py)<9)) px+=5.4; at.push([px,py]); return `<button class="mp ${m.defense!=null?'def':m.story||m.type==='final'?'story':''} ${G.ui.selMission===m.id?'on':''}" data-mission="${m.id}" title="${esc(m.loc)}" style="left:${clamp(px,3,97)}%;top:${Math.max(8,py)}%">${ico(m.defense!=null?'a_suppress':MIC[m.type],1.5)}</button>`; }).join('');
  let h=`<div class="two"><div class="stack" style="grid-template-rows:minmax(0,1fr) auto"><div class="view"><div class="in" data-ar="1.4545" data-w="${CW}"><canvas id="opsMap" class="pix"></canvas>${G.map.sectors.map(S=>`<button class="sn ${S.owner} ${G.ui.selSector===S.id?'on':''}" data-sector="${S.id}" style="left:${clamp(S.x/OW*100,8,92)}%;top:${clamp(S.y/OH*100+5,4,97)}%">${esc(S.home?'Pine Street':S.name)}${S.owner==='z'?' '+'<i></i>'.repeat(S.inf):S.home?'':` · ${garrisonOf(S.id).length}`}${S.warn&&S.owner==='p'?` <b class="bad">! ${S.warn.str}</b>`:''}</button>`).join('')}${pins}</div></div>${sectorPanel()}</div><div class="scr"><div class="stack">`;
  const sm=G.missions.find(m=>m.id===G.ui.selMission); h+=sm?briefing(sm):`<div class="spread"><h2>Missions</h2><span class="muted">Day ${G.day}</span></div>`+G.missions.map(missionCard).join('');
  return h+`</div></div></div>`;
}
function briefing(m){
  const S=m.sector!=null?sec(m.sector):null, av=G.roster.filter(s=>canDeploy(s,m));
  if(!G.ui.squad||!G.ui.squad.length||G.ui.squad.some(id=>!av.find(s=>s.id===id))) G.ui.squad=av.slice().sort((a,b)=>(b.post===m.defense)-(a.post===m.defense)||b.rank-a.rank||(a.cls==='rookie')-(b.cls==='rookie')).slice(0,5).map(s=>s.id);
  const st=m.story&&STORY.find(x=>x.id===m.story), rep=G.rig&&G.rig.repair>0;
  return `<div class="panel squadpick"><div class="spread"><span class="${m.story?'gold':'bad'}">${m.defense!=null?'District defense':MTYPES[m.type].name} · ${placeName(m.loc,m.kind)}</span>${threatBars(m.diff)}</div><h2 style="margin:4px 0 6px">${esc(m.loc)}</h2><p>${m.defense!=null?`A horde of ${sec(m.defense).warn?sec(m.defense).warn.str:'?'} attacks. Post soldiers and build turrets, flamethrowers, wire and mines, then hold for five waves. Left alone, the garrison has a ${Math.round(holdChance(sec(m.defense))*100)}% chance.`:st?esc(st.desc):MTYPES[m.type].desc}</p><p class="gold">${missionReward(m)}</p>
   ${S&&m.type!=='final'&&m.type!=='defend'&&S.owner==='z'?`<p class="blue">${S.inf>2?`Kill every infected to push the infestation here down from ${S.inf} to ${S.inf-2}. At 2 or less, a clear liberates the district.`:'Kill every infected on the map to liberate the district.'}</p>`:''}${(m.mods||[]).map(k=>`<p><span class="tag gold">${MODS[k].name}</span> <span class="muted">${esc(MODS[k].desc)}</span></p>`).join('')}
   <div class="spread sec"><h3>Squad <span id="sqCount">${G.ui.squad.length}</span>/5</h3></div><div class="roster">${G.roster.map(s=>{ const ok=canDeploy(s,m), on=G.ui.squad.includes(s.id); return `<button class="rc ${on?'sel on':''} ${ok?'':'off'}" data-pick="${s.id}" ${ok?'':'disabled'}><span class="rk">${RANKS_S[s.rank]}</span>${face(s)}<span class="n">${esc(s.nick||s.last)}</span><span class="c">${ok?CLASSES[s.cls].name:s.wounded?`Wounded ${s.wounded}d`:s.training?`Training ${s.training.days}d`:'Garrison'}</span></button>`; }).join('')}</div>
   ${facLvl('motor')&&m.defense==null?`<button class="pick" style="margin-top:8px" data-rig="1" ${rep?'disabled':''}>${ico('a_ram',2)}<span class="g"><b>The Rig: ${rep?`${G.rig.repair} days of repairs`:G.ui.rig!==false?'coming along':'staying home'}</b></span></button>`:''}
   <div class="row" style="margin-top:14px"><button class="primary" id="btnDeploy" style="flex:1;font:400 26px/1 var(--display)" ${G.ui.squad.length?'':'disabled'}>Deploy</button><button id="btnCancelM">Back</button></div></div>`;
}
function sectorPanel(){
  const S=G.ui.selSector!=null?sec(G.ui.selSector):null; if(!S) return `<p class="muted">Lit districts are yours. Dark ones belong to the dead: kill every infected on a mission there to liberate it. Hold ${WIN_REQ} at once to call the evacuation.</p>`;
  const B=SBONUS[S.kind]||{}, gar=garrisonOf(S.id); let h=`<div class="panel" style="padding:12px 16px"><div class="spread"><h3>${esc(S.name)}</h3><span class="tag ${S.owner==='p'?'blue':'bad'}">${S.home?'Outpost':S.owner==='p'?'Held':`Infestation ${S.inf}/5`}</span></div>`;
  if(B.name&&!S.home) h+=`<p><b class="gold">${B.name}.</b> <span class="muted">${esc(B.desc)}</span></p>`;
  if(S.owner==='z') h+=`<p class="muted">${S.adj.some(a=>sec(a).owner==='p')?'On your border.':'Out of reach until you take a neighbor.'}</p>`;
  else if(!S.home) h+=`<div class="row" style="margin-top:6px"><span>Defense <b class="blue">${secDefense(S)}</b>${S.warn?` vs horde <b class="bad">${S.warn.str}</b>, ${Math.round(holdChance(S)*100)}% to hold`:''}</span>${gar.map(s=>`<span class="tag">${esc(s.nick||s.last)}${s.wounded?' (hurt)':''}</span>`).join('')}<button data-garrison="${S.id}">Garrison</button></div>`;
  return h+`</div>`;
}
function garrisonModal(S,done,fresh){
  const cands=G.roster.filter(s=>!s.training&&(!s.post||s.post===S.id)), sel=new Set(garrisonOf(S.id).map(s=>s.id)), hw=heldSectors().some(x=>x.kind==='highway'), B=SBONUS[S.kind]||{}, exp=S.warn?S.warn.str:expectedAttack();
  const body=()=>{ const d=1+[...sel].reduce((a,id)=>{ const s=G.roster.find(x=>x.id===id); return a+(s?solPower(s)+(hw?1:0):0); },0), ch=Math.round(100*d/(d+exp)); return `Defense <b class="blue">${d}</b> against ${S.warn?'a horde of':'a typical horde of'} <b class="bad">${exp}</b>: <b class="${ch>=60?'good':ch>=40?'gold':'bad'}">${ch}%</b> to hold without you`; };
  showModal(`<h2>${fresh?'Liberated: ':'Garrison: '}${esc(S.name)}</h2><p class="muted" style="margin:6px 0">Soldiers stationed here can't go on other missions, but they can fight in this district's defense.${B.name?` <b class="gold">${B.name}:</b> ${esc(B.desc)}`:''}</p><p id="garPow">${body()}</p><div class="roster" style="margin-top:12px">${cands.map(s=>`<button class="rc ${sel.has(s.id)?'sel on':''}" data-gar="${s.id}">${face(s)}<span class="n">${esc(s.nick||s.last)}</span><span class="c">Power ${solPower(s)}${s.wounded?', hurt':''}</span></button>`).join('')||'<p class="muted">No one is free.</p>'}</div>`,
   [{label:'Confirm',primary:true,fn:()=>{ G.roster.forEach(s=>{ if(s.post===S.id&&!sel.has(s.id)) s.post=null; if(sel.has(s.id)) s.post=S.id; }); G.ui.squad=[]; save(); hideModal(); done&&done(); }},{label:fresh?'Leave it empty':'Cancel',esc:true,fn:()=>{ hideModal(); done&&done(); }}]);
  el('mbox').classList.add('wide'); el('mbox').querySelectorAll('[data-gar]').forEach(b=>b.onclick=()=>{ const id=+b.dataset.gar; if(sel.has(id)) sel.delete(id); else sel.add(id); b.classList.toggle('sel',sel.has(id)); b.classList.toggle('on',sel.has(id)); el('garPow').innerHTML=body(); SFX.click(); });
}

/* ---------- squad screen ---------- */
const sbar=(l,v,m,c)=>`<div class="sb"><span class="muted">${l}</span><span class="bar"><i style="width:${clamp(v/m*100,3,100)}%;${c?`background:${c}`:''}"></i></span><b>${v}</b></div>`;
const RNGN={close:'Short',mid:'Medium',long:'Long',pistol:'Short'};
function itemStats(id){ const w=WEAPONS[id], a=ARMORS[id], b=hasEng('barrels')?1:0; if(w) return `<b>${w.dmg[0]+b}–${w.dmg[1]+b}</b> dmg · <b>${clipOf(id)}</b> rounds · <b>${w.crit}%</b> crit · ${w.cone?'Cone':w.area?'Blast':RNGN[w.range]}${w.noise?'':' · silent'}`; return ''; }
const itemText=id=>{ const s=itemStats(id), d=(WEAPONS[id]||ARMORS[id]||ITEMS[id]).desc; return (s?s+'<br>':'')+esc(d); };
function htmlBarracks(){
  if(!G.roster.find(s=>s.id===G.ui.selSoldier)) G.ui.selSoldier=G.roster[0]?G.roster[0].id:null;
  const s=G.roster.find(x=>x.id===G.ui.selSoldier);
  let h=`<div class="two" ><div class="scr"><div class="roster">${G.roster.map(q=>{ const st=q.post!=null?`At ${sec(q.post).name.split(' ')[0]}`:q.wounded?`Wounded ${q.wounded}d`:q.training?`Training ${q.training.days}d`:''; return `<button class="rc ${q===s?'on':''}" data-sold="${q.id}"><span class="rk">${RANKS_S[q.rank]}</span>${q.pendingClass||q.perkPts>0?'<span class="tag gold" style="position:absolute;right:5px;top:5px;padding:0 6px">Up</span>':''}${face(q,1)}<span class="n">${esc(q.nick||q.last)}</span><span class="c" style="color:${st?'#ff9c8f':CLASSES[q.cls].color}">${st||CLASSES[q.cls].name}</span></button>`; }).join('')||'<p class="muted">No one is left. Broadcast for survivors from the Fire Hall.</p>'}</div></div><div class="scr">`;
  if(s){ giveIdentity(s); const c=CLASSES[s.cls], nx=RANK_XP[s.rank+1], Tr=TRAITS[s.trait];
    h+=`<div class="panel"><div class="hero"><div class="stand">${face(s,1)}</div><div><div class="spread"><h2>${esc(s.first)} ${esc(s.last)}</h2><button id="btnDismiss" class="danger" style="min-height:36px;padding:6px 10px">Dismiss</button></div><div style="color:${c.color}">${RANKS[s.rank]} · ${c.name}</div>${sbar('Health',maxHp(s),20,'var(--bad)')}${sbar('Aim',aimOf(s),130,'var(--gold)')}${sbar('Mobility',mobOf(s),12)}${sbar('Defense',defOf(s),20,'var(--blue)')}<div class="sb"><span class="muted">XP</span><span class="bar"><i style="background:#c8b6ff;width:${nx?clamp((s.xp-RANK_XP[s.rank])/(nx-RANK_XP[s.rank])*100,0,100):100}%"></i></span><b>${nx?s.xp+'/'+nx:'max'}</b></div></div></div>`;
    if(s.pendingClass) h+=`<h3 class="sec gold">Promoted: choose a specialty</h3>${classPick()}`;
    if(s.perkPts>0){ if(!s.perkOffer||s.perkOffer.some(p=>s.perks.includes(p))){ s.perkOffer=shuffle(Object.keys(PERKS).filter(p=>!s.perks.includes(p))).slice(0,2); save(); } h+=`<h3 class="sec gold">Promotion perk: choose one</h3><div class="slots" style="grid-template-columns:1fr 1fr">${s.perkOffer.map(p=>`<button class="slot" data-perk="${p}" style="background:#54431a"><b>${PERKS[p].name}</b><small>${esc(PERKS[p].desc)}</small></button>`).join('')}</div>`; }
    h+=`<h3 class="sec">Loadout</h3><div class="slots">${[['weapon',s.weapon],['armor',s.armor],['item',s.item]].map(([k,id])=>`<button class="slot ${G.ui.slot===k?'on':''}" data-slot="${k}">${id?ico('g_'+id,2):'<small>Empty</small>'}<span>${id?gearName(id):'Utility'}</span></button>`).join('')}</div>`;
    if(G.ui.slot){ const cat={weapon:WEAPONS,armor:ARMORS,item:ITEMS}[G.ui.slot], cur=s[G.ui.slot]; const ids=Object.keys(cat).filter(id=>id===cur||cat[id].std||(G.stock[id]||0)>0); h+=`<div class="stack" style="margin-top:8px">${G.ui.slot==='item'&&cur?'<button data-equip="">Take it off</button>':''}${ids.map(id=>`<button class="it ${id===cur?'eqd':''}" data-equip="${id}" style="width:100%"><span class="ic">${ico('g_'+id,2)}</span><h3>${cat[id].name} <span class="muted" style="font:500 14px var(--ui)">${id===cur?'equipped':cat[id].std?'':`${G.stock[id]} in stock`}</span></h3><span class="d">${itemText(id)}</span></button>`).join('')||'<p class="muted">Nothing in stock. Buy gear in the Armory.</p>'}</div>`; }
    const a1=c.abil, a2=ABIL2[s.cls]; if(a1) h+=`<h3 class="sec">Abilities</h3><div class="stack"><div class="pick"><div class="ic">${ico('a_'+a1,2)}</div><div class="g"><b>${ABIL[a1].name}</b><br><span class="muted">${esc(c.desc)}</span></div></div><div class="pick" style="${s.rank>=AB2_RANK?'':'opacity:.55'}"><div class="ic">${ico('a_'+a2,2)}</div><div class="g"><b>${ABIL[a2].name}</b>${s.rank>=AB2_RANK?'':` <span class="tag">at ${RANKS[AB2_RANK]}</span>`}<br><span class="muted">${ABIL[a2].desc}</span></div></div></div>`; else h+=`<p class="muted" style="margin-top:12px">${c.desc}</p>`;
    const bonds=Object.entries(s.bonds||{}).map(([id,n])=>[G.roster.find(x=>x.id===+id),n]).filter(([o,n])=>o&&n>=2);
    h+=`<h3 class="sec">About</h3><p>${esc(s.bio)}</p><p><span class="tag ${Tr.bad?'bad':'good'}">${Tr.name}</span> <span class="muted">${esc(Tr.desc)}</span></p>${s.perks.map(p=>`<p><span class="tag gold">${PERKS[p].name}</span> <span class="muted">${esc(PERKS[p].desc)}</span></p>`).join('')}${bonds.length?`<p><span class="muted">Close to</span> ${bonds.map(([o,n])=>`<span class="tag">${esc(o.nick||o.first)} ${'♥'.repeat(n>=7?3:n>=4?2:1)}</span>`).join(' ')} <span class="muted">+3 aim per heart side by side</span></p>`:''}<p class="muted">${s.kills} kills in ${s.missions} missions.</p>${s.notes.slice(-4).map(n=>`<p class="muted">${esc(n)}</p>`).join('')}<div class="row" style="margin-top:10px"><label for="nick_${s.id}" class="muted">Nickname</label><input id="nick_${s.id}" data-nick="${s.id}" maxlength="12" value="${esc(s.nick||'')}" style="width:180px"></div></div>`; }
  return h+`</div></div>`;
}
function classPick(){ return `<div class="stack">${['assault','sniper','heavy','medic','scout'].map(k=>`<button class="pick" data-cls="${k}"><span class="ic">${ico('a_'+CLASSES[k].abil,2)}</span><span class="g"><b style="color:${CLASSES[k].color}">${CLASSES[k].name}</b><br><span class="muted">${esc(CLASSES[k].desc)}</span></span></button>`).join('')}</div>`; }

/* ---------- armory and manual ---------- */
function htmlArmory(){
  const eq=id=>G.roster.filter(s=>s.weapon===id||s.armor===id||s.item===id).length;
  const sect=(t,cat)=>`<h2 class="sec">${t}</h2><div class="items">${Object.keys(cat).filter(id=>!cat[id].hidden&&(!cat[id].unique||G.stock[id]>0||eq(id))).map(id=>{ const it=cat[id], lk=lockedBy(id); return `<div class="it ${lk?'lock':''}"><div class="ic">${ico('g_'+id,3)}</div><h3>${it.name}</h3><div class="d">${itemText(id)}</div><div class="f"><span>${it.std?'Standard issue':`Stock <b>${G.stock[id]||0}</b> · in use <b>${eq(id)}</b>`}</span>${it.std||it.unique?'':lk?`<span class="tag">Research ${RES[lk].name}</span>`:`<button data-buy="${id}" ${G.supplies<it.cost?'disabled':''}>Buy ${it.cost}</button>`}</div></div>`; }).join('')}</div>`;
  return `<p class="muted">Bought gear goes into stock. Equip it on the Squad screen. Gear on a soldier who dies is lost.</p>${sect('Weapons',WEAPONS)}${sect('Armor',ARMORS)}${sect('Utility',ITEMS)}`;
}
function htmlGuide(){
  return `<h2 style="margin-bottom:12px">Field manual</h2><div class="cols">
<p><b class="gold">Win.</b> Hold ${WIN_REQ} districts at once, finish the four story chapters, then survive the evacuation.</p>
<p><b class="gold">Your turn.</b> Each soldier has 2 actions. Teal tiles cost one, yellow tiles cost both. Shooting ends that soldier's turn.</p>
<p><b class="gold">Aiming.</b> Pick a zombie, then Body, Head or Legs. Head is harder but usually a critical. Legs cripples: half speed next turn.</p>
<p><b class="gold">Momentum.</b> A critical or melee kill gives the action back, once per soldier per turn. Set up chains.</p>
<p><b class="gold">Resolve.</b> Every kill earns a point, up to six. Spend them on Rally (one more action), Focus fire (+15 aim for all) or Dig in (everyone hunkers).</p>
<p><b class="gold">Cover.</b> A half shield is −20 to be hit by acid and −10 by claws; a full shield is −40 and −20. Zombies only get half as much out of it.</p>
<p><b class="gold">Noise.</b> The orange ring after a shot shows who heard it. Knives, crossbows and suppressed guns stay quiet. Unaware zombies are easier to hit.</p>
<p><b class="gold">Infection.</b> Bites can infect. The victim loses health every other turn until a medkit or triage cures them. If they die infected, they get back up on the other side. Riot gear and hazmat suits prevent it.</p>
<p><b class="gold">Barrels.</b> Shoot red fuel barrels to blow up whatever stands next to them.</p>
<p><b class="gold">The horde.</b> More infected arrive every few turns. Don't linger without a reason.</p>
<p><b class="gold">Going down.</b> At 0 HP a soldier may bleed out for 3 turns. An adjacent ally can stabilize them, a medic can get them up. Stabilized soldiers come home if anyone does.</p>
<p><b class="gold">Liberating.</b> Do the objective and leave for the reward, or kill every infected. A clear cuts the infestation by 2, and liberates the district if it was at 2 or less. Held districts pay supplies every day.</p>
<p><b class="gold">Counterattacks.</b> Red markers mean a horde hits tomorrow. Leave it to the garrison or fight it yourself: post soldiers, build turrets, flamethrowers, razor wire and mines, and hold five waves. Tap a turret to upgrade or repair it. Each siege starts with free fort points, more with a garrison, and they are spent before your supplies.</p>
<p><b class="gold">Specialties.</b> Soldiers choose one at Corporal and unlock a second ability at Sergeant.</p>
<p><b class="gold">Controls.</b> Tap or click tiles and zombies. Drag to look around, wheel or pinch to zoom. Keys: 1–9 actions, arrows and Enter for menus and the map cursor, Tab next soldier, E end turn, WASD camera, + and − zoom, Esc pause.</p></div>
${G.fallen.length?`<h2 class="sec">Memorial wall</h2><div class="wall">${G.fallen.slice().reverse().map(f=>`<div class="stone">${ico('grave',2)}<div><b>${esc(f.name)}</b>${f.nick?` <span class="gold">"${esc(f.nick)}"</span>`:''}<br><span class="muted">Day ${f.day}, ${esc(f.loc)} · ${f.kills} kills</span><br><i class="muted">${esc(f.epitaph||'')}</i></div></div>`).join('')}</div>`:''}
<div class="row sec"><button data-tab="sys">Saves and settings</button><button class="danger" id="btnNewCamp">Abandon campaign</button></div>`;
}
function memorialModal(list,done){
  if(!list.length){ done&&done(); return; } const f=list[0];
  showModal(`<div style="display:flex;gap:20px;align-items:flex-end">${ico('grave',5)}<div><h2>${esc(f.name)}${f.nick?` "${esc(f.nick)}"`:''}</h2><p class="muted">${esc(f.cls)} · day ${f.joined||1} to day ${f.day} · ${f.missions} missions · ${f.kills} kills</p><p>${esc(f.bio||'')}</p>${f.lastWords?`<p class="blue">Last words: "${esc(f.lastWords)}"</p>`:''}<p class="gold">${esc(f.epitaph)}</p></div></div>`,[{label:'Pay respects',primary:true,esc:true,fn:()=>{ hideModal(); memorialModal(list.slice(1),done); }}]);
}

function bindBase(){
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-tab]'); if(!b||el('base').hidden) return; SFX.init(); musicStart(); SFX.click(); if(b.dataset.tab==='sys') return systemMenu(); G.ui.tab=b.dataset.tab; G.ui.slot=null; renderBase(); });
  const body=el('tabBody'), sold=()=>G.roster.find(x=>x.id===G.ui.selSoldier), redo=()=>{ SFX.click(); save(); renderBase(); };
  body.addEventListener('click',e=>{
    const t=e.target, q=k=>{ const b=t.closest(`[data-${k}]`); return b?b.dataset[k]:null; }; let v;
    if(t.id==='baseMap'){ const r=t.getBoundingClientRect(), x=(e.clientX-r.left)/r.width*MW, y=(e.clientY-r.top)/r.height*MH, inR=R_=>x>=R_.x&&x<R_.x+R_.w&&y>=R_.y&&y<R_.y+R_.h; const i=LOTS.findIndex(inR); if(i>=0) G.ui.lot=i; else if(inR(HQR)) G.ui.lot='hq'; else return; return redo(); }
    if((v=q('lot'))!=null){ G.ui.lot=v==='hq'?'hq':+v; return redo(); }
    if((v=q('build'))){ const F=FAC[v]; if(G.supplies>=F.cost[0]&&typeof G.ui.lot==='number'&&!G.base.lots[G.ui.lot]){ G.supplies-=F.cost[0]; G.base.lots[G.ui.lot]={fac:v,lvl:1,days:F.days[0]}; redo(); } return; }
    if((v=q('upgrade'))){ const lot=G.base.lots[+v], F=FAC[lot.fac]; if(G.supplies>=F.cost[1]&&lot.lvl<2&&lot.days<=0){ G.supplies-=F.cost[1]; lot.lvl=2; lot.days=F.days[1]; redo(); } return; }
    if((v=q('eng'))){ if(!G.eng.cur&&G.supplies>=engCost(v)){ G.supplies-=engCost(v); G.eng.cur={id:v,days:engDays(v)}; redo(); } return; }
    if((v=q('res'))){ if(!G.res.cur&&G.supplies>=RES[v].cost&&resAvailable(v)){ G.supplies-=RES[v].cost; G.res.cur={id:v,days:resDays(v)}; redo(); } return; }
    if((v=q('replay'))) return showScene(v,()=>renderBase());
    if((v=q('mission'))){ G.ui.selMission=+v; G.ui.squad=[]; const m=G.missions.find(x=>x.id===+v); if(m&&m.sector!=null) G.ui.selSector=m.sector; redo(); if(innerWidth<=900){ const p=$('.squadpick'); p&&p.scrollIntoView({block:'start'}); } return; }
    if((v=q('sector'))!=null){ G.ui.selSector=+v; const m=G.missions.find(m=>m.sector===+v); G.ui.selMission=m?m.id:null; G.ui.squad=[]; return redo(); }
    if(t.id==='opsMap'){ const r=t.getBoundingClientRect(), gx=clamp(Math.floor((e.clientX-r.left)/r.width*OW),0,OW-1), gy=clamp(Math.floor((e.clientY-r.top)/r.height*OH),0,OH-1), sid=sectGrid()[gy*OW+gx]; G.ui.selSector=sid; const m=G.missions.find(m=>m.sector===sid); G.ui.selMission=m?m.id:null; G.ui.squad=[]; return redo(); }
    if((v=q('garrison'))) return garrisonModal(sec(+v),()=>renderBase());
    if(t.id==='btnCancelM'){ G.ui.selMission=null; G.ui.selSector=null; return redo(); }
    if((v=q('pick'))){ const id=+v; if(G.ui.squad.includes(id)) G.ui.squad=G.ui.squad.filter(x=>x!==id); else if(G.ui.squad.length<5) G.ui.squad.push(id); else return; const b=t.closest('[data-pick]'), on=G.ui.squad.includes(id); b.classList.toggle('sel',on); b.classList.toggle('on',on); el('sqCount').textContent=G.ui.squad.length; el('btnDeploy').disabled=!G.ui.squad.length; SFX.click(); return; }
    if(q('rig')){ G.ui.rig=G.ui.rig===false; return redo(); }
    if(t.id==='btnDeploy'){ const m=G.missions.find(x=>x.id===G.ui.selMission), sq=G.ui.squad.map(id=>G.roster.find(s=>s.id===id)).filter(Boolean); if(m&&sq.length){ save(); if(m.defense!=null) startSiege(m,sq); else startMission(m,sq,facLvl('motor')>0&&G.ui.rig!==false&&!(G.rig&&G.rig.repair>0)); } return; }
    if(t.id==='btnRest'){ const notes=advanceDay(1); redo(); if(notes.length) showModal(`<h2>Day ${G.day}</h2><div style="margin-top:8px">${notes.map(l=>`<p class="${l[0]==='✖'?'bad':l[0]==='⚠'?'gold':l[0]==='★'?'good':''}">${esc(l)}</p>`).join('')}</div>`,[{label:'OK',primary:true,esc:true,fn:()=>{ hideModal(); renderBase(); }}]); return; }
    if((v=q('perk'))){ const s=sold(); if(s&&s.perkPts>0){ s.perks.push(v); s.perkPts--; s.perkOffer=null; s.notes.push(`Day ${G.day}: learned ${PERKS[v].name}.`); redo(); } return; }
    if((v=q('sold'))){ G.ui.selSoldier=+v; redo(); return; }
    if((v=q('cls'))){ const s=sold(); if(s&&s.pendingClass){ s.cls=v; s.pendingClass=false; redo(); } return; }
    if((v=q('slot'))){ G.ui.slot=G.ui.slot===v?null:v; return redo(); }
    if((v=q('equip'))!=null){ const s=sold(), sl=G.ui.slot, id=v||null, old=s[sl]; if(id===old||(id&&!isStd(id)&&!(G.stock[id]>0))) return; if(old&&!isStd(old)) G.stock[old]=(G.stock[old]||0)+1; if(id&&!isStd(id)) G.stock[id]--; s[sl]=id; G.ui.slot=null; return redo(); }
    if(t.id==='btnDismiss'){ const s=sold(); if(!s) return; showModal(`<h2>Dismiss ${esc(s.first)} ${esc(s.last)}?</h2><p class="muted">They leave for good. Their gear goes back into stock.</p>`,[{label:'Dismiss',fn:()=>{ ['weapon','armor','item'].forEach(k=>{ if(s[k]&&!isStd(s[k])) G.stock[s[k]]=(G.stock[s[k]]||0)+1; }); G.roster=G.roster.filter(x=>x!==s); hideModal(); redo(); }},{label:'Keep',primary:true,esc:true,fn:hideModal}]); return; }
    if((v=q('buy'))){ const it=WEAPONS[v]||ARMORS[v]||ITEMS[v]; if(G.supplies>=it.cost){ G.supplies-=it.cost; G.stock[v]=(G.stock[v]||0)+1; redo(); } return; }
    if((v=q('spec'))){ const s=G.roster.find(x=>x.id===+v); showModal(`<h2>Train ${esc(s.first)} ${esc(s.last)}</h2><p class="muted" style="margin:4px 0 10px">${TRAIN.class.cost} supplies, ${trainDays(TRAIN.class.days)} days.</p>${classPick()}`,[{label:'Cancel',esc:true,fn:hideModal}]); el('mbox').querySelectorAll('[data-cls]').forEach(b=>b.onclick=()=>{ G.supplies-=TRAIN.class.cost; s.training={type:'class',days:trainDays(TRAIN.class.days),cls:b.dataset.cls}; G.ui.squad=[]; hideModal(); redo(); }); return; }
    if((v=q('train'))){ const s=G.roster.find(x=>x.id===+t.closest('[data-sid]').dataset.sid), D=TRAIN[v]; if(!s||G.supplies<D.cost||(v==='drill'&&s.drills>=drillMax())) return; s.training={type:v,days:trainDays(D.days)}; G.supplies-=D.cost; G.ui.squad=[]; return redo(); }
    if(t.id==='btnBroadcast'){ const c=facLvl('radio')?30:50; if(G.supplies>=c&&!G.radioPending){ G.supplies-=c; G.radioPending=facLvl('radio')>=2?2:1; redo(); } return; }
    if(t.id==='btnNewCamp') showModal(`<h2>Start over?</h2><p class="muted">The current campaign will be erased.</p>`,[{label:'Erase and restart',fn:()=>{newCampaign();hideModal();renderBase();}},{label:'Cancel',primary:true,esc:true,fn:hideModal}]);
  });
  body.addEventListener('change',e=>{ const t=e.target; if(t.dataset.nick){ const s=G.roster.find(x=>x.id===+t.dataset.nick); if(s){ s.nick=t.value.trim().slice(0,12)||null; save(); renderBase(); } } });
}
