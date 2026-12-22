/* ================= MAP GENERATION: six district templates ================= */
const LOC_KIND={'Mercy General Hospital':'hospital','Route 9 Overpass':'highway','Interstate 40 Ramp':'highway','Eastgate Mall':'downtown','Harbor Freight Depot':'industrial',
  "St. Brendan's Church":'cemetery','Greenway Cemetery':'cemetery','Lincoln High School':'suburb','Precinct 14':'downtown','Riverside Apartments':'suburb','Old Cannery':'industrial',
  'Union Station':'downtown','Kessler Pharmacy':'downtown','Northside Water Works':'industrial','Gallo Hardware':'downtown','Cedar Motel':'suburb','Ironbridge Rail Yard':'industrial',
  'City Library':'downtown','Bayview Projects':'suburb','Southgate Supermarket':'downtown','Maple Elementary':'suburb','Halvern Park':'park','Kessler Stadium LZ':'stadium'};
const LOC_SITE={'City Library':'library','Lincoln High School':'school','Maple Elementary':'elementary',"St. Brendan's Church":'church','Precinct 14':'precinct',
  'Eastgate Mall':'mall','Southgate Supermarket':'supermarket','Kessler Pharmacy':'pharmacy','Gallo Hardware':'hardware','Cedar Motel':'motel',
  'Riverside Apartments':'apartments','Bayview Projects':'projects','Union Station':'station','Ironbridge Rail Yard':'railyard','Old Cannery':'cannery','Northside Water Works':'waterworks'};
const SITE_NAME={library:'Library',school:'High School',elementary:'School',church:'Church',precinct:'Police Station',mall:'Shopping Mall',supermarket:'Supermarket',pharmacy:'Pharmacy',
  hardware:'Hardware Store',motel:'Motel',apartments:'Apartments',projects:'Housing Projects',station:'Train Station',railyard:'Rail Yard',cannery:'Factory',waterworks:'Water Works'};
