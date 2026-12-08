const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createClient}=require('../supabase-client.js');
function storage(){const m=new Map();return{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function response(value,status=200){return{ok:status>=200&&status<300,status,headers:{get:()=> 'application/json'},json:async()=>value,text:async()=>JSON.stringify(value)};}
function clientFor(fetch){const s=storage();s.setItem('busho-auth-session-v1',JSON.stringify({access_token:'token',refresh_token:'refresh',expires_at:1800003000,user:{id:'storekeeper-1'}}));return createClient({url:'https://demo.supabase.co',publishableKey:'sb_publishable_demo_key',fetch,storage:s,now:()=>1800000000000});}
const PHC_A='11111111-1111-4111-8111-111111111111';
const PHC_B='22222222-2222-4222-8222-222222222222';
function fakeFetch(calls,role='storekeeper',assignments=[{id:'assignment-1',facility_id:PHC_A,assignment_role:'storekeeper',facilities:{id:PHC_A,name:'Synthetic PHC A',facility_type:'phc'}}]){
 return async(url,options={})=>{
  calls.push({url,options});
  if(url.includes('/rest/v1/profiles?'))return response([{id:'storekeeper-1',role,status:'active'}]);
  if(url.includes('/rest/v1/user_facility_assignments?'))return response(assignments);
  if(url.includes('/rest/v1/stockout_cases?id=eq.case-1'))return response([{id:'case-1',phc_facility_id:PHC_A,status:JSON.parse(options.body||'{}').status}]);
  if(url.includes('/rest/v1/stockout_cases?'))return response([
   {id:'case-1',phc_facility_id:PHC_A,status:'phc_cannot_fulfil'},
   {id:'case-out-of-scope',phc_facility_id:PHC_B,status:'accepted_for_phc_action'}
  ]);
  throw Error('Unexpected '+url);
 };
}

test('PHC storekeeper resolves assigned PHCs before querying stockouts and filters returned rows',async()=>{
 const calls=[],c=clientFor(fakeFetch(calls));const rows=await c.listPHCStorekeeperStockoutCases();
 assert.deepEqual(rows.map(row=>row.id),['case-1']);
 assert.match(calls[1].url,/user_facility_assignments/);
 assert.match(calls[2].url,/phc_facility_id=in\.\(/);
 assert.match(calls[2].url,new RegExp(PHC_A));
 assert.doesNotMatch(calls[2].url,new RegExp(PHC_B));
 assert.match(calls[2].url,/stockout_case_events/);
 assert.equal(calls[2].options.headers.Authorization,'Bearer token');
});

test('storekeeper with no active PHC assignment receives an empty result without a stockout query',async()=>{
 const calls=[],c=clientFor(fakeFetch(calls,'storekeeper',[]));
 const rows=await c.listPHCStorekeeperStockoutCases();
 assert.deepEqual(rows,[]);
 assert.ok(calls.some(call=>call.url.includes('/rest/v1/user_facility_assignments?')));
 assert.equal(calls.some(call=>call.url.includes('/rest/v1/stockout_cases?')),false);
});

test('storekeeper stockout query spans every assigned PHC but no unassigned PHC',async()=>{
 const assignments=[
  {id:'assignment-a',facility_id:PHC_A,assignment_role:'storekeeper',facilities:{id:PHC_A,name:'PHC A',facility_type:'phc'}},
  {id:'assignment-b',facility_id:PHC_B,assignment_role:'storekeeper',facilities:{id:PHC_B,name:'PHC B',facility_type:'phc'}},
  {id:'assignment-shc',facility_id:'33333333-3333-4333-8333-333333333333',assignment_role:'storekeeper',facilities:{facility_type:'shc'}}
 ];
 const calls=[],c=clientFor(fakeFetch(calls,'storekeeper',assignments));
 await c.listPHCStorekeeperStockoutCases();
 const query=calls.find(call=>call.url.includes('/rest/v1/stockout_cases?'));
 assert.match(query.url,new RegExp(PHC_A));
 assert.match(query.url,new RegExp(PHC_B));
 assert.doesNotMatch(query.url,/33333333-3333-4333-8333-333333333333/);
});

test('non-storekeeper cannot access storekeeper stockout listing or action',async()=>{
 const calls=[],c=clientFor(async(url,options={})=>{calls.push({url,options});if(url.includes('/rest/v1/profiles?'))return response([{id:'storekeeper-1',role:'worker',status:'active'}]);throw Error('Unexpected '+url);});
 await assert.rejects(c.listPHCStorekeeperStockoutCases(),/not available to the worker role/i);
 await assert.rejects(c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'official_indent_submitted',officialSystemName:'DPDMIS',officialIndentReference:'DEMO-1'}),/not available to the worker role/i);
 assert.equal(calls.some(x=>x.options.method==='PATCH'),false);
});

test('PHC storekeeper records a non-negative physical availability observation after PHC accepts the case',async()=>{
 const calls=[],c=clientFor(fakeFetch(calls));
 await assert.rejects(c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'accepted_for_phc_action',phcAvailableQuantity:-1,phcAvailableObservedAt:'2026-11-14T08:00:00Z'}),/non-negative PHC availability observation/i);
 assert.equal(calls.some(x=>x.options.method==='PATCH'),false);
 const result=await c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'accepted_for_phc_action',phcAvailableQuantity:0,phcAvailableObservedAt:'2026-11-14T08:00:00Z'});
 assert.equal(result.status,'accepted_for_phc_action');
 const payload=JSON.parse(calls.find(x=>x.options.method==='PATCH').options.body);
 assert.deepEqual(payload,{status:'accepted_for_phc_action',phc_available_quantity:0,phc_available_observed_at:'2026-11-14T08:00:00Z'});
});

