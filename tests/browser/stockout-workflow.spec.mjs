import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const LOCAL_API_URL='http://127.0.0.1:54321';
const credentials=JSON.parse(await readFile(new URL('../../.local-e2e/credentials.json',import.meta.url),'utf8'));
if(credentials.fixture!=='a204be7a'||credentials.api_url!==LOCAL_API_URL||!credentials.password)throw new Error('Invalid local synthetic credentials for stockout browser E2E.');
const accounts=new Map(credentials.accounts.map(a=>[a.label,a]));
for(const label of ['stockout-worker','stockout-supervisor','stockout-storekeeper','stockout-storekeeper-other'])if(!accounts.get(label)?.email)throw new Error('Missing local stockout E2E account: '+label);
const account=label=>accounts.get(label);
const originalClientSource=await readFile(new URL('../../supabase-client.js',import.meta.url),'utf8');
const originalGuard="if (!/^https:\\/\\//i.test(baseUrl)) throw new Error('A valid Supabase HTTPS URL is required.');";
const localOnlyGuard="if (!/^https:\\/\\//i.test(baseUrl) && !/^http:\\/\\/(?:127\\.0\\.0\\.1|localhost)(?::\\d+)?$/i.test(baseUrl)) throw new Error('A valid Supabase HTTPS URL is required.');";
if(!originalClientSource.includes(originalGuard))throw new Error('Expected Supabase HTTPS guard was not found.');
const testClientSource=originalClientSource.replace(originalGuard,localOnlyGuard);
test.beforeEach(async({page})=>{
 const key=process.env.BUSHO_LOCAL_PUBLISHABLE_KEY;
 if(!key||!key.startsWith('sb_publishable_'))throw new Error('Missing local Supabase publishable key.');
 await page.route('**/supabase-config.js*',route=>route.fulfill({status:200,contentType:'text/javascript',body:"window.BUSHO_SUPABASE_CONFIG = Object.freeze({url:'"+LOCAL_API_URL+"',publishableKey:"+JSON.stringify(key)+"});"}));
 await page.route('**/supabase-client.js*',route=>route.fulfill({status:200,contentType:'text/javascript',body:testClientSource}));
 await page.route('https://**.supabase.co/**',route=>route.abort('blockedbyclient'));
});

