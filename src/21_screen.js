/* ================= SCREEN: a world buffer that fills the window, camera, lighting, input ================= */
const AT=16, MAPW=MW*AT, MAPH=MH*AT;
let VW=480, VH=270, WZ=4, ZOOM=0;           // art pixels on screen, device pixels per art pixel, player's zoom step
const VIEW={dpr:1,dw:960,dh:540,ins:{t:0,b:0,l:0,r:0}};
const scr=document.createElement('canvas'); const sg=scr.getContext('2d');
const lcv=document.createElement('canvas'); const lg=lcv.getContext('2d');
const cv=$('#cv'); const cctx=cv.getContext('2d');
const pref=(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } };
const setPref=(k,v)=>{ try{ localStorage.setItem(k,String(v)); }catch(e){} };
let CRT=pref('dz-crt','0')==='1'; SPD=clamp(+pref('dz-speed','1.35')||1.35,0.5,4);
const COARSE=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
function zoomBounds(){ const lo=Math.max(1,Math.floor(Math.min(VIEW.dw/(MAPW+48),VIEW.dh/(MAPH+48)))); return [lo,Math.max(lo+1,Math.floor(Math.min(VIEW.dw,VIEW.dh)/(AT*7)))]; }
function fitCanvas(){
  const dpr=Math.min(4,window.devicePixelRatio||1), w=Math.max(200,window.innerWidth), h=Math.max(200,window.innerHeight);
  VIEW.dpr=dpr; VIEW.dw=Math.round(w*dpr); VIEW.dh=Math.round(h*dpr);
  const auto=Math.round(Math.min(VIEW.dw/(AT*15),VIEW.dh/(AT*(COARSE?14.5:17)))); const [lo,hi]=zoomBounds();
  WZ=clamp(auto+ZOOM,lo,hi); ZOOM=WZ-auto;
  VW=Math.ceil(VIEW.dw/WZ)+1; VH=Math.ceil(VIEW.dh/WZ)+1;
  if(scr.width!==VW||scr.height!==VH){ scr.width=VW; scr.height=VH; lcv.width=Math.ceil(VW/2); lcv.height=Math.ceil(VH/2); }
  if(cv.width!==VIEW.dw||cv.height!==VIEW.dh){ cv.width=VIEW.dw; cv.height=VIEW.dh; }
  sg.imageSmoothingEnabled=false; measureHUD();
}
function zoomBy(d,sx,sy){ if(!T||!T.cam) return; const oz=WZ, ax=sx==null?VIEW.dw/2:sx, ay=sy==null?VIEW.dh/2:sy; const wx=T.cam.x+ax/oz, wy=T.cam.y+ay/oz; ZOOM+=d; fitCanvas(); if(WZ===oz) return;
  T.cam.x=T.cam.tx=wx-ax/WZ; T.cam.y=T.cam.ty=wy-ay/WZ; camClampV(T.cam); T.cam.x=T.cam.tx; T.cam.y=T.cam.ty; }
window.addEventListener('resize',()=>{ if(T&&T.cam){ const cx=T.cam.tx+VW/2, cy=T.cam.ty+VH/2; fitCanvas(); T.cam.tx=cx-VW/2; T.cam.ty=cy-VH/2; camClampV(T.cam); T.cam.x=T.cam.tx; T.cam.y=T.cam.ty; } });

const R0=Math.round;
const PFONT='"Press Start 2P", "Courier New", monospace';
function S(g,n,x,y,img){ const f=ATLAS_MAP[n]; if(!f) return; g.drawImage(img||ATL,f[0],f[1],f[2],f[3],R0(x)-f[4],R0(y)-f[5],f[2],f[3]); }
function SC(g,n,x,y,sc){ const f=ATLAS_MAP[n]; if(!f) return; sc=sc||1; g.drawImage(ATL,f[0],f[1],f[2],f[3],R0(x-f[2]*sc/2),R0(y-f[3]*sc/2),f[2]*sc,f[3]*sc); }
function blit(g,n,sx,sy,sw,sh,dx,dy){ const f=ATLAS_MAP[n]; if(!f) return; g.drawImage(ATL,f[0]+sx,f[1]+sy,sw,sh,dx,dy,sw,sh); }
function hv(x,y,s){ let h=(x*374761393+y*668265263+(s||0)*1442695041)|0; h=Math.imul(h^(h>>>13),1274126177); h^=h>>>16; return (h>>>0)/4294967296; }
function hashStr(s){ let h=0; for(const ch of s) h=(h*31+ch.charCodeAt(0))|0; return Math.abs(h); }
const isWallT=(x,y)=>inB(x,y)&&(T.tiles[y*MW+x].o==='wall'||T.tiles[y*MW+x].o==='window');
const dirIndex=a=>((Math.round(a/(Math.PI/4))%8)+8)%8;
const lookOf=s=>s&&s.look!=null?s.look:((s&&s.id)||0)%5;
const WSHAPE={pistol:'pistol',revolver:'pistol',u_hush:'pistol',rifle:'rifle',battle:'rifle',u_faithful:'rifle',smg:'smg',shotgun:'shotgun',autoshot:'shotgun',u_boom:'shotgun',
  sniper:'sniper',hunting:'sniper',u_widow:'sniper',lmg:'lmg',u_reaper:'lmg',crossbow:'crossbow',launcher:'launcher',flamer:'flamer',u_dragon:'flamer'};
const wshape=w=>WSHAPE[w]||'rifle';

const ATL=new Image(); ATL.ok=false; const ATLW={img:null}, ATLK={img:null};
/* recoloured uniforms and hair: look 10+n and 20+n are palette variants of look n */
const LB=l=>l%10, ATLV=[null,null,null], LV=l=>{ const v=Math.floor(l/10); if(!v||!ATL.ok) return null; return ATLV[v]||(ATLV[v]=recolor(v)); };
const LOOKS=[0,1,2,3,4,10,11,12,13,14,15,16,20,21,24];
function recolor(v){ const c=document.createElement('canvas'); c.width=ATL.width; c.height=ATL.height; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(ATL,0,0); const im=g.getImageData(0,0,c.width,c.height), d=new Uint32Array(im.data.buffer), W=c.width, memo=new Map();
  const conv=p=>{ let r=p&255,gg=p>>8&255,b=p>>16&255; const mx=Math.max(r,gg,b)/255, mn=Math.min(r,gg,b)/255; let l=(mx+mn)/2, D=mx-mn, s=D?D/(l>.5?2-mx-mn:mx+mn):0; if(s<.06) return p; r/=255; gg/=255; b/=255; let h=mx===r?((gg-b)/D+6)%6:mx===gg?(b-r)/D+2:(r-gg)/D+4; h*=60;
    if(h>=52&&h<330) h+=h<170?(v===1?165:-75):(v===1?-160:95); else if((h<9||h>=330)&&s>.45) h+=v===1?210:130; else if(h>=9&&h<52&&s>.62&&l<.62){ if(v===1){ s*=.35; l*=.55; } else { h-=18; s*=.9; l*=.7; } } else if(h>=36&&h<52){ h=v===1?200:100; s*=v===1?.6:.7; }
    h=((h%360)+360)%360/60; const C=(1-Math.abs(2*l-1))*s, X=C*(1-Math.abs(h%2-1)), m=l-C/2, q=[[C,X,0],[X,C,0],[0,C,X],[0,X,C],[X,0,C],[C,0,X]][Math.floor(h)]; return ((p>>>24<<24)|Math.round((q[2]+m)*255)<<16|Math.round((q[1]+m)*255)<<8|Math.round((q[0]+m)*255))>>>0; };
  for(const n in ATLAS_MAP) if(/^(s|die)[0-6]_/.test(n)){ const f=ATLAS_MAP[n]; for(let y=f[1];y<f[1]+f[3];y++)for(let x=f[0];x<f[0]+f[2];x++){ const p=d[y*W+x]; if(p>>>24===0) continue; let q=memo.get(p); if(q===undefined) memo.set(p,q=conv(p)); d[y*W+x]=q; } }
  g.putImageData(im,0,0); return c; }
function tintAtlas(col){ const c=document.createElement('canvas'); c.width=ATL.width; c.height=ATL.height; const g=c.getContext('2d'); g.drawImage(ATL,0,0); g.globalCompositeOperation='source-in'; g.fillStyle=col; g.fillRect(0,0,c.width,c.height); return c; }
ATL.onload=()=>{ ATL.ok=true; try{ ATLW.img=tintAtlas('#fff8ec'); ATLK.img=tintAtlas('#0a0816'); }catch(e){} if(T){ T.mapDirty=true; T.fogDirty=true; } paintSprs(document); };
ATL.src=ATLAS_SRC;
/* ---------- bitmap font (Press Start 2P thresholded to 1-bit) ---------- */
const FONT={mask:null,col:{}};
function buildFont(){
  const c=document.createElement('canvas'); c.width=96*8; c.height=8; const g=c.getContext('2d');
  g.fillStyle='#fff'; g.font='8px "Press Start 2P", monospace'; g.textBaseline='top';
  for(let i=32;i<128;i++) g.fillText(String.fromCharCode(i),(i-32)*8,0);
  const d=g.getImageData(0,0,c.width,8);
  for(let i=0;i<d.data.length;i+=4){ const on=d.data[i+3]>110; d.data[i]=d.data[i+1]=d.data[i+2]=255; d.data[i+3]=on?255:0; }
  g.clearRect(0,0,c.width,8); g.putImageData(d,0,0); FONT.mask=c; FONT.col={};
}
function fontCol(col){ if(FONT.col[col]) return FONT.col[col]; const c=document.createElement('canvas'); c.width=FONT.mask.width; c.height=8; const g=c.getContext('2d'); g.drawImage(FONT.mask,0,0); g.globalCompositeOperation='source-in'; g.fillStyle=col; g.fillRect(0,0,c.width,8); return FONT.col[col]=c; }
const ascii=s=>String(s).replace(/[—–]/g,'-').replace(/·/g,'-').replace(/[‘’]/g,"'").replace(/[^\x20-\x7e]/g,'?').toUpperCase();
function txt(g,s,x,y,col,sh,scale){
  if(!FONT.mask) buildFont(); s=ascii(s); x=R0(x); y=R0(y); const k=scale||1;
  const draw=(im,ox,oy)=>{ for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i)-32; if(c>0&&c<96) g.drawImage(im,c*8,0,8,8,x+i*8*k+ox,y+oy,8*k,8*k); } };
  if(sh!==false) draw(fontCol(sh||'#0a0814'),k,k);
  draw(fontCol(col||'#f4f0e0'),0,0);
}
const tw=s=>ascii(s).length*8;
if(document.fonts&&document.fonts.load){ document.fonts.load('8px "Press Start 2P"').then(()=>{ buildFont(); }).catch(()=>{}); }
function wrapText(s,n){ const words=ascii(s).split(' '); const lines=[]; let cur=''; for(const w of words){ if((cur+' '+w).trim().length>n){ if(cur) lines.push(cur); cur=w; } else cur=(cur+' '+w).trim(); } if(cur) lines.push(cur); return lines; }

