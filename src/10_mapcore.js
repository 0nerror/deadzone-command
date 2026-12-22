/* ================= TACTICAL: MAP GEN ================= */
let T=null;
const DIRS=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.5],[1,-1,1.5],[-1,1,1.5],[-1,-1,1.5]];
const idx=(x,y)=>y*MW+x;
const inB=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH;
const tileAt=(x,y)=>T.tiles[y*MW+x];
const isPass=(x,y)=>inB(x,y)&&!T.tiles[y*MW+x].o;
const blocksLOS=(x,y)=>{const o=T.tiles[y*MW+x].o; return !!(o&&OBJ[o].los);};
const coverAt=(x,y)=>{ if(!inB(x,y)) return 0; if(T.rig&&!T.rig.dead&&!T.rig.evac&&T.rig.x===x&&T.rig.y===y) return 2; const o=T.tiles[y*MW+x].o; return o?OBJ[o].cover:0; };
function unitAt(x,y){ for(const u of T.units) if(u.x===x&&u.y===y&&!u.dead&&!u.evac) return u; return null; }
const canEnd=(x,y)=>isPass(x,y)&&!unitAt(x,y);

