const OW=160, OH=110;            // logical city-map coordinates
const OPS_BASE={x:0.085,y:0.86};
/* ================= CAMPAIGN STATE ================= */
const DAILY=5;
const SAVE_KEY='deadzone-command-save-v1';
let G=null;
function save(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify(G)); }catch(e){} }
function loadSave(){ try{ const s=localStorage.getItem(SAVE_KEY); if(s){ const g=JSON.parse(s); if(g&&g.v===1) return migrate(g); } }catch(e){} return null; }

function newSoldier(cls){
  const s={id:G.nextId++, first:pick(FIRST), last:(l=>l.length?pick(l):pick(LAST))(LAST.filter(n=>!(G.roster||[]).some(s=>s.last===n))), cls:cls||'rookie', rank:0, xp:0, kills:0, missions:0,
    hpBase:rnd(5,6), aim:rnd(60,70), mob:6, def:0, weapon:'rifle', armor:'clothes', item:null,
    wounded:0, training:null, drills:0, fit:0, pendingClass:false, skin:pick(SKINS), helm:pick(HELM), look:freeLook()};
  return giveIdentity(s);
}
function maxHp(s){ return Math.max(3, s.hpBase + s.rank + CLASSES[s.cls].hp + ARMORS[s.armor].hp + s.fit + (hasEng('plates')&&s.armor!=='clothes'?1:0) + traitHp(s)); }
function aimOf(s){ return s.aim + s.rank*3 + CLASSES[s.cls].aim + (s.item==='scope'?10:0) + (WEAPONS[s.weapon].aim||0) + (hasEng('sights')?5:0) + traitAim(s); }
function mobOf(s){ return Math.max(3, s.mob + CLASSES[s.cls].mob + (WEAPONS[s.weapon].mob||0) + ARMORS[s.armor].mob + traitMob(s)); }
function defOf(s){ return s.def + ARMORS[s.armor].def; }
function sName(s){ return `${RANKS_S[s.rank]} ${s.first} ${s.last}`; }
function isStd(id){ return (WEAPONS[id]&&WEAPONS[id].std)||(ARMORS[id]&&ARMORS[id].std); }
function gearName(id){ return (WEAPONS[id]||ARMORS[id]||ITEMS[id]||{name:'—'}).name; }
function available(s){ return !s.wounded && !s.training && s.post==null; }

