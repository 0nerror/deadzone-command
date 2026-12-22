/* ================= HUD: crisp HTML panels over the battlefield canvas ================= */
const el=id=>document.getElementById(id);
function setH(e,html){ if(e._h!==html){ e._h=html; e.innerHTML=html; paintSprs(e); return true; } return false; }
/* sprite canvases inside HTML: data-s = atlas sprite, data-u = soldier (look,civ,weapon,facing) */
function ico(n,k){ const f=ATLAS_MAP[n]; if(!f) return ''; k=k||2; return `<canvas class="spr" data-s="${n}" width="${f[2]}" height="${f[3]}" style="width:${f[2]*k}px;height:${f[3]*k}px"></canvas>`; }
function face(s,anim,d){ const look=lookOf(s); return `<canvas class="spr" data-u="${look},${s.civ||look===5||look===6?1:0},${s.weapon||'rifle'},${d==null?2:d}" ${anim?'data-anim="1"':''} width="40" height="44"></canvas>`; }
function zface(type,k){ const f=ATLAS_MAP[`z${type}_2_0`]; return ico(f?`z${type}_2_0`:'nest_0',k||2); }
function paintSpr(c,fr){ if(!ATL.ok) return; const g=c.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,c.width,c.height);
  if(c.dataset.s){ const f=ATLAS_MAP[c.dataset.s]; if(f) g.drawImage(ATL,f[0],f[1],f[2],f[3],0,0,f[2],f[3]); return; }
  if(c.dataset.u){ const [l,civ,w,d]=c.dataset.u.split(','); SC(g,'shadow',20,40,1.2); uiSprite(g,{look:+l,civ:+civ,weapon:w},20,41,fr||0,+d); } }
function paintSprs(root){ if(!root||!root.querySelectorAll) return; root.querySelectorAll('canvas.spr').forEach(c=>paintSpr(c,0)); }
setInterval(()=>{ if(document.hidden) return; const f=Math.floor(performance.now()/300)%4; document.querySelectorAll('canvas.spr[data-anim]').forEach(c=>paintSpr(c,f)); },150);
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!el('modal').hidden){ const b=el('mbox').querySelector('[data-esc]'); if(b) b.click(); } });

function openTac(){ el('base').hidden=true; el('title').hidden=true; el('hud').hidden=false; el('tac').hidden=false; el('hDeath').hidden=true; el('hBanner').className=''; ['hSay','hObj','hTurn','hSquad','hUnit','hActs','hOrd','hLog','hBoss'].forEach(i=>{ el(i)._h=null; }); fitCanvas(); }
function measureHUD(){ const I=VIEW.ins, tac=el('tac'); if(!tac||tac.hidden||!T||T.attract){ I.t=I.b=I.l=I.r=0; return; } const k=VIEW.dpr/WZ, bot=el('hBot').offsetHeight||110; el('hud').style.setProperty('--botH',bot+'px');
  const narrow=innerWidth<=700, sq=el('hSquad'); I.t=Math.round((narrow?84:64)*k); I.b=Math.round((bot+(narrow&&!T.siege?56:0))*k); I.l=narrow||T.siege?0:Math.round((sq.offsetWidth+16)*k); I.r=0; }