test('PHC storekeeper records a non-negative physical availability observation after PHC accepts the case',async()=>{
 const calls=[],c=clientFor(fakeFetch(calls));
 await assert.rejects(c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'accepted_for_phc_action',phcAvailableQuantity:-1,phcAvailableObservedAt:'2026-11-14T08:00:00Z'}),/non-negative PHC availability observation/i);
 assert.equal(calls.some(x=>x.options.method==='PATCH'),false);
 const result=await c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'accepted_for_phc_action',phcAvailableQuantity:0,phcAvailableObservedAt:'2026-11-14T08:00:00Z'});
 assert.equal(result.status,'accepted_for_phc_action');
 const payload=JSON.parse(calls.find(x=>x.options.method==='PATCH').options.body);
 assert.deepEqual(payload,{status:'accepted_for_phc_action',phc_available_quantity:0,phc_available_observed_at:'2026-11-14T08:00:00Z'});
});

test('official indent record requires explicit confirmation, real system, external reference and valid timestamp',async()=>{
 const calls=[],c=clientFor(fakeFetch(calls));
 await assert.rejects(c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'official_indent_submitted',officialSystemName:'DPDMIS',officialIndentReference:'DEMO-DPDMIS-001',submittedAt:'2026-11-14T08:00:00Z'}),/explicit confirmation is required/i);
 await assert.rejects(c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'official_indent_submitted',officialSystemName:'DPDMIS',officialIndentReference:'',submittedAt:'2026-11-14T08:00:00Z',confirmExternalSubmission:true}),/external indent reference is required/i);
 assert.equal(calls.some(x=>x.options.method==='PATCH'),false);
 const result=await c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'official_indent_submitted',officialSystemName:'DPDMIS',officialIndentReference:'DEMO-DPDMIS-001',submittedAt:'2026-11-14T08:00:00Z',confirmExternalSubmission:true});
 assert.equal(result.status,'official_indent_submitted');
 const payload=JSON.parse(calls.find(x=>x.options.method==='PATCH').options.body);
 assert.deepEqual(payload,{status:'official_indent_submitted',official_system_name:'DPDMIS',official_indent_reference:'DEMO-DPDMIS-001',official_indent_submitted_at:'2026-11-14T08:00:00Z'});
});

