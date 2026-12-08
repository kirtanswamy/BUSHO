(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BUSHO_WORKER_HISTORY = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STATUS = Object.freeze({
    draft: 'Saved draft',
    submitted: 'Awaiting supervisor review',
    resubmitted: 'Resubmitted for review',
    supervisor_verified: 'Supervisor verified',
    correction_requested: 'Correction requested',
    escalated: 'Escalated for review',
    rejected: 'Not accepted',
    closed: 'Closed',
    needs_clarification: 'Needs clarification',
    awaiting_confirmation: 'Awaiting confirmation',
    confirmed: 'Confirmed',
    superseded: 'Superseded'
  });

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function statusLabel(status) {
    return STATUS[status] || 'Unknown status';
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
  }

  function summarize(reports) {
    const rows = Array.isArray(reports) ? reports : [];
    return {
      total: rows.length,
      awaiting: rows.filter(row => ['submitted','resubmitted','escalated'].includes(row.status)).length,
      returned: rows.filter(row => row.status === 'correction_requested').length,
      drafts: rows.filter(row => row.status === 'draft').length,
      verified: rows.filter(row => ['supervisor_verified','closed'].includes(row.status)).length
    };
  }

  function itemView(item) {
    let metadata = {};
    try { metadata = item.value_text ? JSON.parse(item.value_text) : {}; } catch {}
    return {
      label: item.display_label || 'Unlabelled observation',
      type: item.item_type === 'symptom_trend' ? 'Reported condition' :
        item.item_type === 'stock_observation' ? 'Stock observation' : item.item_type,
      quantity: item.quantity === null || item.quantity === undefined
        ? 'Quantity not stated' : String(item.quantity) + (item.unit ? ' ' + item.unit : ''),
      status: metadata.stock_status || metadata.count_status || (item.requires_review ? 'Needs review' : 'Reviewed'),
      source: metadata.source_phrase || metadata.mentioned_as || ''
    };
  }

  function createController(options) {
    options = options || {};
    const client = options.client;
    const doc = options.document;
    const profile = options.profile || {};
    if (!client || !doc) throw new Error('Worker history requires an authenticated client and document.');

    let reports = [];
    let stockoutCases = [];
    let worker = null;
    let selectedId = null;
    let query = '';
    let filter = 'all';
    let busy = false;
    let error = '';
    let refreshed = false;
    let facilityContext = null;

    function visibleReports() {
      return reports.filter(report => {
        if (filter === 'action' && !['draft','correction_requested'].includes(report.status)) return false;
        if (filter === 'submitted' && !['submitted','resubmitted','supervisor_verified','closed','rejected','escalated'].includes(report.status)) return false;
        if (!query) return true;
        const haystack = [
          report.original_text,
          report.facilities?.name,
          report.id,
          ...(report.report_items || []).map(item => item.display_label)
        ].join(' ').toLowerCase();
        return haystack.includes(query);
      });
    }

    function render() {
      const summary = summarize(reports);
      const selected = reports.find(report => report.id === selectedId) || null;
      const overview = doc.querySelector('[data-module="overview"]');
      const history = doc.querySelector('[data-module="my-reports"]');
      const pending = doc.querySelector('[data-module="pending"]');

      if (overview) overview.innerHTML = renderOverview(summary);
      if (history) history.innerHTML = renderHistory(selected);
      const count = pendingActionCount();
      if (pending) pending.innerHTML = renderPending();
      renderFacilityProfile();
      const pendingNav = doc.querySelector('[data-portal-view="pending"]');
      if (pendingNav) {
        let badge = pendingNav.querySelector('.worker-pending-count');
        if (!badge) { badge = doc.createElement('b'); badge.className = 'worker-pending-count'; pendingNav.appendChild(badge); }
        badge.textContent = String(count);
        badge.hidden = count === 0;
        badge.setAttribute('aria-label', count + ' pending items');
      }
      if (typeof CustomEvent === 'function') doc.dispatchEvent(new CustomEvent('busho:worker-pending-count', { detail: { count } }));

      const facility = worker?.facilities || null;
      const name = facility?.name || 'Facility assignment pending';
      const location = facility
        ? [facility.district, facility.block_lgd_code ? 'Block LGD ' + facility.block_lgd_code : ''].filter(Boolean).join(' · ')
        : 'Your approved facility assignment will appear here.';
      const facilityName = doc.querySelector('.demo-context strong');
      const facilityLocation = doc.querySelector('.demo-context > span:last-child');
      if (facilityName) facilityName.textContent = name;
      if (facilityLocation) facilityLocation.textContent = location;

      const badge = doc.querySelector('.demo-badge');
      if (badge) {
        badge.textContent = 'SYNTHETIC PILOT DATA · FACILITY-SCOPED';
      }
      doc.querySelectorAll('.demo-sidebar-label').forEach(node => node.textContent = 'READ-ONLY SCOPE GUARD ACTIVE');
      doc.querySelectorAll('.profile-trigger-copy strong,.profile-dropdown-head strong').forEach(node => {
        node.textContent = profile.display_name || worker?.display_name || 'Health worker';
      });
      doc.querySelectorAll('.profile-trigger-copy small').forEach(node => node.textContent = name);
    }

    function renderOverview(summary) {
      return `
        <div class="module-heading"><div><p class="section-kicker">YOUR FIELD WORKSPACE</p><h2>At a glance</h2><p>Current status of reports linked to your authorised worker account.</p></div><button class="btn btn-primary" data-go-view="new-report">＋ Create new report</button></div>
        <div class="worker-overview-metrics">
          <article class="overview-stat"><span>Reports saved</span><strong>${summary.total}</strong><small>Your account's report history</small></article>
          <article class="overview-stat"><span>Awaiting supervisor</span><strong>${summary.awaiting}</strong><small>Submitted or escalated</small></article>
          <article class="overview-stat"><span>Returned for correction</span><strong>${summary.returned}</strong><small>Action required</small></article>
        </div>
        <article class="module-card"><div class="module-card-head"><div><h3>Recent reports</h3><p>Audited operational records, linked to your account</p></div><button class="text-action" data-go-view="my-reports">View all reports →</button></div>
          ${reports.length ? reports.slice(0,4).map(report => `<div class="simple-row"><span><strong>${escapeHtml(report.facilities?.name || 'Assigned facility')}</strong><small>${escapeHtml((report.report_items || []).map(item => item.display_label).slice(0,2).join(', ') || 'Field report')}</small></span><span>${escapeHtml(formatDate(report.submitted_at || report.created_at))}</span><span><b class="status-pill" data-status="${escapeHtml(report.status)}">${escapeHtml(statusLabel(report.status))}</b></span></div>`).join('') : '<p class="empty-state">No reports are linked to this account yet. Start with a new field report when ready.</p>'}
        </article>`;
    }

    function renderHistory(selected) {
      const rows = visibleReports();
      return `
        <div class="module-heading"><div><p class="section-kicker">REPORT HISTORY</p><h2>My reports</h2><p>Track submissions, supervisor decisions and reports returned for correction.</p></div><button type="button" class="btn btn-quiet" data-refresh-worker-reports>${busy ? 'Refreshing…' : 'Refresh records'}</button></div>
        <article class="module-card">
          <div class="module-card-head"><div><h3>Your report records</h3><p>${rows.length} visible · ${reports.length} linked to your account</p></div>
            <div class="filter-chips" role="group" aria-label="Filter reports">
              <button type="button" class="filter-chip ${filter==='all'?'active':''}" data-worker-filter="all">All</button>
              <button type="button" class="filter-chip ${filter==='action'?'active':''}" data-worker-filter="action">Action required</button>
              <button type="button" class="filter-chip ${filter==='submitted'?'active':''}" data-worker-filter="submitted">Submitted</button>
            </div>
          </div>
          <label class="visually-hidden" for="worker-report-search">Search your reports</label>
          <input id="worker-report-search" type="search" placeholder="Search report ID, facility, or medicine…" value="${escapeHtml(query)}">
          ${error ? `<p class="portal-login-error" role="alert">${escapeHtml(error)}</p>` : ''}
          <div class="simple-table">
            <div class="simple-row simple-header"><span>REPORT / FACILITY</span><span>DATE</span><span>STATUS</span></div>
            ${rows.length ? rows.map(report => `<button type="button" class="simple-row worker-report-row" data-open-worker-report="${escapeHtml(report.id)}"><span><strong>${escapeHtml(report.facilities?.name || 'Assigned facility')}</strong><small>${escapeHtml((report.report_items || []).map(item => item.display_label).slice(0,2).join(', ') || 'Field report')}</small></span><span>${escapeHtml(formatDate(report.submitted_at || report.created_at))}</span><span><b class="status-pill" data-status="${escapeHtml(report.status)}">${escapeHtml(statusLabel(report.status))}</b></span></button>`).join('') : '<p class="empty-state">No reports match this filter. Refresh after submitting a report.</p>'}
          </div>
        </article>
        ${selected ? renderDetail(selected) : '<article class="module-card report-detail-placeholder"><h3>Select a report</h3><p>Open a record to see the supervisor response and its audit timeline.</p></article>'}`;
    }

    function renderDetail(report) {
      const items = Array.isArray(report.report_items) ? report.report_items : [];
      const events = Array.isArray(report.report_events) ? report.report_events.slice().sort((a,b) => new Date(a.created_at)-new Date(b.created_at)) : [];
      const canResume = ['draft','correction_requested'].includes(report.status);
      return `
        <article class="module-card report-detail">
          <div class="module-card-head"><div><p class="card-overline">REPORT DETAIL</p><h3>${escapeHtml(report.facilities?.name || 'Assigned facility')}</h3><p>Reference: <code>${escapeHtml(report.id)}</code></p></div><b class="status-pill" data-status="${escapeHtml(report.status)}">${escapeHtml(statusLabel(report.status))}</b></div>
          <section class="report-source"><h4>Original field report</h4><p>${escapeHtml(report.original_text || 'No original narrative was attached.')}</p></section>
          <section><h4>Structured observations</h4>
            ${items.length ? items.map(item => { const detail=itemView(item); return `<div class="report-observation"><div><strong>${escapeHtml(detail.label)}</strong><small>${escapeHtml(detail.type)} · ${escapeHtml(detail.status)}</small></div><b>${escapeHtml(detail.quantity)}</b></div>`; }).join('') : '<p class="empty-state">No structured observations were attached.</p>'}
          </section>
          ${report.review_note ? `<section class="review-note"><h4>Supervisor feedback</h4><p>${escapeHtml(report.review_note)}</p></section>` : ''}
          <section><h4>Report timeline</h4>
            ${events.length ? `<ol class="report-timeline">${events.map(event => `<li><strong>${escapeHtml(event.status_from && event.status_to ? statusLabel(event.status_from)+' → '+statusLabel(event.status_to) : String(event.action || 'Workflow update').replaceAll('_',' '))}</strong><small>${escapeHtml(event.actor_role || 'system')} · ${escapeHtml(formatDate(event.created_at))}</small>${event.note ? `<p>${escapeHtml(event.note)}</p>` : ''}</li>`).join('')}</ol>` : '<p class="empty-state">No workflow events are available yet.</p>'}
          </section>
          ${canResume ? `<button type="button" class="btn btn-primary" data-resume-worker-report="${escapeHtml(report.id)}">${report.status==='draft'?'Continue saved draft':'Review corrections and resubmit'}</button>` : ''}
        </article>`;
    }

    function pendingItems() {
      const reportItems = reports.filter(report => ['draft','correction_requested'].includes(report.status)).map(report => ({
        kind: 'report', id: report.id, facility: report.facilities?.name || 'Assigned facility',
        label: report.status === 'draft' ? 'Saved draft' : 'Correction requested',
        detail: report.review_note || report.original_text || '',
        date: report.updated_at || report.created_at,
        cta: report.status === 'draft' ? 'Continue draft →' : 'Review & resubmit →'
      }));
      const caseItems = stockoutCases.filter(row =>
        worker?.facility_id && row.shc_facility_id === worker.facility_id &&
        ['phc_handover_recorded','phc_to_shc_handover_recorded','collected_by_shc',
          'partially_received_at_shc','clarification_requested'].includes(row.status)
      ).map(row => ({
        kind: 'stockout', id: row.id, facility: worker?.facilities?.name || 'Assigned SHC',
        label: row.status === 'clarification_requested' ? 'PHC clarification requested'
          : row.status === 'partially_received_at_shc' ? 'Partial receipt · confirm remaining quantity'
          : 'PHC handover · SHC physical receipt pending',
        detail: [row.medicine_name, row.medicine_strength_form,
          row.status === 'clarification_requested' ? row.phc_review_note : row.phc_handover_reference]
          .filter(Boolean).join(' · '),
        date: row.updated_at || row.created_at || row.observed_at,
        cta: row.status === 'clarification_requested' ? 'Respond / Recount →' : 'Confirm physical receipt →'
      }));
      return [...caseItems, ...reportItems].sort((a,b) => new Date(b.date || 0) - new Date(a.date || 0));
    }
    function submittedPendingItems() {
      const reportItems = reports.filter(report => ['submitted','resubmitted','escalated'].includes(report.status)).map(report => ({
        kind: 'report', id: report.id, facility: report.facilities?.name || 'Assigned facility',
        label: report.status === 'resubmitted' ? 'Report resubmitted · supervisor review pending'
          : report.status === 'escalated' ? 'Report escalated · review pending'
          : 'Report submitted · supervisor approval pending',
        detail: report.original_text || 'Structured field update submitted for review',
        date: report.submitted_at || report.updated_at || report.created_at
      }));
      const caseItems = stockoutCases.filter(row =>
        worker?.facility_id && row.shc_facility_id === worker.facility_id &&
        ['submitted_to_phc','acknowledged_by_phc','under_phc_review','resubmitted',
          'accepted_for_phc_action','phc_cannot_fulfil','official_indent_submitted',
          'upstream_supply_received_at_phc'].includes(row.status)
      ).map(row => ({
        kind: 'stockout', id: row.id, facility: worker?.facilities?.name || 'Assigned SHC',
        label: row.status === 'submitted_to_phc' ? 'Stockout sent · awaiting PHC acknowledgement'
          : row.status === 'acknowledged_by_phc' || row.status === 'under_phc_review' ? 'PHC review in progress'
          : row.status === 'phc_cannot_fulfil' || row.status === 'official_indent_submitted' ? 'External replenishment · awaiting PHC supply'
          : row.status === 'upstream_supply_received_at_phc' ? 'Supply received at PHC · handover pending'
          : row.status === 'accepted_for_phc_action' ? 'Accepted by PHC · stock action pending'
          : 'Stockout resubmitted · PHC review pending',
        detail: [row.medicine_name, row.medicine_strength_form, row.phc_review_note,
          row.official_indent_reference, row.upstream_receipt_reference].filter(Boolean).join(' · '),
        date: row.updated_at || row.created_at || row.observed_at
      }));
      return [...reportItems, ...caseItems].sort((a,b) => new Date(b.date || 0) - new Date(a.date || 0));
    }
    function pendingActionCount() { return pendingItems().length + submittedPendingItems().length; }
    function renderPending() {
      const needsAction = pendingItems();
      const submitted = submittedPendingItems();
      const row = (item, actionable) => '<div class="simple-row"><span><strong>' +
        escapeHtml(item.facility) + ' · ' + escapeHtml(item.label) + '</strong><small>' +
        escapeHtml(item.detail) + ' · ' + escapeHtml(formatDate(item.date)) +
        '</small></span>' + (actionable
          ? '<button type="button" class="text-action" data-pending-kind="' + item.kind +
            '" data-pending-id="' + escapeHtml(item.id) + '">' + escapeHtml(item.cta) + '</button>'
          : '<span class="status-pill">Awaiting review / fulfilment</span>') + '</div>';
      const needsHtml = needsAction.map(item => row(item,true)).join('');
      const submittedHtml = submitted.map(item => row(item,false)).join('');
      const total = needsAction.length + submitted.length;
      return '<div class="module-heading"><div><p class="section-kicker">WORKER FOLLOW-UP</p><h2>Pending Confirmation <span class="pending-count-inline">' + total + '</span></h2><p>See what needs your action and what is already submitted for supervisory or PHC action.</p></div><button class="btn btn-quiet" data-refresh-worker-reports ' + (busy ? 'disabled aria-busy="true"' : '') + '>' + (busy ? '<span class="busho-inline-spinner" aria-hidden="true"></span> Refreshing…' : 'Refresh') + '</button></div>' +
        (error ? '<p class="portal-login-error" role="alert">' + escapeHtml(error) + '</p>' : '') +
        '<section class="module-card pending-confirmation-section"><h3>Needs Your Action <span class="pending-count-inline">' + needsAction.length + '</span></h3>' +
        (needsHtml || '<p class="empty-state">No items currently need your action.</p>') + '</section>' +
        '<section class="module-card pending-confirmation-section"><h3>Submitted — Awaiting PHC Approval &amp; Fulfilment <span class="pending-count-inline">' + submitted.length + '</span></h3>' +
        (submittedHtml || '<p class="empty-state">No submitted reports or stockout requests are awaiting review or fulfilment.</p>') + '</section>';
    }

    function renderFacilityProfile() {
      const facility = worker?.facilities || facilityContext?.facility || {};
      const facilityNode = doc.querySelector('[data-module="facility"]');
      const parentName = facilityContext?.parent?.name || worker?.parent_phc?.name || worker?.parent_facility?.name || 'Not resolved from a verified link';
      const facilityName = facility.name || 'Not assigned';
      const openCount = stockoutCases.filter(row => !['closed','cancelled','received_at_shc'].includes(row.status)).length;
      const awaitingCount = stockoutCases.filter(row => ['phc_handover_recorded','collected_by_shc','partially_received_at_shc','discrepancy_recorded','no_receipt_recorded'].includes(row.status)).length;
      const completedCount = stockoutCases.filter(row => ['received_at_shc','closed'].includes(row.status)).length;
      if (facilityNode) facilityNode.innerHTML =
        '<div class="module-heading"><div><p class="section-kicker">VERIFIED ASSIGNMENT</p><h2>My Facility</h2></div><button type="button" class="btn btn-secondary" data-print-facility-summary>Print Facility Summary (A4)</button></div>' +
        '<article class="module-card"><h3>SHC → Linked Parent PHC</h3><dl><dt>Assigned SHC</dt><dd>' + escapeHtml(facilityName) + '</dd><dt>District</dt><dd>' + escapeHtml(facility.district || 'Not recorded') + '</dd><dt>Block LGD</dt><dd>' + escapeHtml(facility.block_lgd_code || 'Not recorded') + '</dd><dt>Sub-Health Centre (AAM-SHC)</dt><dd>' + escapeHtml(facilityName) + '</dd><dt>Verified Parent PHC</dt><dd>' + escapeHtml(parentName) + '</dd></dl></article>' +
        '<section class="module-card"><h3>Facility Stockout Activity Summary</h3><div class="busho-facility-metrics"><button type="button" data-stockout-summary="open"><strong>' + openCount + '</strong> Open requests</button><button type="button" data-stockout-summary="awaiting"><strong>' + awaitingCount + '</strong> Awaiting SHC receipt</button><button type="button" data-stockout-summary="completed"><strong>' + completedCount + '</strong> Completed receipts</button></div></section>' +
        '<article class="module-card"><h3>Official Systems Reference</h3><p>Paper registers and Chhattisgarh DPDMIS-AAM remain authoritative. BUSHO stores dated observations and coordination evidence, not a live stock balance.</p></article>';
      const profileNode = doc.querySelector('[data-module="profile"]');
      const language = doc.documentElement?.lang || 'en';
      let scale = '1', contrast = false;
      try { scale = localStorage.getItem('busho-civic-scale') || '1'; contrast = localStorage.getItem('busho-civic-contrast') === 'high'; } catch {}
      const fontSize = scale === '0.9' ? 'small' : scale === '1.15' ? 'large' : 'normal';
      const appRole = profile.role === 'worker' ? 'SHC Health Worker' : (profile.role || 'SHC Health Worker');
      const cadre = profile.cadre || worker?.cadre || 'Not recorded';
      if (profileNode) profileNode.innerHTML =
        '<div class="module-heading"><p class="section-kicker">ACCOUNT & RESPONSIBILITIES</p><h2>My Profile</h2></div><article class="module-card"><h3>Role & Authority Boundary Matrix</h3><div class="busho-authority-grid"><div><h4>Permitted in BUSHO</h4><ul><li>Submit non-identifying field reports and physical observations</li><li>Respond to PHC clarification requests</li><li>Record SHC receipt and discrepancies</li></ul></div><div><h4>Outside your scope</h4><ul><li>Approve reports or PHC fulfilment</li><li>Submit official DPDMIS indents</li><li>Certify live stock balances or allocate PHC stock</li><li>Access unrelated facilities or patient-identifiable data</li></ul></div></div><p><strong>Application role:</strong> ' + escapeHtml(appRole) + '</p><p><strong>Cadre:</strong> ' + escapeHtml(cadre) + ' (CHO / ANM / MPW)</p><p><strong>Verified facility:</strong> ' + escapeHtml(facilityName) + '</p><p>Additional or dual facility assignments appear only after administrator verification.</p></article>' +
        '<article class="module-card"><h3>Display & Language Preferences</h3><label>Language <select id="busho-profile-language"><option value="en" ' + (language === 'en' ? 'selected' : '') + '>English</option><option value="hi" ' + (language === 'hi' ? 'selected' : '') + '>हिन्दी</option></select></label>' +
        '<div class="busho-profile-font-controls"><button type="button" data-font-size="small" aria-pressed="' + (fontSize === 'small') + '">A-</button><button type="button" data-font-size="normal" aria-pressed="' + (fontSize === 'normal') + '">A</button><button type="button" data-font-size="large" aria-pressed="' + (fontSize === 'large') + '">A+</button></div>' +
        '<label><input type="checkbox" id="busho-profile-contrast" ' + (contrast ? 'checked' : '') + '> High Contrast</label><button type="button" class="btn btn-secondary" data-profile-signout>Sign out</button></article>';
    }

    function renderPending() {
      const rows = pendingItems();
      const html = rows.map(item => '<div class="simple-row"><span><strong>' + escapeHtml(item.facility) + ' · ' + escapeHtml(item.label) + '</strong><small>' + escapeHtml(item.detail) + ' · ' + escapeHtml(formatDate(item.date)) + '</small></span><button type="button" class="text-action" data-pending-kind="' + item.kind + '" data-pending-id="' + escapeHtml(item.id) + '">' + escapeHtml(item.cta) + '</button></div>').join('');
      return '<div class="module-heading"><div><p class="section-kicker">ACTION REQUIRED</p><h2>Pending Confirmation <span class="pending-count-inline">' + rows.length + '</span></h2><p>Stockout handovers, clarification requests, returned reports and saved drafts awaiting your action.</p></div><button class="btn btn-quiet" data-refresh-worker-reports ' + (busy ? 'disabled aria-busy="true"' : '') + '>' + (busy ? '<span class="busho-inline-spinner" aria-hidden="true"></span> Refreshing…' : 'Refresh') + '</button></div>' + (error ? '<p class="portal-login-error" role="alert">' + escapeHtml(error) + '</p>' : '') + '<article class="module-card">' + (html || '<p class="empty-state">No items are waiting for your action.</p>') + '</article>';
    }

    async function load() {
      if (busy) return;
      const wasRefresh = refreshed;
      let succeeded = false;
      busy = true; error = ''; render();
      try {
        await client.requireActiveProfile(['worker']);
        const results = await Promise.all([client.getMyWorker(), client.listMyReports(), typeof client.listMyStockoutCases === 'function' ? client.listMyStockoutCases() : Promise.resolve([])]);
        worker = results[0];
        reports = Array.isArray(results[1]) ? results[1] : [];
        stockoutCases = worker?.facility_id && Array.isArray(results[2]) ? results[2].filter(row => row.shc_facility_id === worker.facility_id) : [];
        reports.sort((a,b) => new Date(b.submitted_at || b.created_at)-new Date(a.submitted_at || a.created_at));
        if (selectedId && !reports.some(report => report.id === selectedId)) selectedId = null;
        succeeded = true;
      } catch (cause) {
        reports = [];
        stockoutCases = [];
        worker = null;
        selectedId = null;
        error = cause.message || 'Unable to load your report history.';
      } finally {
        busy = false;
        refreshed = false;
        render();
        if (wasRefresh && succeeded && typeof CustomEvent === 'function' && typeof doc.dispatchEvent === 'function') doc.dispatchEvent(new CustomEvent('busho:toast', { detail: { message: 'Pending items refreshed', kind: 'success' } }));
      }
    }
    function refresh() { refreshed = true; return load(); }

    function resumeReport(id) {
      const report = reports.find(row => row.id === id);
      if (!report || !['draft','correction_requested'].includes(report.status)) return false;
      try {
        const editor = typeof globalThis !== 'undefined' ? globalThis.BUSHO_WORKER_REPORT_EDITOR : null;
        if (!editor || typeof editor.openReport !== 'function') throw new Error('The report editor is not ready. Refresh the page.');
        editor.openReport(report);
        return true;
      } catch (cause) {
        error = cause.message || 'Unable to reopen this report.';
        render();
        return false;
      }
    }

    function handleClick(event) {
      const target = event.target.closest('[data-open-worker-report],[data-resume-worker-report],[data-worker-filter],[data-refresh-worker-reports],[data-pending-kind],[data-stockout-summary],[data-print-facility-summary],[data-font-size],[data-profile-signout]');
      if (!target) return;
      if (target.hasAttribute('data-stockout-summary')) {
        doc.querySelector('[data-portal-view="stockouts"]')?.click();
        if (typeof CustomEvent === 'function') doc.dispatchEvent(new CustomEvent('busho:worker-stockout-filter', { detail: { status: target.dataset.stockoutSummary } }));
      } else if (target.hasAttribute('data-print-facility-summary')) {
        doc.body.classList.add('busho-print-facility'); window.print(); doc.body.classList.remove('busho-print-facility');
      } else if (target.hasAttribute('data-font-size')) {
        const scale = ({ small: '0.9', normal: '1', large: '1.15' })[target.dataset.fontSize] || '1';
        doc.documentElement.style?.setProperty('--civic-scale', scale);
        try { localStorage.setItem('busho-civic-scale', scale); } catch {}
        renderFacilityProfile();
      } else if (target.hasAttribute('data-profile-signout')) {
        doc.querySelector('[data-busho-action="signout"]')?.click();
      } else if (target.hasAttribute('data-open-worker-report')) {
        selectedId = target.getAttribute('data-open-worker-report');
        doc.querySelector('[data-portal-view="my-reports"]')?.click();
        render();
      } else if (target.hasAttribute('data-pending-kind')) {
        const id = target.getAttribute('data-pending-id');
        if (target.getAttribute('data-pending-kind') === 'report') resumeReport(id);
        else {
          doc.querySelector('[data-portal-view="stockouts"]')?.click();
          const card = doc.getElementById('worker-stockout-case-' + id);
          if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.setAttribute('tabindex', '-1'); card.focus({ preventScroll: true }); }
        }
      } else if (target.hasAttribute('data-resume-worker-report')) {
        resumeReport(target.getAttribute('data-resume-worker-report'));
      } else if (target.hasAttribute('data-worker-filter')) {
        filter = target.getAttribute('data-worker-filter');
        render();
      } else if (target.hasAttribute('data-refresh-worker-reports')) {
        refreshed = true;
        load();
      }
    }

    function handleInput(event) {
      if (event.target.id === 'busho-profile-language') {
        const language = event.target.value === 'hi' ? 'hi' : 'en';
        const i18n = globalThis.BUSHO_I18N;
        if (i18n && typeof i18n.setLanguage === 'function') i18n.setLanguage(language);
        else { const select = doc.getElementById('lang-select'); if (select) { select.value = language; select.dispatchEvent(new Event('change', { bubbles: true })); } }
        try { localStorage.setItem('busho-lang', language); } catch {}
        return;
      }
      if (event.target.id === 'busho-profile-contrast') {
        if (event.target.checked) doc.documentElement.dataset.contrast = 'high';
        else delete doc.documentElement.dataset.contrast;
        try { localStorage.setItem('busho-civic-contrast', event.target.checked ? 'high' : 'normal'); } catch {}
        return;
      }
      if (event.target.id !== 'worker-report-search') return;
      const position = event.target.selectionStart;
      query = event.target.value.trim().toLowerCase();
      render();
      const next = doc.getElementById('worker-report-search');
      next?.focus();
      try { next?.setSelectionRange(position, position); } catch {}
    }

    function handleFacilityContext(event) { facilityContext = event.detail || null; renderFacilityProfile(); }
    function start() {
      doc.addEventListener('click', handleClick);
      doc.addEventListener('input', handleInput);
      doc.addEventListener('change', handleInput);
      doc.addEventListener('busho:worker-facility-context', handleFacilityContext);
      load();
    }
    function stop() {
      doc.removeEventListener('click', handleClick);
      doc.removeEventListener('input', handleInput);
      doc.removeEventListener('change', handleInput);
      doc.removeEventListener('busho:worker-facility-context', handleFacilityContext);
    }
    return Object.freeze({ start, stop, load, refresh, resumeReport, getState: () => ({ reports: reports.slice(), stockoutCases: stockoutCases.slice(), worker, facilityContext, selectedId, filter, query, busy, error, pendingCount: pendingActionCount() }) });
  }

  return Object.freeze({ createController, escapeHtml, statusLabel, summarize, itemView, formatDate });
});
