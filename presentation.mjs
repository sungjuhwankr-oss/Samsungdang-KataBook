import {norm,search} from './search.mjs';
export const categoryOrder=['taijutsu','multi-other','tanto','ken','jo'];
export function createPresentation(data,policy){
 const map=policy.mapping, attacks=policy.attacks, techs=policy.techniques;
 const rank=(arr,v)=>{const i=arr.indexOf(v);return i<0?arr.length:i};
 const of=k=>{const v=map[k.canonicalId];if(!v)throw Error('Missing presentation mapping: '+k.canonicalId);return v};
 const techOf=k=>of(k).tech, attackOf=k=>of(k).attackFilter;
 const techRank=t=>rank(techs,t);
 const compare=(a,b)=>rank(attacks,attackOf(a))-rank(attacks,attackOf(b))||techRank(techOf(a))-techRank(techOf(b))||techOf(a).localeCompare(techOf(b),'ko')||categoryOrder.indexOf(a.categoryId)-categoryOrder.indexOf(b.categoryId)||a.ko.localeCompare(b.ko,'ko')||a.order-b.order;
 const order=rows=>[...rows].sort(compare);
 const techniques=rows=>[...new Set(rows.map(techOf))].sort((a,b)=>techRank(a)-techRank(b)||a.localeCompare(b,'ko'));
 const filter=(rows,c,a,t)=>rows.filter(k=>(c==='all'||k.categoryId===c)&&(a==='all'||attackOf(k)===a)&&(t==='all'||techOf(k)===t));
 const groups=rows=>{const out=new Map();for(const k of order(rows)){const v=of(k);const id=v.attack?JSON.stringify([v.attack,v.tech]):JSON.stringify(['independent',k.canonicalId]);if(!out.has(id))out.set(id,{id,title:v.attack?`${v.attack} · ${v.tech}`:k.ko,rows:[]});out.get(id).rows.push(k)}return [...out.values()]};
 const catalog=new Map(data.kata.map(k=>[k.canonicalId,k]));
 // Sort only linked-item slots within each original grade/group; independent items retain their positions.
 const orderExam=rows=>{const linked=rows.filter(e=>e.canonicalId&&catalog.has(e.canonicalId)).sort((a,b)=>compare(catalog.get(a.canonicalId),catalog.get(b.canonicalId)));let i=0;return rows.map(e=>e.canonicalId&&catalog.has(e.canonicalId)?linked[i++]:e)};
 const termFields=t=>[t.ko,t.pronunciation,t.ja,t.romaji,...(t.aliases??[])];
 const labelTerms=label=>{const pieces=label==='6교'?['팔꿈치굳혀던지기(6교)']:label==='한손양손잡기 호흡법'?['한손양손잡기','호흡법']:label.split(' ');return data.terms.filter(t=>norm(t.ko)===norm(label)||pieces.some(x=>norm(t.ko)===norm(x)))};
 const relations=(pairs,q)=>search(pairs.map(([from,to],i)=>({id:i,from,to})),q,e=>[e.from,e.to,...labelTerms(e.from).flatMap(termFields),...labelTerms(e.to).flatMap(termFields)]).sort((a,b)=>a.id-b.id);
 const related=label=>{if(label==='한손양손잡기 호흡법')return data.kata.filter(k=>k.canonicalId==='한손양손잡기-호흡법');if(label==='회전던지기')return data.kata.filter(k=>['내회전던지기','외회전던지기'].includes(techOf(k)));if(label==='6교')return data.kata.filter(k=>techOf(k)==='팔꿈치굳히기(6교)');const t=label.replace(/ (오모테|우라)$/,'');return data.kata.filter(k=>norm(techOf(k))===norm(t))};
 return {of,techOf,attackOf,order,techniques,filter,groups,orderExam,relations,related};
}