async function installReviewInteractionProbe(page){
 const network=[];
 page.on('request',request=>{
  try{
   const url=new URL(request.url());
   if(url.pathname.endsWith('/rest/v1/stockout_cases')){
    network.push({phase:'request',method:request.method(),path:url.pathname});
   }
  }catch{}
 });
 page.on('response',response=>{
  try{
   const url=new URL(response.url());
   if(url.pathname.endsWith('/rest/v1/stockout_cases')){
    network.push({phase:'response',method:response.request().method(),path:url.pathname,status:response.status()});
   }
  }catch{}
 });
 await page.evaluate(()=>{
  const form=document.querySelector('.stockout-supervisor-case .phc-stockout-review-form');
  const button=form?.querySelector('button[type="submit"]');
  const card=form?.closest('.stockout-supervisor-case');
  const main=document.querySelector('main[data-portal-role="supervisor"]');
  if(!form||!button||!card||!main)throw new Error('Could not install the PHC review interaction probe.');
  const describe=node=>{
   if(node===window)return 'window';
   if(node===document)return 'document';
   if(node instanceof Element){
    const classes=Array.from(node.classList||[]).slice(0,3).map(name=>'.'+name).join('');
    return node.tagName.toLowerCase()+(node.id?'#'+node.id:'')+classes;
   }
   return node?.nodeName||String(node);
  };
  const records=[];
  const nodes=[[window,'window'],[document,'document'],[main,'main'],[card,'card'],[form,'form'],[button,'button']];
  const eventTypes=['pointerdown','pointerup','mousedown','mouseup','click','submit'];
  const record=(listener,event)=>{
   const x=Number.isFinite(event.clientX)?event.clientX:null;
   const y=Number.isFinite(event.clientY)?event.clientY:null;
   let elementAtPoint=null;
   let hitStack=[];
   if(x!==null&&y!==null){
    elementAtPoint=describe(document.elementFromPoint(x,y));
    hitStack=document.elementsFromPoint(x,y).slice(0,5).map(describe);
   }
   let buttonHasPointerCapture=null;
   try{
    if(event.pointerId!==undefined)buttonHasPointerCapture=button.hasPointerCapture(event.pointerId);
   }catch{}
   records.push({
    listener,
    type:event.type,
    target:describe(event.target),
    targetHTML:event.target instanceof Element?event.target.outerHTML.slice(0,240):null,
    currentTarget:describe(event.currentTarget),
    isTrusted:event.isTrusted,
    defaultPrevented:event.defaultPrevented,
    cancelBubble:event.cancelBubble,
    clientX:x,
    clientY:y,
    elementAtPoint,
    hitStack,
    pointerId:event.pointerId??null,
    pointerType:event.pointerType??null,
    buttonHasPointerCapture,
    composedPath:(typeof event.composedPath==='function'?event.composedPath():[]).map(describe)
   });
  };
  for(const [node,name] of nodes){
   for(const type of eventTypes){
    node.addEventListener(type,event=>record(name+'-capture',event),true);
    node.addEventListener(type,event=>record(name+'-bubble',event),false);
   }
  }
  const rect=button.getBoundingClientRect();
  window.__BUSHO_STOCKOUT_REVIEW_PROBE={
   records,
   initial:{
    formValid:form.checkValidity(),
    button:{type:button.type,disabled:button.disabled,pointerEvents:getComputedStyle(button).pointerEvents},
    buttonRect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height},
    hitStackAtButtonCenter:document.elementsFromPoint(rect.x+rect.width/2,rect.y+rect.height/2).slice(0,5).map(describe)
   }
  };
 });
 return network;
}
async function readReviewInteractionProbe(page,network){
 return page.evaluate(()=>{
  const probe=window.__BUSHO_STOCKOUT_REVIEW_PROBE;
  if(!probe)return null;
  const form=document.querySelector('.stockout-supervisor-case .phc-stockout-review-form');
  const button=form?.querySelector('button[type="submit"]');
  const rect=button?.getBoundingClientRect();
  return {
   ...probe.initial,
   formStillValid:form?.checkValidity()??null,
   currentButtonRect:rect?{x:rect.x,y:rect.y,width:rect.width,height:rect.height}:null,
   records:probe.records
  };
 }).then(probe=>({ ...probe,network }));
}

