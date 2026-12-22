/* ================= END MISSION ================= */
function endMission(result){
  T.over=true; T.busy=true;
  const m=T.m, ps=T.units.filter(u=>u.side==='p'&&!u.vehicle);
  const secured=result==='cleared'||result==='held';
  const anySurvivor=ps.some(u=>u.evac||(secured&&!u.dead&&!u.downed));
  for(const u of ps){
    if(u.dead) u.fate='KIA';
    else if(u.evac||(secured&&!u.downed)) u.fate='OK';
    else if(u.downed&&(u.stable||secured)&&anySurvivor) u.fate='RECOVERED';
    else u.fate='KIA';
  }
  let success=false, supplies=0; const items=[]; const lines=[];
  if(m.type==='scavenge'){ success=anySurvivor&&T.caches.some(c=>c.taken)&&(m.story!=='samples'||!!T.gotSpecial); if(anySurvivor){ supplies+=T.loot; items.push(...T.lootItems); } }
  if(m.type==='rescue'){ const saved=ps.filter(u=>u.recruit&&u.fate!=='KIA').length; success=saved>0; supplies+=saved*20; if(m.story) success=ps.some(u=>u.npc&&u.fate!=='KIA'); }
  if(m.type==='clear'){ success=secured; if(success) supplies+=m.reward; }
  if(m.type==='purge'){ success=anySurvivor&&!T.units.some(u=>u.type==='nest'&&!u.dead); if(success) supplies+=m.reward; }
  if(m.type==='defend'&&m.defense!=null){ success=result==='held'||result==='cleared'; if(success) supplies+=m.reward; }
  else if(m.type==='defend'){ const civs=T.units.filter(u=>u.shelter&&!u.dead); success=result==='held'&&civs.length>0; if(success){ supplies+=m.reward; for(const c of civs){ c.side='p'; c.recruit=true; c.fate='OK'; ps.push(c); } } }
  if(m.type!=='scavenge'&&anySurvivor) items.push(...T.lootItems);
  if(T.bounty&&anySurvivor) supplies+=T.bounty;
  const bonusHit=T.bonus&&anySurvivor&&success&&bonusOk(); if(bonusHit) supplies+=T.bonus.pay;
  if(hasMod('infested')&&supplies) supplies=Math.round(supplies*1.3);
  if(m.type==='final'){ success=ps.some(u=>u.evac)&&T.turn>8; }
  const nKIA=ps.filter(u=>u.fate==='KIA'&&!u.recruit).length, nDown=T.stats.downs;
  const pts=(success?4:0)+(nKIA?-nKIA:2)+(nDown?0:1)+(T.bonus&&success&&bonusOk()?2:0)+(T.stats.kills>=8+m.diff?1:0), grade=!success?(anySurvivor?'D':'F'):pts>=9?'S':pts>=7?'A':pts>=5?'B':'C';
  const report=[], memo=[];
  for(const u of ps){
    const s=u.sol;
    if(u.fate==='KIA'){
      if(!u.recruit){ G.roster=G.roster.filter(x=>x.id!==s.id); const fe={name:sName(s),nick:s.nick,cls:CLASSES[s.cls].name,kills:s.kills+u.kills,missions:s.missions,day:G.day,joined:s.joined,loc:m.loc,bio:s.bio,trait:s.trait,lastWords:u.lastWords,epitaph:pick(EPITAPHS),look:lookOf(s)}; G.fallen.push(fe); memo.push(fe); }
      report.push({u,txt:u.recruit?'Lost before reaching safety':'Killed in action'+(u.lastWords?` · "${esc(u.lastWords)}"`:''),cls:'bad'}); continue;
    }
    if(u.npc){ report.push({u,txt:'<b style="color:var(--gold)">joins the outpost staff</b>',cls:'good'}); continue; }
    if(u.recruit){ if(G.roster.length<rosterMax()){ G.roster.push(s); } else { report.push({u,txt:'Barracks full — they move on',cls:''}); continue; } }
    s.missions++; s.kills+=u.kills; const gain=u.xpGain+1+(success?1:0); s.xp+=gain;
    const oldRank=s.rank; while(s.rank<6&&s.xp>=RANK_XP[s.rank+1]){ s.rank++; if(s.cls==='rookie'&&s.rank>=1) s.pendingClass=true; s.perkPts=(s.perkPts||0)+1; if(!s.nick) s.nick=pick(NICKS2); s.notes=s.notes||[]; s.notes.push(`Day ${G.day}: promoted to ${RANKS[s.rank]}.`); }
    if(u.kills>=5){ s.notes=s.notes||[]; s.notes.push(`Day ${G.day}: ${u.kills} kills at ${m.loc}.`); }
    const missing=u.fate==='RECOVERED'?u.maxHp:u.maxHp-u.hp;
    s.wounded=missing>0?Math.ceil(missing*0.7)+(u.fate==='RECOVERED'?2:0):0; if(u.infected&&s.wounded<3) s.wounded=3;
    let txt=`+${gain} XP · ${u.kills} kill${u.kills===1?'':'s'}`;
    if(s.rank>oldRank) txt+=` · <b style="color:var(--gold)">promoted to ${RANKS[s.rank]}</b>`;
    if(u.recruit) txt+=' · <b style="color:var(--good)">joins the outpost</b>';
    if(s.wounded) txt+=` · wounded ${s.wounded} days`;
    if(u.fate==='RECOVERED') txt+=' · carried out';
    report.push({u,txt,cls:s.wounded?'':'good'});
  }
  { const alive=ps.filter(u=>u.fate!=='KIA'&&!u.recruit).map(u=>u.sol); for(const a of alive){ a.bonds=a.bonds||{}; for(const b of alive) if(a!==b) a.bonds[b.id]=(a.bonds[b.id]||0)+1; if(T.bossKilled){ a.notes=a.notes||[]; a.notes.push(`Day ${G.day}: helped kill ${ZOMBIES[T.boss.type].name}.`); } } }
  if(T.rig&&T.rig.dead) G.rig={repair:3};
  for(const it of items) G.stock[it]=(G.stock[it]||0)+1;
  G.supplies+=supplies; G.missionsDone++; if(success) G.missionsWon++;
  if(m.type==='final'&&success){ G.won=true; G.story.pending.push(hasRes('serum')?'end_cure':'end_plain', hasRes('serum')?'news_end_cure':'news_end_plain'); }
  if(T.bossKilled){ supplies+=60; G.supplies+=60; items.push(pick(['frag','medkit','riot','scope']),pick(['shotgun','smg','vest','molotov'])); for(const it of items.slice(-2)) G.stock[it]=(G.stock[it]||0)+1; }
  if(m.story&&success){ G.story.done[m.story]=true; G.story.flags[m.story]=true; G.story.pending.push(m.story); const nws={okonkwo:'news_quarantine',samples:'news_samples',sparks:'news_national'}[m.story]; if(nws) G.story.pending.push(nws); }
  let freed=null, fell=null, worn=null;
  if(m.sector!=null&&G.map){ const S=sec(m.sector);
    if(m.defense!=null){ if(success){ S.warn=null; S.calm=2; garrisonOf(S.id).forEach(x=>x.xp+=1); } else { S.owner='z'; S.inf=3; S.warn=null; garrisonOf(S.id).forEach(x=>{ x.post=null; }); fell=S; } }
    else if(m.type!=='final'&&(result==='cleared'||(result==='held'&&success))&&S.owner==='z'){ if(S.inf>2){ S.inf-=2; worn=S; } else { S.owner='p'; S.inf=0; S.warn=null; S.calm=2; freed=S; G.pendingGarrison=S.id; } }
    else if(success&&S.owner==='z'&&S.inf>1){ S.inf--; worn=S; }
  }
  const notes=advanceDay(1);
  G.ui.selMission=null; G.ui.squad=[]; if(freed) G.ui.selSector=freed.id;
  save();
  const title=m.type==='final'&&success?'Evacuation complete':success?'Mission accomplished':result==='wiped'?'Squad lost':'Mission failed';
  const col=success?'var(--good)':'var(--bad)';
  let h=`<div class="spread"><div><h2 style="color:${col};font-size:32px">${title}</h2><p class="muted">${esc(m.op)} · ${esc(m.loc)}<br>${T.turn} turn${T.turn>1?'s':''} · ${T.stats.kills} infected killed · ${T.stats.crit} critical</p>${T.bonus?`<p class="${bonusHit?'good':'muted'}">Bonus: ${esc(bonusText())}. ${bonusHit?`Done, +${T.bonus.pay} supplies`:'Missed'}</p>`:''}</div><div class="rate" style="${success?'':'color:var(--bad)'}">${grade}</div></div>`;
  if(m.type==='final'&&success){ const out=ps.filter(u=>u.evac).length; h+=`<p>The rotor wash flattens the weeds as ${out} survivor${out>1?'s':''} pile aboard. Below, the city fills the streets with the dead. You made it out.</p><p class="muted">Campaign won on day ${G.day} · ${G.missionsDone} missions · ${G.fallen.length} fallen.</p>`; }
  h+=`<div style="margin:8px 0">`;
  for(const r of report) h+=`<div class="fate">${face(r.u.sol)}<b>${esc(sName(r.u.sol))}</b><span class="${r.cls==='bad'?'':'muted'}" style="${r.cls==='bad'?'color:var(--bad)':''};text-align:right">${r.txt}</span></div>`;
  h+=`</div>`;
  if(supplies||items.length) h+=`<p>Recovered: <b style="color:var(--gold)">${supplies} supplies</b>${items.length?` · ${items.map(gearName).join(', ')}`:''}</p>`;
  else if(m.type==='scavenge'&&T.loot&&!anySurvivor) h+=`<p class="muted">The supplies were lost with the squad.</p>`;
  if(T.bossKilled) h+=`<p><b style="color:#ff8a6a">Boss killed!</b> +60 supplies and extra gear.</p>`;
  if(freed) h+=`<p style="color:#8ad0ff;font-size:17px"><b>District liberated: ${esc(freed.name)}</b><br><span class="muted">It now sends supplies every day${SBONUS[freed.kind]?` and gives you ${SBONUS[freed.kind].name}: ${esc(SBONUS[freed.kind].desc.replace(/\.$/,''))}`:''}. Next you can station a garrison there.</span></p>`;
  if(fell) h+=`<p style="color:var(--bad)"><b>${esc(fell.name)} has fallen.</b> <span class="muted">The dead hold it again. Liberate it to win it back.</span></p>`;
  if(worn) h+=`<p class="muted">The infestation in ${esc(worn.name)} drops to ${worn.inf}/5. Clear the map once it's at 2 or less to liberate it.</p>`;
  if(T.rig&&T.rig.dead) h+=`<p style="color:var(--bad)">The Rig was destroyed. Sparks needs 3 days to rebuild it.</p>`;
  if(T.bounty&&anySurvivor) h+=`<p class="muted">Bounty: +${T.bounty} supplies.</p>`;
  if(notes.length) h+=`<p class="muted" style="font-size:14px">${notes.map(esc).join('<br>')}</p>`;
  T.result={result,success,kia:nKIA,downs:nDown,supplies,grade};
  if(FAST) return;
  setTimeout(()=>{
    showBanner(freed?'District liberated':fell?'District lost':success?'Mission complete':'Mission failed',success||freed?'go':'bad'); jingle(success);
    setTimeout(()=>{
      const btns=[{label:'Return to outpost',primary:true,fn:()=>{hideModal(); T=null; if(memo.length){ G.pendingMemo=[...memo,...(G.pendingMemo||[])]; save(); } renderBase();}}];
      if(G.won) btns.push({label:'New campaign',fn:()=>{hideModal(); T=null; newCampaign(); renderBase();}});
      showModal(h,btns);
    },900);
  },400);
}

