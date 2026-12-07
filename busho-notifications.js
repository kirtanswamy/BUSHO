(function () {
  'use strict';
  const page = document.querySelector('[data-portal-role]');
  if (!page) return;
  const role = page.dataset.portalRole;
  const $ = (s, root=document) => root.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let client = null, profile = null, rows = [], open = false, loading = false, generation = 0;
  const storageKey = () => 'busho-notifications-v1:' + (profile?.id || 'signed-out');
  function readState() { try { return JSON.parse(localStorage.getItem(storageKey()) || '{}'); } catch { return {}; } }
  function persist(id) { const state=readState(); state[id]=true; try { localStorage.setItem(storageKey(),JSON.stringify(state)); } catch {} }
  function isRead(row) { return Boolean(readState()[row.id]); }
  function messageFor(event, kind) {
    const action=event.action || '', status=event.status_to || '';
    const worker={
      phc_acknowledged:'PHC acknowledged the stockout request',
      phc_clarification_requested:'PHC requested clarification',
      phc_accepted_for_action:'PHC accepted the request for action',
      phc_marked_unavailable:'PHC cannot fulfil the request',
      official_indent_reference_recorded:'DPDMIS indent reference logged',
      phc_handover_recorded:'PHC handover recorded — ready for SHC receipt',
      supervisor_verified:'Supervisor verified your field report',
      correction_requested:'Supervisor returned your field report for correction'
    };
    const supervisor={
      worker_submitted_to_phc:'New SHC stockout request submitted',
      shc_receipt_completed:'SHC confirmed physical receipt',
      shc_discrepancy_recorded:'SHC flagged a receipt discrepancy',
      shc_partial_receipt_recorded:'SHC recorded a partial receipt',
      correction_requested:'Worker report needs supervisor review',
      report_submitted:'New field report submitted',
      worker_clarification_replied:'Worker replied to a clarification request'
    };
    const storekeeper={
      phc_accepted_for_action:'Supervisor accepted an SHC stockout for PHC action',
      shc_discrepancy_recorded:'SHC logged a receipt discrepancy'
    };
    const map={worker,supervisor,storekeeper};
    if (map[role]?.[action]) return map[role][action];
    if (role==='worker' && status==='phc_handover_recorded') return worker.phc_handover_recorded;
    if (role==='supervisor' && status==='submitted_to_phc') return supervisor.worker_submitted_to_phc;
    if (role==='storekeeper' && status==='accepted_for_phc_action') return storekeeper.phc_accepted_for_action;
    if (kind==='report' && ['submitted','resubmitted'].includes(status)) return role==='supervisor'?'New field report submitted':'Field report status updated';
    return '';
  }
  function normalize() {
    const output=[];
    (rows.cases||[]).forEach(item=>{
      (item.stockout_case_events||[]).forEach(event=>{
        if (!event.actor_user_id || event.actor_user_id===profile?.id) return;
        const message=messageFor(event,'stockout');
        if (!message) return;
        output.push({id:'stockout:'+event.id,kind:'stockout',caseId:item.id,reportId:null,medicine:item.medicine_name,facility:item.shc_facilities?.name || item.shc_facility_name || 'Assigned facility',message,created_at:event.created_at});
      });
    });
    (rows.reports||[]).forEach(item=>{
      (item.report_events||[]).forEach(event=>{
        if (!event.actor_user_id || event.actor_user_id===profile?.id) return;
        const message=messageFor(event,'report');
        if (!message) return;
        output.push({id:'report:'+event.id,kind:'report',reportId:item.id,caseId:null,medicine:(item.report_items||[]).map(x=>x.display_label).filter(Boolean).slice(0,2).join(', '),facility:item.facilities?.name||'Assigned facility',message,created_at:event.created_at});
      });
    });
    return output.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,60);
  }
  function render() {
    const trigger=$('#busho-notification-trigger'),panel=$('#busho-notification-panel');
    if(!trigger||!panel)return;
    const unread=rows.filter(r=>!isRead(r)).length;
    const badge=$('.busho-notification-count',trigger);
    badge.textContent=String(unread);badge.hidden=!unread;
    trigger.setAttribute('aria-expanded',String(open));
    panel.hidden=!open;
    if(!open)return;
    const items=rows.map(row=>'<button type="button" class="busho-notification-item" data-notification-id="'+esc(row.id)+'" data-notification-kind="'+row.kind+'" data-case-id="'+esc(row.caseId||'')+'" data-report-id="'+esc(row.reportId||'')+'"><span class="busho-notification-dot" '+(isRead(row)?'hidden':'')+'></span><span class="busho-notification-copy"><strong>'+esc(row.message)+'</strong><small>'+esc(row.facility)+(row.medicine?' · '+esc(row.medicine):'')+'</small><time>'+esc(new Date(row.created_at).toLocaleString())+'</time></span></button>').join('');
    panel.innerHTML='<div class="busho-notification-head"><strong>Notifications</strong><button type="button" data-notifications-read-all>Mark all as read</button></div><div class="busho-notification-list">'+(items||'<p class="busho-notification-empty">No new notifications in your facility scope</p>')+'</div>';
    panel.querySelector('[data-notifications-read-all]')?.addEventListener('click',()=>{rows.forEach(r=>persist(r.id));render();});
  }
  async function refresh() {
    if(!client||loading)return;
    loading=true;const token=++generation;
    try {
      const [cases,reports]=await Promise.all([
        role==='worker'?client.listMyStockoutCases():role==='supervisor'?client.listPHCStockoutCases():client.listPHCStorekeeperStockoutCases(),
        role==='worker'?client.listMyReports():role==='supervisor'?client.listSupervisorReports():Promise.resolve([])
      ]);
      if(token!==generation)return;
      rows={cases:Array.isArray(cases)?cases:[],reports:Array.isArray(reports)?reports:[]};
      rows=normalize();render();
    } catch (e) { console.warn('BUSHO notifications could not refresh:',e?.message||e); }
    finally { if(token===generation)loading=false; }
  }
  function navigate(item) {
    if(item.kind==='stockout'){
      const view=role==='worker'?'stockouts':role==='supervisor'?'stockout-review':'stockouts';
      page.querySelector('[data-portal-view="'+view+'"]')?.click();
      const card=document.getElementById((role==='worker'?'worker-stockout-case-':'phc-stockout-')+item.caseId) || document.querySelector('[data-case-id="'+item.caseId+'"]');
      card?.scrollIntoView({behavior:'smooth',block:'center'});
    } else {
      page.querySelector('[data-portal-view="'+(role==='worker'?'my-reports':'reports')+'"]')?.click();
      document.querySelector('[data-open-worker-report="'+item.reportId+'"]')?.click();
    }
  }
  function mount() {
    const header=role==='storekeeper'?$('.storekeeper-topbar'):$('.topbar');
    if(!header||$('#busho-notification-wrap',header))return;
    const right=$('.topbar-right',header)||header;
    const wrap=document.createElement('div');wrap.id='busho-notification-wrap';wrap.className='busho-notification-wrap';
    wrap.innerHTML='<button type="button" id="busho-notification-trigger" aria-label="Notifications" aria-haspopup="true" aria-expanded="false" aria-controls="busho-notification-panel">🔔<span class="busho-notification-count" hidden>0</span></button><section id="busho-notification-panel" class="busho-notification-panel" role="region" aria-label="Notifications" hidden></section>';
    right.insertBefore(wrap,$('.profile-menu-wrap',right)||null);
    $('#busho-notification-trigger',wrap).addEventListener('click',()=>{open=!open;render();if(open)refresh();});
    wrap.addEventListener('click',e=>{
      const item=e.target.closest('[data-notification-id]');if(!item)return;
      const row=rows.find(r=>r.id===item.dataset.notificationId);if(!row)return;
      persist(row.id);render();navigate(row);
    });
    document.addEventListener('click',e=>{if(open&&!wrap.contains(e.target)){open=false;render();}});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){open=false;render();$('#busho-notification-trigger')?.focus();}});
  }
  document.addEventListener('busho:authenticated',e=>{
    if(e.detail?.profile?.role!==role)return;
    profile=e.detail.profile;const factory=window.BUSHO_SUPABASE_CLIENT,config=window.BUSHO_SUPABASE_CONFIG;
    if(!factory||!config)return;
    try{client=factory.createClient(config);mount();refresh();}catch(err){console.warn('BUSHO notifications unavailable:',err?.message||err);}
  });
  document.addEventListener('busho:unauthenticated',()=>{generation++;client=null;profile=null;rows=[];open=false;render();});
  document.addEventListener('busho:worker-stockout-updated',refresh);
  document.addEventListener('busho:report-updated',refresh);
})();