function pill(g,x,y,w,h,col){ x=R0(x); y=R0(y); g.fillStyle='#0c1213'; g.fillRect(x+1,y,w-2,h); g.fillRect(x,y+1,w,h-2); if(col){ g.fillStyle=col; g.fillRect(x+1,y+h-1,w-2,1); } }
function tintTile(g,rgba,x,y){ g.fillStyle=rgba; g.fillRect(x*AT,y*AT,AT,AT); }

/* ---------- camera ---------- */
function camClampV(c){ const I=VIEW.ins, fw=VW-I.l-I.r, fh=VH-I.t-I.b, m=10;
  c.tx=MAPW+2*m<=fw?MAPW/2-I.l-fw/2:clamp(c.tx,-I.l-m,MAPW-VW+I.r+m);
  c.ty=MAPH+2*m<=fh?MAPH/2-I.t-fh/2:clamp(c.ty,-I.t-m-10,MAPH-VH+I.b+m); }
function camCenter(x,y,force){
  if(!T||!T.cam) return; const c=T.cam, I=VIEW.ins, fw=VW-I.l-I.r, fh=VH-I.t-I.b;
  const sx=x*AT+8-c.tx-I.l, sy=y*AT+8-c.ty-I.t, mx=Math.min(72,fw*0.28), my=Math.min(48,fh*0.28);
  if(!force&&sx>mx&&sx<fw-mx&&sy>my&&sy<fh-my) return;
  c.tx=x*AT+8-I.l-fw/2; c.ty=y*AT+2-I.t-fh/2; camClampV(c);
}
/* frame shooter and target together */
function camAim(){ const u=selUnit(), t=T.target; if(!t) return; const fw=VW-VIEW.ins.l-VIEW.ins.r, fh=VH-VIEW.ins.t-VIEW.ins.b; if(u&&Math.abs(u.x-t.x)*AT<fw-50&&Math.abs(u.y-t.y)*AT<fh-60) camCenter((u.x+t.x)/2,(u.y+t.y)/2-.5,true); else camCenter(t.x,t.y,true); }
async function camSettle(){ if(FAST) return; const t0=performance.now(); while(T&&T.cam&&(Math.abs(T.cam.tx-T.cam.x)>3||Math.abs(T.cam.ty-T.cam.y)>3)&&performance.now()-t0<450) await new Promise(r=>setTimeout(r,16)); }

/* ---------- labels ---------- */
const ITEMLBL={chainsaw:'Chainsaw',medkit:'Medkit',frag:'Grenade',molotov:'Molotov',stim:'Stim',thermite:'Thermite'};
function objectiveShort(){
  const m=T.m;
  if(T.siege) return T.siege.phase==='build'?(T.siege.wave?'Reinforce the line, then send the next wave':'Post your squad and build defenses'):'Stop them before they reach the outpost line';
  if(m.type==='purge'){ const n=T.units.filter(u=>u.type==='nest'&&!u.dead).length; return n?`Burn the nests: ${n} left`:'Nests down. Get to evac'; }
  if(m.type==='defend'&&m.defense!=null) return `Hold the sector: ${Math.max(0,7-T.turn)} turns`;
  if(m.type==='defend'){ const c=T.units.filter(u=>u.shelter&&!u.dead).length; return `Hold for ${Math.max(0,7-T.turn)} turns. ${c} civilian${c===1?'':'s'} alive`; }
  if(m.type==='scavenge'){ if(m.story==='samples') return T.gotSpecial?'Get the samples to evac':'Find the sample case'; const n=T.caches.filter(c=>c.taken).length; return `Caches ${n} of ${T.caches.length}, then evac`; }
  if(m.type==='rescue'){ const cs=T.units.filter(u=>u.recruit); if(cs.length&&cs.every(u=>u.dead)) return 'No one left to save. Get to evac'; const sv=cs.filter(u=>u.side==='p'&&!u.dead).length; if(m.story) return sv?`Escort ${m.story==='okonkwo'?'Dr. Okonkwo':'Sparks'} to evac`:`Find ${m.story==='okonkwo'?'Dr. Okonkwo':'Sparks'}`; return `Survivors ${sv} of ${cs.length}, then evac`; }
  if(m.type==='clear') return `Kill every infected: ${zombies().length} left`;
  return T.turn>8?'Helicopter is down. Evac now':`Hold the landing zone. Helicopter in ${9-T.turn}`;
}

