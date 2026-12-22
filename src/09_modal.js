/* ================= MODAL ================= */
function showModal(html,buttons){
  $('#mbox').className='mbox'; $('#mbox').innerHTML=html+`<div class="btns">${(buttons||[]).map((b,i)=>`<button data-mb="${i}" ${b.esc?'data-esc="1"':''} class="${b.primary?'primary':''}">${esc(b.label)}</button>`).join('')}</div>`; paintSprs($('#mbox')); $('#mbox').scrollTop=0;
  $('#modal').hidden=false;
  $('#mbox').onclick=e=>{ const b=e.target.closest('[data-mb]'); if(b){ const fn=buttons[+b.dataset.mb].fn; fn&&fn(); } };
  const pb=$('#mbox').querySelector('button.primary')||$('#mbox').querySelector('button'); pb&&!COARSE&&pb.focus({preventScroll:true});
}
function hideModal(){ $('#modal').hidden=true; }
function toastModal(title,lines){ showModal(`<h2>${esc(title)}</h2>${lines.map(l=>`<p class="muted" style="margin:4px 0">${esc(l)}</p>`).join('')}`,[{label:'OK',primary:true,fn:hideModal}]); }

