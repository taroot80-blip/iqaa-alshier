import sqlite3,re,sys,warnings
warnings.filterwarnings('ignore')
import libqutrub.conjugator as cj
c=sqlite3.connect(sys.argv[1])
M='ً-ْٰ'
def clean(v):
    v=v.replace('ـ','').strip()
    v=re.sub(r'([^%s])اَ'%M, lambda m:m.group(1)+'َ'+'ا', v)
    v=re.sub(r'([%s])\1+'%M, r'\1', v)
    return v
def bad(v):
    return (not re.fullmatch(r'[ء-غف-ي%s]+'%M, v)) or re.search(r'[ً-ِْ]{2}', v) or re.search(r'ّ[%s]*ّ'%M, v)
out=[];seen=set()
def add(v,cat):
    v=clean(v)
    if not v or bad(v) or v in seen or len(re.sub('[%s]'%M,'',v))<2: return
    seen.add(v); out.append(v+'\t'+cat)
T=[('الماضي المعلوم','فعل ماضٍ',None),('المضارع المعلوم','فعل مضارع',None),('المضارع المجزوم','فعل مضارع',None),('المضارع المنصوب','فعل مضارع',None),
   ('الأمر','فعل أمر',None),('المضارع المؤكد الثقيل','فعل مضارع',None),('الأمر المؤكد','فعل أمر',None),
   ('الماضي المجهول','فعل ماضٍ',('هو','هي')),('المضارع المجهول','فعل مضارع',('هو','هي'))]
FT={'ضمة':'ضمة','فتحة':'فتحة','كسرة':'كسرة'}
nv=0;fail=0
for v,ft,tr in c.execute("select vocalized,future_type,transitive from verbs"):
    try:
        r=cj.conjugate(v,FT.get(ft,'فتحة'),alltense=True,transitive=bool(tr),display_format='DICT')
    except Exception as e:
        fail+=1; continue
    if not isinstance(r,dict): fail+=1; continue
    nv+=1
    for t,cat,only in T:
        for pr,f in r.get(t,{}).items():
            if f and (only is None or pr in only): add(f,cat)
print('verbs',nv,'fail',fail,'forms',len(out),file=sys.stderr)
nb=len(out)
CAT={'جامد':'اسم','مصدر':'مصدر','اسم فاعل':'اسم فاعل','صيغة مبالغة':'صيغة مبالغة','اسم مفعول':'اسم مفعول','منسوب':'منسوب','صفة مشبهة':'صفة مشبهة','صفة':'صفة','اسم تفضيل':'اسم تفضيل'}
HAR='[ً-ِْ]'
for v,wt,num,bp,fem,dual,mp,fp in c.execute("select vocalized,wordtype,number,broken_plural,feminable,dualable,masculin_plural,feminin_plural from nouns"):
    cat=CAT.get(wt,'اسم'); v=clean(v)
    if bad(v): continue
    for p in re.split('[;،,]',bp or ''):
        p=p.strip()
        if p and ' ' not in p: add(p,cat)
    if num!='مفرد': continue
    base=re.sub(HAR+'+$','',v)
    last=re.sub('[%s]'%M,'',base)[-1:]
    if last=='ة':
        st=base[:-1]
        if not re.search('[%s]$'%M,st): st+='َ'
        if fp: add(st+'اتٌ',cat)
        if dual: add(st+'تَانِ',cat)
    elif last and last not in 'اىويءآأإؤئ':
        if fem: add(base+'َةٌ',cat)
        if fem and fp: add(base+'َاتٌ',cat)
        if mp: add(base+'ُونَ',cat); add(base+'ِينَ',cat)
        if dual: add(base+'َانِ',cat); add(base+'َيْنِ',cat)
print('noun forms',len(out)-nb,file=sys.stderr)
open(sys.argv[2],'w',encoding='utf8').write('\n'.join(out))
