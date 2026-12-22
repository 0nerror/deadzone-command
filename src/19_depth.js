/* ================= DEPTH: conditions, events, personalities, loss, the Rig ================= */
const MODS={
  night:{name:'Night',desc:'Sight 6, zombies see 5. Light only near your squad and fires.'},
  fog:{name:'Fog',desc:'Sight 5 for your squad, 4 for zombies.'},
  rain:{name:'Downpour',desc:'-10 aim for everyone. Gunfire makes half the noise.'},
  infested:{name:'Infested',desc:'Two extra packs. +30% supplies at the end.'},
  surge:{name:'Horde Surge',desc:'The horde arrives every 3 turns.'},
  bounty:{name:'Bounty',desc:'+4 supplies for every kill.'},
  rich:{name:'Supply Rich',desc:'Caches hold 50% more, and there is an extra one.'},
};
const hasMod=k=>!!(T&&T.m&&T.m.mods&&T.m.mods.includes(k));
function rollMods(type){ if(type==='final') return []; const pool=Object.keys(MODS).filter(k=>!(k==='rich'&&type!=='scavenge')); const out=[]; const r=R();
  if(r<0.55) out.push(pick(pool)); if(r<0.2){ const b=pick(pool.filter(k=>k!==out[0]&&!(['night','fog'].includes(k)&&['night','fog'].includes(out[0])))); if(b) out.push(b); } return out; }
