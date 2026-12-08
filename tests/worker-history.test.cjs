const test = require('node:test');
const assert = require('node:assert/strict');
const history = require('../worker-history.js');

function makeDocument() {
  const modules = new Map(
    ['overview','my-reports','pending','facility','profile'].map(name => [name, { innerHTML: '' }])
  );
  const selectors = new Map();
  return {
    modules,
    querySelector(selector) {
      const match = selector.match(/^\[data-module="([^"]+)"\]$/);
      if (match) return modules.get(match[1]) || null;
      return selectors.get(selector) || null;
    },
    querySelectorAll() { return []; },
    getElementById() { return null; },
    dispatchEvent(event) { this.dispatched = this.dispatched || []; this.dispatched.push(event); return true; },
    addEventListener() {},
    removeEventListener() {}
  };
}

function sampleReports() {
  return [
    {
      id: 'r-1', worker_id: 'w-1', facility_id: 'f-1', status: 'correction_requested',
      original_text: '4 people with fever; 12 ORS packets left',
      reporting_date: '2026-11-07', created_at: '2026-11-07T07:00:00Z',
      review_note: 'Please verify the patient count and stock unit.',
      facilities: { name: 'Facility A', district: 'Balod', block_lgd_code: '1234' },
      report_items: [{ item_type: 'symptom_trend', display_label: 'Fever', quantity: 4, unit: 'patients', value_text: JSON.stringify({ source_phrase: '4 people with fever' }), requires_review: true }],
      report_events: [{ id: 'e-1', action: 'correction_requested', actor_role: 'supervisor', note: 'Please verify the patient count and stock unit.', created_at: '2026-11-07T08:00:00Z' }]
    },
    {
      id: 'r-2', worker_id: 'w-1', facility_id: 'f-1', status: 'submitted',
      original_text: 'Weekly aggregate update', created_at: '2026-11-06T07:00:00Z',
      facilities: { name: 'Facility A' }, report_items: [], report_events: []
    },
    {
      id: 'r-3', worker_id: 'w-1', facility_id: 'f-1', status: 'draft',
      original_text: 'Draft report', created_at: '2026-11-05T07:00:00Z',
      facilities: { name: 'Facility A' }, report_items: [], report_events: []
    }
  ];
}

test('worker summary separates awaiting supervisor, returned, draft and verified reports', () => {
  assert.deepEqual(history.summarize([
    { status: 'submitted' },
    { status: 'resubmitted' },
    { status: 'correction_requested' },
    { status: 'draft' },
    { status: 'supervisor_verified' },
    { status: 'closed' }
  ]), { total: 6, awaiting: 2, returned: 1, drafts: 1, verified: 2 });
});

test('worker report item detail preserves quantity, uncertainty and source phrase', () => {
  const detail = history.itemView({
    item_type: 'stock_observation',
    display_label: 'ORS',
    quantity: null,
    unit: null,
    value_text: JSON.stringify({ stock_status: 'Quantity not stated · clarify', source_phrase: 'ORS packets nearly finished' }),
    requires_review: true
  });
  assert.deepEqual(detail, {
    label: 'ORS',
    type: 'Stock observation',
    quantity: 'Quantity not stated',
    status: 'Quantity not stated · clarify',
    source: 'ORS packets nearly finished'
  });
});

test('worker history renders server-backed records with verified facility and authority profile', async () => {
  const doc = makeDocument();
  const controller = history.createController({
    client: {
      async requireActiveProfile() {},
      async getMyWorker() {
        return { display_name: 'Worker A', preferred_language: 'hi', facility_id: 'f-1', facilities: { name: 'Facility A', district: 'Balod', block_lgd_code: '1234' } };
      },
      async listMyReports() { return sampleReports(); }
    },
    document: doc,
    profile: { id: 'auth-1', display_name: 'Worker A', preferred_language: 'hi', role: 'worker' }
  });
  await controller.load();
  assert.equal(controller.getState().reports.length, 3);
  assert.match(doc.modules.get('overview').innerHTML, /Reports saved/);
  assert.match(doc.modules.get('my-reports').innerHTML, /Facility A/);
  assert.match(doc.modules.get('pending').innerHTML, /Please verify the patient count and stock unit/);
  assert.match(doc.modules.get('facility').innerHTML, /SHC → Linked Parent PHC/);
  assert.match(doc.modules.get('facility').innerHTML, /Paper registers and Chhattisgarh DPDMIS-AAM remain authoritative/);
  assert.match(doc.modules.get('profile').innerHTML, /Role & Authority Boundary Matrix/);
  assert.match(doc.modules.get('profile').innerHTML, /Application role:/);
  assert.match(doc.modules.get('profile').innerHTML, /Cadre:/);
});

