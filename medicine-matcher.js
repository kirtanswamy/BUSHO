(function (root, factory) {
  const catalog = typeof module !== 'undefined' && module.exports ? require('./medicine-catalog.js') : root.BUSHO_MEDICINE_CATALOG;
  const api = factory(catalog);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BUSHO_MEDICINE_MATCHER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (catalog) {
  'use strict';
  const UNIT = '(?:tablets?|tabs?|strips?|packs?|packets?|bottles?|capsules?|caps?|sachets?|vials?|ampoules?|tubes?|units?|गोलियां|गोलियाँ|गोली|पत्ते|पैकेट)';
  const WORD = /[\p{L}\p{N}]+/gu;
  const normalize = value => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('en-IN').replace(/[’']/g, '').replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim().replace(/\s+/g, ' ');
  function damerauLevenshtein(a,b) {
    a=normalize(a); b=normalize(b);
    const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
    for(let i=0;i<=a.length;i++)d[i][0]=i;
    for(let j=0;j<=b.length;j++)d[0][j]=j;
    for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
      const cost=a[i-1]===b[j-1]?0:1;
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+cost);
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
    }
    return d[a.length][b.length];
  }
  function trigrams(value){const s='  '+normalize(value)+'  ',out=new Set();for(let i=0;i<s.length-2;i++)out.add(s.slice(i,i+3));return out;}
  function dice(a,b){const x=trigrams(a),y=trigrams(b);let n=0;for(const t of x)if(y.has(t))n++;return x.size+y.size?2*n/(x.size+y.size):0;}
  function phonetic(v){return normalize(v).replace(/ph/g,'f').replace(/ck/g,'k').replace(/qu/g,'k').replace(/[aeiou]/g,'').replace(/(.)\1+/g,'$1');}
  function score(q,c){q=normalize(q);c=normalize(c);if(!q||!c)return 0;if(q===c)return 1;const edit=1-damerauLevenshtein(q,c)/Math.max(q.length,c.length);return Math.max(0,Math.min(.99,edit*.55+dice(q,c)*.3+(phonetic(q)===phonetic(c)?.15:0)));}
  const all=()=>catalog?.all?.()||[];
  function search(query,options={}) {
    const q=normalize(query);if(!q)return [];
    const hits=[];
    for(const medicine of options.records||all()){
      let best=0,matched='';
      for(const alias of [medicine.generic_name,...(medicine.aliases||[])].filter(Boolean)){
        const n=normalize(alias),s=n===q?1:(n.includes(q)||q.includes(n)?Math.min(.97,.78+Math.min(q.length,n.length)/100):score(q,n));
        if(s>best){best=s;matched=alias;}
      }
      if(best>=.55)hits.push({medicine,score:+best.toFixed(3),matchedAlias:matched,confidence:best===1?'exact':best>=.82?'high-confidence suggestion':'ambiguous candidates'});
    }
    return hits.sort((a,b)=>b.score-a.score).slice(0,options.limit||8);
  }
  function tokenList(text){return [...String(text||'').matchAll(WORD)].map(m=>({text:m[0],start:m.index,end:m.index+m[0].length}));}
  function findHit(text,medicine){
    let best=null;
    for(const alias of [medicine.generic_name,...(medicine.aliases||[])].filter(Boolean)){
      const n=normalize(alias);if(n.length<2)continue;
      const escaped=n.replace(/[.*+?^$()|[\]\\]/g,'\\  function findHit(text,medicine){
    let best=null;
    for(const alias of [medicine.generic_name,...(medicine.aliases||[])].filter(Boolean)){
      const n=normalize(alias);if(n.length<2)continue;
      const escaped=n.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');
      const m=new RegExp('(^|[^a-z0-9])('+escaped+')(?=$|[^a-z0-9])','i').exec(text);
      if(m){const start=m.index+m[1].length,end=start+m[2].length;if(!best||start<best.start||start===best.start&&end-start>best.end-best.start)best={start,end,alias,fuzzy:false};}
    }
    if(best)return best;
    for(const alias of [medicine.generic_name,...(medicine.aliases||[])].filter(a=>/^[a-z]{5,}$/i.test(a))){
      const target=normalize(alias);
      for(const token of tokenList(text)){
        if(token.text.length<5||Math.abs(token.text.length-target.length)>2)continue;
        const dist=damerauLevenshtein(token.text,target),limit=target.length>=10?2:1;
        if(dist<=limit&&(!best||dist<best.distance))best={start:token.start,end:token.end,alias,fuzzy:true,distance:dist};
      }
    }
    return best;
  }').replace(/\s+/g,'\\s+');
      const m=new RegExp('(^|[^a-z0-9])('+escaped+')(?=$|[^a-z0-9])','i').exec(text);
      if(m){const start=m.index+m[1].length,end=start+m[2].length;if(!best||start<best.start||start===best.start&&end-start>best.end-best.start)best={start,end,alias,fuzzy:false};}
    }
    if(best)return best;
    for(const alias of medicine.typo_aliases||[]){
      const hit=findHit(text,{generic_name:alias,aliases:[]});
      if(hit){hit.fuzzy=true;hit.alias=medicine.generic_name;hit.correctedTo=medicine.generic_name;return hit;}
    }
    for(const alias of [medicine.generic_name,...(medicine.aliases||[])].filter(a=>/^[a-z]{5,}$/i.test(a))){
      const target=normalize(alias);
      for(const token of tokenList(text)){
        if(token.text.length<5||Math.abs(token.text.length-target.length)>2)continue;
        const dist=damerauLevenshtein(token.text,target),limit=target.length>=10?2:1;
        if(dist<=limit&&(!best||dist<best.distance))best={start:token.start,end:token.end,alias,fuzzy:true,distance:dist,correctedTo:medicine.generic_name};
      }
    }
    return best;
  }
  function quantityFor(text,hit){
    const prefix=text.slice(0,hit.start),suffix=text.slice(hit.end);
    const leftMatches=[...prefix.matchAll(/[,;.!?]|\band\b/gi)];
    const left=leftMatches.length?leftMatches[leftMatches.length-1].index+leftMatches[leftMatches.length-1][0].length:0;
    const rightMatch=/[,;.!?]|\band\b/i.exec(suffix);
    const right=rightMatch?hit.end+rightMatch.index:text.length;
    const clause=text.slice(left,right),match=new RegExp('(\\d+(?:\\.\\d+)?)\\s*('+UNIT+')','i').exec(clause);
    return match?{quantity:match[1],unit:match[2].toLowerCase(),sourcePhrase:clause.trim()}:{quantity:'',unit:'',sourcePhrase:clause.trim()};
  }
  function extractMentions(text,options={}){
    const source=String(text||''),hits=[];
    for(const medicine of options.records||all()){
      const hit=findHit(source,medicine);if(!hit)continue;
      hits.push({medicine,mentionedAs:source.slice(hit.start,hit.end),matchedAlias:hit.alias,correctedFrom:hit.fuzzy?source.slice(hit.start,hit.end):null,fuzzy:Boolean(hit.fuzzy),confidence:hit.fuzzy?'high-confidence suggestion':'exact',...quantityFor(source,hit)});
    }
    const seen=new Set();return hits.sort((a,b)=>source.indexOf(a.mentionedAs)-source.indexOf(b.mentionedAs)).filter(x=>{if(seen.has(x.medicine.medicine_code))return false;seen.add(x.medicine.medicine_code);return true;});
  }
  return Object.freeze({version:'busho-matcher-2026-12-08-v1',normalize,damerauLevenshtein,score,search,extractMentions,all});
});