/* ---------- input ---------- */
function scrPos(e){ const r=cv.getBoundingClientRect(); return [(e.clientX-r.left)/r.width*VIEW.dw/WZ,(e.clientY-r.top)/r.height*VIEW.dh/WZ]; }
// tap/click hit-test against the sprites as drawn (they stand ~2.5 tiles tall), front-most first
function unitAtScr(sx,sy,touch){
  const wx=sx+T.cam.x, wy=sy+T.cam.y; let best=null, bk=-1e9;
  for(const v of T.units){
    if(v.dead||v.evac) continue; if(v.side==='z'&&!visible(v)) continue; if(v.side==='c'&&!tileAt(v.x,v.y).seen) continue;
    const k=dirIndex(v.face), fx=v.rx*AT+8, fy=v.ry*AT+12;
    const nm=v.struct?structSprite(v):v.vehicle?'rig_'+k:v.side==='z'?`z${v.type}_${k}_0`:v.side==='c'?`c${lookOf(v.sol)>=5?lookOf(v.sol):5}_${k}_0`:`s${LB(lookOf(v.sol))}_${k}_0`;
    const f=ATLAS_MAP[nm]; const w=f?f[2]:16, h=f?f[3]:36, ax=f?f[4]:8, ay=f?f[5]:33;
    const pad=touch?4:1, x0=fx-ax-pad, x1=fx-ax+w+pad, y0=fy-ay-pad, y1=fy+(touch?6:3);
    if(wx<x0||wx>=x1||wy<y0||wy>=y1) continue;
    const key=fy+(v.side==='z'?400:0)+(T.mode==='target'&&T.targets&&T.targets.includes(v)?800:0);
    if(key>bk){ bk=key; best=v; }
  }
  return best;
}
function tileFromScr(sx,sy){ return [Math.floor((sx+T.cam.x)/AT),Math.floor((sy+T.cam.y)/AT)]; }
function bindTac(){
  const pts=new Map(); let down=null, pinch=null;
  const live=()=>T&&!T.attract&&!$('#tac').hidden;
  cv.addEventListener('contextmenu',e=>{ e.preventDefault(); if(live()&&T.mode!=='move'&&!T.siege) cancelMode(); });
  cv.addEventListener('pointerdown',e=>{ if(!live()) return; SFX.init(); musicStart(); const [sx,sy]=scrPos(e); pts.set(e.pointerId,[e.clientX,e.clientY]); try{ cv.setPointerCapture(e.pointerId); }catch(_){}
    if(pts.size===2){ const [a,b]=[...pts.values()]; pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:ZOOM}; down=null; return; }
    if(e.button===2) return;
    down={sx,sy,cx:T.cam.x,cy:T.cam.y,drag:false,touch:e.pointerType!=='mouse',t0:performance.now(),lx:e.clientX,ly:e.clientY,mid:e.button===1}; });
  cv.addEventListener('pointermove',e=>{ if(!live()) return; const [sx,sy]=scrPos(e); if(pts.has(e.pointerId)) pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pinch&&pts.size>=2){ const [a,b]=[...pts.values()]; const k=Math.hypot(a[0]-b[0],a[1]-b[1])/Math.max(20,pinch.d); const step=Math.round(Math.log2(k)*3); const want=pinch.z+step; if(want!==ZOOM){ const r=cv.getBoundingClientRect(); zoomBy(want-ZOOM,((a[0]+b[0])/2-r.left)*VIEW.dpr,((a[1]+b[1])/2-r.top)*VIEW.dpr); } return; }
    if(e.pointerType==='mouse') T.mouse={x:e.clientX,y:e.clientY};
    if(down){ const px=Math.hypot(e.clientX-down.lx,e.clientY-down.ly); if(!down.drag&&px>(down.touch?16:6)) down.drag=true;
      if(down.drag){ T.pendingCenter=null; T.cam.tx=down.cx-(sx-down.sx); T.cam.ty=down.cy-(sy-down.sy); camClampV(T.cam); T.cam.x=T.cam.tx; T.cam.y=T.cam.ty; } }
    if(e.pointerType==='mouse'||T.mode==='area'||T.siege){ let [x,y]=tileFromScr(sx,sy); const hu=!down&&unitAtScr(sx,sy,false); if(hu&&hu.side==='z'){ x=hu.x; y=hu.y; } T.hover=inB(x,y)?[x,y]:null; if(T.focus==='map'&&T.hover) T.cursor=[x,y]; } });
  const up=e=>{ pts.delete(e.pointerId); if(pinch){ if(!pts.size) pinch=null; down=null; return; } if(!live()||!down) return; const d=down; down=null; const [sx0,sy0]=scrPos(e);
    if(d.mid) return;
    if(d.drag){ // a quick tap whose finger slid a little is still a tap
      if(!(d.touch&&performance.now()-d.t0<260&&Math.hypot(e.clientX-d.lx,e.clientY-d.ly)<32)) return; T.cam.x=T.cam.tx=d.cx; T.cam.y=T.cam.ty=d.cy; }
    const sx=d.drag?d.sx:sx0, sy=d.drag?d.sy:sy0;
    const [x,y]=tileFromScr(sx,sy);
    const hu=T.siege?null:unitAtScr(sx,sy,d.touch);
    if(hu){
      const u=selUnit(); const tileFree=inB(x,y)&&!unitAt(x,y);
      const moveHere=u&&T.mode==='move'&&hu.side!=='z'&&tileFree&&T.reach&&isFinite(T.reach.dist[idx(x,y)])&&canEnd(x,y);
      if(!moveHere){ T.hover=[hu.x,hu.y]; T.touchPreview=null; onTileClick(hu.x,hu.y,d.touch); return; }
    }
    if(!inB(x,y)) return; T.hover=[x,y]; onTileClick(x,y,d.touch); };
  cv.addEventListener('pointerup',up);
  cv.addEventListener('pointerleave',()=>{ if(T){ if(!down) T.hover=null; T.mouse=null; } });
  cv.addEventListener('pointercancel',e=>{ pts.delete(e.pointerId); down=null; pinch=null; });
  let wheelAcc=0; cv.addEventListener('wheel',e=>{ if(!live()) return; e.preventDefault(); wheelAcc+=e.deltaY; if(Math.abs(wheelAcc)<40) return; const r=cv.getBoundingClientRect(); zoomBy(wheelAcc<0?1:-1,(e.clientX-r.left)*VIEW.dpr,(e.clientY-r.top)*VIEW.dpr); wheelAcc=0; },{passive:false});
  window.addEventListener('keydown',e=>{
    if(!live()||!$('#modal').hidden||e.ctrlKey||e.metaKey||e.altKey) return;
    if(/^(INPUT|SELECT|TEXTAREA)$/.test((e.target||{}).tagName||'')) return;
    const k=e.key, D={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k], W_={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]}[k.toLowerCase()];
    const ok=k==='Enter'||k===' '||k==='z'||k==='Z', back=k==='Escape'||k==='x'||k==='X'||k==='Backspace';
    if(D||ok||back||k==='Tab'||W_) e.preventDefault();
    if(k==='+'||k==='='){ zoomBy(1); return; } if(k==='-'){ zoomBy(-1); return; }
    if(k==='l'||k==='L'){ T.logOpen=!T.logOpen; return; }
    if(k==='Escape'&&(T.siege||(T.mode==='move'&&T.focus!=='map'))){ pauseMenu(); return; }
    if(W_||(D&&(e.shiftKey||T.phase!=='player'||T.busy))){ const V=W_||D; T.pendingCenter=null; T.cam.tx+=V[0]*28; T.cam.ty+=V[1]*28; camClampV(T.cam); return; }
    if(T.siege) return;
    if(k==='Tab'){ if(T.busy) return; if(T.mode==='target'&&T.targets&&T.targets.length) cycleTarget(e.shiftKey?-1:1); else cycleUnit(e.shiftKey?-1:1); return; }
    if(T.busy||T.phase!=='player'||T.over) return;
    if(T.mode==='target'&&/^[1-3]$/.test(k)){ setAim(['body','head','legs'][+k-1]); return; }
    if(/^[0-9]$/.test(k)){ const a=(T.menuItems||[])[(+k+9)%10]; if(a) menuFire(a); return; }
    if(k==='e'||k==='E'){ pressEnd(); return; }
    const u=selUnit();
    const moveCur=()=>{ if(!T.cursor) T.cursor=u?[u.x,u.y]:[0,0]; T.cursor=[clamp(T.cursor[0]+D[0],0,MW-1),clamp(T.cursor[1]+D[1],0,MH-1)]; T.hover=[...T.cursor]; camCenter(T.cursor[0],T.cursor[1]); SFX.click(); };
    if(T.mode==='target'){ if(!T.targets||!T.targets.length) return; if(D){ if(D[0]) cycleTarget(D[0]); else { const M_=['body','head','legs']; setAim(M_[(M_.indexOf(T.aim||'body')+(D[1]>0?1:2))%3]); } }
      if(ok&&T.target) confirmTarget(T.target); if(back) cancelMode(); return; }
    if(T.mode==='ally'){ const n=(T.targets||[]).length; if(!n){ if(back) cancelMode(); return; } T.allyIdx=(T.allyIdx||0)%n;
      if(D){ T.allyIdx=(T.allyIdx+(D[0]+D[1]>0?1:-1)+n)%n; SFX.click(); } if(ok) useAlly(T.targets[T.allyIdx]); if(back) cancelMode(); return; }
    if(T.mode==='area'){ if(!T.cursor||!T.kbArea){ T.kbArea=true; const z=u&&validTargets(u,'shoot')[0]; T.cursor=z?[z.x,z.y]:(u?[u.x,u.y]:[0,0]); T.hover=[...T.cursor]; }
      if(D) moveCur(); if(ok&&T.cursor) useArea(T.cursor[0],T.cursor[1]); if(back){ T.kbArea=false; cancelMode(); } return; }
    if(T.focus==='map'){ if(D) moveCur(); if(ok&&T.cursor) onTileClick(T.cursor[0],T.cursor[1],false); if(back){ T.focus='menu'; T.hover=null; } return; }
    const items=T.menuItems||[]; if(!items.length) return; T.kb=true;
    if(D&&D[0]){ T.menuIdx=((T.menuIdx||0)+D[0]+items.length)%items.length; SFX.click(); }
    if(D&&D[1]){ T.focus='map'; T.cursor=u?[u.x,u.y]:[0,0]; moveCur(); }
    if(ok) menuFire(items[T.menuIdx||0]);
    if(back) cancelMode();
  });
}
function cycleTarget(d){ const n=T.targets.length, i=T.targets.indexOf(T.target); T.target=T.targets[(i+d+n)%n]; camAim(); SFX.click(); updateHUD(); }
function setAim(a){ T.aim=a; SFX.click(); updateHUD(); }
function cycleUnit(dir){ const ps=activePlayers(); if(!ps.length) return; const i=ps.findIndex(u=>u.uid===T.sel); const order=dir>0?ps.slice(i+1).concat(ps.slice(0,i+1)):ps.slice(0,Math.max(0,i)).reverse().concat(ps.slice(i).reverse()); const nx=order.find(u=>u.ap>0)||order[0]; selectUnit(nx); }
function onTileClick(x,y,touch){
  if(T.siege){ if(!T.over) siegePlace(x,y); return; }
  if(T.busy||T.phase!=='player'||T.over) return;
  const u=selUnit(); const t=unitAt(x,y);
  if(T.mode==='target'){
    if(t&&T.targets&&T.targets.includes(t)){ if(T.target===t) confirmTarget(t); else { T.target=t; updateHUD(); } return; }
    if(t&&t.side==='p'){ selectUnit(t); return; }
    cancelMode(); return;
  }
  if(T.mode==='area'){ if(u&&dist(u.x,u.y,x,y)<=T.tact.range+0.4&&tileAt(x,y).seen){ if(touch&&!(T.areaPrev&&T.areaPrev[0]===x&&T.areaPrev[1]===y)){ T.areaPrev=[x,y]; T.hover=[x,y]; T.hudT=0; return; } useArea(x,y); } else if(t&&t.side==='p'&&t!==u){ selectUnit(t);} return; }
  if(T.mode==='ally'){ if(t&&T.targets.includes(t)) useAlly(t); else cancelMode(); return; }
  if(t&&t.side==='p'){ if(t!==u) selectUnit(t); return; }
  if(t&&t.side==='z'&&visible(t)){ if(u&&u.ap>0){ const acts=getActions(u); const sh=acts.find(a=>a.id==='shoot'); const kn=acts.find(a=>a.id==='knife'); const w_=WEAPONS[u.sol.weapon]; if(sh&&sh.ok&&(w_.area||w_.cone)&&dist(u.x,u.y,x,y)<=(w_.cone||9)+0.4){ startAction('shoot'); T.hover=[x,y]; return; }
      if(sh&&sh.ok&&validTargets(u,'shoot').includes(t)){ startAction('shoot').then(()=>{ T.target=t; updateHUD(); }); }
      else if(kn&&kn.ok&&validTargets(u,'knife').includes(t)){ startAction('knife').then(()=>{ T.target=t; updateHUD(); }); } }
    return; }
  if(barrelTarget(u,x,y)){ if(T.barrel&&T.barrel[0]===x&&T.barrel[1]===y){ shootBarrel(u,x,y); return; } T.barrel=[x,y]; toast('Fuel barrel. Tap it again to shoot it'); return; } T.barrel=null;
  if(u&&u.ap>0&&T.reach&&isFinite(T.reach.dist[idx(x,y)])&&canEnd(x,y)){
    if(touch&&!(T.touchPreview&&T.touchPreview[0]===x&&T.touchPreview[1]===y)){ T.touchPreview=[x,y]; return; }
    doMove(u,x,y);
  }
}