function freeLook(){ const used=(G&&G.roster||[]).map(s=>s.look), f=LOOKS.filter(l=>!used.includes(l)); const base=f.filter(l=>l<10); return pick(base.length&&R()<.6?base:f.length?f:LOOKS); }
function newCampaign(){
  G={v:1, day:1, supplies:150, roster:[], nextId:1, missionsDone:0, missionsWon:0, fallen:[], missions:[], radioPending:0, won:false, seed:rnd(1,1e9),
     stock:{smg:0,shotgun:0,crossbow:0,sniper:0,lmg:0,battle:0,vest:1,riot:0,plate:0,medkit:1,frag:1,molotov:1,scope:0},
     ui:{tab:'outpost',lot:'hq',selMission:null,selSoldier:null,squad:[]}, log:[]};
  migrate(G);
  const a=newSoldier('assault'); a.weapon='shotgun';
  const m=newSoldier('medic'); m.item='medkit';
  const h=newSoldier('heavy'); h.item='frag'; h.armor='vest';
  const r1=newSoldier('rookie'), r2=newSoldier('rookie'); r1.item='medkit';
  G.roster=[a,m,h,r1,r2]; { const u=shuffle(LAST.slice()); G.roster.forEach((s,i)=>s.last=u[i]); } shuffle([0,1,2,3,4]).forEach((l,i)=>{ G.roster[i].look=l; });
  G.missions=genMissions();
  G.ui.selSoldier=a.id; G.ui.selSector=null;
  save();
}
/* people who join later have already survived a while */
function vet(s){ const r=clamp(Math.floor((threat()+1)/3),0,2); if(r>s.rank){ s.rank=r; s.xp=RANK_XP[r]; s.pendingClass=s.cls==='rookie'; s.perkPts=(s.perkPts||0)+r-1; } return s; }
function threat(){ return clamp(1+Math.floor(Math.min(3,G.missionsDone/8)+(G.map?sectorsHeld():0)*0.42),1,8); }
function genMissions(){
  const th=threat(), list=storyMissions(th);
  list.forEach(m=>{ const S=G.map.sectors.find(x=>x.name===m.loc); if(S){ m.sector=S.id; m.mx=S.x/OW; m.my=S.y/OH; m.kind=m.kind||S.kind; } });
  for(const S of G.map.sectors) if(S.owner==='p'&&S.warn) list.push({id:G.nextId++, type:'defend', defense:S.id, sector:S.id, diff:clamp(Math.round(S.warn.str/2.2),1,8), loc:S.name, kind:S.kind, op:`Defense of ${S.name}`, mx:S.x/OW, my:S.y/OH, reward:20+5*th, mods:[]});
  const used=new Set(list.map(m=>m.sector));
  const fr=shuffle(frontier().filter(S=>!used.has(S.id)));
  const nOps=Math.max(2,4-list.length);
  for(const S of fr.slice(0,nOps)) list.push(sectorMission(S,th));
  for(let k=0;list.length<3&&k<6;k++){ const S=pick(frontier()); if(!S) break; const m=sectorMission(S,th); if(list.some(x=>x.sector===S.id&&x.type===m.type)) continue; m.mx+=0.035; m.my+=0.05; list.push(m); }
  if(sectorsHeld()>=WIN_REQ && G.story&&G.story.done.relay && !G.won){
    const S=G.map.sectors.find(x=>x.kind==='stadium')||G.map.sectors[G.map.sectors.length-1];
    list.unshift({id:G.nextId++, type:'final', diff:clamp(th+1,3,8), loc:'Kessler Stadium LZ', kind:'stadium', op:'Operation Last Light', sector:S.id, mx:S.x/OW, my:S.y/OH});
  }
  return list;
}
function advanceDay(n){
  const notes=[];
  for(let k=0;k<(n||1);k++){
    G.day++; G.supplies+=DAILY;
    for(const s of G.roster){
      if(s.wounded>0){ s.wounded=Math.max(0,s.wounded-1-facLvl('med')-(heldSectors().some(x=>x.kind==='hospital')?1:0)); if(!s.wounded) notes.push(`${sName(s)} has recovered from wounds.`); }
      if(s.training){ s.training.days--; if(s.training.days<=0){ const tr=s.training; s.training=null;
        if(tr.type==='class'){ s.cls=tr.cls; s.pendingClass=false; notes.push(`${sName(s)} finished training as ${CLASSES[tr.cls].name}.`);}
        if(tr.type==='drill'){ s.aim+=5; s.drills++; notes.push(`${sName(s)} completed combat drills (+5 aim).`);}
        if(tr.type==='fit'){ s.fit++; notes.push(`${sName(s)} completed endurance training (+1 HP).`);}
      } }
    }
    baseDayTick(notes);
    territoryDay(notes);
    if(G.radioPending>0){ for(let i=0;i<G.radioPending;i++){ if(G.roster.length<rosterMax()){ const s=newSoldier('rookie'); s.weapon='pistol'; if(facLvl('radio')){ s.rank=1; s.xp=3; s.pendingClass=true; s.weapon='rifle'; } vet(s); G.roster.push(s); notes.push(`${s.first} ${s.last} answered your broadcast and joined the outpost.`);} } G.radioPending=0; }
  }
  if(G.roster.length<5&&R()<0.4){ const s=newSoldier('rookie'); s.weapon='rifle'; vet(s); s.joined=G.day; G.roster.push(s); notes.push(`${sName(s)} heard you were short of hands and volunteered.`); }
  G.missions=genMissions(); G.ui.selMission=null;
  return notes;
}

