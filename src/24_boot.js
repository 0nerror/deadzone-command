/* ================= BOOT ================= */
bindBase(); bindTac();
document.querySelectorAll('[data-music-btn]').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); musicToggle(); }));
syncMusicButtons();
G=loadSave();
if(G){ G.ui=G.ui||{tab:'outpost'}; G.ui.squad=G.ui.squad||[]; }
showTitle();
requestAnimationFrame(loop);
window.__dz={get G(){return G}, get T(){return T}, endTurn, startMission, doMove, startAction, confirmTarget, useArea, useAlly, startSiege, siegePlace, siegeStartWave, siegeUpdate, giveOrder, getActions, calcShot, pressEnd, advanceDay, genMissions, newCampaign, showTitle, endSiege, applyPerk:null, set FAST(v){FAST=v}, get FAST(){return FAST}, set T(v){T=v}, x:s=>eval(s), selUnit, selectUnit, validTargets, pathfind, buildPath, explode, moveUnit, renderBase, shoot, damage, genMap, showScene, onArrive, endMission};