function updateHUD(){ if(!T||T.attract) return; const u=selUnit(); T.uiActs=T.siege?[]:u?getActions(u):[]; T.menuItems=T.uiActs; T.endArm=false; T.hudT=0; }
const ACT_IC=(a,u)=>a.id==='shoot'?(u.vehicle?'a_suppress':'g_'+u.sol.weapon):a.id==='item'?'g_'+u.sol.item:'a_'+a.id;
let toastT=0;
function toast(s,ms){ const e=el('hToast'); e.textContent=s; e.hidden=false; e.style.opacity=1; toastT=performance.now()+(ms||2600); }
function showBanner(text,tone,sub){ if(FAST||!T||T.attract) return; const e=el('hBanner'); const hex=tone&&tone[0]==='#'; e.className=''; e.querySelector('b').textContent=text; e.querySelector('b').style.color=hex?tone:''; e.querySelector('span').textContent=sub||''; void e.offsetWidth; e.className='show '+(hex?'':tone||'go'); }
function showDeath(t){ const s=t.sol, e=el('hDeath'); setH(e,`<div class="c"><canvas class="spr" id="dcv" width="64" height="56"></canvas><div><h2>${esc(s.first)} ${s.nick?`"${esc(s.nick)}" `:''}${esc(s.last)}</h2><div class="k">Killed in action</div><div class="muted">${RANKS[s.rank]} · ${CLASSES[s.cls].name} · ${s.missions} missions · ${s.kills+(t.kills||0)} kills</div>${t.lastWords?`<q>${esc(t.lastWords)}</q>`:''}</div></div>`); e._h=null; e.hidden=false;
  const c=el('dcv'), g=c.getContext('2d'), t0=performance.now(); g.imageSmoothingEnabled=false; const step=()=>{ if(e.hidden||!c.isConnected) return; const f=Math.min(4,Math.floor((performance.now()-t0-400)/170)); g.clearRect(0,0,64,56); if(f<0){ SC(g,'shadow',42,45,1.4); uiSprite(g,s,42,46,15,2); } else { SC(g,'shadow',42-f*3,46,1.4+f*.25); S(g,`die${LB(lookOf(s))}_0_${f}`,44+Math.min(3,f)*3.34|0,45,LV(lookOf(s))); } requestAnimationFrame(step); }; step(); }
function hideDeath(){ el('hDeath').hidden=true; }

