(function (root) {
  'use strict';
  function messageFor(role,event,kind,caseItem) {
    const action=event.action||'',status=event.status_to||'';
    if(kind==='stockout'){
      const map={
        worker:{
          phc_review_started:'PHC review started on your stockout request',
          phc_acknowledged:'PHC acknowledged the stockout request',
          phc_clarification_requested:'PHC requested clarification',
          phc_accepted_for_action:'PHC accepted the request for action',
          phc_marked_unavailable:'PHC cannot fulfil the request',
          official_indent_reference_recorded:'DPDMIS indent reference logged',
          upstream_supply_receipt_recorded:'Upstream supply was physically received at PHC',
          phc_handover_recorded:'PHC handover recorded — ready for SHC receipt',
          case_closed:'Stockout case resolved and closed',
          case_cancelled:'Stockout case was cancelled'
        },
        supervisor:{
          worker_submitted_to_phc:'New SHC stockout request submitted',
          worker_resubmitted:'Worker replied to a clarification request',
          phc_marked_unavailable:'PHC marked the request as not fulfillable',
          official_indent_reference_recorded:'External DPDMIS indent reference recorded',
          upstream_supply_receipt_recorded:'Upstream supply was physically received at PHC',
          shc_collection_recorded:'SHC confirmed collection of the PHC handover',
          shc_receipt_completed:'SHC confirmed physical receipt',
          shc_partial_receipt_recorded:'SHC recorded a partial physical receipt',
          shc_discrepancy_recorded:'SHC flagged a receipt discrepancy'
        },
        storekeeper:{
          phc_accepted_for_action:'Supervisor accepted an SHC stockout for PHC action',
          shc_collection_recorded:'SHC confirmed collection of the PHC handover',
          shc_receipt_completed:'SHC confirmed physical receipt',
          shc_partial_receipt_recorded:'SHC recorded a partial physical receipt',
          shc_discrepancy_recorded:'SHC logged a receipt discrepancy',
          case_closed:'Stockout case resolved and closed',
          case_cancelled:'Stockout case was cancelled'
        }
      };
      if(role==='supervisor'&&action==='phc_availability_observed'){
        return Number(event.quantity)===0
          ?'Storekeeper marked zero physical availability at PHC'
          :'Storekeeper recorded a PHC availability observation';
      }
      if(role==='worker'&&action==='phc_handover_recorded'){
        const requested=Number(caseItem?.requested_quantity),handedOver=Number(event.quantity);
        if(Number.isFinite(requested)&&requested>0&&Number.isFinite(handedOver)&&handedOver<requested)
          return 'PHC recorded a partial handover for your request';
      }
      if(map[role]?.[action])return map[role][action];
      const statusMap={
        worker:{
          under_phc_review:'PHC review started on your stockout request',
          acknowledged_by_phc:'PHC acknowledged the stockout request',
          clarification_requested:'PHC requested clarification',
          accepted_for_phc_action:'PHC accepted the request for action',
          phc_cannot_fulfil:'PHC cannot fulfil the request',
          official_indent_submitted:'DPDMIS indent reference logged',
          upstream_supply_received_at_phc:'Upstream supply was physically received at PHC',
          phc_handover_recorded:'PHC handover recorded — ready for SHC receipt',
          closed:'Stockout case resolved and closed',
          cancelled:'Stockout case was cancelled'
        },
        supervisor:{
          submitted_to_phc:'New SHC stockout request submitted',
          resubmitted:'Worker replied to a clarification request',
          phc_cannot_fulfil:'PHC marked the request as not fulfillable',
          official_indent_submitted:'External DPDMIS indent reference recorded',
          upstream_supply_received_at_phc:'Upstream supply was physically received at PHC',
          collected_by_shc:'SHC confirmed collection of the PHC handover',
          received_at_shc:'SHC confirmed physical receipt',
          partially_received_at_shc:'SHC recorded a partial physical receipt',
          discrepancy_recorded:'SHC flagged a receipt discrepancy'
        },
        storekeeper:{
          accepted_for_phc_action:'Supervisor accepted an SHC stockout for PHC action',
          collected_by_shc:'SHC confirmed collection of the PHC handover',
          received_at_shc:'SHC confirmed physical receipt',
          partially_received_at_shc:'SHC recorded a partial physical receipt',
          discrepancy_recorded:'SHC logged a receipt discrepancy',
          closed:'Stockout case resolved and closed',
          cancelled:'Stockout case was cancelled'
        }
      };
      return statusMap[role]?.[status]||'';
    }
    if(role==='worker'&&status==='supervisor_verified')return 'Supervisor verified your field report';
    if(role==='worker'&&status==='correction_requested')return 'Supervisor returned your field report for correction';
    if(role==='supervisor'&&(status==='submitted'||status==='resubmitted'))return status==='resubmitted'?'Worker replied to a clarification request':'New field report submitted';
    if(role==='supervisor'&&Array.isArray(event.metadata?.fields_changed)&&event.metadata.fields_changed.includes('worker_response_note'))return 'Worker replied to a clarification request';
    return '';
  }
  function normalizeEvents(options) {
    options=options||{};const out=[],profileId=options.profileId||null,role=options.role||'';
    const cases=Array.isArray(options.cases)?options.cases:[],reports=Array.isArray(options.reports)?options.reports:[];
    cases.forEach(item=>(Array.isArray(item.stockout_case_events)?item.stockout_case_events:[]).forEach(event=>{
      if(profileId&&event.actor_user_id===profileId)return;
      const message=messageFor(role,event,'stockout',item),time=Date.parse(event.created_at||'');if(!message||!Number.isFinite(time))return;
      const facilityId=item.shc_facility_id||item.facility_id||'';
      out.push({id:'stockout:'+event.id,kind:'stockout',caseId:item.id,reportId:null,medicine:item.medicine_name||'',facility:item.shc_facilities?.name||item.facilities?.name||item.shc_facility_name||(facilityId?'SHC '+String(facilityId).slice(0,8):'Assigned facility'),message,created_at:event.created_at});
    }));
    reports.forEach(item=>(Array.isArray(item.report_events)?item.report_events:[]).forEach(event=>{
      if(profileId&&event.actor_user_id===profileId)return;
      const message=messageFor(role,event,'report'),time=Date.parse(event.created_at||'');if(!message||!Number.isFinite(time))return;
      out.push({id:'report:'+event.id,kind:'report',reportId:item.id,caseId:null,medicine:'',facility:item.facilities?.name||'Assigned facility',message,created_at:event.created_at});
    }));
    const unique=new Map();out.forEach(item=>unique.set(item.id,item));
    return [...unique.values()].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).slice(0,60);
  }
  const api=Object.freeze({messageFor,normalizeEvents});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof document==='undefined')return;
  const page=document.querySelector('[data-portal-role]');if(!page)return;
  const role=page.dataset.portalRole,$=(s,scope=document)=>scope.querySelector(s);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let client=null,profile=null,items=[],open=false,loading=false,generation=0,poll=null,facilityName='';
  const storageKey=()=>'busho-notifications-v1:'+String(profile?.id||'signed-out');
  function read(){try{const v=JSON.parse(root.localStorage.getItem(storageKey())||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return{};}}
  function mark(id){const state=read();state[id]=true;try{root.localStorage.setItem(storageKey(),JSON.stringify(state));}catch{}}
  function isRead(item){return Boolean(read()[item.id]);}
  function render(){
    const trigger=$('#busho-notification-trigger'),panel=$('#busho-notification-panel');if(!trigger||!panel)return;
    const count=items.filter(item=>!isRead(item)).length,badge=$('.busho-notification-count',trigger);
    badge.textContent=String(count);badge.hidden=!count;trigger.setAttribute('aria-expanded',String(open));panel.hidden=!open;if(!open)return;
    const html=items.map(item=>'<button type="button" class="busho-notification-item" data-notification-id="'+esc(item.id)+'"><span class="busho-notification-dot" '+(isRead(item)?'hidden':'')+'></span><span class="busho-notification-copy"><strong>'+esc(item.message)+'</strong><small>'+esc(item.facility)+(item.medicine?' · '+esc(item.medicine):'')+'</small><time datetime="'+esc(item.created_at)+'">'+esc(new Date(item.created_at).toLocaleString())+'</time></span></button>').join('');
    panel.innerHTML='<div class="busho-notification-head"><strong>Notifications</strong><button type="button" data-notifications-read-all>Mark all as read</button></div><div class="busho-notification-list">'+(html||'<p class="busho-notification-empty">No new notifications in your facility scope</p>')+'</div>';
    panel.querySelector('[data-notifications-read-all]')?.addEventListener('click',()=>{items.forEach(item=>mark(item.id));render();});
  }
  async function refresh(){
    if(!client||loading)return;loading=true;const token=++generation;
    try{
      const [cases,reports,worker]=await Promise.all([
        role==='worker'?client.listMyStockoutCases():role==='supervisor'?client.listPHCStockoutCases():client.listPHCStorekeeperStockoutCases(),
        role==='worker'?client.listMyReports():role==='supervisor'?client.listSupervisorReports():Promise.resolve([]),
        role==='worker'&&typeof client.getMyWorker==='function'?client.getMyWorker():Promise.resolve(null)
      ]);
      if(token!==generation)return;facilityName=worker?.facilities?.name||'';
      items=normalizeEvents({role,profileId:profile?.id,cases:Array.isArray(cases)?cases:[],reports:Array.isArray(reports)?reports:[]})
        .map(item=>role==='worker'&&facilityName&&item.kind==='stockout'?{...item,facility:facilityName}:item);
      render();
    }catch(error){console.warn('BUSHO notifications could not refresh:',error?.message||error);}
    finally{if(token===generation)loading=false;}
  }
  function findTarget(selector,timeout=5000){
    const immediate=document.querySelector(selector);if(immediate)return Promise.resolve(immediate);
    return new Promise(resolve=>{
      let done=false;const finish=node=>{if(done)return;done=true;observer.disconnect();root.clearTimeout(timer);resolve(node||null);};
      const observer=new MutationObserver(()=>{const node=document.querySelector(selector);if(node)finish(node);});
      observer.observe(page,{childList:true,subtree:true});const timer=root.setTimeout(()=>finish(document.querySelector(selector)),timeout);
    });
  }
  async function navigate(item){
    let view,selector,activate=false;
    if(item.kind==='stockout'){
      view=role==='worker'?'stockouts':role==='supervisor'?'stockout-review':'stockouts';
      const prefix=role==='worker'?'#worker-stockout-case-':role==='supervisor'?'#phc-stockout-case-':'#phc-storekeeper-stockout-case-';
      selector=prefix+CSS.escape(String(item.caseId));
    }else{
      view=role==='worker'?'my-reports':'reports';
      selector=role==='worker'?'[data-open-worker-report="'+CSS.escape(String(item.reportId))+'"]':'#supervisor-report-detail';
      activate=true;
    }
    page.querySelector('[data-portal-view="'+view+'"]')?.click();
    if(item.kind==='report'&&role==='supervisor'){
      const controller=root.BUSHO_SUPERVISOR_OPERATIONS_CONTROLLER;
      if(controller){
        await controller.load();
        controller.selectReport(String(item.reportId));
      }
    }
    const target=await findTarget(selector);
    if(target){if(activate&&!(item.kind==='report'&&role==='supervisor'))target.click();target.scrollIntoView?.({behavior:'smooth',block:'center'});target.setAttribute?.('tabindex','-1');target.focus?.({preventScroll:true});}
  }
  function mount(){
    const header=role==='storekeeper'?$('.storekeeper-topbar'):$('.topbar');if(!header||$('#busho-notification-wrap',header))return;
    const right=$('.topbar-right',header)||header,wrap=document.createElement('div');wrap.id='busho-notification-wrap';wrap.className='busho-notification-wrap';
    wrap.innerHTML='<button type="button" id="busho-notification-trigger" aria-label="Notifications" aria-haspopup="true" aria-expanded="false" aria-controls="busho-notification-panel">🔔<span class="busho-notification-count" hidden>0</span></button><section id="busho-notification-panel" class="busho-notification-panel" role="region" aria-label="Notifications" hidden></section>';
    right.insertBefore(wrap,$('.profile-menu-wrap',right)||null);
    $('#busho-notification-trigger',wrap).addEventListener('click',()=>{open=!open;render();if(open)refresh();});
    wrap.addEventListener('click',event=>{const button=event.target.closest('[data-notification-id]');if(!button)return;const item=items.find(row=>row.id===button.dataset.notificationId);if(!item)return;mark(item.id);open=false;render();navigate(item);});
    document.addEventListener('click',event=>{if(open&&!wrap.contains(event.target)){open=false;render();}});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&open){event.preventDefault();open=false;render();$('#busho-notification-trigger')?.focus();}});
  }
  document.addEventListener('busho:authenticated',event=>{
    if(event.detail?.profile?.role!==role)return;profile=event.detail.profile;
    const factory=root.BUSHO_SUPABASE_CLIENT,config=root.BUSHO_SUPABASE_CONFIG;if(!factory||!config)return;
    try{client=root.BUSHO_AUTH_CLIENT||factory.createClient(config);mount();refresh();if(poll)root.clearInterval(poll);poll=root.setInterval(refresh,30000);}
    catch(error){console.warn('BUSHO notifications unavailable:',error?.message||error);}
  });
  document.addEventListener('busho:unauthenticated',()=>{generation++;client=null;profile=null;items=[];open=false;loading=false;facilityName='';if(poll)root.clearInterval(poll);poll=null;render();});
  ['busho:stockout-updated','busho:worker-stockout-updated','busho:report-updated','busho:report-saved','busho:report-submitted','busho:stockout-saved','busho:stockout-submitted'].forEach(name=>document.addEventListener(name,refresh));
})(typeof window!=='undefined'?window:globalThis);