test('worker history keeps honest report empty states without taking ownership of profile or facility views', async () => {
  const doc = makeDocument();
  const controller = history.createController({
    client: {
      async requireActiveProfile() {},
      async getMyWorker() { return null; },
      async listMyReports() { return []; }
    },
    document: doc,
    profile: { id: 'auth-pending', role: 'worker' }
  });
  await controller.load();
  assert.match(doc.modules.get('my-reports').innerHTML, /No reports match this filter/);
  assert.match(doc.modules.get('facility').innerHTML, /Not assigned/);
  assert.match(doc.modules.get('profile').innerHTML, /Outside your scope/);
  assert.match(doc.modules.get('pending').innerHTML, /No items currently need your action/);
  assert.match(doc.modules.get('pending').innerHTML, /No submitted reports or stockout requests are awaiting review or fulfilment/);
});

test('returned reports can be resumed through the authenticated report editor', async () => {
  const doc = makeDocument();
  const previous = globalThis.BUSHO_WORKER_REPORT_EDITOR;
  const opened = [];
  globalThis.BUSHO_WORKER_REPORT_EDITOR = { openReport: report => opened.push(report.id) };
  try {
    const controller = history.createController({
      client: {
        async requireActiveProfile() {},
        async getMyWorker() { return { facility_id: 'f-1' }; },
        async listMyReports() { return sampleReports(); }
      },
      document: doc,
      profile: { id: 'auth-1', role: 'worker' }
    });
    await controller.load();
    controller.resumeReport('r-1');
    assert.deepEqual(opened, ['r-1']);
    assert.equal(controller.resumeReport('r-2'), false);
  } finally {
    if (previous === undefined) delete globalThis.BUSHO_WORKER_REPORT_EDITOR;
    else globalThis.BUSHO_WORKER_REPORT_EDITOR = previous;
  }
});

test('worker history escapes untrusted report text before rendering', () => {
  assert.equal(history.escapeHtml('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
});

test('pending confirmation aggregates SHC handovers, collection, clarification, returned reports and drafts',async()=>{
 const doc=makeDocument(),cases=[
 {id:'c-handover',shc_facility_id:'f-1',status:'phc_handover_recorded',medicine_name:'Amlodipine',medicine_strength_form:'5 mg tablet',phc_handover_reference:'PHC-1',created_at:'2026-12-07T07:00:00Z'},
 {id:'c-collected',shc_facility_id:'f-1',status:'collected_by_shc',medicine_name:'Telmisartan',medicine_strength_form:'40 mg tablet',created_at:'2026-12-07T06:00:00Z'},
 {id:'c-clarify',shc_facility_id:'f-1',status:'clarification_requested',medicine_name:'ORS',phc_review_note:'Please recount the packs',created_at:'2026-12-07T05:00:00Z'},
 {id:'c-submitted',shc_facility_id:'f-1',status:'submitted_to_phc',medicine_name:'Losartan',medicine_strength_form:'50 mg tablet',created_at:'2026-12-07T08:30:00Z'},
 {id:'c-discrepancy',shc_facility_id:'f-1',status:'discrepancy_recorded',medicine_name:'Iron / IFA',medicine_strength_form:'tablet',discrepancy_note:'Only 6 of 10 packs arrived',created_at:'2026-12-07T08:40:00Z'},
 {id:'c-zero',shc_facility_id:'f-1',status:'no_receipt_recorded',medicine_name:'ORS',medicine_strength_form:'sachet',discrepancy_note:'No cartons received after collection',created_at:'2026-12-07T08:50:00Z'},
 {id:'c-other',shc_facility_id:'f-2',status:'phc_handover_recorded',medicine_name:'Out of scope',created_at:'2026-12-07T09:00:00Z'}
 ];
 const controller=history.createController({client:{
  async requireActiveProfile(){},async getMyWorker(){return{facility_id:'f-1',facilities:{name:'Facility A',district:'Balod',block_lgd_code:'1234'}};},
  async listMyReports(){return sampleReports();},async listMyStockoutCases(){return cases;}
 },document:doc,profile:{id:'auth-1',role:'worker'}});
 await controller.load();assert.equal(controller.getState().pendingCount,9);
 const html=doc.modules.get('pending').innerHTML;
 assert.match(html,/Confirm physical receipt/);assert.match(html,/Respond \/ Recount/);
 assert.match(html,/Needs Your Action/);assert.match(html,/Submitted — Awaiting PHC Approval &amp; Fulfilment/);
 assert.match(html,/Review &amp; resubmit/);assert.match(html,/Continue draft/);
 assert.match(html,/Report submitted · supervisor approval pending/);
 assert.match(html,/Stockout sent · awaiting PHC acknowledgement/);
 assert.match(html,/Receipt discrepancy · supervisor resolution pending/);
 assert.match(html,/Zero receipt recorded · follow-up receipt pending/);
 assert.match(html,/Awaiting review \/ fulfilment/);assert.doesNotMatch(html,/Out of scope/);
});