function squadCards(){
  const L=T.units.filter(u=>u.side==='p'&&!u.struct&&!(u.recruit&&u.dead));
  return L.map(u=>{ const gone=u.dead||u.evac, st=u.dead?'Killed':u.evac?'Evacuated':u.downed?(u.stable?'Stable':`Bleeding: ${u.downed}`):u.infected?'Infected':u.shaken?'Shaken':u.vengeful?'Vengeful':u.overwatch?'Overwatch':u.hunker?'Hunkered':'';
    return `<button class="sc ${u.uid===T.sel?'on':''} ${gone||(!u.ap&&T.phase==='player')?'done':''}" data-sel="${u.uid}">${u.vehicle?`<canvas class="spr" data-s="a_ram" width="24" height="16" style="width:40px;height:27px"></canvas>`:face(u.sol)}<span class="i"><span class="n" style="display:block;color:${CLASSES[u.sol.cls].color}">${esc(u.vehicle?'The Rig':u.sol.nick||u.sol.last)}</span><span class="bar" style="display:block"><i style="width:${Math.max(0,u.hp/u.maxHp*100)}%;${u.hp/u.maxHp<.4?'background:var(--bad)':''}"></i></span><span class="pips">${gone||u.downed?'':[0,1].map(i=>`<i class="${u.ap>i?'f':''}"></i>`).join('')+(u.ap>2?'<i class="f"></i>':'')}${st?`<span class="st" style="${u.dead||u.downed?'color:#ff8a7c':u.infected?'color:#a8f048':''}">${st}</span>`:''}</span></span></button>`; }).join('');
}
function aimPanel(u){
  const k=T.tact.kind, back=`<button data-h="back">Back</button>`;
  if(T.mode==='area'){ const n={rocket:'Rocket',frag:'Frag grenade',molotov:'Molotov',thermite:'Thermite',decoy:'Decoy',launcher:'Grenade',flamer:'Flamethrower'}[k]; return `<div id="hAim" class="pn" style="display:flex">${ico(k==='decoy'?'a_decoy':k==='rocket'?'a_rocket':k==='launcher'||k==='flamer'?'g_'+u.sol.weapon:'g_'+k,3)}<div><b>${n}</b><div class="muted">${T.areaPrev?'Tap again or press Throw':'Choose a tile inside the orange circle'}</div></div><div class="go">${T.areaPrev?'<button class="primary" data-h="throw">Throw</button>':''}${back}</div></div>`; }
  if(T.mode==='ally') return `<div id="hAim" class="pn" style="display:flex"><div><b>${{medkit:'Medkit',triage:'Triage',stabilize:'Stabilize',adrenal:'Adrenaline'}[k]}</b><div class="muted">Choose who gets it</div></div><div class="go">${T.targets.map(a=>`<button data-ally="${a.uid}">${esc(a===u?'Self':a.sol.nick||a.sol.last)} ${a.hp}/${a.maxHp}</button>`).join('')}${back}</div></div>`;
  const t=T.target; if(!t) return '';
  const Z=ZOMBIES[t.type], melee=['knife','machete','ram','chainsaw'].includes(k), util=k==='mark'||k==='suppress'; const c=melee||util?null:calcShot(u,t,shotOpts(k)), hit=hitFor(u,t,k);
  const md={knife:[2+Math.floor(u.sol.rank/2),3+Math.floor(u.sol.rank/2)],machete:[4,6],ram:[4,6],chainsaw:[6,8]}[k]; const dm=c?c.dmg:md; const arm=Z.armor||0;
  const col=hit>=70?'var(--good)':hit>=40?'var(--gold)':'#ff8a7c';
  return `<div id="hAim" class="pn"><div class="who">${zface(t.type,2)}<div><b style="font:400 23px/1 var(--display)">${Z.name}</b><div class="bar" style="width:92px;margin:5px 0"><i style="width:${t.hp/t.maxHp*100}%;background:var(--bad)"></i></div><div class="muted">${t.hp}/${t.maxHp} HP${arm?` · armor ${arm}`:''}</div></div></div>
   <div class="pct" style="color:${col}">${util?'✓':hit+'%'}<small>${util?ABIL[k].name:`${Math.max(1,dm[0]-arm)}–${Math.max(1,dm[1]-arm)} dmg${c?` · ${c.crit}% crit`:''}`}</small></div>
   ${c?`<table>${c.rows.map(([l,v])=>`<tr><td>${l}</td><td class="${v<0?'bad':''}">${v>0&&l!=='Aim'&&l!=='Turret'?'+':''}${v}</td></tr>`).join('')}</table>`:util?`<div style="max-width:220px" class="muted">${ABIL[k].desc}</div>`:'<div class="muted">Silent. A kill refunds an action.</div>'}
   <div class="aimw">${k==='shoot'&&!u.vehicle?`<div class="aims">${Object.keys(AIMS).map(a=>`<button data-aim="${a}" class="${(T.aim||'body')===a?'on':''}" title="${AIMS[a].desc}">${AIMS[a].name}</button>`).join('')}</div>`:''}<div class="go">${T.targets.length>1?'<button data-h="prev" aria-label="Previous target">◀</button><button data-h="next" aria-label="Next target">▶</button>':''}<button class="primary" data-h="fire">${melee?'Strike':util?'Go':'Fire'}</button>${back}</div></div></div>`;
}
function renderHUD(now){
  const p=performance.now(); if(toastT&&p>toastT){ el('hToast').style.opacity=0; if(p>toastT+350){ el('hToast').hidden=true; toastT=0; } }
  sayFollow(); tipFollow(); if(T.hudT&&p-T.hudT<110) return; T.hudT=p;
  const m=T.m, u=selUnit();
  if(T.logSeen!==T.log[0]){ if(T.logSeen!==undefined&&T.log[0]&&!T.over) toast(T.log[0],Math.min(5200,1800+T.log[0].length*28)); T.logSeen=T.log[0]||null; }
  setH(el('hObj'),`<b>${esc(m.loc)}</b><div class="o">${esc(objectiveShort())}</div>${T.bonus&&!T.siege?`<div class="b ${bonusOk()?'good':bonusDead()?'muted':'gold'}" ${bonusDead()?'style="text-decoration:line-through"':''}>Bonus: ${esc(bonusText())}, +${T.bonus.pay}</div>`:''}`);
  setH(el('hLog'),T.log.slice(0,18).map(l=>`<div>${esc(l)}</div>`).join('')); el('hLog').hidden=!T.logOpen;
  if(T.siege){ siegeHUD(); return finishHUD(); }
  const seen=T.units.filter(z=>z.side==='z'&&!z.dead&&visible(z)).length;
  setH(el('hTurn'),`<div><b>${T.turn}</b>turn</div><div><b class="${seen?'bad':''}">${seen}</b>in sight</div>${isFinite(T.horde)?`<div><b class="${T.horde<=1?'bad':''}">${Math.max(0,T.horde)}</b>to horde</div>`:''}${T.tod!=='day'?`<div>${TODS[T.tod].name}${(m.mods||[]).filter(k=>MODS[k]&&k!=='night').map(k=>'<br>'+MODS[k].name).join('')}</div>`:''}`);
  const b=T.boss; el('hBoss').hidden=!(b&&T.bossSeen&&!b.dead); if(b&&T.bossSeen) setH(el('hBoss'),`<b>${ZOMBIES[b.type].name}</b><div class="bar"><i style="width:${Math.max(0,b.hp/b.maxHp*100)}%"></i></div>`);
  el('hSquad').hidden=false; setH(el('hSquad'),squadCards());
  const act=T.phase==='player'&&!T.busy&&!T.over, aiming=act&&u&&(T.mode!=='move')&&T.tact;
  el('hBot').className=aiming?'aim':'';
  setH(el('hUnit'),u&&!u.dead?`${u.vehicle?ico('a_ram',2):face(u.sol)}<div style="min-width:0"><div class="n">${esc(u.vehicle?'The Rig':u.sol.first+' '+u.sol.last)}</div><div class="muted">${u.vehicle?'Armored truck':RANKS[u.sol.rank]+' · '+CLASSES[u.sol.cls].name}</div><div>${u.hp}/${u.maxHp} HP · ${u.vehicle?'':u.ammo+'/'+clipOf(u.sol.weapon)+' rounds'}</div></div>`:'');
  el('hUnit').hidden=!!aiming||!u;
  if(aiming){ el('hOrd').hidden=true; setH(el('hActs'),aimPanel(u)); }
  else { el('hOrd').hidden=false;
    setH(el('hOrd'),`<span class="lbl">Resolve</span><span class="pips" style="margin:0">${[0,1,2,3,4,5].map(i=>`<i class="${T.resolve>i?'f':''}" style="${T.resolve>i?'background:var(--gold)':''}"></i>`).join('')}</span>${Object.keys(ORDERS).map(k=>`<button data-ord="${k}" title="${ORDERS[k].desc}" class="${orderOk(k)?'ok':''}" ${orderOk(k)?'':'disabled'}>${ORDERS[k].name} ${ORDERS[k].cost}</button>`).join('')}`);
    const A=u&&!u.dead&&!u.evac?T.uiActs:[]; setH(el('hActs'),A.map((a,i)=>`<button class="ab ${act&&a.ok?'':'no'} ${a.id==='evac'&&a.ok?'hot':''} ${T.kb&&T.focus!=='map'&&i===(T.menuIdx||0)?'kb':''}" data-act="${i}" title="${esc(a.tip||a.why||a.sub)}"><span class="k">${(i+1)%10}</span><span class="ic">${ico(ACT_IC(a,u),2)}</span><span>${esc(a.label)}</span><span class="s">${esc(a.sub)}</span></button>`).join('')); }
  const left=activePlayers().filter(v=>v.ap>0).length; const E=el('hEnd'); E.hidden=false; E.className=T.phase!=='player'?'wait':T.endArm?'arm':''; setH(E,T.phase!=='player'?'Enemy turn':T.endArm?'Sure?<small>press again</small>':`End turn<small>${left?left+' can act':'all done'}</small>`);
  finishHUD();
}
function finishHUD(){ const h=el('hBot').offsetHeight, k=h+'/'+el('hSquad').offsetWidth; if(T.botH!==k){ const first=!T.botH; T.botH=k; measureHUD(); if(T.cam){ const u=T.siege?null:selUnit()||T.units[0]; if(first&&u){ camCenter(u.x,u.y,true); T.cam.x=T.cam.tx; T.cam.y=T.cam.ty; } else camClampV(T.cam); } } }
function tipFollow(){ const e=el('hTip'); let s=null; if(T.mouse&&T.hover&&!T.over&&!T.busy) s=tileTip(T.hover[0],T.hover[1],selUnit()); if(!s){ e.hidden=true; return; } if(e.textContent!==s) e.textContent=s; e.hidden=false; const w=e.offsetWidth; e.style.transform=`translate(${Math.min(innerWidth-w-8,T.mouse.x+16)}px,${Math.max(8,T.mouse.y-40)}px)`; }
function sayFollow(){ const box=el('hSay'), now=performance.now(), L=[]; for(const v of T.units){ if(!v.say) continue; if(now-v.say.t0>2800||v.evac){ v.say=null; continue; } L.push(v); }
  setH(box,L.map(v=>`<span>${esc(v.say.text)}</span>`).join('')); L.forEach((v,i)=>{ const c=box.children[i]; if(!c) return; const k=WZ/VIEW.dpr, x=(v.rx*AT+8-T.cam.x)*k, y=(v.ry*AT-28-T.cam.y)*k; c.style.transform=`translate(${clamp(x,96,innerWidth-96).toFixed(1)}px,${Math.max(60,y).toFixed(1)}px) translate(-50%,-100%)`; }); }
