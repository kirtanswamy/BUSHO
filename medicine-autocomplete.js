(function () {
  'use strict';
  const page=document.querySelector('[data-portal-role="worker"]');
  if(!page)return;
  const input=document.getElementById('stockout-medicine');
  const list=document.getElementById('stockout-medicine-suggestions');
  const didYouMean=document.getElementById('stockout-medicine-did-you-mean');
  const status=document.getElementById('stockout-medicine-match-status');
  const strength=document.getElementById('stockout-strength-form');
  const source=document.getElementById('stockout-source-ref');
  const unit=document.getElementById('stockout-unit');
  if(!input||!list||!didYouMean)return;
  const matcher=window.BUSHO_MEDICINE_MATCHER;
  const catalog=window.BUSHO_MEDICINE_CATALOG;
  if(!matcher||!catalog?.entries)return;
  let candidates=[],active=-1,lastQuery='',pendingSuggestion=null;
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function evidence(row){
    if(row.source_review_status==='source_transcription_unreviewed')return 'Chhattisgarh EDL source transcription · authorised review pending';
    if(row.source_review_status==='not_in_supplied_edl')return 'Candidate not found in supplied CG EDL transcription';
    return 'General reference candidate · verify with authorised medicine master';
  }
  function unitHint(row){
    if(row.default_unit)return row.default_unit;
    const form=String(row.dosage_form||'').toLowerCase();
    if(/tablet/.test(form))return 'tablets';
    if(/capsule/.test(form))return 'capsules';
    if(/syrup|suspension|solution|drops/.test(form))return 'bottles';
    if(/injection|infusion/.test(form))return 'vials';
    if(/cream|ointment|gel/.test(form))return 'tubes';
    if(/sachet/.test(form))return 'sachets';
    return '';
  }
  function closeList(){list.hidden=true;list.innerHTML='';input.setAttribute('aria-expanded','false');active=-1;}
  function apply(row,correctedFrom){
    if(!row)return;
    input.value=row.generic_name;
    if(strength)strength.value=[row.strength,row.dosage_form].filter(Boolean).join(' ');
    if(source)source.value=row.reference_code||'';
    const unitValue=unitHint(row);
    if(unit&&unitValue)unit.value=unitValue;
    if(status){
      const prefix=correctedFrom?'Applied spelling suggestion from "'+correctedFrom+'". ':'';
      status.textContent=prefix+evidence(row)+'. BUSHO reference codes are not official CGMSC/EDL item codes. Verify medicine, strength and unit against the pack and paper register.';
    }
    closeList();didYouMean.hidden=true;pendingSuggestion=null;
  }
  function render(query){
    lastQuery=query;
    candidates=matcher.suggest(query,catalog.entries,7);
    const exact=candidates.find(hit=>hit.score>=.999);
    const best=candidates[0];
    pendingSuggestion=best&&best.score>=.82&&!exact?best:null;
    if(pendingSuggestion){
      const row=best.medicine;
      didYouMean.innerHTML='<span>Did you mean: <strong>'+esc(row.generic_name)+' '+esc(row.strength||'')+'</strong>?</span><button type="button" class="medicine-apply-suggestion" id="stockout-medicine-apply">Apply</button>';
      didYouMean.hidden=false;
      didYouMean.querySelector('#stockout-medicine-apply')?.addEventListener('click',()=>apply(row,query));
    }else{
      didYouMean.hidden=true;didYouMean.innerHTML='';pendingSuggestion=null;
    }
    if(!candidates.length){
      closeList();
      if(status)status.textContent='No reference match. Continue with free text; confirm the medicine against the pack and official register.';
      return;
    }
    list.innerHTML=candidates.map((hit,index)=>{
      const row=hit.medicine;
      return '<button type="button" role="option" aria-selected="'+(index===active)+'" data-medicine-index="'+index+'" class="medicine-suggestion"><span class="medicine-suggestion-main"><strong>'+esc(row.generic_name)+' '+esc(row.strength||'')+' '+esc(row.dosage_form||'')+'</strong><small>'+esc(row.reference_code||'No BUSHO reference code')+' · '+esc(row.category||'General')+'</small><small>'+esc(evidence(row))+'</small></span><span class="medicine-suggestion-score">'+(hit.confidence==='exact'?'Exact':hit.confidence==='high-confidence suggestion'?'Suggested':'Review')+'</span></button>';
    }).join('');
    list.hidden=false;input.setAttribute('aria-expanded','true');
    if(status)status.textContent=candidates.length+' possible references. Select one to prefill; every field remains editable.';
  }
  function refreshSelection(){list.querySelectorAll('[data-medicine-index]').forEach(node=>node.setAttribute('aria-selected',String(Number(node.dataset.medicineIndex)===active)));}
  input.addEventListener('input',()=>{
    active=-1;
    const query=input.value.trim();
    if(query.length<2){closeList();didYouMean.hidden=true;pendingSuggestion=null;if(status)status.textContent='Search reference candidates or enter an unlisted medicine manually.';return;}
    render(query);
  });
  input.addEventListener('keydown',event=>{
    if(list.hidden)return;
    if(event.key==='ArrowDown'){event.preventDefault();active=Math.min(active+1,candidates.length-1);refreshSelection();}
    else if(event.key==='ArrowUp'){event.preventDefault();active=Math.max(active-1,0);refreshSelection();}
    else if(event.key==='Enter'&&active>=0){event.preventDefault();apply(candidates[active].medicine,candidates[active].corrected?candidates[active].correctedFrom:null);}
    else if(event.key==='Escape')closeList();
  });
  list.addEventListener('click',event=>{
    const button=event.target.closest('[data-medicine-index]');
    if(button){const selected=candidates[Number(button.dataset.medicineIndex)];if(selected)apply(selected.medicine,selected.corrected?selected.correctedFrom:null);}
  });
  document.addEventListener('click',event=>{
    if(!event.target.closest('#stockout-medicine-suggestions')&&event.target!==input&&!event.target.closest('#stockout-medicine-did-you-mean'))closeList();
  });
  document.getElementById('stockout-create-form')?.addEventListener('reset',()=>{
    closeList();didYouMean.hidden=true;didYouMean.innerHTML='';pendingSuggestion=null;
    if(status)status.textContent='Search reference candidates or enter an unlisted medicine manually.';
  });
})();