test('PHC upstream receipt requires a receipt reference and valid date',async()=>{
 const calls=[],c=clientFor(fakeFetch(calls));
 await assert.rejects(c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'upstream_supply_received_at_phc',upstreamReceiptReference:'DEMO-GRN',upstreamReceivedQuantity:0,receivedAt:'2026-11-14T08:00:00Z'}),/positive physical upstream receipt quantity/i);
 await assert.rejects(c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'upstream_supply_received_at_phc',upstreamReceiptReference:'',upstreamReceivedQuantity:12,receivedAt:'2026-11-14T08:00:00Z'}),/receipt reference is required/i);
 assert.equal(calls.some(x=>x.options.method==='PATCH'),false);
 const result=await c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'upstream_supply_received_at_phc',upstreamReceiptReference:'DEMO-PHC-GRN-001',upstreamReceivedQuantity:40,receivedAt:'2026-11-14T08:00:00Z'});
 assert.equal(result.status,'upstream_supply_received_at_phc');
 const payload=JSON.parse(calls.find(x=>x.options.method==='PATCH').options.body);assert.deepEqual(payload,{status:'upstream_supply_received_at_phc',upstream_received_quantity:40,upstream_receipt_reference:'DEMO-PHC-GRN-001',upstream_received_at:'2026-11-14T08:00:00Z'});
});

test('PHC-to-SHC handover requires positive quantity, register reference and timestamp',async()=>{
 const calls=[],c=clientFor(fakeFetch(calls));
 await assert.rejects(c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'phc_handover_recorded',handoverQuantity:0,handoverReference:'DEMO-ISSUE',handoverAt:'2026-11-14T08:00:00Z'}),/positive physical handover quantity/i);
 await assert.rejects(c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'phc_handover_recorded',handoverQuantity:5,handoverReference:'',handoverAt:'2026-11-14T08:00:00Z'}),/handover register reference is required/i);
 assert.equal(calls.some(x=>x.options.method==='PATCH'),false);
 const result=await c.transitionPHCStorekeeperStockoutCase({id:'case-1',status:'phc_handover_recorded',handoverQuantity:25,handoverReference:'DEMO-PHC-ISSUE-001',handoverAt:'2026-11-14T08:00:00Z'});
 assert.equal(result.status,'phc_handover_recorded');
 const payload=JSON.parse(calls.find(x=>x.options.method==='PATCH').options.body);
 assert.deepEqual(payload,{status:'phc_handover_recorded',phc_handover_quantity:25,phc_handover_reference:'DEMO-PHC-ISSUE-001',phc_handover_at:'2026-11-14T08:00:00Z'});
});

test('storekeeper portal exposes separate stockout workspace and keeps official portal handoff explicit',()=>{
 const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'storekeeper.html'),'utf8'),js=fs.readFileSync(path.join(root,'storekeeper-stockouts.js'),'utf8'),css=fs.readFileSync(path.join(root,'styles-v2.css'),'utf8'),client=fs.readFileSync(path.join(root,'supabase-client.js'),'utf8');
 assert.match(html,/phc-stockout-storekeeper-list/);assert.match(html,/storekeeper-stockouts\.js/);
 assert.match(js,/busho:authenticated/);assert.match(js,/busho:unauthenticated/);assert.match(js,/transitionPHCStorekeeperStockoutCase/);assert.match(js,/confirmExternalSubmission/);assert.match(js,/BUSHO does not submit it/);assert.match(js,/discrepancy_recorded:'SHC discrepancy recorded/);assert.match(js,/upstreamReceivedQuantity/);assert.match(js,/phcAvailableObservedAt/);assert.match(js,/data-action="availability"/);assert.match(js,/phcAvailableObservedAt/);assert.match(js,/data-action=\\?"availability/);
 assert.match(css,/\.phc-storekeeper-action/);assert.match(css,/\.storekeeper-facts/);
 assert.match(client,/listPHCStorekeeperStockoutCases/);assert.match(client,/transitionPHCStorekeeperStockoutCase/);
 const overview=fs.readFileSync(path.join(root,'storekeeper-portal.js'),'utf8');
 assert.match(overview,/phc_handover_recorded/);
 assert.match(overview,/PHC → SHC handovers recorded/);
 assert.match(overview,/Awaiting SHC physical receipt confirmation/);
});