function pressEnd(){ if(!T||T.siege||T.busy||T.phase!=='player'||T.over) return; if(T.mode!=='move') cancelMode(); if(!T.endArm&&activePlayers().some(u=>u.ap>0)){ T.endArm=true; T.hudT=0; const me=T; setTimeout(()=>{ if(T===me){ T.endArm=false; } },2600); return; } T.endArm=false; endTurn(); }
function menuFire(a){ if(!a||T.busy) return; if(!a.ok){ toast(a.why||'Not available',1800); SFX.tone(220,120,0.12,0.06,'square'); return; } if(T.mode!=='move') cancelMode(); startAction(a.id); T.hudT=0; }
function settingsRows(){ return `<div class="row"><button data-set="music">Music: ${MUSIC.on?'on':'off'}</button><button data-set="sound">Sound: ${SFX.on?'on':'off'}</button><button data-set="speed">Animations: ${SPD<=1?'slow':SPD<1.7?'normal':SPD<2.6?'fast':'fastest'}</button><button data-set="crt">Scanlines: ${CRT?'on':'off'}</button></div>`; }
function applySetting(k){ if(k==='music') musicToggle(); if(k==='sound'){ SFX.on=!SFX.on; setPref('dz-sound',SFX.on?1:0); } if(k==='speed'){ SPD=SPD<=1?1.35:SPD<1.7?2.2:SPD<2.6?3.2:1; setPref('dz-speed',SPD); } if(k==='crt'){ CRT=!CRT; setPref('dz-crt',CRT?1:0); } SFX.click(); }
SFX.on=pref('dz-sound','1')!=='0';
function pauseMenu(){ const sp=T&&T.siege?T.siege.speed:0; if(sp) T.siege.paused=true;
  showModal(`<h2>Paused</h2><p class="muted" style="margin:6px 0 14px">Tap a tile to move and a zombie to aim. Drag to look around, pinch or scroll to zoom. Keys: 1–9 actions, Tab next soldier, E end turn, WASD camera.</p>${settingsRows()}`,[{label:'Resume',primary:true,esc:true,fn:()=>{ hideModal(); if(T&&T.siege) T.siege.paused=false; }},{label:'Quit to title',fn:()=>{ showModal('<h2>Quit this mission?</h2><p class="muted">Your autosave goes back to the outpost, before the squad deployed.</p>',[{label:'Quit',fn:()=>{ hideModal(); G=loadSave(); showTitle(); }},{label:'Keep playing',primary:true,esc:true,fn:()=>pauseMenu()}]); }}]);
  bindSettings(()=>pauseMenu()); }
