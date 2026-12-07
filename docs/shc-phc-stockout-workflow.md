# SHC-to-PHC stockout exception workflow

Status: implemented on `feature/chhattisgarh-operational-workflow`; the initial stockout foundation was merged from PR #6. The current feature-branch CI covers Node 18/22/24 and PostgreSQL 17 migration, security, RLS and workflow contracts. The local authenticated Playwright journeys remain a separate acceptance gate; a syntax error in a later local diagnostic attempt prevented that run from reaching test discovery. CI and local test results apply only to the environments that actually executed them; they do not establish hosted or production readiness.

## Product boundary
BUSHO records an SHC stockout observation, routes it to its verified parent PHC, records PHC review and physical last-mile handover/receipt. Official registers and DVDMS/DPDMIS remain authoritative. BUSHO does not calculate authoritative stock balance, place a purchase order, approve clinical treatment or claim a government transaction occurred merely because a reference was typed.

## New structures
- facility_service_links: source-attributed SHC-to-PHC mapping. Only current verified links can be used. Authenticated browser clients cannot create or approve links.
- stockout_cases: one case per SHC stockout exception. Original observation, PHC availability, official references, PHC handover and SHC receipt remain separate facts.
- stockout_case_events: trigger-created append-only history of status transitions, actor, role, note, external reference and quantity.

## Role boundary
- worker: assigned SHC worker creates/submits the exception and records collection/receipt.
- supervisor: assigned PHC reviewer acknowledges, reviews, requests clarification, accepts for PHC action or records PHC inability to fulfil.
- storekeeper: assigned PHC storekeeper records official external indent reference, upstream receipt at PHC and PHC-to-SHC handover.
- No routine BMO/CMHO approval step is introduced. Cadre/designation remains separate from application role.

## Deliberate limitations
1. Facility taxonomy labels do not prove a facility is currently operational. Links require a reviewed source.
2. Medicine is a source-attributed text label/reference in this milestone. Unreviewed EDL rows are not normalized/selectable SKUs.
3. PHC availability is an observation, not a balance calculation.
4. No full stock ledger or batch accounting is added.
5. Local SOP confirmation remains necessary for reviewer delegation and handover sign-off.
6. No facility, user, link, stock count or case is seeded.
7. The PostgreSQL 17 CI job applies the feature migrations and passes the structural security and RLS/workflow contracts. This does not validate hosted Supabase, live facility data, external integrations or production readiness.

## Safety gate
PR #6 is open for maintainer review. Do not apply migrations to live Supabase, create live facility links, merge or deploy without separate explicit approval and the required operational review.

## Worker experience — Milestone 2

The worker portal now has a Medicine Stockout workspace with:
- Authenticated worker-only loading after the existing `busho:authenticated` event.
- Assigned SHC and current verified parent-PHC context; it refuses to infer a parent PHC.
- A stockout form that captures medicine label, optional source reference, observed quantity, requested quantity, unit, observation source and an operational note.
- A case list with status and event history.
- Worker actions limited to clarification resubmission, confirmation of SHC collection and cumulative partial/final physical receipt.
- Client-side escaping for displayed data; server-side role checks, RLS and transition triggers remain authoritative.

The worker screen intentionally uses a free-text medicine label rather than implying that unreviewed EDL transcription rows are approved catalogue choices. The form asks for operational evidence only and warns against entering patient identifiers.

## Validation status of worker experience

- Added client tests for verified parent-PHC routing, refusal when no verified link exists, role-limited worker transitions and portal wiring.
- These new Node tests are included by the repository's existing `node --test` script.
- GitHub Actions Node 18/22/24 checks and the PostgreSQL 17 database-contract pass on the current audited PR revision, including the parent-PHC facility-read policy and stockout workflow RLS contract.
- Owner-reported local synthetic Playwright browser acceptance passed 20/20 tests. The browser suite is not currently executed by GitHub Actions; this local result is not hosted or production validation.

## PHC supervisor experience — Milestone 3

The supervisor portal now includes an SHC stockout queue that relies on the existing facility-scoped RLS policies. A signed-in `supervisor` can:
- View cases visible to the PHC assignment, with event history and SHC-submitted quantities/notes.
- Acknowledge a request and start PHC review.
- Request clarification, with a required reason.
- Record an observed PHC available quantity and accept for PHC action only when a positive quantity is entered.
- Mark PHC unable to fulfil, with a required reason.

