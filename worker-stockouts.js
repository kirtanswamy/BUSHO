(function (root) {
  'use strict';
  const page = root.document?.querySelector('[data-portal-role="worker"]');
  if (!page) return;
  let client = null;
  let profile = null;
  let active = false;
  let busy = false;
  let context = null;
  let cases = [];
  let inventory = [];
  let signalFilter = 'all';
  let generation = 0;

  const $ = selector => page.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[ch]);
  const labels = {
    draft:'Draft', submitted_to_phc:'Sent to PHC', acknowledged_by_phc:'Acknowledged by PHC',
    under_phc_review:'Under PHC review', clarification_requested:'Clarification requested',
    resubmitted:'Resubmitted to PHC', accepted_for_phc_action:'Accepted for PHC action',
    phc_cannot_fulfil:'PHC cannot fulfil', official_indent_submitted:'External indent reference recorded',
    upstream_supply_received_at_phc:'Upstream supply received at PHC',
    phc_handover_recorded:'PHC handover recorded', collected_by_shc:'Collected by SHC',
    partially_received_at_shc:'Partially received at SHC', discrepancy_recorded:'Discrepancy recorded', no_receipt_recorded:'No SHC receipt recorded', received_at_shc:'Received at SHC',
    closed:'Closed', cancelled:'Cancelled'
  };
  const date = value => {
    if (!value) return '—';
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleString();
  };
  function feedback(message, isError) {
    const node = $('#stockout-create-feedback');
    if (node) { node.textContent = message || ''; node.classList.toggle('is-error', Boolean(isError)); }
  }
  function renderContext() {
    const node = $('#stockout-context');
    if (!node) return;
    if (!context?.worker) {
      node.innerHTML = '<p class="stockout-warning">Your active worker record could not be loaded. Check your account and facility assignment.</p>';
      return;
    }
    const facility = context.worker.facilities || {};
    const parent = context.phc;
    node.innerHTML = '<div class="stockout-context-grid"><div><small>ASSIGNED SHC</small><strong>' +
      esc(facility.name || 'Assigned SHC') + '</strong><span>' + esc(facility.district || '') +
      '</span></div><div><small>VERIFIED PARENT PHC</small><strong>' +
      esc(parent?.name || 'Not linked') + '</strong><span>' +
      (parent ? 'Verified facility relationship' : 'Contact the facility registry administrator') +
      '</span></div></div>' + (!parent ? '<p class="stockout-warning">A current verified SHC-to-PHC relationship is required. BUSHO will not infer your parent PHC from district or block.</p>' : '');
    const form = $('#stockout-create-form');
    const submit = $('#stockout-submit');
    if (form) form.hidden = !parent;
    if (submit) submit.disabled = !parent || busy;
  }
  function caseActionForm(row) {
    if (row.status === 'phc_handover_recorded') {
      return '<form class="stockout-action-form" data-case-form="collect" data-case-id="' + esc(row.id) + '">' +
        '<label>Collection reference <input name="reference" required maxlength="120" placeholder="PHC issue / collection register ref"></label>' +
        '<button class="btn btn-secondary" type="submit">Confirm SHC collection</button></form>';
    }
    if (['collected_by_shc','partially_received_at_shc','discrepancy_recorded','no_receipt_recorded'].includes(row.status)) {
      return '<form class="stockout-action-form" data-case-form="receipt" data-case-id="' + esc(row.id) + '">' +
        '<label>Cumulative quantity physically received (enter 0 if none) <input name="quantity" type="number" min="0" step="0.01" required value="' +
        esc(row.shc_received_quantity ?? 0) + '"></label><label>Receipt / no-receipt reference <input name="reference" required maxlength="120" placeholder="SHC receipt register ref"></label>' +
        '<label>Discrepancy / no-receipt explanation (required when zero or short) <input name="discrepancy" maxlength="500"></label>' +
        '<button class="btn btn-secondary" type="submit">Record physical receipt</button></form>';
    }
    if (row.status === 'clarification_requested') {
      return '<form class="stockout-action-form" data-case-form="resubmit" data-case-id="' + esc(row.id) + '">' +
        '<label>Updated note for PHC <textarea name="note" rows="2" maxlength="800" required placeholder="Answer the clarification request"></textarea></label>' +
        '<button class="btn btn-secondary" type="submit">Resubmit to PHC</button></form>';
    }
    return '';
  }
  function relativeTime(value) {
    const time = new Date(value).getTime();
    if (!Number.isFinite(time)) return 'date unavailable';
    const minutes = Math.max(0, Math.floor((Date.now() - time) / 60000));
    if (minutes < 60) return minutes + 'm ago';
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + 'h ago';
    const days = Math.floor(hours / 24);
    return days + 'd ago';
  }
  function signalRows() {
    const latestByItem = inventory.map(item => {
      const snapshots = Array.isArray(item.inventory_snapshots) ? item.inventory_snapshots.filter(s => s.observed_at && Number.isFinite(Number(s.quantity))).sort((a,b) => new Date(b.observed_at)-new Date(a.observed_at)) : [];
      const latest = snapshots[0] || null;
      const open = cases.some(row => row.shc_facility_id === context?.worker?.facility_id && row.medicine_name?.toLowerCase() === item.name?.toLowerCase() && !['closed','cancelled','received_at_shc'].includes(row.status));
      const age = latest ? (Date.now() - new Date(latest.observed_at).getTime()) / 86400000 : Infinity;
      const qty = latest ? Number(latest.quantity) : null;
      const tier = open || (qty !== null && qty <= 0) ? 'critical' : age > 7 ? 'moderate' : 'safe';
      return { item, latest, qty, tier, open };
    });
    const activeCases = cases.filter(row => row.shc_facility_id === context?.worker?.facility_id && !['closed','cancelled','received_at_shc'].includes(row.status));
    activeCases.forEach(row => {
      if (latestByItem.some(x => x.item.name?.toLowerCase() === row.medicine_name?.toLowerCase())) return;
      latestByItem.push({ item: { id: 'case-' + row.id, name: row.medicine_name, item_code: row.medicine_source_reference || '', unit: row.quantity_unit }, latest: { quantity: row.reported_quantity, observed_at: row.observed_at, source: 'stockout_case' }, qty: Number(row.reported_quantity), tier: 'critical', open: true, caseId: row.id });
    });
    const rank = { critical: 0, moderate: 1, safe: 2 };
    return latestByItem.sort((a,b) => rank[a.tier]-rank[b.tier] || new Date(a.latest?.observed_at || 0)-new Date(b.latest?.observed_at || 0));
  }
  function renderSignals() {
    const host = $('#worker-stock-signals');
    if (!host) return;
    const all = signalRows();
    const rows = all.filter(row => signalFilter === 'all' || row.tier === signalFilter);
    const badge = { critical: 'Critical', moderate: 'Moderate / Watch', safe: 'Safe / Recently Confirmed' };
    host.innerHTML = rows.length ? rows.map(row => {
      const item = row.item, latest = row.latest;
      const qty = row.qty === null ? 'No dated observation' : 'Observed: ' + row.qty + ' ' + (item.unit || '');
      const stamp = latest?.observed_at ? ' · ' + relativeTime(latest.observed_at) : ' · No physical count';
      return '<div class="busho-signal-row" data-signal-tier="' + row.tier + '"><div class="busho-signal-copy"><strong>' + esc(item.name) + '</strong><small>' + esc(item.item_code || 'Facility item') + ' · ' + esc(qty + stamp) + '</small></div><span class="busho-signal-pill busho-signal-' + row.tier + '">' + badge[row.tier] + '</span><button type="button" class="text-action" data-prefill-signal="' + esc(item.id) + '">Pre-fill request →</button></div>';
    }).join('') : '<p class="empty-state">No ' + (signalFilter === 'all' ? '' : signalFilter + ' ') + 'stock signals are available for this assigned SHC.</p>';
    host.querySelectorAll('[data-signal-filter]')?.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.signalFilter === signalFilter)));
  }
  function prefillSignal(id) {
    const row = signalRows().find(item => item.item.id === id);
    if (!row) return;
    const item = row.item, latest = row.latest;
    const set = (selector, value) => { const input = $(selector); if (input) input.value = value ?? ''; };
    set('#stockout-medicine', item.name);
    set('#stockout-strength-form', item.strength_form || item.medicine_strength_form || 'As recorded in facility register');
    set('#stockout-source-ref', item.item_code || '');
    set('#stockout-unit', item.unit || '');
    set('#stockout-observed', row.qty === null ? '' : String(row.qty));
    const form = $('#stockout-create-form');
    form?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('#stockout-medicine')?.focus({ preventScroll: true });
  }
  function renderCases() {
    const node = $('#stockout-case-list');
    if (!node) return;
    if (!cases.length) {
      node.innerHTML = '<div class="empty-state">No stockout requests have been recorded for this account.</div>';
      return;
    }
    node.innerHTML = cases.map(row => {
      const events = Array.isArray(row.stockout_case_events) ? [...row.stockout_case_events].sort((a,b) => new Date(a.created_at)-new Date(b.created_at)) : [];
      const timeline = events.length ? '<ol class="stockout-timeline">' + events.map(event =>
        '<li><strong>' + esc(event.status_from && event.status_to ? (labels[event.status_from] || event.status_from) + ' → ' + (labels[event.status_to] || event.status_to) : ({worker_submitted_to_phc:'Submitted to PHC',phc_acknowledged:'Acknowledged by PHC',phc_review_started:'PHC review started',phc_clarification_requested:'Clarification requested',phc_accepted_for_action:'Accepted for PHC action',phc_marked_unavailable:'PHC marked unavailable',official_indent_reference_recorded:'Official indent reference recorded',upstream_supply_receipt_recorded:'Upstream supply received at PHC',phc_handover_recorded:'PHC-to-SHC handover recorded',shc_collection_recorded:'SHC collection recorded',shc_partial_receipt_recorded:'Partial SHC receipt recorded',shc_discrepancy_recorded:'SHC discrepancy recorded',shc_receipt_completed:'SHC receipt completed',case_closed:'Case closed'}[event.action] || 'Workflow update')) + '</strong><small>' + esc(event.actor_role || 'Authorised user') + ' · ' +
        esc(date(event.created_at)) + '</small>' + (event.note ? '<p>' + esc(event.note) + '</p>' : '') +
        (event.external_reference ? '<small>Reference: ' + esc(event.external_reference) + '</small>' : '') + '</li>'
      ).join('') + '</ol>' : '<p class="muted-copy">No event history is available.</p>';
      return '<article class="stockout-case-card" id="worker-stockout-case-' + esc(row.id) + '"><div class="stockout-case-head"><div><small>REQUEST · ' +
        esc(String(row.id).slice(0,8).toUpperCase()) + '</small><h4>' + esc(row.medicine_name) +
        '</h4><p>'+esc(row.medicine_strength_form||'Strength/form not recorded')+'</p></div><span class="stockout-status" data-status="' + esc(row.status) + '">' + esc(labels[row.status] || row.status) +
        '</span></div><div class="stockout-case-facts"><span>Observed: <b>' + esc(row.reported_quantity) + ' ' + esc(row.quantity_unit) +
        '</b></span><span>Requested: <b>' + esc(row.requested_quantity) + ' ' + esc(row.quantity_unit) +
        '</b></span><span>SHC received: <b>' + esc(row.shc_received_quantity || 0) + ' ' + esc(row.quantity_unit) +
        '</b></span><span>Reported: ' + esc(date(row.observed_at)) + '</span></div>' +
        (row.phc_review_note ? '<p class="stockout-review-note"><strong>PHC note:</strong> ' + esc(row.phc_review_note) + '</p>' : '') +
        (row.phc_handover_quantity !== null && row.phc_handover_quantity !== undefined ?
          '<p class="stockout-review-note">PHC handover recorded: <strong>' + esc(row.phc_handover_quantity) + ' ' + esc(row.quantity_unit) + '</strong></p>' : '') +
        caseActionForm(row) + '<details class="stockout-history"><summary>View activity history (' + events.length + (events.length === 1 ? ' event' : ' events') + ')</summary>' + timeline + '</details></article>';
    }).join('');
  }
  async function refresh() {
    const token = ++generation;
    const list = $('#stockout-case-list');
    if (list) list.innerHTML = '<div class="empty-state">Loading stockout requests…</div>';
    try {
      const [nextContext,nextCases,nextInventory] = await Promise.all([client.getMyStockoutContext(),client.listMyStockoutCases(),typeof client.listMyFacilityInventory === 'function' ? client.listMyFacilityInventory() : Promise.resolve([])]);
      if (token !== generation || !active) return;
      context = nextContext;
      cases = Array.isArray(nextCases) ? nextCases.filter(row => row.shc_facility_id === nextContext.worker?.facility_id) : [];
      inventory = Array.isArray(nextInventory) ? nextInventory : [];
      root.document.dispatchEvent(new CustomEvent('busho:worker-stockout-count',{detail:{activeCount:cases.filter(row=>!['closed','cancelled','received_at_shc'].includes(row.status)).length}}));
      root.document.dispatchEvent(new CustomEvent('busho:worker-facility-context',{detail:{facility:nextContext.worker?.facilities||{},parent:nextContext.phc||{},worker:nextContext.worker||{},link:nextContext.link||null}}));
      renderContext();
      renderCases();
      renderSignals();
    } catch (error) {
      if (token !== generation || !active) return;
      if (list) list.innerHTML = '<div class="empty-state stockout-warning">' + esc(error.message || 'Could not load stockout requests.') + '</div>';
      const ctx = $('#stockout-context');
      if (ctx) ctx.innerHTML = '<p class="stockout-warning">' + esc(error.message || 'Could not load assigned facility context.') + '</p>';
    }
  }
  async function withBusy(action) {
    if (busy) return;
    busy = true;
    const submit = $('#stockout-submit');
    if (submit) submit.disabled = true;
    try { await action(); }
    catch (error) { feedback(error.message || 'The action could not be completed.', true); }
    finally {
      busy = false;
      if (submit) submit.disabled = !context?.phc;
    }
  }
  page.addEventListener('submit', event => {
    const form = event.target;
    if (form.id === 'stockout-create-form') {
      event.preventDefault();
      if (!client || !context?.phc) return;
      const data = new FormData(form);
      withBusy(async () => {
        await client.createStockoutCase({
          medicineName:data.get('medicineName'), medicineStrengthForm:data.get('medicineStrengthForm'), medicineSourceReference:data.get('medicineSourceReference'),
          reportedQuantity:data.get('reportedQuantity'), requestedQuantity:data.get('requestedQuantity'),
          quantityUnit:data.get('quantityUnit'), observationSource:data.get('observationSource'), note:data.get('note')
        });
        form.reset();
        const observed = $('#stockout-observed'); if (observed) observed.value = '0';
        feedback('Stockout request sent to your verified parent PHC. Keep the official register updated.', false);
        await refresh();
      });
      return;
    }
    if (!form.matches('[data-case-form]')) return;
    event.preventDefault();
    const data = new FormData(form);
    const id = form.dataset.caseId;
    withBusy(async () => {
      if (form.dataset.caseForm === 'collect') {
        await client.transitionMyStockoutCase({id,status:'collected_by_shc',shc_collection_reference:String(data.get('reference')).trim(),shc_collected_at:new Date().toISOString()});
      } else if (form.dataset.caseForm === 'receipt') {
        const row = cases.find(item => item.id === id);
        const qty = Number(data.get('quantity'));
        const handover = Number(row?.phc_handover_quantity);
        const previous=Number(row?.shc_received_quantity || 0);
        if (!Number.isFinite(qty) || qty < 0 || qty > handover) throw new Error('Enter a cumulative receipt from zero up to the PHC handover quantity.');
        const discrepancy=String(data.get('discrepancy')||'').trim();
        if(qty===0){
          if(row?.status!=='collected_by_shc'||previous!==0) throw new Error('A zero-receipt outcome can only be recorded once, immediately after SHC collection.');
          if(!discrepancy) throw new Error('Explain why no stock was physically received.');
        } else {
          if(qty<=previous) throw new Error('Cumulative receipt must be greater than the previously recorded quantity.');
          if(discrepancy && qty>=handover) throw new Error('A quantity discrepancy must be recorded against a short receipt. If the full handover quantity arrived, record it as fully received.');
        }
        const receipt={id,status:qty===0?'no_receipt_recorded':(discrepancy?'discrepancy_recorded':(qty===handover?'received_at_shc':'partially_received_at_shc')),
          shc_received_quantity:qty,shc_receipt_reference:String(data.get('reference')).trim(),
          shc_received_at:new Date().toISOString()};
        if(discrepancy)receipt.discrepancy_note=discrepancy;
        await client.transitionMyStockoutCase(receipt);
      } else if (form.dataset.caseForm === 'resubmit') {
        await client.transitionMyStockoutCase({id,status:'resubmitted',worker_note:String(data.get('note')).trim()});
      }
      await refresh();
    });
  });
  $('#stockout-refresh')?.addEventListener('click', () => refresh());
  page.addEventListener('click', event => {
    const filter = event.target.closest('[data-signal-filter]');
    if (filter) { signalFilter = filter.dataset.signalFilter; renderSignals(); return; }
    const prefill = event.target.closest('[data-prefill-signal]');
    if (prefill) prefillSignal(prefill.dataset.prefillSignal);
  });
  document.addEventListener('busho:authenticated', async event => {
    if (event.detail?.profile?.role !== 'worker') return;
    active = true;
    profile = event.detail.profile;
    const factory = root.BUSHO_SUPABASE_CLIENT;
    const config = root.BUSHO_SUPABASE_CONFIG;
    if (!factory || !config) return;
    try { client = factory.createClient(config); await refresh(); }
    catch (error) { const node=$('#stockout-context'); if(node) node.innerHTML='<p class="stockout-warning">'+esc(error.message)+'</p>'; }
  });
  document.addEventListener('busho:unauthenticated', () => {
    active = false; generation++; client = null; context = null; cases = []; inventory = []; profile = null; renderSignals();
    root.document.dispatchEvent(new CustomEvent('busho:worker-stockout-count',{detail:{activeCount:0}}));
    const list=$('#stockout-case-list'); if(list) list.innerHTML='<div class="empty-state">Sign in to view stockout requests.</div>';
  });
})(typeof window !== 'undefined' ? window : null);