function localDateTime(){const now=new Date();return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,16);}
function trackHostedRequests(page){const requests=[];page.on('request',request=>{try{const u=new URL(request.url());if(u.protocol==='https:'&&u.hostname.endsWith('.supabase.co'))requests.push(request.method()+' '+u.hostname+u.pathname);}catch{}});return requests;}
async function login(page,portal,label){await page.goto(portal);await expect(page.locator('#portal-login-form')).toBeVisible();await page.locator('#portal-username').fill(account(label).email);await page.locator('#portal-password').fill(credentials.password);await page.locator('#portal-login-form button[type="submit"]').click();await expect(page.locator('#portal-app')).toBeVisible({timeout:20000});}
async function signOutProfile(page){await page.getByRole('button',{name:'Open profile menu'}).click();await page.locator('#profile-dropdown [data-profile-action="signout"]').click();await expect(page.locator('#portal-login-form')).toBeVisible({timeout:15000});}
async function signOutStorekeeper(page){await page.locator('#portal-logout').click();await expect(page.locator('#portal-login-form')).toBeVisible({timeout:15000});}
test('SHC worker, PHC reviewer and storekeeper complete direct issue, discrepancy, cumulative receipt and closure',async({page})=>{
 test.setTimeout(180000);
 const hosted=trackHostedRequests(page),stamp=Date.now(),medicine='BUSHO synthetic E2E medicine '+stamp;
 await login(page,'/worker','stockout-worker');
 await page.locator('[data-portal-view="stockouts"]').click();
 const create=page.locator('#stockout-create-form');
 await expect(create).toBeVisible();
 await create.locator('[name="medicineName"]').fill(medicine);
 await create.locator('[name="medicineStrengthForm"]').fill('5 mg tablet');
 await create.locator('[name="medicineSourceReference"]').fill('E2E-EDL-'+stamp);
 await create.locator('[name="reportedQuantity"]').fill('0');
 await create.locator('[name="requestedQuantity"]').fill('10');
 await create.locator('[name="quantityUnit"]').fill('tablets');
 await create.locator('[name="observationSource"]').selectOption('physical_count');
 await create.locator('[name="note"]').fill('Synthetic E2E physical count; no patient information.');
 await create.locator('#stockout-submit').click();

 const workerCard=page.locator('.stockout-case-card').filter({hasText:medicine});
 await expect(workerCard).toContainText(/sent to PHC|submitted to PHC/i,{timeout:20000});
 await signOutProfile(page);
 await login(page,'/supervisor','stockout-supervisor');
 await page.locator('[data-portal-view="stockout-review"]').click();
 let supervisorCard=page.locator('.stockout-supervisor-case').filter({hasText:medicine});
 await expect(supervisorCard).toBeVisible({timeout:20000});
 for(const status of ['acknowledged_by_phc','under_phc_review','accepted_for_phc_action']){
  const form=supervisorCard.locator('form.phc-stockout-review-form');
  await form.locator('[name="status"]').selectOption(status);
  if(status==='acknowledged_by_phc'){
   const network=await installReviewInteractionProbe(page);
   try{
    await form.locator('button[type="submit"]').click({timeout:15000});
   }finally{
    await page.waitForTimeout(1000);
    console.log('[BUSHO PHC REVIEW POINTER/MOUSE PROBE] '+JSON.stringify(await readReviewInteractionProbe(page,network)));
   }
  }else{
   await form.locator('button[type="submit"]').click();
  }
  await expect(supervisorCard).toContainText(status==='acknowledged_by_phc'?'Acknowledged by PHC':status==='under_phc_review'?'Under PHC review':'Accepted for PHC action');
  supervisorCard=page.locator('.stockout-supervisor-case').filter({hasText:medicine});
 }
 await signOutProfile(page);
 await login(page,'/storekeeper','stockout-storekeeper');
 const storeCard=page.locator('.phc-storekeeper-stockout-card').filter({hasText:medicine});
 await expect(storeCard).toBeVisible({timeout:20000});
 const availability=storeCard.locator('form[data-action="availability"]');
 await availability.locator('[name="quantity"]').fill('10');
 await availability.locator('[name="at"]').fill(localDateTime());
 await availability.locator('button[type="submit"]').click();
 await expect(storeCard.locator('form[data-action="handover"]')).toBeVisible({timeout:20000});
 const handover=storeCard.locator('form[data-action="handover"]');
 await handover.locator('[name="quantity"]').fill('10');
 await handover.locator('[name="reference"]').fill('E2E-PHC-ISSUE-'+stamp);
 await handover.locator('[name="at"]').fill(localDateTime());
 await handover.locator('button[type="submit"]').click();
 await expect(storeCard).toContainText(/PHC handover recorded/i,{timeout:20000});
 await signOutStorekeeper(page);
 await login(page,'/storekeeper','stockout-storekeeper-other');
 await expect(page.locator('.phc-storekeeper-stockout-card').filter({hasText:medicine})).toHaveCount(0);
 await signOutStorekeeper(page);
 await login(page,'/worker','stockout-worker');
 await page.locator('[data-portal-view="stockouts"]').click();
 const receiving=page.locator('.stockout-case-card').filter({hasText:medicine});
 let receipt=receiving.locator('form[data-case-form="receipt"]');
 await expect(receipt).toBeVisible({timeout:20000});
 await expect(receipt.locator('h4')).toContainText(/Confirm Collection & Physical Receipt/i);
 await receipt.locator('[name="collectionReference"]').fill('E2E-SHC-COLLECT-'+stamp);
 await receipt.locator('[name="outcome"]').selectOption('discrepancy');
 await receipt.locator('[name="quantity"]').fill('4');
 await receipt.locator('[name="reference"]').fill('E2E-SHC-PART-'+stamp);
 await receipt.locator('[name="discrepancy"]').fill('Synthetic short receipt: 4 of 10 tablets received at first collection.');
 await receipt.locator('button[type="submit"]').click();
 await expect(receiving).toContainText(/discrepancy recorded/i,{timeout:20000});
 receipt=receiving.locator('form[data-case-form="receipt"]');
 await receipt.locator('[name="outcome"]').selectOption('full');
 await receipt.locator('[name="quantity"]').fill('10');
 await receipt.locator('[name="reference"]').fill('E2E-SHC-FINAL-'+stamp);
 await receipt.locator('button[type="submit"]').click();
 await expect(receiving).toContainText(/received at SHC/i,{timeout:20000});
 await expect(receiving).toContainText('10 tablets');
 await signOutProfile(page);
 await login(page,'/supervisor','stockout-supervisor');
 await page.locator('[data-portal-view="stockout-review"]').click();
 supervisorCard=page.locator('.stockout-supervisor-case').filter({hasText:medicine});
 const closure=supervisorCard.locator('form.phc-stockout-review-form');
 await expect(closure.locator('[name="status"]')).toHaveValue('closed');
 await closure.locator('[name="note"]').fill('Synthetic short receipt reconciled by subsequent physical receipt; official register updated.');
 await closure.locator('button[type="submit"]').click();
 await expect(supervisorCard).toContainText(/closed/i,{timeout:20000});
 expect(hosted).toEqual([]);
});