The PHC available quantity is explicitly an observed value, not an authoritative balance. This screen does not record an official indent, stock receipt or handover; those belong to the PHC storekeeper milestone.

Validation added:
- Authenticated supervisor case-list client test.
- Worker-role denial test for supervisor review.
- Required-reason and positive-quantity validation tests.
- Supervisor portal wiring/authentication test.

The Node CI matrix, PostgreSQL 17 security/RLS/workflow contracts and owner-reported local browser journeys have passed for the current PR. No hosted or production validation is implied.

## PHC storekeeper experience — Milestone 4

The existing storekeeper portal now has a separate SHC stockout fulfilment queue. It does not reuse the warehouse replenishment request state machine. It exposes only cases within the assigned PHC scope through RLS.

Storekeeper actions are split into distinct steps:
- For a PHC-unavailable case, record the official system name, external indent reference and submission timestamp after the authorised person has actually submitted the indent in the official portal.
- Record the upstream goods receipt reference and timestamp only after the goods physically arrive at PHC.
- Record the PHC-to-SHC handover quantity, issue-register reference and timestamp only after the physical handover.

The storekeeper cannot alter SHC collection/receipt fields or supervisor review observations. The worker remains responsible for recording SHC collection and physical receipt. The application does not submit official indents, infer supply arrival, or calculate stock balances.

Validation added:
- Storekeeper-only client role checks.
- Required external indent system/reference/timestamp validation.
- Required upstream PHC receipt reference/timestamp validation.
- Positive PHC handover quantity and issue-register reference validation.
- Portal wiring and authenticated-only loading checks.

The Node CI matrix, PostgreSQL 17 security/RLS/workflow contracts and owner-reported local browser journeys cover this milestone. The browser suite remains local-only and is not a hosted or production acceptance test.

### Milestone 4 validation refinement — physical upstream receipt quantity

The PHC upstream receipt now captures a positive physical quantity as a separate fact, in addition to its goods-receipt reference and timestamp. PHC-to-SHC handover is constrained by the SHC requested quantity and by the relevant PHC evidence:
- Direct PHC fulfilment: handover cannot exceed the PHC observed available quantity.
- Upstream replenishment branch: handover cannot exceed the quantity recorded as physically received at PHC.

The quantity is not a running balance and does not create a full stock ledger. Worker and supervisor roles cannot edit this storekeeper-owned receipt quantity. Synthetic PostgreSQL workflow fixtures now supply the received quantity explicitly.

## SHC zero-receipt outcome — Milestone 5

The worker can now record an explicit `no_receipt_recorded` outcome after confirming collection of a positive PHC handover but physically receiving zero units at the SHC.

Required evidence includes:
- A positive PHC handover quantity.
- Cumulative SHC received quantity of exactly zero.
- SHC receipt/register reference and timestamp.
- A non-empty explanation of the zero-receipt outcome.

This is distinct from a positive short receipt (`discrepancy_recorded`). The original zero-receipt event is appended to the case history. A later positive cumulative receipt can move the case to partial/final receipt without deleting or rewriting that earlier event. The assigned PHC supervisor can close the case with a resolution note.

Validation recorded for this milestone:
- PostgreSQL contract assertions for zero receipt, event reference/quantity, follow-up receipt, immutable event preservation and supervisor closure.
- Local synthetic browser acceptance for the worker → supervisor → storekeeper → worker → supervisor journey.
- GitHub Actions runs [#1572](https://github.com/kirtanswamy/BUSHO/actions/runs/43687506557), [#1574](https://github.com/kirtanswamy/BUSHO/actions/runs/43687536404) and [#1576](https://github.com/kirtanswamy/BUSHO/actions/runs/43688211485) passed. The PostgreSQL job applied the parent-PHC facility-read policy migration and passed the exposed-schema security audit, main RLS contract and SHC-to-PHC workflow contract, including the explicit assigned-parent visibility and unrelated-PHC denial assertions.

The local browser result validates the local synthetic environment only. No hosted Supabase migration, live facility provisioning, official-system submission, merge or production release is implied.
