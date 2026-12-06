-- BUSHO hypertension medicine reference evidence.
-- Source-text entries only: this does NOT seed facility inventory, quantities,
-- stock observations, stock movements, orders, or a clinical/prescribing authority.
begin;

with release as (
  insert into public.medicine_catalogue_releases (
    catalogue_code,
    catalogue_name,
    state_lgd_code,
    source_authority,
    source_date,
    source_url,
    source_document_title,
    version_label,
    status,
    source_notes
  ) values (
    'CG-EDL',
    'Chhattisgarh Essential Drug List',
    '22',
    'Department of Health and Family Welfare, Government of Chhattisgarh',
    date '2025-11-12',
    'https://dpdmis.in/faconline/Common/Document/EDL_2025.pdf',
    'Essential Drug List – 2025',
    '2025-source-text-unreviewed',
    'reference_only',
    'Source-text transcription only. Human reconciliation against the rendered official PDF, footnotes and pharmacist review remain pending. Not a clinically reviewed catalogue, stock list, prescribing reference, procurement instruction or facility authorization.'
  )
  on conflict (catalogue_code, version_label) do update
    set source_notes = excluded.source_notes
  returning id
)
insert into public.medicine_catalogue_entries (
  release_id,
  source_annexure,
  facility_level,
  source_item_number,
  source_page,
  therapeutic_category_source,
  source_description,
  normalized_name,
  dosage_form,
  strength_text,
  parsing_status
)
select release.id, entries.*
from release
cross join (values
  (
    'phc_phc_aam_uphc'::text,
    'phc_aam'::text,
    77,
    49,
    'Anti-hypertensive medicine'::text,
    'Amlodipine Tablet 2.5 mg Amlodipine Tablet 5 mg'::text,
    'Amlodipine'::text,
    'Tablet'::text,
    '2.5 mg; 5 mg'::text,
    'parsed_needs_review'::text
  ),
  (
    'phc_phc_aam_uphc'::text,
    'phc_aam'::text,
    82,
    49,
    'Anti-hypertensive medicine'::text,
    'Telmisartan Tablet 40 mg'::text,
    'Telmisartan'::text,
    'Tablet'::text,
    '40 mg'::text,
    'parsed_needs_review'::text
  )
) as entries(
  source_annexure, facility_level, source_item_number, source_page,
  therapeutic_category_source, source_description, normalized_name,
  dosage_form, strength_text, parsing_status
)
on conflict (release_id, source_annexure, source_item_number) do nothing;

commit;

-- Verification notes:
-- 1. Confirm one CG-EDL release with status = reference_only.
-- 2. Confirm the two PHC-AAM entries remain parsed_needs_review until authorised review.
-- 3. Confirm no rows were inserted into inventory_items, inventory_snapshots,
--    inventory_movements, or replenishment_requests by this migration.
-- 4. Confirm the UI labels these catalogue references "Evidence only · Not a live stock balance".
