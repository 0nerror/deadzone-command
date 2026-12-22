/* ================= PATHFINDING / LOS ================= */
function hpush(h,v){h.push(v);let i=h.length-1;while(i>0){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p;}}
function hpop(h){const top=h[0];const last=h.pop();if(h.length){h[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<h.length&&h[l][0]<h[m][0])m=l;if(r<h.length&&h[r][0]<h[m][0])m=r;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m;}}return top;}
function pathfind(sx,sy,side,maxCost,veh){
  const N=MW*MH, d=new Float32Array(N).fill(Infinity), prev=new Int32Array(N).fill(-1), occ=new Uint8Array(N);
  for(const u of T.units){ if(u.dead||u.evac) continue; const enemy=side==='z'?u.side!=='z':u.side==='z'; if(enemy) occ[u.y*MW+u.x]=1; }
  const s=sy*MW+sx; d[s]=0; const heap=[[0,s]];
  while(heap.length){
    const [c,i]=hpop(heap); if(c>d[i]) continue; const x=i%MW,y=(i/MW)|0;
    for(const [dx,dy,k] of DIRS){ const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=MW||ny>=MH) continue; const ni=ny*MW+nx;
      if(T.tiles[ni].o||occ[ni]||(veh&&T.tiles[ni].g==='floor')) continue;
      if(dx&&dy&&(T.tiles[y*MW+nx].o||T.tiles[ny*MW+x].o)) continue;
      const nc=c+k; if(nc>maxCost||nc>=d[ni]) continue; d[ni]=nc; prev[ni]=i; hpush(heap,[nc,ni]); }
  }
  return {dist:d,prev};
}
function buildPath(prev,sx,sy,tx,ty){ const p=[]; let i=idx(tx,ty); const s=idx(sx,sy); let guard=0; while(i!==s&&i>=0&&guard++<2000){ p.push([i%MW,(i/MW)|0]); i=prev[i]; } return p.reverse(); }
function losRay(x0,y0,x1,y1){
  const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),steps=Math.ceil(len/0.2);
  const sx=Math.floor(x0),sy=Math.floor(y0),ex=Math.floor(x1),ey=Math.floor(y1);
  for(let i=1;i<steps;i++){ const tx=Math.floor(x0+dx*i/steps),ty=Math.floor(y0+dy*i/steps); if((tx===sx&&ty===sy)||(tx===ex&&ty===ey)) continue; if(blocksLOS(tx,ty)) return false; }
  return true;
}
function hasLOS(ax,ay,bx,by){
  if(ax===bx&&ay===by) return true;
  const cx=ax+.5,cy=ay+.5,tx=bx+.5,ty=by+.5;
  if(losRay(cx,cy,tx,ty)) return true;
  const dx=tx-cx,dy=ty-cy,l=Math.hypot(dx,dy),px=-dy/l*0.42,py=dx/l*0.42;
  return losRay(cx+px,cy+py,tx,ty)||losRay(cx-px,cy-py,tx,ty);
}
function adjOK(ax,ay,bx,by){ if(cheb(ax,ay,bx,by)!==1) return false; if(ax!==bx&&ay!==by){ if(blocksLOS(bx,ay)||blocksLOS(ax,by)) return false; } return true; }
function computeVis(){
  if(T&&T.siege){ T.vis.fill(1); T.fogDirty=true; return; }
  T.fogDirty=true;
  T.vis.fill(0);
  for(const u of T.units){ if(u.side!=='p'||u.dead||u.evac||u.downed) continue;
    for(let y=u.y-SIGHT;y<=u.y+SIGHT;y++)for(let x=u.x-SIGHT;x<=u.x+SIGHT;x++){ if(!inB(x,y)) continue; const i=idx(x,y); if(T.vis[i]) continue; if(dist(u.x,u.y,x,y)>SIGHT+0.4) continue; if(hasLOS(u.x,u.y,x,y)){ T.vis[i]=1; T.tiles[i].seen=true; } } }
  for(const u of T.units) if(u.side==='p'&&u.downed&&!u.dead&&!u.evac){ T.vis[idx(u.x,u.y)]=1; }
}
const visible=u=>!!T.vis[idx(u.x,u.y)];

