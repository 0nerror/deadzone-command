/* ================= OUTPOST: base building, research, engineering ================= */
const FAC={
  training:{name:'Training Room',icon:'train',roof:'#7a5a9a',cost:[60,120],days:[2,3],desc:['Unlocks specialty training, combat drills and endurance training.','Training takes half as long. Drills go up to 5 (+25 aim).']},
  med:{name:'Med Center',icon:'med',roof:'#d8dce4',cost:[70,140],days:[2,3],desc:['Wounded soldiers heal twice as fast.','Wounded soldiers heal three times as fast.']},
  eng:{name:'Engineering Bay',icon:'eng',roof:'#c88a2a',cost:[90,160],days:[3,3],req:'sparks',desc:['Unlocks weapon and armor upgrade projects.','Projects finish a day sooner and cost 25% less.']},
  sci:{name:'Science Lab',icon:'sci',roof:'#3a8a8a',cost:[100,180],days:[3,4],req:'okonkwo',desc:['Unlocks research into new weapons, armor and medicine.','Research finishes twice as fast.']},
  bunks:{name:'Bunkhouse',icon:'bunks',roof:'#5a6a3a',cost:[50,100],days:[1,2],desc:['+4 barracks space.','+4 more barracks space.']},
  motor:{name:'Motor Pool',icon:'truck',roof:'#6a6a70',cost:[90,150],days:[3,3],desc:['Restores the Rig: an armored truck that deploys with your squad. 24 armor, mounted machine gun, rams zombies, full cover for anyone beside it.','+12 armor and +2 ram damage.']},
  radio:{name:'Radio Mast',icon:'radio',roof:'#4a5a7a',cost:[60,110],days:[2,2],desc:['Broadcasts cost 30 and bring a survivor who is already a Private with an assault rifle.','Each broadcast brings two survivors.']},
};
const ENG={
  barrels:{name:'Rifled Barrels',cost:80,days:3,desc:'+1 damage for every firearm.'},
  mags:{name:'Extended Magazines',cost:70,days:2,desc:'+1 magazine size for every firearm except the crossbow.'},
  sights:{name:'Laser Sights',cost:90,days:3,desc:'+5 aim for every soldier.'},
  plates:{name:'Reinforced Plates',cost:90,days:3,desc:'+1 HP for every armor except street clothes.'},
  suppress:{name:'Suppressors',cost:70,days:2,desc:'Pistols, SMGs and rifles make half as much noise.'},
  shrapnel:{name:'Shrapnel Casings',cost:60,days:2,desc:'Grenades, thermite and rockets deal +1 damage and reach 1 tile farther.'},
};
const RES={
  anatomy:{name:'Infected Anatomy',cost:60,days:3,desc:'Dissect the dead. +10% critical chance against all infected.'},
  surgery:{name:'Field Surgery',cost:80,days:3,req:['anatomy'],desc:'Medkits heal 6 instead of 4. Triage heals 7.'},
  stims:{name:'Combat Stims',cost:90,days:4,req:['surgery'],desc:'Unlocks the Stim Pack in the Armory: +1 action and +2 HP, costs no action.'},
  ballistics:{name:'Military Ballistics',cost:100,days:4,desc:'Unlocks the Battle Rifle and LMG in the Armory.'},
  thermite:{name:'Thermite Charges',cost:90,days:3,req:['ballistics'],desc:'Unlocks Thermite: 5-6 damage in a 3x3 area that keeps burning.'},
  plating:{name:'Composite Plating',cost:110,days:4,req:['anatomy'],desc:'Unlocks Plated Armor and the Hazmat Suit in the Armory.'},
  serum:{name:'Halvern Antiviral',cost:150,days:6,req:['surgery'],flag:'samples',desc:"Dr. Okonkwo's cure, synthesized from Patient Zero's samples. Changes how the story ends."},
};
function migrate(g){
  g.base=g.base||{lots:[null,null,null,null,null,null]};
  g.eng=g.eng||{done:[],cur:null}; g.res=g.res||{done:[],cur:null};
  g.story=g.story||{flags:{},done:{},pending:[],seen:{}};
  { const used=new Set(); (g.roster||[]).forEach(x=>{ giveIdentity(x); if(x.look==null) x.look=x.id%5; if(used.has(x.look)){ const f=LOOKS.find(l=>!used.has(l)); if(f!=null) x.look=f; } used.add(x.look); }); }
  g.stock=g.stock||{}; for(const k of ['stim','thermite','hazmat']) if(g.stock[k]==null) g.stock[k]=0;
  if(!g.map){ g.map=genSectors(g.seed); const k=Math.min(5,g.missionsWon||0); for(let i=1;i<=k;i++) g.map.sectors[i].owner='p'; }
  g.ui=g.ui||{tab:'outpost'}; if(g.ui.tab==='training'||g.ui.tab==='radio') g.ui.tab='outpost'; if(g.ui.lot==null) g.ui.lot='hq';
  return g;
}
function facLvl(id){ if(!G||!G.base) return 0; let l=0; for(const lot of G.base.lots) if(lot&&lot.fac===id) l=Math.max(l,lot.days>0?lot.lvl-1:lot.lvl); return l; }
function facLot(id){ return G.base.lots.findIndex(l=>l&&l.fac===id); }
function rosterMax(){ return 10+4*facLvl('bunks'); }
const hasEng=id=>!!(G&&G.eng&&G.eng.done.includes(id));
const hasRes=id=>!!(G&&G.res&&G.res.done.includes(id));
function clipOf(w){ return WEAPONS[w].clip+(hasEng('mags')&&w!=='crossbow'&&w!=='pistol'?1:0)+(hasEng('mags')&&w==='pistol'?2:0); }
function lockedBy(id){ const it=WEAPONS[id]||ARMORS[id]||ITEMS[id]; return it&&it.lock&&!hasRes(it.lock)?it.lock:null; }
function engCost(e){ return Math.round(ENG[e].cost*(facLvl('eng')>=2?0.75:1)); }
function engDays(e){ return Math.max(1,ENG[e].days-(facLvl('eng')>=2?1:0)); }
function resDays(r){ return Math.max(1,Math.ceil(RES[r].days/(facLvl('sci')>=2?2:1))); }
function resAvailable(r){ const d=RES[r]; if(hasRes(r)) return false; if(d.req&&!d.req.every(hasRes)) return false; return true; }
function trainDays(d){ return facLvl('training')>=2?Math.max(1,Math.ceil(d/2)):d; }
function drillMax(){ return facLvl('training')>=2?5:3; }
function baseDayTick(notes){
  if(G.rig&&G.rig.repair>0){ G.rig.repair--; if(!G.rig.repair) notes.push('Sparks has the Rig running again.'); }
  for(const lot of G.base.lots){ if(!lot||lot.days<=0) continue; lot.days--; if(lot.days<=0) notes.push(`${FAC[lot.fac].name} ${lot.lvl>1?'upgraded to level '+lot.lvl:'construction complete'}.`); }
  if(G.res.cur&&facLvl('sci')>0){ G.res.cur.days--; if(G.res.cur.days<=0){ G.res.done.push(G.res.cur.id); notes.push(`Research complete: ${RES[G.res.cur.id].name}.`); if(G.res.cur.id==='serum'){ G.story.flags.serum=true; G.story.pending.push('news_cure'); } G.res.cur=null; } }
  if(G.eng.cur&&facLvl('eng')>0){ G.eng.cur.days--; if(G.eng.cur.days<=0){ G.eng.done.push(G.eng.cur.id); notes.push(`Engineering complete: ${ENG[G.eng.cur.id].name}.`); G.eng.cur=null; } }
}
/* ---------- outpost pixel art ---------- */
const ICON9={
  med:["...www...","...wrw...","...wrw...","wwwwrwwww","wrrrrrrrw","wwwwrwwww","...wrw...","...wrw...","...www..."],
  train:[".........","oo.....oo","oo.....oo","ooooooooo","ooooooooo","oo.....oo","oo.....oo",".........","........."],
  eng:["...yyy...",".y.yyy.y.","..yyyyy..","yyyy.yyyy","yyy...yyy","yyyy.yyyy","..yyyyy..",".y.yyy.y.","...yyy..."],
  sci:["...www...","...w.w...","...w.w...","..w...w..",".w.....w.","w.ggggg.w","wggggggw.","wwwwwwww.","........."],
  bunks:[".........","w........","w........","wwwwwwwww","wbbbbbbbw","wbbbbbbbw","w.......w","w.......w","........."],
  truck:[".........","..wwww...",".wbbbww..",".wwwwwwww",".wwwwwwww",".ooo..ooo",".o.o..o.o",".ooo..ooo","........."],
  radio:["....r....","..w.w.w..","....w....","...w.w...","...www...","..w...w..","..wwwww..",".w.....w.","w.......w"],
};
const ICOL={w:'#f4f0e0',r:'#e83a2a',o:'#cfc8e8',y:'#ffd040',g:'#70e050',b:'#5a8ad0'};
function drawIcon9(g,name,x,y){ const rows=ICON9[name]; if(!rows) return; rows.forEach((r,yy)=>[...r].forEach((ch,xx)=>{ if(ch!=='.'){ g.fillStyle=ICOL[ch]; g.fillRect(x+xx,y+yy,1,1); } })); }
function shade(hex,f){ const n=parseInt(hex.slice(1),16); let r=n>>16,gg=(n>>8)&255,b=n&255; const c=v=>Math.max(0,Math.min(255,Math.round(v*f))); return '#'+((1<<24)+(c(r)<<16)+(c(gg)<<8)+c(b)).toString(16).slice(1); }
