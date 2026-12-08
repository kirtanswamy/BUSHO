(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.BUSHO_MEDICINE_MATCHER=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const normalize=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().replace(/[‐‑‒–—]/g,'-').replace(/[^\p{L}\p{N}\s.+/-]/gu,' ').replace(/\s+/g,' ').trim();
function phonetic(value){return normalize(value).replace(/ph/g,'f').replace(/w/g,'v').replace(/z/g,'s').replace(/ee/g,'i').replace(/oo/g,'u').replace(/aa/g,'a').replace(/([aeiou])h/g,'$1').replace(/(.)\1+/g,'$1');}
function damerauLevenshtein(a,b){a=String(a);b=String(b);const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));for(let i=0;i<=a.length;i++)d[i][0]=i;for(let j=0;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){const cost=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+cost);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);}return d[a.length][b.length];}
function trigrams(value){const s='  '+normalize(value)+'  ',out=new Set();for(let i=0;i<s.length-2;i++)out.add(s.slice(i,i+3));return out;}
function trigramSimilarity(a,b){const x=trigrams(a),y=trigrams(b);if(!x.size&&!y.size)return 1;let n=0;for(const token of x)if(y.has(token))n++;return 2*n/(x.size+y.size);}
function score(query,candidate){const q=normalize(query),c=normalize(candidate);if(!q||!c)return 0;if(q===c)return 1;if(phonetic(q)===phonetic(c))return .96;const a=phonetic(q),b=phonetic(c),edit=1-damerauLevenshtein(a,b)/Math.max(a.length,b.length,1),tri=trigramSimilarity(q,c);return Math.max(edit*.82+tri*.18,tri*.9);}
function confidence(value){return value>=.999?'exact':value>=.82?'high-confidence suggestion':value>=.64?'ambiguous candidates':'no match';}
const aliasesFor=row=>[...new Set([row.generic_name,...(row.aliases||[])].filter(Boolean))];
const allAliasesFor=row=>[...new Set([...aliasesFor(row),...(row.typo_aliases||[])].filter(Boolean))];
function rankCandidates(query,catalog){
 const q=normalize(query);
 return (Array.isArray(catalog)?catalog:[]).map(row=>{
  let best=0,alias='',typo=false;
  for(const value of [...aliasesFor(row),row.strength,row.dosage_form,row.reference_code]){
   if(!value)continue;
   const scoreValue=score(q,value);
   if(scoreValue>best){best=scoreValue;alias=value;typo=false;}
  }
  for(const value of row.typo_aliases||[]){
   const scoreValue=score(q,value);
   if(scoreValue>best){best=scoreValue;alias=value;typo=true;}
  }
  const correction=typo||((row.typo_aliases||[]).some(value=>normalize(value)===q));
  if(correction&&best>=.82)best=Math.min(best,.99);
  return{medicine:row,score:best,matchedAlias:alias,correctedFrom:correction?alias:null,corrected:correction,confidence:correction?'high-confidence suggestion':confidence(best)};
 }).filter(hit=>hit.score>=.64).sort((a,b)=>b.score-a.score||String(a.medicine.generic_name).localeCompare(String(b.medicine.generic_name)));
}
function suggest(query,catalog,limit=5){return rankCandidates(query,catalog).slice(0,Math.max(1,Math.min(20,Number(limit)||5)));}
function words(text){return[...String(text||'').matchAll(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu)].map(m=>({value:m[0],start:m.index,end:m.index+m[0].length}));}
function locateMedicineMentions(text,catalog){const source=String(text||''),tokens=words(source),found=[];for(let i=0;i<tokens.length;i++){let best=null;for(let size=1;size<=3&&i+size<=tokens.length;size++){const group=tokens.slice(i,i+size),phrase=group.map(x=>x.value).join(' ');for(const row of (Array.isArray(catalog)?catalog:[])){for(const alias of allAliasesFor(row)){const value=score(phrase,alias);if(value>=.82&&(!best||value>best.score||(value===best.score&&phrase.length>best.matched.length)))best={medicine:row,score:value,matched:phrase,matchedAlias:alias,start:group[0].start,end:group[group.length-1].end};}}}if(best)found.push(best);}
const dedup=[];for(const item of found.sort((a,b)=>a.start-b.start||b.score-a.score||b.matched.length-a.matched.length)){const overlap=dedup.find(x=>item.start<x.end&&item.end>x.start);if(!overlap)dedup.push(item);else if(item.score>overlap.score||(item.score===overlap.score&&item.matched.length>overlap.matched.length))dedup[dedup.indexOf(overlap)]=item;}
return dedup;}
function clauseRange(text,start,end){const source=String(text),before=source.slice(0,start),after=source.slice(end),left=[...before.matchAll(/[,;.!?।॥]|\band\b|\bplus\b/gi)].at(-1),right=after.match(/[,;.!?।॥]|\band\b|\bplus\b/i),from=left?left.index+left[0].length:0,to=right?end+right.index:source.length;return{start:from,end:to,text:source.slice(from,to).trim()};}
const STOCK_UNITS='strips?|tablets?|tabs?|capsules?|caps?|sachets?|packets?|bottles?|vials?|tubes?|packs?|ampoules?|units?|गोलियाँ|गोलियां|गोली|पत्ते|पैकेट|कैप्सूल|शीशियाँ|बोतलें|மாத்திரைகள்|மாத்திரை|மருந்துப்பொட்டிகள்|మాత్రలు|టాబ్లెట్లు|ప్యాకెట్లు';
const STRENGTH_UNITS='mg|mcg|µg|ug|g|gm|gram|grams|ml|iu|units per ml';
function quantityAndUnit(clause,mentionIndex){
 const source=String(clause||''),numbers=[...source.matchAll(/\d+(?:\.\d+)?/g)],candidates=[];
 const stockPattern=new RegExp('(^|[^\\p{L}\\p{N}])('+STOCK_UNITS+')(?=$|[^\\p{L}\\p{N}])','iu');
 const strengthPattern=new RegExp('^\\s*(?:'+STRENGTH_UNITS+')(?![\\p{L}\\p{N}])','iu');
 for(const number of numbers){
  const after=source.slice(number.index+number[0].length);
  if(strengthPattern.test(after))continue;
  const boundary=after.search(/[,;.!?।॥]|\band\b|\bplus\b/i);
  const clauseAfter=boundary<0?after:after.slice(0,boundary);
  const unitMatch=stockPattern.exec(clauseAfter);
  if(unitMatch)candidates.push({quantity:number[0],unit:unitMatch[2],index:number.index,distance:Math.abs(number.index-mentionIndex)});
 }
 candidates.sort((a,b)=>a.distance-b.distance||a.index-b.index);
 if(candidates.length)return{quantity:candidates[0].quantity,unit:candidates[0].unit};
 const remaining=numbers.filter(number=>{
  const after=source.slice(number.index+number[0].length);
  return !strengthPattern.test(after);
 }).sort((a,b)=>Math.abs(a.index-mentionIndex)-Math.abs(b.index-mentionIndex));
 const nearest=remaining[0];
 return nearest&&Math.abs(nearest.index-mentionIndex)<=30?{quantity:nearest[0],unit:''}:{quantity:'',unit:''};
}
function extractMentions(text,catalog){const source=String(text||'');return locateMedicineMentions(source,catalog).map(hit=>{const range=clauseRange(source,hit.start,hit.end),relative=Math.max(0,range.text.indexOf(hit.matched)),parsed=quantityAndUnit(range.text,relative),strengthMatch=range.text.match(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|µg|ug|g|gm|ml|iu)\b/i),reportedStrength=strengthMatch?strengthMatch[0].replace(/\s+/g,' ').trim():'',medicine=hit.medicine,correction=normalize(hit.matched)!==normalize(hit.matchedAlias)||(medicine.typo_aliases||[]).some(alias=>normalize(alias)===normalize(hit.matchedAlias));const knownStrength=normalize(medicine.strength||'');const strengthMismatch=Boolean(reportedStrength&&knownStrength&&!knownStrength.split(/[\/|,]/).some(value=>normalize(value)===normalize(reportedStrength)));return{medicine,medicineCode:medicine.reference_code,name:medicine.generic_name,mentionedAs:hit.matched,matchedAlias:hit.matchedAlias,quantity:parsed.quantity,unit:parsed.unit,strength:medicine.strength||'',reportedStrength,reportedDosageForm:medicine.dosage_form||'',category:medicine.category,referenceStatus:medicine.reference_status,sourceReference:medicine.source_reference,referenceCode:medicine.reference_code,sourcePhrase:range.text,score:hit.score,confidence:confidence(hit.score),corrected:correction,correction:correction?{from:hit.matched,to:medicine.generic_name}:null,needsStrengthReview:!medicine.strength||strengthMismatch,needsUnitReview:!parsed.unit,reviewRequired:true,notOfficialCode:medicine.is_official_code!==true};});}
function resolve(query,catalog){const hits=suggest(query,catalog);if(!hits.length)return{status:'no_match',candidates:[]};const best=hits[0],near=hits.filter(x=>x.score>=best.score-.025),variants=[...new Set(near.map(x=>x.medicine.generic_name+'|'+(x.medicine.strength||'')+'|'+(x.medicine.dosage_form||'')))];if(variants.length>1)return{status:'ambiguous',candidates:near.slice(0,5)};return{status:best.confidence==='exact'?'exact':'suggestion',candidates:[best]};}
return Object.freeze({normalize,phonetic,damerauLevenshtein,trigramSimilarity,score,confidence,rankCandidates,suggest,locateMedicineMentions,extractMentions,resolve,quantityAndUnit,clauseRange});
});
