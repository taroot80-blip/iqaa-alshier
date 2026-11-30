const fs=require('fs'),A=require('./engine.js');
const CATS=['اسم','مصدر','اسم فاعل','اسم مفعول','صيغة مبالغة','صفة مشبهة','صفة','اسم تفضيل','منسوب','فعل ماضٍ','فعل مضارع','فعل أمر'];
const cmp=(a,b)=>a.k<b.k?-1:a.k>b.k?1:0;
function rows(file){return fs.readFileSync(file,'utf8').split('\n').filter(Boolean).map(l=>l.split('\t'));}
// الأساس: أسماء وأفعال ماضية مع الشروح
const base=[],seenV=new Set(),seenBW=new Set();
for(const [v,cat,d] of rows('raw.tsv')){ if(cat==='فعل مضارع')continue; const ci=CATS.indexOf(cat); if(ci<0)throw cat;
  const w=A.weightOf(v); if(!/^\/[\/0]*F?$/.test(w))continue; const k=A.strip(v);
  base.push({k,l:v+'|'+w+'|'+ci+(d?'|'+d.replace(/\|/g,' '):'')}); seenV.add(v); seenBW.add(k+'|'+w);}
base.sort(cmp);
// التصريفات: بلا المؤكد بالنون، وبلا ما تكرر لفظه ووزنه
const tas=[];
for(const [v,cat] of rows('raw2.tsv')){ if(seenV.has(v))continue; const ci=CATS.indexOf(cat);
  if((ci===10||ci===11)&&/[َ-ِ]نَّ$|انِّ$/.test(v))continue;
  const w=A.weightOf(v); if(!/^\/[\/0]*F?$/.test(w))continue; const k=A.strip(v); const bw=k+'|'+w;
  if(seenBW.has(bw))continue; seenBW.add(bw); tas.push({k,l:v+'|'+w+'|'+ci});}
tas.sort(cmp);
fs.writeFileSync('dict.json',JSON.stringify({cats:CATS,rows:base.map(x=>x.l).join('\n')}));
fs.writeFileSync('tasrif.json',JSON.stringify(tas.map(x=>x.l).join('\n')));
console.log('base',base.length,'tasrif',tas.length,fs.statSync('dict.json').size,fs.statSync('tasrif.json').size);