/* ---------- static map layer (1 art px = 1 px) ---------- */
// ground: seamless 64px textures sliced per tile position, plus occasional overlays
function groundName(x,y,t){
  const q=(x&3)+((y&3)<<2), v=t.v, w=hv(x,y,7);
  if(t.g==='road') return ['G_asph_'+q, v<0.05?'O_crack0':v<0.09?'O_crack1':v<0.115?'O_oil':v<0.13?'O_manhole':null];
  if(t.g==='walk') return ['G_walk_'+q, v<0.08?'O_wcrack'+(w<0.5?0:1):v<0.14?'O_stain':null];
  if(t.g==='grass') return ['G_grass_'+q, v<0.006?'O_dirt0':v<0.012?'O_dirt1':v<0.07?'O_weeds':null];
  if(t.g==='floor'){ const fs=t.fs; const b=fs===0?'G_wood_':fs===1?'G_check_':fs===3?'G_hosp_':fs===4?'G_carpet_':fs===5?'G_cfloor_':'G_tilef_'; return [b+q, fs===0&&v<0.06?'O_dmg':fs===5&&v<0.05?'O_crack0':null]; }
  if(t.g==='gravel') return ['G_gravel_'+q,null];
  if(t.g==='rail') return ['G_rail_'+q,null];
  if(t.g==='conc') return ['G_conc_'+q, v<0.06?'O_crack0':v<0.1?'O_stain':null];
  return ['G_asph_'+q,null];
}
function renderStatic(){
  const g=T.bg.getContext('2d'); g.imageSmoothingEnabled=false;
  g.fillStyle='#000'; g.fillRect(0,0,MAPW,MAPH);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){ const [gb,go]=groundName(x,y,tileAt(x,y)); blit(g,gb,0,0,16,16,x*AT,y*AT); if(go) blit(g,go,0,0,16,16,x*AT,y*AT); }
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){ const t=tileAt(x,y); if(t.g!=='road'||t.o) continue; const px=x*AT,py=y*AT;
    if(inB(x,y-1)&&tileAt(x,y-1).g==='walk'){ g.fillStyle='#a69e92'; g.fillRect(px,py,AT,1); g.fillStyle='#69645e'; g.fillRect(px,py+1,AT,1); g.fillStyle='#14161c'; g.fillRect(px,py+2,AT,1); }
    if(inB(x-1,y)&&tileAt(x-1,y).g==='walk'){ g.fillStyle='#14161c'; g.fillRect(px,py,1,AT); }
    if(inB(x+1,y)&&tileAt(x+1,y).g==='walk'){ g.fillStyle='#4c4846'; g.fillRect(px+AT-1,py,1,AT); }
  }
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){ const t=tileAt(x,y); if(!t.dec||isWallT(x,y)) continue; const w=hv(x,y,11), px=x*AT,py=y*AT;
    const n=t.dec==='blood'?'blood'+Math.floor(w*4):t.dec==='rubble'?'rubble'+Math.floor(w*2):t.dec==='scorch'?'scorch'+Math.floor(w*2):t.dec==='trash'?'trash'+Math.floor(w*2):null; if(n) blit(g,n,0,0,16,16,px,py); }
  // cast shadows: solid dithered strips (light from the upper left)
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){ if(isWallT(x,y)) continue; const px=x*AT,py=y*AT;
    if(isWallT(x,y-1)){ const gr=g.createLinearGradient(0,py,0,py+7); gr.addColorStop(0,'rgba(8,6,16,.6)'); gr.addColorStop(1,'rgba(8,6,16,0)'); g.fillStyle=gr; g.fillRect(px,py,AT,7); }
    if(isWallT(x-1,y)){ const gr=g.createLinearGradient(px,0,px+5,0); gr.addColorStop(0,'rgba(8,6,16,.45)'); gr.addColorStop(1,'rgba(8,6,16,0)'); g.fillStyle=gr; g.fillRect(px,py,5,AT); } }
  for(const p of T.props) if(p.n.indexOf('fence')<0) castShadow(g,p.n,p.ax,p.ay);
  T.wallRows=[];
  for(let y=0;y<MH;y++){ let any=false; for(let x=0;x<MW;x++) if(isWallT(x,y)){ any=true; break; } if(!any) continue;
    const c=document.createElement('canvas'); c.width=MAPW; c.height=24; const wg=c.getContext('2d'); wg.imageSmoothingEnabled=false;
    for(let x=0;x<MW;x++) if(isWallT(x,y)) drawWallTile(wg,x,y,tileAt(x,y));
    T.wallRows.push({y,c}); }
  for(const c of T.corpses){ const o=c.o!=null?c.o:(Math.cos(c.face||0)>=0?0:1); const n=c.type==='human'?`die${LB(c.look||0)}_${o}_4`:`zdie_${c.type}_${o}_4`; S(g,n,c.x*AT+8,c.y*AT+12,LV(c.look||0)); }
}
// full-height walls, drawn into a row strip whose top is 8px above the tile (the coping rises into the tile behind)
function drawWallTile(g,x,y,t){
  const px=x*AT, py=8, v=hv(x,y,3), sWall=isWallT(x,y+1), win_=t.o==='window';
  const top='W_top'+Math.floor(v*3), inside=inB(x,y+1)&&tileAt(x,y+1).g==='floor';
  if(sWall){ blit(g,top,0,0,16,16,px,py-8);
    if(win_){ g.fillStyle='#0a0814'; g.fillRect(px+6,py-7,4,14); g.fillStyle='#2a4a8a'; g.fillRect(px+7,py-6,2,12); g.fillStyle='#a0d0f8'; g.fillRect(px+7,py-5,1,4); }
  } else {
    blit(g,top,0,8,16,8,px,py-8);
    const face=win_?(inside?(v<0.35?'W_FWI1':'W_FWI0'):(v<0.35?'W_FW1':'W_FW0')):(inside?'W_FI':'W_F')+Math.floor(hv(x,y,5)*3);
    blit(g,face,0,0,16,16,px,py);
  }
  const wl=isWallT(x-1,y), wr=isWallT(x+1,y), wn=isWallT(x,y-1), h=sWall?16:24;
  g.fillStyle='#0a0814';
  if(!wl) g.fillRect(px,0,1,h); else if(!sWall&&isWallT(x-1,y+1)) g.fillRect(px,16,1,8);
  if(!wr) g.fillRect(px+AT-1,0,1,h); else if(!sWall&&isWallT(x+1,y+1)) g.fillRect(px+AT-1,16,1,8);
  if(!wn) g.fillRect(px,0,AT,1);
  if(!sWall){ g.fillStyle='rgba(10,8,20,.55)'; g.fillRect(px+(wl?0:1),8,AT-(wl?0:1)-(wr?0:1),1); }
  g.fillStyle='#b0aec4';
  if(!wn) g.fillRect(px+(wl?0:1),1,AT-(wl?0:1)-(wr?0:1),1);
  if(!wl) g.fillRect(px+1,wn?0:1,1,(sWall?16:8)-(wn?0:1));
}
const CARC=['red','blue','green','yellow','white','black','brown'];
function buildProps(){
  T.props=[];
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){ const t=tileAt(x,y); if(!t.o||t.o==='wall'||t.o==='window') continue; const v=t.v;
    let n=null, ax=x*AT+8, ay=y*AT+8, sy=y;
    switch(t.o){
      case 'car': { if(!t.car||t.car.p!==0) continue; const h=t.car.h; n=t.car.wreck?(h?'wreck_h':'wreck_v'):`car_${CARC[hashStr(t.car.col+x+','+y)%CARC.length]}_${h?'h':'v'}`; if(h) ax+=8; else { ay+=8; sy=y+1; } break; }
      case 'sandbag': n='sandbags'; break; case 'crate': n=v<0.7?'crate':'crate_s'; break; case 'dumpster': n='dumpster'; break;
      case 'desk': n=v<0.4?'desk':v<0.6?'couch':v<0.8?'couch2':'cabinet'; break;
      case 'tree': n=v<0.55?'bush':v<0.8?'bush_dead':'deadtree'; break;
      case 'barrel': n=isRed(t)?'barrel_red':v<0.7?'barrel_blue':'barrel_rust'; break;
      case 'tires': n='tires'; break;
      case 'container': { if(!t.cont||t.cont.p!==0) continue; const h=t.cont.h; n=`cont_${t.cont.col}_${h?'h':'v'}`; if(h) ax+=8; else { ay+=8; sy=y+1; } break; }
      case 'fence': n=t.dir==='v'?'fence_v':'fence_h'; break; case 'jersey': n=t.dir==='v'?'jersey_v':'jersey_h'; break;
      case 'bench': n='bench'; break; case 'bed': n=v<0.25?'bed_blood':'bed'; break; case 'grave': n='grave'; break; case 'bigtree': n=t.dead?'tree_dead':'tree'; break;
      case 'bookshelf': case 'shelf': case 'pew': case 'lockers': case 'counter': case 'bars': case 'machine': n=t.o+(t.dir==='v'?'_v':'_h'); break;
      case 'altar': case 'schooldesk': case 'tank': case 'vending': case 'planter': case 'table': case 'cart': case 'slide': n=t.o; break;
    }
    if(n) T.props.push({n,ax,ay,key:(sy+1)*AT-3,x,y,red:n==='barrel_red'});
  }
  for(const p of T.extra||[]) T.props.push(p);
}
const ringCache={};
function ringSprite(col){
  if(ringCache[col]) return ringCache[col];
  const c=document.createElement('canvas'); c.width=16; c.height=7; const g=c.getContext('2d'); g.fillStyle=col;
  for(let y=0;y<7;y++)for(let x=0;x<16;x++){ const d=((x+0.5-8)/8)**2+((y+0.5-3.5)/3.5)**2; if(d<=1&&d>0.5) g.fillRect(x,y,1,1); }
  return ringCache[col]=c;
}
const FEMN=new Set(['Elena','Priya','Nadia','Grace','Zara','Lena','Ines','Yuki','Rosa','Mae','Hana','Ada','Tess','Ivy','Nina','Wren','Mara','Ruth']);
const AMBN=new Set(['Alex','Sam','Jordan','Riley','Casey','Morgan','Dana','Jesse','Avery','Quinn','Sunny']);
function isFem(s){ if(s.fem==null) s.fem=FEMN.has(s.first)?1:AMBN.has(s.first)?(s.id%2):0; return s.fem; }
function uiSprite(g,s,x,y,f,d){ if(!ATL.ok||!s) return; f=f||0; d=d==null?2:d; const look=lookOf(s); const civ=!!s.civ;
  S(g,`${civ?'c':'s'}${LB(look)}_${d}_${f}`,x,y,civ?null:LV(look)); if(!civ) S(g,`w_${wshape(s.weapon||'rifle')}_${d}_${f}`,x,y); }
/* ---------- fog of war ---------- */
function rebuildFog(){
  const W=MAPW,H=MAPH; if(!T.fogArt){ T.fogArt=document.createElement('canvas'); T.fogArt.width=W; T.fogArt.height=H; T.fogArtImg=T.fogArt.getContext('2d').createImageData(W,H); }
  const val=new Float32Array(MW*MH); for(let i=0;i<MW*MH;i++) val[i]=T.vis[i]?0:T.tiles[i].seen?1:2;
  let lt=null; if(hasMod('night')){ lt=new Float32Array(MW*MH); const src=T.units.filter(u=>u.side==='p'&&!u.dead&&!u.evac).map(u=>[u.x,u.y,3.2]); for(const [k] of T.fire) src.push([k%MW,(k/MW)|0,2.4]); for(let i=0;i<MW*MH;i++){ const x=i%MW,y=(i/MW)|0; let l=0; for(const [sx,sy,r] of src){ l=Math.max(l,1-(dist(x,y,sx,sy)-r)/2.2); } lt[i]=clamp(l,0,1); } }
  const d=T.fogArtImg.data;
  for(let y=0;y<H;y++){ let fy=(y+0.5)/16-0.5; if(fy<0)fy=0; if(fy>MH-1)fy=MH-1; const y0=fy|0, y1=Math.min(MH-1,y0+1), ty=fy-y0;
    for(let x=0;x<W;x++){ let fx=(x+0.5)/16-0.5; if(fx<0)fx=0; if(fx>MW-1)fx=MW-1; const x0=fx|0, x1=Math.min(MW-1,x0+1), tx=fx-x0;
      const v=(val[y0*MW+x0]*(1-tx)+val[y0*MW+x1]*tx)*(1-ty)+(val[y1*MW+x0]*(1-tx)+val[y1*MW+x1]*tx)*ty;
      // smooth fog: visible = clear, seen-but-not-visible = translucent veil, unexplored = solid, soft gradients between
      const sm=q=>q<=0?0:q>=1?1:q*q*(3-2*q); let a;
      if(v<=1) a=112*sm(v); else a=112+104*sm(v-1);
      if(lt){ const l=(lt[y0*MW+x0]*(1-tx)+lt[y0*MW+x1]*tx)*(1-ty)+(lt[y1*MW+x0]*(1-tx)+lt[y1*MW+x1]*tx)*ty; a=Math.max(a,90*(1-sm(l))); }
      a=Math.round(a);
      const i=(y*W+x)*4; d[i]=10; d[i+1]=16; d[i+2]=24; d[i+3]=a; } }
  T.fogArt.getContext('2d').putImageData(T.fogArtImg,0,0); T.fogDirty=false;
}
/* ---------- units ---------- */
function hpBar(g,cx,cy,u){
  const n=u.maxHp, seg=n<=8, w=seg?n*2+1:17, x0=R0(cx-w/2), y0=R0(cy);
  g.fillStyle='#0a0814'; g.fillRect(x0-1,y0-1,w+2,4);
  if(seg){ for(let i=0;i<n;i++){ g.fillStyle=i<u.hp?(u.side==='z'?'#ff4a3a':u.hp<=u.maxHp/3?'#ffa030':'#70e050'):'#3a3448'; g.fillRect(x0+i*2,y0,1,2); } }
  else { const f=Math.max(0,Math.round(16*u.hp/u.maxHp)); g.fillStyle='#3a3448'; g.fillRect(x0,y0,16,2); g.fillStyle=u.side==='z'?'#ff4a3a':u.hp<=u.maxHp/3?'#ffa030':'#70e050'; g.fillRect(x0,y0,f,2); }
}
function selArrow(g,x,y,t){ const b=Math.floor(t*5)%2; x=R0(x); y=R0(y)+b;
  g.fillStyle='#0a0814'; g.fillRect(x-4,y-1,9,1); g.fillRect(x-4,y,9,1); g.fillRect(x-3,y+1,7,1); g.fillRect(x-2,y+2,5,1); g.fillRect(x-1,y+3,3,1); g.fillRect(x,y+4,1,1);
  g.fillStyle='#ffd040'; g.fillRect(x-3,y,7,1); g.fillRect(x-2,y+1,5,1); g.fillRect(x-1,y+2,3,1); g.fillRect(x,y+3,1,1); }
