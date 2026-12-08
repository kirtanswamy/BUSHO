const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const {messageFor,normalizeEvents}=require('../busho-notifications.js');
test('stockout event messages cover worker, supervisor and storekeeper actions',()=>{const rows=[['worker','phc_acknowledged','stockout','PHC acknowledged the stockout request'],['worker','phc_clarification_requested','stockout','PHC requested clarification'],['worker','phc_accepted_for_action','stockout','PHC accepted the request for action'],['worker','phc_marked_unavailable','stockout','PHC cannot fulfil the request'],['worker','official_indent_reference_recorded','stockout','DPDMIS indent reference logged'],['worker','phc_handover_recorded','stockout','PHC handover recorded — ready for SHC receipt'],['supervisor','worker_submitted_to_phc','stockout','New SHC stockout request submitted'],['supervisor','worker_resubmitted','stockout','Worker replied to a clarification request'],['supervisor','shc_receipt_completed','stockout','SHC confirmed physical receipt'],['supervisor','shc_discrepancy_recorded','stockout','SHC flagged a receipt discrepancy'],['storekeeper','phc_accepted_for_action','stockout','Supervisor accepted an SHC stockout for PHC action'],['storekeeper','shc_discrepancy_recorded','stockout','SHC logged a receipt discrepancy']];for(const [role,action,kind,expected] of rows)assert.equal(messageFor(role,{action},kind),expected);});
test('report messages map status transitions and worker response metadata',()=>{assert.equal(messageFor('worker',{status_to:'supervisor_verified'},'report'),'Supervisor verified your field report');assert.equal(messageFor('worker',{status_to:'correction_requested'},'report'),'Supervisor returned your field report for correction');assert.equal(messageFor('supervisor',{status_to:'submitted'},'report'),'New field report submitted');assert.equal(messageFor('supervisor',{status_to:'resubmitted'},'report'),'Worker replied to a clarification request');assert.equal(messageFor('supervisor',{metadata:{fields_changed:['worker_response_note']}},'report'),'Worker replied to a clarification request');});
test('event normalization filters the current actor, ignores invalid timestamps and sorts latest first',()=>{const rows=normalizeEvents({role:'worker',profileId:'self',cases:[{id:'c1',shc_facility_id:'facility-12345678',medicine_name:'Amlodipine',stockout_case_events:[{id:'self',actor_user_id:'self',action:'phc_acknowledged',created_at:'2026-12-07T08:00:00Z'},{id:'incoming',actor_user_id:'supervisor',action:'phc_acknowledged',created_at:'2026-12-07T07:00:00Z'},{id:'bad',actor_user_id:'supervisor',action:'phc_acknowledged',created_at:'invalid'}]}],reports:[{id:'r1',facilities:{name:'SHC Demo'},report_events:[{id:'returned',actor_user_id:'supervisor',status_to:'correction_requested',created_at:'2026-12-07T09:00:00Z'}]}]});assert.equal(rows.length,2);assert.equal(rows[0].message,'Supervisor returned your field report for correction');assert.equal(rows[1].facility,'SHC facility');assert.equal(rows[1].medicine,'Amlodipine');});
test('notification shell polls, refreshes from workflow events and supports account-scoped read state',()=>{const source=fs.readFileSync(path.join(__dirname,'..','busho-notifications.js'),'utf8');assert.match(source,/setInterval\(refresh,30000\)/);assert.match(source,/busho:stockout-updated/);assert.match(source,/busho:report-updated/);assert.match(source,/busho-notifications-v1:/);assert.match(source,/data-notifications-read-all/);assert.match(source,/event\.key==='Escape'/);assert.match(source,/role="region"/);assert.match(source,/findTarget\(selector\)/);});
test('all portal shells load the shared notification module',()=>{for(const file of ['worker.html','supervisor.html','storekeeper.html'])assert.match(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),/busho-notifications\.js/);});