/* ---- personality ---- */
const TRAITS={
  steady:{name:'Steady Hands',desc:'+5 aim.'}, quick:{name:'Quick',desc:'+1 mobility.'}, tough:{name:'Tough',desc:'+2 HP.'},
  lucky:{name:'Lucky',desc:'+10% critical chance.'}, brave:{name:'Brave',desc:'Never shaken when a squadmate falls.'},
  scav:{name:'Scavenger',desc:'Caches they open hold 25% more.'}, loner:{name:'Loner',desc:'+10 aim with no ally within 3 tiles.'},
  buddy:{name:'Team Player',desc:'+5 aim with an ally next to them.'}, hothead:{name:'Hothead',desc:'+15% crit, -5 aim.'},
  nightowl:{name:'Night Owl',desc:'+10 aim at night and in fog.'}, jumpy:{name:'Jumpy',desc:'-10 aim with a zombie next to them.',bad:true},
  oldwound:{name:'Old Wound',desc:'-1 HP.',bad:true},
};
const PERKS={
  deadeye:{name:'Deadeye',desc:'+10 aim.'}, fleet:{name:'Fleet Foot',desc:'+1 mobility.'}, iron:{name:'Iron Skin',desc:'+2 HP.'},
  executioner:{name:'Executioner',desc:'+20% crit against wounded infected.'}, quickdraw:{name:'Quickdraw',desc:'Reloading costs no action.'},
  sentinel:{name:'Sentinel',desc:'Overwatch fires twice.'}, fieldmed:{name:'Field Medic',desc:'+1 medkit use, medkits heal 2 more.'},
  grenadier:{name:'Grenadier',desc:'+1 use of grenades, molotovs and thermite.'}, ghost:{name:'Ghost',desc:'Zombies spot them from 3 tiles closer.'},
  bloodlust:{name:'Bloodlust',desc:'Each kill heals 1 HP.'}, secondwind:{name:'Second Wind',desc:'Once per mission, survive a killing blow with 1 HP.'},
  vengeance:{name:'Vengeance',desc:'+15% crit for the rest of a mission once a squadmate falls.'},
};
const JOBS=['paramedic','mechanic','high school teacher','line cook','cop','firefighter','nurse','truck driver','college student','bartender','electrician','bank teller','farmer','postal worker','army veteran','pastor','barista','construction worker','librarian','security guard'];
const TOWNS=['Halvern','Ashford','Port Lyle','Millbrook','Cedar Falls','Ironbridge','the east side','Riverside','Kessler Heights','Greenway'];
const NICKS2=['Doc','Ghost','Tank','Sparky','Hawk','Brick','Viper','Moose','Ace','Lucky','Patch','Torch','Shade','Rook','Mags','Dutch','Fang','Scrap','Juno','Hex','Preacher','Cookie','Bishop','Rabbit','Sarge','Tex','Wolf','Pixie','Hammer','Nails'];
const VOICES={
  gruff:{kill:['Stay down.','One less.','Next.'],miss:['Damn it.','Wasted round.'],hurt:["Just a scratch.","That all you got?"],ally:['{n}... I will make them pay.','Not {n}. Not like this.'],last:["Keep... moving...","Tell them I held the line."],evac:['Moving out.','Clear.'],start:['Eyes open. Weapons free.','Let\'s get this done.']},
  cheery:{kill:['Got one!','Bullseye!','Ha! Down you go!'],miss:['Oops!','Okay, that one was practice.'],hurt:['Ow! Ow ow ow.','I\'m okay! Mostly!'],ally:['{n}! NO!','{n}, wake up! Please!'],last:['Hey... it was fun, right...?','Don\'t be sad... okay...?'],evac:['Bye, zombies!','Home time!'],start:['We got this, team!','Smiles on, everybody!']},
  nervous:{kill:['Is it dead? Is it really dead?','Oh god. Okay. Okay.'],miss:['I can\'t hit anything!','My hands won\'t stop shaking...'],hurt:['It got me! It got me!','Am I bleeding? I\'m bleeding!'],ally:['{n}?! We have to get out of here!','Oh god, {n}...'],last:['I don\'t want to... I don\'t...','Mom...'],evac:['Thank god.','Get me out of here!'],start:['This is a bad idea.','I hate this. I hate this.']},
  cold:{kill:['Target down.','Confirmed.'],miss:['Adjusting.','Miss.'],hurt:['Hit taken. Still operational.','Minor wound.'],ally:['{n} is down. Continue the mission.','...Noted. {n} is gone.'],last:['Mission... first...','Acceptable... losses...'],evac:['Exfil complete.','Out.'],start:['Proceeding.','Standard formation.']},
  joker:{kill:['Knock knock. Nobody\'s home.','That\'s a no from me, dawg.','Brains? Not today.'],miss:['I meant to do that.','Warning shot. Very warning.'],hurt:['Rude!','Okay, now it\'s personal.'],ally:['{n}... you were supposed to tell the bad jokes after me.','Somebody\'s paying for {n}!'],last:['Guess the joke\'s... on me...','Tell {s} the punchline was... worth it...'],evac:['Elvis has left the building!','Peace out, rotters!'],start:['Who ordered the extra crispy zombies?','Another day, another apocalypse.']},
};
const EPITAPHS=['Never left anyone behind.','Held the line when it mattered.','Gave everything for Pine Street.','Laughed at the end of the world.','Walked into the dark so others could walk out.','A friend to the very end.','Fought for a city that was already gone.','Brave when no one was watching.'];
function giveIdentity(s){
  if(!s.trait) s.trait=pick(Object.keys(TRAITS)); if(!s.voice) s.voice=pick(Object.keys(VOICES));
  if(!s.bio) s.bio=`Former ${pick(JOBS)} from ${pick(TOWNS)}.`; s.perks=s.perks||[]; s.perkPts=s.perkPts||0; s.bonds=s.bonds||{}; s.notes=s.notes||[]; if(s.joined==null) s.joined=G?G.day:1;
  return s;
}
const hasP=(s,p)=>!!(s&&s.perks&&s.perks.includes(p));
const hasT=(s,t)=>!!(s&&s.trait===t);
function traitAim(s){ return (hasT(s,'steady')?5:0)-(hasT(s,'hothead')?5:0)+(hasP(s,'deadeye')?10:0); }
function traitHp(s){ return (hasT(s,'tough')?2:0)-(hasT(s,'oldwound')?1:0)+(hasP(s,'iron')?2:0); }
function traitMob(s){ return (hasT(s,'quick')?1:0)+(hasP(s,'fleet')?1:0); }
function bondLvl(a,b){ const n=(a.bonds||{})[b.id]||0; return n>=7?3:n>=4?2:n>=2?1:0; }
function situational(u,t){ // extra aim / crit from traits, perks, bonds, conditions
  const s=u.sol; let aim=0, crit=0; if(!s||u.vehicle) return {aim:hasMod('rain')?-10:0,crit:0};
  const allies=T.units.filter(v=>v!==u&&v.side==='p'&&!v.dead&&!v.evac&&!v.vehicle);
  const adjA=allies.filter(v=>cheb(v.x,v.y,u.x,u.y)<=1);
  if(hasT(s,'loner')&&!allies.some(v=>dist(v.x,v.y,u.x,u.y)<=3)) aim+=10;
  if(hasT(s,'buddy')&&adjA.length) aim+=5;
  for(const v of adjA) aim+=3*bondLvl(s,v.sol);
  if(hasT(s,'jumpy')&&T.units.some(z=>z.side==='z'&&!z.dead&&cheb(z.x,z.y,u.x,u.y)<=1)) aim-=10;
  if(hasT(s,'nightowl')&&(hasMod('night')||hasMod('fog'))) aim+=10;
  if(hasMod('rain')) aim-=10;
  if(u.shaken) aim-=10;
  if(hasT(s,'lucky')) crit+=10; if(hasT(s,'hothead')) crit+=15;
  if(hasP(s,'executioner')&&t&&t.hp<t.maxHp) crit+=20;
  if((hasP(s,'vengeance')&&T.someoneFell)||u.vengeful) crit+=15;
  return {aim,crit};
}
function bark(u,ev,extra){
  if(!u||!u.sol||u.vehicle||!u.sol.voice) return; const V=VOICES[u.sol.voice]; if(!V||!V[ev]) return;
  const line=pick(V[ev]).replace('{n}',extra||'').replace('{s}',pick(['my sister','my brother','my mom','Ruth']));
  if(FAST) return; u.say={text:line,t0:performance.now()};
}
/* ---- loss ---- */
async function fallenMoment(t,src){
  const s=t.sol; T.someoneFell=true;
  t.lastWords=pick(VOICES[s.voice||'gruff'].last).replace('{s}',pick(['my sister','my brother','my mom','Ruth']));
  if(FAST) return shakeAllies(t); camCenter(t.x,t.y,true); showDeath(t); MUSIC.jingleUntil=(MUSIC.ctx?MUSIC.ctx.currentTime:0)+3.2;
  if(MUSIC.ctx&&MUSIC.on){ const c=MUSIC.ctx.currentTime+0.05; for(const n of ['A3','C4','E4']) voice('x',nfreq(n),c,2.2,INST.pad); voice('x',nfreq('E5'),c+0.3,0.6,INST.flute); voice('x',nfreq('D5'),c+0.9,0.6,INST.flute); voice('x',nfreq('A4'),c+1.5,1.4,INST.flute); }
  await new Promise(r=>setTimeout(r,3000)); hideDeath(); shakeAllies(t);
}
function shakeAllies(t){ const s=t.sol, nm=(s.nick||s.first);
  const allies=T.units.filter(v=>v.side==='p'&&!v.dead&&!v.evac&&!v.downed&&!v.vehicle);
  let reactor=null;
  for(const v of allies){ const bl=bondLvl(v.sol,s); if(bl>0){ v.vengeful=true; reactor=reactor||v; floater(v.x,v.y,'VENGEFUL','#ff6a4a'); }
    else if(dist(v.x,v.y,t.x,t.y)<=7&&!hasT(v.sol,'brave')){ v.shaken=2; floater(v.x,v.y,'SHAKEN','#a8a4c8'); } }
  reactor=reactor||allies.sort((a,b)=>dist(a.x,a.y,t.x,t.y)-dist(b.x,b.y,t.x,t.y))[0];
  if(reactor) bark(reactor,'ally',nm);
}
/* ---- the Rig ---- */
const RIG_SOL={id:-1,first:'The',last:'Rig',cls:'rookie',rank:0,xp:0,kills:0,missions:0,hpBase:0,aim:68,mob:9,def:10,weapon:'rig',armor:'clothes',item:null,wounded:0,drills:0,fit:0,look:0,perks:[],bonds:{}};
function mkRig(x,y){ const lv=facLvl('motor'); const hp=24+(lv>=2?12:0); const u=mkUnit(RIG_SOL,x,y,'p'); u.vehicle=true; u.hp=u.maxHp=hp; u.ammo=99; u.face=0; return u; }
function rigActions(u){
  const has=u.ap>0&&T.phase==='player'&&!T.busy, noAp=T.phase!=='player'?'Not your turn':'No actions left';
  const tg=validTargets(u,'shoot'), adj=validTargets(u,'knife');
  const A=[{id:'shoot',label:'Turret',sub:'Mounted MG',ok:has&&tg.length>0,why:!has?noAp:'No targets in line of sight.'},
    {id:'ram',label:'Ram',sub:'Run them down',ok:has&&adj.length>0,why:!has?noAp:'Needs a zombie in an adjacent tile.'},
    {id:'overwatch',label:'Overwatch',sub:'Reaction fire',ok:has,why:noAp}];
  if(inEvac(u)) A.push({id:'evac',label:'Evac',sub:'Drive out',ok:has&&evacOpen(),why:!has?noAp:'Not yet.'});
  return A;
}
/* ---- in-mission events ---- */
function scheduleEvent(){ if(['final','defend'].includes(T.m.type)||R()>0.55) return; T.event={turn:rnd(3,5),kind:pick(['drop','drop','survivor','horde'])}; }
function farOutdoorTile(minD,maxD){ const ps=activePlayers(); const c=[]; for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){ if(!canEnd(x,y)) continue; const d=Math.min(...ps.map(p=>dist(p.x,p.y,x,y))); if(d>=minD&&d<=maxD) c.push([x,y]); } return c.length?pick(c):null; }
function fireEvent(){
  const ev=T.event; if(!ev||ev.done||T.turn!==ev.turn) return; ev.done=true;
  if(ev.kind==='drop'){ const p=farOutdoorTile(7,14); if(!p) return; const legendary=R()<0.45?pick(Object.keys(WEAPONS).filter(k=>WEAPONS[k].unique&&!(G.stock[k]>0)&&!G.roster.some(s=>s.weapon===k))):null;
    T.caches.push({x:p[0],y:p[1],taken:false,amount:rnd(50,80),drop:true,legendary}); tileAt(p[0],p[1]).seen=true; T.fogDirty=true;
    showBanner('Supply drop','gold','A crate is parachuting in'); addLog(`A supply crate parachutes in to the ${p[0]>MW/2?'east':'west'}. Its beacon will draw every infected nearby.`); noise(p[0],p[1],10); camCenter(p[0],p[1],true); }
  if(ev.kind==='survivor'){ const c=[]; for(let y=0;y<MH;y++)for(let x=0;x<MW;x++) if(canEnd(x,y)&&tileAt(x,y).g==='floor'&&Math.min(...activePlayers().map(q=>dist(q.x,q.y,x,y)))>=9) c.push([x,y]); if(!c.length) return; const [x,y]=pick(c);
    const s=giveIdentity(newSoldier('rookie')); s.weapon='pistol'; s.look=rnd(5,6); const cu=mkUnit(s,x,y,'c'); T.units.push(cu); tileAt(x,y).seen=true; T.fogDirty=true;
    showBanner('Cry for help','go','A survivor is trapped nearby'); addLog(`A survivor is screaming for help from a building nearby. Reach them and they join the outpost.`); camCenter(x,y,true); }
  if(ev.kind==='horde'){ T.horde=2; T.hordeBig=true; showBanner('Horde sighted','bad','Two turns out'); addLog('A massive horde is two turns out. Finish up or dig in.'); }
}
/* ---- purge & defend ---- */
function placeNests(far){ const c=far(9); shuffle(c); let n=0; for(const [x,y] of c){ if(n>=3) break; if(!canEnd(x,y)) continue; if(T.units.some(u=>u.type==='nest'&&dist(u.x,u.y,x,y)<7)) continue; const z=mkZombie('nest',x,y,T.m.diff,false,-1); z.static=true; z.alert=true; T.units.push(z); n++; } }
async function nestTick(){ for(const z of zombies()){ if(z.type!=='nest') continue; z.nt=(z.nt||0)+1; if(z.nt%2) continue;
    const c=DIRS.map(([dx,dy])=>[z.x+dx,z.y+dy]).filter(([x,y])=>canEnd(x,y)); if(!c.length) continue; const [x,y]=pick(c); T.units.push(mkZombie(zTypeFor(T.m.diff),x,y,T.m.diff,true,-1));
    if(visible(z)){ floater(z.x,z.y,'SPAWN','#c8f040'); SFX.noise(0.3,400,0.25); await sleep(150); } } }