const placeName=(loc,kind)=>SITE_NAME[LOC_SITE[loc]]||KIND_NAME[kind||LOC_KIND[loc]]||'Downtown';
const KIND_NAME={downtown:'Downtown',suburb:'Suburbs',hospital:'Hospital',industrial:'Industrial',park:'Park',cemetery:'Cemetery',highway:'Highway',stadium:'Stadium'};
function nearSet(set,x,y){ for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) if(set.has(idx(x+dx,y+dy))) return true; return false; }
// make every open tile reachable from the spawn: open the cheapest blocker between a sealed pocket and the rest
function ensureConnected(tiles,spawn){
  for(let pass=0;pass<60;pass++){
    const N=MW*MH, seen=new Uint8Array(N), q=[spawn.y*MW+spawn.x]; seen[q[0]]=1;
    while(q.length){ const i=q.pop(), x=i%MW, y=(i/MW)|0; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx, ny=y+dy; if(nx<0||ny<0||nx>=MW||ny>=MH) continue; const j=ny*MW+nx; if(seen[j]||tiles[j].o) continue; seen[j]=1; q.push(j); } }
    let best=-1, bs=1e9;
    for(let i=0;i<N;i++){ const c=tiles[i]; if(!c.o||c.car||c.cont) continue; const x=i%MW, y=(i/MW)|0; let a=false, b=false;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx, ny=y+dy; if(nx<0||ny<0||nx>=MW||ny>=MH) continue; const j=ny*MW+nx; if(tiles[j].o) continue; if(seen[j]) a=true; else b=true; }
      if(a&&b){ const sc=c.o==='wall'?3:c.o==='window'?2:1; if(sc<bs){ bs=sc; best=i; } } }
    if(best<0) return;
    tiles[best].o=null;
  }
}
function genMap(type,kind,loc){
  kind=kind||'downtown';
  const tiles=new Array(MW*MH);
  const base={hospital:'road',industrial:'conc',suburb:'grass',park:'grass',cemetery:'grass',highway:'grass',stadium:'grass'}[kind]||'road';
  for(let i=0;i<MW*MH;i++) tiles[i]={g:base,o:null,v:R(),dec:null,fs:0,seen:false,car:null};
  const t=(x,y)=>tiles[y*MW+x], ok=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH;
  const center=type==='final';
  const spawn=center?{x:14,y:9,w:4,h:4}:{x:1,y:rnd(3,MH-7),w:3,h:4};
  const inSpawn=(x,y,m)=>x>=spawn.x-m&&x<spawn.x+spawn.w+m&&y>=spawn.y-m&&y<spawn.y+spawn.h+m;
  const doors=new Set();
  const fillRect=(x0,y0,w,h,fn)=>{ for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++) if(ok(x,y)) fn(t(x,y),x,y); };
  const blobs=(n,g)=>{ for(let k=n;k>0;k--){ const cx=rnd(0,MW-1),cy=rnd(0,MH-1),r=rnd(2,4); fillRect(cx-r,cy-r,r*2+1,r*2+1,(c,x,y)=>{ if(dist(x,y,cx,cy)<=r+R()*0.8&&!c.o) c.g=g; }); } };
  const freeOut=(x,y)=>ok(x,y)&&!t(x,y).o&&t(x,y).g!=='floor'&&!inSpawn(x,y,1)&&!nearSet(doors,x,y);
  const overlaps=(list,x,y,w,h,m)=>list.some(b=>x<b.x+b.w+m&&x+w+m>b.x&&y<b.y+b.h+m&&y+h+m>b.y);
  const nearSpawn=(x,y,w,h,m)=>x<spawn.x+spawn.w+m&&x+w>spawn.x-m&&y<spawn.y+spawn.h+m&&y+h>spawn.y-m;
  function building(b,o){
    o=o||{}; const fs=o.fs!=null?o.fs:rnd(0,2);
    if(o.walk!==false) fillRect(b.x-1,b.y-1,b.w+2,b.h+2,c=>{ if(!c.o&&c.g!=='floor') c.g=o.walk||'walk'; });
    fillRect(b.x,b.y,b.w,b.h,(c,x,y)=>{ c.g='floor'; c.fs=fs; c.o=(x===b.x||y===b.y||x===b.x+b.w-1||y===b.y+b.h-1)?'wall':null; });
    const sides=shuffle(['n','s','e','w']); const nd=o.doors||rnd(2,3);
    const sidePos=sd=>sd==='n'||sd==='s'?[rnd(b.x+1,b.x+b.w-2),sd==='n'?b.y:b.y+b.h-1]:[sd==='w'?b.x:b.x+b.w-1,rnd(b.y+1,b.y+b.h-2)];
    for(let i=0;i<nd;i++){ const sd=sides[i%4]; const [x,y]=sidePos(sd); t(x,y).o=null; doors.add(idx(x,y));
      if(o.wide||R()<0.35){ const x2=sd==='n'||sd==='s'?x+1:x, y2=sd==='e'||sd==='w'?y+1:y; if(x2<b.x+b.w-1&&y2<b.y+b.h-1){ t(x2,y2).o=null; doors.add(idx(x2,y2)); } } }
    for(let k=o.windows==null?rnd(1,3):o.windows;k>0;k--){ const [x,y]=sidePos(pick(['n','s','e','w'])); if(t(x,y).o==='wall') t(x,y).o='window'; }
    if(o.split!==false){
      if(b.w>=8){ const ix=b.x+Math.floor(b.w/2); for(let y=b.y+1;y<b.y+b.h-1;y++) t(ix,y).o='wall'; const gy=rnd(b.y+1,b.y+b.h-2); t(ix,gy).o=null; doors.add(idx(ix,gy)); }
      else if(b.h>=7){ const iy=b.y+Math.floor(b.h/2); for(let x=b.x+1;x<b.x+b.w-1;x++) t(x,iy).o='wall'; const gx=rnd(b.x+1,b.x+b.w-2); t(gx,iy).o=null; doors.add(idx(gx,iy)); }
    }
    if(o.ruin!==false&&R()<0.3){ const x=rnd(b.x+1,b.x+b.w-2), y=R()<.5?b.y:b.y+b.h-1; t(x,y).o=null; t(x,y).dec='rubble'; doors.add(idx(x,y)); }
    const furn=o.furn||['desk','crate'];
    for(let k=o.nfurn==null?rnd(1,3):o.nfurn;k>0;k--){ const x=rnd(b.x+1,b.x+b.w-2), y=rnd(b.y+1,b.y+b.h-2); if(!t(x,y).o&&!nearSet(doors,x,y)) t(x,y).o=pick(furn); }
  }
  function car2(x,y,h,wreckP){ const x2=h?x+1:x,y2=h?y:y+1; if(!freeOut(x,y)||!freeOut(x2,y2)) return false; const col=pick(['#7a2e26','#3b4c5e','#5e5a4a','#8a7a3a','#2f3a2f','#6d6d6d','#4b2f4a','#a8a69c']), wreck=R()<(wreckP==null?0.3:wreckP);
    t(x,y).o='car'; t(x,y).car={h,p:0,col,wreck}; t(x2,y2).o='car'; t(x2,y2).car={h,p:1,col,wreck}; return true; }
  function cont2(x,y,h){ const x2=h?x+1:x,y2=h?y:y+1; if(!freeOut(x,y)||!freeOut(x2,y2)) return false; const col=pick(['rust','blue','green','yellow']);
    t(x,y).o='container'; t(x,y).cont={h,p:0,col}; t(x2,y2).o='container'; t(x2,y2).cont={h,p:1,col}; return true; }
  function scatter(n,objs,test){ for(let k=n,tries=0;k>0&&tries<400;tries++){ const x=rnd(0,MW-1),y=rnd(0,MH-1); if(freeOut(x,y)&&(!test||test(x,y))){ t(x,y).o=pick(objs); k--; } } }
  function line(x,y,dx,dy,len,o,dir,gapEvery){ for(let i=0;i<len;i++){ const xx=x+dx*i, yy=y+dy*i; if(gapEvery&&i%gapEvery===gapEvery-1) continue; if(freeOut(xx,yy)){ t(xx,yy).o=o; t(xx,yy).dir=dir; } } }
  function decals(n){ for(let k=n;k>0;k--){ const x=rnd(0,MW-1),y=rnd(0,MH-1); if(!t(x,y).o&&!t(x,y).dec) t(x,y).dec=pick(['blood','blood','crack','crack','trash']); } }
  const blds=[];
  // ---------- location-specific sites: every named place gets its own layout ----------
  const site=type==='final'?null:LOC_SITE[loc];
  if(site){
    const door=(x,y)=>{ if(!ok(x,y)) return; const c=t(x,y); c.o=null; doors.add(idx(x,y)); };
    const wallH=(x0,x1,y,gaps)=>{ for(let x=x0;x<=x1;x++){ if(ok(x,y)) t(x,y).o='wall'; } (gaps||[]).forEach(x=>door(x,y)); };
    const wallV=(x,y0,y1,gaps)=>{ for(let y=y0;y<=y1;y++){ if(ok(x,y)) t(x,y).o='wall'; } (gaps||[]).forEach(y=>door(x,y)); };
    const shell=(b,fs,o)=>{ o=o||{};
      fillRect(b.x,b.y,b.w,b.h,(c,x,y)=>{ c.g='floor'; c.fs=fs; c.o=(x===b.x||y===b.y||x===b.x+b.w-1||y===b.y+b.h-1)?'wall':null; c.dec=null; });
      for(let k=o.windows||4;k>0;k--){ const sd=pick(['n','s']); const x=rnd(b.x+2,b.x+b.w-3), y=sd==='n'?b.y:b.y+b.h-1; if(t(x,y).o==='wall'&&!nearSet(doors,x,y)) t(x,y).o='window'; }
      blds.push(b); };
    const floorRect=(x0,y0,w,h,fs)=>fillRect(x0,y0,w,h,c=>{ if(c.g==='floor'&&c.o!=='wall'&&c.o!=='window') c.fs=fs; });
    const put=(x,y,o,dir,force)=>{ if(!ok(x,y)) return false; const c=t(x,y); if(c.o||(!force&&nearSet(doors,x,y))||inSpawn(x,y,1)) return false; c.o=o; if(dir) c.dir=dir; return true; };
    const row=(x0,x1,y,o,dir,skip)=>{ for(let x=x0;x<=x1;x++){ if(skip&&skip(x)) continue; put(x,y,o,dir); } };
    const col=(x,y0,y1,o,dir,skip)=>{ for(let y=y0;y<=y1;y++){ if(skip&&skip(y)) continue; put(x,y,o,dir); } };
    const westEntry=(b)=>{ const y=clamp(spawn.y+1,b.y+1,b.y+b.h-3); door(b.x,y); door(b.x,y+1); const y2=y<b.y+b.h/2?rnd(Math.ceil(b.y+b.h/2),b.y+b.h-2):rnd(b.y+1,Math.floor(b.y+b.h/2)); door(b.x,y2); return y; };
    const street=(x0,x1,parked)=>{ fillRect(x0,0,x1-x0+1,MH,c=>{ c.g='road'; }); fillRect(x1,0,1,MH,c=>{ c.g='walk'; });
      for(let k=parked||rnd(3,5),tries=0;k>0&&tries<200;tries++){ if(car2(rnd(x0,x1-2),rnd(0,MH-2),false,0.35)) k--; } };
    const lot=(x0,y0,w,h,cars)=>{ fillRect(x0,y0,w,h,c=>{ c.g='road'; }); for(let k=cars,tries=0;k>0&&tries<200;tries++){ if(car2(rnd(x0,x0+w-2),rnd(y0,y0+h-2),R()<0.6,0.3)) k--; } };
    const cy=Math.floor(MH/2)-1;

    if(site==='library'){
      street(0,4,3);
      const b={x:6,y:1,w:25,h:20}; shell(b,0); const ey=westEntry(b);
      floorRect(7,2,6,18,1); col(11,ey-3,ey+4,'counter','v',y=>y===ey||y===ey+1);             // circulation desk
      wallV(13,2,19,[4,ey,ey+1,16]);
      for(const y of [3,6,9,12,15,18]) row(15,23,y,'bookshelf','h',x=>x===19);                // the stacks
      wallV(25,2,19,[5,11,12,17]); floorRect(26,2,4,18,4);
      for(const y of [4,8,12,16]) put(27,y,'table',null,true);
      col(29,2,19,'bookshelf','v',y=>y%4===2);
      put(8,3,'desk'); put(8,18,'vending'); put(26,19,'planter');
    }
    else if(site==='school'||site==='elementary'){
      const elem=site==='elementary';
      lot(0,0,5,MH,rnd(3,5));
      const b=elem?{x:6,y:1,w:25,h:13}:{x:6,y:1,w:25,h:20}; shell(b,0);
      const cyy=elem?7:cy; door(b.x,cyy); door(b.x,cyy+1); door(b.x+b.w-1,cyy); door(b.x+b.w-1,cyy+1);
      // central hallway lined with lockers
      wallH(b.x+1,b.x+b.w-2,cyy-1); wallH(b.x+1,b.x+b.w-2,cyy+2);
      floorRect(b.x+1,cyy,b.w-2,2,2);
      // classrooms on the north side
      const rooms=[[7,13],[15,21],[23,29]];
      for(const [x0,x1] of rooms){ wallV(x1+1,b.y+1,cyy-2); door(x0+2,cyy-1); door(x1-1,cyy-1);
        for(let y=b.y+2;y<cyy-2;y+=2) for(let x=x0+1;x<x1;x+=2) put(x,y,'schooldesk');
        put(x1-1,b.y+1,'desk',null,true); }
      for(let x=b.x+2;x<b.x+b.w-2;x+=3) put(x,cyy+2,'lockers','h',true);
      for(const [x0] of rooms) door(x0+2,cyy+2);
      if(!elem){
        // gym and cafeteria on the south side
        wallV(20,cyy+3,b.y+b.h-2,[cyy+5]); floorRect(7,cyy+3,13,b.y+b.h-cyy-4,5);
        row(8,18,b.y+b.h-2,'bench','h',x=>x%3===0);
        floorRect(21,cyy+3,9,b.y+b.h-cyy-4,1);
        for(const [x,y] of [[23,cyy+5],[27,cyy+5],[23,cyy+8],[27,cyy+8]]) put(x,y,'table',null,true);
        put(29,b.y+b.h-2,'vending',null,true); door(12,cyy+2); door(25,cyy+2);
      } else {
        door(12,cyy+2); door(24,cyy+2); wallV(18,cyy+3,b.y+b.h-2,[cyy+4]);
        for(let y=cyy+3;y<b.y+b.h-1;y+=2) for(let x=8;x<17;x+=2) put(x,y,'schooldesk');
        for(const [x,y] of [[21,cyy+4],[26,cyy+4]]) put(x,y,'table',null,true);
        // playground in the yard
        fillRect(6,15,26,7,c=>{ c.g='grass'; });
        row(6,31,15,'fence','h',x=>x%5===0||x===18||x===19);
        for(const [x,y] of [[10,18],[16,19],[23,18]]) put(x,y,'slide');
        row(26,30,20,'bench','h',x=>x%2); scatter(5,['bigtree','tree'],(x,y)=>y>15);
      }
    }
    else if(site==='church'){
      fillRect(0,0,MW,MH,c=>{ c.g='grass'; });
      fillRect(0,cy,9,2,c=>{ c.g='walk'; });
      const b={x:9,y:4,w:22,h:14}; shell(b,1,{windows:6});
      const ay=cy; door(b.x,ay); door(b.x,ay+1); door(16,b.y); door(16,b.y+b.h-1);
      floorRect(b.x+1,ay,b.w-2,2,4);                                                           // red carpet aisle
      for(let x=12;x<=24;x+=2){ col(x,b.y+1,ay-1,'pew','v'); col(x,ay+2,b.y+b.h-2,'pew','v'); }
      put(28,ay,'altar',null,true); put(28,ay+1,'altar',null,true);
      wallV(26,b.y+1,b.y+4,[]); wallH(26,29,b.y+4,[27]);                                     // vestry
      put(28,b.y+1,'bookshelf','h',true); put(29,b.y+2,'desk',null,true);
      // churchyard graves
      for(let gy=1;gy<MH-1;gy+=2) for(let gx=1;gx<MW-1;gx+=2){ if(t(gx,gy).g==='floor'||t(gx,gy).o||Math.abs(gy-cy)<2||R()<0.45) continue; if(gx>=b.x-1&&gx<=b.x+b.w&&gy>=b.y-1&&gy<=b.y+b.h) continue; put(gx,gy,'grave'); }
      scatter(rnd(5,8),['bigtree']); for(let y=0;y<MH;y++)for(let x=0;x<MW;x++) if(t(x,y).o==='bigtree'&&R()<0.5) t(x,y).dead=true;
    }
    else if(site==='precinct'){
      lot(0,0,6,MH,rnd(3,5));
      for(let k=0;k<3;k++) line(rnd(1,4),rnd(1,MH-4),0,1,3,'jersey','v');
      const b={x:7,y:2,w:24,h:18}; shell(b,2); const ey=westEntry(b);
      col(12,b.y+2,b.y+b.h-3,'counter','v',y=>y===ey||y===ey+1||y===b.y+3);                  // front desk
      wallV(14,b.y+1,b.y+b.h-2,[ey,ey+1,b.y+3]);
      wallH(15,29,9,[18,25]); wallH(15,29,13,[17,27]);
      wallV(22,b.y+1,8,[5]);
      for(let y=4;y<=7;y+=3) for(let x=16;x<=20;x+=2) put(x,y,'desk');                          // bullpen
      row(23,29,b.y+1,'lockers','h'); put(25,6,'crate'); put(27,6,'crate'); put(28,4,'cabinet'==='cabinet'?'desk':'desk');   // armory
      // holding cells along the south wall
      for(let x=15;x<=29;x++) if(t(x,14).o!=='wall') t(x,14).o=null;
      for(let x=15;x<=28;x+=4){ wallV(x,15,b.y+b.h-2); }
      row(16,28,14,'bars','h',x=>(x-15)%4===0||(x-15)%4===2); for(let x=17;x<=29;x+=4) door(x,14);
      for(let x=16;x<=28;x+=4) put(x+1,b.y+b.h-2,'bed',null,true);
      put(8,3,'vending'); put(8,b.y+b.h-2,'planter');
    }
    else if(site==='mall'){
      lot(0,0,5,MH,rnd(4,6));
      const b={x:5,y:0,w:27,h:22}; shell(b,1,{windows:0});
      door(b.x,cy); door(b.x,cy+1); door(b.x,cy+4); door(b.x,cy-3);
      floorRect(6,7,25,8,1);
      // storefronts north and south of the concourse
      wallH(6,30,7); wallH(6,30,14);
      for(let x=11;x<=26;x+=5){ wallV(x,1,6); wallV(x,15,20); }
      const shops=[[6,10],[12,15],[17,20],[22,25],[27,30]];
      shops.forEach(([x0,x1],i)=>{ const dx=x0+Math.floor((x1-x0)/2); door(dx,7); door(dx+1,7); door(dx,14); door(dx+1,14);
        for(let x=x0;x<=x1;x++){ if(t(x,7).o==='wall'&&R()<0.5) t(x,7).o='window'; if(t(x,14).o==='wall'&&R()<0.5) t(x,14).o='window'; }
        const kind=i%3; floorRect(x0,1,x1-x0+1,6,[4,0,2][kind]); floorRect(x0,15,x1-x0+1,6,[0,2,4][kind]);
        for(const [y0,y1] of [[2,5],[16,19]]) for(let y=y0;y<=y1;y+=3) row(x0+1,x1-1,y,kind===2&&y0===16?'table':'shelf','h',x=>x===dx||x===dx+1); });
      for(const x of [9,15,21,27]){ put(x,10,'planter',null,true); put(x+1,11,'bench','h',true); }
      put(12,9,'counter','h',true); put(24,12,'counter','h',true); put(18,9,'vending',null,true); put(30,12,'vending',null,true);
    }
    else if(site==='supermarket'){
      lot(0,0,7,MH,rnd(4,6)); scatter(rnd(3,5),['cart'],(x,y)=>x<6);
      const b={x:7,y:1,w:24,h:20}; shell(b,2); westEntry(b);
      for(let y=3;y<=18;y+=3) put(10,y,'counter','v',true);                                     // checkout lanes
      for(const y of [3,6,9,12,15,18]) row(13,26,y,'shelf','h',x=>x===19||x===20);              // aisles
      wallV(28,b.y+1,b.y+b.h-2,[5,cy,16]); for(let y=3;y<=18;y+=2) put(29,y,R()<0.6?'crate':'barrel',null,true);   // stockroom
      scatter(rnd(4,6),['cart'],(x,y)=>t(x,y).g==='floor'&&x>10&&x<28);
    }
    else if(site==='pharmacy'||site==='hardware'){
      street(0,3,2); fillRect(4,0,1,MH,c=>{ c.g='walk'; });
      const hw=site==='hardware';
      const b=hw?{x:6,y:3,w:17,h:15}:{x:8,y:4,w:15,h:13}; shell(b,hw?5:3); westEntry(b);
      if(hw){ for(let x=10;x<=20;x+=3) col(x,b.y+2,b.y+b.h-3,'shelf','v',y=>y===cy||y===cy+1); put(8,b.y+2,'counter','h',true); put(9,b.y+2,'counter','h',true);
        door(b.x+b.w-1,cy); door(b.x+b.w-1,cy+1);
        fillRect(23,1,9,MH-2,c=>{ c.g='gravel'; }); row(23,31,1,'fence','h',x=>x%6===0); row(23,31,MH-2,'fence','h',x=>x%6===3); col(31,1,MH-2,'fence','v',y=>y%5===0);
        scatter(rnd(8,12),['crate','crate','tires','barrel'],(x,y)=>x>23);
      } else {
        for(const y of [6,9,12,14]) row(11,18,y,'shelf','h',x=>x===14||x===15);
        col(21,b.y+2,b.y+b.h-3,'counter','v',y=>y===cy); put(20,b.y+1,'lockers','h',true); put(10,b.y+b.h-2,'vending',null,true);
        door(b.x+b.w-1,b.y+2);
        fillRect(23,0,MW-23,MH,c=>{ c.g='road'; }); for(let k=rnd(3,5),tries=0;k>0&&tries<200;tries++){ if(car2(rnd(24,MW-2),rnd(0,MH-2),R()<0.5,0.4)) k--; }
        scatter(rnd(4,6),['dumpster','crate','barrel'],(x,y)=>x>22);
      }
    }
    else if(site==='motel'){
      lot(0,0,MW,MH,0); fillRect(0,0,5,MH,c=>{ c.g='road'; });
      // north wing of rooms
      const nb={x:8,y:1,w:24,h:6}; shell(nb,4,{windows:0});
      for(let x=12;x<nb.x+nb.w-1;x+=4) wallV(x,2,5);
      for(let x=nb.x;x<nb.x+nb.w-1;x+=4){ door(x+2,nb.y+nb.h-1); if(t(x+1,nb.y+nb.h-1).o==='wall') t(x+1,nb.y+nb.h-1).o='window'; put(x+2,3,'bed',null,true); put(x+3,2,'desk',null,true); }
      fillRect(8,7,24,1,c=>{ c.g='walk'; });
      // east wing
      const eb={x:25,y:9,w:7,h:12}; shell(eb,4,{windows:0});
      for(let y=12;y<eb.y+eb.h-1;y+=3) wallH(26,30,y);
      for(let y=eb.y+1;y<eb.y+eb.h-1;y+=3){ door(eb.x,y+1); put(28,y+1,'bed',null,true); put(30,y,'desk',null,true); }
      fillRect(24,9,1,12,c=>{ c.g='walk'; });
      // office
      const ob={x:8,y:13,w:7,h:7}; shell(ob,1); door(ob.x+ob.w-1,15); door(ob.x+3,ob.y); row(9,12,16,'counter','h',x=>x===10); put(13,19,'vending',null,true);
      put(16,8,'vending',null,true); put(18,8,'vending',null,true);
      for(let k=rnd(5,7),tries=0;k>0&&tries<300;tries++){ if(car2(rnd(9,22),rnd(9,19),false,0.35)) k--; }
    }
    else if(site==='apartments'||site==='projects'){
      const proj=site==='projects';
      street(0,4,3);
      fillRect(5,0,MW-5,MH,c=>{ c.g=proj?'conc':'grass'; });
      const blocks=proj?[{x:7,y:1,w:11,h:8},{x:7,y:13,w:11,h:8},{x:21,y:1,w:10,h:8},{x:21,y:13,w:10,h:8}]:[{x:7,y:1,w:24,h:8},{x:7,y:13,w:24,h:8}];
      for(const b of blocks){ shell(b,proj?5:4,{windows:5});
        const hy=b.y+Math.floor(b.h/2); wallH(b.x+1,b.x+b.w-2,hy); door(b.x,hy-1); door(b.x+b.w-1,hy-1);
        for(let x=b.x+4;x<b.x+b.w-1;x+=4){ wallV(x,b.y+1,b.y+b.h-2,[]); door(x,hy-1); }
        for(let x=b.x+1;x<b.x+b.w-1;x+=4){ for(const y of [b.y+1,b.y+b.h-2]) put(x+1,y,pick(['desk','bed','desk']),null,true); door(x+2,hy); }
        for(let x=b.x+1;x<b.x+b.w-1;x++) if(t(x,hy-1).o==='wall') t(x,hy-1).o=null; }
      // courtyard
      const cyard=proj?['barrel','tires','dumpster','sandbag']:['bench','bigtree','tree','planter'];
      scatter(rnd(8,12),cyard,(x,y)=>x>5&&t(x,y).g!=='floor');
      if(proj){ for(let k=rnd(3,5),tries=0;k>0&&tries<200;tries++){ if(car2(rnd(5,MW-2),rnd(9,12),true,0.9)) k--; } line(19,0,0,1,MH,'fence','v',4); }
    }
    else if(site==='station'){
      const b={x:6,y:2,w:13,h:18}; shell(b,1,{windows:5}); westEntry(b);
      for(let y=4;y<=17;y+=3) row(8,15,y,'bench','h',x=>x===11||x===12);
      col(17,b.y+2,b.y+b.h-3,'counter','v',y=>y%4===0); put(7,b.y+1,'vending',null,true); put(7,b.y+b.h-2,'vending',null,true);
      door(b.x+b.w-1,5); door(b.x+b.w-1,10); door(b.x+b.w-1,15);
      // platforms and tracks to the east
      fillRect(19,0,MW-19,MH,c=>{ c.g='walk'; });
      for(const ry of [3,4,9,10,15,16]) fillRect(19,ry,MW-19,1,c=>{ c.g='rail'; });
      for(const ry of [3,15]){ let x=rnd(21,24); for(let k=0;k<3;k++){ cont2(x,ry,true); x+=2; } }
      for(const py of [6,7,12,13,18,19]) row(20,31,py,'bench','h',x=>x%4);
      fillRect(0,0,5,MH,c=>{ c.g='road'; }); fillRect(5,0,1,MH,c=>{ c.g='walk'; });
    }
    else if(site==='railyard'){
      fillRect(0,0,MW,MH,c=>{ c.g='gravel'; });
      const tracks=[2,5,8,13,16,19];
      for(const ry of tracks) fillRect(0,ry,MW,1,c=>{ c.g='rail'; });
      for(const ry of tracks){ let x=rnd(6,10); while(x<MW-3){ if(R()<0.75) cont2(x,ry,true); x+=2+(R()<0.3?2:0); } }
      const sh={x:rnd(10,20),y:10,w:6,h:2+1}; shell(sh,5,{windows:1}); door(sh.x,11); door(sh.x+sh.w-1,11);
      scatter(rnd(6,10),['crate','barrel','tires']);
    }
    else if(site==='cannery'){
      fillRect(0,0,MW,MH,c=>{ c.g='conc'; });
      const b={x:6,y:2,w:26,h:16}; shell(b,5,{windows:3}); westEntry(b);
      for(const x of [12,16,22,26]){ door(x,b.y+b.h-1); }                                        // loading doors
      for(const y of [5,9,13]) row(9,24,y,'machine','h',x=>x===16||x===17);                     // canning lines
      for(const [x,y] of [[28,4],[28,7],[28,10],[28,13]]) put(x,y,'tank',null,true);
      scatter(rnd(6,9),['crate','crate','barrel'],(x,y)=>t(x,y).g==='floor');
      for(let k=0;k<4;k++) cont2(rnd(8,28),rnd(19,20),true);
    }
    else if(site==='waterworks'){
      fillRect(0,0,MW,MH,c=>{ c.g='conc'; });
      for(const [x0,y0] of [[8,2],[8,14],[21,2]]){ for(let y=y0;y<y0+5;y+=2) for(let x=x0;x<x0+7;x+=2) put(x,y,'tank',null,true);
        row(x0-1,x0+7,y0-1,'fence','h',x=>x===x0+3); row(x0-1,x0+7,y0+5,'fence','h',x=>x===x0+3); }
      const ph={x:21,y:12,w:10,h:8}; shell(ph,5); door(ph.x,15); door(ph.x,16); door(ph.x+4,ph.y);
      row(23,29,14,'machine','h',x=>x===26); row(23,29,17,'machine','h',x=>x===26); put(29,ph.y+ph.h-2,'desk',null,true);
      scatter(rnd(5,8),['barrel','crate']);
    }
    for(let y=spawn.y;y<spawn.y+spawn.h;y++)for(let x=spawn.x;x<spawn.x+spawn.w;x++){ const c=t(x,y); if(c.g==='floor'){ c.g='walk'; } }
    decals(rnd(10,18));
    // sweep: never leave a door blocked, and clear the spawn
    for(const d of doors){ const x=d%MW,y=(d/MW)|0; t(x,y).o=null; }
    for(let y=spawn.y-1;y<=spawn.y+spawn.h;y++)for(let x=spawn.x-1;x<=spawn.x+spawn.w;x++){ if(!ok(x,y)) continue; const c=t(x,y); if(c.o&&c.o!=='wall'){ if(c.car||c.cont){ for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx,ny=y+dy; if(ok(nx,ny)&&(t(nx,ny).car||t(nx,ny).cont)&&t(nx,ny).o===c.o){ t(nx,ny).o=null; t(nx,ny).car=null; t(nx,ny).cont=null; } } } c.o=null; c.car=null; c.cont=null; } }
    ensureConnected(tiles,spawn);
    return {tiles,spawn};
  }
  if(kind==='downtown'){
    blobs(rnd(2,4),'grass');
    for(let tries=0,target=rnd(6,9);tries<400&&blds.length<target;tries++){ const w=rnd(5,10),h=rnd(4,7),x=rnd(1,MW-w-1),y=rnd(1,MH-h-1); if(nearSpawn(x,y,w,h,3)||overlaps(blds,x,y,w,h,2)) continue; blds.push({x,y,w,h}); }
    for(const b of blds) building(b);
    for(let k=rnd(9,13),tries=0;k>0&&tries<300;tries++){ const x=rnd(0,MW-2),y=rnd(0,MH-2); if(t(x,y).g!=='walk'&&car2(x,y,R()<0.55)) k--; }
    for(let k=rnd(4,7);k>0;k--) line(rnd(0,MW-1),rnd(0,MH-1),...(R()<.5?[1,0]:[0,1]),rnd(2,3),'sandbag');
    scatter(rnd(6,10),['dumpster','crate','crate'],(x,y)=>t(x,y).g==='walk');
    scatter(rnd(4,8),['barrel','barrel','tires']);
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++) if(t(x,y).g==='grass'&&R()<0.07&&freeOut(x,y)) t(x,y).o='tree';
  }
  else if(kind==='suburb'){
    const ry=rnd(9,11), rx=rnd(14,18);
    fillRect(0,ry,MW,3,c=>c.g='road'); fillRect(0,ry-1,MW,1,c=>c.g='walk'); fillRect(0,ry+3,MW,1,c=>c.g='walk');
    fillRect(rx,0,3,MH,c=>c.g='road'); fillRect(rx-1,0,1,MH,c=>{ if(c.g!=='road') c.g='walk'; }); fillRect(rx+3,0,1,MH,c=>{ if(c.g!=='road') c.g='walk'; });
    const lots=[[0,0,rx-1,ry-1],[rx+4,0,MW-rx-4,ry-1],[0,ry+4,rx-1,MH-ry-4],[rx+4,ry+4,MW-rx-4,MH-ry-4]];
    for(const [lx,ly,lw,lh] of lots){
      let x=lx+1;
      while(x<lx+lw-6){ const w=rnd(5,7), h=Math.min(lh-3,rnd(4,5)); if(h<4) break;
        const top=ly<ry; const y=top?ly+lh-h-1:ly+1;
        if(!nearSpawn(x,y,w,h,2)){ const b={x,y,w,h}; blds.push(b); building(b,{fs:pick([0,4,4,1]),walk:false,furn:['desk','desk','crate'],split:w>=7});
          // fenced yard on the far side
          const fy=top?y-1:y+h; const yy=top?Math.max(ly,y-3):Math.min(ly+lh-1,y+h+2);
          line(x-1,yy,1,0,w+2,'fence','h',4); line(x-1,Math.min(fy,yy),0,1,Math.abs(yy-fy)+1,'fence','v'); line(x+w,Math.min(fy,yy),0,1,Math.abs(yy-fy)+1,'fence','v');
          const tx=rnd(x,x+w-1), ty=top?rnd(Math.max(ly,y-2),y-1):rnd(y+h,Math.min(ly+lh-1,y+h+1)); if(freeOut(tx,ty)) t(tx,ty).o='bigtree';
        }
        x+=w+rnd(2,3);
      }
    }
    for(let k=rnd(5,8),tries=0;k>0&&tries<200;tries++){ const x=rnd(0,MW-2),y=rnd(ry,ry+1); if(car2(x,y,true,0.4)) k--; }
    for(let k=rnd(2,4),tries=0;k>0&&tries<200;tries++){ const x=rnd(rx,rx+1),y=rnd(0,MH-2); if(car2(x,y,false,0.4)) k--; }
    scatter(rnd(6,10),['bigtree','tree','tree']); scatter(rnd(3,5),['barrel','tires','crate']);
  }
  else if(kind==='hospital'){
    fillRect(0,0,8,MH,c=>c.g='road'); fillRect(8,0,1,MH,c=>c.g='walk');
    const b={x:10,y:1,w:MW-11,h:MH-2}; blds.push(b);
    fillRect(b.x-1,b.y-1,b.w+2,b.h+2,c=>{ if(c.g!=='road') c.g='walk'; });
    fillRect(b.x,b.y,b.w,b.h,(c,x,y)=>{ c.g='floor'; c.fs=3; c.o=(x===b.x||y===b.y||x===b.x+b.w-1||y===b.y+b.h-1)?'wall':null; });
    const cy=b.y+Math.floor(b.h/2)-1, cx=b.x+Math.floor(b.w/2);
    // corridors and room walls
    for(let x=b.x+1;x<b.x+b.w-1;x++){ t(x,cy-1).o='wall'; t(x,cy+2).o='wall'; }
    for(let y=b.y+1;y<b.y+b.h-1;y++){ if(y>=cy-1&&y<=cy+2) continue; t(cx,y).o='wall'; t(cx+3,y).o='wall'; }
    for(let y=cy;y<=cy+1;y++){ t(cx,y).o=null; t(cx+3,y).o=null; }
    for(const yy of [cy-1,cy+2]) for(const rxx of [b.x+2,b.x+6,cx-3,cx+5,cx+8,b.x+b.w-4]){ if(rxx>b.x&&rxx<b.x+b.w-1&&t(rxx,yy).o==='wall'&&rxx!==cx&&rxx!==cx+3){ t(rxx,yy).o=null; doors.add(idx(rxx,yy)); } }
    for(const xx of [b.x+5,b.x+b.w-6]) for(let y=b.y+1;y<b.y+b.h-1;y++){ if(y>=cy-1&&y<=cy+2) continue; if(!t(xx,y).o) t(xx,y).o='wall'; }
    for(const xx of [b.x+5,b.x+b.w-6]) for(const yy of [b.y+3,b.y+b.h-4]){ if(t(xx,yy).o==='wall'){ t(xx,yy).o=null; doors.add(idx(xx,yy)); } }
    for(const yy of [cy,cy+1]){ t(b.x,yy).o=null; doors.add(idx(b.x,yy)); t(b.x+b.w-1,yy).o=null; doors.add(idx(b.x+b.w-1,yy)); }
    for(let k=0;k<6;k++){ const x=rnd(b.x+1,b.x+b.w-2); const y=R()<.5?b.y:b.y+b.h-1; if(t(x,y).o==='wall') t(x,y).o='window'; }
    for(let y=b.y+1;y<b.y+b.h-1;y++)for(let x=b.x+1;x<b.x+b.w-1;x++){ if(t(x,y).o||nearSet(doors,x,y)) continue; if(y>=cy&&y<=cy+1) continue;
      const wallN=t(x,y-1).o==='wall', wallS=t(x,y+1).o==='wall';
      if((wallN||wallS)&&R()<0.38) t(x,y).o=R()<0.75?'bed':'desk'; else if(R()<0.04) t(x,y).o='crate';
      if(R()<0.08) t(x,y).dec='blood'; }
    for(let k=rnd(5,7),tries=0;k>0&&tries<200;tries++){ const x=rnd(1,5),y=rnd(0,MH-2); if(car2(x,y,false,0.25)) k--; }
    scatter(3,['jersey'],(x,y)=>t(x,y).g==='road');
  }
  else if(kind==='industrial'){
    blobs(rnd(3,5),'gravel');
    const rails=[rnd(3,5),rnd(15,17)]; for(const ry of rails) fillRect(0,ry,MW,1,c=>{ c.g='rail'; });
    for(let tries=0,target=rnd(2,3);tries<300&&blds.length<target;tries++){ const w=rnd(8,12),h=rnd(5,7),x=rnd(5,MW-w-1),y=rnd(1,MH-h-1);
      if(nearSpawn(x,y,w,h,3)||overlaps(blds,x,y,w,h,2)||rails.some(r=>r>=y-1&&r<=y+h)) continue; blds.push({x,y,w,h}); }
    for(const b of blds) building(b,{fs:5,walk:'conc',wide:true,doors:3,furn:['crate','crate','barrel','tires'],nfurn:rnd(4,7),split:false,windows:1});
    for(let k=rnd(10,15),tries=0;k>0&&tries<500;tries++){ const h=R()<0.6, x=rnd(4,MW-3),y=rnd(0,MH-3); if(t(x,y).g==='rail'||t(h?x+1:x,h?y:y+1).g==='rail') continue; if(cont2(x,y,h)){ k--; if(R()<0.5) cont2(h?x:x+1,h?y+1:y,h); } }
    scatter(rnd(8,12),['crate','barrel','barrel','tires','dumpster']);
    for(let k=rnd(2,4),tries=0;k>0&&tries<200;tries++){ if(car2(rnd(0,MW-2),rnd(0,MH-2),R()<.5,0.7)) k--; }
  }
  else if(kind==='park'||kind==='cemetery'||kind==='stadium'){
    blobs(rnd(2,4),'grass');
    const py=rnd(8,13), px=rnd(12,20);
    fillRect(0,py,MW,2,c=>c.g='walk'); fillRect(px,0,2,MH,c=>c.g='walk');
    if(kind==='cemetery'){
      const ch={x:px+4,y:rnd(2,4),w:rnd(6,8),h:5}; if(ch.x+ch.w<MW-1){ blds.push(ch); building(ch,{fs:0,furn:['desk','bench'],split:false,doors:2}); }
      for(let gy=1;gy<MH-1;gy+=3)for(let gx=4;gx<MW-1;gx+=2){ if(Math.abs(gy-py)<2||Math.abs(gx-px)<2||R()<0.25) continue; if(freeOut(gx,gy)) t(gx,gy).o='grave'; }
      scatter(rnd(4,7),['bigtree']); for(let y=0;y<MH;y++)for(let x=0;x<MW;x++) if(t(x,y).o==='bigtree'&&R()<0.6) t(x,y).dead=true;
      line(3,0,0,1,MH,'fence','v',5);
    } else if(kind==='park'){
      scatter(rnd(14,20),['bigtree','bigtree','tree']); line(rnd(4,8),py-1,1,0,rnd(5,9),'bench','h',2); line(px+3,py+2,1,0,rnd(4,7),'bench','h',2);
      const pv={x:rnd(20,24),y:py+3,w:6,h:4}; if(pv.y+pv.h<MH-1){ blds.push(pv); building(pv,{fs:1,split:false,doors:2,furn:['crate','desk']}); }
      scatter(rnd(3,5),['sandbag','crate']);
    } else { // stadium: open field with a military perimeter around the LZ
      scatter(rnd(6,9),['bigtree','tree']);
      for(let x=spawn.x-2;x<spawn.x+spawn.w+2;x++) for(const y of [spawn.y-2,spawn.y+spawn.h+1]) if(ok(x,y)&&(x+y)%3) { t(x,y).o='sandbag'; }
      for(let y=spawn.y-1;y<spawn.y+spawn.h+1;y++) for(const x of [spawn.x-2,spawn.x+spawn.w+1]) if(ok(x,y)&&(x+y)%3) { t(x,y).o='sandbag'; }
      for(const [x,y] of [[2,2],[MW-12,2],[2,MH-7],[MW-12,MH-7]]){ const b={x,y,w:rnd(7,9),h:5}; if(!overlaps(blds,b.x,b.y,b.w,b.h,1)){ blds.push(b); building(b,{fs:2}); } }
      scatter(rnd(4,6),['crate','barrel']);
    }
  }
  else if(kind==='highway'){
    const y0=rnd(4,6), y1=MH-rnd(4,6);
    fillRect(0,y0,MW,y1-y0,c=>c.g='road'); fillRect(0,y0-1,MW,1,c=>c.g='walk'); fillRect(0,y1,MW,1,c=>c.g='walk');
    const mid=Math.floor((y0+y1)/2);
    for(let x=0;x<MW;x++){ if(x%7===3) continue; if(!inSpawn(x,mid,1)) { t(x,mid).o='jersey'; t(x,mid).dir='h'; } }
    for(const px_ of [9,20]) fillRect(px_,mid-1,2,3,(c,x,y)=>{ if(!inSpawn(x,y,1)) c.o='wall'; });
    for(let k=rnd(14,20),tries=0;k>0&&tries<500;tries++){ const x=rnd(0,MW-2),y=rnd(y0,y1-1); if(y===mid) continue; if(car2(x,y,R()<0.85,0.45)) k--; }
    const cx=rnd(13,17); line(cx,y0+1,0,1,3,'sandbag'); line(cx+1,y1-3,0,1,3,'sandbag');
    scatter(rnd(3,5),['crate','barrel']); scatter(rnd(6,10),['tree','bigtree'],(x,y)=>t(x,y).g==='grass');
  }
  for(let y=spawn.y;y<spawn.y+spawn.h;y++)for(let x=spawn.x;x<spawn.x+spawn.w;x++){ const c=t(x,y); if(c.o==='car'||c.o==='container'){ /* clear both halves */ for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx,ny=y+dy; if(ok(nx,ny)&&t(nx,ny).o===c.o&&((c.car&&t(nx,ny).car&&t(nx,ny).car.col===c.car.col)||(c.cont&&t(nx,ny).cont))){ t(nx,ny).o=null; t(nx,ny).car=null; t(nx,ny).cont=null; } } }
    c.o=null; c.car=null; c.cont=null; }
  decals(rnd(14,24));
  ensureConnected(tiles,spawn);
  return {tiles,spawn};
}

