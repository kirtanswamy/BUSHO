(() => {
  const page=document.querySelector('[data-portal-role="worker"]');
  if(!page)return;
  const input=document.getElementById('stockout-medicine');
  const list=document.getElementById('stockout-medicine-suggestions');
  const status=document.getElementById('stockout-medicine-match-status');
  const strength=document.getElementById('stockout-strength-form');
  const source=document.getElementById('stockout-source-ref');
  const unit=document.getElementById('stockout-unit');
  if(!input||!list)return;
  const matcher=window.BUSHO_MEDICINE_MATCHER,catalog=window.BUSHO_MEDICINE_CATALOG;
  if(!matcher||!catalog)return;
  let active=-1,results=[];
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function close(){list.hidden=true;list.innerHTML='';input.setAttribute('aria-expanded','false');active=-1;}
  function choose(index){
    const hit=results[index];if(!hit)return;
    const item=hit.medicine;
    input.value=item.generic_name;
    if(strength)strength.value=[item.strength,item.dosage_form].filter(Boolean).join(' ');
    if(source)source.value=item.medicine_code;
    if(unit)unit.value=item.default_unit||'';
    if(status)status.textContent=(hit.confidence==='exact'?'Exact reference match: ':'Suggested correction: ')+item.reference_label+'. Verify the pack and official register before submission.';
    close();
  }
  function render(query){
    results=matcher.search(query,{limit:7});
    if(!results.length){close();if(status)status.textContent='No catalogue match. You may enter an unlisted medicine manually.';return;}
    list.innerHTML=results.map((hit,i)=>{
      const m=hit.medicine;
      return '<button type="button" class="medicine-suggestion" role="option" aria-selected="'+(i===active)+'" data-index="'+i+'"><span><strong>'+esc(m.generic_name)+' '+esc(m.strength)+' '+esc(m.dosage_form)+'</strong><small>'+esc(m.medicine_code)+' · '+esc(m.category)+'</small><small>'+esc(m.reference_label)+'</small></span><span class="medicine-suggestion-confidence">'+(hit.confidence==='exact'?'Exact':hit.confidence==='high-confidence suggestion'?'Suggested':'Review')+'</span></button>';
    }).join('');
    list.hidden=false;input.setAttribute('aria-expanded','true');
    if(status)status.textContent=results.length+' reference candidates. Selection fills strength, reference and unit; verify before submission.';
  }
  input.addEventListener('input',()=>{active=-1;const q=input.value.trim();if(q.length<2){close();if(status)status.textContent='Search the BUSHO reference candidates; verify against the pack and official register.';return;}render(q);});
  input.addEventListener('keydown',event=>{
    if(list.hidden)return;
    if(event.key==='ArrowDown'){event.preventDefault();active=Math.min(active+1,results.length-1);renderSelection();}
    else if(event.key==='ArrowUp'){event.preventDefault();active=Math.max(active-1,0);renderSelection();}
    else if(event.key==='Enter'&&active>=0){event.preventDefault();choose(active);}
    else if(event.key==='Escape')close();
  });
  function renderSelection(){list.querySelectorAll('[data-index]').forEach(node=>node.setAttribute('aria-selected',String(Number(node.dataset.index)===active)));}
  list.addEventListener('click',event=>{const button=event.target.closest('[data-index]');if(button)choose(Number(button.dataset.index));});
  document.addEventListener('click',event=>{if(!event.target.closest('#stockout-medicine-suggestions')&&event.target!==input)close();});
  const form=document.getElementById('stockout-create-form');
  form?.addEventListener('reset',()=>{close();if(status)status.textContent='Search the BUSHO reference candidates; verify against the pack and official register.';});
})();
