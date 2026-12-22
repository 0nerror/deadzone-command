/* ================= TERRITORY WAR: sectors, garrisons, zombie offensives ================= */
const SECTOR_N=14;
const SBONUS={
  hospital:{name:'Field Hospital',desc:'Wounded soldiers heal 1 day faster.'},
  industrial:{name:'Salvage Yard',desc:'+5 supplies a day.',sup:5},
  downtown:{name:'Market',desc:'+3 supplies a day.',sup:3},
  suburb:{name:'Survivor Camp',desc:'Survivors sometimes walk in and join up.'},
  highway:{name:'Patrol Route',desc:'+1 defense for every garrison.'},
  park:{name:'Gardens',desc:'+2 supplies a day.',sup:2},
  cemetery:{name:'Quiet Ground',desc:'Neighboring districts are attacked less often.'},
  stadium:{name:'Landing Zone',desc:'The evacuation helicopter lands here. +2 supplies a day.',sup:2},
};
const STORY_SECT=['Kessler Pharmacy','Mercy General Hospital','Ironbridge Rail Yard','Northside Water Works','Kessler Stadium'];
function genSectors(seed){
  const rr=mulberry((seed^0x7e44)>>>0);
  const home={x:Math.round(OW*OPS_BASE.x)+4,y:Math.round(OH*OPS_BASE.y)-5};
  const pts=[home]; let sp=30, tries=0;
  while(pts.length<SECTOR_N&&sp>10){ tries++; if(tries%400===0) sp--; const x=7+rr()*(OW-14), y=7+rr()*(OH-14); if(pts.every(p=>Math.hypot(p.x-x,(p.y-y)*1.25)>sp)) pts.push({x:Math.round(x),y:Math.round(y)}); }
  const rest=pts.slice(1).sort((a,b)=>Math.hypot(a.x-home.x,a.y-home.y)-Math.hypot(b.x-home.x,b.y-home.y));
  const n=rest.length;
  const slot={0:'Kessler Pharmacy'}; slot[Math.round(n*0.3)]='Mercy General Hospital'; slot[Math.round(n*0.55)]='Ironbridge Rail Yard'; slot[Math.round(n*0.8)]='Northside Water Works'; slot[n-1]='Kessler Stadium';
  const pool=LOCS.filter(l=>!STORY_SECT.includes(l)); for(let i=pool.length-1;i>0;i--){ const j=Math.floor(rr()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]]; }
  const sectors=[{id:0,name:'Pine Street',kind:'downtown',x:home.x,y:home.y,owner:'p',inf:0,warn:null,calm:0,home:true,adj:[]}];
  rest.forEach((p,i)=>{ const name=slot[i]||pool.pop(); sectors.push({id:i+1,name,kind:name==='Kessler Stadium'?'stadium':(LOC_KIND[name]||'downtown'),x:p.x,y:p.y,owner:'z',inf:Math.min(5,1+Math.floor(i/3)),warn:null,calm:0,adj:[]}); });
  const M={seed,sectors}; const grid=sectGrid(M);
  const cnt={}; for(let y=0;y<OH;y++)for(let x=0;x<OW;x++){ const a=grid[y*OW+x]; for(const [dx,dy] of [[1,0],[0,1]]){ if(x+dx>=OW||y+dy>=OH) continue; const b=grid[(y+dy)*OW+x+dx]; if(a!==b){ const k=Math.min(a,b)+'_'+Math.max(a,b); cnt[k]=(cnt[k]||0)+1; } } }
  for(const k in cnt){ if(cnt[k]<3) continue; const [a,b]=k.split('_').map(Number); sectors[a].adj.push(b); sectors[b].adj.push(a); }
  return M;
}
let SECT_CACHE=null;
function sectGrid(M){
  M=M||G.map; if(SECT_CACHE&&SECT_CACHE.M===M) return SECT_CACHE.grid;
  const grid=new Int8Array(OW*OH), S=M.sectors;
  const hn=(x,y)=>{ let h=(x*374761393+y*668265263+M.seed)|0; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; };
  const vn=(x,y)=>{ const x0=Math.floor(x), y0=Math.floor(y), fx=x-x0, fy=y-y0; const a=hn(x0,y0), b=hn(x0+1,y0), c=hn(x0,y0+1), d=hn(x0+1,y0+1); return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy; };
  for(let y=0;y<OH;y++)for(let x=0;x<OW;x++){ const nx=(vn(x/9,y/9)-0.5)*9, ny=(vn(x/9+40,y/9+40)-0.5)*9; let best=0, bd=1e9;
    for(let i=0;i<S.length;i++){ const d=Math.hypot(x+nx-S[i].x,(y+ny-S[i].y)*1.15); if(d<bd){bd=d;best=i;} } grid[y*OW+x]=best; }
  SECT_CACHE={M,grid}; return grid;
}
const sec=id=>G.map.sectors[id];
const heldSectors=()=>G.map?G.map.sectors.filter(S=>S.owner==='p'&&!S.home):[];
const sectorsHeld=()=>heldSectors().length;
const garrisonOf=id=>G.roster.filter(s=>s.post===id);
function frontier(){ return G.map.sectors.filter(S=>S.owner==='z'&&S.adj.some(a=>sec(a).owner==='p')); }
function solPower(s){ const w=WEAPONS[s.weapon]||WEAPONS.rifle; const p=1+s.rank+Math.floor((w.dmg[0]+w.dmg[1])/4)+Math.floor((ARMORS[s.armor]||{hp:0}).hp/2); return s.wounded?Math.ceil(p/2):p; }
function secDefense(S){ const hw=heldSectors().some(x=>x.kind==='highway'); const g=garrisonOf(S.id); return 1+g.reduce((a,s)=>a+solPower(s)+(hw?1:0),0); }
function holdChance(S){ if(!S.warn) return 1; const d=secDefense(S); return d/(d+S.warn.str); }
function expectedAttack(){ return Math.round(3+threat()*1.2+2); }
function lostSoldier(s,where){
  G.roster=G.roster.filter(x=>x.id!==s.id);
  const fe={name:sName(s),nick:s.nick,cls:CLASSES[s.cls].name,kills:s.kills,missions:s.missions,day:G.day,joined:s.joined,loc:where,bio:s.bio,trait:s.trait,lastWords:null,epitaph:pick(EPITAPHS),look:lookOf(s)};
  G.fallen.push(fe); (G.pendingMemo=G.pendingMemo||[]).push(fe);
}
function territoryDay(notes){
  const M=G.map; if(!M) return; const th=threat();
  // 1. hordes that were massing last night hit their target
  for(const S of M.sectors){
    if(!S.warn) continue; if(S.owner!=='p'){ S.warn=null; continue; }
    const def=secDefense(S), atk=S.warn.str, gar=garrisonOf(S.id);
    if(R()<def/(def+atk)){
      notes.push(`★ ${S.name} HELD against a horde of ${atk}${gar.length?'':' (the locals fought it off alone)'}.`);
      gar.forEach(s=>{ s.xp+=2; if(R()<0.3){ s.wounded=Math.max(s.wounded,rnd(1,3)); notes.push(`${sName(s)} was wounded holding ${S.name}.`); } });
      S.warn=null; S.calm=2;
    } else {
      S.owner='z'; S.inf=clamp(Math.ceil(atk/4),2,5); S.warn=null; S.calm=0; G.overrun=(G.overrun||0)+1;
      notes.push(`✖ ${S.name} was OVERRUN by a horde of ${atk}. Defense was ${def}.`);
      gar.forEach(s=>{ s.post=null; if(R()<0.3){ lostSoldier(s,S.name); notes.push(`${sName(s)} was killed when ${S.name} fell.`); } else { s.wounded=Math.max(s.wounded,rnd(2,4)); notes.push(`${sName(s)} fell back to Pine Street, wounded.`); } });
    }
  }
  // 2. the infection spreads
  for(const S of M.sectors) if(S.owner==='z'&&S.inf<5&&R()<0.05) S.inf++;
  // 3. income and sector bonuses
  let inc=0;
  for(const S of heldSectors()){ inc+=2+((SBONUS[S.kind]||{}).sup||0);
    if(S.kind==='suburb'&&R()<0.15&&G.roster.length<rosterMax()){ const s=newSoldier('rookie'); s.weapon='pistol'; s.joined=G.day; G.roster.push(s); notes.push(`${s.first} ${s.last} walked in from the ${S.name} survivor camp and joined up.`); } }
  if(inc){ G.supplies+=inc; notes.push(`Your ${sectorsHeld()} district${sectorsHeld()>1?'s':''} sent ${inc} supplies.`); }
  // 4. new hordes gather on the border
  if(G.quiet>0) G.quiet--; if(G.day>=5&&!G.quiet){
    const cand=heldSectors().filter(S=>!S.calm&&!S.warn&&S.adj.some(a=>sec(a).owner==='z')); shuffle(cand);
    let max=1+(th>=6?1:0);
    for(const S of cand){ if(max<=0) break;
      const zn=S.adj.map(sec).filter(a=>a.owner==='z'); const quiet=S.adj.some(a=>sec(a).owner==='p'&&sec(a).kind==='cemetery');
      if(R()<0.12+0.04*zn.length+0.012*th-(quiet?0.07:0)){ const src=zn.reduce((a,b)=>b.inf>a.inf?b:a); const avg=zn.reduce((a,b)=>a+b.inf,0)/zn.length; const str=Math.round(2+th*1.15+avg*0.6+R()*2); S.warn={str,from:src.id}; max--; G.quiet=rnd(3,5);
        notes.push(`⚠ A horde of ${str} is massing outside ${S.name}. Reinforce it or send a squad.`); }
    }
  }
  for(const S of heldSectors()) if(S.calm>0) S.calm--;
}
function sectorMission(S,th){
  const r=R(); const type=r<0.3?'scavenge':r<0.55?'rescue':r<0.72?'clear':r<0.88?'purge':'defend';
  const diff=clamp(Math.round(th*0.8+S.inf*0.6-0.6),1,8);
  const m={id:G.nextId++, type, diff, loc:S.name, kind:S.kind, sector:S.id, op:`Operation ${pick(OPA)} ${pick(OPN)}`, mx:S.x/OW, my:S.y/OH};
  if(type==='scavenge') m.reward=Math.round(3*20*(1+0.22*(diff-1)));
  if(type==='rescue') m.civs=diff>=3&&R()<0.6?2:1;
  m.mods=rollMods(type);
  if(type==='purge') m.reward=55+15*diff;
  if(type==='defend') m.reward=40+10*diff;
  if(type==='clear'){ m.reward=45+15*diff; if(diff>=6&&R()<0.35) m.boss=pick(['matriarch','juggernaut','patientzero']); }
  return m;
}
function liberateMap(){
  // every infected on the map is dead: the sector is free. Grab what's left and bring everyone home.
  for(const c of T.caches) if(!c.taken){ c.taken=true; if(c.special) T.gotSpecial=true; else T.loot+=c.amount; }
  for(const c of T.units) if(c.side==='c'&&!c.dead&&!c.shelter){ c.side='p'; c.recruit=true; }
  T.liberated=true;
}
function canDeploy(s,m){ return !s.wounded&&!s.training&&(!s.post||(m&&m.defense!=null&&s.post===m.defense)); }

function runPendingCampaign(){
  if(!$('#modal').hidden) return;
  if(G.pendingMemo&&G.pendingMemo.length){ const l=G.pendingMemo; G.pendingMemo=[]; save(); memorialModal(l,()=>{ renderBase(); }); return; }
  if(G.pendingGarrison!=null){ const S=sec(G.pendingGarrison); G.pendingGarrison=null; save(); if(S&&S.owner==='p') garrisonModal(S,()=>renderBase(),true); }
}

const TRAIN={class:{name:'Specialty training',cost:40,days:2},drill:{name:'Combat drills',cost:30,days:1,max:3},fit:{name:'Endurance',cost:35,days:2,max:2}};