test('SHC worker, PHC supervisor and storekeeper complete the no-stock, official-indent and upstream-receipt branch',async({page})=>{
 test.setTimeout(180000);
 const hosted=trackHostedRequests(page),stamp=Date.now(),medicine='BUSHO synthetic upstream E2E medicine '+stamp;
 await login(page,'/worker','stockout-worker');
 await page.locator('[data-portal-view="stockouts"]').click();
 const create=page.locator('#stockout-create-form');
 await expect(create).toBeVisible();
 await create.locator('[name="medicineName"]').fill(medicine);
 await create.locator('[name="medicineStrengthForm"]').fill('10 mg tablet');
 await create.locator('[name="medicineSourceReference"]').fill('E2E-UPSTREAM-EDL-'+stamp);
 await create.locator('[name="reportedQuantity"]').fill('0');
 await create.locator('[name="requestedQuantity"]').fill('12');
 await create.locator('[name="quantityUnit"]').fill('tablets');
 await create.locator('[name="observationSource"]').selectOption('physical_count');
 await create.locator('[name="note"]').fill('Synthetic E2E: no stock at SHC.');
 await create.locator('#stockout-submit').click();
 const workerCard=page.locator('.stockout-case-card').filter({hasText:medicine});
 await expect(workerCard).toContainText(/sent to PHC|submitted to PHC/i,{timeout:20000});
 await signOutProfile(page);
 await login(page,'/supervisor','stockout-supervisor');
 await page.locator('[data-portal-view="stockout-review"]').click();
 let supervisorCard=page.locator('.stockout-supervisor-case').filter({hasText:medicine});
 await expect(supervisorCard).toBeVisible({timeout:20000});
  for(const status of ['acknowledged_by_phc','under_phc_review','accepted_for_phc_action']){
  const form=supervisorCard.locator('form.phc-stockout-review-form');
  await form.locator('[name="status"]').selectOption(status);
  await form.locator('button[type="submit"]').click();
  await expect(supervisorCard).toContainText(status==='acknowledged_by_phc'?'Acknowledged by PHC':status==='under_phc_review'?'Under PHC review':'Accepted for PHC action');
  supervisorCard=page.locator('.stockout-supervisor-case').filter({hasText:medicine});
 }
 await signOutProfile(page);
 await login(page,'/storekeeper','stockout-storekeeper');
 let storeCard=page.locator('.phc-storekeeper-stockout-card').filter({hasText:medicine});
 await expect(storeCard).toBeVisible({timeout:20000});
 const availability=storeCard.locator('form[data-action="availability"]');
 await availability.locator('[name="quantity"]').fill('0');
 await availability.locator('[name="at"]').fill(localDateTime());
 await availability.locator('button[type="submit"]').click();
 await expect(storeCard.locator('form[data-action="availability"]')).toHaveCount(0,{timeout:20000});
 await signOutStorekeeper(page);
 await login(page,'/supervisor','stockout-supervisor');
 await page.locator('[data-portal-view="stockout-review"]').click();
 supervisorCard=page.locator('.stockout-supervisor-case').filter({hasText:medicine});
 const nonFulfil=supervisorCard.locator('form.phc-stockout-review-form');
 await expect(nonFulfil.locator('[name="status"]')).toHaveValue('phc_cannot_fulfil',{timeout:15000});
 await nonFulfil.locator('[name="note"]').fill('Synthetic PHC physical count confirms no usable stock.');
 await nonFulfil.locator('button[type="submit"]').click();
 await expect(supervisorCard).toContainText(/PHC cannot fulfil/i,{timeout:20000});
 await signOutProfile(page);
 await login(page,'/storekeeper','stockout-storekeeper');
 storeCard=page.locator('.phc-storekeeper-stockout-card').filter({hasText:medicine});
 const indent=storeCard.locator('form[data-action="indent"]');
 await expect(indent).toBeVisible({timeout:20000});
 await indent.locator('[name="system"]').selectOption('DPDMIS');
 await indent.locator('[name="reference"]').fill('E2E-DPDMIS-UPSTREAM-'+stamp);
 await indent.locator('[name="at"]').fill(localDateTime());
 await indent.locator('button[type="submit"]').click();
 const upstream=storeCard.locator('form[data-action="upstream"]');
 await expect(upstream).toBeVisible({timeout:20000});
 await upstream.locator('[name="quantity"]').fill('12');
 await upstream.locator('[name="reference"]').fill('E2E-PHC-GRN-'+stamp);
 await upstream.locator('[name="at"]').fill(localDateTime());
 await upstream.locator('button[type="submit"]').click();
 const handover=storeCard.locator('form[data-action="handover"]');
 await expect(handover).toBeVisible({timeout:20000});
 await handover.locator('[name="quantity"]').fill('12');
 await handover.locator('[name="reference"]').fill('E2E-PHC-ISSUE-'+stamp);
 await handover.locator('[name="at"]').fill(localDateTime());
 await handover.locator('button[type="submit"]').click();
 await expect(storeCard).toContainText(/PHC handover recorded/i,{timeout:20000});
 await signOutStorekeeper(page);
 await login(page,'/worker','stockout-worker');
 await page.locator('[data-portal-view="stockouts"]').click();
 const receiving=page.locator('.stockout-case-card').filter({hasText:medicine});
 const collection=receiving.locator('form[data-case-form="collect"]');
 await expect(collection).toBeVisible({timeout:20000});
 await collection.locator('[name="reference"]').fill('E2E-SHC-COLLECT-UPSTREAM-'+stamp);
 await collection.locator('button[type="submit"]').click();
 const receipt=receiving.locator('form[data-case-form="receipt"]');
 await expect(receipt).toBeVisible({timeout:15000});
 await receipt.locator('[name="quantity"]').fill('12');
 await receipt.locator('[name="reference"]').fill('E2E-SHC-GRN-UPSTREAM-'+stamp);
 await receipt.locator('button[type="submit"]').click();
 await expect(receiving).toContainText(/received at SHC/i,{timeout:20000});
 await signOutProfile(page);
 await login(page,'/supervisor','stockout-supervisor');
 await page.locator('[data-portal-view="stockout-review"]').click();
 supervisorCard=page.locator('.stockout-supervisor-case').filter({hasText:medicine});
 const closure=supervisorCard.locator('form.phc-stockout-review-form');
 await expect(closure.locator('[name="status"]')).toHaveValue('closed');
 await closure.locator('[name="note"]').fill('Synthetic upstream supply received at PHC, handed over and confirmed at SHC.');
 await closure.locator('button[type="submit"]').click();
 await expect(supervisorCard).toContainText(/closed/i,{timeout:20000});
 expect(hosted).toEqual([]);
});