test('supervisor and storekeeper stockout cards expose notification navigation targets and publish successful actions',()=>{const supervisor=fs.readFileSync(path.join(__dirname,'..','supervisor-stockouts.js'),'utf8');const storekeeper=fs.readFileSync(path.join(__dirname,'..','storekeeper-stockouts.js'),'utf8');assert.match(supervisor,/id=\"phc-stockout-case-/);assert.match(supervisor,/busho:stockout-updated/);assert.match(storekeeper,/id=\"phc-storekeeper-stockout-case-/);assert.match(storekeeper,/busho:stockout-updated/);});

test('supervisor report notifications select the matching report through the supervisor controller',()=>{const notifications=fs.readFileSync(path.join(__dirname,'..','busho-notifications.js'),'utf8');const portal=fs.readFileSync(path.join(__dirname,'..','supervisor-portal.js'),'utf8');assert.match(notifications,/BUSHO_SUPERVISOR_OPERATIONS_CONTROLLER/);assert.match(notifications,/controller\.selectReport\(String\(item\.reportId\)\)/);assert.match(portal,/window\.BUSHO_SUPERVISOR_OPERATIONS_CONTROLLER=controller/);});
test('worker pending refresh toast is bridged to the shared civic toast UI',()=>{const civic=fs.readFileSync(path.join(__dirname,'..','civic-pass4.js'),'utf8');assert.match(civic,/busho:toast/);assert.match(civic,/toast\(detail\.message,detail\.kind\|\|'info'\)/);});

test('notification event matrix covers SHC-to-PHC counterparty transitions',()=>{
  const rows=[
    ['supervisor','worker_submitted_to_phc','New SHC stockout request submitted'],
    ['worker','phc_review_started','PHC review started on your stockout request'],
    ['worker','phc_acknowledged','PHC acknowledged the stockout request'],
    ['worker','phc_clarification_requested','PHC requested clarification'],
    ['supervisor','worker_resubmitted','Worker replied to a clarification request'],
    ['worker','phc_accepted_for_action','PHC accepted the request for action'],
    ['storekeeper','phc_accepted_for_action','Supervisor accepted an SHC stockout for PHC action'],
    ['supervisor','phc_marked_unavailable','PHC marked the request as not fulfillable'],
    ['worker','phc_marked_unavailable','PHC cannot fulfil the request'],
    ['worker','official_indent_reference_recorded','DPDMIS indent reference logged'],
    ['supervisor','official_indent_reference_recorded','External DPDMIS indent reference recorded'],
    ['worker','upstream_supply_receipt_recorded','Upstream supply was physically received at PHC'],
    ['supervisor','upstream_supply_receipt_recorded','Upstream supply was physically received at PHC'],
    ['worker','phc_handover_recorded','PHC handover recorded — ready for SHC receipt'],
    ['supervisor','shc_collection_recorded','SHC confirmed collection of the PHC handover'],
    ['storekeeper','shc_collection_recorded','SHC confirmed collection of the PHC handover'],
    ['supervisor','shc_receipt_completed','SHC confirmed physical receipt'],
    ['storekeeper','shc_receipt_completed','SHC confirmed physical receipt'],
    ['supervisor','shc_partial_receipt_recorded','SHC recorded a partial physical receipt'],
    ['storekeeper','shc_partial_receipt_recorded','SHC recorded a partial physical receipt'],
    ['supervisor','shc_discrepancy_recorded','SHC flagged a receipt discrepancy'],
    ['storekeeper','shc_discrepancy_recorded','SHC logged a receipt discrepancy'],
    ['worker','case_closed','Stockout case resolved and closed'],
    ['storekeeper','case_closed','Stockout case resolved and closed']
  ];
  for(const [role,action,expected] of rows)assert.equal(messageFor(role,{action},'stockout'),expected,role+':'+action);
  assert.equal(messageFor('supervisor',{action:'phc_availability_observed',quantity:24},'stockout'),'Storekeeper recorded a PHC availability observation');
  assert.equal(messageFor('supervisor',{action:'phc_availability_observed',quantity:0},'stockout'),'Storekeeper marked zero physical availability at PHC');
  assert.equal(messageFor('worker',{action:'phc_handover_recorded',quantity:60},'stockout',{requested_quantity:100}),'PHC recorded a partial handover for your request');
  assert.equal(messageFor('worker',{action:'phc_handover_recorded',quantity:100},'stockout',{requested_quantity:100}),'PHC handover recorded — ready for SHC receipt');
});
test('notification normalization deduplicates repeated events by stable event id',()=>{
  const event={id:'same-event',actor_user_id:'supervisor',action:'phc_acknowledged',created_at:'2026-12-08T08:00:00Z'};
  const rows=normalizeEvents({role:'worker',profileId:'worker-1',cases:[{id:'c1',medicine_name:'Amlodipine',stockout_case_events:[event,event]}]});
  assert.equal(rows.length,1);
  assert.equal(rows[0].id,'stockout:same-event');
});
