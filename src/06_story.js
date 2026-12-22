/* ================= STORY ================= */
const CAST={
  hollis:{name:'Sgt. Ruth Hollis',look:1,cls:'assault',pt:'pt_hollis'},
  okonkwo:{name:'Dr. Mara Okonkwo',look:6,civ:true,pt:'pt_okonkwo'},
  sparks:{name:'Teo "Sparks" Varga',look:4,cls:'heavy',pt:'pt_sparks'},
  overwatch:{name:'Overwatch-6',radio:true},
  narrator:{name:''},
};
const STORY=[
  {id:'okonkwo',ch:1,title:'A Voice on the Radio',op:'Operation Night Signal',loc:'Kessler Pharmacy',type:'rescue',kind:'downtown',bonus:0,npc:'okonkwo',unlock:()=>true,
    desc:'A doctor is broadcasting from Kessler Pharmacy. She claims to know what the Halvern Strain is. Bring her home alive.'},
  {id:'samples',ch:2,title:'Patient Zero',op:'Operation Patient Zero',loc:'Mercy General Hospital',type:'scavenge',kind:'hospital',bonus:1,special:'samples',unlock:()=>G.story.done.okonkwo&&sectorsHeld()>=2,
    desc:"Patient Zero's tissue samples are locked in the Mercy General ICU. Something is nesting in the wards. Grab the sample case and get out."},
  {id:'sparks',ch:3,title:'Iron and Rust',op:'Operation Iron Horse',loc:'Ironbridge Rail Yard',type:'rescue',kind:'industrial',bonus:1,npc:'sparks',unlock:()=>G.story.done.samples&&sectorsHeld()>=3,
    desc:'An engineer called Sparks is holed up in the rail yard. Survivors talk about an armored giant walking the tracks.'},
  {id:'relay',ch:4,title:'Overwatch-6',op:'Operation Overwatch',loc:'Northside Water Works',type:'clear',kind:'industrial',bonus:1,unlock:()=>G.story.done.sparks&&sectorsHeld()>=5,
    desc:"The water works has a military relay. Patient Zero worked there, and he never left. Clear the plant, boss included."},
];
const SCENES={
  intro:[['narrator','CHAPTER 1: EMBERS'],['narrator','Halvern fell three weeks ago. The Halvern Strain turned two hundred thousand people in nine days.'],
    ['hollis',"Commander. Five rifles, a fire hall full of sandbags and a week of supplies. That's the Pine Street outpost."],
    ['hollis','The lots around the station are empty. Clear the rubble and we can build: a med center, a training room. Make this place last.'],
    ['hollis',"One more thing. An hour ago the radio picked up a woman trapped in Kessler Pharmacy. Says she's a doctor. Says she knows what this thing is."],
    ['hollis','Your call. But a doctor would change everything.']],
  okonkwo:[['okonkwo','Dr. Mara Okonkwo, CDC field team. What is left of it. Thank you, Commander.'],
    ['okonkwo',"The strain isn't static. It adapts. Walkers are the first stage. I've seen runners, spitters. Bigger things."],
    ['okonkwo','Build me a Science Lab and I will find you weapons that work and medicine that matters.'],
    ['okonkwo',"And if we can reach Patient Zero's samples at Mercy General... I might be able to make a cure."],
    ['narrator','CHAPTER 2: PATIENT ZERO']],
  samples:[['okonkwo','This is it. The original sample. Patient Zero was a technician at the Northside water works.'],
    ['okonkwo','Given time in the lab I can synthesize an antiviral. Research Halvern Antiviral when you are ready. It will not be cheap.'],
    ['hollis','Our gear is falling apart, Commander. We need an engineer. Word is one is holed up at the Ironbridge rail yard.'],
    ['narrator','CHAPTER 3: IRON AND RUST']],
  sparks:[['sparks','Teo Varga. Everyone calls me Sparks. You folks run a tight op for a fire hall.'],
    ['sparks','Give me an Engineering Bay and I will rifle your barrels, extend your mags and plate your vests. Whatever keeps you breathing.'],
    ['sparks','Found this in the rail office, too. Military radio codes. Somebody is still out there. The relay at Northside Water Works could reach them.'],
    ['narrator','CHAPTER 4: OVERWATCH']],
  relay:[['overwatch','...Overwatch-6 to any survivors in Halvern. Do you read? Over.'],
    ['hollis','Overwatch, this is Pine Street outpost. We read you. We have survivors. Over.'],
    ['overwatch','Copy, Pine Street. We can risk one helicopter. Secure the city and hold a landing zone at Kessler Stadium. Overwatch-6 out.'],
    ['hollis','Eight districts, Commander. Hold them all at once, then we go home.']],
  final:[['narrator','FINAL CHAPTER: LAST LIGHT'],['hollis','Eight districts. Overwatch is in the air. Kessler Stadium, everyone we have.'],
    ['okonkwo','Whatever happens out there, Commander... thank you for keeping us alive this long.']],
  end_cure:[['overwatch','Pine Street, Overwatch-6. Wheels up. Is that cargo what we think it is?'],
    ['okonkwo','The Halvern Antiviral. Three hundred doses, and the formula to make millions.'],
    ['narrator','The helicopter climbed out over the burning city. Behind it, Halvern was still dead. Ahead, for the first time, there was a cure.'],
    ['narrator','THE END. Thank you for playing Deadzone Command.']],
  end_plain:[['overwatch','Pine Street, Overwatch-6. Wheels up. Good work down there.'],
    ['hollis',"We made it, Commander. Not everyone. But we made it."],
    ['narrator','The helicopter climbed out over the burning city. There was no cure, not yet. But the people of Pine Street were alive to keep looking.'],
    ['narrator','THE END. Research the Halvern Antiviral before the last mission for the other ending.']],
};
function storyPanel(){
  const next=STORY.find(s=>!G.story.done[s.id]);
  let h=`<h3 class="sec">Story</h3>`;
  if(G.won) return h+`<p class="muted">The campaign is complete.</p>`;
  if(next) h+=`<p><b>Chapter ${next.ch}: ${next.title}</b><br><span class="muted">${next.unlock()?'Available on the City map.':next.id==='samples'?`Hold 2 districts to continue (${sectorsHeld()} now).`:next.id==='sparks'?`Hold 3 districts to continue (${sectorsHeld()} now).`:`Hold 5 districts to continue (${sectorsHeld()} now).`}</span></p>`;
  else h+=`<p><b>Final chapter: Last Light</b><br><span class="muted">${sectorsHeld()>=WIN_REQ?'The evacuation is on the City map.':`Hold ${WIN_REQ} districts at once (${sectorsHeld()} now).`}</span></p>`;
  h+=`<div class="row" style="gap:6px">${Object.keys(G.story.seen).filter(k=>SCENES[k]&&!k.startsWith('end')&&!k.startsWith('boss')&&!k.startsWith('news_end')).map(k=>`<button data-replay="${k}">${k.startsWith('news')?'News: '+({news_outbreak:'Outbreak',news_quarantine:'Quarantine',news_spread:'Spread',news_samples:'Survivors',news_national:'Emergency',news_cure:'Cure'})[k]:k==='intro'?'Prologue':k==='final'?'Last Light':'Ch. '+(STORY.findIndex(s=>s.id===k)+2)}</button>`).join('')}</div>`;
  return h;
}
function storyMissions(th){
  const out=[];
  const s=STORY.find(x=>!G.story.done[x.id]&&x.unlock());
  if(s){ out.push({id:G.nextId++, story:s.id, type:s.type, diff:clamp(th+s.bonus,1,8), loc:s.loc, kind:s.kind, op:s.op, mx:0.15+R()*0.7, my:0.15+R()*0.7,
      reward:s.type==='scavenge'?Math.round(2*20*(1+0.22*(th-1))):s.type==='clear'?60+15*th:undefined, civs:s.npc?1:undefined}); }
  return out;
}
/* ---------- dialogue scenes: SNES text box with portrait + typewriter ---------- */
function showScene(id,done){
  const lines=SCENES[id]; if(!lines){ done&&done(); return; }
  G.story.seen[id]=true; save();
  let i=0, shown=0, timer=null; const nw=NEWS[id]; let tvOn=!!nw;
  $('#mbox').className='mbox'; $('#mbox').innerHTML=`<div class="scene">${nw?'<canvas id="newsTV" class="pix" width="240" height="135"></canvas>':''}<div class="face"><canvas id="scenePortrait" class="pix" width="46" height="50"></canvas></div><div class="scenebody"><div id="sceneName" class="scenename"></div><div id="sceneText" class="scenetext"></div></div></div><div class="spread" style="margin-top:14px"><button id="sceneSkip">Skip</button><button class="primary" id="sceneNext">Next</button></div>`;
  $('#mbox').classList.add('scenebox'); $('#mbox').classList.toggle('newsbox',!!nw); $('#modal').hidden=false;
  if(nw){ const tv=$('#newsTV').getContext('2d'); tv.imageSmoothingEnabled=false; const tvLoop=()=>{ if(!tvOn) return; try{ drawNewsTV(tv,nw,performance.now()/1000); }catch(e){} requestAnimationFrame(tvLoop); }; requestAnimationFrame(tvLoop); }
  const finish=()=>{ tvOn=false; $('#mbox').classList.remove('newsbox'); clearInterval(timer); document.removeEventListener('keydown',key,true); $('#mbox').classList.remove('scenebox'); hideModal(); done&&done(); };
  const render=()=>{
    const [who,text]=lines[i], c=CAST[who]||CAST.narrator;
    $('#sceneName').textContent=who==='news'?(nw.anchor||'Emergency Broadcast System'):c.name; const narr=who==='narrator'||who==='news';
    $('#sceneText').classList.toggle('narr',narr); $('.scene').classList.toggle('noportrait',narr);
    const pc=$('#scenePortrait'), g=pc.getContext('2d'); g.imageSmoothingEnabled=false; clearInterval(pc._anim);
    const paint=()=>{ if(!pc.isConnected){ clearInterval(pc._anim); return; } g.clearRect(0,0,46,50); if(c.radio) S(g,'p_radio',23,42); else if(c.look!=null){ SC(g,'shadow',23,46,1.3); uiSprite(g,{look:c.look,civ:!!c.civ,weapon:c.cls==='heavy'?'lmg':'rifle'},23,47,Math.floor(performance.now()/330)%4,2); } }; paint(); pc._anim=setInterval(paint,110);
    shown=0; clearInterval(timer);
    const tx=$('#sceneText'); timer=setInterval(()=>{ if(!tx.isConnected||$('#modal').hidden){ clearInterval(timer); timer=null; return; } shown+=2; tx.textContent=text.slice(0,shown); if(shown%6===0) SFX.tone(1200+Math.random()*200,900,0.02,0.02,'square'); if(shown>=text.length){ clearInterval(timer); timer=null; } },22);
  };
  const next=()=>{ const text=lines[i][1]; if(timer){ clearInterval(timer); timer=null; $('#sceneText').textContent=text; return; } i++; if(i>=lines.length) finish(); else render(); };
  const key=e=>{ if(e.key==='Enter'||e.key===' '||e.key==='z'||e.key==='Z'){ e.preventDefault(); e.stopPropagation(); next(); } if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); finish(); } };
  document.addEventListener('keydown',key,true);
  $('#sceneNext').onclick=e=>{ e.stopPropagation(); next(); }; $('#sceneSkip').onclick=e=>{ e.stopPropagation(); finish(); };
  $('#mbox').onclick=e=>{ if(e.target.closest('button')) return; next(); };
  render();
}
function runPendingScenes(){ if(!G||!G.story.pending.length||!$('#modal').hidden) return; const id=G.story.pending.shift(); save(); showScene(id,()=>{ renderBase(); runPendingScenes(); }); }

