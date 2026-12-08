'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const catalogue = require('../medicine-catalog.js');
const matcher = require('../medicine-matcher.js');

const entries = catalogue.entries;

test('catalogue keeps source-linked, not-in-EDL and general reference evidence separate', () => {
  const glimepiride = entries.find(row => row.generic_name === 'Glimepiride' && row.strength === '2 mg');
  const voglibose = entries.find(row => row.generic_name === 'Voglibose');
  const general = entries.find(row => row.generic_name === 'Amlodipine' && row.strength === '5 mg');

  assert.ok(glimepiride, 'Glimepiride 2 mg candidate must exist');
  assert.equal(glimepiride.reference_status, 'reference_only');
  assert.equal(glimepiride.source_review_status, 'source_transcription_unreviewed');
  assert.equal(glimepiride.is_official_code, false);
  assert.match(glimepiride.source_reference, /item 128.*page 51/i);

  assert.ok(voglibose, 'Voglibose candidate must exist');
  assert.equal(voglibose.source_review_status, 'not_in_supplied_edl');
  assert.equal(voglibose.is_official_code, false);
  assert.match(voglibose.source_reference, /not found/i);

  assert.ok(general, 'A general catalogue reference candidate must remain searchable');
  assert.equal(general.is_official_code, false);
  assert.ok(general.reference_status);
});

test('matcher resolves catalogue search terms and returns correction suggestions', () => {
  const glimepiride = matcher.suggest('glimepride', entries)[0];
  const voglibose = matcher.suggest('voglibos', entries)[0];
  const amlodipine = matcher.suggest('amlodepine', entries)[0];

  assert.equal(glimepiride?.medicine.generic_name, 'Glimepiride');
  assert.ok(glimepiride.score >= 0.82);
  assert.equal(voglibose?.medicine.generic_name, 'Voglibose');
  assert.ok(voglibose.score >= 0.82);
  assert.equal(amlodipine?.medicine.generic_name, 'Amlodipine');
});

test('stock-count extraction works when the quantity precedes the medicine name', () => {
  const rows = matcher.extractMentions(
    'Gave 5 glimepiride strips and 3 voglibose strips',
    entries
  );
  const glimepiride = rows.find(row => row.name === 'Glimepiride');
  const voglibose = rows.find(row => row.name === 'Voglibose');

  assert.equal(rows.length, 2);
  assert.equal(glimepiride.quantity, '5');
  assert.equal(glimepiride.unit.toLowerCase(), 'strips');
  assert.equal(glimepiride.strength, '2 mg');
  assert.equal(glimepiride.referenceStatus, 'reference_only');
  assert.equal(glimepiride.notOfficialCode, true);

  assert.equal(voglibose.quantity, '3');
  assert.equal(voglibose.unit.toLowerCase(), 'strips');
  assert.equal(voglibose.referenceStatus, 'candidate_pending_review');
  assert.equal(voglibose.notOfficialCode, true);
});

test('common misspellings are returned as corrections, not silently accepted as exact matches', () => {
  const rows = matcher.extractMentions(
    '5 glimepride strips and 3 voglibos strips',
    entries
  );
  const glimepiride = rows.find(row => row.name === 'Glimepiride');
  const voglibose = rows.find(row => row.name === 'Voglibose');

  assert.equal(rows.length, 2);
  assert.equal(glimepiride.quantity, '5');
  assert.equal(glimepiride.unit.toLowerCase(), 'strips');
  assert.equal(glimepiride.corrected, true);
  assert.equal(glimepiride.correction.from.toLowerCase(), 'glimepride');
  assert.equal(glimepiride.correction.to, 'Glimepiride');

  assert.equal(voglibose.quantity, '3');
  assert.equal(voglibose.unit.toLowerCase(), 'strips');
  assert.equal(voglibose.corrected, true);
  assert.equal(voglibose.correction.from.toLowerCase(), 'voglibos');
  assert.equal(voglibose.correction.to, 'Voglibose');
});

test('medicine strength is not mistaken for stock quantity', () => {
  const strengthOnly = matcher.extractMentions('Glimepiride 2 mg', entries);
  assert.equal(strengthOnly.length, 1);
  assert.equal(strengthOnly[0].quantity, '');
  assert.equal(strengthOnly[0].unit, '');
  assert.equal(strengthOnly[0].reportedStrength.toLowerCase(), '2 mg');

  const quantityAndStrength = matcher.extractMentions(
    '3 strips of Glimepiride 2 mg',
    entries
  );
  assert.equal(quantityAndStrength[0].quantity, '3');
  assert.equal(quantityAndStrength[0].unit.toLowerCase(), 'strips');
  assert.equal(quantityAndStrength[0].reportedStrength.toLowerCase(), '2 mg');
});

test('unrecognised medicine text remains available for manual review', () => {
  const rows = matcher.extractMentions('3 strips of an unlisted local medicine', entries);
  assert.deepEqual(rows, []);
  assert.equal(matcher.resolve('unlisted local medicine', entries).status, 'no_match');
});