function placeShelter(){ const sp=T.spawn; const c=[]; for(let y=sp.y-2;y<sp.y+sp.h+2;y++)for(let x=sp.x;x<sp.x+sp.w+3;x++) if(inB(x,y)&&canEnd(x,y)) c.push([x,y]); shuffle(c);
  for(let i=0;i<3&&i<c.length;i++){ const s=giveIdentity(newSoldier('rookie')); s.weapon='pistol'; s.look=rnd(5,6); const cu=mkUnit(s,c[i][0],c[i][1],'c'); cu.shelter=true; T.units.push(cu); } }
function waveTick(){ if(T.m.type!=='defend'||T.turn<2||T.turn>6) return; const n=2+Math.floor(T.m.diff/2)+Math.floor(T.turn/3); const k=spawnAt(zTypeFor(T.m.diff),edgeTiles(9),n,T.m.diff); if(k){ addLog(`Wave ${T.turn-1}: ${k} infected incoming.`); showBanner(`Wave ${T.turn-1}`,'bad'); } }
function coneTiles(u,tx,ty,L){
  const a0=Math.atan2(ty-u.y,tx-u.x), out=[];
  for(let y=u.y-L-1;y<=u.y+L+1;y++)for(let x=u.x-L-1;x<=u.x+L+1;x++){ if(!inB(x,y)||(x===u.x&&y===u.y)) continue; const d=dist(u.x,u.y,x,y); if(d>L+0.5) continue;
    let da=Math.abs(((Math.atan2(y-u.y,x-u.x)-a0+Math.PI*3)%(Math.PI*2))-Math.PI); if(da>0.62) continue; if(blocksLOS(x,y)||!hasLOS(u.x,u.y,x,y)) continue; out.push([x,y]); }
  return out;
}
function drawRain(g,t,W,H){
  g.fillStyle='rgba(176,200,226,.42)'; const n=Math.round(W*H/760);
  for(let i=0;i<n;i++){ const x=Math.floor((i*97+t*150)%(W+40))-20, y=Math.floor((i*61+t*(400+i%5*30))%(H+20))-10; g.fillRect(x,y,1,3); g.fillRect(x-1,y+3,1,2); if(i%7===0){ g.fillRect((x*3+i*11)%W,(i*53+Math.floor(t*9)*17)%H,2,1); } }
  const ph=(t*0.27)%7; if(ph<0.08||(ph>0.18&&ph<0.22)){ g.fillStyle='rgba(226,236,250,.22)'; g.fillRect(0,0,W,H); }
  if(ph<0.02&&!T.thunderAt&&!T.attract){ T.thunderAt=1; setTimeout(()=>{ SFX.noise(1.4,180,0.5); if(T) T.thunderAt=0; },400); }
}
const MISTC=[]; function drawMist(g,t){
  g.fillStyle='rgba(176,186,190,.14)'; g.fillRect(-60,-60,MAPW+120,MAPH+120);
  if(!MISTC[0]){ const c=document.createElement('canvas'); c.width=c.height=96; const q=c.getContext('2d'); const gr=q.createRadialGradient(48,48,2,48,48,48); gr.addColorStop(0,'rgba(200,210,212,.30)'); gr.addColorStop(1,'rgba(200,210,212,0)'); q.fillStyle=gr; q.fillRect(0,0,96,96); MISTC[0]=c; }
  for(let i=0;i<26;i++){ const w=110+i%4*36, x=((i*83+t*(4+i%3*2))%(MAPW+200))-140, y=(i*47)%(MAPH+40)-50+Math.sin(t*.3+i)*6; g.drawImage(MISTC[0],x,y,w,w*.5); }
}