test('SHC worker records zero physical receipt, then a follow-up receipt; PHC supervisor closes the case',async({page})=>{
 test.setTimeout(180000);
 const hosted=trackHostedRequests(page),stamp=Date.now(),medicine='BUSHO synthetic zero-receipt E2E medicine '+stamp;
 await login(page,'/worker','stockout-worker');
 await page.locator('[data-portal-view="stockouts"]').click();
 const create=page.locator('#stockout-create-form');
 await expect(create).toBeVisible();
 await create.locator('[name="medicineName"]').fill(medicine);
 await create.locator('[name="medicineStrengthForm"]').fill('2 mg tablet');
 await create.locator('[name="medicineSourceReference"]').fill('E2E-ZERO-EDL-'+stamp);
 await create.locator('[name="reportedQuantity"]').fill('0');
 await create.locator('[name="requestedQuantity"]').fill('8');
 await create.locator('[name="quantityUnit"]').fill('tablets');
 await create.locator('[name="observationSource"]').selectOption('physical_count');
 await create.locator('[name="note"]').fill('Synthetic E2E: no usable stock at SHC.');
 await create.locator('#stockout-submit').click();
 const workerCard=page.locator('.stockout-case-card').filter({hasText:medicine});
 await expect(workerCard).toContainText(/sent to PHC|submitted to PHC/i,{timeout:20000});
 await signOutProfile(page);
 await login(page,'/supervisor','stockout-supervisor');
 await page.locator('[data-portal-view="stockout-review"]').click();
 let supervisorCard=page.locator('.stockout-supervisor-case').filter({hasText:medicine});
 await expect(supervisorCard).toBeVisible({timeout:20000});
 for(const status of ['acknowledged_by_phc','under_phc_review','accepted_for_phc_action']){
  const form=supervisorCard.locator('form.phc-stockout-review-form');
  await form.locator('[name="status"]').selectOption(status);
  await form.locator('button[type="submit"]').click();
  await expect(supervisorCard).toContainText(status==='acknowledged_by_phc'?'Acknowledged by PHC':status==='under_phc_review'?'Under PHC review':'Accepted for PHC action');
  supervisorCard=page.locator('.stockout-supervisor-case').filter({hasText:medicine});
 }
 await signOutProfile(page);
 await login(page,'/storekeeper','stockout-storekeeper');
 const storeCard=page.locator('.phc-storekeeper-stockout-card').filter({hasText:medicine});
 await expect(storeCard).toBeVisible({timeout:20000});
 const availability=storeCard.locator('form[data-action="availability"]');
 await availability.locator('[name="quantity"]').fill('8');
 await availability.locator('[name="at"]').fill(localDateTime());
 await availability.locator('button[type="submit"]').click();
 const handover=storeCard.locator('form[data-action="handover"]');
 await expect(handover).toBeVisible({timeout:20000});
 await handover.locator('[name="quantity"]').fill('8');
 await handover.locator('[name="reference"]').fill('E2E-ZERO-PHC-ISSUE-'+stamp);
 await handover.locator('[name="at"]').fill(localDateTime());
 await handover.locator('button[type="submit"]').click();
 await expect(storeCard).toContainText(/PHC handover recorded/i,{timeout:20000});
 await signOutStorekeeper(page);
 await login(page,'/worker','stockout-worker');
 await page.locator('[data-portal-view="stockouts"]').click();
 const receiving=page.locator('.stockout-case-card').filter({hasText:medicine});
 const collection=receiving.locator('form[data-case-form="collect"]');
 await expect(collection).toBeVisible({timeout:20000});
 await collection.locator('[name="reference"]').fill('E2E-ZERO-SHC-COLLECT-'+stamp);
 await collection.locator('button[type="submit"]').click();
 let receipt=receiving.locator('form[data-case-form="receipt"]');
 await expect(receipt).toBeVisible({timeout:15000});
 await receipt.locator('[name="quantity"]').fill('0');
 await receipt.locator('[name="reference"]').fill('E2E-ZERO-SHC-REGISTER-'+stamp);
 await receipt.locator('[name="discrepancy"]').fill('Synthetic E2E: handover collected but no physical tablets received.');
 await receipt.locator('button[type="submit"]').click();
 await expect(receiving).toContainText(/no SHC receipt recorded/i,{timeout:20000});
 receipt=receiving.locator('form[data-case-form="receipt"]');
 await expect(receipt).toBeVisible();
 await receipt.locator('[name="quantity"]').fill('8');
 await receipt.locator('[name="reference"]').fill('E2E-ZERO-SHC-FOLLOWUP-'+stamp);
 await receipt.locator('button[type="submit"]').click();
 await expect(receiving).toContainText(/received at SHC/i,{timeout:20000});
 await expect(receiving).toContainText('8 tablets');
 await signOutProfile(page);
 await login(page,'/supervisor','stockout-supervisor');
 await page.locator('[data-portal-view="stockout-review"]').click();
 supervisorCard=page.locator('.stockout-supervisor-case').filter({hasText:medicine});
 const closure=supervisorCard.locator('form.phc-stockout-review-form');
 await expect(closure.locator('[name="status"]')).toHaveValue('closed');
 await closure.locator('[name="note"]').fill('Synthetic no-receipt event reconciled by documented follow-up physical receipt.');
 await closure.locator('button[type="submit"]').click();
 await expect(supervisorCard).toContainText(/closed/i,{timeout:20000});
 expect(hosted).toEqual([]);
});