const POSEF={aim:10,recoil:11,hurt:15,crouch:16,reload0:12,reload1:13,reload2:14,attack:11,windup:10,strike:11};
const ZPOSEF={aim:11,attack:11,windup:10,strike:11,hurt:13,recoil:13};
// anime sprite frames. soldiers: 0-3 idle, 4-9 walk, 10 aim, 11 recoil, 12-14 reload, 15 hurt, 16 crouch, 17-19 melee.
// zombies: 0-3 idle sway, 4-9 shamble, 10 windup, 11 lunge, 12 recover, 13 hurt.
function unitFrame(v,t,now,pose){
  const z=v.side==='z';
  if(pose&&!v.walk){
    if(pose==='melee') return 17+Math.min(2,Math.floor((now-v.pose.t0)/110));
    if(z&&pose==='attack'){ const e=now-v.pose.t0; return e<140?10:e<300?11:12; }
    const m=z?ZPOSEF:POSEF; if(m[pose]!=null) return m[pose];
  }
  if(v.walk) return 4+(Math.floor(t*10+v.uid)%6);
  if(!z&&(v.hunker||v.overwatch)) return 16;
  return Math.floor(t*(z?2.2:3)+v.uid*0.7)%4;
}
function spriteTop(name,fy){ const fr=ATLAS_MAP[name]; return fy-(fr?fr[5]:30); }
function bodyName(v,t){ const now=performance.now(), k=dirIndex(v.face); let f=unitFrame(v,t,now,poseOf(v,now)); if(v.side==='z') return `z${v.type}_${k}_${f}`; if(v.vehicle) return 'rig_'+k; const look=LB(lookOf(v.sol)), civ=v.side==='c'||v.civ; if(civ&&f>9&&f!==15) f=f===16?0:Math.floor(t*3)%4; return civ?`c${look>=5?look:5}_${k}_${f}`:`s${look}_${k}_${f}`; }
function drawUnit(g,v,t,over,quiet){
  const now=performance.now();
  let fx=v.rx*AT+8, fy=v.ry*AT+12;
  if(v.kb){ const e=(now-v.kb.t0)/170; if(e>=1) v.kb=null; else { const m=Math.sin(e*Math.PI)*3; fx+=v.kb.dx*m; fy+=v.kb.dy*m; } }
  const flash=v.flashT&&now-v.flashT<220&&Math.floor((now-v.flashT)/55)%2===0;
  const img=flash&&ATLW.img?ATLW.img:null;
  if(v.struct){ const n=structSprite(v); if(v.struct!=='mine') SC(g,'shadow',fx,fy,1.2); S(g,n,fx,fy-3,img); if(v.struct!=='mine'){ const tp=spriteTop(n,fy-3); over.push(()=>hpBar(g,fx,tp-2,v)); } return; }
  const k=dirIndex(v.face); const pose=poseOf(v,now);
  let f=unitFrame(v,t,now,pose);
  if(v.side==='z'){
    const Zb=ZOMBIES[v.type].boss, big=v.type==='brute'||v.type==='bloater'||Zb;
    g.globalAlpha=.6; SC(g,big?'shadow_big':'shadow',fx,fy,Zb?2:1.2); g.globalAlpha=1;
    const bob=0;
    const jy=v.jump?-Math.round(Math.sin(Math.min(1,(performance.now()-v.jump.t0)/v.jump.dur)*Math.PI)*22):0;
    const nm=`z${v.type}_${k}_${f}`; S(g,nm,fx,fy+bob+jy,img);
    const fr=ATLAS_MAP[nm]; const top=fy+jy-(fr?fr[5]:25)-3;
    if(!quiet) over.push(()=>{ hpBar(g,fx,top,v); if(!v.alert) SC(g,'i_question',fx+8,top-4); if(v.marked){ const b=Math.floor(t*4)%2; g.fillStyle='#ff6b35'; g.fillRect(R0(fx)-1,R0(top)-7+b,3,3); g.fillRect(R0(fx)-3,R0(top)-6+b,7,1); g.fillRect(R0(fx),R0(top)-9+b,1,7); } if(v.stun){ txt(g,'..',fx-8,top-8,'#a8dcff'); } if(v.slow){ g.fillStyle='#ffb040'; g.fillRect(R0(fx)-2,R0(fy)+2,5,1); } });
    return;
  }
  const s=v.sol, look=LB(lookOf(s)), vimg=img||LV(lookOf(s));
  if(v.vehicle){ const sel=v.uid===T.sel; SC(g,'shadow_big',fx,fy,1.4); S(g,'rig_'+k,fx,fy,img); over.push(()=>{ const top=fy-22; hpBar(g,fx,top,v); if(v.overwatch) SC(g,'i_eye',fx+12,top-4); if(sel) selArrow(g,fx,top-9,t); else if(v.ap>0&&T.phase==='player'){ for(let i=0;i<v.ap;i++){ g.fillStyle='#0a0814'; g.fillRect(R0(fx-4+i*5)-1,R0(fy+5)-1,4,4); g.fillStyle='#58e0c8'; g.fillRect(R0(fx-4+i*5),R0(fy+5),2,2);} } }); return; }
  if(v.downed){
    const df=v.fallT0?Math.min(4,Math.floor((now-v.fallT0)/100)):4;
    S(g,`die${look}_${Math.cos(v.face)>=0?0:1}_${df}`,fx,fy,vimg);
    over.push(()=>{ if(v.stable||Math.sin(t*6)>-0.2) SC(g,v.stable?'i_crossg':'i_cross',fx,fy-16); if(!v.stable) txt(g,String(v.downed),fx+5,fy-20,'#ffffff'); });
    return;
  }
  const sel=v.uid===T.sel&&v.side==='p'&&!quiet;
  if(v.side==='p'&&!quiet){ g.drawImage(ringSprite(CLASSES[s.cls].color),R0(fx-8),R0(fy-3)); } else SC(g,'shadow',fx,fy);
  const civ=v.side==='c'||v.civ; if(civ&&f>9&&f!==15) f=f===16?0:Math.floor(t*3)%4;
  const bodyN=`${civ?'c':'s'}${civ?(look>=5?look:5):look}_${k}_${f}`;
  S(g,bodyN,fx,fy,civ?img:vimg);
  if(!civ) S(g,`w_${wshape(s.weapon)}_${k}_${f}`,fx,fy,img);
  const topY=spriteTop(bodyN,fy)+2;
  if(!quiet) over.push(()=>{
    const top=topY;
    if(v.infected&&Math.floor(t*3)%3){ g.fillStyle='#0c1213'; g.fillRect(R0(fx)-14,R0(top)-4,7,7); g.fillStyle='#a8f048'; g.fillRect(R0(fx)-13,R0(top)-3,5,5); g.fillStyle='#2c4a10'; g.fillRect(R0(fx)-12,R0(top)-2,1,1); g.fillRect(R0(fx)-10,R0(top)-2,1,1); g.fillRect(R0(fx)-11,R0(top),1,1); }
    if(civ){ if(v.side==='c') SC(g,'i_alert',fx,top-2+(Math.floor(t*4)%2)); return; }
    hpBar(g,fx,top,v);
    if(v.overwatch) SC(g,'i_eye',fx+10,top-4);
    if(v.hunker) SC(g,'i_shield_full',fx+10,top-5);
    if(sel) selArrow(g,fx,top-9,t);
    else if(v.ap>0&&T.phase==='player'){ for(let i=0;i<v.ap;i++){ g.fillStyle='#0a0814'; g.fillRect(R0(fx-4+i*5)-1,R0(fy+3)-1,4,4); g.fillStyle='#58e0c8'; g.fillRect(R0(fx-4+i*5),R0(fy+3),2,2);} }
  });
}
function bres(g,x0,y0,x1,y1,col,skip){ x0=R0(x0);y0=R0(y0);x1=R0(x1);y1=R0(y1); const dx=Math.abs(x1-x0), dy=-Math.abs(y1-y0), sx=x0<x1?1:-1, sy=y0<y1?1:-1; let e=dx+dy, i=0; g.fillStyle=col;
  for(;;){ if(!skip||(i%skip===0)) g.fillRect(x0,y0,1,1); i++; if(x0===x1&&y0===y1) break; const e2=2*e; if(e2>=dy){ e+=dy; x0+=sx; } if(e2<=dx){ e+=dx; y0+=sy; } if(i>800) break; } }
