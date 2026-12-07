(function(root,factory){'use strict';const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BUSHO_WORKER_STOCK_SIGNALS=api;})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
'use strict';
const OPEN_CASES=new Set(['submitted_to_phc','acknowledged_by_phc','under_phc_review','clarification_requested','resubmitted','accepted_for_phc_action','phc_cannot_fulfil','official_indent_submitted','upstream_supply_received_at_phc','phc_handover_recorded','collected_by_shc','partially_received_at_shc','discrepancy_recorded','no_receipt_recorded']);
const RECEIPT_CASES=new Set(['partially_received_at_shc','discrepancy_recorded','no_receipt_recorded','received_at_shc','closed']);
const PRIORITY={critical:0,moderate:1,safe:2};
function normalize(v){return String(v==null?'':v).trim().toLowerCase().replace(/\s+/g,' ');}
function timestamp(v){const t=new Date(v||'').getTime();return Number.isFinite(t)?t:null;}
function numeric(v){if(v===null||v===undefined||v==='')return null;const n=Number(v);return Number.isFinite(n)&&n>=0?n:null;}
function sameMedicine(a,b){const x=normalize(a),y=normalize(b);return Boolean(x&&y&&(x===y||x.startsWith(y+' ')||y.startsWith(x+' ')));}
function latest(rows,key){return rows.filter(r=>timestamp(r[key])!==null).sort((a,b)=>timestamp(b[key])-timestamp(a[key]))[0]||null;}
function rankFacilityStockSignals(options){
 options=options||{};const facilityId=options.facilityId||null;if(!facilityId)return [];
 const now=Number.isFinite(Number(options.now))?Number(options.now):Date.now();
 const inventory=(Array.isArray(options.inventory)?options.inventory:[]).filter(i=>i&&i.facility_id===facilityId&&i.is_active!==false);
 const cases=(Array.isArray(options.cases)?options.cases:[]).filter(r=>r&&r.shc_facility_id===facilityId);const items=inventory.slice();
 if(options.includeSyntheticDemo)[
  {id:'synthetic-demo-amlodipine-5',facility_id:facilityId,name:'Amlodipine',strength_form:'5 mg tablet',unit:'tablets',item_code:'',watch_threshold:null,synthetic_demo:true},
  {id:'synthetic-demo-telmisartan-40',facility_id:facilityId,name:'Telmisartan',strength_form:'40 mg tablet',unit:'tablets',item_code:'',watch_threshold:null,synthetic_demo:true}
 ].forEach(i=>{if(!items.some(x=>sameMedicine(x.name,i.name)))items.push(i);});
 cases.forEach(r=>{if(!r.medicine_name||items.some(i=>sameMedicine(i.name,r.medicine_name)))return;items.push({id:'case-'+r.id,facility_id:facilityId,name:r.medicine_name,strength_form:r.medicine_strength_form||'',unit:r.quantity_unit||'',item_code:r.medicine_source_reference||'',synthetic_demo:false});});
 return items.map(item=>{
  const itemCases=cases.filter(r=>sameMedicine(r.medicine_name,item.name));
  const snapshots=(Array.isArray(item.inventory_snapshots)?item.inventory_snapshots:[]).filter(r=>timestamp(r.observed_at)!==null&&numeric(r.quantity)!==null&&String(r.data_mode||'')!=='imported_reference');
  const caseObs=itemCases.filter(r=>timestamp(r.observed_at)!==null&&numeric(r.reported_quantity)!==null).map(r=>({quantity:r.reported_quantity,observed_at:r.observed_at,source:r.observation_source||'stockout_case'}));
  const snap=latest(snapshots,'observed_at'),caseObservation=latest(caseObs,'observed_at');
  const observation=!snap?caseObservation:(!caseObservation||timestamp(snap.observed_at)>=timestamp(caseObservation.observed_at)?snap:caseObservation);
  const receipts=itemCases.filter(r=>RECEIPT_CASES.has(r.status)&&timestamp(r.shc_received_at)!==null&&numeric(r.shc_received_quantity)!==null&&Boolean(String(r.shc_receipt_reference||'').trim()));
  const receiptCase=latest(receipts,'shc_received_at');
  const receipt=receiptCase?{quantity:numeric(receiptCase.shc_received_quantity),at:receiptCase.shc_received_at,status:receiptCase.status,full:receiptCase.status==='received_at_shc'||(receiptCase.status==='closed'&&numeric(receiptCase.phc_handover_quantity)!==null&&numeric(receiptCase.shc_received_quantity)===numeric(receiptCase.phc_handover_quantity))}:null;
  const activeCase=itemCases.find(r=>OPEN_CASES.has(r.status))||null,observedQuantity=observation?numeric(observation.quantity):null;
  const age=observation?Math.max(0,(now-timestamp(observation.observed_at))/86400000):Infinity;
  const receiptAge=receipt?Math.max(0,(now-timestamp(receipt.at))/86400000):Infinity;
  const threshold=numeric(item.watch_threshold),receiptIsNewer=Boolean(receipt&&(!observation||timestamp(receipt.at)>timestamp(observation.observed_at)));
  const recentFullReceipt=Boolean(receipt&&receipt.full&&receiptAge<=7&&receiptIsNewer),recentObservation=Boolean(observation&&age<=7);
  const observationIsCurrent=!recentFullReceipt||!observation||timestamp(observation.observed_at)>=timestamp(receipt.at);let tier='safe';
  if(activeCase||(observationIsCurrent&&observedQuantity===0)||(observationIsCurrent&&observedQuantity!==null&&threshold!==null&&observedQuantity<threshold))tier='critical';
  else if(!observation&&!receipt)tier='moderate';
  else if(observation&&age>7&&!recentFullReceipt)tier='moderate';
  else if(observationIsCurrent&&observedQuantity!==null&&threshold!==null&&observedQuantity<=threshold&&!recentFullReceipt)tier='moderate';
  else if(receiptIsNewer&&receipt&&!receipt.full)tier='moderate';
  else if(!recentObservation&&!recentFullReceipt)tier='moderate';
  return {item,tier,observedQuantity,latestObservation:observation,latestReceipt:receipt,activeCase,watchThreshold:threshold,strengthForm:item.strength_form||item.medicine_strength_form||item.dosage_form||'',sourceReference:item.item_code||item.medicine_source_reference||'',syntheticDemo:Boolean(item.synthetic_demo),referenceOnly:Boolean(item.synthetic_demo)};
 }).sort((a,b)=>PRIORITY[a.tier]-PRIORITY[b.tier]||((timestamp(a.latestObservation&&a.latestObservation.observed_at)||timestamp(a.latestReceipt&&a.latestReceipt.at)||0)-(timestamp(b.latestObservation&&b.latestObservation.observed_at)||timestamp(b.latestReceipt&&b.latestReceipt.at)||0)));
}
function relativeTime(v,now){const t=timestamp(v);if(t===null)return'date unavailable';const m=Math.max(0,Math.floor(((Number.isFinite(Number(now))?Number(now):Date.now())-t)/60000));if(m<60)return m+'m ago';const h=Math.floor(m/60);if(h<24)return h+'h ago';return Math.floor(h/24)+'d ago';}
return Object.freeze({rankFacilityStockSignals,relativeTime});
});
