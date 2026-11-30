const fs=require('fs'),A=require('./engine.js');
const rows=fs.readFileSync(process.argv[2],'utf8').split('\n').map(l=>l.split('\t'));
const cats=[];const out=[];
for(const [v,cat,d] of rows){let ci=cats.indexOf(cat);if(ci<0){ci=cats.length;cats.push(cat);}
  const w=A.weightOf(v); if(!w||!/^[\/0]+F?$/.test(w)||w[0]!=='/')continue; out.push(v+'|'+w+'|'+ci+(d?'|'+d.replace(/\|/g,' '):''));}
out.sort((a,b)=>A.strip(a.split('|')[0]).localeCompare(A.strip(b.split('|')[0]),'ar'));
fs.writeFileSync(process.argv[3],JSON.stringify({cats,rows:out.join('\n')}));
console.log(out.length,cats,fs.statSync(process.argv[3]).size);