function bindSettings(re){ el('mbox').querySelectorAll('[data-set]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); applySetting(b.dataset.set); re(); }); }
el('hud').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||!T) return; SFX.init(); musicStart(); const d=b.dataset; e.stopPropagation(); b.blur(); T.hudT=0;
  if(d.h==='zin') return zoomBy(1); if(d.h==='zout') return zoomBy(-1); if(d.h==='log'){ T.logOpen=!T.logOpen; return; } if(d.h==='menu') return pauseMenu();
  if(T.siege) return siegeClick(d);
  if(d.sel){ const u=T.units.find(v=>v.uid===+d.sel); if(!u||T.phase!=='player'||T.busy) return u&&camCenter(u.x,u.y,true); selectUnit(u); camCenter(u.x,u.y,true); return; }
  if(T.busy||T.phase!=='player'||T.over) return;
  if(d.h==='end') return pressEnd(); if(d.act!=null) return menuFire(T.uiActs[+d.act]); if(d.ord) return giveOrder(d.ord); if(d.aim) return setAim(d.aim);
  if(d.ally){ const a=T.targets&&T.targets.find(v=>v.uid===+d.ally); return a&&useAlly(a); }
  if(d.h==='back') return cancelMode(); if(d.h==='fire') return T.target&&confirmTarget(T.target); if(d.h==='next') return cycleTarget(1); if(d.h==='prev') return cycleTarget(-1); if(d.h==='throw'&&T.areaPrev) return useArea(T.areaPrev[0],T.areaPrev[1]); });
