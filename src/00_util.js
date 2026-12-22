/* ================= UTIL ================= */
const $=s=>document.querySelector(s);
const R=Math.random;
const rnd=(a,b)=>a+Math.floor(R()*(b-a+1));
const pick=a=>a[Math.floor(R()*a.length)];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const cheb=(ax,ay,bx,by)=>Math.max(Math.abs(ax-bx),Math.abs(ay-by));
const dist=(ax,ay,bx,by)=>Math.hypot(ax-bx,ay-by);
let SPD=1.35, FAST=false;   // animation speed; FAST skips animation entirely (used by the balance simulator)
const sleep=ms=>FAST?Promise.resolve():new Promise(r=>setTimeout(r,ms/SPD));
const later=(fn,ms)=>setTimeout(fn,FAST?0:ms/SPD);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

