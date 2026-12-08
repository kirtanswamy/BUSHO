'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const catalog=require('../medicine-catalog.js');
const matcher=require('../medicine-matcher.js');

test('reference catalogue contains more than 180 candidate variants with explicit provenance',()=>{
 const rows=catalog.all();
 assert.ok(rows.length>=180,'expected >=180 candidates, received '+rows.length);
 assert.ok(rows.every(x=>x.medicine_code.startsWith('BUSHO-REF-')));
 assert.ok(rows.every(x=>x.reference_status&&x.reference_label&&x.source_url));
 assert.equal(rows.find(x=>x.generic_name==='Voglibose').reference_status,'candidate_not_located_in_edl_transcription');
 const glime=rows.find(x=>x.generic_name==='Glimepiride'&&x.strength==='2 mg');
 assert.equal(glime.reference_status,'source_linked_unreviewed');
 assert.match(glime.source_url,/EDL_2025\.pdf$/);
});

test('normalization and Damerau-Levenshtein handle common Indian-English misspellings',()=>{
 assert.equal(matcher.normalize('Glimepride'),'glimepride');
 assert.equal(matcher.damerauLevenshtein('glimepirde','glimepiride'),1);
 assert.equal(matcher.damerauLevenshtein('voglibsoe','voglibose'),1);
 assert.equal(matcher.damerauLevenshtein('paracitamol','paracetamol'),1);
});

test('medicine search returns exact aliases and typo suggestions',()=>{
 assert.equal(matcher.search('PCM')[0].medicine.generic_name,'Paracetamol');
 assert.equal(matcher.search('glimepride')[0].medicine.generic_name,'Glimepiride');
 assert.equal(matcher.search('voglibos')[0].medicine.generic_name,'Voglibose');
 assert.equal(matcher.search('amlodepine')[0].medicine.generic_name,'Amlodipine');
});

test('medicine-centric extraction isolates quantities from strengths and conjunctions',()=>{
 const report='Gave 5 glimepiride strips and 3 voglibose strips';
 const found=matcher.extractMentions(report);
 const glim=found.find(x=>x.medicine.generic_name==='Glimepiride');
 const vog=found.find(x=>x.medicine.generic_name==='Voglibose');
 assert.equal(glim.quantity,'5');assert.equal(glim.unit,'strips');
 assert.equal(vog.quantity,'3');assert.equal(vog.unit,'strips');
 assert.equal(found.length,2);
 const typo=matcher.extractMentions('5 glimepride strips and 3 voglibos strips');
 assert.equal(typo.find(x=>x.medicine.generic_name==='Glimepiride').quantity,'5');
 assert.equal(typo.find(x=>x.medicine.generic_name==='Voglibose').quantity,'3');
 assert.ok(typo.every(x=>x.fuzzy&&x.correctedFrom));
 const strength=matcher.extractMentions('Glimepiride 2 mg');
 assert.equal(strength[0].quantity,'');assert.equal(strength[0].unit,'');
});

test('catalogue merge retains fallback and accepts backend candidate rows',()=>{
 const merged=catalog.mergeBackend([{medicine_code:'SERVER-REF-1',generic_name:'Example medicine',aliases:['example'],reference_status:'reference_only'}]);
 assert.ok(merged.some(x=>x.medicine_code==='SERVER-REF-1'));
 assert.ok(merged.some(x=>x.generic_name==='Paracetamol'));
});
