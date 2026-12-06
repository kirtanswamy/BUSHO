const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createClient}=require('../supabase-client.js');
function storage(){const m=new Map();return{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function response(value,status=200){return{ok:status>=200&&status<300,status,headers:{get:()=> 'application/json'},json:async()=>value,text:async()=>JSON.stringify(value)};}
function clientFor(role,fetch){const s=storage();s.setItem('busho-auth-session-v1',JSON.stringify({access_token:'token',refresh_token:'refresh',expires_at:1800003000,user:{id:'user-1'}}));return createClient({url:'https://demo.supabase.co',publishableKey:'sb_publishable_demo_key',fetch,storage:s,now:()=>1800000000000});}

test('PHC supervisor can list stockout cases through the scoped authenticated endpoint',async()=>{
 const calls=[];const c=clientFor('supervisor',async(url,options={})=>{calls.push({url,options});if(url.includes('/rest/v1/profiles?'))return response([{id:'user-1',role:'supervisor',status:'active'}]);if(url.includes('/rest/v1/stockout_cases?'))return response([{id:'case-1',status:'submitted_to_phc'}]);throw Error('Unexpected '+url);});
 const rows=await c.listPHCStockoutCases();assert.equal(rows[0].id,'case-1');assert.equal(calls[1].options.headers.Authorization,'Bearer token');assert.match(calls[1].url,/stockout_case_events/);
});

test('PHC supervisor cannot invoke review operations with a worker account',async()=>{
 const calls=[];const c=clientFor('worker',async(url,options={})=>{calls.push({url,options});if(url.includes('/rest/v1/profiles?'))return response([{id:'user-1',role:'worker',status:'active'}]);throw Error('Unexpected '+url);});
 await assert.rejects(c.reviewPHCStockoutCase({id:'case-1',status:'accepted_for_phc_action'}),/not available to the worker role/i);
 assert.equal(calls.some(x=>x.options.method==='PATCH'),false);
});

test('PHC review requires reasons for clarification/non-fulfilment and cannot enter physical availability',async()=>{
 const calls=[];const c=clientFor('supervisor',async(url,options={})=>{calls.push({url,options});if(url.includes('/rest/v1/profiles?'))return response([{id:'user-1',role:'supervisor',status:'active'}]);if(url.includes('/rest/v1/stockout_cases?id=eq.case-1'))return response([{id:'case-1',status:'under_phc_review'}]);throw Error('Unexpected '+url);});
 await assert.rejects(c.reviewPHCStockoutCase({id:'case-1',status:'clarification_requested'}),/reason is required/i);
 await assert.rejects(c.reviewPHCStockoutCase({id:'case-1',status:'phc_cannot_fulfil'}),/reason is required/i);
 await assert.rejects(c.reviewPHCStockoutCase({id:'case-1',status:'accepted_for_phc_action',availableQuantity:12}),/PHC storekeeper records PHC physical availability/i);
 assert.equal(calls.some(x=>x.options.method==='PATCH'),false);
});

test('PHC supervisor closure requires and sends a resolution note to the closure field',async()=>{
 const calls=[];const c=clientFor('supervisor',async(url,options={})=>{calls.push({url,options});if(url.includes('/rest/v1/profiles?'))return response([{id:'user-1',role:'supervisor',status:'active'}]);if(url.includes('/rest/v1/stockout_cases?id=eq.case-1'))return response([{id:'case-1',status:'closed'}]);throw Error('Unexpected '+url);});
 await assert.rejects(c.reviewPHCStockoutCase({id:'case-1',status:'closed'}),/resolution note is required/i);
 const result=await c.reviewPHCStockoutCase({id:'case-1',status:'closed',note:'Synthetic discrepancy resolved with alternate supply'});
 assert.equal(result.status,'closed');
 const patch=calls.find(x=>x.options.method==='PATCH');assert.deepEqual(JSON.parse(patch.options.body),{status:'closed',closure_note:'Synthetic discrepancy resolved with alternate supply'});
});

test('PHC supervisor review sends only the operational decision and review note',async()=>{
 const calls=[];const c=clientFor('supervisor',async(url,options={})=>{calls.push({url,options});if(url.includes('/rest/v1/profiles?'))return response([{id:'user-1',role:'supervisor',status:'active'}]);if(url.includes('/rest/v1/stockout_cases?id=eq.case-1'))return response([{id:'case-1',status:JSON.parse(options.body||'{}').status}]);throw Error('Unexpected '+url);});
 const result=await c.reviewPHCStockoutCase({id:'case-1',status:'accepted_for_phc_action',note:'Synthetic PHC review decision'});
 assert.equal(result.status,'accepted_for_phc_action');
 const patch=calls.find(x=>x.options.method==='PATCH');assert.deepEqual(JSON.parse(patch.options.body),{status:'accepted_for_phc_action',phc_review_note:'Synthetic PHC review decision'});
});

test('supervisor portal exposes the SHC stockout queue only after authenticated supervisor sign-in',()=>{
 const root=path.join(__dirname,'..');const html=fs.readFileSync(path.join(root,'supervisor.html'),'utf8');const js=fs.readFileSync(path.join(root,'supervisor-stockouts.js'),'utf8');const css=fs.readFileSync(path.join(root,'styles-v2.css'),'utf8');
 assert.match(html,/data-portal-view="stockout-review"/);assert.match(html,/data-module="stockout-review"/);assert.match(html,/supervisor-stockouts\.js/);
 assert.match(js,/busho:authenticated/);assert.match(js,/busho:unauthenticated/);assert.match(js,/listPHCStockoutCases/);assert.match(js,/reviewPHCStockoutCase/);assert.match(js,/accepted_for_phc_action.*canMarkUnavailable/);assert.match(js,/medicine_strength_form/);assert.match(js,/textContent/);assert.doesNotMatch(js,/availableQuantity/);assert.match(js,/PHC storekeeper/i);
 assert.match(css,/\.stockout-supervisor-case/);
});


test('successful PHC review forces a reload and renders the persisted state', async () => {
 const vm=require('node:vm');
 const source=fs.readFileSync(path.join(__dirname,'..','supervisor-stockouts.js'),'utf8');
 const documentListeners=new Map();
 const pageListeners=new Map();
 const viewListeners=new Map();
 let persistedStatus='submitted_to_phc';
 let listCalls=0;

 const list={innerHTML:''};
 const summary={innerHTML:''};
 const submitButton={disabled:false};
 const refreshButton={addEventListener(){}};
 const viewButton={addEventListener(type,handler){if(type==='click')viewListeners.set(type,handler);}};
 const feedback={textContent:''};
 const form={
  dataset:{caseId:'synthetic-case-1'},
  closest(selector){return selector==='.phc-stockout-review-form'?this:null;},
  querySelector(selector){
   if(selector==='.phc-stockout-feedback')return feedback;
   if(selector==='button[type="submit"]')return submitButton;
   return null;
  }
 };

 const page={
  querySelector(selector){
   if(selector==='#phc-stockout-list')return list;
   if(selector==='#phc-stockout-summary')return summary;
   if(selector==='#phc-stockout-refresh')return refreshButton;
   if(selector==='[data-portal-view="stockout-review"]')return viewButton;
   return null;
  },
  addEventListener(type,handler){pageListeners.set(type,handler);}
 };

 const fakeClient={
  async listPHCStockoutCases(){
   listCalls+=1;
   return [{
    id:'synthetic-case-1',
    medicine_name:'Synthetic test medicine',
    medicine_strength_form:'5 mg tablet',
    shc_facility_id:'synthetic-shc',
    status:persistedStatus,
    reported_quantity:0,
    requested_quantity:10,
    quantity_unit:'tablets',
    observation_source:'physical_count',
    observed_at:'2026-12-06T10:00:00.000Z',
    phc_available_quantity:null,
    phc_available_observed_at:null,
    stockout_case_events:[]
   }];
  },
  async reviewPHCStockoutCase(input){
   persistedStatus=input.status;
   return {id:'synthetic-case-1',status:persistedStatus};
  }
 };

 const browserDocument={
  querySelector(selector){return selector==='[data-portal-role="supervisor"]'?page:null;},
  addEventListener(type,handler){documentListeners.set(type,handler);}
 };
 class MockFormData {
  constructor(){}
  get(name){return name==='status'?'acknowledged_by_phc':'';}
 }

 vm.runInNewContext(source,{
  document:browserDocument,
  window:{BUSHO_AUTH_CLIENT:fakeClient,BUSHO_SUPABASE_CLIENT:{},BUSHO_SUPABASE_CONFIG:{}},
  FormData:MockFormData,
  Date,Number,String,Array,Object,Boolean,Math,Promise,Set,Map,console
 },{filename:'supervisor-stockouts.js'});

 documentListeners.get('busho:authenticated')({detail:{profile:{role:'supervisor'}}});
 viewListeners.get('click')();
 await new Promise(resolve=>setImmediate(resolve));

 assert.equal(listCalls,1,'opening the review queue should fetch cases once');
 assert.match(list.innerHTML,/New · awaiting acknowledgement/);

 const submitHandler=pageListeners.get('submit');
 assert.equal(typeof submitHandler,'function','the delegated review submit listener should be registered');
 submitHandler({
  target:{closest(selector){return selector==='.phc-stockout-review-form'?form:null;}},
  preventDefault(){}
 });
 await new Promise(resolve=>setImmediate(resolve));

 assert.equal(persistedStatus,'acknowledged_by_phc','the mocked review operation should persist the selected status');
 assert.equal(listCalls,2,'saving a review must force a new list request after the initial queue load');
 assert.match(list.innerHTML,/Acknowledged by PHC/,'the refreshed card must display the persisted acknowledgement');
});