function brackets(g,x,y,w,h,col,o){ g.fillStyle=col; o=o||0; x-=o;y-=o;w+=2*o;h+=2*o;
  g.fillRect(x,y,4,1); g.fillRect(x,y,1,4); g.fillRect(x+w-4,y,4,1); g.fillRect(x+w-1,y,1,4);
  g.fillRect(x,y+h-1,4,1); g.fillRect(x,y+h-4,1,4); g.fillRect(x+w-4,y+h-1,4,1); g.fillRect(x+w-1,y+h-4,1,4); }

/* ---------- light and atmosphere ---------- */
const TODS={ day:{name:'Day',grade:'rgba(255,226,160,.07)'}, overcast:{name:'Overcast',amb:'#b4c2c8'}, dawn:{name:'Dawn',amb:'#d6bcd8',grade:'rgba(255,170,190,.06)'},
  dusk:{name:'Dusk',amb:'#dcb0a2',grade:'rgba(255,130,50,.06)'}, night:{name:'Night',amb:'#5a6cae'}, camp:{name:'',amb:'#a39cae',grade:'rgba(255,190,120,.05)'} };
function pickTod(m){ return hasMod('night')?'night':hasMod('rain')||hasMod('fog')?'overcast':m.type==='final'?'dusk':['day','day','dusk','dawn','overcast'][hashStr(String(m.id)+m.loc)%5]; }
const GLOW={}; function glowSprite(col){ if(GLOW[col]) return GLOW[col]; const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'); const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,col); gr.addColorStop(.35,col.replace(/,[\d.]+\)$/,m=>`,${(parseFloat(m.slice(1))*0.55).toFixed(3)})`)); gr.addColorStop(1,col.replace(/,[\d.]+\)$/,',0)')); g.fillStyle=gr; g.fillRect(0,0,64,64); return GLOW[col]=c; }
function glow(g,col,x,y,r){ g.drawImage(glowSprite(col),x-r,y-r,r*2,r*2); }
function collectLights(t){
  const out=[], now=performance.now();
  for(const [k] of T.fire){ const x=k%MW,y=(k/MW)|0; if(tileAt(x,y).seen) out.push([x*AT+8,y*AT+2,46+5*Math.sin(t*9+k),'rgba(255,176,90,1)','rgba(255,110,30,.30)']); }
  for(const f of T.fx){ const k=(now-f.t0)/f.life; if(k<0||k>1) continue; if(f.k==='flash') out.push([f.x*AT,f.y*AT-6,54*(1-k*.5),'rgba(255,226,170,1)','rgba(255,190,90,.38)']); if(f.k==='boom') out.push([f.x*AT,f.y*AT,(70+f.r*26)*(1-k*.6),'rgba(255,200,130,1)','rgba(255,130,40,.5)']); }
  for(const p of T.props) if(p.light&&tileAt(p.x,p.y).seen) out.push([p.ax+(p.lx||0),p.ay+(p.ly||0),p.light,'rgba(255,214,150,1)','rgba(255,190,110,.20)']);
  if(T.tod==='night'||T.tod==='dusk') for(const u of T.units){ if(u.dead||u.evac||(u.side!=='p'&&!u.boss)) continue; if(u.boss&&!visible(u)) continue; out.push([u.rx*AT+8,u.ry*AT+4,T.tod==='night'?66:44,u.boss?'rgba(255,120,90,1)':'rgba(214,226,255,1)',null]); }
  for(const c of T.caches) if(!c.taken&&tileAt(c.x,c.y).seen) out.push([c.x*AT+8,c.y*AT+4,24+3*Math.sin(t*3),'rgba(255,220,140,1)','rgba(255,200,80,.14)']);
  return out;
}
function applyLight(g,ox,oy,t){
  const tod=TODS[T.tod]||TODS.day, L=collectLights(t);
  if(tod.amb){ const w=lcv.width, h=lcv.height; lg.globalCompositeOperation='source-over'; lg.fillStyle=tod.amb; lg.fillRect(0,0,w,h); lg.globalCompositeOperation='lighter';
    for(const l of L){ const x=(l[0]-ox)/2, y=(l[1]-oy)/2, r=l[2]/2; if(x+r<0||y+r<0||x-r>w||y-r>h) continue; glow(lg,l[3],x,y,r); }
    g.globalCompositeOperation='multiply'; g.imageSmoothingEnabled=true; g.drawImage(lcv,0,0,w,h,0,0,w*2,h*2); g.imageSmoothingEnabled=false; g.globalCompositeOperation='source-over'; }
  g.globalCompositeOperation='lighter'; for(const l of L) if(l[4]) glow(g,l[4],l[0]-ox,l[1]-oy,l[2]*.8); g.globalCompositeOperation='source-over';
  if(tod.grade){ g.fillStyle=tod.grade; g.fillRect(0,0,g.canvas.width,g.canvas.height); }
}
function castShadow(g,n,x,y){ const f=ATLAS_MAP[n]; if(!f||!ATLK.img) return; g.save(); g.translate(R0(x),R0(y)); g.transform(1,0,-.62,.34,0,0); g.globalAlpha=T.tod==='night'?.2:T.tod==='overcast'?.18:.34; g.drawImage(ATLK.img,f[0],f[1],f[2],f[3],-f[4],-f[5],f[2],f[3]); g.restore(); }
function drawMotes(g,t,W,H){ // drifting ash, or embers near fire
  if(hasMod('rain')) return; const ember=T.fire.size>2;
  for(let i=0;i<22;i++){ const s=1+i%3, x=((i*173+t*(5+s*3)+Math.sin(t*.6+i)*9)%(W+20)+W+20)%(W+20)-10, y=((i*97+(ember&&i%2?-t*(16+s*5):t*(4+s*2)))%(H+20)+H+20)%(H+20)-10; g.fillStyle=ember&&i%2?`rgba(255,${140+i*4},60,${.35+.3*Math.sin(t*4+i)})`:'rgba(214,214,204,.22)'; g.fillRect(R0(x),R0(y),1,1); }
}
/* ---------- the world ---------- */
function drawWorld(g,W,H,ox,oy,now,quiet){
  const t=now/1000, nowp=performance.now();
  { const lw=Math.ceil(W/2), lh=Math.ceil(H/2); if(lcv.width!==lw||lcv.height!==lh){ lcv.width=lw; lcv.height=lh; } }
  if(T.mapDirty){ buildProps(); renderStatic(); T.mapDirty=false; }
  g.save(); g.translate(-ox,-oy);
  g.drawImage(T.bg,0,0);
  if(!quiet){
    const sp=T.spawn, open=evacOpen(), ex=sp.x*AT, ey=sp.y*AT, ew=sp.w*AT, eh=sp.h*AT, pu=.5+.5*Math.sin(t*2.5);
    g.fillStyle=open?`rgba(88,220,150,${.13+.07*pu})`:'rgba(200,196,170,.10)'; g.fillRect(ex,ey,ew,eh);
    g.fillStyle=open?'#7af0b0':'#a8a490'; for(let i=0;i<ew;i+=8){ const o=(i+R0(t*8))%ew; g.fillRect(ex+o,ey,Math.min(4,ew-o),1); g.fillRect(ex+ew-o-Math.min(4,ew-o),ey+eh-1,Math.min(4,ew-o),1); } for(let i=0;i<eh;i+=8){ const o=(i+R0(t*8))%eh; g.fillRect(ex+ew-1,ey+o,1,Math.min(4,eh-o)); g.fillRect(ex,ey+eh-o-Math.min(4,eh-o),1,Math.min(4,eh-o)); }
    txt(g,T.siege?'OUTPOST':open?'EVAC':'LZ',ex+4,ey+4,open?'#b8ffd8':'#c8c4b0');
    if(T.siege) drawSiegeOverlay(g,t);
  }
  const u=quiet?null:selUnit();
  if(u&&T.reach&&T.mode==='move'&&T.phase==='player'&&!T.busy) drawReach(g,u,t);
  const list=[];
  for(const p of T.props){ if(tileAt(p.x,p.y).seen) list.push({key:p.key,fn:()=>{ S(g,p.n,p.ax,p.ay); if(p.fire){ const fr=(Math.floor(t*10+p.x))%4; S(g,'fire'+fr,p.ax-8,p.ay-17); } }}); }
  for(const cc of T.caches){ if(cc.taken||!tileAt(cc.x,cc.y).seen) continue; list.push({key:(cc.y+1)*AT-3,fn:()=>{ S(g,cc.special?'cabinet':'cache',cc.x*AT+8,cc.y*AT+8); if(cc.drop&&Math.floor(t*4)%2){ g.fillStyle='#ff3a2a'; g.fillRect(cc.x*AT+7,cc.y*AT-3,3,3); } if(cc.special&&Math.floor(t*4)%2) SC(g,'i_cross',cc.x*AT+8,cc.y*AT-14); if(Math.floor(t*3+cc.x)%4===0){ g.fillStyle='#fff8c0'; const sx=cc.x*AT+4+((t*5|0)%3)*3, sy=cc.y*AT-4; g.fillRect(sx,sy,1,3); g.fillRect(sx-1,sy+1,3,1);} }}); }
  for(const [kk] of T.fire){ const x=kk%MW,y=(kk/MW)|0; if(!tileAt(x,y).seen) continue; list.push({key:(y+1)*AT-1,fn:()=>{ const fr=(Math.floor(t*10+hv(x,y,9)*4))%4; S(g,'fire'+fr,x*AT,(y+1)*AT-22); }}); }
  for(const d of T.dying.slice()){ const e=nowp-d.t0, dur=d.boss?1800:560;
    if(e>=dur){ T.dying.splice(T.dying.indexOf(d),1); if(!T.attract){ T.corpses.push(d); T.mapDirty=true; } continue; }
    if(!T.vis[idx(d.x,d.y)]&&!d.boss) continue;
    if(d.boss) bossDeathFx(d,e,nowp);
    if(d.type==='nest') continue;
    const fi=d.boss?Math.min(4,Math.floor(e/300)):Math.min(4,Math.floor(e/105)); const n=d.type==='human'?`die${LB(d.look||0)}_${d.o}_${fi}`:`zdie_${d.type}_${d.o}_${fi}`;
    const fl=d.boss&&e<1000&&Math.floor(e/70)%2===0&&ATLW.img?ATLW.img:d.type==='human'?LV(d.look||0):null;
    list.push({key:d.y*AT+12,fn:()=>S(g,n,d.x*AT+8,d.y*AT+12,fl)}); }
  const over=[];
  for(const v of T.units){ if(v.dead||v.evac) continue; if(v.side==='z'&&!visible(v)) continue; if(v.side==='c'&&!tileAt(v.x,v.y).seen) continue;
    if(!v.struct&&!v.downed&&v.type!=='nest'){ const n=bodyName(v,t); castShadow(g,n,v.rx*AT+8,v.ry*AT+12); }
    list.push({key:v.ry*AT+12,fn:()=>drawUnit(g,v,t,over,quiet)}); }
  for(const wr of (T.wallRows||[])) list.push({key:wr.y*AT+14,fn:()=>g.drawImage(wr.c,0,wr.y*AT-8)});
  list.sort((a,b)=>a.key-b.key);
  for(const it of list) it.fn();
  if(T.fogArt&&!T.siege&&!T.nofog) g.drawImage(T.fogArt,0,0);
  g.restore();
  applyLight(g,ox,oy,t);
  g.save(); g.translate(-ox,-oy);
  if(hasMod('fog')) drawMist(g,t);
  for(const fn of over) fn();
  if(!quiet&&u) drawAimUI(g,u,t);
  drawFx(g,nowp,t);
  g.restore();
  if(!quiet||T.attract) drawMotes(g,t,W,H);
  if(hasMod('rain')) drawRain(g,t,W,H);
}
function drawReach(g,u,t){
  const r=T.reach, cls=new Uint8Array(MW*MH);
  for(let i=0;i<MW*MH;i++){ if(!isFinite(r.dist[i])) continue; const x=i%MW,y=(i/MW)|0; if(!canEnd(x,y)) continue; cls[i]=r.dist[i]<=r.mob+0.01?1:(u.ap>=2?2:0); }
  const pa=(T.tod==='night'?.34:.22)+0.03*Math.sin(t*3);
  for(let i=0;i<MW*MH;i++){ if(!cls[i]) continue; const x=i%MW,y=(i/MW)|0; tintTile(g,cls[i]===1?`rgba(80,214,190,${pa})`:`rgba(255,190,84,${pa*.95})`,x,y); }
  for(let i=0;i<MW*MH;i++){ if(!cls[i]) continue; const x=i%MW,y=(i/MW)|0, cc=cls[i]; g.fillStyle=cc===1?'#8af4dc':'#ffd488';
    for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){ const nx=x+dx,ny=y+dy; const nc=inB(nx,ny)?cls[idx(nx,ny)]:0; if(cc===1?nc!==1:nc===0){
      if(dy===-1) g.fillRect(x*AT,y*AT,AT,1); if(dy===1) g.fillRect(x*AT,y*AT+AT-1,AT,1); if(dx===-1) g.fillRect(x*AT,y*AT,1,AT); if(dx===1) g.fillRect(x*AT+AT-1,y*AT,1,AT); } } }
}
function bossDeathFx(d,e,nowd){
  if(e<1300&&(!d.fxT||nowd-d.fxT>150)){ d.fxT=nowd; T.shake=Math.max(T.shake,6); SFX.noise(0.25,600+R()*800,0.35);
    const ox=(R()-.5)*2.2, oy=(R()-.5)*2.4-0.6; T.fx.push({k:'flash',x:d.x+.5+ox,y:d.y+.5+oy+0.45,t0:nowd,life:120});
    for(let i=0;i<10;i++) T.parts.push({x:d.x+.5+ox,y:d.y+.5+oy,vx:(R()-.5)*5,vy:(R()-.5)*5-1,life:500+R()*400,t0:nowd,c:pick(['#9a1c14','#c83020','#556b20','#e8d070']),s:3+R()*2}); }
  if(e>=1300&&!d.final){ d.final=true; SFX.boom(); T.shake=16; T.fx.push({k:'boom',x:d.x+.5,y:d.y+.2,r:1,t0:nowd,life:600}); showBanner('Boss defeated','gold'); for(let i=0;i<30;i++) T.parts.push({x:d.x+.5,y:d.y+.3,vx:(R()-.5)*8,vy:(R()-.5)*8,life:700+R()*500,t0:nowd,c:pick(['#9a1c14','#c83020','#556b20']),s:4}); }
}
function hitFor(u,z,kind){ return kind==='knife'?knifeChance(u,z):kind==='machete'||kind==='ram'?100:kind==='chainsaw'?95:kind==='suppress'||kind==='mark'?100:calcShot(u,z,shotOpts(kind)).hit; }
function drawAimUI(g,u,t){
  if(T.phase!=='player'||T.busy) return;
  if(T.reach&&T.mode==='move'){
    const r=T.reach, hvv=T.focus==='map'&&T.cursor?T.cursor:(T.touchPreview||T.hover);
    if(hvv){ const [hx,hy]=hvv, hi=idx(hx,hy);
      if(isFinite(r.dist[hi])&&canEnd(hx,hy)&&(r.dist[hi]<=r.mob+0.01||u.ap>=2)){
        const path=buildPath(r.prev,u.x,u.y,hx,hy), one=r.dist[hi]<=r.mob+0.01, col=one?'#c8fff0':'#ffe0a0'; let px=u.x,py=u.y;
        for(const [qx,qy] of path){ for(let s=1;s<=4;s++){ const ix=px+(qx-px)*s/4, iy=py+(qy-py)*s/4; g.fillStyle='#0c1213'; g.fillRect(R0(ix*AT+7),R0(iy*AT+7),3,3); g.fillStyle=col; g.fillRect(R0(ix*AT+7),R0(iy*AT+7),2,2); } px=qx;py=qy; }
        brackets(g,hx*AT,hy*AT,AT,AT,col,Math.floor(t*4)%2);
        for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){ const cvv=coverAt(hx+dx,hy+dy); if(cvv) SC(g,cvv===2?'i_shield_full':'i_shield_half',hx*AT+8+dx*7,hy*AT+8+dy*7); }
        if(T.touchPreview&&!T.mouse){ const s='TAP AGAIN'; pill(g,hx*AT+8-tw(s)/2-3,hy*AT+20,tw(s)+6,12,col); txt(g,s,hx*AT+8-tw(s)/2,hy*AT+22,'#f1e9d6'); }
        // which infected this tile would see
        if(one&&WEAPONS[u.sol.weapon]) for(const z of T.units) if(z.side==='z'&&!z.dead&&visible(z)&&dist(hx,hy,z.x,z.y)<=SIGHT+.5&&hasLOS(hx,hy,z.x,z.y)) SC(g,'i_eye',z.rx*AT+8,z.ry*AT+14);
      } else if(inB(hx,hy)) brackets(g,hx*AT,hy*AT,AT,AT,'#f1e9d6',0);
    } }
  if(T.mode==='target'&&T.targets){
    for(const z of T.targets){ const sel=z===T.target, cx=z.rx*AT+8, cy=z.ry*AT; if(sel) bres(g,u.rx*AT+8,u.ry*AT+2,cx,cy+2,'#ff6b35',3);
      const rr=sel?10+Math.floor(t*6)%2:8; brackets(g,R0(cx-rr),R0(cy-rr),rr*2,rr*2,sel?'#ff6b35':'#b05030',0);
      const s=hitFor(u,z,T.tact.kind)+'%'; pill(g,cx-tw(s)/2-3,cy+13,tw(s)+6,12,sel?'#ff6b35':null); txt(g,s,cx-tw(s)/2,cy+15,sel?'#ffd488':'#c8c0ae'); } }
  if(T.mode==='area'&&T.tact){
    const R_=(T.tact.range+0.4)*AT; for(let a=0;a<120;a++){ if((a+Math.floor(t*8))%3===0) continue; const an=a/120*Math.PI*2; g.fillStyle='#ff8a4a'; g.fillRect(R0(u.x*AT+8+Math.cos(an)*R_),R0(u.y*AT+8+Math.sin(an)*R_),1,1); }
    if(T.hover){ const [hx,hy]=T.hover; const ok=dist(u.x,u.y,hx,hy)<=T.tact.range+0.4&&tileAt(hx,hy).seen; const rad=T.tact.radius, col=T.tact.kind==='decoy'?'88,200,255':'255,80,36';
      if(T.tact.cone) for(const [x,y] of coneTiles(u,hx,hy,T.tact.range)) tintTile(g,ok?`rgba(255,128,32,${0.32+0.06*Math.sin(t*8)})`:'rgba(138,138,138,.28)',x,y);
      else for(let y=hy-rad;y<=hy+rad;y++)for(let x=hx-rad;x<=hx+rad;x++){ if(!inB(x,y)) continue; const inside=T.tact.kind==='molotov'?cheb(x,y,hx,hy)<=1:dist(x,y,hx,hy)<=rad+0.5; if(!inside) continue; tintTile(g,ok?`rgba(${col},${0.32+0.06*Math.sin(t*8)})`:'rgba(138,138,138,.28)',x,y); }
      if(ok&&!T.tact.cone){ for(let s=0;s<=20;s+=2){ const k=s/20, ax=u.x*AT+8+(hx-u.x)*AT*k, ay=u.y*AT+8+(hy-u.y)*AT*k-Math.sin(k*Math.PI)*24; g.fillStyle='#0c1213'; g.fillRect(R0(ax),R0(ay),3,3); g.fillStyle='#ffb040'; g.fillRect(R0(ax),R0(ay),2,2); } } } }
  if(T.mode==='ally'&&T.targets) T.targets.forEach((a,i)=>{ if(Math.floor(t*4)%2) SC(g,'i_crossg',a.rx*AT+8,a.ry*AT-24); if(i===(T.allyIdx||0)%T.targets.length) brackets(g,R0(a.rx*AT),R0(a.ry*AT-14),16,28,'#7af0b0',Math.floor(t*4)%2); });
  if(T.barrel){ const [bx,by]=T.barrel, rr=9+Math.floor(t*6)%2; bres(g,u.rx*AT+8,u.ry*AT+2,bx*AT+8,by*AT+4,'#ff6b35',3); brackets(g,bx*AT+8-rr,by*AT+4-rr,rr*2,rr*2,'#ff6b35',0); }
  if(T.decoy){ const d=T.decoy; brackets(g,d.x*AT,d.y*AT,AT,AT,'#58c8ff',Math.floor(t*4)%3); }
}
function drawFx(g,nowp,t){
  T.fx=T.fx.filter(f=>nowp-f.t0<f.life);
  if(T.decoy){ S(g,'a_decoy',T.decoy.x*AT+8,T.decoy.y*AT+8); }
  for(const f of T.fx){ const k=(nowp-f.t0)/f.life;
    if(f.k==='tracer'){ if(k<0.8){ g.globalAlpha=1-k; bres(g,f.x0*AT,f.y0*AT-7,f.x1*AT,f.y1*AT-7,k<0.4?'#ffffff':'#ffe080'); bres(g,f.x0*AT,f.y0*AT-6,f.x1*AT,f.y1*AT-6,'#ffb050',2); if(f.shotgun){ bres(g,f.x0*AT,f.y0*AT-7,f.x1*AT+7,f.y1*AT-13,'#ffe080',2); bres(g,f.x0*AT,f.y0*AT-7,f.x1*AT-7,f.y1*AT-1,'#ffe080',2); } g.globalAlpha=1; } }
    if(f.k==='bolt'){ const px=(f.x0+(f.x1-f.x0)*Math.min(1,k*1.6))*AT, py=(f.y0+(f.y1-f.y0)*Math.min(1,k*1.6))*AT-7; const a=Math.atan2(f.y1-f.y0,f.x1-f.x0); bres(g,px,py,px-Math.cos(a)*7,py-Math.sin(a)*7,'#f0e8d0'); }
    if(f.k==='flash'){ if(k<0.7) SC(g,'muzzle',f.x*AT,f.y*AT-7); }
    if(f.k==='spit'){ const px=R0((f.x0+(f.x1-f.x0)*k)*AT), py=R0((f.y0+(f.y1-f.y0)*k)*AT-8-Math.sin(k*Math.PI)*14); g.fillStyle='#2a4a08'; g.fillRect(px-2,py-2,4,4); g.fillStyle='#b8f040'; g.fillRect(px-1,py-2,3,3); g.fillStyle='#f0ffc0'; g.fillRect(px-1,py-2,1,1); }
    if(f.k==='lob'){ const px=R0((f.x0+(f.x1-f.x0)*k)*AT), py=R0((f.y0+(f.y1-f.y0)*k)*AT-(f.rocket?7:Math.sin(k*Math.PI)*24+4)); g.fillStyle='#0c1213'; g.fillRect(px-2,py-2,4,4); g.fillStyle=f.rocket?'#ffb040':'#7a8a48'; g.fillRect(px-1,py-1,2,2); if(f.rocket) for(let i=1;i<6;i++){ g.fillStyle=`rgba(210,206,196,${.5-i*.08})`; g.fillRect(R0(px-(f.x1-f.x0)*i*1.6)-1,R0(py-(f.y1-f.y0)*i*1.6)-1,2+i%2,2+i%2); } }
    if(f.k==='boom'){ const fr=Math.min(6,Math.floor(k*7)); const rr=(8+f.r*14)*(.4+k*1.3); g.strokeStyle=`rgba(255,240,210,${.5*(1-k)})`; g.lineWidth=1; g.beginPath(); g.ellipse(f.x*AT,f.y*AT,rr,rr*.72,0,0,7); g.stroke(); SC(g,'boom'+fr,f.x*AT,f.y*AT-4,f.r>=2?2:1); }
    if(f.k==='slash'){ if(k<0) continue; const sw=f.a-1.2+k*2.4; for(let i=0;i<9;i++){ const a=sw-i*0.17, rr=8+i*0.3; g.fillStyle=i<3?'#ffffff':i<6?'#f0e6c0':'rgba(200,190,150,.6)'; g.fillRect(R0(f.x*AT+Math.cos(a)*rr)-1,R0(f.y*AT-7+Math.sin(a)*rr)-1,2,2); } }
    if(f.k==='smoke'){ const rr=3+k*f.r*7; g.fillStyle=`rgba(70,72,72,${.38*(1-k)})`; g.beginPath(); g.arc(f.x*AT+Math.sin(k*4+f.p)*3,f.y*AT-6-k*20,rr,0,7); g.fill(); }
    if(f.k==='shell'){ const px=f.x*AT+f.vx*k*9, py=f.y*AT-8-Math.sin(k*3.1)*7+k*10; g.fillStyle='#e8b850'; g.fillRect(R0(px),R0(py),2,1); }
    if(f.k==='ring'){ const rr=f.r*AT*k; g.strokeStyle=`rgba(${f.c||'255,190,110'},${.55*(1-k)})`; g.lineWidth=1; g.beginPath(); g.arc(f.x*AT,f.y*AT,rr,0,7); g.stroke(); }
  }
  T.parts=T.parts.filter(p=>nowp-p.t0<p.life);
  for(const p of T.parts){ const k=(nowp-p.t0)/p.life, e=(nowp-p.t0)/1000; if(e<0) continue; g.globalAlpha=k>0.7?(1-k)/.3:1; g.fillStyle=p.c; const s=p.s>3?2:1; g.fillRect(R0((p.x+p.vx*e*(1-k*0.5))*AT),R0((p.y+p.vy*e*(1-k*0.5)+e*e*1.2)*AT-6),s,s); } g.globalAlpha=1;
  T.floaters=T.floaters.filter(f=>nowp-f.t0<1500);
  T.floaters.forEach((f,i)=>{ const k=(nowp-f.t0)/1500; if(k<0) return; g.globalAlpha=k>0.75?(1-k)*4:1; const s=ascii(f.text); let up=0; for(let j=i+1;j<T.floaters.length;j++){ const o=T.floaters[j]; if(Math.abs(o.x-f.x)<2&&Math.abs(o.y-f.y)<.6) up+=9; } const pop=f.big&&k<.12?2:0; txt(g,s,R0(f.x*AT-tw(s)/2),R0(f.y*AT-20-Math.min(1,k*3)*9-up-pop),f.color); }); g.globalAlpha=1;
}
/* ---------- frame ---------- */
function draw(now){
  const g=sg, t=now/1000;
  if(!ATL.ok){ cctx.fillStyle='#0b1112'; cctx.fillRect(0,0,cv.width,cv.height); return; }
  if(T.attract) attractTick(now);
  if(T.siege) siegeUpdate(now);
  if(!T.siege&&!T.nofog&&(T.fogDirty!==false||!T.fogArt)) rebuildFog();
  if(T.pendingCenter&&performance.now()>=T.pendingCenter.t){ const pv=T.units.find(v=>v.uid===T.pendingCenter.uid); T.pendingCenter=null; if(pv&&T.sel===pv.uid&&!pv.dead) camCenter(pv.x,pv.y,true); }
  const c=T.cam, dt=Math.min(.05,(now-(T.lastF||now))/1000); T.lastF=now; const ez=1-Math.exp(-dt*11); if(!T.attract){ c.x+=(c.tx-c.x)*ez; c.y+=(c.ty-c.y)*ez; if(Math.abs(c.tx-c.x)<0.1) c.x=c.tx; if(Math.abs(c.ty-c.y)<0.1) c.y=c.ty; }
  let ox=c.x, oy=c.y;
  if(T.shake>0){ ox+=(R()-.5)*T.shake*0.45; oy+=(R()-.5)*T.shake*0.45; T.shake*=0.88; if(T.shake<0.4) T.shake=0; }
  const fx=Math.floor(ox), fy=Math.floor(oy);
  g.fillStyle='#090d10'; g.fillRect(0,0,VW,VH);
  drawWorld(g,VW,VH,fx,fy,now,!!T.attract);
  if(!T.attract&&!T.siege) bossCheck();
  if(T.bossIntroPending&&T.phase==='player'&&!T.busy&&$('#modal').hidden){ T.bossIntroPending=false; const sc=BOSS_INFO[T.boss.type].scene; if(T.m.story||!G.story.seen[sc]) showScene(sc,()=>{}); }
  cctx.imageSmoothingEnabled=false; cctx.drawImage(scr,-R0((ox-fx)*WZ),-R0((oy-fy)*WZ),VW*WZ,VH*WZ);
  if(CRT&&WZ>=3){ const lh=Math.max(1,Math.floor(WZ/3)); cctx.fillStyle='rgba(0,0,0,.28)'; for(let y=WZ-lh;y<cv.height;y+=WZ) cctx.fillRect(0,y,cv.width,lh); }
  if(!T.attract) renderHUD(now);
}
function loop(now){ requestAnimationFrame(loop); if(!T||$('#tac').hidden) return; try{ draw(now); }catch(e){ if(!loop.err||now-loop.err>2000){ loop.err=now; console.error(e); } } }
/* cheap tooltip text for the tile or unit under the mouse */
function tileTip(x,y,u){
  if(!inB(x,y)||!tileAt(x,y).seen) return null;
  const t=unitAt(x,y);
  if(T.siege){ if(t&&t.struct) return `${BUILD[t.struct].name}${t.lvl>1?' Mk II':''} ${t.hp}/${t.maxHp}. Click to manage`; if(t&&t.side==='p') return `${t.sol.nick||t.sol.last} ${t.hp}/${t.maxHp}`;
    if(t&&t.side==='z') return `${ZOMBIES[t.type].name} ${t.hp}/${t.maxHp}`;
    const sel=T.siege.sel; if(!sel) return null; const why=siegeCanPlace(x,y,sel.startsWith('sol:')?null:sel); if(why) return why; return sel.startsWith('sol:')?'Post soldier here':`Build ${BUILD[sel].name}`; }
  if(t&&t.side==='z'&&visible(t)){ let s=`${ZOMBIES[t.type].name} ${t.hp}/${t.maxHp}${t.alert?'':' · unaware'}${t.slow?' · crippled':''}`; if(u&&T.mode==='move'&&u.ap>0&&validTargets(u,'shoot').includes(t)) s+=` · ${calcShot(u,t).hit}% to hit`; return s; }
  if(t&&t.side==='c'&&t.shelter) return 'Civilian. Keep them alive';
  if(t&&t.side==='c') return 'Survivor. Walk next to them';
  if(t&&t.side==='p'&&t.vehicle) return `The Rig ${t.hp}/${t.maxHp}`;
  if(t&&t.side==='p') return `${t.sol.nick||t.sol.last} ${t.hp}/${t.maxHp}${t.downed?(t.stable?' · stable':' · bleeding out'):''}${t.infected?' · infected':''}`;
  const cc=T.caches.find(c=>c.x===x&&c.y===y&&!c.taken); if(cc) return cc.special?'Patient Zero samples':cc.drop?'Supply drop':'Supply cache';
  if(isRed(tileAt(x,y))) return 'Fuel barrel. Shoot it to set it off';
  if(T.mode==='move'&&u&&T.reach&&isFinite(T.reach.dist[idx(x,y)])&&canEnd(x,y)) return T.reach.dist[idx(x,y)]<=T.reach.mob+0.01?'Move · 1 action':'Dash · 2 actions';
  const o=tileAt(x,y).o; if(o) return `${OBJ[o].name} · ${OBJ[o].cover===2?'full':'half'} cover`;
  if(T.fire.has(idx(x,y))) return 'Burning';
  return null;
}
